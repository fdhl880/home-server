#!/usr/bin/env python3
"""
KazePlay HP Server Auto-Mutation Listener (100% Free Alternative to Tasker/MacroDroid!).
Runs right alongside KazePlay on Termux (requires `pkg install termux-api` + Termux:API app).
Every 3 seconds, reads incoming Indonesian payment notifications from:
  - DANA / DANA Bisnis
  - GoPay / GoPay Merchant
  - BNI Mobile / wondr by BNI
  - OVO / ShopeePay / BCA / BRI / Mandiri / SeaBank
Filters strictly for INCOMING credit notifications (ignores outgoing transfers!),
extracts the exact unique Rupiah nominal via regex (e.g. `Rp 29.317` -> `29317`),
signs the payload with HMAC-SHA256, and fires POST /api/webhooks/mutation so the
buyer's checkout page automatically flips to LUNAS in 3 seconds with 0% gateway fee!
"""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import os
import re
import subprocess
import time
from typing import Any, Dict, List, Optional, Set

import requests

from core.config import get_settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] mutation-listener: %(message)s")
logger = logging.getLogger("kazeplay.mutation_listener")

PAYMENT_PACKAGE_HINTS = (
    "dana",
    "gojek",
    "gopay",
    "bni",
    "wondr",
    "ovo",
    "shopee",
    "bca",
    "bri",
    "mandiri",
    "livin",
    "seabank",
    "jago",
    "qris",
    "linkaja",
    "bsi",
)

CREDIT_KEYWORDS = (
    "berhasil diterima",
    "diterima",
    "dana masuk",
    "uang masuk",
    "pembayaran masuk",
    "transaksi masuk",
    "kredit",
    "credit",
    "received",
    "menerima",
    "masuk sebesar",
    "pembayaran qris",
    "saldo bertambah",
)

DEBIT_EXCLUSIONS = (
    "berhasil mengirim",
    "berhasil transfer ke",
    "transfer berhasil ke",
    "pembayaran ke ",
    "bayar ke ",
    "tarik tunai",
    "penarikan",
    "debit ",
    "terpotong",
    "beli pulsa",
)


def is_incoming_payment_notification(package_name: str, title: str, content: str) -> bool:
    pkg = (package_name or "").lower()
    blob = f"{title or ''} {content or ''}".lower()
    if not any(h in pkg or h in blob for h in PAYMENT_PACKAGE_HINTS):
        return False
    if any(bad in blob for bad in DEBIT_EXCLUSIONS):
        return False
    return any(ok in blob for ok in CREDIT_KEYWORDS)


def extract_rupiah_amount(text: str) -> Optional[int]:
    """
    Accurately extract Indonesian Rupiah integer amount from banking/e-wallet notifications.
    Handles: 'Rp 50.012', 'Rp50,012', 'IDR 29.317,00', 'Rp 115.420.00'.
    """
    if not text:
        return None
    patterns = [
        r"(?:rp\.?|idr)\s*([0-9]{1,3}(?:[.,][0-9]{3})+)(?:[.,]00)?\b",
        r"(?:rp\.?|idr)\s*([0-9]{4,9})(?:[.,]00)?\b",
        r"(?:sebesar|nominal|senilai|masuk)\s*(?:rp\.?|idr)?\s*([0-9]{1,3}(?:[.,][0-9]{3})+)\b",
    ]
    for pat in patterns:
        m = re.search(pat, text, flags=re.IGNORECASE)
        if m:
            digits = re.sub(r"[^0-9]", "", m.group(1))
            if digits:
                val = int(digits)
                if 1000 <= val <= 50_000_000:
                    return val
    return None


def poll_termux_notifications() -> List[Dict[str, Any]]:
    try:
        out = subprocess.check_output(["termux-notification-list"], text=True, timeout=8)
        data = json.loads(out)
        return data if isinstance(data, list) else []
    except Exception:
        return []


def post_mutation_webhook(
    endpoint: str,
    secret: str,
    *,
    app_name: str,
    nominal: int,
    raw_text: str,
) -> bool:
    payload = {
        "app": app_name[:60],
        "nominal": int(nominal),
        "text": raw_text[:300],
        "timestamp": int(time.time()),
    }
    raw_body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    sig = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest() if secret else ""
    try:
        r = requests.post(
            endpoint,
            data=raw_body,
            headers={
                "Content-Type": "application/json",
                "X-Mutation-Signature": sig,
                "X-Mutation-Secret": secret,
            },
            timeout=10,
        )
        return r.status_code == 200
    except Exception as exc:
        logger.warning("Webhook POST failed: %s", exc)
        return False


def main() -> None:
    cfg = get_settings()
    local_url = f"http://127.0.0.1:{cfg.port}/api/webhooks/mutation"
    secret = os.environ.get("MUTATION_WEBHOOK_SECRET", cfg.admin_api_key).strip()
    seen: Set[str] = set()
    logger.info("KazePlay Auto-Mutation Listener active -> %s (polling every 3s)", local_url)

    while True:
        notifs = poll_termux_notifications()
        for n in notifs:
            pkg = str(n.get("packageName") or "")
            title = str(n.get("title") or "")
            content = str(n.get("content") or "")
            nid = f"{pkg}:{n.get('id')}:{n.get('when')}:{content[:40]}"
            if nid in seen:
                continue
            if not is_incoming_payment_notification(pkg, title, content):
                continue
            amt = extract_rupiah_amount(f"{title} {content}")
            if not amt:
                continue
            seen.add(nid)
            if len(seen) > 500:
                seen = set(list(seen)[-250:])
            logger.info("Incoming payment detected [%s]: Rp %s", pkg, f"{amt:,}".replace(",", "."))
            ok = post_mutation_webhook(local_url, secret, app_name=pkg, nominal=amt, raw_text=f"{title} - {content}")
            logger.info("Auto-lunas dispatch result: %s", "OK" if ok else "RETRY/FAIL")
        time.sleep(3)


if __name__ == "__main__":
    main()
