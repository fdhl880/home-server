"""
KazePlay Live Viral Trend & Pop-Culture Researcher (`core/trend_researcher.py`).
Automatically monitors live Indonesian Google Trends, viral cinema/film hits,
and pop-culture/TikTok waves — then translates brand-safe hits into ready-to-edit
Anti-AI Editorial Design Drops (A24 Cinema, Apple Minimal, Swiss Grid, VCT Brutalist,
Kinfolk Paper) with zero copyright infringement (aesthetic-inspired, original copy).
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
from typing import Any, Dict, List, Optional

from core.config import DATA_DIR

logger = logging.getLogger("kazeplay.trends")

TRENDS_CACHE_PATH = os.path.join(DATA_DIR, "live_trends.json")
CACHE_TTL_SEC = 6 * 3600  # Refresh every 6 hours automatically

# Brand-safety blocklist so politics, crime, disasters, & gambling never become design drops
UNSAFE_KEYWORDS = (
    "korupsi", "pembunuhan", "tewas", "kecelakaan", "meninggal", "ditangkap",
    "polisi", "judi", "slot", "gacor", "togel", "gubernur", "bupati", "partai",
    "dpr", "pilkada", "presiden", "demo", "bentrok", "narkoba", "kasus", "tersangka",
    "kebakaran", "banjir", "gempa", "bencana", "perang", "konflik", "ilegal", "lk21", "indoxxi",
)

# High-value evergreen Indonesian pop-culture / cinema / market fallback drops (if offline)
CURATED_FALLBACK_DROPS: List[Dict[str, Any]] = [
    {
        "id": "TREND_CINEMA_A24",
        "category": "FILM_BIOSKOP",
        "category_label": "Film & Bioskop Hits",
        "topic": "Estetika Poster Film Horor & Drama Bioskop Indonesia",
        "source_headline": "Tren Poster Sinematik A24 & Bioskop Lokal",
        "design_badge": "TREND DROP • A24 CINEMA",
        "design_title": "MALAM PULANG\nKE KAMPUNG",
        "design_sub": "Review Film & Jadwal Nobar Komunitas • Gaya Editorial A24 Minimalis • Siap Edit Judul & Tanggal",
        "design_cta": "BOOKING NOBAR / BACA REVIEW",
        "design_brand": "@CINEMACLUB.ID",
        "layout_mode": "a24_cinema",
        "accent_hex": "#B91C1C",
        "is_light": False,
        "target_sku": "PACK_PENSI_PEMUDA",
        "tiktok_hook": "Poster film bioskop Indonesia yang lagi viral ternyata cuma butuh 3 elemen tipografi ini...",
    },
    {
        "id": "TREND_CPNS_KARIER",
        "category": "KARIER_CPNS",
        "category_label": "Karier & CPNS Viral",
        "topic": "Persiapan Formasi CPNS & Rekrutmen BUMN",
        "source_headline": "Pencarian Formasi CPNS & CV ATS Melonjak di Indonesia",
        "design_badge": "TREND DROP • SWISS CAREER",
        "design_title": "LOLOS SCREENING\nHRD & BUMN",
        "design_sub": "Format CV ATS Harvard Clean • Surat Lamaran Resmi • Checklist Dokumen CPNS & Magang",
        "design_cta": "EDIT CV ATS SEKARANG",
        "design_brand": "KAZEPLAY CAREER EDITION",
        "layout_mode": "apple_minimal",
        "accent_hex": "#0A0A0B",
        "is_light": True,
        "target_sku": "PACK_CV_ATS_PRO",
        "tiktok_hook": "Lagi rame rekrutmen & CPNS — berhenti pakai CV penuh warna alay yang langsung ditolak sistem ATS!",
    },
    {
        "id": "TREND_MATCHDAY_SPORTS",
        "category": "SPORTS_MATCHDAY",
        "category_label": "Matchday & Nobar Viral",
        "topic": "Poster Nobar Bola & Matchday Besar Akhir Pekan",
        "source_headline": "Tren Pencarian Pertandingan Sepak Bola & Nobar Cafe",
        "design_badge": "TREND DROP • MATCHDAY BRUTALIST",
        "design_title": "NOBAR BIG MATCH\nMALAM INI",
        "design_sub": "Kick-Off 21.00 WIB • Layar Lebar HD + Paket Kopi & Snack • Reservasi Meja Terbatas",
        "design_cta": "RESERVASI MEJA WA",
        "design_brand": "@KEDAINOBAR.ID",
        "layout_mode": "vct_brutalist",
        "accent_hex": "#DC2626",
        "is_light": False,
        "target_sku": "PACK_ESPORTS_TOURNEY",
        "tiktok_hook": "Cafe kamu ngadain nobar bola tapi posternya masih kaku? Pakai gaya editorial brutalist ini langsung penuh meja!",
    },
    {
        "id": "TREND_KINFOLK_CAFE",
        "category": "VIRAL_UMKM",
        "category_label": "F&B & Cafe Viral",
        "topic": "Estetika Slow-Bar Matcha & Artisan Coffee",
        "source_headline": "Tren Menu Kertas Kinfolk & Tokyo Slow-Bar di TikTok ID",
        "design_badge": "TREND DROP • KINFOLK PAPER",
        "design_title": "SLOW BAR MENU\nEDISI TERBATAS",
        "design_sub": "Ceremonial Matcha Latte | Rp 28.000 • Dirty Espresso Oat | Rp 24.000 • Salt Bread Warm | Rp 18.000",
        "design_cta": "LIHAT MENU & ORDER WA",
        "design_brand": "SLOW BAR COFFEE • 08.00–22.00",
        "layout_mode": "kinfolk_paper",
        "accent_hex": "#2F4F3E",
        "is_light": True,
        "target_sku": "PACK_UMKM_CAFE",
        "tiktok_hook": "Kenapa kedai kopi estetik di Jaksel & Bali kelihatan mahal? Rahasianya di ruang kosong & kertas menu ini.",
    },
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


def _fetch_rss_titles(url: str, timeout: int = 8, limit: int = 12) -> List[str]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) KazePlayTrendBot/1.0",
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

    # 1. Cinema / Film / Bioskop / Viral Story
    if source_tag == "film" or any(k in low for k in ("film", "bioskop", "sinopsis", "horor", "series", "drama", "movie", "tayang", "nadia omara", "pulang")):
        short_focus = re.sub(r"(?i)^(viral:|saksikan|daftar|\d+\s+film)\s*", "", headline).strip()
        short_words = short_focus.split()[:4]
        disp_title = " ".join(short_words).upper() if short_words else "EDISI FILM VIRAL"
        if len(disp_title) > 26:
            disp_title = disp_title[:24].rsplit(" ", 1)[0]
        return {
            "id": f"TREND_FILM_{idx}",
            "category": "FILM_BIOSKOP",
            "category_label": "Film & Bioskop Viral",
            "topic": headline[:72],
            "source_headline": headline,
            "design_badge": "LIVE TREND • A24 CINEMA POSTER",
            "design_title": disp_title,
            "design_sub": f"Terinspirasi gelombang viral: {headline[:68]} • Cocok untuk konten review, nobar & carousel film",
            "design_cta": "TONTON REVIEW / JADWAL NOBAR",
            "design_brand": "@CINEMAKAZE.ID",
            "layout_mode": "a24_cinema",
            "accent_hex": "#B91C1C",
            "is_light": False,
            "target_sku": "PACK_PENSI_PEMUDA",
            "tiktok_hook": f"Lagi viral banget soal \"{short_focus[:38]}\" — ini template poster sinematik A24 buat konten review/nobar kamu!",
        }

    # 2. Anime / Pop-Culture / Music / Festival
    if any(k in low for k in ("anime", "manga", "konser", "musik", "album", "festival", "kpop", "jpop", "cosplay", "game", "esport")):
        short_words = headline.split()[:4]
        disp_title = " ".join(short_words).upper()
        return {
            "id": f"TREND_POP_{idx}",
            "category": "ANIME_POP",
            "category_label": "Pop Culture & Anime",
            "topic": headline[:72],
            "source_headline": headline,
            "design_badge": "LIVE TREND • SWISS POP CULTURE",
            "design_title": disp_title[:26],
            "design_sub": f"Estetika terinspirasi tren: {headline[:68]} • Tipografi editorial bersih siap edit di HP",
            "design_cta": "LIHAT DETAIL & KOLEKSI",
            "design_brand": "@KAZECULTURE.ID",
            "layout_mode": "swiss",
            "accent_hex": "#1D4ED8",
            "is_light": True,
            "target_sku": "PACK_PENSI_PEMUDA",
            "tiktok_hook": f"Tren pop-culture minggu ini ({headline[:34]}) — bikin feed kamu nyambung tren tapi tetap estetik minimalis!",
        }

    # 3. Career / CPNS / Beasiswa / Education
    if any(k in low for k in ("cpns", "bumn", "beasiswa", "utbk", "snbt", "kuliah", "loker", "rekrutmen", "gaji", "kerja")):
        return {
            "id": f"TREND_CAREER_{idx}",
            "category": "KARIER_CPNS",
            "category_label": "Karier & CPNS Viral",
            "topic": headline[:72],
            "source_headline": headline,
            "design_badge": "LIVE TREND • HARVARD ATS CLEAN",
            "design_title": "SIAP LOLOS\n" + " ".join(headline.split()[:2]).upper(),
            "design_sub": f"Sedang dicari di Indonesia: {headline[:64]} • Siapkan CV ATS & deck portofolio bersih tanpa ribet",
            "design_cta": "BUAT CV ATS SEKARANG",
            "design_brand": "KAZEPLAY CAREER LAB",
            "layout_mode": "apple_minimal",
            "accent_hex": "#0A0A0B",
            "is_light": True,
            "target_sku": "PACK_CV_ATS_PRO",
            "tiktok_hook": f"Lagi trending di Google Indonesia: {headline[:40]}! Ini format CV ATS & checklist paling bersih biar dilirik HRD.",
        }

    # 4. Sports / Matchday / Football / Nobar
    if any(k in low for k in ("timnas", "liga", "fc", "psv", "united", "madrid", "barca", "arsenal", "chelsea", "getafe", "match", "gol", "badminton", "motogp")):
        team_up = headline.upper()[:22]
        return {
            "id": f"TREND_MATCH_{idx}",
            "category": "SPORTS_MATCHDAY",
            "category_label": "Matchday & Nobar",
            "topic": f"Nobar & Matchday: {headline[:52]}",
            "source_headline": headline,
            "design_badge": "LIVE TREND • MATCHDAY BRUTALIST",
            "design_title": f"MATCHDAY\n{team_up}",
            "design_sub": "Poster Nobar Cafe & Komunitas • Layar Lebar HD • Paket Minuman + Snack Spesial",
            "design_cta": "BOOKING MEJA NOBAR",
            "design_brand": "@NOBARCLUB.ID",
            "layout_mode": "vct_brutalist",
            "accent_hex": "#DC2626",
            "is_light": False,
            "target_sku": "PACK_ESPORTS_TOURNEY",
            "tiktok_hook": f"Lagi rame banget soal {headline[:26]}! Cafe & komunitas wajib pakai poster nobar gaya VCT brutalist ini.",
        }

    # 5. Lifestyle / Culinary / UMKM Viral
    if source_tag == "viral" or any(k in low for k in ("kopi", "matcha", "kuliner", "makanan", "skincare", "fashion", "promo", "tiktok", "viral", "umkm")):
        short_words = headline.split()[:4]
        return {
            "id": f"TREND_VIRAL_{idx}",
            "category": "VIRAL_UMKM",
            "category_label": "Tren Viral Indonesia",
            "topic": headline[:72],
            "source_headline": headline,
            "design_badge": "LIVE TREND • KINFOLK EDITORIAL",
            "design_title": " ".join(short_words).upper()[:26],
            "design_sub": f"Konten cepat tanggap tren: {headline[:66]} • Layout bersih ala majalah tanpa terlihat seperti AI",
            "design_cta": "EDIT TEMPLATE INI SEKARANG",
            "design_brand": "@BRANDKAMU.ID",
            "layout_mode": "kinfolk_paper",
            "accent_hex": "#2F4F3E",
            "is_light": True,
            "target_sku": "PACK_UMKM_CAFE",
            "tiktok_hook": f"Cara numpang gelombang tren \"{headline[:36]}\" biar jualan kamu naik tanpa kelihatan maksa!",
        }

    return None


def fetch_live_indonesia_trends(force_refresh: bool = False) -> Dict[str, Any]:
    """
    Fetch live Indonesian Google Trends + Viral Film + Viral Pop-Culture RSS feeds
    and synthesize clean, legally-safe Anti-AI Editorial Design Drops.
    """
    os.makedirs(DATA_DIR, exist_ok=True)
    if not force_refresh and os.path.exists(TRENDS_CACHE_PATH):
        try:
            with open(TRENDS_CACHE_PATH, "r", encoding="utf-8") as fh:
                cached = json.load(fh)
            age = time.time() - float(cached.get("fetched_epoch") or 0)
            if age < CACHE_TTL_SEC and cached.get("drops"):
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
    seen_cats: Dict[str, int] = {}
    for i, sig in enumerate(raw_signals):
        d = _classify_trend_to_drop(sig["title"], sig["source"], i + 1)
        if not d:
            continue
        cat = d["category"]
        # Ensure genuine diversity: max 2 drops per category so it's never monotonous!
        if seen_cats.get(cat, 0) >= 2:
            continue
        seen_cats[cat] = seen_cats.get(cat, 0) + 1
        drops.append(d)
        if len(drops) >= 6:
            break

    # Backfill with curated editorial drops if fewer than 4 brand-safe live items found
    existing_cats = {d["category"] for d in drops}
    for fb in CURATED_FALLBACK_DROPS:
        if len(drops) >= 6:
            break
        if fb["category"] not in existing_cats:
            drops.append(dict(fb))
            existing_cats.add(fb["category"])

    now_iso = datetime.now(timezone.utc).isoformat()
    payload: Dict[str, Any] = {
        "ok": True,
        "live": bool(sources_ok),
        "sources_ok": sources_ok,
        "fetched_at": now_iso,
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


def format_telegram_trend_brief(data: Dict[str, Any]) -> str:
    """Format live Indonesia trend research into a clean Telegram Founder brief."""
    drops = data.get("drops") or []
    src_lbl = ", ".join(data.get("sources_ok") or ["fallback"])
    lines = [
        "<b>KAZEPLAY TREND RESEARCHER — RISET LIVE INDONESIA</b>",
        f"<i>Sumber aktif: {src_lbl} • Total {len(drops)} ide drop editorial siap pakai</i>\n",
    ]
    for i, d in enumerate(drops[:5], 1):
        lines.append(
            f"<b>0{i}. [{d.get('category_label', 'Tren')}]</b> {d.get('topic', '')}\n"
            f"   Gaya: <code>{d.get('layout_mode', 'swiss')}</code> • Judul: <b>{d.get('design_title', '').replace(chr(10), ' ')}</b>\n"
            f"   Hook TikTok: <i>\"{d.get('tiktok_hook', '')}\"</i>"
        )
    lines.append("\nSemua Trend Drop di atas otomatis tampil di section <b>Sedang Hits di Indonesia</b> pada website utama!")
    return "\n".join(lines)
