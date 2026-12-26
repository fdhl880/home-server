"""
KAZEPLAY Vertical 9:16 Commercial Motion Films 06 & 07 (`core/video_reels_extra.py`).
Uses EXCLUSIVELY the newest KazePlay Museum Fine-Art Catalog Posters (`core/film_posters/*.webp`):
  - PACK_NEWYEAR_2027.webp (Vogue Nocturne Celestial Eclipse 2027)
  - PACK_UMKM_CAFE.webp (Kedai Kopi Senju Roastery Menu System)
  - PACK_RAMADHAN_2027.webp (Sacred Mihrab Ramadhan 1448H)
  - PACK_SULTAN_ALL_ACCESS.webp (KazePlay Pro Pass Master Key)
  - PACK_AGENCY_WHITELABEL.webp (Isometric 3-Layer White-Label Studio)
Zero legacy photo posters, zero Unicode icon tofu boxes (100% vector icons),
and full compatibility with both 9:16 (1080x1920) and 16:9 (1920x1080) canvases.
"""
from __future__ import annotations

import math
import os
from typing import Any, Dict, Optional, Tuple

from PIL import Image, ImageDraw

from core.config import BASE_DIR
from core.editorial_renderer import load_font
from core.video_films_hd import (
    _clamp01,
    _ease_in_out_cubic,
    _ease_out_back,
    _ease_out_cubic,
    _ease_out_expo,
    _lerp,
)

FILM_POSTERS_DIR = os.path.join(BASE_DIR, "core", "film_posters")
CATALOG_FALLBACK_DIR = os.path.join(BASE_DIR, "web", "assets", "catalog")

# Canonical KAZEPLAY Luxury Editorial Palette
IVORY = (250, 249, 246)
SURFACE = (255, 255, 255)
INK = (14, 14, 16)
OBSIDIAN = (11, 11, 13)
CARD_DARK = (21, 21, 25)
BRONZE = (154, 118, 64)
GOLD = (212, 184, 134)
GOLD_BRIGHT = (232, 206, 152)
MUT = (110, 108, 104)
MUT_DARK = (164, 162, 156)
LINE = (226, 222, 214)
LINE_DARK = (46, 46, 54)
RED_BAD = (214, 54, 46)
GREEN_OK = (28, 148, 96)

_MUSEUM_POSTER_CACHE: Dict[Tuple[str, int, int, int], Image.Image] = {}
_TACKY_BEFORE_CACHE: Dict[Tuple[int, int], Image.Image] = {}


def _load_museum_poster_rgba(sku: str, w: int, h: int, radius: int = 24) -> Optional[Image.Image]:
    """Load clean watermark-free NEW museum fine-art poster from core/film_posters (aspect-fit/cover)."""
    ck = (sku, w, h, radius)
    if ck in _MUSEUM_POSTER_CACHE:
        return _MUSEUM_POSTER_CACHE[ck]
    cand = os.path.join(FILM_POSTERS_DIR, f"{sku}.webp")
    if not os.path.exists(cand):
        cand = os.path.join(CATALOG_FALLBACK_DIR, f"{sku}.webp")
    if not os.path.exists(cand):
        return None
    src = Image.open(cand).convert("RGBA")
    ir, cr = src.width / float(max(1, src.height)), w / float(max(1, h))
    if ir > cr:
        nw = int(src.height * cr)
        left = (src.width - nw) // 2
        src = src.crop((left, 0, left + nw, src.height))
    else:
        nh = int(src.width / cr)
        top = (src.height - nh) // 2
        src = src.crop((0, top, src.width, top + nh))
    resized = src.resize((max(4, w), max(4, h)), Image.Resampling.LANCZOS)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([(0, 0), (w - 1, h - 1)], radius=radius, fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(resized, (0, 0), mask)
    _MUSEUM_POSTER_CACHE[ck] = out
    return out


def _draw_center_text(dr: ImageDraw.ImageDraw, cx: int, y: int, text: str, font, fill):
    tw = dr.textlength(text, font=font)
    dr.text((int(cx - tw / 2), int(y)), text, fill=fill, font=font)


def _draw_check_vec(dr: ImageDraw.ImageDraw, cx: int, cy: int, size: int, fill, width: int = 4):
    s = size * 0.5
    dr.line(
        [(int(cx - s * 0.62), int(cy + s * 0.04)), (int(cx - s * 0.14), int(cy + s * 0.54)), (int(cx + s * 0.72), int(cy - s * 0.48))],
        fill=fill,
        width=max(2, width),
        joint="curve",
    )


def _draw_diamond_vec(dr: ImageDraw.ImageDraw, cx: int, cy: int, r: int, fill):
    dr.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=fill)


def _draw_arrow_right_vec(dr: ImageDraw.ImageDraw, cx: int, cy: int, size: int, fill, width: int = 4):
    s = size * 0.5
    dr.line([(int(cx - s * 0.75), cy), (int(cx + s * 0.70), cy)], fill=fill, width=max(2, width))
    dr.line(
        [(int(cx + s * 0.12), int(cy - s * 0.56)), (int(cx + s * 0.74), cy), (int(cx + s * 0.12), int(cy + s * 0.56))],
        fill=fill,
        width=max(2, width),
        joint="curve",
    )


def _draw_arrow_down_vec(dr: ImageDraw.ImageDraw, cx: int, cy: int, size: int, fill, width: int = 5):
    s = size * 0.5
    dr.line([(cx, int(cy - s * 0.75)), (cx, int(cy + s * 0.70))], fill=fill, width=max(2, width))
    dr.line(
        [(int(cx - s * 0.56), int(cy + s * 0.12)), (cx, int(cy + s * 0.74)), (int(cx + s * 0.56), int(cy + s * 0.12))],
        fill=fill,
        width=max(2, width),
        joint="curve",
    )


def _draw_x_vec(dr: ImageDraw.ImageDraw, cx: int, cy: int, r: int, fill, width: int = 4):
    dr.line([(cx - r, cy - r), (cx + r, cy + r)], fill=fill, width=max(2, width))
    dr.line([(cx + r, cy - r), (cx - r, cy + r)], fill=fill, width=max(2, width))


def _draw_lr_vec(dr: ImageDraw.ImageDraw, cx: int, cy: int, r: int, fill, width: int = 4):
    dr.line([(cx - r, cy), (cx + r, cy)], fill=fill, width=max(2, width))
    dr.line([(cx - r + 7, cy - 7), (cx - r, cy), (cx - r + 7, cy + 7)], fill=fill, width=max(2, width), joint="curve")
    dr.line([(cx + r - 7, cy - 7), (cx + r, cy), (cx + r - 7, cy + 7)], fill=fill, width=max(2, width), joint="curve")


def _draw_top_brand_header(base: Image.Image, W: int, dark: bool = False, tag: str = "TAHUN BARU 2027"):
    from core.video_factory import _draw_kaze_modern_emblem_rgba

    dr = ImageDraw.Draw(base)
    y0, ph = 122, 58
    f_b = load_font(20, bold=True, mono=True)
    bg = (22, 22, 26, 235) if dark else (255, 255, 255, 235)
    bd = (*GOLD, 165) if dark else (*LINE, 255)
    fg = (*IVORY, 255) if dark else (*INK, 255)
    acc = (*GOLD, 255) if dark else (*BRONZE, 255)

    lw = 248
    dr.rounded_rectangle([(64, y0), (64 + lw, y0 + ph)], radius=16, fill=bg, outline=bd, width=2)
    emb = _draw_kaze_modern_emblem_rgba(38, INK if not dark else IVORY, IVORY if not dark else INK, GOLD)
    base.paste(emb, (64 + 14, y0 + (ph - emb.height) // 2), emb)
    dr = ImageDraw.Draw(base)
    dr.text((64 + 66, y0 + 17), "KAZEPLAY", fill=fg, font=f_b)

    rw = int(dr.textlength(tag, font=f_b)) + 44
    dr.rounded_rectangle([(W - 64 - rw, y0), (W - 64, y0 + ph)], radius=16, fill=bg, outline=bd, width=2)
    dr.text((W - 64 - rw + 22, y0 + 17), tag, fill=acc, font=f_b)


def _draw_shadow_rect(base: Image.Image, box: Tuple[int, int, int, int], radius: int, alpha: int = 58, blur: float = 24.0, dy: int = 14):
    from core.video_factory import _fast_blur

    W, H = base.size
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x0, y0, x1, y1 = box
    ImageDraw.Draw(sh).rounded_rectangle([(x0, y0 + dy), (x1, y1 + dy)], radius=radius, fill=(10, 10, 14, alpha))
    sh = _fast_blur(sh, blur)
    base.alpha_composite(sh)


def _get_tacky_before_poster(w: int, h: int) -> Image.Image:
    ck = (w, h)
    if ck in _TACKY_BEFORE_CACHE:
        return _TACKY_BEFORE_CACHE[ck]
    im = Image.new("RGBA", (w, h), (24, 18, 62, 255))
    dr = ImageDraw.Draw(im)
    for i in range(18):
        ang = (i / 18.0) * math.pi * 2
        dr.polygon(
            [
                (w // 2, h // 2),
                (int(w // 2 + math.cos(ang) * w), int(h // 2 + math.sin(ang) * h)),
                (int(w // 2 + math.cos(ang + 0.14) * w), int(h // 2 + math.sin(ang + 0.14) * h)),
            ],
            fill=(52, 24, 96, 255) if i % 2 == 0 else (34, 22, 74, 255),
        )
    dr.rectangle([(24, 24), (w - 24, h - 24)], outline=(255, 226, 40, 255), width=8)
    dr.ellipse([(w - 220, 46), (w - 34, 232)], fill=(235, 38, 42, 255), outline=(255, 232, 46, 255), width=6)
    _draw_center_text(dr, w - 127, 94, "DISKON", load_font(28, bold=True), (255, 245, 70, 255))
    _draw_center_text(dr, w - 127, 130, "BESAR!!", load_font(32, bold=True), (255, 255, 255, 255))

    dr.rounded_rectangle([(44, 108), (w - 234, 184)], radius=12, fill=(0, 214, 255, 255))
    dr.text((64, 129), "PROMO MURAH MERIAH", fill=(20, 14, 52, 255), font=load_font(24, bold=True))

    _draw_center_text(dr, w // 2, 244, "SELAMAT", load_font(68, bold=True), (255, 236, 48, 255))
    _draw_center_text(dr, w // 2, 322, "TAHUN BARU", load_font(66, bold=True), (255, 78, 162, 255))
    _draw_center_text(dr, w // 2, 404, "2027!!!", load_font(86, bold=True), (64, 255, 198, 255))

    dr.rectangle([(52, h - 248), (w - 52, h - 56)], fill=(255, 235, 59, 255), outline=(229, 57, 53, 255), width=6)
    _draw_center_text(dr, w // 2, h - 220, "BELI SEKARANG JUGA!!!", load_font(32, bold=True), (198, 22, 22, 255))
    _draw_center_text(dr, w // 2, h - 164, "HUBUNGI WA: 0812-XXXX-XXXX", load_font(25, bold=True), (24, 24, 24, 255))
    _draw_center_text(dr, w // 2, h - 118, "JANGAN SAMPAI KEHABISAN YA KAK!", load_font(21, bold=True), (48, 48, 48, 255))

    stamp = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stamp)
    sd.rounded_rectangle([(74, h // 2 - 54), (w - 74, h // 2 + 54)], radius=18, fill=(214, 42, 38, 234), outline=(255, 255, 255, 245), width=5)
    _draw_x_vec(sd, 128, h // 2, 15, (255, 255, 255, 255), width=6)
    sd.text((164, h // 2 - 22), "TEMPLATE PASARAN", fill=(255, 255, 255, 255), font=load_font(38, bold=True, mono=True))
    stamp = stamp.rotate(10, resample=Image.Resampling.BICUBIC)
    im.alpha_composite(stamp)

    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([(0, 0), (w - 1, h - 1)], radius=30, fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    _TACKY_BEFORE_CACHE[ck] = out
    return out


def _compose_vertical_on_canvas(vert_rgb: Image.Image, W: int, H: int, dark_wings: bool = False) -> Image.Image:
    """Adapt native 1080x1920 studio frame seamlessly to either 9:16 or 16:9 widescreen."""
    if W == vert_rgb.width and H == vert_rgb.height:
        return vert_rgb
    if H >= W:
        return vert_rgb.resize((W, H), Image.Resampling.LANCZOS)
    # 16:9 widescreen luxury presentation: crisp 9:16 centerpiece flanked by editorial studio wings
    bg = OBSIDIAN if dark_wings else IVORY
    out = Image.new("RGB", (W, H), bg)
    nh = H - 48
    nw = int(nh * (1080.0 / 1920.0))
    scaled = vert_rgb.resize((nw, nh), Image.Resampling.LANCZOS)
    x0 = (W - nw) // 2
    out.paste(scaled, (x0, 24))
    dr = ImageDraw.Draw(out)
    bd = GOLD if dark_wings else LINE
    dr.rectangle([(x0 - 2, 22), (x0 + nw + 1, 24 + nh + 1)], outline=bd, width=2)
    fg = IVORY if dark_wings else INK
    acc = GOLD if dark_wings else BRONZE
    dr.text((74, H // 2 - 64), "KAZEPLAY", fill=fg, font=load_font(42, bold=True, mono=True))
    dr.text((74, H // 2 - 6), "42+ Karya Seni Museum", fill=acc, font=load_font(30, serif=True, italic=True))
    dr.text((74, H // 2 + 40), "21 Event Indonesia", fill=MUT_DARK if dark_wings else MUT, font=load_font(22, bold=True, mono=True))
    rx = x0 + nw + 68
    dr.text((rx, H // 2 - 44), "KAZEPLAY.VERCEL.APP", fill=acc, font=load_font(24, bold=True, mono=True))
    dr.text((rx, H // 2 + 4), "Starter Gratis Rp 0", fill=fg, font=load_font(30, serif=True, italic=True))
    dr.text((rx, H // 2 + 48), "Pro Pass Rp 49.000 / 30 Hari", fill=MUT_DARK if dark_wings else MUT, font=load_font(21, bold=False))
    return out


def render_newyear_before_after_frame(
    fi: int,
    total_frames: int,
    W: int,
    H: int,
    *,
    clean_brand: str = "KAZEPLAY",
    clean_title: str = "",
    clean_cta: str = "KAZEPLAY.VERCEL.APP",
) -> Image.Image:
    """
    FILM 06/07 (15.0s): Tahun Baru 2027 Before–After Laser Wipe + Titanium iPhone Browser Studio + Pro Pass Rack-Focus.
    Showcases ONLY the newest Museum Fine-Art Posters (PACK_NEWYEAR_2027, PACK_UMKM_CAFE, PACK_SULTAN_ALL_ACCESS)!
    """
    from core.video_factory import (
        _draw_gloved_hand_rgba,
        _draw_kaze_modern_emblem_rgba,
        _fast_blur,
        _get_radial_aura_rgba,
        _paste_rgba_scaled_alpha,
    )

    VW, VH = 1080, 1920
    L = (fi / float(max(1, total_frames))) * 15.0
    cx, cy = VW // 2, VH // 2
    base = Image.new("RGBA", (VW, VH), (*IVORY, 255))
    dark_wings = 11.00 <= L < 12.55

    # ACT 1 (0.00 - 2.15s): Kinetic Word-by-Word Elastic Hook
    if L < 2.15:
        wash_a = 0.34 * (1.0 - _ease_in_out_cubic(max(0.0, (L - 0.70) / 0.85)))
        aura = _get_radial_aura_rgba(VW, VH, "f6_s1_aura", (196, 158, 96, 98), (226, 206, 170, 48), 0.88, -0.05, 0.04)
        _paste_rgba_scaled_alpha(base, aura, max(0.05, wash_a / 0.34))
        _draw_top_brand_header(base, VW, dark=False, tag="TAHUN BARU 2027")

        f_bold = load_font(86, bold=True)
        f_ser = load_font(104, serif=True, italic=True)
        lines = [
            [("Produk", f_bold, False), ("bintang 5,", f_bold, False)],
            [("poster", f_bold, False), ("masih", f_bold, False)],
            [("pasaran?", f_ser, True)],
        ]
        td = ImageDraw.Draw(base)
        y_positions = [cy - 175, cy - 42, cy + 88]
        word_idx = 0
        for row_i, row in enumerate(lines):
            sp_w = td.textlength(" ", font=f_bold) * 1.15
            ws = [td.textlength(w, font=f) for w, f, _ in row]
            tw = sum(ws) + sp_w * max(0, len(row) - 1)
            cur_x = cx - tw / 2.0
            for wi, (w_txt, wf, is_acc) in enumerate(row):
                t_in = 0.08 + word_idx * 0.22
                age = L - t_in
                exit_age = L - (1.52 + word_idx * 0.08)
                exit_p = _ease_in_out_cubic(min(1.0, exit_age / 0.26)) if exit_age > 0 else 0.0
                if age > 0:
                    enter_p = _ease_out_back(min(1.0, age / 0.28), 1.45)
                    to_ink = _clamp01((age - 0.16) / 0.26)
                    alpha = _clamp01(age / 0.12) * (1.0 - exit_p)
                    if alpha > 0.02:
                        col = BRONZE if is_acc else tuple(int(BRONZE[c] + (INK[c] - BRONZE[c]) * to_ink) for c in range(3))
                        w_layer = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
                        wd = ImageDraw.Draw(w_layer)
                        y_off = int((1.0 - min(1.0, enter_p)) * 34 - exit_p * 34)
                        wd.text((int(cur_x), int(y_positions[row_i] + y_off)), w_txt, fill=(*col, int(255 * alpha)), font=wf)
                        br = max(0.0, (1.0 - min(1.0, age / 0.14)) * 6.0 + exit_p * 6.5)
                        if br > 0.4:
                            w_layer = _fast_blur(w_layer, br)
                        base.alpha_composite(w_layer)
                cur_x += ws[wi] + sp_w
                word_idx += 1

        if 0.55 < L < 1.85:
            fa = _clamp01((L - 0.55) / 0.25) * _clamp01((1.85 - L) / 0.25)
            dr = ImageDraw.Draw(base)
            _draw_center_text(dr, cx, cy + 286, "KOPI Rp 28RB · DESAIN JANGAN KAYAK Rp 5RB", load_font(22, bold=True, mono=True), (*MUT, int(255 * fa)))
        return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=False)

    # ACT 2 (2.15 - 4.80s): Champagne Laser Wipe revealing NEW PACK_NEWYEAR_2027 Museum Poster!
    if L < 4.80:
        p = (L - 2.15) / 2.65
        wipe_p = _ease_in_out_cubic(_clamp01((p - 0.24) / 0.42))
        aura = _get_radial_aura_rgba(VW, VH, "f6_s2_aura", (154, 118, 64, 92), (212, 184, 134, 34), 0.72, 0.0, 0.08)
        _paste_rgba_scaled_alpha(base, aura, 0.35 + wipe_p * 0.65)
        _draw_top_brand_header(base, VW, dark=False, tag="BEFORE → AFTER")

        # 1:1 Museum Gallery Frame (840x840) — displays the FULL uncropped Vogue Nocturne Eclipse 2027 poster!
        pw, ph = 840, 840
        px, py = cx - pw // 2, 518
        bef_im = _get_tacky_before_poster(pw, ph)
        aft_im = _load_museum_poster_rgba("PACK_NEWYEAR_2027", pw, ph, radius=30)
        if aft_im is None:
            aft_im = bef_im

        pop = min(1.02, _ease_out_back(_clamp01(p / 0.22), 1.15))
        _draw_shadow_rect(base, (px, py, px + pw, py + ph), radius=34, alpha=int(72 * pop), blur=32, dy=22)

        dr = ImageDraw.Draw(base)
        if wipe_p < 0.48:
            _draw_center_text(dr, cx, 232, "SEBELUM · TEMPLATE PASARAN", load_font(23, bold=True, mono=True), (*RED_BAD, 255))
            _draw_center_text(dr, cx, 276, "Rame, norak, bikin", load_font(62, bold=True), (*INK, 255))
            _draw_center_text(dr, cx, 346, "brand terlihat murah.", load_font(70, serif=True, italic=True), (*RED_BAD, 255))
        else:
            _draw_center_text(dr, cx, 232, "SESUDAH · KAZEPLAY MUSEUM EDITION", load_font(23, bold=True, mono=True), (*BRONZE, 255))
            _draw_center_text(dr, cx, 276, "Seni grafis kelas dunia.", load_font(62, bold=True), (*INK, 255))
            _draw_center_text(dr, cx, 346, "Cuma Rp 19 ribu.", load_font(74, serif=True, italic=True), (*BRONZE, 255))

        split_x = int(pw * wipe_p)
        comp = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
        if split_x < pw:
            rc = bef_im.crop((split_x, 0, pw, ph))
            comp.paste(rc, (split_x, 0), rc)
        if split_x > 0:
            lc = aft_im.crop((0, 0, split_x, ph))
            comp.paste(lc, (0, 0), lc)
        base.alpha_composite(comp, (px, py))

        # Subtle gold museum border around the card once revealed
        dr = ImageDraw.Draw(base)
        if wipe_p >= 0.96:
            dr.rounded_rectangle([(px, py), (px + pw, py + ph)], radius=30, outline=(*GOLD, 210), width=3)

        if 0.02 < wipe_p < 0.98:
            lx = px + split_x
            glow = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
            ImageDraw.Draw(glow).line([(lx, py - 24), (lx, py + ph + 24)], fill=(*GOLD_BRIGHT, 225), width=16)
            glow = _fast_blur(glow, 10)
            base.alpha_composite(glow)
            dr = ImageDraw.Draw(base)
            dr.line([(lx, py - 24), (lx, py + ph + 24)], fill=(*IVORY, 255), width=4)
            dr.ellipse([(lx - 26, py + ph // 2 - 26), (lx + 26, py + ph // 2 + 26)], fill=(*INK, 255), outline=(*GOLD, 255), width=4)
            _draw_lr_vec(dr, lx, py + ph // 2, 14, (*GOLD, 255), width=4)

        dr = ImageDraw.Draw(base)
        dr.rounded_rectangle([(cx - 350, 1432), (cx + 350, 1508)], radius=38, fill=(*INK, 255))
        b_lbl = "VOGUE NOCTURNE 2027 · IG · STORY · A4 · PPTX" if wipe_p >= 0.48 else "STOP PAKAI DESAIN DAUR ULANG"
        _draw_center_text(dr, cx, 1457, b_lbl, load_font(20, bold=True, mono=True), (*(GOLD if wipe_p >= 0.48 else IVORY), 255))
        return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=False)

    # ACT 3 (4.80 - 8.10s): Titanium iPhone Browser Studio showcasing NEW PACK_UMKM_CAFE Museum Poster!
    if L < 8.10:
        p = (L - 4.80) / 3.30
        orb = _get_radial_aura_rgba(VW, VH, "f6_s3_orb", (154, 118, 64, 210), (212, 184, 134, 125), 0.72, 0.0, 0.05)
        _paste_rgba_scaled_alpha(base, orb, _clamp01(p / 0.22))
        _draw_top_brand_header(base, VW, dark=False, tag="BROWSER STUDIO")

        txt_in = _ease_out_cubic(_clamp01(p / 0.25))
        dr = ImageDraw.Draw(base)
        _draw_center_text(dr, cx, int(220 + (1 - txt_in) * 24), "EDIT LANGSUNG DI BROWSER HP", load_font(22, bold=True, mono=True), (*BRONZE, int(255 * txt_in)))
        _draw_center_text(dr, cx, int(262 + (1 - txt_in) * 24), "Tanpa Canva Pro.", load_font(78, serif=True, italic=True), (*INK, int(255 * txt_in)))

        phone_rise = _ease_out_expo(_clamp01(p / 0.30))
        pw, ph = 544, 1130
        px = cx - pw // 2
        target_py = 382
        py = int(target_py + (1.0 - phone_rise) * 760)
        _draw_shadow_rect(base, (px - 6, py, px + pw + 6, py + ph), radius=72, alpha=96, blur=32, dy=26)

        dr = ImageDraw.Draw(base)
        dr.rounded_rectangle([(px, py), (px + pw, py + ph)], radius=68, fill=(*INK, 255), outline=(74, 70, 62, 255), width=4)
        sx, sy, sw, sh = px + 18, py + 18, pw - 36, ph - 36
        dr.rounded_rectangle([(sx, sy), (sx + sw, sy + sh)], radius=54, fill=(*IVORY, 255))

        # Studio dark header inside phone
        dr.rounded_rectangle([(sx + 14, sy + 14), (sx + sw - 14, sy + 148)], radius=40, fill=(*INK, 255))
        dr.rounded_rectangle([(cx - 64, sy + 26), (cx + 64, sy + 50)], radius=12, fill=(32, 32, 38, 255))
        p_emb = _draw_kaze_modern_emblem_rgba(48, IVORY, INK, None)
        base.paste(p_emb, (sx + 40, sy + 76), p_emb)
        dr = ImageDraw.Draw(base)
        dr.text((sx + 104, sy + 77), "KAZEPLAY STUDIO", fill=(*IVORY, 255), font=load_font(22, bold=True, mono=True))
        dr.text((sx + 104, sy + 106), "CANVA PRO WEB EDITOR · LIVE", fill=(*GOLD, 255), font=load_font(15, bold=True, mono=True))

        # Clean square 448x448 NEW Museum Poster (PACK_UMKM_CAFE: Kedai Kopi Senju!) inside studio canvas
        art_sz = 448
        ax = cx - art_sz // 2
        ay = sy + 168
        cafe_art = _load_museum_poster_rgba("PACK_UMKM_CAFE", art_sz, art_sz, radius=20)
        if cafe_art is not None:
            base.alpha_composite(cafe_art, (ax, ay))
        dr = ImageDraw.Draw(base)
        dr.rounded_rectangle([(ax, ay), (ax + art_sz, ay + art_sz)], radius=20, outline=(*BRONZE, 210), width=3)

        # Clean floating Studio Live Edit pills docked neatly at top-right & bottom bar of canvas
        if p > 0.25:
            dr.rounded_rectangle([(ax + 16, ay + 16), (ax + 194, ay + 54)], radius=10, fill=(*INK, 238), outline=(*GOLD, 220), width=2)
            _draw_diamond_vec(dr, ax + 36, ay + 35, 6, (*GOLD, 255))
            dr.text((ax + 52, ay + 26), "LOGO KEDAI", fill=(*GOLD, 255), font=load_font(16, bold=True, mono=True))
        if p > 0.44:
            dr.rounded_rectangle([(ax + art_sz - 134, ay + 16), (ax + art_sz - 16, ay + 54)], radius=19, fill=(*GREEN_OK, 242))
            _draw_check_vec(dr, ax + art_sz - 112, ay + 35, 14, (*IVORY, 255), width=3)
            dr.text((ax + art_sz - 94, ay + 26), "HALAL", fill=(*IVORY, 255), font=load_font(16, bold=True, mono=True))
        if p > 0.56:
            dr.rounded_rectangle([(ax + 16, ay + art_sz - 56), (ax + art_sz - 16, ay + art_sz - 14)], radius=10, fill=(*INK, 238))
            _draw_center_text(dr, cx, ay + art_sz - 44, "JL. SUDIRMAN · QR WA AKTIF", load_font(15, bold=True, mono=True), (*GOLD, 255))

        chips = [
            ("1. Upload Logo & Nama Toko", 0.24),
            ("2. Stiker Halal + QR WhatsApp", 0.44),
            ("3. Export PNG HD · PDF · .PPTX", 0.62),
        ]
        for ci, (clbl, ct) in enumerate(chips):
            cy0 = ay + art_sz + 24 + ci * 82
            done = p >= ct
            bg_c = (*INK, 255) if done else (*SURFACE, 255)
            fg_c = (*IVORY, 255) if done else (*INK, 255)
            dr.rounded_rectangle([(sx + 22, cy0), (sx + sw - 22, cy0 + 68)], radius=18, fill=bg_c, outline=(*(GOLD if done else LINE), 255), width=2)
            dr.ellipse([(sx + 42, cy0 + 20), (sx + 70, cy0 + 48)], fill=(*(GOLD if done else LINE), 255))
            if done:
                _draw_check_vec(dr, sx + 56, cy0 + 34, 16, (*INK, 255), width=3)
            dr.text((sx + 88, cy0 + 21), clbl, fill=fg_c, font=load_font(22, bold=True))

        btn_y0 = sy + sh - 114
        clicked = p >= 0.78
        pressed = 0.74 <= p <= 0.84
        dr.rounded_rectangle([(sx + 22, btn_y0), (sx + sw - 22, btn_y0 + 84)], radius=42, fill=(*(GREEN_OK if clicked else BRONZE), 255))
        if clicked:
            _draw_check_vec(dr, cx - 156, btn_y0 + 42, 22, (*IVORY, 255), width=4)
            dr.text((cx - 132, btn_y0 + 28), "EXPORT HD BERHASIL!", fill=(*IVORY, 255), font=load_font(24, bold=True, mono=True))
        else:
            dr.text((cx - 168, btn_y0 + 28), "EXPORT HD SEKARANG", fill=(*IVORY, 255), font=load_font(24, bold=True, mono=True))
            _draw_arrow_right_vec(dr, cx + 150, btn_y0 + 42, 24, (*IVORY, 255), width=4)

        bokeh = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
        b1 = Image.new("RGBA", (110, 56), (0, 0, 0, 0))
        ImageDraw.Draw(b1).rounded_rectangle([(6, 8), (102, 48)], radius=20, fill=(250, 249, 246, 232))
        b1 = b1.rotate(24, resample=Image.Resampling.BICUBIC, expand=True)
        bokeh.paste(b1, (int(78 + p * 60), int(460 - p * 48)), b1)
        b2 = Image.new("RGBA", (124, 64), (0, 0, 0, 0))
        ImageDraw.Draw(b2).rounded_rectangle([(6, 8), (116, 54)], radius=22, fill=(212, 184, 134, 218))
        b2 = b2.rotate(-30, resample=Image.Resampling.BICUBIC, expand=True)
        bokeh.paste(b2, (int(VW - 208 - p * 54), int(980 - p * 70)), b2)
        bokeh = _fast_blur(bokeh, 7.5)
        base.alpha_composite(bokeh)

        if p > 0.42:
            hm = _ease_out_cubic(_clamp01((p - 0.42) / 0.30))
            hx = int(_lerp(VW + 120, cx + 64, hm))
            hy = int(_lerp(VH + 80, btn_y0 + 44, hm))
            hand = _draw_gloved_hand_rgba(2.55, pressed=pressed)
            base.paste(hand, (hx - int(hand.width * 0.38), hy - int(hand.height * 0.16)), hand)
        return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=False)

    # ACT 4 (8.10 - 11.00s): REAL GaussianBlur Rack-Focus Pro Pass Stack (with NEW PACK_SULTAN_ALL_ACCESS specimen!)
    if L < 11.00:
        p = (L - 8.10) / 2.90
        focus_p = _ease_out_cubic(_clamp01((p - 0.24) / 0.30))
        clicked = p >= 0.72
        pressed = 0.68 <= p <= 0.78

        aura = _get_radial_aura_rgba(VW, VH, "f6_s4_aura", (196, 158, 96, 112), (226, 206, 170, 48), 0.70, 0.0, 0.05)
        _paste_rgba_scaled_alpha(base, aura, 0.55 + focus_p * 0.45)
        _draw_top_brand_header(base, VW, dark=False, tag="HEMAT 50% VS CANVA PRO")

        dr = ImageDraw.Draw(base)
        _draw_center_text(dr, cx, 232, "PILIH AKSES SESUAI KEBUTUHAN", load_font(22, bold=True, mono=True), (*BRONZE, 255))
        _draw_center_text(dr, cx, 276, "Setengah harga Canva Pro.", load_font(74, serif=True, italic=True), (*INK, 255))

        bg_ui = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
        bgd = ImageDraw.Draw(bg_ui)
        cw = 880
        y1 = 446
        bgd.rounded_rectangle([(cx - cw // 2, y1), (cx + cw // 2, y1 + 220)], radius=30, fill=(*SURFACE, 255), outline=(*LINE, 255), width=3)
        bgd.text((cx - cw // 2 + 44, y1 + 36), "01 · STARTER EDITION", fill=(*BRONZE, 255), font=load_font(20, bold=True, mono=True))
        bgd.text((cx - cw // 2 + 44, y1 + 78), "Coba Gratis Rp 0", fill=(*INK, 255), font=load_font(54, bold=True))
        bgd.text((cx - cw // 2 + 44, y1 + 152), "Langsung edit & test di browser HP tanpa login.", fill=(*MUT, 255), font=load_font(25, bold=False))

        y3 = 1236
        bgd.rounded_rectangle([(cx - cw // 2, y3), (cx + cw // 2, y3 + 220)], radius=30, fill=(*SURFACE, 255), outline=(*LINE, 255), width=3)
        bgd.text((cx - cw // 2 + 44, y3 + 36), "03 · KIT SATUAN TAHUN BARU 2027", fill=(*BRONZE, 255), font=load_font(20, bold=True, mono=True))
        bgd.text((cx - cw // 2 + 44, y3 + 78), "Rp 19.000 → Rp 16.150", fill=(*INK, 255), font=load_font(48, bold=True))
        bgd.text((cx - cw // 2 + 44, y3 + 150), "Pakai kode NEWYEAR27 (-15%) · IG + Story + A4 + PPTX.", fill=(*MUT, 255), font=load_font(24, bold=False))

        if focus_p > 0.05:
            bg_ui = _fast_blur(bg_ui, focus_p * 11.5)
        _paste_rgba_scaled_alpha(base, bg_ui, 1.0 - focus_p * 0.24)

        sc = 1.0 + focus_p * 0.06
        hw, hh = int(896 * sc), int(474 * sc)
        hx0, hy0 = cx - hw // 2, 946 - hh // 2
        _draw_shadow_rect(base, (hx0, hy0, hx0 + hw, hy0 + hh), radius=36, alpha=int(88 * (0.4 + 0.6 * focus_p)), blur=34, dy=22)

        dr = ImageDraw.Draw(base)
        dr.rounded_rectangle([(hx0, hy0), (hx0 + hw, hy0 + hh)], radius=34, fill=(*INK, 255), outline=(*GOLD, 255), width=4)
        dr.rounded_rectangle([(hx0 + 44, hy0 + 36), (hx0 + 412, hy0 + 82)], radius=23, fill=(*GOLD, 255))
        _draw_diamond_vec(dr, hx0 + 72, hy0 + 59, 8, (*INK, 255))
        dr.text((hx0 + 92, hy0 + 48), "PALING LARIS · 30 HARI", fill=(*INK, 255), font=load_font(20, bold=True, mono=True))

        # Mini specimen of NEW PACK_SULTAN_ALL_ACCESS on right side of Pro Pass header!
        mini_s = int(170 * sc)
        sult_art = _load_museum_poster_rgba("PACK_SULTAN_ALL_ACCESS", mini_s, mini_s, radius=18)
        if sult_art is not None:
            sx_m, sy_m = hx0 + hw - mini_s - 44, hy0 + 114
            base.alpha_composite(sult_art, (sx_m, sy_m))
            dr = ImageDraw.Draw(base)
            dr.rounded_rectangle([(sx_m, sy_m), (sx_m + mini_s, sy_m + mini_s)], radius=18, outline=(*GOLD, 160), width=2)

        dr.text((hx0 + 44, hy0 + 104), "KazePlay Pro Pass", fill=(*IVORY, 255), font=load_font(54, bold=True))
        dr.text((hx0 + 44, hy0 + 170), "Rp 49.000", fill=(*GOLD_BRIGHT, 255), font=load_font(96, serif=True))
        anc_x, anc_y = hx0 + 44, hy0 + 278
        f_anc = load_font(24, bold=True)
        anc_t = "Canva Pro Rp 95.000 / bulan"
        dr.text((anc_x, anc_y), anc_t, fill=(*MUT_DARK, 255), font=f_anc)
        aw_t = dr.textlength(anc_t, font=f_anc)
        dr.line([(anc_x - 4, anc_y + 14), (anc_x + aw_t + 4, anc_y + 14)], fill=(*RED_BAD, 255), width=4)

        dr.line([(hx0 + 44, hy0 + 324), (hx0 + hw - 44, hy0 + 324)], fill=(*LINE_DARK, 255), width=2)
        _draw_check_vec(dr, hx0 + 58, hy0 + 362, 20, (*GOLD_BRIGHT, 255), width=4)
        dr.text((hx0 + 84, hy0 + 346), "Buka SEMUA 42+ Karya Seni & 21 Event Indonesia", fill=(*IVORY, 242), font=load_font(26, bold=False))
        _draw_check_vec(dr, hx0 + 58, hy0 + 408, 20, (*GOLD_BRIGHT, 255), width=4)
        dr.text((hx0 + 84, hy0 + 392), "4 Website UMKM + 9 Otomatisasi Pro · Tanpa Auto-Debit", fill=(*GOLD, 242), font=load_font(25, bold=False))

        bmx, bmy = hx0 + hw - 76, hy0 + 64
        dr.ellipse([(bmx - 34, bmy - 34), (bmx + 34, bmy + 34)], fill=(*(GREEN_OK if clicked else BRONZE), 255))
        if clicked:
            _draw_check_vec(dr, bmx, bmy, 28, (*IVORY, 255), width=5)
        else:
            _draw_arrow_right_vec(dr, bmx, bmy, 28, (*IVORY, 255), width=5)

        if p > 0.42:
            hm = _ease_out_cubic(_clamp01((p - 0.42) / 0.26))
            hx = int(_lerp(VW + 100, bmx, hm))
            hy = int(_lerp(VH + 60, bmy + 12, hm))
            hand = _draw_gloved_hand_rgba(2.5, pressed=pressed)
            base.paste(hand, (hx - int(hand.width * 0.38), hy - int(hand.height * 0.16)), hand)
        return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=False)

    # ACT 5 (11.00 - 12.55s): Obsidian NEWYEAR27 + Pill-to-Circle Morph
    if L < 12.55:
        p = (L - 11.00) / 1.55
        im5 = Image.new("RGBA", (VW, VH), (*OBSIDIAN, 255))
        vg = _get_radial_aura_rgba(VW, VH, "f6_s5_vg", (154, 118, 64, 96), (212, 184, 134, 24), 0.62)
        im5.alpha_composite(vg)
        _draw_top_brand_header(im5, VW, dark=True, tag="PROMO TERBATAS")

        d5 = ImageDraw.Draw(im5)
        e_in = _ease_out_expo(_clamp01(p / 0.26))
        _draw_center_text(d5, cx, int(560 + (1 - e_in) * 32), "DISKON 15% HINGGA 1 JANUARI 2027", load_font(24, bold=True, mono=True), (*GOLD, 255))
        _draw_center_text(d5, cx, int(622 + (1 - e_in) * 32), "NEWYEAR27", load_font(132, serif=True), (*IVORY, 255))

        pill_in = min(1.06, _ease_out_back(_clamp01(p / 0.25)))
        collapse_p = _ease_in_out_cubic(_clamp01((p - 0.42) / 0.28))
        pulse_p = 1.0 + math.sin(((p - 0.72) / 0.28) * math.pi) * 0.08 if p > 0.72 else 1.0
        sc = pill_in * pulse_p
        full_w, circ_d = int(600 * sc), int(146 * sc)
        cur_w = int(full_w - (full_w - circ_d) * collapse_p)
        py_c = cy + 168

        if 0.05 < collapse_p < 0.95:
            tr_a = int(105 * math.sin(collapse_p * math.pi))
            d5.rounded_rectangle([(cx - cur_w // 2 - 28, py_c - circ_d // 2 - 12), (cx + cur_w // 2 + 28, py_c + circ_d // 2 + 12)], radius=(circ_d + 24) // 2, fill=(*GOLD, tr_a))
        d5.rounded_rectangle([(cx - cur_w // 2, py_c - circ_d // 2), (cx + cur_w // 2, py_c + circ_d // 2)], radius=circ_d // 2, fill=(*IVORY, 255))

        if collapse_p < 0.46:
            f_cta = load_font(max(24, int(36 * sc)), bold=True)
            d5.text((cx - cur_w // 2 + int(56 * sc), int(py_c - f_cta.size * 0.56)), "Coba Gratis Rp 0", fill=(*INK, 255), font=f_cta)
            bx, br = cx + cur_w // 2 - circ_d // 2, int(42 * sc)
            d5.ellipse([(bx - br, py_c - br), (bx + br, py_c + br)], fill=(*BRONZE, 255))
            _draw_arrow_right_vec(d5, bx, py_c, int(34 * sc), (*IVORY, 255), width=max(3, int(5 * sc)))
        else:
            _draw_arrow_right_vec(d5, cx, py_c, int(46 * sc), (*INK, 255), width=max(4, int(6 * sc)))
        return _compose_vertical_on_canvas(im5.convert("RGB"), W, H, dark_wings=True)

    # ACT 6 (12.55 - 15.00s): Ink-Seed -> Elastic [K] KAZEPLAY Lockup Finale
    p = (L - 12.55) / 2.45
    if p > 0.34:
        mist_p = _ease_out_cubic(_clamp01((p - 0.34) / 0.44))
        m1 = _get_radial_aura_rgba(VW, VH, "f6_s6_m1", (212, 184, 134, 128), (226, 206, 170, 48), 0.38, -0.06, -0.04)
        m2 = _get_radial_aura_rgba(VW, VH, "f6_s6_m2", (198, 154, 123, 102), (218, 192, 174, 38), 0.34, 0.06, 0.03)
        _paste_rgba_scaled_alpha(base, m1, mist_p)
        _paste_rgba_scaled_alpha(base, m2, mist_p)

    if p < 0.14:
        sp = p / 0.14
        dy = int(cy - 60 - (1.0 - _ease_out_back(sp)) * 96)
        seed = Image.new("RGBA", (60, 60), (0, 0, 0, 0))
        ImageDraw.Draw(seed).ellipse([(12, 18), (48, 42)], fill=(*INK, 255))
        seed = seed.rotate(-26, resample=Image.Resampling.BICUBIC, expand=True)
        base.paste(seed, (cx - seed.width // 2, dy - seed.height // 2), seed)
        return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=False)

    unfold = max(0.12, _ease_out_back(_clamp01((p - 0.14) / 0.24)))
    emb = _draw_kaze_modern_emblem_rgba(int(156 * unfold), INK, IVORY, GOLD)
    if unfold < 0.99:
        emb = emb.rotate((1.0 - min(1.0, unfold)) * 22.0, resample=Image.Resampling.BICUBIC, expand=True)
    base.paste(emb, (cx - emb.width // 2, cy - 230 - emb.height // 2), emb)

    if p > 0.28:
        ta = _ease_out_cubic(_clamp01((p - 0.28) / 0.26))
        y_off = int((1.0 - ta) * 24)
        dr = ImageDraw.Draw(base)
        _draw_center_text(dr, cx, cy - 110 + y_off, "K A Z E P L A Y", load_font(54, bold=True, mono=True), (*INK, int(255 * ta)))
        rw = int(460 * ta)
        if rw > 20:
            ry = cy - 26 + y_off
            dr.line([(cx - rw // 2, ry), (cx + rw // 2, ry)], fill=(*BRONZE, int(255 * ta)), width=4)
            rx1 = cx + rw // 2
            dr.polygon([(rx1 + 10, ry), (rx1, ry - 10), (rx1 - 10, ry), (rx1, ry + 10)], fill=(*BRONZE, int(255 * ta)))
        _draw_center_text(dr, cx, cy + 16 + y_off, "Starter Rp 0 · Pro Pass Rp 49rb", load_font(44, serif=True, italic=True), (*INK, int(255 * ta)))
        dr.rounded_rectangle([(cx - 310, cy + 102 + y_off), (cx + 310, cy + 184 + y_off)], radius=41, fill=(*INK, int(255 * ta)))
        _draw_center_text(dr, cx, cy + 129 + y_off, clean_cta.upper()[:24], load_font(28, bold=True, mono=True), (*GOLD_BRIGHT, int(255 * ta)))
        _draw_center_text(dr, cx, cy + 226 + y_off, "KODE PROMO: NEWYEAR27 (-15%) · SAVE VIDEO INI", load_font(21, bold=True, mono=True), (*BRONZE, int(255 * ta)))
    return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=False)


def render_agency_cuan_b2b_frame(
    fi: int,
    total_frames: int,
    W: int,
    H: int,
    *,
    clean_brand: str = "KAZEPLAY",
    clean_title: str = "",
    clean_cta: str = "KAZEPLAY.VERCEL.APP",
) -> Image.Image:
    """
    FILM 07/07 (15.0s): Agency White-Label B2B Money-Maker (Modal Rp 149rb -> 1 Klien Rp 500rb).
    Showcases ONLY the newest Museum Fine-Art Posters (PACK_NEWYEAR_2027, PACK_UMKM_CAFE, PACK_RAMADHAN_2027, PACK_AGENCY_WHITELABEL)!
    """
    from core.video_factory import (
        _cubic_bezier_pt,
        _draw_gloved_hand_rgba,
        _draw_kaze_modern_emblem_rgba,
        _fast_blur,
        _get_radial_aura_rgba,
        _paste_rgba_scaled_alpha,
    )

    VW, VH = 1080, 1920
    L = (fi / float(max(1, total_frames))) * 15.0
    cx, cy = VW // 2, VH // 2

    # ACT 1 (0.00 - 2.20s): Dark Obsidian Architectural Grid + Elastic Hook
    if L < 2.20:
        base = Image.new("RGBA", (VW, VH), (*OBSIDIAN, 255))
        dr = ImageDraw.Draw(base)
        for gx in range(0, VW, 120):
            dr.line([(gx, 0), (gx, VH)], fill=(22, 22, 27, 255), width=1)
        for gy in range(0, VH, 120):
            dr.line([(0, gy), (VW, gy)], fill=(22, 22, 27, 255), width=1)
        aura = _get_radial_aura_rgba(VW, VH, "f7_s1_aura", (154, 118, 64, 105), (212, 184, 134, 34), 0.72)
        base.alpha_composite(aura)
        _draw_top_brand_header(base, VW, dark=True, tag="AGENCY B2B · 2027")

        dr = ImageDraw.Draw(base)
        e0 = _ease_out_cubic(_clamp01(L / 0.25))
        _draw_center_text(dr, cx, int(cy - 280 + (1 - e0) * 20), "FREELANCER · AGENSI · PERCETAKAN", load_font(23, bold=True, mono=True), (*GOLD, int(255 * e0)))

        f_b = load_font(86, bold=True)
        f_s = load_font(104, serif=True, italic=True)
        rows = [
            [("Kerja", f_b, False), ("15 menit,", f_b, False)],
            [("dibayar", f_b, False)],
            [("Rp 500rb?", f_s, True)],
        ]
        yp = [cy - 172, cy - 42, cy + 84]
        w_idx = 0
        for ri, row in enumerate(rows):
            sp = dr.textlength(" ", font=f_b) * 1.15
            ws = [dr.textlength(w, font=f) for w, f, _ in row]
            tw = sum(ws) + sp * max(0, len(row) - 1)
            cur_x = cx - tw / 2.0
            for wi, (wt, wf, is_g) in enumerate(row):
                age = L - (0.10 + w_idx * 0.24)
                exit_age = L - (1.60 + w_idx * 0.08)
                exit_p = _ease_in_out_cubic(_clamp01(exit_age / 0.25)) if exit_age > 0 else 0.0
                if age > 0:
                    ep = _ease_out_back(_clamp01(age / 0.28), 1.4)
                    alpha = _clamp01(age / 0.12) * (1.0 - exit_p)
                    if alpha > 0.02:
                        wl = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
                        wd = ImageDraw.Draw(wl)
                        col = GOLD_BRIGHT if is_g else IVORY
                        yo = int((1.0 - min(1.0, ep)) * 34 - exit_p * 34)
                        wd.text((int(cur_x), int(yp[ri] + yo)), wt, fill=(*col, int(255 * alpha)), font=wf)
                        br = max(0.0, (1.0 - _clamp01(age / 0.14)) * 6.0 + exit_p * 6.5)
                        if br > 0.4:
                            wl = _fast_blur(wl, br)
                        base.alpha_composite(wl)
                cur_x += ws[wi] + sp
                w_idx += 1

        if 0.65 < L < 1.92:
            fa = _clamp01((L - 0.65) / 0.25) * _clamp01((1.92 - L) / 0.25)
            dr = ImageDraw.Draw(base)
            _draw_center_text(dr, cx, cy + 292, "RAHASIA MARGIN BESAR FREELANCER DESAIN 2027", load_font(22, bold=True, mono=True), (*MUT_DARK, int(255 * fa)))
        return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=True)

    # ACT 2 (2.20 - 5.20s): Apple Keynote Profit Math (Rp 149rb -> Rp 500rb)
    if L < 5.20:
        p = (L - 2.20) / 3.00
        base = Image.new("RGBA", (VW, VH), (*IVORY, 255))
        aura = _get_radial_aura_rgba(VW, VH, "f7_s2_aura", (196, 158, 96, 94), (226, 206, 170, 42), 0.72)
        base.alpha_composite(aura)
        _draw_top_brand_header(base, VW, dark=False, tag="HITUNGAN CUAN")

        dr = ImageDraw.Draw(base)
        _draw_center_text(dr, cx, 232, "HITUNGAN SEDERHANA BISNIS DESAIN", load_font(22, bold=True, mono=True), (*BRONZE, 255))
        _draw_center_text(dr, cx, 274, "1 klien balik modal 3×.", load_font(76, serif=True, italic=True), (*INK, 255))

        cw = 880
        p1 = min(1.04, _ease_out_back(_clamp01(p / 0.28), 1.25))
        y1 = int(430 + (1 - min(1.0, p1)) * 90)
        _draw_shadow_rect(base, (cx - cw // 2, y1, cx + cw // 2, y1 + 330), radius=34, alpha=58, blur=26, dy=18)
        dr = ImageDraw.Draw(base)
        dr.rounded_rectangle([(cx - cw // 2, y1), (cx + cw // 2, y1 + 330)], radius=34, fill=(*INK, 255), outline=(*LINE_DARK, 255), width=2)
        dr.text((cx - cw // 2 + 48, y1 + 42), "MODAL STUDIO · 30 HARI PENUH", fill=(*GOLD, 255), font=load_font(22, bold=True, mono=True))
        dr.text((cx - cw // 2 + 48, y1 + 92), "Rp 149.000", fill=(*IVORY, 255), font=load_font(106, serif=True))
        dr.text((cx - cw // 2 + 48, y1 + 236), "Agency White-Label Pass · Bebas jual ulang tanpa batas klien", fill=(*MUT_DARK, 255), font=load_font(24, bold=False))

        if p > 0.26:
            pa = _ease_out_back(_clamp01((p - 0.26) / 0.22), 1.3)
            dr.ellipse([(cx - 42, 796), (cx + 42, 880)], fill=(*BRONZE, int(255 * min(1.0, pa))))
            _draw_arrow_down_vec(dr, cx, 838, 36, (*IVORY, int(255 * min(1.0, pa))), width=5)

        if p > 0.30:
            p2 = min(1.04, _ease_out_back(_clamp01((p - 0.30) / 0.28), 1.3))
            y2 = int(914 + (1 - min(1.0, p2)) * 100)
            _draw_shadow_rect(base, (cx - cw // 2, y2, cx + cw // 2, y2 + 344), radius=34, alpha=72, blur=30, dy=20)
            dr = ImageDraw.Draw(base)
            dr.rounded_rectangle([(cx - cw // 2, y2), (cx + cw // 2, y2 + 344)], radius=34, fill=(*SURFACE, 255), outline=(*BRONZE, 255), width=4)
            dr.text((cx - cw // 2 + 48, y2 + 42), "JUAL 1 PAKET KE KLIEN UMKM / KAFE", fill=(*BRONZE, 255), font=load_font(22, bold=True, mono=True))
            dr.text((cx - cw // 2 + 48, y2 + 92), "Rp 500.000", fill=(*INK, 255), font=load_font(108, serif=True))
            dr.text((cx - cw // 2 + 48, y2 + 238), "Poster Event + Menu QR Web (/m) + Brand Kit · Selesai 15 Menit!", fill=(*MUT, 255), font=load_font(24, bold=False))

        if p > 0.58:
            p3 = min(1.06, _ease_out_back(_clamp01((p - 0.58) / 0.24), 1.45))
            pw_s = int(760 * min(1.0, p3))
            dr.rounded_rectangle([(cx - pw_s // 2, 1344), (cx + pw_s // 2, 1446)], radius=51, fill=(*BRONZE, 255))
            if p3 > 0.55:
                _draw_center_text(dr, cx, 1378, "SISA 29 HARI = 100% PROFIT BERSIH", load_font(28, bold=True, mono=True), (*IVORY, 255))
        return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=False)

    # ACT 3 (5.20 - 8.60s) & ACT 4 (8.60 - 11.30s): Luxury Bento (3 NEW Museum Posters!) -> Rack-Focus White-Label Seal!
    if L < 11.30:
        is_act4 = L >= 8.60
        p3 = _clamp01((L - 5.20) / 3.40) if not is_act4 else 1.0
        p4 = _clamp01((L - 8.60) / 2.70) if is_act4 else 0.0
        focus_p = _ease_out_cubic(_clamp01(p4 / 0.34)) if is_act4 else 0.0

        base = Image.new("RGBA", (VW, VH), (*IVORY, 255))
        _draw_top_brand_header(base, VW, dark=False, tag="WHITE-LABEL STUDIO" if is_act4 else "ISI PAKET AGENCY")

        bento = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
        bd = ImageDraw.Draw(bento)
        _draw_center_text(bd, cx, 232, "SEMUA SENJATA PRODUKSI KLIEN", load_font(22, bold=True, mono=True), (*BRONZE, 255))
        _draw_center_text(bd, cx, 274, "Satu dashboard agensi.", load_font(74, serif=True, italic=True), (*INK, 255))

        m, gap = 76, 26
        gw = VW - m * 2  # 928

        c1_e = min(1.02, _ease_out_back(_clamp01(p3 / 0.30), 1.15))
        y_top = int(414 + (1 - min(1.0, c1_e)) * 60)
        h_top = 468
        bd.rounded_rectangle([(m, y_top), (m + gw, y_top + h_top)], radius=32, fill=(*INK, 255), outline=(*GOLD, 180), width=2)
        bd.text((m + 40, y_top + 36), "01 · 42+ KARYA SENI MUSEUM & 21 EVENT RI", fill=(*GOLD, 255), font=load_font(21, bold=True, mono=True))
        bd.text((m + 40, y_top + 74), "PNG HD · PDF Cetak · SVG · Canva .PPTX", fill=(*IVORY, 255), font=load_font(30, bold=True))

        # 3 REAL NEW MUSEUM FINE-ART POSTERS (1:1 uncropped square specimens!)
        sq = 266
        for ai, sku_name in enumerate(["PACK_NEWYEAR_2027", "PACK_UMKM_CAFE", "PACK_RAMADHAN_2027"]):
            thumb = _load_museum_poster_rgba(sku_name, sq, sq, radius=18)
            if thumb is not None:
                ax_i = m + 40 + ai * (sq + 25)
                bento.alpha_composite(thumb, (ax_i, y_top + 148))
                bd = ImageDraw.Draw(bento)
                bd.rounded_rectangle([(ax_i, y_top + 148), (ax_i + sq, y_top + 148 + sq)], radius=18, outline=(*GOLD, 150), width=2)

        c2_e = min(1.02, _ease_out_back(_clamp01((p3 - 0.18) / 0.30), 1.15))
        y_bot = int(y_top + h_top + gap + (1 - min(1.0, c2_e)) * 60)
        bw_half = (gw - gap) // 2
        h_bot = 430
        if p3 > 0.16:
            bd.rounded_rectangle([(m, y_bot), (m + bw_half, y_bot + h_bot)], radius=32, fill=(*SURFACE, 255), outline=(*LINE, 255), width=3)
            bd.text((m + 34, y_bot + 36), "02 · WEB LIVE", fill=(*BRONZE, 255), font=load_font(20, bold=True, mono=True))
            bd.text((m + 34, y_bot + 84), "4 Web", fill=(*INK, 255), font=load_font(84, serif=True))
            bd.text((m + 34, y_bot + 190), "Menu QR /m", fill=(*INK, 255), font=load_font(34, bold=True))
            bd.text((m + 34, y_bot + 236), "+ Undangan /u", fill=(*BRONZE, 255), font=load_font(34, bold=True))
            bd.text((m + 34, y_bot + 306), "Order langsung ke WA", fill=(*MUT, 255), font=load_font(23, bold=False))
            bd.text((m + 34, y_bot + 342), "Rp 0 biaya hosting.", fill=(*MUT, 255), font=load_font(23, bold=False))

        c3_e = min(1.02, _ease_out_back(_clamp01((p3 - 0.30) / 0.30), 1.15))
        y_bot2 = int(y_top + h_top + gap + (1 - min(1.0, c3_e)) * 60)
        if p3 > 0.28:
            rx = m + bw_half + gap
            bd.rounded_rectangle([(rx, y_bot2), (rx + bw_half, y_bot2 + h_bot)], radius=32, fill=(*BRONZE, 255))
            bd.text((rx + 34, y_bot2 + 36), "03 · OTOMATISASI", fill=(*IVORY, 220), font=load_font(20, bold=True, mono=True))
            bd.text((rx + 34, y_bot2 + 84), "9 Tools", fill=(*IVORY, 255), font=load_font(84, serif=True))
            bd.text((rx + 34, y_bot2 + 190), "300 Sertifikat", fill=(*IVORY, 255), font=load_font(34, bold=True))
            bd.text((rx + 34, y_bot2 + 236), "dalam 10 Detik!", fill=(*GOLD_BRIGHT, 255), font=load_font(32, bold=True))
            bd.text((rx + 34, y_bot2 + 306), "CV ATS · Katalog PDF", fill=(*IVORY, 230), font=load_font(23, bold=False))
            bd.text((rx + 34, y_bot2 + 342), "QR Menu · Copywriter.", fill=(*IVORY, 230), font=load_font(23, bold=False))

        if not is_act4 and p3 > 0.62:
            rp = (p3 - 0.62) / 0.38
            draw_end = _ease_out_cubic(_clamp01(rp / 0.72))
            p0, p1b, p2b, p3b = (-60, 1520), (320, 1460), (760, 1320), (VW + 80, 1220)
            pts_b = [_cubic_bezier_pt(p0, p1b, p2b, p3b, draw_end * (si / 48.0)) for si in range(49)]
            for bx, by in pts_b:
                bd.ellipse([(int(bx - 30), int(by - 30)), (int(bx + 30), int(by + 30))], fill=(*INK, 255))
            bd.line(pts_b, fill=(*GOLD, 255), width=5, joint="curve")

        if is_act4 and focus_p > 0.05:
            bento = _fast_blur(bento, focus_p * 13.0)
        _paste_rgba_scaled_alpha(base, bento, 1.0 - focus_p * 0.32)

        # ACT 4 HERO OVERLAY: Sharp White-Label Seal Card with REAL NEW PACK_AGENCY_WHITELABEL thumbnail!
        if is_act4:
            sc = 0.88 + 0.14 * min(1.06, _ease_out_back(_clamp01(p4 / 0.34), 1.3))
            cw_h, ch_h = int(896 * sc), int(740 * sc)
            x0, y0 = cx - cw_h // 2, cy - ch_h // 2 + 24
            _draw_shadow_rect(base, (x0, y0, x0 + cw_h, y0 + ch_h), radius=40, alpha=118, blur=42, dy=26)

            dr = ImageDraw.Draw(base)
            dr.rounded_rectangle([(x0, y0), (x0 + cw_h, y0 + ch_h)], radius=38, fill=(*INK, 255), outline=(*GOLD, 255), width=4)
            dr.rounded_rectangle([(x0 + 48, y0 + 44), (x0 + 488, y0 + 96)], radius=26, fill=(*GOLD, 255))
            _draw_diamond_vec(dr, x0 + 78, y0 + 70, 9, (*INK, 255))
            dr.text((x0 + 100, y0 + 58), "100% WHITE-LABEL LICENSE", fill=(*INK, 255), font=load_font(21, bold=True, mono=True))

            # Crisp NEW PACK_AGENCY_WHITELABEL specimen card on top-right!
            ag_sz = int(196 * sc)
            ag_art = _load_museum_poster_rgba("PACK_AGENCY_WHITELABEL", ag_sz, ag_sz, radius=20)
            if ag_art is not None:
                ax_m, ay_m = x0 + cw_h - ag_sz - 48, y0 + 64
                base.alpha_composite(ag_art, (ax_m, ay_m))
                dr = ImageDraw.Draw(base)
                dr.rounded_rectangle([(ax_m, ay_m), (ax_m + ag_sz, ay_m + ag_sz)], radius=20, outline=(*GOLD, 180), width=2)

            dr.text((x0 + 48, y0 + 126), "0% Logo KazePlay.", fill=(*IVORY, 255), font=load_font(58, bold=True))
            dr.text((x0 + 48, y0 + 198), "100% Brand Kamu.", fill=(*GOLD_BRIGHT, 255), font=load_font(66, serif=True, italic=True))
            dr.line([(x0 + 48, y0 + 306), (x0 + cw_h - 48, y0 + 306)], fill=(*LINE_DARK, 255), width=2)

            checks = [
                ("0% Watermark di semua export HD", 0.24),
                ("Web Menu /m & Undangan /u pakai nama kamu", 0.42),
                ("Lisensi komersial unlimited klien (30 hari)", 0.58),
            ]
            for ci, (ctext, ct_t) in enumerate(checks):
                cy_i = y0 + 344 + ci * 78
                lit = p4 >= ct_t
                dr.ellipse([(x0 + 48, cy_i + 4), (x0 + 84, cy_i + 40)], fill=(*(GREEN_OK if lit else LINE_DARK), 255))
                if lit:
                    _draw_check_vec(dr, x0 + 66, cy_i + 22, 18, (*IVORY, 255), width=3)
                dr.text((x0 + 104, cy_i + 8), ctext, fill=(*(IVORY if lit else MUT_DARK), 255), font=load_font(27, bold=False))

            clicked = p4 >= 0.78
            pressed = 0.74 <= p4 <= 0.84
            by0 = y0 + ch_h - 122
            dr.rounded_rectangle([(x0 + 48, by0), (x0 + cw_h - 48, by0 + 82)], radius=41, fill=(*(GREEN_OK if clicked else BRONZE), 255))
            if clicked:
                _draw_check_vec(dr, cx - 168, by0 + 41, 22, (*IVORY, 255), width=4)
                dr.text((cx - 142, by0 + 26), "AGENCY PASS AKTIF!", fill=(*IVORY, 255), font=load_font(24, bold=True, mono=True))
            else:
                _draw_center_text(dr, cx, by0 + 26, "AKTIFKAN AGENCY PASS · Rp 149RB", load_font(24, bold=True, mono=True), (*IVORY, 255))

            if p4 > 0.48:
                hm = _ease_out_cubic(_clamp01((p4 - 0.48) / 0.26))
                hx = int(_lerp(VW + 120, cx + 110, hm))
                hy = int(_lerp(VH + 80, by0 + 42, hm))
                hand = _draw_gloved_hand_rgba(2.55, pressed=pressed)
                base.paste(hand, (hx - int(hand.width * 0.38), hy - int(hand.height * 0.16)), hand)
        return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=False)

    # ACT 5 (11.30 - 12.80s): Obsidian Agency Pass Rp 149rb + Gold Pill-to-Circle Morph
    if L < 12.80:
        p = (L - 11.30) / 1.50
        im5 = Image.new("RGBA", (VW, VH), (*OBSIDIAN, 255))
        vg = _get_radial_aura_rgba(VW, VH, "f7_s5_vg", (154, 118, 64, 102), (212, 184, 134, 24), 0.62)
        im5.alpha_composite(vg)
        _draw_top_brand_header(im5, VW, dark=True, tag="AGENCY WHITE-LABEL")

        d5 = ImageDraw.Draw(im5)
        e_in = _ease_out_expo(_clamp01(p / 0.26))
        _draw_center_text(d5, cx, int(556 + (1 - e_in) * 30), "AGENCY WHITE-LABEL PASS · 30 HARI", load_font(24, bold=True, mono=True), (*GOLD, 255))
        _draw_center_text(d5, cx, int(614 + (1 - e_in) * 30), "Rp 149.000", load_font(132, serif=True), (*IVORY, 255))

        pill_in = min(1.06, _ease_out_back(_clamp01(p / 0.25)))
        collapse_p = _ease_in_out_cubic(_clamp01((p - 0.42) / 0.28))
        pulse_p = 1.0 + math.sin(((p - 0.72) / 0.28) * math.pi) * 0.08 if p > 0.72 else 1.0
        sc = pill_in * pulse_p
        full_w, circ_d = int(640 * sc), int(146 * sc)
        cur_w = int(full_w - (full_w - circ_d) * collapse_p)
        py_c = cy + 168

        if 0.05 < collapse_p < 0.95:
            tr_a = int(105 * math.sin(collapse_p * math.pi))
            d5.rounded_rectangle([(cx - cur_w // 2 - 28, py_c - circ_d // 2 - 12), (cx + cur_w // 2 + 28, py_c + circ_d // 2 + 12)], radius=(circ_d + 24) // 2, fill=(*GOLD, tr_a))
        d5.rounded_rectangle([(cx - cur_w // 2, py_c - circ_d // 2), (cx + cur_w // 2, py_c + circ_d // 2)], radius=circ_d // 2, fill=(*GOLD_BRIGHT, 255))

        if collapse_p < 0.46:
            f_cta = load_font(max(24, int(35 * sc)), bold=True)
            d5.text((cx - cur_w // 2 + int(54 * sc), int(py_c - f_cta.size * 0.56)), "Aktifkan Sekarang", fill=(*INK, 255), font=f_cta)
            bx, br = cx + cur_w // 2 - circ_d // 2, int(42 * sc)
            d5.ellipse([(bx - br, py_c - br), (bx + br, py_c + br)], fill=(*INK, 255))
            _draw_arrow_right_vec(d5, bx, py_c, int(34 * sc), (*GOLD_BRIGHT, 255), width=max(3, int(5 * sc)))
        else:
            _draw_arrow_right_vec(d5, cx, py_c, int(46 * sc), (*INK, 255), width=max(4, int(6 * sc)))
        return _compose_vertical_on_canvas(im5.convert("RGB"), W, H, dark_wings=True)

    # ACT 6 (12.80 - 15.00s): Obsidian Architectural [K] KAZEPLAY Lockup Finale
    p = (L - 12.80) / 2.20
    base = Image.new("RGBA", (VW, VH), (*OBSIDIAN, 255))
    mist_p = _ease_out_cubic(_clamp01(p / 0.48))
    m1 = _get_radial_aura_rgba(VW, VH, "f7_s6_m1", (154, 118, 64, 118), (212, 184, 134, 32), 0.44, 0.0, -0.04)
    _paste_rgba_scaled_alpha(base, m1, mist_p)

    unfold = max(0.14, _ease_out_back(_clamp01(p / 0.28)))
    emb = _draw_kaze_modern_emblem_rgba(int(156 * unfold), CARD_DARK, IVORY, GOLD)
    base.paste(emb, (cx - emb.width // 2, cy - 230 - emb.height // 2), emb)

    if p > 0.22:
        ta = _ease_out_cubic(_clamp01((p - 0.22) / 0.28))
        y_off = int((1.0 - ta) * 24)
        dr = ImageDraw.Draw(base)
        _draw_center_text(dr, cx, cy - 110 + y_off, "K A Z E P L A Y", load_font(54, bold=True, mono=True), (*IVORY, int(255 * ta)))
        rw = int(460 * ta)
        if rw > 20:
            ry = cy - 26 + y_off
            dr.line([(cx - rw // 2, ry), (cx + rw // 2, ry)], fill=(*GOLD, int(255 * ta)), width=4)
            rx1 = cx + rw // 2
            dr.polygon([(rx1 + 10, ry), (rx1, ry - 10), (rx1 - 10, ry), (rx1, ry + 10)], fill=(*GOLD, int(255 * ta)))
        _draw_center_text(dr, cx, cy + 16 + y_off, "Tes Starter Rp 0 dulu di browser.", load_font(44, serif=True, italic=True), (*GOLD_BRIGHT, int(255 * ta)))
        dr.rounded_rectangle([(cx - 310, cy + 102 + y_off), (cx + 310, cy + 184 + y_off)], radius=41, fill=(*GOLD_BRIGHT, int(255 * ta)))
        _draw_center_text(dr, cx, cy + 129 + y_off, clean_cta.upper()[:24], load_font(28, bold=True, mono=True), (*INK, int(255 * ta)))
        _draw_center_text(dr, cx, cy + 226 + y_off, "42+ KARYA SENI · 4 WEB LIVE · 9 PRO TOOLS · WHITE-LABEL", load_font(20, bold=True, mono=True), (*MUT_DARK, int(255 * ta)))
    return _compose_vertical_on_canvas(base.convert("RGB"), W, H, dark_wings=True)
