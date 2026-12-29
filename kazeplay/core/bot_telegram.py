"""
KazePlay Interactive Telegram Bot — 24/7 Storefront, Self-Serve Advertising,
Referral Tracker, Auto-Delivery, and Admin Control Panel.
Uses resilient long-polling with automatic backoff (zero external bot library bloat!).
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import html
import json
import logging
import os
import secrets
import threading
import time
from typing import Any, Callable, Dict, List, Optional

import requests

from core.config import MEDIA_DIR, Settings
from core.db import DEFAULT_AD_PACKAGES, KazePlayDB, get_ad_package
from core.digital_factory import ensure_product_packs, generate_promo_card_png
from core.events import get_active_event
from core.moderation import moderate_ad_submission
from core.payments import PaymentManager
from core.radar import fetch_live_free_games
from core.social_hub import SocialHub

logger = logging.getLogger("kazeplay.bot")


def _rp(val: int) -> str:
    return f"Rp {int(val):,}".replace(",", ".")


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def _hkdf_sha256_32(ikm: bytes, info: bytes) -> bytes:
    salt = b"kaze-atelier-crypto-salt-v1-2027"
    prk = hmac.new(salt, ikm, hashlib.sha256).digest()
    return hmac.new(prk, info + b"\x01", hashlib.sha256).digest()


def _resolve_license_master_secret(settings: Settings) -> str:
    candidates = [
        os.environ.get("LICENSE_SIGNING_SECRET", ""),
        os.environ.get("ADMIN_QA_CODE", ""),
        os.environ.get("ADMIN_API_KEY", "") or settings.admin_api_key,
        os.environ.get("ENV_SYNC_PIN", ""),
        os.environ.get("QIOSPAY_PRIVATE_KEY", "") or settings.qiospay_private_key,
        os.environ.get("TELEGRAM_BOT_TOKEN", "") or settings.telegram_bot_token,
    ]
    for c in candidates:
        v = str(c or "").strip()
        if len(v) >= 12:
            return v
    return ""


def issue_kaze_license_token(settings: Settings, order_id: str, sku: str) -> tuple[str, str]:
    """Issue RFC 5869 HKDF-SHA256 KAZE1.* license token + export seal (100% compatible with web/api/_crypto_license.js)."""
    master = _resolve_license_master_secret(settings)
    oid = str(order_id or "").strip().upper()
    sku_clean = str(sku or "PACK_SULTAN_ALL_ACCESS").strip().upper()
    if not master or not oid:
        return "", ""
    ikm = master.encode("utf-8")
    lic_key = _hkdf_sha256_32(ikm, b"kaze-atelier/license-hmac-v1")
    seal_key = _hkdf_sha256_32(ikm, b"kaze-atelier/export-seal-v1")

    is_wl = sku_clean == "PACK_AGENCY_WHITELABEL"
    is_pass = is_wl or sku_clean == "PACK_SULTAN_ALL_ACCESS"
    scope = "ALL" if is_pass else sku_clean
    now_ms = int(time.time() * 1000)
    exp_ms = now_ms + (30 * 86400 * 1000 if scope == "ALL" else 365 * 86400 * 1000)
    payload = {
        "v": 1,
        "iss": "kazeplay",
        "oid": oid,
        "sku": sku_clean,
        "scope": scope,
        "wl": 1 if is_wl else 0,
        "qa": 0,
        "iat": now_ms,
        "exp": exp_ms,
        "jti": secrets.token_hex(10),
    }
    body = _b64url(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = _b64url(hmac.new(lic_key, f"KAZE1.{body}".encode("utf-8"), hashlib.sha256).digest())
    seal = "KP-" + hmac.new(seal_key, f"{oid}|{sku_clean}".encode("utf-8"), hashlib.sha256).hexdigest()[:16].upper()
    return f"KAZE1.{body}.{sig}", seal


class KazePlayTelegramBot:
    def __init__(
        self,
        settings: Settings,
        db: KazePlayDB,
        payments: PaymentManager,
        social: SocialHub,
        on_order_paid: Optional[Callable[[Dict[str, Any]], None]] = None,
    ):
        self.settings = settings
        self.db = db
        self.payments = payments
        self.social = social
        self.on_order_paid = on_order_paid
        self._offset = 0
        self._stop_event = threading.Event()
        self._bot_username = ""
        self._ad_draft_state: Dict[str, str] = {}  # chat_id -> selected ad package_code
        self.last_heartbeat_ts: float = 0.0
        self.online: bool = False

    @property
    def api_base(self) -> str:
        return f"https://api.telegram.org/bot{self.settings.telegram_bot_token}"

    def _call(self, method: str, payload: Optional[Dict[str, Any]] = None, files: Any = None, timeout: int = 20) -> Dict[str, Any]:
        if not self.settings.telegram_bot_token:
            return {"ok": False, "description": "Missing TELEGRAM_BOT_TOKEN"}
        try:
            if files:
                r = requests.post(f"{self.api_base}/{method}", data=payload or {}, files=files, timeout=timeout)
            else:
                r = requests.post(f"{self.api_base}/{method}", json=payload or {}, timeout=timeout)
            return r.json()
        except Exception as exc:
            logger.debug("Telegram API %s error: %s", method, exc)
            return {"ok": False, "description": str(exc)}

    def verify_bot(self) -> Dict[str, Any]:
        res = self._call("getMe", timeout=10)
        if res.get("ok") and isinstance(res.get("result"), dict):
            self._bot_username = str(res["result"].get("username") or "")
            self.online = True
            self.last_heartbeat_ts = time.time()
        return res

    def send_message(self, chat_id: str | int, text: str, reply_markup: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        payload: Dict[str, Any] = {
            "chat_id": str(chat_id),
            "text": text[:4000],
            "parse_mode": "HTML",
            "disable_web_page_preview": True,
        }
        if reply_markup:
            payload["reply_markup"] = reply_markup
        return self._call("sendMessage", payload)

    def send_document(self, chat_id: str | int, file_path: str, caption: str = "") -> Dict[str, Any]:
        if not file_path or not os.path.exists(file_path):
            return {"ok": False, "description": "File not found"}
        with open(file_path, "rb") as fh:
            return self._call(
                "sendDocument",
                payload={"chat_id": str(chat_id), "caption": caption[:1000], "parse_mode": "HTML"},
                files={"document": (os.path.basename(file_path), fh)},
                timeout=45,
            )

    def send_photo(
        self,
        chat_id: str | int,
        image_path: str,
        caption: str = "",
        reply_markup: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        if not image_path or not os.path.exists(image_path):
            return {"ok": False, "description": "Photo not found"}
        payload: Dict[str, Any] = {"chat_id": str(chat_id), "caption": caption[:1000], "parse_mode": "HTML"}
        if reply_markup:
            payload["reply_markup"] = json.dumps(reply_markup)
        with open(image_path, "rb") as fh:
            return self._call(
                "sendPhoto",
                payload=payload,
                files={"photo": (os.path.basename(image_path), fh)},
                timeout=30,
            )

    def send_video(
        self,
        chat_id: str | int,
        video_path: str,
        caption: str = "",
    ) -> Dict[str, Any]:
        if not video_path or not os.path.exists(video_path):
            return {"ok": False, "description": "Video not found"}
        with open(video_path, "rb") as fh:
            return self._call(
                "sendVideo",
                payload={"chat_id": str(chat_id), "caption": caption[:1000], "parse_mode": "HTML", "supports_streaming": "true"},
                files={"video": (os.path.basename(video_path), fh, "video/mp4")},
                timeout=60,
            )

    def notify_admin(self, text: str) -> None:
        if self.settings.telegram_admin_chat_id:
            self.send_message(self.settings.telegram_admin_chat_id, text)

    # ---------- Shared 1-Jalur Fulfillment Engine (Called by Webhooks, Bot Sandbox & Reconciliation Worker) ----------
    def deliver_paid_order(self, order: Dict[str, Any]) -> Dict[str, Any]:
        """Automatically fulfill a PAID order (Digital Template ZIP or Self-Serve Multi-Social Ad)."""
        oid = order["order_id"]
        otype = order["order_type"]
        buyer_cid = str(order.get("buyer_telegram_id") or "")

        if otype == "DIGITAL_PRODUCT":
            ensure_product_packs(self.db)
            prod = self.db.get_product(order["sku_or_pkg"])
            pack_path = (prod or {}).get("pack_file_path", "")
            canva_url = (prod or {}).get("canva_url", "")
            dl_url = f"{self.settings.public_base_url}/api/download/{order['download_token']}"
            safe_item = html.escape(str(order["item_name"]))
            safe_buyer = html.escape(str(order.get("buyer_name") or "Customer"))
            if buyer_cid:
                canva_line = f"\n🎨 <b>Link Canva Editable:</b> {html.escape(canva_url)}" if canva_url else ""
                self.send_message(
                    buyer_cid,
                    f"✅ <b>PEMBAYARAN LUNAS — {oid}</b>\n\n"
                    f"📦 Produk: <b>{safe_item}</b>\n"
                    f"💰 Nominal: <b>{_rp(order['amount_idr'])}</b>\n"
                    f"⬇️ Link Download Cadangan: {dl_url}{canva_line}\n\n"
                    f"<i>File paket lengkap (.PPTX + IG Feed/Story + Poster A4) sedang dikirim tepat di bawah pesan ini!</i>",
                )
                if pack_path and os.path.exists(pack_path):
                    self.send_document(buyer_cid, pack_path, caption=f"🎁 Paket {safe_item} — KazePlay")
            self.db.mark_order_delivered(oid)
            # Trigger 1-of-1 Sold-Out & Auto-Restock Vault Engine!
            vault_note = ""
            try:
                from core.vault_engine import mark_edition_sold_and_restock
                vres = mark_edition_sold_and_restock(
                    self.db,
                    sku=order["sku_or_pkg"],
                    order_id=oid,
                    buyer_name=str(order.get("buyer_name") or "Kolektor"),
                    item_name=str(order["item_name"]),
                )
                if vres.get("restocked"):
                    se = vres["sold_edition"]
                    pe = vres["promoted_edition"]
                    vault_note = f"\n🏛️ Vault: <code>{se['edition_code']}</code> → <b>SOLD OUT</b> | Auto-Restock: <code>{pe['edition_code']}</code> ({pe['style_label']})"
            except Exception:
                pass
            self.notify_admin(
                f"💰 <b>[ORDER DIGITAL LUNAS]</b>\n"
                f"🆔 <code>{oid}</code> | {_rp(order['amount_idr'])}\n"
                f"📦 {safe_item}\n"
                f"👤 {safe_buyer} | Auto-delivered ✅{vault_note}"
            )
            return {"ok": True, "type": "DIGITAL_PRODUCT", "download_url": dl_url}

        if otype == "AD_CAMPAIGN":
            camp = self.db.get_ad_by_order(oid)
            if not camp:
                return {"ok": False, "error": "Ad campaign not found"}
            channels = json.loads(camp.get("channels_json") or "[]")
            tracked_url = f"{self.settings.public_base_url}/r/{camp['campaign_id']}" if camp.get("target_url") else self.settings.public_base_url
            safe_title = html.escape(str(camp["title"]))
            safe_body = html.escape(str(camp["body"]))

            # Prefer advertiser's verified uploaded banner image; otherwise generate clean agency ad card PNG
            custom_banner_rel = str(camp.get("banner_image_url") or "").strip()
            custom_banner_path = ""
            if custom_banner_rel.startswith("/media/"):
                cand = os.path.join(MEDIA_DIR, os.path.basename(custom_banner_rel))
                if os.path.exists(cand):
                    custom_banner_path = cand

            if custom_banner_path:
                promo_png = custom_banner_path
            else:
                promo_png = generate_promo_card_png(
                    title=camp["title"],
                    subtitle=camp["body"][:120],
                    badge="SPONSORED • KAZEPLAY ADS",
                    price_text="KLIK LINK UNTUK INFO",
                    accent_hex="#D97706",
                    out_path=os.path.join(MEDIA_DIR, f"{camp['campaign_id']}.png"),
                )
            public_img_url = (
                f"{self.settings.public_base_url}/media/{os.path.basename(promo_png)}"
                if promo_png and os.path.exists(promo_png)
                else ""
            )
            ad_body = f"{camp['body']}\n\nInfo lengkap: {tracked_url}" if camp.get("target_url") else camp["body"]
            ad_body += (
                f"\n\nIklan mitra resmi {self.settings.brand_name}. "
                f"Mau usahamu atau eventmu tampil di seluruh jaringan media kami mulai Rp 20rb? Cek {self.settings.public_base_url}"
            )
            # Auto-generate Dedicated Client Brand Motion Graphics 9:16 MP4 Ad Video (1-to-1 synced with /iklan!)
            motion_mp4 = None
            try:
                from core.video_factory import generate_motion_graphic_ad_video
                raw_preset = str(camp.get("motion_preset") or "").strip()
                client_preset = raw_preset if raw_preset.startswith("client_") else "client_keynote"
                mres = generate_motion_graphic_ad_video(
                    title=camp["title"],
                    subtitle=camp["body"][:220],
                    brand=camp.get("advertiser_name") or "BRAND MITRA",
                    cta=tracked_url.replace("https://", "")[:34] or "KAZEPLAY.VERCEL.APP",
                    style_preset=client_preset,
                    accent_hex=str(camp.get("accent_hex") or ""),
                    poster_path=promo_png if promo_png and os.path.exists(promo_png) else None,
                    out_path=os.path.join(MEDIA_DIR, f"{camp['campaign_id']}_motion.mp4"),
                    duration_sec=14.0,
                    aspect="9:16",
                )
                if mres.get("ok") and mres.get("video_path"):
                    motion_mp4 = mres["video_path"]
            except Exception:
                pass

            disp = self.social.broadcast(
                post_type="PAID_PROMOTE_AD",
                title=f"[SPONSORED] {camp['title']}",
                text=ad_body,
                target_url=tracked_url,
                image_path=promo_png,
                image_url=public_img_url,
                video_path=motion_mp4,
                platforms=channels,
                pin_telegram=bool(camp.get("pin_post")),
                cta_label="Kunjungi Mitra",
            )
            tg_msg_id = int((disp.get("telegram") or {}).get("message_id") or 0)
            self.db.mark_ad_published(
                camp["campaign_id"],
                duration_hours=int(camp.get("duration_hours") or 24),
                telegram_message_id=tg_msg_id,
                dispatch_results=disp,
            )
            self.db.mark_order_delivered(oid)

            ok_plats = [k.upper() for k, v in disp.items() if isinstance(v, dict) and v.get("ok")]
            banner_note = " + Banner Web KazePlay aktif!" if camp.get("web_banner") else ""
            if buyer_cid:
                self.send_message(
                    buyer_cid,
                    f"✅ <b>IKLAN KAMU SUDAH TAYANG OTOMATIS!</b>\n\n"
                    f"🆔 Campaign: <code>{camp['campaign_id']}</code> (Order <code>{oid}</code>)\n"
                    f"📣 Judul: <b>{safe_title}</b>\n"
                    f"📡 Kanal tayang: <b>{', '.join(ok_plats) if ok_plats else 'Antrean Server / Web Banner'}</b>{banner_note}\n"
                    f"🔗 Link Terlacak (Click Tracker): <code>{tracked_url}</code>\n"
                    f"⏱️ Durasi aktif: <b>{camp['duration_hours']} jam</b> — laporan jumlah klik otomatis dikirim saat tayang selesai!",
                )
            self.notify_admin(
                f"📣 <b>[PAID PROMOTE LUNAS & TAYANG]</b>\n"
                f"🆔 <code>{camp['campaign_id']}</code> | {_rp(order['amount_idr'])}\n"
                f"📌 {safe_title}\n"
                f"📡 Sent: {', '.join(ok_plats) or 'Web Banner'}"
            )
            # Also auto-generate 9:16 Vertical Kit (TikTok / IG Reels / WA Story) & deliver to Admin for 1-tap upload!
            try:
                from core.digital_factory import generate_vertical_reel_ad_png
                reel_png = generate_vertical_reel_ad_png(
                    title=camp["title"],
                    subtitle=camp["body"][:130],
                    badge="SPONSORED • KAZEPLAY",
                    cta_text="KLIK LINK DI BIO  >",
                    out_path=os.path.join(MEDIA_DIR, f"{camp['campaign_id']}_9x16.png"),
                )
                if reel_png and os.path.exists(reel_png) and self.settings.telegram_admin_chat_id:
                    self.send_photo(
                        self.settings.telegram_admin_chat_id,
                        reel_png,
                        caption=(
                            f"📱 <b>KIT TIKTOK / IG REELS / WA STORY (9:16 SIAP UPLOAD)</b>\n"
                            f"Judul: {safe_title}\n"
                            f"Caption: {safe_body[:250]}\n"
                            f"Link: {tracked_url}\n"
                            f"#KazePlayAds #PromoIndonesia"
                        ),
                    )
            except Exception:
                pass
            return {"ok": True, "type": "AD_CAMPAIGN", "campaign_id": camp["campaign_id"], "tracked_url": tracked_url, "image_url": public_img_url, "dispatch": disp}

        return {"ok": False, "error": f"Unknown order_type {otype}"}

    def notify_manual_transfer_confirmation(
        self,
        order: Dict[str, Any],
        note: str = "",
        proof_path: str = "",
    ) -> None:
        """Send 1-tap Telegram Admin alert (with actual transfer receipt photo if uploaded!)."""
        if not self.settings.telegram_admin_chat_id:
            return
        safe_item = html.escape(str(order.get("item_name") or ""))
        safe_buyer = html.escape(str(order.get("buyer_name") or "Customer"))
        safe_note = html.escape(str(note or "-")[:200])
        caption = (
            f"🧾 <b>[BUKTI TRANSFER WEB MASUK]</b>\n"
            f"🆔 Order: <code>{order['order_id']}</code>\n"
            f"💰 Nominal: <b>{_rp(order['amount_idr'])}</b>\n"
            f"📦 Item: {safe_item}\n"
            f"👤 Pembeli: {safe_buyer}\n"
            f"📝 Catatan: {safe_note}\n\n"
            f"<i>Cek kecocokan struk dengan mutasi GoPay Merchant / BNI lalu tap tombol di bawah agar file/iklan langsung terkirim!</i>"
        )
        markup = {
            "inline_keyboard": [
                [
                    {"text": f"✅ ACC & Terbitkan ({order['order_id']})", "callback_data": f"ADMINACC:{order['order_id']}"},
                    {"text": "❌ Tolak Bukti", "callback_data": f"ADMINREJ:{order['order_id']}"},
                ]
            ]
        }
        if proof_path and os.path.exists(proof_path):
            self.send_photo(self.settings.telegram_admin_chat_id, proof_path, caption=caption, reply_markup=markup)
        else:
            self.send_message(self.settings.telegram_admin_chat_id, caption, reply_markup=markup)

    def send_ad_expiry_report(self, camp: Dict[str, Any]) -> None:
        """Auto-send verified performance report + repeat booking pitch when an ad finishes."""
        adv_cid = str(camp.get("advertiser_telegram_id") or "")
        clicks = int(camp.get("click_count") or 0)
        if adv_cid:
            self.send_message(
                adv_cid,
                f"📊 <b>LAPORAN PERFORMA IKLAN — {camp['campaign_id']}</b>\n\n"
                f"📣 Judul: <b>{html.escape(str(camp['title']))}</b>\n"
                f"⏱️ Status: <b>SELESAI TAYANG ({camp.get('duration_hours', 24)} jam)</b>\n"
                f"👆 Total Klik Link Terlacak: <b>{clicks} klik</b>\n\n"
                f"🚀 Mau tayangkan promo berikutnya otomatis? Ketik /iklan untuk pesan slot baru!",
            )

    # ---------- Bot Commands & Callback Router ----------
    def _main_menu_markup(self) -> Dict[str, Any]:
        return {
            "inline_keyboard": [
                [
                    {"text": "🎨 Katalog Template (IG/Poster/PPT)", "callback_data": "MENU_KATALOG"},
                ],
                [
                    {"text": "📢 Pasang Iklan Lintas Medsos", "callback_data": "MENU_IKLAN"},
                    {"text": "🎮 Radar Game Gratis", "callback_data": "MENU_RADAR"},
                ],
                [
                    {"text": "🎁 Link Referral Saya", "callback_data": "MENU_REF"},
                    {"text": "🌐 Buka Web Tools SEO", "url": self.settings.public_base_url},
                ],
            ]
        }

    def handle_update(self, upd: Dict[str, Any]) -> None:
        if "callback_query" in upd:
            cq = upd["callback_query"]
            cq_id = str(cq.get("id") or "")
            msg = cq.get("message") or {}
            chat_id = str((msg.get("chat") or {}).get("id") or "")
            message_id = int(msg.get("message_id") or 0)
            user = cq.get("from") or {}
            data = str(cq.get("data") or "")
            if not chat_id:
                chat_id = str(user.get("id") or "")
            if chat_id:
                self._handle_callback(chat_id, user, data, cq_id=cq_id, message_id=message_id)
            elif cq_id:
                self._call("answerCallbackQuery", {"callback_query_id": cq_id})
            return

        msg = upd.get("message") or {}
        if not msg:
            return
        chat_id = str((msg.get("chat") or {}).get("id") or "")
        text = str(msg.get("text") or "").strip()
        user = msg.get("from") or {}
        if not chat_id or not text:
            return

        full_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".strip() or "Pengguna"
        username = str(user.get("username") or "")

        # Handle ongoing Self-Serve Ad Draft input
        if not text.startswith("/") and chat_id in self._ad_draft_state:
            pkg_code = self._ad_draft_state.pop(chat_id)
            self._process_ad_submission(chat_id, full_name, pkg_code, text)
            return

        parts = text.split()
        cmd = parts[0].split("@")[0].lower()

        if cmd == "/start":
            ref_by = parts[1] if len(parts) > 1 else ""
            self.db.upsert_user(chat_id, username=username, full_name=full_name, referred_by=ref_by)
            ev = get_active_event()
            self.send_message(
                chat_id,
                f"⚡ <b>Selamat datang di {self.settings.brand_name} — Auto-Hub 24 Jam!</b>\n\n"
                f"🔥 <b>Event Terdekat: {ev['name']} ({ev['countdown_label']})</b>\n"
                f"<i>{ev['tagline']}</i>\n"
                f"🎟️ Kode Promo Aktif: <code>{ev['promo_code']}</code> (Diskon <b>{ev['discount_pct']}%</b>!)\n\n"
                f"Pilih menu di bawah — semua serba otomatis (Bayar QRIS → terkirim dalam 3 detik):",
                reply_markup=self._main_menu_markup(),
            )
        elif cmd == "/katalog":
            self._send_catalog(chat_id)
        elif cmd == "/beli" and len(parts) >= 2:
            sku = parts[1].upper()
            promo = parts[2].upper() if len(parts) >= 3 else ""
            self._start_product_checkout(chat_id, full_name, sku, promo)
        elif cmd == "/iklan":
            self._send_ad_packages(chat_id)
        elif cmd == "/radar":
            self._send_radar(chat_id)
        elif cmd == "/referral":
            self._send_referral(chat_id, username, full_name)
        elif cmd == "/simbayar" and len(parts) >= 2:
            self._handle_mock_pay(chat_id, parts[1].upper())
        elif cmd == "/claimadmin":
            if not self.settings.telegram_admin_chat_id:
                self.settings.telegram_admin_chat_id = chat_id
                self._persist_env_key("TELEGRAM_ADMIN_CHAT_ID", chat_id)
                self.send_message(
                    chat_id,
                    f"👑 Chat ID kamu (<code>{chat_id}</code>) sekarang terdaftar & <b>otomatis tersimpan permanen di .env</b> sebagai Admin KazePlay!\n"
                    f"Sekarang kamu bisa ubah setting medsos/payment langsung dari chat pakai <code>/set NAMA_KEY nilai</code> tanpa buka nano!",
                )
            else:
                self.send_message(chat_id, "🔒 Admin sudah terdaftar.")
        elif cmd == "/set" and len(parts) >= 3 and self._is_admin(chat_id):
            allowed = {
                "TELEGRAM_CHANNEL_ID", "DISCORD_WEBHOOK_URLS", "BLUESKY_HANDLE", "BLUESKY_APP_PASSWORD",
                "IG_USER_ID", "IG_ACCESS_TOKEN", "THREADS_USER_ID", "THREADS_ACCESS_TOKEN",
                "FB_PAGE_ID", "FB_ACCESS_TOKEN", "PINTEREST_ACCESS_TOKEN", "PINTEREST_BOARD_ID",
                "X_BEARER_USER_TOKEN", "LINKEDIN_ACCESS_TOKEN", "LINKEDIN_AUTHOR_URN",
                "WHATSAPP_WEBHOOK_URL", "WHATSAPP_WEBHOOK_TOKEN", "STATIC_QRIS_PAYLOAD",
                "PAYMENT_PROVIDER", "TRIPAY_API_KEY", "TRIPAY_PRIVATE_KEY", "TRIPAY_MERCHANT_CODE",
                "MAYAR_API_KEY", "MAYAR_WEBHOOK_SECRET", "PUBLIC_BASE_URL",
            }
            k = parts[1].strip().upper()
            v = text.split(None, 2)[2].strip()
            if k not in allowed:
                self.send_message(chat_id, f"❌ Key <code>{html.escape(k)}</code> tidak ada di daftar remote-config.")
            else:
                self._persist_env_key(k, v)
                os.environ[k] = v
                self.send_message(chat_id, f"✅ <code>{k}</code> berhasil disimpan otomatis ke <code>.env</code> tanpa nano! (Restart otomatis atau langsung aktif.)")
        elif cmd == "/refresh_designs" and self._is_admin(chat_id):
            from core.design_evolver import evolve_monthly_designs_if_due
            res = evolve_monthly_designs_if_due(self.db, self.social, force=True)
            ed = res.get("edition", {})
            self.send_message(
                chat_id,
                f"✨ <b>AUTO-EVOLVE DESAIN SELESAI!</b>\n"
                f"🎨 Edisi: <b>{ed.get('drop_headline', '-')}</b> ({ed.get('edition_code', '-')})\n"
                f"📦 Total paket diperbarui: <b>{res.get('packs_rebuilt', 0)} paket</b>",
            )
        elif cmd == "/admin":
            self._send_admin_panel(chat_id)
        elif cmd == "/backup":
            if self._is_admin(chat_id):
                bp = self.db.create_consistent_backup()
                self.send_document(chat_id, bp, caption="🛡️ Backup SQLite WAL KazePlay berhasil dibuat!")
        elif cmd == "/broadcast_promo":
            if self._is_admin(chat_id):
                if len(parts) >= 2 and parts[1].lower() in ("all", "5", "7", "semua"):
                    self.send_message(chat_id, "🎬 Merender & mem-broadcast SELURUH 7 Film Motion Graphics Full HD 1080p ke SEMUA kanal aktif...")
                    res = self.broadcast_all_7_films()
                    lines = ["📡 <b>Broadcast 7 Film Full HD Selesai:</b>"]
                    for d in (res.get("details") or []):
                        ok_s = ", ".join(d.get("ok") or []) or "-"
                        lines.append(f"• <b>{html.escape(str(d.get('preset')))}</b> → ✅ {html.escape(ok_s)}")
                        if d.get("failed"):
                            f_s = "; ".join(f"{k}: {v}" for k, v in d["failed"].items())
                            lines.append(f"  ⚠️ {html.escape(f_s[:260])}")
                    self.send_message(chat_id, "\n".join(lines)[:3900])
                else:
                    res = self.broadcast_seasonal_promo()
                    lines = ["📡 <b>Broadcast Promo Musiman Selesai:</b>"]
                    for k, v in (res.items() if isinstance(res, dict) else []):
                        ok = isinstance(v, dict) and v.get("ok")
                        detail = v.get("external_id") if ok else (v.get("error") or v.get("status") if isinstance(v, dict) else str(v))
                        lines.append(f"{'✅' if ok else '❌'} <b>{html.escape(str(k))}</b>: <code>{html.escape(str(detail or '')[:140])}</code>")
                    self.send_message(chat_id, "\n".join(lines)[:3900])
        elif cmd in ("/broadcast_7video", "/broadcast_5video") and self._is_admin(chat_id):
            self.send_message(chat_id, "🎬 Merender & mem-broadcast SELURUH 7 Film Motion Graphics Full HD 1080p ke SEMUA kanal aktif...")
            res = self.broadcast_all_7_films()
            lines = ["📡 <b>Broadcast 7 Film Full HD Selesai:</b>"]
            for d in (res.get("details") or []):
                ok_s = ", ".join(d.get("ok") or []) or "-"
                lines.append(f"• <b>{html.escape(str(d.get('preset')))}</b> → ✅ {html.escape(ok_s)}")
                if d.get("failed"):
                    f_s = "; ".join(f"{k}: {v}" for k, v in d["failed"].items())
                    lines.append(f"  ⚠️ {html.escape(f_s[:260])}")
            self.send_message(chat_id, "\n".join(lines)[:3900])
        elif cmd == "/reset_test" and self._is_admin(chat_id):
            sku_arg = parts[1].strip().upper() if len(parts) >= 2 else ""
            rst = self.db.reset_test_orders(sku=sku_arg)
            rebuilt = ensure_product_packs(self.db, force_rebuild=True)
            scope_lbl = f"SKU <code>{html.escape(sku_arg)}</code>" if sku_arg else "SEMUA order uji & Vault"
            self.send_message(
                chat_id,
                f"🧹 <b>RESET DATA UJI &amp; REBUILD PACK SELESAI!</b>\n"
                f"• Cakupan: <b>{scope_lbl}</b>\n"
                f"• Order uji dibersihkan: <b>{rst.get('orders_cleared', 0)}</b>\n"
                f"• Vault &amp; edisi di-reset ke stok baru <b>ED-27A</b> (<code>sold_count=0</code>)\n"
                f"• Seluruh <b>{len(rebuilt)} paket ZIP</b> dibangun ulang ke kualitas Museum Fine-Art!",
            )
        elif cmd == "/skrip_viral" and self._is_admin(chat_id):
            ev = get_active_event()
            self.send_message(
                chat_id,
                f"🔥 <b>5 HOOK VIRAL TIKTOK / REELS — {html.escape(ev['name'].upper())} ({html.escape(ev['countdown_label'])})</b>\n\n"
                f"<b>1. Before–After UMKM (Save Tinggi):</b>\n"
                f"<i>\"Kopi kamu Rp 28rb, tapi poster {html.escape(ev['name'])} masih kayak template Rp 5rb? Edit kualitas butik di HP cuma Rp 19rb!\"</i>\n\n"
                f"<b>2. Tanpa Canva Pro (Klik Bio Tinggi):</b>\n"
                f"<i>\"Capek mentok mahkota Rp 95rb/bln? Studio browser KAZEPLAY edit logo, stiker &amp; QR WA dari HP — Starter Rp 0, Pro Pass cuma Rp 49rb!\"</i>\n\n"
                f"<b>3. Filosofi Seni Museum (Authority):</b>\n"
                f"<i>\"Kenapa poster brand mewah gak pakai stiker norak? Ruang kosong + Swiss Editorial + Art Deco Gold = persepsi mahal.\"</i>\n\n"
                f"<b>4. Resolusi Karier &amp; Gaji (Share Grup):</b>\n"
                f"<i>\"Januari rekrutmen buka! Bikin CV ATS HRD + Kakeibo Budget Tracker dari HP cuma 5 menit, mulai Rp 15rb.\"</i>\n\n"
                f"<b>5. B2B Cuan Freelancer (Agency Rp 149rb):</b>\n"
                f"<i>\"Modal Rp 149rb dapat 42 kit + 4 website menu QR + 9 pro tools 100% White-Label. 1 klien Rp 500rb langsung balik modal 3×!\"</i>\n\n"
                f"🎟️ Kode aktif: <code>{html.escape(ev['promo_code'])}</code> (-{ev['discount_pct']}%) · 🌐 {self.settings.public_base_url}",
            )
        elif cmd == "/rebuild_packs" and self._is_admin(chat_id):
            rebuilt = ensure_product_packs(self.db, force_rebuild=True)
            self.send_message(chat_id, f"📦 Seluruh <b>{len(rebuilt)} paket ZIP</b> berhasil di-rebuild ke versi Museum Fine-Art terbaru!")
        elif cmd == "/riset_tren" and self._is_admin(chat_id):
            from core.trend_researcher import (
                fetch_live_indonesia_trends,
                format_telegram_trend_brief,
                render_trend_drop_poster,
            )
            self.send_message(chat_id, "🔎 Meriset tren film, pop-culture & Google Trends Indonesia live + merender poster sesuai tema...")
            tdata = fetch_live_indonesia_trends(force_refresh=True)
            self.send_message(chat_id, format_telegram_trend_brief(tdata))
            drops = tdata.get("drops") or []
            if drops:
                top = drops[0]
                poster_p = render_trend_drop_poster(top)
                if poster_p and os.path.exists(poster_p):
                    self.send_photo(
                        chat_id,
                        poster_p,
                        caption=f"🎬 <b>TREND DROP #1 SIAP POSTING</b>\nTema: <code>{html.escape(str(top.get('theme_mood', '')))}</code>\nTopik: {html.escape(str(top.get('topic', '')))}",
                    )
        elif cmd == "/video" and self._is_admin(chat_id):
            from core.video_factory import generate_vertical_promo_video
            sku_req = parts[1].upper() if len(parts) >= 2 else "PACK_SULTAN_ALL_ACCESS"
            prod = self.db.get_product(sku_req) or {"sku": sku_req, "name": sku_req, "price_idr": 99000}
            self.send_message(chat_id, f"🎬 Sedang merender video vertikal 9:16 HD (1080×1920 + musik) untuk <code>{sku_req}</code>...")
            vres = generate_vertical_promo_video(sku=sku_req, prod=prod)
            if vres.get("ok") and vres.get("video_path"):
                self.send_video(chat_id, vres["video_path"], caption=f"🎬 <b>VIDEO TIKTOK / REELS / SHORTS SIAP UPLOAD</b>\n\n{html.escape(vres.get('caption', ''))}")
            else:
                self.send_message(chat_id, f"❌ Gagal render video: <code>{html.escape(str(vres.get('error', 'unknown')))}</code>")
        elif cmd == "/setcanva" and len(parts) >= 3 and self._is_admin(chat_id):
            ok = self.db.update_product_canva_url(parts[1].upper(), parts[2])
            self.send_message(chat_id, "✅ Link Canva diperbarui!" if ok else "❌ SKU tidak ditemukan.")
        elif cmd == "/acc" and len(parts) >= 2 and self._is_admin(chat_id):
            oid = parts[1].upper()
            paid = self.db.mark_order_paid(oid)
            if paid:
                self.deliver_paid_order(paid)
                self.send_message(chat_id, f"✅ Order <code>{oid}</code> dikonfirmasi lunas & langsung dikirim otomatis!")
            else:
                self.send_message(chat_id, f"ℹ️ Order <code>{oid}</code> tidak ditemukan / sudah lunas.")
        elif cmd == "/mediakit":
            self._send_media_kit(chat_id)
        elif cmd == "/laporan":
            if self._is_admin(chat_id):
                from core.finance_report import build_monthly_report, format_telegram_monthly_report
                ym = parts[1].strip() if len(parts) >= 2 else None
                rep = build_monthly_report(self.db, ym)
                self.send_message(chat_id, format_telegram_monthly_report(rep, self.settings.brand_name))
            else:
                self.send_message(chat_id, "🔒 Khusus Admin. Ketik /claimadmin terlebih dahulu jika kamu pemilik bot.")
        else:
            self.send_message(chat_id, "Pilih menu utama KazePlay:", reply_markup=self._main_menu_markup())

    def _is_admin(self, chat_id: str, user_id: str = "") -> bool:
        raw = str(self.settings.telegram_admin_chat_id or "").strip()
        if not raw:
            return False
        allowed = {x.strip() for x in raw.split(",") if x.strip()}
        return str(chat_id or "").strip() in allowed or (bool(user_id) and str(user_id).strip() in allowed)

    def _answer_cq(self, cq_id: str, text: str = "", show_alert: bool = False) -> None:
        if not cq_id:
            return
        payload: Dict[str, Any] = {"callback_query_id": cq_id}
        if text:
            payload["text"] = text[:190]
            if show_alert:
                payload["show_alert"] = True
        self._call("answerCallbackQuery", payload)

    def _lock_inline_button(self, chat_id: str, message_id: int, label: str) -> None:
        if not chat_id or not message_id:
            return
        self._call(
            "editMessageReplyMarkup",
            {
                "chat_id": str(chat_id),
                "message_id": int(message_id),
                "reply_markup": {"inline_keyboard": [[{"text": label, "callback_data": "NOOP"}]]},
            },
        )

    @staticmethod
    def _persist_env_key(key: str, value: str) -> None:
        from core.config import BASE_DIR
        env_p = os.path.join(BASE_DIR, ".env")
        lines = []
        found = False
        if os.path.exists(env_p):
            try:
                lines = open(env_p, "r", encoding="utf-8").read().splitlines()
            except Exception:
                lines = []
        out = []
        for ln in lines:
            if ln.strip().startswith(f"{key}="):
                out.append(f"{key}={value}")
                found = True
            else:
                out.append(ln)
        if not found:
            out.append(f"{key}={value}")
        with open(env_p, "w", encoding="utf-8") as f:
            f.write("\n".join(out) + "\n")

    def _handle_callback(
        self,
        chat_id: str,
        user: Dict[str, Any],
        data: str,
        cq_id: str = "",
        message_id: int = 0,
    ) -> None:
        full_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".strip() or "Customer"
        username = str(user.get("username") or "")
        user_id = str(user.get("id") or "")

        if data == "NOOP":
            self._answer_cq(cq_id, "Sudah diproses.")
            return

        if data.startswith(("ADMINACC:", "KPACC:")):
            if not self._is_admin(chat_id, user_id):
                self._answer_cq(cq_id, "Akses ditolak (khusus Admin). Ketik /claimadmin jika belum terdaftar.", show_alert=True)
                return
            parts = data.split(":")
            oid = str(parts[1] if len(parts) > 1 else "").strip().upper()
            sku_hint = str(parts[2] if len(parts) > 2 else "").strip().upper()
            self._answer_cq(cq_id, f"✅ ACC Order {oid} diproses...")
            self._lock_inline_button(chat_id, message_id, f"✅ SUDAH DI-ACC ({oid})")

            paid = self.db.mark_order_paid(oid)
            sku_final = sku_hint or (str(paid.get("sku_or_pkg") or "") if paid else "PACK_SULTAN_ALL_ACCESS")
            token, seal = issue_kaze_license_token(self.settings, oid, sku_final)
            if paid:
                self.deliver_paid_order(paid)
                tok_block = f"\n🔐 Seal: <code>{seal}</code>\n🎟️ Token Cadangan:\n<code>{token}</code>" if token else ""
                self.send_message(
                    chat_id,
                    f"✅ <b>ORDER <code>{oid}</code> DI-ACC &amp; LUNAS!</b>\n"
                    f"📦 Item: <code>{html.escape(sku_final)}</code>\n"
                    f"⚡ Akses, lisensi &amp; struk 3D otomatis aktif.{tok_block}",
                )
            else:
                # Order originated on Vercel serverless while Termux was asleep -> still issue valid HMAC KAZE1.* license!
                if token:
                    self.send_message(
                        chat_id,
                        f"✅ <b>ORDER <code>{oid}</code> DI-ACC (MODE CLOUD)!</b>\n"
                        f"📦 Item: <code>{html.escape(sku_final)}</code>\n"
                        f"🔐 Seal: <code>{seal}</code>\n\n"
                        f"🎟️ <b>Kode Aktivasi Lisensi Kriptografi (kirim ke pembeli untuk langsung aktif di web):</b>\n"
                        f"<code>{token}</code>",
                    )
                else:
                    self.send_message(chat_id, f"ℹ️ Order <code>{oid}</code> sudah diproses sebelumnya atau tidak ditemukan di DB lokal.")
            return

        if data.startswith(("ADMINREJ:", "KPREJ:")):
            if not self._is_admin(chat_id, user_id):
                self._answer_cq(cq_id, "Akses ditolak (khusus Admin).", show_alert=True)
                return
            oid = str(data.split(":")[1] if ":" in data else "").strip().upper()
            self._answer_cq(cq_id, f"❌ Bukti order {oid} ditolak.")
            self._lock_inline_button(chat_id, message_id, f"❌ BUKTI DITOLAK ({oid})")
            self.db.mark_order_rejected(oid)
            self.send_message(chat_id, f"❌ <b>BUKTI TRANSFER ORDER <code>{oid}</code> DITOLAK</b> (status: <code>REJECTED</code>).")
            return

        self._answer_cq(cq_id)
        if data == "MENU_KATALOG":
            self._send_catalog(chat_id)
        elif data == "MENU_IKLAN":
            self._send_ad_packages(chat_id)
        elif data == "MENU_RADAR":
            self._send_radar(chat_id)
        elif data == "MENU_REF":
            self._send_referral(chat_id, username, full_name)
        elif data.startswith("BUY:"):
            sku = data.split(":", 1)[1]
            ev = get_active_event()
            self._start_product_checkout(chat_id, full_name, sku, ev["promo_code"])
        elif data.startswith("PREV:"):
            sku = data.split(":", 1)[1]
            self._send_product_preview(chat_id, sku)
        elif data.startswith("ADPKG:"):
            pkg_code = data.split(":", 1)[1]
            pkg = get_ad_package(pkg_code)
            if not pkg:
                return
            self._ad_draft_state[chat_id] = pkg_code
            self.send_message(
                chat_id,
                f"📢 <b>Paket Dipilih: {pkg['name']} ({_rp(pkg['price_idr'])})</b>\n\n"
                f"Sekarang kirim 1 pesan dengan format:\n"
                f"<code>Judul Iklan | Isi Promo Lengkap | https://link-kamu.com</code>\n\n"
                f"🛡️ <i>Filter otomatis KazePlay akan menolak judol/slot/scam/18+.</i>",
            )
        elif data.startswith("MOCKPAY:"):
            oid = data.split(":", 1)[1]
            self._handle_mock_pay(chat_id, oid)

    def _send_catalog(self, chat_id: str) -> None:
        ev = get_active_event()
        prods = self.db.list_products(active_only=True)
        # Prioritize seasonal event match at top!
        prods.sort(key=lambda p: (0 if p.get("event_id") == ev["event_id"] else 1, p["price_idr"]))
        lines = [
            f"🎨 <b>KATALOG TEMPLATE DIGITAL KAZEPLAY</b>",
            f"🔥 Sorotan Event: <b>{ev['name']} ({ev['countdown_label']})</b> — Promo otomatis <code>{ev['promo_code']}</code> (-{ev['discount_pct']}%)\n",
        ]
        buttons = []
        for p in prods:
            tag = "🔥 EVENT TERDEKAT! " if p.get("event_id") == ev["event_id"] else ""
            lines.append(
                f"• {tag}<b>{p['name']}</b>\n"
                f"  💰 <b>{_rp(p['price_idr'])}</b> <s>{_rp(p['original_price_idr'])}</s> | <i>{p['format_label']}</i>\n"
            )
            buttons.append([
                {"text": f"👁️ Preview {p['sku'].replace('PACK_', '')}", "callback_data": f"PREV:{p['sku']}"},
                {"text": f"💳 Beli ({_rp(p['price_idr'])})", "callback_data": f"BUY:{p['sku']}"},
            ])
        self.send_message(chat_id, "\n".join(lines), reply_markup={"inline_keyboard": buttons})

    def _send_product_preview(self, chat_id: str, sku: str) -> None:
        """Send high-res 1080x1080 studio design preview photo to customer BEFORE checkout."""
        ensure_product_packs(self.db)
        prod = self.db.get_product(sku)
        if not prod:
            self.send_message(chat_id, "❌ Produk tidak ditemukan.")
            return
        prev_png = os.path.join(MEDIA_DIR, f"preview_{sku}.png")
        cap = (
            f"👁️ <b>PREVIEW DESAIN — {prod['name']}</b>\n\n"
            f"📦 Format: <i>{prod['format_label']}</i>\n"
            f"✨ Termasuk Editor Browser Offline + PPTX 5 Slide + SVG Vektor!\n"
            f"💰 Harga: <b>{_rp(prod['price_idr'])}</b> <s>{_rp(prod['original_price_idr'])}</s>"
        )
        if os.path.exists(prev_png):
            self.send_photo(chat_id, prev_png, caption=cap)
        self.send_message(
            chat_id,
            "Suka dengan desainnya? Klik tombol di bawah untuk langsung order otomatis 24 jam:",
            reply_markup={
                "inline_keyboard": [
                    [{"text": f"💳 Beli {prod['sku']} ({_rp(prod['price_idr'])})", "callback_data": f"BUY:{prod['sku']}"}],
                    [{"text": "⬅️ Kembali ke Katalog", "callback_data": "MENU_KATALOG"}],
                ]
            },
        )

    def _start_product_checkout(self, chat_id: str, buyer_name: str, sku: str, promo_code: str = "") -> None:
        prod = self.db.get_product(sku)
        if not prod:
            self.send_message(chat_id, f"❌ SKU <code>{sku}</code> tidak ditemukan. Ketik /katalog.")
            return
        ev = get_active_event()
        price = int(prod["price_idr"])
        applied_promo = ""
        if promo_code and promo_code.upper() == ev["promo_code"].upper():
            disc = int(round(price * ev["discount_pct"] / 100.0))
            price = max(5000, price - disc)
            applied_promo = ev["promo_code"]

        order = self.db.create_order(
            order_type="DIGITAL_PRODUCT",
            sku_or_pkg=sku,
            item_name=prod["name"],
            amount_idr=price,
            provider=self.payments.active_provider,
            buyer_telegram_id=chat_id,
            buyer_name=buyer_name,
            promo_code=applied_promo,
        )
        inv = self.payments.create_qris_invoice(order)
        if not inv.get("ok"):
            self.send_message(chat_id, f"⚠️ Gagal membuat invoice QRIS: {inv.get('error')}")
            return

        kb = [[{"text": "💳 Buka Halaman Pembayaran", "url": inv["payment_url"]}]]
        if inv.get("sandbox") and inv.get("provider") == "MOCK_QRIS":
            kb.append([{"text": "✅ [SANDBOX] Simulasi Bayar Lunas Sekarang", "callback_data": f"MOCKPAY:{order['order_id']}"}])

        promo_txt = f" (Diskon <code>{applied_promo}</code> aktif!)" if applied_promo else ""
        pay_instr = (
            f"🏦 <b>Transfer Bank {inv.get('bank_name')} {inv.get('bank_account')}</b> a.n. {inv.get('bank_holder')}\n"
            f"🔢 Nominal tepat (dengan kode unik): <b>{_rp(inv.get('exact_amount_idr', price))}</b>"
            if inv.get("provider") == "BANK_TRANSFER_BNI"
            else (
                f"📱 <b>Scan QRIS Dinamis</b> (nominal terkunci otomatis: <b>{_rp(inv.get('exact_amount_idr', price))}</b>)\n"
                f"🏦 Settlement: {inv.get('bank_name')} a.n. {inv.get('bank_holder')}"
                if inv.get("provider") == "STATIC_QRIS_DYNAMIC"
                else f"🏦 Gateway: <code>{inv['provider']}</code> (Bisa bayar pakai GoPay/DANA/OVO/ShopeePay/m-Banking)"
            )
        )
        if inv.get("provider") == "STATIC_QRIS_DYNAMIC" and inv.get("qr_image_path") and os.path.exists(inv["qr_image_path"]):
            self.send_photo(chat_id, inv["qr_image_path"], caption=f"📱 Scan QRIS Dinamis {order['order_id']} — Nominal persis: {_rp(inv.get('exact_amount_idr', price))}")
        self.send_message(
            chat_id,
            f"🧾 <b>INVOICE — {order['order_id']}</b>\n\n"
            f"📦 Produk: <b>{prod['name']}</b>\n"
            f"💰 Harga: <b>{_rp(price)}</b>{promo_txt}\n"
            f"{pay_instr}\n\n"
            f"⚡ <i>Begitu pembayaran terkonfirmasi, file paket lengkap (.PPTX 5 Slide + Editor Browser Offline + IG/Poster SVG) otomatis masuk ke chat ini!</i>",
            reply_markup={"inline_keyboard": kb},
        )
        if inv.get("provider") in ("BANK_TRANSFER_BNI", "STATIC_QRIS_DYNAMIC") and self.settings.telegram_admin_chat_id:
            self.send_message(
                self.settings.telegram_admin_chat_id,
                f"🏦 <b>[ORDER {inv['provider']} BARU]</b>\n🆔 <code>{order['order_id']}</code> | <b>{_rp(inv.get('exact_amount_idr', price))}</b>\n📦 {prod['name']} ({buyer_name})",
                reply_markup={"inline_keyboard": [[{"text": f"✅ ACC Terima Dana {order['order_id']}", "callback_data": f"ADMINACC:{order['order_id']}"}]]},
            )

    def _send_ad_packages(self, chat_id: str) -> None:
        lines = [
            "📢 <b>JASA ADVERTISING / PAID PROMOTE OTOMATIS KAZEPLAY</b>",
            "Promosikan toko, turnamen game, event sekolah, atau produk UMKM kamu ke jaringan medsos & web KazePlay — <b>100% otomatis!</b>\n",
        ]
        buttons = []
        for pkg in DEFAULT_AD_PACKAGES:
            lines.append(
                f"• <b>{pkg['name']}</b>\n"
                f"  💰 <b>{_rp(pkg['price_idr'])}</b> | Durasi: {pkg['duration_hours']} jam\n"
                f"  <i>{pkg['description']}</i>\n"
            )
            buttons.append([{"text": f"📣 Pilih {pkg['code']} ({_rp(pkg['price_idr'])})", "callback_data": f"ADPKG:{pkg['code']}"}])
        self.send_message(chat_id, "\n".join(lines), reply_markup={"inline_keyboard": buttons})

    def _process_ad_submission(self, chat_id: str, adv_name: str, pkg_code: str, raw_text: str) -> None:
        pkg = get_ad_package(pkg_code)
        if not pkg:
            return
        parts = [p.strip() for p in raw_text.split("|")]
        if len(parts) < 2:
            self._ad_draft_state[chat_id] = pkg_code
            self.send_message(chat_id, "⚠️ Format kurang tepat. Kirim ulang: <code>Judul Iklan | Isi Promo | https://link</code>")
            return
        title, body = parts[0], parts[1]
        url = parts[2] if len(parts) >= 3 else ""
        mod = moderate_ad_submission(title, body, url)
        if not mod["approved"]:
            self.send_message(chat_id, "🛑 <b>Iklan Ditolak Filter Moderasi Otomatis:</b>\n• " + "\n• ".join(mod["reasons"]))
            return

        order = self.db.create_order(
            order_type="AD_CAMPAIGN",
            sku_or_pkg=pkg_code,
            item_name=f"Iklan: {mod['sanitized_title']}",
            amount_idr=pkg["price_idr"],
            provider=self.payments.active_provider,
            buyer_telegram_id=chat_id,
            buyer_name=adv_name,
        )
        camp = self.db.create_ad_campaign(
            order_id=order["order_id"],
            package=pkg,
            advertiser_telegram_id=chat_id,
            advertiser_name=adv_name,
            title=mod["sanitized_title"],
            body=mod["sanitized_body"],
            target_url=mod["target_url"],
        )
        inv = self.payments.create_qris_invoice(order)
        kb = [[{"text": "💳 Bayar QRIS & Tayangkan Iklan", "url": inv["payment_url"]}]]
        if inv.get("sandbox") and inv.get("provider") == "MOCK_QRIS":
            kb.append([{"text": "✅ [SANDBOX] Simulasi Bayar Iklan Lunas", "callback_data": f"MOCKPAY:{order['order_id']}"}])

        self.send_message(
            chat_id,
            f"✅ <b>Materi Iklan LOLOS Moderasi!</b>\n\n"
            f"🆔 Campaign: <code>{camp['campaign_id']}</code> | Order: <code>{order['order_id']}</code>\n"
            f"📣 Judul: <b>{camp['title']}</b>\n"
            f"💰 Total: <b>{_rp(pkg['price_idr'])}</b>\n\n"
            f"⚡ <i>Segera setelah QRIS lunas, server langsung memposting iklan kamu ke semua kanal paket!</i>",
            reply_markup={"inline_keyboard": kb},
        )

    def _handle_mock_pay(self, chat_id: str, order_id: str) -> None:
        if self.payments.active_provider != "MOCK_QRIS":
            self.send_message(chat_id, "🔒 Mode sandbox nonaktif (gateway live aktif).")
            return
        paid = self.db.mark_order_paid(order_id)
        if not paid:
            self.send_message(chat_id, f"ℹ️ Order <code>{order_id}</code> tidak ditemukan atau sudah diproses.")
            return
        self.deliver_paid_order(paid)

    def _send_radar(self, chat_id: str) -> None:
        recent = self.db.list_recent_giveaways(limit=5)
        if not recent:
            live = fetch_live_free_games(limit=5)
            for item in live:
                self.db.mark_giveaway_seen(item)
            recent = self.db.list_recent_giveaways(limit=5)
        if not recent:
            self.send_message(chat_id, "🎮 Belum ada data radar game gratis saat ini (cek koneksi internet server).")
            return
        lines = ["🎮 <b>RADAR GAME GRATIS TERBARU (Epic Games / Steam / PC)</b>\n"]
        for g in recent:
            lines.append(f"• <b>{g['title']}</b> ({g['worth']})\n  🕹️ {g['platform']} | 🔗 {g['open_url']}\n")
        lines.append("<i>Sumber resmi: GamerPower.com</i>")
        self.send_message(chat_id, "\n".join(lines))

    def _send_referral(self, chat_id: str, username: str, full_name: str) -> None:
        u = self.db.upsert_user(chat_id, username=username, full_name=full_name)
        bot_u = self._bot_username or "KazePlayBot"
        link = f"https://t.me/{bot_u}?start={chat_id}"
        self.send_message(
            chat_id,
            f"🎁 <b>PROGRAM REFERRAL OTOMATIS KAZEPLAY</b>\n\n"
            f"🔗 Link undangan kamu:\n<code>{link}</code>\n\n"
            f"⭐ Poin Referral kamu saat ini: <b>{u.get('referral_points', 0)} teman</b>\n"
            f"<i>Bagikan ke grup kelas / guild game! Setiap 5 teman bergabung, kamu bisa tukar 1 bundel template gratis!</i>",
        )

    def _send_media_kit(self, chat_id: str) -> None:
        st = self.db.get_stats()
        plats = ", ".join(p.upper() for p in self.social.connected_platforms()) or "TELEGRAM + WEB TOOLS"
        self.send_message(
            chat_id,
            f"📊 <b>MEDIA KIT RESMI — {self.settings.brand_name} ADS</b>\n\n"
            f"👥 Pengguna Bot & Komunitas: <b>{st['users_count']}</b> | 🌐 Kunjungan Web: <b>{st['web_visits']}</b>\n"
            f"📡 Kanal Distribusi Aktif: <b>{plats}</b>\n"
            f"👆 Total Klik Iklan Terlacak: <b>{st['total_ad_clicks']} klik</b>\n"
            f"🛡️ Moderasi Anti-Judol 100% — Audiens Bersih (Pelajar, Gamer, & UMKM)\n\n"
            f"💡 Paket mulai <b>Rp 20.000</b> (Auto-Publish + Laporan Klik Real-Time!). Ketik /iklan untuk mulai.",
        )

    def _send_admin_panel(self, chat_id: str) -> None:
        if not self._is_admin(chat_id):
            self.send_message(chat_id, "🔒 Khusus admin. Jika kamu pemilik bot dan admin belum diset, ketik /claimadmin.")
            return
        st = self.db.get_stats()
        ev = get_active_event()
        plats = ", ".join(self.social.connected_platforms()) or "Belum ada channel medsos terhubung"
        bank_lbl = f"{self.settings.bank_settlement_name} {self.settings.bank_settlement_account}" if self.settings.bank_settlement_account else "Belum diset"
        self.send_message(
            chat_id,
            f"👑 <b>ADMIN PANEL — {self.settings.brand_name}</b>\n\n"
            f"💰 Total Omzet: <b>{_rp(st['total_revenue_idr'])}</b> ({st['paid_orders_count']} order lunas)\n"
            f"⏳ Order Pending: {st['pending_orders_count']} | 👥 Users: {st['users_count']} | 🌐 Web: {st['web_visits']}\n"
            f"📢 Iklan Aktif: {st['active_ads_count']} (Total Klik: {st['total_ad_clicks']}) | 📡 Posts: {st['social_posts_sent']}\n"
            f"💳 Gateway: <code>{self.payments.active_provider}</code> | 🏦 Settlement: <code>{bank_lbl}</code>\n"
            f"🔥 Event Aktif: <b>{ev['name']} ({ev['countdown_label']})</b>\n"
            f"🌐 Kanal Aktif: <code>{plats}</code>\n\n"
            f"Perintah Admin:\n"
            f"• <code>/backup</code> — Backup DB SQLite langsung ke chat ini\n"
            f"• <code>/laporan [YYYY-MM]</code> — Laporan keuangan & kinerja bulanan\n"
            f"• <code>/broadcast_promo</code> — Broadcast promo + rotasi otomatis 7 film HD\n"
            f"• <code>/broadcast_7video</code> — Broadcast serentak SEMUA 7 film Motion HD ke 8 kanal\n"
            f"• <code>/skrip_viral</code> — Tampilkan 5 hook viral TikTok/Reels siap rekam\n"
            f"• <code>/reset_test</code> — Reset order uji & rebuild ulang semua ZIP museum\n"
            f"• <code>/riset_tren</code> — Riset tren film & viral Indonesia live\n"
            f"• <code>/video [SKU]</code> — Render & kirim video vertikal 9:16 HD TikTok/Reels\n"
            f"• <code>/acc ORDER_ID</code> — Konfirmasi order manual\n"
            f"• <code>/setcanva SKU https://canva.com/...</code> — Pasang link Canva di produk",
        )

    def broadcast_seasonal_promo(self, slot_hour_wib: Optional[int] = None) -> Dict[str, Any]:
        """Auto-refresh seasonal template packs + broadcast KazePlay 7-beat Motion Graphics promo across all 7 channels at prime WIB hours."""
        ensure_product_packs(self.db)
        ev = get_active_event()
        prods = self.db.list_products(active_only=True)
        hero = next((p for p in prods if p.get("event_id") == ev["event_id"]), prods[0] if prods else None)
        if not hero:
            return {"ok": False, "error": "No active products"}

        img_path = os.path.join(MEDIA_DIR, f"preview_{hero['sku']}.png")
        if not os.path.exists(img_path):
            img_path = generate_promo_card_png(
                title=hero["name"],
                subtitle=ev["tagline"],
                badge=f"{ev['name']} • {ev['countdown_label']}",
                price_text=f"CUMA {_rp(hero['price_idr'])} (KODE: {ev['promo_code']})",
                accent_hex=ev.get("theme_color") or "#B45309",
                out_path=os.path.join(MEDIA_DIR, f"promo_{ev['event_id']}.png"),
            )

        # Rotate 3 distinct high-converting prime-time viral hooks (Morning / Midday / Evening WIB)!
        hr = slot_hour_wib if slot_hour_wib is not None else 19
        disc_price = max(5000, int(round(int(hero["price_idr"]) * (100 - int(ev["discount_pct"])) / 100.0)))
        if hr < 12:
            mg_title = "Produk bintang 5, poster masih pasaran?"
            angle_lead = (
                f"Produk kamu udah enak dan niat, tapi poster promo {ev['name']} masih pakai template pasaran Rp 5 ribuan?\n"
                f"Saatnya naik kelas ke standar desain museum & editorial butik — langsung edit logo, harga, lokasi & QR WhatsApp dari browser HP tanpa langganan Canva Pro."
            )
        elif hr < 17:
            mg_title = f"Hitung Mundur {ev['name']} ({ev['countdown_label']})"
            angle_lead = (
                f"Menjelang {ev['name']} ({ev['countdown_label']}), jangan tunggu mepet baru bikin visual promo!\n"
                f"Buka Studio Editor ala Canva Pro langsung di browser HP — drag & drop elemen, export PNG HD, PDF cetak, SVG vektor & file Canva Editable (.PPTX) dalam 15 detik."
            )
        else:
            mg_title = "Setengah Harga Canva Pro. 42+ Karya Seni."
            angle_lead = (
                f"Capek langganan aplikasi desain Rp 95.000/bulan tapi tampilannya gitu-gitu aja?\n"
                f"Di KAZEPLAY kamu dapat 42+ karya seni editorial (21 event Indonesia), 4 template website UMKM + Order WA, dan 9 Otomatisasi Pro (E-Sertifikat massal, QR Menu, CV ATS) langsung di browser!"
            )

        text = (
            f"{angle_lead}\n\n"
            f"• Koleksi sorotan: {hero['name']} — {_rp(hero['price_idr'])} → {_rp(disc_price)} pakai kode {ev['promo_code']} (diskon {ev['discount_pct']}%)\n"
            f"• Paling hemat: KazePlay Pro Pass Rp 49.000 / 30 Hari (buka SEMUA 42 koleksi + 4 website + 9 pro tools) — atau Agency White-Label Rp 149.000/30 hari bebas logo untuk klien.\n"
            f"• Mau tes kualitasnya dulu? Coba Starter Edition GRATIS Rp 0 langsung di browser tanpa login!\n\n"
            f"Promosikan brand, kafe, atau acaramu otomatis dengan video motion graphics ke 8 kanal media sosial kami mulai Rp 25.000 di https://kazeplay.vercel.app/iklan"
        )
        # Map hero SKU to our verified public HTTPS JPEG on Vercel (guaranteed HTTP 200 for Make.com IG/FB!)
        sku_u = str(hero.get("sku") or "").upper()
        if "RAMADHAN" in sku_u or "LEBARAN" in sku_u:
            pub_jpg = "promo_ramadhan.jpg"
        elif "UMKM" in sku_u or "CAFE" in sku_u:
            pub_jpg = "promo_umkm.jpg"
        elif "ESPORTS" in sku_u:
            pub_jpg = "promo_esports.jpg"
        elif "SULTAN" in sku_u:
            pub_jpg = "promo_sultan.jpg"
        elif "NEWYEAR" in sku_u:
            pub_jpg = "promo_newyear.jpg"
        else:
            pub_jpg = "promo_launch.jpg"
        public_img_url = f"{self.settings.public_base_url.rstrip('/')}/assets/social/{pub_jpg}"

        # Rotate seamlessly across ALL 7 Full HD Watermarked 12-Legends Motion Graphics films (1->2->3->4->5->6->7->1)!
        broadcast_films = [
            ("keynote_commerce", 16.0, "16:9", "Film 01/07 · Paul Rand × Saul Bass House Reel"),
            ("kazeplay_kinetic", 14.0, "16:9", "Film 02/07 · Paula Scher × Sciencewerk Kinetic Type"),
            ("picasso_gallery", 14.0, "16:9", "Film 03/07 · Filosofi, Anatomi Bentuk & CMYK 42 Karya"),
            ("bhinneka_heritage", 14.0, "16:9", "Film 04/07 · Nusantara Printmaking 17 Event Indonesia"),
            ("agency_monolith", 14.0, "16:9", "Film 05/07 · Dieter Rams × TableSix B2B White-Label"),
            ("newyear_before_after", 14.0, "9:16", "Film 06/07 · Cut-Paper Before/After 12-Legends Reels 9:16"),
            ("agency_cuan_b2b", 14.0, "9:16", "Film 07/07 · Swiss Ledger Agency White-Label Reels 9:16"),
        ]
        vid_path = None
        vid_caption = ""
        try:
            from core.video_factory import generate_motion_graphic_ad_video
            try:
                cur_idx = int(self.db.get_runtime_kv("broadcast_film_idx", "0") or 0) % len(broadcast_films)
            except Exception:
                cur_idx = 0
            prime_preset, prime_dur, prime_aspect, film_lbl = broadcast_films[cur_idx]
            self.db.set_runtime_kv("broadcast_film_idx", str((cur_idx + 1) % len(broadcast_films)))
            vres = generate_motion_graphic_ad_video(
                title=mg_title,
                subtitle=f"{hero['name']} — 42+ Karya Seni Museum & 21 Event Indonesia",
                brand="KAZEPLAY",
                cta="KAZEPLAY.VERCEL.APP",
                style_preset=prime_preset,
                duration_sec=prime_dur,
                aspect=prime_aspect,
            )
            if vres.get("ok") and vres.get("video_path"):
                vid_path = vres["video_path"]
                vid_caption = (
                    f"[{film_lbl}] {mg_title} Kenalkan KAZEPLAY — 42+ karya seni museum (21 event Indonesia), "
                    f"Canva Editable (.PPTX), Browser Studio Logo/Lokasi/QR & 9 Pro Tools. https://kazeplay.vercel.app"
                )
        except Exception:
            pass

        res = self.social.broadcast(
            post_type="SEASONAL_EVENT_PROMO",
            title=f"{hero['name']}",
            text=text,
            target_url=self.settings.public_base_url,
            image_path=img_path,
            image_url=public_img_url,
            video_path=vid_path,
            cta_label="Buka KAZEPLAY",
        )
        # Also send 1-Tap Ready visual + automated Full HD MP4 Video package to Admin for backup!
        if img_path and self.settings.telegram_admin_chat_id:
            self.send_photo(
                self.settings.telegram_admin_chat_id,
                img_path,
                caption=f"📱 <b>[1-TAP READY TIKTOK / IG STORY]</b>\n\n{text}\n🔗 {self.settings.public_base_url}",
            )
            if vid_path and os.path.exists(vid_path):
                self.send_video(
                    self.settings.telegram_admin_chat_id,
                    vid_path,
                    caption=f"🎬 <b>[FULL HD 1080p · ROTASI 7 FILM OTOMATIS]</b>\n\n{html.escape(vid_caption)}",
                )
        return res

    def broadcast_all_7_films(self) -> Dict[str, Any]:
        """Render & broadcast ALL 7 Full HD 1080p commercial motion films (5 Cinema 16:9 + 2 Vertical Reels 9:16) across ALL connected social platforms."""
        from core.video_factory import generate_motion_graphic_ad_video

        ev = get_active_event()
        prods = self.db.list_products(active_only=True)
        hero = next((p for p in prods if p.get("event_id") == ev["event_id"]), prods[0] if prods else None)
        img_path = os.path.join(MEDIA_DIR, f"preview_{hero['sku']}.png") if hero else ""
        if not img_path or not os.path.exists(img_path):
            img_path = generate_promo_card_png(
                title=(hero["name"] if hero else "KAZEPLAY — 42+ Karya Seni Museum"),
                subtitle=ev["tagline"],
                badge=f"{ev['name']} • {ev['countdown_label']}",
                price_text="PRO PASS Rp 49.000 / 30 HARI",
                accent_hex=ev.get("theme_color") or "#D4B886",
                out_path=os.path.join(MEDIA_DIR, f"promo_{ev['event_id']}.png"),
            )

        films = [
            (
                "keynote_commerce",
                16.0,
                "16:9",
                "Film 01/07 — Paul Rand × Saul Bass × Vignelli House Reel",
                "42+ Sistem Desain Orisinal + Live Motion Graphic di Browser",
                "promo_sultan.jpg",
                (
                    f"Kopi & produk lokal kamu sudah bintang 5, tapi desain promonya masih kelihatan kayak template pasaran?\n\n"
                    f"Kenalkan KAZEPLAY: 42+ sistem desain orisinal terinspirasi prinsip 12 maestro dunia & Indonesia (Paul Rand, Saul Bass, Vignelli, Paula Scher, Dieter Rams, Herry Dim, Thinking*Room, Sciencewerk, Monez) — SEMUANYA kini punya Live Motion Graphic + 1-klik edit teks, logo & foto produk di browser HP!\n\n"
                    f"• Starter Gratis & 6 Tools Gratis (/tools): Rp 0\n"
                    f"• Kit {ev['name']}: mulai Rp 19.000 (kode {ev['promo_code']} -{ev['discount_pct']}%)\n"
                    f"• KazePlay Pro Pass: Rp 49.000 / 30 Hari (buka SEMUA 42 karya + 42 motion + 9 Pro Tools)"
                ),
            ),
            (
                "kazeplay_kinetic",
                14.0,
                "16:9",
                "Film 02/07 — Paula Scher × Sciencewerk Kinetic Type",
                "Bukan Template Pasaran. Ini Seni Grafis + Motion.",
                "promo_launch.jpg",
                (
                    f"Di etalase Shopee, TikTok, dan YouTube yang padat, tipografi adalah arsitektur penarik klik dalam 0,2 detik.\n\n"
                    f"Studio Browser KAZEPLAY memberi kamu editor grafis + generator Motion Graphic langsung di HP & Laptop: upload foto produk masuk bingkai, edit teks, lalu export PNG HD, PDF cetak, Canva Editable (.PPTX), hingga Video Motion HD!\n\n"
                    f"Uji Starter GRATIS Rp 0 & 6 Tools Gratis (/tools) tanpa login sekarang."
                ),
            ),
            (
                "picasso_gallery",
                14.0,
                "16:9",
                "Film 03/07 — Filosofi, Anatomi Bentuk & Palet CMYK 42 Karya",
                "Setiap Garis Punya Alasan. Setiap Warna Punya Makna.",
                "promo_newyear.jpg",
                (
                    f"Pernah bertanya kenapa desain korporat & brand mahal terasa tenang, tegas, dan langsung dipercaya?\n\n"
                    f"Di KAZEPLAY (/filosofi), seluruh 42 sistem desain dijelaskan transparan sampai ke makna tiap bentuk (shape) & psikologi warnanya lengkap dengan kode HEX, RGB, dan CMYK siap cetak!\n\n"
                    f"Buka pameran interaktif 12 maestro di https://kazeplay.vercel.app/filosofi & pakai kode {ev['promo_code']} (-{ev['discount_pct']}%)!"
                ),
            ),
            (
                "bhinneka_heritage",
                14.0,
                "16:9",
                "Film 04/07 — Nusantara Printmaking 17 Event Indonesia",
                f"17 Event Nusantara · Cetak Sablon Budaya Kelas Dunia",
                "promo_ramadhan.jpg",
                (
                    f"Dari Nyepi 1949 Saka (Surya Majapahit & Candi Bentar), Ramadhan 1448H, Idul Fitri Ketupat, Imlek 2578, Waisak Borobudur, Deepavali, Paskah, Batik Kawung, hingga HUT RI ke-82 & Natal — seluruh 17 event besar Indonesia hadir dalam 1 studio orisinal!\n\n"
                    f"Lengkap Feed 1:1, Story 9:16, Poster A4, Canva .PPTX & Motion Graphic siap posting.\n"
                    f"Pakai kode {ev['promo_code']} (-{ev['discount_pct']}%) atau buka semua lewat Pro Pass Rp 49.000 / 30 Hari."
                ),
            ),
            (
                "agency_monolith",
                14.0,
                "16:9",
                "Film 05/07 — Dieter Rams × TableSix B2B White-Label",
                "Studio Kamu. Tanpa Branding. (Agency White-Label)",
                "promo_umkm.jpg",
                (
                    f"Infrastruktur kreatif belakang layar untuk agensi, WO, percetakan & freelancer: 42+ karya + live motion, 4 website, & 9 Otomatisasi Pro (E-Sertifikat, Undangan Web /u, QR Menu /m, CV ATS) 100% atas nama studio kamu sendiri.\n\n"
                    f"• Pro Pass: Rp 49.000 / 30 Hari (tanpa auto-debit)\n"
                    f"• Agency White-Label: Rp 149.000 / 30 Hari (0% branding KazePlay · 0% bagi hasil · unlimited klien)"
                ),
            ),
            (
                "newyear_before_after",
                14.0,
                "9:16",
                "Film 06/07 — Cut-Paper Before/After 12-Legends Reels (9:16)",
                "Stop Pakai Desain Pasaran — Lihat Bedanya dalam 3 Detik!",
                "promo_newyear.jpg",
                (
                    f"Lihat bedanya template biasa vs sistem desain 12 Legenda di KAZEPLAY: Brand Kit UMKM, CV ATS Vignelli, Bingkai Shopee/TikTok, hingga Nusantara Print — semua bisa diedit langsung dari HP & dijadikan Motion Graphic!\n\n"
                    f"• Starter Gratis Rp 0 & 6 Tools Gratis (/tools)\n"
                    f"• Pro Pass Rp 49.000 / 30 Hari (kode {ev['promo_code']} -{ev['discount_pct']}% untuk satuan)!"
                ),
            ),
            (
                "agency_cuan_b2b",
                14.0,
                "9:16",
                "Film 07/07 — Swiss Ledger Agency White-Label Reels (9:16)",
                "Modal Rp 149rb → Jual Jasa Desain & Web Rp 3–15 Jt/Bln",
                "promo_sultan.jpg",
                (
                    f"Khusus freelancer desain, admin medsos, jasa undangan digital & percetakan lokal:\n\n"
                    f"Dengan KazePlay Agency White-Label Pass (Rp 149.000 / 30 Hari), kamu dapat 42+ karya seni grafis + motion, Undangan Web /u, QR Menu Kafe /m, dan 9 Otomatisasi Pro — 100% BEBAS logo KazePlay!\n\n"
                    f"1 klien Rp 500rb langsung balik modal 3× lipat. Sisa 29 hari = 100% profit bersih!"
                ),
            ),
        ]
        sent = []
        base_url = self.settings.public_base_url.rstrip("/")
        for idx, (preset, dur, asp, lbl, ftitle, pub_jpg, story_copy) in enumerate(films):
            vres = generate_motion_graphic_ad_video(
                title=ftitle,
                subtitle="42+ Karya Seni Museum · 21 Event Indonesia · Canva .PPTX & Browser Studio",
                brand="KAZEPLAY",
                cta="KAZEPLAY.VERCEL.APP",
                style_preset=preset,
                duration_sec=dur,
                aspect=asp,
            )
            if vres.get("ok") and vres.get("video_path") and os.path.exists(vres["video_path"]):
                vp = vres["video_path"]
                body_text = f"[{lbl}]\n\n{story_copy}"
                pub_img_url = f"{base_url}/assets/social/{pub_jpg}"
                b_res = self.social.broadcast(
                    post_type="MOTION_7FILM_BROADCAST",
                    title=f"{ftitle} · KAZEPLAY",
                    text=body_text,
                    target_url=self.settings.public_base_url,
                    image_path=img_path,
                    image_url=pub_img_url,
                    video_path=vp,
                    cta_label="Buka Studio KAZEPLAY",
                )
                ok_plats = [p for p, r in b_res.items() if isinstance(r, dict) and r.get("ok")]
                fail_plats = {p: (r.get("error") or r.get("status") or "ERR")[:80] for p, r in b_res.items() if not (isinstance(r, dict) and r.get("ok"))}
                if self.settings.telegram_admin_chat_id:
                    status_line = f"✅ Terkirim ({len(ok_plats)}): {', '.join(ok_plats) or '-'}"
                    if fail_plats:
                        status_line += "\n⚠️ Gagal: " + "; ".join(f"{k}: {v}" for k, v in fail_plats.items())
                    self.send_video(
                        self.settings.telegram_admin_chat_id,
                        vp,
                        caption=f"🎬 <b>[{html.escape(lbl)}]</b>\n{html.escape(status_line)}",
                    )
                sent.append({"preset": preset, "aspect": asp, "ok": ok_plats, "failed": fail_plats})
                if idx < len(films) - 1:
                    from core.video_factory import _is_low_ram_termux, release_video_memory
                    if _is_low_ram_termux() and not vres.get("cached"):
                        release_video_memory()
                        time.sleep(8.0)  # Cooling breath only after live CPU render
                    else:
                        time.sleep(2.0)
            elif not vres.get("ok") and self.settings.telegram_admin_chat_id:
                self.send_message(
                    self.settings.telegram_admin_chat_id,
                    f"⚠️ <b>[{html.escape(lbl)}] dilewati:</b> {html.escape(str(vres.get('error') or 'render gagal'))}",
                )
        return {"ok": True, "films_sent": len(sent), "details": sent}

    def broadcast_all_5_films(self) -> Dict[str, Any]:
        """Backward-compatible alias that now broadcasts all 7 official Full HD motion films."""
        return self.broadcast_all_7_films()

    # ---------- Resilient Long-Polling Loop ----------
    def poll_forever(self) -> None:
        if not self.settings.telegram_bot_token:
            logger.warning("Telegram bot disabled (TELEGRAM_BOT_TOKEN empty).")
            return
        self.verify_bot()
        backoff = 2.0
        while not self._stop_event.is_set():
            try:
                r = requests.get(
                    f"{self.api_base}/getUpdates",
                    params={"offset": self._offset, "timeout": 25},
                    timeout=35,
                )
                data = r.json()
                if data.get("ok"):
                    self.online = True
                    self.last_heartbeat_ts = time.time()
                    backoff = 2.0
                    for upd in data.get("result") or []:
                        self._offset = max(self._offset, int(upd.get("update_id", 0)) + 1)
                        try:
                            self.handle_update(upd)
                        except Exception as h_exc:
                            logger.error("Telegram update handler error: %s", h_exc, exc_info=True)
                else:
                    if int(data.get("error_code") or 0) == 409:
                        logger.warning("Telegram 409 conflict (stale webhook detected) -> deleting webhook to resume polling...")
                        self._call("deleteWebhook", {"drop_pending_updates": False}, timeout=10)
                    time.sleep(min(30.0, backoff))
                    backoff = min(30.0, backoff * 1.5)
            except Exception as exc:
                self.online = False
                logger.debug("Telegram polling reconnecting after error: %s", exc)
                time.sleep(min(30.0, backoff))
                backoff = min(30.0, backoff * 1.5)

    def stop(self) -> None:
        self._stop_event.set()
