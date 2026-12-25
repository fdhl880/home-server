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

  function fitFont(ctx, text, maxW, startPx, minPx, family, weight, style) {
    let sz = startPx;
    while (sz > minPx) {
      ctx.font = `${style || 'normal'} ${weight || 400} ${Math.round(sz)}px ${family}`;
      if (ctx.measureText(text).width <= maxW) break;
      sz -= 2;
    }
    ctx.font = `${style || 'normal'} ${weight || 400} ${Math.round(sz)}px ${family}`;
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

  // Clean Logo corner badge (optional buyer brand upload)
  function drawOptionalLogo(ctx, logoImg, x, y, maxSz) {
    if (!logoImg || !logoImg.naturalWidth || !logoImg.naturalHeight) return;
    const r = logoImg.naturalWidth / logoImg.naturalHeight;
    const lw = r >= 1 ? maxSz : maxSz * r;
    const lh = r >= 1 ? maxSz / r : maxSz;
    ctx.save();
    ctx.drawImage(logoImg, x - lw, y, lw, lh);
    ctx.restore();
  }

  // Execute registered SKU fine-art renderer cleanly across ANY ratio (1:1, 9:16, 3:4, 16:9)
  // Renders inside a square-faithful focal stage centered smoothly on non-square ratios while extending gallery background full-bleed!
  function renderFineArt(ctx, W, H, cfg, bgImg, logoImg, opts) {
    const sku = String((cfg && cfg.sku) || '').toUpperCase();
    const spec = REGISTRY[sku];
    if (!spec) return false;
    const o = opts || {};
    const artOnly = Boolean(o.artOnly);

    ctx.save();
    if (!artOnly) {
      ctx.fillStyle = spec.bgBase || '#FAF9F6';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.clearRect(0, 0, W, H);
    }

    // Responsive stage mapping:
    // On 1:1 (1080x1080), stage fills 100% edge-to-edge.
    // On 9:16, 3:4, or 16:9, background fills full-bleed & gallery artwork scales cleanly into safe focal frame with generous breathing room!
    if (Math.abs(W - H) < 4) {
      ctx.scale(W / 1080, H / 1080);
      spec.render(ctx, 1080, 1080, cfg, bgImg, logoImg, o);
    } else {
      const scale = Math.min(W / 1080, H / 1080);
      const ox = (W - 1080 * scale) / 2;
      const oy = (H - 1080 * scale) / 2;
      if (!artOnly && spec.bgExt) spec.bgExt(ctx, W, H, cfg);
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      spec.render(ctx, 1080, 1080, cfg, bgImg, logoImg, o);
    }
    ctx.restore();
    return true;
  }

  // Render transparent-background art-only PNG dataUrl (for Canva .PPTX / .SVG native layered export!)
  function renderArtOnlyPngDataUrl(sku, W, H, cfg, bgImg, logoImg) {
    if (typeof document === 'undefined') return '';
    const spec = REGISTRY[String(sku || '').toUpperCase()];
    if (!spec) return '';
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    renderFineArt(ctx, W, H, cfg, bgImg, logoImg, { artOnly: true });
    return HTMLCanvasElement.prototype.toDataURL.call(c, 'image/png');
  }

  // Semantic Canva .PPTX / .SVG editable text & photo slots synchronized 1-to-1 with every SKU!
  function getCanvaSpec(sku, cfg) {
    const spec = REGISTRY[String(sku || '').toUpperCase()];
    if (!spec) return null;
    return {
      bgBase: spec.bgBase || '#FAF9F6',
      meaning: spec.meaning || '',
      hasPhotoSlot: Boolean(spec.photoSlot),
      photoSlot: spec.photoSlot || null,
      textLayers: typeof spec.textLayers === 'function' ? spec.textLayers(cfg) : [],
    };
  }

  const API = {
    register, has, get, renderFineArt, renderArtOnlyPngDataUrl, getCanvaSpec,
    wrapLines, fitFont, drawTracked, drawSwissGrid, drawBarcode, drawCoverPhoto,
    drawArchPhoto, drawOvalPhoto, drawRubElHizb, drawOpArtPolaris, drawIsometricStack,
    parseMenuItems, drawOptionalLogo,
    listSkus: () => Object.keys(REGISTRY),
  };
  root.KazeFineArt = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
