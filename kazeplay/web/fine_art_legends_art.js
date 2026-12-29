// KAZEPLAY 12-Legends Original Print-Craft Art Engine (`web/fine_art_legends_art.js`)
// Original KAZEPLAY synthesis inspired by the principles of:
//   Global Masters: Paul Rand, Saul Bass, Massimo Vignelli, Paula Scher, Milton Glaser, Stefan Sagmeister, Dieter Rams
//   Indonesian Masters: Herry Dim, Eric Wijaya (Thinking*Room), Sciencewerk, Nusae/TableSix, Monez (Bali)
// STRICT ANTI-AI DISCIPLINE:
//   - ZERO rounded SaaS bento cards (no roundRect cards!)
//   - ZERO dot-grids, ZERO neon glow blobs, ZERO fake UI chrome, ZERO cookie-cutter frames
//   - 100% pure Pantone flat screenprint inks, authentic archival paper grain, bespoke unrepeated geometry per SKU!
(function (root) {
  const FA = root.KazeFineArt;
  const HELV = '"Inter", "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif';
  const GROT = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';
  const ANTON = '"Anton", "Syne", sans-serif';
  const SERIF = '"Instrument Serif", Georgia, serif';
  const MONO = '"JetBrains Mono", monospace';

  function accOf(cfg, defHex) {
    return (cfg && cfg.accentTouched && cfg.accent) ? cfg.accent : defHex;
  }

  function addPaperGrain(ctx, W, H, strength) {
    try {
      const img = ctx.getImageData(0, 0, W, H);
      const d = img.data;
      let seed = 4219;
      const amp = (strength || 14) / 128;
      for (let i = 0; i < d.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = ((seed >>> 24) - 128) * amp;
        d[i] = Math.max(0, Math.min(255, d[i] + n));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
      }
      ctx.putImageData(img, 0, 0);
    } catch (_) {
      // Fallback lightweight fiber stipple if canvas is tainted
      ctx.save(); ctx.globalAlpha = 0.03; ctx.fillStyle = '#000';
      for (let y = 0; y < H; y += 5) for (let x = (y % 10); x < W; x += 11) ctx.fillRect(x, y, 1, 1);
      ctx.restore();
    }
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

  function drawCutText(ctx, word, x0, y0, size, col, tilts, dys) {
    ctx.font = `400 ${size}px ${ANTON}`;
    ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let x = x0;
    const tArr = tilts || [-0.055, 0.04, -0.035, 0.06, -0.045, 0.035, -0.05, 0.045];
    const dArr = dys || [0, -8, 5, -5, 7, -6, 4, -4];
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const cw = ctx.measureText(ch).width;
      ctx.save();
      ctx.translate(x + cw / 2, y0 + dArr[i % dArr.length]);
      ctx.rotate(tArr[i % tArr.length]);
      ctx.fillText(ch, -cw / 2, 0);
      ctx.restore();
      x += cw + (ch === ' ' ? 16 : 6);
    }
  }

  function drawFooterLine(ctx, W, y, pad, leftTxt, rightTxt, ruleCol, inkL, inkR) {
    ctx.fillStyle = ruleCol; ctx.fillRect(pad, y, W - pad * 2, 2);
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillStyle = inkL; ctx.font = `700 15px ${HELV}`;
    ctx.fillText(String(leftTxt).toUpperCase().slice(0, 44), pad, y + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = inkR; ctx.font = `800 15px ${HELV}`;
    ctx.fillText(String(rightTxt).toUpperCase().slice(0, 38), W - pad, y + 20);
  }

  function drawLogo(ctx, logoImg, x, y, sz) {
    if (FA && FA.drawOptionalLogo) FA.drawOptionalLogo(ctx, logoImg, x, y, sz || 68);
  }

  // ==================== 33 ORIGINAL 12-LEGENDS GRAPHIC DESIGN COMPOSITIONS ====================
  const DRAWERS = {

    // 1. PACK_BRAND_KIT_UMKM — Original Paul Rand x Thinking*Room Modular Identity Wit
    // Shapes: 4 interlocking Pantone blocks + original Split-Prism K + Nested Seal + Compass Triangle (ZERO IBM/NeXT clone!)
    PACK_BRAND_KIT_UMKM(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#B84224');
      ctx.fillStyle = '#F4EFE6'; ctx.fillRect(0, 0, W, H);

      // 4 Asymmetric Architectural Ink Blocks (Obsidian, Terracotta Sienna, Mineral Slate-Blue, Warm Ochre)
      ctx.fillStyle = '#141413'; ctx.fillRect(72, 72, 436, 446);
      ctx.fillStyle = acc;       ctx.fillRect(534, 72, 474, 212);
      ctx.fillStyle = '#1B4965'; ctx.fillRect(534, 308, 224, 210);
      ctx.fillStyle = '#E3A82B'; ctx.fillRect(784, 308, 224, 210);

      // Block 1: Original KAZEPLAY Split-Prism Geometric Monogram (two offset architectural halves + glowing negative gap!)
      ctx.fillStyle = '#F4EFE6';
      ctx.fillRect(156, 146, 78, 298);
      ctx.beginPath(); ctx.moveTo(256, 295); ctx.lineTo(404, 146); ctx.lineTo(436, 146); ctx.lineTo(436, 214); ctx.lineTo(318, 295); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E3A82B';
      ctx.beginPath(); ctx.moveTo(256, 295); ctx.lineTo(318, 295); ctx.lineTo(436, 376); ctx.lineTo(436, 444); ctx.lineTo(404, 444); ctx.closePath(); ctx.fill();

      // Block 2 (Sienna): Playful Nested Identity Stamp — 3 concentric offset architectural frames (Logo -> Stationery -> Packaging)
      ctx.fillStyle = '#F4EFE6'; ctx.fillRect(580, 114, 124, 128);
      ctx.fillStyle = '#141413'; ctx.fillRect(674, 114, 124, 128);
      ctx.beginPath(); ctx.arc(888, 178, 62, 0, Math.PI * 2); ctx.fillStyle = '#F4EFE6'; ctx.fill();
      ctx.beginPath(); ctx.arc(904, 178, 24, 0, Math.PI * 2); ctx.fillStyle = '#141413'; ctx.fill();

      // Block 3 (Mineral Blue): Balanced Compass Quarter-Arc (direction & brand focus)
      ctx.fillStyle = '#F4EFE6';
      ctx.beginPath(); ctx.moveTo(576, 474); ctx.arc(576, 474, 134, -Math.PI / 2, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E3A82B';
      ctx.beginPath(); ctx.arc(684, 366, 24, 0, Math.PI * 2); ctx.fill();

      // Block 4 (Ochre): Interlocking Diagonal Split Square (brand duality: craft + commerce)
      ctx.fillStyle = '#141413';
      ctx.beginPath(); ctx.moveTo(824, 348); ctx.lineTo(968, 348); ctx.lineTo(824, 478); ctx.closePath(); ctx.fill();
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.arc(938, 446, 30, 0, Math.PI * 2); ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.fillStyle = '#141413'; ctx.fillRect(72, 558, W - 144, 6);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const title = String(cfg.title || 'Brand Kit UMKM.').replace(/\n/g, ' ');
      fitLine(ctx, title, 456, 78, 44, HELV, 800);
      ctx.fillStyle = '#141413'; ctx.fillText('Brand Kit', 72, 594); ctx.fillText('UMKM.', 72, 678);

      ctx.font = `700 22px ${HELV}`; ctx.fillStyle = '#141413';
      ['01  Monogram & Logo System', '02  Kartu Nama & Kop Surat', '03  Stiker Kemasan & Nota', '04  Panduan Warna CMYK'].forEach((t, i) => {
        ctx.fillText(t, 548, 608 + i * 48);
      });
      drawFooterLine(ctx, W, 926, 72, cfg.brand || 'KAZEPLAY IDENTITY ARCHIVE', 'PRINT · CANVA · CMYK', '#141413', '#4E4A42', acc);
      drawLogo(ctx, logoImg, W - 92, 92, 64);
      addPaperGrain(ctx, W, H, 14);
    },

    // 2. PACK_CV_ATS_PRO — Original Massimo Vignelli x Nusae Architectural Unigrid
    // Shapes: Heavy vertical architectural spine + Crimson precision ledger rule + Square archival index markers [01][02][03]
    PACK_CV_ATS_PRO(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#C42525');
      ctx.fillStyle = '#F6F4EE'; ctx.fillRect(0, 0, W, H);
      // Asymmetric Left Architectural Spine (pure Nusae x Vignelli structural anchor!)
      ctx.fillStyle = '#161922'; ctx.fillRect(0, 0, 296, H);
      ctx.fillStyle = acc; ctx.fillRect(296, 0, 10, H);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      // Spine content (strict vertical alignment)
      ctx.fillStyle = '#F6F4EE'; ctx.font = `800 50px ${HELV}`;
      ctx.fillText('CV', 52, 68); ctx.fillText('ATS.', 52, 122);
      ctx.fillStyle = acc; ctx.fillRect(52, 198, 72, 4);
      ctx.fillStyle = '#B8B4AA'; ctx.font = `600 16px ${HELV}`;
      ['TRUE-TEXT PDF', '100% PARSABLE', 'ID & ENGLISH', 'COVER LETTER', 'A4 PRINT GRID'].forEach((t, i) => {
        ctx.fillText(t, 52, 232 + i * 36);
      });
      // Bottom spine monogram stamp
      ctx.fillStyle = '#F6F4EE'; ctx.fillRect(52, 906, 192, 2);
      ctx.font = `700 14px ${MONO}`; ctx.fillStyle = '#D4B886'; ctx.fillText('UNIGRID SYSTEM', 52, 926);
      ctx.fillStyle = '#9CA3AF'; ctx.font = `500 13px ${HELV}`; ctx.fillText('HRD & BUMN READY', 52, 950);

      // Right Clean Architectural Resume Layout
      const rx = 356, rw = W - 418;
      const cand = String((cfg && cfg.title && !cfg.title.includes('Executive')) ? cfg.title : 'Rizky Pratama').replace(/\n/g, ' ');
      fitLine(ctx, cand, rw, 62, 36, HELV, 800);
      ctx.fillStyle = '#161922'; ctx.fillText(cand, rx, 66);
      ctx.fillStyle = '#57534E'; ctx.font = `500 20px ${HELV}`;
      ctx.fillText('Senior Product & Brand Architect  ·  Jakarta', rx, 144);
      ctx.fillStyle = '#161922'; ctx.fillRect(rx, 194, rw, 4);

      const drawSec = (y, num, heading, lines) => {
        ctx.fillStyle = '#161922'; ctx.fillRect(rx, y, 42, 32);
        ctx.fillStyle = '#F6F4EE'; ctx.font = `700 15px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText(num, rx + 21, y + 8);
        ctx.textAlign = 'left'; ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`; ctx.fillText(heading, rx + 58, y + 6);
        ctx.fillStyle = '#161922';
        lines.forEach(([bold, sub], i) => {
          const ly = y + 50 + i * 74;
          ctx.font = `700 21px ${HELV}`; ctx.fillStyle = '#161922'; ctx.fillText(bold, rx, ly);
          ctx.font = `400 17px ${HELV}`; ctx.fillStyle = '#4A4741'; ctx.fillText(sub, rx, ly + 30);
        });
      };

      drawSec(230, '01', 'EXPERIENCE', [
        ['Lead Design Systems — Nusantara Digital (2024–Now)', 'Menaikkan konversi checkout +38% YoY di 1,2 juta pengguna aktif.'],
        ['UI/UX Designer — FinPay Indonesia (2022–2024)', 'Merancang sistem QR merchant untuk 85.000+ pelaku UMKM nasional.'],
      ]);
      ctx.fillStyle = '#CFCBC2'; ctx.fillRect(rx, 456, rw, 1.5);
      drawSec(486, '02', 'EDUCATION & HONORS', [
        ['S1 Ilmu Komputer — Universitas Indonesia', 'Cum Laude (IPK 3.87 / 4.00) · Fokus Interaksi Manusia & Komputer.'],
      ]);
      ctx.fillStyle = '#CFCBC2'; ctx.fillRect(rx, 636, rw, 1.5);
      drawSec(666, '03', 'CORE DISCIPLINES', [
        ['Design Systems · Product Strategy · SQL · Figma', 'Bebas grafik jebakan ATS — 100% teks terbaca oleh mesin HRD.'],
      ]);

      ctx.fillStyle = '#161922'; ctx.fillRect(rx, 906, rw, 2);
      ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      ctx.fillStyle = '#161922'; ctx.font = `700 15px ${HELV}`; ctx.fillText('EXECUTIVE CV ATS + SURAT LAMARAN', rx, 926);
      ctx.textAlign = 'right'; ctx.fillStyle = acc; ctx.font = `800 15px ${HELV}`; ctx.fillText('EDIT BROWSER & CANVA', W - 62, 926);
      drawLogo(ctx, logoImg, W - 76, 68, 56);
      addPaperGrain(ctx, W, H, 13);
    },

    // 3. PACK_PROPOSAL_SPONSOR — Original Massimo Vignelli x TableSix Sculptural Monograph
    // Shapes: Bold Charcoal Upper Monolith + 3 Architectural Rising Monolith Columns (Reach / Trust / ROI) on Bone Stock!
    PACK_PROPOSAL_SPONSOR(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#1D4ED8');
      ctx.fillStyle = '#F4F1EA'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#121419'; ctx.fillRect(0, 0, W, 486);

      // 3 Sculptural Architectural Monolith Columns rising from baseline y=910 (symbolizing Reach, Engagement, Sponsor ROI!)
      const cols = [
        [72, 272, 210, '#121419', '01  AUDIENS', '120K+'],
        [374, 272, 316, acc,      '02  EXPOSURE', '3.4×'],
        [676, 332, 384, '#D97706', '03  SPONSOR ROI', '+284%'],
      ];
      cols.forEach(([x, w, h, c, lbl, val]) => {
        ctx.fillStyle = c; ctx.fillRect(x, 910 - h, w, h);
        if (opts && opts.artOnly) return;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(244,241,234,0.75)'; ctx.font = `700 14px ${MONO}`; ctx.fillText(lbl, x + 26, 910 - h + 26);
        ctx.fillStyle = '#FAF8F3'; ctx.font = `800 58px ${HELV}`; ctx.fillText(val, x + 26, 910 - h + 58);
      });

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#D97706'; ctx.font = `700 16px ${MONO}`;
      ctx.fillText('EXECUTIVE SPONSORSHIP & PITCH DECK  ·  16:9 WIDESCREEN', 72, 64);
      ctx.fillStyle = '#F4F1EA'; ctx.font = `800 84px ${HELV}`;
      ctx.fillText('Proposal', 72, 118); ctx.fillText('Sponsor.', 72, 206);
      ctx.fillStyle = '#B0AEA6'; ctx.font = `400 24px ${HELV}`;
      ctx.fillText('Struktur presentasi investor, event & penawaran B2B', 72, 326);
      ctx.fillText('— lengkap RAB, skema paket & proyeksi dampak.', 72, 362);

      // Right architectural Swiss index in dark top zone
      ctx.fillStyle = 'rgba(244,241,234,0.22)'; ctx.fillRect(720, 126, 288, 2);
      ctx.fillStyle = '#F4F1EA'; ctx.font = `700 17px ${HELV}`;
      ['8 Slide Master 16:9', 'Skema Silver · Gold · Platinum', 'Tabel RAB & Timeline', 'PowerPoint & Canva Editable'].forEach((t, i) => {
        ctx.fillText(t, 720, 148 + i * 40);
      });

      drawFooterLine(ctx, W, 944, 72, cfg.brand || 'KAZEPLAY EDITORIAL DECK', 'PPTX 16:9 · PDF · CANVA', '#121419', '#121419', acc);
      drawLogo(ctx, logoImg, W - 84, 58, 60);
      addPaperGrain(ctx, W, H, 14);
    },

    // 4. PACK_SHOPEE_TIKTOK_FRAME — Original Paula Scher x Sciencewerk Kinetic Commerce Architecture
    // Shapes: Bold stepped diagonal Persimmon / Saffron / Chalk planes + giant interlocking commercial typography!
    PACK_SHOPEE_TIKTOK_FRAME(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#DF3C1F');
      ctx.fillStyle = '#F2BD1F'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#111111';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 340); ctx.lineTo(0, 444); ctx.closePath(); ctx.fill();
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(0, 444); ctx.lineTo(W, 340); ctx.lineTo(W, 710); ctx.lineTo(0, 818); ctx.closePath(); ctx.fill();

      // Architectural stepped product window on top-right (clean clearance above 50%OFF!)
      ctx.save();
      ctx.fillStyle = '#F7F4EC';
      ctx.fillRect(712, 54, 298, 280);
      if (bgImg && bgImg.naturalWidth && cfg && cfg.hasCustomProductPhoto) {
        FA.drawCoverPhoto(ctx, bgImg, 722, 64, 278, 260);
      } else {
        ctx.fillStyle = '#111111'; ctx.fillRect(748, 250, 226, 46);
        ctx.fillStyle = acc; ctx.fillRect(784, 190, 154, 60);
        ctx.beginPath(); ctx.arc(861, 138, 48, 0, Math.PI * 2); ctx.fillStyle = '#111111'; ctx.fill();
        ctx.beginPath(); ctx.arc(861, 138, 19, 0, Math.PI * 2); ctx.fillStyle = '#F2BD1F'; ctx.fill();
      }
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.save();
      ctx.translate(48, 34); ctx.rotate(-0.095);
      ctx.fillStyle = '#F2BD1F'; ctx.font = `400 206px ${ANTON}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('FLASH', 0, 26);
      ctx.fillStyle = '#F7F4EC'; ctx.font = `400 218px ${ANTON}`;
      ctx.fillText('50%OFF', 10, 356);
      ctx.restore();

      ctx.save();
      ctx.translate(996, 428); ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#111111'; ctx.font = `400 42px ${ANTON}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('GRATIS ONGKIR  ·  ORI  ·  COD', 0, 0);
      ctx.restore();

      ctx.save();
      ctx.translate(58, 796); ctx.rotate(-0.042);
      ctx.fillStyle = '#111111'; ctx.font = `400 120px ${ANTON}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('SHOPEE & TIKTOK', 0, 0);
      ctx.restore();

      ctx.fillStyle = '#111111'; ctx.fillRect(0, 966, W, 114);
      ctx.fillStyle = '#F2BD1F'; ctx.font = `800 22px ${HELV}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('COMMERCE FRAME — TYPE AS ARCHITECTURE', 58, 1023);
      ctx.textAlign = 'right'; ctx.fillStyle = '#F7F4EC'; ctx.font = `700 20px ${HELV}`;
      ctx.fillText('1:1 · VOUCHER · CANVA', W - 58, 1023);
      addPaperGrain(ctx, W, H, 16);
    },

    // 5. PACK_PENSI_PEMUDA — Original Saul Bass x Sciencewerk Hand-Cut Acoustic Monoliths
    // Shapes: Raw hand-cut jagged amplifier blocks + bold tilted acoustic sound-cone & 4 jagged wave ribs (ZERO Vertigo copy!)
    PACK_PENSI_PEMUDA(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#CC331E');
      ctx.fillStyle = acc; ctx.fillRect(0, 0, W, H);

      // Hand-cut jagged matte black stage block (left)
      ctx.fillStyle = '#131211';
      ctx.beginPath(); ctx.moveTo(64, 72); ctx.lineTo(548, 56); ctx.lineTo(516, 424); ctx.lineTo(84, 444); ctx.closePath(); ctx.fill();

      // Hand-cut bone paper cutout (right) containing original jagged acoustic wave bars!
      ctx.fillStyle = '#F3ECE0';
      ctx.beginPath(); ctx.moveTo(576, 98); ctx.lineTo(1014, 78); ctx.lineTo(988, 588); ctx.lineTo(552, 562); ctx.closePath(); ctx.fill();

      // Inside right cutout: Bold hand-cut geometric acoustic horn & 4 staggered soundwave bars
      ctx.fillStyle = '#131211';
      ctx.beginPath(); ctx.moveTo(616, 304); ctx.lineTo(758, 198); ctx.lineTo(768, 462); ctx.lineTo(614, 376); ctx.closePath(); ctx.fill();
      [[796, 224, 24, 212], [842, 184, 24, 294], [888, 242, 24, 178], [934, 278, 22, 108]].forEach(([x, y, w, h], i) => {
        ctx.fillStyle = i === 1 ? acc : '#131211';
        ctx.fillRect(x, y, w, h);
      });

      // Vivid Cadmium cut-paper ticket banner tilted across left dark block
      ctx.fillStyle = '#F0B418';
      ctx.beginPath(); ctx.moveTo(116, 152); ctx.lineTo(486, 186); ctx.lineTo(462, 344); ctx.lineTo(96, 308); ctx.closePath(); ctx.fill();

      // Lower-left black cut-paper shadow slab
      ctx.fillStyle = '#131211';
      ctx.beginPath(); ctx.moveTo(86, 476); ctx.lineTo(514, 456); ctx.lineTo(494, 622); ctx.lineTo(104, 648); ctx.closePath(); ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#131211'; ctx.font = `800 22px ${HELV}`;
      ctx.fillText('YOUTH MUSIC & ART', 142, 204); ctx.fillText('FESTIVAL 2027', 142, 234);
      ctx.fillStyle = acc; ctx.font = `800 18px ${HELV}`; ctx.fillText('PRESALE RP 35K · OPEN GATE', 142, 274);

      ctx.fillStyle = '#F3ECE0'; ctx.font = `700 20px ${HELV}`;
      ctx.fillText('GUEST STAR · STAGE PASS · TICKET', 124, 526);

      drawCutText(ctx, 'PENSI', 96, 668, 176, '#131211');
      drawCutText(ctx, 'AKBAR 27', 96, 838, 142, '#F3ECE0');
      ctx.textAlign = 'right'; ctx.fillStyle = '#131211'; ctx.font = `800 19px ${HELV}`;
      ctx.fillText('LINEUP · TICKET · SPONSOR PPTX', W - 68, 1006);
      addPaperGrain(ctx, W, H, 19);
    },

    // 6. PACK_BUDGET_PLANNER — Original Dieter Rams x Nusae Functional Linear Balance Instrument
    // Shapes: Honest engraved 3-track linear proportional scale bar (50/30/20) + 30-square rhythm matrix (ZERO Braun dial clone!)
    PACK_BUDGET_PLANNER(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#D9480F');
      ctx.fillStyle = '#EBE7DF'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#C2BDB2'; ctx.lineWidth = 2; ctx.strokeRect(56, 56, W - 112, H - 112);

      // Top engraved structural bar + single signal square
      ctx.fillStyle = acc; ctx.fillRect(W - 122, 92, 24, 24);
      ctx.fillStyle = '#C2BDB2'; ctx.fillRect(96, 144, W - 192, 1.5);

      // Original Linear Architectural Balance Scale (50% Charcoal | 30% Warm Stone | 20% Signal Vermilion) with honest ruler ticks!
      const bx = 96, by = 326, bw = W - 192, bh = 88;
      ctx.fillStyle = '#191918'; ctx.fillRect(bx, by, bw * 0.50, bh);
      ctx.fillStyle = '#7A766E'; ctx.fillRect(bx + bw * 0.50 + 4, by, bw * 0.30 - 4, bh);
      ctx.fillStyle = acc;       ctx.fillRect(bx + bw * 0.80 + 4, by, bw * 0.20 - 4, bh);

      // Engraved ruler ticks beneath proportional scale
      for (let i = 0; i <= 20; i++) {
        const tx = bx + (bw / 20) * i;
        const maj = i % 5 === 0;
        ctx.fillStyle = maj ? '#191918' : '#8C8880';
        ctx.fillRect(tx, by + bh + 10, maj ? 2.5 : 1.2, maj ? 22 : 12);
      }

      // 30-Day Square Tactile Ledger Matrix (original square blocks, 1 active vermilion milestone!)
      for (let i = 0; i < 30; i++) {
        const col = i % 15, row = Math.floor(i / 15);
        const sx = 96 + col * 60, sy = 674 + row * 50;
        ctx.fillStyle = i < 22 ? '#191918' : (i === 22 ? acc : '#D6D2C9');
        ctx.fillRect(sx, sy, 40, 34);
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#191918'; ctx.font = `700 20px ${HELV}`; ctx.fillText('kazeplay  /  financial ledger', 96, 94);
      ctx.font = `800 68px ${HELV}`; ctx.fillText('50 · 30 · 20', 96, 184);
      ctx.fillStyle = '#57534E'; ctx.font = `500 21px ${HELV}`; ctx.fillText('Proportional Cashflow Architecture & Habit Ledger', 96, 266);

      // Exact aligned numeric column readouts below ruler
      [['50%  KEBUTUHAN', 'Rp 4.250.000', 96, '#191918'], ['30%  GAYA HIDUP', 'Rp 2.550.000', 540, '#57534E'], ['20%  TABUNGAN', 'Rp 1.700.000', 806, acc]].forEach(([k, v, x, c]) => {
        ctx.fillStyle = c; ctx.font = `800 15px ${HELV}`; ctx.fillText(k, x, 470);
        ctx.fillStyle = '#191918'; ctx.font = `700 28px ${HELV}`; ctx.fillText(v, x, 498);
      });

      ctx.fillStyle = '#C2BDB2'; ctx.fillRect(96, 586, W - 192, 1.5);
      ctx.fillStyle = '#191918'; ctx.font = `700 15px ${HELV}`; ctx.fillText('30-DAY CONSISTENCY LEDGER', 96, 616);

      ctx.fillStyle = '#191918'; ctx.fillRect(96, 816, W - 192, 3);
      ctx.fillStyle = '#191918'; ctx.font = `800 56px ${HELV}`; ctx.fillText('Budget Planner.', 96, 846);
      ctx.fillStyle = '#57534E'; ctx.font = `500 20px ${HELV}`; ctx.fillText('Kejelasan finansial tanpa hiasan berlebih — Printable A4 & Excel CSV', 96, 922);
      ctx.textAlign = 'right'; ctx.fillStyle = acc; ctx.font = `800 18px ${HELV}`; ctx.fillText('PDF A4 · CSV FORMULA', W - 96, 868);
      addPaperGrain(ctx, W, H, 13);
    },

    // 7. PACK_NYEPI_GALUNGAN — Original Herry Dim x Monez Bali x Thinking*Room Nusantara Printmaking
    PACK_NYEPI_GALUNGAN(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#C8553D');
      ctx.fillStyle = '#14213D'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(96, 880); ctx.lineTo(96, 440); ctx.arc(540, 440, 444, Math.PI, 0, false); ctx.lineTo(984, 880); ctx.closePath(); ctx.fill();

      const cx = 540, cy = 430;
      for (let i = 0; i < 16; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * Math.PI * 2) / 16);
        ctx.fillStyle = i % 2 === 0 ? '#EAB308' : '#F4E8D1';
        ctx.beginPath(); ctx.moveTo(0, -142); ctx.quadraticCurveTo(28, -225, 0, i % 2 === 0 ? -340 : -278); ctx.quadraticCurveTo(-28, -225, 0, -142); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#14213D';
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(cx + dir * 24, 880); ctx.lineTo(cx + dir * 24, 496); ctx.lineTo(cx + dir * 118, 496); ctx.lineTo(cx + dir * 118, 542);
        ctx.lineTo(cx + dir * 176, 542); ctx.lineTo(cx + dir * 176, 594); ctx.lineTo(cx + dir * 238, 594); ctx.lineTo(cx + dir * 238, 656);
        ctx.lineTo(cx + dir * 306, 656); ctx.lineTo(cx + dir * 306, 732); ctx.lineTo(cx + dir * 368, 732); ctx.lineTo(cx + dir * 368, 880);
        ctx.closePath(); ctx.fill();
      });
      ctx.beginPath(); ctx.arc(cx, cy, 122, 0, Math.PI * 2); ctx.fillStyle = '#14213D'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.strokeStyle = '#EAB308'; ctx.lineWidth = 3; ctx.stroke();
      for (let i = 0; i < 5; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * Math.PI * 2) / 5 - Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(38, -24, 44, -78, 0, -90); ctx.bezierCurveTo(-44, -78, -38, -24, 0, 0); ctx.fillStyle = '#FAF3E3'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(18, -14, 18, -42, 0, -48); ctx.bezierCurveTo(-18, -42, -18, -14, 0, 0); ctx.fillStyle = '#EAB308'; ctx.fill();
        ctx.restore();
      }
      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#EAB308'; ctx.font = `700 18px ${GROT}`; ctx.fillText('RAHAJENG RAHINA NYEPI 1949 SAKA  ·  GALUNGAN', W / 2, 46);
      ctx.fillStyle = '#F4E8D1'; ctx.fillRect(96, 880, W - 192, 136);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#14213D'; ctx.font = `italic 400 58px ${SERIF}`;
      ctx.fillText('Harmoni Dalam Hening.', 128, 948);
      ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`;
      ctx.fillText('NUSANTARA PRINT', W - 128, 922);
      ctx.fillStyle = '#14213D'; ctx.font = `600 15px ${HELV}`; ctx.fillText('FEED · STORY · A4', W - 128, 952);
      addPaperGrain(ctx, W, H, 17);
    },

    // 8. PACK_RAMADHAN_2027 — Original Thinking*Room x Herry Dim Nested Mihrab & Oblique Light Beam
    PACK_RAMADHAN_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#D69F4C');
      ctx.fillStyle = '#0D2B22'; ctx.fillRect(0, 0, W, H);
      // 3 Nested Stepped Architectural Mihrab Portals (depth of spiritual reflection)
      [[156, 128, 768, 680, '#143D30'], [238, 206, 604, 602, '#1C4E3E'], [324, 286, 432, 522, '#F4EFE4']].forEach(([x, y, w, h, c]) => {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
      });
      // Oblique Diagonal Golden Morning Light Beam slicing cleanly inside inner ivory arch!
      ctx.save();
      ctx.beginPath(); ctx.moveTo(324, 808); ctx.lineTo(324, 502); ctx.arc(540, 502, 216, Math.PI, 0); ctx.lineTo(756, 808); ctx.closePath(); ctx.clip();
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(324, 410); ctx.lineTo(756, 560); ctx.lineTo(756, 808); ctx.lineTo(324, 808); ctx.closePath(); ctx.fill();
      // Minimal architectural crescent & hanging plumb line
      ctx.fillStyle = '#0D2B22'; ctx.fillRect(538, 286, 4, 152);
      ctx.beginPath(); ctx.arc(540, 488, 66, 0, Math.PI * 2); ctx.fillStyle = '#0D2B22'; ctx.fill();
      ctx.beginPath(); ctx.arc(568, 474, 56, 0, Math.PI * 2); ctx.fillStyle = '#F4EFE4'; ctx.fill();
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${GROT}`; ctx.fillText('RAMADHAN KAREEM  ·  1448 HIJRIAH', W / 2, 56);
      ctx.fillStyle = '#F4EFE4'; ctx.font = `italic 400 88px ${SERIF}`; ctx.fillText('Marhaban Ya Ramadhan.', W / 2, 834);
      ctx.fillStyle = acc; ctx.font = `700 17px ${HELV}`; ctx.fillText('HAMPERS CATALOG  ·  IMSAKIYAH A4  ·  BUKBER  ·  CANVA PPTX', W / 2, 954);
      addPaperGrain(ctx, W, H, 16);
    },

    // 9. PACK_LEBARAN_2027 — Original Nusae x Paul Rand Woven Ketupat Constructivism
    PACK_LEBARAN_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#0E4D3B');
      ctx.fillStyle = '#F5F0E5'; ctx.fillRect(0, 0, W, H);
      // Giant Abstracted Woven Janur Ketupat Diamond Lattice (pure interlocking geometric bands!)
      ctx.save(); ctx.translate(540, 404); ctx.rotate(Math.PI / 4);
      const sz = 410;
      ctx.fillStyle = acc; ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
      // Interlocking woven strips (3x3 positive/negative weaving rhythm!)
      const cell = sz / 3;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const x = -sz / 2 + c * cell + 8, y = -sz / 2 + r * cell + 8, s = cell - 16;
          if ((r + c) % 2 === 0) { ctx.fillStyle = '#C9933B'; ctx.fillRect(x, y, s, s); }
          else { ctx.fillStyle = '#7EA68C'; ctx.fillRect(x, y, s, s); }
          if (r === 1 && c === 1) { ctx.fillStyle = '#F5F0E5'; ctx.fillRect(x + 18, y + 18, s - 36, s - 36); }
        }
      }
      ctx.restore();
      // Crisp symmetric woven tail ribbons at bottom vertex
      ctx.fillStyle = acc; ctx.fillRect(516, 672, 18, 86); ctx.fillStyle = '#C9933B'; ctx.fillRect(546, 672, 18, 86);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`; ctx.fillText('SYAWAL 1448H  ·  TAQABBALALLAHU MINNA WA MINKUM', W / 2, 54);
      ctx.fillStyle = '#122920'; ctx.font = `italic 400 94px ${SERIF}`; ctx.fillText('Eid Mubarak 1448H.', W / 2, 774);
      drawFooterLine(ctx, W, 932, 72, 'KARTU UCAPAN · PARCEL KUE KERING · HANGTAG', 'EDITABLE · CANVA PPTX', '#122920', '#4A5550', '#C9933B');
      addPaperGrain(ctx, W, H, 15);
    },

    // 10. PACK_IMLEK_2027 — Original Saul Bass x Herry Dim Imperial Moon-Gate & Lantern Ribs
    PACK_IMLEK_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#EAB748');
      ctx.fillStyle = '#8F1616'; ctx.fillRect(0, 0, W, H);
      // Giant Rice-Paper Moon Gate Circle asymmetrically positioned
      ctx.beginPath(); ctx.arc(540, 424, 326, 0, Math.PI * 2); ctx.fillStyle = '#F6EFE2'; ctx.fill();
      // Bold Geometric Imperial Lantern Ribbed Silhouette centered inside moon gate
      ctx.fillStyle = '#141010'; ctx.fillRect(536, 98, 8, 92);
      ctx.fillStyle = acc; ctx.fillRect(458, 190, 164, 24); ctx.fillRect(458, 566, 164, 24);
      // Layered ellipses forming sculptural lantern ribs
      ctx.beginPath(); ctx.ellipse(540, 390, 208, 176, 0, 0, Math.PI * 2); ctx.fillStyle = '#8F1616'; ctx.fill();
      ctx.strokeStyle = acc; ctx.lineWidth = 5;
      [148, 86].forEach((rx) => { ctx.beginPath(); ctx.ellipse(540, 390, rx, 174, 0, 0, Math.PI * 2); ctx.stroke(); });
      ctx.fillStyle = acc; ctx.fillRect(537, 214, 6, 352);
      // Hanging golden tassel lines
      [-28, 0, 28].forEach((dx) => { ctx.fillStyle = acc; ctx.fillRect(537 + dx, 590, 6, 98); });
      // Stylized geometric red seal stamp (Hanko)
      ctx.fillStyle = '#141010'; ctx.fillRect(884, 72, 118, 118);
      ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.strokeRect(896, 84, 94, 94);
      ctx.fillStyle = acc; ctx.font = `800 34px ${HELV}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('25', 943, 116); ctx.fillText('78', 943, 152);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 18px ${HELV}`; ctx.fillText('GONG XI FA CAI  ·  IMPERIAL LUNAR 2578', 72, 72);
      ctx.fillStyle = '#F6EFE2'; ctx.font = `italic 400 104px ${SERIF}`; ctx.textAlign = 'center'; ctx.fillText('Hongbao Edition.', W / 2, 774);
      drawFooterLine(ctx, W, 932, 72, 'HAMPERS KUE KERANJANG · ANGPAO · RESTORAN', 'GOLD FOIL · CANVA PPTX', acc, '#F6EFE2', acc);
      addPaperGrain(ctx, W, H, 17);
    },

    // 11. PACK_NEWYEAR_2027 — Original Stefan Sagmeister x Massimo Vignelli Horizon Split Numerals
    PACK_NEWYEAR_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#DFB96B');
      ctx.fillStyle = '#0E0F12'; ctx.fillRect(0, 0, W, H);
      // Giant Monumental Architectural Numerals "20" (upper) & "27" (lower) split by a sharp champagne midnight horizon line!
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F6F3EC'; ctx.font = `400 390px ${ANTON}`; ctx.fillText('20', 310, 344);
      ctx.fillStyle = acc;       ctx.font = `400 390px ${ANTON}`; ctx.fillText('27', 762, 502);
      // Sharp conceptual midnight threshold band slicing cleanly across both halves!
      ctx.fillStyle = '#0E0F12'; ctx.fillRect(0, 412, W, 44);
      ctx.fillStyle = acc; ctx.fillRect(72, 432, W - 144, 4);
      // Minimal architectural sunburst dot on exact midnight horizon
      ctx.beginPath(); ctx.arc(540, 434, 14, 0, Math.PI * 2); ctx.fillStyle = '#F6F3EC'; ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('01 · 01 · 2027  —  MIDNIGHT THRESHOLD EDITION', 72, 62);
      ctx.fillStyle = '#F6F3EC'; ctx.font = `italic 400 84px ${SERIF}`; ctx.fillText('Selamat Tahun Baru 2027.', 72, 742);
      ctx.fillStyle = '#A8A59E'; ctx.font = `400 22px ${HELV}`;
      ctx.fillText('Kampanye editorial tahun baru untuk hotel, restoran & brand korporat.', 72, 852);
      drawFooterLine(ctx, W, 932, 72, cfg.brand || 'KAZEPLAY ARCHIVE', 'FEED · STORY · POSTER A4 · PPTX', 'rgba(246,243,236,0.22)', '#F6F3EC', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 12. PACK_NATAL_YEAREND — Original Paul Rand x Dieter Rams Nordic Cut-Paper Pine Monolith
    PACK_NATAL_YEAREND(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#D9A74A');
      ctx.fillStyle = '#0D261E'; ctx.fillRect(0, 0, W, H);
      // Sculptural Stacked Geometric Cut-Paper Pine Monolith (3 offset minimalist evergreen triangles + warm cream contrast)
      const tiers = [
        [540, 174, 176, 174, '#F5EFE4'],
        [540, 314, 266, 200, '#1B4D3E'],
        [540, 474, 356, 234, '#D9A74A'],
      ];
      tiers.forEach(([cx, topY, hw, h, c]) => {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(cx, topY); ctx.lineTo(cx + hw, topY + h); ctx.lineTo(cx - hw, topY + h); ctx.closePath(); ctx.fill();
      });
      // Crimson berry ornaments (3 purposeful geometric dots) + crisp 8-point cut-paper star crown
      ctx.fillStyle = '#B82924';
      [[540, 294, 18], [472, 464, 20], [612, 628, 22]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = '#F5EFE4';
      ctx.save(); ctx.translate(540, 134);
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -34, 6, 68); }
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('25 · 12 · 2027  —  SOLSTICE EDITION', 72, 58);
      ctx.fillStyle = '#F5EFE4'; ctx.font = `italic 400 84px ${SERIF}`; ctx.textAlign = 'center';
      ctx.fillText('Merry Christmas & Year-End.', W / 2, 744);
      ctx.fillStyle = '#B9C7C0'; ctx.font = `400 21px ${HELV}`;
      ctx.fillText('Ucapan resmi korporat, kartu hampers & kampanye akhir tahun.', W / 2, 852);
      drawFooterLine(ctx, W, 932, 72, 'KAZEPLAY SOLSTICE SERIES', 'HAMPERS · FEED · STORY · PPTX', 'rgba(245,239,228,0.22)', '#F5EFE4', acc);
      addPaperGrain(ctx, W, H, 16);
    },

    // 13. PACK_DEEPAVALI_DIWALI — Original Monez x Milton Glaser Luminous Diya Vessel & Marigold Rings
    PACK_DEEPAVALI_DIWALI(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#F29F05');
      ctx.fillStyle = '#1F0E24'; ctx.fillRect(0, 0, W, H);
      // Concentric Scalloped Marigold Radiance Rings around luminous flame
      const cx = 540, cy = 368;
      [[270, '#3D1942'], [208, '#7A2540'], [148, '#D93D1A']].forEach(([r, c]) => {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
      });
      // Layered Teardrop Flame (Victory of Light)
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(cx, cy - 166); ctx.bezierCurveTo(cx + 96, cy - 42, cx + 82, cy + 72, cx, cy + 88); ctx.bezierCurveTo(cx - 82, cy + 72, cx - 96, cy - 42, cx, cy - 166); ctx.fill();
      ctx.fillStyle = '#FAF1DF';
      ctx.beginPath(); ctx.moveTo(cx, cy - 92); ctx.bezierCurveTo(cx + 46, cy - 18, cx + 40, cy + 54, cx, cy + 68); ctx.bezierCurveTo(cx - 40, cy + 54, cx - 46, cy - 18, cx, cy - 92); ctx.fill();
      // Stylized Architectural Clay Diya Vessel (semi-circle boat + crisp horizontal rim)
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.arc(cx, cy + 92, 232, 0, Math.PI, false); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FAF1DF'; ctx.fillRect(cx - 246, cy + 82, 492, 16);
      ctx.fillStyle = '#1F0E24'; ctx.fillRect(cx - 120, cy + 178, 240, 12);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${GROT}`; ctx.fillText('SHUBH DEEPAVALI  ·  FESTIVAL OF LIGHTS', W / 2, 52);
      ctx.fillStyle = '#FAF1DF'; ctx.font = `italic 400 92px ${SERIF}`; ctx.fillText('Happy Deepavali.', W / 2, 744);
      ctx.fillStyle = '#D7C4DB'; ctx.font = `400 21px ${HELV}`; ctx.fillText('Kemenangan terang atas gelap — ucapan resmi & paket hampers.', W / 2, 852);
      drawFooterLine(ctx, W, 932, 72, 'FESTIVAL OF LIGHTS EDITION', 'FEED · STORY · HAMPERS · PPTX', 'rgba(250,241,223,0.22)', '#FAF1DF', acc);
      addPaperGrain(ctx, W, H, 17);
    },

    // 14. PACK_WAISAK_VESAK — Original Herry Dim x Thinking*Room Borobudur Stupa & Padma Lotus Basin
    PACK_WAISAK_VESAK(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#E8BC52');
      ctx.fillStyle = '#111D35'; ctx.fillRect(0, 0, W, H);
      // Full Waisak Moon Halo behind stupa
      ctx.beginPath(); ctx.arc(540, 356, 234, 0, Math.PI * 2); ctx.fillStyle = '#F3EDE0'; ctx.fill();
      // Architectural Stepped Borobudur Bell Stupa Silhouette (pure monumentality!)
      ctx.fillStyle = '#111D35';
      ctx.fillRect(528, 128, 24, 108); // Pinnacle Yasti
      ctx.fillRect(496, 224, 88, 28);  // Harmika
      ctx.beginPath(); ctx.moveTo(410, 488); ctx.bezierCurveTo(410, 290, 476, 250, 540, 250); ctx.bezierCurveTo(604, 250, 670, 290, 670, 488); ctx.closePath(); ctx.fill();
      // Diamond Borobudur Perforation Apertures glowing gold!
      ctx.fillStyle = acc;
      [[488, 350], [540, 350], [592, 350], [462, 412], [514, 412], [566, 412], [618, 412]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.moveTo(dx, dy - 16); ctx.lineTo(dx + 12, dy); ctx.lineTo(dx, dy + 16); ctx.lineTo(dx - 12, dy); ctx.closePath(); ctx.fill();
      });
      // Stepped Stone Terrace + Symmetric 7-Petal Geometric Padma Lotus Basin
      ctx.fillStyle = '#D6B88C'; ctx.fillRect(298, 488, 484, 26); ctx.fillRect(240, 514, 600, 28);
      for (let i = -3; i <= 3; i++) {
        ctx.save(); ctx.translate(540 + i * 74, 624); ctx.rotate(i * 0.14);
        ctx.fillStyle = i === 0 ? acc : (Math.abs(i) % 2 === 1 ? '#F3EDE0' : '#D6B88C');
        ctx.beginPath(); ctx.moveTo(0, -76); ctx.quadraticCurveTo(36, -12, 0, 56); ctx.quadraticCurveTo(-36, -12, 0, -76); ctx.fill();
        ctx.restore();
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${GROT}`; ctx.fillText('TRI SUCI WAISAK  ·  2571 BE  ·  BOROBUDUR', W / 2, 48);
      ctx.fillStyle = '#F3EDE0'; ctx.font = `italic 400 84px ${SERIF}`; ctx.fillText('Selamat Hari Raya Waisak.', W / 2, 736);
      ctx.fillStyle = '#BAC4D6'; ctx.font = `400 21px ${HELV}`; ctx.fillText('Sabbe Satta Bhavantu Sukhitatta — Semoga semua makhluk berbahagia.', W / 2, 844);
      drawFooterLine(ctx, W, 932, 72, 'BOROBUDUR ARCHIVE EDITION', 'UCAPAN · POSTER LAMPION · PPTX', 'rgba(243,237,224,0.22)', '#F3EDE0', acc);
      addPaperGrain(ctx, W, H, 16);
    },

    // 15. PACK_PASKAH_EASTER — Original Milton Glaser x Thinking*Room Rising Dawn & Botanical Lily
    PACK_PASKAH_EASTER(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#C96543');
      ctx.fillStyle = '#F7F3EA'; ctx.fillRect(0, 0, W, H);
      // Warm Rising Half-Sun Horizon (symbol of resurrection & new dawn!)
      ctx.fillStyle = '#E3B23C';
      ctx.beginPath(); ctx.arc(540, 558, 308, Math.PI, 0, false); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2E4A3B'; ctx.fillRect(72, 558, W - 144, 152);
      // Sculptural Single White Calla Lily Stem & Bloom silhouetted crisply inside the warm rising sun!
      ctx.strokeStyle = '#2E4A3B'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(540, 710); ctx.quadraticCurveTo(518, 510, 546, 408); ctx.stroke();
      ctx.fillStyle = '#F7F3EA';
      ctx.beginPath(); ctx.moveTo(546, 408); ctx.bezierCurveTo(648, 346, 632, 232, 540, 228); ctx.bezierCurveTo(458, 234, 444, 344, 546, 408); ctx.fill();
      ctx.strokeStyle = '#2E4A3B'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = acc; ctx.fillRect(540, 284, 11, 96); // Lily golden-terracotta spadix
      // Two graceful curved botanical leaves
      ctx.fillStyle = '#2E4A3B';
      ctx.beginPath(); ctx.moveTo(532, 558); ctx.quadraticCurveTo(412, 496, 376, 408); ctx.quadraticCurveTo(476, 434, 532, 558); ctx.fill();
      ctx.beginPath(); ctx.moveTo(536, 558); ctx.quadraticCurveTo(664, 504, 704, 422); ctx.quadraticCurveTo(604, 444, 536, 558); ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`; ctx.fillText('HAPPY EASTER  ·  SELAMAT HARI PASKAH 2027', W / 2, 52);
      ctx.fillStyle = '#F7F3EA'; ctx.font = `italic 400 72px ${SERIF}`; ctx.fillText('Pembaruan & Pengharapan.', W / 2, 594);
      ctx.fillStyle = '#1E2420'; ctx.font = `800 58px ${HELV}`; ctx.fillText('Hari Raya Paskah.', W / 2, 748);
      ctx.fillStyle = '#57534E'; ctx.font = `500 20px ${HELV}`; ctx.fillText('Poster ibadah, kartu ucapan & paket hampers Paskah siap edit.', W / 2, 826);
      drawFooterLine(ctx, W, 932, 72, 'DAWN BOTANICAL EDITION', 'POSTER · UCAPAN · SLIDE · PPTX', '#2E4A3B', '#2E4A3B', acc);
      addPaperGrain(ctx, W, H, 14);
    },

    // 16. PACK_IDUL_ADHA_SANTRI — Original Nusae x Vignelli Architectural Octagram Print
    PACK_IDUL_ADHA_SANTRI(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#B84323');
      ctx.fillStyle = '#F2ECE0'; ctx.fillRect(0, 0, W, H);
      // Bold Solid Architectural Rub el Hizb Twin-Square Print (Cypress Ink + Earth Terracotta + Brass Core!)
      ctx.save(); ctx.translate(540, 396);
      ctx.fillStyle = '#0F3829'; ctx.fillRect(-196, -196, 392, 392);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = acc; ctx.fillRect(-196, -196, 392, 392);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#F2ECE0'; ctx.fillRect(-124, -124, 248, 248);
      ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.fillStyle = '#C79A4B'; ctx.fill();
      ctx.beginPath(); ctx.arc(24, -10, 56, 0, Math.PI * 2); ctx.fillStyle = '#F2ECE0'; ctx.fill();
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#0F3829'; ctx.font = `800 17px ${HELV}`; ctx.fillText('10 DZULHIJJAH 1448H  ·  QURBAN & KAJIAN', W / 2, 52);
      ctx.fillStyle = '#0F3829'; ctx.font = `italic 400 88px ${SERIF}`; ctx.fillText('Idul Adha & Santri.', W / 2, 728);
      ctx.fillStyle = '#4E5752'; ctx.font = `500 21px ${HELV}`; ctx.fillText('Poster panitia qurban A4, kupon daging & slide kajian masjid.', W / 2, 836);
      drawFooterLine(ctx, W, 932, 72, 'PANITIA QURBAN & KAJIAN', 'POSTER A4 · KUPON · PPTX', '#0F3829', '#0F3829', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 17. PACK_KARTINI_GURU_IBU — Original Monez x Thinking*Room Contemporary Kawung/Parang Geometry
    PACK_KARTINI_GURU_IBU(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#E0B45A');
      ctx.fillStyle = '#141E36'; ctx.fillRect(0, 0, W, H);
      // Bold Contemporary Batik Kawung Tessellation Grid (upper band — 4x2 giant crisp geometric lotus petals!)
      const cols = 4, rows = 2, cell = 234, ox = 72, oy = 112;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = ox + c * cell + cell / 2, cy = oy + r * cell + cell / 2;
          ctx.fillStyle = (r + c) % 2 === 0 ? '#1F2F54' : '#B56537';
          ctx.fillRect(ox + c * cell, oy + r * cell, cell - 6, cell - 6);
          // 4 sculptural Kawung oval petals radiating cleanly from center
          ctx.fillStyle = (r + c) % 2 === 0 ? acc : '#F4EFE4';
          [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((a) => {
            ctx.save(); ctx.translate(cx - 3, cy - 3); ctx.rotate(a + Math.PI / 4);
            ctx.beginPath(); ctx.ellipse(0, -48, 22, 46, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          });
          ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 14, 0, Math.PI * 2); ctx.fillStyle = '#141E36'; ctx.fill();
        }
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('HERITAGE COUTURE  ·  HARI KARTINI · HARI GURU · HARI IBU', 72, 56);
      ctx.fillStyle = '#F4EFE4'; ctx.font = `italic 400 84px ${SERIF}`; ctx.fillText('Habis Gelap Terbitlah Terang.', 72, 628);
      ctx.fillStyle = '#C4C9D4'; ctx.font = `400 22px ${HELV}`;
      ctx.fillText('Tiga momen kehormatan perempuan & pendidik dalam geometri Kawung modern.', 72, 744);
      drawFooterLine(ctx, W, 926, 72, 'KAZEPLAY NUSANTARA 3-IN-1', 'INSTANSI · SEKOLAH · BOUTIQUE', acc, '#F4EFE4', acc);
      addPaperGrain(ctx, W, H, 16);
    },

    // 18. PACK_VALENTINE_2027 — Original Milton Glaser x Paul Rand Sculptural Positive/Negative Rose Bloom
    PACK_VALENTINE_2027(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#7A1424');
      ctx.fillStyle = '#F6EFE6'; ctx.fillRect(0, 0, W, H);
      // Poetic Interlocking Abstract Heart-Rose Sculpture (Burgundy + Coral Rose + Midnight Ink Stem)
      const cx = 540, cy = 378;
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.arc(cx - 102, cy - 34, 154, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D94E5A';
      ctx.beginPath(); ctx.arc(cx + 102, cy - 34, 154, 0, Math.PI * 2); ctx.fill();
      // Interlocking organic V-wedge creating timeless sculptural heart-rose!
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(cx - 242, cy + 36); ctx.lineTo(cx, cy + 286); ctx.lineTo(cx + 242, cy + 36); ctx.closePath(); ctx.fill();
      // Negative space crescent cutout inside center (Milton Glaser visual poetry!)
      ctx.beginPath(); ctx.arc(cx, cy - 28, 76, 0, Math.PI * 2); ctx.fillStyle = '#F6EFE6'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy - 28, 30, 0, Math.PI * 2); ctx.fillStyle = '#181314'; ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 17px ${HELV}`; ctx.fillText('14 · 02 · 2027  —  FLORIST & PATISSERIE EDITION', W / 2, 54);
      ctx.fillStyle = '#181314'; ctx.font = `italic 400 104px ${SERIF}`; ctx.fillText("L'Amour Nocturne.", W / 2, 718);
      ctx.fillStyle = '#57504A'; ctx.font = `500 21px ${HELV}`; ctx.fillText('Buket bunga, cokelat artisan & kampanye pasangan tanpa warna norak.', W / 2, 838);
      drawFooterLine(ctx, W, 932, 72, 'POETIC GRAPHIC SERIES', 'FLORIST · PATISSERIE · CANVA', '#181314', '#181314', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 19. PACK_UNDANGAN_NIKAH — Original Thinking*Room x Sagmeister Twin-Arch Vesica Piscis Letterpress
    PACK_UNDANGAN_NIKAH(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#9C7A3C');
      ctx.fillStyle = '#F5F0E6'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.strokeRect(56, 56, W - 112, H - 112);

      // Sacred Vesica Piscis Twin Circles (two individual lives intersecting to form one sacred union!)
      const cx = 540, cy = 376, r = 196;
      ctx.strokeStyle = '#1A1816'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx - 104, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 104, cy, r, 0, Math.PI * 2); ctx.stroke();
      // Golden shaded Vesica intersection lens!
      ctx.save();
      ctx.beginPath(); ctx.arc(cx - 104, cy, r, 0, Math.PI * 2); ctx.clip();
      ctx.beginPath(); ctx.arc(cx + 104, cy, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(156,122,60,0.20)'; ctx.fill();
      ctx.restore();
      // Minimalist geometric wax seal dot centered at the union
      ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
      ctx.fillStyle = '#F5F0E6'; ctx.font = `italic 400 34px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('&', cx, cy + 2);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('THE WEDDING INVITATION  ·  MMXXVII', W / 2, 92);
      const couple = String(cfg.title || 'Dinda & Raka').replace(/\n/g, ' ');
      fitLine(ctx, couple, 840, 108, 56, SERIF, 400, 'italic');
      ctx.fillStyle = '#1A1816'; ctx.fillText(couple, W / 2, 636);
      ctx.fillStyle = acc; ctx.fillRect(W / 2 - 64, 764, 128, 2);
      ctx.fillStyle = '#4A4640'; ctx.font = `500 22px ${HELV}`; ctx.fillText('Minggu, 25 Mei 2027  ·  Ballroom Hotel Nusantara', W / 2, 792);
      ctx.fillStyle = acc; ctx.font = `700 15px ${MONO}`; ctx.fillText('UNDANGAN CETAK · STORY 9:16 · WEB RSVP /U', W / 2, 956);
      addPaperGrain(ctx, W, H, 15);
    },

    // 20. PACK_AQIQAH_KHITANAN — Original Monez x Thinking*Room Olive Sprout & Crescent Cradle
    PACK_AQIQAH_KHITANAN(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#2A5240');
      ctx.fillStyle = '#F4EFE4'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#C99742'; ctx.lineWidth = 2; ctx.strokeRect(56, 56, W - 112, H - 112);
      // Warm Ochre Crescent Cradle at base
      const cx = 540, cy = 446;
      ctx.beginPath(); ctx.arc(cx, cy, 168, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = '#C99742'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.stroke();
      // Rising Olive Sprout Stem + 4 Sculptural Botanical Leaves (symbol of blessed growth!)
      ctx.strokeStyle = acc; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx, cy + 124); ctx.lineTo(cx, cy - 230); ctx.stroke();
      [[0, -168, -0.7], [0, -168, 0.7], [0, -68, -0.85], [0, -68, 0.85]].forEach(([dx, dy, rot]) => {
        ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(rot);
        ctx.fillStyle = acc;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(42, -52, 0, -118); ctx.quadraticCurveTo(-42, -52, 0, 0); ctx.fill();
        ctx.restore();
      });
      ctx.beginPath(); ctx.arc(cx, cy - 252, 16, 0, Math.PI * 2); ctx.fillStyle = '#C99742'; ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('TASYAKURAN AQIQAH & KHITANAN  ·  1448H', W / 2, 92);
      const child = String(cfg.title || 'Muhammad Arkan').replace(/\n/g, ' ');
      fitLine(ctx, child, 840, 96, 52, SERIF, 400, 'italic');
      ctx.fillStyle = '#162920'; ctx.fillText(child, W / 2, 672);
      ctx.fillStyle = '#525754'; ctx.font = `500 21px ${HELV}`; ctx.fillText('Tunas zaitun & sabit doa — kartu box nasi, undangan WA & story.', W / 2, 796);
      ctx.fillStyle = '#C99742'; ctx.font = `700 15px ${MONO}`; ctx.fillText('KARTU BOX NASI · UNDANGAN WA · CANVA EDITABLE', W / 2, 956);
      addPaperGrain(ctx, W, H, 14);
    },

    // 21. PACK_ULANG_TAHUN_PARTY — Original Paul Rand x Paula Scher Playful Geometric Soirée
    PACK_ULANG_TAHUN_PARTY(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#E03E2D');
      ctx.fillStyle = '#13141A'; ctx.fillRect(0, 0, W, H);
      // Playful Architectural Stacked Celebration Cake Monolith (3 geometric colored tiers + radiant single candle flame!)
      ctx.fillStyle = '#FAF7F0'; ctx.fillRect(320, 514, 440, 128);
      ctx.fillStyle = '#E8C568'; ctx.fillRect(390, 392, 300, 114);
      ctx.fillStyle = acc;       ctx.fillRect(466, 294, 148, 90);
      // Single tall golden candle & crisp diamond flame
      ctx.fillStyle = '#FAF7F0'; ctx.fillRect(532, 198, 16, 96);
      ctx.fillStyle = '#E8C568';
      ctx.beginPath(); ctx.moveTo(540, 112); ctx.quadraticCurveTo(574, 158, 540, 194); ctx.quadraticCurveTo(506, 158, 540, 112); ctx.fill();
      // Playful Paul Rand floating geometric confetti marks (arcs, dots, bars — pure screenprint joy!)
      ctx.fillStyle = '#3B82F6'; ctx.beginPath(); ctx.arc(212, 276, 42, 0, Math.PI); ctx.fill();
      ctx.fillStyle = acc;       ctx.beginPath(); ctx.arc(872, 246, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E8C568'; ctx.fillRect(184, 464, 72, 20);
      ctx.fillStyle = '#10B981'; ctx.beginPath(); ctx.moveTo(856, 486); ctx.lineTo(936, 434); ctx.lineTo(918, 526); ctx.closePath(); ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#E8C568'; ctx.font = `700 16px ${MONO}`; ctx.fillText("SOIRÉE D'ANNIVERSAIRE  ·  SWEET SEVENTEEN", W / 2, 54);
      const nm = String(cfg.title || "Alya's Sweet Seventeen").replace(/\n/g, ' ');
      fitLine(ctx, nm, 880, 92, 48, SERIF, 400, 'italic');
      ctx.fillStyle = '#FAF7F0'; ctx.fillText(nm, W / 2, 704);
      ctx.fillStyle = '#B8B5AC'; ctx.font = `500 21px ${HELV}`; ctx.fillText('Sabtu, 18 April 2027  ·  19.00 WIB  ·  Rooftop Senja', W / 2, 822);
      drawFooterLine(ctx, W, 932, 72, 'PRIVATE DINNER · DRESS CODE · RSVP', 'STORY 9:16 · CANVA', 'rgba(250,247,240,0.22)', '#FAF7F0', '#E8C568');
      addPaperGrain(ctx, W, H, 15);
    },

    // 22. PACK_WISUDA_GRAD — Original Massimo Vignelli x Paul Rand Academic Constructivism
    PACK_WISUDA_GRAD(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#DFAF42');
      ctx.fillStyle = '#142A5C'; ctx.fillRect(0, 0, W, H);
      // Giant Sculptural Academic Mortarboard Diamond + Golden Vertical Tassel Drop!
      ctx.fillStyle = '#F5F0E5';
      ctx.beginPath(); ctx.moveTo(540, 128); ctx.lineTo(936, 330); ctx.lineTo(540, 532); ctx.lineTo(144, 330); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0B1A3D';
      ctx.beginPath(); ctx.moveTo(318, 434); ctx.lineTo(540, 548); ctx.lineTo(762, 434); ctx.lineTo(762, 574); ctx.quadraticCurveTo(540, 646, 318, 574); ctx.closePath(); ctx.fill();
      // Golden Tassel Line dropping cleanly on right vertex
      ctx.strokeStyle = acc; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(540, 330); ctx.lineTo(862, 330); ctx.lineTo(862, 628); ctx.stroke();
      ctx.beginPath(); ctx.arc(540, 330, 18, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
      ctx.fillStyle = acc; ctx.fillRect(844, 624, 36, 72);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${MONO}`; ctx.fillText('ACADEMIC CONVOCATION  ·  MMXXVII', 72, 54);
      ctx.fillStyle = '#F5F0E5'; ctx.font = `800 112px ${HELV}`; ctx.fillText('Class of', 72, 676);
      ctx.fillStyle = acc; ctx.font = `italic 400 124px ${SERIF}`; ctx.fillText('2027.', 546, 668);
      ctx.fillStyle = '#C3CDE4'; ctx.font = `500 22px ${HELV}`; ctx.fillText('Poster ucapan wisuda, katalog buket & slide sidang skripsi.', 72, 826);
      drawFooterLine(ctx, W, 932, 72, 'WISUDA & SIDANG SKRIPSI', 'UCAPAN · BUKET · SLIDE PPTX', 'rgba(245,240,229,0.22)', '#F5F0E5', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 23. PACK_WORKSHEET_ANAK — Original Paul Rand x Milton Glaser Mid-Century Children's Book Print!
    // ZERO boring code circles — playful hand-crafted geometric smiling apple, wooden ABC print blocks, tracing guides & cheerful bird!
    PACK_WORKSHEET_ANAK(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#D93829');
      ctx.fillStyle = '#FAF5E8'; ctx.fillRect(0, 0, W, H);
      // Bold primary screenprint header band (mid-century children's book cover energy!)
      ctx.fillStyle = '#1C64A8'; ctx.fillRect(72, 72, 296, 296);
      ctx.fillStyle = '#F0B418'; ctx.fillRect(392, 72, 296, 296);
      ctx.fillStyle = '#237A4B'; ctx.fillRect(712, 72, 296, 296);

      // Block A: Joyful Cut-Paper Smiling Apple (Paul Rand Sparkle & Spin children's book spirit!)
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(220, 240, 88, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#237A4B'; ctx.beginPath(); ctx.ellipse(258, 138, 34, 16, -0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#141413'; ctx.fillRect(216, 122, 8, 36);
      ctx.fillStyle = '#FAF5E8'; ctx.beginPath(); ctx.arc(192, 224, 10, 0, Math.PI * 2); ctx.arc(248, 224, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FAF5E8'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(220, 244, 30, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

      // Block B: Giant Playful Primary Letter "Aa"
      ctx.fillStyle = '#141413'; ctx.font = `800 172px ${HELV}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Aa', 540, 230);

      // Block C: Charming Geometric Songbird (overlapping semi-circles + triangle beak!)
      ctx.fillStyle = '#FAF5E8'; ctx.beginPath(); ctx.arc(854, 244, 78, 0, Math.PI, false); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#F0B418'; ctx.beginPath(); ctx.arc(814, 198, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(772, 186); ctx.lineTo(732, 202); ctx.lineTo(772, 214); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#141413'; ctx.beginPath(); ctx.arc(802, 194, 8, 0, Math.PI * 2); ctx.fill();

      // Real Dotted Preschool Tracing Row right across the middle!
      const ty = 434;
      ctx.strokeStyle = '#1C64A8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(72, ty); ctx.lineTo(W - 72, ty); ctx.moveTo(72, ty + 140); ctx.lineTo(W - 72, ty + 140); ctx.stroke();
      ctx.setLineDash([12, 10]); ctx.strokeStyle = '#94A3B8';
      ctx.beginPath(); ctx.moveTo(72, ty + 70); ctx.lineTo(W - 72, ty + 70); ctx.stroke(); ctx.setLineDash([]);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = `800 116px ${HELV}`;
      ['A', 'a', 'B', 'b', 'C', 'c'].forEach((ch, i) => {
        ctx.fillStyle = i < 2 ? acc : '#D0C8B8';
        ctx.fillText(ch, 96 + i * 154, ty + 14);
      });

      if (opts && opts.artOnly) return;
      ctx.fillStyle = '#141413'; ctx.fillRect(72, 622, W - 144, 5);
      ctx.fillStyle = '#141413'; ctx.font = `800 76px ${HELV}`; ctx.fillText('Worksheet Anak', 72, 654);
      ctx.fillStyle = '#237A4B'; ctx.font = `italic 400 78px ${SERIF}`; ctx.fillText('Belajar Huruf & Berhitung.', 72, 742);
      ctx.fillStyle = '#57534E'; ctx.font = `500 22px ${HELV}`; ctx.fillText('8 Halaman Cetak A4 untuk PAUD, TK & Orang Tua — Tracing A-Z + Flashcard.', 72, 842);
      drawFooterLine(ctx, W, 932, 72, 'MONTESSORI PRINT SERIES · A4', 'SIAP PRINT PDF · CANVA', '#141413', '#141413', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 24. PACK_STUDENT_PPT_CV — Original Massimo Vignelli x Nusae 4-Quadrant Academic Keynote System
    PACK_STUDENT_PPT_CV(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#1A46B8');
      ctx.fillStyle = '#F5F4F0'; ctx.fillRect(0, 0, W, H);
      // Bold Cobalt Left Column + Crisp Architectural Cross-Grid
      ctx.fillStyle = acc; ctx.fillRect(72, 72, 464, 464);
      ctx.fillStyle = '#121316'; ctx.fillRect(556, 72, 452, 222);
      ctx.fillStyle = '#E59500'; ctx.fillRect(556, 314, 452, 222);

      // Inside Top-Right Charcoal: Crisp Architectural Thesis Growth Step Bars (+42%)
      [54, 88, 124, 156].forEach((bh, i) => {
        ctx.fillStyle = i === 3 ? '#E59500' : '#F5F4F0';
        ctx.fillRect(606 + i * 94, 260 - bh, 64, bh);
      });
      // Inside Mid-Right Amber: Geometric 4-Quadrant Methodology Matrix
      ctx.strokeStyle = '#121316'; ctx.lineWidth = 4;
      ctx.strokeRect(604, 356, 356, 138);
      ctx.beginPath(); ctx.moveTo(782, 356); ctx.lineTo(782, 494); ctx.moveTo(604, 425); ctx.lineTo(960, 425); ctx.stroke();
      ctx.fillStyle = '#121316'; ctx.font = `800 18px ${HELV}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('BAB I', 693, 390); ctx.fillText('BAB II', 871, 390); ctx.fillText('BAB III', 693, 460); ctx.fillText('HASIL', 871, 460);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(245,244,240,0.75)'; ctx.font = `700 15px ${MONO}`; ctx.fillText('ACADEMIC KEYNOTE · 16:9', 108, 110);
      ctx.fillStyle = '#F5F4F0'; ctx.font = `800 62px ${HELV}`;
      ctx.fillText('Sidang', 108, 168); ctx.fillText('Skripsi', 108, 236); ctx.fillText('& Riset.', 108, 304);
      ctx.fillStyle = '#E59500'; ctx.fillRect(108, 404, 96, 6);
      ctx.fillStyle = '#F5F4F0'; ctx.font = `600 18px ${HELV}`; ctx.fillText('8 Slide + CV Magang + PPDB', 108, 434);

      ctx.fillStyle = '#121316'; ctx.fillRect(72, 576, W - 144, 5);
      ctx.fillStyle = '#121316'; ctx.font = `800 76px ${HELV}`; ctx.fillText('Campus & Student Pack.', 72, 610);
      ctx.fillStyle = '#4B5563'; ctx.font = `500 22px ${HELV}`;
      ctx.fillText('Slide sidang skripsi, tugas kuliah, poster PPDB & CV Magang ATS — rapi tanpa berisik.', 72, 712);
      drawFooterLine(ctx, W, 932, 72, 'KAZEPLAY ACADEMIC MONOGRAPH', 'PPTX 16:9 · CV · PPDB · CANVA', '#121316', '#121316', acc);
      addPaperGrain(ctx, W, H, 13);
    },

    // 25. PACK_BIMBEL_WEBINAR — Original Dieter Rams x Sciencewerk Bauhaus Spotlight Cone
    PACK_BIMBEL_WEBINAR(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#E3A72F');
      ctx.fillStyle = '#14161D'; ctx.fillRect(0, 0, W, H);
      // Bauhaus Architectural Lecture Spotlight Cone projecting warm ochre light across dark hall!
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(220, 92); ctx.lineTo(340, 92); ctx.lineTo(740, 628); ctx.lineTo(72, 628); ctx.closePath(); ctx.fill();
      // Intersecting Signal Blue Academic Pillar + Clean Chalk Certificate Seal
      ctx.fillStyle = '#2563EB'; ctx.fillRect(664, 92, 344, 536);
      ctx.beginPath(); ctx.arc(836, 360, 114, 0, Math.PI * 2); ctx.fillStyle = '#F4EFE6'; ctx.fill();
      ctx.beginPath(); ctx.arc(836, 360, 56, 0, Math.PI * 2); ctx.fillStyle = '#14161D'; ctx.fill();
      ctx.beginPath(); ctx.arc(836, 360, 18, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#14161D'; ctx.font = `800 26px ${HELV}`; ctx.fillText('LIVE', 120, 468); ctx.fillText('ZOOM', 120, 502); ctx.fillText('1080P', 120, 536);
      ctx.fillStyle = '#F4EFE6'; ctx.font = `700 16px ${MONO}`; ctx.fillText('SEMINAR NASIONAL  ·  UTBK  ·  BOOTCAMP', 72, 668);
      ctx.fillStyle = '#F4EFE6'; ctx.font = `800 78px ${HELV}`; ctx.fillText('Bimbel & Webinar.', 72, 704);
      ctx.fillStyle = '#A8AEB8'; ctx.font = `400 22px ${HELV}`; ctx.fillText('Poster pembicara, virtual background Zoom 16:9 & e-sertifikat peserta.', 72, 812);
      drawFooterLine(ctx, W, 932, 72, 'BAUHAUS ACADEMIC EDITION', 'POSTER · ZOOM BG · E-SERTIFIKAT', 'rgba(244,239,230,0.22)', '#F4EFE6', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 26. PACK_YOUTUBE_THUMBNAIL — Original Paula Scher x Stefan Sagmeister Provocative Split Typography
    PACK_YOUTUBE_THUMBNAIL(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#C8F526');
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(0, 0, W, H);
      // High-Contrast Diagonal Provocation Split + Razor-Sharp Ascending Staircase Arrow!
      ctx.fillStyle = '#E62E2D';
      ctx.beginPath(); ctx.moveTo(640, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 640); ctx.lineTo(440, 640); ctx.closePath(); ctx.fill();
      // Giant Bold Geometric Ascending Arrow slicing diagonally upward
      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.moveTo(520, 580); ctx.lineTo(860, 210); ctx.lineTo(720, 210); ctx.lineTo(720, 128);
      ctx.lineTo(996, 128); ctx.lineTo(996, 404); ctx.lineTo(914, 404); ctx.lineTo(914, 264); ctx.lineTo(584, 624); ctx.closePath(); ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 18px ${MONO}`; ctx.fillText('HIGH-CTR CREATOR SYSTEM  ·  16:9 & 9:16', 68, 56);
      ctx.fillStyle = '#FAF9F5'; ctx.font = `400 168px ${ANTON}`; ctx.fillText('RP 0 →', 68, 134);
      ctx.fillStyle = acc;       ctx.font = `400 198px ${ANTON}`; ctx.fillText('10 JUTA', 68, 304);
      ctx.fillStyle = '#FAF9F5'; ctx.font = `800 54px ${HELV}`; ctx.fillText('YouTube & Reels Kit.', 68, 694);
      ctx.fillStyle = '#B8B8C0'; ctx.font = `500 22px ${HELV}`; ctx.fillText('Komposisi tipografi kontras ekstrem — terbaca dalam 0,2 detik di layar HP.', 68, 774);
      drawFooterLine(ctx, W, 932, 68, 'KAZEPLAY CREATOR ARCHIVE', 'THUMBNAIL 16:9 · REELS · CANVA', 'rgba(255,255,255,0.22)', '#FAF9F5', acc);
      addPaperGrain(ctx, W, H, 16);
    },

    // 27. PACK_ESPORTS_TOURNEY — Original Saul Bass x Sciencewerk Angular Broadcast Shards
    PACK_ESPORTS_TOURNEY(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#DC1E32');
      ctx.fillStyle = '#0E0F13'; ctx.fillRect(0, 0, W, H);
      // Aggressive Hand-Cut Angular Arena Shards colliding into a championship emblem!
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(740, 62); ctx.lineTo(610, 496); ctx.lineTo(0, 560); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#F5F2EB';
      ctx.beginPath(); ctx.moveTo(768, 62); ctx.lineTo(1018, 62); ctx.lineTo(892, 540); ctx.lineTo(640, 540); ctx.closePath(); ctx.fill();
      // Bracket geometric structure lines inside white shard
      ctx.fillStyle = '#0E0F13';
      ctx.fillRect(732, 168, 120, 14); ctx.fillRect(712, 260, 120, 14); ctx.fillRect(838, 168, 14, 106);
      ctx.fillRect(692, 370, 120, 14); ctx.fillRect(812, 214, 92, 14);
      // Giant angular lightning bolt slash in matte black
      ctx.fillStyle = '#0E0F13';
      ctx.beginPath(); ctx.moveTo(318, 114); ctx.lineTo(486, 114); ctx.lineTo(392, 290); ctx.lineTo(506, 290); ctx.lineTo(256, 514); ctx.lineTo(334, 326); ctx.lineTo(222, 326); ctx.closePath(); ctx.fill();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#F5F2EB'; ctx.font = `800 18px ${HELV}`; ctx.fillText('32 SLOTS  ·  PRIZEPOOL 3 JUTA  ·  MLBB / VALO / FF', 68, 594);
      drawCutText(ctx, 'GARUDA', 68, 646, 152, '#F5F2EB');
      drawCutText(ctx, 'MATCHDAY.', 68, 790, 134, acc);
      drawFooterLine(ctx, W, 960, 68, 'TOURNAMENT BROADCAST SYSTEM', 'OPEN REG · BRACKET · HUD', 'rgba(245,242,235,0.22)', '#F5F2EB', acc);
      addPaperGrain(ctx, W, H, 18);
    },

    // 28. PACK_OTOMOTIF_BENGKEL — Original Dieter Rams x Saul Bass Industrial Tachometer Diagram
    PACK_OTOMOTIF_BENGKEL(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#E85012');
      ctx.fillStyle = '#181A1F'; ctx.fillRect(0, 0, W, H);
      // Precision Technical Chalk Plate + Bold Tachometer Arc & 12-Tooth Industrial Gear Geometry!
      ctx.fillStyle = '#EDEAE2'; ctx.fillRect(72, 72, W - 144, 520);
      const cx = 336, cy = 332;
      // 12-tooth precision gear wheel
      ctx.fillStyle = '#181A1F';
      for (let i = 0; i < 12; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * Math.PI * 2) / 12);
        ctx.fillRect(-20, -196, 40, 48); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 162, 0, Math.PI * 2); ctx.fillStyle = '#181A1F'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.fillStyle = '#EDEAE2'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
      // Right Tachometer RPM Scale Bars inside plate
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i >= 6 ? acc : '#181A1F';
        ctx.fillRect(584 + i * 44, 484 - (48 + i * 42), 28, 48 + i * 42);
      }

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 17px ${MONO}`; ctx.fillText('SPECIFICATION N° 22  ·  AUTO DETAILING & GARAGE', 72, 636);
      ctx.fillStyle = '#EDEAE2'; ctx.font = `800 84px ${HELV}`; ctx.fillText('Nano Ceramic', 72, 678);
      ctx.fillStyle = acc;       ctx.font = `800 84px ${HELV}`; ctx.fillText('& Tune-Up.', 72, 766);
      drawFooterLine(ctx, W, 932, 72, 'BENGKEL · DETAILING · MODIFIKASI', 'PRICELIST · BOOKING WA · IG', 'rgba(237,234,226,0.22)', '#EDEAE2', acc);
      addPaperGrain(ctx, W, H, 16);
    },

    // 29. PACK_BARBER_DISTRO — Original Dieter Rams x Thinking*Room Tokyo Monochrome Craft
    PACK_BARBER_DISTRO(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#C99D52');
      ctx.fillStyle = '#141517'; ctx.fillRect(0, 0, W, H);
      // Warm Bone Split Slab on Left + Iconic Minimalist Crossed Geometric Shears & Comb Silhouette!
      ctx.fillStyle = '#EFEAE0'; ctx.fillRect(72, 72, 424, 578);
      // Geometric Japanese Comb (pure parallel teeth rhythm!)
      ctx.fillStyle = '#141517'; ctx.fillRect(148, 152, 272, 54);
      for (let i = 0; i < 11; i++) ctx.fillRect(148 + i * 25.5, 206, 13, 126);
      // Iconic Crossed Barber Blades (two sharp intersecting triangles + brass pivot dot!)
      ctx.save(); ctx.translate(284, 488);
      ctx.fillStyle = '#141517';
      ctx.save(); ctx.rotate(-0.42); ctx.fillRect(-130, -14, 260, 28); ctx.restore();
      ctx.save(); ctx.rotate(0.42);  ctx.fillRect(-130, -14, 260, 28); ctx.restore();
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
      ctx.restore();

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('GROOMING ATELIER  ·  TOKYO SPEC', 544, 88);
      ctx.fillStyle = '#EFEAE0'; ctx.font = `italic 400 84px ${SERIF}`; ctx.fillText('Precision Cut', 544, 138); ctx.fillText('& Craft.', 544, 224);
      // Honest Pricelist Ledger Rows
      [['SIGNATURE HAIRCUT', '45K'], ['HOT TOWEL SHAVE', '30K'], ['FULL STYLING SET', '65K'], ['POMADE & TONIC', '85K']].forEach(([nm, pr], i) => {
        const y = 368 + i * 70;
        ctx.fillStyle = 'rgba(239,234,224,0.18)'; ctx.fillRect(544, y, 464, 1.5);
        ctx.fillStyle = '#EFEAE0'; ctx.font = `700 19px ${HELV}`; ctx.fillText(nm, 544, y + 22);
        ctx.textAlign = 'right'; ctx.fillStyle = acc; ctx.font = `800 21px ${MONO}`; ctx.fillText(pr, 1008, y + 21); ctx.textAlign = 'left';
      });
      ctx.fillStyle = '#EFEAE0'; ctx.font = `800 58px ${HELV}`; ctx.fillText('Barber & Distro Kit.', 72, 708);
      ctx.fillStyle = '#A8A59E'; ctx.font = `500 22px ${HELV}`; ctx.fillText('Katalog pricelist barbershop, pomade & streetwear siap pakai.', 72, 792);
      drawFooterLine(ctx, W, 932, 72, 'IRON BLADE ATELIER', 'PRICELIST · BOOKING · STORY', 'rgba(239,234,224,0.22)', '#EFEAE0', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 30. PACK_PROPERTI_KOS — Original Massimo Vignelli x Nusae Modernist Bauhaus Architectural Elevation
    PACK_PROPERTI_KOS(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#C89B54');
      ctx.fillStyle = '#122620'; ctx.fillRect(0, 0, W, H);
      // Modernist Architectural Villa Elevation Geometry (Cantilevered Roof Slab, Sunlit Rooms, Pool Reflection!)
      ctx.fillStyle = '#F3EFE6'; ctx.fillRect(72, 118, 936, 44);   // Cantilevered concrete roof slab
      ctx.fillStyle = '#204036'; ctx.fillRect(136, 162, 420, 326); // Ground architectural mass
      ctx.fillStyle = acc;       ctx.fillRect(584, 162, 360, 198); // Sunlit upper glass suite
      ctx.fillStyle = '#F3EFE6'; ctx.fillRect(192, 224, 140, 264); // Tall architectural glass door
      ctx.fillRect(368, 224, 140, 140);                             // Corner clerestory window
      ctx.fillStyle = '#0B1713'; ctx.fillRect(584, 382, 360, 106); // Dark shadowed terrace
      // Calm Pool Reflection Horizontal Bars below elevation!
      ctx.fillStyle = '#528273'; ctx.fillRect(72, 514, 936, 20);
      ctx.fillStyle = 'rgba(243,239,230,0.35)'; ctx.fillRect(192, 554, 420, 8); ctx.fillRect(584, 578, 360, 8);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('ARCHITECTURAL LIVING  ·  RESIDENCE & KOST EKSKLUSIF', 72, 58);
      ctx.fillStyle = '#F3EFE6'; ctx.font = `italic 400 92px ${SERIF}`; ctx.fillText('Private Suites & Villa.', 72, 626);
      ctx.fillStyle = '#B8C4BE'; ctx.font = `500 22px ${HELV}`;
      ctx.fillText('Mulai Rp 1,8 Jt / Bulan  ·  Full Furnished  ·  WiFi Fiber  ·  Akses 24 Jam', 72, 748);
      ctx.fillText('Brosur hunian, denah kamar & katalog properti berwibawa arsitektural.', 72, 790);
      drawFooterLine(ctx, W, 932, 72, 'KAZEPLAY ARCHITECTURAL SERIES', 'BROSUR · DENAH · CHAT WA', 'rgba(243,239,230,0.22)', '#F3EFE6', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 31. PACK_AGENCY_WHITELABEL — Original Dieter Rams x TableSix Monolithic 3-Layer Stack (0% Third-Party Mark!)
    PACK_AGENCY_WHITELABEL(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#D4A94E');
      ctx.fillStyle = '#111215'; ctx.fillRect(0, 0, W, H);
      // 3 Precision-Stepped Architectural Monolith Plates (representing /u Web, /m Menu, Client PDF — 0% KazePlay branding!)
      [[72, 118, 660, 224, '#1F2128', '#343844', '01  UNDANGAN WEB /U', '0% FOOTER BRANDING'],
       [192, 260, 680, 224, '#2A2D36', '#464B59', '02  QR MENU KAFE /M', 'CUSTOM LOGO KLIEN'],
       [324, 402, 684, 224, '#D8D4CA', acc,       '03  EXPORT PDF & PPTX', 'ATAS NAMA STUDIO KAMU']].forEach(([x, y, w, h, bgc, lineC, k, v], i) => {
        ctx.fillStyle = bgc; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = lineC; ctx.fillRect(x, y, w, 6);
        if (opts && opts.artOnly) return;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = i === 2 ? '#111215' : acc; ctx.font = `700 16px ${MONO}`; ctx.fillText(k, x + 36, y + 36);
        ctx.fillStyle = i === 2 ? '#111215' : '#FAF8F3'; ctx.font = `800 34px ${HELV}`; ctx.fillText(v, x + 36, y + 76);
      });

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('B2B WHITE-LABEL INFRASTRUCTURE  ·  UNLIMITED KLIEN', 72, 56);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `800 72px ${HELV}`; ctx.fillText('Studio Kamu.', 72, 678);
      ctx.fillStyle = acc;       ctx.font = `italic 400 78px ${SERIF}`; ctx.fillText('Tanpa Branding.', 72, 760);
      ctx.textAlign = 'right'; ctx.fillStyle = '#FAF8F3'; ctx.font = `800 44px ${HELV}`; ctx.fillText('Rp 149.000', W - 72, 710);
      ctx.fillStyle = '#9CA3AF'; ctx.font = `600 18px ${MONO}`; ctx.fillText('/ 30 HARI · 0% BAGI HASIL', W - 72, 770);
      drawFooterLine(ctx, W, 932, 72, 'AGENSI · WEDDING ORGANIZER · PERCETAKAN', 'LISENSI KOMERSIAL B2B', 'rgba(255,255,255,0.20)', '#FAF8F3', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 32. PACK_SULTAN_ALL_ACCESS — Original Paul Rand x Vignelli 4-Pillar Master-Key Totem
    PACK_SULTAN_ALL_ACCESS(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#E6B33D');
      ctx.fillStyle = '#0A241A'; ctx.fillRect(0, 0, W, H);
      // Bold Architectural 4-Pillar Modular Totem + Iconic Master Key Geometry!
      [[72, 118, 222, 340, '#F5F1E8', '#0A241A', '42+', 'SISTEM\nDESAIN'],
       [312, 118, 222, 340, acc,       '#0A241A', '9',   'PRO\nTOOLS'],
       [552, 118, 222, 340, '#D9381E', '#F5F1E8', '4',   'LIVE\nWEBSITE'],
       [792, 118, 216, 340, '#164633', '#F5F1E8', '30',  'HARI\nPENUH']].forEach(([x, y, w, h, bgc, fg, num, lbl]) => {
        ctx.fillStyle = bgc; ctx.fillRect(x, y, w, h);
        if (opts && opts.artOnly) return;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = fg; ctx.font = `400 124px ${ANTON}`; ctx.fillText(num, x + 22, y + 28);
        ctx.font = `800 22px ${HELV}`;
        lbl.split('\n').forEach((ln, idx) => ctx.fillText(ln, x + 24, y + 232 + idx * 28));
      });
      // Sculptural Horizontal Master Key Bar connecting all 4 pillars!
      ctx.fillStyle = '#F5F1E8'; ctx.fillRect(72, 496, W - 144, 20);
      ctx.beginPath(); ctx.arc(136, 506, 36, 0, Math.PI * 2); ctx.fillStyle = acc; ctx.fill();
      ctx.beginPath(); ctx.arc(136, 506, 14, 0, Math.PI * 2); ctx.fillStyle = '#0A241A'; ctx.fill();
      ctx.fillStyle = acc; ctx.fillRect(928, 516, 22, 34); ctx.fillRect(974, 516, 22, 52);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `700 16px ${MONO}`; ctx.fillText('KAZEPLAY PRO PASS  ·  ALL-IN-ONE ACCESS KEY', 72, 56);
      ctx.fillStyle = '#F5F1E8'; ctx.font = `800 84px ${HELV}`; ctx.fillText('Satu akses.', 72, 588);
      ctx.fillStyle = acc;       ctx.font = `italic 400 92px ${SERIF}`; ctx.fillText('Tiga puluh hari.', 72, 682);
      ctx.fillStyle = '#F5F1E8'; ctx.font = `800 54px ${HELV}`; ctx.textAlign = 'right'; ctx.fillText('Rp 49.000', W - 72, 646);
      ctx.fillStyle = '#A7C4B5'; ctx.font = `600 18px ${MONO}`; ctx.fillText('TANPA AUTO-DEBIT · QRIS', W - 72, 718);
      drawFooterLine(ctx, W, 932, 72, 'BUKA SEMUA 42+ KARYA · LINTAS HP & LAPTOP', 'PRO PASS · 30 HARI', 'rgba(245,241,232,0.22)', '#F5F1E8', acc);
      addPaperGrain(ctx, W, H, 15);
    },

    // 33. PACK_FREE_STARTER — Original Paul Rand x Massimo Vignelli Open Specimen Manifesto (Rp 0!)
    PACK_FREE_STARTER(ctx, W, H, cfg, bgImg, logoImg, opts) {
      const acc = accOf(cfg, '#C84B28');
      ctx.fillStyle = '#F4EFE4'; ctx.fillRect(0, 0, W, H);
      // Bold Open Archive Monumental "00" & Geometric Bauhaus Compass Triad (Square · Circle · Triangle)
      ctx.fillStyle = '#103A2B'; ctx.fillRect(72, 118, 464, 412);
      ctx.fillStyle = '#F4EFE4'; ctx.font = `400 264px ${ANTON}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('00', 304, 338);
      // Right triad of fundamental design primitives (truth of pure craft!)
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(778, 224, 106, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#103A2B';
      ctx.beginPath(); ctx.moveTo(672, 530); ctx.lineTo(884, 530); ctx.lineTo(778, 352); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E3A82B'; ctx.fillRect(916, 118, 92, 412);

      if (opts && opts.artOnly) return;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#103A2B'; ctx.font = `800 17px ${MONO}`; ctx.fillText('OPEN ARCHIVE  ·  GRATIS RP 0  ·  0% WATERMARK', 72, 56);
      ctx.fillStyle = '#103A2B'; ctx.fillRect(72, 574, W - 144, 6);
      ctx.fillStyle = '#103A2B'; ctx.font = `800 84px ${HELV}`; ctx.fillText('Starter Specimen.', 72, 608);
      ctx.fillStyle = '#4A524D'; ctx.font = `500 23px ${HELV}`;
      ctx.fillText('Uji langsung kualitas Studio KAZEPLAY di browser HP & Laptop.', 72, 720);
      ctx.fillText('Export PNG HD & Canva Editable (.PPTX) gratis tanpa login.', 72, 758);
      drawFooterLine(ctx, W, 932, 72, 'TEST DRIVE STUDIO · TANPA WATERMARK', 'GRATIS RP 0 · COBA SEKARANG', '#103A2B', '#103A2B', acc);
      addPaperGrain(ctx, W, H, 14);
    },
  };

  root.KazeLegendsArt = {
    drawers: DRAWERS,
    listSkus: () => Object.keys(DRAWERS),
  };
})(typeof window !== 'undefined' ? window : globalThis);
