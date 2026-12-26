"""Environment & runtime configuration loader for KazePlay."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from typing import List

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
PACKS_DIR = os.path.join(DATA_DIR, "packs")
MEDIA_DIR = os.path.join(DATA_DIR, "generated_media")
BACKUPS_DIR = os.path.join(DATA_DIR, "backups")
DB_PATH = os.path.join(DATA_DIR, "kazeplay.db")


def load_dotenv(env_path: str | None = None) -> None:
    """Minimal zero-dependency .env loader (does not overwrite existing OS env vars)."""
    path = env_path or os.path.join(BASE_DIR, ".env")
    if not os.path.exists(path):
        return
    with open(path, "r", encoding="utf-8") as fh:
        for raw in fh:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val


def _as_bool(val: str | None, default: bool = False) -> bool:
    if val is None or val == "":
        return default
    return val.strip().lower() in ("1", "true", "yes", "on")


def _as_int(val: str | None, default: int) -> int:
    try:
        return int(str(val).strip())
    except (TypeError, ValueError):
        return default


def _as_csv(val: str | None) -> List[str]:
    if not val:
        return []
    return [x.strip() for x in val.split(",") if x.strip()]


@dataclass
class Settings:
    brand_name: str = "KazePlay"
    port: int = 8090
    public_base_url: str = "http://localhost:8090"
    admin_api_key: str = "kazeplay_local_admin_2026"

    telegram_bot_token: str = ""
    telegram_admin_chat_id: str = ""
    telegram_channel_id: str = ""

    payment_provider: str = "MOCK_QRIS"
    bank_settlement_name: str = "BNI"
    bank_settlement_account: str = ""
    bank_settlement_holder: str = "KazePlay"
    static_qris_payload: str = ""
    tripay_sandbox: bool = True
    tripay_api_key: str = ""
    tripay_private_key: str = ""
    tripay_merchant_code: str = ""
    mayar_api_key: str = ""
    mayar_webhook_secret: str = ""
    mayar_fallback_store_url: str = ""
    qiospay_merchant_code: str = ""
    qiospay_api_key: str = ""
    qiospay_private_key: str = ""
    make_social_webhook_url: str = ""
    buffer_api_key: str = ""
    buffer_org_id: str = ""
    buffer_tiktok_channel_id: str = ""
    buffer_x_channel_id: str = ""
    zernio_api_key: str = ""

    discord_webhook_urls: List[str] = field(default_factory=list)
    bluesky_handle: str = ""
    bluesky_app_password: str = ""
    ig_user_id: str = ""
    ig_access_token: str = ""
    threads_user_id: str = ""
    threads_access_token: str = ""
    fb_page_id: str = ""
    fb_access_token: str = ""
    pinterest_access_token: str = ""
    pinterest_board_id: str = ""

    affiliate_gaming_gear_url: str = ""
    affiliate_student_gear_url: str = ""
    affiliate_umkm_gear_url: str = ""

    radar_interval_minutes: int = 180
    social_promo_interval_hours: int = 12
    promo_hours_wib: List[int] = field(default_factory=lambda: [9, 13, 19])
    reconcile_interval_minutes: int = 5
    backup_interval_hours: int = 24
    auto_post_enabled: bool = True

    db_path: str = DB_PATH


def get_settings(env_path: str | None = None) -> Settings:
    load_dotenv(env_path)
    return Settings(
        brand_name=os.environ.get("BRAND_NAME", "KazePlay").strip() or "KazePlay",
        port=_as_int(os.environ.get("PORT"), 8090),
        public_base_url=os.environ.get("PUBLIC_BASE_URL", "http://localhost:8090").rstrip("/"),
        admin_api_key=os.environ.get("ADMIN_API_KEY", "kazeplay_local_admin_2026").strip(),
        telegram_bot_token=os.environ.get("TELEGRAM_BOT_TOKEN", "").strip(),
        telegram_admin_chat_id=os.environ.get("TELEGRAM_ADMIN_CHAT_ID", "").strip(),
        telegram_channel_id=os.environ.get("TELEGRAM_CHANNEL_ID", "").strip(),
        payment_provider=os.environ.get("PAYMENT_PROVIDER", "MOCK_QRIS").strip().upper(),
        bank_settlement_name=os.environ.get("BANK_SETTLEMENT_NAME", "BNI").strip() or "BNI",
        bank_settlement_account=os.environ.get("BANK_SETTLEMENT_ACCOUNT", "").strip(),
        bank_settlement_holder=os.environ.get("BANK_SETTLEMENT_HOLDER", "KazePlay").strip() or "KazePlay",
        static_qris_payload=os.environ.get("STATIC_QRIS_PAYLOAD", "").strip(),
        tripay_sandbox=_as_bool(os.environ.get("TRIPAY_SANDBOX"), True),
        tripay_api_key=os.environ.get("TRIPAY_API_KEY", "").strip(),
        tripay_private_key=os.environ.get("TRIPAY_PRIVATE_KEY", "").strip(),
        tripay_merchant_code=os.environ.get("TRIPAY_MERCHANT_CODE", "").strip(),
        mayar_api_key=os.environ.get("MAYAR_API_KEY", "").strip(),
        mayar_webhook_secret=os.environ.get("MAYAR_WEBHOOK_SECRET", "").strip(),
        mayar_fallback_store_url=os.environ.get("MAYAR_FALLBACK_STORE_URL", "").strip(),
        qiospay_merchant_code=os.environ.get("QIOSPAY_MERCHANT_CODE", "").strip(),
        qiospay_api_key=os.environ.get("QIOSPAY_API_KEY", "").strip(),
        qiospay_private_key=os.environ.get("QIOSPAY_PRIVATE_KEY", "").strip(),
        make_social_webhook_url=os.environ.get("MAKE_SOCIAL_WEBHOOK_URL", "").strip(),
        buffer_api_key=os.environ.get("BUFFER_API_KEY", "").strip(),
        buffer_org_id=os.environ.get("BUFFER_ORG_ID", "").strip(),
        buffer_tiktok_channel_id=os.environ.get("BUFFER_TIKTOK_CHANNEL_ID", "").strip(),
        buffer_x_channel_id=os.environ.get("BUFFER_X_CHANNEL_ID", "").strip(),
        zernio_api_key=os.environ.get("ZERNIO_API_KEY", "").strip(),
        discord_webhook_urls=_as_csv(os.environ.get("DISCORD_WEBHOOK_URLS")),
        bluesky_handle=os.environ.get("BLUESKY_HANDLE", "").strip(),
        bluesky_app_password=os.environ.get("BLUESKY_APP_PASSWORD", "").strip(),
        ig_user_id=os.environ.get("IG_USER_ID", "").strip(),
        ig_access_token=os.environ.get("IG_ACCESS_TOKEN", "").strip(),
        threads_user_id=os.environ.get("THREADS_USER_ID", "").strip(),
        threads_access_token=os.environ.get("THREADS_ACCESS_TOKEN", "").strip(),
        fb_page_id=os.environ.get("FB_PAGE_ID", "").strip(),
        fb_access_token=os.environ.get("FB_ACCESS_TOKEN", "").strip(),
        pinterest_access_token=os.environ.get("PINTEREST_ACCESS_TOKEN", "").strip(),
        pinterest_board_id=os.environ.get("PINTEREST_BOARD_ID", "").strip(),
        affiliate_gaming_gear_url=os.environ.get("AFFILIATE_GAMING_GEAR_URL", "").strip(),
        affiliate_student_gear_url=os.environ.get("AFFILIATE_STUDENT_GEAR_URL", "").strip(),
        affiliate_umkm_gear_url=os.environ.get("AFFILIATE_UMKM_GEAR_URL", "").strip(),
        radar_interval_minutes=max(15, _as_int(os.environ.get("RADAR_INTERVAL_MINUTES"), 180)),
        social_promo_interval_hours=max(1, _as_int(os.environ.get("SOCIAL_PROMO_INTERVAL_HOURS"), 12)),
        promo_hours_wib=[
            h for h in (_as_int(x, -1) for x in _as_csv(os.environ.get("PROMO_HOURS_WIB", "9,13,19")))
            if 0 <= h <= 23
        ] or [9, 13, 19],
        reconcile_interval_minutes=max(1, _as_int(os.environ.get("RECONCILE_INTERVAL_MINUTES"), 5)),
        backup_interval_hours=max(1, _as_int(os.environ.get("BACKUP_INTERVAL_HOURS"), 24)),
        auto_post_enabled=_as_bool(os.environ.get("AUTO_POST_ENABLED"), True),
        db_path=os.environ.get("KAZEPLAY_DB_PATH", DB_PATH).strip() or DB_PATH,
    )
