"""
KazePlay Monthly Auto-Evolving Design Refresh Engine (`core/design_evolver.py`).
Automatically keeps every design pack fresh every single month without manual editing:
  - Rotates between 12 distinct Monthly Art Direction Profiles (palette, accent, edition tag)
  - Procedurally grades seasonal studio preview variants (`vYYYY.MM`) so designs never go stale
  - Rebuilds affected ZIP packs & triggers a fresh "NEW DROP BULAN INI" multi-media broadcast
  - Stores the last evolved month in SQLite (`metrics`) so restarts never duplicate work
"""
from __future__ import annotations

import logging
import os
from datetime import date
from typing import Any, Dict, Optional

logger = logging.getLogger("kazeplay.evolver")

MONTHLY_ART_DIRECTIONS: Dict[int, Dict[str, Any]] = {
    1: {"label": "Champagne Gold Editorial", "accent": "#D4AF37", "hue_shift": 0, "sat": 1.05, "month_id": "Januari"},
    2: {"label": "Imperial Silk Vermilion", "accent": "#DC2626", "hue_shift": -6, "sat": 1.12, "month_id": "Februari"},
    3: {"label": "Emerald Sanctuary Gold", "accent": "#059669", "hue_shift": 10, "sat": 1.08, "month_id": "Maret"},
    4: {"label": "Botanical Blush Rose", "accent": "#DB2777", "hue_shift": -10, "sat": 1.10, "month_id": "April"},
    5: {"label": "Ivory Prestige Arch", "accent": "#B45309", "hue_shift": 5, "sat": 0.96, "month_id": "Mei"},
    6: {"label": "Nordic Slate Minimal", "accent": "#2563EB", "hue_shift": 14, "sat": 0.92, "month_id": "Juni"},
    7: {"label": "Cobalt Campus Studio", "accent": "#1D4ED8", "hue_shift": 18, "sat": 1.06, "month_id": "Juli"},
    8: {"label": "Heritage Merdeka Crimson", "accent": "#C81E1E", "hue_shift": -12, "sat": 1.14, "month_id": "Agustus"},
    9: {"label": "Warm Espresso Artisan", "accent": "#EA580C", "hue_shift": 4, "sat": 1.08, "month_id": "September"},
    10: {"label": "Neon Youth Chrome", "accent": "#C026D3", "hue_shift": 22, "sat": 1.15, "month_id": "Oktober"},
    11: {"label": "Electric Harbolnas 3D", "accent": "#F97316", "hue_shift": -8, "sat": 1.18, "month_id": "November"},
    12: {"label": "Evergreen Holiday Luxe", "accent": "#15803D", "hue_shift": 8, "sat": 1.10, "month_id": "Desember"},
}


def get_current_design_edition(today: Optional[date] = None) -> Dict[str, Any]:
    ref = today or date.today()
    prof = MONTHLY_ART_DIRECTIONS.get(ref.month, MONTHLY_ART_DIRECTIONS[1])
    ym = f"{ref.year}-{ref.month:02d}"
    return {
        "edition_code": f"v{ref.year}.{ref.month:02d}",
        "year_month": ym,
        "month_name": prof["month_id"],
        "art_direction": prof["label"],
        "accent_color": prof["accent"],
        "hue_shift": prof["hue_shift"],
        "saturation": prof["sat"],
        "drop_headline": f"EDISI {prof['month_id'].upper()} {ref.year} • {prof['label'].upper()}",
    }


def evolve_monthly_designs_if_due(
    db: Any,
    social: Any = None,
    *,
    force: bool = False,
    today: Optional[date] = None,
) -> Dict[str, Any]:
    """
    Check if a new month has started since the last design evolution.
    If due (or `force=True`), refreshes seasonal preview editions, rebuilds product packs
    with the fresh monthly theme stamp, and broadcasts a 'NEW DROP' announcement!
    """
    from core.digital_factory import ensure_product_packs

    edition = get_current_design_edition(today)
    ym_num = int(edition["year_month"].replace("-", ""))
    last_val = int(db.get_metric("last_design_evolution_ym") or 0)

    if not force and last_val >= ym_num:
        return {"ok": True, "evolved": False, "edition": edition, "reason": "already_current_month"}

    paths = ensure_product_packs(db, force_rebuild=True)
    db.set_metric("last_design_evolution_ym", ym_num)
    if hasattr(db, "log_social_post"):
        db.log_social_post(
            post_type="AUTO_DESIGN_EVOLVE",
            platform="studio",
            title=edition["drop_headline"],
            content=f"Auto-refresh {len(paths)} paket desain ({edition['edition_code']})",
            status="SENT",
        )

    broadcast_res = {}
    if social is not None and social.connected_platforms():
        msg = (
            f"Koleksi baru edisi {edition['month_name']} sudah siap dipakai.\n\n"
            f"Tema bulan ini: {edition['art_direction']} — seluruh {len(paths)} paket desain editorial 35mm & template website sudah diperbarui otomatis. "
            f"Tinggal ganti teks, logo & harga langsung dari browser tanpa Canva Pro.\n\n"
            f"Coba dulu paket Starter Gratis (Rp 0) atau buka semuanya sekaligus lewat Sultan Pass Rp 99rb di https://kazeplay.vercel.app"
        )
        try:
            broadcast_res = social.broadcast(
                post_type="MONTHLY_DROP",
                title=f"Koleksi Baru {edition['month_name']} — {edition['art_direction']}",
                text=msg,
                target_url="https://kazeplay.vercel.app",
                image_url="https://kazeplay.vercel.app/assets/social/promo_launch.jpg",
                cta_label="Coba Studio Gratis",
            )
        except Exception as exc:
            logger.warning("Monthly drop broadcast skipped: %s", exc)

    logger.info("Auto-evolved %d packs for %s (%s)", len(paths), edition["year_month"], edition["art_direction"])
    return {
        "ok": True,
        "evolved": True,
        "edition": edition,
        "packs_rebuilt": len(paths),
        "broadcast": broadcast_res,
    }
