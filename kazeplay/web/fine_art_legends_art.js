// KAZEPLAY 12-Legends Original Print-Craft & Live In-Design Motion Engine v3.0 (`web/fine_art_legends_art.js`)
// Original KAZEPLAY synthesis inspired by the principles of:
//   Global Masters: Paul Rand, Saul Bass, Massimo Vignelli, Paula Scher, Milton Glaser, Stefan Sagmeister, Dieter Rams
//   Indonesian Masters: Herry Dim, Eric Wijaya (Thinking*Room), Sciencewerk, Nusae/TableSix, Monez (Bali)
// 100% LIVE-EDITABLE IN STUDIO EDITOR (cfg.title, cfg.sub, cfg.badge, cfg.cta, cfg.brand, cfg.accent, logoImg, bgImg)
// DUAL-MODE ENGINE:
//   - Static Mode (`!opts.anim`): 100% razor-sharp print-craft master for Studio, PNG/PDF Ultra HD & Canva .PPTX!
//   - Motion Mode (`opts.anim = { t }`): TRUE full-bleed internal element & kinetic-type motion (ZERO flat card swiping!)
(function (root) {
  const FA = root.KazeFineArt;
  const HELV = '"Inter", "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif';
  const GROT = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';
  const ANTON = '"Anton", "Syne", sans-serif';
  const SERIF = '"Instrument Serif", Georgia, serif';
  const MONO = '"JetBrains Mono", monospace';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const seg = (t, a, b) => clamp((t - a) / Math.max(0.0001, b - a), 0, 1);
  const easeOutExpo = (x) => { const c = clamp(x, 0, 1); return c <= 0 ? 0 : (c >= 1 ? 1 : 1 - Math.pow(2, -10 * c)); };
  const easeOutCubic = (x) => { const c = clamp(x, 0, 1); return c <= 0 ? 0 : (c >= 1 ? 1 : 1 - Math.pow(1 - c, 3)); };
  const easeOutBack = (x) => { const c = clamp(x, 0, 1); if (c <= 0) return 0; if (c >= 1) return 1; const c1 = 1.45, c3 = c1 + 1; return Math.max(0, 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2)); };

  function ap(A, a, b, easeFn) {
    if (!A) return 1;
    return Math.max(0, (easeFn || easeOutExpo)(seg(A.t, a, b)));
  }

  function at(A) {
    return A ? A.t : 0;
  }

  // Smooth kinetic baseline slide-reveal helper (zero effect when A is null!)
  function kineticReveal(ctx, A, a, b, dy, drawFn) {
    if (!A) { drawFn(); return; }
    const p = ap(A, a, b, easeOutExpo);
    if (p <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= clamp(p * 1.45, 0, 1);
    ctx.translate(0, lerp(dy == null ? 36 : dy, 0, p));
    drawFn();
    ctx.restore();
  }

  function accOf(cfg, defHex) {
    return (cfg && cfg.accentTouched && cfg.accent) ? cfg.accent : defHex;
  }

  function pick(v, fb) {
    if (v === undefined || v === null) return fb;
    return String(v).trim();
  }

  function splitTitle2(raw, fb1, fb2) {
    if (raw === undefined || raw === null) return [fb1, fb2];
    const s = String(raw).trim();
    if (!s) return ['', ''];
    if (s.includes('\n')) {
      const parts = s.split(/\n+/).map((x) => x.trim()).filter(Boolean);
      return [parts[0] || '', parts.slice(1).join(' ') || ''];
    }
    const words = s.split(/\s+/).filter(Boolean);
    if (words.length <= 1) return [s, ''];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }

  function parseListItems(raw, fallbackList) {
    if (raw === undefined || raw === null) return fallbackList;
    const trimmed = String(raw).trim();
    if (!trimmed) return [];
    const parts = trimmed.split(/\s*[•\n]\s*/).map((s) => s.trim()).filter(Boolean);
    return parts.length >= 1 ? parts : [];
  }

  function parsePriceRows(raw, fallbackRows) {
    if (raw === undefined || raw === null) return fallbackRows;
    const trimmed = String(raw).trim();
    if (!trimmed) return [];
    const parts = trimmed.split(/\s*[•\n]\s*/).map((s) => s.trim()).filter(Boolean);
    const out = [];
    for (const p of parts) {
      if (p.includes('|')) {
        const [k, v] = p.split('|').map((x) => x.trim());
        if (k) out.push([k.toUpperCase(), (v || '').toUpperCase()]);
      } else if (p) {
        out.push([p.toUpperCase(), '']);
      }
    }
    return out;
  }

  function hasPhoto(bgImg, cfg) {
    return Boolean(bgImg && bgImg.naturalWidth && bgImg.naturalHeight && cfg && cfg.hasCustomProductPhoto);
  }

  function drawContainPhoto(ctx, img, x, y, w, h, pad) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return false;
    const p = pad || 0;
    const aw = w - p * 2, ah = h - p * 2;
    const sc = Math.min(aw / img.naturalWidth, ah / img.naturalHeight);
    const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    return true;
  }

  function drawSlotPhoto(ctx, bgImg, cfg, x, y, w, h, modeOverride, opts) {
    // When exporting Canva .PPTX artOnly layer, DO NOT bake user's custom photo into art.png
    // because canva_exporter.js places it as a separate clickable/swappable <p:pic> above art.png!
    if (opts && opts.artOnly) return;
    const mode = modeOverride || (cfg && cfg.photoMode) || 'cover';
    const A = opts && opts.anim;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (A) {
      const z = 1.03 + Math.sin(A.t * 1.1) * 0.028;
      ctx.translate(x + w / 2, y + h / 2); ctx.scale(z, z); ctx.translate(-(x + w / 2), -(y + h / 2));
    }
    if (mode === 'contain') drawContainPhoto(ctx, bgImg, x, y, w, h, 14);
    else if (FA && FA.drawCoverPhoto) FA.drawCoverPhoto(ctx, bgImg, x, y, w, h);
    ctx.restore();
  }

  function addPaperGrain(ctx, W, H, strength, opts) {
    if (opts && opts.anim) return; // Zero per-frame grain cost in live 30fps motion!
    if (FA && FA.applyFastGrain) {
      FA.applyFastGrain(ctx, W, H, strength || 14);
      return;
    }
    ctx.save(); ctx.globalAlpha = 0.03; ctx.fillStyle = '#000';
    for (let y = 0; y < H; y += 5) for (let x = (y % 10); x < W; x += 11) ctx.fillRect(x, y, 1, 1);
    ctx.restore();
  }

  function fitLine(ctx, text, maxW, maxPx, minPx, family, weight, style) {
    let sz = maxPx;
    const st = style || 'normal';
    const wt = weight || 800;
    while (sz > minPx) {
      ctx.font = `${st} ${wt} ${sz}px ${family}`;
      if (ctx.measureText(text).width <= maxW) break;
      sz -= 2;
    }
    ctx.font = `${st} ${wt} ${sz}px ${family}`;
    return sz;
  }

  function wrapClean(ctx, text, maxW, maxLines) {
    const clean = String(text || '').replace(/\s*\|\s*/g, ' — ').replace(/\s*•\s*/g, ' · ').replace(/\n+/g, ' ').trim();
    const words = clean.split(/\s+/).filter(Boolean);
    const out = []; let ln = '';
    for (const w of words) {
      const test = ln ? `${ln} ${w}` : w;
      if (ctx.measureText(test).width > maxW && ln) { out.push(ln); ln = w; }
      else ln = test;
    }
    if (ln) out.push(ln);
    return out.slice(0, maxLines || 2);
  }

  function drawCutText(ctx, word, x0, y0, maxW, size, col, tilts, dys, A, delay) {
    let sz = size;
    const str = String(word || '').toUpperCase();
    while (sz > 48) {
      ctx.font = `400 ${sz}px ${ANTON}`;
      if (ctx.measureText(str).width + str.length * 6 <= maxW) break;
      sz -= 4;
    }
    ctx.font = `400 ${sz}px ${ANTON}`;
    ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let x = x0;
    const tArr = tilts || [-0.055, 0.04, -0.035, 0.06, -0.045, 0.035, -0.05, 0.045];
    const dArr = dys || [0, -8, 5, -5, 7, -6, 4, -4];
    const d0 = delay || 0.32;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const cw = ctx.measureText(ch).width;
      const lp = A ? ap(A, d0 + i * 0.045, d0 + 0.36 + i * 0.045, easeOutBack) : 1;
      const beatJump = A ? Math.sin(A.t * 6.283 + i * 0.65) * 6 : 0;
      const beatTilt = A ? Math.sin(A.t * 3.14 + i * 0.9) * 0.045 : 0;
      if (lp > 0.01) {
        ctx.save();
        ctx.globalAlpha *= clamp(lp * 1.4, 0, 1);
        ctx.translate(x + cw / 2, y0 + dArr[i % dArr.length] + lerp(44, 0, clamp(lp, 0, 1.12)) + beatJump);
        ctx.rotate(tArr[i % tArr.length] + beatTilt);
        ctx.scale(clamp(lp, 0.2, 1.08), clamp(lp, 0.2, 1.08));
        ctx.fillText(ch, -cw / 2, 0);
        ctx.restore();
      }
      x += cw + (ch === ' ' ? 14 : 5);
    }
    return sz;
  }

  function drawFooterLine(ctx, W, y, pad, leftTxt, rightTxt, ruleCol, inkL, inkR, A) {
    const l = String(leftTxt || '').trim();
    const r = String(rightTxt || '').trim();
    if (!l && !r) return;
    const rp = A ? ap(A, 0.55, 1.05, easeOutExpo) : 1;
    ctx.fillStyle = ruleCol; ctx.fillRect(pad, y, (W - pad * 2) * rp, 2);
    kineticReveal(ctx, A, 0.65, 1.12, 16, () => {
      ctx.textBaseline = 'top';
      if (l) {
        ctx.textAlign = 'left';
        ctx.fillStyle = inkL; ctx.font = `700 15px ${HELV}`;
        ctx.fillText(l.toUpperCase().slice(0, 44), pad, y + 20);
      }
      if (r) {
        ctx.textAlign = 'right';
        ctx.fillStyle = inkR; ctx.font = `800 15px ${HELV}`;
        ctx.fillText(r.toUpperCase().slice(0, 38), W - pad, y + 20);
      }
    });
  }

  function drawLogo(ctx, logoImg, x, y, sz) {
    if (FA && FA.drawOptionalLogo) FA.drawOptionalLogo(ctx, logoImg, x, y, sz || 68);
  }

  // ==================== 33 ORIGINAL 12-LEGENDS COMPOSITIONS WITH TRUE IN-DESIGN MOTION ====================
  const DRAWERS = {

    // 1. PACK_BRAND_KIT_UMKM — Paul Rand × Thinking*Room: Blocks Lock, Prism K Slides, Eye Glances & Blinks, Compass Sweeps!
    PACK_BRAND_KIT_UMKM(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#B84224');
      ctx.fillStyle = '#F4EFE6'; ctx.fillRect(0, 0, W, H);

      const b1 = ap(A, 0.00, 0.48, easeOutBack);
      const b2 = ap(A, 0.12, 0.58, easeOutBack);
      const b3 = ap(A, 0.24, 0.68, easeOutBack);
      const b4 = ap(A, 0.34, 0.78, easeOutBack);

      const drawPopBlock = (x, y, w, h, p, col, innerFn) => {
        if (p <= 0.01) return;
        ctx.save();
        ctx.translate(x + w / 2, y + h / 2); ctx.scale(p, p); ctx.translate(-(x + w / 2), -(y + h / 2));
        ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
        innerFn();
        ctx.restore();
      };

      drawPopBlock(72, 72, 436, 446, b1, '#141413', () => {
        if (hasPhoto(bgImg, cfg)) {
          drawSlotPhoto(ctx, bgImg, cfg, 84, 84, 412, 422, null, opts);
        } else {
          const slide = A ? Math.sin(t * 2.2) * 10 : 0;
          const kIn = ap(A, 0.22, 0.74, easeOutExpo);
          ctx.fillStyle = '#F4EFE6';
          ctx.fillRect(156, 146 + lerp(48, 0, kIn), 78, 298 * kIn);
          ctx.save(); ctx.translate(lerp(54, 0, kIn) + slide, -Math.abs(slide) * 0.4);
          ctx.beginPath(); ctx.moveTo(256, 295); ctx.lineTo(404, 146); ctx.lineTo(436, 146); ctx.lineTo(436, 214); ctx.lineTo(318, 295); ctx.closePath(); ctx.fill();
          ctx.restore();
          ctx.save(); ctx.translate(lerp(54, 0, kIn) - slide * 0.6, Math.abs(slide) * 0.4);
          ctx.fillStyle = '#E3A82B';
          ctx.beginPath(); ctx.moveTo(256, 295); ctx.lineTo(318, 295); ctx.lineTo(436, 376); ctx.lineTo(436, 444); ctx.lineTo(404, 444); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      });

      drawPopBlock(534, 72, 474, 212, b2, acc, () => {
        const sh = A ? Math.sin(t * 1.9) * 12 : 0;
        ctx.fillStyle = '#F4EFE6'; ctx.fillRect(580 + sh * 0.4, 114, 124, 128);
        ctx.fillStyle = '#141413'; ctx.fillRect(674 - sh * 0.4, 114, 124, 128);
        // Living Paul Rand Eye: pupil glances around & periodically blinks!
        const blink = A && (t % 3.4) > 3.18 ? Math.abs(Math.cos(((t % 3.4) - 3.18) / 0.22 * Math.PI)) : 1;
        ctx.save();
        ctx.translate(888, 178); ctx.scale(1, Math.max(0.08, blink));
        ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fillStyle = '#F4EFE6'; ctx.fill();
        const px = A ? Math.sin(t * 1.7) * 24 : 16;
        const py = A ? Math.cos(t * 1.1) * 10 : 0;
        ctx.beginPath(); ctx.arc(px, py, 24, 0, Math.PI * 2); ctx.fillStyle = '#141413'; ctx.fill();
        ctx.restore();
      });

      drawPopBlock(534, 308, 224, 210, b3, '#1B4965', () => {
        const sweep = A ? (-Math.PI / 2 + (Math.PI / 2) * (0.78 + 0.22 * Math.sin(t * 2.1))) : 0;
        ctx.fillStyle = '#F4EFE6';
        ctx.beginPath(); ctx.moveTo(576, 474); ctx.arc(576, 474, 134, -Math.PI / 2, sweep); ctx.closePath(); ctx.fill();
        const oa = A ? (-Math.PI * 0.25 + Math.sin(t * 2.4) * 0.45) : -Math.PI * 0.25;
        ctx.fillStyle = '#E3A82B';
        ctx.beginPath(); ctx.arc(576 + Math.cos(oa) * 152, 474 + Math.sin(oa) * 152, 24, 0, Math.PI * 2); ctx.fill();
      });

      drawPopBlock(784, 308, 224, 210, b4, '#E3A82B', () => {
        ctx.fillStyle = '#141413';
        ctx.beginPath(); ctx.moveTo(824, 348); ctx.lineTo(968, 348); ctx.lineTo(824, 478); ctx.closePath(); ctx.fill();
        const bob = A ? Math.sin(t * 3.1) * 9 : 0;
        ctx.fillStyle = acc;
        ctx.beginPath(); ctx.arc(938 + bob * 0.5, 446 + bob, 30, 0, Math.PI * 2); ctx.fill();
      });

      if (opts && opts.artOnly) return;
      ctx.fillStyle = '#141413'; ctx.fillRect(72, 558, (W - 144) * ap(A, 0.35, 0.85), 6);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const [t1, t2] = splitTitle2(cfg.title, 'Brand Kit', 'UMKM.');
      ctx.fillStyle = '#141413';
      const s1 = fitLine(ctx, t1, 456, 78, 40, HELV, 800);
      kineticReveal(ctx, A, 0.38, 0.82, 36, () => {
        fitLine(ctx, t1, 456, 78, 40, HELV, 800);
        ctx.fillText(t1, 72, 594);
      });
      if (t2) {
        kineticReveal(ctx, A, 0.48, 0.92, 36, () => {
          fitLine(ctx, t2, 456, s1, 40, HELV, 800);
          ctx.fillText(t2, 72, 594 + Math.round(s1 * 1.08));
        });
      }

      const items = parseListItems(cfg.sub, [
        'Monogram & Logo System',
        'Kartu Nama & Kop Surat',
        'Stiker Kemasan & Nota',
        'Panduan Warna CMYK',
      ]).slice(0, 4);
      items.forEach((txt, i) => {
        kineticReveal(ctx, A, 0.50 + i * 0.10, 0.88 + i * 0.10, 22, () => {
          ctx.fillStyle = '#141413';
          const lineTxt = /^\d{2}\s/.test(txt) ? txt : `0${i + 1}  ${txt}`;
          fitLine(ctx, lineTxt, 460, 22, 15, HELV, 700);
          ctx.fillText(lineTxt, 548, 608 + i * 48);
        });
      });
      drawFooterLine(ctx, W, 926, 72, pick(cfg.brand, 'KAZEPLAY IDENTITY ARCHIVE'), pick(cfg.cta, 'PRINT · CANVA · CMYK'), '#141413', '#4E4A42', acc, A);
      drawLogo(ctx, logoImg, W - 92, 92, 64);
      addPaperGrain(ctx, W, H, 14, opts);
    },

    // 2. PACK_CV_ATS_PRO — Vignelli Unigrid: Dark Spine Glides, Crimson Optical Rail Shoots & Scans Live, [01..03] Punch In!
    PACK_CV_ATS_PRO(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#C42525');
      ctx.fillStyle = '#F6F4EE'; ctx.fillRect(0, 0, W, H);
      const sp = ap(A, 0.0, 0.52);
      ctx.fillStyle = '#161922'; ctx.fillRect(lerp(-296, 0, sp), 0, 296, H);
      const railP = ap(A, 0.15, 0.72);
      ctx.fillStyle = acc; ctx.fillRect(296, 0, 10, H * railP);
      if (A) {
        const scanY = ((t * 210) % (H + 140)) - 70;
        ctx.fillStyle = 'rgba(196,37,37,0.12)'; ctx.fillRect(306, scanY, W - 306, 26);
        ctx.fillStyle = acc; ctx.fillRect(306, scanY + 12, W - 306, 2);
      }

      if (hasPhoto(bgImg, cfg)) {
        ctx.fillStyle = '#F6F4EE'; ctx.fillRect(52, 464, 192, 232);
        drawSlotPhoto(ctx, bgImg, cfg, 58, 470, 180, 220, null, opts);
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      kineticReveal(ctx, A, 0.18, 0.62, 28, () => {
        ctx.fillStyle = '#F6F4EE'; ctx.font = `800 50px ${HELV}`;
        ctx.fillText('CV', 52, 68); ctx.fillText('ATS.', 52, 122);
      });
      ctx.fillStyle = acc; ctx.fillRect(52, 198, 72 * ap(A, 0.25, 0.65), 4);
      ['TRUE-TEXT PDF', '100% PARSABLE', 'ID & ENGLISH', 'COVER LETTER', 'A4 PRINT GRID'].forEach((txt, i) => {
        kineticReveal(ctx, A, 0.30 + i * 0.06, 0.66 + i * 0.06, 14, () => {
          ctx.fillStyle = '#B8B4AA'; ctx.font = `600 16px ${HELV}`;
          ctx.fillText(txt, 52, 232 + i * 36);
        });
      });
      ctx.fillStyle = '#F6F4EE'; ctx.fillRect(52, 906, 192 * ap(A, 0.45, 0.85), 2);
      ctx.font = `700 14px ${MONO}`; ctx.fillStyle = '#D4B886'; ctx.fillText(pick(cfg.badge, 'UNIGRID SYSTEM').toUpperCase().slice(0, 20), 52, 926);
      ctx.fillStyle = '#9CA3AF'; ctx.font = `500 13px ${HELV}`; ctx.fillText(pick(cfg.brand, 'HRD & BUMN READY').toUpperCase().slice(0, 22), 52, 950);

      const rx = 356, rw = W - 418;
      const cand = pick(cfg.title, 'Rizky Pratama').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.22, 0.68, 30, () => {
        fitLine(ctx, cand, rw, 62, 34, HELV, 800);
        ctx.fillStyle = '#161922'; ctx.fillText(cand, rx, 66);
      });
      const role = pick(cfg.sub, 'Senior Product & Brand Architect  ·  Jakarta').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.32, 0.74, 18, () => {
        fitLine(ctx, role, rw, 20, 14, HELV, 500);
        ctx.fillStyle = '#57534E'; ctx.fillText(role, rx, 144);
      });
      ctx.fillStyle = '#161922'; ctx.fillRect(rx, 194, rw * ap(A, 0.30, 0.78), 4);

      const drawSec = (y, num, heading, lines, delay) => {
        const bp = ap(A, delay, delay + 0.34, easeOutBack);
        if (bp > 0.01) {
          ctx.save(); ctx.translate(rx + 21, y + 16); ctx.scale(bp, bp); ctx.translate(-(rx + 21), -(y + 16));
          ctx.fillStyle = '#161922'; ctx.fillRect(rx, y, 42, 32);
          ctx.fillStyle = '#F6F4EE'; ctx.font = `700 15px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText(num, rx + 21, y + 8);
          ctx.restore();
        }
        kineticReveal(ctx, A, delay + 0.08, delay + 0.48, 18, () => {
          ctx.textAlign = 'left'; ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`; ctx.fillText(heading, rx + 58, y + 6);
          lines.forEach(([bold, sub], i) => {
            const ly = y + 50 + i * 74;
            ctx.font = `700 21px ${HELV}`; ctx.fillStyle = '#161922'; ctx.fillText(bold, rx, ly);
            ctx.font = `400 17px ${HELV}`; ctx.fillStyle = '#4A4741'; ctx.fillText(sub, rx, ly + 30);
          });
        });
      };

      drawSec(230, '01', 'EXPERIENCE', [
        ['Lead Design Systems — Nusantara Digital (2024–Now)', 'Menaikkan konversi checkout +38% YoY di 1,2 juta pengguna aktif.'],
        ['UI/UX Designer — FinPay Indonesia (2022–2024)', 'Merancang sistem QR merchant untuk 85.000+ pelaku UMKM nasional.'],
      ], 0.36);
      ctx.fillStyle = '#CFCBC2'; ctx.fillRect(rx, 456, rw * ap(A, 0.50, 0.90), 1.5);
      drawSec(486, '02', 'EDUCATION & HONORS', [
        ['S1 Ilmu Komputer — Universitas Indonesia', 'Cum Laude (IPK 3.87 / 4.00) · Fokus Interaksi Manusia & Komputer.'],
      ], 0.54);
      ctx.fillStyle = '#CFCBC2'; ctx.fillRect(rx, 636, rw * ap(A, 0.65, 1.00), 1.5);
      drawSec(666, '03', 'CORE DISCIPLINES', [
        ['Design Systems · Product Strategy · SQL · Figma', 'Bebas grafik jebakan ATS — 100% teks terbaca oleh mesin HRD.'],
      ], 0.70);

      ctx.fillStyle = '#161922'; ctx.fillRect(rx, 906, rw * ap(A, 0.72, 1.08), 2);
      ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      ctx.fillStyle = '#161922'; ctx.font = `700 15px ${HELV}`; ctx.fillText('EXECUTIVE CV ATS + SURAT LAMARAN', rx, 926);
      ctx.textAlign = 'right'; ctx.fillStyle = acc; ctx.font = `800 15px ${HELV}`; ctx.fillText(pick(cfg.cta, 'EDIT BROWSER & CANVA').toUpperCase().slice(0, 28), W - 62, 926);
      drawLogo(ctx, logoImg, W - 76, 68, 56);
      addPaperGrain(ctx, W, H, 13, opts);
    },

    // 3. PACK_PROPOSAL_SPONSOR — 3 Monolith ROI Pillars Physically Grow Upward With Live Counting KPIs!
    PACK_PROPOSAL_SPONSOR(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#1D4ED8');
      ctx.fillStyle = '#F4F1EA'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#121419'; ctx.fillRect(0, 0, W, 486 * ap(A, 0.0, 0.52));

      const cols = [
        [72, 272, 210, '#121419', '01  AUDIENS', '120K+', (p) => `${Math.round(120 * p)}K+`],
        [374, 272, 316, acc,      '02  EXPOSURE', '3.4×', (p) => `${(3.4 * p).toFixed(1)}×`],
        [676, 332, 384, '#D97706', '03  SPONSOR ROI', '+284%', (p) => `+${Math.round(284 * p)}%`],
      ];
      cols.forEach(([x, w, h, c, lbl, val, fmtFn], i) => {
        const gp = ap(A, 0.25 + i * 0.16, 0.95 + i * 0.16, easeOutCubic);
        const breath = A ? Math.sin(t * 2.1 + i * 1.1) * 14 : 0;
        const curH = Math.max(12, h * gp + breath * (gp > 0.9 ? 1 : 0));
        ctx.fillStyle = c; ctx.fillRect(x, 910 - curH, w, curH);
        if (opts && opts.artOnly) return;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(244,241,234,0.78)'; ctx.font = `700 14px ${MONO}`; ctx.fillText(lbl, x + 26, 910 - curH + 26);
        ctx.fillStyle = '#FAF8F3'; ctx.font = `800 58px ${HELV}`; ctx.fillText(A ? fmtFn(gp) : val, x + 26, 910 - curH + 58);
      });

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      kineticReveal(ctx, A, 0.12, 0.52, 18, () => {
        ctx.fillStyle = '#D97706'; ctx.font = `700 16px ${MONO}`;
        ctx.fillText(pick(cfg.badge, 'EXECUTIVE SPONSORSHIP & PITCH DECK · 16:9 WIDESCREEN').toUpperCase().slice(0, 56), 72, 64);
      });

      const [t1, t2] = splitTitle2(cfg.title, 'Proposal', 'Sponsor.');
      ctx.fillStyle = '#F4F1EA';
      const ts = fitLine(ctx, t1, 610, 84, 42, HELV, 800);
      kineticReveal(ctx, A, 0.20, 0.65, 36, () => {
        fitLine(ctx, t1, 610, 84, 42, HELV, 800); ctx.fillText(t1, 72, 118);
      });
      if (t2) {
        kineticReveal(ctx, A, 0.30, 0.75, 36, () => {
          fitLine(ctx, t2, 610, ts, 42, HELV, 800); ctx.fillText(t2, 72, 118 + Math.round(ts * 1.05));
        });
      }
      kineticReveal(ctx, A, 0.42, 0.85, 20, () => {
        ctx.fillStyle = '#B0AEA6'; ctx.font = `400 22px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Struktur presentasi investor, event & penawaran B2B — lengkap RAB, skema paket & proyeksi dampak.'), 600, 2).forEach((ln, i) => ctx.fillText(ln, 72, 326 + i * 34));
      });

      ctx.fillStyle = 'rgba(244,241,234,0.22)'; ctx.fillRect(720, 126, 288 * ap(A, 0.35, 0.78), 2);
      ['8 Slide Master 16:9', 'Skema Silver · Gold · Platinum', 'Tabel RAB & Timeline', 'PowerPoint & Canva Editable'].forEach((txt, i) => {
        kineticReveal(ctx, A, 0.40 + i * 0.08, 0.78 + i * 0.08, 16, () => {
          ctx.fillStyle = '#F4F1EA'; ctx.font = `700 17px ${HELV}`; ctx.fillText(txt, 720, 148 + i * 40);
        });
      });

      drawFooterLine(ctx, W, 944, 72, pick(cfg.brand, 'KAZEPLAY EDITORIAL DECK'), pick(cfg.cta, 'PPTX 16:9 · PDF · CANVA'), '#121419', '#121419', acc, A);
      drawLogo(ctx, logoImg, W - 84, 58, 60);
      addPaperGrain(ctx, W, H, 14, opts);
    },

    // 4. PACK_SHOPEE_TIKTOK_FRAME — Diagonal Bands Slam In Opposite Directions + Podium Pops & Pulses + Kinetic Flash Type!
    PACK_SHOPEE_TIKTOK_FRAME(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#DF3C1F');
      ctx.fillStyle = '#F2BD1F'; ctx.fillRect(0, 0, W, H);

      const d1 = ap(A, 0.0, 0.44);
      const d2 = ap(A, 0.08, 0.52);
      const wave = A ? Math.sin(t * 3.14) * 14 : 0;

      ctx.save(); ctx.translate(lerp(-W, 0, d1), wave * 0.35);
      ctx.fillStyle = '#111111';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 336); ctx.lineTo(0, 444); ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.save(); ctx.translate(lerp(W, 0, d2), -wave * 0.45);
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(0, 444); ctx.lineTo(W, 336); ctx.lineTo(W, 714); ctx.lineTo(0, 822); ctx.closePath(); ctx.fill();
      ctx.restore();

      const px = 546, py = 46, pw = 472, ph = 520;
      const podP = ap(A, 0.22, 0.72, easeOutBack);
      const podFloat = A ? Math.sin(t * 2.5) * 7 : 0;
      ctx.save();
      ctx.translate(px + pw / 2, py + ph / 2 + podFloat); ctx.scale(podP, podP); ctx.translate(-(px + pw / 2), -(py + ph / 2));
      ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(px + 12, py + 12, pw, ph);
      ctx.fillStyle = '#F7F4EC'; ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = '#111111'; ctx.lineWidth = 4; ctx.strokeRect(px, py, pw, ph);

      if (hasPhoto(bgImg, cfg)) {
        const pMode = cfg.photoMode === 'backdrop' ? 'cover' : (cfg.photoMode === 'contain' ? 'contain' : 'cover');
        drawSlotPhoto(ctx, bgImg, cfg, px + 8, py + 8, pw - 16, ph - 16, pMode, opts);
      } else {
        ctx.fillStyle = '#111111'; ctx.fillRect(px + 66, py + 368, pw - 132, 56);
        ctx.fillStyle = acc; ctx.fillRect(px + 110, py + 282, pw - 220, 86);
        const orbR = 74 * (A ? (1 + Math.sin(t * 4.2) * 0.05) : 1);
        ctx.beginPath(); ctx.arc(px + pw / 2, py + 202, orbR, 0, Math.PI * 2); ctx.fillStyle = '#111111'; ctx.fill();
        ctx.beginPath(); ctx.arc(px + pw / 2 + (A ? Math.cos(t * 3.1) * 14 : 0), py + 202 + (A ? Math.sin(t * 3.1) * 10 : 0), 29, 0, Math.PI * 2); ctx.fillStyle = '#F2BD1F'; ctx.fill();
        ctx.strokeStyle = acc; ctx.lineWidth = 4;
        [[px + 22, py + 22, 1, 1], [px + pw - 22, py + 22, -1, 1], [px + 22, py + ph - 22, 1, -1], [px + pw - 22, py + ph - 22, -1, -1]].forEach(([bx, by, dx, dy]) => {
          ctx.beginPath(); ctx.moveTo(bx + dx * 28, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + dy * 28); ctx.stroke();
        });
        ctx.fillStyle = '#4A4741'; ctx.font = `700 13.5px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('AREA FOTO PRODUK KAMU (UPLOAD DI STUDIO)', px + pw / 2, py + ph - 50);
      }
      ctx.restore();

      if (opts && opts.artOnly) return;
      const [l1, l2] = splitTitle2(cfg.title, 'FLASH', '50%OFF');
      const pulse = A ? (1 + Math.pow(Math.abs(Math.sin(t * 3.14)), 4) * 0.055) : 1;
      ctx.save();
      ctx.translate(44, 52); ctx.rotate(-0.082);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const p1 = ap(A, 0.25, 0.65, easeOutBack);
      ctx.save(); ctx.translate(0, 14); ctx.scale(p1 * pulse, p1 * pulse);
      ctx.fillStyle = '#F2BD1F'; fitLine(ctx, l1.toUpperCase(), 414, 186, 68, ANTON, 400); ctx.fillText(l1.toUpperCase(), 0, 0);
      ctx.restore();
      if (l2) {
        const p2 = ap(A, 0.38, 0.78, easeOutBack);
        ctx.save(); ctx.translate(4, 336); ctx.scale(p2 * pulse, p2 * pulse);
        ctx.fillStyle = '#F7F4EC'; fitLine(ctx, l2.toUpperCase(), 414, 178, 66, ANTON, 400); ctx.fillText(l2.toUpperCase(), 0, 0);
        ctx.restore();
      }
      ctx.restore();

      const stripTxt = pick(cfg.badge, 'GRATIS ONGKIR  ·  ORI  ·  COD').toUpperCase();
      const sp = ap(A, 0.45, 0.82);
      if (stripTxt) {
        ctx.fillStyle = '#111111'; ctx.fillRect(546, 592, 472 * sp, 62);
        if (sp > 0.3) {
          ctx.fillStyle = '#F2BD1F'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          fitLine(ctx, stripTxt, 440, 26, 14, ANTON, 400); ctx.fillText(stripTxt, 546 + 236, 624);
        }
      }

      const subTxt = pick(cfg.sub, 'SHOPEE & TIKTOK').replace(/\n/g, ' ').toUpperCase();
      kineticReveal(ctx, A, 0.52, 0.92, 36, () => {
        ctx.save(); ctx.translate(58, 792); ctx.rotate(-0.036);
        ctx.fillStyle = '#111111'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        fitLine(ctx, subTxt, 950, 122, 46, ANTON, 400); ctx.fillText(subTxt, 0, 0);
        ctx.restore();
      });

      ctx.fillStyle = '#111111'; ctx.fillRect(0, 966, W, 114);
      ctx.fillStyle = '#F2BD1F'; ctx.font = `800 22px ${HELV}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(pick(cfg.brand, 'COMMERCE FRAME — TYPE AS ARCHITECTURE').toUpperCase().slice(0, 38), 58, 1023);
      ctx.textAlign = 'right'; ctx.fillStyle = '#F7F4EC'; ctx.font = `700 20px ${HELV}`;
      ctx.fillText(pick(cfg.cta, '1:1 · VOUCHER · CANVA').toUpperCase().slice(0, 26), W - 58, 1023);
      drawLogo(ctx, logoImg, 470, 52, 64);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 5. PACK_PENSI_PEMUDA — Saul Bass Acoustic Speaker Pumps, 4 Equalizer Bars Dance Live @ 120 BPM & Cut Letters Jump!
    PACK_PENSI_PEMUDA(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#CC331E');
      ctx.fillStyle = acc; ctx.fillRect(0, 0, W, H);
      const bass = A ? Math.pow(Math.abs(Math.sin(t * Math.PI * 2)), 3) : 0;

      ctx.save(); ctx.translate(lerp(-540, 0, ap(A, 0, 0.45)), 0);
      ctx.fillStyle = '#131211';
      ctx.beginPath(); ctx.moveTo(64, 72); ctx.lineTo(548, 56); ctx.lineTo(516, 424); ctx.lineTo(84, 444); ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.save(); ctx.translate(lerp(540, 0, ap(A, 0.08, 0.54)), 0);
      ctx.fillStyle = '#F3ECE0';
      ctx.beginPath(); ctx.moveTo(576, 98); ctx.lineTo(1014, 78); ctx.lineTo(988, 588); ctx.lineTo(552, 562); ctx.closePath(); ctx.fill();

      if (hasPhoto(bgImg, cfg)) {
        if (!opts || !opts.artOnly) {
          ctx.save();
          ctx.beginPath(); ctx.moveTo(590, 114); ctx.lineTo(998, 96); ctx.lineTo(974, 570); ctx.lineTo(568, 546); ctx.closePath(); ctx.clip();
          if (FA && FA.drawCoverPhoto) FA.drawCoverPhoto(ctx, bgImg, 556, 86, 456, 496);
          ctx.restore();
        }
      } else {
        // Bass-pumping Acoustic Speaker Horn + 4 Live Dancing Sound-Wave Bars!
        ctx.save();
        ctx.translate(690, 330); ctx.scale(1 + bass * 0.09, 1 + bass * 0.06); ctx.translate(-690, -330);
        ctx.fillStyle = '#131211';
        ctx.beginPath(); ctx.moveTo(616, 304); ctx.lineTo(758, 198); ctx.lineTo(768, 462); ctx.lineTo(614, 376); ctx.closePath(); ctx.fill();
        ctx.restore();
        [[796, 224, 24, 212], [842, 184, 24, 294], [888, 242, 24, 178], [934, 278, 22, 108]].forEach(([x, y, w, h], i) => {
          const mul = A ? (0.45 + 0.72 * Math.abs(Math.sin(t * 6.8 + i * 1.15))) : 1;
          const nh = h * mul;
          const ny = y + (h - nh) / 2;
          ctx.fillStyle = i === 1 ? acc : '#131211';
          ctx.fillRect(x, ny, w, nh);
        });
      }
      ctx.restore();

      const yTilt = A ? Math.sin(t * 2.8) * 0.025 : 0;
      ctx.save(); ctx.translate(290, 248); ctx.rotate(yTilt); ctx.scale(ap(A, 0.16, 0.58, easeOutBack), ap(A, 0.16, 0.58, easeOutBack)); ctx.translate(-290, -248);
      ctx.fillStyle = '#F0B418';
      ctx.beginPath(); ctx.moveTo(116, 152); ctx.lineTo(486, 186); ctx.lineTo(462, 344); ctx.lineTo(96, 308); ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.save(); ctx.translate(0, lerp(160, 0, ap(A, 0.22, 0.64)));
      ctx.fillStyle = '#131211';
      ctx.beginPath(); ctx.moveTo(86, 476); ctx.lineTo(514, 456); ctx.lineTo(494, 622); ctx.lineTo(104, 648); ctx.closePath(); ctx.fill();
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      kineticReveal(ctx, A, 0.28, 0.68, 16, () => {
        ctx.fillStyle = '#131211'; ctx.font = `800 20px ${HELV}`;
        wrapClean(ctx, pick(cfg.badge, 'YOUTH MUSIC & ART FESTIVAL 2027').toUpperCase(), 320, 2).forEach((ln, i) => ctx.fillText(ln, 138, 198 + i * 28));
        ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`;
        ctx.fillText(pick(cfg.cta, 'PRESALE RP 35K · OPEN GATE').toUpperCase().slice(0, 28), 138, 272);
      });

      kineticReveal(ctx, A, 0.34, 0.74, 18, () => {
        ctx.fillStyle = '#F3ECE0'; ctx.font = `700 18px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'GUEST STAR · STAGE PASS · TICKET').toUpperCase(), 370, 2).forEach((ln, i) => ctx.fillText(ln, 122, 514 + i * 28));
      });

      const [t1, t2] = splitTitle2(cfg.title, 'PENSI', 'AKBAR 27');
      drawCutText(ctx, t1, 92, 668, 880, 174, '#131211', null, null, A, 0.30);
      if (t2) drawCutText(ctx, t2, 92, 836, 880, 140, '#F3ECE0', null, null, A, 0.50);
      ctx.textAlign = 'right'; ctx.fillStyle = '#131211'; ctx.font = `800 18px ${HELV}`;
      ctx.fillText(pick(cfg.brand, 'LINEUP · TICKET · SPONSOR PPTX').toUpperCase().slice(0, 34), W - 68, 1008);
      drawLogo(ctx, logoImg, W - 84, 84, 60);
      addPaperGrain(ctx, W, H, 18, opts);
    },

    // 6. PACK_BUDGET_PLANNER — Dieter Rams 50/30/20 Proportional Bar Fills Live + 30-Day Consistency Squares Light Up!
    PACK_BUDGET_PLANNER(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#D9480F');
      ctx.fillStyle = '#EBE7DF'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#C2BDB2'; ctx.lineWidth = 2; ctx.strokeRect(56, 56, W - 112, H - 112);

      const ledPulse = A ? (0.65 + 0.35 * Math.sin(t * 4.5)) : 1;
      ctx.save(); ctx.globalAlpha = ledPulse;
      ctx.fillStyle = acc; ctx.fillRect(W - 122, 92, 24, 24);
      ctx.restore();
      ctx.fillStyle = '#C2BDB2'; ctx.fillRect(96, 144, (W - 192) * ap(A, 0.05, 0.50), 1.5);

      const bx = 96, by = 326, bw = W - 192, bh = 88;
      const p50 = ap(A, 0.14, 0.64, easeOutCubic);
      const p30 = ap(A, 0.38, 0.84, easeOutCubic);
      const p20 = ap(A, 0.60, 1.02, easeOutCubic);
      ctx.fillStyle = '#191918'; ctx.fillRect(bx, by, bw * 0.50 * p50, bh);
      ctx.fillStyle = '#7A766E'; ctx.fillRect(bx + bw * 0.50 + 4, by, (bw * 0.30 - 4) * p30, bh);
      ctx.fillStyle = acc;       ctx.fillRect(bx + bw * 0.80 + 4, by, (bw * 0.20 - 4) * p20, bh);

      const tickMax = A ? Math.floor(20 * ap(A, 0.15, 0.90)) : 20;
      for (let i = 0; i <= tickMax; i++) {
        const tx = bx + (bw / 20) * i;
        const maj = i % 5 === 0;
        ctx.fillStyle = maj ? '#191918' : '#8C8880';
        ctx.fillRect(tx, by + bh + 10, maj ? 2.5 : 1.2, maj ? 22 : 12);
      }

      const activeDay = A ? Math.min(22, Math.floor(clamp((t - 0.35) * 14, 0, 22))) : 22;
      const loopHighlight = A && t > 2.2 ? (18 + (Math.floor(t * 2.5) % 6)) : activeDay;
      for (let i = 0; i < 30; i++) {
        const col = i % 15, row = Math.floor(i / 15);
        const sx = 96 + col * 60, sy = 674 + row * 50;
        const curDay = A ? loopHighlight : 22;
        ctx.fillStyle = i < curDay ? '#191918' : (i === curDay ? acc : '#D6D2C9');
        ctx.fillRect(sx, sy, 40, 34);
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#191918'; ctx.font = `700 20px ${HELV}`;
      ctx.fillText(pick(cfg.badge, 'kazeplay  /  financial ledger').toLowerCase().slice(0, 44), 96, 94);
      kineticReveal(ctx, A, 0.10, 0.55, 24, () => {
        ctx.font = `800 68px ${HELV}`; ctx.fillText('50 · 30 · 20', 96, 184);
      });
      ctx.fillStyle = '#57534E'; ctx.font = `500 21px ${HELV}`;
      ctx.fillText(pick(cfg.brand, 'Proportional Cashflow Architecture & Habit Ledger').slice(0, 58), 96, 266);

      const vals = String(cfg.sub || '').split('|').map((x) => x.trim()).filter(Boolean);
      const v1 = vals[0] || 'Rp 4.250.000', v2 = vals[1] || 'Rp 2.550.000', v3 = vals[2] || 'Rp 1.700.000';
      [['50%  KEBUTUHAN', v1, 96, '#191918'], ['30%  GAYA HIDUP', v2, 488, '#57534E'], ['20%  TABUNGAN', v3, 780, acc]].forEach(([k, v, x, c], i) => {
        kineticReveal(ctx, A, 0.30 + i * 0.12, 0.72 + i * 0.12, 16, () => {
          ctx.fillStyle = c; ctx.font = `800 15px ${HELV}`; ctx.fillText(k, x, 470);
          ctx.fillStyle = '#191918'; fitLine(ctx, v, 210, 28, 18, HELV, 700); ctx.fillText(v, x, 498);
        });
      });

      ctx.fillStyle = '#C2BDB2'; ctx.fillRect(96, 586, W - 192, 1.5);
      ctx.fillStyle = '#191918'; ctx.font = `700 15px ${HELV}`; ctx.fillText('30-DAY CONSISTENCY LEDGER', 96, 616);

      ctx.fillStyle = '#191918'; ctx.fillRect(96, 816, (W - 192) * ap(A, 0.50, 0.92), 3);
      const title = pick(cfg.title, 'Budget Planner.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.55, 0.95, 22, () => {
        ctx.fillStyle = '#191918'; fitLine(ctx, title, 610, 56, 34, HELV, 800); ctx.fillText(title, 96, 846);
      });
      ctx.fillStyle = '#57534E'; ctx.font = `500 19px ${HELV}`; ctx.fillText('Kejelasan finansial tanpa hiasan berlebih — Printable A4 & Excel CSV', 96, 922);
      ctx.textAlign = 'right'; ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`; ctx.fillText(pick(cfg.cta, 'PDF A4 · CSV FORMULA').toUpperCase().slice(0, 24), W - 96, 868);
      drawLogo(ctx, logoImg, W - 160, 84, 52);
      addPaperGrain(ctx, W, H, 13, opts);
    },

    // 7. PACK_NYEPI_GALUNGAN — Candi Bentar Gate Parts Open Revealing Rotating 16-Ray Surya Majapahit & Blooming Kamboja!
    PACK_NYEPI_GALUNGAN(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#C8553D');
      ctx.fillStyle = '#14213D'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(96, 880); ctx.lineTo(96, 440); ctx.arc(540, 440, 444, Math.PI, 0, false); ctx.lineTo(984, 880); ctx.closePath(); ctx.fill();

      const cx = 540, cy = 430;
      const suryaRot = A ? t * 0.32 : 0;
      const rayGrow = ap(A, 0.15, 0.85, easeOutCubic);
      for (let i = 0; i < 16; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * Math.PI * 2) / 16 + suryaRot);
        ctx.scale(rayGrow, rayGrow);
        ctx.fillStyle = i % 2 === 0 ? '#EAB308' : '#F4E8D1';
        ctx.beginPath(); ctx.moveTo(0, -142); ctx.quadraticCurveTo(28, -225, 0, i % 2 === 0 ? -340 : -278); ctx.quadraticCurveTo(-28, -225, 0, -142); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // Candi Bentar Split Gate Parts Open From Center!
      const gateShift = A ? lerp(-110, 0, ap(A, 0.0, 0.72, easeOutExpo)) + Math.sin(t * 1.1) * 6 : 0;
      ctx.fillStyle = '#14213D';
      [-1, 1].forEach((dir) => {
        ctx.save(); ctx.translate(dir * gateShift, 0);
        ctx.beginPath();
        ctx.moveTo(cx + dir * 24, 880); ctx.lineTo(cx + dir * 24, 496); ctx.lineTo(cx + dir * 118, 496); ctx.lineTo(cx + dir * 118, 542);
        ctx.lineTo(cx + dir * 176, 542); ctx.lineTo(cx + dir * 176, 594); ctx.lineTo(cx + dir * 238, 594); ctx.lineTo(cx + dir * 238, 656);
        ctx.lineTo(cx + dir * 306, 656); ctx.lineTo(cx + dir * 306, 732); ctx.lineTo(cx + dir * 368, 732); ctx.lineTo(cx + dir * 368, 880);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      ctx.beginPath(); ctx.arc(cx, cy, 122, 0, Math.PI * 2); ctx.fillStyle = '#14213D'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.strokeStyle = '#EAB308'; ctx.lineWidth = 3; ctx.stroke();
      const kBloom = ap(A, 0.25, 0.88, easeOutBack) * (A ? (1 + Math.sin(t * 1.8) * 0.04) : 1);
      for (let i = 0; i < 5; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * Math.PI * 2) / 5 - Math.PI / 2 - suryaRot * 0.6);
        ctx.scale(kBloom, kBloom);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(38, -24, 44, -78, 0, -90); ctx.bezierCurveTo(-44, -78, -38, -24, 0, 0); ctx.fillStyle = '#FAF3E3'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(18, -14, 18, -42, 0, -48); ctx.bezierCurveTo(-18, -42, -18, -14, 0, 0); ctx.fillStyle = '#EAB308'; ctx.fill();
        ctx.restore();
      }
      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#EAB308'; ctx.font = `700 18px ${GROT}`; ctx.fillText(pick(cfg.badge, 'RAHAJENG RAHINA NYEPI 1949 SAKA  ·  GALUNGAN').toUpperCase().slice(0, 56), W / 2, 46);
      ctx.fillStyle = '#F4E8D1'; ctx.fillRect(96, 880, W - 192, 136);
      kineticReveal(ctx, A, 0.42, 0.88, 20, () => {
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#14213D';
        const title = pick(cfg.title, 'Harmoni Dalam Hening.').replace(/\n/g, ' ');
        fitLine(ctx, title, 560, 58, 32, SERIF, 400, 'italic'); ctx.fillText(title, 128, 948);
        ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillStyle = acc; ctx.font = `800 16px ${HELV}`;
        ctx.fillText(pick(cfg.brand, 'NUSANTARA PRINT').toUpperCase().slice(0, 22), W - 128, 920);
        ctx.fillStyle = '#14213D'; ctx.font = `600 15px ${HELV}`; ctx.fillText(pick(cfg.cta, 'FEED · STORY · A4').toUpperCase().slice(0, 24), W - 128, 952);
      });
      drawLogo(ctx, logoImg, W - 84, 52, 58);
      addPaperGrain(ctx, W, H, 17, opts);
    },

    // 8. PACK_RAMADHAN_2027 — 3 Nested Mihrab Arches Bloom, Golden Dawn Light Sweeps & Hanging Crescent Sways!
    PACK_RAMADHAN_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#D69F4C');
      ctx.fillStyle = '#0D2B22'; ctx.fillRect(0, 0, W, H);
      [[156, 128, 768, 680, '#143D30', 0.0], [238, 206, 604, 602, '#1C4E3E', 0.14], [324, 286, 432, 522, '#F4EFE4', 0.28]].forEach(([x, y, w, h, c, d]) => {
        const p = ap(A, d, d + 0.56, easeOutCubic);
        ctx.save(); ctx.translate(540, 808); ctx.scale(p, p); ctx.translate(-540, -808);
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      ctx.save();
      ctx.beginPath(); ctx.moveTo(324, 808); ctx.lineTo(324, 502); ctx.arc(540, 502, 216, Math.PI, 0); ctx.lineTo(756, 808); ctx.closePath(); ctx.clip();
      if (hasPhoto(bgImg, cfg)) {
        drawSlotPhoto(ctx, bgImg, cfg, 324, 286, 432, 522, 'cover', opts);
      } else {
        const beamShift = A ? Math.sin(t * 1.45) * 44 : 0;
        ctx.fillStyle = acc;
        ctx.beginPath(); ctx.moveTo(324, 410 + beamShift); ctx.lineTo(756, 560 - beamShift * 0.6); ctx.lineTo(756, 808); ctx.lineTo(324, 808); ctx.closePath(); ctx.fill();
        const sway = A ? Math.sin(t * 1.8) * 0.10 : 0;
        ctx.save(); ctx.translate(540, 286); ctx.rotate(sway); ctx.translate(-540, -286);
        ctx.fillStyle = '#0D2B22'; ctx.fillRect(538, 286, 4, 152);
        ctx.beginPath(); ctx.arc(540, 488, 66, 0, Math.PI * 2); ctx.fillStyle = '#0D2B22'; ctx.fill();
        ctx.beginPath(); ctx.arc(568, 474, 56, 0, Math.PI * 2); ctx.fillStyle = '#F4EFE4'; ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${GROT}`; ctx.fillText(pick(cfg.badge, 'RAMADHAN KAREEM  ·  1448 HIJRIAH').toUpperCase().slice(0, 52), W / 2, 56);
      const title = pick(cfg.title, 'Marhaban Ya Ramadhan.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.42, 0.88, 28, () => {
        fitLine(ctx, title, 920, 88, 44, SERIF, 400, 'italic');
        ctx.fillStyle = '#F4EFE4'; ctx.fillText(title, W / 2, 834);
        ctx.fillStyle = acc; ctx.font = `700 17px ${HELV}`; ctx.fillText(pick(cfg.sub, 'HAMPERS CATALOG · IMSAKIYAH A4 · BUKBER · CANVA PPTX').toUpperCase().slice(0, 62), W / 2, 954);
      });
      drawLogo(ctx, logoImg, W - 84, 56, 60);
      addPaperGrain(ctx, W, H, 16, opts);
    },

    // 9. PACK_LEBARAN_2027 — 3×3 Ketupat Tiles Weave In Wave Order + Swaying Janur Tails!
    PACK_LEBARAN_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#0E4D3B');
      ctx.fillStyle = '#F5F0E5'; ctx.fillRect(0, 0, W, H);
      const kTilt = A ? Math.sin(t * 1.4) * 0.045 : 0;
      ctx.save(); ctx.translate(540, 404); ctx.rotate(Math.PI / 4 + kTilt);
      const sz = 410;
      const fp = ap(A, 0.0, 0.50, easeOutBack);
      ctx.scale(fp, fp);
      ctx.fillStyle = acc; ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
      const cell = sz / 3;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const x = -sz / 2 + c * cell + 8, y = -sz / 2 + r * cell + 8, s = cell - 16;
          const wave = ap(A, 0.14 + (r + c) * 0.07, 0.52 + (r + c) * 0.07, easeOutBack);
          const breathe = A ? (0.94 + 0.06 * Math.sin(t * 2.6 + (r + c) * 0.8)) : 1;
          ctx.save(); ctx.translate(x + s / 2, y + s / 2); ctx.scale(wave * breathe, wave * breathe); ctx.translate(-(x + s / 2), -(y + s / 2));
          ctx.fillStyle = (r + c) % 2 === 0 ? '#C9933B' : '#7EA68C';
          ctx.fillRect(x, y, s, s);
          if (r === 1 && c === 1) { ctx.fillStyle = '#F5F0E5'; ctx.fillRect(x + 18, y + 18, s - 36, s - 36); }
          ctx.restore();
        }
      }
      ctx.restore();
      const tailP = ap(A, 0.48, 0.90);
      const tailSway = A ? Math.sin(t * 2.2) * 5 : 0;
      ctx.fillStyle = acc; ctx.fillRect(516 + tailSway, 672, 18, 86 * tailP);
      ctx.fillStyle = '#C9933B'; ctx.fillRect(546 - tailSway, 672, 18, 86 * tailP);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`; ctx.fillText(pick(cfg.badge, 'SYAWAL 1448H  ·  TAQABBALALLAHU MINNA WA MINKUM').toUpperCase().slice(0, 56), W / 2, 54);
      const title = pick(cfg.title, 'Eid Mubarak 1448H.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.45, 0.90, 26, () => {
        fitLine(ctx, title, 920, 94, 46, SERIF, 400, 'italic');
        ctx.fillStyle = '#122920'; ctx.fillText(title, W / 2, 774);
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.sub, 'KARTU UCAPAN · PARCEL KUE KERING · HANGTAG'), pick(cfg.cta, 'EDITABLE · CANVA PPTX'), '#122920', '#4A5550', '#C9933B', A);
      drawLogo(ctx, logoImg, W - 84, 56, 60);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 10. PACK_IMLEK_2027 — Moon Gate Iris Blooms, Silk Lantern Swings Gently & Hanko 2578 Stamps Down!
    PACK_IMLEK_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#EAB748');
      ctx.fillStyle = '#8F1616'; ctx.fillRect(0, 0, W, H);
      const gateR = 326 * ap(A, 0.0, 0.56, easeOutBack);
      ctx.beginPath(); ctx.arc(540, 424, gateR, 0, Math.PI * 2); ctx.fillStyle = '#F6EFE2'; ctx.fill();
      if (hasPhoto(bgImg, cfg)) {
        if (!opts || !opts.artOnly) {
          ctx.save(); ctx.beginPath(); ctx.arc(540, 424, 314 * clamp(gateR / 326, 0.01, 1), 0, Math.PI * 2); ctx.clip();
          if (FA && FA.drawCoverPhoto) FA.drawCoverPhoto(ctx, bgImg, 226, 110, 628, 628);
          ctx.restore();
        }
      } else {
        const sway = A ? Math.sin(t * 1.9) * 0.085 : 0;
        ctx.save(); ctx.translate(540, 98); ctx.rotate(sway); ctx.translate(-540, -98);
        ctx.fillStyle = '#141010'; ctx.fillRect(536, 98, 8, 92);
        ctx.fillStyle = acc; ctx.fillRect(458, 190, 164, 24); ctx.fillRect(458, 566, 164, 24);
        ctx.beginPath(); ctx.ellipse(540, 390, 208, 176, 0, 0, Math.PI * 2); ctx.fillStyle = '#8F1616'; ctx.fill();
        ctx.strokeStyle = acc; ctx.lineWidth = 5;
        const ribBreath = A ? Math.sin(t * 2.5) * 14 : 0;
        [148 + ribBreath, 86 + ribBreath * 0.6].forEach((rx) => { ctx.beginPath(); ctx.ellipse(540, 390, Math.max(20, rx), 174, 0, 0, Math.PI * 2); ctx.stroke(); });
        ctx.fillStyle = acc; ctx.fillRect(537, 214, 6, 352);
        [-28, 0, 28].forEach((dx, idx) => {
          const ts = A ? Math.sin(t * 2.8 + idx) * 6 : 0;
          ctx.fillStyle = acc; ctx.fillRect(537 + dx + ts, 590, 6, 98);
        });
        ctx.restore();
      }
      // Hanko 2578 Stamp Impact!
      const hankoP = ap(A, 0.34, 0.72, easeOutBack);
      ctx.save(); ctx.translate(943, 131); ctx.scale(lerp(1.5, 1, clamp(hankoP, 0, 1)), lerp(1.5, 1, clamp(hankoP, 0, 1))); ctx.globalAlpha = clamp(hankoP * 1.4, 0, 1); ctx.translate(-943, -131);
      ctx.fillStyle = '#141010'; ctx.fillRect(884, 72, 118, 118);
      ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.strokeRect(896, 84, 94, 94);
      ctx.fillStyle = acc; ctx.font = `800 34px ${HELV}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('25', 943, 116); ctx.fillText('78', 943, 152);
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 18px ${HELV}`; ctx.fillText(pick(cfg.badge, 'GONG XI FA CAI  ·  IMPERIAL LUNAR 2578').toUpperCase().slice(0, 48), 72, 72);
      const title = pick(cfg.title, 'Hongbao Edition.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.45, 0.90, 26, () => {
        fitLine(ctx, title, 920, 104, 48, SERIF, 400, 'italic');
        ctx.fillStyle = '#F6EFE2'; ctx.textAlign = 'center'; ctx.fillText(title, W / 2, 774);
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.sub, 'HAMPERS KUE KERANJANG · ANGPAO · RESTORAN'), pick(cfg.cta, 'GOLD FOIL · CANVA PPTX'), acc, '#F6EFE2', acc, A);
      drawLogo(ctx, logoImg, 72, 120, 58);
      addPaperGrain(ctx, W, H, 17, opts);
    },

    // 11. PACK_NEWYEAR_2027 — Monumental 20 Rises Up / 27 Drops Down Across Shooting Champagne Midnight Horizon!
    PACK_NEWYEAR_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#DFB96B');
      ctx.fillStyle = '#0E0F12'; ctx.fillRect(0, 0, W, H);
      const np = ap(A, 0.06, 0.72, easeOutExpo);
      const float20 = A ? Math.sin(t * 1.8) * 10 : 0;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F6F3EC'; ctx.font = `400 390px ${ANTON}`; ctx.fillText('20', 310, 344 + lerp(120, 0, np) - float20);
      ctx.fillStyle = acc;       ctx.font = `400 390px ${ANTON}`; ctx.fillText('27', 762, 502 - lerp(120, 0, np) + float20);
      ctx.fillStyle = '#0E0F12'; ctx.fillRect(0, 412, W, 44);
      const lineW = (W - 144) * ap(A, 0.0, 0.62);
      ctx.fillStyle = acc; ctx.fillRect(W / 2 - lineW / 2, 432, lineW, 4);
      const dotR = 14 * (A ? (1 + Math.sin(t * 5.2) * 0.28) : 1);
      if (A) {
        ctx.beginPath(); ctx.arc(540, 434, 14 + ((t * 54) % 44), 0, Math.PI * 2);
        ctx.strokeStyle = acc; ctx.globalAlpha = 1 - (((t * 54) % 44) / 44); ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
      }
      ctx.beginPath(); ctx.arc(540, 434, dotR, 0, Math.PI * 2); ctx.fillStyle = '#F6F3EC'; ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, '01 · 01 · 2027  —  MIDNIGHT THRESHOLD EDITION').toUpperCase().slice(0, 56), 72, 62);
      const title = pick(cfg.title, 'Selamat Tahun Baru 2027.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.40, 0.86, 26, () => {
        fitLine(ctx, title, 936, 84, 42, SERIF, 400, 'italic');
        ctx.fillStyle = '#F6F3EC'; ctx.fillText(title, 72, 742);
        ctx.fillStyle = '#A8A59E'; ctx.font = `400 22px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Kampanye editorial tahun baru untuk hotel, restoran & brand korporat.'), 936, 1).forEach((ln) => ctx.fillText(ln, 72, 852));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'KAZEPLAY ARCHIVE'), pick(cfg.cta, 'FEED · STORY · POSTER A4 · PPTX'), 'rgba(246,243,236,0.22)', '#F6F3EC', acc, A);
      drawLogo(ctx, logoImg, W - 84, 58, 60);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 12. PACK_NATAL_YEAREND — 4 Nordic Pine Tiers Stack Up, Ornaments Pop, Bethlehem Star Spins & Snow-Stars Twinkle!
    PACK_NATAL_YEAREND(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#D9A74A');
      ctx.fillStyle = '#0D261E'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(217,167,74,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(52, 52, W - 104, H - 104);
      ctx.beginPath(); ctx.arc(540, 392, Math.max(0.5, 268 * ap(A, 0.0, 0.56)), 0, Math.PI * 2); ctx.fillStyle = '#13352A'; ctx.fill();
      ctx.fillStyle = acc; ctx.fillRect(518, 636, 44, 72 * ap(A, 0.06, 0.40));
      const tiers = [
        [540, 166, 132, 138, '#F5EFE4', 0.36],
        [540, 276, 198, 146, '#1E5A47', 0.26],
        [540, 390, 268, 154, '#F5EFE4', 0.16],
        [540, 504, 336, 146, acc,       0.06],
      ];
      tiers.forEach(([cx, topY, hw, h, c, d], idx) => {
        const p = ap(A, d, d + 0.46, easeOutBack);
        const sway = A ? Math.sin(t * 1.6 + idx * 0.6) * 4 : 0;
        ctx.save(); ctx.translate(cx + sway, topY + h); ctx.scale(p, p); ctx.translate(-cx, -(topY + h));
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(cx, topY); ctx.lineTo(cx + hw, topY + h); ctx.lineTo(cx - hw, topY + h); ctx.closePath(); ctx.fill();
        if (idx > 0) { ctx.fillStyle = '#0D261E'; ctx.fillRect(cx - hw + 44, topY + h - 8, (hw - 44) * 2, 8); }
        ctx.restore();
      });
      [[540, 264, 15, '#B82924'], [468, 384, 17, '#D9A74A'], [612, 384, 17, '#D9A74A'], [426, 514, 18, '#B82924'], [654, 514, 18, '#B82924'], [540, 594, 19, '#0D261E']].forEach(([x, y, r, c], i) => {
        const op = Math.max(0, ap(A, 0.42 + i * 0.05, 0.72 + i * 0.05, easeOutBack) * (A ? (1 + Math.sin(t * 3.4 + i) * 0.12) : 1));
        if (op > 0.01) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.5, r * op), 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); }
      });
      ctx.fillStyle = '#F5EFE4';
      ctx.save(); ctx.translate(540, 126); ctx.rotate(A ? t * 0.9 : 0);
      const stSc = ap(A, 0.45, 0.85, easeOutBack) * (A ? (1 + Math.sin(t * 4) * 0.14) : 1);
      ctx.scale(stSc, stSc);
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -34, 6, 68); }
      ctx.restore();
      [[220, 224], [860, 224], [186, 368], [894, 368]].forEach(([sx, sy], i) => {
        const tw = A ? (0.45 + 0.55 * Math.abs(Math.sin(t * 2.6 + i * 1.4))) : 1;
        const dy = A ? Math.sin(t * 1.5 + i) * 10 : 0;
        ctx.save(); ctx.globalAlpha = tw; ctx.fillStyle = acc;
        ctx.fillRect(sx - 10, sy + dy - 1.5, 20, 3); ctx.fillRect(sx - 1.5, sy + dy - 10, 3, 20);
        ctx.restore();
      });

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, '25 · 12 · 2027  —  NORDIC SOLSTICE EDITION').toUpperCase().slice(0, 56), W / 2, 74);
      const title = pick(cfg.title, 'Merry Christmas & Year-End.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.44, 0.90, 24, () => {
        fitLine(ctx, title, 880, 82, 42, SERIF, 400, 'italic');
        ctx.fillStyle = '#F5EFE4'; ctx.fillText(title, W / 2, 744);
        ctx.fillStyle = '#B9C7C0'; ctx.font = `400 21px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Ucapan resmi korporat, kartu hampers & kampanye akhir tahun.'), 880, 1).forEach((ln) => ctx.fillText(ln, W / 2, 850));
      });
      drawFooterLine(ctx, W, 932, 78, pick(cfg.brand, 'KAZEPLAY SOLSTICE SERIES'), pick(cfg.cta, 'HAMPERS · FEED · STORY · PPTX'), 'rgba(245,239,228,0.25)', '#F5EFE4', acc, A);
      drawLogo(ctx, logoImg, W - 92, 86, 56);
      addPaperGrain(ctx, W, H, 16, opts);
    },

    // 13. PACK_DEEPAVALI_DIWALI — 16-Petal Rangoli Mandala Spins & 3-Layer Diya Flame Flickers Organically!
    PACK_DEEPAVALI_DIWALI(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#F29F05');
      ctx.fillStyle = '#1B0B21'; ctx.fillRect(0, 0, W, H);
      const cx = 540, cy = 360;
      const rot = A ? t * 0.28 : 0;
      const mSc = ap(A, 0.0, 0.65, easeOutCubic);
      for (let i = 0; i < 16; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * Math.PI * 2) / 16 + rot); ctx.scale(mSc, mSc);
        ctx.fillStyle = i % 2 === 0 ? '#6E1E3C' : '#3A1542';
        ctx.beginPath(); ctx.moveTo(0, -108); ctx.quadraticCurveTo(34, -206, 0, -296); ctx.quadraticCurveTo(-34, -206, 0, -108); ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? '#D93D1A' : acc;
        ctx.beginPath(); ctx.arc(0, -238, 9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 186, 0, Math.PI * 2); ctx.fillStyle = '#2B1133'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 168, 0, Math.PI * 2); ctx.strokeStyle = acc; ctx.lineWidth = 2.5; ctx.stroke();

      // Organic Flickering 3-Layer Teardrop Diya Flame!
      const flX = A ? Math.sin(t * 7.4) * 10 + Math.cos(t * 11.2) * 4 : 0;
      const flY = A ? Math.sin(t * 9.2) * 12 : 0;
      ctx.save(); ctx.translate(cx, cy + 96); ctx.scale(1, ap(A, 0.16, 0.64, easeOutBack)); ctx.translate(-cx, -(cy + 96));
      ctx.fillStyle = '#D93D1A';
      ctx.beginPath(); ctx.moveTo(cx + flX, cy - 168 - flY); ctx.bezierCurveTo(cx + 108, cy - 36, cx + 92, cy + 82, cx, cy + 96); ctx.bezierCurveTo(cx - 92, cy + 82, cx - 108, cy - 36, cx + flX, cy - 168 - flY); ctx.fill();
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(cx + flX * 0.7, cy - 124 - flY * 0.7); ctx.bezierCurveTo(cx + 74, cy - 22, cx + 64, cy + 70, cx, cy + 84); ctx.bezierCurveTo(cx - 64, cy + 70, cx - 74, cy - 22, cx + flX * 0.7, cy - 124 - flY * 0.7); ctx.fill();
      ctx.fillStyle = '#FAF1DF';
      ctx.beginPath(); ctx.moveTo(cx + flX * 0.4, cy - 68 - flY * 0.4); ctx.bezierCurveTo(cx + 34, cy - 6, cx + 30, cy + 54, cx, cy + 66); ctx.bezierCurveTo(cx - 30, cy + 54, cx - 34, cy - 6, cx + flX * 0.4, cy - 68 - flY * 0.4); ctx.fill();
      ctx.restore();

      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(cx - 266, cy + 96); ctx.quadraticCurveTo(cx - 210, cy + 286, cx, cy + 286); ctx.quadraticCurveTo(cx + 210, cy + 286, cx + 266, cy + 96); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FAF1DF'; ctx.fillRect(cx - 278, cy + 86, 556, 16);
      ctx.fillStyle = '#1B0B21';
      [-120, -60, 0, 60, 120].forEach((dx) => {
        ctx.beginPath(); ctx.moveTo(cx + dx, cy + 140); ctx.lineTo(cx + dx + 18, cy + 162); ctx.lineTo(cx + dx, cy + 184); ctx.lineTo(cx + dx - 18, cy + 162); ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = '#D93D1A'; ctx.fillRect(cx - 110, cy + 286, 220, 22);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${GROT}`; ctx.fillText(pick(cfg.badge, 'SHUBH DEEPAVALI  ·  FESTIVAL OF LIGHTS').toUpperCase().slice(0, 56), W / 2, 48);
      const title = pick(cfg.title, 'Happy Deepavali.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.40, 0.86, 26, () => {
        fitLine(ctx, title, 920, 92, 44, SERIF, 400, 'italic');
        ctx.fillStyle = '#FAF1DF'; ctx.fillText(title, W / 2, 742);
        ctx.fillStyle = '#D7C4DB'; ctx.font = `400 21px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Kemenangan terang atas gelap — ucapan resmi & paket hampers.'), 920, 1).forEach((ln) => ctx.fillText(ln, W / 2, 850));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'FESTIVAL OF LIGHTS EDITION'), pick(cfg.cta, 'FEED · STORY · HAMPERS · PPTX'), 'rgba(250,241,223,0.22)', '#FAF1DF', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 60);
      addPaperGrain(ctx, W, H, 17, opts);
    },

    // 14. PACK_WAISAK_VESAK — Full Moon Rises Behind Borobudur Stupa, Stupa Diamonds Shimmer & 7 Padma Petals Unfurl!
    PACK_WAISAK_VESAK(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#E8BC52');
      ctx.fillStyle = '#111D35'; ctx.fillRect(0, 0, W, H);
      const moonY = 356 + lerp(90, 0, ap(A, 0.0, 0.72)) + (A ? Math.sin(t * 1.2) * 8 : 0);
      ctx.beginPath(); ctx.arc(540, moonY, 234, 0, Math.PI * 2); ctx.fillStyle = '#F3EDE0'; ctx.fill();
      ctx.fillStyle = '#111D35';
      ctx.fillRect(528, 128, 24, 108);
      ctx.fillRect(496, 224, 88, 28);
      ctx.beginPath(); ctx.moveTo(410, 488); ctx.bezierCurveTo(410, 290, 476, 250, 540, 250); ctx.bezierCurveTo(604, 250, 670, 290, 670, 488); ctx.closePath(); ctx.fill();
      [[488, 350], [540, 350], [592, 350], [462, 412], [514, 412], [566, 412], [618, 412]].forEach(([dx, dy], idx) => {
        const gl = A ? (0.45 + 0.55 * Math.abs(Math.sin(t * 2.4 + idx * 0.6))) : 1;
        ctx.save(); ctx.globalAlpha = gl; ctx.fillStyle = acc;
        ctx.beginPath(); ctx.moveTo(dx, dy - 16); ctx.lineTo(dx + 12, dy); ctx.lineTo(dx, dy + 16); ctx.lineTo(dx - 12, dy); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      ctx.fillStyle = '#D6B88C'; ctx.fillRect(298, 488, 484, 26); ctx.fillRect(240, 514, 600, 28);
      const lotusP = ap(A, 0.25, 0.88, easeOutBack);
      for (let i = -3; i <= 3; i++) {
        const sway = A ? Math.sin(t * 1.8 + i * 0.5) * 0.05 : 0;
        ctx.save(); ctx.translate(540 + i * 74 * lotusP, 624); ctx.rotate(i * 0.14 * lotusP + sway);
        ctx.scale(lotusP, lotusP);
        ctx.fillStyle = i === 0 ? acc : (Math.abs(i) % 2 === 1 ? '#F3EDE0' : '#D6B88C');
        ctx.beginPath(); ctx.moveTo(0, -76); ctx.quadraticCurveTo(36, -12, 0, 56); ctx.quadraticCurveTo(-36, -12, 0, -76); ctx.fill();
        ctx.restore();
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${GROT}`; ctx.fillText(pick(cfg.badge, 'TRI SUCI WAISAK  ·  2571 BE  ·  BOROBUDUR').toUpperCase().slice(0, 56), W / 2, 48);
      const title = pick(cfg.title, 'Selamat Hari Raya Waisak.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.42, 0.88, 24, () => {
        fitLine(ctx, title, 920, 84, 42, SERIF, 400, 'italic');
        ctx.fillStyle = '#F3EDE0'; ctx.fillText(title, W / 2, 736);
        ctx.fillStyle = '#BAC4D6'; ctx.font = `400 21px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Sabbe Satta Bhavantu Sukhitatta — Semoga semua makhluk berbahagia.'), 920, 1).forEach((ln) => ctx.fillText(ln, W / 2, 844));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'BOROBUDUR ARCHIVE EDITION'), pick(cfg.cta, 'UCAPAN · POSTER LAMPION · PPTX'), 'rgba(243,237,224,0.22)', '#F3EDE0', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 60);
      addPaperGrain(ctx, W, H, 16, opts);
    },

    // 15. PACK_PASKAH_EASTER — Stained-Glass Sunbeams Sweep & Rotate Behind Rising Arch & Blooming Easter Lily!
    PACK_PASKAH_EASTER(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#C96543');
      ctx.fillStyle = '#F7F3EA'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#2E4A3B';
      ctx.beginPath(); ctx.moveTo(202, 706); ctx.lineTo(202, 464); ctx.arc(540, 464, 338, Math.PI, 0, false); ctx.lineTo(878, 706); ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.moveTo(232, 578); ctx.lineTo(232, 464); ctx.arc(540, 464, 308, Math.PI, 0, false); ctx.lineTo(848, 578); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#E8BD4B'; ctx.fillRect(232, 154, 616, 424);
      const raySweep = A ? Math.sin(t * 1.35) * 0.14 : 0;
      for (let i = 0; i < 11; i++) {
        const a = Math.PI + (i / 10) * Math.PI + raySweep;
        if (i % 2 === 0) {
          ctx.fillStyle = '#D99E30';
          ctx.beginPath(); ctx.moveTo(540, 578); ctx.arc(540, 578, 460, a - 0.14, a + 0.14); ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
      const lilyP = ap(A, 0.22, 0.84, easeOutBack);
      const leafBreath = A ? Math.sin(t * 2.0) * 0.04 : 0;
      ctx.fillStyle = '#1E3529'; ctx.fillRect(533, 578 - 148 * lilyP, 14, 148 * lilyP);
      ctx.save(); ctx.translate(533, 576); ctx.rotate(-leafBreath); ctx.scale(lilyP, lilyP); ctx.translate(-533, -576);
      ctx.beginPath(); ctx.moveTo(533, 576); ctx.quadraticCurveTo(404, 532, 374, 442); ctx.quadraticCurveTo(482, 468, 533, 576); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(547, 576); ctx.rotate(leafBreath); ctx.scale(lilyP, lilyP); ctx.translate(-547, -576);
      ctx.beginPath(); ctx.moveTo(547, 576); ctx.quadraticCurveTo(676, 532, 706, 442); ctx.quadraticCurveTo(598, 468, 547, 576); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(540, 450); ctx.scale(lilyP, lilyP); ctx.translate(-540, -450);
      ctx.fillStyle = '#FAF8F3';
      ctx.beginPath(); ctx.moveTo(540, 450); ctx.bezierCurveTo(632, 404, 622, 276, 540, 242); ctx.bezierCurveTo(458, 276, 448, 404, 540, 450); ctx.fill();
      ctx.fillStyle = '#EFE9DC';
      ctx.beginPath(); ctx.moveTo(540, 450); ctx.bezierCurveTo(596, 392, 586, 308, 540, 282); ctx.bezierCurveTo(494, 308, 484, 392, 540, 450); ctx.fill();
      ctx.fillStyle = acc; ctx.fillRect(534, 310, 12, 102);
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'HAPPY EASTER  ·  SELAMAT HARI PASKAH 2027').toUpperCase().slice(0, 56), W / 2, 52);
      kineticReveal(ctx, A, 0.36, 0.80, 20, () => {
        fitLine(ctx, 'Pembaruan & Pengharapan.', 612, 60, 36, SERIF, 400, 'italic');
        ctx.fillStyle = '#F7F3EA'; ctx.fillText('Pembaruan & Pengharapan.', W / 2, 610);
      });
      const title = pick(cfg.title, 'Hari Raya Paskah.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.48, 0.92, 24, () => {
        fitLine(ctx, title, 920, 58, 34, HELV, 800);
        ctx.fillStyle = '#1E2420'; ctx.fillText(title, W / 2, 748);
        ctx.fillStyle = '#57534E'; ctx.font = `500 20px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Poster ibadah, kartu ucapan & paket hampers Paskah siap edit.'), 920, 1).forEach((ln) => ctx.fillText(ln, W / 2, 826));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'DAWN BOTANICAL EDITION'), pick(cfg.cta, 'POSTER · UCAPAN · SLIDE · PPTX'), '#2E4A3B', '#2E4A3B', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 60);
      addPaperGrain(ctx, W, H, 14, opts);
    },

    // 16. PACK_IDUL_ADHA_SANTRI — Rub el Hizb Octagram Counter-Rotates Smoothly + Guiding Star Twinkles!
    PACK_IDUL_ADHA_SANTRI(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#B84323');
      ctx.fillStyle = '#F2ECE0'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#0F3829'; ctx.lineWidth = 2.5; ctx.strokeRect(56, 108, W - 112, 578);
      ctx.fillStyle = '#0F3829'; ctx.fillRect(72, 124, W - 144, 546);
      [[72, 124], [W - 156, 124], [72, 586], [W - 156, 586]].forEach(([x, y], i) => {
        const tp = ap(A, 0.08 + i * 0.07, 0.48 + i * 0.07, easeOutBack);
        ctx.save(); ctx.translate(x + 42, y + 42); ctx.scale(tp, tp); ctx.translate(-(x + 42), -(y + 42));
        ctx.fillStyle = '#184F3B'; ctx.fillRect(x, y, 84, 84);
        ctx.fillStyle = '#C79A4B'; ctx.fillRect(x + 28, y + 28, 28, 28);
        ctx.restore();
      });
      const r1 = A ? t * 0.22 : 0;
      const r2 = A ? -t * 0.22 : 0;
      const sc = ap(A, 0.12, 0.72, easeOutBack);
      ctx.save(); ctx.translate(540, 397); ctx.scale(sc, sc);
      ctx.save(); ctx.rotate(r1); ctx.fillStyle = '#C79A4B'; ctx.fillRect(-194, -194, 388, 388); ctx.restore();
      ctx.save(); ctx.rotate(Math.PI / 4 + r2);
      ctx.fillStyle = acc; ctx.fillRect(-194, -194, 388, 388);
      ctx.fillStyle = '#F2ECE0'; ctx.fillRect(-142, -142, 284, 284);
      ctx.restore();
      ctx.save(); ctx.rotate(r1 * 0.5); ctx.fillStyle = '#0F3829'; ctx.fillRect(-124, -124, 248, 248); ctx.restore();
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fillStyle = '#C79A4B'; ctx.fill();
      ctx.beginPath(); ctx.arc(26, -12, 62, 0, Math.PI * 2); ctx.fillStyle = '#0F3829'; ctx.fill();
      ctx.fillStyle = '#F2ECE0';
      ctx.save(); ctx.translate(42, -16); ctx.rotate(A ? t * 1.4 : 0);
      const stP = A ? (0.85 + 0.25 * Math.sin(t * 4.5)) : 1;
      ctx.scale(stP, stP);
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-2, -18, 4, 36); }
      ctx.restore();
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#0F3829'; ctx.font = `800 17px ${MONO}`; ctx.fillText(pick(cfg.badge, '10 DZULHIJJAH 1448H  ·  QURBAN & KAJIAN').toUpperCase().slice(0, 56), W / 2, 52);
      const title = pick(cfg.title, 'Idul Adha & Santri.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.42, 0.88, 26, () => {
        fitLine(ctx, title, 920, 88, 44, SERIF, 400, 'italic');
        ctx.fillStyle = '#0F3829'; ctx.fillText(title, W / 2, 722);
        ctx.fillStyle = '#4E5752'; ctx.font = `500 21px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Poster panitia qurban A4, kupon daging & slide kajian masjid.'), 920, 1).forEach((ln) => ctx.fillText(ln, W / 2, 832));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'PANITIA QURBAN & KAJIAN'), pick(cfg.cta, 'POSTER A4 · KUPON · PPTX'), '#0F3829', '#0F3829', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 60);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 17. PACK_KARTINI_GURU_IBU — 4×2 Kawung Batik Tiles Bloom In Diagonal Wave & Rotate Alternately!
    PACK_KARTINI_GURU_IBU(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#E0B45A');
      ctx.fillStyle = '#141E36'; ctx.fillRect(0, 0, W, H);
      const cols = 4, rows = 2, cell = 234, ox = 72, oy = 112;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = ox + c * cell + cell / 2, cy = oy + r * cell + cell / 2;
          const tp = ap(A, (r + c) * 0.08, 0.48 + (r + c) * 0.08, easeOutBack);
          const spin = A ? t * 0.42 * ((r + c) % 2 === 0 ? 1 : -1) : 0;
          ctx.save(); ctx.translate(cx - 3, cy - 3); ctx.scale(tp, tp); ctx.translate(-(cx - 3), -(cy - 3));
          ctx.fillStyle = (r + c) % 2 === 0 ? '#1F2F54' : '#B56537';
          ctx.fillRect(ox + c * cell, oy + r * cell, cell - 6, cell - 6);
          ctx.fillStyle = (r + c) % 2 === 0 ? acc : '#F4EFE4';
          [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((a) => {
            ctx.save(); ctx.translate(cx - 3, cy - 3); ctx.rotate(a + Math.PI / 4 + spin);
            ctx.beginPath(); ctx.ellipse(0, -48, 22, 46, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          });
          ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 14, 0, Math.PI * 2); ctx.fillStyle = '#141E36'; ctx.fill();
          ctx.restore();
        }
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'HERITAGE COUTURE  ·  HARI KARTINI · HARI GURU · HARI IBU').toUpperCase().slice(0, 62), 72, 56);
      const title = pick(cfg.title, 'Habis Gelap Terbitlah Terang.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.44, 0.90, 26, () => {
        fitLine(ctx, title, 936, 84, 42, SERIF, 400, 'italic');
        ctx.fillStyle = '#F4EFE4'; ctx.fillText(title, 72, 628);
        ctx.fillStyle = '#C4C9D4'; ctx.font = `400 22px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Tiga momen kehormatan perempuan & pendidik dalam geometri Kawung modern.'), 936, 2).forEach((ln, i) => ctx.fillText(ln, 72, 744 + i * 32));
      });
      drawFooterLine(ctx, W, 926, 72, pick(cfg.brand, 'KAZEPLAY NUSANTARA 3-IN-1'), pick(cfg.cta, 'INSTANSI · SEKOLAH · BOUTIQUE'), acc, '#F4EFE4', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 60);
      addPaperGrain(ctx, W, H, 16, opts);
    },

    // 18. PACK_VALENTINE_2027 — Twin Silk Rose Petals Bloom & Breathe, Inner Spiral Turns, Botanical Leaves Unfurl!
    PACK_VALENTINE_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#7A1424');
      ctx.fillStyle = '#F6EFE6'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1B1416'; ctx.fillRect(156, 114, 768, 564);
      const cx = 540, cy = 368;
      const bloom = ap(A, 0.08, 0.72, easeOutBack) * (A ? (1 + Math.sin(t * 2.1) * 0.035) : 1);
      const sep = A ? Math.sin(t * 1.9) * 8 : 0;

      ctx.save(); ctx.translate(cx, cy + 80); ctx.scale(bloom, bloom); ctx.translate(-cx, -(cy + 80));
      ctx.fillStyle = '#D94E5A'; ctx.beginPath(); ctx.arc(cx - 88 - sep, cy - 32, 138, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = acc;       ctx.beginPath(); ctx.arc(cx + 88 + sep, cy - 32, 138, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(cx - 214, cy + 28); ctx.lineTo(cx, cy + 244); ctx.lineTo(cx + 214, cy + 28); ctx.closePath(); ctx.fill();
      const spRot = A ? Math.sin(t * 1.5) * 0.35 : 0;
      ctx.save(); ctx.translate(cx, cy - 20); ctx.rotate(spRot);
      ctx.fillStyle = '#F6EFE6'; ctx.beginPath(); ctx.arc(0, 0, 96, Math.PI * 0.15, Math.PI * 1.15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E89198'; ctx.beginPath(); ctx.arc(12, -10, 74, -Math.PI * 0.85, Math.PI * 0.15); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.restore();

      const stemP = ap(A, 0.20, 0.74);
      ctx.fillStyle = '#D4B886'; ctx.fillRect(cx - 4, cy + 244, 8, 66 * stemP);
      const lfSw = A ? Math.sin(t * 2.2) * 0.06 : 0;
      ctx.fillStyle = '#2B4A3C';
      ctx.save(); ctx.translate(cx - 6, cy + 274); ctx.rotate(-lfSw); ctx.scale(stemP, stemP); ctx.translate(-(cx - 6), -(cy + 274));
      ctx.beginPath(); ctx.moveTo(cx - 6, cy + 274); ctx.quadraticCurveTo(cx - 96, cy + 248, cx - 122, cy + 204); ctx.quadraticCurveTo(cx - 44, cy + 216, cx - 6, cy + 274); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(cx + 6, cy + 274); ctx.rotate(lfSw); ctx.scale(stemP, stemP); ctx.translate(-(cx + 6), -(cy + 274));
      ctx.beginPath(); ctx.moveTo(cx + 6, cy + 274); ctx.quadraticCurveTo(cx + 96, cy + 248, cx + 122, cy + 204); ctx.quadraticCurveTo(cx + 44, cy + 216, cx + 6, cy + 274); ctx.fill();
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 17px ${MONO}`; ctx.fillText(pick(cfg.badge, '14 · 02 · 2027  —  FLORIST & PATISSERIE EDITION').toUpperCase().slice(0, 56), W / 2, 54);
      const title = pick(cfg.title, "L'Amour Nocturne.").replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.42, 0.88, 26, () => {
        fitLine(ctx, title, 920, 102, 48, SERIF, 400, 'italic');
        ctx.fillStyle = '#181314'; ctx.fillText(title, W / 2, 718);
        ctx.fillStyle = '#57504A'; ctx.font = `500 21px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Buket bunga, cokelat artisan & kampanye pasangan tanpa warna norak.'), 920, 1).forEach((ln) => ctx.fillText(ln, W / 2, 838));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'POETIC GRAPHIC SERIES'), pick(cfg.cta, 'FLORIST · PATISSERIE · CANVA'), '#181314', '#181314', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 60);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 19. PACK_UNDANGAN_NIKAH — Two Vesica Piscis Wedding Rings Glide & Interlock + Golden Ampersand Pops!
    PACK_UNDANGAN_NIKAH(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#9C7A3C');
      ctx.fillStyle = '#F5F0E6'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.strokeRect(56, 56, W - 112, H - 112);

      const cx = 540, cy = 376, r = 196;
      const conv = A ? (lerp(140, 0, ap(A, 0.0, 0.85, easeOutExpo)) + Math.sin(t * 1.4) * 14) : 0;
      if (hasPhoto(bgImg, cfg)) {
        ctx.strokeStyle = 'rgba(156,122,60,0.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx - 118 - conv, cy, 178, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 118 + conv, cy, 178, 0, Math.PI * 2); ctx.stroke();
        if ((!opts || !opts.artOnly) && FA && FA.drawArchPhoto) FA.drawArchPhoto(ctx, bgImg, 358, 154, 364, 444, '#E8E2D5', acc, 3);
      } else {
        ctx.strokeStyle = '#1A1816'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx - 104 - conv, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 104 + conv, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.save();
        ctx.beginPath(); ctx.arc(cx - 104 - conv, cy, r, 0, Math.PI * 2); ctx.clip();
        ctx.beginPath(); ctx.arc(cx + 104 + conv, cy, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(156,122,60,0.24)'; ctx.fill();
        ctx.restore();
        const ampSc = ap(A, 0.36, 0.82, easeOutBack) * (A ? (1 + Math.sin(t * 2.2) * 0.05) : 1);
        ctx.save(); ctx.translate(cx, cy); ctx.scale(ampSc, ampSc); ctx.translate(-cx, -cy);
        ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
        ctx.fillStyle = '#F5F0E6'; ctx.font = `italic 400 34px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('&', cx, cy + 2);
        ctx.restore();
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'THE WEDDING INVITATION  ·  MMXXVII').toUpperCase().slice(0, 52), W / 2, 92);
      const couple = pick(cfg.title, 'Dinda & Raka').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.42, 0.88, 24, () => {
        fitLine(ctx, couple, 840, 108, 52, SERIF, 400, 'italic');
        ctx.fillStyle = '#1A1816'; ctx.fillText(couple, W / 2, 636);
      });
      ctx.fillStyle = acc; ctx.fillRect(W / 2 - 64 * ap(A, 0.48, 0.88), 764, 128 * ap(A, 0.48, 0.88), 2);
      kineticReveal(ctx, A, 0.54, 0.96, 18, () => {
        ctx.fillStyle = '#4A4640'; ctx.font = `500 22px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Minggu, 25 Mei 2027 · Ballroom Hotel Nusantara'), 860, 2).forEach((ln, i) => ctx.fillText(ln, W / 2, 792 + i * 30));
        ctx.fillStyle = acc; ctx.font = `700 15px ${MONO}`; ctx.fillText(pick(cfg.cta, 'UNDANGAN CETAK · STORY 9:16 · WEB RSVP /U').toUpperCase().slice(0, 52), W / 2, 956);
      });
      drawLogo(ctx, logoImg, W - 92, 92, 54);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 20. PACK_AQIQAH_KHITANAN — Golden Crescent Cradle Rocks Gently + Olive Leaves Sprout Pair-By-Pair + Morning Star Twinkles!
    PACK_AQIQAH_KHITANAN(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#2A5240');
      ctx.fillStyle = '#F4EFE4'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#C99742'; ctx.lineWidth = 2; ctx.strokeRect(56, 56, W - 112, H - 112);
      ctx.fillStyle = '#E6E1D3';
      ctx.beginPath(); ctx.moveTo(270, 628); ctx.lineTo(270, 396); ctx.arc(540, 396, 270, Math.PI, 0, false); ctx.lineTo(810, 628); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2A5240'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(286, 616); ctx.lineTo(286, 396); ctx.arc(540, 396, 254, Math.PI, 0, false); ctx.lineTo(794, 616); ctx.closePath(); ctx.stroke();

      const cx = 540, cy = 448;
      const rock = A ? Math.sin(t * 1.9) * 0.12 : 0;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rock); ctx.translate(-cx, -cy);
      ctx.beginPath(); ctx.arc(cx, cy, 168, 0.16 * Math.PI, 0.84 * Math.PI); ctx.strokeStyle = '#C99742'; ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();

      if (hasPhoto(bgImg, cfg)) {
        if (!opts || !opts.artOnly) {
          ctx.save(); ctx.beginPath(); ctx.arc(cx, cy - 60, 174, 0, Math.PI * 2); ctx.clip();
          if (FA && FA.drawCoverPhoto) FA.drawCoverPhoto(ctx, bgImg, cx - 174, cy - 234, 348, 348);
          ctx.restore();
        }
        ctx.beginPath(); ctx.arc(cx, cy - 60, 174, 0, Math.PI * 2); ctx.strokeStyle = acc; ctx.lineWidth = 5; ctx.stroke();
      } else {
        const stemP = ap(A, 0.06, 0.62);
        ctx.fillStyle = acc; ctx.fillRect(cx - 4, cy + 116 - 342 * stemP, 8, 342 * stemP);
        [[0, -184, -0.62, 1.0, 0.42], [0, -184, 0.62, 1.0, 0.42], [0, -96, -0.78, 1.15, 0.28], [0, -96, 0.78, 1.15, 0.28], [0, -8, -0.92, 0.95, 0.14], [0, -8, 0.92, 0.95, 0.14]].forEach(([dx, dy, rot, sc, d]) => {
          const lp = ap(A, d, d + 0.42, easeOutBack);
          const sw = A ? Math.sin(t * 2.2 + dy * 0.02) * 0.055 : 0;
          ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(rot + sw); ctx.scale(sc * lp, sc * lp);
          ctx.fillStyle = Math.abs(dy) === 96 ? '#1F3F31' : acc;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(44, -52, 0, -118); ctx.quadraticCurveTo(-44, -52, 0, 0); ctx.fill();
          ctx.restore();
        });
        ctx.fillStyle = '#C99742';
        ctx.save(); ctx.translate(cx, cy - 252); ctx.rotate(A ? t * 1.1 : 0);
        const sp = ap(A, 0.45, 0.86, easeOutBack) * (A ? (1 + Math.sin(t * 4.2) * 0.15) : 1);
        ctx.scale(sp, sp);
        for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -24, 6, 48); }
        ctx.restore();
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'TASYAKURAN AQIQAH & KHITANAN  ·  1448H').toUpperCase().slice(0, 52), W / 2, 84);
      const child = pick(cfg.title, 'Muhammad Arkan').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.42, 0.88, 24, () => {
        fitLine(ctx, child, 840, 96, 48, SERIF, 400, 'italic');
        ctx.fillStyle = '#162920'; ctx.fillText(child, W / 2, 668);
      });
      ctx.fillStyle = '#C99742'; ctx.fillRect(W / 2 - 58, 774, 116, 2);
      ctx.fillStyle = '#525754'; ctx.font = `500 21px ${HELV}`;
      wrapClean(ctx, pick(cfg.sub, 'Tunas zaitun & sabit doa — kartu box nasi, undangan WA & story.'), 860, 2).forEach((ln, i) => ctx.fillText(ln, W / 2, 796 + i * 28));
      ctx.fillStyle = '#C99742'; ctx.font = `700 15px ${MONO}`; ctx.fillText(pick(cfg.cta, 'KARTU BOX NASI · UNDANGAN WA · CANVA EDITABLE').toUpperCase().slice(0, 52), W / 2, 956);
      drawLogo(ctx, logoImg, W - 92, 92, 54);
      addPaperGrain(ctx, W, H, 14, opts);
    },

    // 21. PACK_ULANG_TAHUN_PARTY — Effervescent Champagne Bubbles Continuously Rise, Starburst Spins & Confetti Dances!
    PACK_ULANG_TAHUN_PARTY(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#E03E2D');
      ctx.fillStyle = '#13141A'; ctx.fillRect(0, 0, W, H);
      ctx.beginPath(); ctx.arc(540, 384, 248 * ap(A, 0.0, 0.56), 0, Math.PI * 2); ctx.fillStyle = '#1D1F29'; ctx.fill();

      if (hasPhoto(bgImg, cfg)) {
        ctx.fillStyle = '#E8C568'; ctx.fillRect(320, 128, 440, 514);
        drawSlotPhoto(ctx, bgImg, cfg, 332, 140, 416, 490, null, opts);
      } else {
        const cupTilt = A ? Math.sin(t * 2.1) * 0.045 : 0;
        ctx.save(); ctx.translate(540, 594); ctx.rotate(cupTilt); ctx.translate(-540, -594);
        ctx.fillStyle = '#E8C568';
        ctx.beginPath(); ctx.arc(540, 316, 152, 0, Math.PI, false); ctx.closePath(); ctx.fill();
        ctx.fillStyle = acc;
        ctx.beginPath(); ctx.arc(540, 316, 130, 0.12 * Math.PI, 0.88 * Math.PI, false); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FAF7F0'; ctx.fillRect(531, 462, 18, 134);
        ctx.fillStyle = '#E8C568'; ctx.fillRect(436, 594, 208, 18);
        ctx.restore();

        ctx.save(); ctx.translate(540, 212); ctx.rotate(A ? t * 1.4 : 0);
        const sbSc = A ? (0.88 + 0.22 * Math.sin(t * 4.5)) : 1;
        ctx.scale(sbSc, sbSc);
        ctx.fillStyle = '#FAF7F0';
        for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 6); ctx.fillRect(-3, -52, 6, 104); }
        ctx.restore();

        [[468, 250, 16, '#E8C568'], [620, 232, 12, '#3B82F6'], [590, 286, 10, '#FAF7F0'], [492, 182, 9, acc]].forEach(([bx, by, br, bc], i) => {
          const rise = A ? ((t * 58 + i * 38) % 130) : 0;
          const fade = A ? (1 - rise / 130) : 1;
          ctx.save(); ctx.globalAlpha = fade;
          ctx.beginPath(); ctx.arc(bx + (A ? Math.sin(t * 3 + i) * 10 : 0), by - rise + (A ? 60 : 0), br, 0, Math.PI * 2);
          ctx.fillStyle = bc; ctx.fill(); ctx.restore();
        });
      }
      const cHop = A ? Math.sin(t * 3.2) * 16 : 0;
      ctx.save(); ctx.translate(186, 266 + cHop); ctx.rotate(A ? t * 0.8 : 0);
      ctx.fillStyle = '#3B82F6'; ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI); ctx.fill(); ctx.restore();
      ctx.fillStyle = acc;       ctx.beginPath(); ctx.arc(892, 238 - cHop, 30, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(195, 483 - cHop * 0.7); ctx.rotate(A ? -t * 1.1 : 0);
      ctx.fillStyle = '#E8C568'; ctx.fillRect(-39, -9, 78, 18); ctx.restore();
      ctx.save(); ctx.translate(900, 490 + cHop * 0.8); ctx.rotate(A ? t * 0.9 : 0);
      ctx.fillStyle = '#10B981'; ctx.beginPath(); ctx.moveTo(-44, 6); ctx.lineTo(42, -52); ctx.lineTo(20, 46); ctx.closePath(); ctx.fill(); ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#E8C568'; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, "SOIRÉE D'ANNIVERSAIRE  ·  SWEET SEVENTEEN").toUpperCase().slice(0, 54), W / 2, 54);
      const nm = pick(cfg.title, "Alya's Sweet Seventeen").replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.36, 0.84, 24, () => {
        fitLine(ctx, nm, 880, 92, 46, SERIF, 400, 'italic');
        ctx.fillStyle = '#FAF7F0'; ctx.fillText(nm, W / 2, 704);
        ctx.fillStyle = '#B8B5AC'; ctx.font = `500 21px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Sabtu, 18 April 2027 · 19.00 WIB · Rooftop Senja'), 880, 1).forEach((ln) => ctx.fillText(ln, W / 2, 822));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'PRIVATE DINNER · DRESS CODE · RSVP'), pick(cfg.cta, 'STORY 9:16 · CANVA'), 'rgba(250,247,240,0.22)', '#FAF7F0', '#E8C568', A);
      drawLogo(ctx, logoImg, W - 84, 52, 58);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 22. PACK_WISUDA_GRAD — Mortarboard Pops & Golden Tassel Swings Smoothly Like a Real Pendulum!
    PACK_WISUDA_GRAD(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#DFAF42');
      ctx.fillStyle = '#142A5C'; ctx.fillRect(0, 0, W, H);
      const tassSwing = A ? Math.sin(t * 2.4) * 28 : 0;

      if (hasPhoto(bgImg, cfg)) {
        ctx.fillStyle = '#F5F0E5'; ctx.fillRect(72, 118, 496, 514);
        drawSlotPhoto(ctx, bgImg, cfg, 84, 130, 472, 490, null, opts);
        ctx.fillStyle = '#F5F0E5';
        ctx.beginPath(); ctx.moveTo(796, 224); ctx.lineTo(988, 322); ctx.lineTo(796, 420); ctx.lineTo(604, 322); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = acc; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(796, 322); ctx.lineTo(952, 322); ctx.lineTo(952 + tassSwing, 540); ctx.stroke();
        ctx.fillStyle = acc; ctx.fillRect(936 + tassSwing, 536, 32, 62);
      } else {
        const capP = ap(A, 0.0, 0.56, easeOutBack);
        ctx.save(); ctx.translate(540, 330); ctx.scale(capP, capP); ctx.translate(-540, -330);
        ctx.fillStyle = '#0B1A3D';
        ctx.beginPath(); ctx.moveTo(318, 434); ctx.lineTo(540, 548); ctx.lineTo(762, 434); ctx.lineTo(762, 574); ctx.quadraticCurveTo(540, 646, 318, 574); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#F5F0E5';
        ctx.beginPath(); ctx.moveTo(540, 128); ctx.lineTo(936, 330); ctx.lineTo(540, 532); ctx.lineTo(144, 330); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = acc; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(540, 330); ctx.lineTo(862, 330); ctx.quadraticCurveTo(862 + tassSwing * 0.4, 480, 862 + tassSwing, 628); ctx.stroke();
        ctx.beginPath(); ctx.arc(540, 330, 18, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
        ctx.save(); ctx.translate(862 + tassSwing, 624); ctx.rotate(-tassSwing * 0.008);
        ctx.fillStyle = acc; ctx.fillRect(-18, 0, 36, 72);
        ctx.restore();
        ctx.restore();
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${MONO}`; ctx.fillText(pick(cfg.badge, 'ACADEMIC CONVOCATION  ·  MMXXVII').toUpperCase().slice(0, 54), 72, 54);
      const title = pick(cfg.title, 'Class of 2027.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.36, 0.84, 28, () => {
        fitLine(ctx, title, 936, 108, 46, HELV, 800);
        ctx.fillStyle = '#F5F0E5'; ctx.fillText(title, 72, 676);
        ctx.fillStyle = '#C3CDE4'; ctx.font = `500 22px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Poster ucapan wisuda, katalog buket & slide sidang skripsi.'), 936, 1).forEach((ln) => ctx.fillText(ln, 72, 822));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'WISUDA & SIDANG SKRIPSI'), pick(cfg.cta, 'UCAPAN · BUKET · SLIDE PPTX'), 'rgba(245,240,229,0.22)', '#F5F0E5', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 60);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 23. PACK_WORKSHEET_ANAK — Smiling Apple Bobs, Aa Bounces, Yellow Bird Nods & Tracing Letters Highlight Left-To-Right!
    PACK_WORKSHEET_ANAK(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#D93829');
      ctx.fillStyle = '#FAF5E8'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1C64A8'; ctx.fillRect(72, 72, 296, 296);
      ctx.fillStyle = '#F0B418'; ctx.fillRect(392, 72, 296, 296);
      ctx.fillStyle = '#237A4B'; ctx.fillRect(712, 72, 296, 296);

      const bob1 = A ? Math.sin(t * 3.4) * 10 : 0;
      const bob2 = A ? Math.sin(t * 3.4 + 1.1) * 12 : 0;
      const nod = A ? Math.sin(t * 3.6) * 0.14 : 0;

      ctx.save(); ctx.translate(0, bob1);
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(220, 240, 88, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#237A4B'; ctx.beginPath(); ctx.ellipse(258, 138, 34, 16, -0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#141413'; ctx.fillRect(216, 122, 8, 36);
      ctx.fillStyle = '#FAF5E8'; ctx.beginPath(); ctx.arc(192, 224, 10, 0, Math.PI * 2); ctx.arc(248, 224, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FAF5E8'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(220, 244, 30, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.restore();

      ctx.save(); ctx.translate(540, 230 + bob2); ctx.rotate(A ? Math.sin(t * 2.2) * 0.06 : 0);
      ctx.fillStyle = '#141413'; ctx.font = `800 172px ${HELV}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Aa', 0, 0);
      ctx.restore();

      ctx.fillStyle = '#FAF5E8'; ctx.beginPath(); ctx.arc(854, 244, 78, 0, Math.PI, false); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(814, 198); ctx.rotate(nod); ctx.translate(-814, -198);
      ctx.fillStyle = '#F0B418'; ctx.beginPath(); ctx.arc(814, 198, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(772, 186); ctx.lineTo(732, 202); ctx.lineTo(772, 214); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#141413'; ctx.beginPath(); ctx.arc(802, 194, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const ty = 434;
      ctx.strokeStyle = '#1C64A8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(72, ty); ctx.lineTo(W - 72, ty); ctx.moveTo(72, ty + 140); ctx.lineTo(W - 72, ty + 140); ctx.stroke();
      ctx.setLineDash([12, 10]); ctx.strokeStyle = '#94A3B8';
      ctx.beginPath(); ctx.moveTo(72, ty + 70); ctx.lineTo(W - 72, ty + 70); ctx.stroke(); ctx.setLineDash([]);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = `800 116px ${HELV}`;
      const tracedCount = A ? (1 + (Math.floor(t * 2.0) % 6)) : 2;
      ['A', 'a', 'B', 'b', 'C', 'c'].forEach((ch, i) => {
        ctx.fillStyle = i < tracedCount ? acc : '#D0C8B8';
        ctx.fillText(ch, 96 + i * 154, ty + 14);
      });

      if (opts && opts.artOnly) return;
      ctx.fillStyle = '#141413'; ctx.fillRect(72, 622, (W - 144) * ap(A, 0.35, 0.80), 5);
      const [t1, t2] = splitTitle2(cfg.title, 'Worksheet Anak', 'Belajar Huruf & Berhitung.');
      kineticReveal(ctx, A, 0.40, 0.84, 24, () => {
        ctx.fillStyle = '#141413'; fitLine(ctx, t1, 936, 76, 40, HELV, 800); ctx.fillText(t1, 72, 654);
        if (t2) { ctx.fillStyle = '#237A4B'; fitLine(ctx, t2, 936, 78, 40, SERIF, 400, 'italic'); ctx.fillText(t2, 72, 742); }
      });
      ctx.fillStyle = '#57534E'; ctx.font = `500 22px ${HELV}`;
      wrapClean(ctx, pick(cfg.sub, '8 Halaman Cetak A4 untuk PAUD, TK & Orang Tua — Tracing A-Z + Flashcard.'), 936, 1).forEach((ln) => ctx.fillText(ln, 72, 842));
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'MONTESSORI PRINT SERIES · A4'), pick(cfg.cta, 'SIAP PRINT PDF · CANVA'), '#141413', '#141413', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 56);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 24. PACK_STUDENT_PPT_CV — 4 Research Bars Climb Live + 4-Quadrant BAB Matrix Steps Through Sequentially!
    PACK_STUDENT_PPT_CV(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#1A46B8');
      ctx.fillStyle = '#F5F4F0'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = acc; ctx.fillRect(72, 72, 464, 464);
      ctx.fillStyle = '#121316'; ctx.fillRect(556, 72, 452, 222);
      ctx.fillStyle = '#E59500'; ctx.fillRect(556, 314, 452, 222);

      [54, 88, 124, 156].forEach((bh, i) => {
        const gp = ap(A, 0.14 + i * 0.11, 0.68 + i * 0.11, easeOutBack);
        const wave = A ? Math.sin(t * 2.5 + i * 0.8) * 14 : 0;
        const ch = Math.max(12, bh * gp + wave);
        ctx.fillStyle = i === 3 ? '#E59500' : '#F5F4F0';
        ctx.fillRect(606 + i * 94, 260 - ch, 64, ch);
      });
      const activeQ = A ? (Math.floor(t * 1.4) % 4) : -1;
      const qCoords = [[604, 356], [782, 356], [604, 425], [782, 425]];
      if (activeQ >= 0) {
        ctx.fillStyle = 'rgba(18,19,22,0.16)';
        ctx.fillRect(qCoords[activeQ][0], qCoords[activeQ][1], 178, 69);
      }
      ctx.strokeStyle = '#121316'; ctx.lineWidth = 4;
      ctx.strokeRect(604, 356, 356, 138);
      ctx.beginPath(); ctx.moveTo(782, 356); ctx.lineTo(782, 494); ctx.moveTo(604, 425); ctx.lineTo(960, 425); ctx.stroke();
      ctx.fillStyle = '#121316'; ctx.font = `800 18px ${HELV}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('BAB I', 693, 390); ctx.fillText('BAB II', 871, 390); ctx.fillText('BAB III', 693, 460); ctx.fillText('HASIL', 871, 460);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(245,244,240,0.75)'; ctx.font = `700 15px ${MONO}`; ctx.fillText(pick(cfg.badge, 'ACADEMIC KEYNOTE · 16:9').toUpperCase().slice(0, 32), 108, 110);
      kineticReveal(ctx, A, 0.16, 0.64, 24, () => {
        ctx.fillStyle = '#F5F4F0'; ctx.font = `800 58px ${HELV}`;
        wrapClean(ctx, pick(cfg.title, 'Sidang Skripsi & Riset.'), 390, 3).forEach((ln, i) => ctx.fillText(ln, 108, 168 + i * 68));
      });
      ctx.fillStyle = '#E59500'; ctx.fillRect(108, 404, 96 * ap(A, 0.34, 0.78), 6);
      ctx.fillStyle = '#F5F4F0'; ctx.font = `600 18px ${HELV}`; ctx.fillText('8 Slide + CV Magang + PPDB', 108, 434);

      ctx.fillStyle = '#121316'; ctx.fillRect(72, 576, (W - 144) * ap(A, 0.38, 0.84), 5);
      const mainH = pick(cfg.title, 'Campus & Student Pack.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.42, 0.88, 24, () => {
        fitLine(ctx, mainH, 936, 76, 40, HELV, 800);
        ctx.fillStyle = '#121316'; ctx.fillText(mainH, 72, 610);
        ctx.fillStyle = '#4B5563'; ctx.font = `500 22px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Slide sidang skripsi, tugas kuliah, poster PPDB & CV Magang ATS — rapi tanpa berisik.'), 936, 2).forEach((ln, i) => ctx.fillText(ln, 72, 712 + i * 32));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'KAZEPLAY ACADEMIC MONOGRAPH'), pick(cfg.cta, 'PPTX 16:9 · CV · PPDB · CANVA'), '#121316', '#121316', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 56);
      addPaperGrain(ctx, W, H, 13, opts);
    },

    // 25. PACK_BIMBEL_WEBINAR — Bauhaus Broadcast Lens Rotates & Focuses + Live Indicator & CTA Arrow Pulse!
    PACK_BIMBEL_WEBINAR(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#E3A72F');
      ctx.fillStyle = '#14161D'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#F4EFE6'; ctx.fillRect(72, 92, 566, 260);
      ctx.fillStyle = acc; ctx.fillRect(72, 352, 566, 276);
      const wedgeShift = A ? Math.sin(t * 1.9) * 32 : 0;
      ctx.fillStyle = '#14161D';
      ctx.beginPath(); ctx.moveTo(392 + wedgeShift, 352); ctx.lineTo(638, 352); ctx.lineTo(638, 520 + wedgeShift * 0.4); ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#2563EB'; ctx.fillRect(664, 92, 344, 536);

      if (hasPhoto(bgImg, cfg)) {
        if (!opts || !opts.artOnly) {
          ctx.save(); ctx.beginPath(); ctx.arc(836, 336, 142, 0, Math.PI * 2); ctx.clip();
          if (FA && FA.drawCoverPhoto) FA.drawCoverPhoto(ctx, bgImg, 694, 194, 284, 284);
          ctx.restore();
        }
        ctx.beginPath(); ctx.arc(836, 336, 142, 0, Math.PI * 2); ctx.strokeStyle = '#F4EFE6'; ctx.lineWidth = 6; ctx.stroke();
      } else {
        ctx.save(); ctx.translate(836, 326); ctx.rotate(A ? t * 1.15 : 0);
        ctx.beginPath(); ctx.arc(0, 0, 122, 0, Math.PI * 2); ctx.fillStyle = '#F4EFE6'; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, 78, -Math.PI / 2, Math.PI / 2); ctx.fillStyle = '#14161D'; ctx.fill();
        const pupilR = 32 * (A ? (1 + Math.sin(t * 3.8) * 0.14) : 1);
        ctx.beginPath(); ctx.arc(0, 0, pupilR, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#F4EFE6'; ctx.fillRect(714, 514, 244, 3);
        ctx.fillStyle = '#F4EFE6'; ctx.font = `700 14px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('KEYNOTE SPEAKER', 836, 534);
        ctx.fillStyle = acc; ctx.fillText('UPLOAD FOTO DI STUDIO', 836, 560);
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#2563EB'; ctx.font = `800 14px ${MONO}`; ctx.fillText('CURRICULUM · LIVE INTERACTIVE', 106, 124);
      ctx.fillStyle = '#14161D'; ctx.font = `800 46px ${HELV}`; ctx.fillText('Masterclass', 106, 156); ctx.fillText('2027.', 106, 206);
      ctx.fillStyle = '#14161D'; ctx.fillRect(106, 274, 496 * ap(A, 0.25, 0.72), 2.5);
      ctx.font = `700 16px ${MONO}`; ctx.fillText('01 MODUL PDF   ·   02 STUDI KASUS   ·   03 SERTIFIKAT', 106, 294);

      ctx.fillStyle = '#14161D'; ctx.font = `800 26px ${HELV}`; ctx.fillText('LIVE ZOOM 1080P', 106, 404);
      ctx.font = `600 20px ${HELV}`; ctx.fillText('200 Kuota · Rekaman Full HD', 106, 444);
      const nudge = A ? Math.sin(t * 4.2) * 8 : 0;
      ctx.fillStyle = '#14161D'; ctx.fillRect(106 + Math.max(0, nudge * 0.4), 498, 220, 48);
      ctx.fillStyle = '#F4EFE6'; ctx.font = `800 17px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('DAFTAR SEKARANG →', 216 + Math.max(0, nudge * 0.4), 522);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'SEMINAR NASIONAL  ·  UTBK  ·  BOOTCAMP').toUpperCase().slice(0, 56), 72, 668);
      const title = pick(cfg.title, 'Bimbel & Webinar.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.40, 0.86, 24, () => {
        fitLine(ctx, title, 936, 78, 42, HELV, 800);
        ctx.fillStyle = '#F4EFE6'; ctx.fillText(title, 72, 704);
        ctx.fillStyle = '#A8AEB8'; ctx.font = `400 22px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Poster pembicara, virtual background Zoom 16:9 & e-sertifikat peserta.'), 936, 2).forEach((ln, i) => ctx.fillText(ln, 72, 812 + i * 30));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'BAUHAUS ACADEMIC EDITION'), pick(cfg.cta, 'POSTER · ZOOM BG · E-SERTIFIKAT'), 'rgba(244,239,230,0.22)', '#F4EFE6', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 56);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 26. PACK_YOUTUBE_THUMBNAIL — Red Diagonal Slams + Chartreuse Growth Arrow Rockets Diagonally Up-Right!
    PACK_YOUTUBE_THUMBNAIL(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#C8F526');
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(lerp(520, 0, ap(A, 0.0, 0.46)), 0);
      ctx.fillStyle = '#E62E2D';
      ctx.beginPath(); ctx.moveTo(618, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 650); ctx.lineTo(448, 650); ctx.closePath(); ctx.fill();
      ctx.restore();

      if (hasPhoto(bgImg, cfg)) {
        if (!opts || !opts.artOnly) {
          ctx.save();
          ctx.beginPath(); ctx.moveTo(632, 34); ctx.lineTo(1038, 34); ctx.lineTo(1038, 626); ctx.lineTo(486, 626); ctx.closePath(); ctx.clip();
          if (cfg.photoMode === 'contain') drawContainPhoto(ctx, bgImg, 486, 34, 552, 592, 10);
          else if (FA && FA.drawCoverPhoto) FA.drawCoverPhoto(ctx, bgImg, 486, 34, 552, 592);
          ctx.restore();
        }
        ctx.strokeStyle = acc; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(632, 34); ctx.lineTo(1038, 34); ctx.lineTo(1038, 626); ctx.lineTo(486, 626); ctx.closePath(); ctx.stroke();
      } else {
        const arrP = ap(A, 0.14, 0.72, easeOutBack);
        const thrust = A ? Math.sin(t * 3.8) * 16 : 0;
        ctx.save();
        ctx.translate(lerp(-240, 0, arrP) + thrust, lerp(260, 0, arrP) - thrust);
        ctx.fillStyle = acc;
        ctx.beginPath();
        ctx.moveTo(520, 580); ctx.lineTo(860, 210); ctx.lineTo(720, 210); ctx.lineTo(720, 128);
        ctx.lineTo(996, 128); ctx.lineTo(996, 404); ctx.lineTo(914, 404); ctx.lineTo(914, 264); ctx.lineTo(584, 624); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 18px ${MONO}`;
      ctx.fillText(pick(cfg.badge, 'HIGH-CTR CREATOR SYSTEM  ·  16:9 & 9:16').toUpperCase().slice(0, 44), 64, 52);

      const [h1, h2] = splitTitle2(cfg.title, 'RP 0 →', '10 JUTA');
      const maxTW = hasPhoto(bgImg, cfg) ? 460 : 540;
      const p1 = ap(A, 0.18, 0.60, easeOutBack);
      const p2 = ap(A, 0.30, 0.74, easeOutBack);
      const punch = A ? (1 + Math.pow(Math.abs(Math.sin(t * 3.14)), 4) * 0.05) : 1;
      ctx.fillStyle = '#FAF9F5';
      const s1 = fitLine(ctx, h1.toUpperCase(), maxTW, 168, 72, ANTON, 400);
      ctx.save(); ctx.translate(64, 132); ctx.scale(p1, p1); ctx.fillText(h1.toUpperCase(), 0, 0); ctx.restore();
      if (h2) {
        ctx.save(); ctx.translate(64, 132 + Math.round(s1 * 1.04)); ctx.scale(p2 * punch, p2 * punch);
        ctx.fillStyle = acc; fitLine(ctx, h2.toUpperCase(), maxTW + 24, 194, 72, ANTON, 400); ctx.fillText(h2.toUpperCase(), 0, 0);
        ctx.restore();
      }

      const subHead = pick(cfg.sub, 'YouTube & Reels Kit.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.45, 0.90, 22, () => {
        ctx.fillStyle = '#FAF9F5'; fitLine(ctx, subHead, 940, 52, 28, HELV, 800); ctx.fillText(subHead, 64, 694);
        ctx.fillStyle = '#B8B8C0'; ctx.font = `500 22px ${HELV}`;
        ctx.fillText('Komposisi tipografi kontras ekstrem — terbaca dalam 0,2 detik di layar HP.', 64, 774);
      });
      drawFooterLine(ctx, W, 932, 64, pick(cfg.brand, 'KAZEPLAY CREATOR ARCHIVE'), pick(cfg.cta, 'THUMBNAIL 16:9 · REELS · CANVA'), 'rgba(255,255,255,0.22)', '#FAF9F5', acc, A);
      drawLogo(ctx, logoImg, 540, 52, 56);
      addPaperGrain(ctx, W, H, 16, opts);
    },

    // 27. PACK_ESPORTS_TOURNEY — Arena Shards Clash Inward, Voltage Bolt Strikes & Bracket Draws Live!
    PACK_ESPORTS_TOURNEY(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#DC1E32');
      ctx.fillStyle = '#0E0F13'; ctx.fillRect(0, 0, W, H);

      ctx.save(); ctx.translate(lerp(-760, 0, ap(A, 0.0, 0.46)), 0);
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(740, 62); ctx.lineTo(610, 496); ctx.lineTo(0, 560); ctx.closePath(); ctx.fill();
      if (hasPhoto(bgImg, cfg)) {
        if (!opts || !opts.artOnly) {
          ctx.save(); ctx.beginPath(); ctx.moveTo(40, 134); ctx.lineTo(712, 82); ctx.lineTo(592, 478); ctx.lineTo(40, 534); ctx.closePath(); ctx.clip();
          if (FA && FA.drawCoverPhoto) FA.drawCoverPhoto(ctx, bgImg, 36, 78, 684, 464);
          ctx.restore();
        }
      } else {
        const boltFlash = A && Math.sin(t * 9.5) > 0.78 ? '#FAF8F3' : '#0E0F13';
        const jolt = A ? Math.sin(t * 14) * 3.5 : 0;
        ctx.save(); ctx.translate(jolt, -jolt * 0.5);
        ctx.fillStyle = boltFlash;
        ctx.beginPath(); ctx.moveTo(318, 114); ctx.lineTo(486, 114); ctx.lineTo(392, 290); ctx.lineTo(506, 290); ctx.lineTo(256, 514); ctx.lineTo(334, 326); ctx.lineTo(222, 326); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      ctx.save(); ctx.translate(lerp(420, 0, ap(A, 0.08, 0.54)), 0);
      ctx.fillStyle = '#F5F2EB';
      ctx.beginPath(); ctx.moveTo(768, 62); ctx.lineTo(1018, 62); ctx.lineTo(892, 540); ctx.lineTo(640, 540); ctx.closePath(); ctx.fill();
      const b1 = ap(A, 0.28, 0.65);
      const b2 = ap(A, 0.44, 0.80);
      ctx.fillStyle = '#0E0F13';
      ctx.fillRect(732, 168, 120 * b1, 14); ctx.fillRect(712, 260, 120 * b1, 14); ctx.fillRect(838, 168, 14, 106 * b2);
      ctx.fillRect(692, 370, 120 * b1, 14); ctx.fillRect(812, 214, 92 * b2, 14);
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#F5F2EB'; ctx.font = `800 18px ${HELV}`;
      ctx.fillText(pick(cfg.badge, '32 SLOTS  ·  PRIZEPOOL 3 JUTA  ·  MLBB / VALO / FF').toUpperCase().slice(0, 58), 68, 594);
      const [t1, t2] = splitTitle2(cfg.title, 'GARUDA', 'MATCHDAY.');
      drawCutText(ctx, t1, 68, 646, 940, 152, '#F5F2EB', null, null, A, 0.28);
      if (t2) drawCutText(ctx, t2, 68, 790, 940, 134, acc, null, null, A, 0.48);
      drawFooterLine(ctx, W, 960, 68, pick(cfg.brand, 'TOURNAMENT BROADCAST SYSTEM'), pick(cfg.cta, 'OPEN REG · BRACKET · HUD'), 'rgba(245,242,235,0.22)', '#F5F2EB', acc, A);
      drawLogo(ctx, logoImg, W - 84, 72, 60);
      addPaperGrain(ctx, W, H, 18, opts);
    },

    // 28. PACK_OTOMOTIF_BENGKEL — 12-Tooth Industrial Gear Spins Continuously + 8-Bar RPM Gauge Revs Into Redline!
    PACK_OTOMOTIF_BENGKEL(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#E85012');
      ctx.fillStyle = '#181A1F'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#EDEAE2'; ctx.fillRect(72, 72, W - 144, 520);

      if (hasPhoto(bgImg, cfg)) {
        drawSlotPhoto(ctx, bgImg, cfg, 84, 84, W - 168, 496, null, opts);
        ctx.fillStyle = acc; ctx.fillRect(72, 72, 16, 520);
      } else {
        const cx = 336, cy = 332;
        // Live Spinning 12-Tooth Precision Mechanical Gear!
        const gearAng = A ? (t * 1.15 + Math.sin(t * 2.2) * 0.18) : 0;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(gearAng);
        ctx.fillStyle = '#181A1F';
        for (let i = 0; i < 12; i++) {
          ctx.save(); ctx.rotate((i * Math.PI * 2) / 12);
          ctx.fillRect(-20, -196, 40, 48); ctx.restore();
        }
        ctx.beginPath(); ctx.arc(0, 0, 162, 0, Math.PI * 2); ctx.fillStyle = '#181A1F'; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2); ctx.fillStyle = '#EDEAE2'; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
        // Mechanical keyway notch so rotation is visually unmistakable!
        ctx.fillStyle = '#EDEAE2'; ctx.fillRect(-7, -148, 14, 34);
        ctx.restore();

        // Live Revving 8-Bar RPM Tachometer Bouncing Off Redline Limiter!
        const revWave = A ? (0.45 + 0.55 * Math.pow((Math.sin(t * 2.8) + 1) * 0.5, 0.7)) : 1;
        const activeBars = A ? Math.max(2, Math.round(revWave * 8.4)) : 8;
        for (let i = 0; i < 8; i++) {
          const bh = 48 + i * 42;
          const lit = i < activeBars;
          ctx.fillStyle = lit ? (i >= 6 ? acc : '#181A1F') : 'rgba(24,26,31,0.16)';
          ctx.fillRect(584 + i * 44, 484 - bh, 28, bh);
        }
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${MONO}`; ctx.fillText(pick(cfg.badge, 'SPECIFICATION N° 22  ·  AUTO DETAILING & GARAGE').toUpperCase().slice(0, 56), 72, 636);
      const [t1, t2] = splitTitle2(cfg.title, 'Nano Ceramic', '& Tune-Up.');
      ctx.fillStyle = '#EDEAE2';
      const ts = fitLine(ctx, t1, 936, 84, 44, HELV, 800);
      kineticReveal(ctx, A, 0.28, 0.74, 24, () => {
        fitLine(ctx, t1, 936, 84, 44, HELV, 800); ctx.fillText(t1, 72, 678);
        if (t2) { ctx.fillStyle = acc; fitLine(ctx, t2, 936, ts, 44, HELV, 800); ctx.fillText(t2, 72, 678 + Math.round(ts * 1.05)); }
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'BENGKEL · DETAILING · MODIFIKASI'), pick(cfg.cta, 'PRICELIST · BOOKING WA · IG'), 'rgba(237,234,226,0.22)', '#EDEAE2', acc, A);
      drawLogo(ctx, logoImg, W - 84, 84, 60);
      addPaperGrain(ctx, W, H, 16, opts);
    },

    // 29. PACK_BARBER_DISTRO — Comb Teeth Ripple + Crossed Damascus Shears Open & Snip Smoothly Around Brass Pivot!
    PACK_BARBER_DISTRO(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#C99D52');
      ctx.fillStyle = '#141517'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#EFEAE0'; ctx.fillRect(72, 72, 424, 578);

      if (hasPhoto(bgImg, cfg)) {
        drawSlotPhoto(ctx, bgImg, cfg, 84, 84, 400, 554, null, opts);
      } else {
        ctx.fillStyle = '#141517'; ctx.fillRect(148, 152, 272, 54);
        for (let i = 0; i < 11; i++) {
          const toothH = 126 + (A ? Math.sin(t * 4.5 + i * 0.55) * 14 : 0);
          ctx.fillRect(148 + i * 25.5, 206, 13, toothH);
        }
        // Live Snipping Damascus Barber Shears!
        const snip = A ? (0.14 + Math.abs(Math.sin(t * 3.1)) * 0.42) : 0.42;
        ctx.save(); ctx.translate(284, 488);
        ctx.fillStyle = '#141517';
        ctx.save(); ctx.rotate(-snip); ctx.fillRect(-130, -14, 260, 28); ctx.restore();
        ctx.save(); ctx.rotate(snip);  ctx.fillRect(-130, -14, 260, 28); ctx.restore();
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
        ctx.restore();
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'GROOMING ATELIER  ·  TOKYO SPEC').toUpperCase().slice(0, 38), 544, 88);
      const [t1, t2] = splitTitle2(cfg.title, 'Precision Cut', '& Craft.');
      ctx.fillStyle = '#EFEAE0';
      const ts = fitLine(ctx, t1, 464, 82, 42, SERIF, 400, 'italic');
      kineticReveal(ctx, A, 0.16, 0.62, 24, () => {
        fitLine(ctx, t1, 464, 82, 42, SERIF, 400, 'italic'); ctx.fillText(t1, 544, 138);
        if (t2) { fitLine(ctx, t2, 464, ts, 42, SERIF, 400, 'italic'); ctx.fillText(t2, 544, 138 + Math.round(ts * 1.04)); }
      });
      const rows = parsePriceRows(cfg.sub, [
        ['SIGNATURE HAIRCUT', '45K'], ['HOT TOWEL SHAVE', '30K'],
        ['FULL STYLING SET', '65K'], ['POMADE & TONIC', '85K'],
      ]).slice(0, 4);
      rows.forEach(([nm, pr], i) => {
        const y = 368 + i * 70;
        const rp = ap(A, 0.30 + i * 0.10, 0.72 + i * 0.10);
        ctx.fillStyle = 'rgba(239,234,224,0.18)'; ctx.fillRect(544, y, 464 * rp, 1.5);
        kineticReveal(ctx, A, 0.34 + i * 0.10, 0.74 + i * 0.10, 14, () => {
          ctx.fillStyle = '#EFEAE0'; fitLine(ctx, nm, 340, 19, 13, HELV, 700); ctx.fillText(nm, 544, y + 22);
          ctx.textAlign = 'right'; ctx.fillStyle = acc; ctx.font = `800 21px ${MONO}`; ctx.fillText(pr, 1008, y + 21); ctx.textAlign = 'left';
        });
      });
      ctx.fillStyle = '#EFEAE0'; ctx.font = `800 56px ${HELV}`; ctx.fillText(pick(cfg.brand, 'Barber & Distro Kit.').slice(0, 26), 72, 708);
      ctx.fillStyle = '#A8A59E'; ctx.font = `500 22px ${HELV}`; ctx.fillText('Katalog pricelist barbershop, pomade & streetwear siap pakai.', 72, 792);
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'IRON BLADE ATELIER'), pick(cfg.cta, 'PRICELIST · BOOKING · STORY'), 'rgba(239,234,224,0.22)', '#EFEAE0', acc, A);
      drawLogo(ctx, logoImg, W - 84, 72, 56);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 30. PACK_PROPERTI_KOS — Villa Cantilever Glides, Sun Disk Rises, Wooden Louvers Sweep & Pool Reflections Shimmer!
    PACK_PROPERTI_KOS(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#C89B54');
      ctx.fillStyle = '#122620'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(243,239,230,0.08)'; ctx.lineWidth = 1;
      for (let gx = 72; gx <= 1008; gx += 78) { ctx.beginPath(); ctx.moveTo(gx, 96); ctx.lineTo(gx, 594); ctx.stroke(); }
      for (let gy = 96; gy <= 594; gy += 62) { ctx.beginPath(); ctx.moveTo(72, gy); ctx.lineTo(1008, gy); ctx.stroke(); }

      ctx.fillStyle = '#F3EFE6'; ctx.fillRect(72, 118, 936 * ap(A, 0.0, 0.52), 42);

      if (hasPhoto(bgImg, cfg)) {
        drawSlotPhoto(ctx, bgImg, cfg, 72, 160, 936, 354, null, opts);
        ctx.fillStyle = acc; ctx.fillRect(72, 514, 936, 14);
      } else {
        const sunY = 212 + (A ? Math.sin(t * 1.1) * 18 : 0);
        ctx.beginPath(); ctx.arc(876, sunY, 68, 0, Math.PI * 2); ctx.fillStyle = '#254C40'; ctx.fill();
        ctx.fillStyle = '#1E3D33'; ctx.fillRect(118, 160, 444, 336 * ap(A, 0.08, 0.56));
        ctx.fillStyle = acc;       ctx.fillRect(584, 160, 382 * ap(A, 0.16, 0.64), 212);
        ctx.fillStyle = '#122620';
        const lShift = A ? Math.sin(t * 1.8) * 6 : 0;
        for (let i = 0; i < 8; i++) ctx.fillRect(606 + i * 24 + lShift, 184, 8, 164);
        ctx.fillStyle = '#F3EFE6'; ctx.fillRect(820, 184, 122, 164);
        ctx.fillStyle = '#F3EFE6'; ctx.fillRect(172, 216, 152, 280);
        ctx.fillStyle = '#C89B54'; ctx.fillRect(246, 216, 4, 280);
        ctx.fillStyle = '#F3EFE6'; ctx.fillRect(360, 216, 152, 138);
        ctx.fillStyle = '#0B1713'; ctx.fillRect(584, 392, 382, 104);
        ctx.fillStyle = acc; ctx.font = `700 15px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText('TYPE A · 42 m²  ·  FULL FURNISHED  ·  FIBER', 612, 444);
        // Shimmering Infinity Pool Reflection Bars!
        const sh1 = A ? Math.sin(t * 2.2) * 28 : 0;
        const sh2 = A ? Math.cos(t * 2.6) * 24 : 0;
        ctx.fillStyle = '#4B7D6E'; ctx.fillRect(72, 514, 936, 22);
        ctx.fillStyle = 'rgba(243,239,230,0.46)'; ctx.fillRect(172 + sh1, 554, 410, 8); ctx.fillRect(610 - sh1, 554, 340, 8);
        ctx.fillStyle = 'rgba(200,155,84,0.52)'; ctx.fillRect(264 + sh2, 578, 280, 6); ctx.fillRect(692 - sh2, 578, 210, 6);
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'ARCHITECTURAL LIVING  ·  RESIDENCE & KOST EKSKLUSIF').toUpperCase().slice(0, 58), 72, 58);
      const title = pick(cfg.title, 'Private Suites & Villa.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.36, 0.84, 24, () => {
        fitLine(ctx, title, 936, 92, 44, SERIF, 400, 'italic');
        ctx.fillStyle = '#F3EFE6'; ctx.fillText(title, 72, 626);
        ctx.fillStyle = '#B8C4BE'; ctx.font = `500 22px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Mulai Rp 1,8 Jt / Bulan · Full Furnished · WiFi Fiber · Akses 24 Jam'), 936, 2).forEach((ln, i) => ctx.fillText(ln, 72, 748 + i * 36));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'KAZEPLAY ARCHITECTURAL SERIES'), pick(cfg.cta, 'BROSUR · DENAH · CHAT WA'), 'rgba(243,239,230,0.22)', '#F3EFE6', acc, A);
      drawLogo(ctx, logoImg, W - 84, 56, 56);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 31. PACK_AGENCY_WHITELABEL — 3 Titanium Monolith Slabs Cascade & Glide In 3D Depth Parallax!
    PACK_AGENCY_WHITELABEL(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#D4A94E');
      ctx.fillStyle = '#111215'; ctx.fillRect(0, 0, W, H);
      [[72, 118, 660, 224, '#1F2128', '#343844', '01  UNDANGAN WEB /U', '0% FOOTER BRANDING'],
       [192, 260, 680, 224, '#2A2D36', '#464B59', '02  QR MENU KAFE /M', 'CUSTOM LOGO KLIEN'],
       [324, 402, 684, 224, '#D8D4CA', acc,       '03  EXPORT PDF & PPTX', 'ATAS NAMA STUDIO KAMU']].forEach(([x, y, w, h, bgc, lineC, k, v], i) => {
        const sp = ap(A, i * 0.16, 0.56 + i * 0.16, easeOutExpo);
        const px = A ? (lerp(-180, 0, sp) + Math.sin(t * 1.6 + i * 1.2) * 14) : 0;
        const py = A ? Math.cos(t * 1.4 + i) * 5 : 0;
        ctx.save(); ctx.translate(px, py);
        ctx.fillStyle = bgc; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = lineC; ctx.fillRect(x, y, w, 6);
        if (!opts || !opts.artOnly) {
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillStyle = i === 2 ? '#111215' : acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(k, x + 36, y + 36);
          ctx.fillStyle = i === 2 ? '#111215' : '#FAF8F3'; ctx.font = `800 34px ${HELV}`; ctx.fillText(v, x + 36, y + 76);
        }
        ctx.restore();
      });

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'B2B WHITE-LABEL INFRASTRUCTURE  ·  UNLIMITED KLIEN').toUpperCase().slice(0, 56), 72, 56);
      const [t1, t2] = splitTitle2(cfg.title, 'Studio Kamu.', 'Tanpa Branding.');
      kineticReveal(ctx, A, 0.40, 0.86, 24, () => {
        ctx.fillStyle = '#FAF8F3'; fitLine(ctx, t1, 560, 72, 38, HELV, 800); ctx.fillText(t1, 72, 678);
        if (t2) { ctx.fillStyle = acc; fitLine(ctx, t2, 560, 78, 38, SERIF, 400, 'italic'); ctx.fillText(t2, 72, 760); }
        ctx.textAlign = 'right'; ctx.fillStyle = '#FAF8F3'; ctx.font = `800 44px ${HELV}`; ctx.fillText(pick(cfg.cta, 'Rp 149.000').split('/')[0].trim(), W - 72, 710);
        ctx.fillStyle = '#9CA3AF'; ctx.font = `600 18px ${MONO}`; ctx.fillText('/ 30 HARI · 0% BAGI HASIL', W - 72, 770);
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'AGENSI · WEDDING ORGANIZER · PERCETAKAN'), 'LISENSI KOMERSIAL B2B', 'rgba(255,255,255,0.20)', '#FAF8F3', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 56);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 32. PACK_SULTAN_ALL_ACCESS — 4 Master Pillars Slam In Sequence + Golden Master Key Turns & Slides!
    PACK_SULTAN_ALL_ACCESS(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#E6B33D');
      ctx.fillStyle = '#0A241A'; ctx.fillRect(0, 0, W, H);
      [[72, 118, 222, 340, '#F5F1E8', '#0A241A', '42+', 'SISTEM\nDESAIN'],
       [312, 118, 222, 340, acc,       '#0A241A', '9',   'PRO\nTOOLS'],
       [552, 118, 222, 340, '#D9381E', '#F5F1E8', '4',   'LIVE\nWEBSITE'],
       [792, 118, 216, 340, '#164633', '#F5F1E8', '30',  'HARI\nPENUH']].forEach(([x, y, w, h, bgc, fg, num, lbl], i) => {
        const p = ap(A, i * 0.11, 0.52 + i * 0.11, easeOutBack);
        const bob = A ? Math.sin(t * 2.4 + i * 0.9) * 7 : 0;
        ctx.save(); ctx.translate(x + w / 2, y + h / 2 + bob); ctx.scale(p, p); ctx.translate(-(x + w / 2), -(y + h / 2));
        ctx.fillStyle = bgc; ctx.fillRect(x, y, w, h);
        if (!opts || !opts.artOnly) {
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillStyle = fg; ctx.font = `400 124px ${ANTON}`; ctx.fillText(num, x + 22, y + 28);
          ctx.font = `800 22px ${HELV}`;
          lbl.split('\n').forEach((ln, idx) => ctx.fillText(ln, x + 24, y + 232 + idx * 28));
        }
        ctx.restore();
      });
      // Sliding & Locking Master Key!
      const keyX = A ? (lerp(-240, 0, ap(A, 0.36, 0.84, easeOutBack)) + Math.sin(t * 2.1) * 14) : 0;
      ctx.save(); ctx.translate(keyX, 0);
      ctx.fillStyle = '#F5F1E8'; ctx.fillRect(72, 496, W - 144, 20);
      ctx.beginPath(); ctx.arc(136, 506, 36, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
      ctx.beginPath(); ctx.arc(136, 506, 14, 0, Math.PI * 2); ctx.fillStyle = '#0A241A'; ctx.fill();
      ctx.fillStyle = acc; ctx.fillRect(928, 516, 22, 34); ctx.fillRect(974, 516, 22, 52);
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(pick(cfg.badge, 'KAZEPLAY PRO PASS  ·  ALL-IN-ONE ACCESS KEY').toUpperCase().slice(0, 56), 72, 56);
      const [t1, t2] = splitTitle2(cfg.title, 'Satu akses.', 'Tiga puluh hari.');
      kineticReveal(ctx, A, 0.42, 0.88, 24, () => {
        ctx.fillStyle = '#F5F1E8'; fitLine(ctx, t1, 560, 84, 42, HELV, 800); ctx.fillText(t1, 72, 588);
        if (t2) { ctx.fillStyle = acc; fitLine(ctx, t2, 560, 92, 44, SERIF, 400, 'italic'); ctx.fillText(t2, 72, 682); }
        ctx.fillStyle = '#F5F1E8'; ctx.font = `800 54px ${HELV}`; ctx.textAlign = 'right'; ctx.fillText(pick(cfg.cta, 'Rp 49.000').split('/')[0].trim(), W - 72, 646);
        ctx.fillStyle = '#A7C4B5'; ctx.font = `600 18px ${MONO}`; ctx.fillText('TANPA AUTO-DEBIT · QRIS', W - 72, 718);
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'BUKA SEMUA 42+ KARYA · LINTAS HP & LAPTOP'), 'PRO PASS · 30 HARI', 'rgba(245,241,232,0.22)', '#F5F1E8', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 56);
      addPaperGrain(ctx, W, H, 15, opts);
    },

    // 33. PACK_FREE_STARTER — Bauhaus 00 Block, Terracotta Circle, Forest Triangle & Ochre Pillar Assemble & Breathe!
    PACK_FREE_STARTER(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const A = opts && opts.anim;
      const t = at(A);
      const acc = accOf(cfg, '#C84B28');
      ctx.fillStyle = '#F4EFE4'; ctx.fillRect(0, 0, W, H);
      const b1 = ap(A, 0.0, 0.50, easeOutBack);
      ctx.save(); ctx.translate(304, 324); ctx.scale(b1, b1); ctx.translate(-304, -324);
      ctx.fillStyle = '#103A2B'; ctx.fillRect(72, 118, 464, 412);
      if (hasPhoto(bgImg, cfg)) {
        drawSlotPhoto(ctx, bgImg, cfg, 84, 130, 440, 388, null, opts);
      } else {
        const z00 = A ? (1 + Math.sin(t * 2.2) * 0.04) : 1;
        ctx.save(); ctx.translate(304, 338); ctx.scale(z00, z00);
        ctx.fillStyle = '#F4EFE4'; ctx.font = `400 264px ${ANTON}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('00', 0, 0);
        ctx.restore();
      }
      ctx.restore();

      const cP = ap(A, 0.14, 0.62, easeOutBack);
      const cBob = A ? Math.sin(t * 2.6) * 10 : 0;
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(778, 224 + cBob, 106 * cP, 0, Math.PI * 2); ctx.fill();

      const triP = ap(A, 0.24, 0.72, easeOutBack);
      ctx.save(); ctx.translate(778, 530); ctx.scale(triP, triP); ctx.translate(-778, -530);
      ctx.fillStyle = '#103A2B';
      ctx.beginPath(); ctx.moveTo(672, 530); ctx.lineTo(884, 530); ctx.lineTo(778, 352); ctx.closePath(); ctx.fill();
      ctx.restore();

      const barP = ap(A, 0.30, 0.78);
      ctx.fillStyle = '#E3A82B'; ctx.fillRect(916, 118 + 412 * (1 - barP), 92, 412 * barP);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#103A2B'; ctx.font = `800 17px ${MONO}`; ctx.fillText(pick(cfg.badge, 'OPEN ARCHIVE  ·  GRATIS RP 0  ·  0% WATERMARK').toUpperCase().slice(0, 56), 72, 56);
      ctx.fillStyle = '#103A2B'; ctx.fillRect(72, 574, (W - 144) * ap(A, 0.35, 0.80), 6);
      const title = pick(cfg.title, 'Starter Specimen.').replace(/\n/g, ' ');
      kineticReveal(ctx, A, 0.40, 0.86, 26, () => {
        fitLine(ctx, title, 936, 84, 42, HELV, 800);
        ctx.fillStyle = '#103A2B'; ctx.fillText(title, 72, 608);
        ctx.fillStyle = '#4A524D'; ctx.font = `500 23px ${HELV}`;
        wrapClean(ctx, pick(cfg.sub, 'Uji langsung kualitas Studio KAZEPLAY di browser HP & Laptop. Export PNG HD & Canva Editable (.PPTX) gratis tanpa login.'), 936, 2).forEach((ln, i) => ctx.fillText(ln, 72, 720 + i * 38));
      });
      drawFooterLine(ctx, W, 932, 72, pick(cfg.brand, 'TEST DRIVE STUDIO · TANPA WATERMARK'), pick(cfg.cta, 'GRATIS RP 0 · COBA SEKARANG'), '#103A2B', '#103A2B', acc, A);
      drawLogo(ctx, logoImg, W - 84, 52, 56);
      addPaperGrain(ctx, W, H, 14, opts);
    },
  };

  root.KazeLegendsArt = {
    drawers: DRAWERS,
    listSkus: () => Object.keys(DRAWERS),
  };
})(typeof window !== 'undefined' ? window : globalThis);
