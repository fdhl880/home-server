"""
KazePlay Indonesia Event-Aware Seasonal Catalog Engine (2026–2027).
Automatically detects the closest upcoming Indonesian event/season so KazePlay's
storefront, Telegram bot, and multi-social broadcaster push the right digital
templates (IG Feed/Story, Poster, PPT, Esports, UMKM) 21 days before peak demand!
"""
from __future__ import annotations

from datetime import date
from typing import Any, Dict, List, Optional


INDONESIA_EVENT_CALENDAR: List[Dict[str, Any]] = [
    {
        "event_id": "NEWYEAR_2027",
        "name": "Tahun Baru 2027",
        "date": "2027-01-01",
        "lead_days": 25,
        "promo_code": "NEWYEAR27",
        "discount_pct": 15,
        "theme_color": "#38bdf8",
        "tagline": "Siapkan Konten Promo & Ucapan Tahun Baru 2027 — Tinggal Edit di HP!",
        "tags": ["tahun-baru", "ig-template", "poster", "ppt", "planner"],
    },
    {
        "event_id": "IMLEK_FEB_2027",
        "name": "Imlek & Promo Februari 2027",
        "date": "2027-02-06",
        "lead_days": 21,
        "promo_code": "IMLEK27",
        "discount_pct": 15,
        "theme_color": "#ef4444",
        "tagline": "Bundel Poster & IG Feed Promo Imlek / Flash Sale UMKM Februari!",
        "tags": ["imlek", "umkm", "ig-template", "poster"],
    },
    {
        "event_id": "RAMADHAN_2027",
        "name": "Ramadhan & Idul Fitri 1448H",
        "date": "2027-02-18",
        "lead_days": 25,
        "promo_code": "RAMADHAN27",
        "discount_pct": 20,
        "theme_color": "#10b981",
        "tagline": "PEAK SEASON: Bundel IG Ramadhan, Hampers, Jadwal Imsakiyah & PPT Kajian!",
        "tags": ["ramadhan", "lebaran", "ig-template", "poster", "ppt", "umkm"],
    },
    {
        "event_id": "WISUDA_UTBK_2027",
        "name": "Musim Wisuda, Kelulusan & UTBK 2027",
        "date": "2027-05-15",
        "lead_days": 30,
        "promo_code": "WISUDA27",
        "discount_pct": 15,
        "theme_color": "#a855f7",
        "tagline": "Poster Ucapan Wisuda, PPT Sidang/Yearbook & Katalog Buket Bunga Aesthetic!",
        "tags": ["wisuda", "kelulusan", "ppt", "poster", "pelajar"],
    },
    {
        "event_id": "MPLS_SCHOOL_2027",
        "name": "Back to School & MPLS OSIS 2027",
        "date": "2027-07-12",
        "lead_days": 21,
        "promo_code": "MPLS27",
        "discount_pct": 15,
        "theme_color": "#f59e0b",
        "tagline": "Kit Panitia MPLS & OSIS: Poster, Twibbon, Nametag & PPT Tugas Sekolah!",
        "tags": ["mpls", "osis", "pelajar", "ppt", "poster"],
    },
    {
        "event_id": "MERDEKA_82",
        "name": "17 Agustus — HUT RI ke-82",
        "date": "2027-08-17",
        "lead_days": 25,
        "promo_code": "MERDEKA82",
        "discount_pct": 20,
        "theme_color": "#dc2626",
        "tagline": "Bundel Lomba 17-an, PPT Proposal & LPJ Karang Taruna, Promo Merdeka Sale!",
        "tags": ["17-agustus", "kemerdekaan", "poster", "ppt", "ig-template"],
    },
]


def get_active_event(today: Optional[date] = None) -> Dict[str, Any]:
    """Return the closest upcoming Indonesian seasonal event (or fallback Evergreen Esports/Student)."""
    ref = today or date.today()
    upcoming = []
    for ev in INDONESIA_EVENT_CALENDAR:
        ev_date = date.fromisoformat(ev["date"])
        days_left = (ev_date - ref).days
        if -3 <= days_left <= 90:
            upcoming.append((days_left, ev))

    if upcoming:
        upcoming.sort(key=lambda x: x[0])
        days_left, ev = upcoming[0]
        is_hot = days_left <= int(ev.get("lead_days", 21))
        return {
            **ev,
            "days_left": days_left,
            "is_peak_window": is_hot,
            "countdown_label": (
                f"H-{days_left}" if days_left > 0 else ("HARI INI!" if days_left == 0 else "SEDANG BERLANGSUNG")
            ),
        }

    return {
        "event_id": "EVERGREEN_ESPORTS_STUDENT",
        "name": "Promo Kreatif Gaming & Pelajar",
        "date": ref.isoformat(),
        "days_left": 0,
        "lead_days": 30,
        "is_peak_window": True,
        "promo_code": "KAZE10",
        "discount_pct": 10,
        "theme_color": "#6366f1",
        "countdown_label": "ALWAYS ON",
        "tagline": "Template Turnamen Esports, IG Feed/Story, Poster & PPT Aesthetic Siap Edit!",
        "tags": ["esports", "ig-template", "poster", "ppt"],
    }


def get_upcoming_events(today: Optional[date] = None, limit: int = 4) -> List[Dict[str, Any]]:
    ref = today or date.today()
    out = []
    for ev in INDONESIA_EVENT_CALENDAR:
        ev_date = date.fromisoformat(ev["date"])
        days_left = (ev_date - ref).days
        if days_left >= -3:
            out.append({**ev, "days_left": days_left})
    out.sort(key=lambda x: x["days_left"])
    return out[:limit]
