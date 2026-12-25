"""
KAZEPLAY Gallery-Grade Editorial Renderer (`core/editorial_renderer.py`).
Built with genuine bundled studio typography (`core/fonts/`: Instrument Serif,
Cormorant Garamond, Syne, Plus Jakarta Sans, Space Grotesk, JetBrains Mono),
optical tracking, mixed upright+italic editorial contrast, uncropped 35mm
photography, hairline 1px Swiss rules, and subtle archival silver-halide grain.
ZERO Windows system Arial/Segoe/Georgia fonts, ZERO AI neon boxes, ZERO clutter!
"""
from __future__ import annotations

from functools import lru_cache
import math
import os
import random
from typing import Dict, List, Optional, Tuple

from PIL import Image, ImageChops, ImageDraw, ImageFont

FONTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
_GRAIN_TILE_CACHE: Dict[int, Image.Image] = {}


def _font_path(filename: str) -> str:
    return os.path.join(FONTS_DIR, filename)


@lru_cache(maxsize=128)
def load_font(
    size: int,
    bold: bool = True,
    serif: bool = False,
    mono: bool = False,
    italic: bool = False,
    display: bool = False,
):
    """Load real bundled OFL studio fonts from core/fonts/ (works identically on Windows & Termux!)."""
    if mono:
        cands = (
            _font_path("JetBrainsMono-Bold.ttf" if bold else "JetBrainsMono-Medium.ttf"),
            _font_path("JetBrainsMono-Medium.ttf"),
            "DejaVuSansMono.ttf",
        )
    elif display:
        cands = (
            _font_path("Syne-ExtraBold.ttf" if bold else "Syne-Bold.ttf"),
            _font_path("SpaceGrotesk-Bold.ttf"),
            _font_path("PlusJakartaSans-ExtraBold.ttf"),
        )
    elif serif:
        if italic:
            cands = (
                _font_path("InstrumentSerif-Italic.ttf"),
                _font_path("CormorantGaramond-BoldItalic.ttf"),
                _font_path("InstrumentSerif-Regular.ttf"),
            )
        else:
            cands = (
                _font_path("InstrumentSerif-Regular.ttf"),
                _font_path("CormorantGaramond-BoldItalic.ttf"),
            )
    else:
        cands = (
            (
                _font_path("PlusJakartaSans-ExtraBold.ttf"),
                _font_path("PlusJakartaSans-Bold.ttf"),
                _font_path("SpaceGrotesk-Bold.ttf"),
            )
            if bold
            else (
                _font_path("PlusJakartaSans-Medium.ttf"),
                _font_path("PlusJakartaSans-Regular.ttf"),
            )
        )
    for c in cands:
        try:
            if os.path.exists(c) or not os.path.isabs(c):
                return ImageFont.truetype(c, size)
        except Exception:
            continue
    return ImageFont.load_default()


def measure_tracked(draw: ImageDraw.ImageDraw, text: str, font, tracking: float = 0.0) -> int:
    if not text:
        return 0
    base = draw.textlength(text, font=font)
    if abs(tracking) < 0.1:
        return int(round(base))
    return int(round(base + tracking * max(0, len(text) - 1)))


def draw_tracked_text(
    draw: ImageDraw.ImageDraw,
    xy: Tuple[int, int],
    text: str,
    fill: Tuple[int, int, int],
    font,
    tracking: float = 0.0,
) -> int:
    """Draw typography with optical letter-spacing (tight negative for display, wide positive for kickers)."""
    x, y = float(xy[0]), float(xy[1])
    if abs(tracking) < 0.1:
        draw.text((int(x), int(y)), text, fill=fill, font=font)
        return measure_tracked(draw, text, font, 0.0)
    start_x = x
    for idx, ch in enumerate(text):
        draw.text((int(round(x)), int(round(y))), ch, fill=fill, font=font)
        adv = draw.textlength(ch, font=font)
        x += adv + (tracking if idx < len(text) - 1 else 0.0)
    return int(round(x - start_x))


def draw_centered_tracked(
    draw: ImageDraw.ImageDraw,
    center_x: int,
    y: int,
    text: str,
    fill: Tuple[int, int, int],
    font,
    tracking: float = 0.0,
) -> None:
    w = measure_tracked(draw, text, font, tracking)
    draw_tracked_text(draw, (center_x - w // 2, y), text, fill, font, tracking)


def draw_kaze_mark(draw: ImageDraw.ImageDraw, x: int, y: int, size: int, color: Tuple[int, int, int]) -> None:
    """Draw the signature pure monochrome Kaze geometric K + Play aperture mark."""
    def pt(nx: float, ny: float) -> Tuple[int, int]:
        return (int(x + size * (nx - 22.5) / 55.0), int(y + size * (ny - 22.0) / 56.0))

    draw.polygon([pt(22.5, 22.0), pt(35.0, 22.0), pt(35.0, 78.0), pt(22.5, 78.0)], fill=color)
    draw.polygon(
        [pt(62.0, 22.0), pt(77.5, 22.0), pt(56.8, 50.0), pt(77.5, 78.0), pt(62.0, 78.0), pt(41.3, 50.0)],
        fill=color,
    )
    draw.polygon([pt(66.8, 41.2), pt(77.5, 50.0), pt(66.8, 58.8)], fill=color)


def apply_subtle_grain(img: Image.Image, strength: int = 7) -> Image.Image:
    """Add tactile 35mm film / archival cotton paper micro-grain to eliminate sterile digital sheen."""
    if strength <= 0:
        return img
    tile_sz = 256
    tile = _GRAIN_TILE_CACHE.get(strength)
    if tile is None:
        rng = random.Random(202705)
        vals = bytes(max(0, min(255, 128 + rng.randint(-strength, strength))) for _ in range(tile_sz * tile_sz))
        g_l = Image.frombytes("L", (tile_sz, tile_sz), vals)
        tile = Image.merge("RGB", (g_l, g_l, g_l))
        _GRAIN_TILE_CACHE[strength] = tile

    w, h = img.size
    noise = Image.new("RGB", (w, h))
    for ty in range(0, h, tile_sz):
        for tx in range(0, w, tile_sz):
            noise.paste(tile, (tx, ty))
    rgb = img.convert("RGB")
    return ImageChops.blend(rgb, ImageChops.overlay(rgb, noise), 0.34)


def wrap_lines(
    draw: ImageDraw.ImageDraw,
    text: str,
    font,
    max_w: int,
    max_lines: int,
    tracking: float = 0.0,
) -> List[str]:
    """Wrap text cleanly while honoring explicit editorial '\\n' line breaks."""
    lines: List[str] = []
    for raw_para in (text or "").split("\n"):
        words = raw_para.strip().split()
        if not words:
            continue
        cur = ""
        for w in words:
            cand = (cur + " " + w).strip()
            if measure_tracked(draw, cand, font, tracking) <= max_w or not cur:
                cur = cand
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
    return lines[:max_lines]


def crop_cover(path: str, w: int, h: int) -> Optional[Image.Image]:
    if not path or not os.path.exists(path):
        return None
    src = Image.open(path).convert("RGB")
    sw, sh = src.size
    target_r = w / float(h)
    src_r = sw / float(sh)
    if src_r > target_r:
        nw = int(sh * target_r)
        left = (sw - nw) // 2
        src = src.crop((left, 0, left + nw, sh))
    else:
        nh = int(sw / target_r)
        top = (sh - nh) // 2
        src = src.crop((0, top, sw, top + nh))
    return src.resize((w, h), Image.Resampling.LANCZOS)


def _pick_first_valid_path(art_path: Optional[str | List[str] | Tuple[str, ...]]) -> Optional[str]:
    if isinstance(art_path, (list, tuple)):
        for p in art_path:
            if p and os.path.exists(p):
                return p
        return None
    return art_path if (art_path and os.path.exists(art_path)) else None


def build_gallery_triptych(
    paths: List[str],
    w: int,
    h: int,
    bg_rgb: Tuple[int, int, int] = (250, 249, 246),
    gap: int = 20,
) -> Optional[Image.Image]:
    """Compose a clean 2-panel museum photographic diptych (uncropped high-impact photography, zero tiny clutter!)."""
    valid = [p for p in paths if p and os.path.exists(p)]
    if not valid:
        return None
    if len(valid) == 1:
        return crop_cover(valid[0], w, h)
    canvas = Image.new("RGB", (w, h), bg_rgb)
    # Asymmetric Pentagram-style 62% / 38% photographic diptych!
    w1 = int((w - gap) * 0.62)
    w2 = w - gap - w1
    p1 = crop_cover(valid[0], w1, h)
    p2 = crop_cover(valid[1], w2, h)
    if p1 is not None:
        canvas.paste(p1, (0, 0))
    if p2 is not None:
        canvas.paste(p2, (w1 + gap, 0))
    return canvas


def infer_editorial_direction(style: str, title: str, badge: str) -> str:
    st = (style or "").upper()
    blob = f"{st} {title} {badge}".lower()
    if st in ("APPLE_MINIMAL", "NORDIC_ACADEMIC", "WEBSITE_UMKM", "WEBSITE_PORTFOLIO") or any(
        k in blob for k in ("apple", "launch", "cv ats", "harvard", "worksheet", "website", "KAZEPLAY", "gratis")
    ):
        return "APPLE_MINIMAL"
    if st in ("LINEAR_OBSIDIAN",) or any(k in blob for k in ("sultan", "pro pass", "all-access", "37 template", "obsidian", "bundle", "30 hari")):
        return "LINEAR_OBSIDIAN"
    if st in ("TACTICAL_ESPORTS", "VCT_BRUTALIST") or any(
        k in blob for k in ("esport", "mlbb", "turnamen", "valorant", "matchday", "nobar", "harbolnas", "flash sale", "12.12", "pensi")
    ):
        return "VCT_BRUTALIST"
    if st in ("WARM_CULINARY", "TOKYO_CAFE") or any(k in blob for k in ("kopi", "cafe", "kafe", "kedai", "kuliner", "menu", "umkm", "slow bar")):
        return "TOKYO_CAFE"
    if st in ("SAGE_ISLAMIC", "KINFOLK_PAPER") or any(
        k in blob for k in ("ramadhan", "lebaran", "hampers", "undangan", "wedding", "nikah", "aqiqah", "kartini", "skincare", "beauty", "wisuda")
    ):
        return "KINFOLK_PAPER"
    return "A24_CINEMA"


def _fit_cta(text: str, max_chars: int = 24) -> str:
    """Clean word-boundary CTA truncation so button labels NEVER clip mid-word like 'YEAR-E' or 'RP 4'."""
    s = " ".join(str(text or "BUKA STUDIO").upper().split())
    if len(s) <= max_chars:
        return s
    cut = s[:max_chars].rsplit(" ", 1)[0].rstrip(" ·•-|&/")
    return cut if len(cut) >= 6 else s[:max_chars].rstrip(" ·•-|&/")


def render_museum_symbolic_png(
    *,
    sku: str,
    width: int,
    height: int,
    title: str,
    subtitle: str,
    badge: str,
    cta: str,
    out_path: str,
) -> Optional[str]:
    """Render 100% authentic museum symbolic fine-art PNG (1080x1080 or 1080x1920) matching KazeFineArt & SVGs 1-to-1!"""
    s = str(sku or "").upper()
    themes = {
        "PACK_NATAL_YEAREND": ((8, 25, 19), (250, 244, 228), (200, 191, 168), (212, 184, 134)),
        "PACK_IDUL_ADHA_SANTRI": ((243, 238, 226), (15, 49, 36), (78, 72, 64), (181, 74, 40)),
        "PACK_DEEPAVALI_DIWALI": ((28, 8, 20), (250, 244, 228), (226, 200, 168), (242, 183, 56)),
        "PACK_NYEPI_GALUNGAN": ((244, 239, 228), (17, 18, 20), (88, 84, 76), (154, 118, 64)),
        "PACK_WAISAK_VESAK": ((12, 20, 34), (250, 244, 228), (184, 196, 216), (229, 198, 117)),
        "PACK_PASKAH_EASTER": ((247, 244, 236), (28, 27, 24), (92, 88, 79), (181, 141, 67)),
    }
    if s not in themes:
        return None
    bg, ink, mut, acc = themes[s]
    img = Image.new("RGB", (width, height), bg)
    d = ImageDraw.Draw(img)
    sc = min(width, height) / 1080.0
    m = int(54 * sc)
    cx = width // 2
    cy = int(height * (0.37 if height > width else 0.36))

    # Crisp museum outer hairline + top masthead
    d.rectangle([(m, m), (width - m, height - m)], outline=acc, width=max(1, int(2 * sc)))
    draw_kaze_mark(d, m + int(26 * sc), m + int(24 * sc), int(26 * sc), ink)
    draw_tracked_text(d, (m + int(64 * sc), m + int(28 * sc)), _fit_cta(badge or s, 42), acc, load_font(max(13, int(15 * sc)), bold=True, mono=True), tracking=2.0)
    fmt_lbl = "STORY 9:16" if height > width else "FEED 1:1"
    fw = measure_tracked(d, fmt_lbl, load_font(max(12, int(14 * sc)), bold=True, mono=True), tracking=2.0)
    draw_tracked_text(d, (width - m - int(26 * sc) - fw, m + int(28 * sc)), fmt_lbl, mut, load_font(max(12, int(14 * sc)), bold=True, mono=True), tracking=2.0)
    d.line([(m + int(24 * sc), m + int(64 * sc)), (width - m - int(24 * sc), m + int(64 * sc))], fill=acc, width=1)

    # Pure Mathematical Symbolic Fine-Art Centerpiece (1-to-1 with KazeFineArt!)
    if s == "PACK_NATAL_YEAREND":
        for i in range(72):
            a = (i * 2.0 * math.pi) / 72.0
            pk = abs(math.cos(a * 2.0)) ** 3.2
            r_in = (38 + (i % 2) * 14) * sc
            r_out = (145 + pk * 175) * sc
            col = (245, 226, 176) if i % 9 == 0 else ((212, 184, 134) if i % 3 == 0 else (68, 88, 72))
            d.line([(cx + int(math.cos(a) * r_in), cy + int(math.sin(a) * r_in)), (cx + int(math.cos(a) * r_out), cy + int(math.sin(a) * r_out))], fill=col, width=max(1, int((2.6 if i % 9 == 0 else 1.1) * sc)))
        d.ellipse([(cx - int(138 * sc), cy - int(138 * sc)), (cx + int(138 * sc), cy + int(138 * sc))], outline=acc, width=1)
        pts = [(cx + int(math.cos(i * math.pi / 4.0) * ((96 if i % 2 == 0 else 20) * sc)), cy + int(math.sin(i * math.pi / 4.0) * ((96 if i % 2 == 0 else 20) * sc))) for i in range(8)]
        d.polygon(pts, fill=(250, 244, 228))
        d.ellipse([(cx - int(10 * sc), cy - int(10 * sc)), (cx + int(10 * sc), cy + int(10 * sc))], fill=bg, outline=acc, width=2)
    elif s == "PACK_IDUL_ADHA_SANTRI":
        # Ikko Tanaka 6-Tile Sacred Geometry Panel centered cleanly
        ts = int(170 * sc)
        gx0, gy0 = cx - int(ts * 1.5), cy - ts
        # Row 1: Cypress Dome, Terracotta Fan, Obsidian Rub el Hizb
        d.rectangle([(gx0, gy0), (gx0 + ts, gy0 + ts)], fill=(15, 49, 36))
        d.pieslice([(gx0, gy0 + ts // 2), (gx0 + ts, gy0 + int(ts * 1.5))], 180, 360, fill=(201, 164, 92))
        d.rectangle([(gx0 + ts, gy0), (gx0 + ts * 2, gy0 + ts)], fill=(181, 74, 40))
        d.pieslice([(gx0 + ts, gy0), (gx0 + ts * 3, gy0 + ts * 2)], 180, 270, fill=(243, 238, 226))
        d.rectangle([(gx0 + ts * 2, gy0), (gx0 + ts * 3, gy0 + ts)], fill=(20, 20, 22))
        rcx, rcy, rr = gx0 + int(ts * 2.5), gy0 + ts // 2, int(ts * 0.30)
        d.rectangle([(rcx - rr, rcy - rr), (rcx + rr, rcy + rr)], outline=(243, 238, 226), width=2)
        d.polygon([(rcx, rcy - int(rr * 1.38)), (rcx + int(rr * 1.38), rcy), (rcx, rcy + int(rr * 1.38)), (rcx - int(rr * 1.38), rcy)], outline=(201, 164, 92), width=2)
        d.ellipse([(rcx - int(rr * 0.55), rcy - int(rr * 0.55)), (rcx + int(rr * 0.55), rcy + int(rr * 0.55))], fill=(181, 74, 40))
        # Row 2: Gold Stripes, Cypress Hilal Crescent, Terracotta Inverted Arch
        d.rectangle([(gx0, gy0 + ts), (gx0 + ts, gy0 + ts * 2)], fill=(201, 164, 92))
        for sy in range(gy0 + ts, gy0 + ts * 2, max(12, int(24 * sc))):
            d.rectangle([(gx0, sy), (gx0 + ts, min(gy0 + ts * 2, sy + int(12 * sc)))], fill=(15, 49, 36))
        d.rectangle([(gx0 + ts, gy0 + ts), (gx0 + ts * 2, gy0 + ts * 2)], fill=(15, 49, 36))
        hcx, hcy = gx0 + int(ts * 1.5), gy0 + int(ts * 1.5)
        d.ellipse([(hcx - int(ts * 0.34), hcy - int(ts * 0.34)), (hcx + int(ts * 0.34), hcy + int(ts * 0.34))], fill=(243, 238, 226))
        d.ellipse([(hcx - int(ts * 0.22), hcy - int(ts * 0.42)), (hcx + int(ts * 0.42), hcy + int(ts * 0.22))], fill=(15, 49, 36))
        d.rectangle([(gx0 + ts * 2, gy0 + ts), (gx0 + ts * 3, gy0 + ts * 2)], fill=(181, 74, 40))
        d.pieslice([(gx0 + ts * 2, gy0 + ts // 2), (gx0 + ts * 3, gy0 + int(ts * 1.5))], 0, 180, fill=(20, 20, 22))
    elif s == "PACK_DEEPAVALI_DIWALI":
        for i in range(16):
            a = (i * 2.0 * math.pi) / 16.0
            col = (242, 183, 56) if i % 2 == 0 else (232, 74, 127)
            r_in, r_mid, r_out = 78 * sc, 165 * sc, 232 * sc
            pts = [
                (cx + int(math.cos(a) * r_in), cy + int(math.sin(a) * r_in)),
                (cx + int(math.cos(a + 0.14) * r_mid), cy + int(math.sin(a + 0.14) * r_mid)),
                (cx + int(math.cos(a) * r_out), cy + int(math.sin(a) * r_out)),
                (cx + int(math.cos(a - 0.14) * r_mid), cy + int(math.sin(a - 0.14) * r_mid)),
            ]
            d.polygon(pts, outline=col, width=max(2, int(2.4 * sc)))
        d.pieslice([(cx - int(74 * sc), cy - int(48 * sc)), (cx + int(74 * sc), cy + int(100 * sc))], 0, 180, fill=(242, 183, 56))
        d.polygon([(cx, cy - int(78 * sc)), (cx + int(30 * sc), cy + int(12 * sc)), (cx, cy + int(22 * sc)), (cx - int(30 * sc), cy + int(12 * sc))], fill=(250, 244, 228))
    elif s == "PACK_NYEPI_GALUNGAN":
        for i in range(8):
            a = (i * 2.0 * math.pi) / 8.0
            col = (17, 18, 20) if i % 2 == 0 else (201, 164, 92)
            d.polygon([(cx + int(math.cos(a) * 218 * sc), cy + int(math.sin(a) * 218 * sc)), (cx + int(math.cos(a + 0.28) * 90 * sc), cy + int(math.sin(a + 0.28) * 90 * sc)), (cx + int(math.cos(a - 0.28) * 90 * sc), cy + int(math.sin(a - 0.28) * 90 * sc))], fill=col)
        d.ellipse([(cx - int(94 * sc), cy - int(94 * sc)), (cx + int(94 * sc), cy + int(94 * sc))], fill=(17, 18, 20))
        d.ellipse([(cx - int(58 * sc), cy - int(58 * sc)), (cx + int(58 * sc), cy + int(58 * sc))], fill=(201, 164, 92))
        d.ellipse([(cx - int(24 * sc), cy - int(24 * sc)), (cx + int(24 * sc), cy + int(24 * sc))], fill=bg)
    elif s == "PACK_WAISAK_VESAK":
        d.ellipse([(cx - int(164 * sc), cy - int(174 * sc)), (cx + int(164 * sc), cy + int(154 * sc))], fill=(229, 198, 117))
        d.pieslice([(cx - int(116 * sc), cy - int(110 * sc)), (cx + int(116 * sc), cy + int(206 * sc))], 180, 360, fill=bg)
        d.rectangle([(cx - int(10 * sc), cy - int(166 * sc)), (cx + int(10 * sc), cy - int(100 * sc))], fill=bg)
    else:  # PACK_PASKAH_EASTER
        d.pieslice([(cx - int(142 * sc), cy - int(132 * sc)), (cx + int(142 * sc), cy + int(152 * sc))], 180, 360, outline=acc, width=3)
        d.line([(cx - int(142 * sc), cy + int(10 * sc)), (cx - int(142 * sc), cy + int(146 * sc))], fill=acc, width=3)
        d.line([(cx + int(142 * sc), cy + int(10 * sc)), (cx + int(142 * sc), cy + int(146 * sc))], fill=acc, width=3)
        d.ellipse([(cx - int(74 * sc), cy - int(54 * sc)), (cx + int(74 * sc), cy + int(94 * sc))], fill=(232, 199, 123))
        d.rectangle([(cx - int(11 * sc), cy - int(96 * sc)), (cx + int(11 * sc), cy + int(104 * sc))], fill=acc)
        d.rectangle([(cx - int(66 * sc), cy - int(42 * sc)), (cx + int(66 * sc), cy - int(20 * sc))], fill=acc)

    # Clean museum Instrument Serif title + subtitle + zero-clip footer!
    hf_reg = load_font(max(44, int(74 * sc)), serif=True, italic=False)
    hf_ita = load_font(max(44, int(74 * sc)), serif=True, italic=True)
    t_lines = wrap_lines(d, title, hf_reg, width - m * 2 - int(72 * sc), 2, tracking=-1.0)
    y_t = int(height * (0.61 if height > width else 0.62))
    for idx, ln in enumerate(t_lines):
        draw_centered_tracked(d, cx, y_t, ln, ink if idx == 0 else acc, hf_ita if idx == 1 else hf_reg, tracking=-0.8)
        y_t += int(78 * sc)

    d.line([(cx - int(110 * sc), y_t + int(14 * sc)), (cx + int(110 * sc), y_t + int(14 * sc))], fill=acc, width=2)
    y_s = y_t + int(34 * sc)
    sf = load_font(max(16, int(22 * sc)), bold=False)
    for ln in wrap_lines(d, subtitle, sf, width - m * 2 - int(96 * sc), 2):
        draw_centered_tracked(d, cx, y_s, ln, mut, sf, tracking=0.0)
        y_s += int(32 * sc)

    d.line([(m + int(24 * sc), height - m - int(68 * sc)), (width - m - int(24 * sc), height - m - int(68 * sc))], fill=acc, width=1)
    cta_t = _fit_cta(cta, 32)
    draw_tracked_text(d, (m + int(26 * sc), height - m - int(44 * sc)), cta_t, ink, load_font(max(13, int(15 * sc)), bold=True, mono=True), tracking=2.0)
    rt = "KAZEPLAY.VERCEL.APP"
    rw = measure_tracked(d, rt, load_font(max(13, int(14 * sc)), bold=True, mono=True), tracking=2.0)
    draw_tracked_text(d, (width - m - int(26 * sc) - rw, height - m - int(44 * sc)), rt, acc, load_font(max(13, int(14 * sc)), bold=True, mono=True), tracking=2.0)

    img = apply_subtle_grain(img, strength=5)
    img.save(out_path, format="PNG", compress_level=4)
    return out_path


def render_editorial_square(
    *,
    direction: str,
    title: str,
    subtitle: str,
    badge: str,
    cta: str,
    accent_rgb: Tuple[int, int, int],
    art_path: Optional[str],
    out_path: str,
) -> str:
    """
    Render 1080x1080 museum/agency-grade editorial artwork across 6 distinct art directions
    inspired by Kinfolk, Pentagram, A24, Apple, and Awwwards Minimal — using real studio fonts.
    """
    mode = (direction or "APPLE_MINIMAL").upper()

    # =========================================================================
    # 1. APPLE_MINIMAL — Kinfolk × Apple Gallery White (#FAF9F6), Monumental Serif+Italic, Uncropped 35mm Diptych
    # =========================================================================
    if mode == "APPLE_MINIMAL":
        bg = (250, 249, 246)
        ink = (14, 14, 15)
        mut = (110, 108, 104)
        rule = (224, 220, 212)
        img = Image.new("RGB", (1080, 1080), bg)
        d = ImageDraw.Draw(img)

        # Quiet gallery masthead
        draw_kaze_mark(d, 72, 60, 28, ink)
        draw_tracked_text(d, (114, 65), "KAZEPLAY", ink, load_font(17, bold=True, mono=True), tracking=4.5)
        tag_txt = (badge or "EDITORIAL EDITION 2027").upper()[:30]
        tw = measure_tracked(d, tag_txt, load_font(15, bold=False, mono=True), tracking=2.2)
        draw_tracked_text(d, (1008 - tw, 66), tag_txt, mut, load_font(15, bold=False, mono=True), tracking=2.2)
        d.line([(72, 112), (1008, 112)], fill=rule, width=1)

        # Colossal mixed Instrument Serif Regular + Italic display headline (tight editorial leading!)
        hf_reg = load_font(90, serif=True, italic=False)
        hf_ita = load_font(90, serif=True, italic=True)
        lines = wrap_lines(d, title, hf_reg, 930, 2, tracking=-1.5)
        y = 148
        for idx, ln in enumerate(lines):
            f_use = hf_ita if idx == 1 else hf_reg
            draw_tracked_text(d, (72, y), ln, ink, f_use, tracking=-1.2)
            y += 88

        # Quiet architectural subtitle (generous clearance below serif descenders!)
        sf = load_font(23, bold=False)
        y += 28
        for ln in wrap_lines(d, subtitle, sf, 780, 2):
            d.text((72, y), ln, fill=mut, font=sf)
            y += 33

        # Monumental sharp-cornered 35mm photographic gallery window (NO pills, NO shadows, NO clipart!)
        art_top = max(436, y + 28)
        art_h = 488
        art_w = 936
        if isinstance(art_path, (list, tuple)):
            photo = build_gallery_triptych(list(art_path), art_w, art_h, bg_rgb=bg, gap=18)
        else:
            photo = crop_cover(art_path or "", art_w, art_h)
        if photo is not None:
            img.paste(photo, (72, art_top))
        else:
            d.rectangle([(72, art_top), (1008, art_top + art_h)], fill=(235, 232, 226))

        # Razor-clean architectural monograph footer (no fat rounded ovals!)
        foot_y = 958
        d.line([(72, foot_y - 14), (1008, foot_y - 14)], fill=rule, width=1)
        draw_tracked_text(d, (72, foot_y + 10), "KAZEPLAY.VERCEL.APP", ink, load_font(17, bold=True, mono=True), tracking=2.0)
        d.text((72, foot_y + 38), "Edit langsung di browser & Canva .PPTX  ·  41+ Karya Seni", fill=mut, font=load_font(18, bold=False))

        cta_clean = _fit_cta(cta or "BUKA STUDIO", 22)
        cf = load_font(16, bold=True, mono=True)
        cw = measure_tracked(d, cta_clean, cf, tracking=2.2) + 46
        d.rectangle([(1008 - cw, foot_y + 8), (1008, foot_y + 58)], fill=ink)
        draw_tracked_text(d, (1008 - cw + 23, foot_y + 23), cta_clean, bg, cf, tracking=2.2)

        img = apply_subtle_grain(img, strength=5)

    # =========================================================================
    # 2. LINEAR_OBSIDIAN — Awwwards Dark Obsidian (#0B0B0C), Monumental Tall 35mm Photo + Architectural Index
    # =========================================================================
    elif mode == "LINEAR_OBSIDIAN":
        bg = (11, 11, 12)
        ink = (247, 245, 240)
        mut = (148, 146, 142)
        rule = (42, 42, 46)
        warm = (212, 184, 134)
        img = Image.new("RGB", (1080, 1080), bg)
        d = ImageDraw.Draw(img)

        # Outer architectural gallery border (1px precision)
        d.rectangle([(44, 44), (1036, 1036)], outline=rule, width=1)
        draw_kaze_mark(d, 78, 74, 28, ink)
        draw_tracked_text(d, (120, 79), "KAZEPLAY", ink, load_font(17, bold=True, mono=True), tracking=4.2)
        rt = "PRO PASS · 30 HARI"
        rw = measure_tracked(d, rt, load_font(15, bold=False, mono=True), tracking=2.2)
        draw_tracked_text(d, (1002 - rw, 80), rt, warm, load_font(15, bold=False, mono=True), tracking=2.2)
        d.line([(44, 128), (1036, 128)], fill=rule, width=1)

        # Left column: Giant Instrument Serif + Italic headline & calm copy
        draw_tracked_text(d, (78, 168), (badge or "ALL-ACCESS 30 HARI").upper()[:28], mut, load_font(15, bold=False, mono=True), tracking=2.4)
        hf_reg = load_font(86, serif=True, italic=False)
        hf_ita = load_font(86, serif=True, italic=True)
        lines = wrap_lines(d, title, hf_reg, 480, 3, tracking=-1.2)
        y = 208
        for idx, ln in enumerate(lines):
            draw_tracked_text(d, (78, y), ln, ink if idx != 1 else warm, hf_ita if idx == 1 else hf_reg, tracking=-1.0)
            y += 84

        y = max(y + 18, 468)
        sf = load_font(22, bold=False)
        for ln in wrap_lines(d, subtitle, sf, 470, 3):
            d.text((78, y), ln, fill=mut, font=sf)
            y += 32

        # Right column: ONE monumental uncropped tall 35mm architectural photograph (NEVER blurry tiny 2x2!)
        hero_src = _pick_first_valid_path(art_path)
        photo = crop_cover(hero_src or "", 416, 486)
        if photo is not None:
            img.paste(photo, (586, 158))
        else:
            d.rectangle([(586, 158), (1002, 644)], fill=(24, 24, 28))

        # Architectural 3-column 1px-divided spec ledger
        bar_y = 678
        d.line([(44, bar_y), (1036, bar_y)], fill=rule, width=1)
        d.line([(44, bar_y + 150), (1036, bar_y + 150)], fill=rule, width=1)
        specs = [
            ("01", "41+ Karya Seni", "21 Event ID, Menu, CV"),
            ("02", "4 Website Live", "Edit & deploy gratis Rp 0"),
            ("03", "9 Pro Tools", "QR Menu, Cert, Undangan /u"),
        ]
        col_w = (1036 - 44) // 3
        for idx, (num, head, desc) in enumerate(specs):
            cx1 = 44 + idx * col_w
            if idx > 0:
                d.line([(cx1, bar_y), (cx1, bar_y + 150)], fill=rule, width=1)
            draw_tracked_text(d, (cx1 + 32, bar_y + 24), num, warm, load_font(15, bold=True, mono=True), tracking=2.0)
            d.text((cx1 + 32, bar_y + 54), head, fill=ink, font=load_font(23, bold=True))
            d.text((cx1 + 32, bar_y + 92), desc, fill=mut, font=load_font(17, bold=False))

        # Bottom quiet monograph pricing & CTA bar
        draw_tracked_text(d, (78, 862), "RP 49.000", ink, load_font(56, serif=True, italic=False), tracking=-0.5)
        draw_tracked_text(d, (292, 876), "/ 30 hari", warm, load_font(38, serif=True, italic=True), tracking=0.0)
        d.text((78, 934), "Akses penuh lintas HP & Laptop  ·  Tanpa perpanjangan otomatis", fill=mut, font=load_font(17, bold=False))

        cta_t = _fit_cta(cta or "AKTIFKAN PRO PASS", 22)
        cf = load_font(16, bold=True, mono=True)
        cw = measure_tracked(d, cta_t, cf, tracking=2.2) + 52
        d.rectangle([(1002 - cw, 870), (1002, 928)], fill=ink)
        draw_tracked_text(d, (1002 - cw + 26, 889), cta_t, bg, cf, tracking=2.2)
        draw_tracked_text(d, (1002 - cw, 944), "KAZEPLAY.VERCEL.APP", mut, load_font(15, bold=False, mono=True), tracking=2.4)

        img = apply_subtle_grain(img, strength=7)

    # =========================================================================
    # 3. A24_CINEMA — True Theatrical 35mm Film Poster (Full-Bleed, Zero Box, Colossal Lower Serif)
    # =========================================================================
    elif mode == "A24_CINEMA":
        hero_src = _pick_first_valid_path(art_path)
        photo = crop_cover(hero_src or "", 1080, 1080)
        if photo is None:
            photo = Image.new("RGB", (1080, 1080), (14, 14, 16))
        base = photo.convert("RGBA")
        scrim = Image.new("RGBA", (1080, 1080), (0, 0, 0, 0))
        sd = ImageDraw.Draw(scrim)
        for row in range(260):
            sd.line([(0, row), (1080, row)], fill=(8, 8, 10, int(155 * (1 - row / 260.0))))
        for row in range(600):
            alpha = int(236 * ((row / 600.0) ** 1.45))
            sd.line([(0, 480 + row), (1080, 480 + row)], fill=(8, 8, 10, alpha))
        img = Image.alpha_composite(base, scrim).convert("RGB")
        d = ImageDraw.Draw(img)

        # Authentic A24 wide-tracked top cinema billing
        draw_kaze_mark(d, 72, 58, 28, (250, 248, 244))
        bill = (badge or "A KAZEPLAY EDITION").upper()[:36]
        bw = measure_tracked(d, bill, load_font(15, bold=False, mono=True), tracking=3.4)
        draw_tracked_text(d, (1008 - bw, 64), bill, (236, 232, 224), load_font(15, bold=False, mono=True), tracking=3.4)

        # Colossal theatrical serif title floating cleanly in the lower third
        hf_reg = load_font(104, serif=True, italic=False)
        hf_ita = load_font(104, serif=True, italic=True)
        lines = wrap_lines(d, title, hf_reg, 930, 2, tracking=-1.5)
        y = 602 if len(lines) == 2 else 686
        for idx, ln in enumerate(lines):
            draw_tracked_text(d, (72, y), ln, (252, 250, 246), hf_ita if idx == 1 else hf_reg, tracking=-1.2)
            y += 96

        d.line([(72, y + 18), (1008, y + 18)], fill=(250, 248, 244), width=1)
        y += 40

        for ln in wrap_lines(d, subtitle, load_font(22, bold=False), 600, 2):
            d.text((72, y), ln, fill=(216, 212, 206), font=load_font(22, bold=False))
            y += 32

        cta_t = _fit_cta(cta or "BUKA STUDIO", 22)
        cf = load_font(15, bold=True, mono=True)
        cw = measure_tracked(d, cta_t, cf, tracking=2.4) + 46
        d.rectangle([(1008 - cw, 858), (1008, 908)], outline=(250, 248, 244), width=1)
        draw_tracked_text(d, (1008 - cw + 23, 874), cta_t, (250, 248, 244), cf, tracking=2.4)

        # Theatrical micro-credits bottom strip
        d.line([(72, 962), (1008, 962)], fill=(90, 88, 86), width=1)
        draw_tracked_text(d, (72, 982), "KAZEPLAY  ·  35MM EDITORIAL ARCHIVE", (184, 180, 174), load_font(14, bold=False, mono=True), tracking=2.4)
        rt = "KAZEPLAY.VERCEL.APP"
        rw = measure_tracked(d, rt, load_font(14, bold=True, mono=True), tracking=2.4)
        draw_tracked_text(d, (1008 - rw, 982), rt, (246, 244, 240), load_font(14, bold=True, mono=True), tracking=2.4)

        img = apply_subtle_grain(img, strength=10)

    # =========================================================================
    # 4. KINFOLK_PAPER — Directly Modeled on Kinfolk Issue 62 (Linen #F5F1E8, Serene Margins, Monumental Photo)
    # =========================================================================
    elif mode == "KINFOLK_PAPER":
        paper = (245, 241, 232)
        ink = (25, 34, 28)
        mut = (108, 105, 96)
        bronze = (154, 118, 64)
        rule = (218, 211, 196)
        img = Image.new("RGB", (1080, 1080), paper)
        d = ImageDraw.Draw(img)

        # Wide-tracked quiet Kinfolk masthead centered at top
        draw_centered_tracked(d, 540, 56, "K A Z E P L A Y", ink, load_font(22, serif=True, italic=False), tracking=12.0)
        draw_centered_tracked(d, 540, 96, (badge or "ARCHIVAL EDITION").upper()[:36], bronze, load_font(14, bold=False, mono=True), tracking=3.2)

        # Monumental uncropped 35mm editorial photo inset cleanly with generous archival margins (0px print corners!)
        hero_src = _pick_first_valid_path(art_path)
        photo = crop_cover(hero_src or "", 840, 492)
        if photo is not None:
            img.paste(photo, (120, 140))
        else:
            d.rectangle([(120, 140), (960, 632)], fill=(230, 224, 210))

        # Refined centered Instrument Serif title below photo
        hf_reg = load_font(78, serif=True, italic=False)
        hf_ita = load_font(78, serif=True, italic=True)
        lines = wrap_lines(d, title, hf_reg, 840, 2, tracking=-1.0)
        y = 664
        for idx, ln in enumerate(lines):
            draw_centered_tracked(d, 540, y, ln, ink, hf_ita if idx == 1 else hf_reg, tracking=-0.8)
            y += 82

        d.line([(496, y + 26), (584, y + 26)], fill=bronze, width=1)
        y += 46
        sf = load_font(21, bold=False)
        for ln in wrap_lines(d, subtitle, sf, 720, 2):
            draw_centered_tracked(d, 540, y, ln, mut, sf, tracking=0.0)
            y += 30

        # Quiet gallery monograph link footer (zero bulky black button!)
        d.line([(120, 964), (960, 964)], fill=rule, width=1)
        ft = f"{_fit_cta(cta or 'EDIT DI STUDIO', 24)}   |   KAZEPLAY.VERCEL.APP"
        draw_centered_tracked(d, 540, 986, ft, ink, load_font(15, bold=True, mono=True), tracking=2.6)

        img = apply_subtle_grain(img, strength=7)

    # =========================================================================
    # 5. TOKYO_CAFE — Pentagram × Specialty Roaster Paper Menu Spread
    # =========================================================================
    elif mode == "TOKYO_CAFE":
        cream = (246, 241, 232)
        espresso = (28, 22, 18)
        mut = (114, 98, 86)
        terra = (182, 72, 38)
        rule = (218, 208, 192)
        img = Image.new("RGB", (1080, 1080), cream)
        d = ImageDraw.Draw(img)

        draw_kaze_mark(d, 72, 66, 26, espresso)
        draw_tracked_text(d, (112, 71), (badge or "SLOW BAR · MENU SYSTEM").upper()[:26], terra, load_font(15, bold=True, mono=True), tracking=2.6)

        # Left oversized Instrument Serif + Italic title
        hf_reg = load_font(76, serif=True, italic=False)
        hf_ita = load_font(76, serif=True, italic=True)
        lines = wrap_lines(d, title, hf_reg, 460, 3, tracking=-1.0)
        y = 132
        for idx, ln in enumerate(lines):
            draw_tracked_text(d, (72, y), ln, espresso, hf_ita if idx == 1 else hf_reg, tracking=-0.8)
            y += 74

        y += 16
        for ln in wrap_lines(d, subtitle, load_font(21, bold=False), 440, 3):
            d.text((72, y), ln, fill=mut, font=load_font(21, bold=False))
            y += 30

        # Right dramatic square 35mm specialty coffee / matcha photo (sharp 0px print edge!)
        hero_src = _pick_first_valid_path(art_path)
        photo = crop_cover(hero_src or "", 430, 430)
        if photo is not None:
            img.paste(photo, (578, 66))

        # Authentic architectural menu ledger with hairline rules
        d.line([(72, 536), (1008, 536)], fill=espresso, width=2)
        draw_tracked_text(d, (72, 554), "SIGNATURE MENU  /  EDITABLE PRICELIST", terra, load_font(15, bold=True, mono=True), tracking=2.4)
        rows = [
            ("Es Kopi Susu Gula Aren", "House blend espresso, oat / fresh milk & aren", "18K"),
            ("Ceremonial Uji Matcha", "First-harvest Uji matcha hand-whisked to order", "26K"),
            ("Warm Butter Croissant", "French cultured butter laminated & baked daily", "24K"),
            ("Morning Pairing Set", "Signature coffee + warm pastry untuk dine-in & WA", "38K"),
        ]
        ry = 602
        for m_name, m_desc, m_pr in rows:
            d.text((72, ry), m_name, fill=espresso, font=load_font(24, bold=True))
            d.text((72, ry + 30), m_desc, fill=mut, font=load_font(17, bold=False))
            pw = measure_tracked(d, m_pr, load_font(24, bold=True, mono=True), tracking=1.0)
            draw_tracked_text(d, (1008 - pw, ry + 6), m_pr, terra, load_font(24, bold=True, mono=True), tracking=1.0)
            d.line([(72, ry + 64), (1008, ry + 64)], fill=rule, width=1)
            ry += 78

        # Quiet espresso footer bar
        d.rectangle([(72, 938), (560, 996)], fill=espresso)
        cta_t = _fit_cta(cta or "EDIT MENU INI DI BROWSER", 26)
        draw_centered_tracked(d, 316, 958, cta_t, cream, load_font(16, bold=True, mono=True), tracking=2.2)

        draw_tracked_text(d, (604, 946), "KAZEPLAY.VERCEL.APP", espresso, load_font(17, bold=True, mono=True), tracking=2.0)
        d.text((604, 974), "Siap cetak A4 & IG Feed — tanpa Canva Pro", fill=mut, font=load_font(17, bold=False))
        img = apply_subtle_grain(img, strength=7)

    # =========================================================================
    # 6. VCT_BRUTALIST — Pentagram H.E.R.E. × Swiss Editorial Grid (Syne ExtraBold + Vermilion Accent + 800T Photo)
    # =========================================================================
    else:
        carbon = (12, 12, 14)
        ink = (248, 248, 246)
        mut = (154, 154, 160)
        vermilion = (217, 45, 32)
        rule = (44, 44, 50)
        img = Image.new("RGB", (1080, 1080), carbon)
        d = ImageDraw.Draw(img)

        # Pentagram-style sharp vertical vermilion editorial spine on far left (0px corners!)
        d.rectangle([(0, 0), (54, 1080)], fill=vermilion)
        # Subtle vertical stacked issue mark inside spine
        for li, ch in enumerate("KAZE"):
            draw_centered_tracked(d, 27, 68 + li * 42, ch, ink, load_font(24, bold=True, display=True))
        draw_centered_tracked(d, 27, 960, "27", ink, load_font(18, bold=True, mono=True))

        # Top broadcast masthead
        draw_kaze_mark(d, 96, 62, 28, ink)
        draw_tracked_text(d, (138, 67), "KAZEPLAY  //  BROADCAST SYSTEM", mut, load_font(15, bold=True, mono=True), tracking=2.6)
        d.line([(96, 114), (1012, 114)], fill=rule, width=1)

        # Monumental wide uncropped Leica 800T photograph across upper-middle canvas!
        hero_src = _pick_first_valid_path(art_path)
        photo = crop_cover(hero_src or "", 916, 408)
        if photo is not None:
            img.paste(photo, (96, 138))
        else:
            d.rectangle([(96, 138), (1012, 546)], fill=(24, 24, 28))

        # Sharp brutalist vermilion category tag (0px)
        tag_t = (badge or "MATCHDAY EDITION").upper()[:28]
        tf = load_font(15, bold=True, mono=True)
        tw = measure_tracked(d, tag_t, tf, tracking=2.4) + 32
        d.rectangle([(96, 576), (96 + tw, 612)], fill=vermilion)
        draw_tracked_text(d, (112, 586), tag_t, ink, tf, tracking=2.4)

        # Colossal Syne-ExtraBold tight-tracked display headline
        hf = load_font(56, bold=True, display=True)
        lines = wrap_lines(d, title.upper(), hf, 910, 2, tracking=-1.8)
        y = 634
        for ln in lines:
            draw_tracked_text(d, (96, y), ln, ink, hf, tracking=-1.8)
            y += 66

        y += 10
        for ln in wrap_lines(d, subtitle, load_font(21, bold=False), 860, 2):
            d.text((96, y), ln, fill=mut, font=load_font(21, bold=False))
            y += 30

        # Swiss razor-thin 3-column metadata strip
        grid_y = 856
        d.line([(96, grid_y), (1012, grid_y)], fill=rule, width=1)
        d.line([(96, grid_y + 92), (1012, grid_y + 92)], fill=rule, width=1)
        cols = [("01 / FORMAT", "IG · STORY · PPTX"), ("02 / STUDIO", "EDIT DI BROWSER"), ("03 / AKSES", "KAZEPLAY.VERCEL.APP")]
        cw = (1012 - 96) // 3
        for idx, (k, v) in enumerate(cols):
            cx1 = 96 + idx * cw
            if idx > 0:
                d.line([(cx1, grid_y), (cx1, grid_y + 92)], fill=rule, width=1)
            draw_tracked_text(d, (cx1 + 18, grid_y + 18), k, vermilion if idx == 0 else mut, load_font(13, bold=True, mono=True), tracking=2.0)
            d.text((cx1 + 18, grid_y + 46), v, fill=ink, font=load_font(20, bold=True))

        # Quiet brutalist footer
        cta_t = (cta or "BUKA KAZEPLAY.VERCEL.APP").upper()[:36]
        draw_tracked_text(d, (96, 982), cta_t, ink, load_font(17, bold=True, mono=True), tracking=2.8)
        rt = "ANTI-AI  ·  35MM ARCHIVE"
        rw = measure_tracked(d, rt, load_font(14, bold=False, mono=True), tracking=2.2)
        draw_tracked_text(d, (1012 - rw, 984), rt, mut, load_font(14, bold=False, mono=True), tracking=2.2)

        img = apply_subtle_grain(img, strength=8)

    ext = os.path.splitext(out_path)[1].lower()
    if ext in (".jpg", ".jpeg"):
        img.save(out_path, format="JPEG", quality=93, optimize=True)
    else:
        img.save(out_path, format="PNG", compress_level=4)
    return out_path


def render_editorial_vertical(
    *,
    title: str,
    subtitle: str,
    badge: str,
    cta: str,
    art_path: Optional[str],
    out_path: str,
) -> str:
    """Render full-bleed A24 / Kinfolk 1080x1920 vertical poster with real studio serif typography."""
    hero_src = _pick_first_valid_path(art_path)
    photo = crop_cover(hero_src or "", 1080, 1920)
    if photo is None:
        photo = Image.new("RGB", (1080, 1920), (10, 10, 12))
    base = photo.convert("RGBA")
    scrim = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for row in range(440):
        sd.line([(0, row), (1080, row)], fill=(8, 8, 10, int(175 * (1 - row / 440.0))))
    for row in range(1060):
        alpha = int(242 * ((row / 1060.0) ** 1.3))
        sd.line([(0, 860 + row), (1080, 860 + row)], fill=(8, 8, 10, alpha))
    img = Image.alpha_composite(base, scrim).convert("RGB")
    d = ImageDraw.Draw(img)

    # Top TikTok/Reels safe zone header (y >= 240)
    draw_kaze_mark(d, 76, 250, 34, (250, 248, 244))
    draw_tracked_text(d, (124, 257), "KAZEPLAY", (236, 232, 224), load_font(19, bold=True, mono=True), tracking=4.5)

    # Lower-middle editorial serif inside safe zone
    draw_tracked_text(d, (76, 940), (badge or "EDITORIAL DROP").upper()[:34], (212, 184, 134), load_font(18, bold=True, mono=True), tracking=3.0)
    hf_reg = load_font(104, serif=True, italic=False)
    hf_ita = load_font(104, serif=True, italic=True)
    lines = wrap_lines(d, title, hf_reg, 880, 3, tracking=-1.2)
    y = 988
    for idx, ln in enumerate(lines):
        draw_tracked_text(d, (76, y), ln, (252, 250, 246), hf_ita if idx == 1 else hf_reg, tracking=-1.0)
        y += 96

    d.line([(76, y + 18), (940, y + 18)], fill=(250, 248, 244), width=1)
    y += 44
    for ln in wrap_lines(d, subtitle, load_font(27, bold=False), 840, 3):
        d.text((76, y), ln, fill=(216, 212, 206), font=load_font(27, bold=False))
        y += 39

    cta_y = min(max(y + 42, 1400), 1470)
    cta_t = _fit_cta(cta or "KAZEPLAY.VERCEL.APP", 26)
    d.rectangle([(76, cta_y), (940, cta_y + 78)], fill=(250, 248, 244))
    draw_centered_tracked(d, 508, cta_y + 27, cta_t, (12, 12, 14), load_font(21, bold=True, mono=True), tracking=3.0)

    draw_tracked_text(d, (76, cta_y + 104), "EDIT DI BROWSER & CANVA .PPTX  ·  KAZEPLAY.VERCEL.APP", (184, 180, 174), load_font(16, bold=False, mono=True), tracking=2.2)
    img = apply_subtle_grain(img, strength=9)
    img.save(out_path, format="PNG", compress_level=4)
    return out_path
