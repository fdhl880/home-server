"""
KazePlay Legal Free Games & Deals Radar (Powered by GamerPower Public API — No Auth Needed).
Automatically fetches active Epic Games Store / Steam / PC freebies, deduplicates in SQLite,
and broadcasts formatted Indonesian posts with KazePlay Store & Shopee Affiliate CTAs.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List

import requests

from core.config import Settings
from core.db import KazePlayDB
from core.events import get_active_event
from core.social_hub import SocialHub

logger = logging.getLogger("kazeplay.radar")

GAMERPOWER_URL = "https://www.gamerpower.com/api/giveaways"


def fetch_live_free_games(limit: int = 8) -> List[Dict[str, Any]]:
    """Fetch active full-game giveaways from GamerPower public JSON API."""
    try:
        resp = requests.get(
            GAMERPOWER_URL,
            params={"type": "game", "sort-by": "popularity"},
            headers={"User-Agent": "KazePlay-Radar/1.0"},
            timeout=15,
        )
        if resp.status_code != 200:
            return []
        items = resp.json()
        if not isinstance(items, list):
            return []
        cleaned: List[Dict[str, Any]] = []
        for g in items:
            if not isinstance(g, dict) or not g.get("id") or not g.get("title"):
                continue
            cleaned.append(
                {
                    "id": str(g["id"]),
                    "title": str(g["title"]).strip(),
                    "worth": str(g.get("worth") or "GRATIS").strip(),
                    "platforms": str(g.get("platforms") or "PC").strip(),
                    "description": str(g.get("description") or "").strip()[:220],
                    "open_giveaway_url": str(g.get("open_giveaway_url") or g.get("gamerpower_url") or "").strip(),
                    "image": str(g.get("image") or g.get("thumbnail") or "").strip(),
                    "end_date": str(g.get("end_date") or "Terbatas").strip(),
                }
            )
            if len(cleaned) >= limit:
                break
        return cleaned
    except Exception as exc:
        logger.debug("fetch_live_free_games skipped: %s", exc)
        return []


def run_radar_cycle(settings: Settings, db: KazePlayDB, social: SocialHub, max_posts_per_cycle: int = 2) -> Dict[str, Any]:
    """Fetch new freebies, store them, and auto-broadcast unseen high-value games."""
    items = fetch_live_free_games(limit=10)
    if not items:
        return {"fetched": 0, "posted": 0}

    ev = get_active_event()
    posted = 0
    for item in items:
        if db.is_giveaway_seen(item["id"]):
            continue
        db.mark_giveaway_seen(item)
        if posted >= max_posts_per_cycle or not settings.auto_post_enabled:
            continue

        aff_line = (
            f"\n🎧 Rekomendasi Gear Gaming Murah: {settings.affiliate_gaming_gear_url}"
            if settings.affiliate_gaming_gear_url
            else ""
        )
        title = f"🎮 GAME GRATIS: {item['title']} ({item['worth']} -> Rp 0!)"
        body = (
            f"🕹️ Platform: {item['platforms']}\n"
            f"⏳ Batas klaim: {item['end_date']}\n"
            f"🔗 Klaim resmi: {item['open_giveaway_url']}\n"
            f"<i>Sumber data: GamerPower.com</i>\n\n"
            f"🎨 Butuh Poster Turnamen / Template IG / PPT {ev['name']} siap edit? "
            f"Pakai kode <code>{ev['promo_code']}</code> (diskon {ev['discount_pct']}%) di {settings.brand_name}!\n"
            f"📢 <i>Mau turnamen / toko / UMKM kamu dipromosikan otomatis di jaringan {settings.brand_name} mulai Rp 20rb? Klik /iklan!</i>"
            f"{aff_line}"
        )
        social.broadcast(
            post_type="FREE_GAME_RADAR",
            title=title,
            text=body,
            target_url=settings.public_base_url,
            image_url=item.get("image") or "",
            cta_label="🎨 Lihat Katalog & Tools KazePlay",
        )
        posted += 1

    return {"fetched": len(items), "posted": posted}
