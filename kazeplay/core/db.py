"""
KazePlay SQLite WAL Database Layer — crash-safe, thread-safe, zero external DB needed.
Includes native online `sqlite3.backup()` for zero-downtime daily cloud backups to Telegram.
"""
from __future__ import annotations

import contextlib
import json
import os
import secrets
import sqlite3
import threading
import time
from typing import Any, Dict, List, Optional

from core.config import BACKUPS_DIR, DATA_DIR, DB_PATH

_DB_LOCK = threading.RLock()


DEFAULT_PRODUCTS: List[Dict[str, Any]] = [
    {
        "sku": "PACK_NEWYEAR_2027",
        "name": "Bundel Template Tahun Baru 2027 (IG + Poster + PPT)",
        "category": "EVENT_SEASONAL",
        "event_id": "NEWYEAR_2027",
        "price_idr": 19000,
        "original_price_idr": 35000,
        "format_label": "PPTX Editable + SVG/HTML IG Feed & Story + Poster A4",
        "description": (
            "Siap pakai untuk UMKM, OSIS, & kreator! Berisi template IG Feed 1080x1080, "
            "IG Story 1080x1920, Poster Ucapan/Promo Tahun Baru 2027, dan deck PPTX Resolusi & Promo 2027."
        ),
        "accent_color": "#38bdf8",
        "canva_url": "",
    },
    {
        "sku": "PACK_RAMADHAN_2027",
        "name": "Mega Bundel Ramadhan & Lebaran 1448H (IG + Poster + PPT)",
        "category": "EVENT_SEASONAL",
        "event_id": "RAMADHAN_2027",
        "price_idr": 29000,
        "original_price_idr": 49000,
        "format_label": "PPTX Kajian/Katalog + IG Feed Hampers + Poster Imsakiyah",
        "description": (
            "Produk musiman terlaris! Template katalog hampers Ramadhan, jadwal imsakiyah, "
            "poster kajian/bukber, ucapan Idul Fitri & PPT presentasi bernuansa hijau-gold estetik."
        ),
        "accent_color": "#10b981",
        "canva_url": "",
    },
    {
        "sku": "PACK_ESPORTS_TOURNEY",
        "name": "Esports & Gaming Creator Kit (MLBB / FF / Valorant)",
        "category": "GAMING_EVERGREEN",
        "event_id": "EVERGREEN_ESPORTS_STUDENT",
        "price_idr": 25000,
        "original_price_idr": 45000,
        "format_label": "Poster Turnamen + Bracket + IG Matchday + PPT Sponsor",
        "description": (
            "Khusus panitia turnamen & streamer gaming! Poster open registration MLBB/FF/Valorant, "
            "template matchday IG Story, overlay HUD, dan deck PPTX proposal sponsor turnamen."
        ),
        "accent_color": "#6366f1",
        "canva_url": "",
    },
    {
        "sku": "PACK_STUDENT_PPT_CV",
        "name": "Student & Campus Aesthetic Pack (PPT Tugas + CV ATS + Poster)",
        "category": "STUDENT_EVERGREEN",
        "event_id": "WISUDA_UTBK_2027",
        "price_idr": 15000,
        "original_price_idr": 29000,
        "format_label": "PPTX Aesthetic 16:9 + Poster Pensi/Wisuda + CV ATS",
        "description": (
            "Bikin tugas sekolah, presentasi kuliah, & event OSIS/wisuda kelihatan profesional! "
            "File ringan bisa langsung diedit di PowerPoint, Google Slides, WPS HP, maupun Canva."
        ),
        "accent_color": "#a855f7",
        "canva_url": "",
    },
    {
        "sku": "PACK_MERDEKA_82",
        "name": "Kit Panitia 17 Agustus HUT RI ke-82 (Poster Lomba + PPT LPJ)",
        "category": "EVENT_SEASONAL",
        "event_id": "MERDEKA_82",
        "price_idr": 19000,
        "original_price_idr": 35000,
        "format_label": "Poster Lomba 17-an + IG Merdeka Sale + PPT Proposal/LPJ",
        "description": (
            "Lengkap untuk Karang Taruna, RT/RW, sekolah, dan UMKM: poster lomba 17 Agustus, "
            "banner promo Merdeka Sale, dan template PPTX proposal & LPJ kegiatan."
        ),
        "accent_color": "#ef4444",
        "canva_url": "",
    },
    {
        "sku": "PACK_UMKM_IG_BOOST",
        "name": "UMKM Flash Sale & Menu Katalog Pack (IG + Poster Promo)",
        "category": "UMKM_EVERGREEN",
        "event_id": "IMLEK_FEB_2027",
        "price_idr": 22000,
        "original_price_idr": 39000,
        "format_label": "IG Feed Promo + Story Diskon + Poster Menu + PPT Pitch",
        "description": (
            "Tingkatkan omzet olshop, cafe, & kedai lokal dengan desain promo flash sale, "
            "pricelist menu, dan voucher diskon siap edit dalam 5 menit."
        ),
        "accent_color": "#f59e0b",
        "canva_url": "",
    },
    {
        "sku": "PACK_WEB_UMKM_CAFE",
        "name": "Template Website UMKM, Cafe & Toko Online + Order WA",
        "category": "WEBSITE_TEMPLATE",
        "event_id": "EVERGREEN_ESPORTS_STUDENT",
        "price_idr": 39000,
        "original_price_idr": 79000,
        "format_label": "Website HTML/CSS/JS Responsif + 1-File Config + Panduan Deploy Gratis",
        "description": (
            "Website landing page toko/cafe/jasa lokal siap online! Cukup edit 1 file config.js "
            "(nama toko, menu, harga, nomor WA) lalu deploy GRATIS ke Vercel/Netlify dalam 2 menit."
        ),
        "accent_color": "#0F766E",
        "canva_url": "",
    },
    {
        "sku": "PACK_WEB_PORTFOLIO_EVENT",
        "name": "Template Website Portofolio Pro + Undangan Digital Event",
        "category": "WEBSITE_TEMPLATE",
        "event_id": "WISUDA_UTBK_2027",
        "price_idr": 35000,
        "original_price_idr": 69000,
        "format_label": "2 Website Utuh (Portofolio/Link-Bio + Undangan Event) + Panduan Hosting Rp 0",
        "description": (
            "Paket 2-in-1 website responsif untuk pelajar, mahasiswa, kreator & panitia acara: "
            "web portofolio elegan + web undangan digital lengkap tombol RSVP WhatsApp."
        ),
        "accent_color": "#1D4ED8",
        "canva_url": "",
    },
]


DEFAULT_AD_PACKAGES: List[Dict[str, Any]] = [
    {
        "code": "AD_BASIC_TG",
        "name": "Basic Cross-Post (Telegram + Discord)",
        "price_idr": 20000,
        "duration_hours": 24,
        "channels": ["telegram", "discord"],
        "pin_post": False,
        "web_banner": False,
        "description": "1x Post otomatis ke Channel Telegram & Discord Partner KazePlay + laporan bukti tayang.",
    },
    {
        "code": "AD_PRO_SOCIAL",
        "name": "Pro Multi-Medsos (Telegram Pin 24j + Discord + IG/Threads + Bluesky)",
        "price_idr": 50000,
        "duration_hours": 24,
        "channels": ["telegram", "discord", "bluesky", "instagram", "threads", "facebook"],
        "pin_post": True,
        "web_banner": False,
        "description": "Auto-broadcast serentak ke semua akun medsos KazePlay terhubung + PIN 24 jam di Telegram.",
    },
    {
        "code": "AD_SULTAN_7D",
        "name": "Sultan Full-Network + Banner Web KazePlay 7 Hari",
        "price_idr": 115000,
        "duration_hours": 168,
        "channels": ["telegram", "discord", "bluesky", "instagram", "threads", "facebook", "pinterest"],
        "pin_post": True,
        "web_banner": True,
        "description": "Paket maksimal: Broadcast seluruh medsos KazePlay + Pin Telegram + Banner eksklusif 7 hari di Web Tools KazePlay.",
    },
]


class KazePlayDB:
    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
        self.init_schema()

    def connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=20.0, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        conn.execute("PRAGMA busy_timeout=15000;")
        return conn

    def init_schema(self) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    telegram_id TEXT PRIMARY KEY,
                    username TEXT DEFAULT '',
                    full_name TEXT DEFAULT '',
                    referred_by TEXT DEFAULT '',
                    referral_points INTEGER DEFAULT 0,
                    created_at INTEGER NOT NULL,
                    last_seen_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS products (
                    sku TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL,
                    event_id TEXT DEFAULT '',
                    price_idr INTEGER NOT NULL,
                    original_price_idr INTEGER NOT NULL,
                    format_label TEXT DEFAULT '',
                    description TEXT DEFAULT '',
                    accent_color TEXT DEFAULT '#6366f1',
                    pack_file_path TEXT DEFAULT '',
                    canva_url TEXT DEFAULT '',
                    active INTEGER DEFAULT 1,
                    sold_count INTEGER DEFAULT 0,
                    updated_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS orders (
                    order_id TEXT PRIMARY KEY,
                    order_type TEXT NOT NULL,
                    sku_or_pkg TEXT NOT NULL,
                    item_name TEXT NOT NULL,
                    amount_idr INTEGER NOT NULL,
                    buyer_telegram_id TEXT DEFAULT '',
                    buyer_name TEXT DEFAULT '',
                    buyer_email TEXT DEFAULT '',
                    promo_code TEXT DEFAULT '',
                    provider TEXT NOT NULL,
                    provider_ref TEXT DEFAULT '',
                    payment_url TEXT DEFAULT '',
                    qr_string TEXT DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'PENDING',
                    download_token TEXT DEFAULT '',
                    meta_json TEXT DEFAULT '{}',
                    created_at INTEGER NOT NULL,
                    paid_at INTEGER DEFAULT 0,
                    delivered_at INTEGER DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS ad_campaigns (
                    campaign_id TEXT PRIMARY KEY,
                    order_id TEXT NOT NULL,
                    package_code TEXT NOT NULL,
                    advertiser_telegram_id TEXT DEFAULT '',
                    advertiser_name TEXT DEFAULT '',
                    title TEXT NOT NULL,
                    body TEXT NOT NULL,
                    target_url TEXT DEFAULT '',
                    channels_json TEXT DEFAULT '[]',
                    pin_post INTEGER DEFAULT 0,
                    web_banner INTEGER DEFAULT 0,
                    duration_hours INTEGER DEFAULT 24,
                    status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT',
                    moderation_notes TEXT DEFAULT '',
                    published_at INTEGER DEFAULT 0,
                    expires_at INTEGER DEFAULT 0,
                    telegram_message_id INTEGER DEFAULT 0,
                    click_count INTEGER DEFAULT 0,
                    dispatch_results_json TEXT DEFAULT '{}',
                    created_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS metrics_kv (
                    k TEXT PRIMARY KEY,
                    v INTEGER DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS social_posts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    post_type TEXT NOT NULL,
                    platform TEXT NOT NULL,
                    title TEXT DEFAULT '',
                    content TEXT NOT NULL,
                    status TEXT NOT NULL,
                    external_id TEXT DEFAULT '',
                    error_msg TEXT DEFAULT '',
                    created_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS giveaways_seen (
                    giveaway_id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    platform TEXT DEFAULT '',
                    worth TEXT DEFAULT '',
                    open_url TEXT DEFAULT '',
                    image_url TEXT DEFAULT '',
                    posted_at INTEGER NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
                CREATE INDEX IF NOT EXISTS idx_ads_status ON ad_campaigns(status);
                CREATE INDEX IF NOT EXISTS idx_social_created ON social_posts(created_at DESC);
                """
            )
            now = int(time.time())
            for prod in DEFAULT_PRODUCTS:
                conn.execute(
                    """
                    INSERT OR IGNORE INTO products
                    (sku, name, category, event_id, price_idr, original_price_idr, format_label,
                     description, accent_color, canva_url, active, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
                    """,
                    (
                        prod["sku"],
                        prod["name"],
                        prod["category"],
                        prod["event_id"],
                        int(prod["price_idr"]),
                        int(prod["original_price_idr"]),
                        prod["format_label"],
                        prod["description"],
                        prod["accent_color"],
                        prod.get("canva_url", ""),
                        now,
                    ),
                )
            conn.commit()
            # Safe idempotent migration for existing databases
            cols = {r[1] for r in conn.execute("PRAGMA table_info(ad_campaigns)").fetchall()}
            if "click_count" not in cols:
                conn.execute("ALTER TABLE ad_campaigns ADD COLUMN click_count INTEGER DEFAULT 0")
                conn.commit()

    # ---------- Users & Referrals ----------
    def upsert_user(
        self,
        telegram_id: str,
        username: str = "",
        full_name: str = "",
        referred_by: str = "",
    ) -> Dict[str, Any]:
        now = int(time.time())
        tid = str(telegram_id)
        ref = str(referred_by or "").strip()
        if ref == tid:
            ref = ""
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM users WHERE telegram_id = ?", (tid,)).fetchone()
            if row is None:
                conn.execute(
                    """
                    INSERT INTO users (telegram_id, username, full_name, referred_by, referral_points, created_at, last_seen_at)
                    VALUES (?, ?, ?, ?, 0, ?, ?)
                    """,
                    (tid, username or "", full_name or "", ref, now, now),
                )
                if ref:
                    conn.execute(
                        "UPDATE users SET referral_points = referral_points + 1 WHERE telegram_id = ?",
                        (ref,),
                    )
            else:
                conn.execute(
                    "UPDATE users SET username = ?, full_name = ?, last_seen_at = ? WHERE telegram_id = ?",
                    (username or row["username"], full_name or row["full_name"], now, tid),
                )
            conn.commit()
            out = conn.execute("SELECT * FROM users WHERE telegram_id = ?", (tid,)).fetchone()
            return dict(out) if out else {}

    # ---------- Products ----------
    def list_products(self, active_only: bool = True) -> List[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            q = "SELECT * FROM products WHERE active = 1 ORDER BY sold_count DESC, price_idr ASC" if active_only else "SELECT * FROM products ORDER BY sku ASC"
            return [dict(r) for r in conn.execute(q).fetchall()]

    def get_product(self, sku: str) -> Optional[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM products WHERE sku = ?", (sku,)).fetchone()
            return dict(row) if row else None

    def set_product_pack_path(self, sku: str, pack_path: str) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "UPDATE products SET pack_file_path = ?, updated_at = ? WHERE sku = ?",
                (pack_path, int(time.time()), sku),
            )
            conn.commit()

    def update_product_canva_url(self, sku: str, canva_url: str) -> bool:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            cur = conn.execute(
                "UPDATE products SET canva_url = ?, updated_at = ? WHERE sku = ?",
                (canva_url.strip(), int(time.time()), sku),
            )
            conn.commit()
            return cur.rowcount > 0

    # ---------- Orders ----------
    def create_order(
        self,
        *,
        order_type: str,
        sku_or_pkg: str,
        item_name: str,
        amount_idr: int,
        provider: str,
        buyer_telegram_id: str = "",
        buyer_name: str = "",
        buyer_email: str = "",
        promo_code: str = "",
        meta: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        now = int(time.time())
        order_id = f"KP{time.strftime('%y%m%d')}{secrets.token_hex(3).upper()}"
        dl_token = secrets.token_urlsafe(18)
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                INSERT INTO orders
                (order_id, order_type, sku_or_pkg, item_name, amount_idr, buyer_telegram_id,
                 buyer_name, buyer_email, promo_code, provider, status, download_token, meta_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)
                """,
                (
                    order_id,
                    order_type,
                    sku_or_pkg,
                    item_name,
                    int(amount_idr),
                    str(buyer_telegram_id or ""),
                    buyer_name or "Customer",
                    buyer_email or "",
                    promo_code or "",
                    provider,
                    dl_token,
                    json.dumps(meta or {}, ensure_ascii=False),
                    now,
                ),
            )
            conn.commit()
            return dict(conn.execute("SELECT * FROM orders WHERE order_id = ?", (order_id,)).fetchone())

    def attach_payment_details(self, order_id: str, provider_ref: str, payment_url: str, qr_string: str = "") -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "UPDATE orders SET provider_ref = ?, payment_url = ?, qr_string = ? WHERE order_id = ?",
                (provider_ref or "", payment_url or "", qr_string or "", order_id),
            )
            conn.commit()

    def get_order(self, order_id: str) -> Optional[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM orders WHERE order_id = ?", (order_id,)).fetchone()
            return dict(row) if row else None

    def get_order_by_provider_ref(self, provider_ref: str) -> Optional[Dict[str, Any]]:
        if not provider_ref:
            return None
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM orders WHERE provider_ref = ?", (provider_ref,)).fetchone()
            return dict(row) if row else None

    def get_order_by_download_token(self, token: str) -> Optional[Dict[str, Any]]:
        if not token:
            return None
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM orders WHERE download_token = ?", (token,)).fetchone()
            return dict(row) if row else None

    def list_pending_orders(self, max_age_hours: int = 48) -> List[Dict[str, Any]]:
        cutoff = int(time.time()) - max_age_hours * 3600
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM orders WHERE status = 'PENDING' AND created_at >= ? ORDER BY created_at ASC",
                (cutoff,),
            ).fetchall()
            return [dict(r) for r in rows]

    def mark_order_paid(self, order_id: str) -> Optional[Dict[str, Any]]:
        """Idempotently transition order from PENDING -> PAID. Returns order dict ONLY if newly transitioned."""
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            cur = conn.execute(
                "UPDATE orders SET status = 'PAID', paid_at = ? WHERE order_id = ? AND status = 'PENDING'",
                (now, order_id),
            )
            if cur.rowcount == 0:
                return None
            row = conn.execute("SELECT * FROM orders WHERE order_id = ?", (order_id,)).fetchone()
            if row and row["order_type"] == "DIGITAL_PRODUCT":
                conn.execute(
                    "UPDATE products SET sold_count = sold_count + 1 WHERE sku = ?",
                    (row["sku_or_pkg"],),
                )
            conn.commit()
            return dict(row) if row else None

    def mark_order_delivered(self, order_id: str) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "UPDATE orders SET status = 'DELIVERED', delivered_at = ? WHERE order_id = ?",
                (int(time.time()), order_id),
            )
            conn.commit()

    # ---------- Self-Serve Ad Campaigns ----------
    def create_ad_campaign(
        self,
        *,
        order_id: str,
        package: Dict[str, Any],
        advertiser_telegram_id: str,
        advertiser_name: str,
        title: str,
        body: str,
        target_url: str,
    ) -> Dict[str, Any]:
        now = int(time.time())
        cid = f"AD{time.strftime('%y%m%d')}{secrets.token_hex(3).upper()}"
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                INSERT INTO ad_campaigns
                (campaign_id, order_id, package_code, advertiser_telegram_id, advertiser_name,
                 title, body, target_url, channels_json, pin_post, web_banner, duration_hours,
                 status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AWAITING_PAYMENT', ?)
                """,
                (
                    cid,
                    order_id,
                    package["code"],
                    str(advertiser_telegram_id or ""),
                    advertiser_name or "Advertiser",
                    title,
                    body,
                    target_url or "",
                    json.dumps(package.get("channels") or []),
                    1 if package.get("pin_post") else 0,
                    1 if package.get("web_banner") else 0,
                    int(package.get("duration_hours", 24)),
                    now,
                ),
            )
            conn.commit()
            return dict(conn.execute("SELECT * FROM ad_campaigns WHERE campaign_id = ?", (cid,)).fetchone())

    def get_ad_by_order(self, order_id: str) -> Optional[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM ad_campaigns WHERE order_id = ?", (order_id,)).fetchone()
            return dict(row) if row else None

    def mark_ad_published(
        self,
        campaign_id: str,
        duration_hours: int,
        telegram_message_id: int = 0,
        dispatch_results: Optional[Dict[str, Any]] = None,
    ) -> None:
        now = int(time.time())
        exp = now + max(1, int(duration_hours)) * 3600
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                UPDATE ad_campaigns
                SET status = 'PUBLISHED', published_at = ?, expires_at = ?,
                    telegram_message_id = ?, dispatch_results_json = ?
                WHERE campaign_id = ?
                """,
                (now, exp, int(telegram_message_id or 0), json.dumps(dispatch_results or {}), campaign_id),
            )
            conn.commit()

    def list_active_web_banners(self) -> List[Dict[str, Any]]:
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            rows = conn.execute(
                """
                SELECT campaign_id, title, body, target_url, expires_at
                FROM ad_campaigns
                WHERE status = 'PUBLISHED' AND web_banner = 1 AND expires_at > ?
                ORDER BY published_at DESC LIMIT 5
                """,
                (now,),
            ).fetchall()
            return [dict(r) for r in rows]

    def list_expired_published_ads(self) -> List[Dict[str, Any]]:
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM ad_campaigns WHERE status = 'PUBLISHED' AND expires_at > 0 AND expires_at <= ?",
                (now,),
            ).fetchall()
            return [dict(r) for r in rows]

    def mark_ad_expired(self, campaign_id: str) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute("UPDATE ad_campaigns SET status = 'EXPIRED' WHERE campaign_id = ?", (campaign_id,))
            conn.commit()

    def increment_ad_click(self, campaign_id: str) -> Optional[Dict[str, Any]]:
        """Atomically record an advertiser click and return campaign metadata for 302 redirect."""
        cid = str(campaign_id or "").strip().upper()
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute(
                "SELECT campaign_id, title, target_url, status, click_count FROM ad_campaigns WHERE campaign_id = ?",
                (cid,),
            ).fetchone()
            if not row:
                return None
            conn.execute("UPDATE ad_campaigns SET click_count = COALESCE(click_count, 0) + 1 WHERE campaign_id = ?", (cid,))
            conn.commit()
            d = dict(row)
            d["click_count"] = int(d.get("click_count") or 0) + 1
            return d

    def increment_metric(self, key: str, delta: int = 1) -> int:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "INSERT INTO metrics_kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = v + ?",
                (key, int(delta), int(delta)),
            )
            conn.commit()
            row = conn.execute("SELECT v FROM metrics_kv WHERE k = ?", (key,)).fetchone()
            return int(row["v"]) if row else 0

    def get_metric(self, key: str) -> int:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT v FROM metrics_kv WHERE k = ?", (key,)).fetchone()
            return int(row["v"]) if row else 0

    # ---------- Social Logs & Giveaways ----------
    def log_social_post(
        self,
        post_type: str,
        platform: str,
        title: str,
        content: str,
        status: str,
        external_id: str = "",
        error_msg: str = "",
    ) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                INSERT INTO social_posts (post_type, platform, title, content, status, external_id, error_msg, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (post_type, platform, title[:120], content[:2000], status, str(external_id or ""), str(error_msg or "")[:500], int(time.time())),
            )
            conn.commit()

    def is_giveaway_seen(self, giveaway_id: str) -> bool:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT 1 FROM giveaways_seen WHERE giveaway_id = ?", (str(giveaway_id),)).fetchone()
            return row is not None

    def mark_giveaway_seen(self, item: Dict[str, Any]) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                INSERT OR IGNORE INTO giveaways_seen (giveaway_id, title, platform, worth, open_url, image_url, posted_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(item.get("id", "")),
                    str(item.get("title", "")),
                    str(item.get("platforms", "")),
                    str(item.get("worth", "")),
                    str(item.get("open_giveaway_url", "")),
                    str(item.get("image", "")),
                    int(time.time()),
                ),
            )
            conn.commit()

    def list_recent_giveaways(self, limit: int = 8) -> List[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM giveaways_seen ORDER BY posted_at DESC LIMIT ?",
                (int(limit),),
            ).fetchall()
            return [dict(r) for r in rows]

    # ---------- Dashboard Stats & Safe Online Backup ----------
    def get_stats(self) -> Dict[str, Any]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            users_n = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            paid_n, rev_idr = conn.execute(
                "SELECT COUNT(*), COALESCE(SUM(amount_idr), 0) FROM orders WHERE status IN ('PAID', 'DELIVERED')"
            ).fetchone()
            pending_n = conn.execute("SELECT COUNT(*) FROM orders WHERE status = 'PENDING'").fetchone()[0]
            ads_active = conn.execute("SELECT COUNT(*) FROM ad_campaigns WHERE status = 'PUBLISHED'").fetchone()[0]
            posts_ok = conn.execute("SELECT COUNT(*) FROM social_posts WHERE status = 'SENT'").fetchone()[0]
            total_ad_clicks = conn.execute("SELECT COALESCE(SUM(click_count), 0) FROM ad_campaigns").fetchone()[0]
            web_visits = conn.execute("SELECT COALESCE(v, 0) FROM metrics_kv WHERE k = 'web_visits'").fetchone()
            return {
                "users_count": int(users_n or 0),
                "paid_orders_count": int(paid_n or 0),
                "pending_orders_count": int(pending_n or 0),
                "total_revenue_idr": int(rev_idr or 0),
                "active_ads_count": int(ads_active or 0),
                "total_ad_clicks": int(total_ad_clicks or 0),
                "social_posts_sent": int(posts_ok or 0),
                "web_visits": int(web_visits[0]) if web_visits else 0,
            }

    def create_consistent_backup(self, backup_dir: str = BACKUPS_DIR, keep_last: int = 7) -> str:
        """Online crash-safe SQLite backup (zero DB corruption even under live traffic)."""
        os.makedirs(backup_dir, exist_ok=True)
        fname = f"kazeplay_backup_{time.strftime('%Y%m%d_%H%M%S')}.db"
        dest = os.path.join(backup_dir, fname)
        with _DB_LOCK, contextlib.closing(self.connect()) as src, contextlib.closing(sqlite3.connect(dest)) as dst:
            src.backup(dst)
        # Rotate old backups so Termux storage stays clean
        existing = sorted(
            [os.path.join(backup_dir, f) for f in os.listdir(backup_dir) if f.endswith(".db")]
        )
        for old in existing[:-keep_last]:
            try:
                os.remove(old)
            except OSError:
                pass
        return dest


def get_ad_package(code: str) -> Optional[Dict[str, Any]]:
    c = str(code or "").strip().upper()
    for pkg in DEFAULT_AD_PACKAGES:
        if pkg["code"] == c:
            return pkg
    return None
