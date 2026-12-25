"""
KAZEPLAY Automated 9:16 Cinema/Editorial Reel Factory (`core/video_factory.py`).
Generates crisp 1080x1920 30fps HD .mp4 vertical promo reels (H.264 + warm editorial
ambient beat) tailored for TikTok, Instagram Reels, YouTube Shorts, and Telegram Video.

4-Beat Kinfolk x A24 x Pentagram Editorial Pacing (10.5s total — ZERO empty black voids!):
  - Beat 1 (0.0-2.8s): Full-bleed 35mm atmospheric Cinema Hook + colossal Instrument Serif+Italic
  - Beat 2 (2.8-5.5s): Crisp Kinfolk Gallery Linen Cut + giant uncropped 35mm specimen frame
  - Beat 3 (5.5-8.2s): Full-bleed Live Trend 35mm Cut (Rinjani / Cinestill 800T) + Swiss index
  - Beat 4 (8.2-10.8s): A24 Obsidian Closer + KazePlay Pro Pass Rp 49.000/30 Hari + kazeplay.vercel.app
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
    draw_tracked_text(d1, (132, 253), "KAZEPLAY", white, load_font(20, bold=True, mono=True), tracking=5.0)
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

    draw_centered_tracked(d2, 540, 248, "K A Z E P L A Y", ink_dark, load_font(26, serif=True, italic=False), tracking=12.0)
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
    # SCENE 4 — A24 OBSIDIAN CLOSER + KazePlay Pro Pass 30 HARI (Rp 49.000/bln)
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
    draw_tracked_text(d4, (138, 255), "KAZEPLAY", white, load_font(22, bold=True, mono=True), tracking=5.0)

    draw_tracked_text(d4, (80, 668), "AKSES PENUH  ·  TANPA WATERMARK", warm_gold, load_font(19, bold=True, mono=True), tracking=3.2)
    draw_tracked_text(d4, (80, 718), "KazePlay Pro Pass,", white, load_font(104, serif=True, italic=False), tracking=-1.5)
    draw_tracked_text(d4, (80, 818), "30 hari penuh.", warm_gold, load_font(104, serif=True, italic=True), tracking=-1.0)

    d4.line([(80, 964), (940, 964)], fill=(250, 248, 244), width=1)
    draw_tracked_text(d4, (80, 1004), price_cta[:32], white, load_font(54, serif=True, italic=False), tracking=-0.5)
    d4.text((80, 1082), "Semua 37+ Kit · 4 Website · 4 Pro Tools · Trend Drop Harian", fill=mut_dark, font=load_font(25, bold=False))

    # Crisp monograph architectural bar CTA (0px corners, razor-sharp luxury aesthetic!)
    d4.rectangle([(80, 1178), (940, 1280)], fill=white)
    draw_centered_tracked(d4, 510, 1212, "KAZEPLAY.VERCEL.APP", obsidian, load_font(30, bold=True, mono=True), tracking=4.0)

    draw_tracked_text(d4, (80, 1316), "KLIK LINK DI BIO  ·  GOPAY · DANA · OVO · BINANCE", (226, 222, 214), load_font(19, bold=True, mono=True), tracking=2.6)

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
    hook = custom_hook or "KAZEPLAY — DESAIN EDITORIAL 35MM"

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
            f"KAZEPLAY menghadirkan 37+ sistem visual fotografi 35mm (Menu Kedai Tokyo, Hampers Kinfolk, Poster Matchday, Undangan Digital, CV ATS & 4 Website Live) plus Riset Tren Film Indonesia harian — langsung edit di HP tanpa Canva Pro.\n\n"
            f"KazePlay Pro Pass 30 Hari cuma Rp 49.000 (atau coba Starter gratis) di https://kazeplay.vercel.app\n\n"
            f"#KazePlay #desaineditorial #brandlokal #umkmindonesia #fyp"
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


# ---------------------------------------------------------------------------
# TRUE 30FPS KINETIC MOTION GRAPHICS AD ENGINE
# (KazePlay 7-Beat Interactive Signature / Apple / Studio Dumbar / Linear / Editorial)
# ---------------------------------------------------------------------------
MOTION_PRESETS: Dict[str, Dict[str, Any]] = {
    "kazeplay_kinetic": {
        "name": "KazePlay 7-Beat Interactive Signature",
        "bg_a": (245, 242, 235), "fg_a": (14, 14, 16),
        "bg_b": (18, 60, 45), "fg_b": (250, 249, 246),
        "accent": (200, 164, 100),
    },
    "apple_kinetic": {
        "name": "Apple Kinetic Type ('Don't Blink')",
        "bg_a": (11, 11, 13), "fg_a": (250, 249, 246),
        "bg_b": (250, 249, 246), "fg_b": (14, 14, 16),
        "accent": (212, 184, 134),
    },
    "dumbar_grid": {
        "name": "Studio Dumbar Swiss Grid Kinetic",
        "bg_a": (11, 11, 13), "fg_a": (250, 248, 243),
        "bg_b": (230, 57, 40), "fg_b": (250, 248, 243),
        "accent": (230, 57, 40),
    },
    "linear_3d": {
        "name": "Linear / Vercel Obsidian Launch",
        "bg_a": (9, 9, 11), "fg_a": (250, 250, 250),
        "bg_b": (20, 20, 24), "fg_b": (250, 250, 250),
        "accent": (212, 184, 134),
    },
    "editorial_film": {
        "name": "A24 / Buck Editorial Motion",
        "bg_a": (14, 24, 20), "fg_a": (246, 242, 233),
        "bg_b": (245, 241, 232), "fg_b": (20, 24, 22),
        "accent": (154, 118, 64),
    },
}


def _ease_out_expo(x: float) -> float:
    x = max(0.0, min(1.0, x))
    return 1.0 if x >= 1.0 else 1.0 - (2.0 ** (-10.0 * x))


def _ease_out_back(x: float) -> float:
    x = max(0.0, min(1.0, x))
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * ((x - 1.0) ** 3) + c1 * ((x - 1.0) ** 2)


def _ease_in_out_cubic(x: float) -> float:
    x = max(0.0, min(1.0, x))
    return 4.0 * x * x * x if x < 0.5 else 1.0 - ((-2.0 * x + 2.0) ** 3) / 2.0


def _synth_kinetic_sfx_wav(out_wav: str, duration_sec: float = 12.0, sample_rate: int = 44100) -> str:
    """Synthesize warm minimal editorial lounge bed + crisp UI pops, whooshes, click tap & final chime."""
    total_samples = int(duration_sec * sample_rate)
    scale = duration_sec / 14.0
    # Cue timestamps scaled to duration_sec
    pop_ts = [0.15 * scale, 0.57 * scale, 1.0 * scale, 1.42 * scale]
    click_ts = [2.25 * scale, 9.2 * scale, 10.65 * scale]
    whoosh_ts = [4.25 * scale, 6.55 * scale]
    chime_t = 12.45 * scale
    chords = [
        (146.83, 220.00, 261.63, 329.63),
        (196.00, 246.94, 329.63, 349.23),
        (130.81, 196.00, 246.94, 293.66),
        (110.00, 164.81, 220.00, 293.66),
    ]
    beat_sec = 60.0 / 118.0
    buf = bytearray(total_samples * 2)
    for i in range(total_samples):
        t = i / sample_rate
        freqs = chords[int(t / (beat_sec * 4)) % len(chords)]
        beat_pos = (t % beat_sec) / beat_sec
        duck = 0.65 + 0.35 * min(1.0, beat_pos * 3.0)
        sig = sum(math.sin(2.0 * math.pi * f * t) for f in freqs) * 0.055 * duck
        sig += math.sin(2.0 * math.pi * (46.0 + 44.0 * math.exp(-beat_pos * 24.0)) * t) * math.exp(-beat_pos * 16.0) * 0.16

        # Crisp bubble pops on Beat 1 words
        for pt in pop_ts:
            dt = t - pt
            if 0.0 <= dt < 0.09:
                f = 340.0 + (dt / 0.09) * 340.0
                sig += math.sin(2.0 * math.pi * f * dt) * math.exp(-dt * 34.0) * 0.24
        # Crisp tactile UI clicks on emblem snap & cursor tap!
        for ct in click_ts:
            dt = t - ct
            if 0.0 <= dt < 0.06:
                f = 920.0 * math.exp(-dt * 22.0)
                sig += math.sin(2.0 * math.pi * f * dt) * math.exp(-dt * 48.0) * 0.28
        # Smooth air whoosh on phone rise & ribbon sweep
        for wt in whoosh_ts:
            dt = t - wt
            if 0.0 <= dt < 0.34:
                f = 150.0 + 260.0 * math.sin(math.pi * dt / 0.34)
                sig += math.sin(2.0 * math.pi * f * dt) * math.sin(math.pi * dt / 0.34) * 0.15
        # Clean harmonic sparkle chime on final emblem reveal
        dt_c = t - chime_t
        if 0.0 <= dt_c < 0.8:
            for ci, cf in enumerate((523.25, 659.25, 783.99)):
                d2 = dt_c - ci * 0.055
                if d2 >= 0.0:
                    sig += math.sin(2.0 * math.pi * cf * d2) * math.exp(-d2 * 6.5) * 0.11

        env = 1.0
        if t < 0.18:
            env = t / 0.18
        elif t > duration_sec - 0.55:
            env = max(0.0, (duration_sec - t) / 0.55)
        sample = max(-0.92, min(0.92, sig * env))
        struct.pack_into("<h", buf, i * 2, int(sample * 32767))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(bytes(buf))
    return out_wav


def _render_kazeplay_kinetic_frame(
    fi: int,
    total_frames: int,
    W: int,
    H: int,
    *,
    clean_brand: str,
    clean_title: str,
    clean_sub: str,
    clean_cta: str,
    words: List[str],
    fonts: Dict[str, Any],
):
    """Render one frame of the original 7-beat KazePlay Interactive Signature Motion Graphics ad."""
    from PIL import Image, ImageDraw
    from core.editorial_renderer import draw_centered_tracked, draw_kaze_mark

    IVORY = (245, 242, 235)
    CYPRESS = (18, 60, 45)
    GOLD = (200, 164, 100)
    INK = (14, 14, 16)
    WHITE = (250, 249, 246)
    MUT = (108, 104, 96)

    L = (fi / float(max(1, total_frames))) * 14.0
    cx, cy = W // 2, H // 2
    im = Image.new("RGB", (W, H), IVORY)
    dr = ImageDraw.Draw(im)

    # Subtle soft archival studio radial accents (pure PIL ellipses, fast at 30fps!)
    dr.ellipse([(cx - 340, cy - 340), (cx + 340, cy + 340)], fill=(238, 235, 226))
    dr.ellipse([(cx - 210, cy - 210), (cx + 210, cy + 210)], fill=(233, 231, 222))

    # --- BEAT 1 (0.0 – 2.2s): Clean Bright Word-by-Word Spring Pop ---
    if L < 2.2:
        hook_words = words[:4]
        while len(hook_words) < 4:
            hook_words.append(["DESAIN", "KELAS", "STUDIO", "RESMI"][len(hook_words)])
        dr.rounded_rectangle([(cx - 84, 240), (cx + 84, 248)], radius=4, fill=(215, 212, 204))
        dr.rounded_rectangle([(cx - 84, 240), (cx - 84 + int(168 * min(1.0, L / 2.0)), 248)], radius=4, fill=CYPRESS)
        y_rows = [cy - 92, cy + 16]
        for row_idx in range(2):
            pair = hook_words[row_idx * 2 : row_idx * 2 + 2]
            shown = []
            for ci, w in enumerate(pair):
                w_idx = row_idx * 2 + ci
                if L >= 0.12 + w_idx * 0.42:
                    shown.append(w)
            if shown:
                t_last = 0.12 + (row_idx * 2 + len(shown) - 1) * 0.42
                eb = _ease_out_back((L - t_last) / 0.34)
                y_off = int((1.0 - min(1.0, eb)) * 32)
                fnt = fonts["serif_it"] if row_idx == 1 else fonts["disp_clean"]
                col = CYPRESS if row_idx == 1 else INK
                draw_centered_tracked(dr, cx, y_rows[row_idx] + y_off, " ".join(shown), col, fnt, tracking=-0.5)
        return im

    # --- BEAT 2 (2.2 – 4.2s): Emblem Pill Snap + Macro Camera Zoom ---
    if L < 4.2:
        p = (L - 2.2) / 2.0
        enter = _ease_out_back(p / 0.32)
        zoom = _ease_in_out_cubic((p - 0.55) / 0.45)
        draw_centered_tracked(dr, cx, cy - 124, "KENALKAN", MUT, fonts["mono_sm"], tracking=4.0)
        pw = int((470 + zoom * 240) * (0.82 + 0.18 * min(1.1, enter)))
        ph = int((112 + zoom * 56) * (0.82 + 0.18 * min(1.1, enter)))
        dr.rounded_rectangle([(cx - pw // 2, cy - ph // 2), (cx + pw // 2, cy + ph // 2)], radius=ph // 2, fill=CYPRESS)
        draw_kaze_mark(dr, cx - pw // 2 + 44, cy - 22, 44, WHITE)
        draw_centered_tracked(dr, cx + 34, cy - 22, clean_brand[:14], WHITE, fonts["disp_sm"], tracking=2.0)
        draw_centered_tracked(dr, cx, cy + ph // 2 + 36, "ANTI-CANVA EDITORIAL STUDIO · ID", MUT, fonts["mono_sm"], tracking=2.5)
        return im

    # --- BEAT 3 (4.2 – 6.5s): Floating Phone Studio Mockup + Flanking Kinetic Words ---
    if L < 6.5:
        p = (L - 4.2) / 2.3
        rise = _ease_out_expo(p / 0.36)
        drift = int(math.sin(p * math.pi) * 14)
        draw_centered_tracked(dr, cx, 130 + int((1.0 - rise) * 40), "SATU STUDIO.", INK, fonts["disp_sm"], tracking=-1.0)
        draw_centered_tracked(dr, cx, H - 175 - int((1.0 - rise) * 35), "Semua berkelas.", CYPRESS, fonts["serif_it"], tracking=-0.5)

        pw, ph = 380, 720
        px = cx - pw // 2
        py = cy - ph // 2 + 12 + int((1.0 - rise) * 440) - drift
        dr.rounded_rectangle([(px - 10, py - 10), (px + pw + 10, py + ph + 10)], radius=56, fill=(22, 22, 26))
        dr.rounded_rectangle([(px, py), (px + pw, py + ph)], radius=48, fill=WHITE)
        dr.rounded_rectangle([(cx - 52, py + 14), (cx + 52, py + 34)], radius=10, fill=INK)
        dr.rectangle([(px + 12, py + 54), (px + pw - 12, py + 132)], fill=CYPRESS)
        draw_kaze_mark(dr, px + 30, py + 76, 30, WHITE)
        dr.text((px + 74, py + 82), clean_brand[:14], fill=WHITE, font=fonts["mono_md"])
        dr.rounded_rectangle([(px + 24, py + 156), (px + pw - 24, py + 450)], radius=20, fill=(14, 48, 36))
        dr.ellipse([(cx - 88, py + 215), (cx + 88, py + 391)], outline=GOLD, width=2)
        draw_centered_tracked(dr, cx, py + 286, "Editorial 35mm", WHITE, fonts["serif_sm"], tracking=0.0)
        dr.rounded_rectangle([(px + 24, py + 474), (px + pw - 24, py + 530)], radius=12, fill=(236, 232, 222))
        draw_centered_tracked(dr, cx, py + 492, "CANVA EDITABLE .PPTX", MUT, fonts["mono_sm"], tracking=1.5)
        dr.rounded_rectangle([(px + 24, py + 550), (px + pw - 24, py + 622)], radius=36, fill=CYPRESS)
        draw_centered_tracked(dr, cx, py + 576, "EXPORT HD BERSIH", WHITE, fonts["mono_sm"], tracking=2.0)
        return im

    # --- BEAT 4 (6.5 – 8.0s): Diagonal Sweeping Cypress Ribbon + Floating Preview Card ---
    if L < 8.0:
        p = (L - 6.5) / 1.5
        sw = _ease_in_out_cubic(p)
        shift = int(-280 + sw * (W + 560))
        dr.polygon(
            [(shift - 440, H - 140), (shift - 220, H - 140), (shift + 420, 140), (shift + 200, 140)],
            fill=CYPRESS,
        )
        dr.line([(shift - 330, H - 140), (shift + 310, 140)], fill=GOLD, width=5)
        card_x = int(-220 + sw * (W + 440))
        card_y = int(H * 0.66 - sw * (H * 0.32))
        cw, ch = 460, 210
        dr.rounded_rectangle([(card_x - cw // 2, card_y - ch // 2), (card_x + cw // 2, card_y + ch // 2)], radius=30, fill=WHITE, outline=GOLD, width=3)
        dr.rounded_rectangle([(card_x - cw // 2 + 26, card_y - ch // 2 + 34), (card_x - cw // 2 + 110, card_y - ch // 2 + 118)], radius=20, fill=CYPRESS)
        draw_kaze_mark(dr, card_x - cw // 2 + 44, card_y - ch // 2 + 52, 46, WHITE)
        card_title = "37+ Koleksi 35mm" if clean_brand == "KAZEPLAY" else clean_title.rsplit(" ", 1)[0][:18]
        dr.text((card_x - cw // 2 + 130, card_y - ch // 2 + 40), card_title, fill=INK, font=fonts["card_h"])
        dr.text((card_x - cw // 2 + 130, card_y - ch // 2 + 80), f"{clean_brand[:16]} · Studio", fill=MUT, font=fonts["card_s"])
        dr.text((card_x - cw // 2 + 28, card_y + ch // 2 - 48), "● 37+ KOLEKSI & CANVA .PPTX", fill=GOLD, font=fonts["mono_sm"])
        return im

    # --- BEAT 5 (8.0 – 10.6s): Interactive 3-Card UI Stack + Animated Cursor Tap + Focus ---
    if L < 10.6:
        p = (L - 8.0) / 2.6
        enter_p = _ease_out_expo(p / 0.34)
        focus_p = _ease_out_expo(max(0.0, (p - 0.46) / 0.18))
        pad_x = 52
        cw = W - pad_x * 2
        # Top Search Bar
        dr.rounded_rectangle([(pad_x, 140), (W - pad_x, 224)], radius=42, fill=(255, 255, 255), outline=(224, 220, 212), width=2)
        dr.ellipse([(pad_x + 28, 168), (pad_x + 56, 196)], fill=CYPRESS)
        dr.text((pad_x + 76, 168), f"Cari di {clean_brand[:18]}...", fill=MUT, font=fonts["card_s"])

        cards_ui = [
            ("01 · STUDIO", "37+ Koleksi Editorial 35mm", "Menu, Event ID, Undangan & Deck"),
            ("02 · PILIHAN", "Canva Editable .PPTX", "Semua teks & layer bebas diedit"),
            ("03 · OTOMATIS", "QR Menu & 9 Pro Tools", "Sertifikat, Undangan /u & CV ATS"),
        ]
        ys = [295, 515, 735]
        for idx, (k, ttl, sub) in enumerate(cards_ui):
            is_target = idx == 1
            c_ent = _ease_out_expo(max(0.0, (p - idx * 0.08) / 0.32))
            yy = ys[idx] + int((1.0 - c_ent) * 80)
            grow = int(16 * focus_p) if is_target else int(-12 * focus_p)
            x0, x1 = pad_x - grow, W - pad_x + grow
            y0, y1 = yy - (grow // 2), yy + 178 + (grow // 2)
            bg_c = (255, 255, 255) if is_target else ((242, 239, 233) if focus_p > 0.3 else WHITE)
            bdr_c = CYPRESS if (is_target and focus_p > 0.15) else (224, 220, 210)
            bw = 4 if (is_target and focus_p > 0.15) else 2
            dr.rounded_rectangle([(x0, y0), (x1, y1)], radius=30, fill=bg_c, outline=bdr_c, width=bw)
            ic_bg = CYPRESS if is_target else (234, 230, 220)
            dr.rounded_rectangle([(x0 + 28, y0 + 38), (x0 + 124, y0 + 134)], radius=24, fill=ic_bg)
            if is_target:
                draw_kaze_mark(dr, x0 + 52, y0 + 62, 48, WHITE)
            else:
                draw_centered_tracked(dr, x0 + 76, y0 + 74, f"0{idx + 1}", CYPRESS, fonts["mono_md"], tracking=1.0)
            t_col = INK if (is_target or focus_p < 0.35) else (160, 156, 148)
            dr.text((x0 + 148, y0 + 30), k, fill=GOLD if is_target else MUT, font=fonts["mono_sm"])
            dr.text((x0 + 148, y0 + 60), ttl, fill=t_col, font=fonts["card_h"])
            dr.text((x0 + 148, y0 + 102), sub, fill=MUT if (is_target or focus_p < 0.35) else (182, 178, 170), font=fonts["card_s"])
            if is_target and focus_p > 0.25:
                r_chk = int(24 * focus_p)
                ck_x, ck_y = x1 - 56, (y0 + y1) // 2
                dr.ellipse([(ck_x - r_chk, ck_y - r_chk), (ck_x + r_chk, ck_y + r_chk)], fill=CYPRESS)
                dr.line([(ck_x - 9, ck_y), (ck_x - 2, ck_y + 7), (ck_x + 10, ck_y - 7)], fill=WHITE, width=4)

        # Animated Vector Pointer Cursor + Tap Ripple
        cm = _ease_in_out_cubic(max(0.0, (p - 0.14) / 0.32))
        cur_x = int(W * 0.84 - cm * (W * 0.30))
        cur_y = int(H * 0.78 - cm * (H * 0.27))
        if 0.46 <= p < 0.78:
            rr = int(18 + ((p - 0.46) / 0.32) * 78)
            dr.ellipse([(cur_x - rr, cur_y - rr), (cur_x + rr, cur_y + rr)], outline=CYPRESS, width=4)
        if p > 0.1:
            pts = [(cur_x, cur_y), (cur_x, cur_y + 46), (cur_x + 12, cur_y + 35), (cur_x + 22, cur_y + 52), (cur_x + 30, cur_y + 48), (cur_x + 20, cur_y + 31), (cur_x + 36, cur_y + 29)]
            dr.polygon(pts, fill=INK, outline=WHITE)
        return im

    # --- BEAT 6 (10.6 – 12.4s): Full-Bleed Deep Cypress Takeover + Pill CTA Morph ---
    if L < 12.4:
        p = (L - 10.6) / 1.8
        wipe = _ease_out_expo(p / 0.28)
        morph = _ease_in_out_cubic(max(0.0, (p - 0.55) / 0.32))
        rad = int(max(W, H) * 0.9 * wipe)
        dr.ellipse([(cx - rad, cy - rad), (cx + rad, cy + rad)], fill=CYPRESS)
        if morph < 0.7:
            draw_centered_tracked(dr, cx, cy - 150, "COBA GRATIS DI BROWSER", GOLD, fonts["mono_sm"], tracking=3.5)
            draw_centered_tracked(dr, cx, cy - 100, "Siap naik kelas?", WHITE, fonts["serif_it"], tracking=-0.5)
        pill_w = int(460 - (460 - 124) * morph)
        pill_h = 124
        dr.rounded_rectangle([(cx - pill_w // 2, cy + 10), (cx + pill_w // 2, cy + 10 + pill_h)], radius=62, fill=WHITE)
        if morph < 0.45:
            draw_centered_tracked(dr, cx, cy + 56, clean_cta[:20], CYPRESS, fonts["mono_md"], tracking=2.0)
        else:
            draw_centered_tracked(dr, cx, cy + 44, "→", CYPRESS, fonts["disp_sm"], tracking=0.0)
        return im

    # --- BEAT 7 (12.4 – 14.0s): Pure Archival Emblem Closer + Sonic Chime ---
    p = (L - 12.4) / 1.6
    pop = _ease_out_back(p / 0.38)
    ring_r = int(68 + _ease_out_expo(p / 0.72) * 180)
    dr.ellipse([(cx - ring_r, cy - 60 - ring_r), (cx + ring_r, cy - 60 + ring_r)], outline=GOLD, width=3)
    bs = int(76 * (0.65 + 0.35 * min(1.12, pop)))
    dr.rounded_rectangle([(cx - bs, cy - 60 - bs), (cx + bs, cy - 60 + bs)], radius=38, fill=CYPRESS)
    draw_kaze_mark(dr, cx - 34, cy - 94, 68, WHITE)
    draw_centered_tracked(dr, cx, cy + 68, clean_brand, INK, fonts["disp_sm"], tracking=1.0)
    draw_centered_tracked(dr, cx, cy + 134, clean_cta, CYPRESS, fonts["mono_md"], tracking=3.0)
    draw_centered_tracked(dr, cx, H - 110, "KAZEPLAY · EDITORIAL DESIGN HOUSE", MUT, fonts["mono_sm"], tracking=3.0)
    return im


def _hex_to_rgb_tuple(hex_color: str, fallback: Tuple[int, int, int]) -> Tuple[int, int, int]:
    h = str(hex_color or "").strip().lstrip("#")
    if len(h) == 6:
        try:
            return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
        except ValueError:
            pass
    return fallback


def generate_motion_graphic_ad_video(
    *,
    title: str,
    subtitle: str,
    brand: str = "KAZEPLAY",
    cta: str = "KAZEPLAY.VERCEL.APP",
    style_preset: str = "kazeplay_kinetic",
    accent_hex: str = "",
    out_path: Optional[str] = None,
    duration_sec: float = 10.0,
) -> Dict[str, Any]:
    """
    Render a genuine 30fps Kinetic Motion Graphics 9:16 MP4 commercial ad (no static photos!).
    Default `kazeplay_kinetic` delivers the original 7-beat interactive showcase (word-by-word spring pop,
    emblem macro zoom, floating phone studio mockup, sweeping ribbon card, interactive card tap + focus,
    cypress CTA pill morph & emblem chime reveal) with synthesized UI SFX + lounge bed.
    """
    ffmpeg_bin = _find_ffmpeg()
    if not ffmpeg_bin:
        return {"ok": False, "error": "ffmpeg belum terpasang."}

    from PIL import Image, ImageDraw
    from core.editorial_renderer import draw_centered_tracked, draw_kaze_mark, draw_tracked_text, load_font, wrap_lines

    os.makedirs(MEDIA_DIR, exist_ok=True)
    preset = MOTION_PRESETS.get(style_preset, MOTION_PRESETS["kazeplay_kinetic"])
    accent = _hex_to_rgb_tuple(accent_hex, preset["accent"])
    W, H, FPS = 720, 1280, 30
    total_frames = int(duration_sec * FPS)
    target_mp4 = out_path or os.path.join(MEDIA_DIR, f"motion_ad_{style_preset}.mp4")

    f_mono_sm = load_font(15, bold=True, mono=True)
    f_mono_md = load_font(20, bold=True, mono=True)
    f_disp = load_font(62, bold=True, display=True)
    f_disp_clean = load_font(54, bold=True, display=False)
    f_disp_sm = load_font(42, bold=True, display=False)
    f_serif_lg = load_font(78, serif=True, italic=False)
    f_serif_it = load_font(72, serif=True, italic=True)
    f_serif_sm = load_font(40, serif=True, italic=True)
    f_body = load_font(24, bold=False)
    f_card_h = load_font(26, bold=True)
    f_card_s = load_font(20, bold=False)
    fonts_pack = {
        "mono_sm": f_mono_sm, "mono_md": f_mono_md, "disp": f_disp, "disp_clean": f_disp_clean, "disp_sm": f_disp_sm,
        "serif_lg": f_serif_lg, "serif_it": f_serif_it, "serif_sm": f_serif_sm,
        "body": f_body, "card_h": f_card_h, "card_s": f_card_s,
    }

    clean_brand = (brand or "KAZEPLAY").strip().upper()[:28]
    clean_title = (title or "DESAIN BIASA MASIH PASARAN?").strip()[:64]
    clean_sub = (subtitle or "Edit langsung di browser atau Canva Editable (.PPTX).").strip()[:140]
    clean_cta = (cta or "KAZEPLAY.VERCEL.APP").strip().upper()[:32]
    words = [w for w in clean_title.upper().split() if w][:6] or ["DESAIN", "BIASA", "MASIH", "PASARAN?"]

    tmp_dir = tempfile.mkdtemp(prefix="kp_mg_")
    try:
        if style_preset == "kazeplay_kinetic":
            wav_path = _synth_kinetic_sfx_wav(os.path.join(tmp_dir, "mg_beat.wav"), duration_sec=duration_sec)
        else:
            wav_path = _synth_promo_beat_wav(os.path.join(tmp_dir, "mg_beat.wav"), duration_sec=duration_sec)
        err_path = os.path.join(tmp_dir, "ffmpeg.err")
        cmd = [
            ffmpeg_bin, "-y", "-loglevel", "error",
            "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
            "-i", wav_path,
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
            "-shortest", "-movflags", "+faststart",
            target_mp4,
        ]
        with open(err_path, "wb") as err_f:
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=err_f)
            assert proc.stdin is not None

            for fi in range(total_frames):
                if style_preset == "kazeplay_kinetic":
                    im = _render_kazeplay_kinetic_frame(
                        fi, total_frames, W, H,
                        clean_brand=clean_brand, clean_title=clean_title,
                        clean_sub=clean_sub, clean_cta=clean_cta,
                        words=words, fonts=fonts_pack,
                    )
                    proc.stdin.write(im.tobytes())
                    continue
                t = fi / float(FPS)
                if t < 2.0:
                    beat_idx = min(len(words) - 1, int((t / 2.0) * len(words)))
                    sub_t = (t * len(words) / 2.0) % 1.0
                    e = _ease_out_expo(sub_t * 2.2)
                    invert = (beat_idx % 2 == 1)
                    bg = preset["bg_b"] if invert else preset["bg_a"]
                    fg = preset["fg_b"] if invert else preset["fg_a"]
                    im = Image.new("RGB", (W, H), bg)
                    dr = ImageDraw.Draw(im)
                    bar_w = int(W * e)
                    dr.rectangle([(0, 170), (bar_w, 174)], fill=accent)
                    dr.rectangle([(W - bar_w, H - 174), (W, H - 170)], fill=accent)
                    draw_tracked_text(dr, (48, 126), f"{clean_brand} · MOTION", accent if not invert else fg, f_mono_sm, tracking=3.0)
                    y_off = int((1.0 - e) * 65)
                    draw_centered_tracked(dr, W // 2, H // 2 - 42 + y_off, words[beat_idx], fg, f_disp, tracking=-1.5)
                    draw_centered_tracked(dr, W // 2, H - 135, f"0{beat_idx + 1} / 0{len(words)}", fg, f_mono_sm, tracking=4.0)
                elif t < 4.4:
                    p = (t - 2.0) / 2.4
                    e = _ease_out_expo(min(1.0, p * 2.0))
                    im = Image.new("RGB", (W, H), preset["bg_a"])
                    dr = ImageDraw.Draw(im)
                    spine_h = int(H * e)
                    dr.rectangle([(0, 0), (26, spine_h)], fill=accent)
                    for gx in (220, 460, 700, 960):
                        dr.line([(56, gx), (56 + int((W - 112) * e), gx)], fill=(44, 44, 52), width=1)
                    draw_kaze_mark(dr, 64, 150, 30, preset["fg_a"])
                    draw_tracked_text(dr, (106, 157), clean_brand, preset["fg_a"], f_mono_sm, tracking=3.5)
                    slide_x = int((1.0 - e) * 110)
                    lines = wrap_lines(dr, clean_title, f_serif_lg, W - 128, 3)
                    yy = 340
                    for li, ln in enumerate(lines):
                        fnt = f_serif_it if li == len(lines) - 1 else f_serif_lg
                        col = accent if li == len(lines) - 1 else preset["fg_a"]
                        dr.text((64 + slide_x, yy), ln, fill=col, font=fnt)
                        yy += 88
                    dr.rectangle([(64, yy + 24), (64 + int((W - 128) * min(1.0, p * 1.6)), yy + 28)], fill=accent)
                    e2 = _ease_out_expo(max(0.0, (p - 0.25) * 2.2))
                    if e2 > 0.05:
                        sy = yy + 64 + int((1.0 - e2) * 40)
                        for sln in wrap_lines(dr, clean_sub, f_body, W - 128, 3):
                            dr.text((64, sy), sln, fill=(205, 202, 196), font=f_body)
                            sy += 34
                elif t < 6.4:
                    p = (t - 4.4) / 2.0
                    e = _ease_out_expo(min(1.0, p * 2.2))
                    im = Image.new("RGB", (W, H), preset["bg_b"])
                    dr = ImageDraw.Draw(im)
                    fg = preset["fg_b"]
                    draw_tracked_text(dr, (56, 160), "KENAPA BRAND MEMILIH INI", accent if preset["bg_b"] != accent else fg, f_mono_sm, tracking=3.0)
                    cards_m = [
                        ("01", "VISUAL EDITORIAL 35MM", "Standar studio korporat, bukan pasaran."),
                        ("02", "CANVA EDITABLE .PPTX", "Semua teks & layer langsung bisa diedit."),
                        ("03", "EKSKLUSIF & OTOMATIS", "Verifikasi cepat + distribusi 7 kanal."),
                    ]
                    cy = 270
                    for ci, (num, htxt, stxt) in enumerate(cards_m):
                        ce = _ease_out_expo(max(0.0, (p - ci * 0.14) * 2.4))
                        ox = int((1.0 - ce) * 90)
                        dr.line([(56 + ox, cy), (W - 56, cy)], fill=fg, width=1)
                        draw_tracked_text(dr, (56 + ox, cy + 22), num, accent if preset["bg_b"] != accent else fg, f_mono_md, tracking=2.0)
                        dr.text((120 + ox, cy + 18), htxt, fill=fg, font=f_card_h)
                        dr.text((120 + ox, cy + 56), stxt, fill=fg, font=f_card_s)
                        cy += 170
                    dr.rectangle([(56, H - 190), (56 + int((W - 112) * e), H - 184)], fill=fg)
                else:
                    p = (t - 6.4) / max(0.1, duration_sec - 6.4)
                    e = _ease_out_expo(min(1.0, p * 2.5))
                    im = Image.new("RGB", (W, H), (11, 11, 13))
                    dr = ImageDraw.Draw(im)
                    pad_f = 34
                    fw = int((W - pad_f * 2) * e)
                    dr.line([(pad_f, pad_f), (pad_f + fw, pad_f)], fill=accent, width=2)
                    dr.line([(W - pad_f - fw, H - pad_f), (W - pad_f, H - pad_f)], fill=accent, width=2)
                    draw_kaze_mark(dr, W // 2 - 22, 340, 44, (250, 249, 246))
                    y_slam = int((1.0 - e) * 54)
                    draw_centered_tracked(dr, W // 2, 430 + y_slam, clean_brand, (250, 249, 246), f_serif_lg, tracking=1.0)
                    draw_centered_tracked(dr, W // 2, 535 + y_slam, "MOTION CAMPAIGN · 2027", accent, f_mono_sm, tracking=4.0)
                    bw = int(580 * e)
                    if bw > 20:
                        bx0 = (W - bw) // 2
                        dr.rectangle([(bx0, 680), (bx0 + bw, 756)], fill=(250, 249, 246))
                        if e > 0.65:
                            draw_centered_tracked(dr, W // 2, 706, clean_cta, (11, 11, 13), f_mono_md, tracking=2.5)
                    draw_centered_tracked(dr, W // 2, 815, "KAZEPLAYID@GMAIL.COM", (168, 165, 158), f_mono_sm, tracking=3.0)

                proc.stdin.write(im.tobytes())

            proc.stdin.close()
            proc.wait(timeout=120)
        stderr_out = ""
        if os.path.exists(err_path):
            with open(err_path, "rb") as rf:
                stderr_out = rf.read().decode("utf-8", errors="replace")
        if proc.returncode != 0 or not os.path.exists(target_mp4):
            return {"ok": False, "error": f"ffmpeg motion graphics gagal: {stderr_out[-260:]}"}
        return {
            "ok": True,
            "video_path": target_mp4,
            "filename": os.path.basename(target_mp4),
            "size_bytes": os.path.getsize(target_mp4),
            "duration_sec": duration_sec,
            "resolution": f"{W}x{H}",
            "style_preset": style_preset,
            "style_name": preset["name"],
        }
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
