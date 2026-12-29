// KAZEPLAY All-42 Live 12-Legends Motion Graphics Studio & Video Exporter (`web/studio_motion_all42.js`)
// Gives EVERY SINGLE ONE of the 42 catalog designs its OWN real 60fps kinetic motion graphic
// synthesized from the 12 Masters' true motion grammar (Paul Rand, Saul Bass, Massimo Vignelli,
// Paula Scher, Dieter Rams, Herry Dim x Monez Nusantara) + real-time 120 BPM Web Audio synth
// + 1-click Full HD Video Export (protected by cryptographic license & archival watermark mesh)!
(function (root) {
  const HELV = '"Inter", "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif';
  const ANTON = '"Anton", "Syne", sans-serif';
  const SERIF = '"Instrument Serif", Georgia, serif';
  const MONO = '"JetBrains Mono", monospace';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => clamp((t - a) / Math.max(0.0001, b - a), 0, 1);
  const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOutBack = (x) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  const SCHOOL_MAP = {
    PACK_BRAND_KIT_UMKM: 'paul_rand',
    PACK_FREE_STARTER: 'paul_rand',
    PACK_WORKSHEET_ANAK: 'paul_rand',
    PACK_SULTAN_ALL_ACCESS: 'paul_rand',
    PACK_ULANG_TAHUN_PARTY: 'paul_rand',

    PACK_PENSI_PEMUDA: 'saul_bass',
    PACK_ESPORTS_TOURNEY: 'saul_bass',
    PACK_IMLEK_2027: 'saul_bass',
    PACK_HARBOLNAS_SALE: 'saul_bass',

    PACK_CV_ATS_PRO: 'vignelli',
    PACK_PROPOSAL_SPONSOR: 'vignelli',
    PACK_STUDENT_PPT_CV: 'vignelli',
    PACK_WISUDA_GRAD: 'vignelli',
    PACK_PROPERTI_KOS: 'vignelli',
    PACK_LEBARAN_2027: 'vignelli',
    PACK_IDUL_ADHA_SANTRI: 'vignelli',
    PACK_MEDIA_KIT_INFLUENCER: 'vignelli',

    PACK_SHOPEE_TIKTOK_FRAME: 'paula_scher',
    PACK_YOUTUBE_THUMBNAIL: 'paula_scher',
    PACK_NEWYEAR_2027: 'paula_scher',
    PACK_MERDEKA_82: 'paula_scher',

    PACK_BUDGET_PLANNER: 'dieter_rams',
    PACK_OTOMOTIF_BENGKEL: 'dieter_rams',
    PACK_BARBER_DISTRO: 'dieter_rams',
    PACK_AGENCY_WHITELABEL: 'dieter_rams',
    PACK_BIMBEL_WEBINAR: 'dieter_rams',
    PACK_BEAUTY_SKINCARE: 'dieter_rams',
    PACK_UMKM_CAFE: 'dieter_rams',
    PACK_WEB_UMKM_CAFE: 'dieter_rams',
    PACK_WEB_PORTFOLIO_EVENT: 'dieter_rams',
    PACK_WEB_ESPORTS_HUB: 'dieter_rams',
    PACK_WEB_LINK_BIO: 'dieter_rams',

    PACK_NYEPI_GALUNGAN: 'nusantara',
    PACK_RAMADHAN_2027: 'nusantara',
    PACK_WAISAK_VESAK: 'nusantara',
    PACK_DEEPAVALI_DIWALI: 'nusantara',
    PACK_KARTINI_GURU_IBU: 'nusantara',
    PACK_PASKAH_EASTER: 'nusantara',
    PACK_VALENTINE_2027: 'nusantara',
    PACK_UNDANGAN_NIKAH: 'nusantara',
    PACK_AQIQAH_KHITANAN: 'nusantara',
    PACK_NATAL_YEAREND: 'nusantara',
  };

  const SCHOOL_LABELS = {
    paul_rand: 'Paul Rand × Thinking*Room (Modular Prism)',
    saul_bass: 'Saul Bass × Sciencewerk (Cut-Paper Ribbon)',
    vignelli: 'Massimo Vignelli × Nusae (Swiss Unigrid)',
    paula_scher: 'Paula Scher × Sagmeister (Diagonal Kinetic)',
    dieter_rams: 'Dieter Rams × TableSix (Linear Detent)',
    nusantara: 'Herry Dim × Monez Bali (Nusantara Gate)',
  };

  function schoolForSku(sku) {
    return SCHOOL_MAP[String(sku || '').toUpperCase()] || 'paul_rand';
  }

  function isHexDark(hex) {
    const h = String(hex || '#141413').replace('#', '').trim();
    if (h.length !== 6) return true;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 138;
  }

  function drawMaskedText(ctx, text, x, y, maxW, lineH, fontStr, col, p, align) {
    const cp = clamp(p, 0, 1);
    if (cp <= 0.005) return;
    const e = easeOutExpo(cp);
    ctx.save();
    ctx.beginPath();
    ctx.rect(align === 'center' ? x - maxW / 2 - 20 : x - 20, y - 6, maxW + 40, lineH + 16);
    ctx.clip();
    ctx.fillStyle = col;
    ctx.font = fontStr;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    let drawTxt = String(text || '');
    while (drawTxt.length > 6 && ctx.measureText(drawTxt).width > maxW) drawTxt = drawTxt.slice(0, -1);
    ctx.fillText(drawTxt, x, y + lerp(lineH + 14, 0, e));
    ctx.restore();
  }

  function drawArchivalWM(ctx, x, y, w, h) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x + w / 2, y + h / 2);
    const span = Math.hypot(w, h) * 0.65;
    const gap = Math.max(64, Math.round(Math.min(w, h) * 0.22));
    for (const ang of [-0.52, 0.52]) {
      ctx.save(); ctx.rotate(ang); ctx.beginPath();
      for (let p = -span; p <= span; p += gap) { ctx.moveTo(-span, p); ctx.lineTo(span, p); }
      ctx.lineWidth = 1.15; ctx.strokeStyle = 'rgba(0,0,0,0.19)'; ctx.stroke();
      ctx.lineWidth = 0.7; ctx.strokeStyle = 'rgba(212,184,134,0.25)'; ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(-0.46);
    const fs = Math.max(11, Math.round(Math.min(w, h) * 0.028));
    ctx.font = `700 ${fs}px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const stepY = Math.max(96, Math.round(Math.min(w, h) * 0.28));
    const stepX = Math.max(210, Math.round(Math.min(w, h) * 0.56));
    for (let yy = -span; yy <= span; yy += stepY) {
      for (let xx = -span; xx <= span; xx += stepX) {
        const txt = 'KAZEPLAY · MOTION PREVIEW';
        ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(14,14,16,0.34)'; ctx.strokeText(txt, xx, yy);
        ctx.fillStyle = 'rgba(245,240,230,0.27)'; ctx.fillText(txt, xx, yy);
      }
    }
    ctx.restore();
  }

  function drawPrismMark(ctx, cx, cy, sz, fg, acc) {
    ctx.save(); ctx.translate(cx, cy);
    const s = sz / 100;
    ctx.fillStyle = fg;
    ctx.fillRect(-44 * s, -46 * s, 24 * s, 92 * s);
    ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.lineTo(34 * s, -46 * s); ctx.lineTo(44 * s, -46 * s); ctx.lineTo(44 * s, -24 * s); ctx.lineTo(8 * s, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = acc;
    ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.lineTo(8 * s, 0); ctx.lineTo(44 * s, 24 * s); ctx.lineTo(44 * s, 46 * s); ctx.lineTo(34 * s, 46 * s); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ==================== CORE 10-SECOND LOOP MOTION FRAME RENDERER FOR ALL 42 DESIGNS ====================
  function renderFrame(ctx, W, H, tRaw, opts) {
    const dur = 10.0;
    const t = ((tRaw % dur) + dur) % dur;
    const S = Math.min(W, H) / 1080;
    const sku = String((opts && opts.sku) || 'PACK_BRAND_KIT_UMKM').toUpperCase();
    const spec = (root.KazeCorporateSpecs && root.KazeCorporateSpecs.get(sku)) || null;
    const pal = (spec && spec.palette && spec.palette.length)
      ? spec.palette.map((c) => c.hex)
      : ['#F4EFE6', '#141413', '#B84224', '#E3A82B'];
    const bgHex = pal[0] || '#F4EFE6';
    const dark = isHexDark(bgHex);
    const fgHex = dark ? '#F4EFE6' : '#141413';
    const accHex = (opts && opts.accent) || pal[2] || pal[1] || '#B84224';
    const acc2Hex = pal[3] || '#E3A82B';
    const school = (opts && opts.school && opts.school !== 'auto') ? opts.school : schoolForSku(sku);

    const title = String((opts && opts.title) || (spec && spec.sku) || sku).replace(/\n/g, ' ').trim();
    const badge = String((opts && opts.badge) || (spec && spec.agencyRef) || 'KAZEPLAY 12-LEGENDS MOTION').trim().toUpperCase();
    const cta = String((opts && opts.cta) || 'KAZEPLAY.VERCEL.APP').trim().toUpperCase();
    const brand = String((opts && opts.brand) || 'KAZEPLAY DESIGN HOUSE').trim().toUpperCase();
    const unlocked = Boolean(opts && opts.unlocked);
    const artSource = opts && opts.artSource; // Canvas or Image of the LIVE edited design!

    // Background Ground
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);

    // Subtle school-themed living background geometry (zero AI glow!)
    if (school === 'vignelli') {
      ctx.strokeStyle = dark ? 'rgba(244,239,230,0.08)' : 'rgba(20,20,19,0.08)';
      ctx.lineWidth = Math.max(1, 1.4 * S);
      for (let i = 1; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo((W / 6) * i, 0); ctx.lineTo((W / 6) * i, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, (H / 6) * i); ctx.lineTo(W, (H / 6) * i); ctx.stroke();
      }
      ctx.fillStyle = accHex;
      ctx.fillRect(0, 0, Math.round(18 * S), H * easeOutExpo(seg(t, 0, 0.7)));
    } else if (school === 'paula_scher') {
      ctx.fillStyle = accHex;
      ctx.globalAlpha = 0.16;
      const diagShift = Math.sin(t * 0.9) * 32 * S;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.34 + diagShift); ctx.lineTo(W, H * 0.16 - diagShift);
      ctx.lineTo(W, H * 0.62 - diagShift); ctx.lineTo(0, H * 0.80 + diagShift);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (school === 'nusantara') {
      // Subtle slowly rotating 16-ray Surya Majapahit halo in background
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(t * 0.18);
      ctx.globalAlpha = dark ? 0.12 : 0.10;
      for (let i = 0; i < 16; i++) {
        ctx.rotate((Math.PI * 2) / 16);
        ctx.fillStyle = i % 2 === 0 ? accHex : acc2Hex;
        ctx.beginPath(); ctx.moveTo(0, -140 * S); ctx.lineTo(18 * S, -520 * S); ctx.lineTo(-18 * S, -520 * S); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    // ACT 1 (0.0 .. 1.9s): Master Kinetic Opening Title Card
    if (t < 1.9) {
      const p = easeOutExpo(seg(t, 0, 0.65));
      const exitP = easeInOutCubic(seg(t, 1.45, 1.9));
      const pad = Math.round(72 * S);

      if (school === 'saul_bass') {
        // Clean 4-band Saul Bass theater ribbon opening (ribbons close then part cleanly — ZERO text garble!)
        const closeP = easeInOutCubic(seg(t, 0, 0.45));
        const openP = easeOutExpo(seg(t, 0.60, 1.25));
        if (t >= 0.48) {
          drawMaskedText(ctx, badge, W / 2, H / 2 - 96 * S, W - pad * 2, 28 * S, `700 ${Math.round(18 * S)}px ${MONO}`, accHex, seg(t, 0.66, 1.08), 'center');
          drawMaskedText(ctx, title.toUpperCase(), W / 2, H / 2 - 44 * S, W - pad * 2, 118 * S, `400 ${Math.round(108 * S)}px ${ANTON}`, fgHex, seg(t, 0.72, 1.20), 'center');
        }
        const cols = [accHex, acc2Hex, dark ? '#F4EFE6' : '#141413', pal[1] || '#1B4965'];
        const bh = H / 4 + 2;
        cols.forEach((c, i) => {
          const dirX = i % 2 === 0 ? 1 : -1;
          const dirY = i < 2 ? -1 : 1;
          const bx = dirX * lerp(-W, 0, closeP);
          const by = i * (H / 4) + dirY * lerp(0, H * 0.56, openP);
          ctx.fillStyle = c; ctx.fillRect(bx, by, W, bh);
        });
      } else {
        ctx.save();
        ctx.globalAlpha = 1 - exitP;
        if (school === 'paul_rand') {
          drawPrismMark(ctx, W / 2, H / 2 - 140 * S, 116 * S * clamp(easeOutBack(seg(t, 0, 0.55)), 0, 1.08), fgHex, accHex);
        } else if (school === 'dieter_rams') {
          const bw = W - pad * 2;
          ctx.fillStyle = dark ? '#2A2B30' : '#D6D2C9'; ctx.fillRect(pad, H / 2 + 96 * S, bw, 18 * S);
          ctx.fillStyle = accHex; ctx.fillRect(pad, H / 2 + 96 * S, bw * p, 18 * S);
        } else if (school === 'nusantara') {
          // Parting twin Candi Bentar architectural silhouette
          const spread = lerp(18 * S, W * 0.46, p);
          ctx.fillStyle = accHex; ctx.globalAlpha = (1 - exitP) * 0.25;
          [-1, 1].forEach((d) => {
            ctx.fillRect(W / 2 + d * spread, H * 0.22, d * 120 * S, H * 0.56);
          });
          ctx.globalAlpha = 1 - exitP;
        }
        ctx.fillStyle = accHex; ctx.fillRect(pad, H / 2 - 74 * S, (W - pad * 2) * p, Math.max(2, 4 * S));
        drawMaskedText(ctx, badge, pad, H / 2 - 110 * S, W - pad * 2, 26 * S, `700 ${Math.round(17 * S)}px ${MONO}`, accHex, seg(t, 0.1, 0.55), 'left');
        drawMaskedText(ctx, title, pad, H / 2 - 48 * S, W - pad * 2, 104 * S, `800 ${Math.round(86 * S)}px ${HELV}`, fgHex, seg(t, 0.18, 0.68), 'left');
        drawMaskedText(ctx, SCHOOL_LABELS[school] || '12-LEGENDS MOTION SYSTEM', pad, H / 2 + 54 * S, W - pad * 2, 34 * S, `italic 400 ${Math.round(30 * S)}px ${SERIF}`, dark ? '#C8C4BA' : '#524E47', seg(t, 0.36, 0.85), 'left');
        ctx.restore();
      }
      return;
    }

    // ACT 2 & 3 (1.9 .. 8.3s): LIVE EDITED DESIGN HERO SHOWCASE + SCHOOL MOTION ACCENTS!
    if (t < 8.3) {
      const lt = t - 1.9;
      const enterP = easeOutExpo(seg(lt, 0, 0.65));
      const exitP = easeInOutCubic(seg(lt, 5.9, 6.4));
      const isWide = W > H * 1.25;
      const isTall = H > W * 1.25;

      // Compute clean hero stage geometry per aspect ratio (1:1, 9:16, 16:9!)
      let ax, ay, aw, ah;
      if (isWide) {
        ah = Math.round(H * 0.76);
        aw = ah;
        ax = Math.round(W * 0.52);
        ay = Math.round((H - ah) / 2);
      } else if (isTall) {
        aw = Math.round(W * 0.84);
        ah = aw;
        ax = Math.round((W - aw) / 2);
        ay = Math.round(H * 0.22);
      } else {
        aw = Math.round(W * 0.78);
        ah = aw;
        ax = Math.round((W - aw) / 2);
        ay = Math.round(H * 0.09);
      }

      // Subtle living motion breath (zoom + gentle kinetic settle)
      const floatY = Math.sin(lt * 1.7) * 7 * S;
      const zoom = lerp(0.95, 1.0, enterP) + Math.sin(lt * 0.85) * 0.012;

      // Draw Artwork with Sharp Architectural Shutter Wipe + Crisp Drop Shadow!
      ctx.save();
      ctx.globalAlpha = 1 - exitP;
      ctx.translate(ax + aw / 2, ay + ah / 2 + floatY);
      ctx.scale(zoom, zoom);
      ctx.translate(-(ax + aw / 2), -(ay + ah / 2));

      // Shutter Clip Reveal matched to design school
      ctx.save();
      ctx.beginPath();
      if (school === 'nusantara') {
        const hw = (aw / 2) * enterP;
        ctx.rect(ax + aw / 2 - hw - 14, ay - 14, hw * 2 + 28, ah + 28);
      } else if (school === 'vignelli' || school === 'dieter_rams') {
        ctx.rect(ax - 14, ay - 14, aw * enterP + 28, ah + 28);
      } else {
        ctx.rect(ax - 14, ay + ah * (1 - enterP) - 14, aw + 28, ah * enterP + 28);
      }
      ctx.clip();

      // Solid offset museum print shadow
      ctx.fillStyle = dark ? 'rgba(0,0,0,0.48)' : 'rgba(20,20,19,0.22)';
      ctx.fillRect(ax + 14 * S, ay + 14 * S, aw, ah);

      if (artSource) {
        const sw = artSource.naturalWidth || artSource.width || 1;
        const sh = artSource.naturalHeight || artSource.height || 1;
        const sc = Math.min(aw / sw, ah / sh);
        const dw = sw * sc, dh = sh * sc;
        ctx.fillStyle = bgHex; ctx.fillRect(ax, ay, aw, ah);
        ctx.drawImage(artSource, ax + (aw - dw) / 2, ay + (ah - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = '#141413'; ctx.fillRect(ax, ay, aw, ah);
      }

      // Enforce Archival Anti-Rip Watermark Mesh whenever license is NOT unlocked (avoid muddy double-mesh if studioCanvas already stamped it)
      if (!unlocked && !(opts && opts.alreadyWatermarked)) drawArchivalWM(ctx, ax, ay, aw, ah);

      ctx.strokeStyle = fgHex; ctx.lineWidth = Math.max(2, 3 * S);
      ctx.strokeRect(ax, ay, aw, ah);
      ctx.restore();
      ctx.restore();

      // School-specific Kinetic Companion Info (Left column on 16:9, Bottom Editorial Bar on 1:1 & 9:16!)
      ctx.save();
      ctx.globalAlpha = 1 - exitP;
      if (isWide) {
        const lx = Math.round(W * 0.055), lw = Math.round(W * 0.41);
        drawMaskedText(ctx, badge, lx, ay + 12 * S, lw, 24 * S, `700 ${Math.round(16 * S)}px ${MONO}`, accHex, seg(lt, 0.12, 0.55), 'left');
        ctx.fillStyle = fgHex; ctx.fillRect(lx, ay + 48 * S, lw * enterP, Math.max(2, 4 * S));
        drawMaskedText(ctx, title, lx, ay + 74 * S, lw, 84 * S, `800 ${Math.round(70 * S)}px ${HELV}`, fgHex, seg(lt, 0.18, 0.68), 'left');
        if (spec && spec.philosophy) {
          ctx.fillStyle = dark ? '#C8C4BA' : '#4E4A42';
          ctx.font = `italic 400 ${Math.round(30 * S)}px ${SERIF}`;
          const ws = spec.philosophy.split(' '); let ln = '', ly = ay + 180 * S, lines = 0;
          for (const w of ws) {
            if (ctx.measureText(ln + ' ' + w).width > lw && ln) {
              if (lines < 3) drawMaskedText(ctx, ln, lx, ly, lw, 38 * S, `italic 400 ${Math.round(30 * S)}px ${SERIF}`, dark ? '#C8C4BA' : '#4E4A42', seg(lt, 0.30 + lines * 0.1, 0.78 + lines * 0.1), 'left');
              ln = w; ly += 40 * S; lines++;
            } else ln = ln ? ln + ' ' + w : w;
          }
          if (ln && lines < 3) drawMaskedText(ctx, ln, lx, ly, lw, 38 * S, `italic 400 ${Math.round(30 * S)}px ${SERIF}`, dark ? '#C8C4BA' : '#4E4A42', seg(lt, 0.30 + lines * 0.1, 0.78 + lines * 0.1), 'left');
        }
        // Animated Pantone ink swatch chips stamping sequentially!
        const swY = ay + ah - 156 * S;
        pal.slice(0, 5).forEach((hx, i) => {
          const sp = clamp(easeOutBack(seg(lt, 0.55 + i * 0.12, 0.90 + i * 0.12)), 0, 1.06);
          if (sp <= 0.01) return;
          const sz = Math.round(44 * S);
          ctx.save(); ctx.translate(lx + i * (sz + 12 * S) + sz / 2, swY + sz / 2); ctx.scale(sp, sp);
          ctx.fillStyle = hx; ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
          ctx.strokeStyle = fgHex; ctx.lineWidth = 1.5; ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        });
        // Animated CTA Pill Bar
        const ctaP = easeOutExpo(seg(lt, 1.1, 1.65));
        ctx.fillStyle = accHex; ctx.fillRect(lx, ay + ah - 74 * S, Math.round(380 * S) * ctaP, Math.round(58 * S));
        drawMaskedText(ctx, cta, lx + 20 * S, ay + ah - 56 * S, 340 * S, 26 * S, `800 ${Math.round(18 * S)}px ${MONO}`, isHexDark(accHex) ? '#FAF8F3' : '#141413', seg(lt, 1.25, 1.75), 'left');
      } else {
        // Clean Architectural Bottom Kinetic Strip (1:1 Feed & 9:16 Reels)
        const by = ay + ah + Math.round((isTall ? 64 : 26) * S);
        const bw = aw;
        ctx.fillStyle = fgHex; ctx.fillRect(ax, by, bw * enterP, Math.max(2, 3 * S));
        drawMaskedText(ctx, title, ax, by + 16 * S, Math.max(120 * S, bw - 148 * S), 56 * S, `800 ${Math.round((isTall ? 52 : 38) * S)}px ${HELV}`, fgHex, seg(lt, 0.22, 0.72), 'left');
        // Live dancing equalizer or calibrated proportion bar
        if (school === 'saul_bass') {
          for (let i = 0; i < 6; i++) {
            const bh = (14 + Math.abs(Math.sin(t * Math.PI * 4 + i * 0.8)) * 32) * S;
            ctx.fillStyle = i % 2 === 0 ? accHex : fgHex;
            ctx.fillRect(ax + bw - (6 - i) * 16 * S, by + 56 * S - bh, 10 * S, bh);
          }
        } else {
          // Animated Pantone swatch strip right-aligned
          pal.slice(0, 4).forEach((hx, i) => {
            const sp = clamp(easeOutBack(seg(lt, 0.5 + i * 0.1, 0.85 + i * 0.1)), 0, 1.05);
            const sz = Math.round(24 * S);
            ctx.save(); ctx.translate(ax + bw - (4 - i) * (sz + 6 * S) + sz / 2, by + 32 * S); ctx.scale(sp, sp);
            ctx.fillStyle = hx; ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
            ctx.strokeStyle = fgHex; ctx.lineWidth = 1; ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
            ctx.restore();
          });
        }
        drawMaskedText(ctx, `${brand}  ·  ${cta}`, ax, by + Math.round((isTall ? 88 : 66) * S), bw, 24 * S, `700 ${Math.round((isTall ? 19 : 15) * S)}px ${MONO}`, accHex, seg(lt, 0.48, 0.95), 'left');
        if (isTall && spec && spec.philosophy) {
          drawMaskedText(ctx, spec.philosophy.slice(0, 74) + '...', ax, by + 136 * S, bw, 36 * S, `italic 400 ${Math.round(30 * S)}px ${SERIF}`, dark ? '#C8C4BA' : '#524E47', seg(lt, 0.72, 1.2), 'left');
        }
      }
      ctx.restore();
      return;
    }

    // ACT 4 (8.3 .. 10.0s): Crisp Architectural Brand Colophon!
    const ot = t - 8.3;
    const p = easeOutBack(seg(ot, 0, 0.52));
    const p2 = easeOutExpo(seg(ot, 0.25, 0.78));
    ctx.fillStyle = dark ? '#111215' : '#F4EFE6';
    ctx.fillRect(0, 0, W, H);
    const cFg = dark ? '#F4EFE6' : '#141413';
    drawPrismMark(ctx, W / 2, H / 2 - 90 * S, 112 * S * clamp(p, 0, 1.06), cFg, accHex);
    ctx.fillStyle = accHex; ctx.fillRect(W / 2 - 190 * S * p2, H / 2 + 8 * S, 380 * S * p2, Math.max(2, 4 * S));
    drawMaskedText(ctx, brand, W / 2, H / 2 + 28 * S, W - 120 * S, 54 * S, `800 ${Math.round(44 * S)}px ${HELV}`, cFg, seg(ot, 0.22, 0.72), 'center');
    drawMaskedText(ctx, cta, W / 2, H / 2 + 88 * S, W - 120 * S, 28 * S, `700 ${Math.round(18 * S)}px ${MONO}`, accHex, seg(ot, 0.42, 0.92), 'center');
  }

  // ==================== REAL-TIME 120 BPM JAZZ-PERCUSSIVE WEB AUDIO SYNTH ====================
  let audioCtx = null;
  let audioDest = null;
  let audioTimer = null;
  let audioMuted = false;

  function playBeatNote(ctx, dest, step) {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.18, now);
    master.connect(dest);

    // Warm upright bass pluck on beats (120 BPM -> 250ms 8th notes)
    const bassFreqs = [110, 0, 130.8, 0, 146.8, 0, 130.8, 123.5];
    const bf = bassFreqs[step % bassFreqs.length];
    if (bf) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bf, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.45, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g); g.connect(master);
      osc.start(now); osc.stop(now + 0.26);
    }

    // Rosewood vibraphone/marimba chord hit on beat 0 & 4
    if (step % 4 === 0) {
      const chords = [[261.6, 329.6, 392.0], [293.7, 349.2, 440.0], [246.9, 329.6, 392.0], [220.0, 261.6, 329.6]];
      const ch = chords[Math.floor(step / 4) % chords.length];
      ch.forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g); g.connect(master);
        osc.start(now); osc.stop(now + 0.45);
      });
    }

    // Crisp brushed rim/snare on step 2 & 6
    if (step % 4 === 2) {
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.06), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.28));
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'highpass'; flt.frequency.value = 1800;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.22, now);
      src.connect(flt); flt.connect(g); g.connect(master);
      src.start(now);
    }
  }

  function startAudio(forRecording) {
    stopAudio();
    if (audioMuted && !forRecording) return null;
    try {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      audioDest = forRecording ? audioCtx.createMediaStreamDestination() : audioCtx.destination;
      if (forRecording && !audioMuted) {
        // Also monitor softly while recording if unmuted
      }
      let step = 0;
      playBeatNote(audioCtx, audioDest, step++);
      audioTimer = setInterval(() => {
        if (audioCtx && audioCtx.state === 'running') playBeatNote(audioCtx, audioDest, step++);
      }, 250); // 120 BPM 8th-note groove
      return forRecording ? audioDest.stream : null;
    } catch (_) {
      return null;
    }
  }

  function stopAudio() {
    if (audioTimer) { clearInterval(audioTimer); audioTimer = null; }
    if (audioCtx) { try { audioCtx.close(); } catch (_) {} audioCtx = null; }
    audioDest = null;
  }

  // ==================== STUDIO INTERACTIVE PLAYER CONTROLLER ====================
  let rafId = 0;
  let playing = false;
  let startMs = 0;
  let activeSchool = 'auto';
  let activeCanvas = null;
  let activeArtSnapshot = null;
  let activeOpts = null;

  function captureLiveArtSnapshot() {
    const src = document.getElementById('studioCanvas');
    if (!src || !src.width || !src.height) return null;
    const snap = document.createElement('canvas');
    snap.width = src.width; snap.height = src.height;
    snap.getContext('2d').drawImage(src, 0, 0);
    return snap;
  }

  function buildCurrentStudioOpts(unlockedOverride) {
    const sku = (typeof CURRENT_STUDIO_SKU !== 'undefined' && CURRENT_STUDIO_SKU) || 'PACK_BRAND_KIT_UMKM';
    const isUnlocked = typeof unlockedOverride === 'boolean'
      ? unlockedOverride
      : (typeof isSkuUnlocked === 'function' ? isSkuUnlocked(sku, sku === 'PACK_FREE_STARTER' ? 0 : 19000) : false);
    const titleEl = document.getElementById('edTitle') || document.getElementById('wbName');
    const badgeEl = document.getElementById('edBadge');
    const ctaEl = document.getElementById('edCta');
    const brandEl = document.getElementById('edBrand') || document.getElementById('wbName');
    return {
      sku,
      school: activeSchool,
      title: (titleEl && titleEl.value) || sku,
      badge: (badgeEl && badgeEl.value) || '',
      cta: (ctaEl && ctaEl.value) || 'KAZEPLAY.VERCEL.APP',
      brand: (brandEl && brandEl.value) || 'KAZEPLAY',
      accent: (typeof CURRENT_STUDIO_ACCENT_TOUCHED !== 'undefined' && CURRENT_STUDIO_ACCENT_TOUCHED && CURRENT_STUDIO_ACCENT) ? CURRENT_STUDIO_ACCENT : '',
      unlocked: isUnlocked,
      artSource: activeArtSnapshot,
    };
  }

  function getRatioDims() {
    const r = (typeof CURRENT_STUDIO_RATIO !== 'undefined' && CURRENT_STUDIO_RATIO) || 'feed';
    if (r === 'story') return [720, 1280, 1080, 1920];
    if (r === 'ppt') return [1280, 720, 1920, 1080];
    return [900, 900, 1080, 1080];
  }

  function loopTick(now) {
    if (!playing || !activeCanvas) return;
    const t = (now - startMs) / 1000;
    const ctx = activeCanvas.getContext('2d');
    renderFrame(ctx, activeCanvas.width, activeCanvas.height, t, activeOpts);
    rafId = requestAnimationFrame(loopTick);
  }

  async function enterMotionMode() {
    const wrap = document.getElementById('stMotionWrap');
    const stageBox = document.getElementById('cpCanvasStageBox');
    const motionCvs = document.getElementById('studioMotionCanvas');
    if (!wrap || !motionCvs) return;

    const sku = (typeof CURRENT_STUDIO_SKU !== 'undefined' && CURRENT_STUDIO_SKU) || 'PACK_BRAND_KIT_UMKM';
    const isWebSku = String(sku).startsWith('PACK_WEB_');
    // Make sure static canvas is rendered first so we capture the user's exact live edits + photo!
    if (!isWebSku && typeof rerenderStudioCanvas === 'function' && document.getElementById('stGraphicWrap')?.style.display !== 'none') {
      await rerenderStudioCanvas();
    }
    activeArtSnapshot = isWebSku ? null : captureLiveArtSnapshot();
    const usedWebFallback = isWebSku || !activeArtSnapshot || document.getElementById('stWebWrap')?.style.display !== 'none';
    // Fallback for Website Templates (which render inside iframe): load catalog .webp cleanly!
    if (usedWebFallback) {
      const im = new Image(); im.crossOrigin = 'anonymous';
      await new Promise((res) => { im.onload = res; im.onerror = res; im.src = `/assets/catalog/${sku}.webp?v=20261229f`; });
      activeArtSnapshot = im;
    }

    const [pw, ph] = getRatioDims();
    motionCvs.width = pw; motionCvs.height = ph;
    activeCanvas = motionCvs;
    activeOpts = { ...buildCurrentStudioOpts(), alreadyWatermarked: !usedWebFallback };

    const sel = document.getElementById('stMotionSchool');
    if (sel) sel.value = activeSchool;
    const info = document.getElementById('stMotionSchoolInfo');
    if (info) info.textContent = SCHOOL_LABELS[activeSchool === 'auto' ? schoolForSku(sku) : activeSchool] || '';

    if (stageBox) stageBox.style.display = 'none';
    wrap.style.display = 'flex';
    document.getElementById('stModeStaticBtn')?.classList.remove('active');
    document.getElementById('stModeMotionBtn')?.classList.add('active');

    playing = true;
    startMs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loopTick);
  }

  function exitMotionMode() {
    playing = false;
    cancelAnimationFrame(rafId);
    stopAudio();
    const wrap = document.getElementById('stMotionWrap');
    const stageBox = document.getElementById('cpCanvasStageBox');
    if (wrap) wrap.style.display = 'none';
    if (stageBox) stageBox.style.display = '';
    const sku = (typeof CURRENT_STUDIO_SKU !== 'undefined' && CURRENT_STUDIO_SKU) || '';
    if (String(sku).startsWith('PACK_WEB_')) {
      const gw = document.getElementById('stGraphicWrap'), ww = document.getElementById('stWebWrap');
      if (gw) gw.style.display = 'none';
      if (ww) ww.style.display = 'grid';
    }
    document.getElementById('stModeStaticBtn')?.classList.add('active');
    document.getElementById('stModeMotionBtn')?.classList.remove('active');
    const ab = document.getElementById('stMotionAudioBtn');
    if (ab) ab.textContent = '🔇 Audio Off';
  }

  function setSchool(val) {
    activeSchool = val || 'auto';
    if (playing) {
      activeOpts = buildCurrentStudioOpts();
      startMs = performance.now();
      const info = document.getElementById('stMotionSchoolInfo');
      if (info) info.textContent = SCHOOL_LABELS[activeSchool === 'auto' ? schoolForSku(activeOpts.sku) : activeSchool] || '';
    }
  }

  function toggleAudio() {
    const ab = document.getElementById('stMotionAudioBtn');
    if (audioCtx) {
      audioMuted = true;
      stopAudio();
      if (ab) ab.textContent = '🔇 Audio Off';
    } else {
      audioMuted = false;
      startAudio(false);
      if (ab) ab.textContent = '🔊 Audio 120 BPM';
    }
  }

  function replay() {
    startMs = performance.now();
    if (!playing) enterMotionMode();
  }

  async function exportVideo() {
    const sku = (typeof CURRENT_STUDIO_SKU !== 'undefined' && CURRENT_STUDIO_SKU) || 'PACK_BRAND_KIT_UMKM';
    const prod = (typeof BOOTSTRAP !== 'undefined' && BOOTSTRAP?.products || []).find((p) => p.sku === sku);
    const isFree = sku === 'PACK_FREE_STARTER' || Number(prod?.price_idr || 0) === 0;
    const isUnl = isFree || (typeof isSkuUnlocked === 'function' && isSkuUnlocked(sku, prod?.price_idr || 19000));

    if (!isUnl) {
      if (typeof proceedFromEditorToPay === 'function') proceedFromEditorToPay();
      return;
    }

    const btn = document.getElementById('stMotionExportBtn');
    const statusEl = document.getElementById('stMotionStatus');

    // Cryptographically authorize paid video export via server HMAC-SHA256 endpoint (same bank-grade gate as static HD export!)
    if (!isFree && typeof LICENSE_TOKENS !== 'undefined') {
      if (btn) { btn.disabled = true; btn.textContent = 'Memverifikasi Lisensi...'; }
      try {
        const authRes = await fetch('/api/v1/vault', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'authorize-export', sku, tokens: LICENSE_TOKENS }),
        });
        const authData = await authRes.json().catch(() => ({}));
        if (!authRes.ok || !authData.authorized) {
          if (btn) { btn.disabled = false; btn.textContent = '⬇ Export Video Motion HD'; }
          if (typeof proceedFromEditorToPay === 'function') proceedFromEditorToPay();
          return;
        }
      } catch (_) {
        if (btn) { btn.disabled = false; btn.textContent = '⬇ Export Video Motion HD'; }
        if (statusEl) statusEl.textContent = 'Gagal menghubungi server verifikasi lisensi. Pastikan koneksi aktif.';
        return;
      }
    }
    if (!root.MediaRecorder) {
      if (statusEl) statusEl.textContent = 'Browser ini belum mendukung rekaman video langsung (gunakan Chrome/Edge terbaru).';
      return;
    }

    // Re-render CLEAN unlocked snapshot for Full HD Video Export!
    if (typeof rerenderStudioCanvas === 'function' && document.getElementById('stGraphicWrap')?.style.display !== 'none') {
      await rerenderStudioCanvas(true);
    }
    const cleanSnap = captureLiveArtSnapshot() || activeArtSnapshot;
    const [, , expW, expH] = getRatioDims();
    const recCvs = document.createElement('canvas');
    recCvs.width = expW; recCvs.height = expH;
    const rctx = recCvs.getContext('2d');
    const expOpts = { ...buildCurrentStudioOpts(true), artSource: cleanSnap, unlocked: true };

    if (btn) { btn.disabled = true; btn.textContent = '● Merekam Video HD (10 dtk)...'; }
    if (statusEl) statusEl.textContent = `Merekam Full HD ${expW}×${expH} @ 30fps + Audio 120 BPM... jangan tutup modal.`;

    const stream = recCvs.captureStream(30);
    const aStream = startAudio(true);
    if (aStream) aStream.getAudioTracks().forEach((tr) => stream.addTrack(tr));

    const mime = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')
      ? 'video/mp4;codecs=avc1'
      : (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm');
    const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
    const chunks = [];
    const mr = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4500000 });
    mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    const donePromise = new Promise((res) => { mr.onstop = res; });
    mr.start(250);

    const tStart = performance.now();
    const totalMs = 10000;
    await new Promise((resolve) => {
      function step(now) {
        const elapsed = now - tStart;
        renderFrame(rctx, expW, expH, Math.min(9.98, elapsed / 1000), expOpts);
        if (elapsed < totalMs) requestAnimationFrame(step);
        else resolve();
      }
      requestAnimationFrame(step);
    });

    mr.stop();
    await donePromise;
    stopAudio();

    const blob = new Blob(chunks, { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `KazePlay_Motion_${sku}_${expW}x${expH}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 6000);

    if (btn) { btn.disabled = false; btn.textContent = '⬇ Export Video Motion HD'; }
    if (statusEl) statusEl.textContent = `✓ Video Motion HD (${(blob.size / 1048576).toFixed(2)} MB · ${ext.toUpperCase()}) berhasil diunduh tanpa watermark!`;
    // Restore regular Studio state
    if (typeof rerenderStudioCanvas === 'function') rerenderStudioCanvas();
  }

  // ==================== MINI MOTION PLAYER FOR /FILOSOFI DOSSIER ====================
  let miniRaf = 0;
  let miniActive = false;
  function startMiniPlayer(canvasEl, sku, title, imgUrl) {
    stopMiniPlayer();
    if (!canvasEl) return;
    miniActive = true;
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.src = imgUrl || `/assets/catalog/${sku}.webp?v=20261229f`;
    const t0 = performance.now();
    const loop = (now) => {
      if (!miniActive) return;
      const ctx = canvasEl.getContext('2d');
      renderFrame(ctx, canvasEl.width, canvasEl.height, (now - t0) / 1000, {
        sku,
        title: title || sku,
        school: 'auto',
        unlocked: false, // Always watermarked on public /filosofi exhibition!
        artSource: im.complete && im.naturalWidth ? im : null,
      });
      miniRaf = requestAnimationFrame(loop);
    };
    miniRaf = requestAnimationFrame(loop);
  }

  function stopMiniPlayer() {
    miniActive = false;
    cancelAnimationFrame(miniRaf);
  }

  // ==================== LIGHTWEIGHT VIEWPORT-AWARE LIVE MOTION THUMBNAILS (ALL 42 CARDS + HERO!) ====================
  const SCHOOL_SHORT = {
    paul_rand: 'PAUL RAND',
    saul_bass: 'SAUL BASS',
    vignelli: 'VIGNELLI',
    paula_scher: 'PAULA SCHER',
    dieter_rams: 'DIETER RAMS',
    nusantara: 'NUSANTARA',
  };

  function drawSubtleThumbWM(ctx, x, y, w, h) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x + w / 2, y + h / 2);
    const span = Math.hypot(w, h) * 0.65;
    const gap = Math.max(46, Math.round(Math.min(w, h) * 0.24));
    for (const ang of [-0.52, 0.52]) {
      ctx.save(); ctx.rotate(ang); ctx.beginPath();
      for (let p = -span; p <= span; p += gap) { ctx.moveTo(-span, p); ctx.lineTo(span, p); }
      ctx.lineWidth = 0.85; ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.stroke();
      ctx.lineWidth = 0.55; ctx.strokeStyle = 'rgba(212,184,134,0.19)'; ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(-0.46);
    const fs = Math.max(9, Math.round(Math.min(w, h) * 0.032));
    ctx.font = `700 ${fs}px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let yy = -span; yy <= span; yy += Math.max(76, Math.round(h * 0.30))) {
      for (let xx = -span; xx <= span; xx += Math.max(150, Math.round(w * 0.62))) {
        ctx.fillStyle = 'rgba(245,240,230,0.22)';
        ctx.fillText('KAZEPLAY · MOTION', xx, yy);
      }
    }
    ctx.restore();
  }

  function renderThumbFrame(ctx, W, H, tRaw, opts) {
    const dur = 7.2;
    const t = ((tRaw % dur) + dur) % dur;
    const S = Math.min(W, H) / 360;
    const sku = String((opts && opts.sku) || 'PACK_BRAND_KIT_UMKM').toUpperCase();
    const spec = (root.KazeCorporateSpecs && root.KazeCorporateSpecs.get(sku)) || null;
    const pal = (spec && spec.palette && spec.palette.length)
      ? spec.palette.map((c) => c.hex)
      : ['#F4EFE6', '#141413', '#B84224', '#E3A82B'];
    const bgHex = pal[0] || '#F4EFE6';
    const dark = isHexDark(bgHex);
    const fgHex = dark ? '#F4EFE6' : '#141413';
    const accHex = pal[2] || pal[1] || '#B84224';
    const acc2Hex = pal[3] || '#E3A82B';
    const school = schoolForSku(sku);
    const shortName = String((opts && opts.title) || sku.replace(/^PACK_/, '').replace(/_/g, ' '))
      .split('—')[0].split('(')[0].trim();
    const unlocked = Boolean(opts && opts.unlocked);
    const artSource = opts && opts.artSource;

    // 1. Living School Ground
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);

    if (school === 'vignelli') {
      ctx.strokeStyle = dark ? 'rgba(244,239,230,0.09)' : 'rgba(20,20,19,0.08)';
      ctx.lineWidth = Math.max(1, S);
      for (let i = 1; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo((W / 6) * i, 0); ctx.lineTo((W / 6) * i, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, (H / 6) * i); ctx.lineTo(W, (H / 6) * i); ctx.stroke();
      }
      ctx.fillStyle = accHex;
      ctx.fillRect(0, 0, Math.round(7 * S), H);
    } else if (school === 'paula_scher') {
      ctx.fillStyle = accHex;
      ctx.globalAlpha = 0.22;
      const sh = Math.sin(t * 1.4) * 18 * S;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.28 + sh); ctx.lineTo(W, H * 0.12 - sh);
      ctx.lineTo(W, H * 0.64 - sh); ctx.lineTo(0, H * 0.82 + sh);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (school === 'nusantara') {
      ctx.save(); ctx.translate(W / 2, H * 0.45); ctx.rotate(t * 0.26);
      ctx.globalAlpha = dark ? 0.14 : 0.11;
      for (let i = 0; i < 16; i++) {
        ctx.rotate((Math.PI * 2) / 16);
        ctx.fillStyle = i % 2 === 0 ? accHex : acc2Hex;
        ctx.beginPath(); ctx.moveTo(0, -40 * S); ctx.lineTo(7 * S, -210 * S); ctx.lineTo(-7 * S, -210 * S); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (school === 'paul_rand') {
      // Subtle geometric corner accents breathing gently
      const bp = (Math.sin(t * 1.8) + 1) * 0.5;
      ctx.fillStyle = accHex; ctx.fillRect(W - 34 * S, 10 * S, 22 * S, 22 * S);
      ctx.fillStyle = acc2Hex; ctx.beginPath(); ctx.arc(22 * S, 22 * S, (9 + bp * 3) * S, 0, Math.PI * 2); ctx.fill();
    }

    // 2. ACT B (6.15 .. 7.20s): Signature 1-Second Swiss Kinetic Brand Punch!
    if (t >= 6.15) {
      const ot = t - 6.15;
      const p = easeOutExpo(seg(ot, 0, 0.38));
      const out = easeInOutCubic(seg(ot, 0.82, 1.05));
      ctx.fillStyle = dark ? '#111215' : '#F4EFE6';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalAlpha = 1 - out;
      const cFg = dark ? '#F4EFE6' : '#141413';
      const cAcc = (dark && isHexDark(accHex)) ? '#E3A82B' : accHex;
      drawPrismMark(ctx, W / 2, H * 0.34, 52 * S * clamp(easeOutBack(seg(ot, 0, 0.42)), 0, 1.08), cFg, cAcc);
      ctx.fillStyle = cAcc; ctx.fillRect(W * 0.14, H * 0.50, W * 0.72 * p, Math.max(2, 3 * S));
      drawMaskedText(ctx, shortName.toUpperCase(), W / 2, H * 0.55, W * 0.82, 28 * S, `800 ${Math.round(21 * S)}px ${HELV}`, cFg, seg(ot, 0.12, 0.52), 'center');
      drawMaskedText(ctx, `${SCHOOL_SHORT[school] || '12-LEGENDS'} · LIVE MOTION`, W / 2, H * 0.67, W * 0.82, 18 * S, `700 ${Math.round(10.5 * S)}px ${MONO}`, cAcc, seg(ot, 0.22, 0.62), 'center');
      // Sequential Pantone dots
      pal.slice(0, 5).forEach((hx, i) => {
        const sp = clamp(easeOutBack(seg(ot, 0.18 + i * 0.06, 0.48 + i * 0.06)), 0, 1.06);
        const sz = Math.round(15 * S);
        const sx = W / 2 - (Math.min(5, pal.length) * 22 * S) / 2 + i * 22 * S + sz / 2;
        ctx.save(); ctx.translate(sx, H * 0.80); ctx.scale(sp, sp);
        ctx.fillStyle = hx; ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.strokeStyle = cFg; ctx.lineWidth = 1; ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      });
      ctx.restore();
      return;
    }

    // 3. ACT A (0.0 .. 6.15s): Hero Framed Living Artwork Showcase (LARGE 82% Stage + Crisp School Reveal!)
    const enterP = easeOutExpo(seg(t, 0, 0.72));
    const exitP = easeInOutCubic(seg(t, 5.82, 6.15));
    const aw = Math.round(W * 0.82);
    const ah = aw;
    const ax = Math.round((W - aw) / 2);
    const ay = Math.round(H * 0.045);

    const floatY = Math.sin(t * 1.55) * 3.5 * S;
    const zoom = lerp(0.95, 1.0, enterP) + Math.sin(t * 1.05) * 0.016;

    ctx.save();
    ctx.globalAlpha = 1 - exitP;
    ctx.translate(ax + aw / 2, ay + ah / 2 + floatY);
    ctx.scale(zoom, zoom);
    ctx.translate(-(ax + aw / 2), -(ay + ah / 2));

    // School Shutter Clip Reveal
    ctx.save();
    ctx.beginPath();
    if (school === 'nusantara') {
      const hw = (aw / 2) * enterP;
      ctx.rect(ax + aw / 2 - hw - 10, ay - 10, hw * 2 + 20, ah + 20);
    } else if (school === 'vignelli' || school === 'dieter_rams') {
      ctx.rect(ax - 10, ay - 10, aw * enterP + 20, ah + 20);
    } else {
      ctx.rect(ax - 10, ay + ah * (1 - enterP) - 10, aw + 20, ah * enterP + 20);
    }
    ctx.clip();

    // Solid museum offset shadow
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.45)' : 'rgba(20,20,19,0.20)';
    ctx.fillRect(ax + 6 * S, ay + 6 * S, aw, ah);

    if (artSource && (artSource.naturalWidth || artSource.width)) {
      ctx.drawImage(artSource, ax, ay, aw, ah);
    } else {
      ctx.fillStyle = '#18181b'; ctx.fillRect(ax, ay, aw, ah);
    }
    if (!unlocked) drawSubtleThumbWM(ctx, ax, ay, aw, ah);

    ctx.strokeStyle = fgHex; ctx.lineWidth = Math.max(1.2, 1.8 * S);
    ctx.strokeRect(ax, ay, aw, ah);
    ctx.restore();

    // Optical rail leading edge for Vignelli / Dieter Rams during shutter wipe
    if ((school === 'vignelli' || school === 'dieter_rams') && enterP > 0.02 && enterP < 0.99) {
      ctx.fillStyle = accHex;
      ctx.fillRect(ax + aw * enterP - 2 * S, ay, 4 * S, ah);
    }
    ctx.restore();

    // Saul Bass 4-band Swiss ribbon flash parting during 0..0.68s!
    if (school === 'saul_bass' && t < 0.72) {
      const rp = easeOutExpo(seg(t, 0.06, 0.72));
      const cols = [accHex, acc2Hex, fgHex, pal[1] || '#1B4965'];
      const bh = H / 4 + 2;
      cols.forEach((c, i) => {
        const dirY = i < 2 ? -1 : 1;
        ctx.fillStyle = c;
        ctx.fillRect(0, i * (H / 4) + dirY * lerp(0, H * 0.56, rp), W, bh);
      });
    }

    // 4. Crisp Bottom Architectural Kinetic Strip (Live Progress + School Motion Accent!)
    const barY = ay + ah + Math.round(10 * S);
    ctx.save();
    ctx.globalAlpha = 1 - exitP;
    ctx.fillStyle = dark ? 'rgba(244,239,230,0.16)' : 'rgba(20,20,19,0.14)';
    ctx.fillRect(ax, barY, aw, Math.max(1.5, 2 * S));
    ctx.fillStyle = accHex;
    ctx.fillRect(ax, barY, aw * clamp(t / 6.15, 0, 1), Math.max(1.5, 2 * S));

    // Left: School Kicker + Crisp Title
    ctx.fillStyle = fgHex;
    ctx.font = `800 ${Math.round(10.5 * S)}px ${MONO}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let lbl = `${SCHOOL_SHORT[school] || 'MOTION'} · ${shortName.toUpperCase()}`;
    const maxLblW = aw - 78 * S;
    while (lbl.length > 8 && ctx.measureText(lbl).width > maxLblW) lbl = lbl.slice(0, -1);
    ctx.fillText(lbl, ax, barY + Math.round(7 * S));

    // Right: Living School Micro-Animation!
    if (school === 'saul_bass') {
      for (let i = 0; i < 5; i++) {
        const bh = (5 + Math.abs(Math.sin(t * 7.5 + i * 0.9)) * 12) * S;
        ctx.fillStyle = i % 2 === 0 ? accHex : fgHex;
        ctx.fillRect(ax + aw - (5 - i) * 9 * S, barY + 19 * S - bh, 5 * S, bh);
      }
    } else if (school === 'dieter_rams') {
      const dotX = ax + aw - 56 * S + ((Math.sin(t * 2.4) + 1) * 0.5) * 44 * S;
      ctx.fillStyle = dark ? 'rgba(244,239,230,0.28)' : 'rgba(20,20,19,0.25)';
      ctx.fillRect(ax + aw - 58 * S, barY + 11 * S, 54 * S, 3 * S);
      ctx.fillStyle = accHex;
      ctx.beginPath(); ctx.arc(dotX, barY + 12.5 * S, 4 * S, 0, Math.PI * 2); ctx.fill();
    } else {
      pal.slice(0, 4).forEach((hx, i) => {
        const sp = clamp(easeOutBack(seg(t, 0.35 + i * 0.1, 0.72 + i * 0.1)), 0, 1.06);
        const sz = Math.round(11 * S);
        ctx.save();
        ctx.translate(ax + aw - (4 - i) * (sz + 3.5 * S) + sz / 2, barY + 13 * S);
        ctx.scale(sp, sp);
        ctx.fillStyle = hx; ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.strokeStyle = fgHex; ctx.lineWidth = 0.8; ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      });
    }
    ctx.restore();
  }

  // Shared Viewport-Aware Multi-Card Thumbnail Engine (24fps cinema cadence, 0 lag on mobile!)
  const thumbEntries = new Map();
  let thumbObserver = null;
  let thumbRaf = 0;
  let thumbLastTick = 0;
  let thumbsEnabled = true;
  let thumbsPausedByModal = false;

  function ensureThumbObserver() {
    if (thumbObserver || typeof IntersectionObserver === 'undefined') return;
    thumbObserver = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const item = thumbEntries.get(e.target);
        if (item) item.visible = e.isIntersecting;
      });
    }, { rootMargin: '100px 0px', threshold: 0.01 });
  }

  function thumbLoop(now) {
    thumbRaf = requestAnimationFrame(thumbLoop);
    if (!thumbsEnabled || thumbsPausedByModal || document.hidden) return;
    if (now - thumbLastTick < 41) return; // Smooth 24fps cinema cadence!
    thumbLastTick = now;

    const sec = now / 1000;
    for (const [el, item] of thumbEntries) {
      if (!el.isConnected) {
        if (thumbObserver) thumbObserver.unobserve(el);
        thumbEntries.delete(el);
        continue;
      }
      if (!item.visible) continue;
      const img = item.img;
      if (!img || !img.complete || !img.naturalWidth) continue;
      if (!item.canvas.dataset.ready) {
        item.canvas.dataset.ready = '1';
        item.canvas.style.opacity = '1';
      }
      const ctx = item.ctx;
      renderThumbFrame(ctx, item.canvas.width, item.canvas.height, sec + item.phase, {
        sku: item.sku,
        title: item.title,
        unlocked: item.unlocked,
        artSource: img,
      });
    }
  }

  function ensureThumbLoop() {
    if (!thumbRaf) thumbRaf = requestAnimationFrame(thumbLoop);
  }

  function mountThumbnailGrid(containerSelectorOrEl) {
    const rootEl = typeof containerSelectorOrEl === 'string'
      ? document.querySelector(containerSelectorOrEl)
      : containerSelectorOrEl;
    if (!rootEl) return;
    ensureThumbObserver();

    // Clean detached items first
    for (const [el] of thumbEntries) {
      if (!el.isConnected) {
        if (thumbObserver) thumbObserver.unobserve(el);
        thumbEntries.delete(el);
      }
    }

    const wraps = rootEl.querySelectorAll('[data-motion-sku]');
    wraps.forEach((wrap, idx) => {
      if (thumbEntries.has(wrap)) return;
      const sku = wrap.getAttribute('data-motion-sku');
      const title = wrap.getAttribute('data-motion-title') || '';
      const unlocked = wrap.getAttribute('data-motion-unlocked') === '1';
      const img = wrap.querySelector('img');
      if (!sku || !img) return;

      let cvs = wrap.querySelector('canvas.p-thumb-motion');
      if (!cvs) {
        cvs = document.createElement('canvas');
        cvs.className = 'p-thumb-motion';
        cvs.width = 360;
        cvs.height = 360;
        cvs.setAttribute('aria-hidden', 'true');
        cvs.style.opacity = '0';
        cvs.style.display = thumbsEnabled ? 'block' : 'none';
        wrap.appendChild(cvs);
      }

      // Add minimal crisp Swiss LIVE MOTION badge once
      if (!wrap.querySelector('.p-live-tag')) {
        const tag = document.createElement('span');
        tag.className = 'p-live-tag';
        tag.setAttribute('aria-hidden', 'true');
        tag.innerHTML = '<i></i>MOTION';
        tag.style.display = thumbsEnabled ? 'inline-flex' : 'none';
        wrap.appendChild(tag);
      }

      // Stagger initial phase cleanly inside Act A (1.1s .. 5.2s) so ALL initial cards display living artwork immediately!
      const phase = 1.1 + ((idx * 1.17) % 4.1);
      const entry = {
        sku,
        title,
        unlocked,
        img,
        canvas: cvs,
        ctx: cvs.getContext('2d'),
        phase,
        visible: true,
      };
      thumbEntries.set(wrap, entry);
      if (thumbObserver) thumbObserver.observe(wrap);
    });

    ensureThumbLoop();
  }

  function mountHeroStage(frameId, sku, title) {
    const wrap = document.getElementById(frameId);
    if (!wrap) return;
    ensureThumbObserver();
    const img = wrap.querySelector('img');
    if (!img) return;
    let cvs = wrap.querySelector('canvas.p-thumb-motion');
    if (!cvs) {
      cvs = document.createElement('canvas');
      cvs.className = 'p-thumb-motion hero-stage-motion';
      cvs.width = 640;
      cvs.height = 640;
      cvs.setAttribute('aria-hidden', 'true');
      cvs.style.opacity = '0';
      cvs.style.display = thumbsEnabled ? 'block' : 'none';
      wrap.appendChild(cvs);
    }
    if (!wrap.querySelector('.p-live-tag')) {
      const tag = document.createElement('span');
      tag.className = 'p-live-tag';
      tag.setAttribute('aria-hidden', 'true');
      tag.innerHTML = '<i></i>LIVE MOTION';
      tag.style.display = thumbsEnabled ? 'inline-flex' : 'none';
      wrap.appendChild(tag);
    }
    const existing = thumbEntries.get(wrap);
    if (existing) {
      existing.sku = sku;
      existing.title = title || sku;
      existing.phase = 0.05 - (performance.now() / 1000); // Trigger crisp shutter reveal on hero switch!
    } else {
      thumbEntries.set(wrap, {
        sku,
        title: title || sku,
        unlocked: false,
        img,
        canvas: cvs,
        ctx: cvs.getContext('2d'),
        phase: 1.2,
        visible: true,
      });
      if (thumbObserver) thumbObserver.observe(wrap);
    }
    ensureThumbLoop();
  }

  function setThumbsEnabled(on) {
    thumbsEnabled = Boolean(on);
    document.querySelectorAll('canvas.p-thumb-motion').forEach((c) => {
      c.style.display = thumbsEnabled ? 'block' : 'none';
    });
    document.querySelectorAll('.p-live-tag').forEach((t) => {
      t.style.display = thumbsEnabled ? 'inline-flex' : 'none';
    });
    const bOn = document.getElementById('thumbMotOn');
    const bOff = document.getElementById('thumbMotOff');
    if (bOn) bOn.classList.toggle('active', thumbsEnabled);
    if (bOff) bOff.classList.toggle('active', !thumbsEnabled);
    const fOn = document.getElementById('filoMotOn');
    const fOff = document.getElementById('filoMotOff');
    if (fOn) fOn.classList.toggle('active', thumbsEnabled);
    if (fOff) fOff.classList.toggle('active', !thumbsEnabled);
  }

  function pauseThumbs(paused) {
    thumbsPausedByModal = Boolean(paused);
  }

  root.KazeAll42Motion = {
    schoolForSku,
    SCHOOL_LABELS,
    renderFrame,
    renderThumbFrame,
    enterMotionMode,
    exitMotionMode,
    setSchool,
    toggleAudio,
    replay,
    exportVideo,
    startMiniPlayer,
    stopMiniPlayer,
    mountThumbnailGrid,
    mountHeroStage,
    setThumbsEnabled,
    pauseThumbs,
    isPlaying: () => playing,
    isThumbsEnabled: () => thumbsEnabled,
    getActiveThumbCount: () => thumbEntries.size,
  };
})(typeof window !== 'undefined' ? window : globalThis);
