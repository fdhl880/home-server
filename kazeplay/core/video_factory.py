"""
KazePlay Automated 9:16 Vertical Promo Video Factory (`core/video_factory.py`).
Generates crisp 1080x1920 30fps HD .mp4 vertical promo videos (H.264 + copyright-free synth beat)
tailored for TikTok, Instagram Reels, YouTube Shorts, and Telegram Video Channels!

Runs cleanly on Termux Android (`pkg install ffmpeg`) & Windows/Linux:
  - Scene 1 (0.0-3.2s): Viral Hook + Smooth Ken Burns Zoom-in on HD Studio Artwork
  - Scene 2 (3.2-6.4s): Bento 3-Point Value Showcase + Checkmarks inside Liquid Glass Card
  - Scene 3 (6.4-9.5s): High-Conversion Price Offer + QRIS Auto-Lunas + kazeplay.vercel.app CTA
  - Smooth xfade slide-up transitions + synthesized upbeat ambient chord/beat audio track!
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


def _find_ffmpeg() -> Optional[str]:
    return shutil.which("ffmpeg")


def _synth_promo_beat_wav(out_wav: str, duration_sec: float = 9.5, sample_rate: int = 44100) -> str:
    """Generate a clean, warm, copyright-free 120 BPM lo-fi/electronic promo audio bed in pure Python stdlib."""
    total_samples = int(duration_sec * sample_rate)
    # Warm major-7th chord progression (Cmaj7 -> Am7 -> Fmaj7 -> G6)
    chords = [
        (261.63, 329.63, 392.00, 493.88),
        (220.00, 261.63, 329.63, 392.00),
        (174.61, 220.00, 261.63, 329.63),
        (196.00, 246.94, 293.66, 329.63),
    ]
    bpm = 120.0
    beat_sec = 60.0 / bpm
    buf = bytearray(total_samples * 2)

    for i in range(total_samples):
        t = i / sample_rate
        chord_idx = int(t / (beat_sec * 4)) % len(chords)
        freqs = chords[chord_idx]
        beat_pos = (t % beat_sec) / beat_sec
        half_pos = (t % (beat_sec / 2.0)) / (beat_sec / 2.0)

        # Warm pad chord with gentle tremolo
        pad = sum(math.sin(2.0 * math.pi * f * t) for f in freqs) * 0.085
        # Soft punchy kick on every beat (sine pitch drop 120Hz -> 48Hz)
        kick_env = math.exp(-beat_pos * 14.0)
        kick_f = 48.0 + 72.0 * math.exp(-beat_pos * 24.0)
        kick = math.sin(2.0 * math.pi * kick_f * t) * kick_env * 0.28
        # Subtle bright arpeggio chime on eighth notes
        arp_note = freqs[int(t / (beat_sec / 2.0)) % len(freqs)] * 2.0
        arp_env = math.exp(-half_pos * 9.0)
        arp = math.sin(2.0 * math.pi * arp_note * t) * arp_env * 0.09

        # Smooth fade-in (0.3s) & fade-out (0.6s)
        env = 1.0
        if t < 0.3:
            env = t / 0.3
        elif t > duration_sec - 0.6:
            env = max(0.0, (duration_sec - t) / 0.6)

        sample = max(-0.92, min(0.92, (pad + kick + arp) * env))
        struct.pack_into("<h", buf, i * 2, int(sample * 32767))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(bytes(buf))
    return out_wav


def _hex_rgb(hx: str) -> Tuple[int, int, int]:
    h = (hx or "#D4AF37").lstrip("#")
    if len(h) != 6:
        return (212, 175, 55)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def _load_font(size: int, bold: bool = True, serif: bool = False):
    from PIL import ImageFont

    cands = (
        ("georgiab.ttf", "DejaVuSerif-Bold.ttf", "segoeuib.ttf", "arialbd.ttf", "/system/fonts/Roboto-Bold.ttf")
        if serif
        else (
            ("segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf", "/system/fonts/Roboto-Bold.ttf")
            if bold
            else ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf", "/system/fonts/Roboto-Regular.ttf")
        )
    )
    for c in cands:
        try:
            return ImageFont.truetype(c, size)
        except Exception:
            continue
    return ImageFont.load_default()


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
    """Render 3 ultra-sharp 1080x1920 vertical scene plates with safe-zone TikTok/Reels typography."""
    from PIL import Image, ImageDraw, ImageFilter

    acc = _hex_rgb(accent_hex)
    on_acc = (15, 23, 42) if (0.299 * acc[0] + 0.587 * acc[1] + 0.114 * acc[2]) > 165 else (255, 255, 255)

    if art_path and os.path.exists(art_path):
        src = Image.open(art_path).convert("RGBA")
        # Full-bleed vertical cover crop (1080x1920)
        bg_base = src.resize((1920, 1920), Image.Resampling.LANCZOS).crop((420, 0, 1500, 1920))
    else:
        bg_base = Image.new("RGBA", (1080, 1920), (11, 15, 26, 255))

    def _wrap(draw, txt: str, font, max_w: int, max_lines: int) -> List[str]:
        words, lines, cur = (txt or "").split(), [], ""
        for w in words:
            cand = (cur + " " + w).strip()
            bb = draw.textbbox((0, 0), cand, font=font)
            if (bb[2] - bb[0]) <= max_w or not cur:
                cur = cand
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
        return lines[:max_lines]

    def _center(draw, txt: str, yp: int, font, col, cx: int = 516):
        bb = draw.textbbox((0, 0), txt, font=font)
        draw.text((cx - (bb[2] - bb[0]) // 2, yp), txt, fill=col, font=font)

    def _base_with_vignette(blur_box: Tuple[int, int, int, int]) -> Tuple[Any, Any]:
        blurred = bg_base.filter(ImageFilter.GaussianBlur(radius=18))
        mask = Image.new("L", (1080, 1920), 0)
        ImageDraw.Draw(mask).rounded_rectangle(blur_box, radius=42, fill=255)
        comp = Image.composite(blurred, bg_base, mask)
        ov = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        for i in range(320):
            od.line([(0, i), (1080, i)], fill=(0, 0, 0, int(155 * (1 - i / 320))))
        for i in range(480):
            od.line([(0, 1440 + i), (1080, 1440 + i)], fill=(0, 0, 0, int(210 * (i / 480))))
        od.rounded_rectangle([(blur_box[0] - 4, blur_box[1] + 6), (blur_box[2] + 4, blur_box[3] + 10)], radius=44, fill=(0, 0, 0, 82))
        od.rounded_rectangle(blur_box, radius=42, fill=(10, 15, 30, 206), outline=(*acc, 245), width=4)
        od.rounded_rectangle([(blur_box[0] + 16, blur_box[1] + 16), (blur_box[2] - 16, blur_box[3] - 16)], radius=30, outline=(255, 255, 255, 38), width=2)
        img = Image.alpha_composite(comp, ov).convert("RGB")
        return img, ImageDraw.Draw(img)

    # TikTok/Reels safe zone: x=68..964 (leaves right icon rail clear), y=340..1460 (leaves top & caption rail clear)
    box = (68, 360, 964, 1420)
    cx = (box[0] + box[2]) // 2
    plates: List[str] = []

    # --- SCENE 1: VIRAL HOOK ---
    img1, d1 = _base_with_vignette(box)
    bf = _load_font(28, bold=True)
    htxt = hook_pill.upper()[:34]
    bbb = d1.textbbox((0, 0), htxt, font=bf)
    bw = min(800, (bbb[2] - bbb[0]) + 64)
    d1.rounded_rectangle([(cx - bw // 2, 438), (cx + bw // 2, 504)], radius=33, fill=(220, 38, 38))
    _center(d1, htxt, 454, bf, (255, 255, 255), cx)

    y = 585
    hf = _load_font(78, bold=True, serif=True)
    for ln in _wrap(d1, title.upper(), hf, 780, 3):
        _center(d1, ln, y, hf, (255, 255, 255), cx)
        y += 94
    d1.rounded_rectangle([(cx - 105, y + 18), (cx + 105, y + 28)], radius=5, fill=acc)
    y += 66
    sf = _load_font(34, bold=False)
    for ln in _wrap(d1, subtitle, sf, 760, 3):
        _center(d1, ln, y, sf, (226, 232, 240), cx)
        y += 48

    # Progress rail (Step 1/3)
    d1.rounded_rectangle([(140, 1280), (892, 1294)], radius=7, fill=(51, 65, 85))
    d1.rounded_rectangle([(140, 1280), (390, 1294)], radius=7, fill=acc)
    _center(d1, "KAZEPLAY STUDIO  •  SWIPE / TONTON SAMPAI HABIS", 1326, _load_font(22, bold=True), (148, 163, 184), cx)
    p1 = os.path.join(out_dir, "scene1.png")
    img1.save(p1, format="PNG")
    plates.append(p1)

    # --- SCENE 2: BENTO 3-POINT SHOWCASE ---
    img2, d2 = _base_with_vignette(box)
    d2.rounded_rectangle([(cx - 240, 424), (cx + 240, 484)], radius=30, fill=acc)
    _center(d2, "APA SAJA ISI PAKETNYA?", 438, _load_font(26, bold=True), on_acc, cx)

    cy_card = 536
    safe_cards = cards[:3] if cards else [
        ("Edit Langsung di Web", "Ganti teks, warna & logo di HP tanpa Canva Pro!"),
        ("8 Gaya Layout Agensi", "Bento 2.0, Liquid Glass, Swiss & Vogue Magazine."),
        ("Export 5 Format + PPTX", "PNG HD, PDF Cetak A4, SVG Vektor & 8 Slide PPTX."),
    ]
    for ci, (ct, cd) in enumerate(safe_cards):
        d2.rounded_rectangle([(118, cy_card), (914, cy_card + 206)], radius=24, fill=(22, 30, 52), outline=acc if ci == 1 else (71, 85, 105), width=3)
        d2.rounded_rectangle([(146, cy_card + 28), (222, cy_card + 86)], radius=16, fill=acc)
        _center(d2, f"0{ci + 1}", cy_card + 38, _load_font(30, bold=True), on_acc, cx=184)
        d2.text((246, cy_card + 32), ct[:28], fill=(255, 255, 255), font=_load_font(34, bold=True))
        sy = cy_card + 98
        for ln in _wrap(d2, cd, _load_font(25, bold=False), 620, 2):
            d2.text((246, sy), ln, fill=(203, 213, 225), font=_load_font(25, bold=False))
            sy += 34
        cy_card += 232

    d2.rounded_rectangle([(140, 1280), (892, 1294)], radius=7, fill=(51, 65, 85))
    d2.rounded_rectangle([(140, 1280), (640, 1294)], radius=7, fill=acc)
    _center(d2, "7,5 JUTA+ KOMBINASI DESAIN  •  TANPA WATERMARK", 1326, _load_font(22, bold=True), (148, 163, 184), cx)
    p2 = os.path.join(out_dir, "scene2.png")
    img2.save(p2, format="PNG")
    plates.append(p2)

    # --- SCENE 3: OFFER & CTA ---
    img3, d3 = _base_with_vignette(box)
    d3.rounded_rectangle([(cx - 250, 444), (cx + 250, 506)], radius=31, fill=(16, 185, 129))
    _center(d3, "BAYAR QRIS  •  AUTO-LUNAS 3 DETIK", 460, _load_font(24, bold=True), (255, 255, 255), cx)

    _center(d3, "COBA GRATIS SEKARANG", 568, _load_font(54, bold=True, serif=True), (255, 255, 255), cx)
    _center(d3, "DI WEBSITE RESMI", 638, _load_font(54, bold=True, serif=True), acc, cx)

    d3.rounded_rectangle([(126, 748), (906, 898)], radius=28, fill=acc)
    _center(d3, price_cta[:34], 796, _load_font(40, bold=True), on_acc, cx)

    d3.rounded_rectangle([(126, 944), (906, 1086)], radius=26, fill=(255, 255, 255))
    _center(d3, "kazeplay.vercel.app", 974, _load_font(48, bold=True), (15, 23, 42), cx)
    _center(d3, "Klik Link di Bio / Profil Sekarang!", 1038, _load_font(24, bold=True), (71, 85, 105), cx)

    d3.rounded_rectangle([(140, 1280), (892, 1294)], radius=7, fill=acc)
    _center(d3, "38+ PAKET TEMPLATE  •  4 WEBSITE  •  JASA PROMO", 1326, _load_font(22, bold=True), (226, 232, 240), cx)
    p3 = os.path.join(out_dir, "scene3.png")
    img3.save(p3, format="PNG")
    plates.append(p3)
    return plates


def generate_vertical_promo_video(
    sku: str = "PACK_SULTAN_ALL_ACCESS",
    prod: Optional[Dict[str, Any]] = None,
    *,
    custom_hook: str = "",
    out_path: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generate a 9.5-second 1080x1920 30fps HD .mp4 vertical promo video ready for
    TikTok, Instagram Reels, YouTube Shorts, and Telegram Video!
    """
    ffmpeg_bin = _find_ffmpeg()
    if not ffmpeg_bin:
        return {"ok": False, "error": "ffmpeg belum terpasang (jalankan: pkg install ffmpeg di Termux)."}

    os.makedirs(MEDIA_DIR, exist_ok=True)
    prod_data = prod or {"sku": sku, "name": sku, "price_idr": 19000, "accent_color": "#D4AF37"}
    theme = get_pro_theme(sku, prod_data)
    art_info = SKU_ARTWORK_MAP.get(sku)
    art_path = os.path.join(TEMPLATES_ART_DIR, art_info[0]) if art_info else None
    price_idr = int(prod_data.get("price_idr") or 0)
    price_cta = "GRATIS Rp 0 • DOWNLOAD HD" if price_idr == 0 else f"CUMA Rp {price_idr:,}".replace(",", ".") + " • FULL PACK"
    hook = custom_hook or ("DESAIN AGENSI CUMA 99RB ALL-IN?!" if sku == "PACK_SULTAN_ALL_ACCESS" else f"DESAIN PRO CUMA Rp {price_idr:,}?!".replace(",", "."))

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
        wav_path = _synth_promo_beat_wav(os.path.join(tmp_dir, "beat.wav"), duration_sec=9.4)

        # Smooth Ken Burns motion (zoompan 30fps) + slideup/fade xfade transitions + AAC synth audio!
        filter_complex = (
            "[0:v]scale=1240:2204,zoompan=z='min(zoom+0.0012,1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=102:s=1080x1920:fps=30,format=yuv420p[v0];"
            "[1:v]scale=1240:2204,zoompan=z='1.08-on*0.0008':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=102:s=1080x1920:fps=30,format=yuv420p[v1];"
            "[2:v]scale=1240:2204,zoompan=z='min(zoom+0.0011,1.09)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=102:s=1080x1920:fps=30,format=yuv420p[v2];"
            "[v0][v1]xfade=transition=slideup:duration=0.45:offset=2.95[v01];"
            "[v01][v2]xfade=transition=fade:duration=0.45:offset=5.90[vout]"
        )
        cmd = [
            ffmpeg_bin,
            "-y",
            "-loop", "1", "-t", "3.4", "-i", plates[0],
            "-loop", "1", "-t", "3.4", "-i", plates[1],
            "-loop", "1", "-t", "3.4", "-i", plates[2],
            "-i", wav_path,
            "-filter_complex", filter_complex,
            "-map", "[vout]",
            "-map", "3:a",
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "23",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "128k",
            "-shortest",
            "-movflags", "+faststart",
            target_mp4,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=90)
        if proc.returncode != 0 or not os.path.exists(target_mp4):
            return {"ok": False, "error": f"ffmpeg gagal: {(proc.stderr or '')[-300:]}"}

        caption = (
            f"🔥 {hook}\n\n"
            f"✨ {theme['sample_title']} — {theme['sample_sub'][:110]}\n"
            f"✅ Edit langsung di HP/Laptop tanpa Canva Pro (8 gaya layout agensi!)\n"
            f"✅ Bayar QRIS Dinamis auto-lunas 3 detik di https://kazeplay.vercel.app\n\n"
            f"#kazeplay #templatecanva #umkmindonesia #desainposter #fyp #bisnisdigital #jualanonline"
        )
        return {
            "ok": True,
            "video_path": target_mp4,
            "filename": os.path.basename(target_mp4),
            "size_bytes": os.path.getsize(target_mp4),
            "duration_sec": 9.3,
            "resolution": "1080x1920",
            "caption": caption,
        }
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
