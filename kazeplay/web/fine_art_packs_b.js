// KAZEPLAY Picasso-Grade Symbolic Fine-Art Collection — Part B (19 Museum SKUs)
// Movements III, IV & V: Studio Dumbar Kinetic, Bureau Borsche Brutalist, Pentagram Constructivist,
// Bauhaus Corporate & Fibonacci Systems, Paul Klee Montessori, & COLLINS Architectural Product Slots!
// Every single SKU carries genuine artistic meaning & 100% vector editability!
(function (root) {
  const FA = root.KazeFineArt || (typeof require === 'function' ? require('./fine_art_core') : null);
  if (!FA) return;

  const SERIF = '"Instrument Serif", Georgia, serif';
  const SANS = '"Plus Jakarta Sans", sans-serif';
  const SYNE = '"Syne", "Plus Jakarta Sans", sans-serif';
  const MONO = '"JetBrains Mono", monospace';

  function drawMeta(ctx, topL, topR, botL, botR, colInk, colAcc, lineCol, yTop = 66, yBot = 1008) {
    ctx.save();
    ctx.textBaseline = 'middle'; ctx.font = `700 13px ${MONO}`;
    ctx.fillStyle = colAcc; FA.drawTracked(ctx, topL, 68, yTop, 2.0, 'left');
    ctx.fillStyle = colInk; FA.drawTracked(ctx, topR, 1012, yTop, 1.8, 'right');
    ctx.strokeStyle = lineCol; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(68, yTop + 22); ctx.lineTo(1012, yTop + 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(68, yBot - 24); ctx.lineTo(1012, yBot - 24); ctx.stroke();
    ctx.fillStyle = colInk; FA.drawTracked(ctx, botL, 68, yBot, 1.8, 'left');
    ctx.fillStyle = colAcc; FA.drawTracked(ctx, botR, 1012, yBot, 1.8, 'right');
    ctx.restore();
  }

  function stdTexts(cfg, o) {
    const pick = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
    const title = pick(cfg.title, o.defTitle || '');
    const badge = pick(cfg.badge, o.defBadge || '').toUpperCase();
    const sub = pick(cfg.sub, o.defSub || '');
    const cta = pick(cfg.cta, o.defCta || '').toUpperCase();
    const brand = pick(cfg.brand, o.defBrand || '').toUpperCase();
    const res = [];
    if (o.badgeBox && badge) res.push({ ...o.badgeBox, text: badge, font: 'Space Mono', bold: true, px1080: o.badgePx || 13, color: o.accCol });
    if (o.titleBox && title) res.push({ ...o.titleBox, text: title, font: o.titleFont || 'Playfair Display', bold: Boolean(o.titleBold), italic: Boolean(o.titleItalic), px1080: o.titlePx || 78, color: o.inkCol });
    if (o.subBox && sub) res.push({ ...o.subBox, text: sub, font: o.subFont || 'Plus Jakarta Sans', bold: Boolean(o.subBold), px1080: o.subPx || 16, color: o.mutCol });
    if (o.ctaBox && cta) res.push({ ...o.ctaBox, text: cta, font: 'Space Mono', bold: true, px1080: o.ctaPx || 13, color: o.accCol });
    if (o.brandBox && brand) res.push({ ...o.brandBox, text: brand, font: 'Space Mono', bold: true, px1080: o.brandPx || 13, color: o.inkCol });
    return res;
  }

  // =========================================================================
  // 16. PACK_HARBOLNAS_SALE — Studio Dumbar Kinetic Repeating 70% + Barcode Tag
  // Symbolism: Sliced rhythmic typography echoing high-velocity commerce drop.
  // =========================================================================
  FA.register('PACK_HARBOLNAS_SALE', {
    bgBase: '#0B0B0D',
    meaning: 'Tipografi kinetik berulang bergaya Studio Dumbar & tiket arsip Swiss — urgensi promo mahal tanpa stiker pasaran.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      const A = opts && opts.anim;
      const t = A ? A.t : 0;
      const eOut = (a, b) => { const x = Math.max(0, Math.min(1, (t - a) / Math.max(0.001, b - a))); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };
      if (!artOnly) { ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(255,255,255,0.06)', 1);
      // Kinetic Vermilion Echo Band + Archival Ticket Base
      const bandP = A ? eOut(0.0, 0.52) : 1;
      ctx.fillStyle = '#E63222'; ctx.fillRect(62, 395, 595 * bandP, 198);
      const tickP = A ? eOut(0.14, 0.64) : 1;
      ctx.save(); ctx.translate(0, A ? (1 - tickP) * 90 : 0);
      ctx.fillStyle = '#F4F0E6'; ctx.fillRect(688, 298, 322, 412);
      ctx.fillStyle = '#E63222'; ctx.fillRect(688, 298, 322, 14);
      FA.drawBarcode(ctx, 718, 626, 262, 54, '#0B0B0D');
      if (A) {
        const scanX = 718 + ((Math.sin(t * 3.4) + 1) * 0.5) * 256;
        ctx.fillStyle = '#E63222'; ctx.fillRect(scanX, 620, 4, 66);
      }
      ctx.restore();
      // Sculptural Repeating 70% Typography Art — Opposite-Direction Studio Dumbar Kinetic Drift!
      const dx1 = A ? Math.sin(t * 2.4) * 34 : 0;
      const dx2 = A ? -Math.sin(t * 2.4) * 26 : 0;
      const dx3 = A ? Math.sin(t * 2.4 + 0.9) * 30 : 0;
      ctx.save();
      ctx.font = `800 205px ${SYNE}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(244,240,230,0.28)'; ctx.lineWidth = 2.4;
      ctx.strokeText('70%', 72 + dx1, 326);
      ctx.fillStyle = '#0B0B0D'; ctx.fillText('70%', 72 + dx2, 496);
      ctx.fillStyle = '#F4F0E6'; ctx.fillText('70%', 72 + dx3, 668);
      ctx.restore();
      if (artOnly) return;

      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      drawMeta(ctx, pickB(cfg.badge, '● DOUBLE DATE · KINETIC SYSTEM').toUpperCase().slice(0, 42), '11.11 / 12.12 — EDITION 2027',
        pickB(cfg.brand, 'KAZEPLAY COMMERCE').toUpperCase(), pickB(cfg.cta, 'CANVA PPTX · SVG').toUpperCase().slice(0, 34),
        '#A1A1AA', '#E63222', '#2E2E34', 66, 1004);

      // Inside Right Archival Ticket
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#6E6C68'; ctx.font = `700 11.5px ${MONO}`;
      FA.drawTracked(ctx, 'OFFICIAL ARCHIVE TAG', 718, 336, 1.8, 'left');
      ctx.fillStyle = '#0B0B0D'; ctx.font = `400 72px ${SERIF}`; ctx.fillText('11·11', 718, 368);
      ctx.font = `italic 400 72px ${SERIF}`; ctx.fillText('12·12', 718, 434);
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(718, 520, 262, 1.6);
      const subTxt = pickB(cfg.sub, 'Tipografi kinetik tanpa stiker norak. 100% vector editable di browser & Canva.');
      if (subTxt) {
        ctx.fillStyle = '#2C2B29'; ctx.font = `500 14.5px ${SANS}`;
        FA.wrapLines(ctx, subTxt, 256, 3)
          .forEach((ln, i) => ctx.fillText(ln, 718, 536 + i * 22));
      }

      // Monumental Footer Headline
      const title = pickB(cfg.title, 'Harbolnas Flash Drop.').replace(/\n/g, ' ').trim();
      const sp = title.indexOf(' ');
      ctx.textBaseline = 'bottom';
      if (title) {
        if (sp > 0) {
          const w1 = title.slice(0, sp + 1), w2 = title.slice(sp + 1);
          ctx.font = `400 84px ${SERIF}`; ctx.fillStyle = '#F4F0E6'; ctx.fillText(w1, 68, 944);
          const ww = ctx.measureText(w1).width;
          ctx.font = `italic 400 84px ${SERIF}`; ctx.fillStyle = '#E63222'; ctx.fillText(w2, 68 + ww, 944);
        } else {
          ctx.font = `400 84px ${SERIF}`; ctx.fillStyle = '#F4F0E6'; ctx.fillText(title, 68, 944);
        }
      }
      FA.drawOptionalLogo(ctx, logoImg, 995, 114, 56);
    },
    textLayers: (cfg) => {
      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      const out = stdTexts(cfg, {
        inkCol: 'F4F0E6', accCol: 'E63222', mutCol: 'A1A1AA',
        defBadge: '● DOUBLE DATE · KINETIC SYSTEM', defTitle: 'Harbolnas Flash Drop.', defBrand: 'KAZEPLAY COMMERCE', defCta: 'CANVA PPTX · SVG',
        badgeBox: { x: 68 / 1080, y: 52 / 1080, w: 580 / 1080, h: 32 / 1080, align: 'left' },
        titleBox: { x: 68 / 1080, y: 848 / 1080, w: 944 / 1080, h: 106 / 1080, align: 'left' }, titlePx: 82,
        ctaBox: { x: 560 / 1080, y: 988 / 1080, w: 452 / 1080, h: 34 / 1080, align: 'right' },
        brandBox: { x: 68 / 1080, y: 988 / 1080, w: 460 / 1080, h: 34 / 1080, align: 'left' },
      });
      out.push({ x: 680 / 1080, y: 52 / 1080, w: 332 / 1080, h: 32 / 1080, text: '11.11 / 12.12 — EDITION 2027', font: 'Space Mono', bold: true, px1080: 13, color: 'A1A1AA', align: 'right' });
      out.push({ x: 718 / 1080, y: 332 / 1080, w: 264 / 1080, h: 24 / 1080, text: 'OFFICIAL ARCHIVE TAG', font: 'Space Mono', bold: true, px1080: 11.5, color: '6E6C68', align: 'left' });
      out.push({ x: 718 / 1080, y: 364 / 1080, w: 264 / 1080, h: 146 / 1080, text: '11·11\n12·12', font: 'Playfair Display', italic: true, px1080: 68, color: '0B0B0D', align: 'left' });
      const subTxt = pickB(cfg.sub, 'Tipografi kinetik tanpa stiker norak. 100% vector editable di browser & Canva.');
      if (subTxt) out.push({ x: 718 / 1080, y: 534 / 1080, w: 262 / 1080, h: 86 / 1080, text: subTxt, font: 'Plus Jakarta Sans', px1080: 14.5, color: '2C2B29', align: 'left' });
      return out;
    },
  });

  // =========================================================================
  // 17. PACK_BARBER_DISTRO — Bureau Borsche Surgical Blade & Concentric Arcs
  // Symbolism: 14 kinetic hair-wave concentric arcs cleaved by a surgical razor
  // diagonal wedge = Tokyo grooming precision & sculptural craft.
  // =========================================================================
  FA.register('PACK_BARBER_DISTRO', {
    bgBase: '#F2EFE7',
    meaning: '14 busur gelombang konsentris yang dibelah bilah geometris tajam bergaya Bureau Borsche — presisi seni cukur & distro.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F2EFE7'; ctx.fillRect(0, 0, W, H); }
      // 14 Concentric Kinetic Arcs centered at (765, 355)
      ctx.save();
      for (let i = 0; i < 14; i++) {
        const r = 74 + i * 25;
        ctx.strokeStyle = (i === 4 || i === 9) ? '#D92B2B' : '#0A0A0B';
        ctx.globalAlpha = (i === 0 || i === 4 || i === 9 || i === 13) ? 0.92 : 0.22;
        ctx.lineWidth = (i === 0 || i === 9) ? 3.2 : 1.2;
        ctx.beginPath(); ctx.arc(765, 355, r, Math.PI, Math.PI * 0.5, false); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Diagonal Surgical Blade Wedge (shifted cleanly right of CUT & ART typography!)
      ctx.fillStyle = '#0A0A0B';
      ctx.beginPath(); ctx.moveTo(565, 72); ctx.lineTo(956, 72); ctx.lineTo(695, 605); ctx.lineTo(620, 605); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#D92B2B';
      ctx.beginPath(); ctx.moveTo(798, 72); ctx.lineTo(846, 72); ctx.lineTo(518, 605); ctx.lineTo(470, 605); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#F2EFE7'; ctx.strokeStyle = '#0A0A0B'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(765, 355, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#D92B2B'; ctx.beginPath(); ctx.arc(765, 355, 12, 0, Math.PI * 2); ctx.fill();
      // Vertical Obsidian Stamp Pill
      ctx.fillStyle = '#0A0A0B'; ctx.fillRect(968, 72, 42, 326);
      ctx.strokeStyle = '#0A0A0B'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(68, 742); ctx.lineTo(1012, 742); ctx.stroke();
      ctx.restore();
      if (artOnly) return;

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#D92B2B'; ctx.font = `700 13px ${MONO}`;
      FA.drawTracked(ctx, 'TOKYO GROOMING · FORMULATION N° 09', 68, 74, 2.2, 'left');
      ctx.font = `800 108px ${SYNE}`; ctx.fillStyle = '#0A0A0B';
      ctx.fillText('CUT', 68, 114);
      ctx.fillStyle = '#D92B2B'; ctx.fillText('&', 68, 214);
      ctx.fillStyle = '#0A0A0B'; ctx.fillText('ART', 164, 214);

      // Vertical Stamp Label
      ctx.save(); ctx.translate(989, 235); ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#F2EFE7'; ctx.font = `700 12px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      FA.drawTracked(ctx, 'IRON BLADE ATELIER · 2027', 0, 0, 2.4, 'center');
      ctx.restore();

      // Lower Editorial Lockup + Precision Pricelist (fit cleanly within left column x:68..524!)
      const title = String(cfg.title || 'Precision Craft.').replace(/\n/g, ' ').trim();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 456, 66, 38, SERIF, 400, 'normal');
      ctx.fillStyle = '#0A0A0B'; ctx.fillText(title, 68, 786);
      ctx.fillStyle = '#57534E'; ctx.font = `600 13px ${MONO}`;
      FA.drawTracked(ctx, 'BARBERSHOP · DISTRO · PRICELIST SYSTEM', 68, 878, 1.6, 'left');

      const rows = FA.parseMenuItems(cfg.sub, [['01 / SIGNATURE HAIRCUT', '40K'], ['02 / HOT TOWEL SHAVE', '25K'], ['03 / FULL STYLING SET', '60K']]).slice(0, 3);
      rows.forEach(([k, v], idx) => {
        const yy = 786 + idx * 62;
        ctx.fillStyle = '#0A0A0B'; ctx.font = `700 15px ${MONO}`; ctx.textAlign = 'left';
        ctx.fillText(`0${idx + 1} / ${k.replace(/^0\d\s*\/\s*/, '').toUpperCase().slice(0, 22)}`, 558, yy);
        ctx.fillStyle = '#D92B2B'; ctx.textAlign = 'right';
        ctx.fillText(v || '45K', 1012, yy);
        ctx.strokeStyle = '#0A0A0B'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(558, yy + 32); ctx.lineTo(1012, yy + 32); ctx.stroke();
      });
      FA.drawOptionalLogo(ctx, logoImg, 470, 520, 62);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '0A0A0B', accCol: 'D92B2B', mutCol: '57534E',
      badgeBox: { x: 0.06, y: 0.06, w: 0.48, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.72, w: 0.44, h: 0.09, align: 'left' }, titlePt: 40,
      subBox: { x: 0.52, y: 0.72, w: 0.42, h: 0.20, align: 'left' },
    }),
  });

  // =========================================================================
  // 18. PACK_MERDEKA_82 — El Lissitzky × Muller-Brockmann Constructivist Garuda 82
  // Symbolism: Crimson vertical sovereignty spine + sculpted stepped Garuda-wing
  // rays anchored inside an obsidian monolith cradling monumental "82" numerals.
  // =========================================================================
  FA.register('PACK_MERDEKA_82', {
    bgBase: '#F5F1E8',
    meaning: 'Pilar merah konstruktivis El Lissitzky, sayap bertingkat Garuda & monolit obsidian 82 — simbol kedaulatan dan keberanian RI.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      const A = opts && opts.anim;
      const t = A ? A.t : 0;
      const eOut = (a, b) => { const x = Math.max(0, Math.min(1, (t - a) / Math.max(0.001, b - a))); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };
      if (!artOnly) { ctx.fillStyle = '#F5F1E8'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(14,14,16,0.04)', 1);
      // Iconic Constructivist Crimson Vertical Spine
      ctx.fillStyle = '#C81E1E'; ctx.fillRect(0, 0, 134, 1080 * (A ? eOut(0.0, 0.45) : 1));

      // Right Sculptural Constructivist Composition (Cleanly isolated x:565..1018 — ZERO text collision!)
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(584, 412, 434, 512);
      // Rising Crimson Stepped Garuda Wing Prism (5 Ascending Feathers Fanning Live!)
      for (let i = 0; i < 5; i++) {
        const fp = A ? eOut(0.08 + i * 0.08, 0.56 + i * 0.08) : 1;
        const flap = A ? Math.sin(t * 2.6 - i * 0.45) * 14 : 0;
        ctx.save(); ctx.translate((1 - fp) * 260, flap);
        ctx.fillStyle = i % 2 === 0 ? '#C81E1E' : '#0E0E10';
        ctx.beginPath();
        ctx.moveTo(584 + i * 28, 386 - i * 54);
        ctx.lineTo(1018, 326 - i * 54);
        ctx.lineTo(1018, 356 - i * 54);
        ctx.lineTo(584 + i * 28, 416 - i * 54);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // Golden Sovereignty Sun Disc Rising Behind Wing Crest
      const sunY = 206 + (A ? Math.sin(t * 1.5) * 16 : 0);
      ctx.fillStyle = '#D4B886'; ctx.beginPath(); ctx.arc(686, sunY, 56, 0, Math.PI * 2); ctx.fill();
      // Monumental Overlapping Constructivist "82" Monolith Locking Together!
      const lock82 = A ? Math.sin(t * 2.2) * 10 : 0;
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `800 286px ${SYNE}`; ctx.fillStyle = '#FAF8F3'; ctx.fillText('8', 735, 595 - lock82);
      ctx.font = `800 286px ${SYNE}`; ctx.fillStyle = '#C81E1E'; ctx.fillText('2', 886, 745 + lock82);
      ctx.fillStyle = '#C81E1E'; ctx.fillRect(184, 712, 352 * (A ? eOut(0.3, 0.8) : 1), 6);
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(184, 722, 352 * (A ? eOut(0.3, 0.8) : 1), 2);
      ctx.restore();
      if (artOnly) return;

      // Vertical Spine Text "R I · 8 2"
      ctx.save(); ctx.translate(67, 540); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `800 40px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      FA.drawTracked(ctx, 'REPUBLIK INDONESIA  ·  82', 0, 0, 8, 'center');
      ctx.restore();

      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const bTxt = pickB(cfg.badge, '17 AGUSTUS 2027 · DIRGAHAYU RI');
      if (bTxt) {
        ctx.fillStyle = '#C81E1E'; ctx.font = `700 13px ${MONO}`;
        FA.drawTracked(ctx, bTxt.toUpperCase().slice(0, 32), 184, 82, 2.0, 'left');
      }
      const title = pickB(cfg.title, 'GEBYAR\nKEMERDEKAAN');
      if (title) {
        const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 365, 2);
        lines.forEach((ln, idx) => {
          FA.fitFont(ctx, ln, 365, 58, 32, SYNE, 800, 'normal');
          ctx.fillStyle = idx === 1 ? '#C81E1E' : '#0E0E10';
          ctx.fillText(ln, 184, 152 + idx * 68);
        });
      }
      const subTxt = pickB(cfg.sub, 'Panjat Pinang • Balap Karung • Jalan Sehat • Doorprize Sepeda & Elektronik');
      if (subTxt) {
        ctx.fillStyle = '#3F3D39'; ctx.font = `500 18px ${SANS}`;
        FA.wrapLines(ctx, subTxt, 360, 4).forEach((ln, i) => ctx.fillText(ln, 184, 344 + i * 30));
      }

      ['01 / POSTER LOMBA A4', '02 / PROMO MERDEKA', '03 / PROPOSAL & LPJ'].forEach((item, idx) => {
        const yy = 526 + idx * 46;
        ctx.fillStyle = idx === 0 ? '#C81E1E' : '#0E0E10'; ctx.fillRect(184, yy + 4, 14, 14);
        ctx.fillStyle = '#0E0E10'; ctx.font = `700 13px ${MONO}`;
        FA.drawTracked(ctx, item, 212, yy + 4, 1.4, 'left');
      });

      const ctaTxt = pickB(cfg.cta, 'POSTER LOMBA A4 · MERDEKA SALE');
      if (ctaTxt) {
        ctx.fillStyle = '#0E0E10'; ctx.font = `700 13.5px ${MONO}`;
        FA.drawTracked(ctx, ctaTxt.toUpperCase().slice(0, 32), 184, 766, 1.6, 'left');
      }
      const brandTxt = pickB(cfg.brand, 'KAZEPLAY · CONSTRUCTIVIST');
      if (brandTxt) {
        ctx.fillStyle = '#C81E1E';
        FA.drawTracked(ctx, brandTxt.toUpperCase().slice(0, 32), 184, 956, 1.8, 'left');
      }
      FA.drawOptionalLogo(ctx, logoImg, 536, 72, 56);
    },
    textLayers: (cfg) => {
      const out = stdTexts(cfg, {
        inkCol: '0E0E10', accCol: 'C81E1E', mutCol: '3F3D39',
        defBadge: '17 AGUSTUS 2027 · DIRGAHAYU RI', defTitle: 'GEBYAR\nKEMERDEKAAN',
        defSub: 'Panjat Pinang • Balap Karung • Jalan Sehat • Doorprize Sepeda & Elektronik',
        defCta: 'POSTER LOMBA A4 · MERDEKA SALE', defBrand: 'KAZEPLAY · CONSTRUCTIVIST',
        badgeBox: { x: 184 / 1080, y: 78 / 1080, w: 390 / 1080, h: 32 / 1080, align: 'left' },
        titleBox: { x: 184 / 1080, y: 148 / 1080, w: 380 / 1080, h: 170 / 1080, align: 'left' }, titleFont: 'Montserrat', titleBold: true, titlePx: 50,
        subBox: { x: 184 / 1080, y: 342 / 1080, w: 372 / 1080, h: 150 / 1080, align: 'left' }, subPx: 18,
        ctaBox: { x: 184 / 1080, y: 762 / 1080, w: 380 / 1080, h: 36 / 1080, align: 'left' },
        brandBox: { x: 184 / 1080, y: 952 / 1080, w: 380 / 1080, h: 34 / 1080, align: 'left' },
      });
      ['01 / POSTER LOMBA A4', '02 / PROMO MERDEKA', '03 / PROPOSAL & LPJ'].forEach((item, idx) => {
        const yy = 526 + idx * 46;
        out.push({ kind: 'rect', x: 184 / 1080, y: (yy + 4) / 1080, w: 14 / 1080, h: 14 / 1080, fill: idx === 0 ? 'C81E1E' : '0E0E10', alpha: 1 });
        out.push({ x: 212 / 1080, y: yy / 1080, w: 350 / 1080, h: 28 / 1080, text: item, font: 'Space Mono', bold: true, px1080: 13, color: '0E0E10', align: 'left' });
      });
      out.push({ x: -340 / 1080, y: 506 / 1080, w: 814 / 1080, h: 68 / 1080, text: 'REPUBLIK INDONESIA  ·  82', font: 'Space Mono', bold: true, px1080: 36, color: 'FAF8F3', align: 'center', valign: 'ctr', rotDeg: -90 });
      return out;
    },
  });

  // =========================================================================
  // 19. PACK_PENSI_PEMUDA — Josef Muller-Brockmann "Musica Viva" × Kandinsky Acoustic
  // Symbolism: Rotating concentric Swiss acoustic arcs radiating from a glowing
  // stage-vinyl core + chromatic Bauhaus pulse discs = live festival resonance.
  // =========================================================================
  FA.register('PACK_PENSI_PEMUDA', {
    bgBase: '#0A0912',
    meaning: 'Busur resonansi akustik Musica Viva Josef Müller-Brockmann × Kandinsky — denyut panggung musik dan kolaborasi pemuda.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) {
        const g = ctx.createRadialGradient(540, 365, 30, 540, 380, 720);
        g.addColorStop(0, '#1C1433'); g.addColorStop(0.62, '#0A0912'); g.addColorStop(1, '#050409');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      FA.drawSwissGrid(ctx, W, H, 8, 8, 'rgba(255,255,255,0.05)', 1);
      const cx = 540, cy = 370;
      ctx.save();
      // Musica Viva Concentric Stepped Acoustic Arcs (Bold Swiss Rhythm!)
      const arcs = [
        [278, 22, -Math.PI * 0.92, -Math.PI * 0.14, '#7C3AED'],
        [236, 18, Math.PI * 0.08, Math.PI * 0.92, '#E63946'],
        [196, 16, -Math.PI * 0.72, Math.PI * 0.32, '#FAF9F6'],
        [156, 14, Math.PI * 0.36, Math.PI * 1.48, '#D4B886'],
        [118, 12, -Math.PI * 0.45, Math.PI * 0.65, '#8B5CF6'],
      ];
      arcs.forEach(([r, lw, a1, a2, col]) => {
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.arc(cx, cy, r, a1, a2); ctx.stroke();
      });
      // Precision Frequency Tick Halo
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI * 2) / 48;
        ctx.strokeStyle = i % 6 === 0 ? '#D4B886' : 'rgba(250,249,246,0.22)';
        ctx.lineWidth = i % 6 === 0 ? 2 : 1;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 296, cy + Math.sin(a) * 296);
        ctx.lineTo(cx + Math.cos(a) * (i % 6 === 0 ? 316 : 306), cy + Math.sin(a) * (i % 6 === 0 ? 316 : 306)); ctx.stroke();
      }
      // Diagonal Acoustic Sound-Beam Axis + Kandinsky Orbit Nodes
      ctx.strokeStyle = 'rgba(250,249,246,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(140, 560); ctx.lineTo(940, 180); ctx.stroke();
      // Center Stage-Vinyl Acoustic Core
      ctx.fillStyle = '#0A0912'; ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FAF9F6'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = '#E63946'; ctx.beginPath(); ctx.arc(cx, cy, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FAF9F6'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
      // Floating Satellite Harmonics
      ctx.fillStyle = '#D4B886'; ctx.beginPath(); ctx.arc(245, 232, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8B5CF6'; ctx.beginPath(); ctx.arc(845, 488, 30, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawMeta(ctx, String(cfg.badge || 'MUSICA VIVA · YOUTH FESTIVAL 2027').toUpperCase().slice(0, 38), 'LIVE SOUND SYSTEM',
        String(cfg.brand || 'KAZEPLAY · FESTIVAL EDITION').toUpperCase(), String(cfg.cta || 'PRESALE 35K · OPEN GATE 15.00').toUpperCase().slice(0, 34),
        '#FAF9F6', '#A78BFA', '#2A2838', 68, 1004);

      const title = String(cfg.title || 'PENSI AKBAR 2027').replace(/\n/g, ' ').trim().toUpperCase();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 940, 92, 50, SYNE, 800, 'normal');
      ctx.fillStyle = '#FAF9F6'; ctx.fillText(title, 68, 704);
      ctx.fillStyle = '#E63946'; ctx.fillRect(68, 816, 210, 5);
      ctx.fillStyle = '#D4D0E0'; ctx.font = `600 15px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.sub || 'GUEST STAR · LINEUP · TICKET PASS · SPONSOR PPTX').toUpperCase().slice(0, 56), 68, 846, 2.0, 'left');
      FA.drawOptionalLogo(ctx, logoImg, 995, 114, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'A78BFA', mutCol: 'D4D0E0',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.64, w: 0.88, h: 0.11, align: 'left' }, titleFont: 'Montserrat', titleBold: true, titlePt: 48,
      subBox: { x: 0.06, y: 0.77, w: 0.88, h: 0.05, align: 'left' },
      ctaBox: { x: 0.50, y: 0.915, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 20. PACK_ESPORTS_TOURNEY — Tactical Arena Crosshair Reticle & Wing Chevrons
  // Symbolism: Converging angular wing-chevrons locking onto a precision
  // championship octagon reticle = focus, rivalry & tournament prestige.
  // =========================================================================
  FA.register('PACK_ESPORTS_TOURNEY', {
    bgBase: '#0A0B0E',
    meaning: 'Sayap chevron taktis & reticle arena oktagonal — simbol presisi, rivalitas sehat, dan kejuaraan kelas nasional.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#0A0B0E'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(255,255,255,0.05)', 1);
      const cx = 540, cy = 385;
      // Converging Crimson & Titanium Wing Chevrons
      for (let i = 0; i < 3; i++) {
        const dx = 185 + i * 68;
        ctx.fillStyle = i === 0 ? '#D92D20' : (i === 1 ? '#FAF9F6' : '#27272E');
        ctx.beginPath(); ctx.moveTo(cx - dx, cy - 130); ctx.lineTo(cx - dx + 42, cy - 130); ctx.lineTo(cx - dx + 102, cy);
        ctx.lineTo(cx - dx + 42, cy + 130); ctx.lineTo(cx - dx, cy + 130); ctx.lineTo(cx - dx + 60, cy); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx + dx, cy - 130); ctx.lineTo(cx + dx - 42, cy - 130); ctx.lineTo(cx + dx - 102, cy);
        ctx.lineTo(cx + dx - 42, cy + 130); ctx.lineTo(cx + dx, cy + 130); ctx.lineTo(cx + dx - 60, cy); ctx.closePath(); ctx.fill();
      }
      // Precision Tactical Arena Crosshair & Octagon Core
      ctx.strokeStyle = '#D92D20'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(cx, cy, 134, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(250,249,246,0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx - 190, cy); ctx.lineTo(cx + 190, cy); ctx.moveTo(cx, cy - 190); ctx.lineTo(cx, cy + 190); ctx.stroke();
      ctx.fillStyle = '#0A0B0E'; ctx.strokeStyle = '#FAF9F6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy - 76); ctx.lineTo(cx + 76, cy); ctx.lineTo(cx, cy + 76); ctx.lineTo(cx - 76, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#D92D20'; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
      if (artOnly) return;

      drawMeta(ctx, String(cfg.badge || 'AAA ESPORTS CHAMPIONSHIP · OPEN REG').toUpperCase().slice(0, 40), '32 SLOTS · LIVE',
        String(cfg.brand || 'KAZEPLAY ESPORTS HUD').toUpperCase(), String(cfg.cta || 'BRACKET · MATCHDAY · PPTX').toUpperCase().slice(0, 32),
        '#FAF9F6', '#D92D20', '#2A2B32', 68, 1004);

      const title = String(cfg.title || 'GARUDA CUP 2027').replace(/\n/g, ' ').trim().toUpperCase();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 920, 90, 48, SYNE, 800, 'normal');
      ctx.fillStyle = '#FAF9F6'; ctx.fillText(title, 540, 650);
      // 3-Column Tactical Match Spec Ledger
      const cols = [['PRIZE POOL', 'RP 3.000.000'], ['KUOTA TIM', '32 SQUAD'], ['BIAYA DAFTAR', 'RP 25K / TIM']];
      cols.forEach(([k, v], idx) => {
        const bx = 68 + idx * 324;
        ctx.strokeStyle = idx === 0 ? '#D92D20' : '#2E3038'; ctx.lineWidth = 1.6;
        ctx.strokeRect(bx, 782, 296, 110);
        ctx.textAlign = 'left'; ctx.fillStyle = '#9C9CA6'; ctx.font = `700 12px ${MONO}`;
        ctx.fillText(k, bx + 22, 804);
        ctx.fillStyle = idx === 0 ? '#D92D20' : '#FAF9F6'; ctx.font = `800 28px ${SANS}`;
        ctx.fillText(v, bx + 22, 834);
      });
      FA.drawOptionalLogo(ctx, logoImg, 995, 114, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'D92D20', mutCol: '9C9CA6',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.60, w: 0.88, h: 0.10, align: 'center' }, titleFont: 'Montserrat', titleBold: true, titlePt: 48,
      ctaBox: { x: 0.50, y: 0.915, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 21. PACK_OTOMOTIF_BENGKEL — Swiss Industrial 240° RPM Tachometer & Piston Block
  // Symbolism: Calibrated mechanical RPM gauge with signal-orange redline ticks
  // = engineering precision, torque & workshop mastery.
  // =========================================================================
  FA.register('PACK_OTOMOTIF_BENGKEL', {
    bgBase: '#0E1014',
    meaning: 'Dial takometer RPM 240° industrial Swiss & blok piston presisi — simbol tenaga mesin, kalibrasi, dan bengkel modern.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#0E1014'; ctx.fillRect(0, 0, W, H); }
      const cx = 735, cy = 415, R = 232;
      // 240° Calibrated RPM Tachometer Arc + Redline Zone
      ctx.save();
      ctx.strokeStyle = '#2A2E38'; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
      ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.82, Math.PI * 2.22); ctx.stroke();
      for (let i = 0; i <= 24; i++) {
        const a = Math.PI * 0.78 + (i / 24) * Math.PI * 1.44;
        const red = i >= 18;
        ctx.strokeStyle = red ? '#EA580C' : (i % 4 === 0 ? '#FAF9F6' : '#525866');
        ctx.lineWidth = i % 4 === 0 ? 3.5 : 1.5;
        const r1 = i % 4 === 0 ? R - 46 : R - 30;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * (R - 14), cy + Math.sin(a) * (R - 14)); ctx.stroke();
      }
      // Sculptural Redline Needle & Mechanical Hub
      const na = Math.PI * 1.98;
      ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - Math.cos(na) * 44, cy - Math.sin(na) * 44);
      ctx.lineTo(cx + Math.cos(na) * 195, cy + Math.sin(na) * 195); ctx.stroke();
      ctx.fillStyle = '#FAF9F6'; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0E1014'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawMeta(ctx, 'SPECIFICATION SHEET // N22 · AUTO & DETAILING', 'CALIBRATED TORQUE',
        String(cfg.brand || 'GARASI PRO MOTOR').toUpperCase(), String(cfg.cta || 'BOOKING SERVIS VIA WA').toUpperCase().slice(0, 30),
        '#FAF9F6', '#EA580C', '#2A2E38', 68, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#EA580C'; ctx.font = `700 14px ${MONO}`;
      FA.drawTracked(ctx, 'PRECISION GARAGE SYSTEM', 68, 152, 2.2, 'left');
      const title = String(cfg.title || 'NANO CERAMIC\n& TUNE-UP').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 430, 2);
      lines.forEach((ln, idx) => {
        FA.fitFont(ctx, ln, 420, 68, 40, SYNE, 800, 'normal');
        ctx.fillStyle = idx === 1 ? '#EA580C' : '#FAF9F6';
        ctx.fillText(ln, 68, 198 + idx * 74);
      });
      const rows = FA.parseMenuItems(cfg.sub, [['TUNE UP + OLI', '85K'], ['CVT SERVICE', '65K'], ['COATING PRO', '350K']]).slice(0, 3);
      rows.forEach(([k, v], idx) => {
        const yy = 470 + idx * 78;
        ctx.fillStyle = '#181B22'; ctx.fillRect(68, yy, 390, 60);
        ctx.fillStyle = '#EA580C'; ctx.fillRect(68, yy, 5, 60);
        ctx.fillStyle = '#FAF9F6'; ctx.font = `700 15px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(k.toUpperCase().slice(0, 22), 90, yy + 30);
        ctx.fillStyle = '#EA580C'; ctx.textAlign = 'right';
        ctx.fillText(v || '95K', 438, yy + 30);
      });
      ctx.fillStyle = '#94A3B8'; ctx.font = `700 13px ${MONO}`; ctx.textAlign = 'center';
      FA.drawTracked(ctx, '8,500 RPM · REDLINE SPEC', cx, cy + 126, 2.0, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 440, 820, 58);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'EA580C', mutCol: '94A3B8',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.18, w: 0.42, h: 0.16, align: 'left' }, titleFont: 'Montserrat', titleBold: true, titlePt: 38,
      subBox: { x: 0.06, y: 0.44, w: 0.38, h: 0.24, align: 'left' },
      ctaBox: { x: 0.50, y: 0.915, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 22. PACK_YOUTUBE_THUMBNAIL — Saul Bass × Leica 9-Blade Sculpted Cinema Aperture
  // Symbolism: Overlapping sculptural 9-blade optical iris diaphragm, calibrated
  // f/1.4 focal ticks & anamorphic chartreuse beam = iconic storytelling magnetism.
  // =========================================================================
  FA.register('PACK_YOUTUBE_THUMBNAIL', {
    bgBase: '#0A0B0E',
    meaning: 'Diafragma lensa sinema 9 bilah bergaya Saul Bass × Leica & sorot anamorfik — magnet visual berkelas untuk kreator.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#0A0B0E'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(255,255,255,0.04)', 1);
      // Anamorphic Chartreuse Projection Cone & Horizontal Cinema Flare
      ctx.fillStyle = '#C4F02E';
      ctx.beginPath(); ctx.moveTo(520, 372); ctx.lineTo(1080, 128); ctx.lineTo(1080, 616); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(196,240,46,0.22)'; ctx.fillRect(0, 366, 1080, 12);

      // Sculpted 9-Blade Leica Optical Iris Diaphragm centered at (372, 372)
      const cx = 372, cy = 372;
      ctx.save();
      ctx.fillStyle = '#14161D'; ctx.beginPath(); ctx.arc(cx, cy, 242, 0, Math.PI * 2); ctx.fill();
      // Calibrated Outer Lens Barrel Distance Ticks
      for (let t = 0; t < 36; t++) {
        const a = (t * Math.PI * 2) / 36;
        ctx.strokeStyle = t % 3 === 0 ? '#FAF9F6' : 'rgba(250,249,246,0.28)';
        ctx.lineWidth = t % 3 === 0 ? 2.2 : 1;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 218, cy + Math.sin(a) * 218);
        ctx.lineTo(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238); ctx.stroke();
      }
      // Clip & Draw 9 Overlapping Sculptural Graphite/Obsidian Aperture Blades
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, 206, 0, Math.PI * 2); ctx.clip();
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#1C2029' : '#12141B';
        ctx.beginPath(); ctx.moveTo(76, -220); ctx.lineTo(220, -220); ctx.lineTo(220, 120); ctx.lineTo(76, 48); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = i % 3 === 0 ? '#C4F02E' : 'rgba(250,249,246,0.34)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(76, -220); ctx.lineTo(76, 220); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = '#FAF9F6'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(cx, cy, 242, 0, Math.PI * 2); ctx.stroke();
      // Negative-Space Optical Core + Sculpted Play Prism
      ctx.fillStyle = '#0A0B0E'; ctx.beginPath(); ctx.arc(cx, cy, 94, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#C4F02E'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#C4F02E';
      ctx.beginPath(); ctx.moveTo(cx - 24, cy - 44); ctx.lineTo(cx + 50, cy); ctx.lineTo(cx - 24, cy + 44); ctx.closePath(); ctx.fill();
      // Swiss Cinema Viewfinder L-Brackets
      ctx.strokeStyle = 'rgba(250,249,246,0.55)'; ctx.lineWidth = 2;
      [[68, 128, 1, 1], [676, 128, -1, 1], [68, 616, 1, -1], [676, 616, -1, -1]].forEach(([bx, by, sx, sy]) => {
        ctx.beginPath(); ctx.moveTo(bx, by + sy * 24); ctx.lineTo(bx, by); ctx.lineTo(bx + sx * 24, by); ctx.stroke();
      });
      ctx.fillStyle = '#E63946'; ctx.beginPath(); ctx.arc(94, 152, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (artOnly) return;

      drawMeta(ctx, 'SAUL BASS × LEICA · CREATOR SYSTEM', 'ANAMORPHIC f/1.4 · 4K',
        String(cfg.brand || 'KAZEPLAY CREATOR STUDIO').toUpperCase(), 'THUMBNAIL · REELS · BANNER',
        '#FAF9F6', '#C4F02E', '#26282E', 68, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FAF9F6'; ctx.font = `700 12.5px ${MONO}`;
      ctx.fillText('REC  00:14:27  ·  24FPS', 112, 152);

      // Bold High-Contrast Display Inside Chartreuse Cone
      ctx.fillStyle = '#0A0B0E'; ctx.font = `800 58px ${SYNE}`; ctx.textAlign = 'right';
      ctx.fillText('HIGH', 1012, 326);
      ctx.fillText('CTR.', 1012, 392);
      ctx.font = `700 12.5px ${MONO}`;
      FA.drawTracked(ctx, '16:9 + 9:16 PACK', 1012, 444, 1.8, 'right');

      const title = String(cfg.title || 'RAHASIA VIRAL\n1 JUTA VIEWS').replace(/\n/g, ' ').trim().toUpperCase();
      ctx.font = `800 58px ${SYNE}`;
      const lines = FA.wrapLines(ctx, title, 920, 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        FA.fitFont(ctx, ln, 930, 68, 40, SYNE, 800, 'normal');
        ctx.fillStyle = idx === 1 ? '#C4F02E' : '#FAF9F6';
        ctx.fillText(ln, 68, 708 + idx * 82);
      });
      FA.drawOptionalLogo(ctx, logoImg, 995, 710, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'C4F02E', mutCol: 'C8C8CE',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.64, w: 0.88, h: 0.18, align: 'left' }, titleFont: 'Montserrat', titleBold: true, titlePt: 48,
      ctaBox: { x: 0.50, y: 0.915, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 23. PACK_BRAND_KIT_UMKM — Fibonacci Golden Ratio (φ 1.618) Identity Grid
  // Symbolism: Authentic mathematical construction circles & golden spiral
  // framing a sculptural corporate monogram + tactile swatch card.
  // =========================================================================
  FA.register('PACK_BRAND_KIT_UMKM', {
    bgBase: '#F6F2E8',
    meaning: 'Grid konstruksi Rasio Emas Fibonacci (φ 1.618) — fondasi identitas visual korporat asli setara agensi branding dunia.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F6F2E8'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 12, 12, 'rgba(14,14,16,0.05)', 1);
      // Fibonacci Golden Ratio Construction Rectangles & Spiral Arcs (x:68..668, y:152..524)
      const x0 = 68, y0 = 152, gw = 600, gh = 372;
      ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 1.6;
      ctx.strokeRect(x0, y0, gw, gh);
      ctx.strokeRect(x0, y0, 372, 372);
      ctx.strokeRect(x0 + 372, y0, 228, 228);
      ctx.strokeRect(x0 + 456, y0 + 228, 144, 144);
      // Tangent Golden Construction Circles
      ctx.strokeStyle = 'rgba(14,14,16,0.28)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(x0 + 186, y0 + 186, 186, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x0 + 486, y0 + 114, 114, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // Golden Ratio Spiral Sweep
      ctx.strokeStyle = '#0E0E10'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(x0 + 372, y0 + 372, 372, Math.PI, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(x0 + 372, y0 + 228, 228, -Math.PI / 2, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(x0 + 456, y0 + 228, 144, 0, Math.PI / 2); ctx.stroke();
      // Sculptural Corporate Emblem Monolith inside the Major Square
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(x0 + 96, y0 + 96, 180, 180);
      ctx.fillStyle = '#F6F2E8'; ctx.beginPath(); ctx.arc(x0 + 186, y0 + 186, 54, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9A7640'; ctx.beginPath(); ctx.arc(x0 + 186, y0 + 186, 22, 0, Math.PI * 2); ctx.fill();
      // Right Vertical 4-Swatch Corporate Palette Card (x:712..1012)
      const swatches = [['#0E0E10', 'OBSIDIAN INK', '#FAF9F6'], ['#9A7640', 'ANTIQUE BRONZE', '#FAF9F6'], ['#143B2C', 'DEEP CYPRESS', '#FAF9F6'], ['#EAE3D2', 'ARCHIVAL LINEN', '#0E0E10']];
      swatches.forEach(([bg, nm, fg], idx) => {
        const sy = 152 + idx * 96;
        ctx.fillStyle = bg; ctx.fillRect(712, sy, 300, 82);
        if (!artOnly) {
          ctx.fillStyle = fg; ctx.font = `700 12px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(`0${idx + 1} · ${nm}`, 732, sy + 41);
        }
      });
      if (artOnly) return;

      drawMeta(ctx, 'CORPORATE IDENTITY BLUEPRINT · φ 1.618', 'BRAND GUIDELINES',
        String(cfg.brand || 'KAZEPLAY BRAND SYSTEM').toUpperCase(), 'LOGO · KARTU NAMA · STIKER · INVOICE',
        '#0E0E10', '#9A7640', '#0E0E10', 68, 1004);

      const title = String(cfg.title || 'Brand Identity\nSystem.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 94px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#9A7640' : '#0E0E10';
        ctx.fillText(ln, 68, 600 + idx * 88);
      });
      ctx.fillStyle = '#4A4843'; ctx.font = `500 17.5px ${SANS}`;
      ctx.fillText('Bangun identitas bisnis setara agensi korporat dalam 10 menit — 100% vector.', 68, 816);
      FA.drawOptionalLogo(ctx, logoImg, 995, 610, 62);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '0E0E10', accCol: '9A7640', mutCol: '4A4843',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.555, w: 0.84, h: 0.18, align: 'left' }, titlePt: 52,
      subBox: { x: 0.06, y: 0.755, w: 0.84, h: 0.06, align: 'left' },
      ctaBox: { x: 0.44, y: 0.915, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 24. PACK_PROPOSAL_SPONSOR — Architectural Capital Pillars & Parabolic Arc
  // Symbolism: Stepped institutional pillars united by a sweeping golden growth
  // trajectory curve = credible partnership, funding & upward scale.
  // =========================================================================
  FA.register('PACK_PROPOSAL_SPONSOR', {
    bgBase: '#0A101D',
    meaning: 'Pilar kapital arsitektural & kurva parabola pertumbuhan emas — simbol kemitraan kokoh yang mudah disetujui sponsor.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#0A101D'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(212,184,134,0.06)', 1);
      // Pentagram Twin Architectural Vault Arches behind Capital Pillars
      ctx.strokeStyle = 'rgba(212,184,134,0.22)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(360, 626, 260, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(720, 626, 260, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(68, 626); ctx.lineTo(1012, 626); ctx.stroke();
      // 6 Ascending Architectural Capital Pillars with Isometric Gold Cap & Internal Hatching
      const hs = [132, 198, 256, 326, 408, 492];
      hs.forEach((h, i) => {
        const bx = 128 + i * 144, by = 626 - h;
        ctx.fillStyle = i === 5 ? '#D4B886' : (i >= 3 ? '#1B2D4E' : '#121E34');
        ctx.fillRect(bx, by, 98, h);
        ctx.fillStyle = i === 5 ? '#FAF4E4' : '#D4B886';
        ctx.fillRect(bx, by, 98, i === 5 ? 8 : 5);
        ctx.strokeStyle = i === 5 ? '#FAF9F6' : 'rgba(212,184,134,0.38)'; ctx.lineWidth = 1.4;
        ctx.strokeRect(bx, by, 98, h);
        if (i < 5) {
          ctx.strokeStyle = 'rgba(212,184,134,0.12)'; ctx.lineWidth = 1;
          for (let yy = by + 32; yy < 616; yy += 32) {
            ctx.beginPath(); ctx.moveTo(bx + 12, yy); ctx.lineTo(bx + 86, yy); ctx.stroke();
          }
        }
      });
      // Luminous Sweeping Golden Parabolic Growth Arc + Coordinate Nodes + Apex Halo
      ctx.strokeStyle = '#FAF4E4'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(177, 494); ctx.quadraticCurveTo(540, 412, 897, 134); ctx.stroke();
      ctx.strokeStyle = 'rgba(212,184,134,0.45)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(897, 134, 34, 0, Math.PI * 2); ctx.stroke();
      [[177, 494], [465, 370], [753, 218], [897, 134]].forEach(([nx, ny], idx) => {
        ctx.fillStyle = idx === 3 ? '#D4B886' : '#0A101D';
        ctx.strokeStyle = '#FAF4E4'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(nx, ny, idx === 3 ? 16 : 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      if (artOnly) return;

      drawMeta(ctx, 'EXECUTIVE DECK · SPONSORSHIP & PITCH', 'SERIES MMXXVII',
        String(cfg.brand || 'KAZEPLAY INSTITUTIONAL').toUpperCase(), 'PPTX 5 SLIDE · RAB · BENEFIT MITRA',
        '#FAF9F6', '#D4B886', '#222F4A', 68, 1004);

      const title = String(cfg.title || 'Proposal Sponsor\n& Pitch Deck.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 88px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#D4B886' : '#FAF9F6';
        ctx.fillText(ln, 68, 690 + idx * 84);
      });
      ctx.fillStyle = '#B8C0D0'; ctx.font = `600 13.5px ${MONO}`;
      FA.drawTracked(ctx, 'OSIS · BEM · KARANG TARUNA · STARTUP INVESTOR DECK', 68, 888, 1.8, 'left');
      FA.drawOptionalLogo(ctx, logoImg, 210, 128, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'D4B886', mutCol: 'B8C0D0',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.64, w: 0.84, h: 0.17, align: 'left' }, titlePt: 48,
      ctaBox: { x: 0.44, y: 0.915, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 25. PACK_BIMBEL_WEBINAR — Concentric Stepped Amphitheater Knowledge Rays
  // Symbolism: Classical Greek amphitheater semicircular tiers radiating from a
  // golden focal lectern node = broadcast of knowledge & enlightenment.
  // =========================================================================
  FA.register('PACK_BIMBEL_WEBINAR', {
    bgBase: '#0E1118',
    meaning: 'Amfiteater setengah lingkaran & pancaran fokus ilmu — simbol ruang belajar yang mencerahkan dan berwibawa.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#0E1118'; ctx.fillRect(0, 0, W, H); }
      const cx = 540, cy = 560;
      // 7 Concentric Classical Amphitheater Knowledge Tiers + Astrolabe Compass Prism
      for (let i = 7; i >= 1; i--) {
        const r = 68 + i * 52;
        ctx.fillStyle = i % 2 === 0 ? '#181E2D' : '#111622';
        ctx.strokeStyle = i === 7 || i === 4 ? '#D4B886' : 'rgba(212,184,134,0.32)';
        ctx.lineWidth = i === 7 || i === 4 ? 2.4 : 1.1;
        ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // Radial Enlightenment Rays + Golden Astrolabe Degree Nodes
      for (let i = 1; i < 12; i++) {
        const a = Math.PI + (i * Math.PI) / 12;
        ctx.strokeStyle = i === 6 ? '#D4B886' : 'rgba(212,184,134,0.24)';
        ctx.lineWidth = i === 6 ? 2.2 : 1.2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 432, cy + Math.sin(a) * 432); ctx.stroke();
        if (i % 2 === 0) {
          ctx.fillStyle = '#D4B886';
          ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 276, cy + Math.sin(a) * 276, 6, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Bauhaus Geometric Knowledge Prism Keystone Rising at Center Lectern
      ctx.fillStyle = '#D4B886';
      ctx.beginPath(); ctx.moveTo(cx, cy - 168); ctx.lineTo(cx + 88, cy); ctx.lineTo(cx - 88, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0E1118';
      ctx.beginPath(); ctx.moveTo(cx, cy - 112); ctx.lineTo(cx + 46, cy - 12); ctx.lineTo(cx - 46, cy - 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath(); ctx.arc(cx, cy - 52, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D4B886'; ctx.fillRect(96, cy, 888, 2.8);
      if (artOnly) return;

      drawMeta(ctx, 'SEMINAR · WEBINAR · BIMBEL UTBK', 'E-SERTIFIKAT + POSTER',
        String(cfg.brand || 'KAZEPLAY ACADEMIC').toUpperCase(), 'POSTER · SERTIFIKAT · VIRTUAL BG',
        '#FAF9F6', '#D4B886', '#262C3B', 68, 1004);

      const title = String(cfg.title || 'Masterclass &\nWebinar 2027.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 92px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#D4B886' : '#FAF9F6';
        ctx.fillText(ln, 540, 620 + idx * 86);
      });
      ctx.fillStyle = '#B8BFCE'; ctx.font = `600 14px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.sub || 'SABTU 19.30 WIB · LIVE ZOOM · GRATIS E-SERTIFIKAT RESMI').toUpperCase().slice(0, 58), 540, 846, 1.8, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 995, 114, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'D4B886', mutCol: 'B8BFCE',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.08, y: 0.575, w: 0.84, h: 0.17, align: 'center' }, titlePt: 50,
      subBox: { x: 0.08, y: 0.78, w: 0.84, h: 0.045, align: 'center' },
      ctaBox: { x: 0.44, y: 0.915, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 26. PACK_STUDENT_PPT_CV — Josef Muller-Brockmann Asymmetric Swiss Monograph Grid
  // Symbolism: Pure Swiss modular index blocks (01/02/03) & vermilion anchor
  // = academic rigor, clear thinking & crisp presentation hierarchy.
  // =========================================================================
  FA.register('PACK_STUDENT_PPT_CV', {
    bgBase: '#111318',
    meaning: 'Grid modular asimetris Swiss Josef Müller-Brockmann — kejernihan berpikir, disiplin riset, dan presentasi skripsi kelas dunia.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#111318'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(255,255,255,0.06)', 1);
      // Swiss Asymmetric Modular Color Blocks (Upper Stage)
      ctx.fillStyle = '#D94826'; ctx.fillRect(68, 146, 310, 310);
      ctx.fillStyle = '#F5F2EB'; ctx.fillRect(398, 146, 310, 145);
      ctx.fillStyle = '#1D212B'; ctx.fillRect(398, 311, 310, 145);
      ctx.fillStyle = '#D4B886'; ctx.fillRect(728, 146, 284, 310);
      // Sculptural Geometric Motifs inside each Swiss Index Block
      ctx.fillStyle = '#111318'; ctx.beginPath(); ctx.arc(223, 301, 96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F5F2EB'; ctx.beginPath(); ctx.arc(223, 301, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111318'; ctx.fillRect(776, 198, 188, 22); ctx.fillRect(776, 240, 140, 22); ctx.fillRect(776, 282, 188, 22);
      ctx.strokeStyle = '#111318'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(870, 384, 42, 0, Math.PI * 2); ctx.stroke();
      if (artOnly) return;

      drawMeta(ctx, 'SWISS ACADEMIC MONOGRAPH · 16:9 + A4', 'PPTX · SKRIPSI · PPDB',
        String(cfg.brand || 'KAZEPLAY CAMPUS SYSTEM').toUpperCase(), 'ZERO CLUTTER · 100% EDITABLE',
        '#F5F2EB', '#D94826', '#282C36', 68, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#111318'; ctx.font = `800 32px ${MONO}`; ctx.fillText('01 / DECK', 426, 174);
      ctx.fillStyle = '#57534E'; ctx.font = `600 13px ${MONO}`; ctx.fillText('SLIDE SIDANG & TUGAS', 426, 222);
      ctx.fillStyle = '#F5F2EB'; ctx.font = `800 32px ${MONO}`; ctx.fillText('02 / CV', 426, 338);
      ctx.fillStyle = '#D4B886'; ctx.font = `600 13px ${MONO}`; ctx.fillText('FORMAT ATS HRD', 426, 386);

      const title = String(cfg.title || 'Academic Deck\n& Skripsi Pro.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 880, 2);
      lines.forEach((ln, idx) => {
        FA.fitFont(ctx, ln, 920, 96, 52, SERIF, 400, idx === 1 ? 'italic' : 'normal');
        ctx.fillStyle = idx === 1 ? '#D4B886' : '#F5F2EB';
        ctx.fillText(ln, 68, 558 + idx * 94);
      });
      ctx.fillStyle = '#B8BCC8'; ctx.font = `500 18px ${SANS}`;
      ctx.fillText('Estetika Swiss minimalis untuk sidang skripsi, presentasi kuliah, OSIS & PPDB.', 68, 790);
      FA.drawOptionalLogo(ctx, logoImg, 995, 566, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'F5F2EB', accCol: 'D94826', mutCol: 'B8BCC8',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.515, w: 0.86, h: 0.18, align: 'left' }, titlePt: 52,
      subBox: { x: 0.06, y: 0.73, w: 0.86, h: 0.06, align: 'left' },
      ctaBox: { x: 0.44, y: 0.915, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 27. PACK_CV_ATS_PRO — Executive Career Trajectory Blueprint
  // Symbolism: Clean architectural career spine with ascending milestone nodes
  // & structured skill proportion bars = clarity that commands HRD & BUMN trust.
  // =========================================================================
  FA.register('PACK_CV_ATS_PRO', {
    bgBase: '#FAF8F3',
    meaning: 'Poros garis waktu karier vertikal & proporsi kompetensi Swiss — keterbacaan ATS 100% berstandar eksekutif.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#FAF8F3'; ctx.fillRect(0, 0, W, H); }
      // Crisp Executive Document Sheet inset with shadow
      ctx.save();
      ctx.shadowColor = 'rgba(14,14,16,0.08)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(96, 134, 888, 790);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#141416'; ctx.lineWidth = 2; ctx.strokeRect(96, 134, 888, 790);
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(96, 134, 888, 16);
      ctx.fillStyle = '#9A7640'; ctx.fillRect(96, 150, 888, 4);
      // Executive ATS Score Medallion Stamp (Top Right inside Document Sheet)
      ctx.fillStyle = '#0E0E10'; ctx.beginPath(); ctx.arc(872, 238, 48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(872, 238, 41, 0, Math.PI * 2); ctx.stroke();
      // Architectural Vertical Career Trajectory Spine + Ascending Nodes
      ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(226, 405); ctx.lineTo(226, 845); ctx.stroke();
      [440, 580, 720, 825].forEach((ny, idx) => {
        ctx.fillStyle = idx === 0 ? '#0E0E10' : '#FAF8F3';
        ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(226, ny, idx === 0 ? 12 : 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      // Right Column Geometric Competency Bars
      [0.92, 0.84, 0.78, 0.88].forEach((pct, idx) => {
        const by = 456 + idx * 82;
        ctx.fillStyle = '#EFECE4'; ctx.fillRect(688, by, 232, 12);
        ctx.fillStyle = idx === 0 ? '#0E0E10' : '#9A7640'; ctx.fillRect(688, by, Math.round(232 * pct), 12);
      });
      ctx.restore();
      if (artOnly) return;

      drawMeta(ctx, 'TRUE-TEXT ATS ARCHITECTURE · HRD & BUMN', '100% PARSEABLE',
        String(cfg.brand || 'KAZEPLAY CAREER STUDIO').toUpperCase(), 'CV ATS · COVER LETTER · PORTFOLIO',
        '#0E0E10', '#1D4ED8', '#D8D3C8', 64, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#1D4ED8'; ctx.font = `700 12.5px ${MONO}`;
      FA.drawTracked(ctx, 'EXECUTIVE CURRICULUM VITAE · 2027', 148, 182, 2.2, 'left');
      const title = String(cfg.title || 'Nadia Prameswari, S.T.').replace(/\n/g, ' ').trim();
      FA.fitFont(ctx, title, 635, 66, 38, SERIF, 400, 'normal');
      ctx.fillStyle = '#0E0E10'; ctx.fillText(title, 148, 218);
      ctx.fillStyle = '#57534E'; ctx.font = `600 13px ${MONO}`;
      ctx.fillText(String(cfg.sub || 'PRODUCT DESIGNER · JAKARTA · LINKEDIN.COM/IN/NADIA').toUpperCase().slice(0, 64), 148, 306);
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(148, 348, 772, 1.8);

      // Career Milestones
      const exps = [
        ['2025 — NOW', 'Senior Visual & Brand Lead', 'Memimpin sistem desain & kampanye digital korporat.'],
        ['2023 — 2025', 'UI/UX & Editorial Designer', 'Meningkatkan konversi landing page hingga +42%.'],
        ['2021 — 2023', 'Bachelor of Visual Design', 'Cum Laude · GPA 3.88 / 4.00 · Riset Tipografi.'],
      ];
      exps.forEach(([yr, role, desc], idx) => {
        const ey = 420 + idx * 140;
        ctx.fillStyle = '#9A7640'; ctx.font = `700 12px ${MONO}`; ctx.fillText(yr, 260, ey);
        ctx.fillStyle = '#0E0E10'; ctx.font = `700 22px ${SANS}`; ctx.fillText(role, 260, ey + 24);
        ctx.fillStyle = '#57534E'; ctx.font = `400 15px ${SANS}`;
        FA.wrapLines(ctx, desc, 370, 2).forEach((ln, li) => ctx.fillText(ln, 260, ey + 56 + li * 22));
      });
      ['BRAND SYSTEMS', 'TYPOGRAPHY', 'FIGMA & CANVA', 'STRATEGY'].forEach((sk, idx) => {
        ctx.fillStyle = '#0E0E10'; ctx.font = `700 12px ${MONO}`;
        ctx.fillText(sk, 688, 430 + idx * 82);
      });
      ctx.fillStyle = '#D4B886'; ctx.font = `700 11px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ATS', 872, 224);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `800 22px ${MONO}`;
      ctx.fillText('100%', 872, 248);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      FA.drawOptionalLogo(ctx, logoImg, 780, 182, 50);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '0E0E10', accCol: '1D4ED8', mutCol: '57534E',
      badgeBox: { x: 0.135, y: 0.165, w: 0.72, h: 0.04, align: 'left' },
      titleBox: { x: 0.135, y: 0.20, w: 0.72, h: 0.08, align: 'left' }, titlePt: 38,
      subBox: { x: 0.135, y: 0.28, w: 0.72, h: 0.04, align: 'left' },
      ctaBox: { x: 0.44, y: 0.915, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 28. PACK_BUDGET_PLANNER — Mondrian x Bauhaus 50/30/20 Financial Equilibrium
  // Symbolism: Proportional Mondrian color blocks visualizing exact 50/30/20
  // allocation rules = visual clarity & harmony over personal finance.
  // =========================================================================
  FA.register('PACK_BUDGET_PLANNER', {
    bgBase: '#F4F1EA',
    meaning: 'Proporsi blok Mondrian 50/30/20 — keseimbangan visual kebutuhan, gaya hidup, dan tabungan masa depan.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F4F1EA'; ctx.fillRect(0, 0, W, H); }
      // Sculptural Mondrian 50% / 30% / 20% Proportional Composition (x:68..1012, y:146..566)
      ctx.fillStyle = '#182433'; ctx.fillRect(68, 146, 472, 420); // 50% Needs (Slate Navy)
      ctx.fillStyle = '#B85D3B'; ctx.fillRect(540, 146, 283, 420); // 30% Lifestyle (Terracotta)
      ctx.fillStyle = '#144533'; ctx.fillRect(823, 146, 189, 420); // 20% Savings (Deep Cypress)
      // Crisp Architectural White/Black Mondrian Division Bars
      ctx.strokeStyle = '#F4F1EA'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(540, 146); ctx.lineTo(540, 566); ctx.moveTo(823, 146); ctx.lineTo(823, 566); ctx.stroke();
      ctx.strokeStyle = '#0E0E10'; ctx.lineWidth = 2.4; ctx.strokeRect(68, 146, 944, 420);
      // Minimalist Equilibrium Circle overlapping the 50/30 seam
      ctx.fillStyle = '#F4F1EA'; ctx.beginPath(); ctx.arc(540, 356, 52, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0E0E10'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#9A7640'; ctx.beginPath(); ctx.arc(540, 356, 16, 0, Math.PI * 2); ctx.fill();
      if (artOnly) return;

      drawMeta(ctx, 'FINANCIAL EQUILIBRIUM LEDGER · 50 / 30 / 20', 'PRINTABLE A4 + DIGITAL',
        String(cfg.brand || 'KAZEPLAY PLANNER').toUpperCase(), 'BUDGET · TABUNGAN · HABIT TRACKER',
        '#0E0E10', '#144533', '#0E0E10', 68, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#FAF8F3'; ctx.font = `800 84px ${SYNE}`; ctx.fillText('50%', 102, 182);
      ctx.font = `700 13px ${MONO}`; FA.drawTracked(ctx, 'KEBUTUHAN POKOK', 102, 286, 1.8, 'left');
      ctx.font = `800 66px ${SYNE}`; ctx.fillText('30%', 572, 188);
      ctx.font = `700 12px ${MONO}`; FA.drawTracked(ctx, 'KEINGINAN', 572, 272, 1.6, 'left');
      ctx.font = `800 54px ${SYNE}`; ctx.fillText('20%', 846, 194);
      ctx.font = `700 11.5px ${MONO}`; FA.drawTracked(ctx, 'TABUNGAN', 846, 266, 1.4, 'left');

      const title = String(cfg.title || 'Financial Clarity\n& Habit Ledger.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 88px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#144533' : '#0E0E10';
        ctx.fillText(ln, 68, 616 + idx * 84);
      });
      ctx.fillStyle = '#4A4843'; ctx.font = `600 14px ${MONO}`;
      FA.drawTracked(ctx, 'MONTHLY CASHFLOW · TARGET TABUNGAN · JADWAL KULIAH', 68, 846, 1.6, 'left');
      FA.drawOptionalLogo(ctx, logoImg, 995, 622, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '0E0E10', accCol: '144533', mutCol: '4A4843',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.57, w: 0.84, h: 0.17, align: 'left' }, titlePt: 48,
      subBox: { x: 0.06, y: 0.78, w: 0.84, h: 0.045, align: 'left' },
      ctaBox: { x: 0.44, y: 0.915, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // 29. PACK_WORKSHEET_ANAK — Paul Klee x Bruno Munari Montessori Play Sculpture
  // Symbolism: Joyful museum-grade Bauhaus wooden play blocks (bridge arch,
  // triangle, sun circle, ABC/123 tiles) = treating children's learning as high art.
  // =========================================================================
  FA.register('PACK_WORKSHEET_ANAK', {
    bgBase: '#F7F2E6',
    meaning: 'Seni blok mainan Bauhaus ala Paul Klee & Bruno Munari — memuliakan tumbuh kembang anak dengan estetika museum.',
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F7F2E6'; ctx.fillRect(0, 0, W, H); }
      // Paul Klee / Bruno Munari Balanced Geometric Play Blocks Sculpture!
      // Base Forest Bridge Arch
      ctx.fillStyle = '#18523B'; ctx.fillRect(110, 445, 360, 155);
      ctx.fillStyle = '#F7F2E6'; ctx.beginPath(); ctx.arc(290, 600, 112, Math.PI, 0); ctx.fill();
      // Terracotta Semicircle Rainbow Arch stacked atop
      ctx.fillStyle = '#D14B32'; ctx.beginPath(); ctx.arc(290, 445, 138, Math.PI, 0); ctx.fill();
      // Golden Ochre Sun Disc balanced right
      ctx.fillStyle = '#E0A832'; ctx.beginPath(); ctx.arc(620, 290, 118, 0, Math.PI * 2); ctx.fill();
      // Cobalt Blue Geometric Play Triangle
      ctx.fillStyle = '#234A9E';
      ctx.beginPath(); ctx.moveTo(520, 600); ctx.lineTo(740, 395); ctx.lineTo(960, 600); ctx.closePath(); ctx.fill();
      // Playful Museum Alphabet & Number Tiles (A · B · C / 1 · 2 · 3)
      [['A', '#D14B32', 810, 160], ['B', '#18523B', 894, 160], ['3', '#234A9E', 852, 248]].forEach(([ch, col, tx, ty]) => {
        ctx.fillStyle = col; ctx.fillRect(tx, ty, 76, 76);
        if (!artOnly) {
          ctx.fillStyle = '#FAF8F3'; ctx.font = `800 42px ${SYNE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(ch, tx + 38, ty + 40);
        }
      });
      ctx.strokeStyle = '#0E0E10'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(68, 600); ctx.lineTo(1012, 600); ctx.stroke();
      if (artOnly) return;

      drawMeta(ctx, 'MONTESSORI PLAY & LEARN · PAUD / TK', 'PRINTABLE A4 · BAUHAUS',
        String(cfg.brand || 'KAZEPLAY KIDS STUDIO').toUpperCase(), 'HURUF · ANGKA · MEWARNAI · FLASHCARD',
        '#0E0E10', '#D14B32', '#0E0E10', 68, 1004);

      const title = String(cfg.title || 'Montessori\nPlay & Learn.').trim();
      const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 860, 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach((ln, idx) => {
        ctx.font = `${idx === 1 ? 'italic ' : ''}400 94px ${SERIF}`;
        ctx.fillStyle = idx === 1 ? '#D14B32' : '#0E0E10';
        ctx.fillText(ln, 68, 646 + idx * 88);
      });
      ctx.fillStyle = '#4A4843'; ctx.font = `500 18px ${SANS}`;
      ctx.fillText('Lembar edukasi siap cetak A4 untuk orang tua, guru PAUD/TK & bimbel anak usia dini.', 68, 864);
      FA.drawOptionalLogo(ctx, logoImg, 995, 652, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: '0E0E10', accCol: 'D14B32', mutCol: '4A4843',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.60, w: 0.84, h: 0.17, align: 'left' }, titlePt: 52,
      subBox: { x: 0.06, y: 0.80, w: 0.84, h: 0.05, align: 'left' },
      ctaBox: { x: 0.44, y: 0.915, w: 0.50, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.40, h: 0.04, align: 'left' },
    }),
  });

  // =========================================================================
  // MOVEMENT V — COLLINS GRAPHIC SYSTEMS + ARCHITECTURAL SWAPPABLE PRODUCT SLOT
  // (80% Pure Museum Graphic Design + 20% Intentional Architectural Buyer Photo Window!)
  // =========================================================================

  // 30. PACK_UMKM_CAFE — COLLINS Topographic Roast Contour + Arched Window
  FA.register('PACK_UMKM_CAFE', {
    bgBase: '#F4EFE4',
    meaning: 'Kurva topografi elevasi perkebunan kopi COLLINS & buku menu obsidian + jendela lengkung tempat foto produk pembeli.',
    photoSlot: { x: 0.56, y: 0.16, w: 0.37, h: 0.61, geom: 'round2SameRect' },
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      const A = opts && opts.anim;
      const t = A ? A.t : 0;
      if (!artOnly) { ctx.fillStyle = '#F4EFE4'; ctx.fillRect(0, 0, W, H); }
      // Sweeping Bronze Topographic Coffee-Elevation Contour Curves Undulating Like Warm Espresso Steam!
      ctx.save();
      for (let i = 0; i < 11; i++) {
        const dy = i * 22;
        const w1 = A ? Math.sin(t * 1.9 + i * 0.45) * 28 : 0;
        const w2 = A ? Math.cos(t * 1.6 + i * 0.35) * 24 : 0;
        ctx.strokeStyle = `rgba(168,123,62,${(0.14 + i * 0.03).toFixed(2)})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, 110 + dy);
        ctx.bezierCurveTo(260, 40 + dy + w1, 420, 220 + dy - w2, 660, 130 + dy + w1 * 0.6);
        ctx.bezierCurveTo(840, 70 + dy - w1, 960, 110 + dy + w2, 1080, 160 + dy); ctx.stroke();
      }
      // Left Obsidian Menu Ledger Box
      ctx.fillStyle = '#17120E'; ctx.fillRect(64, 505, 488, 336);
      // Right Sculptural Arch Window Frame for Buyer's Coffee Photo!
      const ax = 594, ay = 160, aw = 420, ah = 680;
      ctx.fillStyle = '#17120E';
      ctx.beginPath(); ctx.moveTo(ax, ay + ah); ctx.lineTo(ax, ay + aw / 2); ctx.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0); ctx.lineTo(ax + aw, ay + ah); ctx.closePath(); ctx.fill();
      if (!artOnly) {
        FA.drawArchPhoto(ctx, bgImg, ax + 18, ay + 18, aw - 36, ah - 36, '#231B15', '#D4B886', 1.8);
      }
      // Brass "SWAP FOTO PRODUK" Architectural Badge
      ctx.fillStyle = '#A87B3E'; ctx.fillRect(ax + 60, ay + ah - 22, aw - 120, 40);
      ctx.restore();
      if (artOnly) return;

      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      drawMeta(ctx, pickB(cfg.badge, 'ROASTERY MENU SYSTEM · N° 04').toUpperCase().slice(0, 40), pickB(cfg.brand, 'EST. 2027 · CANVA EDITABLE').toUpperCase().slice(0, 30),
        pickB(cfg.cta, 'ORDER VIA GOFOOD · WHATSAPP').toUpperCase().slice(0, 34), 'IG FEED · STORY · MENU A4 · PPTX',
        '#17120E', '#A87B3E', '#17120E', 66, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const titleRaw = pickB(cfg.title, 'KOPI Senja.').replace(/\n/g, ' ').trim();
      if (titleRaw) {
        const words = titleRaw.split(/\s+/);
        const topW = (words[0] || '').toUpperCase().slice(0, 12);
        const botW = words.slice(1).join(' ').slice(0, 18);
        FA.fitFont(ctx, topW, 490, 96, 52, SYNE, 800, 'normal');
        ctx.fillStyle = '#17120E'; ctx.fillText(topW, 64, 214);
        if (botW) {
          FA.fitFont(ctx, botW, 490, 114, 56, SERIF, 400, 'italic');
          ctx.fillStyle = '#A87B3E'; ctx.fillText(botW, 64, 318);
        }
      }

      // Inside Obsidian Menu Ledger
      ctx.fillStyle = '#D4B886'; ctx.font = `700 11.5px ${MONO}`;
      FA.drawTracked(ctx, 'CURATED POUR · MENU LEDGER', 92, 534, 2.0, 'left');
      const items = (cfg.sub === '') ? [] : FA.parseMenuItems(cfg.sub, [['Es Kopi Susu Aren', '18K'], ['Ceremonial Matcha', '26K'], ['Single Origin V60', '28K'], ['Cultured Croissant', '24K']]).slice(0, 4);
      items.forEach(([k, v], idx) => {
        const iy = 576 + idx * 62;
        ctx.fillStyle = '#F4EFE4'; ctx.font = `500 15.5px ${MONO}`; ctx.textAlign = 'left';
        ctx.fillText(k.slice(0, 24), 92, iy);
        ctx.fillStyle = '#D4B886'; ctx.font = `700 15.5px ${MONO}`; ctx.textAlign = 'right';
        ctx.fillText(v || '24K', 524, iy);
        if (idx < items.length - 1) { ctx.fillStyle = '#302822'; ctx.fillRect(92, iy + 34, 432, 1.2); }
      });
      const archPill = cfg.hasCustomProductPhoto
        ? String(cfg.brand || 'SIGNATURE HOUSE MENU').toUpperCase().slice(0, 24)
        : 'SWAP FOTO PRODUKMU DI SINI';
      ctx.fillStyle = '#FAF9F6'; ctx.font = `700 11.5px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      FA.drawTracked(ctx, archPill, 594 + 210, 838, 1.6, 'center');
      FA.drawOptionalLogo(ctx, logoImg, 540, 118, 56);
    },
    textLayers: (cfg) => {
      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      const out = stdTexts(cfg, {
        inkCol: '17120E', accCol: 'A87B3E', mutCol: 'F4EFE4',
        defBadge: 'ROASTERY MENU SYSTEM · N° 04', defBrand: 'EST. 2027 · CANVA EDITABLE', defCta: 'ORDER VIA GOFOOD · WHATSAPP',
        badgeBox: { x: 68 / 1080, y: 52 / 1080, w: 500 / 1080, h: 30 / 1080, align: 'left' },
        ctaBox: { x: 68 / 1080, y: 988 / 1080, w: 480 / 1080, h: 32 / 1080, align: 'left' },
      });
      const br = pickB(cfg.brand, 'EST. 2027 · CANVA EDITABLE');
      if (br) out.push({ x: 560 / 1080, y: 52 / 1080, w: 452 / 1080, h: 30 / 1080, text: br.toUpperCase().slice(0, 30), font: 'Space Mono', bold: true, px1080: 13, color: '17120E', align: 'right' });
      out.push({ x: 560 / 1080, y: 988 / 1080, w: 452 / 1080, h: 32 / 1080, text: 'IG FEED · STORY · MENU A4 · PPTX', font: 'Space Mono', bold: true, px1080: 13, color: 'A87B3E', align: 'right' });
      const titleRaw = pickB(cfg.title, 'KOPI Senja.').replace(/\n/g, ' ').trim();
      if (titleRaw) {
        const words = titleRaw.split(/\s+/);
        out.push({ x: 64 / 1080, y: 210 / 1080, w: 492 / 1080, h: 108 / 1080, text: (words[0] || '').toUpperCase().slice(0, 12), font: 'Montserrat', bold: true, px1080: 84, color: '17120E', align: 'left' });
        const botW = words.slice(1).join(' ').slice(0, 18);
        if (botW) out.push({ x: 64 / 1080, y: 314 / 1080, w: 492 / 1080, h: 124 / 1080, text: botW, font: 'Playfair Display', italic: true, px1080: 96, color: 'A87B3E', align: 'left' });
      }
      out.push({ x: 92 / 1080, y: 530 / 1080, w: 432 / 1080, h: 28 / 1080, text: 'CURATED POUR · MENU LEDGER', font: 'Space Mono', bold: true, px1080: 11.5, color: 'D4B886', align: 'left' });
      const items = (cfg.sub === '') ? [] : FA.parseMenuItems(cfg.sub, [['Es Kopi Susu Aren', '18K'], ['Ceremonial Matcha', '26K'], ['Single Origin V60', '28K'], ['Cultured Croissant', '24K']]).slice(0, 4);
      items.forEach(([k, v], idx) => {
        const iy = 574 + idx * 62;
        out.push({ x: 92 / 1080, y: iy / 1080, w: 320 / 1080, h: 30 / 1080, text: k.slice(0, 24), font: 'Space Mono', px1080: 15.5, color: 'F4EFE4', align: 'left' });
        out.push({ x: 400 / 1080, y: iy / 1080, w: 124 / 1080, h: 30 / 1080, text: v || '24K', font: 'Space Mono', bold: true, px1080: 15.5, color: 'D4B886', align: 'right' });
      });
      const archPill = cfg.hasCustomProductPhoto ? String(cfg.brand || 'SIGNATURE HOUSE MENU').toUpperCase().slice(0, 24) : 'SWAP FOTO PRODUKMU DI SINI';
      out.push({ x: 654 / 1080, y: 818 / 1080, w: 300 / 1080, h: 40 / 1080, text: archPill, font: 'Space Mono', bold: true, px1080: 11.5, color: 'FAF9F6', align: 'center', valign: 'ctr' });
      return out;
    },
  });

  // 31. PACK_BEAUTY_SKINCARE — Picasso Single-Line Botanical + Apothecary Oval Frame
  FA.register('PACK_BEAUTY_SKINCARE', {
    bgBase: '#F6F0EA',
    meaning: 'Siluet botani satu garis Pablo Picasso & kapsul oval apotek klinis — estetika skincare premium dengan slot foto produk.',
    photoSlot: { x: 0.55, y: 0.15, w: 0.38, h: 0.63, geom: 'ellipse' },
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      const A = opts && opts.anim;
      const t = A ? A.t : 0;
      if (!artOnly) { ctx.fillStyle = '#F6F0EA'; ctx.fillRect(0, 0, W, H); }
      // Delicate Picasso Single-Line Botanical Stem Drawing & Swaying Organically!
      ctx.save();
      const sway = A ? Math.sin(t * 1.7) * 14 : 0;
      ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      if (A) {
        const dp = Math.min(1, t / 1.15);
        ctx.setLineDash([1200 * dp, 1200]);
      }
      ctx.beginPath();
      ctx.moveTo(118, 860); ctx.bezierCurveTo(118, 620, 280 + sway, 480, 188 + sway * 1.2, 220);
      ctx.moveTo(192 + sway * 0.6, 540); ctx.bezierCurveTo(100, 500, 96, 420, 198 + sway * 0.6, 435);
      ctx.moveTo(212 + sway * 0.8, 410); ctx.bezierCurveTo(320 + sway, 370, 326 + sway, 290, 206 + sway * 0.8, 316);
      ctx.stroke();
      ctx.setLineDash([]);
      const auraR = 118 * (A ? (1 + Math.sin(t * 2.1) * 0.10) : 1);
      ctx.fillStyle = 'rgba(219,39,119,0.14)'; ctx.beginPath(); ctx.arc(240, 275, auraR, 0, Math.PI * 2); ctx.fill();
      // Right Sculptural Apothecary Pill-Oval Window Frame
      const ox = 588, oy = 158, ow = 418, oh = 688;
      ctx.strokeStyle = '#8F6B2E'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(ox - 14, oy - 14, ow + 28, oh + 28, (ow + 28) / 2); ctx.stroke();
      if (!artOnly) {
        FA.drawOvalPhoto(ctx, bgImg, ox, oy, ow, oh, '#E7DDD3', '#141416', 1.6);
      }
      ctx.restore();
      if (artOnly) return;

      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      drawMeta(ctx, pickB(cfg.badge, 'APOTHECARY N° 04 · CLINICAL BOTANICAL').toUpperCase().slice(0, 42), 'SKINCARE · MUA · SALON',
        pickB(cfg.brand, 'GLOW ATELIER ID').toUpperCase(), pickB(cfg.cta, 'PRICELIST · FEED · STORY').toUpperCase().slice(0, 34),
        '#141416', '#8F6B2E', '#C9BFB4', 66, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const rawTitle = pickB(cfg.title, 'Skin &\nRitual.');
      if (rawTitle) {
        const lines = rawTitle.includes('\n')
          ? rawTitle.split('\n').slice(0, 2)
          : (rawTitle.includes('&') ? [rawTitle.split('&')[0].trim() + ' &', rawTitle.split('&').slice(1).join('&').trim()] : FA.wrapLines(ctx, rawTitle, 440, 2));
        lines.forEach((ln, idx) => {
          FA.fitFont(ctx, ln, 468, 102, 54, SERIF, 400, idx === 1 ? 'italic' : 'normal');
          ctx.fillStyle = idx === 1 ? '#8F6B2E' : '#141416';
          ctx.fillText(ln, 68, 192 + idx * 96);
        });
      }
      const items = (cfg.sub === '') ? [] : FA.parseMenuItems(cfg.sub, [['FACIAL LUMIERE', '95K'], ['LASH LIFT TINT', '120K'], ['BRIDAL MAKEUP', '250K']]).slice(0, 3);
      items.forEach(([k, v], idx) => {
        const iy = 568 + idx * 78;
        ctx.strokeStyle = '#141416'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(68, iy); ctx.lineTo(526, iy); ctx.stroke();
        ctx.fillStyle = '#141416'; ctx.font = `700 14.5px ${MONO}`; ctx.textAlign = 'left';
        ctx.fillText(k.toUpperCase().slice(0, 22), 68, iy + 24);
        ctx.fillStyle = '#8F6B2E'; ctx.textAlign = 'right';
        ctx.fillText(v || '120K', 526, iy + 24);
      });
      FA.drawOptionalLogo(ctx, logoImg, 520, 116, 54);
    },
    textLayers: (cfg) => {
      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      const out = stdTexts(cfg, {
        inkCol: '141416', accCol: '8F6B2E', mutCol: '57534E',
        defBadge: 'APOTHECARY N° 04 · CLINICAL BOTANICAL', defBrand: 'GLOW ATELIER ID', defCta: 'PRICELIST · FEED · STORY',
        badgeBox: { x: 68 / 1080, y: 52 / 1080, w: 560 / 1080, h: 30 / 1080, align: 'left' },
        ctaBox: { x: 560 / 1080, y: 988 / 1080, w: 452 / 1080, h: 32 / 1080, align: 'right' },
        brandBox: { x: 68 / 1080, y: 988 / 1080, w: 460 / 1080, h: 32 / 1080, align: 'left' },
      });
      out.push({ x: 680 / 1080, y: 52 / 1080, w: 332 / 1080, h: 30 / 1080, text: 'SKINCARE · MUA · SALON', font: 'Space Mono', bold: true, px1080: 13, color: '141416', align: 'right' });
      const rawTitle = pickB(cfg.title, 'Skin &\nRitual.');
      if (rawTitle) {
        const lines = rawTitle.includes('\n') ? rawTitle.split('\n').slice(0, 2) : (rawTitle.includes('&') ? [rawTitle.split('&')[0].trim() + ' &', rawTitle.split('&').slice(1).join('&').trim()] : [rawTitle]);
        lines.forEach((ln, idx) => {
          out.push({ x: 68 / 1080, y: (188 + idx * 96) / 1080, w: 470 / 1080, h: 102 / 1080, text: ln, font: 'Playfair Display', italic: idx === 1, px1080: 94, color: idx === 1 ? '8F6B2E' : '141416', align: 'left' });
        });
      }
      const items = (cfg.sub === '') ? [] : FA.parseMenuItems(cfg.sub, [['FACIAL LUMIERE', '95K'], ['LASH LIFT TINT', '120K'], ['BRIDAL MAKEUP', '250K']]).slice(0, 3);
      items.forEach(([k, v], idx) => {
        const iy = 568 + idx * 78;
        out.push({ kind: 'rect', x: 68 / 1080, y: iy / 1080, w: 458 / 1080, h: 1.5 / 1080, fill: '141416', alpha: 1 });
        out.push({ x: 68 / 1080, y: (iy + 22) / 1080, w: 340 / 1080, h: 30 / 1080, text: k.toUpperCase().slice(0, 22), font: 'Space Mono', bold: true, px1080: 14.5, color: '141416', align: 'left' });
        out.push({ x: 400 / 1080, y: (iy + 22) / 1080, w: 126 / 1080, h: 30 / 1080, text: v || '120K', font: 'Space Mono', bold: true, px1080: 14.5, color: '8F6B2E', align: 'right' });
      });
      return out;
    },
  });

  // 32. PACK_PROPERTI_KOS — Architectural Elevation Blueprint + Cantilevered Window
  FA.register('PACK_PROPERTI_KOS', {
    bgBase: '#0C1A16',
    meaning: 'Gambar teknik elevasi arsitektur & bingkai kantilever emas — menaikkan kredibilitas properti, villa, dan kos eksklusif.',
    photoSlot: { x: 0.065, y: 0.145, w: 0.87, h: 0.44, geom: 'rect' },
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#0C1A16'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 8, 8, 'rgba(212,184,134,0.07)', 1);
      // Architectural Elevation Drafting Callout Lines
      ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 1.5;
      ctx.strokeRect(68, 152, 944, 474);
      ctx.strokeStyle = 'rgba(212,184,134,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(68, 134); ctx.lineTo(1012, 134); ctx.moveTo(68, 126); ctx.lineTo(68, 142); ctx.moveTo(1012, 126); ctx.lineTo(1012, 142); ctx.stroke();
      if (!artOnly) {
        ctx.save(); ctx.beginPath(); ctx.rect(82, 166, 916, 446); ctx.clip();
        ctx.fillStyle = '#142923'; ctx.fillRect(82, 166, 916, 446);
        FA.drawCoverPhoto(ctx, bgImg, 82, 166, 916, 446);
        ctx.restore();
      }
      // Architectural Spec Stamp Overlay on Bottom-Right of Photo
      ctx.fillStyle = '#0C1A16'; ctx.fillRect(724, 548, 274, 64);
      ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 1.4; ctx.strokeRect(724, 548, 274, 64);
      if (artOnly) return;

      drawMeta(ctx, 'ARCHITECTURAL RESIDENCE · N° 08/27', 'ELEVATION SCALE 1:100',
        String(cfg.brand || 'EXCLUSIVE LIVING & TRAVEL').toUpperCase(), 'BROSUR · SEWA · UMROH · PPTX',
        '#FAF9F6', '#D4B886', '#213D35', 66, 1004);

      ctx.fillStyle = '#D4B886'; ctx.font = `700 12px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      FA.drawTracked(ctx, 'SWAP FOTO UNIT / VILLA', 861, 580, 1.4, 'center');

      const title = String(cfg.title || 'Private Suites & Villa.').replace(/\n/g, ' ').trim();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 920, 82, 46, SERIF, 400, 'normal');
      ctx.fillStyle = '#FAF9F6'; ctx.fillText(title, 68, 666);

      const items = FA.parseMenuItems(cfg.sub, [['UNIT AC + WIFI', '1.2 JT'], ['VIP BALCONY', '1.8 JT'], ['SURVEY LOKASI', 'CHAT WA']]).slice(0, 3);
      items.forEach(([k, v], idx) => {
        const bx = 68 + idx * 324;
        ctx.fillStyle = idx === 0 ? '#153129' : '#10251F';
        ctx.fillRect(bx, 784, 296, 114);
        ctx.strokeStyle = idx === 0 ? '#E5C675' : 'rgba(212,184,134,0.48)'; ctx.lineWidth = idx === 0 ? 2 : 1.4;
        ctx.strokeRect(bx, 784, 296, 114);
        ctx.fillStyle = '#E5C675'; ctx.fillRect(bx, 784, 296, 4);
        ctx.fillStyle = '#D5DFDB'; ctx.font = `700 12.5px ${MONO}`; ctx.fillText(k.toUpperCase().slice(0, 18), bx + 20, 808);
        ctx.fillStyle = '#FAF8F3'; ctx.font = `400 42px ${SERIF}`; ctx.fillText(v || 'Tersedia', bx + 20, 838);
      });
      FA.drawOptionalLogo(ctx, logoImg, 995, 676, 56);
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'D4B886', mutCol: 'A8B8B2',
      badgeBox: { x: 0.06, y: 0.048, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.06, y: 0.615, w: 0.86, h: 0.09, align: 'left' }, titlePt: 46,
      subBox: { x: 0.06, y: 0.73, w: 0.86, h: 0.10, align: 'left' },
      ctaBox: { x: 0.50, y: 0.915, w: 0.44, h: 0.04, align: 'right' },
      brandBox: { x: 0.06, y: 0.915, w: 0.44, h: 0.04, align: 'left' },
    }),
  });

  // 33. PACK_SHOPEE_TIKTOK_FRAME — Swiss Official-Mall Kinetic Product Frame
  FA.register('PACK_SHOPEE_TIKTOK_FRAME', {
    bgBase: '#F6F3EC',
    meaning: 'Bingkai ritel Swiss Official Mall dengan braket sudut presisi & barcode — bikin foto produk UMKM tampil sekelas flagship.',
    photoSlot: { x: 0.16, y: 0.19, w: 0.68, h: 0.54, geom: 'rect' },
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      if (!artOnly) { ctx.fillStyle = '#F6F3EC'; ctx.fillRect(0, 0, W, H); }
      // Bold Official Mall Top Signal Bar + Kinetic Corner Brackets
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(0, 0, 1080, 92);
      ctx.fillStyle = '#DF3C24'; ctx.fillRect(0, 92, 1080, 10);
      // Central Precision Product Showcase Window (x:160..920, y:186..760)
      const px = 160, py = 186, pw = 760, ph = 574;
      if (!artOnly) {
        const useImg = logoImg || bgImg;
        ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
        ctx.fillStyle = '#EAE5DA'; ctx.fillRect(px, py, pw, ph);
        FA.drawCoverPhoto(ctx, useImg, px, py, pw, ph);
        ctx.restore();
      }
      ctx.strokeStyle = '#0E0E10'; ctx.lineWidth = 2.4; ctx.strokeRect(px, py, pw, ph);
      // 4 Bold Vermilion Precision Viewfinder Corners
      ctx.strokeStyle = '#DF3C24'; ctx.lineWidth = 7;
      const L = 44;
      [[px - 14, py - 14, 1, 1], [px + pw + 14, py - 14, -1, 1], [px - 14, py + ph + 14, 1, -1], [px + pw + 14, py + ph + 14, -1, -1]].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath(); ctx.moveTo(cx, cy + dy * L); ctx.lineTo(cx, cy); ctx.lineTo(cx + dx * L, cy); ctx.stroke();
      });
      // Floating Discount Spec Tag (Top-Right of Window)
      ctx.fillStyle = '#DF3C24'; ctx.fillRect(720, 148, 260, 106);
      // Bottom Architectural Price Bar + Barcode
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(68, 822, 944, 184);
      FA.drawBarcode(ctx, 738, 858, 236, 52, '#FAF9F6');
      if (artOnly) return;

      ctx.textBaseline = 'middle'; ctx.font = `700 15px ${MONO}`;
      ctx.fillStyle = '#FAF9F6'; FA.drawTracked(ctx, '★ OFFICIAL MALL · GARANSI 100% ORI', 68, 46, 2.2, 'left');
      ctx.fillStyle = '#D4B886'; FA.drawTracked(ctx, 'GRATIS ONGKIR · COD', 1012, 46, 2.0, 'right');

      ctx.fillStyle = '#FAF9F6'; ctx.textAlign = 'center';
      ctx.font = `800 54px ${SYNE}`; ctx.fillText('50% OFF', 850, 192);
      ctx.font = `700 11.5px ${MONO}`; FA.drawTracked(ctx, 'FLASH VOUCHER', 850, 234, 1.8, 'center');

      const title = String(cfg.title || 'ETALASE OFFICIAL MALL').replace(/\n/g, ' ').trim();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      FA.fitFont(ctx, title, 610, 68, 38, SERIF, 400, 'normal');
      ctx.fillStyle = '#FAF9F6'; ctx.fillText(title, 104, 846);
      ctx.fillStyle = '#E5C675'; ctx.fillRect(104, 922, 120, 3);
      ctx.fillStyle = '#D4B886'; ctx.font = `700 14.5px ${MONO}`;
      FA.drawTracked(ctx, String(cfg.cta || 'SHOPEE · TOKOPEDIA · TIKTOK LIVE 9:16').toUpperCase().slice(0, 42), 104, 944, 1.8, 'left');
      ctx.fillStyle = '#FAF9F6'; ctx.font = `700 11.5px ${MONO}`; ctx.textAlign = 'center';
      FA.drawTracked(ctx, 'KLIK KERANJANG KUNING', 856, 944, 1.6, 'center');
    },
    textLayers: (cfg) => stdTexts(cfg, {
      inkCol: 'FAF9F6', accCol: 'DF3C24', mutCol: 'D4B886',
      badgeBox: { x: 0.06, y: 0.025, w: 0.56, h: 0.04, align: 'left' },
      titleBox: { x: 0.095, y: 0.785, w: 0.56, h: 0.08, align: 'left' }, titlePt: 34,
      ctaBox: { x: 0.095, y: 0.865, w: 0.56, h: 0.04, align: 'left' },
    }),
  });

  // 34. PACK_MEDIA_KIT_INFLUENCER — Vogue x Pentagram Editorial Spread + Portrait Window
  FA.register('PACK_MEDIA_KIT_INFLUENCER', {
    bgBase: '#0D0D10',
    meaning: 'Spread majalah Vogue × Pentagram dengan grafik statistik audiens presisi & bingkai potret emas — tingkatkan nilai endorse.',
    photoSlot: { x: 0.55, y: 0.16, w: 0.37, h: 0.37, geom: 'ellipse' },
    render(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const artOnly = Boolean(opts && opts.artOnly);
      const A = opts && opts.anim;
      const t = A ? A.t : 0;
      const eOut = (a, b) => { const x = Math.max(0, Math.min(1, (t - a) / Math.max(0.001, b - a))); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };
      if (!artOnly) { ctx.fillStyle = '#0D0D10'; ctx.fillRect(0, 0, W, H); }
      FA.drawSwissGrid(ctx, W, H, 6, 6, 'rgba(212,184,134,0.06)', 1);
      // Ghost Giant Editorial Backdrop Typography Drifting Gently
      ctx.save();
      const gx = A ? Math.sin(t * 1.1) * 18 : 0;
      ctx.font = `800 166px ${SYNE}`; ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('MEDIA', 52 + gx, 120); ctx.fillText('RATE', 52 - gx, 265);
      // Circular Golden Portrait Frame (Right Top) With Orbiting Gold Ring!
      const cx = 795, cy = 372, r = 198;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(A ? t * 0.55 : 0);
      ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, r + 14, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(212,184,134,0.45)'; ctx.lineWidth = 1.6;
      if (A) ctx.setLineDash([42, 22]);
      ctx.beginPath(); ctx.arc(0, 0, r + 32, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      if (!artOnly) {
        FA.drawOvalPhoto(ctx, bgImg, cx - r, cy - r, r * 2, r * 2, '#1A1A20', '#D4B886', 2);
      }
      // Horizontal Audience Metric Bars Filling Live Left-To-Right!
      [0.92, 0.78, 0.86].forEach((pct, idx) => {
        const my = 528 + idx * 66;
        const fp = A ? eOut(0.18 + idx * 0.14, 0.88 + idx * 0.14) : 1;
        const pulse = A ? Math.sin(t * 2.4 + idx) * 0.04 : 0;
        ctx.fillStyle = '#1E1E24'; ctx.fillRect(68, my + 24, 420, 8);
        ctx.fillStyle = idx === 0 ? '#D4B886' : '#FAF9F6'; ctx.fillRect(68, my + 24, Math.round(420 * Math.min(1, pct * fp + pulse)), 8);
      });
      ctx.restore();
      if (artOnly) return;

      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      drawMeta(ctx, pickB(cfg.badge, 'CREATOR MEDIA KIT & RATE CARD · 2027').toUpperCase().slice(0, 42), 'VERIFIED INSIGHTS',
        pickB(cfg.brand, 'KAZEPLAY CREATOR').toUpperCase(), pickB(cfg.cta, 'PPTX 5 SLIDE · ENDORSE · AFFILIATE').toUpperCase().slice(0, 38),
        '#FAF9F6', '#D4B886', '#282830', 68, 1004);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const title = pickB(cfg.title, 'Nadia\nAurelia.');
      if (title) {
        const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : FA.wrapLines(ctx, title, 460, 2);
        lines.forEach((ln, idx) => {
          FA.fitFont(ctx, ln, 460, 104, 52, SERIF, 400, idx === 1 ? 'italic' : 'normal');
          ctx.fillStyle = idx === 1 ? '#D4B886' : '#FAF9F6';
          ctx.fillText(ln, 68, 168 + idx * 96);
        });
      }
      const subLine = pickB(cfg.sub, 'LIFESTYLE · BEAUTY · TECH AFFILIATE');
      if (subLine) {
        ctx.fillStyle = '#B8B5AE'; ctx.font = `600 13px ${MONO}`;
        FA.drawTracked(ctx, subLine.toUpperCase().slice(0, 46), 68, 396, 1.8, 'left');
      }

      [['MONTHLY REACH', '185K+'], ['ENGAGEMENT RATE', '6.8%'], ['AVG REELS VIEWS', '92K']].forEach(([k, v], idx) => {
        const my = 524 + idx * 66;
        ctx.fillStyle = '#A1A1AA'; ctx.font = `700 12px ${MONO}`; ctx.textAlign = 'left'; ctx.fillText(k, 68, my);
        ctx.fillStyle = '#D4B886'; ctx.textAlign = 'right'; ctx.fillText(v, 488, my);
      });

      // Right Lower Rate-Card Summary Ledger
      ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 1.4; ctx.strokeRect(584, 650, 428, 224);
      ctx.textAlign = 'left'; ctx.fillStyle = '#D4B886'; ctx.font = `700 12px ${MONO}`;
      FA.drawTracked(ctx, 'BRAND COLLABORATION PACKAGES', 612, 676, 1.8, 'left');
      [['01 / IG REELS + STORY', 'RP 1.5 JT'], ['02 / TIKTOK VIDEO DEDICATED', 'RP 2.0 JT'], ['03 / FULL BUNDLE CAMPAIGN', 'RP 3.2 JT']].forEach(([k, v], idx) => {
        const ry = 720 + idx * 46;
        ctx.fillStyle = '#FAF9F6'; ctx.font = `600 13px ${MONO}`; ctx.textAlign = 'left'; ctx.fillText(k, 612, ry);
        ctx.fillStyle = '#D4B886'; ctx.textAlign = 'right'; ctx.fillText(v, 984, ry);
      });
      FA.drawOptionalLogo(ctx, logoImg, 520, 114, 54);
    },
    textLayers: (cfg) => {
      const pickB = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
      const out = stdTexts(cfg, {
        inkCol: 'FAF9F6', accCol: 'D4B886', mutCol: 'B8B5AE',
        defBadge: 'CREATOR MEDIA KIT & RATE CARD · 2027', defBrand: 'KAZEPLAY CREATOR', defCta: 'PPTX 5 SLIDE · ENDORSE · AFFILIATE',
        badgeBox: { x: 68 / 1080, y: 54 / 1080, w: 560 / 1080, h: 30 / 1080, align: 'left' },
        ctaBox: { x: 520 / 1080, y: 988 / 1080, w: 492 / 1080, h: 32 / 1080, align: 'right' },
        brandBox: { x: 68 / 1080, y: 988 / 1080, w: 420 / 1080, h: 32 / 1080, align: 'left' },
      });
      out.push({ x: 700 / 1080, y: 54 / 1080, w: 312 / 1080, h: 30 / 1080, text: 'VERIFIED INSIGHTS', font: 'Space Mono', bold: true, px1080: 13, color: 'FAF9F6', align: 'right' });
      const title = pickB(cfg.title, 'Nadia\nAurelia.');
      if (title) {
        const lines = title.includes('\n') ? title.split('\n').slice(0, 2) : [title];
        lines.forEach((ln, idx) => {
          out.push({ x: 68 / 1080, y: (164 + idx * 96) / 1080, w: 468 / 1080, h: 104 / 1080, text: ln, font: 'Playfair Display', italic: idx === 1, px1080: 96, color: idx === 1 ? 'D4B886' : 'FAF9F6', align: 'left' });
        });
      }
      const subLine = pickB(cfg.sub, 'LIFESTYLE · BEAUTY · TECH AFFILIATE');
      if (subLine) out.push({ x: 68 / 1080, y: 394 / 1080, w: 468 / 1080, h: 30 / 1080, text: subLine.toUpperCase().slice(0, 46), font: 'Space Mono', bold: true, px1080: 13, color: 'B8B5AE', align: 'left' });
      [['MONTHLY REACH', '185K+'], ['ENGAGEMENT RATE', '6.8%'], ['AVG REELS VIEWS', '92K']].forEach(([k, v], idx) => {
        const my = 520 + idx * 66;
        out.push({ x: 68 / 1080, y: my / 1080, w: 280 / 1080, h: 24 / 1080, text: k, font: 'Space Mono', bold: true, px1080: 12, color: 'A1A1AA', align: 'left' });
        out.push({ x: 350 / 1080, y: my / 1080, w: 138 / 1080, h: 24 / 1080, text: v, font: 'Space Mono', bold: true, px1080: 12, color: 'D4B886', align: 'right' });
      });
      out.push({ kind: 'rect', x: 584 / 1080, y: 650 / 1080, w: 428 / 1080, h: 224 / 1080, fill: '', alpha: 1, stroke: 'D4B886', strokeW: 1.4 });
      out.push({ x: 612 / 1080, y: 674 / 1080, w: 372 / 1080, h: 26 / 1080, text: 'BRAND COLLABORATION PACKAGES', font: 'Space Mono', bold: true, px1080: 12, color: 'D4B886', align: 'left' });
      [['01 / IG REELS + STORY', 'RP 1.5 JT'], ['02 / TIKTOK VIDEO DEDICATED', 'RP 2.0 JT'], ['03 / FULL BUNDLE CAMPAIGN', 'RP 3.2 JT']].forEach(([k, v], idx) => {
        const ry = 718 + idx * 46;
        out.push({ x: 612 / 1080, y: ry / 1080, w: 268 / 1080, h: 28 / 1080, text: k, font: 'Space Mono', px1080: 13, color: 'FAF9F6', align: 'left' });
        out.push({ x: 874 / 1080, y: ry / 1080, w: 110 / 1080, h: 28 / 1080, text: v, font: 'Space Mono', bold: true, px1080: 13, color: 'D4B886', align: 'right' });
      });
      return out;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
