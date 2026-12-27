"""
KAZEPLAY Media Network — Dedicated Client Brand Motion Graphics MP4 Renderer (`core/video_client_ad.py`).
Synchronized 1-to-1 with `web/motion_client_ads.js` so the 9:16 / 16:9 Full HD MP4 video uploaded to
TikTok, Instagram Reels, Telegram, Facebook, LinkedIn, X, Discord & Bluesky matches EXACTLY what the
advertiser previews on `https://kazeplay.vercel.app/iklan`!

100% Owned by the Advertiser's Brand:
  - Uses Advertiser's Brand Name & Monogram (or uploaded logo) — ZERO KazePlay [K] logo or promo copy inside!
  - Uses Advertiser's Uploaded Product Poster (with smooth Ken Burns zoom)
  - Uses Advertiser's Campaign Title, Parsed 3 Highlight Bullets from Body, Accent Color & Tracked Link!
  - Supports all 4 Client Templates: `client_keynote`, `client_editorial`, `client_kinetic`, `client_spotlight`.
"""
from __future__ import annotations

import os
import re
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageDraw

from core.editorial_renderer import load_font
from core.video_films_hd import (
    _clamp01,
    _ease_out_back,
    _ease_out_cubic,
    _ease_out_expo,
)

_POSTER_SRC_CACHE: Dict[str, Image.Image] = {}


def _hex_to_rgb(hex_str: str, fallback: Tuple[int, int, int]) -> Tuple[int, int, int]:
    clean = re.sub(r"[^0-9a-fA-F]", "", str(hex_str or ""))
    if len(clean) == 6:
        return (int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16))
    return fallback


def _brand_initials(brand: str) -> str:
    ws = [w for w in str(brand or "BR").strip().split() if w]
    if len(ws) >= 2:
        return (ws[0][0] + ws[1][0]).upper()
    clean = re.sub(r"[^A-Za-z0-9]", "", str(brand or "BR"))
    return (clean[:2] or "BR").upper()


def _trim_clean_words(s: str, max_len: int) -> str:
    txt = str(s or "").strip()
    if len(txt) <= max_len:
        return txt
    cut = txt[: max_len + 1]
    sp = cut.rfind(" ")
    res = cut[:sp] if sp > int(max_len * 0.55) else txt[:max_len]
    return res.rstrip(",;:-–— ").strip()


def _parse_highlights(body: str, title: str) -> List[str]:
    raw = str(body or "").replace("\r", "\n")
    parts = [s.strip() for s in re.split(r"[•\n.|;!?]+", raw) if len(s.strip()) >= 6]
    if len(parts) < 3:
        words = [w for w in str(body or title or "Penawaran terbaik hari ini").split() if w]
        chunk = max(4, (len(words) + 2) // 3)
        parts = [" ".join(words[i : i + chunk]) for i in range(0, len(words), chunk)][:3]
    defaults = [
        "Kualitas pilihan & pelayanan responsif",
        "Penawaran terbatas selama periode promo",
        "Pesan langsung mudah tanpa antre",
    ]
    while len(parts) < 3:
        parts.append(defaults[len(parts)])
    return [_trim_clean_words(s, 72) for s in parts[:3]]


def _extract_callout(title: str, body: str) -> str:
    m = re.search(
        r"(BUY\s*\d+\s*GET\s*\d+|\d+%|RP\s*[\d.,]+[KMRB]*|FREE\s+\w+|GRATIS\s+\w+|DISKON\s*\d+%?|PROMO)",
        f"{title or ''} {body or ''}",
        flags=re.IGNORECASE,
    )
    return m.group(0).upper()[:14] if m else "SPECIAL"


def _wrap(dr: ImageDraw.ImageDraw, text: str, font: Any, max_w: int, max_lines: int = 3) -> List[str]:
    words = str(text or "").strip().split()
    out: List[str] = []
    cur = ""
    for w in words:
        test = f"{cur} {w}".strip()
        if dr.textlength(test, font=font) > max_w and cur:
            out.append(cur)
            cur = w
            if len(out) >= max_lines:
                return out
        else:
            cur = test
    if cur and len(out) < max_lines:
        out.append(cur)
    return out or [""]


def _load_poster_src(poster_path: Optional[str]) -> Optional[Image.Image]:
    if not poster_path or not os.path.exists(poster_path):
        return None
    if poster_path not in _POSTER_SRC_CACHE:
        try:
            _POSTER_SRC_CACHE[poster_path] = Image.open(poster_path).convert("RGB")
        except Exception:
            return None
    return _POSTER_SRC_CACHE[poster_path]


def _paste_client_poster(
    im: Image.Image,
    x: int,
    y: int,
    w: int,
    h: int,
    rad: int,
    poster_src: Optional[Image.Image],
    brand: str,
    title: str,
    acc: Tuple[int, int, int],
    zoom: float = 1.0,
) -> None:
    w, h = max(8, int(w)), max(8, int(h))
    if poster_src is not None:
        iw, ih = poster_src.size
        ir, cr = iw / float(max(1, ih)), w / float(max(1, h))
        if ir > cr:
            sw, sh = ih * cr, float(ih)
            sx, sy = (iw - sw) / 2.0, 0.0
        else:
            sw, sh = float(iw), iw / cr
            sx, sy = 0.0, (ih - sh) / 2.0
        z = max(1.0, zoom)
        zw, zh = sw / z, sh / z
        crop = poster_src.crop((sx + (sw - zw) / 2.0, sy + (sh - zh) / 2.0, sx + (sw + zw) / 2.0, sy + (sh + zh) / 2.0))
        tile = crop.resize((w, h), Image.Resampling.LANCZOS)
    else:
        tile = Image.new("RGB", (w, h), (16, 16, 20))
        td = ImageDraw.Draw(tile)
        pad = max(12, int(min(w, h) * 0.06))
        td.rectangle([(pad, pad), (w - pad, h - pad)], outline=acc, width=max(2, int(w * 0.005)))
        f_bg = load_font(max(48, int(min(w, h) * 0.40)), serif=True)
        td.text((w // 2, int(h * 0.40)), _brand_initials(brand), fill=(44, 42, 48), font=f_bg, anchor="mm")
        f_t = load_font(max(24, int(min(w, h) * 0.09)), serif=True)
        for i, ln in enumerate(_wrap(td, title, f_t, int(w * 0.78), 2)):
            td.text((w // 2, int(h * 0.68 + i * min(w, h) * 0.105)), ln, fill=(250, 249, 246), font=f_t, anchor="mm")
        f_m = load_font(max(14, int(min(w, h) * 0.036)), bold=True, mono=True)
        td.text((w // 2, int(h * 0.88)), brand.upper()[:24], fill=acc, font=f_m, anchor="mm")

    if rad > 0:
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([(0, 0), (w - 1, h - 1)], radius=rad, fill=255)
        im.paste(tile, (int(x), int(y)), mask)
    else:
        im.paste(tile, (int(x), int(y)))


def _draw_brand_mark(dr: ImageDraw.ImageDraw, cx: int, cy: int, size: int, brand: str, acc: Tuple[int, int, int], dark: bool) -> None:
    r = size // 2
    rad = max(4, int(size * 0.22))
    bg = (24, 24, 29) if dark else (14, 14, 16)
    dr.rounded_rectangle([(cx - r, cy - r), (cx + r, cy + r)], radius=rad, fill=bg, outline=acc, width=max(2, int(size * 0.036)))
    f = load_font(max(12, int(size * 0.44)), bold=True)
    dr.text((cx, cy + 1), _brand_initials(brand), fill=(250, 249, 246), font=f, anchor="mm")


def _draw_check_circle(dr: ImageDraw.ImageDraw, cx: int, cy: int, r: int, bg: Tuple[int, int, int], fg: Tuple[int, int, int]) -> None:
    dr.ellipse([(cx - r, cy - r), (cx + r, cy + r)], fill=bg)
    lw = max(2, int(r * 0.20))
    pts = [(cx - int(r * 0.40), cy + int(r * 0.04)), (cx - int(r * 0.10), cy + int(r * 0.34)), (cx + int(r * 0.44), cy - int(r * 0.28))]
    dr.line(pts, fill=fg, width=lw, joint="curve")


def _draw_top_pill(dr: ImageDraw.ImageDraw, W: int, H: int, brand: str, acc: Tuple[int, int, int], dark: bool) -> None:
    S = min(W, H) / 1080.0
    pad = int(42 * S)
    ph = int(56 * S)
    f = load_font(max(12, int(20 * S)), bold=True, mono=True)
    lbl = brand.upper()[:22]
    bw = int(dr.textlength(lbl, font=f) + 86 * S)
    bg = (16, 16, 20) if dark else (255, 255, 255)
    fg = (250, 249, 246) if dark else (14, 14, 16)
    dr.rounded_rectangle([(pad, pad), (pad + bw, pad + ph)], radius=int(12 * S), fill=bg, outline=acc, width=max(1, int(1.6 * S)))
    _draw_brand_mark(dr, pad + int(30 * S), pad + ph // 2, int(38 * S), brand, acc, dark)
    dr.text((pad + int(60 * S), pad + ph // 2), lbl, fill=fg, font=f, anchor="lm")

    tag = "OFFICIAL AD"
    tw = int(dr.textlength(tag, font=f) + 32 * S)
    dr.rounded_rectangle([(W - pad - tw, pad), (W - pad, pad + ph)], radius=int(12 * S), fill=bg, outline=acc, width=max(1, int(1.6 * S)))
    dr.text((W - pad - int(16 * S), pad + ph // 2), tag, fill=acc, font=f, anchor="rm")


def _apply_scrim_bottom(im: Image.Image, start_ratio: float = 0.48, max_alpha: int = 242) -> Image.Image:
    W, H = im.size
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    y0 = int(H * start_ratio)
    span = max(1, H - y0)
    for y in range(y0, H, 2):
        k = (y - y0) / float(span)
        a = int(max_alpha * (k ** 1.35))
        od.rectangle([(0, y), (W, min(H, y + 2))], fill=(9, 9, 11, a))
    # Subtle top scrim
    for y in range(0, int(H * 0.22), 2):
        k = 1.0 - (y / float(max(1, int(H * 0.22))))
        od.rectangle([(0, y), (W, y + 2)], fill=(9, 9, 11, int(165 * k)))
    return Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")


def _draw_brand_closer(
    im: Image.Image,
    p: float,
    brand: str,
    title: str,
    cta_url: str,
    acc: Tuple[int, int, int],
) -> None:
    W, H = im.size
    cx, cy = W // 2, H // 2
    is_wide = W >= H
    S = min(W, H) / 1080.0
    dr = ImageDraw.Draw(im)
    dr.rectangle([(0, 0), (W, H)], fill=(11, 11, 13))

    pop = _ease_out_back(p / 0.36, 1.35)
    mark_sz = int((148 if is_wide else 138) * S * (0.75 + 0.25 * _clamp01(pop)))
    _draw_brand_mark(dr, cx, int(cy - (148 if is_wide else 220) * S), mark_sz, brand, acc, True)

    ta = _ease_out_cubic((p - 0.14) / 0.32)
    f_br = load_font(max(36, int((96 if is_wide else 82) * S)), serif=True)
    dr.text((cx, int(cy - (16 if is_wide else 60) * S + (1 - ta) * 18 * S)), brand[:24], fill=(250, 249, 246), font=f_br, anchor="mm")

    f_sub = load_font(max(18, int((28 if is_wide else 26) * S)), bold=False)
    for i, ln in enumerate(_wrap(dr, title, f_sub, int(W * 0.80), 2)):
        dr.text((cx, int(cy + (56 if is_wide else 24) * S + i * 36 * S)), ln, fill=(168, 165, 158), font=f_sub, anchor="mm")

    btn_w = int(min(W * 0.78, (560 if is_wide else 620) * S))
    btn_h = int(82 * S)
    btn_y = int(cy + (172 if is_wide else 178) * S)
    dr.rounded_rectangle([(cx - btn_w // 2, btn_y - btn_h // 2), (cx + btn_w // 2, btn_y + btn_h // 2)], radius=btn_h // 2, fill=acc)
    f_btn = load_font(max(16, int(25 * S)), bold=True)
    dr.text((cx, btn_y), "KUNJUNGI SEKARANG  →", fill=(250, 249, 246), font=f_btn, anchor="mm")

    f_url = load_font(max(14, int(22 * S)), bold=True, mono=True)
    dr.text((cx, int(btn_y + 76 * S)), cta_url.lower()[:38], fill=acc, font=f_url, anchor="mm")

    f_ft = load_font(max(11, int(14 * S)), bold=True, mono=True)
    dr.text((cx, H - int(54 * S)), "SPONSORED  ·  KAZEPLAY MEDIA NETWORK", fill=(95, 92, 88), font=f_ft, anchor="mm")


def render_client_ad_frame(
    fi: int,
    total_frames: int,
    W: int,
    H: int,
    *,
    style_preset: str = "client_keynote",
    clean_brand: str = "BRAND MITRA",
    clean_title: str = "Promo Spesial Minggu Ini",
    clean_sub: str = "Penawaran terbatas dengan kualitas terbaik.",
    clean_cta: str = "kazeplay.vercel.app",
    accent_hex: str = "",
    poster_path: Optional[str] = None,
) -> Image.Image:
    """Render 1 frame of the advertiser's own brand motion commercial (100% synced with web/motion_client_ads.js!)."""
    L = (fi / float(max(1, total_frames))) * 14.0
    cx, cy = W // 2, H // 2
    is_wide = W >= H
    S = min(W, H) / 1080.0

    default_acc = {
        "client_keynote": (154, 118, 64),
        "client_editorial": (212, 184, 134),
        "client_kinetic": (220, 38, 38),
        "client_spotlight": (212, 184, 134),
    }.get(style_preset, (154, 118, 64))
    acc = _hex_to_rgb(accent_hex, default_acc)
    poster_src = _load_poster_src(poster_path)
    bullets = _parse_highlights(clean_sub, clean_title)
    callout = _extract_callout(clean_title, clean_sub)

    # ---- PRESET 02: LUXURY MAGAZINE EDITORIAL ----
    if style_preset == "client_editorial":
        if L < 3.6:
            p = L / 3.6
            im = Image.new("RGB", (W, H), (11, 11, 13))
            _paste_client_poster(im, 0, 0, W, H, 0, poster_src, clean_brand, clean_title, acc, zoom=1.0 + p * 0.09)
            im = _apply_scrim_bottom(im, 0.42, 242)
            dr = ImageDraw.Draw(im)
            dr.rectangle([(int(42 * S), int(42 * S)), (W - int(42 * S), H - int(42 * S))], outline=acc, width=max(1, int(1.8 * S)))
            f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
            dr.text((cx, int(88 * S)), f"EDITORIAL FEATURE  ·  {clean_brand.upper()[:22]}", fill=acc, font=f_m, anchor="mt")
            f_h = load_font(max(42, int((104 if is_wide else 92) * S)), serif=True, italic=True)
            ta = _ease_out_expo(p / 0.38)
            base_y = int(H - (295 if is_wide else 490) * S + (1 - ta) * 32 * S)
            for i, ln in enumerate(_wrap(dr, clean_title, f_h, int(W * 0.82), 3)):
                dr.text((cx, int(base_y + i * (104 if is_wide else 92) * S * 1.02)), ln, fill=(250, 248, 243), font=f_h, anchor="mt")
            dr.text((cx, H - int(102 * S)), clean_cta.upper()[:34], fill=acc, font=f_m, anchor="mt")
            return im
        if L < 7.4:
            p = (L - 3.6) / 3.8
            im = Image.new("RGB", (W, H), (245, 241, 232))
            dr = ImageDraw.Draw(im)
            pop = _ease_out_expo(p / 0.35)
            f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
            f_h = load_font(max(36, int((80 if is_wide else 74) * S)), serif=True)
            f_b = load_font(max(18, int((28 if is_wide else 30) * S)), bold=False)
            if is_wide:
                _paste_client_poster(im, int(84 * S), int(130 * S), int(640 * S), int(820 * S), int(6 * S), poster_src, clean_brand, clean_title, acc, zoom=1.02 + p * 0.06)
                rx, rw = int(790 * S), W - int(874 * S)
                dr.text((rx, int(190 * S)), "THE OFFERING", fill=acc, font=f_m, anchor="lt")
                for i, ln in enumerate(_wrap(dr, clean_brand, f_h, rw, 2)):
                    dr.text((rx, int(240 * S + i * 86 * S)), ln, fill=(14, 14, 16), font=f_h, anchor="lt")
                dr.rectangle([(rx, int(430 * S)), (rx + int(180 * S * pop), int(433 * S))], fill=acc)
                for i, ln in enumerate(_wrap(dr, clean_sub, f_b, rw, 6)):
                    dr.text((rx, int(470 * S + i * 44 * S)), ln, fill=(63, 61, 56), font=f_b, anchor="lt")
            else:
                _paste_client_poster(im, int(76 * S), int(160 * S), W - int(152 * S), int(760 * S), int(6 * S), poster_src, clean_brand, clean_title, acc, zoom=1.02 + p * 0.06)
                dr.text((int(76 * S), int(995 * S)), f"CURATED BY {clean_brand.upper()[:22]}", fill=acc, font=f_m, anchor="lt")
                for i, ln in enumerate(_wrap(dr, clean_title, f_h, W - int(152 * S), 2)):
                    dr.text((int(76 * S), int(1052 * S + i * 82 * S)), ln, fill=(14, 14, 16), font=f_h, anchor="lt")
                dr.rectangle([(int(76 * S), int(1252 * S)), (int(76 * S + 220 * S * pop), int(1255 * S))], fill=acc)
                for i, ln in enumerate(_wrap(dr, clean_sub, f_b, W - int(152 * S), 5)):
                    dr.text((int(76 * S), int(1296 * S + i * 48 * S)), ln, fill=(63, 61, 56), font=f_b, anchor="lt")
            _draw_top_pill(dr, W, H, clean_brand, acc, False)
            return im
        if L < 11.4:
            p = (L - 7.4) / 4.0
            im = Image.new("RGB", (W, H), (11, 11, 13))
            dr = ImageDraw.Draw(im)
            dr.rectangle([(int(42 * S), int(42 * S)), (W - int(42 * S), H - int(42 * S))], outline=acc, width=max(1, int(1.6 * S)))
            f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
            f_num = load_font(max(36, int(74 * S)), serif=True, italic=True)
            f_b = load_font(max(20, int((36 if is_wide else 38) * S)), bold=False)
            dr.text((int(92 * S), int((148 if is_wide else 220) * S)), f"HIGHLIGHT PENAWARAN · {clean_brand.upper()[:18]}", fill=acc, font=f_m, anchor="lt")
            start_y = int((260 if is_wide else 370) * S)
            row_h = int((210 if is_wide else 320) * S)
            for i, b in enumerate(bullets):
                sp = _ease_out_expo((p - i * 0.16) / 0.34)
                if sp <= 0.02:
                    continue
                y = int(start_y + i * row_h + (1 - sp) * 40 * S)
                dr.rectangle([(int(92 * S), y), (W - int(92 * S), y + 2)], fill=(65, 58, 46))
                dr.text((int(92 * S), int(y + 26 * S)), f"0{i + 1}", fill=acc, font=f_num, anchor="lt")
                for li, ln in enumerate(_wrap(dr, b, f_b, W - int(340 * S), 2)):
                    dr.text((int(232 * S), int(y + 36 * S + li * 48 * S)), ln, fill=(250, 249, 246), font=f_b, anchor="lt")
            _draw_top_pill(dr, W, H, clean_brand, acc, True)
            return im
        im = Image.new("RGB", (W, H), (11, 11, 13))
        _draw_brand_closer(im, (L - 11.4) / 2.6, clean_brand, clean_title, clean_cta, acc)
        return im

    # ---- PRESET 03: BOLD FLASH PROMO / HIGH-CTR KINETIC ----
    if style_preset == "client_kinetic":
        if L < 2.8:
            p = L / 2.8
            im = Image.new("RGB", (W, H), (10, 10, 12))
            dr = ImageDraw.Draw(im)
            bar_w = int(W * _ease_out_expo(p / 0.34))
            dr.rectangle([(0, int(cy - 115 * S)), (bar_w, int(cy + 105 * S))], fill=acc)
            slide = int((1 - _ease_out_expo(p / 0.40)) * 120 * S)
            f_big = load_font(max(56, int((156 if is_wide else 118) * S)), bold=True, display=True)
            dr.text((cx + slide, int(cy - 220 * S)), callout, fill=(72, 72, 80), font=f_big, anchor="mm")
            dr.text((cx - int(slide * 0.4), int(cy - 4 * S)), callout, fill=(10, 10, 12), font=f_big, anchor="mm")
            dr.text((cx + int(slide * 0.3), int(cy + 218 * S)), clean_brand.upper()[:14], fill=(250, 249, 246), font=f_big, anchor="mm")
            f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
            dr.text((cx, int(110 * S)), f"PROMO RESMI · {clean_brand.upper()[:22]}", fill=acc, font=f_m, anchor="mm")
            return im
        if L < 6.4:
            p = (L - 2.8) / 3.6
            im = Image.new("RGB", (W, H), (10, 10, 12))
            pw = int((600 if is_wide else 880) * S)
            ph = pw
            px = int(104 * S) if is_wide else cx - pw // 2
            py = int(cy - ph // 2 + 24 * S) if is_wide else int(210 * S)
            _paste_client_poster(im, px, py, pw, ph, int(16 * S), poster_src, clean_brand, clean_title, acc, zoom=1.0 + p * 0.08)
            dr = ImageDraw.Draw(im)
            dr.rounded_rectangle([(px, py), (px + pw, py + ph)], radius=int(16 * S), outline=acc, width=max(2, int(4 * S)))
            # Corner Promo Tag
            bx, by = px + pw - int(250 * S), py + int(24 * S)
            dr.rounded_rectangle([(bx, by), (bx + int(230 * S), by + int(68 * S))], radius=int(10 * S), fill=acc)
            f_tag = load_font(max(16, int(26 * S)), bold=True, mono=True)
            dr.text((bx + int(115 * S), by + int(34 * S)), callout[:12], fill=(250, 249, 246), font=f_tag, anchor="mm")
            tx = int(770 * S) if is_wide else int(76 * S)
            ty = int(240 * S) if is_wide else int(1165 * S)
            tw = (W - tx - int(84 * S)) if is_wide else (W - int(152 * S))
            f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
            f_h = load_font(max(30, int((66 if is_wide else 62) * S)), bold=True)
            f_b = load_font(max(18, int(26 * S)), bold=False)
            dr.text((tx, ty), clean_brand.upper()[:26], fill=acc, font=f_m, anchor="lt")
            for i, ln in enumerate(_wrap(dr, clean_title.upper(), f_h, tw, 3)):
                dr.text((tx, int(ty + 46 * S + i * 74 * S)), ln, fill=(250, 249, 246), font=f_h, anchor="lt")
            for i, ln in enumerate(_wrap(dr, clean_sub, f_b, tw, 3)):
                dr.text((tx, int(ty + 295 * S + i * 38 * S)), ln, fill=(212, 212, 216), font=f_b, anchor="lt")
            _draw_top_pill(dr, W, H, clean_brand, acc, True)
            return im
        if L < 10.6:
            p = (L - 6.4) / 4.2
            im = Image.new("RGB", (W, H), (250, 249, 246))
            dr = ImageDraw.Draw(im)
            f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
            f_h = load_font(max(34, int((72 if is_wide else 68) * S)), bold=True)
            f_n = load_font(max(26, int(48 * S)), bold=True, mono=True)
            f_b = load_font(max(20, int((34 if is_wide else 36) * S)), bold=True)
            dr.text((int(84 * S), int((148 if is_wide else 210) * S)), f"JANGAN LEWATKAN · {clean_brand.upper()[:18]}", fill=acc, font=f_m, anchor="lt")
            dr.text((int(84 * S), int((196 if is_wide else 264) * S)), clean_title[:30], fill=(14, 14, 16), font=f_h, anchor="lt")
            start_y = int((340 if is_wide else 430) * S)
            row_h = int((185 if is_wide else 260) * S)
            for i, b in enumerate(bullets):
                sp = _ease_out_back((p - i * 0.16) / 0.32, 1.2)
                if sp <= 0.02:
                    continue
                y = int(start_y + i * (row_h + 26 * S) + (1 - _clamp01(sp)) * 55 * S)
                fill_c = acc if i == 0 else (14, 14, 16)
                dr.rounded_rectangle([(int(84 * S), y), (W - int(84 * S), y + row_h)], radius=int(14 * S), fill=fill_c)
                dr.text((int(124 * S), int(y + 32 * S)), f"0{i + 1}", fill=(250, 249, 246), font=f_n, anchor="lt")
                for li, ln in enumerate(_wrap(dr, b, f_b, W - int(340 * S), 2)):
                    dr.text((int(224 * S), int(y + 38 * S + li * 48 * S)), ln, fill=(250, 249, 246), font=f_b, anchor="lt")
            _draw_top_pill(dr, W, H, clean_brand, acc, False)
            return im
        im = Image.new("RGB", (W, H), (11, 11, 13))
        _draw_brand_closer(im, (L - 10.6) / 3.4, clean_brand, clean_title, clean_cta, acc)
        return im

    # ---- PRESET 04: CORPORATE & EVENT SPOTLIGHT ----
    if style_preset == "client_spotlight":
        def _grid_im() -> Tuple[Image.Image, ImageDraw.ImageDraw]:
            im0 = Image.new("RGB", (W, H), (11, 13, 18))
            d0 = ImageDraw.Draw(im0)
            step = max(48, int(120 * S))
            for gx in range(0, W, step):
                d0.line([(gx, 0), (gx, H)], fill=(26, 29, 38), width=1)
            for gy in range(0, H, step):
                d0.line([(0, gy), (W, gy)], fill=(26, 29, 38), width=1)
            return im0, d0

        if L < 3.4:
            p = L / 3.4
            im, dr = _grid_im()
            bw = int((W - 144 * S) * _ease_out_expo(p / 0.55))
            dr.rectangle([(int(72 * S), int(130 * S)), (int(72 * S) + bw, H - int(130 * S))], outline=acc, width=max(1, int(2.2 * S)))
            _draw_brand_mark(dr, int(176 * S) if is_wide else cx, int((240 if is_wide else 320) * S), int(118 * S), clean_brand, acc, True)
            f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
            f_h = load_font(max(40, int((96 if is_wide else 84) * S)), serif=True)
            f_b = load_font(max(18, int(26 * S)), bold=False)
            ax = int(118 * S) if is_wide else cx
            anch = "lt" if is_wide else "mt"
            dr.text((ax, int((340 if is_wide else 440) * S)), f"OFFICIAL ANNOUNCEMENT · {clean_brand.upper()[:22]}", fill=acc, font=f_m, anchor=anch)
            for i, ln in enumerate(_wrap(dr, clean_title, f_h, W - int(220 * S), 3)):
                dr.text((ax, int((396 if is_wide else 510) * S + i * 102 * S)), ln, fill=(250, 249, 246), font=f_h, anchor=anch)
            for i, ln in enumerate(_wrap(dr, clean_sub, f_b, W - int(240 * S), 3)):
                dr.text((ax, int((720 if is_wide else 880) * S + i * 42 * S)), ln, fill=(161, 161, 170), font=f_b, anchor=anch)
            return im
        if L < 7.2:
            p = (L - 3.4) / 3.8
            im, dr = _grid_im()
            pop = _ease_out_expo(p / 0.35)
            f_m = load_font(max(14, int(20 * S)), bold=True, mono=True)
            f_b = load_font(max(18, int((28 if is_wide else 30) * S)), bold=True)
            if is_wide:
                _paste_client_poster(im, int(92 * S), int(154 * S), int(760 * S), int(760 * S), int(14 * S), poster_src, clean_brand, clean_title, acc, zoom=1.0 + p * 0.08)
                rx, rw = int(920 * S), W - int(1008 * S)
                dr.rounded_rectangle([(rx, int(154 * S)), (rx + rw, int(914 * S))], radius=int(14 * S), fill=(19, 23, 34), outline=acc, width=2)
                dr.text((rx + int(38 * S), int(206 * S)), "RINGKASAN PROGRAM / PROMO", fill=acc, font=f_m, anchor="lt")
                for i, b in enumerate(bullets):
                    if p < i * 0.14:
                        continue
                    dr.text((rx + int(38 * S), int(298 * S + i * 195 * S)), f"POIN 0{i + 1}", fill=acc, font=f_m, anchor="lt")
                    for li, ln in enumerate(_wrap(dr, b, f_b, rw - int(76 * S), 3)):
                        dr.text((rx + int(38 * S), int(336 * S + i * 195 * S + li * 38 * S)), ln, fill=(250, 249, 246), font=f_b, anchor="lt")
            else:
                _paste_client_poster(im, int(84 * S), int(180 * S + (1 - pop) * 40 * S), W - int(168 * S), int(780 * S), int(14 * S), poster_src, clean_brand, clean_title, acc, zoom=1.0 + p * 0.08)
                by = int(1020 * S)
                for i, b in enumerate(bullets):
                    if p < i * 0.14:
                        continue
                    y0 = int(by + i * 215 * S)
                    dr.rounded_rectangle([(int(84 * S), y0), (W - int(84 * S), y0 + int(185 * S))], radius=int(12 * S), fill=(19, 23, 34), outline=acc, width=2)
                    _draw_check_circle(dr, int(144 * S), y0 + int(92 * S), int(26 * S), acc, (11, 13, 18))
                    for li, ln in enumerate(_wrap(dr, b, f_b, W - int(310 * S), 2)):
                        dr.text((int(198 * S), int(y0 + 46 * S + li * 42 * S)), ln, fill=(250, 249, 246), font=f_b, anchor="lt")
            _draw_top_pill(dr, W, H, clean_brand, acc, True)
            return im
        if L < 11.2:
            p = (L - 7.2) / 4.0
            im = Image.new("RGB", (W, H), (11, 13, 18))
            _paste_client_poster(im, 0, 0, W, H, 0, poster_src, clean_brand, clean_title, acc, zoom=1.04 + p * 0.08)
            ov = Image.new("RGBA", (W, H), (11, 13, 18, 185))
            im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
            dr = ImageDraw.Draw(im)
            dr.rectangle([(int(56 * S), int(56 * S)), (W - int(56 * S), H - int(56 * S))], outline=acc, width=2)
            f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
            f_h = load_font(max(40, int((92 if is_wide else 78) * S)), serif=True)
            f_b = load_font(max(18, int(28 * S)), bold=False)
            dr.text((cx, int(cy - 170 * S)), f"TERBUKA SEKARANG · {clean_brand.upper()[:22]}", fill=acc, font=f_m, anchor="mm")
            for i, ln in enumerate(_wrap(dr, clean_title, f_h, int(W * 0.80), 2)):
                dr.text((cx, int(cy - 40 * S + i * 94 * S)), ln, fill=(250, 249, 246), font=f_h, anchor="mm")
            for i, ln in enumerate(_wrap(dr, clean_sub, f_b, int(W * 0.76), 2)):
                dr.text((cx, int(cy + 165 * S + i * 42 * S)), ln, fill=(212, 212, 216), font=f_b, anchor="mm")
            _draw_top_pill(dr, W, H, clean_brand, acc, True)
            return im
        im = Image.new("RGB", (W, H), (11, 11, 13))
        _draw_brand_closer(im, (L - 11.2) / 2.8, clean_brand, clean_title, clean_cta, acc)
        return im

    # ---- PRESET 01 (DEFAULT): BRAND KEYNOTE REVEAL ----
    if L < 2.4:
        p = L / 2.4
        im = Image.new("RGB", (W, H), (250, 249, 246))
        dr = ImageDraw.Draw(im)
        _draw_brand_mark(dr, cx, int(cy - (190 if is_wide else 280) * S), int(88 * S), clean_brand, acc, False)
        f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
        dr.text((cx, int(cy - (115 if is_wide else 196) * S)), clean_brand.upper(), fill=acc, font=f_m, anchor="mm")
        f_sz = max(40, int((96 if is_wide else 82) * S))
        f_ser = load_font(f_sz, serif=True)
        f_it = load_font(f_sz, serif=True, italic=True)
        lines = _wrap(dr, clean_title, f_ser, int(W * 0.84), 3)
        for i, ln in enumerate(lines):
            ep = _ease_out_back((p - 0.12 - i * 0.12) / 0.32, 1.3)
            if ep <= 0.02:
                continue
            y0 = int(cy - ((len(lines) - 1) * f_sz * 0.54) + i * f_sz * 1.08 + (36 if is_wide else 16) * S + (1 - _clamp01(ep)) * 36 * S)
            is_last = i == len(lines) - 1
            dr.text((cx, y0), ln, fill=acc if is_last else (14, 14, 16), font=f_it if is_last else f_ser, anchor="mm")
        lp = _ease_out_expo((p - 0.35) / 0.40)
        if lp > 0.02:
            hw = int(180 * S * lp)
            ly = int(cy + (210 if is_wide else 240) * S)
            dr.rectangle([(cx - hw, ly), (cx + hw, ly + max(3, int(4 * S)))], fill=acc)
        return im

    if L < 5.6:
        p = (L - 2.4) / 3.2
        im = Image.new("RGB", (W, H), (250, 249, 246))
        dr = ImageDraw.Draw(im)
        pop = _ease_out_expo(p / 0.36)
        f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
        f_h = load_font(max(36, int((86 if is_wide else 78) * S)), serif=True)
        f_b = load_font(max(18, int((26 if is_wide else 28) * S)), bold=False)
        if is_wide:
            pw, ph = int(620 * S), int(620 * S)
            px, py = int(W * 0.56), int(cy - ph // 2 + 24 * S + (1 - pop) * 55 * S)
            dr.rounded_rectangle([(px - int(18 * S), py - int(18 * S)), (px + pw + int(18 * S), py + ph + int(18 * S))], radius=int(26 * S), fill=(255, 255, 255), outline=(228, 224, 216), width=2)
            _paste_client_poster(im, px, py, pw, ph, int(18 * S), poster_src, clean_brand, clean_title, acc, zoom=1.0 + p * 0.08)
            lx = int(92 * S)
            dr.text((lx, int(H * 0.26)), f"FEATURED · {clean_brand.upper()[:20]}", fill=acc, font=f_m, anchor="lt")
            for i, ln in enumerate(_wrap(dr, clean_title, f_h, int(W * 0.44), 3)):
                dr.text((lx, int(H * 0.33 + i * 94 * S)), ln, fill=(14, 14, 16), font=f_h, anchor="lt")
            for i, ln in enumerate(_wrap(dr, clean_sub, f_b, int(W * 0.43), 3)):
                dr.text((lx, int(H * 0.66 + i * 38 * S)), ln, fill=(87, 83, 78), font=f_b, anchor="lt")
        else:
            pw, ph = int(860 * S), int(860 * S)
            px, py = cx - pw // 2, int(240 * S + (1 - pop) * 55 * S)
            dr.rounded_rectangle([(px - int(18 * S), py - int(18 * S)), (px + pw + int(18 * S), py + ph + int(18 * S))], radius=int(26 * S), fill=(255, 255, 255), outline=(228, 224, 216), width=2)
            _paste_client_poster(im, px, py, pw, ph, int(18 * S), poster_src, clean_brand, clean_title, acc, zoom=1.0 + p * 0.08)
            dr.text((cx, int(1185 * S)), f"FEATURED BY {clean_brand.upper()[:24]}", fill=acc, font=f_m, anchor="mt")
            for i, ln in enumerate(_wrap(dr, clean_title, f_h, int(W * 0.84), 2)):
                dr.text((cx, int(1240 * S + i * 86 * S)), ln, fill=(14, 14, 16), font=f_h, anchor="mt")
            for i, ln in enumerate(_wrap(dr, clean_sub, f_b, int(W * 0.82), 3)):
                dr.text((cx, int(1455 * S + i * 42 * S)), ln, fill=(87, 83, 78), font=f_b, anchor="mt")
        _draw_top_pill(dr, W, H, clean_brand, acc, False)
        return im

    if L < 9.4:
        p = (L - 5.6) / 3.8
        im = Image.new("RGB", (W, H), (14, 14, 16))
        dr = ImageDraw.Draw(im)
        f_m = load_font(max(14, int(22 * S)), bold=True, mono=True)
        f_ms = load_font(max(12, int(18 * S)), bold=True, mono=True)
        f_h = load_font(max(32, int((72 if is_wide else 62) * S)), serif=True)
        f_b = load_font(max(18, int((30 if is_wide else 32) * S)), bold=True)
        dr.text((int(96 * S) if is_wide else cx, int((140 if is_wide else 185) * S)), f"KENAPA PILIH {clean_brand.upper()[:20]}", fill=acc, font=f_m, anchor="lt" if is_wide else "mt")
        for ti, tln in enumerate(_wrap(dr, clean_title, f_h, W - int(160 * S), 2)):
            dr.text((int(96 * S) if is_wide else cx, int((188 if is_wide else 238) * S + ti * (72 if is_wide else 66) * S)), tln, fill=(250, 249, 246), font=f_h, anchor="lt" if is_wide else "mt")
        card_w = W - int((192 if is_wide else 128) * S)
        card_h = int((168 if is_wide else 235) * S)
        start_y = int((350 if is_wide else 430) * S)
        gap = int((28 if is_wide else 36) * S)
        for idx, txt in enumerate(bullets):
            sp = _ease_out_back((p - idx * 0.16) / 0.34, 1.25)
            if sp <= 0.02:
                continue
            bx = (W - card_w) // 2
            by = int(start_y + idx * (card_h + gap) + (1 - _clamp01(sp)) * 60 * S)
            dr.rounded_rectangle([(bx, by), (bx + card_w, by + card_h)], radius=int(20 * S), fill=(22, 22, 27), outline=acc if idx == 0 else (42, 42, 52), width=2)
            _draw_check_circle(dr, bx + int(62 * S), by + card_h // 2, int(30 * S), acc, (250, 249, 246))
            dr.text((bx + int(118 * S), by + int((34 if is_wide else 44) * S)), f"0{idx + 1} / KEUNGGULAN", fill=acc, font=f_ms, anchor="lt")
            for li, ln in enumerate(_wrap(dr, txt, f_b, card_w - int(156 * S), 2)):
                dr.text((bx + int(118 * S), by + int((72 if is_wide else 88) * S + li * 42 * S)), ln, fill=(250, 249, 246), font=f_b, anchor="lt")
        _draw_top_pill(dr, W, H, clean_brand, acc, True)
        return im

    if L < 11.6:
        p = (L - 9.4) / 2.2
        im = Image.new("RGB", (W, H), (11, 11, 13))
        _paste_client_poster(im, 0, 0, W, H, 0, poster_src, clean_brand, clean_title, acc, zoom=1.02 + p * 0.10)
        im = _apply_scrim_bottom(im, 0.48, 246)
        dr = ImageDraw.Draw(im)
        slide = int((1 - _ease_out_expo(p / 0.35)) * 42 * S)
        lx = int(76 * S)
        base_y = int(H - (280 if is_wide else 420) * S + slide)
        dr.rounded_rectangle([(lx, base_y - int(56 * S)), (lx + int(280 * S), base_y - int(14 * S))], radius=int(6 * S), fill=acc)
        f_m = load_font(max(14, int(18 * S)), bold=True, mono=True)
        dr.text((lx + int(18 * S), base_y - int(35 * S)), callout, fill=(250, 249, 246), font=f_m, anchor="lm")
        f_h = load_font(max(36, int((82 if is_wide else 76) * S)), serif=True)
        for i, ln in enumerate(_wrap(dr, clean_title, f_h, W - int(152 * S), 2)):
            dr.text((lx, int(base_y + i * 86 * S)), ln, fill=(250, 249, 246), font=f_h, anchor="lt")
        f_cta = load_font(max(14, int(22 * S)), bold=True, mono=True)
        dr.text((lx, int(base_y + 188 * S)), f"KUNJUNGI SEKARANG  ·  {clean_cta.upper()[:28]}", fill=acc, font=f_cta, anchor="lt")
        _draw_top_pill(dr, W, H, clean_brand, acc, True)
        return im

    im = Image.new("RGB", (W, H), (11, 11, 13))
    _draw_brand_closer(im, (L - 11.6) / 2.4, clean_brand, clean_title, clean_cta, acc)
    return im
