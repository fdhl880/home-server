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
    """
    Render 3 ultra-clean Apple Keynote x Linear x A24 1080x1920 vertical scene plates:
      - Scene 1: Matte Obsidian (#09090B) + 35mm grain + KazePlay monochrome mark + bold editorial hook + framed art specimen
      - Scene 2: Crisp Contrast Cut -> Apple Gallery White (#F5F5F7) + 1px hairline numbered specs (01 / 02 / 03)
      - Scene 3: Full-Bleed A24 Atmospheric Finish + sculptural serif CTA + solid monochrome pill (ZERO neon/orange borders!)
    All typography stays cleanly inside TikTok/Reels safe zone (x: 76..940, y: 240..1540).
    """
    from PIL import Image, ImageDraw

    from core.editorial_renderer import apply_subtle_grain, crop_cover, draw_kaze_mark, load_font, wrap_lines

    plates: List[str] = []
    obsidian = (9, 9, 11)
    gallery = (245, 245, 247)
    white = (255, 255, 255)
    mut_dark = (161, 161, 170)
    mut_light = (102, 102, 110)
    rule_dark = (42, 42, 48)
    rule_light = (212, 212, 216)

    # -------------------------------------------------------------------------
    # SCENE 1 — MATTE OBSIDIAN EDITORIAL HOOK (Apple / Linear Dark Keynote)
    # -------------------------------------------------------------------------
    img1 = Image.new("RGB", (1080, 1920), obsidian)
    d1 = ImageDraw.Draw(img1)

    draw_kaze_mark(d1, 80, 260, 42, white)
    d1.text((138, 268), "KAZEPLAY  /  STUDIO", fill=mut_dark, font=load_font(22, bold=True, mono=True))
    d1.line([(80, 336), (940, 336)], fill=rule_dark, width=2)

    d1.text((80, 382), hook_pill.upper()[:34], fill=(212, 212, 216), font=load_font(22, bold=True, mono=True))

    y = 434
    hf1 = load_font(84, bold=True, serif=False)
    for ln in wrap_lines(d1, title, hf1, 850, 3):
        d1.text((80, y), ln, fill=white, font=hf1)
        y += 94

    y += 18
    for ln in wrap_lines(d1, subtitle, load_font(31, bold=False), 820, 2):
        d1.text((80, y), ln, fill=mut_dark, font=load_font(31, bold=False))
        y += 44

    # Crisp unbordered framed studio specimen strip below typography
    # If real rendered editorial social showcases exist, display a 3-card real design gallery!
    spec_y = max(y + 48, 860)
    spec_h = min(490, 1400 - spec_y)
    social_dir = os.path.join(BASE_DIR, "web", "assets", "social")
    triptych_cands = [
        os.path.join(social_dir, "promo_umkm.jpg"),
        os.path.join(social_dir, "promo_ramadhan.jpg"),
        os.path.join(social_dir, "promo_esports.jpg"),
    ]
    from core.editorial_renderer import build_gallery_triptych

    if spec_h >= 240 and all(os.path.exists(p) for p in triptych_cands) and (not art_path or "sultan" in os.path.basename(art_path).lower()):
        trip = build_gallery_triptych(triptych_cands, 860, spec_h, bg_rgb=obsidian, gap=14)
        if trip is not None:
            img1.paste(trip, (80, spec_y))
    else:
        photo1 = crop_cover(art_path or "", 860, spec_h)
        if photo1 is not None and spec_h >= 240:
            img1.paste(photo1, (80, spec_y))
            d1.rectangle([(80, spec_y), (940, spec_y + spec_h)], outline=(54, 54, 62), width=2)

    # Razor-thin 3px monochrome progress hairline (Step 1/3)
    d1.rectangle([(80, 1468), (940, 1472)], fill=rule_dark)
    d1.rectangle([(80, 1468), (366, 1472)], fill=white)
    d1.text((80, 1492), "01 / 03   EDITORIAL EDITION", fill=mut_dark, font=load_font(20, bold=True, mono=True))

    img1 = apply_subtle_grain(img1, strength=7)
    p1 = os.path.join(out_dir, "scene1.png")
    img1.save(p1, format="PNG")
    plates.append(p1)

    # -------------------------------------------------------------------------
    # SCENE 2 — CRISP CONTRAST CUT TO APPLE GALLERY WHITE (#F5F5F7)
    # -------------------------------------------------------------------------
    img2 = Image.new("RGB", (1080, 1920), gallery)
    d2 = ImageDraw.Draw(img2)

    draw_kaze_mark(d2, 80, 260, 42, obsidian)
    d2.text((138, 268), "APA YANG KAMU DAPAT", fill=mut_light, font=load_font(22, bold=True, mono=True))
    d2.line([(80, 336), (940, 336)], fill=rule_light, width=2)

    d2.text((80, 386), "Satu paket.", fill=obsidian, font=load_font(82, bold=True))
    d2.text((80, 474), "Tanpa ribet.", fill=mut_light, font=load_font(82, bold=True))

    safe_cards = cards[:3] if cards else [
        ("Edit Langsung di Web", "Ganti teks, palet & logo di HP tanpa Canva Pro."),
        ("Gaya Anti-AI Editorial", "Apple Minimal, A24 Cinema, Kinfolk, Swiss & Brutalist."),
        ("Siap Upload & Cetak", "PNG HD, PDF Cetak A4, SVG Vektor & Deck PPTX."),
    ]
    ry = 636
    for ci, (ct, cd) in enumerate(safe_cards):
        d2.line([(80, ry), (940, ry)], fill=rule_light, width=2)
        d2.text((80, ry + 34), f"0{ci + 1}", fill=mut_light, font=load_font(26, bold=True, mono=True))
        d2.text((168, ry + 28), ct[:28], fill=obsidian, font=load_font(40, bold=True))
        sy = ry + 92
        for ln in wrap_lines(d2, cd, load_font(28, bold=False), 760, 2):
            d2.text((168, sy), ln, fill=mut_light, font=load_font(28, bold=False))
            sy += 38
        ry += 250
    d2.line([(80, ry), (940, ry)], fill=rule_light, width=2)

    # Progress hairline (Step 2/3)
    d2.rectangle([(80, 1468), (940, 1472)], fill=rule_light)
    d2.rectangle([(80, 1468), (654, 1472)], fill=obsidian)
    d2.text((80, 1492), "02 / 03   DIRANCANG BUKAN SEPERTI AI", fill=mut_light, font=load_font(20, bold=True, mono=True))

    img2 = apply_subtle_grain(img2, strength=5)
    p2 = os.path.join(out_dir, "scene2.png")
    img2.save(p2, format="PNG")
    plates.append(p2)

    # -------------------------------------------------------------------------
    # SCENE 3 — FULL-BLEED A24 ATMOSPHERIC FINISH (Zero Boxes, Pure Monochrome Pill)
    # -------------------------------------------------------------------------
    photo3 = crop_cover(art_path or "", 1080, 1920)
    if photo3 is None:
        photo3 = Image.new("RGB", (1080, 1920), obsidian)
    base3 = photo3.convert("RGBA")
    scrim = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for row in range(1920):
        # Smooth filmic gradient darker toward lower 60% for effortless reading
        ratio = row / 1920.0
        alpha = int(115 + 128 * (ratio ** 1.15))
        sd.line([(0, row), (1080, row)], fill=(9, 9, 11, min(244, alpha)))
    img3 = Image.alpha_composite(base3, scrim).convert("RGB")
    d3 = ImageDraw.Draw(img3)

    draw_kaze_mark(d3, 80, 260, 48, white)
    d3.text((146, 271), "KAZEPLAY", fill=white, font=load_font(28, bold=True))

    d3.text((80, 680), "BAYAR QRIS  •  AUTO-LUNAS 3 DETIK", fill=(212, 212, 216), font=load_font(22, bold=True, mono=True))
    d3.text((80, 734), "Coba gratis,", fill=white, font=load_font(86, bold=True, serif=True))
    d3.text((80, 828), "langsung edit.", fill=(212, 212, 216), font=load_font(86, bold=True, serif=True))

    d3.line([(80, 964), (940, 964)], fill=(255, 255, 255), width=2)
    d3.text((80, 1002), price_cta[:34], fill=white, font=load_font(42, bold=True))
    d3.text((80, 1064), "37+ Template Studio  •  4 Website  •  Riset Tren Live", fill=mut_dark, font=load_font(26, bold=False))

    # Crisp pure white Apple pill CTA
    d3.rounded_rectangle([(80, 1168), (940, 1282)], radius=57, fill=white)
    url_txt = "kazeplay.vercel.app"
    uf = load_font(44, bold=True)
    ub = d3.textbbox((0, 0), url_txt, font=uf)
    d3.text((80 + (860 - (ub[2] - ub[0])) // 2, 1196), url_txt, fill=obsidian, font=uf)

    d3.text((80, 1316), "KLIK LINK DI BIO  •  TANPA WATERMARK SETELAH LUNAS", fill=(212, 212, 216), font=load_font(21, bold=True, mono=True))

    d3.rectangle([(80, 1468), (940, 1472)], fill=white)
    d3.text((80, 1492), "03 / 03   KAZEPLAY STUDIO 2027", fill=mut_dark, font=load_font(20, bold=True, mono=True))

    img3 = apply_subtle_grain(img3, strength=9)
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
