"""
Kaze Atelier Automated 9:16 Cinema/Editorial Reel Factory (`core/video_factory.py`).
Generates crisp 1080x1920 30fps HD .mp4 vertical promo reels (H.264 + warm editorial
ambient beat) tailored for TikTok, Instagram Reels, YouTube Shorts, and Telegram Video.

4-Beat Kinfolk x A24 x Pentagram Editorial Pacing (10.5s total — ZERO empty black voids!):
  - Beat 1 (0.0-2.8s): Full-bleed 35mm atmospheric Cinema Hook + colossal Instrument Serif+Italic
  - Beat 2 (2.8-5.5s): Crisp Kinfolk Gallery Linen Cut + giant uncropped 35mm specimen frame
  - Beat 3 (5.5-8.2s): Full-bleed Live Trend 35mm Cut (Rinjani / Cinestill 800T) + Swiss index
  - Beat 4 (8.2-10.8s): A24 Obsidian Closer + Kaze Pro Pass Rp 49.000/30 Hari + kazeplay.vercel.app
"""
from __future__ import annotations

import logging
import math
import os
import shutil
import struct
import subprocess
import tempfile
import wave
from typing import Any, Dict, List, Optional, Tuple

from core.config import BASE_DIR, MEDIA_DIR
from core.digital_factory import SKU_ARTWORK_MAP
from core.pack_catalog_pro import get_pro_theme

logger = logging.getLogger("kazeplay.video")
TEMPLATES_ART_DIR = os.path.join(BASE_DIR, "web", "assets", "templates")
TRENDS_ART_DIR = os.path.join(BASE_DIR, "web", "assets", "trends")


def _find_ffmpeg() -> Optional[str]:
    return shutil.which("ffmpeg")


def _synth_promo_beat_wav(out_wav: str, duration_sec: float = 10.8, sample_rate: int = 44100) -> str:
    """Generate a warm, minimal, copyright-free 116 BPM editorial deep-lounge audio bed in pure Python stdlib."""
    total_samples = int(duration_sec * sample_rate)
    # Lush editorial neo-soul / warm Rhodes progression (Dm9 -> G13 -> Cmaj9 -> A7sus4)
    chords = [
        (146.83, 220.00, 261.63, 329.63),
        (196.00, 246.94, 329.63, 349.23),
        (130.81, 196.00, 246.94, 293.66),
        (110.00, 164.81, 220.00, 293.66),
    ]
    bpm = 116.0
    beat_sec = 60.0 / bpm
    buf = bytearray(total_samples * 2)

    for i in range(total_samples):
        t = i / sample_rate
        chord_idx = int(t / (beat_sec * 4)) % len(chords)
        freqs = chords[chord_idx]
        beat_pos = (t % beat_sec) / beat_sec
        half_pos = (t % (beat_sec / 2.0)) / (beat_sec / 2.0)

        # Warm electric piano pad with subtle sidechain ducking on the kick
        duck = 0.55 + 0.45 * min(1.0, beat_pos * 3.2)
        pad = sum(math.sin(2.0 * math.pi * f * t) for f in freqs) * 0.08 * duck
        # Deep tight sub kick (92Hz -> 44Hz)
        kick_env = math.exp(-beat_pos * 15.0)
        kick_f = 44.0 + 48.0 * math.exp(-beat_pos * 26.0)
        kick = math.sin(2.0 * math.pi * kick_f * t) * kick_env * 0.27
        # Delicate high harmonic pluck on off-beats
        arp_note = freqs[int(t / (beat_sec / 2.0)) % len(freqs)] * 2.0
        arp_env = math.exp(-half_pos * 11.0)
        arp = math.sin(2.0 * math.pi * arp_note * t) * arp_env * 0.065

        env = 1.0
        if t < 0.28:
            env = t / 0.28
        elif t > duration_sec - 0.7:
            env = max(0.0, (duration_sec - t) / 0.7)

        sample = max(-0.92, min(0.92, (pad + kick + arp) * env))
        struct.pack_into("<h", buf, i * 2, int(sample * 32767))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(bytes(buf))
    return out_wav


def _first_existing(*candidates: Optional[str]) -> Optional[str]:
    for c in candidates:
        if c and os.path.exists(c):
            return c
    return None


def _render_scene_plates(
    *,
    title: str,
    subtitle: str,
    hook_pill: str,
    cards: List[Tuple[str, str]],
    price_cta: str,
    accent_hex: str,
    art_path: Optional[str],
    out_dir: str,
) -> List[str]:
    """
    Render 4 museum-grade 1080x1920 vertical cinema/editorial scene plates using our bundled studio fonts.
    Zero empty black voids, zero Windows Segoe/Arial fonts, zero shrunk noisy card strips.
    Safe zone strictly respected (x: 76..940, y: 230..1580).
    """
    from PIL import Image, ImageDraw

    from core.editorial_renderer import (
        apply_subtle_grain,
        crop_cover,
        draw_centered_tracked,
        draw_kaze_mark,
        draw_tracked_text,
        load_font,
        wrap_lines,
    )

    plates: List[str] = []
    obsidian = (11, 11, 12)
    linen = (245, 241, 232)
    ink_dark = (22, 24, 22)
    white = (252, 250, 246)
    warm_gold = (212, 184, 134)
    mut_dark = (186, 182, 174)
    mut_light = (108, 104, 96)

    # Pick 4 genuinely distinct 35mm editorial photographs for maximum visual rhythm!
    art_s1 = _first_existing(
        os.path.join(TRENDS_ART_DIR, "trend_indie_film_dusk.webp"),
        art_path,
        os.path.join(TEMPLATES_ART_DIR, "tpl_newyear_2027.webp"),
    )
    art_s2 = _first_existing(
        os.path.join(TRENDS_ART_DIR, "trend_matcha_culinary.webp"),
        os.path.join(TEMPLATES_ART_DIR, "tpl_umkm_cafe.webp"),
        os.path.join(TEMPLATES_ART_DIR, "tpl_ramadhan_lebaran.webp"),
    )
    art_s3 = _first_existing(
        os.path.join(TRENDS_ART_DIR, "trend_mountain_cinema.webp"),
        os.path.join(TRENDS_ART_DIR, "trend_matchday_stadium.webp"),
        os.path.join(TEMPLATES_ART_DIR, "tpl_esports_cyber.webp"),
    )
    art_s4 = _first_existing(
        os.path.join(TEMPLATES_ART_DIR, "tpl_newyear_2027.webp"),
        os.path.join(TEMPLATES_ART_DIR, "tpl_sultan_obsidian.webp"),
        art_s1,
    )

    # -------------------------------------------------------------------------
    # SCENE 1 — FULL-BLEED 35MM A24 CINEMA HOOK (Zero Empty Black Void!)
    # -------------------------------------------------------------------------
    p1_bg = crop_cover(art_s1 or "", 1080, 1920) or Image.new("RGB", (1080, 1920), obsidian)
    b1 = p1_bg.convert("RGBA")
    sc1 = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    sd1 = ImageDraw.Draw(sc1)
    for row in range(480):
        sd1.line([(0, row), (1080, row)], fill=(8, 8, 10, int(185 * (1 - row / 480.0))))
    for row in range(1220):
        alpha = int(244 * ((row / 1220.0) ** 1.12))
        sd1.line([(0, 700 + row), (1080, 700 + row)], fill=(8, 8, 10, alpha))
    img1 = Image.alpha_composite(b1, sc1).convert("RGB")
    d1 = ImageDraw.Draw(img1)

    draw_kaze_mark(d1, 80, 246, 36, white)
    draw_tracked_text(d1, (132, 253), "KAZE ATELIER", white, load_font(20, bold=True, mono=True), tracking=5.0)
    d1.line([(80, 306), (940, 306)], fill=(140, 136, 130), width=1)

    draw_tracked_text(d1, (80, 946), "ANTI-CANVA EDITORIAL HOUSE · ID", warm_gold, load_font(19, bold=True, mono=True), tracking=3.2)
    hf1_r = load_font(114, serif=True, italic=False)
    hf1_i = load_font(114, serif=True, italic=True)
    draw_tracked_text(d1, (80, 998), "Berhenti pakai", white, hf1_r, tracking=-1.5)
    draw_tracked_text(d1, (80, 1104), "template pasaran.", warm_gold, hf1_i, tracking=-1.0)

    d1.line([(80, 1256), (940, 1256)], fill=(250, 248, 244), width=1)
    sub1 = "Sistem visual 35mm untuk brand lokal, UMKM, kreator & event Indonesia."
    y1 = 1286
    for ln in wrap_lines(d1, sub1, load_font(28, bold=False), 840, 2):
        d1.text((80, y1), ln, fill=mut_dark, font=load_font(28, bold=False))
        y1 += 40

    d1.rectangle([(80, 1468), (940, 1471)], fill=(86, 84, 80))
    d1.rectangle([(80, 1468), (295, 1471)], fill=white)
    draw_tracked_text(d1, (80, 1492), "01 / 04   AESTHETIC EDITION 2027", mut_dark, load_font(17, bold=False, mono=True), tracking=2.6)

    img1 = apply_subtle_grain(img1, strength=9)
    p1 = os.path.join(out_dir, "scene1.png")
    img1.save(p1, format="PNG")
    plates.append(p1)

    # -------------------------------------------------------------------------
    # SCENE 2 — KINFOLK GALLERY LINEN CUT (Huge Uncropped 35mm Print Inset!)
    # -------------------------------------------------------------------------
    img2 = Image.new("RGB", (1080, 1920), linen)
    d2 = ImageDraw.Draw(img2)

    draw_centered_tracked(d2, 540, 248, "KAZE  ATELIER", ink_dark, load_font(26, serif=True, italic=False), tracking=12.0)
    draw_centered_tracked(d2, 540, 294, "35MM PHOTOGRAPHY  ·  ZERO AI CLUTTER", (154, 118, 64), load_font(16, bold=True, mono=True), tracking=3.2)

    # Giant museum-proportioned uncropped 35mm photo filling the heart of the 9:16 screen!
    photo2 = crop_cover(art_s2 or "", 880, 690)
    if photo2 is not None:
        img2.paste(photo2, (100, 356))
    else:
        d2.rectangle([(100, 356), (980, 1046)], fill=(226, 220, 206))

    hf2_r = load_font(96, serif=True, italic=False)
    hf2_i = load_font(96, serif=True, italic=True)
    draw_centered_tracked(d2, 540, 1094, "37+ Sistem Visual", ink_dark, hf2_r, tracking=-1.2)
    draw_centered_tracked(d2, 540, 1188, "kelas majalah editorial.", (154, 118, 64), hf2_i, tracking=-0.8)

    d2.line([(450, 1310), (630, 1310)], fill=(154, 118, 64), width=1)
    draw_centered_tracked(d2, 540, 1336, "Menu Cafe · Undangan · 17 Event ID · CV ATS · 4 Web Live", mut_light, load_font(24, bold=False))
    draw_centered_tracked(d2, 540, 1378, "Langsung edit teks & logo di HP — export PNG, PDF A4, SVG, PPTX.", mut_light, load_font(22, bold=False))

    d2.rectangle([(100, 1468), (980, 1471)], fill=(214, 206, 192))
    d2.rectangle([(100, 1468), (540, 1471)], fill=ink_dark)
    draw_tracked_text(d2, (100, 1492), "02 / 04   KINFOLK  ·  TOKYO CAFE  ·  SWISS", mut_light, load_font(17, bold=False, mono=True), tracking=2.4)

    img2 = apply_subtle_grain(img2, strength=6)
    p2 = os.path.join(out_dir, "scene2.png")
    img2.save(p2, format="PNG")
    plates.append(p2)

    # -------------------------------------------------------------------------
    # SCENE 3 — FULL-BLEED LIVE TREND RESEARCHER 35MM CUT (Rinjani / Cinema)
    # -------------------------------------------------------------------------
    p3_bg = crop_cover(art_s3 or "", 1080, 1920) or Image.new("RGB", (1080, 1920), obsidian)
    b3 = p3_bg.convert("RGBA")
    sc3 = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    sd3 = ImageDraw.Draw(sc3)
    for row in range(440):
        sd3.line([(0, row), (1080, row)], fill=(8, 8, 10, int(170 * (1 - row / 440.0))))
    for row in range(1320):
        alpha = int(246 * ((row / 1320.0) ** 0.95))
        sd3.line([(0, 600 + row), (1080, 600 + row)], fill=(8, 8, 10, alpha))
    img3 = Image.alpha_composite(b3, sc3).convert("RGB")
    d3 = ImageDraw.Draw(img3)

    draw_kaze_mark(d3, 80, 246, 36, white)
    draw_tracked_text(d3, (132, 253), "LIVE TREND ENGINE", white, load_font(20, bold=True, mono=True), tracking=4.2)

    draw_tracked_text(d3, (80, 814), "RISET FILM & VIRAL INDONESIA OTOMATIS", white, load_font(19, bold=True, mono=True), tracking=2.8)
    draw_tracked_text(d3, (80, 864), "TREN HARI INI,", white, load_font(68, bold=True, display=True), tracking=-2.0)
    draw_tracked_text(d3, (80, 944), "langsung jadi template.", warm_gold, load_font(94, serif=True, italic=True), tracking=-1.0)

    # Clean razor-thin 3-row architectural spec list
    rows3 = [
        ("01", "Tanpa Canva Pro — edit di browser HP & Laptop"),
        ("02", "4 Otomatisasi Pro (Sertifikat, Undangan /u, AI Kalender)"),
        ("03", "Distribusi Iklan 7 Kanal Medsos + Video 9:16"),
    ]
    ry3 = 1094
    for num, desc in rows3:
        d3.line([(80, ry3), (940, ry3)], fill=(96, 94, 90), width=1)
        draw_tracked_text(d3, (80, ry3 + 28), num, warm_gold, load_font(20, bold=True, mono=True), tracking=2.0)
        d3.text((150, ry3 + 24), desc, fill=white, font=load_font(26, bold=False))
        ry3 += 96
    d3.line([(80, ry3), (940, ry3)], fill=(96, 94, 90), width=1)

    d3.rectangle([(80, 1468), (940, 1471)], fill=(86, 84, 80))
    d3.rectangle([(80, 1468), (725, 1471)], fill=white)
    draw_tracked_text(d3, (80, 1492), "03 / 04   OTOMATIS 24 JAM", mut_dark, load_font(17, bold=False, mono=True), tracking=2.6)

    img3 = apply_subtle_grain(img3, strength=9)
    p3 = os.path.join(out_dir, "scene3.png")
    img3.save(p3, format="PNG")
    plates.append(p3)

    # -------------------------------------------------------------------------
    # SCENE 4 — A24 OBSIDIAN CLOSER + KAZE PRO PASS 30 HARI (Rp 49.000/bln)
    # -------------------------------------------------------------------------
    p4_bg = crop_cover(art_s4 or "", 1080, 1920) or Image.new("RGB", (1080, 1920), obsidian)
    b4 = p4_bg.convert("RGBA")
    sc4 = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    sd4 = ImageDraw.Draw(sc4)
    for row in range(1920):
        ratio = row / 1920.0
        alpha = int(152 + 94 * (ratio ** 1.1))
        sd4.line([(0, row), (1080, row)], fill=(9, 9, 11, min(246, alpha)))
    img4 = Image.alpha_composite(b4, sc4).convert("RGB")
    d4 = ImageDraw.Draw(img4)

    draw_kaze_mark(d4, 80, 246, 40, white)
    draw_tracked_text(d4, (138, 255), "KAZE ATELIER", white, load_font(22, bold=True, mono=True), tracking=5.0)

    draw_tracked_text(d4, (80, 668), "AKSES PENUH  ·  TANPA WATERMARK", warm_gold, load_font(19, bold=True, mono=True), tracking=3.2)
    draw_tracked_text(d4, (80, 718), "Kaze Pro Pass,", white, load_font(104, serif=True, italic=False), tracking=-1.5)
    draw_tracked_text(d4, (80, 818), "30 hari penuh.", warm_gold, load_font(104, serif=True, italic=True), tracking=-1.0)

    d4.line([(80, 964), (940, 964)], fill=(250, 248, 244), width=1)
    draw_tracked_text(d4, (80, 1004), price_cta[:32], white, load_font(54, serif=True, italic=False), tracking=-0.5)
    d4.text((80, 1082), "Semua 37+ Kit · 4 Website · 4 Pro Tools · Trend Drop Harian", fill=mut_dark, font=load_font(25, bold=False))

    # Crisp monograph architectural bar CTA (0px corners, razor-sharp luxury aesthetic!)
    d4.rectangle([(80, 1178), (940, 1280)], fill=white)
    draw_centered_tracked(d4, 510, 1212, "KAZEPLAY.VERCEL.APP", obsidian, load_font(30, bold=True, mono=True), tracking=4.0)

    draw_tracked_text(d4, (80, 1316), "KLIK LINK DI BIO  ·  QRIS AUTO-LUNAS 3 DETIK", (226, 222, 214), load_font(19, bold=True, mono=True), tracking=2.6)

    d4.rectangle([(80, 1468), (940, 1471)], fill=white)
    draw_tracked_text(d4, (80, 1492), "04 / 04   COBA GRATIS DI BROWSER", mut_dark, load_font(17, bold=False, mono=True), tracking=2.6)

    img4 = apply_subtle_grain(img4, strength=9)
    p4 = os.path.join(out_dir, "scene4.png")
    img4.save(p4, format="PNG")
    plates.append(p4)

    return plates


def generate_vertical_promo_video(
    sku: str = "PACK_SULTAN_ALL_ACCESS",
    prod: Optional[Dict[str, Any]] = None,
    *,
    custom_hook: str = "",
    out_path: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generate a 10.6-second 1080x1920 30fps HD .mp4 vertical editorial reel ready for
    TikTok, Instagram Reels, YouTube Shorts, and Telegram Video!
    """
    ffmpeg_bin = _find_ffmpeg()
    if not ffmpeg_bin:
        return {"ok": False, "error": "ffmpeg belum terpasang (jalankan: pkg install ffmpeg di Termux)."}

    os.makedirs(MEDIA_DIR, exist_ok=True)
    prod_data = prod or {"sku": sku, "name": sku, "price_idr": 49000, "accent_color": "#D4B886"}
    theme = get_pro_theme(sku, prod_data)
    art_info = SKU_ARTWORK_MAP.get(sku)
    art_path = os.path.join(TEMPLATES_ART_DIR, art_info[0]) if art_info else None
    price_idr = int(prod_data.get("price_idr") or 0)
    if sku == "PACK_SULTAN_ALL_ACCESS":
        price_cta = f"Rp {price_idr:,} / 30 Hari".replace(",", ".")
    elif price_idr == 0:
        price_cta = "Gratis Rp 0 — Coba Sekarang"
    else:
        price_cta = f"Mulai Rp {price_idr:,}".replace(",", ".")
    hook = custom_hook or "KAZE ATELIER — DESAIN EDITORIAL 35MM"

    target_mp4 = out_path or os.path.join(MEDIA_DIR, f"video_{sku}.mp4")
    tmp_dir = tempfile.mkdtemp(prefix="kp_vid_")
    try:
        plates = _render_scene_plates(
            title=theme["sample_title"],
            subtitle=theme["sample_sub"],
            hook_pill=hook,
            cards=theme.get("cards", []),
            price_cta=price_cta,
            accent_hex=prod_data.get("accent_color") or theme["accent"],
            art_path=art_path,
            out_dir=tmp_dir,
        )
        wav_path = _synth_promo_beat_wav(os.path.join(tmp_dir, "beat.wav"), duration_sec=10.6)

        # Smooth 4-beat Ken Burns motion + crisp editorial slide/fade cuts + warm lounge audio!
        filter_complex = (
            "[0:v]scale=1200:2134,zoompan=z='min(zoom+0.0011,1.09)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=90:s=1080x1920:fps=30,format=yuv420p[v0];"
            "[1:v]scale=1200:2134,zoompan=z='1.07-on*0.0007':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=90:s=1080x1920:fps=30,format=yuv420p[v1];"
            "[2:v]scale=1200:2134,zoompan=z='min(zoom+0.0011,1.09)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=90:s=1080x1920:fps=30,format=yuv420p[v2];"
            "[3:v]scale=1200:2134,zoompan=z='1.06-on*0.0006':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=96:s=1080x1920:fps=30,format=yuv420p[v3];"
            "[v0][v1]xfade=transition=fade:duration=0.35:offset=2.65[v01];"
            "[v01][v2]xfade=transition=slideleft:duration=0.35:offset=5.30[v012];"
            "[v012][v3]xfade=transition=fade:duration=0.40:offset=7.95[vout]"
        )
        cmd = [
            ffmpeg_bin,
            "-y",
            "-loop", "1", "-t", "3.0", "-i", plates[0],
            "-loop", "1", "-t", "3.0", "-i", plates[1],
            "-loop", "1", "-t", "3.0", "-i", plates[2],
            "-loop", "1", "-t", "3.2", "-i", plates[3],
            "-i", wav_path,
            "-filter_complex", filter_complex,
            "-map", "[vout]",
            "-map", "4:a",
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "22",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "128k",
            "-shortest",
            "-movflags", "+faststart",
            target_mp4,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if proc.returncode != 0 or not os.path.exists(target_mp4):
            return {"ok": False, "error": f"ffmpeg gagal: {(proc.stderr or '')[-300:]}"}

        caption = (
            f"Berhenti pakai template pasaran yang kelihatan dibuat asal-asalan.\n\n"
            f"Kaze Atelier menghadirkan 37+ sistem visual fotografi 35mm (Menu Kedai Tokyo, Hampers Kinfolk, Poster Matchday, Undangan Digital, CV ATS & 4 Website Live) plus Riset Tren Film Indonesia harian — langsung edit di HP tanpa Canva Pro.\n\n"
            f"Kaze Pro Pass 30 Hari cuma Rp 49.000 (atau coba Starter gratis) di https://kazeplay.vercel.app\n\n"
            f"#kazeatelier #desaineditorial #brandlokal #umkmindonesia #fyp"
        )
        return {
            "ok": True,
            "video_path": target_mp4,
            "filename": os.path.basename(target_mp4),
            "size_bytes": os.path.getsize(target_mp4),
            "duration_sec": 10.6,
            "resolution": "1080x1920",
            "caption": caption,
        }
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
