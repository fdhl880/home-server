// KAZEPLAY Corporate Art-Direction Engine v2.0 (`web/fine_art_corporate.js`)
// Benchmarked against Pentagram, Collins, Koto, Studio Dumbar, Aesop, Kinfolk, LeBoYe, Thinking*Room & Sciencewerk.
// Replaces flat procedural vector covers across 33 Tier B/C SKUs with 6 distinct tactile photography & physical mockup systems:
//   1. chiaroscuro_bleed     — Full-bleed dramatic studio photography + monumental Instrument Serif typography
//   2. kinfolk_split         — Editorial 56/44 asymmetric split monograph (warm museum paper + tactile photo)
//   3. letterpress_stationery — Tactile cotton paper & sunlit stationery framing with classical centered serif
//   4. physical_dossier      — Real physical brand collateral / hardcover mockup + Swiss color-spec header band
//   5. kinetic_impact        — Studio Dumbar / Sciencewerk high-contrast Syne 800 headline over dramatic photo
//   6. commerce_podium       — Architectural travertine product display stage ready for merchant photography
// PLUS provides `window.KazeCorporateSpecs` (Design Philosophy, HEX/RGB/CMYK Print Palette, Typography & Paper Spec) for ALL 42 SKUs!
(function (root) {
  const FA = root.KazeFineArt || (typeof require === 'function' ? require('./fine_art_core') : null);
  if (!FA) return;

  const SERIF = '"Instrument Serif", Georgia, serif';
  const SANS = '"Plus Jakarta Sans", sans-serif';
  const SYNE = '"Syne", "Plus Jakarta Sans", sans-serif';
  const MONO = '"JetBrains Mono", monospace';

  function hexToRgbCmyk(hex) {
    const h = String(hex || '#0E0E10').replace('#', '').trim();
    const r = parseInt(h.slice(0, 2), 16) || 0;
    const g = parseInt(h.slice(2, 4), 16) || 0;
    const b = parseInt(h.slice(4, 6), 16) || 0;
    const rf = r / 255, gf = g / 255, bf = b / 255;
    const k = 1 - Math.max(rf, gf, bf);
    const c = k >= 1 ? 0 : Math.round(((1 - rf - k) / (1 - k)) * 100);
    const m = k >= 1 ? 0 : Math.round(((1 - gf - k) / (1 - k)) * 100);
    const y = k >= 1 ? 0 : Math.round(((1 - bf - k) / (1 - k)) * 100);
    return { hex: '#' + h.toUpperCase(), rgb: `${r}, ${g}, ${b}`, cmyk: `${c}/${m}/${y}/${Math.round(k * 100)}` };
  }

  function resolveAccent(cfg, fallback) {
    return (cfg && cfg.accentTouched && cfg.accent) ? cfg.accent : fallback;
  }

  function cleanLines(ctx, raw, maxW, maxLines) {
    const s = String(raw || '').trim();
    if (!s) return [];
    if (s.includes('\n')) {
      const explicit = s.split('\n').map((l) => l.trim()).filter(Boolean);
      if (explicit.length <= maxLines) return explicit;
      return FA.wrapLines(ctx, explicit.join(' '), maxW, maxLines);
    }
    return FA.wrapLines(ctx, s, maxW, maxLines);
  }

  function cleanSub(raw, fallback) {
    const s = String(raw || fallback || '').trim();
    if (!s) return '';
    return s.replace(/\s*\|\s*/g, ' — ').replace(/\s*•\s*/g, ' · ');
  }

  function drawSubtleGrain(ctx, W, H, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity || 0.03;
    ctx.fillStyle = '#000';
    for (let y = 0; y < H; y += 6) {
      for (let x = (y % 12 === 0 ? 0 : 3); x < W; x += 12) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.restore();
  }

  // ==================== 6 DISTINCT CORPORATE ART-DIRECTION RENDERERS ====================

  // 1. CHIAROSCURO FULL-BLEED EDITORIAL (Ritz Paris x Vogue x Diptyque x Porsche Design)
  function renderChiaroscuroBleed(ctx, W, H, cfg, bgImg, logoImg, opts, meta) {
    const artOnly = Boolean(opts && opts.artOnly);
    const acc = resolveAccent(cfg, meta.acc);
    const darkTone = meta.bg || '#0B0B0D';

    ctx.fillStyle = darkTone;
    ctx.fillRect(0, 0, W, H);
    if (bgImg && bgImg.naturalWidth) {
      FA.drawCoverPhoto(ctx, bgImg, 0, 0, W, H);
    }

    // Sculptural directional chiaroscuro gradient — preserves luminous hero subject in upper/mid frame!
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (meta.align === 'top') {
      g.addColorStop(0, 'rgba(8,8,10,0.84)');
      g.addColorStop(0.42, 'rgba(8,8,10,0.34)');
      g.addColorStop(0.75, 'rgba(8,8,10,0.12)');
      g.addColorStop(1, 'rgba(8,8,10,0.72)');
    } else {
      g.addColorStop(0, 'rgba(8,8,10,0.48)');
      g.addColorStop(0.28, 'rgba(8,8,10,0.06)');
      g.addColorStop(0.56, 'rgba(8,8,10,0.22)');
      g.addColorStop(0.80, 'rgba(8,8,10,0.76)');
      g.addColorStop(1, 'rgba(8,8,10,0.94)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawSubtleGrain(ctx, W, H, 0.025);
    if (artOnly) return;

    const pad = 74;
    const badge = String(cfg.badge || meta.defBadge).toUpperCase().slice(0, 46);
    const title = String(cfg.title || meta.defTitle).trim();
    const sub = cleanSub(cfg.sub, meta.defSub);
    const cta = String(cfg.cta || meta.defCta).toUpperCase().slice(0, 48);
    const brand = String(cfg.brand || 'KAZEPLAY').toUpperCase().slice(0, 28);

    // Clean top editorial eyebrow (single crisp line — zero clutter!)
    ctx.textBaseline = 'top';
    ctx.font = `700 14px ${MONO}`;
    ctx.fillStyle = acc;
    FA.drawTracked(ctx, badge, pad, 56, 2.2, 'left');
    ctx.fillStyle = 'rgba(250,249,246,0.72)';
    FA.drawTracked(ctx, meta.edition || 'MMXXVII', W - pad, 56, 2.0, 'right');

    // Monumental Editorial Headline (bottom-anchored or center-anchored per composition)
    const isCenter = meta.textAlign === 'center';
    const tx = isCenter ? W / 2 : pad;
    const maxW = W - pad * 2;
    ctx.font = `400 94px ${SERIF}`;
    const lines = cleanLines(ctx, title, maxW, 2);
    const lineH = 104;
    const baseY = meta.align === 'top' ? 128 : (lines.length === 1 ? 748 : 668);

    ctx.textAlign = isCenter ? 'center' : 'left';
    lines.forEach((ln, idx) => {
      const italic = idx === 1 || (lines.length === 1 && meta.italicSingle);
      FA.fitFont(ctx, ln, maxW, 112, 56, SERIF, 400, italic ? 'italic' : 'normal');
      ctx.fillStyle = italic ? acc : '#FAF8F3';
      ctx.fillText(ln, tx, baseY + idx * lineH);
    });

    // Concise human-scale editorial subtitle (crisp & readable even at mobile thumbnail size!)
    const subY = baseY + lines.length * lineH + 14;
    ctx.font = `400 22px ${SANS}`;
    ctx.fillStyle = 'rgba(244,240,232,0.88)';
    FA.wrapLines(ctx, sub, maxW * (isCenter ? 0.84 : 0.86), 2).forEach((ln, i) => {
      ctx.fillText(ln, tx, subY + i * 32);
    });

    // Single crisp bottom architectural hairline + Brand & CTA
    ctx.fillStyle = 'rgba(250,249,246,0.22)';
    ctx.fillRect(pad, 984, W - pad * 2, 1.4);
    ctx.textBaseline = 'middle';
    ctx.font = `700 13.5px ${MONO}`;
    ctx.fillStyle = '#FAF8F3';
    FA.drawTracked(ctx, brand, pad, 1022, 2.0, 'left');
    ctx.fillStyle = acc;
    FA.drawTracked(ctx, cta, W - pad, 1022, 1.8, 'right');

    FA.drawOptionalLogo(ctx, logoImg, W - pad, 106, 72);
  }

  // 2. KINFOLK / CEREAL ASYMMETRIC SPLIT MONOGRAPH (Pentagram x LeBoYe x Kinfolk)
  function renderKinfolkSplit(ctx, W, H, cfg, bgImg, logoImg, opts, meta) {
    const artOnly = Boolean(opts && opts.artOnly);
    const acc = resolveAccent(cfg, meta.acc);
    const paper = meta.paper || '#F5F1E8';
    const ink = meta.ink || '#141416';
    const muted = meta.muted || '#5C5952';
    const photoLeft = meta.photoSide !== 'right';
    const splitX = photoLeft ? 580 : 500;

    if (!artOnly) {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
    }

    // Hero Tactile Photograph occupying clean asymmetric half (with subtle museum shadow seam)
    const px = photoLeft ? 0 : splitX;
    const pw = photoLeft ? splitX : (W - splitX);
    ctx.save();
    ctx.fillStyle = '#18181A';
    ctx.fillRect(px, 0, pw, H);
    if (bgImg && bgImg.naturalWidth) {
      FA.drawCoverPhoto(ctx, bgImg, px, 0, pw, H);
    }
    // Delicate edge polish tint
    const pg = ctx.createLinearGradient(px, 0, px, H);
    pg.addColorStop(0, 'rgba(14,14,16,0.08)');
    pg.addColorStop(0.85, 'rgba(14,14,16,0.04)');
    pg.addColorStop(1, 'rgba(14,14,16,0.22)');
    ctx.fillStyle = pg;
    ctx.fillRect(px, 0, pw, H);
    ctx.restore();

    if (artOnly) return;

    // Editorial Text Column
    const tx = photoLeft ? (splitX + 52) : 56;
    const tw = (photoLeft ? (W - splitX) : splitX) - 104;
    const badge = String(cfg.badge || meta.defBadge).toUpperCase().slice(0, 32);
    const title = String(cfg.title || meta.defTitle).trim();
    const sub = cleanSub(cfg.sub, meta.defSub);
    const cta = String(cfg.cta || meta.defCta).toUpperCase().slice(0, 38);
    const brand = String(cfg.brand || 'KAZEPLAY').toUpperCase().slice(0, 26);

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = acc;
    ctx.font = `700 13.5px ${MONO}`;
    FA.drawTracked(ctx, badge, tx, 78, 1.8, 'left');

    // Architectural Accent Rule
    ctx.fillStyle = acc;
    ctx.fillRect(tx, 118, 56, 3);

    // Expressive Monumental Serif Title
    ctx.font = `400 72px ${SERIF}`;
    const lines = cleanLines(ctx, title, tw, 3);
    let cy = 164;
    lines.forEach((ln, idx) => {
      const sz = FA.fitFont(ctx, ln, tw, 84, 42, SERIF, 400, idx === lines.length - 1 ? 'italic' : 'normal');
      ctx.fillStyle = idx === lines.length - 1 ? acc : ink;
      ctx.fillText(ln, tx, cy);
      cy += Math.round(sz * 1.04);
    });

    // Editorial Body Copy
    ctx.fillStyle = muted;
    ctx.font = `400 20px ${SANS}`;
    const subLines = FA.wrapLines(ctx, sub, tw, 4);
    let sy = cy + 28;
    subLines.forEach((ln) => { ctx.fillText(ln, tx, sy); sy += 31; });

    // Optional Spec / Highlight Pill List (max 2 clean architectural rows!)
    if (Array.isArray(meta.highlights) && meta.highlights.length) {
      let hy = Math.max(sy + 44, 675);
      meta.highlights.slice(0, 2).forEach(([k, v]) => {
        ctx.fillStyle = meta.rule || 'rgba(20,20,22,0.14)';
        ctx.fillRect(tx, hy, tw, 1.2);
        ctx.fillStyle = acc;
        ctx.font = `700 12px ${MONO}`;
        FA.drawTracked(ctx, k, tx, hy + 16, 1.5, 'left');
        ctx.fillStyle = ink;
        ctx.font = `600 18px ${SANS}`;
        ctx.fillText(v, tx, hy + 38);
        hy += 84;
      });
    }

    // Bottom Brand & Format Anchor
    ctx.fillStyle = meta.rule || 'rgba(20,20,22,0.18)';
    ctx.fillRect(tx, 938, tw, 1.4);
    ctx.fillStyle = ink;
    ctx.font = `700 13px ${MONO}`;
    FA.drawTracked(ctx, brand, tx, 962, 1.6, 'left');
    ctx.fillStyle = acc;
    ctx.font = `700 12.5px ${MONO}`;
    FA.drawTracked(ctx, cta, tx, 992, 1.4, 'left');

    FA.drawOptionalLogo(ctx, logoImg, photoLeft ? (W - 52) : (splitX - 48), 72, 62);
  }

  // 3. LUXURY LETTERPRESS STATIONERY (Royal Cotton Paper & Organic Light)
  function renderLetterpressStationery(ctx, W, H, cfg, bgImg, logoImg, opts, meta) {
    const artOnly = Boolean(opts && opts.artOnly);
    const acc = resolveAccent(cfg, meta.acc);
    const ink = meta.ink || '#1C1917';
    const isDark = meta.dark;

    ctx.fillStyle = meta.bg || '#F3EFE6';
    ctx.fillRect(0, 0, W, H);
    if (bgImg && bgImg.naturalWidth) {
      FA.drawCoverPhoto(ctx, bgImg, 0, 0, W, H);
    }

    // Soft editorial gallery scrim so classical letterpress serif reads effortlessly over real sunlit cotton paper!
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (isDark) {
      g.addColorStop(0, 'rgba(12,12,14,0.34)');
      g.addColorStop(0.50, 'rgba(12,12,14,0.14)');
      g.addColorStop(1, 'rgba(12,12,14,0.88)');
    } else {
      g.addColorStop(0, 'rgba(247,244,237,0.35)');
      g.addColorStop(0.54, 'rgba(247,244,237,0.18)');
      g.addColorStop(0.76, 'rgba(247,244,237,0.84)');
      g.addColorStop(1, 'rgba(247,244,237,0.96)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (artOnly) return;

    // Centered Editorial Plaque (Lower Third — lets the real sunlit paper/cake/wax seal breathe unobstructed!)
    const badge = String(cfg.badge || meta.defBadge).toUpperCase().slice(0, 46);
    const title = String(cfg.title || meta.defTitle).replace(/\n/g, ' ').trim();
    const sub = cleanSub(cfg.sub, meta.defSub);
    const cta = String(cfg.cta || meta.defCta).toUpperCase().slice(0, 46);

    ctx.textBaseline = 'top';
    ctx.fillStyle = isDark ? acc : '#755628';
    ctx.font = `700 14px ${MONO}`;
    FA.drawTracked(ctx, badge, W / 2, 58, 2.4, 'center');

    // Monumental Centered Letterpress Title (re-assert center align after drawTracked!)
    ctx.textAlign = 'center';
    const titleY = 736;
    const tSz = FA.fitFont(ctx, title, 900, 102, 50, SERIF, 400, 'italic');
    ctx.fillStyle = isDark ? '#FAF8F3' : ink;
    ctx.fillText(title, W / 2, titleY);

    ctx.fillStyle = isDark ? acc : '#8B6A35';
    ctx.fillRect(W / 2 - 48, titleY + tSz + 16, 96, 2);

    ctx.textAlign = 'center';
    ctx.font = `400 21px ${SANS}`;
    ctx.fillStyle = isDark ? 'rgba(245,242,235,0.88)' : '#3F3B37';
    FA.wrapLines(ctx, sub, 840, 2).forEach((ln, i) => {
      ctx.fillText(ln, W / 2, titleY + tSz + 36 + i * 30);
    });

    ctx.font = `700 13.5px ${MONO}`;
    ctx.fillStyle = isDark ? acc : '#755628';
    FA.drawTracked(ctx, cta, W / 2, 1004, 2.0, 'center');

    FA.drawOptionalLogo(ctx, logoImg, W - 64, 56, 62);
  }

  // 4. CORPORATE PHYSICAL DOSSIER & COLLATERAL SHOWCASE (Pentagram x Aesop x Braun)
  function renderPhysicalDossier(ctx, W, H, cfg, bgImg, logoImg, opts, meta) {
    const artOnly = Boolean(opts && opts.artOnly);
    const acc = resolveAccent(cfg, meta.acc);
    const isDark = Boolean(meta.dark);
    const bg = isDark ? '#0D0D10' : '#F4F1EA';
    const ink = isDark ? '#FAF8F3' : '#111113';
    const muted = isDark ? '#A8A59E' : '#57534E';
    const rule = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(17,17,19,0.14)';

    if (!artOnly) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    // Upper 64% Crisp Physical Mockup Photograph (framed edge-to-edge cleanly!)
    const splitY = 678;
    ctx.save();
    ctx.fillStyle = '#141418';
    ctx.fillRect(0, 0, W, splitY);
    if (bgImg && bgImg.naturalWidth) {
      FA.drawCoverPhoto(ctx, bgImg, 0, 0, W, splitY);
    }
    const fg = ctx.createLinearGradient(0, 0, 0, splitY);
    fg.addColorStop(0, 'rgba(10,10,12,0.64)');
    fg.addColorStop(0.16, 'rgba(10,10,12,0.22)');
    fg.addColorStop(0.34, 'rgba(10,10,12,0.0)');
    fg.addColorStop(1, isDark ? 'rgba(13,13,16,0.52)' : 'rgba(14,14,16,0.12)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, splitY);
    ctx.restore();

    // Accent hairline divider separating physical photograph from Swiss corporate dossier footer
    ctx.fillStyle = acc;
    ctx.fillRect(0, splitY, W, 3);
    if (artOnly) return;

    const pad = 64;
    const badge = String(cfg.badge || meta.defBadge).toUpperCase().slice(0, 48);
    const title = String(cfg.title || meta.defTitle).replace(/\n/g, ' ').trim();
    const sub = cleanSub(cfg.sub, meta.defSub);
    const cta = String(cfg.cta || meta.defCta).toUpperCase().slice(0, 48);
    const brand = String(cfg.brand || 'KAZEPLAY').toUpperCase().slice(0, 26);

    // Top-left photo tag + Right Palette Swatches (True Corporate Identity System look!)
    ctx.textBaseline = 'middle';
    ctx.font = `700 13.5px ${MONO}`;
    ctx.fillStyle = '#FAF8F3';
    FA.drawTracked(ctx, badge, pad, 54, 2.0, 'left');

    const swatches = meta.swatches || [bg, acc, ink];
    swatches.slice(0, 4).forEach((hex, idx) => {
      const sx = W - pad - (swatches.length - idx) * 28;
      ctx.fillStyle = hex;
      ctx.fillRect(sx, 42, 22, 22);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(sx, 42, 22, 22);
    });

    // Lower Corporate Dossier Typography
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const tSz = FA.fitFont(ctx, title, W - pad * 2, 82, 46, SERIF, 400, 'normal');
    ctx.fillStyle = ink;
    ctx.fillText(title, pad, splitY + 34);

    ctx.font = `400 21px ${SANS}`;
    ctx.fillStyle = muted;
    FA.wrapLines(ctx, sub, W - pad * 2, 2).forEach((ln, i) => {
      ctx.fillText(ln, pad, splitY + 42 + tSz + 10 + i * 30);
    });

    // Crisp Bottom Corporate Spec Bar
    ctx.fillStyle = rule;
    ctx.fillRect(pad, 982, W - pad * 2, 1.4);
    ctx.textBaseline = 'middle';
    ctx.font = `700 13.5px ${MONO}`;
    ctx.fillStyle = ink;
    FA.drawTracked(ctx, brand, pad, 1020, 1.8, 'left');
    ctx.fillStyle = acc;
    FA.drawTracked(ctx, cta, W - pad, 1020, 1.8, 'right');

    FA.drawOptionalLogo(ctx, logoImg, W - pad, 92, 68);
  }

  // 5. STUDIO DUMBAR / SCIENCEWERK KINETIC IMPACT (Bold Gen-Z, Esports, Pensi, YouTube)
  function renderKineticImpact(ctx, W, H, cfg, bgImg, logoImg, opts, meta) {
    const artOnly = Boolean(opts && opts.artOnly);
    const acc = resolveAccent(cfg, meta.acc);

    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, W, H);
    if (bgImg && bgImg.naturalWidth) {
      FA.drawCoverPhoto(ctx, bgImg, 0, 0, W, H);
    }

    // High-contrast dark directional scrim + vertical accent spine
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(7,7,9,0.52)');
    g.addColorStop(0.40, 'rgba(7,7,9,0.18)');
    g.addColorStop(0.75, 'rgba(7,7,9,0.82)');
    g.addColorStop(1, 'rgba(7,7,9,0.96)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Bold 18px Vertical Accent Spine (Studio Dumbar / Sciencewerk architectural anchor)
    ctx.fillStyle = acc;
    ctx.fillRect(0, 0, 18, H);
    if (artOnly) return;

    const pad = 70;
    const badge = String(cfg.badge || meta.defBadge).toUpperCase().slice(0, 46);
    const title = String(cfg.title || meta.defTitle).toUpperCase().trim();
    const sub = cleanSub(cfg.sub, meta.defSub);
    const cta = String(cfg.cta || meta.defCta).toUpperCase().slice(0, 48);
    const brand = String(cfg.brand || 'KAZEPLAY').toUpperCase().slice(0, 26);

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    // Crisp Pill Tag top-left
    ctx.font = `700 14px ${MONO}`;
    const bw = ctx.measureText(badge).width + 32;
    ctx.fillStyle = acc;
    ctx.fillRect(pad, 56, Math.min(bw, 560), 34);
    ctx.fillStyle = meta.badgeInk || '#070709';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, pad + 16, 73);

    // Oversized High-Impact Syne / Jakarta Display Headline
    ctx.textBaseline = 'top';
    const maxW = W - pad * 2;
    ctx.font = `800 84px ${SYNE}`;
    const lines = cleanLines(ctx, title, maxW, 2);
    const baseY = lines.length === 1 ? 734 : 642;
    lines.forEach((ln, idx) => {
      FA.fitFont(ctx, ln, maxW, 108, 52, SYNE, 800, 'normal');
      ctx.fillStyle = idx === 1 ? acc : '#FAF9F6';
      ctx.fillText(ln, pad, baseY + idx * 100);
    });

    const subY = baseY + lines.length * 100 + 18;
    ctx.font = `500 21px ${SANS}`;
    ctx.fillStyle = 'rgba(244,244,245,0.86)';
    FA.wrapLines(ctx, sub, maxW * 0.88, 2).forEach((ln, i) => ctx.fillText(ln, pad, subY + i * 30));

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(pad, 982, maxW, 1.4);
    ctx.textBaseline = 'middle';
    ctx.font = `700 14px ${MONO}`;
    ctx.fillStyle = '#FAF9F6';
    FA.drawTracked(ctx, brand, pad, 1020, 1.8, 'left');
    ctx.fillStyle = acc;
    FA.drawTracked(ctx, cta, W - pad, 1020, 1.8, 'right');

    FA.drawOptionalLogo(ctx, logoImg, W - pad, 54, 72);
  }

  // 6. LUXURY ARCHITECTURAL E-COMMERCE PODIUM (Aesop x Apple Studio Product Frame)
  function renderCommercePodium(ctx, W, H, cfg, bgImg, logoImg, opts, meta) {
    const artOnly = Boolean(opts && opts.artOnly);
    const acc = resolveAccent(cfg, meta.acc);

    ctx.fillStyle = '#EAE4D8';
    ctx.fillRect(0, 0, W, H);
    if (bgImg && bgImg.naturalWidth) {
      FA.drawCoverPhoto(ctx, bgImg, 0, 0, W, H);
    }

    // Subtle top & bottom framing bands leaving the stepped travertine podium 100% sunlit & unobstructed!
    ctx.fillStyle = '#0E0E10';
    ctx.fillRect(0, 0, W, 94);
    ctx.fillRect(0, 910, W, 170);
    ctx.fillStyle = acc;
    ctx.fillRect(0, 94, W, 3);
    ctx.fillRect(0, 907, W, 3);
    if (artOnly) return;

    const pad = 60;
    const badge = String(cfg.badge || meta.defBadge).toUpperCase().slice(0, 44);
    const title = String(cfg.title || meta.defTitle).replace(/\n/g, ' ').trim();
    const cta = String(cfg.cta || meta.defCta).toUpperCase().slice(0, 32);

    ctx.textBaseline = 'middle';
    ctx.font = `700 14px ${MONO}`;
    ctx.fillStyle = '#FAF9F6';
    FA.drawTracked(ctx, badge, pad, 47, 2.0, 'left');
    ctx.fillStyle = acc;
    FA.drawTracked(ctx, '100% ORIGINAL · COD', W - pad, 47, 1.8, 'right');

    // Crisp floating Editorial Promo Tag (upper-right — clean, never cheap starburst!)
    ctx.fillStyle = acc;
    ctx.fillRect(W - pad - 186, 134, 186, 56);
    ctx.fillStyle = '#FAF9F6';
    ctx.font = `800 22px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('50% OFF', W - pad - 93, 162);

    // Lower Architectural Store Bar
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    FA.fitFont(ctx, title, W - pad * 2 - 220, 58, 34, SERIF, 400, 'normal');
    ctx.fillStyle = '#FAF9F6';
    ctx.fillText(title, pad, 938);

    ctx.font = `700 13.5px ${MONO}`;
    ctx.fillStyle = '#D4B886';
    FA.drawTracked(ctx, cta, pad, 1020, 1.6, 'left');

    FA.drawBarcode(ctx, W - pad - 170, 956, 170, 56, '#FAF9F6');
    FA.drawOptionalLogo(ctx, logoImg, pad + 84, 134, 68);
  }

  // Standard Canva .PPTX text layer generator matching the 6 movements cleanly
  function buildCanvaLayers(cfg, meta) {
    const isDark = meta.movement === 'chiaroscuro_bleed' || meta.movement === 'kinetic_impact' || meta.dark;
    const ink = isDark ? 'FAF8F3' : '141416';
    const acc = String(meta.acc || '#D4B886').replace('#', '');
    const title = String(cfg.title || meta.defTitle || '').trim();
    const sub = String(cfg.sub || meta.defSub || '').trim();
    const badge = String(cfg.badge || meta.defBadge || '').toUpperCase();
    const cta = String(cfg.cta || meta.defCta || '').toUpperCase();
    if (meta.movement === 'kinfolk_split') {
      const left = meta.photoSide !== 'right';
      const x = left ? 0.58 : 0.05;
      return [
        { x, y: 0.07, w: 0.37, h: 0.04, text: badge, font: 'Space Mono', bold: true, sizePt: 10, color: acc, align: 'left' },
        { x, y: 0.15, w: 0.37, h: 0.24, text: title, font: 'Playfair Display', italic: true, sizePt: 40, color: ink, align: 'left' },
        { x, y: 0.42, w: 0.37, h: 0.16, text: sub, font: 'Plus Jakarta Sans', sizePt: 13, color: '5C5952', align: 'left' },
        { x, y: 0.90, w: 0.37, h: 0.05, text: cta, font: 'Space Mono', bold: true, sizePt: 10, color: acc, align: 'left' },
      ];
    }
    return [
      { x: 0.06, y: 0.05, w: 0.65, h: 0.04, text: badge, font: 'Space Mono', bold: true, sizePt: 10.5, color: acc, align: 'left' },
      { x: 0.06, y: 0.63, w: 0.88, h: 0.18, text: title, font: meta.movement === 'kinetic_impact' ? 'Plus Jakarta Sans' : 'Playfair Display', bold: meta.movement === 'kinetic_impact', italic: meta.movement === 'letterpress_stationery', sizePt: 46, color: ink, align: meta.textAlign || 'left' },
      { x: 0.06, y: 0.82, w: 0.84, h: 0.08, text: sub, font: 'Plus Jakarta Sans', sizePt: 13, color: isDark ? 'E4E1DA' : '4A4843', align: meta.textAlign || 'left' },
      { x: 0.50, y: 0.93, w: 0.44, h: 0.04, text: cta, font: 'Space Mono', bold: true, sizePt: 10, color: acc, align: 'right' },
    ];
  }

  // ==================== 33 UPGRADED CORPORATE SKUS (REPLACES ALL FLAT VECTOR TIER B/C COVERS!) ====================
  const CORPORATE_UPGRADES = {
    // --- MOVEMENT 1: CHIAROSCURO FULL-BLEED EDITORIAL ---
    PACK_NEWYEAR_2027: {
      movement: 'chiaroscuro_bleed', art: '/assets/templates/tpl_newyear_2027.webp', bg: '#09090D', acc: '#E5C675',
      edition: '01 · 01 · 2027', defBadge: 'ANNUAL NOCTURNE · RITZ EDITION',
      defTitle: 'Selamat Tahun\nBaru 2027', defSub: 'Kampanye midnight champagne & tipografi editorial untuk hotel, restoran, dan brand korporat.',
      defCta: 'IG FEED · STORY · POSTER A4 · PPTX',
      agencyRef: 'Ritz Paris × Pentagram Editorial',
      philosophy: 'Cahaya lilin hangat dan kilau sampanye di atas latar malam menciptakan persepsi eksklusif tanpa kembang api klise — membangun otoritas brand di awal tahun.',
      palette: ['#09090D', '#E5C675', '#FAF8F3'], paperRec: 'Art Carton 260gsm Matte + Spot UV Gold',
    },
    PACK_NATAL_YEAREND: {
      movement: 'chiaroscuro_bleed', art: '/assets/templates/art_solstice_candle.webp', bg: '#0A1914', acc: '#E0C382',
      edition: '25 · 12 · 2027', defBadge: 'SOLSTICE EDITION · NATAL & YEAR-END',
      defTitle: 'Merry Christmas\n& Year-End', defSub: 'Kehangatan cahaya lilin kuningan & pinus hutan untuk ucapan resmi, hampers, dan cuci gudang akhir tahun.',
      defCta: 'UCAPAN · HAMPERS · YEAR-END SALE',
      agencyRef: 'Diptyque × Byredo Holiday',
      philosophy: 'Mengganti merah-hijau kartun pasaran dengan hijau pinus dalam (*deep pine slate*) dan kuningan hangat agar ucapan Natal terasa seperti butik Eropa.',
      palette: ['#0A1914', '#E0C382', '#FAF8F3'], paperRec: 'Textured Cotton 300gsm / Foil Stamping',
    },
    PACK_DEEPAVALI_DIWALI: {
      movement: 'chiaroscuro_bleed', art: '/assets/templates/art_deepavali_diya.webp', bg: '#160A08', acc: '#F2B738',
      edition: 'DEEPAVALI 2027', defBadge: 'FESTIVAL OF LIGHTS · SHUBH DEEPAVALI',
      defTitle: 'Happy Deepavali\n& Diwali.', defSub: 'Cahaya pelita kuningan Diya & kelopak marigold di atas batu basalt — kemenangan terang atas gelap.',
      defCta: 'UCAPAN RESMI · HAMPERS · CANVA PPTX',
      agencyRef: 'Hermès × Kinfolk Cultural',
      philosophy: 'Api nyata pelita Diya dan tekstur batu vulkanik menghadirkan martabat budaya asli yang jauh lebih berkelas dibanding mandala vektor datar.',
      palette: ['#160A08', '#F2B738', '#D96B27'], paperRec: 'Mohawk Eggshell 270gsm Warm White',
    },
    PACK_WAISAK_VESAK: {
      movement: 'chiaroscuro_bleed', art: '/assets/templates/art_waisak_borobudur.webp', bg: '#0B1221', acc: '#E5C675',
      edition: '2571 BE', defBadge: 'TRI SUCI WAISAK · BOROBUDUR',
      defTitle: 'Selamat Hari\nRaya Waisak', defSub: 'Sabbe Satta Bhavantu Sukhitatta — keheningan stupa batu & lampion cahaya emas pencerahan.',
      defCta: 'UCAPAN · POSTER LAMPION · PPTX',
      agencyRef: 'LeBoYe × Museum Archive',
      philosophy: 'Ruang langit malam yang lapang di sisi kiri menciptakan rasa tenang meditatif dan memberikan panggung penuh bagi tipografi doa Waisak.',
      palette: ['#0B1221', '#E5C675', '#FAF8F3'], paperRec: 'Matte Fine-Art Paper 250gsm',
    },
    PACK_VALENTINE_2027: {
      movement: 'chiaroscuro_bleed', art: '/assets/templates/art_chiaroscuro_roses.webp', bg: '#18090C', acc: '#E5C685',
      edition: '14 · 02 · 2027', defBadge: 'CHIAROSCURO BOTANICAL · FLORIST',
      defTitle: "L'Amour\nNocturne.", defSub: 'Buket mawar gelap bergaya lukisan Dutch Master untuk florist, patisserie, dan kampanye pasangan.',
      defCta: 'FLORIST · PATISSERIE · PROMO COUPLE',
      agencyRef: 'Caravaggio Still-Life × Vogue',
      philosophy: 'Menolak warna pink neon norak dengan palet mawar *crimson* gelap dan pencahayaan Chiaroscuro — langsung menaikkan nilai jual buket dan hampers.',
      palette: ['#18090C', '#9E1B32', '#E5C685'], paperRec: 'Velvet Matte 300gsm + Emboss',
    },
    PACK_BARBER_DISTRO: {
      movement: 'chiaroscuro_bleed', art: '/assets/templates/art_barber_shears.webp', bg: '#0E0F11', acc: '#D4B886',
      edition: 'GROOMING NO. 08', defBadge: 'TOKYO BARBER & APOTHECARY',
      defTitle: 'Precision Cut\n& Craft.', defSub: 'Katalog pricelist barbershop, pomade, dan streetwear dengan atmosfer batu slate maskulin.',
      defCta: 'PRICELIST · BOOKING WA · STORY',
      agencyRef: 'Aesop × Neighborhood Tokyo',
      philosophy: 'Baja presisi dan kaca apothecary amber mengkomunikasikan standar pengerjaan artisan tanpa ornamen barber-pole klise.',
      palette: ['#0E0F11', '#D4B886', '#FAF8F3'], paperRec: 'Uncoated Charcoal Stock 300gsm',
    },
    PACK_OTOMOTIF_BENGKEL: {
      movement: 'chiaroscuro_bleed', art: '/assets/templates/art_titanium_carbon.webp', bg: '#0B0C0E', acc: '#F97316',
      edition: 'PRECISION LAB', defBadge: 'AUTO DETAILING & PERFORMANCE',
      defTitle: 'Nano Ceramic\n& Tune-Up.', defSub: 'Visual presisi titanium & karbon matte untuk bengkel premium, auto detailing, dan modifikasi.',
      defCta: 'BOOKING SERVIS · PRICELIST · IG',
      agencyRef: 'Porsche Design × Rimowa',
      philosophy: 'Material logam titanium dan serat karbon nyata menanamkan kepercayaan teknis tinggi bagi pemilik kendaraan sebelum masuk bengkel.',
      palette: ['#0B0C0E', '#F97316', '#E4E4E7'], paperRec: 'Satin Metallic Coated 260gsm',
    },
    PACK_SULTAN_ALL_ACCESS: {
      movement: 'chiaroscuro_bleed', bentoKey: 'bento_pro_pass', art: '/assets/templates/art_emerald_prism.webp', bg: '#090D0B', acc: '#10B981',
      edition: 'PRO PASS · 30H', defBadge: 'KAZEPLAY · ALL-ACCESS PASS',
      defTitle: 'Satu akses.\nTiga puluh hari.', defSub: 'Buka seluruh 42+ karya seni museum, 4 website live, dan 9 Otomatisasi Pro lintas HP & Laptop.',
      defCta: 'RP 49.000 / 30 HARI · TANPA AUTO-DEBIT',
      agencyRef: 'Bottega Veneta × Cartier',
      philosophy: 'Prisma zamrud di atas marmer hitam melambangkan satu kunci tunggal yang membuka seluruh galeri kreasi tanpa batasan.',
      palette: ['#090D0B', '#14532D', '#D4B886'], paperRec: 'Digital Pass · Cross-Device HMAC',
    },

    // --- MOVEMENT 2: KINFOLK ASYMMETRIC SPLIT MONOGRAPH ---
    PACK_PROPERTI_KOS: {
      movement: 'kinfolk_split', art: '/assets/templates/art_bali_villa.webp', paper: '#0E1C17', ink: '#FAF8F3', muted: '#B8C4BE', acc: '#D4B886', rule: 'rgba(250,248,243,0.16)', photoSide: 'left',
      defBadge: 'ARCHITECTURAL LIVING · 2027', defTitle: 'Private Suites\n& Villa.', defSub: 'Brosur hunian, kost eksklusif, dan properti modern dengan pencahayaan arsitektural nyata.',
      defCta: 'BROSUR · DENAH · CHAT WA',
      highlights: [['MULAI DARI', 'Rp 1,8 Jt / Bulan · Full Furnished'], ['FASILITAS', 'WiFi Fiber · Parkir · Akses 24 Jam']],
      agencyRef: 'Architectural Digest × Snøhetta',
      philosophy: 'Fotografi arsitektur senja dengan pantulan air kolam langsung memosisikan properti atau kost kamu 2 tingkat lebih bernilai dibanding brosur agen biasa.',
      palette: ['#0E1C17', '#D4B886', '#FAF8F3'], paperRec: 'Art Paper 190gsm Matte Folded Brochure',
    },
    PACK_RAMADHAN_2027: {
      movement: 'kinfolk_split', art: '/assets/templates/art_alabaster_arch.webp', paper: '#0F261D', ink: '#FAF8F3', muted: '#B9C7BF', acc: '#D4B886', rule: 'rgba(212,184,134,0.22)', photoSide: 'right',
      defBadge: 'RAMADHAN KAREEM · 1448H', defTitle: 'Marhaban\nYa Ramadhan.', defSub: 'Katalog hampers, jadwal imsakiyah A4, dan menu bukber dengan keagungan lengkung batu alabaster.',
      defCta: 'OPEN PO HAMPERS · CANVA PPTX',
      highlights: [['FORMAT UTAMA', 'Katalog Hampers + Imsakiyah A4'], ['EDITABILITAS', '100% Editable Browser & Canva']],
      agencyRef: 'Kinfolk × Alabaster Architecture',
      philosophy: 'Cahaya fajar yang jatuh ke lengkung batu alabaster menghadirkan kekhusyukan arsitektural tanpa ketupat/lentera kartun generik.',
      palette: ['#0F261D', '#D4B886', '#F4EFE6'], paperRec: 'Ivory Textured Linen 250gsm',
    },
    PACK_LEBARAN_2027: {
      movement: 'kinfolk_split', art: '/assets/templates/tpl_ramadhan_lebaran.webp', paper: '#F5F1E8', ink: '#122920', muted: '#545B56', acc: '#9A7640', photoSide: 'left',
      defBadge: 'IDUL FITRI 1448H · SYAWAL', defTitle: 'Eid Mubarak\n1448H.', defSub: 'Taqabbalallahu minna wa minkum. Kartu ucapan resmi, katalog parcel kue kering, dan info libur toko.',
      defCta: 'KARTU UCAPAN · PARCEL · STORY',
      highlights: [['KOLEKSI', 'Kartu Hangtag + Feed + Story 9:16'], ['GAYA', 'Warm Sunlit Heritage Editorial']],
      agencyRef: 'Kinfolk Table × LeBoYe',
      philosophy: 'Anyaman rotan, teko kuningan, dan sinar pagi membangkitkan memori hangat silaturahmi Nusantara secara autentik dan mewah.',
      palette: ['#F5F1E8', '#122920', '#9A7640'], paperRec: 'Natural Cotton Cardstock 300gsm',
    },
    PACK_IMLEK_2027: {
      movement: 'kinfolk_split', art: '/assets/templates/tpl_imlek_lunar.webp', paper: '#6E1313', ink: '#FAF6EE', muted: '#E8CFC9', acc: '#E5C675', rule: 'rgba(229,198,117,0.28)', photoSide: 'left',
      defBadge: 'GONG XI FA CAI · IMLEK 2578', defTitle: 'Hongbao\nEdition.', defSub: 'Merah imperial & ranting plum di atas travertine untuk hampers kue keranjang, restoran & angpao.',
      defCta: 'HAMPERS IMLEK · ANGPAO · PPTX',
      highlights: [['EDISI', 'Imperial Lunar 2578 · Gold Foil Tone'], ['COCOK UNTUK', 'Patisserie · Restoran · Korporat']],
      agencyRef: 'Shang Xia × Hermès Lunar',
      philosophy: 'Merah cinnabar pekat dipadukan vas keramik hitam dan bunga plum asli memberikan kemewahan Dinasti modern tanpa grafis naga klise.',
      palette: ['#6E1313', '#E5C675', '#FAF6EE'], paperRec: 'Red Dyed Cotton Paper + Gold Foil',
    },
    PACK_KARTINI_GURU_IBU: {
      movement: 'kinfolk_split', art: '/assets/templates/art_couture_batik.webp', paper: '#111827', ink: '#FAF8F3', muted: '#C4C9D4', acc: '#D8B46C', rule: 'rgba(216,180,108,0.26)', photoSide: 'right',
      defBadge: 'HERITAGE COUTURE · 3-IN-1', defTitle: 'Habis Gelap\nTerbitlah Terang.', defSub: 'Edisi Hari Kartini, Hari Guru & Hari Ibu Nasional dengan tekstur kain tenun indigo-emas asli.',
      defCta: 'INSTANSI · SEKOLAH · BOUTIQUE',
      highlights: [['3 EVENT RESMI', 'Hari Kartini · Hari Guru · Hari Ibu'], ['MATERIAL', 'Indigo Tenun & Benang Emas Couture']],
      agencyRef: 'LeBoYe × Dior Heritage',
      philosophy: 'Kain tenun bermotif emas nyata menghormati warisan kriya perempuan Indonesia jauh lebih dalam daripada ilustrasi vektor datar.',
      palette: ['#111827', '#D8B46C', '#FAF8F3'], paperRec: 'Fine Linen Paper 260gsm',
    },
    PACK_NYEPI_GALUNGAN: {
      movement: 'kinfolk_split', art: '/assets/templates/art_nyepi_bali.webp', paper: '#F4EFE6', ink: '#1C1917', muted: '#5C574F', acc: '#9A7640', photoSide: 'left',
      defBadge: 'NYEPI 1949 SAKA · GALUNGAN', defTitle: 'Harmoni\nDalam Hening.', defSub: 'Rahajeng Rahina Nyepi & Galungan — ukiran batu candi Bali dan kamboja putih dalam cahaya pagi.',
      defCta: 'UCAPAN · INFO TUTUP TOKO · STORY',
      highlights: [['NILAI BUDAYA', 'Tri Hita Karana · Catur Brata'], ['PEMAKAIAN', 'Hotel · Villa · Instansi · Brand']],
      agencyRef: 'Cereal Magazine × Nusae',
      philosophy: 'Tekstur batu padas Bali yang dipahat cahaya pagi menyalurkan ketenangan Catur Brata Penyepian secara sakral dan berwibawa.',
      palette: ['#F4EFE6', '#1C1917', '#9A7640'], paperRec: 'Raw Uncoated Natural Paper 280gsm',
    },
    PACK_PASKAH_EASTER: {
      movement: 'kinfolk_split', art: '/assets/templates/art_paskah_lily.webp', paper: '#FAF8F3', ink: '#1E1C1A', muted: '#605B54', acc: '#A68344', photoSide: 'right',
      defBadge: 'HAPPY EASTER · PASKAH 2027', defTitle: 'Hari Raya\nPaskah & Damai.', defSub: 'Bunga bakung putih dalam vas travertine & bayangan fajar — simbol pembaruan dan pengharapan.',
      defCta: 'POSTER IBADAH · UCAPAN · HAMPERS',
      highlights: [['ESTETIKA', 'Minimalist Dawn Still-Life'], ['KELENGKAPAN', 'Poster Ibadah + Kartu + Slide']],
      agencyRef: 'Kinfolk × Aesop Dawn',
      philosophy: 'Bayangan cahaya pagi yang lembut di dinding kapur dan bunga bakung putih tunggal menghadirkan simbol kebangkitan yang tenang & modern.',
      palette: ['#FAF8F3', '#A68344', '#1E1C1A'], paperRec: 'Warm Cotton Rag 300gsm',
    },
    PACK_IDUL_ADHA_SANTRI: {
      movement: 'kinfolk_split', art: '/assets/templates/art_alabaster_arch.webp', paper: '#F3EEE2', ink: '#0F3124', muted: '#4E5752', acc: '#B54A28', photoSide: 'left',
      defBadge: '1448H · QURBAN & KAJIAN', defTitle: 'Idul Adha\n& Kajian.', defSub: 'Poster panitia qurban A4, kupon pembagian daging, dan slide kajian dengan arsitektur hangat.',
      defCta: 'POSTER A4 · KUPON · SLIDE KAJIAN',
      highlights: [['PANITIA QURBAN', 'Poster + Kupon + Jadwal Shalat Ied'], ['ARSITEKTUR', 'Warm Terracotta & Cypress Ink']],
      agencyRef: 'Nusae × Ikko Tanaka Heritage',
      philosophy: 'Perpaduan ruang arsitektur alabaster dengan tipografi hijau cypress dan terakota menyampaikan kekhidmatan ibadah dan transparansi panitia.',
      palette: ['#F3EEE2', '#0F3124', '#B54A28'], paperRec: 'Art Paper 170gsm Matte',
    },
    PACK_WORKSHEET_ANAK: {
      movement: 'kinfolk_split', bentoKey: 'bento_worksheet_kids', art: '/assets/templates/art_montessori_blocks.webp', paper: '#FAF7F0', ink: '#1F2937', muted: '#57534E', acc: '#C25934', photoSide: 'right',
      defBadge: 'MONTESSORI PLAY & LEARN · A4', defTitle: 'Belajar Huruf\n& Berhitung.', defSub: 'Lembar edukasi siap cetak A4 untuk orang tua, guru PAUD/TK, dan bimbel anak usia dini.',
      defCta: 'TRACING A-Z · BERHITUNG · FLASHCARD',
      highlights: [['ISI CETAK A4', '4 Modul Siap Print + Flashcard'], ['ESTETIKA', 'Warm Scandinavian Montessori']],
      agencyRef: 'Muji Kids × Copenhagen Studio',
      philosophy: 'Warna kayu oak alami dan palet bumi menenangkan fokus kognitif anak, jauh lebih edukatif dibanding lembar kerja warna neon mencolok.',
      palette: ['#FAF7F0', '#C25934', '#1F2937'], paperRec: 'HVS 100gsm / Art Carton 230gsm (Flashcard)',
    },

    // --- MOVEMENT 3: LUXURY LETTERPRESS STATIONERY ---
    PACK_UNDANGAN_NIKAH: {
      movement: 'letterpress_stationery', art: '/assets/templates/art_wax_seal.webp', bg: '#F4EFE6', ink: '#1C1917', acc: '#9A7640', dark: false,
      defBadge: 'THE WEDDING INVITATION · MMXXVII', defTitle: 'Dinda & Raka',
      defSub: 'Minggu, 25 Mei 2027 · Ballroom Hotel Nusantara — Letterpress Cotton Edition + RSVP WhatsApp.',
      defCta: 'UNDANGAN CETAK · STORY · WEB /U',
      agencyRef: 'Royal Stationery × Kinfolk',
      philosophy: 'Tekstur kertas katun sobek tangan (*deckle edge*) dan segel lilin emas memberi kesan sakral & abadi setara undangan cetak Rp 50rb/lembar.',
      palette: ['#F4EFE6', '#9A7640', '#1C1917'], paperRec: 'Cotton Paper 350gsm Deckle Edge + Wax Seal',
    },
    PACK_AQIQAH_KHITANAN: {
      movement: 'letterpress_stationery', art: '/assets/templates/art_olive_limestone.webp', bg: '#F3EFE6', ink: '#152C22', acc: '#8C7042', dark: false,
      defBadge: 'TASYAKURAN AQIQAH & KHITANAN · 1448H', defTitle: 'Muhammad Arkan',
      defSub: 'Tunas zaitun & kertas katun alami melambangkan awal kehidupan yang bersih dan tumbuh dalam berkah.',
      defCta: 'KARTU BOX NASI · UNDANGAN WA · STORY',
      agencyRef: 'Cereal Magazine × Atelier Stationery',
      philosophy: 'Ranting zaitun dan bayangan matahari pagi di atas batu kapur menghadirkan ucapan kelahiran dan khitanan yang lembut, bersih, dan elegan.',
      palette: ['#F3EFE6', '#152C22', '#8C7042'], paperRec: 'Concorde Ivory 220gsm / Sticker Chromo',
    },
    PACK_ULANG_TAHUN_PARTY: {
      movement: 'letterpress_stationery', art: '/assets/templates/art_parisian_soiree.webp', bg: '#161412', ink: '#FAF8F3', acc: '#E5C675', dark: true,
      defBadge: "SOIRÉE D'ANNIVERSAIRE · SWEET 17", defTitle: "Alya's Sweet Seventeen",
      defSub: 'Sabtu, 18 April 2027 · 19.00 WIB · Rooftop Senja — Undangan perayaan intim bergaya Paris.',
      defCta: 'PRIVATE DINNER · DRESS CODE · RSVP WA',
      agencyRef: 'Kinfolk Paris × Editorial Soirée',
      philosophy: 'Kue minimalis di atas pedestal marmer dan satu lilin emas mengubah undangan ulang tahun dari balon kartun menjadi perayaan *intimate luxury*.',
      palette: ['#161412', '#E5C675', '#FAF8F3'], paperRec: 'Ivory Pearl 260gsm / Digital Vertical Story',
    },
    PACK_WISUDA_GRAD: {
      movement: 'letterpress_stationery', art: '/assets/templates/tpl_wisuda_grad.webp', bg: '#F4F0E7', ink: '#151E32', acc: '#9A7640', dark: false,
      defBadge: 'ACADEMIC CONVOCATION · MMXXVII', defTitle: 'Class of 2027',
      defSub: 'Akhir satu bab, awal perjalanan panjang — poster ucapan, katalog buket, dan slide sidang skripsi.',
      defCta: 'UCAPAN WISUDA · BUKET · SLIDE SIDANG',
      agencyRef: 'Braun × Monocle Academic',
      philosophy: 'Cahaya pagi di atas meja kayu oak, buku catatan terbuka, dan ruang bersih merayakan pencapaian intelektual secara dewasa & berkelas.',
      palette: ['#F4F0E7', '#151E32', '#9A7640'], paperRec: 'Fine Matte 260gsm + Hangtag Buket',
    },

    // --- MOVEMENT 4: CORPORATE PHYSICAL DOSSIER & COLLATERAL ---
    PACK_BRAND_KIT_UMKM: {
      movement: 'physical_dossier', bentoKey: 'bento_brand_kit', art: '/assets/templates/art_brand_stationery.webp', dark: false, acc: '#9A7640',
      swatches: ['#141416', '#9A7640', '#D8CFC0', '#FAF8F3'],
      defBadge: 'CORPORATE IDENTITY SUITE · UMKM', defTitle: 'Brand Dossier.',
      defSub: 'Logo starter, kartu nama emboss, amplop, stiker kemasan & nota resmi — setara agensi dalam 10 menit.',
      defCta: 'LOGO · KARTU NAMA · STIKER · INVOICE',
      agencyRef: 'Pentagram × Thinking*Room',
      philosophy: 'Memperlihatkan fisik kartu nama katun, amplop arang, dan klip kuningan menegaskan bahwa UMKM lokal pun berhak punya wibawa korporat.',
      palette: ['#141416', '#9A7640', '#FAF8F3'], paperRec: 'Black/Ivory Cotton 350gsm Letterpress',
    },
    PACK_AGENCY_WHITELABEL: {
      movement: 'physical_dossier', bentoKey: 'bento_agency_wl', art: '/assets/templates/art_agency_dossier.webp', dark: true, acc: '#D4B886',
      swatches: ['#0B0B0D', '#26262E', '#D4B886', '#FAF8F3'],
      defBadge: 'B2B AGENCY · 0% WATERMARK & BRANDING', defTitle: 'Studio Kamu. Tanpa Branding.',
      defSub: 'Lisensi White-Label 30 hari penuh untuk agensi, WO & percetakan — jual ke klien unlimited atas nama studionya sendiri.',
      defCta: 'RP 149.000 / 30 HARI · UNLIMITED KLIEN',
      agencyRef: 'Pentagram × Bottega Veneta',
      philosophy: 'Buku portofolio linen hitam pekat tanpa merek pihak ketiga memancarkan otoritas studio kreatif independen di depan klien korporat.',
      palette: ['#0B0B0D', '#D4B886', '#FAF8F3'], paperRec: 'Cloth-Bound Linen Hardcover + Blind Deboss',
    },
    PACK_PROPOSAL_SPONSOR: {
      movement: 'physical_dossier', bentoKey: 'bento_pitch_deck', art: '/assets/templates/art_proposal_monolith.webp', dark: true, acc: '#6366F1',
      swatches: ['#0D1017', '#1E293B', '#D4B886', '#FAF8F3'],
      defBadge: 'EXECUTIVE DECK · SPONSORSHIP & PITCH', defTitle: 'Proposal Sponsor & Pitch Deck.',
      defSub: 'Presentasi 16:9 widescreen untuk sponsor event, investor, dan penawaran B2B — langsung edit di PowerPoint & Canva.',
      defCta: 'PPTX 8 SLIDE · RAB · BENEFIT MITRA',
      agencyRef: 'McKinsey × Pentagram Executive',
      philosophy: 'Estetika ruang rapat eksekutif — buku pitch arang dan kaca smokey — membangun keyakinan sponsor sejak halaman sampul pertama.',
      palette: ['#0D1017', '#D4B886', '#FAF8F3'], paperRec: '16:9 Widescreen PDF & Hardcover Print',
    },
    PACK_BUDGET_PLANNER: {
      movement: 'physical_dossier', bentoKey: 'bento_budget_planner', art: '/assets/templates/art_budget_ledger.webp', dark: false, acc: '#10B981',
      swatches: ['#1E4035', '#9A7640', '#E5DFD3', '#FAF8F3'],
      defBadge: 'FINANCIAL LEDGER · 50 / 30 / 20', defTitle: 'Rencana Keuangan.',
      defSub: 'Tracker arus kas bulanan, target tabungan, dan jadwal habit rapi — printable A4 + template Spreadsheet.',
      defCta: 'PRINTABLE A4 · EXCEL CSV · HABIT',
      agencyRef: 'Muji × Dieter Rams Braun',
      philosophy: 'Kejernihan grid jurnal linen di atas meja oak menghilangkan stres saat mencatat keuangan dan membuat disiplin finansial terasa menyenangkan.',
      palette: ['#FAF8F3', '#1E4035', '#9A7640'], paperRec: 'Bookpaper Cream 90gsm / HVS 100gsm A4',
    },
    PACK_CV_ATS_PRO: {
      movement: 'physical_dossier', bentoKey: 'bento_cv_ats', art: '/assets/templates/art_cv_editorial.webp', dark: false, acc: '#2563EB',
      swatches: ['#111113', '#52525B', '#D4CFC5', '#FFFFFF'],
      defBadge: '100% PARSABLE · TRUE-TEXT ATS', defTitle: 'Executive CV ATS & Surat Lamaran.',
      defSub: 'Struktur tipografi Swiss berstandar HRD multinasional & BUMN — 100% terbaca mesin ATS, lengkap ID & EN.',
      defCta: 'TRUE-TEXT PDF · COVER LETTER ID/EN',
      agencyRef: 'Braun × Swiss Editorial Print',
      philosophy: 'Kertas katun putih bersih dan presisi tipografi tanpa grafik pie-chart norak membuat perekrut langsung melihat kompetensi kandidat dalam 6 detik.',
      palette: ['#FFFFFF', '#111113', '#52525B'], paperRec: 'Concord / HVS 100gsm Ultra-White A4',
    },
    PACK_BIMBEL_WEBINAR: {
      movement: 'physical_dossier', bentoKey: 'bento_webinar_kit', art: '/assets/templates/art_webinar_atelier.webp', dark: true, acc: '#D4B886',
      swatches: ['#121318', '#D4B886', '#5C4430', '#FAF8F3'],
      defBadge: 'ACADEMIC SEMINAR · UTBK & WEBINAR', defTitle: 'Masterclass & Webinar 2027.',
      defSub: 'Poster pengumuman pembicara, virtual background Zoom, dan e-sertifikat peserta berstandar institusi.',
      defCta: 'POSTER · ZOOM BG · E-SERTIFIKAT',
      agencyRef: 'Monocle × Bauhaus Academic',
      philosophy: 'Cahaya lampu kuningan Bauhaus di ruang belajar kayu walnut memancarkan kredibilitas akademis untuk menaikkan pendaftar webinar & kelas.',
      palette: ['#121318', '#D4B886', '#FAF8F3'], paperRec: 'Art Paper 150gsm Gloss/Matte A3/A4',
    },
    PACK_STUDENT_PPT_CV: {
      movement: 'physical_dossier', bentoKey: 'bento_student_ppt', art: '/assets/templates/tpl_wisuda_grad.webp', dark: false, acc: '#1D4ED8',
      swatches: ['#1D4ED8', '#141416', '#E8E3D9', '#FAF8F3'],
      defBadge: 'CAMPUS MINIMALIST · PPTX + CV + PPDB', defTitle: 'Analisis Strategi Digital 2027.',
      defSub: 'Slide sidang skripsi, tugas kuliah, lomba OSIS, dan poster PPDB bergaya Skandinavia super rapi.',
      defCta: 'PPTX 16:9 · CV MAGANG · POSTER PPDB',
      agencyRef: 'Copenhagen Minimalist × Apple Keynote',
      philosophy: 'Meja studi terang dan aksen biru kobalt menjaga perhatian dosen/audiens pada isi riset, bukan pada transisi slide yang berisik.',
      palette: ['#FAF8F3', '#1D4ED8', '#141416'], paperRec: '16:9 Projector Ready · High Legibility',
    },
    PACK_FREE_STARTER: {
      movement: 'physical_dossier', bentoKey: 'bento_free_starter', art: '/assets/templates/art_linen_book.webp', dark: false, acc: '#123C2D',
      swatches: ['#123C2D', '#9E472A', '#E6E1D6', '#FAF8F3'],
      defBadge: '00 / STARTER EDITION · GRATIS RP 0', defTitle: 'Starter Specimen.',
      defSub: 'Uji langsung kualitas studio KAZEPLAY tanpa login dan tanpa watermark — export PNG HD & Canva .PPTX gratis.',
      defCta: 'GRATIS RP 0 · COBA STUDIO SEKARANG',
      agencyRef: 'Kinfolk × MoMA Publication',
      philosophy: 'Buku linen berikat pita terakota menjadi perkenalan jujur standar materialitas KAZEPLAY — buktikan sendiri kualitasnya sebelum membeli.',
      palette: ['#FAF8F3', '#123C2D', '#9E472A'], paperRec: 'Natural Linen Bookstock 250gsm',
    },

    // --- MOVEMENT 5: STUDIO DUMBAR / SCIENCEWERK KINETIC IMPACT ---
    PACK_PENSI_PEMUDA: {
      movement: 'kinetic_impact', art: '/assets/templates/art_liquid_chrome.webp', acc: '#EF4444', badgeInk: '#FAF9F6',
      defBadge: 'YOUTH MUSIC FEST · SUMPAH PEMUDA', defTitle: 'PENSI AKBAR\n2027',
      defSub: 'Poster lineup guest star, tiket masuk, dan proposal sponsor dengan estetika liquid chrome avant-garde.',
      defCta: 'LINEUP · TICKET PASS · SPONSOR PPTX',
      agencyRef: 'Studio Dumbar × Gentle Monster',
      philosophy: 'Patung krom cair melayang di atas batu basalt menyatukan energi futuristik Gen-Z dengan struktur poster festival musik internasional.',
      palette: ['#070709', '#EF4444', '#D4D4D8'], paperRec: 'Art Paper 190gsm + Spot UV Silver',
    },
    PACK_ESPORTS_TOURNEY: {
      movement: 'kinetic_impact', art: '/assets/templates/tpl_esports_cyber.webp', acc: '#E11D48', badgeInk: '#FAF9F6',
      defBadge: 'AAA CHAMPIONSHIP · 32 SLOTS · 3JT', defTitle: 'GARUDA\nMATCHDAY.',
      defSub: 'Poster open registration, bracket turnamen, dan HUD matchday sekelas MPL / Valorant Masters.',
      defCta: 'OPEN REG · BRACKET · HUD MATCHDAY',
      agencyRef: 'Riot VCT × DixonBaxi Broadcast',
      philosophy: 'Sorotan lampu stadion nyata dan aksen merah crimson memberi atmosfer liga profesional bagi turnamen kampus maupun komunitas.',
      palette: ['#070709', '#E11D48', '#FAF9F6'], paperRec: 'Digital 1080p Broadcast & Banner Flexi',
    },
    PACK_YOUTUBE_THUMBNAIL: {
      movement: 'kinetic_impact', bentoKey: 'bento_youtube_ctr', art: '/assets/templates/art_youtube_cinema.webp', acc: '#B9F92E', badgeInk: '#070709',
      defBadge: 'HIGH-CTR SYSTEM · 16:9 & REELS', defTitle: 'RAHASIA VIRAL\n1 JUTA VIEWS.',
      defSub: 'Sistem thumbnail YouTube & sampul Reels berdaya klik tinggi dengan kontras lensa anamorphic Leica.',
      defCta: 'THUMBNAIL 16:9 · COVER REELS · PSD/PPTX',
      agencyRef: 'Sciencewerk × Sony Cinema',
      philosophy: 'Lensa sinema makro + kontras lime neon pada hitam pekat memastikan judul terbaca dalam 0,2 detik di layar feed YouTube HP yang kecil.',
      palette: ['#070709', '#B9F92E', '#FAF9F6'], paperRec: '1280×720 / 1920×1080 RGB High-Contrast',
    },

    // --- MOVEMENT 6: LUXURY ARCHITECTURAL E-COMMERCE PODIUM ---
    PACK_SHOPEE_TIKTOK_FRAME: {
      movement: 'commerce_podium', bentoKey: 'bento_shopee_frame', art: '/assets/templates/art_sculptural_fragrance.webp', acc: '#EA580C',
      defBadge: 'OFFICIAL MALL · ETALASE STUDIO', defTitle: 'Etalase Official Mall',
      defSub: 'Podium travertine arsitektural siap pasang foto produk untuk Shopee, Tokopedia & TikTok Shop.',
      defCta: 'FRAME 1:1 · VOUCHER · BADGE COD',
      agencyRef: 'Aesop × Apple E-Commerce Stage',
      philosophy: 'Podium batu travertine bertingkat menaikkan persepsi harga produk olshop tanpa menutupi barang dengan bingkai promo murahan.',
      palette: ['#EAE4D8', '#0E0E10', '#DC2626'], paperRec: '1080×1080 Marketplace PNG Transparent',
    },
  };

  // Register all 33 corporate upgrades into KazeFineArt (seamlessly drives Catalog Bake, Live Studio & Canva .PPTX!)
  const RENDERERS = {
    chiaroscuro_bleed: renderChiaroscuroBleed,
    kinfolk_split: renderKinfolkSplit,
    letterpress_stationery: renderLetterpressStationery,
    physical_dossier: renderPhysicalDossier,
    kinetic_impact: renderKineticImpact,
    commerce_podium: renderCommercePodium,
  };

  Object.entries(CORPORATE_UPGRADES).forEach(([sku, meta]) => {
    const fn = RENDERERS[meta.movement];
    if (!fn) return;
    FA.register(sku, {
      bgBase: meta.bg || meta.paper || '#0B0B0D',
      meaning: meta.philosophy,
      photoSlot: { x: 0, y: 0, w: 1, h: 1 },
      corporateMeta: meta,
      render(ctx, W, H, cfg, bgImg, logoImg, opts) {
        const BENTO = root.KazeFineArtBento;
        const isCatalog = Boolean(opts && opts.catalogPreview);
        const isArtOnly = Boolean(opts && opts.artOnly);
        if (!isArtOnly && BENTO) {
          if (isCatalog && meta.bentoKey && BENTO.renderers[meta.bentoKey]) {
            BENTO.renderers[meta.bentoKey](ctx, W, H, cfg, bgImg, logoImg, meta);
            return;
          }
          if (isCatalog && !meta.bentoKey && BENTO.renderMultiFormatBundle) {
            BENTO.renderMultiFormatBundle(ctx, W, H, cfg, bgImg, logoImg, meta, fn);
            return;
          }
        }
        fn(ctx, W, H, cfg, bgImg, logoImg, opts, meta);
      },
      textLayers: (cfg) => buildCanvaLayers(cfg, meta),
    });
  });

  // Also provide complete Corporate Brand Spec Sheets for the 9 existing Tier A SKUs!
  const TIER_A_SPECS = {
    PACK_BEAUTY_SKINCARE: { agencyRef: 'Aesop × Glossier Editorial', philosophy: 'Botol parfum kaca di atas batu alam berpadu ruang negatif hangat menciptakan kesan formula klinis-botanical yang elegan.', palette: ['#F6F1EA', '#9A6B52', '#1C1917'], paperRec: 'Textured Matte 300gsm + Blind Emboss' },
    PACK_UMKM_CAFE: { agencyRef: 'Blue Bottle × Kyoto Kinfolk', philosophy: 'Cahaya pagi pada cangkir keramik espresso + tipografi menu bersih mengkomunikasikan kualitas seduhan artisan.', palette: ['#F5EFE6', '#161311', '#9A7640'], paperRec: 'Uncoated Natural Kraft / Cotton 260gsm' },
    PACK_HARBOLNAS_SALE: { agencyRef: 'Studio Dumbar × Swiss Kinetic', philosophy: 'Pengulangan tipografi kinetik 70% dan tiket barcode arsip menciptakan urgensi belanja premium tanpa stiker norak.', palette: ['#0B0B0D', '#E63222', '#F4F0E6'], paperRec: 'High-Contrast RGB / Gloss Art Paper' },
    PACK_MERDEKA_82: { agencyRef: 'Pentagram × Constructivist Poster', philosophy: 'Komposisi merah-hitam-putih yang tegas dan angka 82 monumental menghadirkan kebanggaan nasional berstandar poster museum.', palette: ['#F5F2EB', '#C81E1E', '#0E0E10'], paperRec: 'Poster A3/A4 Art Paper 190gsm' },
    PACK_MEDIA_KIT_INFLUENCER: { agencyRef: 'Billboard × Vogue Talent Deck', philosophy: 'Foto panggung konser asli + tabel rate card terstruktur membuat brand langsung melihat profesionalisme kreator.', palette: ['#0E0E10', '#D4B886', '#FAF9F6'], paperRec: 'Interactive PDF A4 & 16:9 Pitch' },
    PACK_WEB_UMKM_CAFE: { agencyRef: 'Kinfolk Digital × Apple Store', philosophy: 'Website order WhatsApp tanpa biaya bulanan yang mengutamakan foto menu menggugah selera dan tombol pesan 1-klik.', palette: ['#FAF9F6', '#0E0E10', '#9A7640'], paperRec: 'Responsive HTML/CSS/JS · Hosting Rp 0' },
    PACK_WEB_PORTFOLIO_EVENT: { agencyRef: 'Awwwards Portfolio × Editorial RSVP', philosophy: 'Dua situs utuh (Portofolio + Undangan Digital) bergaya galeri untuk membangun impresi pertama berkelas di browser.', palette: ['#FAF9F6', '#141416', '#9A7640'], paperRec: 'Responsive HTML/CSS/JS · Hosting Rp 0' },
    PACK_WEB_ESPORTS_HUB: { agencyRef: 'Riot Esports × Broadcast Portal', philosophy: 'Portal turnamen gelap kontras tinggi dengan struktur jadwal, hadiah, dan pendaftaran tim yang mudah dipindai.', palette: ['#09090B', '#DC2626', '#FAF9F6'], paperRec: 'Responsive HTML/CSS/JS · Hosting Rp 0' },
    PACK_WEB_LINK_BIO: { agencyRef: 'Linktree Pro × Swiss Minimal', philosophy: 'Pengganti Linktree berbayar dengan kendali penuh warna brand, tipografi editorial, dan tombol WA/Shopee bersih.', palette: ['#F3EFE6', '#0E0E10', '#9A7640'], paperRec: 'Mobile-First HTML · Hosting Rp 0' },
  };

  function getCorporateSpec(sku) {
    const k = String(sku || '').toUpperCase();
    const u = CORPORATE_UPGRADES[k] || TIER_A_SPECS[k];
    if (!u) return null;
    return {
      sku: k,
      agencyRef: u.agencyRef || 'Pentagram × LeBoYe Editorial',
      philosophy: u.philosophy || '',
      palette: (u.palette || ['#0E0E10', '#D4B886', '#FAF9F6']).map(hexToRgbCmyk),
      typography: u.movement === 'kinetic_impact' ? 'Syne 800 + Plus Jakarta Sans + JetBrains Mono' : 'Instrument Serif + Plus Jakarta Sans + JetBrains Mono',
      paperRec: u.paperRec || 'Art Carton 260gsm Matte / Digital 1080p',
      deliverables: [
        'Master Studio Browser (1:1 Feed, 9:16 Story, 3:4 Poster A4, 16:9 PPT)',
        'Canva Editable Multi-Layer (.PPTX) + Vector (.SVG) + PNG/PDF HD',
        'Brand Philosophy, Color Ecosystem (HEX/RGB/CMYK) & Print Spec Sheet',
      ],
    };
  }

  // Render a downloadable 1200x800 Corporate Brand Spec Sheet PNG (Pentagram Brand Guidelines Card!)
  function downloadBrandSpecPng(sku, titleOverride) {
    const spec = getCorporateSpec(sku);
    if (!spec || typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.width = 1400; c.height = 900;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF8F3'; ctx.fillRect(0, 0, 1400, 900);
    ctx.fillStyle = '#0E0E10'; ctx.fillRect(0, 0, 1400, 118);
    ctx.fillStyle = '#D4B886'; ctx.fillRect(0, 118, 1400, 3);

    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = `700 14px ${MONO}`; ctx.fillStyle = '#D4B886';
    FA.drawTracked(ctx, 'KAZEPLAY DESIGN HOUSE · CORPORATE BRAND SPEC SHEET', 64, 44, 2.0, 'left');
    ctx.font = `400 38px ${SERIF}`; ctx.fillStyle = '#FAF8F3';
    ctx.fillText(String(titleOverride || sku).replace(/\n/g, ' '), 64, 84);
    ctx.font = `700 13px ${MONO}`; ctx.fillStyle = '#A8A59E'; ctx.textAlign = 'right';
    ctx.fillText(spec.agencyRef.toUpperCase(), 1336, 62);

    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = `700 13px ${MONO}`; ctx.fillStyle = '#9A7640';
    FA.drawTracked(ctx, '01 / FILOSOFI & ARAH SENI (BRAND RATIONALE)', 64, 162, 1.8, 'left');
    ctx.font = `400 24px ${SANS}`; ctx.fillStyle = '#1C1917';
    FA.wrapLines(ctx, spec.philosophy, 1260, 3).forEach((ln, i) => ctx.fillText(ln, 64, 198 + i * 36));

    ctx.font = `700 13px ${MONO}`; ctx.fillStyle = '#9A7640';
    FA.drawTracked(ctx, '02 / EKOSISTEM WARNA (DIGITAL HEX/RGB + CETAK CMYK)', 64, 342, 1.8, 'left');
    spec.palette.forEach((sw, i) => {
      const x = 64 + i * 426;
      ctx.fillStyle = sw.hex; ctx.fillRect(x, 378, 396, 118);
      ctx.strokeStyle = 'rgba(14,14,16,0.16)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, 378, 396, 118);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, 496, 396, 98); ctx.strokeRect(x, 496, 396, 98);
      ctx.fillStyle = '#0E0E10'; ctx.font = `700 16px ${MONO}`; ctx.fillText(`HEX  ${sw.hex}`, x + 18, 514);
      ctx.fillStyle = '#57534E'; ctx.font = `600 13px ${MONO}`;
      ctx.fillText(`RGB  ${sw.rgb}`, x + 18, 544);
      ctx.fillText(`CMYK ${sw.cmyk}`, x + 18, 566);
    });

    ctx.fillStyle = '#141416'; ctx.fillRect(64, 636, 610, 192);
    ctx.fillStyle = '#D4B886'; ctx.font = `700 12.5px ${MONO}`; FA.drawTracked(ctx, '03 / TIPOGRAFI & REKOMENDASI CETAK', 92, 666, 1.6, 'left');
    ctx.fillStyle = '#FAF8F3'; ctx.font = `600 19px ${SANS}`; ctx.fillText(spec.typography, 92, 706);
    ctx.fillStyle = '#B5B2AA'; ctx.font = `500 16px ${SANS}`; ctx.fillText(`Kertas / Output: ${spec.paperRec}`, 92, 754);

    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#D6D1C7'; ctx.fillRect(706, 636, 630, 192); ctx.strokeRect(706, 636, 630, 192);
    ctx.fillStyle = '#9A7640'; ctx.font = `700 12.5px ${MONO}`; FA.drawTracked(ctx, '04 / KELENGKAPAN DELIVERABLES', 734, 666, 1.6, 'left');
    ctx.fillStyle = '#1C1917'; ctx.font = `500 16px ${SANS}`;
    spec.deliverables.forEach((d, i) => ctx.fillText(`— ${d}`, 734, 704 + i * 36));

    const a = document.createElement('a');
    a.href = HTMLCanvasElement.prototype.toDataURL.call(c, 'image/png');
    a.download = `KazePlay_BrandSpec_${sku}.png`;
    a.click();
  }

  root.KazeCorporateSpecs = {
    get: getCorporateSpec,
    downloadPng: downloadBrandSpecPng,
    artworkMap: Object.fromEntries(Object.entries(CORPORATE_UPGRADES).map(([k, v]) => [k, v.art])),
  };
})(typeof window !== 'undefined' ? window : globalThis);
