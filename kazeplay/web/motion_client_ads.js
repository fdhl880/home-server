// KAZEPLAY Media Network — Dedicated Client Brand Motion Graphics Engine (`web/motion_client_ads.js`)
// 100% Owned by the Advertiser's Brand (ZERO KazePlay promo copy or [K] mark inside the ad body!).
// Synchronized 1-to-1 with Server MP4 Renderer (`core/video_client_ad.py`) for both 9:16 Reels & 16:9 Cinema:
//   01. client_keynote   — Brand Keynote Reveal (14s HD: Ivory x Brand Accent x 3D Poster Frame x 3 Highlights)
//   02. client_editorial — Luxury Magazine Editorial (14s HD: Obsidian x Champagne Serif x Full-Bleed Poster)
//   03. client_kinetic   — Bold Flash Promo High-CTR (14s HD: Studio Dumbar Impact Hook x Discount Callout)
//   04. client_spotlight — Corporate & Event Spotlight (14s HD: Linear Swiss Grid x Event/Business Rundown)
(function (root) {
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOutExpo = (x) => { const t = clamp01(x); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
  const easeOutCubic = (x) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 3); };
  const easeOutBack = (x, o = 1.45) => { const t = clamp01(x); const c3 = o + 1; return 1 + c3 * Math.pow(t - 1, 3) + o * Math.pow(t - 1, 2); };

  function hexToRgb(hex, fallback) {
    const clean = String(hex || '').replace(/[^0-9a-fA-F]/g, '');
    if (clean.length === 6) {
      return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
    }
    return fallback || [154, 118, 64];
  }
  function rgbCss(rgb, a) {
    return a == null ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const out = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) {
        out.push(cur);
        cur = w;
        if (maxLines && out.length >= maxLines) return out;
      } else {
        cur = test;
      }
    }
    if (cur && (!maxLines || out.length < maxLines)) out.push(cur);
    return out.length ? out : [''];
  }

  function trimCleanWords(str, maxLen) {
    const s = String(str || '').trim();
    if (s.length <= maxLen) return s;
    const cut = s.slice(0, maxLen + 1);
    const sp = cut.lastIndexOf(' ');
    return (sp > Math.floor(maxLen * 0.55) ? cut.slice(0, sp) : s.slice(0, maxLen)).replace(/[,;:\-–—]+$/, '').trim();
  }

  function parseHighlights(body, title) {
    const raw = String(body || '').replace(/\r/g, '\n');
    let parts = raw.split(/[•\n.|;!?]+/).map((s) => s.trim()).filter((s) => s.length >= 6);
    if (parts.length < 3) {
      const words = String(body || title || 'Penawaran terbaik hari ini').split(/\s+/).filter(Boolean);
      const chunk = Math.max(4, Math.ceil(words.length / 3));
      parts = [];
      for (let i = 0; i < words.length && parts.length < 3; i += chunk) {
        parts.push(words.slice(i, i + chunk).join(' '));
      }
    }
    const defaults = ['Kualitas pilihan & pelayanan responsif', 'Penawaran terbatas selama periode promo', 'Pesan langsung mudah tanpa antre'];
    while (parts.length < 3) parts.push(defaults[parts.length]);
    return parts.slice(0, 3).map((s) => trimCleanWords(s, 72));
  }

  function extractCallout(title, body) {
    const src = `${title || ''} ${body || ''}`;
    const m = src.match(/(BUY\s*\d+\s*GET\s*\d+|\d+%|RP\s*[\d.,]+[KMRB]*|FREE\s+\w+|GRATIS\s+\w+|DISKON\s*\d+%?|PROMO)/i);
    return m ? m[0].toUpperCase().slice(0, 14) : 'SPECIAL';
  }

  function brandInitials(brand) {
    const ws = String(brand || 'BR').trim().split(/\s+/).filter(Boolean);
    if (ws.length >= 2) return (ws[0][0] + ws[1][0]).toUpperCase();
    return String(brand || 'BR').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'BR';
  }

  // Draws the Advertiser's own Logo (if uploaded) OR a custom Architectural Brand Monogram Tile (NEVER KazePlay's [K]!)
  function drawClientBrandMark(ctx, cx, cy, size, D, accentRgb, darkBg) {
    const r = size / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = darkBg ? '#18181D' : '#0E0E10';
    ctx.beginPath();
    ctx.roundRect(-r, -r, size, size, size * 0.22);
    ctx.fill();
    ctx.strokeStyle = rgbCss(accentRgb, 0.85);
    ctx.lineWidth = Math.max(1.8, size * 0.036);
    ctx.stroke();

    if (D.logoImg && D.logoImg.naturalWidth) {
      const pad = size * 0.14;
      const box = size - pad * 2;
      const ir = D.logoImg.naturalWidth / Math.max(1, D.logoImg.naturalHeight);
      let dw = box, dh = box;
      if (ir > 1) dh = box / ir; else dw = box * ir;
      ctx.drawImage(D.logoImg, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = '#FAF9F6';
      ctx.font = `800 ${Math.round(size * 0.44)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brandInitials(D.brand), 0, size * 0.03);
    }
    ctx.restore();
  }

  // Draws the Advertiser's Uploaded Product Poster (with subtle Ken Burns zoom) OR an elegant custom Brand Monogram Poster Card
  function drawClientPoster(ctx, x, y, w, h, rad, D, accentRgb, zoom = 1.0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
    ctx.clip();

    if (D.posterImg && D.posterImg.naturalWidth && D.posterImg.naturalHeight) {
      const img = D.posterImg;
      const ir = img.naturalWidth / img.naturalHeight;
      const cr = w / h;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (ir > cr) { sw = img.naturalHeight * cr; sx = (img.naturalWidth - sw) / 2; }
      else { sh = img.naturalWidth / cr; sy = (img.naturalHeight - sh) / 2; }
      const z = Math.max(1.0, zoom);
      const zw = sw / z, zh = sh / z;
      ctx.drawImage(img, sx + (sw - zw) / 2, sy + (sh - zh) / 2, zw, zh, x, y, w, h);
    } else {
      // Bespoke Brand Editorial Card using Advertiser's own Brand Name & Accent (ZERO KazePlay art!)
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#141418');
      g.addColorStop(0.55, '#0B0B0D');
      g.addColorStop(1, rgbCss(accentRgb, 0.45));
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      // Fine architectural border inside card
      ctx.strokeStyle = rgbCss(accentRgb, 0.55);
      ctx.lineWidth = Math.max(1.5, w * 0.005);
      ctx.strokeRect(x + w * 0.06, y + h * 0.06, w * 0.88, h * 0.88);
      // Giant watermark monogram
      ctx.fillStyle = rgbCss(accentRgb, 0.14);
      ctx.font = `400 ${Math.round(Math.min(w, h) * 0.46)}px "Instrument Serif", Georgia, serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(brandInitials(D.brand), x + w / 2, y + h * 0.42);
      // Brand title overlay
      ctx.fillStyle = '#FAF9F6';
      ctx.font = `400 ${Math.round(Math.min(w, h) * 0.095)}px "Instrument Serif", Georgia, serif`;
      wrapLines(ctx, D.title, w * 0.78, 2).forEach((ln, i) => {
        ctx.fillText(ln, x + w / 2, y + h * 0.68 + i * Math.min(w, h) * 0.105);
      });
      ctx.fillStyle = rgbCss(accentRgb, 0.95);
      ctx.font = `700 ${Math.round(Math.min(w, h) * 0.036)}px "JetBrains Mono", monospace`;
      ctx.fillText(D.brand.toUpperCase().slice(0, 24), x + w / 2, y + h * 0.88);
    }
    ctx.restore();
  }

  function drawCheckCircle(ctx, cx, cy, r, bgCss, fgCss) {
    ctx.save();
    ctx.fillStyle = bgCss;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = fgCss;
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.40, cy + r * 0.04);
    ctx.lineTo(cx - r * 0.10, cy + r * 0.34);
    ctx.lineTo(cx + r * 0.44, cy - r * 0.28);
    ctx.stroke();
    ctx.restore();
  }

  function drawBrandTopPill(ctx, W, H, D, accentRgb, dark) {
    const S = Math.min(W, H) / 1080;
    const pad = 42 * S;
    const ph = 56 * S;
    const lbl = D.brand.toUpperCase().slice(0, 22);
    ctx.save();
    ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
    const bw = ctx.measureText(lbl).width + 86 * S;
    ctx.fillStyle = dark ? 'rgba(14,14,16,0.78)' : 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = rgbCss(accentRgb, 0.55);
    ctx.lineWidth = 1.6 * S;
    ctx.beginPath(); ctx.roundRect(pad, pad, bw, ph, 12 * S); ctx.fill(); ctx.stroke();
    drawClientBrandMark(ctx, pad + 30 * S, pad + ph / 2, 38 * S, D, accentRgb, dark);
    ctx.fillStyle = dark ? '#FAF9F6' : '#0E0E10';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(lbl, pad + 60 * S, pad + ph / 2);

    const tag = 'OFFICIAL AD';
    const tw = ctx.measureText(tag).width + 32 * S;
    ctx.fillStyle = dark ? 'rgba(14,14,16,0.78)' : 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.roundRect(W - pad - tw, pad, tw, ph, 12 * S); ctx.fill(); ctx.stroke();
    ctx.fillStyle = rgbCss(accentRgb, 1);
    ctx.textAlign = 'right';
    ctx.fillText(tag, W - pad - 16 * S, pad + ph / 2);
    ctx.restore();
  }

  function drawBrandCloser(ctx, W, H, p, D, accentRgb, dark) {
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const BG = dark ? '#0B0B0D' : '#FAF9F6';
    const INK = dark ? '#FAF9F6' : '#0E0E10';
    const MUT = dark ? '#A8A59E' : '#57534E';

    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(cx, cy - 40 * S, 20, cx, cy, Math.max(W, H) * 0.58);
    vg.addColorStop(0, rgbCss(accentRgb, dark ? 0.24 : 0.14));
    vg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    const pop = easeOutBack(p / 0.36, 1.35);
    const markSz = (isWide ? 148 : 138) * S;
    ctx.save();
    ctx.translate(cx, cy - (isWide ? 148 : 220) * S);
    ctx.scale(0.75 + 0.25 * pop, 0.75 + 0.25 * pop);
    drawClientBrandMark(ctx, 0, 0, markSz, D, accentRgb, dark);
    ctx.restore();

    const ta = easeOutCubic((p - 0.14) / 0.32);
    ctx.save();
    ctx.globalAlpha = ta;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.font = `400 ${Math.round((isWide ? 96 : 82) * S)}px "Instrument Serif", Georgia, serif`;
    ctx.fillText(D.brand.slice(0, 24), cx, cy - (isWide ? 16 : 60) * S + (1 - ta) * 18 * S);

    ctx.fillStyle = MUT;
    ctx.font = `500 ${Math.round((isWide ? 28 : 26) * S)}px "Plus Jakarta Sans", sans-serif`;
    wrapLines(ctx, D.title, W * 0.80, 2).forEach((ln, i) => {
      ctx.fillText(ln, cx, cy + (isWide ? 56 : 24) * S + i * 36 * S);
    });

    // High-conversion CTA Pill Button
    const btnP = easeOutBack((p - 0.28) / 0.34, 1.3);
    const btnW = Math.min(W * 0.78, (isWide ? 560 : 620) * S);
    const btnH = 82 * S;
    const btnY = cy + (isWide ? 172 : 178) * S;
    ctx.save();
    ctx.translate(cx, btnY);
    ctx.scale(0.85 + 0.15 * btnP, 0.85 + 0.15 * btnP);
    ctx.fillStyle = rgbCss(accentRgb, 1);
    ctx.beginPath(); ctx.roundRect(-btnW / 2, -btnH / 2, btnW, btnH, btnH / 2); ctx.fill();
    ctx.fillStyle = '#FAF9F6';
    ctx.font = `800 ${Math.round(25 * S)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(`${D.ctaText.toUpperCase()}  →`, 0, 1 * S);
    ctx.restore();

    ctx.fillStyle = rgbCss(accentRgb, 0.95);
    ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
    ctx.fillText(D.url.toLowerCase().slice(0, 38), cx, btnY + 76 * S);

    // Subtle media network micro-footer
    ctx.fillStyle = dark ? 'rgba(250,249,246,0.34)' : 'rgba(14,14,16,0.38)';
    ctx.font = `600 ${Math.round(14 * S)}px "JetBrains Mono", monospace`;
    ctx.fillText('SPONSORED  ·  KAZEPLAY MEDIA NETWORK', cx, H - 54 * S);
    ctx.restore();
  }

  function fireCue(cueState, cue, kind) {
    if (!cueState || !cueState.playing || cue === cueState.lastCue) return;
    cueState.lastCue = cue;
    const AudioStudio = root.KazeMotionEngine && root.KazeMotionEngine.AudioStudio;
    if (AudioStudio) AudioStudio.sfx(kind);
  }

  // =========================================================================
  // CLIENT FILM 01: BRAND KEYNOTE REVEAL (14s Full HD — 9:16 & 16:9)
  // =========================================================================
  function drawClientKeynote(ctx, W, H, t, D, cueState) {
    const L = t % 14.0;
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const acc = hexToRgb(D.accentHex, [154, 118, 64]);
    const bullets = parseHighlights(D.body, D.title);

    const cue = L < 2.4 ? 0 : L < 5.6 ? 1 : L < 9.4 ? 2 : L < 11.6 ? 3 : 4;
    fireCue(cueState, cue, cue === 0 ? 'pop' : cue === 4 ? 'chime' : cue === 2 ? 'click' : 'whoosh');

    // Act 1 (0.0–2.4s): Kinetic Word-by-Word Hook from Client Title
    if (L < 2.4) {
      const p = L / 2.4;
      ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
      const vg = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * 0.65);
      vg.addColorStop(0, rgbCss(acc, 0.16 * (1 - p * 0.5))); vg.addColorStop(1, 'rgba(250,249,246,0)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

      // Brand Eyebrow Pill
      const topA = easeOutCubic(p / 0.25);
      ctx.save(); ctx.globalAlpha = topA;
      drawClientBrandMark(ctx, cx, cy - (isWide ? 190 : 280) * S, 88 * S, D, acc, false);
      ctx.fillStyle = rgbCss(acc, 1);
      ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.brand.toUpperCase(), cx, cy - (isWide ? 115 : 196) * S);
      ctx.restore();

      // Animated Title Lines
      const fSz = Math.round((isWide ? 96 : 82) * S);
      ctx.font = `400 ${fSz}px "Instrument Serif", Georgia, serif`;
      const lines = wrapLines(ctx, D.title, W * 0.84, 3);
      lines.forEach((ln, i) => {
        const ep = easeOutBack((p - 0.12 - i * 0.12) / 0.32, 1.3);
        const y0 = cy - ((lines.length - 1) * fSz * 0.54) + i * fSz * 1.08 + (isWide ? 36 : 16) * S;
        ctx.save();
        ctx.globalAlpha = clamp01(ep);
        ctx.translate(cx, y0 + (1 - clamp01(ep)) * 36 * S);
        ctx.fillStyle = i === lines.length - 1 ? rgbCss(acc, 1) : '#0E0E10';
        ctx.font = i === lines.length - 1 ? `italic 400 ${fSz}px "Instrument Serif", Georgia, serif` : `400 ${fSz}px "Instrument Serif", Georgia, serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ln, 0, 0);
        ctx.restore();
      });

      // Sweeping Accent Underline
      const lineP = easeOutExpo((p - 0.35) / 0.40);
      ctx.fillStyle = rgbCss(acc, 1);
      ctx.fillRect(cx - 180 * S * lineP, cy + (isWide ? 210 : 240) * S, 360 * S * lineP, 4 * S);
      return;
    }

    // Act 2 (2.4–5.6s): Client Poster / Product Showcase in Sculptural Gallery Frame
    if (L < 5.6) {
      const p = (L - 2.4) / 3.2;
      ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
      const pop = easeOutExpo(p / 0.36);

      if (isWide) {
        const pw = 620 * S, ph = 620 * S, px = W * 0.56, py = cy - ph / 2 + 24 * S;
        ctx.save();
        ctx.shadowColor = 'rgba(14,14,16,0.18)'; ctx.shadowBlur = 46 * S; ctx.shadowOffsetY = 20 * S;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.roundRect(px - 18 * S, py - 18 * S + (1 - pop) * 55 * S, pw + 36 * S, ph + 36 * S, 26 * S); ctx.fill();
        ctx.restore();
        drawClientPoster(ctx, px, py + (1 - pop) * 55 * S, pw, ph, 18 * S, D, acc, 1 + p * 0.08);

        const lx = 92 * S;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(`FEATURED · ${D.brand.toUpperCase().slice(0, 20)}`, lx, H * 0.26);
        ctx.fillStyle = '#0E0E10'; ctx.font = `400 ${Math.round(86 * S)}px "Instrument Serif", Georgia, serif`;
        wrapLines(ctx, D.title, W * 0.44, 3).forEach((ln, i) => ctx.fillText(ln, lx, H * 0.33 + i * 94 * S));
        ctx.fillStyle = '#57534E'; ctx.font = `500 ${Math.round(26 * S)}px "Plus Jakarta Sans", sans-serif`;
        wrapLines(ctx, D.body, W * 0.43, 3).forEach((ln, i) => ctx.fillText(ln, lx, H * 0.66 + i * 38 * S));
      } else {
        const pw = 860 * S, ph = 860 * S, px = cx - pw / 2, py = 240 * S + (1 - pop) * 55 * S;
        ctx.save();
        ctx.shadowColor = 'rgba(14,14,16,0.18)'; ctx.shadowBlur = 46 * S; ctx.shadowOffsetY = 20 * S;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.roundRect(px - 18 * S, py - 18 * S, pw + 36 * S, ph + 36 * S, 26 * S); ctx.fill();
        ctx.restore();
        drawClientPoster(ctx, px, py, pw, ph, 18 * S, D, acc, 1 + p * 0.08);

        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(`FEATURED BY ${D.brand.toUpperCase().slice(0, 24)}`, cx, 1185 * S);
        ctx.fillStyle = '#0E0E10'; ctx.font = `400 ${Math.round(78 * S)}px "Instrument Serif", Georgia, serif`;
        wrapLines(ctx, D.title, W * 0.84, 2).forEach((ln, i) => ctx.fillText(ln, cx, 1240 * S + i * 86 * S));
        ctx.fillStyle = '#57534E'; ctx.font = `500 ${Math.round(28 * S)}px "Plus Jakarta Sans", sans-serif`;
        wrapLines(ctx, D.body, W * 0.82, 3).forEach((ln, i) => ctx.fillText(ln, cx, 1455 * S + i * 42 * S));
      }
      drawBrandTopPill(ctx, W, H, D, acc, false);
      return;
    }

    // Act 3 (5.6–9.4s): 3 Highlight Benefit Cards Parsed from Client Brief
    if (L < 9.4) {
      const p = (L - 5.6) / 3.8;
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = isWide ? 'left' : 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(`KENAPA PILIH ${D.brand.toUpperCase().slice(0, 20)}`, isWide ? 96 * S : cx, isWide ? 140 * S : 185 * S);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 72 : 62) * S)}px "Instrument Serif", Georgia, serif`;
      wrapLines(ctx, D.title, W - 160 * S, 2).forEach((tln, ti) => {
        ctx.fillText(tln, isWide ? 96 * S : cx, (isWide ? 188 : 238) * S + ti * (isWide ? 72 : 66) * S);
      });

      const cardW = isWide ? W - 192 * S : W - 128 * S;
      const cardH = isWide ? 168 * S : 235 * S;
      const startY = isWide ? 350 * S : 430 * S;
      const gap = isWide ? 28 * S : 36 * S;
      bullets.forEach((txt, idx) => {
        const sp = easeOutBack((p - idx * 0.16) / 0.34, 1.25);
        const bx = (W - cardW) / 2;
        const by = startY + idx * (cardH + gap) + (1 - clamp01(sp)) * 60 * S;
        ctx.save();
        ctx.globalAlpha = clamp01(sp);
        ctx.fillStyle = '#16161B';
        ctx.strokeStyle = idx === 0 ? rgbCss(acc, 0.85) : '#2A2A34';
        ctx.lineWidth = 2.2 * S;
        ctx.beginPath(); ctx.roundRect(bx, by, cardW, cardH, 20 * S); ctx.fill(); ctx.stroke();

        drawCheckCircle(ctx, bx + 62 * S, by + cardH / 2, 30 * S, rgbCss(acc, 1), '#FAF9F6');
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = rgbCss(acc, 0.95); ctx.font = `700 ${Math.round(18 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(`0${idx + 1} / KEUNGGULAN`, bx + 118 * S, by + (isWide ? 34 : 44) * S);
        ctx.fillStyle = '#FAF9F6'; ctx.font = `700 ${Math.round((isWide ? 30 : 32) * S)}px "Plus Jakarta Sans", sans-serif`;
        wrapLines(ctx, txt, cardW - 156 * S, 2).forEach((ln, li) => {
          ctx.fillText(ln, bx + 118 * S, by + (isWide ? 72 : 88) * S + li * 42 * S);
        });
        ctx.restore();
      });
      drawBrandTopPill(ctx, W, H, D, acc, true);
      return;
    }

    // Act 4 (9.4–11.6s): Full-Bleed Poster Spotlight with Ken Burns Zoom + CTA Strip
    if (L < 11.6) {
      const p = (L - 9.4) / 2.2;
      drawClientPoster(ctx, 0, 0, W, H, 0, D, acc, 1.02 + p * 0.10);
      const scTop = ctx.createLinearGradient(0, 0, 0, H * 0.28);
      scTop.addColorStop(0, 'rgba(9,9,11,0.72)'); scTop.addColorStop(1, 'rgba(9,9,11,0)');
      ctx.fillStyle = scTop; ctx.fillRect(0, 0, W, H * 0.28);
      const scBot = ctx.createLinearGradient(0, H * 0.48, 0, H);
      scBot.addColorStop(0, 'rgba(9,9,11,0)'); scBot.addColorStop(0.45, 'rgba(9,9,11,0.84)'); scBot.addColorStop(1, 'rgba(9,9,11,0.96)');
      ctx.fillStyle = scBot; ctx.fillRect(0, H * 0.48, W, H * 0.52);

      const slide = (1 - easeOutExpo(p / 0.35)) * 42 * S;
      const lx = 76 * S;
      const baseY = H - (isWide ? 280 : 420) * S + slide;
      ctx.fillStyle = rgbCss(acc, 1);
      ctx.beginPath(); ctx.roundRect(lx, baseY - 56 * S, 280 * S, 42 * S, 6 * S); ctx.fill();
      ctx.fillStyle = '#FAF9F6'; ctx.font = `700 ${Math.round(18 * S)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(extractCallout(D.title, D.body), lx + 18 * S, baseY - 35 * S);

      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 82 : 76) * S)}px "Instrument Serif", Georgia, serif`;
      wrapLines(ctx, D.title, W - 152 * S, 2).forEach((ln, i) => ctx.fillText(ln, lx, baseY + i * 86 * S));
      ctx.fillStyle = rgbCss(acc, 0.95); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(`${D.ctaText.toUpperCase()}  ·  ${D.url.toUpperCase().slice(0, 28)}`, lx, baseY + 188 * S);

      drawBrandTopPill(ctx, W, H, D, acc, true);
      return;
    }

    // Act 5 (11.6–14.0s): Dedicated Advertiser Conversion Closer
    drawBrandCloser(ctx, W, H, (L - 11.6) / 2.4, D, acc, true);
  }

  // =========================================================================
  // CLIENT FILM 02: LUXURY MAGAZINE EDITORIAL (14s Full HD — Kinfolk x Vogue)
  // =========================================================================
  function drawClientEditorial(ctx, W, H, t, D, cueState) {
    const L = t % 14.0;
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const acc = hexToRgb(D.accentHex, [212, 184, 134]);
    const bullets = parseHighlights(D.body, D.title);

    const cue = L < 3.6 ? 0 : L < 7.4 ? 1 : L < 11.4 ? 2 : 3;
    fireCue(cueState, cue, cue === 0 ? 'pop' : cue === 3 ? 'chime' : 'whoosh');

    // Act 1 (0–3.6s): Full-bleed Magazine Cover with Double Brass Hairline & Monumental Serif Title
    if (L < 3.6) {
      const p = L / 3.6;
      drawClientPoster(ctx, 0, 0, W, H, 0, D, acc, 1.0 + p * 0.09);
      const sc = ctx.createLinearGradient(0, 0, 0, H);
      sc.addColorStop(0, 'rgba(9,9,11,0.68)');
      sc.addColorStop(0.35, 'rgba(9,9,11,0.18)');
      sc.addColorStop(0.62, 'rgba(9,9,11,0.72)');
      sc.addColorStop(1, 'rgba(9,9,11,0.95)');
      ctx.fillStyle = sc; ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = rgbCss(acc, 0.55); ctx.lineWidth = 1.8 * S;
      ctx.strokeRect(42 * S, 42 * S, W - 84 * S, H - 84 * S);

      const ta = easeOutExpo(p / 0.38);
      ctx.save(); ctx.globalAlpha = ta;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(`EDITORIAL FEATURE  ·  ${D.brand.toUpperCase().slice(0, 22)}`, cx, 88 * S);

      const fSz = Math.round((isWide ? 104 : 92) * S);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `italic 400 ${fSz}px "Instrument Serif", Georgia, serif`;
      const lines = wrapLines(ctx, D.title, W * 0.82, 3);
      const baseY = H - (isWide ? 295 : 490) * S + (1 - ta) * 32 * S;
      lines.forEach((ln, i) => ctx.fillText(ln, cx, baseY + i * fSz * 1.02));
      ctx.fillStyle = rgbCss(acc, 0.95); ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(D.url.toUpperCase().slice(0, 34), cx, H - 102 * S);
      ctx.restore();
      return;
    }

    // Act 2 (3.6–7.4s): Warm Archival Linen Split Editorial Spread (Poster + Brand Narrative)
    if (L < 7.4) {
      const p = (L - 3.6) / 3.8;
      ctx.fillStyle = '#F5F1E8'; ctx.fillRect(0, 0, W, H);
      const pop = easeOutExpo(p / 0.35);
      if (isWide) {
        drawClientPoster(ctx, 84 * S, 130 * S, 640 * S, 820 * S, 6 * S, D, acc, 1.02 + p * 0.06);
        const rx = 790 * S, rw = W - rx - 84 * S;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText('THE OFFERING', rx, 190 * S);
        ctx.fillStyle = '#0E0E10'; ctx.font = `400 ${Math.round(80 * S)}px "Instrument Serif", Georgia, serif`;
        wrapLines(ctx, D.brand, rw, 2).forEach((ln, i) => ctx.fillText(ln, rx, 240 * S + i * 86 * S));
        ctx.fillStyle = rgbCss(acc, 0.7); ctx.fillRect(rx, 430 * S, 180 * S * pop, 3 * S);
        ctx.fillStyle = '#3F3D38'; ctx.font = `500 ${Math.round(28 * S)}px "Plus Jakarta Sans", sans-serif`;
        wrapLines(ctx, D.body, rw, 6).forEach((ln, i) => ctx.fillText(ln, rx, 470 * S + i * 44 * S));
      } else {
        drawClientPoster(ctx, 76 * S, 160 * S, W - 152 * S, 760 * S, 6 * S, D, acc, 1.02 + p * 0.06);
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(`CURATED BY ${D.brand.toUpperCase().slice(0, 22)}`, 76 * S, 995 * S);
        ctx.fillStyle = '#0E0E10'; ctx.font = `400 ${Math.round(74 * S)}px "Instrument Serif", Georgia, serif`;
        wrapLines(ctx, D.title, W - 152 * S, 2).forEach((ln, i) => ctx.fillText(ln, 76 * S, 1052 * S + i * 82 * S));
        ctx.fillStyle = rgbCss(acc, 0.8); ctx.fillRect(76 * S, 1252 * S, 220 * S * pop, 3 * S);
        ctx.fillStyle = '#3F3D38'; ctx.font = `500 ${Math.round(30 * S)}px "Plus Jakarta Sans", sans-serif`;
        wrapLines(ctx, D.body, W - 152 * S, 5).forEach((ln, i) => ctx.fillText(ln, 76 * S, 1296 * S + i * 48 * S));
      }
      drawBrandTopPill(ctx, W, H, D, acc, false);
      return;
    }

    // Act 3 (7.4–11.4s): Numbered Architectural Index (01 / 02 / 03 from Client Body)
    if (L < 11.4) {
      const p = (L - 7.4) / 4.0;
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = rgbCss(acc, 0.35); ctx.lineWidth = 1.6 * S;
      ctx.strokeRect(42 * S, 42 * S, W - 84 * S, H - 84 * S);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(`HIGHLIGHT PENAWARAN · ${D.brand.toUpperCase().slice(0, 18)}`, 92 * S, isWide ? 148 * S : 220 * S);

      const startY = isWide ? 260 * S : 370 * S;
      const rowH = isWide ? 210 * S : 320 * S;
      bullets.forEach((b, i) => {
        const sp = easeOutExpo((p - i * 0.16) / 0.34);
        const y = startY + i * rowH + (1 - sp) * 40 * S;
        ctx.save(); ctx.globalAlpha = sp;
        ctx.fillStyle = rgbCss(acc, 0.25); ctx.fillRect(92 * S, y, W - 184 * S, 2 * S);
        ctx.fillStyle = rgbCss(acc, 1); ctx.font = `italic 400 ${Math.round(74 * S)}px "Instrument Serif", Georgia, serif`;
        ctx.fillText(`0${i + 1}`, 92 * S, y + 26 * S);
        ctx.fillStyle = '#FAF9F6'; ctx.font = `500 ${Math.round((isWide ? 36 : 38) * S)}px "Plus Jakarta Sans", sans-serif`;
        wrapLines(ctx, b, W - 340 * S, 2).forEach((ln, li) => {
          ctx.fillText(ln, 232 * S, y + 36 * S + li * 48 * S);
        });
        ctx.restore();
      });
      drawBrandTopPill(ctx, W, H, D, acc, true);
      return;
    }

    drawBrandCloser(ctx, W, H, (L - 11.4) / 2.6, D, acc, true);
  }

  // =========================================================================
  // CLIENT FILM 03: BOLD FLASH PROMO / HIGH-CTR KINETIC (14s Full HD)
  // =========================================================================
  function drawClientKinetic(ctx, W, H, t, D, cueState) {
    const L = t % 14.0;
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const acc = hexToRgb(D.accentHex, [220, 38, 38]);
    const callout = extractCallout(D.title, D.body);
    const bullets = parseHighlights(D.body, D.title);

    const cue = L < 2.8 ? 0 : L < 6.4 ? 1 : L < 10.6 ? 2 : 3;
    fireCue(cueState, cue, cue === 0 ? 'pop' : cue === 3 ? 'chime' : 'whoosh');

    // Act 1 (0–2.8s): High-CTR Kinetic Accent Stripe + Oversized Promo Callout
    if (L < 2.8) {
      const p = L / 2.8;
      ctx.fillStyle = '#0A0A0C'; ctx.fillRect(0, 0, W, H);
      const barP = easeOutExpo(p / 0.34);
      ctx.fillStyle = rgbCss(acc, 1);
      ctx.fillRect(0, cy - 115 * S, W * barP, 220 * S);

      const slide = (1 - easeOutExpo(p / 0.40)) * 120 * S;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round((isWide ? 164 : 122) * S)}px "Syne", "Plus Jakarta Sans", sans-serif`;
      ctx.strokeStyle = 'rgba(250,249,246,0.28)'; ctx.lineWidth = 3 * S;
      ctx.strokeText(callout, cx + slide, cy - 220 * S);
      ctx.fillStyle = '#0A0A0C'; ctx.fillText(callout, cx - slide * 0.4, cy - 4 * S);
      ctx.fillStyle = '#FAF9F6'; ctx.fillText(D.brand.toUpperCase().slice(0, 14), cx + slide * 0.3, cy + 218 * S);

      ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(`PROMO RESMI · ${D.brand.toUpperCase().slice(0, 22)}`, cx, 110 * S);
      return;
    }

    // Act 2 (2.8–6.4s): Poster Hero + Diagonal Stamp Badge
    if (L < 6.4) {
      const p = (L - 2.8) / 3.6;
      ctx.fillStyle = '#0A0A0C'; ctx.fillRect(0, 0, W, H);
      const pop = easeOutBack(p / 0.36, 1.25);
      const pw = isWide ? 600 * S : 880 * S;
      const ph = isWide ? 600 * S : 880 * S;
      const px = isWide ? 104 * S : cx - pw / 2;
      const py = isWide ? cy - ph / 2 + 24 * S : 210 * S;

      ctx.save();
      ctx.translate(px + pw / 2, py + ph / 2);
      ctx.scale(0.84 + 0.16 * clamp01(pop), 0.84 + 0.16 * clamp01(pop));
      drawClientPoster(ctx, -pw / 2, -ph / 2, pw, ph, 16 * S, D, acc, 1.0 + p * 0.08);
      ctx.strokeStyle = rgbCss(acc, 0.9); ctx.lineWidth = 4 * S;
      ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 16 * S); ctx.stroke();
      ctx.restore();

      // Dynamic Corner Promo Tag
      ctx.save();
      ctx.translate(px + pw - 90 * S, py + 74 * S);
      ctx.rotate(-0.10);
      ctx.fillStyle = rgbCss(acc, 1);
      ctx.beginPath(); ctx.roundRect(-130 * S, -38 * S, 260 * S, 76 * S, 10 * S); ctx.fill();
      ctx.fillStyle = '#FAF9F6'; ctx.font = `800 ${Math.round(28 * S)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(callout.slice(0, 12), 0, 2 * S);
      ctx.restore();

      const tx = isWide ? 770 * S : 76 * S;
      const ty = isWide ? 240 * S : 1165 * S;
      const tw = isWide ? W - tx - 84 * S : W - 152 * S;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(D.brand.toUpperCase().slice(0, 26), tx, ty);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `800 ${Math.round((isWide ? 66 : 62) * S)}px "Plus Jakarta Sans", sans-serif`;
      wrapLines(ctx, D.title.toUpperCase(), tw, 3).forEach((ln, i) => ctx.fillText(ln, tx, ty + 46 * S + i * 74 * S));
      ctx.fillStyle = '#D4D4D8'; ctx.font = `500 ${Math.round(26 * S)}px "Plus Jakarta Sans", sans-serif`;
      wrapLines(ctx, D.body, tw, 3).forEach((ln, i) => ctx.fillText(ln, tx, ty + 295 * S + i * 38 * S));
      drawBrandTopPill(ctx, W, H, D, acc, true);
      return;
    }

    // Act 3 (6.4–10.6s): High-Impact Promo Bar Stack
    if (L < 10.6) {
      const p = (L - 6.4) / 4.2;
      ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(`JANGAN LEWATKAN · ${D.brand.toUpperCase().slice(0, 18)}`, 84 * S, isWide ? 148 * S : 210 * S);
      ctx.fillStyle = '#0E0E10'; ctx.font = `800 ${Math.round((isWide ? 72 : 68) * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(D.title.slice(0, 30), 84 * S, isWide ? 196 * S : 264 * S);

      const startY = isWide ? 340 * S : 430 * S;
      const rowH = isWide ? 185 * S : 260 * S;
      bullets.forEach((b, i) => {
        const sp = easeOutBack((p - i * 0.16) / 0.32, 1.2);
        const y = startY + i * (rowH + 26 * S) + (1 - clamp01(sp)) * 55 * S;
        const darkRow = i === 0;
        ctx.save(); ctx.globalAlpha = clamp01(sp);
        ctx.fillStyle = darkRow ? rgbCss(acc, 1) : '#0E0E10';
        ctx.beginPath(); ctx.roundRect(84 * S, y, W - 168 * S, rowH, 14 * S); ctx.fill();
        ctx.fillStyle = '#FAF9F6'; ctx.font = `800 ${Math.round(48 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(`0${i + 1}`, 124 * S, y + 32 * S);
        ctx.font = `700 ${Math.round((isWide ? 34 : 36) * S)}px "Plus Jakarta Sans", sans-serif`;
        wrapLines(ctx, b, W - 340 * S, 2).forEach((ln, li) => ctx.fillText(ln, 224 * S, y + 38 * S + li * 48 * S));
        ctx.restore();
      });
      drawBrandTopPill(ctx, W, H, D, acc, false);
      return;
    }

    drawBrandCloser(ctx, W, H, (L - 10.6) / 3.4, D, acc, true);
  }

  // =========================================================================
  // CLIENT FILM 04: CORPORATE & EVENT SPOTLIGHT (14s Full HD — Linear Swiss Grid)
  // =========================================================================
  function drawClientSpotlight(ctx, W, H, t, D, cueState) {
    const L = t % 14.0;
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const acc = hexToRgb(D.accentHex, [212, 184, 134]);
    const bullets = parseHighlights(D.body, D.title);

    const cue = L < 3.4 ? 0 : L < 7.2 ? 1 : L < 11.2 ? 2 : 3;
    fireCue(cueState, cue, cue === 0 ? 'pop' : cue === 3 ? 'chime' : 'click');

    const drawGridBg = () => {
      ctx.fillStyle = '#0B0D12'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.055)'; ctx.lineWidth = 1.4;
      for (let gx = 0; gx < W; gx += 120 * S) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy < H; gy += 120 * S) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    };

    // Act 1 (0–3.4s): Precision Swiss Grid Blueprint + Brand Emblem + Title
    if (L < 3.4) {
      const p = L / 3.4;
      drawGridBg();
      const drawP = easeOutExpo(p / 0.55);
      ctx.strokeStyle = rgbCss(acc, 0.55); ctx.lineWidth = 2.2 * S;
      ctx.strokeRect(72 * S, 130 * S, (W - 144 * S) * drawP, H - 260 * S);

      drawClientBrandMark(ctx, isWide ? 176 * S : cx, isWide ? 240 * S : 320 * S, 118 * S, D, acc, true);
      ctx.textAlign = isWide ? 'left' : 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(`OFFICIAL ANNOUNCEMENT · ${D.brand.toUpperCase().slice(0, 22)}`, isWide ? 118 * S : cx, isWide ? 340 * S : 440 * S);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 96 : 84) * S)}px "Instrument Serif", Georgia, serif`;
      wrapLines(ctx, D.title, W - 220 * S, 3).forEach((ln, i) => {
        ctx.fillText(ln, isWide ? 118 * S : cx, (isWide ? 396 : 510) * S + i * 102 * S);
      });
      ctx.fillStyle = '#A1A1AA'; ctx.font = `500 ${Math.round(26 * S)}px "Plus Jakarta Sans", sans-serif`;
      wrapLines(ctx, D.body, W - 240 * S, 3).forEach((ln, i) => {
        ctx.fillText(ln, isWide ? 118 * S : cx, (isWide ? 720 : 880) * S + i * 42 * S);
      });
      return;
    }

    // Act 2 (3.4–7.2s): Framed Poster + Telemetry Spec Sidebar
    if (L < 7.2) {
      const p = (L - 3.4) / 3.8;
      drawGridBg();
      const pop = easeOutExpo(p / 0.35);
      if (isWide) {
        drawClientPoster(ctx, 92 * S, 154 * S, 760 * S, 760 * S, 14 * S, D, acc, 1.0 + p * 0.08);
        const rx = 920 * S, rw = W - rx - 88 * S;
        ctx.fillStyle = '#131722'; ctx.strokeStyle = rgbCss(acc, 0.55); ctx.lineWidth = 2 * S;
        ctx.beginPath(); ctx.roundRect(rx, 154 * S, rw, 760 * S, 14 * S); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText('RINGKASAN PROGRAM / PROMO', rx + 38 * S, 206 * S);
        bullets.forEach((b, i) => {
          const sp = clamp01((p - i * 0.14) / 0.30);
          ctx.save(); ctx.globalAlpha = sp;
          ctx.fillStyle = rgbCss(acc, 0.25); ctx.fillRect(rx + 38 * S, 276 * S + i * 195 * S, rw - 76 * S, 1.5);
          ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(18 * S)}px "JetBrains Mono", monospace`;
          ctx.fillText(`POIN 0${i + 1}`, rx + 38 * S, 298 * S + i * 195 * S);
          ctx.fillStyle = '#FAF9F6'; ctx.font = `600 ${Math.round(28 * S)}px "Plus Jakarta Sans", sans-serif`;
          wrapLines(ctx, b, rw - 76 * S, 3).forEach((ln, li) => ctx.fillText(ln, rx + 38 * S, 336 * S + i * 195 * S + li * 38 * S));
          ctx.restore();
        });
      } else {
        drawClientPoster(ctx, 84 * S, 180 * S + (1 - pop) * 40 * S, W - 168 * S, 780 * S, 14 * S, D, acc, 1.0 + p * 0.08);
        const by = 1020 * S;
        bullets.forEach((b, i) => {
          const sp = clamp01((p - i * 0.14) / 0.30);
          ctx.save(); ctx.globalAlpha = sp;
          ctx.fillStyle = '#131722'; ctx.strokeStyle = rgbCss(acc, 0.45); ctx.lineWidth = 2 * S;
          ctx.beginPath(); ctx.roundRect(84 * S, by + i * 215 * S, W - 168 * S, 185 * S, 12 * S); ctx.fill(); ctx.stroke();
          drawCheckCircle(ctx, 144 * S, by + i * 215 * S + 92 * S, 26 * S, rgbCss(acc, 1), '#0B0D12');
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillStyle = '#FAF9F6'; ctx.font = `600 ${Math.round(30 * S)}px "Plus Jakarta Sans", sans-serif`;
          wrapLines(ctx, b, W - 310 * S, 2).forEach((ln, li) => ctx.fillText(ln, 198 * S, by + i * 215 * S + 46 * S + li * 42 * S));
          ctx.restore();
        });
      }
      drawBrandTopPill(ctx, W, H, D, acc, true);
      return;
    }

    // Act 3 (7.2–11.2s): Full-Bleed Atmospheric Banner + Action Callout
    if (L < 11.2) {
      const p = (L - 7.2) / 4.0;
      drawClientPoster(ctx, 0, 0, W, H, 0, D, acc, 1.04 + p * 0.08);
      ctx.fillStyle = 'rgba(11,13,18,0.72)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = rgbCss(acc, 0.55); ctx.lineWidth = 2 * S;
      ctx.strokeRect(56 * S, 56 * S, W - 112 * S, H - 112 * S);

      const pop = easeOutExpo(p / 0.35);
      ctx.save(); ctx.globalAlpha = pop;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = rgbCss(acc, 1); ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(`TERBUKA SEKARANG · ${D.brand.toUpperCase().slice(0, 22)}`, cx, cy - 170 * S);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 92 : 78) * S)}px "Instrument Serif", Georgia, serif`;
      wrapLines(ctx, D.title, W * 0.80, 2).forEach((ln, i) => ctx.fillText(ln, cx, cy - 40 * S + i * 94 * S));
      ctx.fillStyle = '#D4D4D8'; ctx.font = `500 ${Math.round(28 * S)}px "Plus Jakarta Sans", sans-serif`;
      wrapLines(ctx, D.body, W * 0.76, 2).forEach((ln, i) => ctx.fillText(ln, cx, cy + 165 * S + i * 42 * S));
      ctx.restore();
      drawBrandTopPill(ctx, W, H, D, acc, true);
      return;
    }

    drawBrandCloser(ctx, W, H, (L - 11.2) / 2.8, D, acc, true);
  }

  const CLIENT_PRESETS = [
    { id: 'client_keynote', label: '01 · Brand Keynote Reveal (14 dtk HD)' },
    { id: 'client_editorial', label: '02 · Luxury Magazine Editorial (14 dtk HD)' },
    { id: 'client_kinetic', label: '03 · Bold Flash Promo CTR (14 dtk HD)' },
    { id: 'client_spotlight', label: '04 · Corporate & Event Spotlight (14 dtk HD)' },
  ];

  function drawClientAd(ctx, W, H, t, preset, D, cueState) {
    if (preset === 'client_editorial') return drawClientEditorial(ctx, W, H, t, D, cueState);
    if (preset === 'client_kinetic') return drawClientKinetic(ctx, W, H, t, D, cueState);
    if (preset === 'client_spotlight') return drawClientSpotlight(ctx, W, H, t, D, cueState);
    return drawClientKeynote(ctx, W, H, t, D, cueState);
  }

  root.KazeClientMotion = { CLIENT_PRESETS, drawClientAd, drawClientBrandMark, drawClientPoster, parseHighlights };
})(typeof window !== 'undefined' ? window : globalThis);
