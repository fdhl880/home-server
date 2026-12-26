"""
KAZEPLAY Full HD (1920x1080 & 1080x1920) Motion Films & Studio-Mastered Stereo Foley Engine.
Provides:
  1. `synth_studio_mastered_wav`: 44.1kHz STEREO warm felt-Rhodes chord bed + filtered pink-noise
     air whooshes + damped woody mechanical clicks + warm pentatonic kalimba pops (ZERO harsh beeps!)
  2. `render_keynote_commerce_frame`: 16s Apple x Amazon Keynote Showcase (Ref 2 @alianimator6)
     adapted 1-to-1 to KazePlay #FAF9F6 / #0E0E10 / #9A7640 luxury aesthetic.
  3. `render_picasso_gallery_frame`: 14s Picasso x Ikko Tanaka x Studio Dumbar x Swiss Op-Art Reel.
"""
from __future__ import annotations

import math
import random
import struct
import wave
from typing import Any, Dict, List, Tuple


def _clamp01(x: float) -> float:
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def _ease_out_expo(x: float) -> float:
    t = _clamp01(x)
    return 1.0 if t >= 1.0 else 1.0 - (2.0 ** (-10.0 * t))


def _ease_out_cubic(x: float) -> float:
    t = _clamp01(x)
    return 1.0 - ((1.0 - t) ** 3)


def _ease_in_out_cubic(x: float) -> float:
    t = _clamp01(x)
    return 4.0 * t * t * t if t < 0.5 else 1.0 - ((-2.0 * t + 2.0) ** 3) / 2.0


def _ease_out_back(x: float, o: float = 1.5) -> float:
    t = _clamp01(x)
    c3 = o + 1.0
    return 1.0 + c3 * ((t - 1.0) ** 3) + o * ((t - 1.0) ** 2)


def _lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * _clamp01(t)


def synth_studio_mastered_wav(
    out_wav: str,
    duration_sec: float = 14.0,
    preset: str = "keynote_commerce",
    sample_rate: int = 44100,
) -> str:
    """
    Generate warm 44.1kHz STEREO studio-mastered commercial audio:
      - Lush felt-piano / warm Rhodes Dm9 -> G13 -> Cmaj9 -> A7sus4 stereo chord bed
      - Filtered pink-noise silky air whooshes (zero sine sirens!)
      - Damped woody mechanical clicks & warm pentatonic kalimba marimba notes
      - Gentle soft-clipped warmth + clean fade-in / fade-out
    """
    total = int(duration_sec * sample_rate)
    scale = duration_sec / (16.0 if preset == "keynote_commerce" else 14.0)

    if preset == "keynote_commerce":
        pop_ts = [0.22 * scale, 0.72 * scale, 4.35 * scale, 13.70 * scale]
        key_ts = [6.85 * scale, 7.12 * scale, 7.36 * scale, 7.62 * scale, 7.90 * scale, 9.60 * scale, 11.85 * scale]
        whoosh_ts = [2.42 * scale, 8.80 * scale, 14.70 * scale]
        chime_t = 14.85 * scale
    elif preset == "picasso_gallery":
        pop_ts = [0.20 * scale, 3.25 * scale, 9.65 * scale]
        key_ts = [6.45 * scale, 10.10 * scale]
        whoosh_ts = [3.10 * scale, 6.30 * scale, 9.50 * scale]
        chime_t = 12.10 * scale
    elif preset == "bhinneka_heritage":
        pop_ts = [0.18 * scale, 3.30 * scale, 6.50 * scale, 9.50 * scale]
        key_ts = [9.75 * scale, 10.20 * scale, 10.65 * scale]
        whoosh_ts = [3.12 * scale, 6.32 * scale, 9.32 * scale]
        chime_t = 11.85 * scale
    elif preset == "agency_monolith":
        pop_ts = [0.20 * scale, 3.10 * scale, 6.35 * scale, 9.55 * scale]
        key_ts = [3.45 * scale, 3.95 * scale, 4.45 * scale, 4.95 * scale, 7.00 * scale]
        whoosh_ts = [2.92 * scale, 6.12 * scale, 9.32 * scale]
        chime_t = 11.85 * scale
    elif preset == "newyear_before_after":
        s15 = duration_sec / 15.0
        pop_ts = [0.10 * s15, 0.32 * s15, 0.54 * s15, 0.76 * s15, 0.98 * s15, 2.25 * s15, 12.70 * s15]
        key_ts = [5.60 * s15, 6.25 * s15, 6.85 * s15, 7.36 * s15, 10.15 * s15]
        whoosh_ts = [2.85 * s15, 4.78 * s15, 8.08 * s15, 11.00 * s15, 12.50 * s15]
        chime_t = 13.05 * s15
    elif preset == "agency_cuan_b2b":
        s15 = duration_sec / 15.0
        pop_ts = [0.12 * s15, 0.36 * s15, 0.60 * s15, 0.84 * s15, 2.35 * s15, 3.25 * s15, 4.05 * s15, 12.90 * s15]
        key_ts = [9.25 * s15, 9.75 * s15, 10.18 * s15, 10.68 * s15]
        whoosh_ts = [2.18 * s15, 5.18 * s15, 8.58 * s15, 11.28 * s15, 12.78 * s15]
        chime_t = 13.15 * s15
    else:
        pop_ts = [0.15 * scale, 0.42 * scale, 0.68 * scale, 0.94 * scale]
        key_ts = [2.25 * scale, 8.15 * scale, 9.15 * scale]
        whoosh_ts = [4.25 * scale, 6.00 * scale]
        chime_t = 11.40 * scale

    chords = [
        (146.83, 220.00, 261.63, 329.63, 392.00),
        (196.00, 246.94, 329.63, 392.00, 440.00),
        (130.81, 196.00, 246.94, 293.66, 329.63),
        (110.00, 164.81, 220.00, 293.66, 329.63),
    ]
    kalimba_notes = (523.25, 587.33, 659.25, 783.99, 880.00)
    beat_sec = 0.50  # silky 120 BPM editorial groove

    # Precompute smooth pink-noise state for silky air whooshes & brushed off-beat shaker
    rng = random.Random(2027)
    lp_n1 = 0.0
    lp_n2 = 0.0
    lp_l = 0.0
    lp_r = 0.0
    buf = bytearray(total * 4)  # 16-bit stereo (2ch * 2 bytes)
    two_pi = 2.0 * math.pi

    for i in range(total):
        t = i / sample_rate
        bar_pos = t % (beat_sec * 4.0)
        beat_idx = int(t / beat_sec)
        beat_pos = (t % beat_sec) / beat_sec
        chord = chords[int(t / (beat_sec * 4.0)) % len(chords)]

        # 1. Warm Stereo Felt-Rhodes Chord Bed (gentle attack, natural exponential piano decay, stereo detune)
        chord_env = min(1.0, bar_pos / 0.035) * math.exp(-bar_pos * 0.85)
        pad_l = 0.0
        pad_r = 0.0
        for fi, freq in enumerate(chord):
            ph = two_pi * freq * t
            # Warm fundamental + subtle 2nd harmonic
            v_l = math.sin(ph + fi * 0.12) + 0.16 * math.sin(ph * 2.0) * math.exp(-bar_pos * 2.4)
            v_r = math.sin(ph * 1.0014 - fi * 0.12) + 0.16 * math.sin(ph * 2.002) * math.exp(-bar_pos * 2.4)
            pad_l += v_l
            pad_r += v_r
        pad_l *= 0.038 * chord_env
        pad_r *= 0.038 * chord_env

        # 2. Soft Deep Studio Heartbeat Sub-Pulse on beats 0 & 2
        kick = 0.0
        if beat_idx % 2 == 0:
            bt = t % beat_sec
            if bt < 0.16:
                kf = 42.0 + 48.0 * math.exp(-bt * 30.0)
                kick = math.sin(two_pi * kf * bt) * math.exp(-bt * 18.0) * (0.14 if beat_idx % 4 == 0 else 0.085)

        # Pink-weighted noise sample for organic foley & subtle brushed off-beat texture
        w = rng.uniform(-1.0, 1.0)
        lp_n1 = 0.82 * lp_n1 + 0.18 * w
        lp_n2 = 0.94 * lp_n2 + 0.06 * lp_n1
        band_n = lp_n1 - lp_n2

        # Soft brushed hi-hat whisper on off-beats
        shaker = 0.0
        if beat_idx % 2 == 1:
            bt = t % beat_sec
            if bt < 0.055:
                shaker = (w - lp_n1) * math.exp(-bt * 55.0) * 0.032

        sig_l = pad_l + kick + shaker * 0.85
        sig_r = pad_r + kick + shaker * 1.15

        # 3. Warm Kalimba / Felt-Marimba Melodic Pops (musical & clean!)
        for pidx, pt in enumerate(pop_ts):
            dt = t - pt
            if 0.0 <= dt < 0.28:
                nf = kalimba_notes[pidx % len(kalimba_notes)]
                env_p = min(1.0, dt / 0.006) * math.exp(-dt * 11.5)
                kal = (math.sin(two_pi * nf * dt) + 0.22 * math.sin(two_pi * nf * 2.0 * dt) * math.exp(-dt * 24.0)) * env_p * 0.14
                pan = 0.42 if pidx % 2 == 0 else 0.58
                sig_l += kal * (1.0 - pan * 0.35)
                sig_r += kal * (0.65 + pan * 0.35)

        # 4. Damped Woody Mechanical Key / Tactile Tap Foley
        for kt in key_ts:
            dt = t - kt
            if 0.0 <= dt < 0.032:
                env_k = math.exp(-dt * 110.0)
                wood = (math.sin(two_pi * 360.0 * dt) * 0.55 + band_n * 1.45) * env_k * 0.18
                sig_l += wood
                sig_r += wood * 0.95

        # 5. Silky Filtered Air-Whoosh (band-limited pink noise swell — ZERO sine siren!)
        for wt in whoosh_ts:
            dt = t - wt
            if 0.0 <= dt < 0.38:
                wh_env = math.sin(math.pi * dt / 0.38) ** 1.6
                whoosh = band_n * wh_env * 0.36
                sig_l += whoosh * (1.15 - 0.3 * (dt / 0.38))
                sig_r += whoosh * (0.85 + 0.3 * (dt / 0.38))

        # 6. Lush Felt-Piano Cmaj9 Shimmer Finale
        dt_c = t - chime_t
        if 0.0 <= dt_c < 1.35:
            for ci, cf in enumerate((261.63, 329.63, 392.00, 493.88, 587.33, 783.99)):
                d2 = dt_c - ci * 0.052
                if d2 >= 0.0:
                    ev = min(1.0, d2 / 0.012) * math.exp(-d2 * 2.6)
                    note = (math.sin(two_pi * cf * d2) + 0.14 * math.sin(two_pi * cf * 2.0 * d2) * math.exp(-d2 * 8.0)) * ev * 0.075
                    sig_l += note * (1.05 if ci % 2 == 0 else 0.92)
                    sig_r += note * (0.92 if ci % 2 == 0 else 1.05)

        # Gentle 1-pole warmth smoothing + fade-in/out + soft saturation
        lp_l = 0.32 * lp_l + 0.68 * sig_l
        lp_r = 0.32 * lp_r + 0.68 * sig_r
        m_env = 1.0
        if t < 0.18:
            m_env = t / 0.18
        elif t > duration_sec - 0.55:
            m_env = max(0.0, (duration_sec - t) / 0.55)

        out_l = math.tanh(lp_l * m_env * 1.15) * 0.90
        out_r = math.tanh(lp_r * m_env * 1.15) * 0.90
        struct.pack_into("<hh", buf, i * 4, int(out_l * 32767), int(out_r * 32767))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(bytes(buf))
    return out_wav


def _draw_mini_art_pil(dr, x: int, y: int, w: int, h: int, kind: int):
    """Crisp miniature museum fine-art poster tile painted cleanly in Pillow."""
    if kind == 0:
        dr.rectangle([(x, y), (x + w, y + h)], fill=(243, 238, 226))
        bx, bw, bh = x + int(w * 0.48), int(w * 0.24), int(h * 0.28)
        dr.rectangle([(bx, y + int(h * 0.08)), (bx + bw, y + int(h * 0.08) + bh)], fill=(15, 49, 36))
        dr.pieslice([(bx, y + int(h * 0.08) + bh - bw // 2), (bx + bw, y + int(h * 0.08) + bh + bw // 2)], 180, 360, fill=(201, 164, 92))
        dr.rectangle([(bx + bw, y + int(h * 0.08)), (bx + bw * 2, y + int(h * 0.08) + bh)], fill=(181, 74, 40))
        dr.rectangle([(bx, y + int(h * 0.36)), (bx + bw, y + int(h * 0.36) + bh)], fill=(20, 20, 22))
        dr.rectangle([(bx + bw, y + int(h * 0.36)), (bx + bw * 2, y + int(h * 0.36) + bh)], fill=(15, 49, 36))
        dr.ellipse([(bx + bw + int(bw * 0.2), y + int(h * 0.36) + int(bh * 0.2)), (bx + bw * 2 - int(bw * 0.2), y + int(h * 0.36) + bh - int(bh * 0.2))], fill=(243, 238, 226))
        dr.rectangle([(bx, y + int(h * 0.64)), (bx + bw, y + int(h * 0.64) + bh)], fill=(201, 164, 92))
        dr.rectangle([(bx + bw, y + int(h * 0.64)), (bx + bw * 2, y + int(h * 0.64) + bh)], fill=(181, 74, 40))
    elif kind == 1:
        dr.rectangle([(x, y), (x + w, y + h)], fill=(8, 25, 19))
        cx0, cy0 = x + w // 2, y + int(h * 0.45)
        for i in range(32):
            a = (i * math.pi * 2) / 32.0
            pk = abs(math.cos(a * 2)) ** 2.6
            ro = int(w * (0.16 + pk * 0.24))
            dr.line([(cx0 + int(math.cos(a) * w * 0.05), cy0 + int(math.sin(a) * w * 0.05)), (cx0 + int(math.cos(a) * ro), cy0 + int(math.sin(a) * ro))], fill=(212, 184, 134), width=max(1, w // 140))
        pts = [(cx0 + int(math.cos(i * math.pi / 4) * (w * 0.14 if i % 2 == 0 else w * 0.03)), cy0 + int(math.sin(i * math.pi / 4) * (w * 0.14 if i % 2 == 0 else w * 0.03))) for i in range(8)]
        dr.polygon(pts, fill=(250, 244, 228))
    elif kind == 2:
        dr.rectangle([(x, y), (x + w, y + h)], fill=(11, 11, 13))
        dr.rectangle([(x + int(w * 0.06), y + int(h * 0.34)), (x + int(w * 0.68), y + int(h * 0.56))], fill=(230, 50, 34))
        dr.rectangle([(x + int(w * 0.72), y + int(h * 0.22)), (x + int(w * 0.94), y + int(h * 0.68))], fill=(244, 240, 230))
        dr.rectangle([(x + int(w * 0.72), y + int(h * 0.22)), (x + int(w * 0.94), y + int(h * 0.27))], fill=(230, 50, 34))
    elif kind == 3:
        dr.rectangle([(x, y), (x + w, y + h)], fill=(242, 239, 231))
        dr.polygon([(x + int(w * 0.56), y + int(h * 0.08)), (x + int(w * 0.92), y + int(h * 0.08)), (x + int(w * 0.66), y + int(h * 0.60)), (x + int(w * 0.58), y + int(h * 0.60))], fill=(10, 10, 11))
        dr.polygon([(x + int(w * 0.76), y + int(h * 0.08)), (x + int(w * 0.82), y + int(h * 0.08)), (x + int(w * 0.52), y + int(h * 0.60)), (x + int(w * 0.46), y + int(h * 0.60))], fill=(217, 43, 43))
    else:
        dr.rectangle([(x, y), (x + w, y + h)], fill=(11, 11, 13))
        cx0, cy0, sz = x + w // 2, y + h // 2, int(w * 0.28)
        for dy, col, st in [(int(sz * 0.5), (21, 21, 26), (82, 82, 91)), (0, (30, 29, 26), (154, 118, 64)), (-int(sz * 0.5), (212, 184, 134), (250, 249, 246))]:
            pts = [(cx0, cy0 + dy - int(sz * 0.52)), (cx0 + sz, cy0 + dy), (cx0, cy0 + dy + int(sz * 0.52)), (cx0 - sz, cy0 + dy)]
            dr.polygon(pts, fill=col, outline=st)


def render_keynote_commerce_frame(
    fi: int,
    total_frames: int,
    W: int,
    H: int,
    *,
    clean_brand: str,
    clean_title: str,
    clean_cta: str,
):
    """Render 1 frame of Film 01: Apple x Amazon Keynote Showcase (16s Full HD 1920x1080 or 1080x1920)."""
    from PIL import Image, ImageDraw
    from core.editorial_renderer import load_font

    IVORY = (250, 249, 246)
    INK = (14, 14, 16)
    BRONZE = (154, 118, 64)
    MUT = (110, 108, 104)
    LINE = (228, 224, 216)

    L = (fi / float(max(1, total_frames))) * 16.0
    cx, cy = W // 2, H // 2
    is_wide = W >= H
    S = min(W, H) / 1080.0
    is_self = clean_brand.upper() == "KAZEPLAY"
    wordmark = "KAZEPLAY" if is_self else clean_brand.upper()[:12]

    im = Image.new("RGB", (W, H), IVORY)
    dr = ImageDraw.Draw(im)

    def draw_kaze_emblem_pil(x0: int, y0: int, sz: int):
        r = sz // 2
        dr.rounded_rectangle([(x0 - r, y0 - r), (x0 + r, y0 + r)], radius=max(6, int(sz * 0.24)), fill=INK, outline=(212, 184, 134), width=max(2, int(sz * 0.032)))
        u = sz * 0.56
        px = lambda nx: int(x0 - u / 2 + u * (nx - 22.5) / 55.0)
        py = lambda ny: int(y0 - u / 2 + u * (ny - 22.0) / 56.0)
        dr.polygon([(px(22.5), py(22)), (px(35), py(22)), (px(35), py(78)), (px(22.5), py(78))], fill=IVORY)
        dr.polygon([(px(62), py(22)), (px(77.5), py(22)), (px(56.8), py(50)), (px(77.5), py(78)), (px(62), py(78)), (px(41.3), py(50))], fill=IVORY)
        dr.polygon([(px(66.8), py(41.2)), (px(77.5), py(50)), (px(66.8), py(58.8))], fill=IVORY)

    def draw_wordmark(x0: int, y0: int, fsz: int, rule_p: float):
        # 100% Original KazePlay Architectural Lockup: Canonical [K] Emblem + KAZEPLAY + Brass Rule + Diamond Pin (ZERO Amazon smile!)
        mark_sz = int(fsz * 0.90)
        f_w = load_font(max(24, int(fsz * 0.72)), bold=True)
        tw = dr.textlength(wordmark, font=f_w)
        gap = int(fsz * 0.24)
        total_w = mark_sz + gap + int(tw)
        sx = x0 - total_w // 2
        draw_kaze_emblem_pil(sx + mark_sz // 2, y0, mark_sz)
        dr.text((sx + mark_sz + gap, int(y0 - f_w.size * 0.56)), wordmark, fill=INK, font=f_w)
        if rule_p > 0.03:
            rx0 = sx
            rx1 = sx + int(total_w * _clamp01(rule_p))
            ry = y0 + int(mark_sz * 0.68)
            dr.line([(rx0, ry), (rx1, ry)], fill=BRONZE, width=max(3, int(fsz * 0.032)))
            ds = max(6, int(fsz * 0.072))
            dr.polygon([(rx1 + ds, ry), (rx1, ry - ds), (rx1 - ds, ry), (rx1, ry + ds)], fill=BRONZE)

    def draw_phone(px: int, py: int, pw: int, ph: int, art_idx: int = 0, show_check: bool = False, typed: str = ""):
        dr.rounded_rectangle([(px, py), (px + pw, py + ph)], radius=int(50 * S), fill=(18, 18, 21), outline=(63, 63, 70), width=max(2, int(3 * S)))
        pad = int(14 * S)
        sx, sy, sw, sh = px + pad, py + pad, pw - pad * 2, ph - pad * 2
        dr.rounded_rectangle([(sx, sy), (sx + sw, sy + sh)], radius=int(40 * S), fill=(255, 255, 255))
        dr.rounded_rectangle([(px + pw // 2 - int(46 * S), sy + int(14 * S)), (px + pw // 2 + int(46 * S), sy + int(36 * S))], radius=int(11 * S), fill=INK)
        if typed:
            dr.rounded_rectangle([(sx + int(18 * S), sy + int(64 * S)), (sx + sw - int(18 * S), sy + int(112 * S))], radius=int(24 * S), fill=(242, 239, 233), outline=BRONZE, width=max(2, int(2 * S)))
            dr.text((sx + int(34 * S), sy + int(76 * S)), typed, fill=INK, font=load_font(max(14, int(18 * S)), bold=True))
            dr.rectangle([(sx, sy + sh - int(220 * S)), (sx + sw, sy + sh)], fill=(232, 229, 222))
        else:
            art_h = int(sw * 0.85) if not show_check else int(sw * 0.55)
            _draw_mini_art_pil(dr, sx + int(22 * S), sy + int(64 * S), sw - int(44 * S), art_h, art_idx)
            if show_check:
                cxc, cyc = sx + sw // 2, sy + int(sh * 0.62)
                dr.ellipse([(cxc - int(40 * S), cyc - int(40 * S)), (cxc + int(40 * S), cyc + int(40 * S))], fill=BRONZE)
                dr.line([(cxc - int(14 * S), cyc + int(2 * S)), (cxc - int(3 * S), cyc + int(14 * S)), (cxc + int(18 * S), cyc - int(12 * S))], fill=IVORY, width=max(3, int(6 * S)))
                f_ok = load_font(max(16, int(22 * S)), bold=True)
                ok_t = "Export Berhasil"
                dr.text((cxc - int(dr.textlength(ok_t, font=f_ok) / 2), cyc + int(56 * S)), ok_t, fill=INK, font=f_ok)
            else:
                dr.rounded_rectangle([(sx + int(22 * S), sy + sh - int(84 * S)), (sx + sw - int(22 * S), sy + sh - int(28 * S))], radius=int(26 * S), fill=INK)
                f_b = load_font(max(14, int(18 * S)), bold=True)
                bt = "Export Canva .PPTX"
                dr.text((sx + sw // 2 - int(dr.textlength(bt, font=f_b) / 2), sy + sh - int(66 * S)), bt, fill=IVORY, font=f_b)

    # Scene 1 (0–2.4s): Canonical [K] Monolith -> Bauhaus Geometric Tiles -> Original [K] KAZEPLAY Lockup
    if L < 2.4:
        if L < 0.55:
            p = _ease_out_back(L / 0.45)
            draw_kaze_emblem_pil(cx, cy, max(24, int(152 * S * p)))
        elif L < 1.15:
            p = _ease_out_cubic((L - 0.55) / 0.52)
            tiles = [(INK, -300), (BRONZE, -180), ((15, 49, 36), -60), ((181, 74, 40), 60), ((212, 184, 134), 180), (INK, 300)]
            for idx, (col, dx) in enumerate(tiles):
                tx = int(_lerp(cx, cx + dx * S, p))
                ty = int(cy + math.sin(p * math.pi + idx * 0.7) * 24 * S * (1 - p))
                sz = int((56 - (idx % 2) * 10) * S)
                dr.rounded_rectangle([(tx - sz // 2, ty - sz // 2), (tx + sz // 2, ty + sz // 2)], radius=int(10 * S), fill=col)
        else:
            p = (L - 1.15) / 1.25
            draw_wordmark(cx, cy - int(12 * S), int((144 if is_wide else 102) * S), _ease_out_expo((p - 0.14) / 0.52))
        return im

    pw, ph = int(385 * S), int(770 * S)
    phone_x = int(W * 0.10) if is_wide else cx - pw // 2
    phone_y = cy - ph // 2 if is_wide else int(H * 0.07)
    right_cx = int(W * 0.66) if is_wide else cx
    head_y = int(H * 0.165) if is_wide else int(H * 0.54)
    f_head = load_font(max(30, int((78 if is_wide else 58) * S)), bold=True)

    # Scene 2 (2.4–4.2s): Phone Spin Dock
    if L < 4.2:
        p = (L - 2.4) / 1.8
        dock = _ease_out_expo((p - 0.55) / 0.45)
        cur_pw = max(24, int(pw * max(0.14, abs(math.cos(_ease_in_out_cubic(p / 0.72) * math.pi * 2)))))
        cur_cx = int(_lerp(cx, phone_x + pw // 2, dock))
        dr.rounded_rectangle([(cur_cx - cur_pw // 2, phone_y), (cur_cx + cur_pw // 2, phone_y + ph)], radius=int(48 * S), fill=(24, 24, 28), outline=(140, 140, 148), width=max(2, int(3 * S)))
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=False)
        return im

    # Scene 3 (4.2–6.6s): "Temukan gayamu." + 6 Floating Art Cards
    if L < 6.6:
        p = (L - 4.2) / 2.4
        draw_phone(phone_x, phone_y, pw, ph, art_idx=0)
        ht = "Temukan gayamu." if is_self else "Tampil berkelas."
        dr.text((right_cx - int(dr.textlength(ht, font=f_head) / 2), head_y - int(40 * S)), ht, fill=INK, font=f_head)
        offs = [(-275, 210, 162), (0, 185, 174), (275, 215, 162), (-210, 440, 168), (45, 465, 180), (290, 430, 160)]
        for idx, (ox, oy, sz) in enumerate(offs):
            ap = _clamp01(_ease_out_back((p - idx * 0.05) / 0.35))
            sn = int(sz * S * ap)
            if sn > 16:
                _draw_mini_art_pil(dr, right_cx + int(ox * S * ap) - sn // 2, head_y + int(oy * S * ap) - sn // 2, sn, sn, idx)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=False)
        return im

    # Scene 4 (6.6–8.8s): "Ketik & Edit."
    if L < 8.8:
        p = (L - 6.6) / 2.2
        q = "poster seni idul adha" if is_self else f"promo {wordmark}"
        typed = q[:max(1, int(_clamp01(p / 0.65) * len(q)))]
        draw_phone(phone_x, phone_y, pw, ph, typed=typed)
        ht = "Ketik & Edit."[:max(1, int(_clamp01(p / 0.45) * 13))]
        hw = dr.textlength(ht, font=f_head)
        dr.text((right_cx - int(hw / 2), head_y - int(40 * S)), ht, fill=INK, font=f_head)
        dr.rectangle([(right_cx + int(hw / 2) + int(10 * S), head_y - int(44 * S)), (right_cx + int(hw / 2) + int(16 * S), head_y + int(42 * S))], fill=BRONZE)
        sz = int(340 * S * _ease_out_cubic(p / 0.5))
        if sz > 20:
            _draw_mini_art_pil(dr, right_cx - sz // 2, head_y + int(330 * S) - sz // 2, sz, sz, 0)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=False)
        return im

    # Scene 5 (8.8–11.4s): "Setiap palet."
    if L < 11.4:
        p = (L - 8.8) / 2.6
        aidx = min(3, int(p * 4))
        lbl = ["Setiap sudut.", "Setiap palet.", "100% Vector.", "Siap Canva."][aidx]
        draw_phone(phone_x, phone_y, pw, ph, art_idx=aidx)
        dr.text((right_cx - int(dr.textlength(lbl, font=f_head) / 2), head_y - int(40 * S)), lbl, fill=INK, font=f_head)
        big = int((450 if is_wide else 360) * S)
        _draw_mini_art_pil(dr, right_cx - big // 2, head_y + int((295 if is_wide else 255) * S) - big // 2, big, big, aidx)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=False)
        return im

    # Scene 6 (11.4–13.6s): "Satu klik." + Notification Stack
    if L < 13.6:
        p = (L - 11.4) / 2.2
        draw_phone(phone_x, phone_y, pw, ph, art_idx=0, show_check=(p > 0.24))
        ht = "Satu klik."
        dr.text((right_cx - int(dr.textlength(ht, font=f_head) / 2), head_y - int(40 * S)), ht, fill=INK, font=f_head)
        notifs = [
            ("Export HD 1080p Selesai", "Canva Editable .PPTX & Vector .SVG siap edit.", 0.20),
            ("Lisensi Komersial Aktif", "Bebas watermark · siap cetak & posting 7 kanal.", 0.42),
            ("KazePlay Pro Pass · 30 Hari", "Buka semua 41+ karya seni, 21 event & 9 pro tools.", 0.62),
        ]
        nw, nh = int((620 if is_wide else 520) * S), int(110 * S)
        f_nt = load_font(max(16, int(22 * S)), bold=True)
        f_ns = load_font(max(13, int(16 * S)), bold=False)
        for ni, (nt, ns, dl) in enumerate(notifs):
            np = _clamp01(_ease_out_back((p - dl) / 0.28))
            if np > 0.05:
                ny = head_y + int(120 * S) + ni * (nh + int(20 * S)) + int((1 - np) * 40 * S)
                dr.rounded_rectangle([(right_cx - nw // 2, ny), (right_cx + nw // 2, ny + nh)], radius=int(22 * S), fill=(255, 255, 255), outline=LINE, width=max(1, int(2 * S)))
                dr.rounded_rectangle([(right_cx - nw // 2 + int(22 * S), ny + int(24 * S)), (right_cx - nw // 2 + int(84 * S), ny + int(86 * S))], radius=int(14 * S), fill=INK)
                dr.text((right_cx - nw // 2 + int(104 * S), ny + int(26 * S)), nt, fill=INK, font=f_nt)
                dr.text((right_cx - nw // 2 + int(104 * S), ny + int(62 * S)), ns, fill=MUT, font=f_ns)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=False)
        return im

    # Scene 7 (13.6–16.0s): Bento Collage -> Clean Closer
    p = (L - 13.6) / 2.4
    if p < 0.56:
        m = int(60 * S)
        gw, gh, gap = W - m * 2, H - m * 2, int(22 * S)
        top_h = int(gh * 0.68)
        bot_h = gh - top_h - gap
        c1 = int(gw * 0.34)
        c2 = int(gw * 0.34)
        c3 = gw - c1 - c2 - gap * 2
        dr.rounded_rectangle([(m, m), (m + c1, m + top_h)], radius=int(24 * S), fill=(255, 255, 255), outline=LINE, width=2)
        _draw_mini_art_pil(dr, m + int(24 * S), m + int(66 * S), c1 - int(48 * S), top_h - int(110 * S), 0)
        mid_h = (top_h - gap) // 2
        dr.rounded_rectangle([(m + c1 + gap, m), (m + c1 + gap + c2, m + mid_h)], radius=int(24 * S), fill=(255, 255, 255), outline=LINE, width=2)
        _draw_mini_art_pil(dr, m + c1 + gap + int(20 * S), m + int(20 * S), c2 - int(40 * S), mid_h - int(40 * S), 1)
        dr.rounded_rectangle([(m + c1 + gap, m + mid_h + gap), (m + c1 + gap + c2, m + top_h)], radius=int(24 * S), fill=(255, 255, 255), outline=LINE, width=2)
        dr.text((m + c1 + gap + int(32 * S), m + mid_h + gap + int(56 * S)), "4.9", fill=INK, font=load_font(max(32, int(82 * S)), bold=True))
        dr.text((m + c1 + gap + int(32 * S), m + mid_h + gap + int(156 * S)), "STANDAR STUDIO DUNIA", fill=BRONZE, font=load_font(max(12, int(16 * S)), bold=True, mono=True))
        dr.rounded_rectangle([(m + c1 + c2 + gap * 2, m), (m + gw, m + top_h)], radius=int(24 * S), fill=(255, 255, 255), outline=LINE, width=2)
        _draw_mini_art_pil(dr, m + c1 + c2 + gap * 2 + int(24 * S), m + int(24 * S), c3 - int(48 * S), top_h - int(48 * S), 4)
        dr.rounded_rectangle([(m, m + top_h + gap), (m + gw, m + gh)], radius=int(24 * S), fill=BRONZE)
        dr.text((m + int(42 * S), m + top_h + gap + int(bot_h * 0.34)), "Semua dalam satu studio.", fill=IVORY, font=load_font(max(24, int((52 if is_wide else 36) * S)), bold=True))
    else:
        fp = (p - 0.56) / 0.44
        draw_wordmark(cx, cy - int(36 * S), int((148 if is_wide else 108) * S), _ease_out_expo((fp - 0.1) / 0.45))
        f_sub = load_font(max(18, int((34 if is_wide else 26) * S)), bold=False)
        f_url = load_font(max(14, int(22 * S)), bold=True, mono=True)
        st = "Dari ide hingga karya kelas dunia."
        ut = clean_cta.lower()
        dr.text((cx - int(dr.textlength(st, font=f_sub) / 2), cy + int(145 * S)), st, fill=INK, font=f_sub)
        dr.text((cx - int(dr.textlength(ut, font=f_url) / 2), cy + int(202 * S)), ut, fill=BRONZE, font=f_url)
    return im


def render_picasso_gallery_frame(
    fi: int,
    total_frames: int,
    W: int,
    H: int,
    *,
    clean_brand: str,
    clean_title: str,
    clean_cta: str,
):
    """Render 1 frame of Film 03: Picasso x Ikko Tanaka x Studio Dumbar x Swiss Op-Art Museum Reel (14s HD)."""
    from PIL import Image, ImageDraw
    from core.editorial_renderer import load_font

    L = (fi / float(max(1, total_frames))) * 14.0
    cx, cy = W // 2, H // 2
    is_wide = W >= H
    S = min(W, H) / 1080.0
    is_self = clean_brand.upper() == "KAZEPLAY"

    if L < 3.2:
        p = L / 3.2
        im = Image.new("RGB", (W, H), (8, 25, 19))
        dr = ImageDraw.Draw(im)
        grow = _ease_out_expo(p / 0.55)
        for i in range(72):
            a = (i * math.pi * 2) / 72.0 + p * 0.3
            pk = abs(math.cos(a * 2)) ** 3.0
            r_in, r_out = 46 * S, (160 + pk * 250) * S * grow
            col = (245, 226, 176) if i % 9 == 0 else ((212, 184, 134) if i % 3 == 0 else (72, 92, 76))
            dr.line([(cx + int(math.cos(a) * r_in), cy - int(60 * S) + int(math.sin(a) * r_in)), (cx + int(math.cos(a) * r_out), cy - int(60 * S) + int(math.sin(a) * r_out))], fill=col, width=max(1, int((3 if i % 9 == 0 else 1.3) * S)))
        pts = [(cx + int(math.cos(i * math.pi / 4) * ((115 if i % 2 == 0 else 22) * S * grow)), cy - int(60 * S) + int(math.sin(i * math.pi / 4) * ((115 if i % 2 == 0 else 22) * S * grow))) for i in range(8)]
        dr.polygon(pts, fill=(250, 244, 228))
        ht = "Seni Mahal. Bukan Template." if is_self else clean_title[:30]
        f_h = load_font(max(32, int((88 if is_wide else 68) * S)), serif=True)
        dr.text((cx - int(dr.textlength(ht, font=f_h) / 2), H - int(190 * S)), ht, fill=(250, 244, 228), font=f_h)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    if L < 6.4:
        im = Image.new("RGB", (W, H), (243, 238, 226))
        dr = ImageDraw.Draw(im)
        sz = int((740 if is_wide else 700) * S)
        ax = int(W * 0.54) if is_wide else cx - sz // 2
        ay = cy - sz // 2 if is_wide else int(H * 0.38)
        _draw_mini_art_pil(dr, ax, ay, sz, sz, 0)
        tx, ty = int(W * 0.08), int(H * (0.28 if is_wide else 0.12))
        dr.text((tx, ty), "02 / IKKO TANAKA x PENTAGRAM", fill=(181, 74, 40), font=load_font(max(14, int(22 * S)), bold=True, mono=True))
        dr.text((tx, ty + int(48 * S)), "Setiap garis", fill=(15, 49, 36), font=load_font(max(36, int((104 if is_wide else 76) * S)), serif=True))
        dr.text((tx, ty + int((154 if is_wide else 124) * S)), "punya makna.", fill=(181, 74, 40), font=load_font(max(36, int((104 if is_wide else 76) * S)), serif=True, italic=True))
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=False)
        return im

    if L < 9.6:
        p = (L - 6.4) / 3.2
        im = Image.new("RGB", (W, H), (11, 11, 13))
        dr = ImageDraw.Draw(im)
        # Subtle Swiss precision grid
        step = max(60, int(160 * S))
        for gx in range(0, W, step):
            dr.line([(gx, 0), (gx, H)], fill=(24, 24, 28), width=1)
        for gy in range(0, H, step):
            dr.line([(0, gy), (W, gy)], fill=(24, 24, 28), width=1)
        dr.rectangle([(0, cy - int(110 * S)), (int(W * 0.64 * _ease_out_expo(p / 0.35)), cy + int(85 * S))], fill=(230, 50, 34))
        f_k = load_font(max(44, int((154 if is_wide else 112) * S)), bold=True, display=True)
        dr.text((int(80 * S), cy - int(96 * S)), "KINETIC", fill=(11, 11, 13), font=f_k)
        dr.text((int(80 * S), cy + int(95 * S)), "DESIGN.", fill=(244, 240, 230), font=f_k)
        # Framed Museum Fine-Art Specimen Card on right side (fills right half cleanly!)
        c_sz = int((390 if is_wide else 280) * S * _clamp01(_ease_out_back((p - 0.14) / 0.36, 1.2)))
        if c_sz > 30:
            fx = int(W * 0.78) - c_sz // 2 if is_wide else cx - c_sz // 2
            fy = cy - c_sz // 2 if is_wide else int(H * 0.18)
            dr.rectangle([(fx - int(12 * S), fy - int(12 * S)), (fx + c_sz + int(12 * S), fy + c_sz + int(12 * S))], fill=(20, 20, 24), outline=(212, 184, 134), width=2)
            _draw_mini_art_pil(dr, fx, fy, c_sz, c_sz, 3)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    if L < 11.8:
        im = Image.new("RGB", (W, H), (11, 11, 13))
        dr = ImageDraw.Draw(im)
        sz = int((460 if is_wide else 380) * S)
        _draw_mini_art_pil(dr, (int(W * 0.56) if is_wide else cx - sz // 2), (cy - sz // 2 if is_wide else int(H * 0.16)), sz, sz, 4)
        tx, ty = int(80 * S), int(H * (0.34 if is_wide else 0.66))
        dr.text((tx, ty), "100% Editable", fill=(250, 249, 246), font=load_font(max(36, int((88 if is_wide else 64) * S)), serif=True))
        dr.text((tx, ty + int(98 * S)), "di Browser & Canva.", fill=(212, 184, 134), font=load_font(max(36, int((88 if is_wide else 64) * S)), serif=True, italic=True))
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    im = Image.new("RGB", (W, H), (250, 249, 246))
    dr = ImageDraw.Draw(im)
    _draw_original_closer_pil(im, dr, W, H, (L - 11.8) / 2.2, clean_brand, clean_cta, dark=False)
    return im


def _draw_kaze_emblem_pil(dr, x0: int, y0: int, sz: int, dark_bg: bool = False):
    """Canonical 100% original KazePlay [K] monogram inside rounded obsidian-brass frame."""
    r = sz // 2
    box_fill = (22, 22, 26) if dark_bg else (14, 14, 16)
    ink_fill = (250, 249, 246)
    dr.rounded_rectangle([(x0 - r, y0 - r), (x0 + r, y0 + r)], radius=max(5, int(sz * 0.24)), fill=box_fill, outline=(212, 184, 134), width=max(2, int(sz * 0.036)))
    u = sz * 0.56
    px = lambda nx: int(x0 - u / 2 + u * (nx - 22.5) / 55.0)
    py = lambda ny: int(y0 - u / 2 + u * (ny - 22.0) / 56.0)
    dr.polygon([(px(22.5), py(22)), (px(35), py(22)), (px(35), py(78)), (px(22.5), py(78))], fill=ink_fill)
    dr.polygon([(px(62), py(22)), (px(77.5), py(22)), (px(56.8), py(50)), (px(77.5), py(78)), (px(62), py(78)), (px(41.3), py(50))], fill=ink_fill)
    dr.polygon([(px(66.8), py(41.2)), (px(77.5), py(50)), (px(66.8), py(58.8))], fill=ink_fill)


def _draw_corner_brand_pil(dr, W: int, H: int, clean_brand: str, clean_cta: str, dark: bool = True):
    """Prominent luxury pill corner brand stamp ([K] KAZEPLAY · STUDIO + URL — readable even on mobile!)."""
    from core.editorial_renderer import load_font
    S = min(W, H) / 1080.0
    pad = int(34 * S)
    pill_h = int(54 * S)
    f_b = load_font(max(15, int(20 * S)), bold=True, mono=True)
    word = ("KAZEPLAY" if clean_brand.upper() == "KAZEPLAY" else clean_brand.upper()[:12]) + " · STUDIO"
    bw = int(dr.textlength(word, font=f_b)) + int(82 * S)
    pill_bg = (14, 14, 18) if dark else (246, 243, 236)
    pill_bd = (176, 148, 98) if dark else (196, 174, 136)
    dr.rounded_rectangle([(pad, pad), (pad + bw, pad + pill_h)], radius=int(12 * S), fill=pill_bg, outline=pill_bd, width=max(1, int(2 * S)))
    _draw_kaze_emblem_pil(dr, pad + int(29 * S), pad + pill_h // 2, int(38 * S), dark_bg=dark)
    dr.text((pad + int(58 * S), pad + int(15 * S)), word, fill=(250, 249, 246) if dark else (14, 14, 16), font=f_b)
    url = clean_cta.upper()[:28]
    uw = int(dr.textlength(url, font=f_b)) + int(36 * S)
    dr.rounded_rectangle([(W - pad - uw, pad), (W - pad, pad + pill_h)], radius=int(12 * S), fill=pill_bg, outline=pill_bd, width=max(1, int(2 * S)))
    dr.text((W - pad - uw + int(18 * S), pad + int(15 * S)), url, fill=(212, 184, 134) if dark else (154, 118, 64), font=f_b)


def _draw_original_closer_pil(im, dr, W: int, H: int, p: float, clean_brand: str, clean_cta: str, dark: bool = False):
    """100% Original [K] KAZEPLAY + Horizontal Brass Hairline + Diamond Pin Closer (Zero Amazon smile!)."""
    from core.editorial_renderer import load_font
    cx, cy = W // 2, H // 2
    is_wide = W >= H
    S = min(W, H) / 1080.0
    BG = (9, 9, 11) if dark else (250, 249, 246)
    INK = (250, 249, 246) if dark else (14, 14, 16)
    ACC = (212, 184, 134) if dark else (154, 118, 64)
    dr.rectangle([(0, 0), (W, H)], fill=BG)
    word = "KAZEPLAY" if clean_brand.upper() == "KAZEPLAY" else clean_brand.upper()[:12]
    fsz = int((144 if is_wide else 100) * S)
    mark_sz = int(fsz * 0.90)
    f_w = load_font(max(24, int(fsz * 0.72)), bold=True)
    tw = int(dr.textlength(word, font=f_w))
    gap = int(fsz * 0.24)
    total_w = mark_sz + gap + tw
    sx = cx - total_w // 2
    y0 = cy - int(48 * S)
    _draw_kaze_emblem_pil(dr, sx + mark_sz // 2, y0, mark_sz, dark_bg=dark)
    dr.text((sx + mark_sz + gap, int(y0 - f_w.size * 0.56)), word, fill=INK, font=f_w)
    rule_p = _ease_out_expo((p - 0.12) / 0.45)
    if rule_p > 0.03:
        rx1 = sx + int(total_w * _clamp01(rule_p))
        ry = y0 + int(mark_sz * 0.68)
        dr.line([(sx, ry), (rx1, ry)], fill=ACC, width=max(3, int(fsz * 0.032)))
        ds = max(6, int(fsz * 0.072))
        dr.polygon([(rx1 + ds, ry), (rx1, ry - ds), (rx1 - ds, ry), (rx1, ry + ds)], fill=ACC)
    f_sub = load_font(max(18, int((40 if is_wide else 28) * S)), serif=True)
    f_url = load_font(max(14, int(23 * S)), bold=True, mono=True)
    st = "Satu Studio. 41+ Karya Seni Dunia & 21 Event Indonesia."
    ut = clean_cta.lower()
    dr.text((cx - int(dr.textlength(st, font=f_sub) / 2), cy + int(112 * S)), st, fill=INK, font=f_sub)
    dr.text((cx - int(dr.textlength(ut, font=f_url) / 2), cy + int(182 * S)), ut, fill=ACC, font=f_url)


def render_bhinneka_heritage_frame(
    fi: int,
    total_frames: int,
    W: int,
    H: int,
    *,
    clean_brand: str,
    clean_title: str,
    clean_cta: str,
):
    """Render 1 frame of Film 04: Nusantara 21-Event Multicultural Heritage Cinema (14s Full HD)."""
    from PIL import Image, ImageDraw
    from core.editorial_renderer import load_font

    L = (fi / float(max(1, total_frames))) * 14.0
    cx, cy = W // 2, H // 2
    is_wide = W >= H
    S = min(W, H) / 1080.0

    if L < 3.2:
        p = L / 3.2
        im = Image.new("RGB", (W, H), (28, 8, 20))
        dr = ImageDraw.Draw(im)
        grow = _ease_out_expo(p / 0.5)
        mx, my = (int(W * 0.69) if is_wide else cx), (cy if is_wide else int(H * 0.36))
        for i in range(16):
            a = (i * math.pi * 2) / 16.0 + p * 0.42
            col = (242, 183, 56) if i % 2 == 0 else (232, 74, 127)
            r_in = 105 * S * grow
            r_out = 305 * S * grow
            r_mid = 215 * S * grow
            pts = [
                (mx + int(math.cos(a) * r_in), my + int(math.sin(a) * r_in)),
                (mx + int(math.cos(a + 0.14) * r_mid), my + int(math.sin(a + 0.14) * r_mid)),
                (mx + int(math.cos(a) * r_out), my + int(math.sin(a) * r_out)),
                (mx + int(math.cos(a - 0.14) * r_mid), my + int(math.sin(a - 0.14) * r_mid)),
            ]
            dr.polygon(pts, outline=col, width=max(2, int((3 if i % 2 == 0 else 2) * S)))
        dr.pieslice([(mx - int(84 * S * grow), my - int(58 * S * grow)), (mx + int(84 * S * grow), my + int(110 * S * grow))], 0, 180, fill=(242, 183, 56))
        dr.polygon([(mx, my - int(92 * S * grow)), (mx + int(34 * S * grow), my + int(12 * S * grow)), (mx, my + int(22 * S * grow)), (mx - int(34 * S * grow), my + int(12 * S * grow))], fill=(250, 244, 228))
        tx, ty = int(86 * S), int(H * (0.31 if is_wide else 0.66))
        dr.text((tx, ty), "01 / FESTIVAL OF LIGHTS · DEEPAVALI", fill=(242, 183, 56), font=load_font(max(14, int(20 * S)), bold=True, mono=True))
        dr.text((tx, ty + int(44 * S)), "Setiap budaya,", fill=(250, 244, 228), font=load_font(max(36, int((98 if is_wide else 68) * S)), serif=True))
        dr.text((tx, ty + int(146 * S)), "dirayakan berkelas.", fill=(242, 183, 56), font=load_font(max(36, int((98 if is_wide else 68) * S)), serif=True, italic=True))
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    if L < 6.4:
        p = (L - 3.2) / 3.2
        im = Image.new("RGB", (W, H), (244, 239, 228))
        dr = ImageDraw.Draw(im)
        slide = _ease_out_expo(p / 0.45)
        sq = int(54 * S)
        y_off = int((1.0 - slide) * H)
        for r in range(20):
            for c in range(3):
                dr.rectangle([(int(72 * S) + c * sq, y_off + r * sq), (int(72 * S) + (c + 1) * sq, y_off + (r + 1) * sq)], fill=(17, 18, 20) if (r + c) % 2 == 0 else (250, 248, 243))
        sx, sy = (int(W * 0.74) if is_wide else cx), (cy if is_wide else int(H * 0.36))
        for i in range(8):
            a = (i * math.pi * 2) / 8.0 + p * 0.50
            col = (17, 18, 20) if i % 2 == 0 else (201, 164, 92)
            dr.polygon([(sx + int(math.cos(a) * 270 * S * slide), sy + int(math.sin(a) * 270 * S * slide)), (sx + int(math.cos(a + 0.28) * 112 * S), sy + int(math.sin(a + 0.28) * 112 * S)), (sx + int(math.cos(a - 0.28) * 112 * S), sy + int(math.sin(a - 0.28) * 112 * S))], fill=col)
        dr.ellipse([(sx - int(116 * S), sy - int(116 * S)), (sx + int(116 * S), sy + int(116 * S))], fill=(17, 18, 20))
        dr.ellipse([(sx - int(72 * S), sy - int(72 * S)), (sx + int(72 * S), sy + int(72 * S))], fill=(201, 164, 92))
        dr.ellipse([(sx - int(30 * S), sy - int(30 * S)), (sx + int(30 * S), sy + int(30 * S))], fill=(244, 239, 228))
        tx, ty = int(286 * S), int(H * (0.31 if is_wide else 0.66))
        dr.text((tx, ty), "02 / NYEPI · GALUNGAN · WAISAK · NATAL", fill=(154, 118, 64), font=load_font(max(14, int(20 * S)), bold=True, mono=True))
        dr.text((tx, ty + int(44 * S)), "Geometri Nusantara,", fill=(17, 18, 20), font=load_font(max(36, int((92 if is_wide else 64) * S)), serif=True))
        dr.text((tx, ty + int(140 * S)), "standar museum.", fill=(154, 118, 64), font=load_font(max(36, int((92 if is_wide else 64) * S)), serif=True, italic=True))
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=False)
        return im

    if L < 9.4:
        p = (L - 6.4) / 3.0
        im = Image.new("RGB", (W, H), (12, 20, 34))
        dr = ImageDraw.Draw(im)
        rise = _ease_out_expo(p / 0.45)
        for idx, (fx, fy) in enumerate([(0.16, 0.28), (0.24, 0.48), (0.78, 0.30), (0.86, 0.54), (0.34, 0.22), (0.68, 0.22)]):
            ly = int(H * fy - p * (55 + idx * 14) * S)
            dr.rounded_rectangle([(int(W * fx - 14 * S), ly), (int(W * fx + 14 * S), ly + int(38 * S))], radius=int(10 * S), fill=(229, 198, 117))
        mr = int(210 * S * rise)
        dr.ellipse([(cx - mr, cy - int(60 * S) - mr), (cx + mr, cy - int(60 * S) + mr)], fill=(229, 198, 117))
        dr.pieslice([(cx - int(145 * S), cy - int(185 * S)), (cx + int(145 * S), cy + int(220 * S))], 180, 360, fill=(12, 20, 34))
        dr.rectangle([(cx - int(12 * S), cy - int(258 * S)), (cx + int(12 * S), cy - int(175 * S))], fill=(12, 20, 34))
        f_m = load_font(max(13, int(19 * S)), bold=True, mono=True)
        mt = "RAMADHAN · LEBARAN · NATAL · PASKAH · IMLEK · WAISAK · DEEPAVALI · NYEPI"
        dr.text((cx - int(dr.textlength(mt, font=f_m) / 2), H - int(234 * S)), mt, fill=(229, 198, 117), font=f_m)
        ht = "21 Hari Besar Indonesia — Siap Pakai."
        f_h = load_font(max(32, int((80 if is_wide else 56) * S)), serif=True)
        dr.text((cx - int(dr.textlength(ht, font=f_h) / 2), H - int(174 * S)), ht, fill=(250, 244, 228), font=f_h)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    if L < 11.8:
        p = (L - 9.4) / 2.4
        im = Image.new("RGB", (W, H), (14, 14, 16))
        dr = ImageDraw.Draw(im)
        cards = [
            ("21", "EVENT MULTIKULTURAL", "Islam · Kristen · Hindu · Buddha · Imlek"),
            ("41+", "KARYA SENI VECTOR", "100% Editable di Browser & Canva PPTX/SVG"),
            ("49K", "PRO PASS 30 HARI", "Buka semua koleksi, 4 Web & 9 Pro Tools"),
        ]
        cw = (W - int(180 * S)) // 3
        for idx, (num, k, sub) in enumerate(cards):
            sp = _clamp01(_ease_out_back((p - idx * 0.12) / 0.36, 1.25))
            bx = int(64 * S) + idx * (cw + int(26 * S))
            by = cy - int(175 * S) + int((1 - sp) * 44 * S)
            dr.rectangle([(bx, by), (bx + cw, by + int(350 * S))], fill=(154, 118, 64) if idx == 2 else (22, 22, 26), outline=(212, 184, 134) if idx == 2 else (44, 44, 52), width=2)
            dr.text((bx + int(32 * S), by + int(34 * S)), num, fill=(250, 249, 246) if idx == 2 else (212, 184, 134), font=load_font(max(36, int(92 * S)), bold=True, display=True))
            dr.text((bx + int(32 * S), by + int(166 * S)), k, fill=(250, 249, 246), font=load_font(max(14, int(19 * S)), bold=True, mono=True))
            dr.text((bx + int(32 * S), by + int(210 * S)), sub, fill=(250, 244, 228) if idx == 2 else (161, 161, 170), font=load_font(max(14, int(19 * S)), bold=False))
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    im = Image.new("RGB", (W, H), (250, 249, 246))
    dr = ImageDraw.Draw(im)
    _draw_original_closer_pil(im, dr, W, H, (L - 11.8) / 2.2, clean_brand, clean_cta, dark=False)
    return im


def render_agency_monolith_frame(
    fi: int,
    total_frames: int,
    W: int,
    H: int,
    *,
    clean_brand: str,
    clean_title: str,
    clean_cta: str,
):
    """Render 1 frame of Film 05: Corporate Luxury & Live Studio Architecture Film (14s Full HD)."""
    from PIL import Image, ImageDraw
    from core.editorial_renderer import load_font

    L = (fi / float(max(1, total_frames))) * 14.0
    cx, cy = W // 2, H // 2
    is_wide = W >= H
    S = min(W, H) / 1080.0

    # Act 1 (0.0-3.0s): Golden Ratio Fibonacci Architecture
    if L < 3.0:
        p = L / 3.0
        draw_p = _ease_out_expo(p / 0.65)
        im = Image.new("RGB", (W, H), (9, 9, 11))
        dr = ImageDraw.Draw(im)
        gw = int((760 if is_wide else 660) * S)
        gh = int(gw / 1.618)
        gx, gy = (int(W * 0.48) if is_wide else cx - gw // 2), (cy - gh // 2 if is_wide else int(H * 0.18))
        dr.rectangle([(gx, gy), (gx + max(8, int(gw * draw_p)), gy + gh)], outline=(145, 126, 92), width=2)
        dr.rectangle([(gx, gy), (gx + max(8, int(gh * draw_p)), gy + gh)], outline=(145, 126, 92), width=2)
        dr.arc([(gx, gy), (gx + gh * 2, gy + gh * 2)], 180, 180 + int(90 * draw_p), fill=(212, 184, 134), width=max(3, int(4 * S)))
        dr.ellipse([(gx + gh - int(8 * S), gy + gh - int(8 * S)), (gx + gh + int(8 * S), gy + gh + int(8 * S))], fill=(249, 87, 42))
        tx, ty = int(84 * S), int(H * (0.31 if is_wide else 0.62))
        dr.text((tx, ty), "GOLDEN RATIO ARCHITECTURE · φ 1.618", fill=(212, 184, 134), font=load_font(max(14, int(20 * S)), bold=True, mono=True))
        dr.text((tx, ty + int(48 * S)), "Dirancang layaknya", fill=(250, 249, 246), font=load_font(max(36, int((92 if is_wide else 64) * S)), serif=True))
        dr.text((tx, ty + int(146 * S)), "agensi Rp 50 juta.", fill=(212, 184, 134), font=load_font(max(36, int((92 if is_wide else 64) * S)), serif=True, italic=True))
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    # Act 2 (3.0-6.2s): Live Browser Studio Editor Mockup (Logo + Nama Perusahaan + Lokasi + WA + QR!)
    if L < 6.2:
        p = (L - 3.0) / 3.2
        im = Image.new("RGB", (W, H), (11, 11, 14))
        dr = ImageDraw.Draw(im)
        win_w, win_h = int(1460 * S), int(730 * S)
        wx, wy = cx - win_w // 2, cy - win_h // 2 + int(34 * S)
        sb_w = int(520 * S)
        dr.rounded_rectangle([(wx, wy), (wx + win_w, wy + win_h)], radius=int(16 * S), fill=(20, 20, 24), outline=(46, 46, 56), width=2)
        dr.rectangle([(wx + 2, wy + int(54 * S)), (wx + sb_w, wy + win_h - 2)], fill=(15, 15, 19))
        dr.text((wx + int(30 * S), wy + int(17 * S)), "KAZEPLAY BROWSER STUDIO · LIVE EDITOR", fill=(212, 184, 134), font=load_font(max(14, int(17 * S)), bold=True, mono=True))
        fields = [
            ("LOGO PERUSAHAAN", "✓ logo-pt.png (Kanan Atas + Offset X/Y)"),
            ("NAMA PERUSAHAAN", "PT Nusantara Karya Kreatif" if clean_brand.upper() == "KAZEPLAY" else clean_brand),
            ("ALAMAT / LOKASI", "Jl. Sudirman No. 88, Medan"),
            ("WHATSAPP · IG · QR", "0812-3456-7890 · ✓ Auto QR Scan WA"),
        ]
        f_lbl = load_font(max(13, int(14 * S)), bold=True, mono=True)
        f_val = load_font(max(15, int(17 * S)), bold=True)
        for idx, (lbl, val) in enumerate(fields):
            fy = wy + int(86 * S) + idx * int(126 * S)
            active = int(p * 4) == idx
            dr.text((wx + int(30 * S), fy), lbl, fill=(166, 166, 176), font=f_lbl)
            dr.rounded_rectangle([(wx + int(30 * S), fy + int(26 * S)), (wx + sb_w - int(30 * S), fy + int(88 * S))], radius=int(8 * S), fill=(9, 9, 11), outline=(212, 184, 134) if active else (44, 44, 52), width=2)
            dr.text((wx + int(46 * S), fy + int(46 * S)), val, fill=(250, 249, 246), font=f_val)
        art_sz = int(560 * S)
        ax = wx + sb_w + (win_w - sb_w - art_sz) // 2
        ay = wy + int(86 * S)
        _draw_mini_art_pil(dr, ax, ay, art_sz, art_sz - int(52 * S), 0)
        if p > 0.25:
            dr.rectangle([(ax, ay + art_sz - int(52 * S)), (ax + art_sz, ay + art_sz)], fill=(14, 14, 16))
            dr.rectangle([(ax, ay + art_sz - int(52 * S)), (ax + art_sz, ay + art_sz - int(49 * S))], fill=(212, 184, 134))
            f_bar = load_font(max(12, int(14 * S)), bold=True, mono=True)
            bt = "JL. SUDIRMAN NO. 88, MEDAN · WA 0812-3456-7890"
            dr.text((ax + art_sz // 2 - int(dr.textlength(bt, font=f_bar) / 2), ay + art_sz - int(34 * S)), bt, fill=(250, 249, 246), font=f_bar)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    # Act 3 (6.2-9.4s): Exploded 3-Layer Format Stack (.PPTX / .SVG / .PDF)
    if L < 9.4:
        p = (L - 6.2) / 3.2
        im = Image.new("RGB", (W, H), (9, 9, 11))
        dr = ImageDraw.Draw(im)
        layers = [
            ("03 / PRINT READY A4 (.PDF)", (20, 20, 24), (82, 82, 91), 155),
            ("02 / MULTI-LAYER VECTOR (.SVG)", (29, 28, 25), (154, 118, 64), 0),
            ("01 / CANVA EDITABLE (.PPTX)", (212, 184, 134), (250, 249, 246), -155),
        ]
        sz = int(250 * S)
        sx, sy = int(W * 0.67), cy + int(24 * S)
        f_ly = load_font(max(18, int(24 * S)), bold=True, mono=True)
        for idx, (lbl, col, st, dz) in enumerate(layers):
            sp = _clamp01(_ease_out_back((p - idx * 0.14) / 0.42, 1.25))
            yy = sy + int(dz * S * sp)
            pts = [(sx, yy - int(sz * 0.48)), (sx + sz, yy), (sx, yy + int(sz * 0.48)), (sx - sz, yy)]
            dr.polygon(pts, fill=col, outline=st)
            ly_txt = int(H * 0.30 + (2 - idx) * 136 * S)
            dr.text((int(84 * S), ly_txt), lbl, fill=(212, 184, 134) if idx == 2 else (250, 249, 246), font=f_ly)
            dr.line([(int(84 * S), ly_txt + int(42 * S)), (int(660 * S), ly_txt + int(42 * S))], fill=(44, 44, 52), width=1)
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=True)
        return im

    # Act 4 (9.4-11.8s): High-Contrast Swiss Pricing Clarity Flash
    if L < 11.8:
        im = Image.new("RGB", (W, H), (250, 249, 246))
        dr = ImageDraw.Draw(im)
        cw, ch = int(720 * S), int(530 * S)
        x1, x2, y0 = cx - cw - int(24 * S), cx + int(24 * S), cy - ch // 2 + int(20 * S)
        dr.rectangle([(x1, y0), (x1 + cw, y0 + ch)], fill=(14, 14, 16))
        dr.text((x1 + int(44 * S), y0 + int(48 * S)), "01 / KAZEPLAY PRO PASS · 30 HARI", fill=(212, 184, 134), font=load_font(max(14, int(18 * S)), bold=True, mono=True))
        dr.text((x1 + int(44 * S), y0 + int(108 * S)), "Rp 49.000", fill=(250, 249, 246), font=load_font(max(44, int(108 * S)), serif=True))
        dr.text((x1 + int(44 * S), y0 + int(260 * S)), "Semua 41+ Karya Seni · 4 Web Live · 9 Pro Tools", fill=(200, 196, 186), font=load_font(max(16, int(23 * S)), bold=False))
        dr.text((x1 + int(44 * S), y0 + int(308 * S)), "Tanpa auto-debit · 50% lebih hemat dari Canva Pro", fill=(212, 184, 134), font=load_font(max(16, int(23 * S)), bold=False))
        dr.rectangle([(x2, y0), (x2 + cw, y0 + ch)], fill=(255, 255, 255), outline=(14, 14, 16), width=3)
        dr.text((x2 + int(44 * S), y0 + int(48 * S)), "02 / AGENCY WHITE-LABEL B2B", fill=(154, 118, 64), font=load_font(max(14, int(18 * S)), bold=True, mono=True))
        dr.text((x2 + int(44 * S), y0 + int(108 * S)), "Rp 149.000", fill=(14, 14, 16), font=load_font(max(44, int(108 * S)), serif=True))
        dr.text((x2 + int(44 * S), y0 + int(260 * S)), "0% Watermark & 0% Branding KazePlay di file klien", fill=(74, 72, 67), font=load_font(max(16, int(23 * S)), bold=False))
        dr.text((x2 + int(44 * S), y0 + int(308 * S)), "Khusus agensi kreatif, percetakan & freelancer", fill=(154, 118, 64), font=load_font(max(16, int(23 * S)), bold=False))
        _draw_corner_brand_pil(dr, W, H, clean_brand, clean_cta, dark=False)
        return im

    im = Image.new("RGB", (W, H), (9, 9, 11))
    dr = ImageDraw.Draw(im)
    _draw_original_closer_pil(im, dr, W, H, (L - 11.8) / 2.2, clean_brand, clean_cta, dark=True)
    return im
