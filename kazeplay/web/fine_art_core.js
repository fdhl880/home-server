// KAZEPLAY Fine Art & Corporate Graphic Design Core Engine (`web/fine_art_core.js`)
// Pure museum-grade vector symbolism (Pablo Picasso, Ikko Tanaka, Wassily Kandinsky,
// Josef Muller-Brockmann, Studio Dumbar, Bureau Borsche, Teenage Engineering, COLLINS).
// Supports:
//   - Full 1080p Canvas rendering in Studio Editor across Feed 1:1, Story 9:16, Poster 3:4, PPT 16:9
//   - Art-only transparent layer extraction for Canva-native editable .PPTX & multi-layer .SVG!
(function (root) {
  const REGISTRY = Object.create(null);

  function register(sku, spec) {
    REGISTRY[String(sku || '').toUpperCase()] = spec;
  }

  function has(sku) {
    return Boolean(REGISTRY[String(sku || '').toUpperCase()]);
  }

  function get(sku) {
    return REGISTRY[String(sku || '').toUpperCase()] || null;
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const out = [];
    const paras = String(text || '').split(/\n/);
    for (const para of paras) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (!words.length) continue;
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxW && line) {
          out.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
    }
    return maxLines ? out.slice(0, maxLines) : out;
  }

  let ACTIVE_CFG = null;
  let LOGO_DRAWN_THIS_PASS = false;

  function isHexDark(hex) {
    const h = String(hex || '#0E0E10').replace('#', '').trim();
    if (h.length !== 6) return true;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 138;
  }

  function resolveUserFont(defaultFam, defaultWeight, defaultStyle) {
    const f = ACTIVE_CFG && ACTIVE_CFG.font;
    if (!f || f === 'serif') return { fam: defaultFam, w: defaultWeight || 400, st: defaultStyle || 'normal' };
    if (f === 'impact') return { fam: '"Syne", "Plus Jakarta Sans", sans-serif', w: 800, st: 'normal' };
    if (f === 'bold') return { fam: '"Plus Jakarta Sans", sans-serif', w: 800, st: 'normal' };
    if (f === 'clean') return { fam: '"Plus Jakarta Sans", sans-serif', w: 500, st: 'normal' };
    return { fam: defaultFam, w: defaultWeight || 400, st: defaultStyle || 'normal' };
  }

  function fitFont(ctx, text, maxW, startPx, minPx, family, weight, style) {
    const scaleMul = ACTIVE_CFG && ACTIVE_CFG.titleSize ? Math.max(0.66, Math.min(1.32, Number(ACTIVE_CFG.titleSize) / 72)) : 1;
    const rf = resolveUserFont(family, weight, style);
    let sz = Math.round(startPx * scaleMul);
    while (sz > minPx) {
      ctx.font = `${rf.st} ${rf.w} ${Math.round(sz)}px ${rf.fam}`;
      if (ctx.measureText(text).width <= maxW) break;
      sz -= 2;
    }
    ctx.font = `${rf.st} ${rf.w} ${Math.round(sz)}px ${rf.fam}`;
    return sz;
  }

  function drawTracked(ctx, text, x, y, tracking, align) {
    const s = String(text || '');
    if (!tracking || Math.abs(tracking) < 0.2) {
      ctx.textAlign = align || 'left';
      ctx.fillText(s, x, y);
      return;
    }
    ctx.textAlign = 'left';
    const chars = Array.from(s);
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    let cx = align === 'center' ? x - total / 2 : (align === 'right' ? x - total : x);
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cx, y);
      cx += widths[i] + tracking;
    }
  }

  function drawSwissGrid(ctx, W, H, cols, rows, color, lw) {
    ctx.save();
    ctx.strokeStyle = color || 'rgba(255,255,255,0.06)';
    ctx.lineWidth = lw || 1;
    for (let i = 1; i < cols; i++) {
      const gx = Math.round((W / cols) * i) + 0.5;
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const gy = Math.round((H / rows) * j) + 0.5;
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBarcode(ctx, x, y, w, h, color) {
    const pattern = [5, 2, 7, 2, 3, 6, 2, 8, 3, 2, 5, 7, 2, 4, 6, 2, 3, 8, 2, 5, 3, 6, 2, 4];
    const sum = pattern.reduce((a, b) => a + b, 0) + pattern.length * 3;
    const u = w / sum;
    ctx.save();
    ctx.fillStyle = color || '#0E0E10';
    let cx = x;
    for (const pw of pattern) {
      ctx.fillRect(cx, y, Math.max(1, pw * u), h);
      cx += (pw + 3) * u;
    }
    ctx.restore();
  }

  function drawCoverPhoto(ctx, img, x, y, w, h) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return false;
    const ir = img.naturalWidth / img.naturalHeight;
    const cr = w / h;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (ir > cr) { sw = img.naturalHeight * cr; sx = (img.naturalWidth - sw) / 2; }
    else { sh = img.naturalWidth / cr; sy = (img.naturalHeight - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    return true;
  }

  function drawArchPhoto(ctx, img, x, y, w, h, bgFallback, borderCol, lw) {
    const r = w / 2;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arc(x + r, y + r, r, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
    };
    ctx.save();
    path();
    ctx.clip();
    ctx.fillStyle = bgFallback || '#1A1816';
    ctx.fillRect(x, y, w, h);
    drawCoverPhoto(ctx, img, x, y, w, h);
    ctx.restore();
    if (borderCol) {
      ctx.save();
      path();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = lw || 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawOvalPhoto(ctx, img, x, y, w, h, bgFallback, borderCol, lw) {
    const rad = Math.min(w, h) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
    ctx.clip();
    ctx.fillStyle = bgFallback || '#1A1816';
    ctx.fillRect(x, y, w, h);
    drawCoverPhoto(ctx, img, x, y, w, h);
    ctx.restore();
    if (borderCol) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = lw || 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Shared Mathematical Sacred Rub el Hizb Octagram
  function drawRubElHizb(ctx, cx, cy, size, colA, colB, lw) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineWidth = lw || 2.2;
    ctx.strokeStyle = colA || '#F3EEE2';
    ctx.strokeRect(-size / 2, -size / 2, size, size);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = colB || '#C9A45C';
    ctx.strokeRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // Shared 72-Ray Mathematical Swiss Op-Art Polaris Starburst
  function drawOpArtPolaris(ctx, cx, cy, scale, goldA, goldB, starFill, pupilFill) {
    ctx.save();
    for (let i = 0; i < 72; i++) {
      const ang = (i * Math.PI * 2) / 72;
      const rIn = (44 + (i % 2) * 18) * scale;
      const peak = Math.pow(Math.abs(Math.cos(ang * 2)), 3.2);
      const rOut = (170 + peak * 215) * scale;
      ctx.strokeStyle = i % 9 === 0 ? (goldA || '#F5E2B0') : (goldB || '#D4B886');
      ctx.globalAlpha = i % 9 === 0 ? 0.95 : (i % 3 === 0 ? 0.55 : 0.24);
      ctx.lineWidth = (i % 9 === 0 ? 2.4 : (i % 3 === 0 ? 1.3 : 0.7)) * scale;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
      ctx.stroke();
    }
    const rings = [[92, 0.75, []], [152, 0.45, [6, 6]], [225, 0.35, []], [310, 0.24, [2, 8]], [378, 0.16, []]];
    for (const [r, op, dash] of rings) {
      ctx.globalAlpha = op;
      ctx.strokeStyle = goldA || '#E2C88E';
      ctx.lineWidth = 1.2 * scale;
      ctx.setLineDash(dash.map((d) => d * scale));
      ctx.beginPath(); ctx.arc(cx, cy, r * scale, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = starFill || '#FAF4E4';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = (i % 2 === 0 ? 112 : 22) * scale;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = pupilFill || '#091913';
    ctx.strokeStyle = goldA || '#E2C88E';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath(); ctx.arc(cx, cy, 12 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Shared Isometric 3D Slab Stack (Teenage Engineering x Linear)
  function drawIsometricStack(ctx, cx, cy, scale, slabs, reticleCol) {
    const iso = (x, y, z) => [cx + (x - y) * 0.866 * scale, cy + (x + y) * 0.5 * scale - z * scale];
    const poly = (pts, fill, stroke, lw, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      ctx.beginPath();
      pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = (lw || 1.4) * scale; ctx.stroke(); }
      ctx.restore();
    };
    ctx.save();
    ctx.strokeStyle = 'rgba(212,184,134,0.16)';
    ctx.lineWidth = 0.8 * scale;
    for (let g = -220; g <= 220; g += 44) {
      const a = iso(g, -220, -110), b = iso(g, 220, -110);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const c = iso(-220, g, -110), d = iso(220, g, -110);
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
    }
    ctx.restore();

    const s = 138;
    for (const sl of slabs) {
      const t = [iso(-s, -s, sl.z + sl.h), iso(s, -s, sl.z + sl.h), iso(s, s, sl.z + sl.h), iso(-s, s, sl.z + sl.h)];
      if (sl.top) {
        const l = [iso(-s, s, sl.z + sl.h), iso(s, s, sl.z + sl.h), iso(s, s, sl.z), iso(-s, s, sl.z)];
        const r = [iso(s, -s, sl.z + sl.h), iso(s, s, sl.z + sl.h), iso(s, s, sl.z), iso(s, -s, sl.z)];
        poly(l, sl.left, sl.stroke, 1.3, sl.op);
        poly(r, sl.right, sl.stroke, 1.3, sl.op);
      }
      poly(t, sl.top, sl.stroke, 1.5, sl.op);
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(212,184,134,0.42)';
    ctx.lineWidth = 0.9 * scale;
    ctx.setLineDash([4 * scale, 5 * scale]);
    for (const [cx0, cy0] of [[-s, -s], [s, -s], [s, s], [-s, s]]) {
      const a = iso(cx0, cy0, -110), b = iso(cx0, cy0, 225);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.setLineDash([]);
    const rc = iso(0, 0, 182);
    ctx.strokeStyle = reticleCol || '#F9572A'; ctx.lineWidth = 2.4 * scale;
    ctx.beginPath(); ctx.arc(rc[0], rc[1], 18 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = reticleCol || '#F9572A';
    ctx.beginPath(); ctx.arc(rc[0], rc[1], 4.6 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Parse pipe/bullet lists ("Item | 18K • Item 2 | 26K") cleanly
  function parseMenuItems(sub, fallbackList) {
    const parts = String(sub || '').split(/\s*[•\n]\s*/).filter(Boolean);
    const out = [];
    for (const p of parts) {
      if (p.includes('|')) {
        const [k, v] = p.split('|').map((s) => s.trim());
        if (k) out.push([k, v || '']);
      } else {
        out.push([p.trim(), '']);
      }
    }
    return out.length ? out : (fallbackList || []);
  }

  // Smart Position-Aware Company Logo Renderer (obeys user's Position, Size Slider & Contrast Badge!)
  function drawOptionalLogo(ctx, logoImg, fallbackX, fallbackY, fallbackSz) {
    if (!logoImg || !logoImg.naturalWidth || !logoImg.naturalHeight) return;
    if (LOGO_DRAWN_THIS_PASS) return;
    LOGO_DRAWN_THIS_PASS = true;

    const cfg = ACTIVE_CFG || {};
    const pos = String(cfg.logoPos || 'top-right');
    const isBottom = pos.startsWith('bottom');
    const maxSz = Math.max(40, Math.min(isBottom ? 64 : 180, Number(cfg.logoSize || fallbackSz || 84)));
    const badge = String(cfg.logoBadge || 'none');

    const r = logoImg.naturalWidth / logoImg.naturalHeight;
    const lw = r >= 1 ? maxSz : maxSz * r;
    const lh = r >= 1 ? maxSz / r : maxSz;
    const pad = badge !== 'none' ? (isBottom ? 10 : 14) : 0;
    const boxW = lw + pad * 2;
    const boxH = lh + pad * 2;

    let bx = fallbackX - boxW;
    let by = fallbackY;
    if (pos === 'top-right') { bx = 1016 - boxW; by = 102; }
    else if (pos === 'top-left') { bx = 64; by = 102; }
    else if (pos === 'top-center') { bx = (1080 - boxW) / 2; by = 96; }
    else if (pos === 'bottom-right') { bx = 1016 - boxW; by = 994 - boxH; }
    else if (pos === 'bottom-left') { bx = 64; by = 994 - boxH; }
    const ox = Math.max(-220, Math.min(220, Number(cfg.logoOffsetX || 0)));
    const oy = Math.max(-220, Math.min(220, Number(cfg.logoOffsetY || 0)));
    bx = Math.max(16, Math.min(1064 - boxW, bx + ox));
    by = Math.max(16, Math.min(1064 - boxH, by + oy));

    ctx.save();
    if (badge === 'light' || badge === 'dark' || badge === 'gold') {
      ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
      ctx.fillStyle = badge === 'light' ? 'rgba(250,249,246,0.96)' : (badge === 'dark' ? 'rgba(14,14,16,0.92)' : 'rgba(14,14,16,0.88)');
      ctx.beginPath(); ctx.roundRect(bx, by, boxW, boxH, 12); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = badge === 'gold' ? '#D4B886' : (badge === 'light' ? 'rgba(14,14,16,0.16)' : 'rgba(212,184,134,0.52)');
      ctx.lineWidth = badge === 'gold' ? 2.4 : 1.5;
      ctx.stroke();
    }
    ctx.drawImage(logoImg, bx + pad, by + pad, lw, lh);
    ctx.restore();
  }

  // Build clean Corporate Info items from Brand (if custom), Date/Time, Location, Phone & Social
  function buildCorporateInfoLine(cfg) {
    const parts = [];
    const loc = String((cfg && cfg.location) || '').trim();
    const ph = String((cfg && cfg.phone) || '').trim();
    const soc = String((cfg && cfg.social) || '').trim();
    const dt = String((cfg && cfg.dateTime) || '').trim();
    if (!loc && !ph && !soc && !dt) return '';
    const br = String((cfg && cfg.brand) || '').trim();
    if (br && br.toUpperCase() !== 'KAZEPLAY' && !br.toUpperCase().startsWith('KAZEPLAY')) {
      parts.push(br);
    }
    if (dt) parts.push(`◈ ${dt}`);
    if (loc) parts.push(`⌖ ${loc}`);
    if (ph) parts.push(`☎ ${ph}`);
    if (soc) parts.push(`◎ ${soc}`);
    return parts.join('   ·   ');
  }

  // Architectural Corporate Footer Bar (Zero overlap — docks optional Scannable QR cleanly inside the footer band!)
  function resolveQrTarget(cfg) {
    let target = String((cfg && cfg.qrUrl) || '').trim();
    if (!target) {
      const digits = String((cfg && cfg.phone) || '').replace(/[^0-9]/g, '');
      if (digits.length >= 9) {
        const wa = digits.startsWith('0') ? ('62' + digits.slice(1)) : digits;
        target = `https://wa.me/${wa}`;
      } else if (cfg && cfg.social) {
        const s = String(cfg.social).trim();
        if (s.startsWith('http')) target = s;
        else if (s.startsWith('@')) target = `https://instagram.com/${s.slice(1)}`;
        else target = `https://${s}`;
      } else {
        target = 'https://kazeplay.vercel.app';
      }
    }
    return target;
  }

  function drawCorporateFooterBand(ctx, cfg, spec, hasQr) {
    const infoLine = buildCorporateInfoLine(cfg);
    if (!infoLine && !hasQr) return;
    const darkBg = isHexDark(spec.bgBase);
    const accent = (cfg.accentTouched && cfg.accent) ? cfg.accent : (darkBg ? '#D4B886' : '#9A7640');
    const qrApi = (hasQr && typeof window !== 'undefined' && window.KazePro2 && window.KazePro2._drawQr) ? window.KazePro2 : null;

    ctx.save();
    if (qrApi) {
      // Dedicated 124px Architectural Footer Band with Left-Docked Scannable QR (ZERO overlap on all 38 posters!)
      const barY = 956, barH = 124;
      ctx.fillStyle = darkBg ? '#070709' : '#0E0E10';
      ctx.fillRect(0, barY, 1080, barH);
      ctx.fillStyle = accent;
      ctx.fillRect(0, barY, 1080, 3);

      const target = resolveQrTarget(cfg);
      const qBox = 94;
      const qx = 34, qy = barY + 16;
      try {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(qx - 3, qy - 3, qBox + 6, qBox + 6);
        qrApi._drawQr(ctx, target, qx, qy, qBox, '#0E0E10');
      } catch (_) {}

      const tx = 156;
      const maxTw = 890;
      const brandLabel = String((cfg && cfg.brand) || 'KAZEPLAY').trim().toUpperCase();
      const qrHint = target.includes('wa.me') ? 'SCAN QR · WHATSAPP LANGSUNG' : 'SCAN QR · INFO & LOKASI RESMI';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = accent;
      ctx.font = '700 13.5px "JetBrains Mono", monospace';
      ctx.fillText(`${brandLabel}   ·   ${qrHint}`, tx, barY + 34);

      const line1Parts = [];
      if (cfg.dateTime && String(cfg.dateTime).trim()) line1Parts.push(`◈ ${String(cfg.dateTime).trim()}`);
      if (cfg.location && String(cfg.location).trim()) line1Parts.push(`⌖ ${String(cfg.location).trim()}`);
      const line2Parts = [];
      if (cfg.phone && String(cfg.phone).trim()) line2Parts.push(`☎ ${String(cfg.phone).trim()}`);
      if (cfg.social && String(cfg.social).trim()) line2Parts.push(`◎ ${String(cfg.social).trim()}`);
      const l1 = line1Parts.join('   ·   ').toUpperCase() || target.replace(/^https?:\/\//i, '').toUpperCase();
      const l2 = line2Parts.join('   ·   ').toUpperCase();

      let s1 = 16;
      while (s1 > 11) { ctx.font = `700 ${s1}px "JetBrains Mono", monospace`; if (ctx.measureText(l1).width <= maxTw) break; s1 -= 0.5; }
      ctx.fillStyle = '#FAF9F6';
      ctx.fillText(l1, tx, barY + (l2 ? 64 : 76));

      if (l2) {
        let s2 = 14.5;
        while (s2 > 10.5) { ctx.font = `600 ${s2}px "JetBrains Mono", monospace`; if (ctx.measureText(l2).width <= maxTw) break; s2 -= 0.5; }
        ctx.fillStyle = '#C8C4BA';
        ctx.fillText(l2, tx, barY + 94);
      }
      ctx.restore();
      return;
    }

    ctx.fillStyle = darkBg ? '#070709' : '#0E0E10';
    ctx.fillRect(0, 1012, 1080, 68);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 1012, 1080, 3);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let sz = 16.5;
    while (sz > 10.5) {
      ctx.font = `700 ${sz}px "JetBrains Mono", monospace`;
      if (ctx.measureText(infoLine.toUpperCase()).width <= 996) break;
      sz -= 0.5;
    }
    ctx.fillStyle = '#FAF9F6';
    ctx.fillText(infoLine.toUpperCase(), 540, 1048);
    ctx.restore();
  }

  // Optional Custom Gallery Photo Inset when user uploads a product/venue photo on a pure-vector poster!
  function drawCustomGalleryPhoto(ctx, bgImg, cfg, spec) {
    if (!cfg || !cfg.hasCustomProductPhoto || !bgImg || !bgImg.naturalWidth || spec.photoSlot) return;
    const mode = String(cfg.photoMode || 'frame');
    if (mode === 'backdrop') {
      ctx.save();
      ctx.globalAlpha = 0.18;
      drawCoverPhoto(ctx, bgImg, 0, 0, 1080, 1080);
      ctx.restore();
      return;
    }
    // Framed architectural brass gallery inset cleanly anchored upper-right (ZERO overlap with bottom headlines!)
    const hasTopRightLogo = Boolean(cfg.logoDataUrl) && String(cfg.logoPos || 'top-right') === 'top-right';
    const fw = 196, fh = 196, fx = 1012 - fw, fy = hasTopRightLogo ? 264 : 114;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.34)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#0E0E10';
    ctx.fillRect(fx - 8, fy - 8, fw + 16, fh + 16);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
    drawCoverPhoto(ctx, bgImg, fx, fy, fw, fh);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = (cfg.accentTouched && cfg.accent) ? cfg.accent : '#D4B886';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(fx - 8, fy - 8, fw + 16, fh + 16);
    ctx.restore();
  }

  let _fastGrainCanvas = null;
  function applyFastGrain(ctx, W, H, strength) {
    if (typeof document === 'undefined') return;
    if (!_fastGrainCanvas) {
      const g = document.createElement('canvas');
      g.width = 160; g.height = 160;
      const gx = g.getContext('2d');
      const imgData = gx.createImageData(160, 160);
      let seed = 4219;
      for (let i = 0; i < imgData.data.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) & 255;
        imgData.data[i] = v; imgData.data[i + 1] = v; imgData.data[i + 2] = v; imgData.data[i + 3] = 255;
      }
      gx.putImageData(imgData, 0, 0);
      _fastGrainCanvas = g;
    }
    const op = Math.max(0.015, Math.min(0.11, (strength || 14) / 260));
    ctx.save();
    ctx.globalAlpha = op;
    ctx.globalCompositeOperation = 'overlay';
    const pat = ctx.createPattern(_fastGrainCanvas, 'repeat');
    if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  // Exact shared Stage Transform used by BOTH Canvas rendering AND Canva .PPTX / .SVG exporter!
  // Guarantees 100% pixel-identical alignment across 1:1, 9:16, 3:4, 16:9 AND Corporate Info / QR bars!
  function getStageTransform(W, H, cfg, opts) {
    const o = opts || {};
    const hasQr = Boolean(cfg && cfg.showQr) && (o.allowQrHeadless || (typeof window !== 'undefined' && Boolean(window.KazePro2 && window.KazePro2._drawQr)));
    const hasCorpBar = hasQr || Boolean(buildCorporateInfoLine(cfg));
    const outerScale = Math.abs(W - H) < 4 ? (W / 1080) : Math.min(W / 1080, H / 1080);
    const outerOx = Math.abs(W - H) < 4 ? 0 : (W - 1080 * outerScale) / 2;
    const outerOy = Math.abs(W - H) < 4 ? 0 : (H - 1080 * outerScale) / 2;
    const stage1080H = hasCorpBar ? (hasQr ? 956 : 1012) : 1080;
    const innerScale = stage1080H / 1080;
    const innerOx = (1080 - 1080 * innerScale) / 2;
    const totalScale = outerScale * innerScale;
    const totalOx = outerOx + innerOx * outerScale;
    const totalOy = outerOy;
    return {
      W, H,
      outerScale, outerOx, outerOy,
      innerScale, innerOx, stage1080H,
      hasCorpBar, hasQr,
      scale: totalScale,
      ox: totalOx,
      oy: totalOy,
      stageW: 1080 * totalScale,
      stageH: 1080 * totalScale,
    };
  }

  // Execute registered SKU fine-art renderer cleanly across ANY ratio (1:1, 9:16, 3:4, 16:9)
  // Supports live Corporate Logo positioning/badge/offset, Location/Contact bar, Docked Scannable QR, Custom Product Photo, Accent Override & Motion `opts.anim`!
  function renderFineArt(ctx, W, H, cfg, bgImg, logoImg, opts) {
    const sku = String((cfg && cfg.sku) || '').toUpperCase();
    const spec = REGISTRY[sku];
    if (!spec) return false;
    const o = opts || {};
    const artOnly = Boolean(o.artOnly);
    const tr = getStageTransform(W, H, cfg, { allowQrHeadless: artOnly });
    const hasQr = tr.hasQr;
    const hasCorpBar = tr.hasCorpBar;

    ACTIVE_CFG = cfg || {};
    LOGO_DRAWN_THIS_PASS = false;

    const renderStage = () => {
      if (hasCorpBar) {
        // Gently frame 1080x1080 artwork cleanly above Corporate Footer Bar (y:0..956 with QR, or y:0..1012 without QR) — ZERO overlap!
        ctx.save();
        ctx.translate(tr.innerOx, 0);
        ctx.scale(tr.innerScale, tr.innerScale);
        spec.render(ctx, 1080, 1080, cfg, bgImg, logoImg, o);
        if (!artOnly) {
          drawCustomGalleryPhoto(ctx, bgImg, cfg, spec);
          drawOptionalLogo(ctx, logoImg, 995, 108, 84);
        }
        ctx.restore();
        if (!artOnly) {
          drawCorporateFooterBand(ctx, cfg, spec, hasQr);
        } else {
          // For Canva .PPTX artOnly layer, paint ONLY the clean footer backdrop bar (text + QR are native editable Canva layers!)
          const darkBg = isHexDark(spec.bgBase);
          const accent = (cfg && cfg.accentTouched && cfg.accent) ? cfg.accent : (darkBg ? '#D4B886' : '#9A7640');
          const barY = hasQr ? 956 : 1012;
          const barH = 1080 - barY;
          ctx.fillStyle = darkBg ? '#070709' : '#0E0E10';
          ctx.fillRect(0, barY, 1080, barH);
          ctx.fillStyle = accent;
          ctx.fillRect(0, barY, 1080, 3);
        }
      } else {
        spec.render(ctx, 1080, 1080, cfg, bgImg, logoImg, o);
        if (!artOnly) {
          drawCustomGalleryPhoto(ctx, bgImg, cfg, spec);
          drawOptionalLogo(ctx, logoImg, 995, 108, 84);
        }
      }
      // Subtle top 5px Brand Accent signature stripe when user explicitly picks a custom brand accent color!
      if (cfg && cfg.accentTouched && cfg.accent) {
        ctx.fillStyle = cfg.accent;
        ctx.fillRect(0, 0, 1080, 7);
      }
    };

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    try { ctx.imageSmoothingQuality = 'high'; } catch (_) {}
    if (!artOnly) {
      ctx.fillStyle = spec.bgBase || '#FAF9F6';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.clearRect(0, 0, W, H);
    }

    if (Math.abs(W - H) < 4) {
      ctx.scale(W / 1080, H / 1080);
      renderStage();
    } else {
      if (!artOnly && spec.bgExt) spec.bgExt(ctx, W, H, cfg);
      ctx.translate(tr.outerOx, tr.outerOy);
      ctx.scale(tr.outerScale, tr.outerScale);
      renderStage();
    }
    ctx.restore();
    ACTIVE_CFG = null;
    return true;
  }

  // Render Ultra HD transparent-background art-only PNG dataUrl (for Canva .PPTX / .SVG native layered export!)
  // Preserves user's Canva Pro color-grading filter (`cfg.canvasFilterCss`) so export matches Studio 1-to-1!
  function renderArtOnlyPngDataUrl(sku, W, H, cfg, bgImg, logoImg) {
    if (typeof document === 'undefined') return '';
    const spec = REGISTRY[String(sku || '').toUpperCase()];
    if (!spec) return '';
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    renderFineArt(ctx, W, H, cfg, bgImg, logoImg, { artOnly: true });
    const filterCss = cfg && cfg.canvasFilterCss && cfg.canvasFilterCss !== 'none' ? cfg.canvasFilterCss : '';
    if (filterCss) {
      try {
        const tmp = document.createElement('canvas');
        tmp.width = W; tmp.height = H;
        tmp.getContext('2d').drawImage(c, 0, 0);
        ctx.save();
        ctx.clearRect(0, 0, W, H);
        ctx.filter = filterCss;
        ctx.drawImage(tmp, 0, 0);
        ctx.filter = 'none';
        ctx.restore();
      } catch (_) {}
    }
    return HTMLCanvasElement.prototype.toDataURL.call(c, 'image/png');
  }

  // Semantic Canva .PPTX / .SVG editable text & photo slots synchronized 1-to-1 with every SKU!
  function getCanvaSpec(sku, cfg) {
    const spec = REGISTRY[String(sku || '').toUpperCase()];
    if (!spec) return null;
    const textLayers = typeof spec.textLayers === 'function' ? [...spec.textLayers(cfg || {})] : [];
    const corpLine = buildCorporateInfoLine(cfg);
    const hasQr = Boolean(cfg && cfg.showQr);
    const corpLayers = [];
    if (hasQr) {
      const darkBg = isHexDark(spec.bgBase);
      const accent = String((cfg && cfg.accentTouched && cfg.accent) ? cfg.accent : (darkBg ? '#D4B886' : '#9A7640')).replace('#', '');
      const target = resolveQrTarget(cfg);
      const brandLabel = String((cfg && cfg.brand) || 'KAZEPLAY').trim().toUpperCase();
      const qrHint = target.includes('wa.me') ? 'SCAN QR · WHATSAPP LANGSUNG' : 'SCAN QR · INFO & LOKASI RESMI';
      corpLayers.push({
        x: 156 / 1080, y: 974 / 1080, w: 890 / 1080, h: 28 / 1080,
        text: `${brandLabel}   ·   ${qrHint}`, font: 'Space Mono', bold: true, px1080: 13.5, color: accent, align: 'left', valign: 'ctr', isOuterStage: true,
      });
      const line1Parts = [];
      if (cfg.dateTime && String(cfg.dateTime).trim()) line1Parts.push(`◈ ${String(cfg.dateTime).trim()}`);
      if (cfg.location && String(cfg.location).trim()) line1Parts.push(`⌖ ${String(cfg.location).trim()}`);
      const line2Parts = [];
      if (cfg.phone && String(cfg.phone).trim()) line2Parts.push(`☎ ${String(cfg.phone).trim()}`);
      if (cfg.social && String(cfg.social).trim()) line2Parts.push(`◎ ${String(cfg.social).trim()}`);
      const l1 = line1Parts.join('   ·   ').toUpperCase() || target.replace(/^https?:\/\//i, '').toUpperCase();
      const l2 = line2Parts.join('   ·   ').toUpperCase();
      corpLayers.push({
        x: 156 / 1080, y: (l2 ? 1004 : 1014) / 1080, w: 890 / 1080, h: 30 / 1080,
        text: l1, font: 'Space Mono', bold: true, px1080: 15, color: 'FAF9F6', align: 'left', valign: 'ctr', isOuterStage: true,
      });
      if (l2) {
        corpLayers.push({
          x: 156 / 1080, y: 1036 / 1080, w: 890 / 1080, h: 28 / 1080,
          text: l2, font: 'Space Mono', bold: false, px1080: 14, color: 'C8C4BA', align: 'left', valign: 'ctr', isOuterStage: true,
        });
      }
    } else if (corpLine) {
      corpLayers.push({
        x: 42 / 1080, y: 1022 / 1080, w: 996 / 1080, h: 48 / 1080,
        text: corpLine.toUpperCase(), font: 'Space Mono', bold: true, px1080: 15.5,
        color: 'FAF9F6', align: 'center', valign: 'ctr', isOuterStage: true,
      });
    }
    return {
      bgBase: spec.bgBase || '#FAF9F6',
      meaning: spec.meaning || '',
      isLegends: Boolean(spec.legendsMeta),
      hasPhotoSlot: Boolean(spec.photoSlot),
      photoSlot: spec.photoSlot || null,
      textLayers,
      corpLayers,
    };
  }

  const API = {
    register, has, get, renderFineArt, renderArtOnlyPngDataUrl, getCanvaSpec, getStageTransform,
    buildCorporateInfoLine, resolveQrTarget, applyFastGrain,
    wrapLines, fitFont, resolveUserFont, drawTracked, drawSwissGrid, drawBarcode, drawCoverPhoto,
    drawArchPhoto, drawOvalPhoto, drawRubElHizb, drawOpArtPolaris, drawIsometricStack,
    parseMenuItems, drawOptionalLogo,
    listSkus: () => Object.keys(REGISTRY),
  };
  root.KazeFineArt = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
