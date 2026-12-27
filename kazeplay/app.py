"""
KazePlay — Automated Gaming & Digital Hub Server (Store + Multi-Social + Self-Serve Ads).
Runs 24/7 on Termux / Home-Server / Cloud Free Tier with zero-lost-order reconciliation,
automatic daily Telegram SQLite backups, and real Tripay/Mayar QRIS webhooks.
"""
from __future__ import annotations

import hmac
import json
import logging
import os
import threading
import time
from collections import defaultdict
from typing import Any, Dict, List, Optional

from flask import Flask, Response, jsonify, redirect, request, send_file, send_from_directory

from core.bot_telegram import KazePlayTelegramBot
from core.config import BASE_DIR, MEDIA_DIR, PACKS_DIR, Settings, get_settings
from core.db import DEFAULT_AD_PACKAGES, KazePlayDB, get_ad_package
from core.design_evolver import evolve_monthly_designs_if_due, get_current_design_edition
from core.digital_factory import SKU_ARTWORK_MAP, ensure_product_packs
from core.events import get_active_event, get_upcoming_events
from core.finance_report import (
    build_monthly_report,
    build_six_month_trend,
    export_monthly_csv,
    format_telegram_monthly_report,
    render_monthly_html_statement,
)
from core.moderation import moderate_ad_submission, validate_and_sanitize_ad_image, validate_safe_public_url
from core.payments import (
    SUPPORTED_PAYMENT_METHODS,
    PaymentManager,
    normalize_payment_method,
    verify_mayar_webhook,
    verify_qiospay_webhook,
    verify_tripay_callback_signature,
)
from core.radar import run_radar_cycle
from core.social_hub import SocialHub
from core.trend_researcher import fetch_live_indonesia_trends

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("kazeplay.app")

WEB_DIR = os.path.join(BASE_DIR, "web")
HQ_WEB_DIR = os.path.join(BASE_DIR, "hq-web")


class _SlidingRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter to stop order spam & PIN brute force."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: Dict[str, List[float]] = defaultdict(list)

    def allow(self, key: str, limit: int, window_sec: int) -> bool:
        now = time.time()
        cutoff = now - window_sec
        with self._lock:
            arr = [t for t in self._hits[key] if t > cutoff]
            if len(arr) >= limit:
                self._hits[key] = arr
                return False
            arr.append(now)
            self._hits[key] = arr
            return True

    def record(self, key: str, window_sec: int) -> int:
        now = time.time()
        cutoff = now - window_sec
        with self._lock:
            arr = [t for t in self._hits[key] if t > cutoff]
            arr.append(now)
            self._hits[key] = arr
            return len(arr)

    def count(self, key: str, window_sec: int) -> int:
        now = time.time()
        cutoff = now - window_sec
        with self._lock:
            arr = [t for t in self._hits[key] if t > cutoff]
            self._hits[key] = arr
            return len(arr)


def create_app(settings: Optional[Settings] = None, start_background: bool = False) -> Flask:
    cfg = settings or get_settings()
    db = KazePlayDB(cfg.db_path)

    # One-time automatic reset of pre-launch Natal test purchase (KP261225891639) on Termux boot
    if db.get_runtime_kv("cleanup_natal_test_v1", "") != "done":
        try:
            vst_raw = db.get_runtime_kv("vault_inventory_json", "{}") or "{}"
            vst = json.loads(vst_raw)
        except Exception:
            vst = {}
        has_natal_test = bool(db.get_order("KP261225891639")) or any(
            str(x.get("order_id") or "").upper() == "KP261225891639"
            for x in (vst.get("sold_archive") or [])
        )
        if has_natal_test:
            rst = db.reset_test_orders()
            logger.info("Auto-reset pre-launch Natal test order KP261225891639 & Vault cleanly to ED-27A: %s", rst)
        db.set_runtime_kv("cleanup_natal_test_v1", "done")

    if start_background:
        # Delay 12s + gc.collect on boot so Termux / low-RAM Android (J5 Pro 3GB) boots cool & never freezes!
        def _bg_build_packs():
            import gc as _gc
            time.sleep(12)
            ensure_product_packs(db)
            _gc.collect()
        threading.Thread(target=_bg_build_packs, name="kazeplay-pack-builder", daemon=True).start()
    else:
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
    limiter = _SlidingRateLimiter()
    app.config["MAX_CONTENT_LENGTH"] = 3 * 1024 * 1024  # 3 MB max HTTP upload body

    def _client_ip() -> str:
        fwd = (request.headers.get("CF-Connecting-IP") or request.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
        return fwd or (request.remote_addr or "unknown")

    @app.after_request
    def _add_security_and_cors_headers(resp):
        origin = (request.headers.get("Origin") or "").strip()
        pub_origin = (cfg.public_base_url or "https://kazeplay.vercel.app").rstrip("/")
        allowed_origins = {pub_origin, "https://kazeplay.vercel.app"}
        if origin in allowed_origins or origin.startswith("http://localhost:") or origin.startswith("http://127.0.0.1:"):
            resp.headers["Access-Control-Allow-Origin"] = origin
            resp.headers["Vary"] = "Origin"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type, X-Admin-Key"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        resp.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        if not request.path.startswith("/api/hq/report/"):
            resp.headers["X-Frame-Options"] = "SAMEORIGIN"
        return resp

    def _check_hq_auth() -> Optional[Response]:
        """Constant-time HQ PIN verification with brute-force IP lockout (HTTP header X-Admin-Key ONLY)."""
        ip = _client_ip()
        if limiter.count(f"hq_fail:{ip}", 300) >= 8:
            return jsonify({"ok": False, "error": "Terlalu banyak percobaan PIN salah. Tunggu 5 menit."}), 429
        expected = (cfg.admin_api_key or "").strip()
        if not expected:
            return jsonify({"ok": False, "error": "ADMIN_API_KEY belum diset di .env server."}), 503
        got = (request.headers.get("X-Admin-Key") or "").strip()
        if not got or not hmac.compare_digest(got.encode("utf-8"), expected.encode("utf-8")):
            limiter.record(f"hq_fail:{ip}", 300)
            return jsonify({"ok": False, "error": "Unauthorized — kirim Admin PIN lewat header X-Admin-Key."}), 401
        return None

    # ---------- Static Commercial Storefront + Separate Local HQ Preview ----------
    @app.route("/")
    def index():
        return send_from_directory(WEB_DIR, "index.html")

    @app.route("/iklan")
    @app.route("/ads")
    def iklan_page():
        return send_from_directory(WEB_DIR, "iklan.html")

    @app.route("/tools")
    def tools_page():
        return send_from_directory(WEB_DIR, "tools.html")

    @app.route("/m")
    def qr_menu_page():
        return send_from_directory(WEB_DIR, "m.html")

    @app.route("/hq")
    @app.route("/office")
    def hq_office():
        if os.path.exists(os.path.join(HQ_WEB_DIR, "index.html")):
            return send_from_directory(HQ_WEB_DIR, "index.html")
        return send_from_directory(WEB_DIR, "hq.html")

    @app.route("/manifest.json")
    def pwa_manifest():
        target = HQ_WEB_DIR if os.path.exists(os.path.join(HQ_WEB_DIR, "manifest.json")) else WEB_DIR
        return send_from_directory(target, "manifest.json", mimetype="application/manifest+json")

    @app.route("/sw.js")
    def pwa_sw():
        target = HQ_WEB_DIR if os.path.exists(os.path.join(HQ_WEB_DIR, "sw.js")) else WEB_DIR
        return send_from_directory(target, "sw.js", mimetype="application/javascript")

    # ---------- Executive HQ Monitoring & Monthly Financial Report APIs ----------
    @app.route("/api/hq/overview")
    def api_hq_overview():
        err = _check_hq_auth()
        if err is not None:
            return err
        ym = request.args.get("month") or None
        rep = build_monthly_report(db, ym)
        trend = build_six_month_trend(db)
        st = db.get_stats()
        ev = get_active_event()
        plats = social.connected_platforms()
        workers = [
            {
                "id": "raka",
                "name": "Raka",
                "role": "Creative Studio Bot",
                "dept": "Design & Templates",
                "status": "WORKING",
                "bubble": f"8 Pack Studio siap! Sorotan: {ev['name']} ({ev['countdown_label']})",
                "metric": f"{len(db.list_products())} Produk Aktif",
            },
            {
                "id": "sinta",
                "name": "Sinta",
                "role": "Growth & Medsos Bot",
                "dept": "Marketing & Radar",
                "status": "ONLINE" if cfg.auto_post_enabled else "STANDBY",
                "bubble": f"Medsos aktif: {', '.join(plats) or 'Telegram/Web'} • {st['social_posts_sent']} post terkirim",
                "metric": f"{st['social_posts_sent']} Post • {st['web_visits']} Visit",
            },
            {
                "id": "bima",
                "name": "Bima",
                "role": "Kasir QRIS & Finance",
                "dept": "Payment & Delivery",
                "status": "WORKING",
                "bubble": f"Gateway {payments.active_provider} • {st['paid_orders_count']} order lunas terkirim otomatis!",
                "metric": f"Rp {st['total_revenue_idr']:,}".replace(",", "."),
            },
            {
                "id": "ardi",
                "name": "Ardi",
                "role": "Security & Failover",
                "dept": "Guard & Backup",
                "status": "ONLINE",
                "bubble": f"Anti-Judol 100% aktif • {st['active_ads_count']} iklan tayang ({st['total_ad_clicks']} klik)",
                "metric": f"Uptime {int(time.time() - started_ts)}s",
            },
        ]
        return jsonify(
            {
                "ok": True,
                "brand": cfg.brand_name,
                "uptime_sec": int(time.time() - started_ts),
                "bot_online": bot.online,
                "bot_username": bot._bot_username or "KazePlay_bot",
                "payment_provider": payments.active_provider,
                "bank_settlement": f"{cfg.bank_settlement_name} {cfg.bank_settlement_account} ({cfg.bank_settlement_holder})".strip(),
                "connected_socials": plats,
                "active_event": ev,
                "workers": workers,
                "activity_feed": db.list_recent_activity(limit=12),
                "monthly_report": rep,
                "six_month_trend": trend,
            }
        )

    @app.route("/api/hq/report/<year_month>.csv")
    def api_hq_report_csv(year_month: str):
        err = _check_hq_auth()
        if err is not None:
            return err
        rep = build_monthly_report(db, year_month)
        csv_text = export_monthly_csv(rep)
        return Response(
            csv_text,
            mimetype="text/csv",
            headers={"Content-Disposition": f'attachment; filename="KazePlay_Laporan_{rep["month"]}.csv"'},
        )

    @app.route("/api/hq/report/<year_month>.html")
    def api_hq_report_html(year_month: str):
        err = _check_hq_auth()
        if err is not None:
            return err
        rep = build_monthly_report(db, year_month)
        bank_lbl = f"E-Wallet 081366948415 / Binance Pay".strip()
        return Response(render_monthly_html_statement(rep, cfg.brand_name, bank_lbl), mimetype="text/html")

    @app.route("/api/hq/action", methods=["POST"])
    def api_hq_action():
        err = _check_hq_auth()
        if err is not None:
            return err
        body = request.get_json(silent=True) or {}
        action = str(body.get("action") or "").strip().lower()
        if action == "broadcast_promo":
            res = bot.broadcast_seasonal_promo()
            return jsonify({"ok": True, "action": action, "result": res})
        if action in ("broadcast_7video", "broadcast_5video"):
            res = bot.broadcast_all_7_films()
            return jsonify({"ok": True, "action": action, "result": res})
        if action == "reset_test_orders":
            rst = db.reset_test_orders()
            rebuilt = ensure_product_packs(db, force_rebuild=True)
            return jsonify({"ok": True, "action": action, "reset": rst, "packs_rebuilt": len(rebuilt)})
        if action == "backup_db":
            bp = db.create_consistent_backup()
            return jsonify({"ok": True, "action": action, "file": os.path.basename(bp)})
        if action == "evolve_designs":
            res = evolve_monthly_designs_if_due(db, social, force=True)
            return jsonify({"ok": True, "action": action, "result": res})
        if action == "acc_order":
            oid = str(body.get("order_id") or "").strip().upper()
            paid = db.mark_order_paid(oid)
            if not paid:
                return jsonify({"ok": False, "error": f"Order {oid} tidak ditemukan atau sudah lunas."}), 404
            ful = bot.deliver_paid_order(paid)
            return jsonify({"ok": True, "action": action, "order_id": oid, "fulfillment": ful})
        if action == "reject_order":
            oid = str(body.get("order_id") or "").strip().upper()
            db.mark_order_rejected(oid)
            return jsonify({"ok": True, "action": action, "order_id": oid, "status": "REJECTED"})
        return jsonify({"ok": False, "error": "Action tidak dikenal"}), 400

    @app.route("/api/telegram/update", methods=["POST"])
    def api_telegram_forwarded_update():
        """Accepts Telegram webhook updates forwarded from Vercel (authenticated via HMAC-SHA256 of TELEGRAM_BOT_TOKEN or X-Admin-Key)."""
        raw_body = request.get_data() or b""
        inc_sig = (request.headers.get("X-Kaze-Tg-Sig") or "").strip().lower()
        tok = (cfg.telegram_bot_token or "").strip()
        sig_ok = False
        if tok and inc_sig:
            expected_sig = hmac.new(tok.encode("utf-8"), raw_body, "sha256").hexdigest().lower()
            sig_ok = hmac.compare_digest(inc_sig, expected_sig)
        if not sig_ok:
            err = _check_hq_auth()
            if err is not None:
                return err
        try:
            upd = json.loads(raw_body.decode("utf-8") or "{}")
        except Exception:
            return jsonify({"ok": False, "error": "Invalid JSON"}), 400
        if not isinstance(upd, dict):
            return jsonify({"ok": False, "error": "Invalid update"}), 400
        # Dispatch on background thread so Telegram/Vercel webhook always gets instant 200 OK
        threading.Thread(target=bot.handle_update, args=(upd,), daemon=True).start()
        return jsonify({"ok": True, "queued": True})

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
        """Tracked advertiser redirect: validates URL safety (anti-open-redirect/SSRF) & increments click_count."""
        info = db.increment_ad_click(campaign_id)
        if not info or not info.get("target_url"):
            return redirect("/", code=302)
        ok_u, safe_url = validate_safe_public_url(str(info["target_url"]))
        if not ok_u or not safe_url:
            return redirect("/", code=302)
        return redirect(safe_url, code=302)

    @app.route("/api/ads/upload", methods=["POST"])
    def api_upload_ad_banner():
        """Safe advertiser banner upload (2MB cap, Pillow verify & EXIF strip)."""
        if not limiter.allow(f"ad_upload:{_client_ip()}", limit=10, window_sec=60):
            return jsonify({"ok": False, "error": "Terlalu banyak upload. Tunggu 1 menit."}), 429
        file_obj = request.files.get("banner") or request.files.get("file")
        if not file_obj:
            return jsonify({"ok": False, "error": "Pilih file gambar banner (PNG/JPG/WEBP maks 2MB)."}), 400
        raw = file_obj.read(2 * 1024 * 1024 + 1)
        res = validate_and_sanitize_ad_image(raw, MEDIA_DIR)
        if not res.get("ok"):
            return jsonify(res), 400
        return jsonify(
            {
                "ok": True,
                "banner_url": f"/media/{res['filename']}",
                "width": res["width"],
                "height": res["height"],
            }
        )

    @app.route("/api/trends")
    def api_live_trends():
        force = str(request.args.get("refresh") or "").strip().lower() in ("1", "true", "yes")
        return jsonify(fetch_live_indonesia_trends(force_refresh=force))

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
        safe_prods = []
        for p in prods:
            art_info = SKU_ARTWORK_MAP.get(p["sku"], ("tpl_newyear_2027.webp", False))
            safe_prods.append(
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
                    "artwork_url": f"/assets/templates/{art_info[0]}",
                    "is_light_art": bool(art_info[1]),
                    "preview_url": f"/media/preview_{p['sku']}.png",
                    "sold_count": p["sold_count"],
                }
            )
        banners = []
        for b in db.list_active_web_banners():
            banners.append({**b, "tracked_url": f"/r/{b['campaign_id']}" if b.get("target_url") else ""})
        return jsonify(
            {
                "brand": cfg.brand_name,
                "design_edition": get_current_design_edition(),
                "payment_provider": payments.active_provider,
                "payment_methods": [
                    {"code": k, "label": v["label"], "group": v["group"]}
                    for k, v in SUPPORTED_PAYMENT_METHODS.items()
                ],
                "sandbox_mode": payments.active_provider == "MOCK_QRIS",
                "bank_settlement": {
                    "bank": cfg.bank_settlement_name,
                    "configured": bool(cfg.bank_settlement_account),
                },
                "fallback_store_url": cfg.mayar_fallback_store_url,
                "bot_username": bot._bot_username,
                "connected_socials": social.connected_platforms(),
                "active_event": ev,
                "upcoming_events": get_upcoming_events(limit=17),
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
        if not limiter.allow(f"order:{_client_ip()}", limit=25, window_sec=60):
            return jsonify({"ok": False, "error": "Terlalu banyak permintaan order. Tunggu sebentar."}), 429
        body = request.get_json(silent=True) or {}
        sku = str(body.get("sku") or "").strip().upper()
        buyer_name = str(body.get("buyer_name") or "Pelanggan Web").strip()[:80]
        buyer_email = str(body.get("buyer_email") or "").strip()[:120]
        promo_in = str(body.get("promo_code") or "").strip().upper()
        pay_method = normalize_payment_method(body.get("payment_method"))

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
            meta={"payment_method": pay_method},
        )
        inv = payments.create_qris_invoice(order, payment_method=pay_method)
        if not inv.get("ok"):
            return jsonify({"ok": False, "error": inv.get("error", "Gagal membuat invoice pembayaran")}), 502

        return jsonify(
            {
                "ok": True,
                "order_id": order["order_id"],
                "item_name": prod["name"],
                "amount_idr": inv.get("exact_amount_idr") or price,
                "promo_applied": applied_promo,
                "provider": inv["provider"],
                "payment_method": inv.get("payment_method", pay_method),
                "payment_method_label": inv.get("payment_method_label", pay_method),
                "payment_url": inv["payment_url"],
                "saweria_url": inv.get("saweria_url", ""),
                "qr_string": inv.get("qr_string", ""),
                "qr_image_url": inv.get("qr_image_url", ""),
                "va_number": inv.get("va_number", ""),
                "bank_name": inv.get("bank_name", ""),
                "bank_account": inv.get("bank_account", ""),
                "bank_holder": inv.get("bank_holder", ""),
                "unique_code": inv.get("unique_code", 0),
                "sandbox": bool(inv.get("sandbox")),
            }
        )

    # ---------- Web Checkout: Self-Serve Advertising ----------
    @app.route("/api/orders/ad", methods=["POST"])
    def api_create_ad_order():
        if not limiter.allow(f"order:{_client_ip()}", limit=20, window_sec=60):
            return jsonify({"ok": False, "error": "Terlalu banyak permintaan iklan. Tunggu sebentar."}), 429
        body = request.get_json(silent=True) or {}
        pkg_code = str(body.get("package_code") or "").strip().upper()
        pay_method = normalize_payment_method(body.get("payment_method"))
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

        banner_url = str(body.get("banner_image_url") or "").strip()
        if banner_url and not banner_url.startswith("/media/ad_banner_"):
            banner_url = ""
        # Accept verified base64 poster directly from Vercel /iklan checkout so custom posters always appear!
        banner_data = str(body.get("banner_image_data") or "").strip()
        if not banner_url and banner_data and "," in banner_data:
            import base64 as _b64
            try:
                raw_b = _b64.b64decode(banner_data.split(",", 1)[1])
                if 512 <= len(raw_b) <= 2 * 1024 * 1024:
                    val_b = validate_and_sanitize_ad_image(raw_b, MEDIA_DIR)
                    if val_b.get("ok") and val_b.get("filename"):
                        banner_url = f"/media/{val_b['filename']}"
            except Exception:
                pass

        motion_preset = str(body.get("motion_preset") or "client_keynote").strip()[:40]
        if not motion_preset.startswith("client_"):
            motion_preset = "client_keynote"
        accent_hex = str(body.get("accent_hex") or "#9A7640").strip()[:16]
        buyer_email = str(body.get("buyer_email") or "").strip()[:120]
        adv_name = str(body.get("advertiser_name") or body.get("buyer_name") or "Pengiklan Web").strip()[:80]
        order = db.create_order(
            order_type="AD_CAMPAIGN",
            sku_or_pkg=pkg_code,
            item_name=f"Iklan: {mod['sanitized_title']}",
            amount_idr=pkg["price_idr"],
            provider=payments.active_provider,
            buyer_name=adv_name,
            buyer_email=buyer_email,
            meta={"payment_method": pay_method, "banner_image_url": banner_url, "motion_preset": motion_preset, "accent_hex": accent_hex},
        )
        camp = db.create_ad_campaign(
            order_id=order["order_id"],
            package=pkg,
            advertiser_telegram_id="",
            advertiser_name=adv_name,
            title=mod["sanitized_title"],
            body=mod["sanitized_body"],
            target_url=mod["target_url"],
            banner_image_url=banner_url,
            motion_preset=motion_preset,
            accent_hex=accent_hex,
        )
        inv = payments.create_qris_invoice(order, payment_method=pay_method)
        if not inv.get("ok"):
            return jsonify({"ok": False, "error": inv.get("error", "Gagal membuat invoice pembayaran")}), 502

        return jsonify(
            {
                "ok": True,
                "order_id": order["order_id"],
                "campaign_id": camp["campaign_id"],
                "amount_idr": inv.get("exact_amount_idr") or pkg["price_idr"],
                "provider": inv["provider"],
                "payment_method": inv.get("payment_method", pay_method),
                "payment_method_label": inv.get("payment_method_label", pay_method),
                "payment_url": inv["payment_url"],
                "saweria_url": inv.get("saweria_url", ""),
                "qr_string": inv.get("qr_string", ""),
                "qr_image_url": inv.get("qr_image_url", ""),
                "va_number": inv.get("va_number", ""),
                "bank_name": inv.get("bank_name", ""),
                "bank_account": inv.get("bank_account", ""),
                "bank_holder": inv.get("bank_holder", ""),
                "unique_code": inv.get("unique_code", 0),
                "sandbox": bool(inv.get("sandbox")),
            }
        )

    @app.route("/api/ads/stats/<campaign_id>")
    def api_ad_stats(campaign_id: str):
        camp = db.get_ad_by_campaign_id(campaign_id)
        if not camp:
            return jsonify({"ok": False, "error": "Kampanye tidak ditemukan."}), 404
        return jsonify({
            "ok": True,
            "campaign_id": camp["campaign_id"],
            "title": camp["title"],
            "advertiser_name": camp["advertiser_name"],
            "status": camp["status"],
            "click_count": int(camp.get("click_count") or 0),
            "duration_hours": int(camp.get("duration_hours") or 24),
            "published_at": int(camp.get("published_at") or 0),
            "expires_at": int(camp.get("expires_at") or 0),
        })

    # ---------- Optional Web Account Sync Endpoints (Vercel Serverless <-> SQLite) ----------
    @app.route("/api/accounts/<op>", methods=["POST"])
    def api_web_accounts(op: str):
        if not _check_admin_auth():
            return jsonify({"ok": False, "error": "Unauthorized"}), 401
        body = request.get_json(silent=True) or {}
        em = str(body.get("email") or "").strip().lower()
        if not em or "@" not in em:
            return jsonify({"ok": False, "error": "Email wajib diisi."}), 400
        if op == "register":
            res = db.register_web_account(em, str(body.get("name") or ""), str(body.get("password_hash") or ""), body.get("local_data") or {})
            return jsonify(res), (200 if res.get("ok") else 409)
        if op == "login":
            res = db.login_web_account(em, str(body.get("password_hash") or ""), body.get("local_data") or {})
            return jsonify(res), (200 if res.get("ok") else 401)
        if op == "get":
            acct = db.get_web_account(em)
            if not acct:
                return jsonify({"ok": False, "error": "Not found"}), 404
            return jsonify({"ok": True, "account": acct})
        if op == "sync":
            res = db.sync_web_account(em, body.get("account") or {})
            return jsonify(res), (200 if res.get("ok") else 404)
        return jsonify({"ok": False, "error": "Unsupported op"}), 400

    @app.route("/api/vault")
    def api_vault_state():
        from core.events import get_five_year_roadmap
        from core.vault_engine import get_sku_vault_info, list_sold_archive

        prods = db.list_products(active_only=True)
        ed_map = {p["sku"]: get_sku_vault_info(db, p["sku"]) for p in prods}
        return jsonify(
            {
                "ok": True,
                "exclusive_policy": "1-of-1 Sold-Out & Auto-Restock Vault (5 Tahun · 2027–2031)",
                "five_year_roadmap": get_five_year_roadmap(),
                "editions_map": ed_map,
                "sold_archive": list_sold_archive(db, limit=20),
            }
        )

    @app.route("/api/orders/<order_id>/confirm-transfer", methods=["POST"])
    def api_confirm_transfer(order_id: str):
        """Accepts verified payment proof screenshot (anti-duplicate SHA-256) and sends Telegram [ACC / TOLAK] buttons."""
        import base64 as _b64
        import hashlib as _hl

        if not limiter.allow(f"proof:{_client_ip()}", limit=12, window_sec=60):
            return jsonify({"ok": False, "error": "Terlalu banyak unggahan bukti. Tunggu 1 menit."}), 429
        oid = order_id.strip().upper()
        order = db.get_order(oid)
        if not order:
            return jsonify({"ok": False, "error": "Order tidak ditemukan."}), 404
        if order["status"] in ("PAID", "DELIVERED"):
            return jsonify({"ok": True, "order_id": oid, "status": order["status"], "already_paid": True})

        raw_img = b""
        note = ""
        if request.files.get("proof") or request.files.get("file"):
            fobj = request.files.get("proof") or request.files.get("file")
            raw_img = fobj.read(2 * 1024 * 1024 + 1)
            note = str(request.form.get("note") or "")[:200]
        else:
            body = request.get_json(silent=True) or {}
            note = str(body.get("note") or "")[:200]
            data_url = str(body.get("proof_image") or "").strip()
            if data_url and "," in data_url:
                try:
                    raw_img = _b64.b64decode(data_url.split(",", 1)[1])
                except Exception:
                    raw_img = b""

        if not raw_img:
            return jsonify({"ok": False, "error": "Wajib lampirkan foto bukti transfer (PNG/JPG/WEBP maks 2 MB)."}), 400

        proof_hash = _hl.sha256(raw_img).hexdigest()
        seen_raw = db.get_runtime_kv("seen_proof_hashes_json", "[]")
        try:
            seen_list = json.loads(seen_raw)
        except Exception:
            seen_list = []
        if proof_hash in seen_list:
            return jsonify({"ok": False, "error": "Bukti transfer yang sama sudah pernah dikirim sebelumnya (anti-duplikat)."}), 409

        val = validate_and_sanitize_ad_image(raw_img, MEDIA_DIR)
        if not val.get("ok"):
            return jsonify({"ok": False, "error": val.get("error", "Foto bukti tidak valid.")}), 400

        seen_list.insert(0, proof_hash)
        db.set_runtime_kv("seen_proof_hashes_json", json.dumps(seen_list[:500]))
        proof_path = os.path.join(MEDIA_DIR, val["filename"])
        bot.notify_manual_transfer_confirmation(order, note=note, proof_path=proof_path)
        return jsonify({
            "ok": True,
            "order_id": oid,
            "status": "AWAITING_ACC",
            "proof_sha256": proof_hash[:16].upper(),
            "message": "Bukti transfer diterima & dikirim ke Admin Telegram untuk tombol ACC/Tolak.",
        })

    # ---------- Order Status Check & Secure Digital Download ----------
    @app.route("/api/orders/<order_id>")
    def api_order_status(order_id: str):
        order = db.get_order(order_id.strip().upper())
        if not order:
            return jsonify({"ok": False, "error": "Order tidak ditemukan"}), 404
        if order["status"] == "PENDING" and str(order.get("provider") or "").upper() == "QIOSPAY":
            if payments.check_remote_payment_status(order) == "PAID":
                paid = db.mark_order_paid(order["order_id"])
                if paid:
                    bot.deliver_paid_order(paid)
                    order = db.get_order(order["order_id"]) or paid
        sku_up = str(order.get("sku_or_pkg") or "").upper()
        res: Dict[str, Any] = {
            "ok": True,
            "order_id": order["order_id"],
            "order_type": order["order_type"],
            "sku_or_pkg": sku_up,
            "item_name": order["item_name"],
            "amount_idr": order["amount_idr"],
            "status": order["status"],
            "provider": order["provider"],
            "payment_url": order["payment_url"],
            "paid_at": int(order.get("paid_at") or 0),
            "created_at": int(order.get("created_at") or 0),
        }
        if order["status"] in ("PAID", "DELIVERED") and order["order_type"] == "DIGITAL_PRODUCT":
            res["download_url"] = f"/api/download/{order['download_token']}"
            prod = db.get_product(order["sku_or_pkg"])
            if prod and prod.get("canva_url"):
                res["canva_url"] = prod["canva_url"]
            if sku_up == "PACK_SULTAN_ALL_ACCESS":
                paid_ts = int(order.get("paid_at") or order.get("created_at") or time.time())
                exp_ts = paid_ts + 30 * 86400
                now_ts = int(time.time())
                is_exp = now_ts > exp_ts
                res["pass_duration_days"] = 30
                res["expires_at"] = exp_ts
                res["expired"] = is_exp
                res["days_remaining"] = 0 if is_exp else max(1, int((exp_ts - now_ts + 86399) // 86400))
                res["is_sultan"] = not is_exp
                res["is_pro_pass"] = not is_exp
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
        # Path traversal containment check: ensure served pack is strictly inside PACKS_DIR
        real_packs = os.path.realpath(PACKS_DIR)
        real_target = os.path.realpath(pack_path)
        if not real_target.startswith(real_packs + os.sep):
            return jsonify({"ok": False, "error": "Akses file ditolak."}), 403
        return send_file(real_target, as_attachment=True, download_name=f"KazePlay_{order['sku_or_pkg']}.zip")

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

    # ---------- Real Production Webhook: QiosPay v1 (HMAC-SHA256 + Anti-Replay) ----------
    @app.route("/api/webhooks/qiospay", methods=["POST"])
    def webhook_qiospay():
        raw_body = request.get_data() or b""
        if str(request.headers.get("X-QiosPay-Mode") or "").strip().lower() == "test":
            return jsonify({"ok": False, "error": "Sandbox test webhook rejected in live mode"}), 400
        sig_header = request.headers.get("X-QiosPay-Signature", "")
        if not verify_qiospay_webhook(raw_body, sig_header, cfg.qiospay_private_key):
            return jsonify({"ok": False, "error": "Invalid X-QiosPay-Signature"}), 401
        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except Exception:
            return jsonify({"ok": False, "error": "Invalid JSON"}), 400
        if str(payload.get("mode") or "").lower() == "test":
            return jsonify({"ok": False, "error": "Sandbox test payload rejected in live mode"}), 400
        event = str(payload.get("event") or request.headers.get("X-QiosPay-Event") or "").lower()
        if event == "ping":
            return jsonify({"ok": True, "pong": True}), 200
        if event == "invoice.paid":
            d = payload.get("data") if isinstance(payload.get("data"), dict) else {}
            oid = str(d.get("ref_id") or "").strip().upper()
            order = db.get_order(oid) if oid else db.get_order_by_provider_ref(str(d.get("id") or ""))
            if not order:
                logger.info("QiosPay webhook paid for unknown order ref_id=%s", oid)
                return jsonify({"ok": True, "matched": False}), 200
            paid_amt = max(int(d.get("amount") or 0), int(d.get("total_amount") or 0))
            if paid_amt < int(order["amount_idr"]):
                logger.warning("QiosPay underpayment %s: %d < %d", order["order_id"], paid_amt, order["amount_idr"])
                return jsonify({"ok": False, "error": "Underpayment"}), 200
            paid = db.mark_order_paid(order["order_id"])
            fulfillment = bot.deliver_paid_order(paid) if paid else {"already_processed": True}
            logger.info("QIOSPAY WEBHOOK LUNAS! Order %s (Rp %d by %s)", order["order_id"], paid_amt, d.get("paid_by", "-"))
            return jsonify({"ok": True, "matched": True, "order_id": order["order_id"], "status": "DELIVERED", "fulfillment": fulfillment}), 200
        return jsonify({"ok": True, "event": event}), 200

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

    @app.route("/api/webhooks/saweria", methods=["POST"])
    def webhook_saweria():
        """
        Official Saweria HTTP Webhook (HMAC-SHA256 verified via `Saweria-Callback-Signature`).
        Signature formula per saweria.co docs: HMAC_SHA256(stream_key, f"{version}{id}{amount_raw}{donator_name}{donator_email}")
        Matches Order ID (`KP...`) inside `message` AND requires `amount_raw >= order.amount_idr`!
        """
        import re as _re

        stream_key = (os.environ.get("SAWERIA_STREAM_KEY") or "").strip()
        if not stream_key:
            return jsonify({"ok": False, "error": "SAWERIA_STREAM_KEY belum dikonfigurasi"}), 503
        data = request.get_json(silent=True) or {}
        inc_sig = (request.headers.get("Saweria-Callback-Signature") or "").strip().lower()
        msg_str = "".join(
            str(data.get(k, ""))
            for k in ("version", "id", "amount_raw", "donator_name", "donator_email")
        )
        expected = hmac.new(stream_key.encode("utf-8"), msg_str.encode("utf-8"), "sha256").hexdigest().lower()
        if not inc_sig or not hmac.compare_digest(inc_sig, expected):
            return jsonify({"ok": False, "error": "Invalid Saweria-Callback-Signature"}), 403

        amount_raw = int(data.get("amount_raw") or 0)
        message_txt = str(data.get("message") or "").upper()
        m_oid = _re.search(r"\bKP[0-9]{6}[A-F0-9]{6}\b", message_txt)
        order = db.get_order(m_oid.group(0)) if m_oid else db.find_pending_order_by_exact_amount(amount_raw, max_age_hours=3)
        if not order:
            logger.info("Saweria webhook Rp %d (no matching order in message='%s')", amount_raw, message_txt[:60])
            return jsonify({"ok": True, "matched": False}), 200
        if amount_raw < int(order["amount_idr"]):
            logger.warning("Saweria underpayment for %s: got Rp %d < Rp %d", order["order_id"], amount_raw, order["amount_idr"])
            return jsonify({"ok": False, "matched": False, "error": "Underpayment"}), 200

        paid = db.mark_order_paid(order["order_id"])
        fulfillment = bot.deliver_paid_order(paid) if paid else {"already_processed": True}
        logger.info("SAWERIA WEBHOOK LUNAS! Order %s (Rp %d)", order["order_id"], amount_raw)
        return jsonify({"ok": True, "matched": True, "order_id": order["order_id"], "status": "DELIVERED", "fulfillment": fulfillment})

    # ---------- Real-Time HP Server Auto-Mutation Webhook (Termux Listener / Tasker / MacroDroid) ----------
    @app.route("/api/webhooks/mutation", methods=["POST"])
    def webhook_auto_mutation():
        """
        Matches incoming payment notification nominal (DANA/GoPay/BNI/OVO/ShopeePay/QRIS)
        from HP Server (`termux_notif_listener.py` or Tasker/MacroDroid) against PENDING orders
        using exact collision-free unique amount -> Instant Auto-Lunas in 3 seconds with 0% fee!
        """
        raw_body = request.get_data() or b""
        secret = (os.environ.get("MUTATION_WEBHOOK_SECRET") or cfg.admin_api_key or "").strip()
        if not secret:
            return jsonify({"ok": False, "error": "MUTATION_WEBHOOK_SECRET belum dikonfigurasi"}), 503

        inc_sig = (request.headers.get("X-Mutation-Signature") or "").strip().lower()
        inc_tok = (request.headers.get("X-Mutation-Secret") or "").strip()
        expected_sig = hmac.new(secret.encode("utf-8"), raw_body, "sha256").hexdigest().lower()
        sig_ok = bool(inc_sig) and hmac.compare_digest(inc_sig, expected_sig)
        tok_ok = bool(inc_tok) and hmac.compare_digest(inc_tok.encode("utf-8"), secret.encode("utf-8"))
        if not (sig_ok or tok_ok):
            return jsonify({"ok": False, "error": "Invalid mutation signature/secret"}), 403

        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except Exception:
            return jsonify({"ok": False, "error": "Invalid JSON"}), 400

        nominal = 0
        try:
            nominal = int(payload.get("nominal") or 0)
        except (TypeError, ValueError):
            nominal = 0
        raw_text = str(payload.get("text") or payload.get("message") or "")
        if nominal <= 0 and raw_text:
            from termux_notif_listener import extract_rupiah_amount
            nominal = int(extract_rupiah_amount(raw_text) or 0)

        if nominal < 1000:
            return jsonify({"ok": False, "matched": False, "error": "Nominal tidak valid"}), 400

        order = db.find_pending_order_by_exact_amount(nominal, max_age_hours=3)
        if not order:
            logger.info("Mutation received Rp %d (%s) — no matching pending order.", nominal, payload.get("app", "HP"))
            return jsonify({"ok": True, "matched": False, "nominal": nominal}), 200

        paid = db.mark_order_paid(order["order_id"])
        fulfillment = bot.deliver_paid_order(paid) if paid else {"already_processed": True}
        logger.info("AUTO-MUTATION LUNAS! Order %s matched Rp %d from %s", order["order_id"], nominal, payload.get("app", "HP"))
        return jsonify({
            "ok": True,
            "matched": True,
            "order_id": order["order_id"],
            "nominal": nominal,
            "status": "DELIVERED",
            "fulfillment": fulfillment,
        })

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
            import gc as _gc
            from core.video_factory import _is_low_ram_termux
            last_backup_ts = 0.0
            time.sleep(45 if _is_low_ram_termux() else 10)
            while True:
                now = time.time()
                try:
                    run_radar_cycle(cfg, db, social, max_posts_per_cycle=2)
                except Exception as exc:
                    logger.debug("Radar cycle skipped: %s", exc)
                try:
                    fetch_live_indonesia_trends(force_refresh=False)
                except Exception as exc:
                    logger.debug("Live trend research tick skipped: %s", exc)
                try:
                    evolve_monthly_designs_if_due(db, social, force=False)
                except Exception as exc:
                    logger.debug("Monthly design evolution tick skipped: %s", exc)
                try:
                    if (now - last_backup_ts) >= cfg.backup_interval_hours * 3600:
                        bp = db.create_consistent_backup()
                        if cfg.telegram_admin_chat_id:
                            bot.send_document(cfg.telegram_admin_chat_id, bp, caption="🛡️ Backup otomatis 24 jam SQLite KazePlay")
                            # Auto-send executive monthly financial report on the 1st of each month!
                            if time.localtime().tm_mday == 1:
                                rep_m = build_monthly_report(db)
                                bot.send_message(cfg.telegram_admin_chat_id, format_telegram_monthly_report(rep_m, cfg.brand_name))
                        last_backup_ts = now
                except Exception as exc:
                    logger.debug("Backup cycle skipped: %s", exc)
                _gc.collect()
                time.sleep(cfg.radar_interval_minutes * 60)

        def _prime_time_motion_promo_loop():
            """Broadcast KazePlay 7-Beat Motion Graphics MP4 across all 7 channels at exact WIB prime hours (default 09:00, 13:00, 19:00 WIB)."""
            from datetime import datetime, timedelta, timezone as _tz
            from core.video_factory import _is_low_ram_termux
            wib_tz = _tz(timedelta(hours=7))
            time.sleep(75 if _is_low_ram_termux() else 20)
            while True:
                try:
                    if cfg.auto_post_enabled and cfg.promo_hours_wib:
                        now_wib = datetime.now(wib_tz)
                        if now_wib.hour in cfg.promo_hours_wib:
                            slot_key = now_wib.strftime("%Y-%m-%d-%H")
                            if db.get_runtime_kv("last_motion_promo_slot_wib", "") != slot_key:
                                db.set_runtime_kv("last_motion_promo_slot_wib", slot_key)
                                logger.info("Prime-time %02d:00 WIB -> broadcasting KazePlay 7-Beat Motion Graphics to all 7 channels!", now_wib.hour)
                                bot.broadcast_seasonal_promo(slot_hour_wib=now_wib.hour)
                except Exception as exc:
                    logger.debug("Prime-time motion promo tick skipped: %s", exc)
                time.sleep(60)

        threading.Thread(target=bot.poll_forever, name="kazeplay-tg-bot", daemon=True).start()
        threading.Thread(target=_reconcile_and_expiry_loop, name="kazeplay-reconcile", daemon=True).start()
        threading.Thread(target=_radar_and_promo_loop, name="kazeplay-radar-promo", daemon=True).start()
        threading.Thread(target=_prime_time_motion_promo_loop, name="kazeplay-prime-motion", daemon=True).start()

    return app


if __name__ == "__main__":
    import shutil as _shutil
    import subprocess as _subprocess
    if _shutil.which("termux-wake-lock"):
        try:
            _subprocess.run(["termux-wake-lock"], check=False, timeout=5)
            logger.info("termux-wake-lock otomatis aktif!")
        except Exception:
            pass
    settings = get_settings()
    flask_app = create_app(settings=settings, start_background=True)
    logger.info("KazePlay starting on http://0.0.0.0:%d (provider=%s)", settings.port, settings.payment_provider)
    flask_app.run(host="0.0.0.0", port=settings.port, debug=False, use_reloader=False)
