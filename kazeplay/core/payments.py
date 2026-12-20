"""
KazePlay QRIS Payment Gateway Engine (Verified Active Dec 2026):
  - TRIPAY: Closed Payment QRIS + HMAC-SHA256 webhook verification + detail status polling
  - MAYAR: Invoice QRIS (MDR 0.7%) + webhook `payment.received` verification
  - MOCK_QRIS: Built-in local sandbox for instant end-to-end testing before KYC approval
  - Order Reconciliation Worker: automatically recovers any paid orders missed during server downtime!
"""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import os
import re
import time
import urllib.parse
from typing import Any, Callable, Dict, Optional

import requests

from core.config import MEDIA_DIR, Settings
from core.db import KazePlayDB

logger = logging.getLogger("kazeplay.payments")


def qris_crc16_ccitt(payload: str) -> str:
    """Compute official EMVCo / Bank Indonesia QRIS CRC16-CCITT (poly 0x1021, init 0xFFFF)."""
    crc = 0xFFFF
    for byte in payload.encode("utf-8"):
        crc ^= byte << 8
        for _ in range(8):
            if crc & 0x8000:
                crc = ((crc << 1) ^ 0x1021) & 0xFFFF
            else:
                crc = (crc << 1) & 0xFFFF
    return f"{crc:04X}"


def convert_static_qris_to_dynamic(static_qris: str, amount_idr: int) -> str:
    """
    Convert a registered Indonesian Static QRIS string (BNI Merchant / GoPay Merchant / DANA Bisnis)
    into a 100% valid Dynamic QRIS string with locked exact Rupiah amount (Tag 54 + CRC16 Tag 63).
    """
    raw = (static_qris or "").strip()
    if not raw or "5802ID" not in raw:
        raise ValueError("Payload QRIS statis tidak valid (wajib mengandung 5802ID).")
    # Strip trailing CRC16 tag (6304XXXX) if present
    idx_crc = raw.rfind("6304")
    body = raw[:idx_crc] if idx_crc != -1 else raw
    # Switch Point of Initiation Method from Static (010211) -> Dynamic (010212)
    body = body.replace("010211", "010212", 1)
    # Insert Tag 54 (Transaction Amount) cleanly before Country Code 5802ID
    amt_str = str(max(1, int(amount_idr)))
    tag54 = f"54{len(amt_str):02d}{amt_str}"
    parts = body.split("5802ID", 1)
    # Remove any prior tag 54 at end of first part
    head = re.sub(r"54\d{2}\d+$", "", parts[0])
    without_crc = f"{head}{tag54}5802ID{parts[1]}6304"
    return without_crc + qris_crc16_ccitt(without_crc)


def render_qris_png(qr_string: str, order_id: str) -> Optional[str]:
    """Render scannable QR PNG locally when `qrcode` is installed (zero external dependency fallback otherwise)."""
    if not qr_string:
        return None
    try:
        import qrcode

        os.makedirs(MEDIA_DIR, exist_ok=True)
        out = os.path.join(MEDIA_DIR, f"qris_{order_id}.png")
        img = qrcode.make(qr_string)
        img.save(out)
        return out
    except Exception:
        return None


def qr_image_url_for_string(qr_string: str) -> str:
    if not qr_string:
        return ""
    return f"https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=12&data={urllib.parse.quote(qr_string, safe='')}"


def tripay_create_signature(merchant_code: str, merchant_ref: str, amount: int, private_key: str) -> str:
    msg = f"{merchant_code}{merchant_ref}{int(amount)}".encode("utf-8")
    return hmac.new(private_key.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def verify_tripay_callback_signature(raw_body: bytes, incoming_sig: str, private_key: str) -> bool:
    if not incoming_sig or not private_key:
        return False
    expected = hmac.new(private_key.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected.lower(), incoming_sig.strip().lower())


def verify_mayar_webhook(raw_body: bytes, incoming_sig: str, webhook_secret: str) -> bool:
    """Verify Mayar webhook token/HMAC when configured; if secret unset, rely on API status verify."""
    if not webhook_secret:
        return True
    if not incoming_sig:
        return False
    expected_hex = hmac.new(webhook_secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected_hex.lower(), incoming_sig.strip().lower()) or hmac.compare_digest(
        webhook_secret, incoming_sig.strip()
    )


def verify_qiospay_webhook(
    raw_body: bytes,
    sig_header: str,
    private_key: str,
    max_age_sec: int = 600,
) -> bool:
    """
    Verify QiosPay v1 webhook callback per official docs:
      Header: X-QiosPay-Signature: t=<unix_ts>,v1=<64-char-hex>
      Signed string: f"{t}.{raw_body_utf8}" with HMAC-SHA256(private_key)
      Anti-replay window: 600s (10 minutes).
    """
    if not private_key or not sig_header:
        return False
    parts: Dict[str, str] = {}
    for seg in str(sig_header).split(","):
        if "=" in seg:
            k, v = seg.split("=", 1)
            parts[k.strip()] = v.strip()
    t_str = parts.get("t", "")
    v1 = parts.get("v1", "").lower()
    if not t_str or not v1 or len(v1) != 64:
        return False
    try:
        ts_val = int(t_str)
    except ValueError:
        return False
    if max_age_sec > 0 and abs(int(time.time()) - ts_val) > max_age_sec:
        return False
    signed = f"{t_str}.{raw_body.decode('utf-8', errors='replace')}".encode("utf-8")
    expected = hmac.new(private_key.encode("utf-8"), signed, hashlib.sha256).hexdigest().lower()
    return hmac.compare_digest(v1, expected)


# All Indonesian buyer-selectable payment channels (free choice!)
SUPPORTED_PAYMENT_METHODS: Dict[str, Dict[str, str]] = {
    "QRIS": {"label": "QRIS (GoPay / DANA / OVO / ShopeePay / Semua Bank)", "group": "QRIS", "tripay_code": "QRIS"},
    "BNIVA": {"label": "BNI Virtual Account", "group": "VA", "tripay_code": "BNIVA"},
    "BCAVA": {"label": "BCA Virtual Account", "group": "VA", "tripay_code": "BCAVA"},
    "BRIVA": {"label": "BRI Virtual Account", "group": "VA", "tripay_code": "BRIVA"},
    "MANDIRIVA": {"label": "Mandiri Virtual Account", "group": "VA", "tripay_code": "MANDIRIVA"},
    "BSIVA": {"label": "BSI Virtual Account", "group": "VA", "tripay_code": "BSIVA"},
    "OVO": {"label": "OVO E-Wallet", "group": "EWALLET", "tripay_code": "OVO"},
    "DANA": {"label": "DANA E-Wallet", "group": "EWALLET", "tripay_code": "DANA"},
    "SHOPEEPAY": {"label": "ShopeePay", "group": "EWALLET", "tripay_code": "SHOPEEPAY"},
    "GOPAY": {"label": "GoPay", "group": "EWALLET", "tripay_code": "QRIS"},
    "LINKAJA": {"label": "LinkAja", "group": "EWALLET", "tripay_code": "QRIS"},
    "ALFAMART": {"label": "Alfamart / Alfamidi", "group": "RETAIL", "tripay_code": "ALFAMART"},
    "INDOMARET": {"label": "Indomaret", "group": "RETAIL", "tripay_code": "INDOMARET"},
    "BANK_TRANSFER_BNI": {"label": "Transfer Bank Langsung (BNI — Bebas dari Bank/E-Wallet Mana Saja)", "group": "BANK", "tripay_code": "BNIVA"},
}


def normalize_payment_method(method: str | None) -> str:
    m = str(method or "QRIS").strip().upper()
    return m if m in SUPPORTED_PAYMENT_METHODS else "QRIS"


class PaymentManager:
    def __init__(self, settings: Settings, db: KazePlayDB):
        self.settings = settings
        self.db = db

    @property
    def active_provider(self) -> str:
        prov = (self.settings.payment_provider or "MOCK_QRIS").upper()
        if prov == "QIOSPAY" and self.settings.qiospay_api_key:
            return "QIOSPAY"
        if prov == "SAWERIA" and os.environ.get("SAWERIA_USERNAME", "").strip():
            return "SAWERIA"
        if prov == "TRIPAY" and self.settings.tripay_api_key and self.settings.tripay_private_key and self.settings.tripay_merchant_code:
            return "TRIPAY"
        if prov == "MAYAR" and self.settings.mayar_api_key:
            return "MAYAR"
        if prov == "STATIC_QRIS_DYNAMIC" and self.settings.static_qris_payload:
            return "STATIC_QRIS_DYNAMIC"
        if prov == "BANK_TRANSFER_BNI" and self.settings.bank_settlement_account:
            return "BANK_TRANSFER_BNI"
        return "MOCK_QRIS"

    def create_qris_invoice(self, order: Dict[str, Any], payment_method: str | None = None) -> Dict[str, Any]:
        """Create an invoice using the buyer's chosen Indonesian payment method (QRIS, VA, E-Wallet, Retail, or BNI)."""
        method = normalize_payment_method(payment_method)
        prov = self.active_provider
        if prov == "QIOSPAY":
            return self._create_qiospay_invoice(order, method)
        if prov == "SAWERIA":
            return self._create_saweria_invoice(order, method)
        # If buyer explicitly chooses Direct Bank Transfer and BNI is configured, honor it immediately!
        if method == "BANK_TRANSFER_BNI" and self.settings.bank_settlement_account and prov != "MOCK_QRIS":
            return self._create_bank_transfer_invoice(order, method)
        if prov == "TRIPAY":
            return self._create_tripay_qris(order, method)
        if prov == "MAYAR":
            return self._create_mayar_invoice(order, method)
        if prov == "STATIC_QRIS_DYNAMIC":
            if method in ("QRIS", "GOPAY", "OVO", "DANA", "SHOPEEPAY"):
                return self._create_static_dynamic_qris(order, method)
            if self.settings.bank_settlement_account:
                return self._create_bank_transfer_invoice(order, method)
            return self._create_static_dynamic_qris(order, method)
        if prov == "BANK_TRANSFER_BNI":
            return self._create_bank_transfer_invoice(order, method)
        return self._create_mock_qris(order, method)

    def _create_qiospay_invoice(self, order: Dict[str, Any], method: str = "QRIS") -> Dict[str, Any]:
        """Official QiosPay API v1 Dynamic QRIS (POST https://my.qiospay.com/v1/invoices)."""
        oid = order["order_id"]
        amt = max(1000, int(order["amount_idr"]))
        public_base = (self.settings.public_base_url or "https://kazeplay.vercel.app").rstrip("/")
        payload = {
            "order_id": oid,
            "amount": amt,
            "keterangan": f"{order['item_name'][:95]} ({oid})",
            "customer": {
                "name": order.get("buyer_name") or "Pelanggan KazePlay",
                "email": order.get("buyer_email") or "customer@kazeplay.id",
            },
            "callback_url": f"{public_base}/api/webhooks/qiospay",
            "redirect_url": f"{public_base}/?order={oid}",
            "expired_menit": 15,
            "metadata": {"order_id": oid, "sku": order["sku_or_pkg"], "method": method},
        }
        try:
            resp = requests.post(
                "https://my.qiospay.com/v1/invoices",
                headers={
                    "x-api-key": self.settings.qiospay_api_key,
                    "Content-Type": "application/json",
                },
                json=payload,
                timeout=15,
            )
            data = resp.json() if resp.content else {}
            d = data.get("data") if isinstance(data.get("data"), dict) else {}
            if resp.status_code in (200, 201) and d.get("id"):
                ref = str(d.get("id") or "")
                pay_url = str(d.get("pay_url") or "")
                qr_str = str(d.get("qris_content") or "")
                qr_img = str(d.get("qr_image_url") or "")
                if qr_img and "?" not in qr_img:
                    qr_img = f"{qr_img}?size=480"
                elif not qr_img and qr_str:
                    qr_img = qr_image_url_for_string(qr_str)
                total_amt = int(d.get("total_amount") or amt)
                unique_code = int(d.get("unique_code") or max(0, total_amt - amt))
                self.db.attach_payment_details(oid, ref, pay_url, qr_str, exact_amount_idr=total_amt)
                return {
                    "ok": True,
                    "provider": "QIOSPAY",
                    "payment_method": method,
                    "payment_method_label": SUPPORTED_PAYMENT_METHODS[method]["label"],
                    "provider_ref": ref,
                    "payment_url": pay_url,
                    "qr_string": qr_str,
                    "qr_image_url": qr_img,
                    "unique_code": unique_code,
                    "exact_amount_idr": total_amt,
                    "base_amount_idr": amt,
                    "expires_at": str(d.get("expires_at") or ""),
                    "sandbox": False,
                }
            err_msg = (data.get("error") or {}).get("message") if isinstance(data.get("error"), dict) else str(data)
            return {"ok": False, "provider": "QIOSPAY", "error": err_msg or f"QiosPay HTTP {resp.status_code}"}
        except Exception as exc:
            logger.warning("QiosPay create_invoice error: %s", exc)
            return {"ok": False, "provider": "QIOSPAY", "error": str(exc)}

    def _create_saweria_invoice(self, order: Dict[str, Any], method: str = "QRIS") -> Dict[str, Any]:
        """Broker-style Saweria Gateway Checkout (QRIS / GoPay / DANA / OVO / LinkAja) with HMAC-SHA256 Webhook."""
        oid = order["order_id"]
        amt = int(order["amount_idr"])
        user = os.environ.get("SAWERIA_USERNAME", "kazeplay").strip().lstrip("@") or "kazeplay"
        saweria_url = f"https://saweria.co/{urllib.parse.quote(user)}"
        ref = f"SAWERIA_{oid}"
        self.db.attach_payment_details(oid, ref, saweria_url, saweria_url, exact_amount_idr=amt)
        return {
            "ok": True,
            "provider": "SAWERIA",
            "payment_method": method,
            "payment_method_label": SUPPORTED_PAYMENT_METHODS[method]["label"],
            "provider_ref": ref,
            "payment_url": saweria_url,
            "saweria_url": saweria_url,
            "qr_string": saweria_url,
            "qr_image_url": qr_image_url_for_string(saweria_url),
            "unique_code": 0,
            "exact_amount_idr": amt,
            "sandbox": False,
        }

    def _create_static_dynamic_qris(self, order: Dict[str, Any], method: str = "QRIS") -> Dict[str, Any]:
        """Self-hosted 0%-fee Dynamic QRIS with collision-free exact nominal + EMVCo Tag 54 & CRC16-CCITT!"""
        oid = order["order_id"]
        exact_amt = self.db.allocate_unique_amount(int(order["amount_idr"]))
        unique_code = max(0, exact_amt - int(order["amount_idr"]))
        dyn_qr = convert_static_qris_to_dynamic(self.settings.static_qris_payload, exact_amt)
        qr_png = render_qris_png(dyn_qr, oid)
        qr_img_url = (
            f"{self.settings.public_base_url}/media/{os.path.basename(qr_png)}"
            if qr_png
            else qr_image_url_for_string(dyn_qr)
        )
        ref = f"QRISDYN_{oid}_{unique_code}"
        pay_url = f"{self.settings.public_base_url}/?order={oid}"
        self.db.attach_payment_details(oid, ref, pay_url, dyn_qr, exact_amount_idr=exact_amt)
        return {
            "ok": True,
            "provider": "STATIC_QRIS_DYNAMIC",
            "payment_method": method,
            "payment_method_label": SUPPORTED_PAYMENT_METHODS[method]["label"],
            "provider_ref": ref,
            "payment_url": pay_url,
            "qr_string": dyn_qr,
            "qr_image_path": qr_png,
            "qr_image_url": qr_img_url,
            "unique_code": unique_code,
            "exact_amount_idr": exact_amt,
            "bank_name": self.settings.bank_settlement_name,
            "bank_account": self.settings.bank_settlement_account,
            "bank_holder": self.settings.bank_settlement_holder,
            "auto_mutation_enabled": True,
            "sandbox": False,
        }

    def _create_bank_transfer_invoice(self, order: Dict[str, Any], method: str = "BANK_TRANSFER_BNI") -> Dict[str, Any]:
        """Direct Bank Transfer (e.g. BNI) with collision-free unique 3-digit code for 3-sec Auto-Mutation match!"""
        oid = order["order_id"]
        exact_amt = self.db.allocate_unique_amount(int(order["amount_idr"]))
        unique_code = max(0, exact_amt - int(order["amount_idr"]))
        bank_name = self.settings.bank_settlement_name or "BNI"
        acct = self.settings.bank_settlement_account
        holder = self.settings.bank_settlement_holder or self.settings.brand_name
        ref = f"{bank_name}_{oid}_{unique_code}"
        pay_url = f"{self.settings.public_base_url}/?order={oid}"
        instructions = f"Transfer tepat Rp {exact_amt:,}".replace(",", ".") + f" ke {bank_name} {acct} a.n. {holder} (kode unik +{unique_code} — auto-verifikasi 3 detik!)"
        self.db.attach_payment_details(oid, ref, pay_url, instructions, exact_amount_idr=exact_amt)
        return {
            "ok": True,
            "provider": "BANK_TRANSFER_BNI",
            "payment_method": method,
            "payment_method_label": SUPPORTED_PAYMENT_METHODS[method]["label"],
            "provider_ref": ref,
            "payment_url": pay_url,
            "qr_string": instructions,
            "bank_name": bank_name,
            "bank_account": acct,
            "bank_holder": holder,
            "unique_code": unique_code,
            "exact_amount_idr": exact_amt,
            "auto_mutation_enabled": True,
            "sandbox": False,
        }

    def _create_mock_qris(self, order: Dict[str, Any], method: str = "QRIS") -> Dict[str, Any]:
        oid = order["order_id"]
        amt = int(order["amount_idr"])
        ref = f"MOCK_{oid}"
        pay_url = f"{self.settings.public_base_url}/api/payments/mock-pay/{oid}"
        qr_str = f"00020101021226370016ID.KAZEPLAY.MOCK0115{oid}5405{amt}5802ID5908KAZEPLAY6304MOCK"
        self.db.attach_payment_details(oid, ref, pay_url, qr_str)
        return {
            "ok": True,
            "provider": "MOCK_QRIS",
            "payment_method": method,
            "payment_method_label": SUPPORTED_PAYMENT_METHODS[method]["label"],
            "provider_ref": ref,
            "payment_url": pay_url,
            "qr_string": qr_str,
            "qr_image_url": qr_image_url_for_string(qr_str) if method in ("QRIS", "GOPAY", "OVO", "DANA", "SHOPEEPAY") else "",
            "va_number": f"8808{oid[-8:]}" if SUPPORTED_PAYMENT_METHODS[method]["group"] in ("VA", "RETAIL") else "",
            "sandbox": True,
        }

    def _create_tripay_qris(self, order: Dict[str, Any], method: str = "QRIS") -> Dict[str, Any]:
        base = "https://tripay.co.id/api-sandbox" if self.settings.tripay_sandbox else "https://tripay.co.id/api"
        oid = order["order_id"]
        amt = int(order["amount_idr"])
        tripay_channel = SUPPORTED_PAYMENT_METHODS[method]["tripay_code"]
        sig = tripay_create_signature(
            self.settings.tripay_merchant_code, oid, amt, self.settings.tripay_private_key
        )
        payload = {
            "method": tripay_channel,
            "merchant_ref": oid,
            "amount": amt,
            "customer_name": order.get("buyer_name") or "KazePlay Customer",
            "customer_email": order.get("buyer_email") or "customer@kazeplay.local",
            "customer_phone": "080000000000",
            "order_items": [
                {
                    "sku": order["sku_or_pkg"],
                    "name": order["item_name"][:80],
                    "price": amt,
                    "quantity": 1,
                }
            ],
            "callback_url": f"{self.settings.public_base_url}/api/webhooks/tripay",
            "return_url": f"{self.settings.public_base_url}/?order={oid}",
            "expired_time": int(time.time()) + 3600,
            "signature": sig,
        }
        try:
            resp = requests.post(
                f"{base}/v2/transaction/create",
                headers={"Authorization": f"Bearer {self.settings.tripay_api_key}"},
                json=payload,
                timeout=15,
            )
            data = resp.json()
            if data.get("success") and isinstance(data.get("data"), dict):
                d = data["data"]
                ref = str(d.get("reference") or "")
                pay_url = str(d.get("checkout_url") or "")
                qr_str = str(d.get("qr_string") or d.get("qr_url") or "")
                pay_code = str(d.get("pay_code") or "")
                self.db.attach_payment_details(oid, ref, pay_url, qr_str or pay_code)
                return {
                    "ok": True,
                    "provider": "TRIPAY",
                    "payment_method": method,
                    "payment_method_label": SUPPORTED_PAYMENT_METHODS[method]["label"],
                    "provider_ref": ref,
                    "payment_url": pay_url,
                    "qr_string": qr_str,
                    "qr_image_url": str(d.get("qr_url") or (qr_image_url_for_string(qr_str) if qr_str else "")),
                    "va_number": pay_code,
                    "instructions": d.get("instructions") or [],
                    "sandbox": self.settings.tripay_sandbox,
                }
            return {"ok": False, "provider": "TRIPAY", "error": data.get("message", "Tripay create failed")}
        except Exception as exc:
            logger.warning("Tripay create_qris_invoice error: %s", exc)
            return {"ok": False, "provider": "TRIPAY", "error": str(exc)}

    def _create_mayar_invoice(self, order: Dict[str, Any], method: str = "QRIS") -> Dict[str, Any]:
        oid = order["order_id"]
        amt = int(order["amount_idr"])
        payload = {
            "name": order.get("buyer_name") or "KazePlay Customer",
            "email": order.get("buyer_email") or "customer@kazeplay.local",
            "amount": amt,
            "mobile": "080000000000",
            "redirectUrl": f"{self.settings.public_base_url}/?order={oid}",
            "description": f"{order['item_name']} ({oid})",
            "extraData": {"noCustomer": oid, "idProd": order["sku_or_pkg"], "method": method},
        }
        try:
            resp = requests.post(
                "https://api.mayar.id/hl/v1/payment/create",
                headers={"Authorization": f"Bearer {self.settings.mayar_api_key}"},
                json=payload,
                timeout=15,
            )
            data = resp.json()
            d = data.get("data") if isinstance(data.get("data"), dict) else {}
            pay_url = str(d.get("link") or d.get("paymentUrl") or "")
            ref = str(d.get("id") or d.get("transactionId") or "")
            if pay_url:
                self.db.attach_payment_details(oid, ref, pay_url, "")
                return {
                    "ok": True,
                    "provider": "MAYAR",
                    "payment_method": method,
                    "payment_method_label": SUPPORTED_PAYMENT_METHODS[method]["label"],
                    "provider_ref": ref,
                    "payment_url": pay_url,
                    "qr_string": "",
                    "sandbox": False,
                }
            return {"ok": False, "provider": "MAYAR", "error": data.get("messages") or str(data)}
        except Exception as exc:
            logger.warning("Mayar create_invoice error: %s", exc)
            return {"ok": False, "provider": "MAYAR", "error": str(exc)}

    def check_remote_payment_status(self, order: Dict[str, Any]) -> Optional[str]:
        """Poll Tripay/Mayar for PENDING order reconciliation after server outage/Wi-Fi drop."""
        prov = str(order.get("provider") or "").upper()
        ref = str(order.get("provider_ref") or "").strip()
        if not ref or prov == "MOCK_QRIS":
            return None
        try:
            if prov == "QIOSPAY" and self.settings.qiospay_api_key:
                lookup_id = str(order.get("order_id") or ref).strip()
                resp = requests.get(
                    f"https://my.qiospay.com/v1/invoices/{urllib.parse.quote(lookup_id, safe='')}",
                    headers={"x-api-key": self.settings.qiospay_api_key},
                    timeout=12,
                )
                d = (resp.json() or {}).get("data") or {}
                if str(d.get("status") or "").lower() == "paid":
                    return "PAID"
            elif prov == "TRIPAY" and self.settings.tripay_api_key:
                base = "https://tripay.co.id/api-sandbox" if self.settings.tripay_sandbox else "https://tripay.co.id/api"
                resp = requests.get(
                    f"{base}/v2/transaction/detail",
                    headers={"Authorization": f"Bearer {self.settings.tripay_api_key}"},
                    params={"reference": ref},
                    timeout=12,
                )
                d = (resp.json() or {}).get("data") or {}
                if str(d.get("status") or "").upper() == "PAID":
                    return "PAID"
            elif prov == "MAYAR" and self.settings.mayar_api_key:
                resp = requests.get(
                    f"https://api.mayar.id/hl/v1/invoice/{ref}",
                    headers={"Authorization": f"Bearer {self.settings.mayar_api_key}"},
                    timeout=12,
                )
                d = (resp.json() or {}).get("data") or {}
                if str(d.get("status") or "").lower() in ("paid", "success", "settled"):
                    return "PAID"
        except Exception as exc:
            logger.debug("Reconcile status check skipped for %s: %s", order.get("order_id"), exc)
        return None

    def reconcile_pending_orders(self, on_paid_callback: Callable[[Dict[str, Any]], None]) -> int:
        """Recover any orders paid while the home server was temporarily offline."""
        recovered = 0
        for order in self.db.list_pending_orders(max_age_hours=48):
            st = self.check_remote_payment_status(order)
            if st == "PAID":
                paid_order = self.db.mark_order_paid(order["order_id"])
                if paid_order:
                    recovered += 1
                    try:
                        on_paid_callback(paid_order)
                    except Exception as exc:
                        logger.error("Delivery callback failed during reconciliation for %s: %s", order["order_id"], exc)
        return recovered
