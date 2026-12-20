"""
KazePlay Anti-AI Editorial Renderer (`core/editorial_renderer.py`).
Six genuinely distinct, non-monotonous human art directions grounded in Apple,
Linear/Vercel, A24 Cinema, Kinfolk Paper, Tokyo Specialty Cafe, and VCT Brutalist
print principles — with tactile micro-grain, asymmetric typography, generous negative
space, 1px hairline rules, and the pure monochrome KazePlay signature mark.
ZERO frosted-glass neon-bordered AI-slop boxes!
"""
from __future__ import annotations

import os
import random
from typing import Dict, List, Optional, Tuple

from PIL import Image, ImageChops, ImageDraw, ImageFont

_GRAIN_TILE_CACHE: Dict[int, Image.Image] = {}


def load_font(size: int, bold: bool = True, serif: bool = False, mono: bool = False):
    if mono:
        cands = ("consolab.ttf", "consola.ttf", "DejaVuSansMono-Bold.ttf", "DejaVuSansMono.ttf", "arialbd.ttf")
    elif serif:
        cands = (
            ("georgiab.ttf", "timesbd.ttf", "DejaVuSerif-Bold.ttf", "segoeuib.ttf")
            if bold
            else ("georgia.ttf", "times.ttf", "DejaVuSerif.ttf", "segoeui.ttf")
        )
    else:
        cands = (
            ("segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf", "/system/fonts/Roboto-Bold.ttf")
            if bold
            else ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf", "/system/fonts/Roboto-Regular.ttf")
        )
    for c in cands:
        try:
            return ImageFont.truetype(c, size)
        except Exception:
            continue
    return ImageFont.load_default()


def draw_kaze_mark(draw: ImageDraw.ImageDraw, x: int, y: int, size: int, color: Tuple[int, int, int]) -> None:
    """Draw the signature pure monochrome KazePlay geometric K + Play aperture mark."""
    def pt(nx: float, ny: float) -> Tuple[int, int]:
        return (int(x + size * (nx - 22.5) / 55.0), int(y + size * (ny - 22.0) / 56.0))

    draw.polygon([pt(22.5, 22.0), pt(35.0, 22.0), pt(35.0, 78.0), pt(22.5, 78.0)], fill=color)
    draw.polygon(
        [pt(62.0, 22.0), pt(77.5, 22.0), pt(56.8, 50.0), pt(77.5, 78.0), pt(62.0, 78.0), pt(41.3, 50.0)],
        fill=color,
    )
    draw.polygon([pt(66.8, 41.2), pt(77.5, 50.0), pt(66.8, 58.8)], fill=color)


def apply_subtle_grain(img: Image.Image, strength: int = 8) -> Image.Image:
    """Add tactile 35mm film / archival cotton paper micro-grain to kill sterile digital sheen."""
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
    # Subtle soft-light / centered additive blend
    rgb = img.convert("RGB")
    return ImageChops.blend(rgb, ImageChops.overlay(rgb, noise), 0.36)


def wrap_lines(draw: ImageDraw.ImageDraw, text: str, font, max_w: int, max_lines: int) -> List[str]:
    words = (text or "").replace("\n", " ").split()
    lines: List[str] = []
    cur = ""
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


def build_gallery_triptych(paths: List[str], w: int, h: int, bg_rgb: Tuple[int, int, int] = (245, 245, 247), gap: int = 18) -> Optional[Image.Image]:
    """Compose a crisp 3-panel Apple gallery specimen strip with ZERO clipped edges (exact 1:1 uncropped cards)."""
    valid = [p for p in paths if p and os.path.exists(p)]
    if len(valid) < 2:
        return None
    n = min(3, len(valid))
    max_panel_w = (w - gap * (n - 1)) // n
    side = min(max_panel_w, h - 16)
    total_w = side * n + gap * (n - 1)
    start_x = (w - total_w) // 2
    start_y = (h - side) // 2
    canvas = Image.new("RGB", (w, h), bg_rgb)
    cd = ImageDraw.Draw(canvas)
    shadow_col = (220, 220, 226) if sum(bg_rgb) > 400 else (24, 24, 28)
    border_col = (212, 212, 216) if sum(bg_rgb) > 400 else (56, 56, 64)
    for i in range(n):
        im = Image.open(valid[i]).convert("RGB").resize((side, side), Image.Resampling.LANCZOS)
        px = start_x + i * (side + gap)
        py = start_y
        cd.rectangle([(px + 4, py + 6), (px + side + 4, py + side + 6)], fill=shadow_col)
        canvas.paste(im, (px, py))
        cd.rectangle([(px, py), (px + side - 1, py + side - 1)], outline=border_col, width=1)
    return canvas


def infer_editorial_direction(style: str, title: str, badge: str) -> str:
    st = (style or "").upper()
    blob = f"{st} {title} {badge}".lower()
    if st in ("APPLE_MINIMAL", "NORDIC_ACADEMIC", "WEBSITE_UMKM", "WEBSITE_PORTFOLIO") or any(
        k in blob for k in ("apple", "launch", "cv ats", "harvard", "worksheet", "website", "kazeplay studio", "gratis")
    ):
        return "APPLE_MINIMAL"
    if st in ("LINEAR_OBSIDIAN",) or any(k in blob for k in ("sultan", "all-access", "37 template", "obsidian", "bundle")):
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
    """Render 1080x1080 anti-AI editorial artwork across 6 genuinely different studio aesthetics."""
    mode = (direction or "APPLE_MINIMAL").upper()

    # =========================================================================
    # 1. APPLE_MINIMAL — Pure #F5F5F7 Gallery Canvas, Huge Asymmetric Black Type, Clean Framed Preview
    # =========================================================================
    if mode == "APPLE_MINIMAL":
        bg = (245, 245, 247)
        ink = (10, 10, 11)
        mut = (102, 102, 110)
        rule = (212, 212, 216)
        img = Image.new("RGB", (1080, 1080), bg)
        d = ImageDraw.Draw(img)

        # Top minimal architectural header strip
        draw_kaze_mark(d, 76, 68, 38, ink)
        d.text((130, 74), "KAZEPLAY", fill=ink, font=load_font(24, bold=True))
        tag_txt = (badge or "STUDIO EDITION").upper()[:32]
        tb = d.textbbox((0, 0), tag_txt, font=load_font(18, bold=True, mono=True))
        d.text((1004 - (tb[2] - tb[0]), 78), tag_txt, fill=mut, font=load_font(18, bold=True, mono=True))
        d.line([(76, 130), (1004, 130)], fill=rule, width=2)

        # Left-aligned oversized Apple display headline (generous whitespace!)
        y = 178
        hf = load_font(68, bold=True, serif=False)
        for ln in wrap_lines(d, title, hf, 920, 2):
            d.text((76, y), ln, fill=ink, font=hf)
            y += 78

        sf = load_font(28, bold=False)
        y += 14
        for ln in wrap_lines(d, subtitle, sf, 860, 2):
            d.text((76, y), ln, fill=mut, font=sf)
            y += 40

        # Clean crisp artwork window (supports single photo OR 3-panel real design triptych!)
        art_top = max(430, y + 34)
        art_h = 442
        art_w = 928
        if isinstance(art_path, (list, tuple)):
            photo = build_gallery_triptych(list(art_path), art_w, art_h, bg_rgb=bg, gap=18)
        else:
            photo = crop_cover(art_path or "", art_w, art_h)
        if photo is not None:
            if not isinstance(art_path, (list, tuple)):
                d.rounded_rectangle([(82, art_top + 10), (76 + art_w + 6, art_top + art_h + 14)], radius=18, fill=(224, 224, 229))
                mask = Image.new("L", (art_w, art_h), 0)
                ImageDraw.Draw(mask).rounded_rectangle([(0, 0), (art_w - 1, art_h - 1)], radius=16, fill=255)
                img.paste(photo, (76, art_top), mask)
            else:
                img.paste(photo, (76, art_top))
        else:
            d.rounded_rectangle([(76, art_top), (1004, art_top + art_h)], radius=16, fill=(235, 235, 240))

        # Bottom calm monochrome footer strip + pill CTA
        foot_y = 934
        d.line([(76, foot_y - 16), (1004, foot_y - 16)], fill=rule, width=2)
        d.text((76, foot_y + 12), "kazeplay.vercel.app", fill=ink, font=load_font(24, bold=True))
        d.text((76, foot_y + 44), "Edit di browser  •  QRIS Auto-Lunas 3 Detik", fill=mut, font=load_font(19, bold=False))

        cta_clean = (cta or "COBA SEKARANG")[:24]
        cf = load_font(23, bold=True)
        cb = d.textbbox((0, 0), cta_clean, font=cf)
        cw = min(420, (cb[2] - cb[0]) + 56)
        d.rounded_rectangle([(1004 - cw, foot_y + 6), (1004, foot_y + 68)], radius=31, fill=ink)
        d.text((1004 - cw + (cw - (cb[2] - cb[0])) // 2, foot_y + 22), cta_clean, fill=(255, 255, 255), font=cf)

        img = apply_subtle_grain(img, strength=5)

    # =========================================================================
    # 2. LINEAR_OBSIDIAN — Matte #09090B, 1px Precision Hairlines, Crisp White Pill, Spec Rows
    # =========================================================================
    elif mode == "LINEAR_OBSIDIAN":
        bg = (9, 9, 11)
        panel = (16, 16, 20)
        ink = (250, 250, 250)
        mut = (156, 163, 175)
        rule = (39, 39, 44)
        img = Image.new("RGB", (1080, 1080), bg)
        d = ImageDraw.Draw(img)

        # Architectural outer hairline frame (zero neon!)
        d.rectangle([(48, 48), (1032, 1032)], outline=rule, width=2)
        draw_kaze_mark(d, 86, 84, 36, ink)
        d.text((138, 90), "KAZEPLAY  /  PRO EDITION", fill=mut, font=load_font(20, bold=True, mono=True))
        d.text((878, 90), "2027", fill=mut, font=load_font(20, bold=True, mono=True))
        d.line([(48, 148), (1032, 148)], fill=rule, width=2)

        # Asymmetric 2-column upper hero: Left giant white display type, Right crisp cropped artwork
        y = 196
        d.text((86, y), (badge or "ALL-ACCESS").upper()[:30], fill=(212, 212, 216), font=load_font(19, bold=True, mono=True))
        y += 42
        hf = load_font(66, bold=True, serif=False)
        for ln in wrap_lines(d, title, hf, 540, 3):
            d.text((86, y), ln, fill=ink, font=hf)
            y += 74

        # Right clean framed vertical specimen tile (or crisp exact-square 2x2 showcase collage!)
        if isinstance(art_path, (list, tuple)) and len(art_path) >= 4:
            gap_m = 12
            side = 166
            base_x = 648
            base_y = 204
            for mi, mp in enumerate(art_path[:4]):
                if mp and os.path.exists(mp):
                    tile = Image.open(mp).convert("RGB").resize((side, side), Image.Resampling.LANCZOS)
                    tx = base_x + (mi % 2) * (side + gap_m)
                    ty = base_y + (mi // 2) * (side + gap_m)
                    img.paste(tile, (tx, ty))
                    d.rectangle([(tx, ty), (tx + side - 1, ty + side - 1)], outline=(63, 63, 70), width=1)
        else:
            photo = crop_cover(art_path or "", 330, 380)
            if photo is not None:
                img.paste(photo, (662, 194))
                d.rectangle([(662, 194), (992, 574)], outline=(63, 63, 70), width=2)

        # Clean subtitle under headline
        y = max(y + 16, 466)
        for ln in wrap_lines(d, subtitle, load_font(25, bold=False), 540, 3):
            d.text((86, y), ln, fill=mut, font=load_font(25, bold=False))
            y += 35

        # Minimalist 3-column 1px-divided architectural spec bar (Vercel/Linear style!)
        bar_y = 636
        d.line([(48, bar_y), (1032, bar_y)], fill=rule, width=2)
        d.line([(48, bar_y + 156), (1032, bar_y + 156)], fill=rule, width=2)
        specs = [
            ("01", "37+ PAKET", "Event, CV, Cafe, Web"),
            ("02", "EDIT DI WEB", "PNG, PDF A4, PPTX"),
            ("03", "SEKALI BAYAR", "Auto-Update Bulanan"),
        ]
        col_w = (1032 - 48) // 3
        for idx, (num, head, desc) in enumerate(specs):
            cx1 = 48 + idx * col_w
            if idx > 0:
                d.line([(cx1, bar_y), (cx1, bar_y + 156)], fill=rule, width=2)
            d.text((cx1 + 32, bar_y + 24), num, fill=mut, font=load_font(18, bold=True, mono=True))
            d.text((cx1 + 32, bar_y + 56), head, fill=ink, font=load_font(26, bold=True))
            d.text((cx1 + 32, bar_y + 98), desc, fill=mut, font=load_font(20, bold=False))

        # High-contrast crisp monochrome solid white CTA block
        d.rounded_rectangle([(86, 846), (620, 932)], radius=43, fill=ink)
        cta_t = (cta or "AKSES SEKARANG")[:28]
        cf = load_font(28, bold=True)
        cb = d.textbbox((0, 0), cta_t, font=cf)
        d.text((86 + (534 - (cb[2] - cb[0])) // 2, 872), cta_t, fill=bg, font=cf)

        d.text((662, 862), "kazeplay.vercel.app", fill=ink, font=load_font(24, bold=True))
        d.text((662, 898), "QRIS Auto-Lunas 3 Detik", fill=mut, font=load_font(19, bold=False))
        d.text((86, 976), "DESIGNED WITH RESTRAINT  •  ZERO AI CLUTTER", fill=(113, 113, 122), font=load_font(17, bold=True, mono=True))
        img = apply_subtle_grain(img, strength=7)

    # =========================================================================
    # 3. A24_CINEMA — Full-Bleed Atmospheric Poster, 35mm Grain, Zero Box, Sculptural Lower Serif
    # =========================================================================
    elif mode == "A24_CINEMA":
        photo = crop_cover(art_path or "", 1080, 1080)
        if photo is None:
            photo = Image.new("RGB", (1080, 1080), (14, 14, 17))
        base = photo.convert("RGBA")
        scrim = Image.new("RGBA", (1080, 1080), (0, 0, 0, 0))
        sd = ImageDraw.Draw(scrim)
        # Organic cinematic top + lower-half gradient scrim (NO box, NO colored stroke!)
        for row in range(240):
            sd.line([(0, row), (1080, row)], fill=(8, 8, 10, int(150 * (1 - row / 240.0))))
        for row in range(620):
            alpha = int(238 * ((row / 620.0) ** 1.35))
            sd.line([(0, 460 + row), (1080, 460 + row)], fill=(8, 8, 10, alpha))
        img = Image.alpha_composite(base, scrim).convert("RGB")
        d = ImageDraw.Draw(img)

        # Quiet A24-style top billing line
        draw_kaze_mark(d, 72, 62, 34, (255, 255, 255))
        b_up = (badge or "KAZEPLAY EDITORIAL SERIES").upper()[:34]
        bb = d.textbbox((0, 0), b_up, font=load_font(18, bold=True, mono=True))
        d.text((1008 - (bb[2] - bb[0]), 69), b_up, fill=(228, 228, 231), font=load_font(18, bold=True, mono=True))

        # Sculptural oversized editorial serif title floating cleanly in the lower half
        hf = load_font(78, bold=True, serif=True)
        lines = wrap_lines(d, title, hf, 920, 2)
        y = 586 if len(lines) == 2 else 646
        for ln in lines:
            d.text((72, y), ln, fill=(255, 255, 255), font=hf)
            y += 88

        # Razor-thin 1px horizontal film rule
        d.line([(72, y + 18), (1008, y + 18)], fill=(255, 255, 255), width=2)
        y += 42

        # Left subcopy + Right clean pill CTA
        for ln in wrap_lines(d, subtitle, load_font(25, bold=False), 570, 2):
            d.text((72, y), ln, fill=(212, 212, 216), font=load_font(25, bold=False))
            y += 36

        cta_t = (cta or "BUKA STUDIO")[:24]
        cf = load_font(22, bold=True)
        cb = d.textbbox((0, 0), cta_t, font=cf)
        cw = min(340, (cb[2] - cb[0]) + 48)
        d.rounded_rectangle([(1008 - cw, 822), (1008, 886)], radius=32, fill=(255, 255, 255))
        d.text((1008 - cw + (cw - (cb[2] - cb[0])) // 2, 840), cta_t, fill=(10, 10, 11), font=cf)

        # Authentic cinema bottom metadata credit bar
        d.line([(72, 958), (1008, 958)], fill=(70, 70, 76), width=1)
        d.text((72, 980), "KAZEPLAY STUDIO  •  EDITION 2027", fill=(161, 161, 170), font=load_font(17, bold=True, mono=True))
        rt = "KAZEPLAY.VERCEL.APP"
        rb = d.textbbox((0, 0), rt, font=load_font(17, bold=True, mono=True))
        d.text((1008 - (rb[2] - rb[0]), 980), rt, fill=(228, 228, 231), font=load_font(17, bold=True, mono=True))
        img = apply_subtle_grain(img, strength=10)

    # =========================================================================
    # 4. KINFOLK_PAPER — Archival Unbleached Linen #F4F0E6, Crisp Upper Crop, Serene Editorial Type
    # =========================================================================
    elif mode == "KINFOLK_PAPER":
        paper = (244, 240, 230)
        ink = (24, 42, 33)
        mut = (95, 107, 98)
        gold = (168, 128, 66)
        rule = (214, 206, 190)
        img = Image.new("RGB", (1080, 1080), paper)
        d = ImageDraw.Draw(img)

        # Fine letterpress outer margin border (1px — museum book feel!)
        d.rectangle([(42, 42), (1038, 1038)], outline=rule, width=2)
        draw_kaze_mark(d, 80, 74, 30, ink)
        b_up = (badge or "KINFOLK EDITION").upper()[:36]
        bb = d.textbbox((0, 0), b_up, font=load_font(17, bold=True, mono=True))
        d.text((1000 - (bb[2] - bb[0]), 78), b_up, fill=gold, font=load_font(17, bold=True, mono=True))

        # Top serene unframed editorial photographic window (sharp 0px corners like real magazine!)
        photo = crop_cover(art_path or "", 920, 440)
        if photo is not None:
            img.paste(photo, (80, 132))
        else:
            d.rectangle([(80, 132), (1000, 572)], fill=(230, 224, 212))

        # Generous whitespace + calm centered or asymmetric serif title below photo
        y = 616
        hf = load_font(60, bold=True, serif=True)
        for ln in wrap_lines(d, title, hf, 900, 2):
            lb = d.textbbox((0, 0), ln, font=hf)
            d.text((540 - (lb[2] - lb[0]) // 2, y), ln, fill=ink, font=hf)
            y += 72

        d.line([(460, y + 12), (620, y + 12)], fill=gold, width=2)
        y += 36
        sf = load_font(25, bold=False)
        for ln in wrap_lines(d, subtitle, sf, 780, 2):
            lb = d.textbbox((0, 0), ln, font=sf)
            d.text((540 - (lb[2] - lb[0]) // 2, y), ln, fill=mut, font=sf)
            y += 36

        # Calm editorial solid forest CTA bar + crisp bottom credit
        cta_t = (cta or "EDIT TEMPLATE SEKARANG")[:32]
        cf = load_font(23, bold=True)
        cb = d.textbbox((0, 0), cta_t, font=cf)
        cw = min(560, (cb[2] - cb[0]) + 72)
        d.rectangle([(540 - cw // 2, 878), (540 + cw // 2, 942)], fill=ink)
        d.text((540 - (cb[2] - cb[0]) // 2, 896), cta_t, fill=paper, font=cf)

        ft = "KAZEPLAY.VERCEL.APP  •  SIAP EDIT & CETAK A4"
        fb = d.textbbox((0, 0), ft, font=load_font(16, bold=True, mono=True))
        d.text((540 - (fb[2] - fb[0]) // 2, 976), ft, fill=mut, font=load_font(16, bold=True, mono=True))
        img = apply_subtle_grain(img, strength=7)

    # =========================================================================
    # 5. TOKYO_CAFE — Specialty Roaster Paper Menu (Asymmetric Top Photo + Dotted Menu Table)
    # =========================================================================
    elif mode == "TOKYO_CAFE":
        cream = (246, 241, 231)
        espresso = (35, 24, 18)
        mut = (112, 92, 79)
        terra = (186, 74, 38)
        rule = (217, 206, 191)
        img = Image.new("RGB", (1080, 1080), cream)
        d = ImageDraw.Draw(img)

        # Left column editorial title + Right square specialty coffee photo inset
        draw_kaze_mark(d, 74, 72, 32, espresso)
        d.text((120, 77), (badge or "ARTISAN ROASTERY").upper()[:24], fill=terra, font=load_font(17, bold=True, mono=True))

        y = 144
        hf = load_font(56, bold=True, serif=True)
        for ln in wrap_lines(d, title, hf, 480, 3):
            d.text((74, y), ln, fill=espresso, font=hf)
            y += 66

        y += 14
        for ln in wrap_lines(d, subtitle, load_font(23, bold=False), 460, 3):
            d.text((74, y), ln, fill=mut, font=load_font(23, bold=False))
            y += 33

        # Crisp square photo on right
        photo = crop_cover(art_path or "", 408, 408)
        if photo is not None:
            img.paste(photo, (598, 72))
            d.rectangle([(598, 72), (1006, 480)], outline=rule, width=2)

        # Authentic physical café menu list with hairline dividers & prices
        d.line([(74, 526), (1006, 526)], fill=espresso, width=3)
        d.text((74, 544), "SIGNATURE MENU  /  EDITABLE PRICELIST", fill=terra, font=load_font(18, bold=True, mono=True))
        rows = [
            ("Es Kopi Susu Gula Aren", "Signature house blend & aren", "18K"),
            ("Ceremonial Matcha Latte", "Uji matcha & oat / fresh milk", "24K"),
            ("Warm Butter Croissant", "Baked fresh every morning", "22K"),
            ("Bundling Kopi + Pastry", "Hemat untuk dine-in & WA order", "35K"),
        ]
        ry = 592
        for m_name, m_desc, m_pr in rows:
            d.text((74, ry), m_name, fill=espresso, font=load_font(26, bold=True))
            d.text((74, ry + 32), m_desc, fill=mut, font=load_font(18, bold=False))
            pb = d.textbbox((0, 0), m_pr, font=load_font(28, bold=True, mono=True))
            d.text((1006 - (pb[2] - pb[0]), ry + 6), m_pr, fill=terra, font=load_font(28, bold=True, mono=True))
            d.line([(74, ry + 66), (1006, ry + 66)], fill=rule, width=1)
            ry += 78

        # Clean espresso footer strip
        d.rectangle([(74, 926), (640, 996)], fill=espresso)
        cta_t = (cta or "EDIT MENU INI DI BROWSER")[:30]
        cf = load_font(23, bold=True)
        cb = d.textbbox((0, 0), cta_t, font=cf)
        d.text((74 + (566 - (cb[2] - cb[0])) // 2, 946), cta_t, fill=cream, font=cf)

        d.text((674, 938), "kazeplay.vercel.app", fill=espresso, font=load_font(22, bold=True))
        d.text((674, 968), "Siap Cetak A4 & IG Feed", fill=mut, font=load_font(18, bold=False))
        img = apply_subtle_grain(img, strength=7)

    # =========================================================================
    # 6. VCT_BRUTALIST — Sharp 0px Corners, Matte Carbon #0C0C0E, Crimson Diagonal Slash, Data Grid
    # =========================================================================
    else:
        carbon = (12, 12, 14)
        ink = (250, 250, 250)
        mut = (161, 161, 170)
        crimson = (220, 38, 38)
        rule = (45, 45, 52)
        img = Image.new("RGB", (1080, 1080), carbon)
        d = ImageDraw.Draw(img)

        # Sharp diagonal structural crimson band top-right (zero soft bubbles!)
        d.polygon([(760, 0), (1080, 0), (1080, 410), (930, 410)], fill=crimson)
        # Artwork panel neatly framed on right side below slash
        photo = crop_cover(art_path or "", 350, 350)
        if photo is not None:
            img.paste(photo, (658, 120))
            d.rectangle([(658, 120), (1008, 470)], outline=ink, width=2)

        # Top broadcast header
        draw_kaze_mark(d, 72, 68, 34, ink)
        d.text((122, 74), "KAZEPLAY  //  BROADCAST KIT", fill=mut, font=load_font(19, bold=True, mono=True))

        # Brutalist tag block (0px radius!)
        tag_t = (badge or "OPEN REGISTRATION").upper()[:28]
        tf = load_font(20, bold=True, mono=True)
        tb = d.textbbox((0, 0), tag_t, font=tf)
        d.rectangle([(72, 152), (108 + (tb[2] - tb[0]), 198)], fill=crimson)
        d.text((90, 163), tag_t, fill=ink, font=tf)

        # Massive tight condensed uppercase display type
        y = 224
        hf = load_font(68, bold=True, serif=False)
        for ln in wrap_lines(d, title.upper(), hf, 550, 3):
            d.text((72, y), ln, fill=ink, font=hf)
            y += 74

        y = max(y + 18, 496)
        for ln in wrap_lines(d, subtitle, load_font(26, bold=False), 920, 2):
            d.text((72, y), ln, fill=mut, font=load_font(26, bold=False))
            y += 38

        # Sharp 0px 3-column broadcast data bar
        grid_y = 640
        d.rectangle([(72, grid_y), (1008, grid_y + 150)], outline=rule, width=2)
        cols = [("01 / FORMAT", "IG + STORY + PPT"), ("02 / EDITING", "INSTAN DI HP"), ("03 / PAYMENT", "QRIS 3 DETIK")]
        cw = (1008 - 72) // 3
        for idx, (k, v) in enumerate(cols):
            cx1 = 72 + idx * cw
            if idx > 0:
                d.line([(cx1, grid_y), (cx1, grid_y + 150)], fill=rule, width=2)
            d.text((cx1 + 26, grid_y + 28), k, fill=crimson if idx == 0 else mut, font=load_font(18, bold=True, mono=True))
            d.text((cx1 + 26, grid_y + 72), v, fill=ink, font=load_font(28, bold=True))

        # Sharp full-width high-contrast footer CTA
        d.rectangle([(72, 842), (1008, 932)], fill=ink)
        cta_t = (cta or "BUKA KAZEPLAY.VERCEL.APP").upper()[:36]
        cf = load_font(30, bold=True)
        cb = d.textbbox((0, 0), cta_t, font=cf)
        d.text((540 - (cb[2] - cb[0]) // 2, 868), cta_t, fill=carbon, font=cf)

        d.text((72, 976), "KAZEPLAY.VERCEL.APP", fill=ink, font=load_font(20, bold=True, mono=True))
        rt = "ZERO CANVA PRO  •  HD READY"
        rb = d.textbbox((0, 0), rt, font=load_font(18, bold=True, mono=True))
        d.text((1008 - (rb[2] - rb[0]), 978), rt, fill=mut, font=load_font(18, bold=True, mono=True))
        img = apply_subtle_grain(img, strength=8)

    ext = os.path.splitext(out_path)[1].lower()
    if ext in (".jpg", ".jpeg"):
        img.save(out_path, format="JPEG", quality=92, optimize=True)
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
    """Render clean full-bleed A24 / Apple 1080x1920 vertical poster (NO bordered frosted glass box!)."""
    photo = crop_cover(art_path or "", 1080, 1920)
    if photo is None:
        photo = Image.new("RGB", (1080, 1920), (10, 10, 12))
    base = photo.convert("RGBA")
    scrim = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for row in range(420):
        sd.line([(0, row), (1080, row)], fill=(8, 8, 10, int(170 * (1 - row / 420.0))))
    for row in range(1060):
        alpha = int(244 * ((row / 1060.0) ** 1.25))
        sd.line([(0, 860 + row), (1080, 860 + row)], fill=(8, 8, 10, alpha))
    img = Image.alpha_composite(base, scrim).convert("RGB")
    d = ImageDraw.Draw(img)

    # Top TikTok/Reels safe header (y >= 240)
    draw_kaze_mark(d, 76, 250, 38, (255, 255, 255))
    d.text((130, 257), "KAZEPLAY STUDIO", fill=(228, 228, 231), font=load_font(22, bold=True, mono=True))

    # Editorial lower-middle typography inside safe zone (x=76..940, y=940..1540)
    d.text((76, 930), (badge or "EDITORIAL DROP").upper()[:34], fill=(212, 212, 216), font=load_font(22, bold=True, mono=True))
    y = 978
    hf = load_font(82, bold=True, serif=True)
    for ln in wrap_lines(d, title, hf, 860, 3):
        d.text((76, y), ln, fill=(255, 255, 255), font=hf)
        y += 94

    d.line([(76, y + 18), (940, y + 18)], fill=(255, 255, 255), width=2)
    y += 46
    for ln in wrap_lines(d, subtitle, load_font(30, bold=False), 850, 3):
        d.text((76, y), ln, fill=(212, 212, 216), font=load_font(30, bold=False))
        y += 44

    # Clean solid white Apple pill CTA inside bottom safe zone
    cta_y = max(y + 44, 1410)
    cta_y = min(cta_y, 1470)
    cta_t = (cta or "COBA DI KAZEPLAY.VERCEL.APP")[:30]
    cf = load_font(30, bold=True)
    cb = d.textbbox((0, 0), cta_t, font=cf)
    d.rounded_rectangle([(76, cta_y), (940, cta_y + 92)], radius=46, fill=(255, 255, 255))
    d.text((76 + (864 - (cb[2] - cb[0])) // 2, cta_y + 26), cta_t, fill=(10, 10, 11), font=cf)

    d.text((76, cta_y + 114), "kazeplay.vercel.app  •  Edit Langsung di HP", fill=(161, 161, 170), font=load_font(22, bold=True, mono=True))
    img = apply_subtle_grain(img, strength=9)
    img.save(out_path, format="PNG", compress_level=4)
    return out_path
