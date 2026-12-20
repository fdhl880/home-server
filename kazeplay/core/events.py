"""
Complete 12-Month Indonesian National, Religious, Cultural & Seasonal Events Calendar Engine.
Automatically detects the nearest Indonesian event (17+ full annual events from Jan to Dec),
activates seasonal discounts, spotlights matching template bundles, and triggers automatic
multi-media promo generation & distribution!
"""
from __future__ import annotations

from datetime import date
from typing import Any, Dict, List


INDONESIAN_EVENTS: List[Dict[str, Any]] = [
    {
        "event_id": "NEWYEAR_2027",
        "name": "Tahun Baru 2027",
        "date": "2027-01-01",
        "lead_days": 28,
        "promo_code": "NEWYEAR27",
        "discount_pct": 15,
        "theme_color": "#D4AF37",
        "tagline": "Siapkan Konten Promo, Ucapan & Resolusi Tahun Baru 2027 — Edit Langsung di Website!",
        "tags": ["tahun-baru", "ig-template", "poster", "ppt"],
    },
    {
        "event_id": "IMLEK_2027",
        "name": "Tahun Baru Imlek 2578",
        "date": "2027-02-06",
        "lead_days": 24,
        "promo_code": "IMLEK27",
        "discount_pct": 15,
        "theme_color": "#DC2626",
        "tagline": "Gong Xi Fa Cai! Bundel Hampers, Angpao, Flash Sale & Ucapan Imlek Elegan!",
        "tags": ["imlek", "hampers", "umkm", "poster"],
    },
    {
        "event_id": "VALENTINE_2027",
        "name": "Valentine & Promo Couple",
        "date": "2027-02-14",
        "lead_days": 14,
        "promo_code": "LOVE27",
        "discount_pct": 15,
        "theme_color": "#EC4899",
        "tagline": "Promo Cafe, Florist, Buket & Couple Sale Valentine Siap Posting!",
        "tags": ["valentine", "cafe", "florist", "ig-story"],
    },
    {
        "event_id": "RAMADHAN_2027",
        "name": "Ramadhan 1448H",
        "date": "2027-02-18",
        "lead_days": 28,
        "promo_code": "RAMADHAN27",
        "discount_pct": 20,
        "theme_color": "#059669",
        "tagline": "PEAK SEASON: Katalog Hampers Ramadhan, Jadwal Imsakiyah, Poster Bukber & PPT Kajian!",
        "tags": ["ramadhan", "imsakiyah", "hampers", "bukber", "ppt"],
    },
    {
        "event_id": "LEBARAN_2027",
        "name": "Idul Fitri 1448H / Lebaran",
        "date": "2027-03-20",
        "lead_days": 25,
        "promo_code": "LEBARAN27",
        "discount_pct": 20,
        "theme_color": "#10B981",
        "tagline": "Kartu Ucapan Idul Fitri, Katalog Parcel Lebaran, Info Libur Toko & Undangan Halal Bihalal!",
        "tags": ["lebaran", "idul-fitri", "parcel", "ucapan"],
    },
    {
        "event_id": "KARTINI_2027",
        "name": "Hari Kartini",
        "date": "2027-04-21",
        "lead_days": 16,
        "promo_code": "KARTINI27",
        "discount_pct": 15,
        "theme_color": "#DB2777",
        "tagline": "Poster Ucapan Hari Kartini, Promo Beauty/Fashion Wanita & Lomba Sekolah!",
        "tags": ["kartini", "batik", "fashion", "sekolah"],
    },
    {
        "event_id": "HARDIKNAS_UTBK_2027",
        "name": "Hardiknas & Musim UTBK/SNBT",
        "date": "2027-05-02",
        "lead_days": 18,
        "promo_code": "KAMPUS27",
        "discount_pct": 15,
        "theme_color": "#6366F1",
        "tagline": "PPT Tugas/Skripsi Aesthetic, CV ATS Magang, Poster Seminar & Tryout UTBK!",
        "tags": ["hardiknas", "utbk", "ppt", "cv-ats"],
    },
    {
        "event_id": "WISUDA_2027",
        "name": "Musim Wisuda & Kelulusan",
        "date": "2027-05-20",
        "lead_days": 25,
        "promo_code": "WISUDA27",
        "discount_pct": 15,
        "theme_color": "#7C3AED",
        "tagline": "Poster Ucapan Wisuda, Katalog Buket Bunga, Yearbook & Undangan Digital Kelulusan!",
        "tags": ["wisuda", "kelulusan", "buket", "undangan"],
    },
    {
        "event_id": "IDUL_ADHA_2027",
        "name": "Idul Adha 1448H & Qurban",
        "date": "2027-05-27",
        "lead_days": 21,
        "promo_code": "QURBAN27",
        "discount_pct": 15,
        "theme_color": "#0F766E",
        "tagline": "Poster Panitia Qurban Masjid/RT, Daftar Harga Hewan Qurban & Ucapan Idul Adha!",
        "tags": ["idul-adha", "qurban", "masjid", "poster"],
    },
    {
        "event_id": "BACK_TO_SCHOOL_2027",
        "name": "PPDB, MPLS & Tahun Ajaran Baru",
        "date": "2027-07-12",
        "lead_days": 25,
        "promo_code": "SEKOLAH27",
        "discount_pct": 15,
        "theme_color": "#2563EB",
        "tagline": "Banner PPDB Sekolah/Bimbel, Twibbon MPLS, Jadwal Pelajaran & PPT Presentasi!",
        "tags": ["ppdb", "mpls", "bimbel", "sekolah"],
    },
    {
        "event_id": "MERDEKA_82",
        "name": "HUT RI ke-82 (17 Agustus)",
        "date": "2027-08-17",
        "lead_days": 30,
        "promo_code": "MERDEKA82",
        "discount_pct": 17,
        "theme_color": "#DC2626",
        "tagline": "Kit Panitia 17-an RT/Sekolah: Poster Lomba, Promo Merdeka Sale & PPT Proposal/LPJ!",
        "tags": ["17-agustus", "merdeka", "lomba", "proposal"],
    },
    {
        "event_id": "HARI_SANTRI_2027",
        "name": "Maulid Nabi & Hari Santri Nasional",
        "date": "2027-10-22",
        "lead_days": 20,
        "promo_code": "SANTRI27",
        "discount_pct": 15,
        "theme_color": "#047857",
        "tagline": "Poster Peringatan Maulid Nabi, Hari Santri, Kajian Akbar & Acara Pesantren!",
        "tags": ["maulid", "hari-santri", "kajian", "poster"],
    },
    {
        "event_id": "SUMPAH_PEMUDA_2027",
        "name": "Sumpah Pemuda & Musim Pensi",
        "date": "2027-10-28",
        "lead_days": 20,
        "promo_code": "PEMUDA27",
        "discount_pct": 15,
        "theme_color": "#7C3AED",
        "tagline": "Poster Pensi Sekolah, Festival Musik, Turnamen Pemuda & Proposal Sponsor!",
        "tags": ["sumpah-pemuda", "pensi", "konser", "esports"],
    },
    {
        "event_id": "HARBOLNAS_1111",
        "name": "Harbolnas 11.11 & 12.12 Mega Sale",
        "date": "2027-11-11",
        "lead_days": 21,
        "promo_code": "SALE1111",
        "discount_pct": 20,
        "theme_color": "#EA580C",
        "tagline": "PEAK UMKM: Banner Flash Sale 11.11/12.12, Voucher Diskon, Feed & Story Marketplace!",
        "tags": ["harbolnas", "flash-sale", "umkm", "olshop"],
    },
    {
        "event_id": "HARI_GURU_2027",
        "name": "Hari Guru Nasional",
        "date": "2027-11-25",
        "lead_days": 15,
        "promo_code": "GURU27",
        "discount_pct": 15,
        "theme_color": "#0284C7",
        "tagline": "Poster Ucapan Hari Guru, Kartu Apresiasi & Slide Presentasi Sekolah!",
        "tags": ["hari-guru", "sekolah", "ucapan"],
    },
    {
        "event_id": "HARI_IBU_2027",
        "name": "Hari Ibu Nasional",
        "date": "2027-12-22",
        "lead_days": 14,
        "promo_code": "IBU27",
        "discount_pct": 15,
        "theme_color": "#E11D48",
        "tagline": "Kartu Ucapan Hari Ibu, Promo Kado/Florist/Cake & Feed Estetik!",
        "tags": ["hari-ibu", "florist", "kado", "batik"],
    },
    {
        "event_id": "NATAL_YEAREND_2027",
        "name": "Natal & Year-End Sale",
        "date": "2027-12-25",
        "lead_days": 20,
        "promo_code": "YEAREND27",
        "discount_pct": 20,
        "theme_color": "#B91C1C",
        "tagline": "Katalog Hampers Natal, Year-End Clearance Sale & Ucapan Libur Akhir Tahun!",
        "tags": ["natal", "yearend", "hampers", "sale"],
    },
]


def _next_occurrence(mm_dd_date: str, today: date) -> date:
    parts = [int(x) for x in mm_dd_date.split("-")]
    cand = date(parts[0], parts[1], parts[2])
    if cand >= today:
        return cand
    # Roll forward to next year for recurring annual dates
    try:
        nxt = date(today.year, parts[1], parts[2])
    except ValueError:
        nxt = date(today.year, parts[1], 28)
    if nxt < today:
        try:
            nxt = date(today.year + 1, parts[1], parts[2])
        except ValueError:
            nxt = date(today.year + 1, parts[1], 28)
    return nxt


def get_upcoming_events(today: date | None = None, limit: int = 17) -> List[Dict[str, Any]]:
    ref = today or date.today()
    scored: List[Dict[str, Any]] = []
    for ev in INDONESIAN_EVENTS:
        ev_date = _next_occurrence(ev["date"], ref)
        days_left = (ev_date - ref).days
        scored.append(
            {
                **ev,
                "date": ev_date.isoformat(),
                "days_left": days_left,
                "countdown_label": "HARI H!" if days_left == 0 else f"H-{days_left}",
                "is_peak_window": days_left <= int(ev.get("lead_days", 25)),
            }
        )
    scored.sort(key=lambda x: x["days_left"])
    return scored[:limit]


def get_active_event(today: date | None = None) -> Dict[str, Any]:
    upcoming = get_upcoming_events(today=today, limit=1)
    if upcoming:
        return upcoming[0]
    return {
        "event_id": "EVERGREEN_STUDIO",
        "name": "KazePlay Studio All-Season",
        "date": (today or date.today()).isoformat(),
        "lead_days": 30,
        "promo_code": "KAZEPLAY15",
        "discount_pct": 15,
        "theme_color": "#2563EB",
        "tagline": "Template Desain, Website & Iklan Lintas Medsos Siap Pakai 24 Jam!",
        "tags": ["umkm", "esports", "student"],
        "days_left": 0,
        "is_peak_window": True,
        "countdown_label": "LIVE",
    }
