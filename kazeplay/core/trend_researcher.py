"""
KazePlay Live Viral Trend & Pop-Culture Researcher v2 (`core/trend_researcher.py`).
Monitors live Indonesian Google Trends, viral cinema/film hits, and pop-culture/TikTok waves —
then dynamically synthesizes theme-matched Anti-AI Editorial Design Drops WITH matching real
35mm editorial photography (`web/assets/trends/*.webp`), color palette, typography, and layout!
"""
from __future__ import annotations

import json
import logging
import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from core.config import BASE_DIR, DATA_DIR, MEDIA_DIR

logger = logging.getLogger("kazeplay.trends")

TRENDS_CACHE_PATH = os.path.join(DATA_DIR, "live_trends.json")
TRENDS_ART_DIR = os.path.join(BASE_DIR, "web", "assets", "trends")
CACHE_TTL_SEC = 6 * 3600

UNSAFE_KEYWORDS = (
    "korupsi", "pembunuhan", "tewas", "kecelakaan", "meninggal", "ditangkap",
    "polisi", "judi", "slot", "gacor", "togel", "gubernur", "bupati", "partai",
    "dpr", "pilkada", "presiden", "demo", "bentrok", "narkoba", "kasus", "tersangka",
    "kebakaran", "banjir", "gempa", "bencana", "perang", "konflik", "ilegal", "lk21", "indoxxi",
)

# Theme-Matched Visual Library (Every live trend auto-selects its matching 35mm photography & color system!)
THEME_MOODS: Dict[str, Dict[str, Any]] = {
    "mountain_cinema": {
        "artwork_url": "/assets/trends/trend_mountain_cinema.webp",
        "artwork_file": "trend_mountain_cinema.webp",
        "theme_mood": "Alpine Dawn 35mm (A24)",
        "layout_mode": "a24_cinema",
        "editorial_dir": "A24_CINEMA",
        "accent_hex": "#D97706",
        "font_style": "serif",
        "is_light": False,
    },
    "indie_film_dusk": {
        "artwork_url": "/assets/trends/trend_indie_film_dusk.webp",
        "artwork_file": "trend_indie_film_dusk.webp",
        "theme_mood": "Twilight Cinema 35mm (A24)",
        "layout_mode": "a24_cinema",
        "editorial_dir": "A24_CINEMA",
        "accent_hex": "#B91C1C",
        "font_style": "serif",
        "is_light": False,
    },
    "matchday_stadium": {
        "artwork_url": "/assets/trends/trend_matchday_stadium.webp",
        "artwork_file": "trend_matchday_stadium.webp",
        "theme_mood": "Stadium Night 800T (Brutalist)",
        "layout_mode": "vct_brutalist",
        "editorial_dir": "VCT_BRUTALIST",
        "accent_hex": "#DC2626",
        "font_style": "impact",
        "is_light": False,
    },
    "matcha_culinary": {
        "artwork_url": "/assets/trends/trend_matcha_culinary.webp",
        "artwork_file": "trend_matcha_culinary.webp",
        "theme_mood": "Kinfolk Slow-Bar Paper",
        "layout_mode": "kinfolk_paper",
        "editorial_dir": "KINFOLK_PAPER",
        "accent_hex": "#2F4F3E",
        "font_style": "serif",
        "is_light": True,
    },
    "career_desk": {
        "artwork_url": "/assets/trends/trend_career_desk.webp",
        "artwork_file": "trend_career_desk.webp",
        "theme_mood": "Apple Minimal Career",
        "layout_mode": "apple_minimal",
        "editorial_dir": "APPLE_MINIMAL",
        "accent_hex": "#0A0A0B",
        "font_style": "clean",
        "is_light": True,
    },
    "stage_pop": {
        "artwork_url": "/assets/trends/trend_stage_pop.webp",
        "artwork_file": "trend_stage_pop.webp",
        "theme_mood": "Festival Twilight 35mm",
        "layout_mode": "a24_cinema",
        "editorial_dir": "A24_CINEMA",
        "accent_hex": "#2563EB",
        "font_style": "bold",
        "is_light": False,
    },
    "beauty_lifestyle": {
        "artwork_url": "/assets/trends/trend_beauty_lifestyle.webp",
        "artwork_file": "trend_beauty_lifestyle.webp",
        "theme_mood": "Aesop Travertine Editorial",
        "layout_mode": "kinfolk_paper",
        "editorial_dir": "KINFOLK_PAPER",
        "accent_hex": "#B45309",
        "font_style": "serif",
        "is_light": True,
    },
    "hamper_festive": {
        "artwork_url": "/assets/trends/trend_hamper_festive.webp",
        "artwork_file": "trend_hamper_festive.webp",
        "theme_mood": "Kinfolk Rattan Heritage",
        "layout_mode": "kinfolk_paper",
        "editorial_dir": "KINFOLK_PAPER",
        "accent_hex": "#8C6B32",
        "font_style": "serif",
        "is_light": True,
    },
}


def _apply_mood(drop: Dict[str, Any], mood_key: str) -> Dict[str, Any]:
    m = THEME_MOODS.get(mood_key, THEME_MOODS["indie_film_dusk"])
    return {
        **drop,
        "mood_key": mood_key,
        "theme_mood": m["theme_mood"],
        "artwork_url": m["artwork_url"],
        "layout_mode": m["layout_mode"],
        "editorial_dir": m["editorial_dir"],
        "accent_hex": m["accent_hex"],
        "font_style": m["font_style"],
        "is_light": m["is_light"],
    }


CURATED_FALLBACK_DROPS: List[Dict[str, Any]] = [
    _apply_mood(
        {
            "id": "TREND_MOUNTAIN_3726",
            "category": "FILM_BIOSKOP",
            "category_label": "Film & Bioskop Hits",
            "topic": "Film 3726 MDPL & Estetika Pendakian Gunung Rinjani",
            "source_headline": "Film 3726 MDPL Tayang di Bioskop — Estetika Sinema Alam",
            "design_badge": "TREND DROP • ALPINE CINEMA 35MM",
            "design_title": "3726 MDPL:\nDI ATAS AWAN",
            "design_sub": "Review Film, Open Trip Gunung & Poster Nobar Komunitas • Foto Rinjani 35mm Asli",
            "design_cta": "NOBAR / OPEN TRIP",
            "design_brand": "@CINEMAKAZE.ID",
            "target_sku": "PACK_NEWYEAR_2027",
            "tiktok_hook": "Lagi rame film 3726 MDPL — ini template poster sinematik 35mm buat konten review atau open trip gunung!",
        },
        "mountain_cinema",
    ),
    _apply_mood(
        {
            "id": "TREND_CINEMA_DUSK",
            "category": "FILM_BIOSKOP",
            "category_label": "Film Horor & Drama ID",
            "topic": "Gelombang Film Misteri & Nostalgia Kampung Indonesia",
            "source_headline": "Tren Film Horor & Drama Kampung Bioskop Indonesia",
            "design_badge": "TREND DROP • A24 TWILIGHT FILM",
            "design_title": "MALAM PULANG\nKE KAMPUNG",
            "design_sub": "Poster Review Film, Podcast Misteri & Jadwal Nobar • Foto Veranda Senja 35mm",
            "design_cta": "TONTON REVIEW / JADWAL",
            "design_brand": "@FILMCLUB.ID",
            "target_sku": "PACK_NEWYEAR_2027",
            "tiktok_hook": "Poster review film bioskop Indonesia yang kelihatan mahal ternyata kuncinya di tone 35mm & tipografi tipis ini.",
        },
        "indie_film_dusk",
    ),
    _apply_mood(
        {
            "id": "TREND_CPNS_KARIER",
            "category": "KARIER_CPNS",
            "category_label": "Karier & CPNS Viral",
            "topic": "Persiapan Formasi CPNS 2026 & Rekrutmen BUMN",
            "source_headline": "Pencarian Formasi CPNS & CV ATS Melonjak di Indonesia",
            "design_badge": "TREND DROP • APPLE CAREER CLEAN",
            "design_title": "LOLOS SCREENING\nHRD & BUMN",
            "design_sub": "Format CV ATS Harvard Bersih • Surat Lamaran Resmi • Checklist Dokumen CPNS & Magang",
            "design_cta": "EDIT CV ATS SEKARANG",
            "design_brand": "KAZEPLAY CAREER LAB",
            "target_sku": "PACK_CV_ATS_PRO",
            "tiktok_hook": "Lagi rame rekrutmen & CPNS — berhenti pakai CV warna-warni yang langsung ditolak sistem ATS!",
        },
        "career_desk",
    ),
    _apply_mood(
        {
            "id": "TREND_MATCHDAY_SPORTS",
            "category": "SPORTS_MATCHDAY",
            "category_label": "Matchday & Nobar",
            "topic": "Poster Nobar Bola & Matchday Besar Akhir Pekan",
            "source_headline": "Tren Pencarian Pertandingan Sepak Bola & Nobar Cafe",
            "design_badge": "TREND DROP • STADIUM 800T",
            "design_title": "NOBAR BIG MATCH\nMALAM INI",
            "design_sub": "Kick-Off 21.00 WIB • Layar Lebar HD + Paket Kopi & Snack • Reservasi Meja Terbatas",
            "design_cta": "RESERVASI MEJA WA",
            "design_brand": "@KEDAINOBAR.ID",
            "target_sku": "PACK_ESPORTS_TOURNEY",
            "tiktok_hook": "Cafe kamu ngadain nobar bola? Ganti poster jadul ke gaya Cinestill 800T brutalist ini!",
        },
        "matchday_stadium",
    ),
    _apply_mood(
        {
            "id": "TREND_KINFOLK_CAFE",
            "category": "VIRAL_UMKM",
            "category_label": "F&B & Slow-Bar Viral",
            "topic": "Estetika Slow-Bar Matcha & Kuliner Kekinian",
            "source_headline": "Tren Menu Kertas Kinfolk & Matcha Slow-Bar di TikTok ID",
            "design_badge": "TREND DROP • KINFOLK SLOW-BAR",
            "design_title": "SLOW BAR MENU\nEDISI TERBATAS",
            "design_sub": "Ceremonial Matcha Latte | Rp 28.000 • Dirty Espresso Oat | Rp 24.000 • Artisanal Snack | Rp 18.000",
            "design_cta": "LIHAT MENU & ORDER WA",
            "design_brand": "SLOW BAR COFFEE • 08.00–22.00",
            "target_sku": "PACK_UMKM_CAFE",
            "tiktok_hook": "Kenapa kedai matcha & kopi Jaksel kelihatan mahal? Rahasianya di foto natural & kertas menu ini.",
        },
        "matcha_culinary",
    ),
]


def _is_brand_safe(text: str) -> bool:
    low = (text or "").lower()
    if len(low.strip()) < 3:
        return False
    return not any(bad in low for bad in UNSAFE_KEYWORDS)


def _clean_headline(raw: str) -> str:
    txt = re.sub(r"\s*[-–|]\s*[A-Za-z0-9._\s]+$", "", (raw or "").strip())
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt[:110]


def _short_display_title(raw: str, max_words: int = 4, max_chars: int = 26) -> str:
    words = (raw or "").strip().split()[:max_words]
    while len(words) > 1 and words[-1].strip(":,-").lower() in ("&", "dan", "di", "ke", "yang", "dari", "untuk", "dengan", "pada"):
        words.pop()
    return " ".join(words).upper()[:max_chars].rstrip(" &:,-")


def _fetch_rss_titles(url: str, timeout: int = 8, limit: int = 12) -> List[str]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) KazePlayTrendBot/2.0",
            "Accept": "application/rss+xml, application/xml, text/xml;q=0.9",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        xml_bytes = resp.read()
    root = ET.fromstring(xml_bytes)
    titles: List[str] = []
    for item in root.findall(".//item"):
        t_el = item.find("title")
        if t_el is not None and t_el.text:
            clean = _clean_headline(t_el.text)
            if clean and clean not in titles:
                titles.append(clean)
            if len(titles) >= limit:
                break
    return titles


def _classify_trend_to_drop(headline: str, source_tag: str, idx: int) -> Optional[Dict[str, Any]]:
    if not _is_brand_safe(headline):
        return None
    low = headline.lower()

    # 1A. Mountain / Hiking / Nature Viral Film (e.g., 3726 MDPL, Rinjani, Pendaki)
    if any(k in low for k in ("3726", "mdpl", "rinjani", "gunung", "pendaki", "puncak", "alam", "hiking")):
        clean = re.sub(r"(?i)^(viral:|saksikan|film)\s*", "", headline).strip()
        disp = " ".join(clean.split()[:4]).upper()[:26] or "3726 MDPL EDITION"
        return _apply_mood(
            {
                "id": f"TREND_MTN_{idx}",
                "category": "FILM_BIOSKOP",
                "category_label": "Film & Alam Viral",
                "topic": headline[:74],
                "source_headline": headline,
                "design_badge": "LIVE TREND • ALPINE CINEMA 35MM",
                "design_title": disp,
                "design_sub": f"Tema gunung & film 35mm menyesuaikan tren: {headline[:64]} • Siap edit review & open trip",
                "design_cta": "NOBAR / OPEN TRIP",
                "design_brand": "@CINEMAKAZE.ID",
                "target_sku": "PACK_NEWYEAR_2027",
                "tiktok_hook": f"Lagi viral banget {clean[:34]} — pakai tema sinema Rinjani 35mm ini buat konten review atau open trip kamu!",
            },
            "mountain_cinema",
        )

    # 1B. Cinema / Film / Bioskop / Horor / Drama / Pulang
    if source_tag == "film" or any(k in low for k in ("film", "bioskop", "sinopsis", "horor", "series", "drama", "movie", "tayang", "nadia omara", "pulang")):
        short_focus = re.sub(r"(?i)^(viral:|saksikan|daftar|\d+\s+film)\s*", "", headline).strip()
        disp = " ".join(short_focus.split()[:4]).upper()[:26] or "EDISI FILM VIRAL"
        return _apply_mood(
            {
                "id": f"TREND_FILM_{idx}",
                "category": "FILM_BIOSKOP",
                "category_label": "Film & Bioskop Viral",
                "topic": headline[:74],
                "source_headline": headline,
                "design_badge": "LIVE TREND • A24 TWILIGHT CINEMA",
                "design_title": disp,
                "design_sub": f"Estetika film 35mm senja untuk tren: {headline[:64]} • Cocok review, podcast & nobar",
                "design_cta": "TONTON REVIEW / NOBAR",
                "design_brand": "@CINEMAKAZE.ID",
                "target_sku": "PACK_NEWYEAR_2027",
                "tiktok_hook": f"Lagi viral soal \"{short_focus[:36]}\" — ini template poster film 35mm A24 dengan tone senja asli!",
            },
            "indie_film_dusk",
        )

    # 2. Music / Konser / Koplo / Anime / Pop-Culture / Festival
    if any(k in low for k in ("anime", "manga", "konser", "musik", "koplo", "album", "festival", "kpop", "jpop", "cosplay", "pensi")):
        disp = " ".join(headline.split()[:4]).upper()[:26]
        return _apply_mood(
            {
                "id": f"TREND_STAGE_{idx}",
                "category": "ANIME_POP",
                "category_label": "Musik & Pop Culture",
                "topic": headline[:74],
                "source_headline": headline,
                "design_badge": "LIVE TREND • FESTIVAL 35MM",
                "design_title": disp,
                "design_sub": f"Foto panggung 35mm menyesuaikan tren: {headline[:64]} • Cocok gigs, pensi & konten musik",
                "design_cta": "INFO ACARA / LINEUP",
                "design_brand": "@KAZECULTURE.ID",
                "target_sku": "PACK_PENSI_PEMUDA",
                "tiktok_hook": f"Lagi hits minggu ini ({headline[:34]}) — bikin poster panggung 35mm yang autentik bukan clipart AI!",
            },
            "stage_pop",
        )

    # 3. Career / CPNS / Beasiswa / Education
    if any(k in low for k in ("cpns", "bumn", "beasiswa", "utbk", "snbt", "kuliah", "loker", "rekrutmen", "gaji", "kerja")):
        return _apply_mood(
            {
                "id": f"TREND_CAREER_{idx}",
                "category": "KARIER_CPNS",
                "category_label": "Karier & CPNS Viral",
                "topic": headline[:74],
                "source_headline": headline,
                "design_badge": "LIVE TREND • APPLE CAREER CLEAN",
                "design_title": "SIAP LOLOS\n" + " ".join(headline.split()[:2]).upper(),
                "design_sub": f"Sedang ramai dicari: {headline[:62]} • CV ATS Harvard bersih & siap lamar HRD",
                "design_cta": "EDIT CV ATS SEKARANG",
                "design_brand": "KAZEPLAY CAREER LAB",
                "target_sku": "PACK_CV_ATS_PRO",
                "tiktok_hook": f"Lagi trending di Google Indonesia: {headline[:38]}! Siapkan CV ATS paling bersih biar dilirik HRD.",
            },
            "career_desk",
        )

    # 4. Sports / Matchday / Football / Nobar
    if any(k in low for k in ("timnas", "liga", "fc", "psv", "united", "madrid", "barca", "arsenal", "chelsea", "getafe", "match", "gol", "badminton", "motogp", "esport")):
        team_up = headline.upper()[:22]
        return _apply_mood(
            {
                "id": f"TREND_MATCH_{idx}",
                "category": "SPORTS_MATCHDAY",
                "category_label": "Matchday & Nobar",
                "topic": f"Nobar & Matchday: {headline[:52]}",
                "source_headline": headline,
                "design_badge": "LIVE TREND • STADIUM 800T",
                "design_title": f"MATCHDAY\n{team_up}",
                "design_sub": "Foto stadion malam Cinestill 800T • Poster Nobar Cafe & Komunitas • Layar Lebar HD",
                "design_cta": "RESERVASI MEJA NOBAR",
                "design_brand": "@NOBARCLUB.ID",
                "target_sku": "PACK_ESPORTS_TOURNEY",
                "tiktok_hook": f"Lagi rame soal {headline[:26]}! Cafe wajib pakai poster nobar stadion 35mm brutalist ini.",
            },
            "matchday_stadium",
        )

    # 5. Beauty / Skincare / Fashion
    if any(k in low for k in ("skincare", "beauty", "makeup", "fashion", "outfit", "glowing", "parfum")):
        disp = " ".join(headline.split()[:4]).upper()[:26]
        return _apply_mood(
            {
                "id": f"TREND_BEAUTY_{idx}",
                "category": "VIRAL_UMKM",
                "category_label": "Beauty & Lifestyle",
                "topic": headline[:74],
                "source_headline": headline,
                "design_badge": "LIVE TREND • AESOP EDITORIAL",
                "design_title": disp,
                "design_sub": f"Foto still-life travertine menyesuaikan tren: {headline[:62]} • Siap edit katalog & promo",
                "design_cta": "LIHAT KATALOG",
                "design_brand": "@STUDIOBEAUTY.ID",
                "target_sku": "PACK_BEAUTY_SKINCARE",
                "tiktok_hook": f"Tren beauty minggu ini ({headline[:34]}) — bikin pricelist & feed jualan kelihatan sekelas Aesop!",
            },
            "beauty_lifestyle",
        )

    # 6. Ramadhan / Lebaran / Hampers / Festive
    if any(k in low for k in ("ramadhan", "lebaran", "hampers", "mudik", "parcel", "kue")):
        disp = " ".join(headline.split()[:4]).upper()[:26]
        return _apply_mood(
            {
                "id": f"TREND_FEST_{idx}",
                "category": "VIRAL_UMKM",
                "category_label": "Musiman & Hampers",
                "topic": headline[:74],
                "source_headline": headline,
                "design_badge": "LIVE TREND • KINFOLK HAMPERS",
                "design_title": disp,
                "design_sub": f"Foto rotan & nastar alami menyesuaikan tren: {headline[:62]} • Siap cetak & PO WA",
                "design_cta": "OPEN PO HAMPERS",
                "design_brand": "@HAMPERSKAZE.ID",
                "target_sku": "PACK_RAMADHAN_2027",
                "tiktok_hook": f"Musim {headline[:28]} mulai rame — katalog hampers gaya Kinfolk ini bikin harga jualmu naik 2x!",
            },
            "hamper_festive",
        )

    # 7. Culinary / Seblak / Matcha / Viral TikTok F&B / UMKM
    if source_tag == "viral" or any(k in low for k in ("seblak", "kopi", "matcha", "kuliner", "makanan", "rasa", "promo", "tiktok", "viral", "umkm")):
        disp = " ".join(headline.split()[:4]).upper()[:26]
        return _apply_mood(
            {
                "id": f"TREND_VIRAL_{idx}",
                "category": "VIRAL_UMKM",
                "category_label": "Kuliner & Viral ID",
                "topic": headline[:74],
                "source_headline": headline,
                "design_badge": "LIVE TREND • KINFOLK SLOW-BAR",
                "design_title": disp,
                "design_sub": f"Konten cepat tanggap tren: {headline[:64]} • Foto natural editorial siap edit di HP",
                "design_cta": "EDIT TEMPLATE INI",
                "design_brand": "@BRANDKAMU.ID",
                "target_sku": "PACK_UMKM_CAFE",
                "tiktok_hook": f"Cara numpang gelombang tren \"{headline[:36]}\" biar jualan naik tanpa kelihatan seperti iklan murahan.",
            },
            "matcha_culinary",
        )

    return None


def fetch_live_indonesia_trends(force_refresh: bool = False) -> Dict[str, Any]:
    """Fetch live Indonesian trends and synthesize theme-matched 35mm editorial design drops."""
    os.makedirs(DATA_DIR, exist_ok=True)
    if not force_refresh and os.path.exists(TRENDS_CACHE_PATH):
        try:
            with open(TRENDS_CACHE_PATH, "r", encoding="utf-8") as fh:
                cached = json.load(fh)
            age = time.time() - float(cached.get("fetched_epoch") or 0)
            if age < CACHE_TTL_SEC and cached.get("drops") and cached["drops"][0].get("artwork_url"):
                return cached
        except Exception:
            pass

    raw_signals: List[Dict[str, str]] = []
    sources_ok: List[str] = []
    feeds = [
        ("film", "https://news.google.com/rss/search?q=film+viral+bioskop+indonesia&hl=id&gl=ID&ceid=ID:id"),
        ("gtrends", "https://trends.google.com/trending/rss?geo=ID"),
        ("viral", "https://news.google.com/rss/search?q=tren+viral+tiktok+anime+kuliner+indonesia&hl=id&gl=ID&ceid=ID:id"),
    ]
    for tag, url in feeds:
        try:
            titles = _fetch_rss_titles(url, timeout=7, limit=10)
            if titles:
                sources_ok.append(tag)
                for t in titles:
                    raw_signals.append({"source": tag, "title": t})
        except Exception as exc:
            logger.debug("Trend feed %s failed: %s", tag, exc)

    drops: List[Dict[str, Any]] = []
    seen_moods: Dict[str, int] = {}
    for i, sig in enumerate(raw_signals):
        d = _classify_trend_to_drop(sig["title"], sig["source"], i + 1)
        if not d:
            continue
        # Ensure genuine visual diversity across live trends (max 1 per visual mood!)
        mk = d.get("mood_key", "indie_film_dusk")
        if seen_moods.get(mk, 0) >= 1:
            continue
        seen_moods[mk] = seen_moods.get(mk, 0) + 1
        drops.append(d)
        if len(drops) >= 6:
            break

    for fb in CURATED_FALLBACK_DROPS:
        if len(drops) >= 6:
            break
        mk = fb.get("mood_key", "")
        if seen_moods.get(mk, 0) == 0:
            drops.append(dict(fb))
            seen_moods[mk] = 1

    payload: Dict[str, Any] = {
        "ok": True,
        "live": bool(sources_ok),
        "sources_ok": sources_ok,
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "fetched_epoch": time.time(),
        "raw_count": len(raw_signals),
        "drops": drops[:6],
    }
    try:
        with open(TRENDS_CACHE_PATH, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
    except Exception as exc:
        logger.debug("Could not write trends cache: %s", exc)
    return payload


def render_trend_drop_poster(drop: Dict[str, Any], out_path: Optional[str] = None) -> Optional[str]:
    """Render a real 1080x1080 anti-AI poster tailored to the exact live trending drop & its matched 35mm artwork."""
    from core.editorial_renderer import render_editorial_square

    os.makedirs(MEDIA_DIR, exist_ok=True)
    target = out_path or os.path.join(MEDIA_DIR, f"trend_{drop.get('id', 'live')}.jpg")
    mood = THEME_MOODS.get(str(drop.get("mood_key") or ""), THEME_MOODS["indie_film_dusk"])
    art_p = os.path.join(TRENDS_ART_DIR, mood["artwork_file"])
    hx = str(drop.get("accent_hex") or mood["accent_hex"]).lstrip("#")
    acc = (int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16)) if len(hx) == 6 else (185, 28, 28)
    return render_editorial_square(
        direction=str(drop.get("editorial_dir") or mood["editorial_dir"]),
        title=str(drop.get("design_title") or drop.get("topic") or "LIVE TREND DROP").replace("\n", " "),
        subtitle=str(drop.get("design_sub") or ""),
        badge=str(drop.get("design_badge") or "LIVE TREND"),
        cta=str(drop.get("design_cta") or "EDIT DI KAZEPLAY"),
        accent_rgb=acc,
        art_path=art_p if os.path.exists(art_p) else None,
        out_path=target,
    )


def format_telegram_trend_brief(data: Dict[str, Any]) -> str:
    """Format live Indonesia trend research into a clean Telegram Founder brief."""
    drops = data.get("drops") or []
    src_lbl = ", ".join(data.get("sources_ok") or ["fallback"])
    lines = [
        "<b>KAZEPLAY TREND RESEARCHER — RISET LIVE INDONESIA</b>",
        f"<i>Sumber aktif: {src_lbl} • {len(drops)} template tema menyesuaikan tren hari ini</i>\n",
    ]
    for i, d in enumerate(drops[:5], 1):
        lines.append(
            f"<b>0{i}. [{d.get('category_label', 'Tren')}]</b> {d.get('topic', '')}\n"
            f"   Tema Visual: <code>{d.get('theme_mood', d.get('layout_mode', 'Editorial'))}</code>\n"
            f"   Judul: <b>{d.get('design_title', '').replace(chr(10), ' ')}</b>\n"
            f"   Hook TikTok: <i>\"{d.get('tiktok_hook', '')}\"</i>"
        )
    lines.append("\nSemua Trend Drop di atas otomatis tampil lengkap dengan foto 35mm & paletnya di <b>kazeplay.vercel.app</b>!")
    return "\n".join(lines)
