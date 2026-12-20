"""
KazePlay — Automated Gaming & Digital Hub Server (Store + Multi-Social + Self-Serve Ads).
Runs 24/7 on Termux / Home-Server / Cloud Free Tier with zero-lost-order reconciliation,
automatic daily Telegram SQLite backups, and real Tripay/Mayar QRIS webhooks.
"""
from __future__ import annotations

import json
import logging
import os
import threading
import time
from typing import Any, Dict, Optional

from flask import Flask, Response, jsonify, redirect, request, send_file, send_from_directory

from core.bot_telegram import KazePlayTelegramBot
from core.config import BASE_DIR, MEDIA_DIR, Settings, get_settings
from core.db import DEFAULT_AD_PACKAGES, KazePlayDB, get_ad_package
from core.digital_factory import ensure_product_packs
from core.events import get_active_event, get_upcoming_events
from core.moderation import moderate_ad_submission
from core.payments import PaymentManager, verify_mayar_webhook, verify_tripay_callback_signature
from core.radar import run_radar_cycle
from core.social_hub import SocialHub

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("kazeplay.app")

WEB_DIR = os.path.join(BASE_DIR, "web")


def create_app(settings: Optional[Settings] = None, start_background: bool = False) -> Flask:
    cfg = settings or get_settings()
    db = KazePlayDB(cfg.db_path)
    ensure_product_packs(db)
    payments = PaymentManager(cfg, db)
    social = SocialHub(cfg, db)
    bot = KazePlayTelegramBot(cfg, db, payments, social)

    app = Flask(__name__, static_folder=WEB_DIR, static_url_path="")
    app.config["KAZEPLAY_SETTINGS"] = cfg
    app.config["KAZEPLAY_DB"] = db
    app.config["KAZEPLAY_PAYMENTS"] = payments
    app.config["KAZEPLAY_SOCIAL"] = social
    app.config["KAZEPLAY_BOT"] = bot
    started_ts = time.time()

    # ---------- Static SEO Frontend ----------
    @app.route("/")
    def index():
        return send_from_directory(WEB_DIR, "index.html")

    @app.route("/robots.txt")
    def robots_txt():
        body = f"User-agent: *\nAllow: /\nSitemap: {cfg.public_base_url}/sitemap.xml\n"
        return Response(body, mimetype="text/plain")

    @app.route("/sitemap.xml")
    def sitemap_xml():
        base = cfg.public_base_url
        xml = (
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            f"<url><loc>{base}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>"
            "</urlset>"
        )
        return Response(xml, mimetype="application/xml")

    # ---------- Health & External Outage Monitor (UptimeRobot Free) ----------
    @app.route("/health")
    def health():
        st = db.get_stats()
        ev = get_active_event()
        return jsonify(
            {
                "status": "ok",
                "brand": cfg.brand_name,
                "uptime_sec": int(time.time() - started_ts),
                "payment_provider": payments.active_provider,
                "bot_online": bot.online,
                "bot_username": bot._bot_username,
                "connected_socials": social.connected_platforms(),
                "active_event": ev["name"],
                "stats": st,
            }
        )

    @app.route("/media/<path:filename>")
    def serve_media(filename: str):
        safe = os.path.basename(filename)
        if not safe.endswith((".png", ".jpg", ".jpeg", ".svg")):
            return jsonify({"ok": False, "error": "Unsupported media type"}), 400
        return send_from_directory(MEDIA_DIR, safe)

    @app.route("/r/<campaign_id>")
    def ad_click_redirect(campaign_id: str):
        """Tracked advertiser redirect: atomically increments click_count and 302 redirects."""
        info = db.increment_ad_click(campaign_id)
        if not info or not info.get("target_url"):
            return redirect("/", code=302)
        target = str(info["target_url"]).strip()
        if not (target.startswith("https://") or target.startswith("http://")):
            return redirect("/", code=302)
        return redirect(target, code=302)

    @app.route("/api/media-kit")
    def api_media_kit():
        st = db.get_stats()
        return jsonify(
            {
                "brand": cfg.brand_name,
                "connected_socials": social.connected_platforms(),
                "audience_users": st["users_count"],
                "web_visits": st["web_visits"],
                "total_ad_clicks": st["total_ad_clicks"],
                "active_ads_count": st["active_ads_count"],
                "packages": DEFAULT_AD_PACKAGES,
                "compliance": "100% Anti-Judol, Anti-Scam, Verified Click Tracking",
            }
        )

    # ---------- Public Storefront Bootstrap ----------
    @app.route("/api/bootstrap")
    def api_bootstrap():
        db.increment_metric("web_visits", 1)
        ev = get_active_event()
        prods = db.list_products(active_only=True)
        prods.sort(key=lambda p: (0 if p.get("event_id") == ev["event_id"] else 1, p["price_idr"]))
        safe_prods = [
            {
                "sku": p["sku"],
                "name": p["name"],
                "category": p["category"],
                "event_id": p["event_id"],
                "is_event_hero": p.get("event_id") == ev["event_id"],
                "price_idr": p["price_idr"],
                "original_price_idr": p["original_price_idr"],
                "format_label": p["format_label"],
                "description": p["description"],
                "accent_color": p["accent_color"],
                "preview_url": f"/media/preview_{p['sku']}.png",
                "sold_count": p["sold_count"],
            }
            for p in prods
        ]
        banners = []
        for b in db.list_active_web_banners():
            banners.append({**b, "tracked_url": f"/r/{b['campaign_id']}" if b.get("target_url") else ""})
        return jsonify(
            {
                "brand": cfg.brand_name,
                "payment_provider": payments.active_provider,
                "sandbox_mode": payments.active_provider == "MOCK_QRIS",
                "bank_settlement": {
                    "bank": cfg.bank_settlement_name,
                    "configured": bool(cfg.bank_settlement_account),
                },
                "fallback_store_url": cfg.mayar_fallback_store_url,
                "bot_username": bot._bot_username,
                "active_event": ev,
                "upcoming_events": get_upcoming_events(limit=4),
                "products": safe_prods,
                "ad_packages": DEFAULT_AD_PACKAGES,
                "active_web_banners": banners,
                "recent_giveaways": db.list_recent_giveaways(limit=6),
                "affiliates": {
                    "gaming": cfg.affiliate_gaming_gear_url,
                    "student": cfg.affiliate_student_gear_url,
                    "umkm": cfg.affiliate_umkm_gear_url,
                },
                "stats": db.get_stats(),
            }
        )

    # ---------- Web Checkout: Digital Templates ----------
    @app.route("/api/orders/product", methods=["POST"])
    def api_create_product_order():
        body = request.get_json(silent=True) or {}
        sku = str(body.get("sku") or "").strip().upper()
        buyer_name = str(body.get("buyer_name") or "Pelanggan Web").strip()[:80]
        buyer_email = str(body.get("buyer_email") or "").strip()[:120]
        promo_in = str(body.get("promo_code") or "").strip().upper()

        prod = db.get_product(sku)
        if not prod:
            return jsonify({"ok": False, "error": "Produk tidak ditemukan."}), 404

        ev = get_active_event()
        price = int(prod["price_idr"])
        applied_promo = ""
        if promo_in and promo_in == ev["promo_code"].upper():
            disc = int(round(price * ev["discount_pct"] / 100.0))
            price = max(5000, price - disc)
            applied_promo = ev["promo_code"]

        order = db.create_order(
            order_type="DIGITAL_PRODUCT",
            sku_or_pkg=sku,
            item_name=prod["name"],
            amount_idr=price,
            provider=payments.active_provider,
            buyer_name=buyer_name,
            buyer_email=buyer_email,
            promo_code=applied_promo,
        )
        inv = payments.create_qris_invoice(order)
        if not inv.get("ok"):
            return jsonify({"ok": False, "error": inv.get("error", "Gagal membuat QRIS")}), 502

        return jsonify(
            {
                "ok": True,
                "order_id": order["order_id"],
                "item_name": prod["name"],
                "amount_idr": inv.get("exact_amount_idr") or price,
                "promo_applied": applied_promo,
                "provider": inv["provider"],
                "payment_url": inv["payment_url"],
                "qr_string": inv.get("qr_string", ""),
                "qr_image_url": inv.get("qr_image_url", ""),
                "sandbox": bool(inv.get("sandbox")),
            }
        )

    # ---------- Web Checkout: Self-Serve Advertising ----------
    @app.route("/api/orders/ad", methods=["POST"])
    def api_create_ad_order():
        body = request.get_json(silent=True) or {}
        pkg_code = str(body.get("package_code") or "").strip().upper()
        pkg = get_ad_package(pkg_code)
        if not pkg:
            return jsonify({"ok": False, "error": "Paket iklan tidak ditemukan."}), 404

        mod = moderate_ad_submission(
            str(body.get("title") or ""),
            str(body.get("body") or ""),
            str(body.get("target_url") or ""),
        )
        if not mod["approved"]:
            return jsonify({"ok": False, "error": "Iklan ditolak filter moderasi.", "reasons": mod["reasons"]}), 400

        adv_name = str(body.get("advertiser_name") or "Pengiklan Web").strip()[:80]
        order = db.create_order(
            order_type="AD_CAMPAIGN",
            sku_or_pkg=pkg_code,
            item_name=f"Iklan: {mod['sanitized_title']}",
            amount_idr=pkg["price_idr"],
            provider=payments.active_provider,
            buyer_name=adv_name,
        )
        camp = db.create_ad_campaign(
            order_id=order["order_id"],
            package=pkg,
            advertiser_telegram_id="",
            advertiser_name=adv_name,
            title=mod["sanitized_title"],
            body=mod["sanitized_body"],
            target_url=mod["target_url"],
        )
        inv = payments.create_qris_invoice(order)
        if not inv.get("ok"):
            return jsonify({"ok": False, "error": inv.get("error", "Gagal membuat QRIS")}), 502

        return jsonify(
            {
                "ok": True,
                "order_id": order["order_id"],
                "campaign_id": camp["campaign_id"],
                "amount_idr": inv.get("exact_amount_idr") or pkg["price_idr"],
                "provider": inv["provider"],
                "payment_url": inv["payment_url"],
                "qr_string": inv.get("qr_string", ""),
                "qr_image_url": inv.get("qr_image_url", ""),
                "sandbox": bool(inv.get("sandbox")),
            }
        )

    # ---------- Order Status Check & Secure Digital Download ----------
    @app.route("/api/orders/<order_id>")
    def api_order_status(order_id: str):
        order = db.get_order(order_id.strip().upper())
        if not order:
            return jsonify({"ok": False, "error": "Order tidak ditemukan"}), 404
        res: Dict[str, Any] = {
            "ok": True,
            "order_id": order["order_id"],
            "order_type": order["order_type"],
            "item_name": order["item_name"],
            "amount_idr": order["amount_idr"],
            "status": order["status"],
            "provider": order["provider"],
            "payment_url": order["payment_url"],
        }
        if order["status"] in ("PAID", "DELIVERED") and order["order_type"] == "DIGITAL_PRODUCT":
            res["download_url"] = f"/api/download/{order['download_token']}"
            prod = db.get_product(order["sku_or_pkg"])
            if prod and prod.get("canva_url"):
                res["canva_url"] = prod["canva_url"]
        return jsonify(res)

    @app.route("/api/download/<token>")
    def api_download_pack(token: str):
        order = db.get_order_by_download_token(token.strip())
        if not order or order["status"] not in ("PAID", "DELIVERED"):
            return jsonify({"ok": False, "error": "Link download tidak valid atau belum lunas."}), 403
        ensure_product_packs(db)
        prod = db.get_product(order["sku_or_pkg"])
        pack_path = (prod or {}).get("pack_file_path", "")
        if not pack_path or not os.path.exists(pack_path):
            return jsonify({"ok": False, "error": "File paket sedang disiapkan."}), 404
        return send_file(pack_path, as_attachment=True, download_name=f"KazePlay_{order['sku_or_pkg']}.zip")

    # ---------- Sandbox Mock QRIS Endpoint (Only Active in MOCK_QRIS Mode!) ----------
    @app.route("/api/payments/mock-pay/<order_id>", methods=["GET", "POST"])
    def api_mock_pay(order_id: str):
        if payments.active_provider != "MOCK_QRIS":
            return jsonify({"ok": False, "error": "Sandbox mock payment dinonaktifkan saat live gateway aktif."}), 403
        oid = order_id.strip().upper()
        paid = db.mark_order_paid(oid)
        if not paid:
            existing = db.get_order(oid)
            if existing and existing["status"] in ("PAID", "DELIVERED"):
                return jsonify({"ok": True, "already_paid": True, "order_id": oid, "download_url": f"/api/download/{existing['download_token']}"})
            return jsonify({"ok": False, "error": "Order tidak ditemukan"}), 404
        fulfillment = bot.deliver_paid_order(paid)
        return jsonify({"ok": True, "order_id": oid, "status": "DELIVERED", "fulfillment": fulfillment})

    # ---------- Real Production Webhook: Tripay (HMAC-SHA256 Verified) ----------
    @app.route("/api/webhooks/tripay", methods=["POST"])
    def webhook_tripay():
        raw_body = request.get_data() or b""
        sig = request.headers.get("X-Callback-Signature", "")
        if not verify_tripay_callback_signature(raw_body, sig, cfg.tripay_private_key):
            return jsonify({"success": False, "message": "Invalid signature"}), 403
        try:
            data = json.loads(raw_body.decode("utf-8"))
        except Exception:
            return jsonify({"success": False, "message": "Invalid JSON"}), 400
        if str(data.get("status") or "").upper() == "PAID":
            oid = str(data.get("merchant_ref") or "").strip().upper()
            paid = db.mark_order_paid(oid)
            if paid:
                bot.deliver_paid_order(paid)
        return jsonify({"success": True})

    # ---------- Real Production Webhook: Mayar (payment.received) ----------
    @app.route("/api/webhooks/mayar", methods=["POST"])
    def webhook_mayar():
        raw_body = request.get_data() or b""
        sig = request.headers.get("X-Mayar-Signature", request.headers.get("X-Callback-Token", ""))
        if not verify_mayar_webhook(raw_body, sig, cfg.mayar_webhook_secret):
            return jsonify({"ok": False, "message": "Invalid Mayar signature"}), 403
        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except Exception:
            return jsonify({"ok": False, "message": "Invalid JSON"}), 400
        if str(payload.get("event") or "").lower() == "payment.received":
            d = payload.get("data") or {}
            extra = d.get("extraData") or {}
            oid = str(extra.get("noCustomer") or "").strip().upper()
            order = db.get_order(oid) if oid else db.get_order_by_provider_ref(str(d.get("id") or ""))
            if order:
                paid = db.mark_order_paid(order["order_id"])
                if paid:
                    bot.deliver_paid_order(paid)
        return jsonify({"status": "ok"})

    # ---------- Background Workers (Failover Reconciliation + Ad Expiry + Radar + Backup) ----------
    if start_background:
        def _reconcile_and_expiry_loop():
            # Run an immediate reconciliation on boot to recover any orders paid during downtime!
            time.sleep(3)
            while True:
                try:
                    rec = payments.reconcile_pending_orders(bot.deliver_paid_order)
                    if rec > 0:
                        logger.info("Recovered %d paid pending orders after downtime.", rec)
                    for exp_ad in db.list_expired_published_ads():
                        if exp_ad.get("pin_post") and exp_ad.get("telegram_message_id"):
                            social.unpin_telegram_message(int(exp_ad["telegram_message_id"]))
                        db.mark_ad_expired(exp_ad["campaign_id"])
                        bot.send_ad_expiry_report(exp_ad)
                        logger.info("Expired ad campaign %s cleanly & sent performance report.", exp_ad["campaign_id"])
                except Exception as exc:
                    logger.debug("Reconcile/expiry tick error: %s", exc)
                time.sleep(cfg.reconcile_interval_minutes * 60)

        def _radar_and_promo_loop():
            last_promo_ts = 0.0
            last_backup_ts = 0.0
            time.sleep(10)
            while True:
                now = time.time()
                try:
                    run_radar_cycle(cfg, db, social, max_posts_per_cycle=2)
                except Exception as exc:
                    logger.debug("Radar cycle skipped: %s", exc)
                try:
                    if cfg.auto_post_enabled and (now - last_promo_ts) >= cfg.social_promo_interval_hours * 3600:
                        bot.broadcast_seasonal_promo()
                        last_promo_ts = now
                except Exception as exc:
                    logger.debug("Seasonal promo cycle skipped: %s", exc)
                try:
                    if (now - last_backup_ts) >= cfg.backup_interval_hours * 3600:
                        bp = db.create_consistent_backup()
                        if cfg.telegram_admin_chat_id:
                            bot.send_document(cfg.telegram_admin_chat_id, bp, caption="🛡️ Backup otomatis 24 jam SQLite KazePlay")
                        last_backup_ts = now
                except Exception as exc:
                    logger.debug("Backup cycle skipped: %s", exc)
                time.sleep(cfg.radar_interval_minutes * 60)

        threading.Thread(target=bot.poll_forever, name="kazeplay-tg-bot", daemon=True).start()
        threading.Thread(target=_reconcile_and_expiry_loop, name="kazeplay-reconcile", daemon=True).start()
        threading.Thread(target=_radar_and_promo_loop, name="kazeplay-radar-promo", daemon=True).start()

    return app


if __name__ == "__main__":
    settings = get_settings()
    flask_app = create_app(settings=settings, start_background=True)
    logger.info("KazePlay starting on http://0.0.0.0:%d (provider=%s)", settings.port, settings.payment_provider)
    flask_app.run(host="0.0.0.0", port=settings.port, debug=False, use_reloader=False)
