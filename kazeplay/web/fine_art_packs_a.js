// KAZEPLAY Picasso-Grade Symbolic Fine-Art Collection — Part A (15 Museum SKUs)
// Movements I & II: Sacred Geometry (Ikko Tanaka), Cultural Abstraction, Picasso Cubism,
// Kandinsky Celebration Symphony, Swiss Op-Art (Muller-Brockmann), & Corporate Isometric Monoliths.
// Every single composition carries genuine visual symbolism & 100% vector editability!
(function (root) {
  const FA = root.KazeFineArt || (typeof require === 'function' ? require('./fine_art_core') : null);
  if (!FA) return;

  const SERIF = '"Instrument Serif", Georgia, serif';
  const SANS = '"Plus Jakarta Sans", sans-serif';
  const SYNE = '"Syne", "Plus Jakarta Sans", sans-serif';
  const MONO = '"JetBrains Mono", monospace';

  // Helper: draw clean museum header + footer hairlines & standard text layers
  function drawEditorialMeta(ctx, topL, topR, botL, botR, colInk, colAcc, lineCol, yTop = 64, yBot = 1008) {
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = `700 13px ${MONO}`;
    ctx.fillStyle = colAcc;
    FA.drawTracked(ctx, topL, 68, yTop, 2.2, 'left');
    ctx.fillStyle = colInk;
    FA.drawTracked(ctx, topR, 1012, yTop, 2.0, 'right');
    ctx.strokeStyle = lineCol; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(68, yTop + 22); ctx.lineTo(1012, yTop + 22); ctx.stroke();

    ctx.beginPath(); ctx.moveTo(68, yBot - 24); ctx.lineTo(1012, yBot - 24); ctx.stroke();
    ctx.fillStyle = colInk;
    FA.drawTracked(ctx, botL, 68, yBot, 1.8, 'left');
    ctx.fillStyle = colAcc;
    FA.drawTracked(ctx, botR, 1012, yBot, 1.8, 'right');
    ctx.restore();
  }

  // Standard semantic Canva text box helper
  function stdTexts(cfg, o) {
    const title = String(cfg.title || o.defTitle || '').trim();
    const badge = String(cfg.badge || o.defBadge || '').trim().toUpperCase();
    const sub = String(cfg.sub || o.defSub || '').trim();
    const cta = String(cfg.cta || o.defCta || '').trim().toUpperCase();
    const brand = String(cfg.brand || 'KAZEPLAY').trim().toUpperCase();
    const res = [];
    if (o.badgeBox) res.push({ ...o.badgeBox, text: badge, font: 'Space Mono', bold: true, sizePt: o.badgePt || 10.5, color: o.accCol });
    if (o.titleBox) res.push({ ...o.titleBox, text: title, font: o.titleFont || 'Playfair Display', bold: Boolean(o.titleBold), italic: Boolean(o.titleItalic), sizePt: o.titlePt || 46, color: o.inkCol });
    if (o.subBox) res.push({ ...o.subBox, text: sub, font: 'Plus Jakarta Sans', sizePt: o.subPt || 13, color: o.mutCol });
    if (o.ctaBox) res.push({ ...o.ctaBox, text: cta, font: 'Space Mono', bold: true, sizePt: o.ctaPt || 10.5, color: o.accCol });
    if (o.brandBox) res.push({ ...o.brandBox, text: brand, font: 'Space Mono', bold: true, sizePt: 10, color: o.inkCol });
    return res;
  }

  // =========================================================================
  // 01. PACK_IDUL_ADHA_SANTRI — Ikko Tanaka 6-Tile Sacred Geometry Monograph
  // Symbolism: 8-pointed Rub el Hizb octagram = eight cardinal directions of
  // sincerity & sacrifice; parallel stripes = unity of brotherhood; dome = sanctuary.
  // =========================================================================
  FA.register('PACK_IDUL_ADHA_SANTRI', {
    bgBase: '#F3EEE2',
    meaning: 'Bintang Rub el Hizb bersudut delapan & 6 ubin geometri suci Ikko Tanaka — simbol keikhlasan dan persaudaraan.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F3EEE2'; ctx.fillRect(0, 0, W, H); }
      // 6 Precision Bauhaus-Islamic Architectural Tiles (Right Column x:520..1008, y:72..804)
      // Tile 1: Cypress Dome Arch
      ctx.fillStyle = '#0F3124'; ctx.fillRect(520, 72, 244, 244);
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.moveTo(520, 316); ctx.lineTo(520, 194); ctx.arc(642, 194, 122, Math.PI, 0); ctx.lineTo(764, 316); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0F3124'; ctx.beginPath(); ctx.arc(642, 194, 56, 0, Math.PI * 2); ctx.fill();
      // Tile 2: Terracotta Quarter Sun-Fan
      ctx.fillStyle = '#B54A28'; ctx.fillRect(764, 72, 244, 244);
      ctx.fillStyle = '#F3EEE2'; ctx.beginPath(); ctx.moveTo(764, 316); ctx.lineTo(764, 72); ctx.arc(764, 316, 244, -Math.PI / 2, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#141416'; ctx.beginPath(); ctx.moveTo(764, 316); ctx.lineTo(764, 160); ctx.arc(764, 316, 156, -Math.PI / 2, 0); ctx.closePath(); ctx.fill();
      // Tile 3: Obsidian Sacred Rub el Hizb Octagram
      ctx.fillStyle = '#141416'; ctx.fillRect(520, 316, 244, 244);
      FA.drawRubElHizb(ctx, 642, 438, 148, '#F3EEE2', '#C9A45C', 2.4);
      ctx.fillStyle = '#B54A28'; ctx.beginPath(); ctx.arc(642, 438, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F3EEE2'; ctx.beginPath(); ctx.arc(642, 438, 18, 0, Math.PI * 2); ctx.fill();
      // Tile 4: Cypress Hilal Crescent
      ctx.fillStyle = '#0F3124'; ctx.fillRect(764, 316, 244, 244);
      ctx.fillStyle = '#F3EEE2'; ctx.beginPath(); ctx.arc(886, 438, 86, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F3124'; ctx.beginPath(); ctx.arc(918, 414, 74, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.arc(946, 390, 10, 0, Math.PI * 2); ctx.fill();
      // Tile 5: Gold Brotherhood Stripes
      ctx.fillStyle = '#C9A45C'; ctx.fillRect(520, 560, 244, 244);
      ctx.fillStyle = '#0F3124';
      for (let sy = 560; sy < 792; sy += 36) ctx.fillRect(520, sy, 244, 18);
      // Tile 6: Inverted Dome Negative Space
      ctx.fillStyle = '#B54A28'; ctx.fillRect(764, 560, 244, 244);
      ctx.fillStyle = '#141416'; ctx.beginPath(); ctx.moveTo(764, 560); ctx.lineTo(1008, 560); ctx.lineTo(1008, 682); ctx.arc(886, 682, 122, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#F3EEE2'; ctx.beginPath(); ctx.arc(886, 682, 44, 0, Math.PI * 2); ctx.fill();
      // Architectural Framing Lines
      ctx.strokeStyle = '#141416'; ctx.lineWidth = 2;
      [72, 804, 1008].forEach((yy) => { ctx.beginPath(); ctx.moveTo(72, yy); ctx.lineTo(1008, yy); ctx.stroke(); });
      if (artOnly) return;

      const badge = String(cfg.badge || '1448 HIJRIAH · HERITAGE MONOGRAPH').toUpperCase();
      const title = String(cfg.title || 'Idul Adha\n& Kajian.').trim();
      const sub = String(cfg.sub || 'Bintang delapan Rub el Hizb melambangkan delapan penjuru keikhlasan, berbagi kurban, dan persaudaraan umat.').trim();
      const cta = String(cfg.cta || 'POSTER QURBAN A4 · KUPON · SLIDE KAJIAN').toUpperCase();

      ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      ctx.fillStyle = '#B54A28'; ctx.font = `700 13px ${MONO}`;
      FA.drawTracked(ctx, badge.slice(0, 36), 72, 104, 2.0, 'left');

      const tl = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 405, 2);
      tl.forEach((ln, idx) => {
        FA.fitFont(ctx, ln, 405, 88, 44, SERIF, 400, idx === 1 ? 'italic' : 'normal');
        ctx.fillStyle = idx === 1 ? '#B54A28' : '#0F3124';
        ctx.fillText(ln, 72, 148 + idx * 88);
      });
      ctx.fillStyle = '#141416'; ctx.fillRect(72, 354, 92, 2.5);
      ctx.fillStyle = '#3E3C38'; ctx.font = `400 18px ${SANS}`;
      FA.wrapLines(ctx, sub, 402, 4).forEach((ln, i) => ctx.fillText(ln, 72, 384 + i * 30));

      ['01 / POSTER QURBAN A4', '02 / KUPON & LABEL DAGING', '03 / SLIDE KAJIAN · PPTX'].forEach((item, idx) => {
        const yy = 562 + idx * 54;
        ctx.strokeStyle = '#C8C1B2'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(72, yy); ctx.lineTo(474, yy); ctx.stroke();
        ctx.fillStyle = '#0F3124'; ctx.font = `700 13px ${MONO}`;
        FA.drawTracked(ctx, item, 72, yy + 16, 1.4, 'left');
      });

      ctx.fillStyle = '#141416'; ctx.font = `700 13.5px ${MONO}`; ctx.textBaseline = 'middle';
      FA.drawTracked(ctx, String(cfg.brand || 'KAZEPLAY · ARCHITECTURAL ART SERIES').toUpperCase().slice(0, 36), 72, 906, 1.8, 'left');
      ctx.fillStyle = '#B54A28';
      FA.drawTracked(ctx, cta.slice(0, 38), 1008, 906, 1.6, 'right');
      FA.drawOptionalLogo(ctx, logoImg, 470, 96, 62);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '0F3124', accCol: 'B54A28', mutCol: '3E3C38',
      badgeBox: { x: 0.066, y: 0.095, w: 0.39, h: 0.04, align: 'left' },
      titleBox: { x: 0.066, y: 0.135, w: 0.39, h: 0.19, align: 'left' }, titlePt: 52,
      subBox: { x: 0.066, y: 0.355, w: 0.38, h: 0.14, align: 'left' },
      ctaBox: { x: 0.50, y: 0.82, w: 0.43, h: 0.05, align: 'right' },
      brandBox: { x: 0.066, y: 0.82, w: 0.42, h: 0.05, align: 'left' },
    }),
  });

  // =========================================================================
  // 02. PACK_RAMADHAN_2027 — Mihrab Dawn & Twilight Arch + Hanging Octagram
  // Symbolism: Split arch transitioning night indigo to luminous dawn gold;
  // single vertical golden plumb-line suspending crescent = spiritual alignment.
  // =========================================================================
  FA.register('PACK_RAMADHAN_2027', {
    bgBase: '#091E16',
    meaning: 'Lengkungan Mihrab dua cahaya & bintang gantung — simbol peralihan dari sunyi malam menuju fajar berkah.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 410, 40, 540, 480, 740);
        g.addColorStop(0, '#123829'); g.addColorStop(0.65, '#091E16'); g.addColorStop(1, '#040E0A');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      // Architectural Outer Brass Frame
      ctx.strokeStyle = 'rgba(212,184,134,0.42)'; ctx.lineWidth = 1.5; ctx.strokeRect(42, 42, 996, 996);
      // Monumental Split-Tone Bauhaus Mihrab Arch
      const ax = 540, ay = 340, ar = 216;
      // Left half: Deep Night Indigo
      ctx.fillStyle = '#0F2B21';
      ctx.beginPath(); ctx.moveTo(ax, 668); ctx.lineTo(ax - ar, 668); ctx.lineTo(ax - ar, ay); ctx.arc(ax, ay, ar, Math.PI, Math.PI * 1.5); ctx.closePath(); ctx.fill();
      // Right half: Illuminated Champagne Dawn
      ctx.fillStyle = '#C9A45C';
      ctx.beginPath(); ctx.moveTo(ax, 668); ctx.lineTo(ax + ar, 668); ctx.lineTo(ax + ar, ay); ctx.arc(ax, ay, ar, 0, -Math.PI / 2, true); ctx.closePath(); ctx.fill();
      // Inner Concentric Arch Hairlines
      for (let dr = 18; dr <= 78; dr += 20) {
        ctx.strokeStyle = 'rgba(250,244,228,0.28)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(ax - ar - dr, 668); ctx.lineTo(ax - ar - dr, ay);
        ctx.arc(ax, ay, ar + dr, Math.PI, 0); ctx.lineTo(ax + ar + dr, 668); ctx.stroke();
      }
      // Hanging Golden Plumb-Line -> Rub el Hizb Star -> Pure Ivory Crescent
      ctx.strokeStyle = '#FAF4E4'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(ax, 92); ctx.lineTo(ax, 275); ctx.stroke();
      FA.drawRubElHizb(ctx, ax, 365, 134, '#FAF4E4', '#091E16', 2.4);
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath(); ctx.arc(ax, 365, 56, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#091E16'; ctx.beginPath(); ctx.arc(ax + 22, 349, 48, 0, Math.PI * 2); ctx.fill();
      // Geometric Base Horizon Steps
      ctx.fillStyle = '#D4B886'; ctx.fillRect(260, 668, 560, 3);
      ctx.fillStyle = 'rgba(212,184,134,0.35)'; ctx.fillRect(320, 682, 440, 1.5);
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'RAMADHAN KAREEM · 1448 HIJRIAH').toUpperCase().slice(0, 38), 'SACRED MIHRAB EDITION',
        String(cfg.brand || 'KAZEPLAY · ARCHITECTURAL SERIES').toUpperCase(), String(cfg.cta || 'HAMPERS · IMSAKIYAH · PPTX').toUpperCase().slice(0, 34),
        '#E2DDD2', '#D4B886', 'rgba(212,184,134,0.32)', 74, 1002);

      const title = String(cfg.title || 'Marhaban\nYa Ramadhan').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 94px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#E2C88E' : '#FAF4E4';
        ctx.fillText(ln, 540, 712 + idx * 88);
      });
      ctx.fillStyle = '#C8C2B4'; ctx.font = `500 15px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.sub || 'HAMPERS CATALOG · IMSAKIYAH A4 · BUKBER EDITION').toUpperCase().slice(0, 56), 540, 916, 2.0, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 990, 114, 62);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'E2C88E', mutCol: 'C8C2B4',
      badgeBox: { x: 0.06, y: 0.055, w: 0.55, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.66, w: 0.84, h: 0.18, align: 'center' }, titlePt: 52,
      subBox: { x: 0.08, y: 0.84, w: 0.84, h: 0.045, align: 'center' },
      ctaBox: { x: 0.50, y: 0.91, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.91, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 03. PACK_LEBARAN_2027 — Woven Ketupat Diamond Tapestry & Solar Halo
  // Symbolism: Interlaced diagonal diamond strips (authentic Javanese ketupat)
  // enclosing a golden circle of purity — forgiveness & family union.
  // =========================================================================
  FA.register('PACK_LEBARAN_2027', {
    bgBase: '#F5F1E6',
    meaning: 'Anyaman diagonal ketupat Nusantara yang merangkai lingkaran emas — simbol fitri, silaturahmi, dan saling memaafkan.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F5F1E6'; ctx.fillRect(0, 0, W, H); }
      // Monumental Ketupat Woven Diamond Sculpture (Center 540, 415)
      const cx = 540, cy = 415, cell = 76;
      ctx.save();
      ctx.translate(cx, cy);
      // Outer Gold Halo Ring symbolizing returning to purity (Fitri)
      ctx.strokeStyle = '#C9A45C'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 266, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([4, 8]); ctx.strokeStyle = 'rgba(15,49,36,0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 294, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // Rotated 45° 4x4 Authentic Interwoven Ketupat Grid!
      ctx.rotate(Math.PI / 4);
      const colors = ['#0F3124', '#C9A45C', '#1D563E', '#EAE2CE'];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const x0 = (c - 2) * cell + 4, y0 = (r - 2) * cell + 4, sz = cell - 8;
          ctx.fillStyle = colors[(r + c) % colors.length];
          ctx.fillRect(x0, y0, sz, sz);
          ctx.strokeStyle = '#F5F1E6'; ctx.lineWidth = 3;
          ctx.strokeRect(x0, y0, sz, sz);
        }
      }
      // Central Golden Medallion Jewel
      ctx.fillStyle = '#F5F1E6'; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F3124'; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'SYAWAL · 1448 HIJRIAH · WOVEN UNITY').toUpperCase().slice(0, 40), 'KETUPAT GEOMETRY',
        String(cfg.brand || 'KAZEPLAY · HERITAGE PRINT').toUpperCase(), String(cfg.cta || 'KARTU UCAPAN · PARCEL · PPTX').toUpperCase().slice(0, 34),
        '#141416', '#9A7640', '#141416', 68, 1004);

      const title = String(cfg.title || 'Eid Mubarak 1448H').trim();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 860, 94, 54, SERIF, 400, 'normal');
      ctx.fillStyle = '#0F3124';
      ctx.fillText(title, 540, 740);
      const blessing = 'Taqabbalallahu Minna Wa Minkum — Mohon Maaf Lahir & Batin';
      FA.fitFont(ctx, blessing, 860, 31, 22, SERIF, 400, 'italic');
      ctx.fillStyle = '#9A7640';
      ctx.fillText(blessing, 540, 852);
      ctx.fillStyle = '#57534E'; ctx.font = `600 13.5px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.sub || 'HALAL BIHALAL · INFO LIBUR TOKO · KATALOG PARCEL').toUpperCase().slice(0, 56), 540, 916, 1.8, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 995, 112, 62);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '0F3124', accCol: '9A7640', mutCol: '57534E',
      badgeBox: { x: 0.06, y: 0.05, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.69, w: 0.88, h: 0.10, align: 'center' }, titlePt: 52,
      subBox: { x: 0.06, y: 0.84, w: 0.88, h: 0.04, align: 'center' },
      ctaBox: { x: 0.50, y: 0.915, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 04. PACK_IMLEK_2027 — Imperial Moon-Gate (Yuedongmen) & Shuangxi Gold Knot
  // Symbolism: Circular Chinese Moon-Gate framing symmetrical Bauhaus Double-
  // Happiness lattice & rising golden solar arcs = endless prosperity & harmony.
  // =========================================================================
  FA.register('PACK_IMLEK_2027', {
    bgBase: '#8F1612',
    meaning: 'Gerbang Bulan (Yuedongmen) & simpul geometri Shuangxi emas — simbol kemakmuran abadi dan harmoni keluarga.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 420, 40, 540, 480, 740);
        g.addColorStop(0, '#B51F19'); g.addColorStop(0.65, '#8F1612'); g.addColorStop(1, '#4B0A08');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      // Imperial Gold Corner Lattice Frame
      ctx.strokeStyle = '#E5C675'; ctx.lineWidth = 2; ctx.strokeRect(42, 42, 996, 996);
      ctx.strokeStyle = 'rgba(229,198,117,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(56, 56, 968, 968);
      // Monumental Obsidian Moon-Gate Circle with Concentric Gold Solar Arcs
      const cx = 540, cy = 415;
      for (let r = 290; r >= 235; r -= 18) {
        ctx.strokeStyle = r === 290 ? '#E5C675' : 'rgba(229,198,117,0.38)';
        ctx.lineWidth = r === 290 ? 2.5 : 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#140909'; ctx.beginPath(); ctx.arc(cx, cy, 224, 0, Math.PI * 2); ctx.fill();
      // Rising Imperial Gold Sun Disc inside Moon-Gate
      ctx.fillStyle = '#E5C675'; ctx.beginPath(); ctx.arc(cx, cy - 38, 92, 0, Math.PI * 2); ctx.fill();
      // Geometric Bauhaus Shuangxi / Imperial Pagoda Lattice Bars
      ctx.fillStyle = '#8F1612';
      ctx.fillRect(cx - 120, cy - 16, 240, 18);
      ctx.fillRect(cx - 140, cy + 28, 280, 18);
      ctx.fillRect(cx - 56, cy - 110, 18, 220);
      ctx.fillRect(cx + 38, cy - 110, 18, 220);
      ctx.strokeStyle = '#FAF4E4'; ctx.lineWidth = 2.2;
      ctx.strokeRect(cx - 96, cy - 96, 192, 192);
      // Center Gold Diamond Medallion
      ctx.fillStyle = '#FAF4E4';
      ctx.beginPath(); ctx.moveTo(cx, cy - 34); ctx.lineTo(cx + 34, cy); ctx.lineTo(cx, cy + 34); ctx.lineTo(cx - 34, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8F1612'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'GONG XI FA CAI · IMLEK 2578').toUpperCase().slice(0, 36), 'IMPERIAL MOON-GATE',
        String(cfg.brand || 'KAZEPLAY · LUNAR EDITION').toUpperCase(), String(cfg.cta || 'HAMPERS · ANGPAO · FLASH SALE').toUpperCase().slice(0, 34),
        '#FAF4E4', '#E5C675', 'rgba(229,198,117,0.42)', 76, 1000);

      const title = String(cfg.title || 'Hongbao Edition').replace(/\n/g, ' ').trim();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 880, 98, 56, SERIF, 400, 'italic');
      ctx.fillStyle = '#FAF4E4'; ctx.fillText(title, 540, 742);
      ctx.fillStyle = '#E5C675'; ctx.font = `700 15px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.sub || 'KEMAKMURAN · HARMONI · ANGPAO EDITION 2578').toUpperCase().slice(0, 56), 540, 868, 2.2, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 990, 114, 62);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'E5C675', mutCol: 'F3DDD6',
      badgeBox: { x: 0.06, y: 0.055, w: 0.50, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.685, w: 0.84, h: 0.11, align: 'center' }, titlePt: 54, titleItalic: true,
      subBox: { x: 0.08, y: 0.80, w: 0.84, h: 0.05, align: 'center' },
      ctaBox: { x: 0.50, y: 0.91, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.91, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 05. PACK_KARTINI_GURU_IBU — Picasso Continuous-Line Melati & Batik Kawung Loom
  // Symbolism: Javanese 4-petal Kawung lotus grid meeting a Picasso one-line
  // feminine profile & golden rising sun ("Habis Gelap Terbitlah Terang").
  // =========================================================================
  FA.register('PACK_KARTINI_GURU_IBU', {
    bgBase: '#111622',
    meaning: 'Tenun geometri Batik Kawung bertemu garis tunggal Pablo Picasso & matahari terbit — Habis Gelap Terbitlah Terang.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#111622'; ctx.fillRect(0, 0, W, H); }
      // Right Archival Cream Art Panel (Split Dark Indigo -> Illuminated Ivory = Dark into Light!)
      ctx.fillStyle = '#F5F0E4'; ctx.fillRect(540, 72, 468, 720);
      // Left Subtle Authentic Batik Kawung 4-Petal Geometric Matrix in Antique Gold
      ctx.save();
      ctx.strokeStyle = 'rgba(212,184,134,0.28)'; ctx.lineWidth = 1.6;
      for (let gx = 104; gx <= 460; gx += 118) {
        for (let gy = 132; gy <= 710; gy += 118) {
          for (let a = 0; a < 4; a++) {
            ctx.save(); ctx.translate(gx, gy); ctx.rotate((a * Math.PI) / 2 + Math.PI / 4);
            ctx.beginPath(); ctx.ellipse(24, 0, 24, 12, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = 'rgba(212,184,134,0.35)';
          ctx.beginPath(); ctx.arc(gx, gy, 4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
      // Right Panel: Rising Terracotta Dawn Disc + Picasso Single-Continuous-Line Feminine Profile & Melati Blossom!
      ctx.fillStyle = '#C85A32'; ctx.beginPath(); ctx.arc(826, 260, 108, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D4B886'; ctx.beginPath(); ctx.arc(714, 578, 76, Math.PI, 0); ctx.fill();
      ctx.save();
      ctx.strokeStyle = '#111622'; ctx.lineWidth = 4.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      // Continuous poetic Picasso-style profile: brow -> serene nose -> lips -> chin -> flowing hair & jasmine stem
      ctx.moveTo(648, 220);
      ctx.bezierCurveTo(695, 196, 742, 232, 742, 290);
      ctx.bezierCurveTo(742, 336, 704, 376, 688, 412);
      ctx.bezierCurveTo(682, 426, 712, 434, 718, 444);
      ctx.bezierCurveTo(702, 456, 720, 470, 706, 488);
      ctx.bezierCurveTo(692, 506, 738, 548, 796, 536);
      ctx.bezierCurveTo(862, 522, 888, 436, 862, 344);
      ctx.bezierCurveTo(840, 262, 756, 174, 678, 174);
      ctx.stroke();
      // Single serene Picasso eye & jasmine 5-petal star blossom
      ctx.beginPath(); ctx.moveTo(718, 342); ctx.quadraticCurveTo(746, 326, 774, 342); ctx.stroke();
      ctx.fillStyle = '#111622'; ctx.beginPath(); ctx.arc(746, 348, 5.5, 0, Math.PI * 2); ctx.fill();
      // Melati blossom on hair crown
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        ctx.fillStyle = '#FAF8F3'; ctx.beginPath();
        ctx.arc(840 + Math.cos(a) * 18, 250 + Math.sin(a) * 18, 10, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#D4B886'; ctx.beginPath(); ctx.arc(840, 250, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'HERITAGE COUTURE · KARTINI · GURU · IBU').toUpperCase().slice(0, 40), 'PICASSO × KAWUNG',
        String(cfg.brand || 'KAZEPLAY · FINE ART SERIES').toUpperCase(), String(cfg.cta || 'INSTANSI · SEKOLAH · BOUTIQUE').toUpperCase().slice(0, 34),
        '#F5F0E4', '#D4B886', 'rgba(212,184,134,0.38)', 44, 1024);

      const title = String(cfg.title || 'Habis Gelap\nTerbitlah Terang.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 430, 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        FA.fitFont(ctx, ln, 440, 72, 42, SERIF, 400, idx === 1 ? 'italic' : 'normal');
        ctx.fillStyle = idx === 1 ? '#D4B886' : '#FAF8F3';
        ctx.fillText(ln, 68, 520 + idx * 78);
      });
      ctx.fillStyle = '#C8C4BA'; ctx.font = `400 17px ${SANS}`;
      FA.wrapLines(ctx, String(cfg.sub || 'Edisi 3-in-1 Hari Kartini, Hari Guru & Hari Ibu — 100% vector seni murni siap edit.'), 430, 3)
        .forEach((ln, i) => ctx.fillText(ln, 68, 700 + i * 28));
      ctx.fillStyle = '#FAF8F3'; ctx.font = `700 14px ${MONO}`;
      FA.drawTracked(ctx, '01 / KARTINI   ·   02 / GURU   ·   03 / HARI IBU', 68, 868, 2.2, 'left');
      FA.drawOptionalLogo(ctx, logoImg, 498, 96, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF8F3', accCol: 'D4B886', mutCol: 'C8C4BA',
      badgeBox: { x: 0.06, y: 0.03, w: 0.56, h: 0.035, align: 'left' },
      titleBox: { x: 0.06, y: 0.48, w: 0.42, h: 0.16, align: 'left' }, titlePt: 44,
      subBox: { x: 0.06, y: 0.65, w: 0.42, h: 0.12, align: 'left' },
      ctaBox: { x: 0.52, y: 0.935, w: 0.42, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.935, w: 0.42, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 06. PACK_AQIQAH_KHITANAN — First Dawn Double-Arch & Picasso Olive Sprig
  // Symbolism: Soft limestone sanctuary arch cradling a rising dawn sun &
  // continuous-line olive sprout = new life, purity & family prayer.
  // =========================================================================
  FA.register('PACK_AQIQAH_KHITANAN', {
    bgBase: '#F4F0E5',
    meaning: 'Lengkungan fajar & tunas zaitun garis tunggal — simbol awal kehidupan yang bersih, teduh, dan penuh doa keluarga.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F4F0E5'; ctx.fillRect(0, 0, W, H); }
      ctx.strokeStyle = '#153328'; ctx.lineWidth = 1.6; ctx.strokeRect(46, 46, 988, 988);
      // Centered Architectural Double Arch Sanctuary
      const cx = 540;
      ctx.fillStyle = '#E8E1D0';
      ctx.beginPath(); ctx.moveTo(315, 595); ctx.lineTo(315, 345); ctx.arc(cx, 345, 225, Math.PI, 0); ctx.lineTo(765, 595); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#153328';
      ctx.beginPath(); ctx.moveTo(360, 595); ctx.lineTo(360, 355); ctx.arc(cx, 355, 180, Math.PI, 0); ctx.lineTo(720, 595); ctx.closePath(); ctx.fill();
      // Rising Warm Dawn Sun + Crescent inside Arch
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.arc(cx, 390, 96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F4F0E5'; ctx.beginPath(); ctx.arc(cx, 345, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.arc(cx + 15, 336, 36, 0, Math.PI * 2); ctx.fill();
      // Picasso Single-Line Symmetrical Olive Sprout Emerging from Arch Base
      ctx.strokeStyle = '#F4F0E5'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, 595); ctx.quadraticCurveTo(cx - 12, 515, cx, 442); ctx.stroke();
      [[-42, 535, -0.5], [42, 535, 0.5], [-34, 488, -0.45], [34, 488, 0.45]].forEach(([dx, ly, rot]) => {
        ctx.save(); ctx.translate(cx + dx * 0.65, ly); ctx.rotate(rot);
        ctx.fillStyle = '#F4F0E5'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'TASYAKURAN AQIQAH & KHITANAN · 1448H').toUpperCase().slice(0, 42), 'COTTON LETTERPRESS',
        String(cfg.brand || 'KAZEPLAY · FAMILY ARCHIVE').toUpperCase(), String(cfg.cta || 'BOX NASI · UNDANGAN WA · DOA').toUpperCase().slice(0, 32),
        '#153328', '#9A7640', 'rgba(21,51,40,0.32)', 82, 994);

      const title = String(cfg.title || 'Muhammad\nArkan Al-Fatih').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 820, 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        FA.fitFont(ctx, ln, 840, 82, 46, SERIF, 400, idx === 1 ? 'italic' : 'normal');
        ctx.fillStyle = idx === 1 ? '#9A7640' : '#153328';
        ctx.fillText(ln, 540, 636 + idx * 80);
      });
      ctx.fillStyle = '#4A4944'; ctx.font = `400 18px ${SANS}`;
      FA.wrapLines(ctx, String(cfg.sub || 'Alhamdulillah telah lahir putra tercinta. Mohon doa agar tumbuh shalih, cerdas, dan membawa berkah.'), 740, 2)
        .forEach((ln, i) => ctx.fillText(ln, 540, 828 + i * 28));
      FA.drawOptionalLogo(ctx, logoImg, 985, 118, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '153328', accCol: '9A7640', mutCol: '4A4944',
      badgeBox: { x: 0.06, y: 0.06, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.59, w: 0.84, h: 0.16, align: 'center' }, titlePt: 46,
      subBox: { x: 0.12, y: 0.77, w: 0.76, h: 0.08, align: 'center' },
      ctaBox: { x: 0.50, y: 0.905, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.905, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 07. PACK_VALENTINE_2027 — Pablo Picasso Cubist Two-Faces-In-One (L'Amour)
  // Symbolism: Genuine Picasso-inspired cubist duality — two interlocking
  // profiles sharing a single continuous golden contour line (two souls, one line).
  // =========================================================================
  FA.register('PACK_VALENTINE_2027', {
    bgBase: '#19090D',
    meaning: 'Dualitas kubisme Pablo Picasso — dua profil wajah yang menyatu dalam satu garis emas tak terputus (L’Amour).',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 410, 40, 540, 460, 720);
        g.addColorStop(0, '#33111A'); g.addColorStop(0.65, '#19090D'); g.addColorStop(1, '#0C0406');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = 'rgba(229,198,133,0.34)'; ctx.lineWidth = 1.4; ctx.strokeRect(44, 44, 992, 992);
      // Monumental Picasso Cubist Two-Faces-In-One Sculpture (Center 540, 415)
      const cx = 540, cy = 415, r = 212;
      // Outer Sculptural Orbital Halo
      ctx.strokeStyle = 'rgba(229,198,133,0.42)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, 268, 0, Math.PI * 2); ctx.stroke();
      // Left Half Profile Plane (Warm Gallery Ivory)
      ctx.fillStyle = '#F3ECE0';
      ctx.beginPath(); ctx.arc(cx - 24, cy, r, Math.PI * 0.5, Math.PI * 1.5); ctx.closePath(); ctx.fill();
      // Right Half Profile Plane (Deep Carmine Crimson)
      ctx.fillStyle = '#BE2C44';
      ctx.beginPath(); ctx.arc(cx + 22, cy, r, -Math.PI * 0.5, Math.PI * 0.5); ctx.closePath(); ctx.fill();
      // Cubist Geometric Cheek & Collar Facets
      ctx.fillStyle = '#E5C685';
      ctx.beginPath(); ctx.moveTo(cx - 24, cy + r); ctx.lineTo(cx + 95, cy + r); ctx.lineTo(cx + 22, cy + r - 92); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#19090D';
      ctx.beginPath(); ctx.moveTo(cx - 24, cy - r); ctx.lineTo(cx - 125, cy - r + 52); ctx.lineTo(cx - 24, cy - r + 106); ctx.closePath(); ctx.fill();
      // Iconic Picasso Single Continuous Golden Line dividing & uniting BOTH faces!
      ctx.save();
      ctx.strokeStyle = '#E5C685'; ctx.lineWidth = 5.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - r - 24);
      ctx.bezierCurveTo(cx + 12, cy - 110, cx + 66, cy - 36, cx + 44, cy + 12);
      ctx.bezierCurveTo(cx + 24, cy + 44, cx - 34, cy + 46, cx - 22, cy + 78);
      ctx.bezierCurveTo(cx - 8, cy + 106, cx + 42, cy + 114, cx + 8, cy + 158);
      ctx.bezierCurveTo(cx - 18, cy + 190, cx + 6, cy + r + 24, cx + 6, cy + r + 24);
      ctx.stroke();
      // Left Cubist Eye (Front-Facing Almond on Ivory)
      ctx.strokeStyle = '#19090D'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 156, cy - 28); ctx.quadraticCurveTo(cx - 102, cy - 68, cx - 50, cy - 28);
      ctx.quadraticCurveTo(cx - 102, cy + 10, cx - 156, cy - 28); ctx.stroke();
      ctx.fillStyle = '#19090D'; ctx.beginPath(); ctx.arc(cx - 102, cy - 28, 16, 0, Math.PI * 2); ctx.fill();
      // Right Cubist Eye (Serene Closed Arc on Carmine)
      ctx.strokeStyle = '#FAF4E4'; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(cx + 68, cy - 24); ctx.quadraticCurveTo(cx + 118, cy + 16, cx + 166, cy - 24); ctx.stroke();
      // Shared Cubist Rose-Gold Lip Accent
      ctx.fillStyle = '#E5C685'; ctx.beginPath(); ctx.ellipse(cx + 8, cy + 92, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'PICASSO CUBIST SERIES · 14 · 02 · 2027').toUpperCase().slice(0, 40), 'TWO SOULS · ONE LINE',
        String(cfg.brand || 'KAZEPLAY · FINE ART').toUpperCase(), String(cfg.cta || 'FLORIST · PATISSERIE · COUPLE').toUpperCase().slice(0, 32),
        '#F3ECE0', '#E5C685', 'rgba(229,198,133,0.35)', 76, 1000);

      const title = String(cfg.title || "L'Amour").trim();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 860, 118, 60, SERIF, 400, 'italic');
      ctx.fillStyle = '#FAF4E4'; ctx.fillText(title, 540, 720);
      ctx.fillStyle = '#E5C685'; ctx.font = `600 14.5px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.sub || 'FLORIST · PATISSERIE · COUPLE EDITION · BUKET & GIFT BOX').toUpperCase().slice(0, 58), 540, 866, 2.0, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 990, 116, 60);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'E5C685', mutCol: 'E5C685',
      badgeBox: { x: 0.06, y: 0.055, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.67, w: 0.84, h: 0.13, align: 'center' }, titlePt: 64, titleItalic: true,
      subBox: { x: 0.08, y: 0.80, w: 0.84, h: 0.05, align: 'center' },
      ctaBox: { x: 0.50, y: 0.91, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.91, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 08. PACK_UNDANGAN_NIKAH — Picasso Single-Line Lovers × Vesica Piscis Letterpress
  // Symbolism: Two golden rings forming a luminous Vesica Piscis union enclosing
  // Pablo Picasso single-line facing profiles, olive laurels & antique wax seal.
  // =========================================================================
  FA.register('PACK_UNDANGAN_NIKAH', {
    bgBase: '#F7F2E8',
    meaning: 'Geometri suci Vesica Piscis, siluet garis tunggal Pablo Picasso dua jiwa berhadapan & segel lilin emas — simbol penyatuan abadi.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F7F2E8'; ctx.fillRect(0, 0, W, H); }
      // Double Letterpress Architectural Frame + Corner Botanical Rosettes
      ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 1.8; ctx.strokeRect(44, 44, 992, 992);
      ctx.strokeStyle = 'rgba(154,118,64,0.38)'; ctx.lineWidth = 1; ctx.strokeRect(58, 58, 964, 964);
      [[58, 58], [1022, 58], [58, 1022], [1022, 1022]].forEach(([rx, ry]) => {
        ctx.fillStyle = '#9A7640';
        ctx.beginPath(); ctx.moveTo(rx, ry - 9); ctx.lineTo(rx + 9, ry); ctx.lineTo(rx, ry + 9); ctx.lineTo(rx - 9, ry); ctx.closePath(); ctx.fill();
      });

      const cx = 540, cy = 368, R = 172, sep = 92;
      // Editorial Architectural Arch Backdrop Panel
      ctx.fillStyle = '#EFE8D8';
      ctx.beginPath(); ctx.moveTo(270, 560); ctx.lineTo(270, 355); ctx.arc(cx, 355, 270, Math.PI, 0); ctx.lineTo(810, 560); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(154,118,64,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();

      // Luminous Burnished Gold Vesica Piscis Intersection
      ctx.save();
      ctx.beginPath(); ctx.arc(cx - sep, cy, R, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = 'rgba(181,148,91,0.28)';
      ctx.beginPath(); ctx.arc(cx + sep, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Interlocking Dual Gold Rings + Fine Orbital Echo
      ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(cx - sep, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + sep, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(154,118,64,0.32)'; ctx.lineWidth = 1.1; ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.arc(cx - sep, cy, R + 18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + sep, cy, R + 18, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Pablo Picasso Continuous Single-Line Facing Couple Profiles (Left & Right kissing the Sacred Center!)
      ctx.save();
      ctx.strokeStyle = '#141416'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // Left profile facing right
      ctx.beginPath();
      ctx.moveTo(cx - 108, cy - 92);
      ctx.bezierCurveTo(cx - 56, cy - 108, cx - 26, cy - 68, cx - 28, cy - 28);
      ctx.bezierCurveTo(cx - 28, cy - 8, cx - 12, cy + 4, cx - 26, cy + 16);
      ctx.bezierCurveTo(cx - 18, cy + 28, cx - 32, cy + 42, cx - 24, cy + 56);
      ctx.bezierCurveTo(cx - 48, cy + 88, cx - 92, cy + 92, cx - 118, cy + 72);
      ctx.stroke();
      // Right profile facing left (mirror harmonic line)
      ctx.beginPath();
      ctx.moveTo(cx + 108, cy - 92);
      ctx.bezierCurveTo(cx + 56, cy - 108, cx + 26, cy - 68, cx + 28, cy - 28);
      ctx.bezierCurveTo(cx + 28, cy - 8, cx + 12, cy + 4, cx + 26, cy + 16);
      ctx.bezierCurveTo(cx + 18, cy + 28, cx + 32, cy + 42, cx + 24, cy + 56);
      ctx.bezierCurveTo(cx + 48, cy + 88, cx + 92, cy + 92, cx + 118, cy + 72);
      ctx.stroke();
      // Delicate serene closed lashes on both profiles
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx - 72, cy - 32); ctx.quadraticCurveTo(cx - 56, cy - 20, cx - 42, cy - 32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 72, cy - 32); ctx.quadraticCurveTo(cx + 56, cy - 20, cx + 42, cy - 32); ctx.stroke();
      ctx.restore();

      // Embossed Antique-Gold Wax Seal Crest at Arch Base
      ctx.fillStyle = '#9A7640'; ctx.beginPath(); ctx.arc(cx, 558, 38, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#F7F2E8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, 558, 31, 0, Math.PI * 2); ctx.stroke();

      // Engraved Symmetrical Botanical Laurel Sprigs flanking the Seal
      for (const side of [-1, 1]) {
        ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx + side * 46, 558); ctx.quadraticCurveTo(cx + side * 145, 556, cx + side * 235, 558); ctx.stroke();
        for (let k = 1; k <= 4; k++) {
          ctx.save(); ctx.translate(cx + side * (56 + k * 38), 558 - (k % 2 === 0 ? 7 : -7));
          ctx.rotate(side * (k % 2 === 0 ? -0.45 : 0.45));
          ctx.fillStyle = '#9A7640'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      if (artOnly) return;

      const mono = String(cfg.monogram || 'D · R').trim();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#9A7640'; ctx.font = `700 13.5px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.badge || 'THE WEDDING INVITATION · EDITION MMXXVII').toUpperCase(), 540, 106, 3.0, 'center');
      ctx.fillStyle = '#FAF7F0'; ctx.font = `italic 400 24px ${SERIF}`;
      ctx.fillText(mono.slice(0, 6), cx, 559);

      const title = String(cfg.title || 'Dinda & Raka').replace(/\n/g, ' ').trim();
      ctx.textAlign = 'center';
      FA.fitFont(ctx, title, 860, 112, 56, SERIF, 400, 'italic');
      ctx.fillStyle = '#141416'; ctx.textBaseline = 'top';
      ctx.fillText(title, 540, 624);
      ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(360, 762); ctx.lineTo(720, 762); ctx.stroke();
      ctx.fillStyle = '#4A4842'; ctx.font = `600 15px ${MONO}`;
      FA.wrapLines(ctx, String(cfg.sub || 'MINGGU · 25 MEI 2027 · 09.00 WIB · BALLROOM NUSANTARA'), 780, 2)
        .forEach((ln, i) => FA.drawTracked(ctx, ln.toUpperCase(), 540, 788 + i * 28, 1.8, 'center'));
      ctx.fillStyle = '#9A7640'; ctx.font = `700 12.5px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.cta || 'LETTERPRESS FINE-ART · STORY + RSVP WHATSAPP').toUpperCase().slice(0, 50), 540, 944, 2.2, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 970, 86, 54);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '141416', accCol: '9A7640', mutCol: '4A4842',
      badgeBox: { x: 0.15, y: 0.085, w: 0.70, h: 0.04, align: 'center' },
      titleBox: { x: 0.08, y: 0.58, w: 0.84, h: 0.12, align: 'center' }, titlePt: 58,
      subBox: { x: 0.10, y: 0.725, w: 0.80, h: 0.08, align: 'center' },
      ctaBox: { x: 0.10, y: 0.865, w: 0.80, h: 0.04, align: 'center' },
    }),
  });

  // =========================================================================
  // 09. PACK_ULANG_TAHUN_PARTY — Alexander Calder × Joan Miro Kinetic Brass Mobile
  // Symbolism: Balanced suspended brass kinetic sculpture with primary modernist
  // celestial spheres, Bauhaus crescents & golden starbursts celebrating a milestone.
  // =========================================================================
  FA.register('PACK_ULANG_TAHUN_PARTY', {
    bgBase: '#0C101B',
    meaning: 'Patung gantung kinetik Alexander Calder × Joan Miró — keseimbangan bola warna murni & bintang emas merayakan babak usia baru.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 360, 40, 540, 420, 720);
        g.addColorStop(0, '#18213A'); g.addColorStop(0.65, '#0C101B'); g.addColorStop(1, '#070910');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = 'rgba(229,198,133,0.34)'; ctx.lineWidth = 1.4; ctx.strokeRect(42, 42, 996, 996);

      // Subtle Celestial Orbit Rings
      ctx.strokeStyle = 'rgba(229,198,133,0.22)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(540, 365, 255, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([4, 8]);
      ctx.beginPath(); ctx.arc(540, 365, 305, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.setLineDash([]);

      // Alexander Calder Suspended Brass Wire Mobile (Origin Top Center x:540, y:102)
      ctx.save();
      ctx.strokeStyle = '#E5C685'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      // Primary suspension spine & upper sweeping balance arm
      ctx.beginPath(); ctx.moveTo(540, 102); ctx.lineTo(540, 212); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(235, 255); ctx.quadraticCurveTo(540, 162, 835, 224); ctx.stroke();
      // Left secondary suspension & lower curved balance arm
      ctx.beginPath(); ctx.moveTo(315, 232); ctx.lineTo(315, 385); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(195, 425); ctx.quadraticCurveTo(315, 355, 455, 398); ctx.stroke();
      // Right secondary suspension & crescent mobile arm
      ctx.beginPath(); ctx.moveTo(758, 216); ctx.lineTo(758, 345); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(625, 372); ctx.quadraticCurveTo(758, 312, 882, 358); ctx.stroke();
      // Center vertical plumb line down to sculptural fluted champagne pedestal
      ctx.beginPath(); ctx.moveTo(540, 212); ctx.lineTo(540, 445); ctx.stroke();

      // Calder/Miro Modernist Suspended Weights (Cobalt, Vermilion, Champagne Gold, Ivory, Emerald)
      // Centerpiece Golden Solar Disc & Crescent Eclipse
      ctx.fillStyle = '#E5C685'; ctx.beginPath(); ctx.arc(540, 468, 76, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0C101B'; ctx.beginPath(); ctx.arc(572, 444, 48, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath(); ctx.arc(540, 212, 14, 0, Math.PI * 2); ctx.fill();

      // Left Counterweights: Cobalt Sphere + Vermilion Fin + Ivory Crescent
      ctx.fillStyle = '#2554C7'; ctx.beginPath(); ctx.arc(235, 290, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E0432D';
      ctx.beginPath(); ctx.moveTo(195, 425); ctx.bezierCurveTo(150, 485, 205, 540, 245, 500); ctx.bezierCurveTo(222, 476, 215, 448, 195, 425); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath(); ctx.arc(455, 412, 26, 0, Math.PI * 2); ctx.fill();

      // Right Counterweights: Vermilion Orb + Emerald Semi-Disc + Champagne Drop
      ctx.fillStyle = '#E0432D'; ctx.beginPath(); ctx.arc(835, 256, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1D7455'; ctx.beginPath(); ctx.arc(625, 396, 42, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E5C685';
      ctx.beginPath(); ctx.moveTo(882, 358); ctx.lineTo(914, 428); ctx.lineTo(882, 468); ctx.lineTo(850, 428); ctx.closePath(); ctx.fill();

      // Joan Miro 8-Point Celestial Starbursts
      [[420, 275, 22], [662, 252, 18], [348, 535, 16], [765, 518, 22]].forEach(([sx, sy, sr]) => {
        ctx.strokeStyle = '#E5C685'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - sr, sy); ctx.lineTo(sx + sr, sy);
        ctx.moveTo(sx, sy - sr); ctx.lineTo(sx, sy + sr);
        ctx.moveTo(sx - sr * 0.62, sy - sr * 0.62); ctx.lineTo(sx + sr * 0.62, sy + sr * 0.62);
        ctx.moveTo(sx + sr * 0.62, sy - sr * 0.62); ctx.lineTo(sx - sr * 0.62, sy + sr * 0.62);
        ctx.stroke();
        ctx.fillStyle = '#FAF4E4'; ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || "INVITATION D'ANNIVERSAIRE · SOIRÉE N° 17").toUpperCase().slice(0, 42), 'CALDER × MIRÓ MOBILE',
        String(cfg.brand || 'KAZEPLAY · SOIRÉE').toUpperCase(), String(cfg.cta || 'PRIVATE DINNER · RSVP WHATSAPP').toUpperCase().slice(0, 34),
        '#FAF4E4', '#E5C685', 'rgba(229,198,133,0.34)', 72, 1004);

      const title = String(cfg.title || "Alya's Sweet\nSeventeen.").trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        FA.fitFont(ctx, ln, 860, 92, 50, SERIF, 400, idx === 1 ? 'italic' : 'normal');
        ctx.fillStyle = idx === 1 ? '#E5C685' : '#FAF4E4';
        ctx.fillText(ln, 540, 646 + idx * 86);
      });
      ctx.fillStyle = '#C8C5BC'; ctx.font = `600 14px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.sub || 'SABTU, 18 APRIL 2027 · 16.00 WIB · ROOFTOP SENJA').toUpperCase().slice(0, 58), 540, 876, 1.8, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 990, 114, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'E5C685', mutCol: 'C8C5BC',
      badgeBox: { x: 0.06, y: 0.05, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.61, w: 0.84, h: 0.17, align: 'center' }, titlePt: 50,
      subBox: { x: 0.08, y: 0.815, w: 0.84, h: 0.045, align: 'center' },
      ctaBox: { x: 0.50, y: 0.915, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 10. PACK_NATAL_YEAREND — Josef Muller-Brockmann 72-Ray Polaris Op-Art Print
  // Symbolism: 72 harmonic golden-ratio beams radiating from North Star Polaris
  // = guiding winter light, hope & calm year-end luxury.
  // =========================================================================
  FA.register('PACK_NATAL_YEAREND', {
    bgBase: '#071711',
    meaning: '72 garis pancaran rasio emas Swiss Op-Art & Bintang Polaris — simbol cahaya penuntun, ketenangan, dan kemewahan akhir tahun.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 420, 30, 540, 440, 720);
        g.addColorStop(0, '#143326'); g.addColorStop(0.58, '#091913'); g.addColorStop(1, '#040B08');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = 'rgba(226,200,142,0.38)'; ctx.lineWidth = 1.4; ctx.strokeRect(38, 38, 1004, 1004);
      FA.drawOpArtPolaris(ctx, 540, 420, 1.0, '#F5E2B0', '#D4B886', '#FAF4E4', '#091913');
      if (artOnly) return;

      ctx.textBaseline = 'middle'; ctx.font = `700 13px ${MONO}`; ctx.fillStyle = '#E2C88E';
      FA.drawTracked(ctx, 'MERRY CHRISTMAS · SELAMAT HARI NATAL', 70, 74, 2.2, 'left');
      FA.drawTracked(ctx, '25 · 12 · 2027', 1010, 74, 2.2, 'right');

      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#E2C88E'; ctx.font = `700 12.5px ${MONO}`;
      FA.drawTracked(ctx, 'BINTANG POLARIS · DAMAI NATAL & AKHIR TAHUN', 540, 818, 2.4, 'center');

      const title = String(cfg.title || 'Merry Christmas & Year-End').replace(/\n/g, ' ').trim();
      const idxAmp = title.indexOf('&');
      if (idxAmp > 0) {
        const left = title.slice(0, idxAmp).trim() + ' ';
        const right = title.slice(idxAmp).trim();
        const rfL = FA.resolveUserFont(SERIF, 400, 'normal');
        const rfR = FA.resolveUserFont(SERIF, 400, 'italic');
        const scaleMul = cfg.titleSize ? Math.max(0.7, Math.min(1.25, Number(cfg.titleSize) / 72)) : 1;
        let sz = Math.round(78 * scaleMul);
        let wL = 0, wR = 0;
        while (sz > 38) {
          ctx.font = `${rfL.st} ${rfL.w} ${sz}px ${rfL.fam}`; wL = ctx.measureText(left).width;
          ctx.font = `${rfR.st} ${rfR.w} ${sz}px ${rfR.fam}`; wR = ctx.measureText(right).width;
          if (wL + wR <= 780) break;
          sz -= 2;
        }
        const sx = 540 - (wL + wR) / 2;
        ctx.textAlign = 'left';
        ctx.font = `${rfL.st} ${rfL.w} ${sz}px ${rfL.fam}`; ctx.fillStyle = '#FAF4E4'; ctx.fillText(left, sx, 850);
        ctx.font = `${rfR.st} ${rfR.w} ${sz}px ${rfR.fam}`; ctx.fillStyle = '#E2C88E'; ctx.fillText(right, sx + wL, 850);
      } else {
        FA.fitFont(ctx, title, 800, 86, 46, SERIF, 400, 'normal');
        ctx.fillStyle = '#FAF4E4'; ctx.fillText(title, 540, 848);
      }
      ctx.fillStyle = 'rgba(226,200,142,0.45)'; ctx.fillRect(400, 962, 280, 1.4);
      ctx.fillStyle = '#C8BFA8'; ctx.font = `600 12.5px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.cta || 'HAMPERS NATAL · YEAR-END SALE · CORPORATE GREETING').toUpperCase().slice(0, 62), 540, 984, 2.0, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 995, 110, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'E2C88E', mutCol: 'C8BFA8',
      badgeBox: { x: 0.06, y: 0.055, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.79, w: 0.88, h: 0.10, align: 'center' }, titlePt: 50,
      ctaBox: { x: 0.06, y: 0.90, w: 0.88, h: 0.04, align: 'center' },
    }),
  });

  // =========================================================================
  // 11. PACK_NEWYEAR_2027 — Art Deco x Swiss Celestial Meridian Eclipse (2027)
  // Symbolism: Old orbit eclipsing cleanly into a blazing champagne 2027 horizon
  // with precision astronomical meridian rings = fresh era & bold ambition.
  // =========================================================================
  FA.register('PACK_NEWYEAR_2027', {
    bgBase: '#080A0F',
    meaning: 'Meridian langit Art Deco & gerhana fajar emas — tahun lama berlalu, cakrawala baru 2027 terbit presisi.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 395, 30, 540, 420, 740);
        g.addColorStop(0, '#1D1B17'); g.addColorStop(0.55, '#0B0D14'); g.addColorStop(1, '#06070B');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = 'rgba(212,175,55,0.42)'; ctx.lineWidth = 1.4; ctx.strokeRect(42, 42, 996, 996);
      const cx = 540, cy = 352;
      // Art Deco Celestial Astrolabe Sunburst Fan (Upper Hemisphere cleanly above 2027 band!)
      ctx.save();
      for (let i = 0; i <= 36; i++) {
        const a = Math.PI + (i * Math.PI) / 36;
        ctx.strokeStyle = i % 6 === 0 ? 'rgba(229,198,117,0.78)' : 'rgba(212,175,55,0.22)';
        ctx.lineWidth = i % 6 === 0 ? 2 : 1;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
        ctx.lineTo(cx + Math.cos(a) * 296, cy + Math.sin(a) * 296); ctx.stroke();
      }
      // Astronomical Meridian Rings
      ctx.strokeStyle = '#D4AF37'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, cy, 212, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(250,244,228,0.34)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(cx, cy, 326, 96, -0.18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy, 326, 96, 0.18, 0, Math.PI * 2); ctx.stroke();
      // Eclipsed Obsidian Moon revealing Blazing 24K Gold Corona
      ctx.fillStyle = '#E5C675'; ctx.beginPath(); ctx.arc(cx, cy, 114, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#080A0F'; ctx.beginPath(); ctx.arc(cx - 26, cy - 16, 102, 0, Math.PI * 2); ctx.fill();
      // Sovereign Obsidian Numeral Band (Zero overlap with crescent!)
      ctx.fillStyle = '#080A0F'; ctx.fillRect(108, 492, 864, 154);
      ctx.strokeStyle = '#D4AF37'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(108, 492); ctx.lineTo(972, 492); ctx.moveTo(108, 646); ctx.lineTo(972, 646); ctx.stroke();
      // Left & Right Brass Meridian Diamonds
      [148, 932].forEach((dx) => {
        ctx.fillStyle = '#E5C675';
        ctx.beginPath(); ctx.moveTo(dx, 557); ctx.lineTo(dx + 12, 569); ctx.lineTo(dx, 581); ctx.lineTo(dx - 12, 569); ctx.closePath(); ctx.fill();
      });
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'CELESTIAL MERIDIAN · 01 · 01 · 2027').toUpperCase().slice(0, 38), 'ART DECO SWISS',
        String(cfg.brand || 'KAZEPLAY').toUpperCase(), String(cfg.cta || 'IG FEED · STORY · POSTER A4 · PPTX').toUpperCase().slice(0, 36),
        '#FAF4E4', '#E5C675', 'rgba(212,175,55,0.36)', 76, 1002);

      // Monumental Sculptural "2027" floating cleanly inside Sovereign Band
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `800 128px ${SYNE}`; ctx.fillStyle = '#FAF4E4';
      ctx.fillText('2027', cx, 572);

      const title = String(cfg.title || 'Selamat Tahun Baru 2027').replace(/\n/g, ' ').trim();
      ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 880, 82, 48, SERIF, 400, 'italic');
      ctx.fillStyle = '#E5C675'; ctx.fillText(title, 540, 706);
      ctx.fillStyle = '#C8C2B4'; ctx.font = `400 18px ${SANS}`;
      FA.wrapLines(ctx, String(cfg.sub || 'Kampanye midnight champagne & geometri celestial untuk restoran, hotel & brand korporat.'), 760, 2)
        .forEach((ln, i) => ctx.fillText(ln, 540, 822 + i * 28));
      FA.drawOptionalLogo(ctx, logoImg, 990, 114, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'E5C675', mutCol: 'C8C2B4',
      badgeBox: { x: 0.06, y: 0.055, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.675, w: 0.84, h: 0.10, align: 'center' }, titlePt: 46, titleItalic: true,
      subBox: { x: 0.12, y: 0.775, w: 0.76, h: 0.08, align: 'center' },
      ctaBox: { x: 0.50, y: 0.91, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.91, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 12. PACK_WISUDA_GRAD — Ascension Steps Pyramid & Golden Laurel Apex
  // Symbolism: 5 stepped architectural tiers representing years of discipline
  // rising toward a golden diamond mortarboard apex crowned by laurel arcs.
  // =========================================================================
  FA.register('PACK_WISUDA_GRAD', {
    bgBase: '#0C1424',
    meaning: 'Lima anak tangga arsitektural menuju puncak mahkota laurel emas — simbol dedikasi ilmu dan kelulusan terhormat.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#0C1424'; ctx.fillRect(0, 0, W, H); }
      ctx.strokeStyle = 'rgba(216,188,122,0.40)'; ctx.lineWidth = 1.5; ctx.strokeRect(42, 42, 996, 996);
      const cx = 540;
      // Symmetrical Geometric Laurel Wreath Arcs
      ctx.save();
      for (const side of [-1, 1]) {
        ctx.strokeStyle = '#D8BC7A'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(cx, 350, 224, side === -1 ? Math.PI * 0.68 : -Math.PI * 0.28, side === -1 ? Math.PI * 1.28 : Math.PI * 0.32); ctx.stroke();
        for (let k = 0; k < 7; k++) {
          const ang = (side === -1 ? Math.PI * 0.74 + k * 0.24 : Math.PI * 0.26 - k * 0.24);
          const lx = cx + Math.cos(ang) * 224, ly = 350 + Math.sin(ang) * 224;
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang + side * 0.6);
          ctx.fillStyle = '#D8BC7A'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      // Sculptural Golden Diamond Mortarboard Apex + Vertical Tassel Drop
      ctx.fillStyle = '#D8BC7A';
      ctx.beginPath(); ctx.moveTo(cx, 178); ctx.lineTo(cx + 128, 248); ctx.lineTo(cx, 318); ctx.lineTo(cx - 128, 248); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0C1424'; ctx.beginPath(); ctx.arc(cx, 248, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FAF4E4'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cx + 128, 248); ctx.lineTo(cx + 128, 355); ctx.stroke();
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath(); ctx.arc(cx + 128, 362, 10, 0, Math.PI * 2); ctx.fill();
      // 5 Architectural Ascension Pyramid Tiers
      const tiers = [
        [180, 390, '#D8BC7A'], [280, 440, '#233659'], [380, 490, '#1B2B47'], [480, 540, '#16233B'], [580, 590, '#D8BC7A'],
      ];
      tiers.forEach(([w, y, col], idx) => {
        ctx.fillStyle = col;
        ctx.fillRect(cx - w / 2, y, w, idx === 0 || idx === 4 ? 14 : 38);
      });
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'ACADEMIC CONVOCATION MONOGRAPH · MMXXVII').toUpperCase().slice(0, 42), 'ASCENSION SERIES',
        String(cfg.brand || 'ROYAL COBALT ARCHIVE').toUpperCase(), String(cfg.cta || 'BUKET · UCAPAN · SLIDE SIDANG').toUpperCase().slice(0, 32),
        '#FAF4E4', '#D8BC7A', 'rgba(216,188,122,0.34)', 76, 1000);

      const title = String(cfg.title || 'Class of 2027').replace(/\n/g, ' ').trim();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 860, 108, 56, SERIF, 400, 'normal');
      ctx.fillStyle = '#FAF4E4'; ctx.fillText(title, 540, 676);
      ctx.fillStyle = '#D8BC7A'; ctx.font = `italic 400 36px ${SERIF}`;
      ctx.fillText(String(cfg.sub || 'Akhir satu bab, awal perjalanan panjang.').slice(0, 62), 540, 804);
      FA.drawOptionalLogo(ctx, logoImg, 990, 114, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'D8BC7A', mutCol: 'D8BC7A',
      badgeBox: { x: 0.06, y: 0.055, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.625, w: 0.84, h: 0.11, align: 'center' }, titlePt: 58,
      subBox: { x: 0.08, y: 0.745, w: 0.84, h: 0.06, align: 'center' },
      ctaBox: { x: 0.50, y: 0.91, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.91, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 13. PACK_SULTAN_ALL_ACCESS — 24K Concentric Vault Dial & Emerald Diamond Key
  // Symbolism: Precision bank-vault concentric golden dial rings unlocking a
  // faceted emerald-and-gold master prism key = 1 key for the entire studio.
  // =========================================================================
  FA.register('PACK_SULTAN_ALL_ACCESS', {
    bgBase: '#09090B',
    meaning: 'Dial brankas emas konsentris & prisma kunci berlian zamrud — satu kunci master membuka seluruh 37+ karya KazePlay.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(640, 390, 20, 640, 410, 680);
        g.addColorStop(0, '#1B2822'); g.addColorStop(0.55, '#0B0C0E'); g.addColorStop(1, '#070709');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(212,184,134,0.06)', 1);
      const cx = 695, cy = 410;
      // Precision Concentric Vault Dial Rings + 36 Degree Tick Marks
      [252, 210, 162].forEach((r, idx) => {
        ctx.strokeStyle = idx === 1 ? '#D4B886' : 'rgba(212,184,134,0.34)';
        ctx.lineWidth = idx === 1 ? 2.2 : 1.1;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      });
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI * 2) / 36;
        const r1 = i % 3 === 0 ? 222 : 236, r2 = 252;
        ctx.strokeStyle = i % 9 === 0 ? '#FAF4E4' : 'rgba(212,184,134,0.52)';
        ctx.lineWidth = i % 9 === 0 ? 2.4 : 1.1;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
      }
      // Sculptural Faceted Emerald & 24K Gold Diamond Prism Key
      ctx.fillStyle = '#0F4A36';
      ctx.beginPath(); ctx.moveTo(cx, cy - 135); ctx.lineTo(cx + 108, cy); ctx.lineTo(cx, cy + 135); ctx.lineTo(cx - 108, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1D7455';
      ctx.beginPath(); ctx.moveTo(cx, cy - 135); ctx.lineTo(cx + 108, cy); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#D4B886';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 108, cy); ctx.lineTo(cx, cy + 135); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#FAF4E4'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx, cy - 135); ctx.lineTo(cx + 108, cy); ctx.lineTo(cx, cy + 135); ctx.lineTo(cx - 108, cy); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#09090B'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'KAZEPLAY · PRO PASS · ALL-ACCESS VAULT').toUpperCase().slice(0, 42), '● 30 HARI PENUH',
        String(cfg.brand || 'KAZEPLAY.VERCEL.APP').toUpperCase(), 'TANPA AUTO-DEBIT',
        '#FAF9F6', '#D4B886', '#2A2A32', 72, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 13px ${MONO}`;
      FA.drawTracked(ctx, 'MASTER KEY // VAULT-37', 68, 178, 2.2, 'left');
      ['01 / 41+ SENI GRAFIS VECTOR', '02 / 4 WEBSITE LIVE HTML5', '03 / 9 OTOMATISASI PRO', '04 / CANVA .PPTX + SVG'].forEach((it, idx) => {
        const yy = 232 + idx * 54;
        ctx.fillStyle = idx === 0 ? '#1D7455' : '#D4B886'; ctx.fillRect(68, yy, 3.5, 28);
        ctx.fillStyle = '#F4F0E6'; ctx.font = `600 14.5px ${MONO}`;
        ctx.fillText(it, 84, yy + 6);
      });

      const title = String(cfg.title || 'Satu akses.\nTiga puluh hari.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 560, 2);
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 84px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#D4B886' : '#FAF9F6';
        ctx.fillText(ln, 68, 728 + idx * 82);
      });
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 48px ${SERIF}`;
      ctx.fillText('Rp 49.000', 1012, 796);
      ctx.fillStyle = '#D4B886'; ctx.font = `700 12.5px ${MONO}`;
      FA.drawTracked(ctx, '/ 30 HARI · HEMAT 62%', 1012, 862, 1.8, 'right');
      FA.drawOptionalLogo(ctx, logoImg, 430, 118, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'D4B886', mutCol: 'C8C4BA',
      badgeBox: { x: 0.06, y: 0.05, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.675, w: 0.58, h: 0.17, align: 'left' }, titlePt: 46,
      ctaBox: { x: 0.66, y: 0.74, w: 0.28, h: 0.08, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 14. PACK_AGENCY_WHITELABEL — Teenage Engineering x Linear 3D Stack ARCH-27
  // Symbolism: 3 floating isometric architectural plates (wireframe, obsidian,
  // brushed gold) topped by a precision datum reticle = invisible B2B infrastructure.
  // =========================================================================
  FA.register('PACK_AGENCY_WHITELABEL', {
    bgBase: '#0B0B0D',
    meaning: 'Monolit arsitektur isometrik 3 lapis Teenage Engineering × Linear — infrastruktur B2B agensi tanpa watermark.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(755, 380, 20, 755, 380, 720);
        g.addColorStop(0, '#201D17'); g.addColorStop(0.62, '#0B0B0D'); g.addColorStop(1, '#070709');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      FA.drawIsometricStack(ctx, 690, 405, 1.0, [
        { z: -70, h: 26, top: '#141418', left: '#0E0E10', right: '#18181C', stroke: '#52525B', op: 0.95 },
        { z: 10, h: 26, top: '#1C1B19', left: '#0E0E10', right: '#18181C', stroke: '#9A7640', op: 0.96 },
        { z: 92, h: 24, top: '#D4B886', left: '#9A7640', right: '#B89558', stroke: '#FAF9F6', op: 0.98 },
        { z: 170, h: 12, top: '', stroke: '#FAF9F6', op: 0.72 },
      ], '#F9572A');
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || 'B2B AGENCY · WHITE-LABEL SYSTEM').toUpperCase().slice(0, 38), '● 0% WATERMARK',
        String(cfg.brand || 'KAZEPLAY AGENCY').toUpperCase(), 'LISENSI B2B · 30 HARI',
        '#FAF9F6', '#D4B886', '#2A2A32', 72, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 14px ${MONO}`;
      FA.drawTracked(ctx, 'SYS.SPEC // ARCH-27', 68, 360, 2.0, 'left');
      [
        ['ZERO FOOTER KAZEPLAY DI /u & /m', '#F9572A'],
        ['EXPORT PDF & PPTX BRAND AGENSI', '#D4B886'],
        ['UNLIMITED KLIEN · 30 HARI PENUH', '#71717A'],
      ].forEach(([txt, col], idx) => {
        const yy = 408 + idx * 46;
        ctx.fillStyle = col; ctx.fillRect(68, yy, 3.5, 24);
        ctx.fillStyle = '#F4F0E6'; ctx.font = `600 14.5px ${MONO}`;
        ctx.fillText(txt, 86, yy + 4);
      });

      const title = String(cfg.title || 'Studio Kamu.\nTanpa Branding.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 560, 2);
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 84px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#D4B886' : '#FAF9F6';
        ctx.fillText(ln, 68, 742 + idx * 82);
      });
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 46px ${SERIF}`;
      ctx.fillText('Rp 149.000', 1012, 812);
      ctx.fillStyle = '#D4B886'; ctx.font = `700 12px ${MONO}`;
      FA.drawTracked(ctx, '/ 30 HARI · LISENSI B2B', 1012, 872, 1.8, 'right');
      FA.drawOptionalLogo(ctx, logoImg, 440, 120, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'D4B886', mutCol: 'D4CFC5',
      badgeBox: { x: 0.06, y: 0.05, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.685, w: 0.58, h: 0.16, align: 'left' }, titlePt: 46,
      ctaBox: { x: 0.66, y: 0.75, w: 0.28, h: 0.08, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 15. PACK_FREE_STARTER — Picasso x Kandinsky First-Stroke Bauhaus Canvas
  // Symbolism: The 3 pure Bauhaus primary forms (square, circle, triangle)
  // balanced on a golden-ratio grid = the pure origin of graphic creation.
  // =========================================================================
  FA.register('PACK_FREE_STARTER', {
    bgBase: '#FAF7F0',
    meaning: 'Tiga bentuk primordial Bauhaus (persegi, lingkaran, segitiga) di atas grid rasio emas — titik mula kebebasan berkarya.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#FAF7F0'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(14,14,16,0.06)', 1);
      // Bauhaus Constructivist Primary Sculpture (Right-Center Composition)
      // Deep Obsidian Monolith Square
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(540, 146, 360, 360);
      // Warm Antique Bronze Perfect Circle overlapping Square
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.arc(620, 520, 184, 0, Math.PI * 2); ctx.fill();
      // Deep Forest Triangle slicing cleanly through the Equilibrium
      ctx.fillStyle = '#123C2D';
      ctx.beginPath(); ctx.moveTo(790, 290); ctx.lineTo(1008, 704); ctx.lineTo(572, 704); ctx.closePath(); ctx.fill();
      // Crisp Ivory Negative-Space Cutout Circle & Diagonal Construction Axis
      ctx.fillStyle = '#FAF7F0'; ctx.beginPath(); ctx.arc(790, 550, 62, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0E0E10'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(476, 704); ctx.lineTo(960, 146); ctx.stroke();
      ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(720, 425, 292, 0, Math.PI * 2); ctx.stroke();
      if (artOnly) return;

      drawEditorialMeta(ctx, String(cfg.badge || '00 / OPEN ARCHIVE · STARTER EDITION').toUpperCase().slice(0, 40), 'RP 0 · GRATIS 100%',
        String(cfg.brand || 'KAZEPLAY · OPEN STUDIO').toUpperCase(), String(cfg.cta || 'UJI STUDIO & CANVA .PPTX').toUpperCase().slice(0, 34),
        '#0E0E10', '#123C2D', '#0E0E10', 68, 1004);

      const title = String(cfg.title || 'Starter\nSpecimen.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 430, 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 104px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#123C2D' : '#0E0E10';
        ctx.fillText(ln, 68, 178 + idx * 96);
      });
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(68, 412, 92, 2.5);
      ctx.fillStyle = '#4A4843'; ctx.font = `400 18.5px ${SANS}`;
      FA.wrapLines(ctx, String(cfg.sub || 'Titik mula bagi kreator & UMKM yang menolak desain pasaran. Edit langsung di browser & export HD tanpa watermark.'), 420, 4)
        .forEach((ln, i) => ctx.fillText(ln, 68, 444 + i * 31));
      ctx.fillStyle = '#123C2D'; ctx.fillRect(68, 788, 356, 74);
      ctx.fillStyle = '#FAF7F0'; ctx.font = `700 15px ${MONO}`; ctx.textBaseline = 'middle';
      FA.drawTracked(ctx, 'COBA GRATIS SEKARANG  ↗', 246, 825, 1.8, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 470, 114, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '0E0E10', accCol: '123C2D', mutCol: '4A4843',
      badgeBox: { x: 0.06, y: 0.05, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.165, w: 0.42, h: 0.20, align: 'left' }, titlePt: 56,
      subBox: { x: 0.06, y: 0.41, w: 0.40, h: 0.15, align: 'left' },
      ctaBox: { x: 0.50, y: 0.915, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 15B. PACK_DEEPAVALI_DIWALI — Sacred 16-Petal Rangoli Mandala & Golden Diya
  // Symbolism: Mathematical Kolam/Rangoli lotus geometry & sculptural saffron
  // oil-lamp flame = triumph of light over darkness & wisdom over ignorance.
  // =========================================================================
  FA.register('PACK_DEEPAVALI_DIWALI', {
    bgBase: '#1C0814',
    meaning: 'Mandala Rangoli 16 kelopak & pelita Diya emas 24K — simbol kemenangan cahaya, kebijaksanaan, dan keberkahan Deepavali.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 410, 30, 540, 440, 740);
        g.addColorStop(0, '#3C1028'); g.addColorStop(0.62, '#1C0814'); g.addColorStop(1, '#0D0309');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = 'rgba(242,183,56,0.44)'; ctx.lineWidth = 1.6; ctx.strokeRect(42, 42, 996, 996);
      const cx = 540, cy = 415;
      // 16-Petal Mathematical Rangoli / Kolam Sacred Mandala
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
        ctx.strokeStyle = i % 2 === 0 ? '#F2B738' : 'rgba(232,74,127,0.68)';
        ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -108); ctx.quadraticCurveTo(44, -190, 0, -268); ctx.quadraticCurveTo(-44, -190, 0, -108);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? '#F2B738' : '#E84A7F';
        ctx.beginPath(); ctx.arc(0, -280, i % 2 === 0 ? 6 : 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(242,183,56,0.42)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, 296, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#1C0814'; ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#F2B738'; ctx.lineWidth = 2.2; ctx.stroke();
      // Minimalist Sculptural Golden Diya Oil-Lamp Bowl + Luminous Flame
      ctx.fillStyle = '#F2B738';
      ctx.beginPath(); ctx.arc(cx, cy + 28, 76, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E84A7F'; ctx.fillRect(cx - 56, cy + 36, 112, 10);
      ctx.fillStyle = '#F2B738';
      ctx.beginPath(); ctx.moveTo(cx, cy - 92); ctx.bezierCurveTo(cx + 42, cy - 34, cx + 36, cy + 22, cx, cy + 26);
      ctx.bezierCurveTo(cx - 36, cy + 22, cx - 42, cy - 34, cx, cy - 92); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FAF4E4';
      ctx.beginPath(); ctx.moveTo(cx, cy - 52); ctx.bezierCurveTo(cx + 18, cy - 20, cx + 16, cy + 16, cx, cy + 18);
      ctx.bezierCurveTo(cx - 16, cy + 16, cx - 18, cy - 20, cx, cy - 52); ctx.closePath(); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, 'FESTIVAL OF LIGHTS · SHUBH DEEPAVALI', 'RANGOLI MANDALA',
        String(cfg.brand || 'KAZEPLAY · HERITAGE').toUpperCase(), String(cfg.cta || 'UCAPAN DEEPAVALI · HAMPERS · PPTX').toUpperCase().slice(0, 36),
        '#FAF4E4', '#F2B738', 'rgba(242,183,56,0.38)', 76, 1000);

      const title = String(cfg.title || 'Happy Deepavali & Diwali.').replace(/\n/g, ' ').trim();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 880, 92, 50, SERIF, 400, 'italic');
      ctx.fillStyle = '#FAF4E4'; ctx.fillText(title, 540, 742);
      ctx.fillStyle = '#F2B738'; ctx.font = `600 14px ${MONO}`;
      FA.drawTracked(ctx, 'MAY THE LIGHT OF WISDOM ILLUMINATE EVERY HOME', 540, 864, 2.0, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 990, 114, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'F2B738', mutCol: 'F2B738',
      badgeBox: { x: 0.06, y: 0.055, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.685, w: 0.84, h: 0.11, align: 'center' }, titlePt: 50, titleItalic: true,
      ctaBox: { x: 0.44, y: 0.91, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.91, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 15C. PACK_NYEPI_GALUNGAN — Bali Cakra Surya Majapahit & Poleng Harmony
  // Symbolism: Sacred black-white Poleng balance (Rwa Bhineda) meeting golden
  // 8-ray Cakra Surya sun wheel = Tri Hita Karana & stillness of Nyepi.
  // =========================================================================
  FA.register('PACK_NYEPI_GALUNGAN', {
    bgBase: '#F4EFE4',
    meaning: 'Cakra Surya Majapahit & anyaman Poleng Bali (Rwa Bhineda) — simbol keheningan Nyepi & harmoni Tri Hita Karana.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F4EFE4'; ctx.fillRect(0, 0, W, H); }
      // Left Sculptural Bali Poleng (Rwa Bhineda) Sacred Checkerboard Spine
      const sq = 48;
      for (let r = 0; r < 15; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#111214' : '#FAF8F3';
          ctx.fillRect(68 + c * sq, 128 + r * sq, sq, sq);
        }
      }
      ctx.strokeStyle = '#C9A45C'; ctx.lineWidth = 2.4; ctx.strokeRect(68, 128, sq * 3, sq * 15);
      // Right Monumental Cakra Surya Majapahit 8-Ray Sun Wheel
      const cx = 638, cy = 415;
      ctx.save();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#111214' : '#C9A45C';
        ctx.beginPath(); ctx.moveTo(-26, -118); ctx.lineTo(0, -258); ctx.lineTo(26, -118); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#C9A45C'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(cx, cy, 274, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#111214'; ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F4EFE4'; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, 'RAHAJENG RAHINA NYEPI 1949 SAKA · GALUNGAN', 'BALI SACRED GEOMETRY',
        String(cfg.brand || 'KAZEPLAY · BALI ARCHIVE').toUpperCase(), String(cfg.cta || 'UCAPAN NYEPI · GALUNGAN · KUNINGAN').toUpperCase().slice(0, 36),
        '#111214', '#9A7640', '#111214', 66, 1004);

      const title = String(cfg.title || 'Nyepi & Galungan.').replace(/\n/g, ' ').trim();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 740, 88, 48, SERIF, 400, 'normal');
      ctx.fillStyle = '#111214'; ctx.fillText(title, 260, 742);
      ctx.fillStyle = '#9A7640'; ctx.font = `italic 400 32px ${SERIF}`;
      ctx.fillText('Rahajeng Rahina Nyepi · Catur Brata Penyepian', 260, 846);
      FA.drawOptionalLogo(ctx, logoImg, 995, 118, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '111214', accCol: '9A7640', mutCol: '57534E',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.24, y: 0.685, w: 0.70, h: 0.10, align: 'left' }, titlePt: 48,
      ctaBox: { x: 0.44, y: 0.915, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 15D. PACK_WAISAK_VESAK — Borobudur Stupa Silhouette & Padma Lotus Lanterns
  // Symbolism: Minimalist geometric Borobudur bell-stupa rising from an 8-petal
  // golden Padma lotus beneath floating Waisak sky lanterns = peace & awakening.
  // =========================================================================
  FA.register('PACK_WAISAK_VESAK', {
    bgBase: '#0C1422',
    meaning: 'Stupa Borobudur, teratai Padma 8 kelopak & lampion langit malam — simbol pencerahan, kebijaksanaan, dan kedamaian Waisak.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 390, 30, 540, 440, 740);
        g.addColorStop(0, '#1B2A44'); g.addColorStop(0.62, '#0C1422'); g.addColorStop(1, '#060A12');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = 'rgba(229,198,117,0.38)'; ctx.lineWidth = 1.5; ctx.strokeRect(42, 42, 996, 996);
      const cx = 540;
      // Full Moon Halo Behind Borobudur Stupa
      ctx.fillStyle = '#E5C675'; ctx.beginPath(); ctx.arc(cx, 356, 178, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(250,244,228,0.34)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, 356, 224, 0, Math.PI * 2); ctx.stroke();
      // Floating Waisak Sky Lanterns ascending in serenity
      [[240, 260, 18], [305, 195, 12], [820, 235, 18], [765, 175, 11], [210, 415, 10], [870, 385, 13]].forEach(([lx, ly, lr]) => {
        ctx.fillStyle = 'rgba(229,198,117,0.85)';
        ctx.beginPath(); ctx.roundRect(lx - lr * 0.7, ly - lr, lr * 1.4, lr * 1.9, lr * 0.5); ctx.fill();
      });
      // Geometric Borobudur Bell Stupa Silhouette (Obsidian over Full Moon!)
      ctx.fillStyle = '#0C1422';
      ctx.fillRect(cx - 10, 172, 20, 62); // Pinnacle spire
      ctx.fillRect(cx - 38, 234, 76, 28); // Harmika
      ctx.beginPath(); ctx.moveTo(cx - 126, 488); ctx.bezierCurveTo(cx - 126, 315, cx - 72, 262, cx, 262);
      ctx.bezierCurveTo(cx + 72, 262, cx + 126, 315, cx + 126, 488); ctx.closePath(); ctx.fill();
      // Perforated Golden Diamond Lattice Windows on Bell Stupa
      for (let wx = -58; wx <= 58; wx += 58) {
        ctx.fillStyle = '#E5C675';
        ctx.beginPath(); ctx.moveTo(cx + wx, 345); ctx.lineTo(cx + wx + 18, 372); ctx.lineTo(cx + wx, 399); ctx.lineTo(cx + wx - 18, 372); ctx.closePath(); ctx.fill();
      }
      // 8-Petal Geometric Padma Lotus Base beneath Stupa
      for (let i = -3; i <= 3; i++) {
        ctx.strokeStyle = '#E5C675'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx + i * 52, 526, 44, 24, i * 0.14, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#E5C675'; ctx.fillRect(220, 560, 640, 2.5);
      if (artOnly) return;

      drawEditorialMeta(ctx, 'TRI SUCI WAISAK · 2571 BE · BOROBUDUR', 'PADMA & STUPA ART',
        String(cfg.brand || 'KAZEPLAY · HERITAGE').toUpperCase(), String(cfg.cta || 'UCAPAN WAISAK · LAMPION · PPTX').toUpperCase().slice(0, 34),
        '#FAF4E4', '#E5C675', 'rgba(229,198,117,0.34)', 76, 1000);

      const title = String(cfg.title || 'Selamat Hari\nRaya Waisak').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 92px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#E5C675' : '#FAF4E4';
        ctx.fillText(ln, 540, 622 + idx * 88);
      });
      ctx.fillStyle = '#C8C4B8'; ctx.font = `600 13.5px ${MONO}`;
      FA.drawTracked(ctx, 'SABBE SATTA BHAVANTU SUKHITATTA · SEMOGA SEMUA MAKHLUK BERBAHAGIA', 540, 846, 1.4, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 990, 114, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF4E4', accCol: 'E5C675', mutCol: 'C8C4B8',
      badgeBox: { x: 0.06, y: 0.055, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.575, w: 0.84, h: 0.17, align: 'center' }, titlePt: 50,
      ctaBox: { x: 0.44, y: 0.91, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.91, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 15E. PACK_PASKAH_EASTER — Tadao Ando "Church of the Light" × Picasso Peace Dove
  // Symbolism: Architectural sanctuary monolith pierced by a golden cross of
  // morning light & Pablo Picasso continuous-line Peace Dove with olive twig.
  // =========================================================================
  FA.register('PACK_PASKAH_EASTER', {
    bgBase: '#F6F1E7',
    meaning: 'Salib cahaya ruang negatif Tadao Ando & Merpati Damai satu garis Pablo Picasso — simbol kebangkitan, kasih, dan damai Paskah.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F6F1E7'; ctx.fillRect(0, 0, W, H); }
      ctx.strokeStyle = '#143326'; ctx.lineWidth = 1.6; ctx.strokeRect(46, 46, 988, 988);
      const cx = 540;
      // Tadao Ando Architectural Sanctuary Wall Monolith (Deep Cypress Slate)
      ctx.fillStyle = '#122820'; ctx.fillRect(220, 128, 640, 488);
      // Warm Dawn Halo Glow Behind the Sanctuary Cross Aperture
      const rad = ctx.createRadialGradient(cx, 338, 12, cx, 338, 250);
      rad.addColorStop(0, 'rgba(242,216,154,0.34)'); rad.addColorStop(1, 'rgba(18,40,32,0)');
      ctx.fillStyle = rad; ctx.fillRect(220, 128, 640, 488);
      // Subtle Architectural Concrete Form-Tie Grid Lines (Ando Signature!)
      ctx.strokeStyle = 'rgba(246,241,231,0.10)'; ctx.lineWidth = 1;
      [340, 460, 580].forEach((gx) => { ctx.beginPath(); ctx.moveTo(gx + 140, 128); ctx.lineTo(gx + 140, 616); ctx.stroke(); });
      [250, 372, 494].forEach((gy) => { ctx.beginPath(); ctx.moveTo(220, gy); ctx.lineTo(860, gy); ctx.stroke(); });
      // Luminous Golden Negative-Space Cross Piercing the Wall!
      ctx.fillStyle = '#F4E5BF';
      ctx.fillRect(cx - 18, 152, 36, 440);
      ctx.fillRect(cx - 178, 290, 356, 36);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 7, 152, 14, 440);
      ctx.fillRect(cx - 178, 301, 356, 14);
      // Warm Architectural Light Spill Beam on the Sanctuary Floor
      ctx.fillStyle = 'rgba(212,184,134,0.28)';
      ctx.beginPath(); ctx.moveTo(cx - 18, 616); ctx.lineTo(cx + 18, 616); ctx.lineTo(cx + 88, 650); ctx.lineTo(cx - 88, 650); ctx.closePath(); ctx.fill();

      // Pablo Picasso Continuous Single-Line Dove of Peace Soaring Across Right Wing!
      ctx.save();
      ctx.strokeStyle = '#E5C675'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(640, 488);
      ctx.bezierCurveTo(685, 456, 735, 430, 772, 376); // upper soaring wing
      ctx.bezierCurveTo(732, 396, 694, 420, 668, 444);
      ctx.bezierCurveTo(676, 412, 706, 372, 748, 352); // second wing crest
      ctx.bezierCurveTo(695, 360, 652, 398, 628, 434);
      ctx.bezierCurveTo(604, 424, 586, 432, 578, 448); // dove head & beak
      ctx.bezierCurveTo(604, 462, 628, 488, 678, 514); // breast to tail
      ctx.bezierCurveTo(718, 534, 758, 536, 788, 518);
      ctx.stroke();
      // Olive Twig in Beak
      ctx.strokeStyle = '#FAF4E4'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(576, 448); ctx.quadraticCurveTo(552, 464, 534, 486); ctx.stroke();
      ctx.fillStyle = '#E5C675'; ctx.beginPath(); ctx.ellipse(546, 466, 9, 4, -0.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawEditorialMeta(ctx, 'HAPPY EASTER · SELAMAT HARI PASKAH', 'ANDO LIGHT × PICASSO DOVE',
        String(cfg.brand || 'KAZEPLAY · FINE ART').toUpperCase(), String(cfg.cta || 'IBADAH PASKAH · UCAPAN · HAMPERS').toUpperCase().slice(0, 34),
        '#122820', '#9A7640', 'rgba(18,40,32,0.34)', 78, 998);

      const title = String(cfg.title || 'Hari Raya\nPaskah & Damai.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 92px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#9A7640' : '#122820';
        ctx.fillText(ln, 540, 668 + idx * 86);
      });
      ctx.fillStyle = '#4A4944'; ctx.font = `600 13.5px ${MONO}`;
      FA.drawTracked(ctx, 'CAHAYA PENGHARAPAN · KASIH & PEMBARUAN BAGI SEMUA', 540, 886, 1.8, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 985, 114, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '143326', accCol: '9A7640', mutCol: '4A4944',
      badgeBox: { x: 0.06, y: 0.055, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.605, w: 0.84, h: 0.17, align: 'center' }, titlePt: 50,
      ctaBox: { x: 0.44, y: 0.91, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.91, w: 0.40, h: 0.04, align: 'left' },
    }),
  });
})(typeof window !== 'undefined' ? window : globalThis);
