"""
Complete 5-Year (2026-2031) Indonesian National, Religious, Cultural & Seasonal Events Calendar Engine.
Includes precision lunar/Hijri dates across 2027-2031 (including 2030's double Ramadhan 1451H & 1452H
and back-to-back Imlek/Lebaran in 2029 & 2031), plus 5 completely distinct annual Art Directions so
every single year's automated campaigns, designs, and edition themes remain fresh and non-repetitive.
"""
from __future__ import annotations

from datetime import date
from typing import Any, Dict, List


FIVE_YEAR_ART_DIRECTIONS: Dict[int, Dict[str, str]] = {
    2026: {
        "year_theme": "Archival Swiss 35mm",
        "signature_palette": "#0E0E10 / #FAF9F6 / #D4B886",
        "typography_mood": "Instrument Serif + Swiss Grid",
        "motion_preset": "apple_kinetic",
    },
    2027: {
        "year_theme": "Pentagram Editorial Monograph",
        "signature_palette": "#0E0E10 / #F5F2EB / #9A7640",
        "typography_mood": "High-Contrast Editorial Serif & Vertical Spine",
        "motion_preset": "dumbar_grid",
    },
    2028: {
        "year_theme": "Neo-Constructivist Chrome & Vermilion",
        "signature_palette": "#111216 / #EFECE4 / #D92D20",
        "typography_mood": "Architectural Grotesk & Metallic Accents",
        "motion_preset": "linear_3d",
    },
    2029: {
        "year_theme": "Kyoto Wabi-Sabi & Indigo Silk",
        "signature_palette": "#12241E / #F6F2E9 / #C6923A",
        "typography_mood": "Quiet Letterpress & Asymmetrical Space",
        "motion_preset": "editorial_film",
    },
    2030: {
        "year_theme": "Kinetic Bauhaus Print & Cobalt",
        "signature_palette": "#0E1B42 / #FAF8F3 / #E63928",
        "typography_mood": "Dialectical Geometry & Scanline Type",
        "motion_preset": "dumbar_grid",
    },
    2031: {
        "year_theme": "Sculptural Obsidian & Alabaster Light",
        "signature_palette": "#09090B / #F4EFE6 / #E0C078",
        "typography_mood": "Monolithic Chiaroscuro & Minimalist Foil",
        "motion_preset": "apple_kinetic",
    },
}

# Exact 5-Year Multi-Year Lunar/Hijri & National Schedule (2027-2031)
FIVE_YEAR_LUNAR_SCHEDULE: Dict[int, Dict[str, Any]] = {
    2027: {
        "hijri": "1448H", "imlek_year": "2578", "hut_ri": 82,
        "IMLEK": "2027-02-06", "RAMADHAN": "2027-02-08", "LEBARAN": "2027-03-10", "IDUL_ADHA": "2027-05-17",
    },
    2028: {
        "hijri": "1449H", "imlek_year": "2579", "hut_ri": 83,
        "IMLEK": "2028-01-26", "RAMADHAN": "2028-01-28", "LEBARAN": "2028-02-27", "IDUL_ADHA": "2028-05-05",
    },
    2029: {
        "hijri": "1450H", "imlek_year": "2580", "hut_ri": 84,
        "IMLEK": "2029-02-13", "RAMADHAN": "2029-01-16", "LEBARAN": "2029-02-14", "IDUL_ADHA": "2029-04-24",
    },
    2030: {
        "hijri": "1451H", "imlek_year": "2581", "hut_ri": 85,
        "IMLEK": "2030-02-03", "RAMADHAN": "2030-01-05", "LEBARAN": "2030-02-04", "IDUL_ADHA": "2030-04-13",
        "RAMADHAN_2": "2030-12-26",  # Double Ramadhan year!
    },
    2031: {
        "hijri": "1452H", "imlek_year": "2582", "hut_ri": 86,
        "IMLEK": "2031-01-23", "RAMADHAN": "2031-12-15", "LEBARAN": "2031-01-24", "IDUL_ADHA": "2031-04-02",
    },
}

# Primary canonical event templates (backward compatible event_ids + dynamic 5-year date resolution)
INDONESIAN_EVENTS: List[Dict[str, Any]] = [
    {
        "event_id": "NEWYEAR_2027",
        "base_key": "NEWYEAR",
        "name": "Tahun Baru 2027",
        "date": "2027-01-01",
        "lead_days": 28,
        "promo_code": "NEWYEAR27",
        "discount_pct": 15,
        "theme_color": "#D4AF37",
        "tagline": "Siapkan Konten Promo, Ucapan & Resolusi Tahun Baru — Edit Langsung di Website!",
        "tags": ["tahun-baru", "ig-template", "poster", "ppt"],
    },
    {
        "event_id": "IMLEK_2027",
        "base_key": "IMLEK",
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
        "event_id": "RAMADHAN_2027",
        "base_key": "RAMADHAN",
        "name": "Ramadhan 1448H",
        "date": "2027-02-08",
        "lead_days": 28,
        "promo_code": "RAMADHAN27",
        "discount_pct": 20,
        "theme_color": "#059669",
        "tagline": "PEAK SEASON: Katalog Hampers Ramadhan, Jadwal Imsakiyah, Poster Bukber & PPT Kajian!",
        "tags": ["ramadhan", "imsakiyah", "hampers", "bukber", "ppt"],
    },
    {
        "event_id": "VALENTINE_2027",
        "base_key": "VALENTINE",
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
        "event_id": "LEBARAN_2027",
        "base_key": "LEBARAN",
        "name": "Idul Fitri 1448H / Lebaran",
        "date": "2027-03-10",
        "lead_days": 25,
        "promo_code": "LEBARAN27",
        "discount_pct": 20,
        "theme_color": "#10B981",
        "tagline": "Kartu Ucapan Idul Fitri, Katalog Parcel Lebaran, Info Libur Toko & Undangan Halal Bihalal!",
        "tags": ["lebaran", "idul-fitri", "parcel", "ucapan"],
    },
    {
        "event_id": "NYEPI_2027",
        "base_key": "NYEPI",
        "name": "Hari Raya Nyepi 1949 Saka & Galungan",
        "date": "2027-03-09",
        "lead_days": 18,
        "promo_code": "NYEPI27",
        "discount_pct": 15,
        "theme_color": "#C9A45C",
        "tagline": "Ucapan Resmi Hari Raya Nyepi, Galungan & Kuningan — Geometri Cakra Surya & Poleng Bali!",
        "tags": ["nyepi", "galungan", "kuningan", "bali", "ucapan"],
    },
    {
        "event_id": "PASKAH_2027",
        "base_key": "PASKAH",
        "name": "Hari Raya Paskah & Kenaikan",
        "date": "2027-03-28",
        "lead_days": 16,
        "promo_code": "PASKAH27",
        "discount_pct": 15,
        "theme_color": "#9A7640",
        "tagline": "Poster Ibadah Paskah, Ucapan Gereja, Hampers & Kenaikan Isa Almasih — Seni Garis Minimalis!",
        "tags": ["paskah", "easter", "gereja", "ucapan"],
    },
    {
        "event_id": "WAISAK_2027",
        "base_key": "WAISAK",
        "name": "Hari Raya Tri Suci Waisak 2571 BE",
        "date": "2027-05-20",
        "lead_days": 18,
        "promo_code": "WAISAK27",
        "discount_pct": 15,
        "theme_color": "#E5C675",
        "tagline": "Ucapan Hari Raya Waisak, Poster Lampion Borobudur & Acara Vihara — Geometri Stupa & Padma!",
        "tags": ["waisak", "vesak", "borobudur", "ucapan"],
    },
    {
        "event_id": "DEEPAVALI_2027",
        "base_key": "DEEPAVALI",
        "name": "Deepavali / Diwali — Festival of Lights",
        "date": "2027-10-29",
        "lead_days": 20,
        "promo_code": "DIWALI27",
        "discount_pct": 15,
        "theme_color": "#F2B738",
        "tagline": "Happy Deepavali! Seni Mandala Rangoli & Pelita Diya Emas untuk Ucapan, Hampers & Promo!",
        "tags": ["deepavali", "diwali", "festival-of-lights", "ucapan", "hampers"],
    },
    {
        "event_id": "KARTINI_2027",
        "base_key": "KARTINI",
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
        "base_key": "HARDIKNAS",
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
        "event_id": "IDUL_ADHA_2027",
        "base_key": "IDUL_ADHA",
        "name": "Idul Adha 1448H & Qurban",
        "date": "2027-05-17",
        "lead_days": 21,
        "promo_code": "QURBAN27",
        "discount_pct": 15,
        "theme_color": "#0F766E",
        "tagline": "Poster Panitia Qurban Masjid/RT, Daftar Harga Hewan Qurban & Ucapan Idul Adha!",
        "tags": ["idul-adha", "qurban", "masjid", "poster"],
    },
    {
        "event_id": "WISUDA_2027",
        "base_key": "WISUDA",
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
        "event_id": "BACK_TO_SCHOOL_2027",
        "base_key": "BACK_TO_SCHOOL",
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
        "base_key": "MERDEKA",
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
        "base_key": "HARI_SANTRI",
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
        "base_key": "SUMPAH_PEMUDA",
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
        "base_key": "HARBOLNAS",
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
        "base_key": "HARI_GURU",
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
        "base_key": "HARI_IBU",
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
        "base_key": "NATAL",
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


def _resolve_event_for_reference(ev: Dict[str, Any], ref: date) -> tuple[date, str, str]:
    """Resolve exact occurrence across 2026-2031 (including lunar shifts & HUT RI counter)."""
    base_key = str(ev.get("base_key") or "")
    # Lunar events check 2027..2031 exact table first
    if base_key in ("IMLEK", "RAMADHAN", "LEBARAN", "IDUL_ADHA"):
        candidates: List[tuple[date, int, str]] = []
        for yr in sorted(FIVE_YEAR_LUNAR_SCHEDULE.keys()):
            sched = FIVE_YEAR_LUNAR_SCHEDULE[yr]
            for k_suffix in ("", "_2"):
                raw_d = sched.get(base_key + k_suffix)
                if not raw_d:
                    continue
                d_obj = date.fromisoformat(raw_d)
                if d_obj >= ref:
                    hijri_lbl = "1452H" if (yr == 2030 and k_suffix == "_2") else sched["hijri"]
                    if base_key == "IMLEK":
                        nm = f"Tahun Baru Imlek {sched['imlek_year']}"
                        pc = f"IMLEK{str(yr)[-2:]}"
                    elif base_key == "RAMADHAN":
                        nm = f"Ramadhan {hijri_lbl}"
                        pc = f"RAMADHAN{str(yr)[-2:]}"
                    elif base_key == "LEBARAN":
                        nm = f"Idul Fitri {hijri_lbl} / Lebaran"
                        pc = f"LEBARAN{str(yr)[-2:]}"
                    else:
                        nm = f"Idul Adha {hijri_lbl} & Qurban"
                        pc = f"QURBAN{str(yr)[-2:]}"
                    candidates.append((d_obj, yr, nm + "|" + pc))
        if candidates:
            candidates.sort(key=lambda x: x[0])
            nm, pc = candidates[0][2].split("|", 1)
            return candidates[0][0], nm, pc

    # Solar / fixed national events
    parts = [int(x) for x in ev["date"].split("-")]
    cand = date(parts[0], parts[1], parts[2])
    if cand < ref:
        try:
            cand = date(ref.year, parts[1], parts[2])
        except ValueError:
            cand = date(ref.year, parts[1], 28)
        if cand < ref:
            try:
                cand = date(ref.year + 1, parts[1], parts[2])
            except ValueError:
                cand = date(ref.year + 1, parts[1], 28)

    yr = cand.year
    name = ev["name"]
    promo = ev["promo_code"]
    if base_key == "NEWYEAR":
        name = f"Tahun Baru {yr}"
        promo = f"NEWYEAR{str(yr)[-2:]}"
    elif base_key == "MERDEKA":
        hut = yr - 1945
        name = f"HUT RI ke-{hut} (17 Agustus)"
        promo = f"MERDEKA{hut}"
    return cand, name, promo


def get_year_art_direction(year: int) -> Dict[str, str]:
    return FIVE_YEAR_ART_DIRECTIONS.get(int(year), FIVE_YEAR_ART_DIRECTIONS[2027])


def get_five_year_roadmap() -> List[Dict[str, Any]]:
    """Return full 5-year automated seasonal calendar roadmap (2027-2031) for frontend & automation."""
    roadmap: List[Dict[str, Any]] = []
    for yr in range(2027, 2032):
        sched = FIVE_YEAR_LUNAR_SCHEDULE[yr]
        art = get_year_art_direction(yr)
        roadmap.append(
            {
                "year": yr,
                "hijri": sched["hijri"],
                "imlek_year": sched["imlek_year"],
                "hut_ri": sched["hut_ri"],
                "art_direction": art["year_theme"],
                "palette": art["signature_palette"],
                "typography": art["typography_mood"],
                "motion_preset": art["motion_preset"],
                "key_dates": {
                    "imlek": sched["IMLEK"],
                    "ramadhan": sched["RAMADHAN"],
                    "lebaran": sched["LEBARAN"],
                    "idul_adha": sched["IDUL_ADHA"],
                    "merdeka": f"{yr}-08-17",
                    "harbolnas": f"{yr}-11-11",
                    "natal": f"{yr}-12-25",
                    **({"ramadhan_2": sched["RAMADHAN_2"]} if "RAMADHAN_2" in sched else {}),
                },
            }
        )
    return roadmap


def get_upcoming_events(today: date | None = None, limit: int = 17) -> List[Dict[str, Any]]:
    ref = today or date.today()
    scored: List[Dict[str, Any]] = []
    for ev in INDONESIAN_EVENTS:
        ev_date, ev_name, ev_promo = _resolve_event_for_reference(ev, ref)
        days_left = (ev_date - ref).days
        art = get_year_art_direction(ev_date.year)
        scored.append(
            {
                **ev,
                "name": ev_name,
                "promo_code": ev_promo,
                "date": ev_date.isoformat(),
                "year_art_direction": art["year_theme"],
                "motion_preset": art["motion_preset"],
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
        "theme_color": "#9A7640",
        "tagline": "Koleksi Desain Editorial 35mm untuk UMKM & Kreator Indonesia.",
        "tags": ["editorial", "umkm", "canva"],
        "days_left": 0,
        "countdown_label": "LIVE",
        "is_peak_window": True,
    }
