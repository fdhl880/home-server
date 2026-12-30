// KAZEPLAY All-42 True Full-Bleed In-Design Motion Graphics Engine v3.0 (`web/studio_motion_all42.js`)
// ZERO flat-card swiping! ZERO shrunken 82% boxes! ZERO cheesy progress bars!
// EVERY SINGLE ONE of the 42 KAZEPLAY SKUs animates DIRECTLY INSIDE THE FULL-BLEED DESIGN ITSELF:
//   - 33 12-Legends designs: spinning gears, revving RPM bars, dancing sound waves, flickering Diya flame,
//     snipping Damascus shears, parting Candi Bentar, weaving Ketupat, interlocking wedding rings, growing ROI pillars,
//     50/30/20 Rams ledger fill, rising champagne bubbles, swinging tassel, 20/27 horizon split, glancing Paul Rand eye!
//   - 5 Packs-B museum designs: undulating coffee contours, self-drawing Picasso botanical stem, opposite-wave 70% kinetic type,
//     fanning Garuda feathers, live filling influencer reach bars!
//   - 4 Live Website templates: genuine interactive browser UI scrolling, moving cursor pointer, advancing bracket tree & Link-in-Bio laser!
//   - Studio Motion Mode + Full HD Video Export: animates user's LIVE edited text, uploaded photo, uploaded company logo & Canva Pro layers!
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
  const easeOutBack = (x) => { const c = clamp(x, 0, 1); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2); };

  const CHOREO_42 = {
    PACK_BRAND_KIT_UMKM:      { school: 'paul_rand',   tag: 'PRISM INTERLOCK' },
    PACK_CV_ATS_PRO:          { school: 'vignelli',    tag: 'ATS OPTICAL RAIL' },
    PACK_PROPOSAL_SPONSOR:    { school: 'vignelli',    tag: 'ROI MONOLITH' },
    PACK_SHOPEE_TIKTOK_FRAME: { school: 'paula_scher', tag: 'FLASH DIAGONAL' },
    PACK_PENSI_PEMUDA:        { school: 'saul_bass',   tag: 'ACOUSTIC BASS' },
    PACK_BUDGET_PLANNER:      { school: 'dieter_rams', tag: 'RAMS 50·30·20' },
    PACK_NYEPI_GALUNGAN:      { school: 'nusantara',   tag: 'SURYA MAJAPAHIT' },
    PACK_RAMADHAN_2027:       { school: 'nusantara',   tag: 'MIHRAB DAWN' },
    PACK_LEBARAN_2027:        { school: 'vignelli',    tag: 'KETUPAT LOOM' },
    PACK_IMLEK_2027:          { school: 'saul_bass',   tag: 'MOON GATE LANTERN' },
    PACK_NEWYEAR_2027:        { school: 'paula_scher', tag: 'HORIZON 20/27' },
    PACK_NATAL_YEAREND:       { school: 'nusantara',   tag: 'SOLSTICE PINE' },
    PACK_DEEPAVALI_DIWALI:    { school: 'nusantara',   tag: 'DIYA FLAME' },
    PACK_WAISAK_VESAK:        { school: 'nusantara',   tag: 'BOROBUDUR MOON' },
    PACK_PASKAH_EASTER:       { school: 'nusantara',   tag: 'DAWN SUNBURST' },
    PACK_IDUL_ADHA_SANTRI:    { school: 'vignelli',    tag: 'RUB EL HIZB' },
    PACK_KARTINI_GURU_IBU:    { school: 'nusantara',   tag: 'KAWUNG WAVE' },
    PACK_VALENTINE_2027:      { school: 'nusantara',   tag: 'SILK ROSE BLOOM' },
    PACK_UNDANGAN_NIKAH:      { school: 'nusantara',   tag: 'VESICA RINGS' },
    PACK_AQIQAH_KHITANAN:     { school: 'nusantara',   tag: 'OLIVE CRADLE' },
    PACK_ULANG_TAHUN_PARTY:   { school: 'paul_rand',   tag: 'SOIRÉE BUBBLES' },
    PACK_WISUDA_GRAD:         { school: 'vignelli',    tag: 'TASSEL PENDULUM' },
    PACK_WORKSHEET_ANAK:      { school: 'paul_rand',   tag: 'PLAYFUL TRACE' },
    PACK_STUDENT_PPT_CV:      { school: 'vignelli',    tag: 'QUADRANT CHART' },
    PACK_BIMBEL_WEBINAR:      { school: 'dieter_rams', tag: 'BROADCAST LENS' },
    PACK_YOUTUBE_THUMBNAIL:   { school: 'paula_scher', tag: 'CTR GROWTH ARROW' },
    PACK_ESPORTS_TOURNEY:     { school: 'saul_bass',   tag: 'ARENA VOLTAGE' },
    PACK_OTOMOTIF_BENGKEL:    { school: 'dieter_rams', tag: 'GEAR & RPM REV' },
    PACK_BARBER_DISTRO:       { school: 'dieter_rams', tag: 'SHEARS SNIP' },
    PACK_PROPERTI_KOS:        { school: 'vignelli',    tag: 'VILLA POOL SHIMMER' },
    PACK_AGENCY_WHITELABEL:   { school: 'dieter_rams', tag: 'TITANIUM PARALLAX' },
    PACK_SULTAN_ALL_ACCESS:   { school: 'paul_rand',   tag: 'MASTER VAULT KEY' },
    PACK_FREE_STARTER:        { school: 'paul_rand',   tag: 'BAUHAUS 00' },
    PACK_UMKM_CAFE:           { school: 'dieter_rams', tag: 'ROASTERY STEAM' },
    PACK_BEAUTY_SKINCARE:     { school: 'dieter_rams', tag: 'BOTANICAL LINE' },
    PACK_HARBOLNAS_SALE:      { school: 'saul_bass',   tag: 'KINETIC 70% ECHO' },
    PACK_MERDEKA_82:          { school: 'paula_scher', tag: 'GARUDA WINGS 82' },
    PACK_MEDIA_KIT_INFLUENCER:{ school: 'vignelli',    tag: 'REACH METRIC BAR' },
    PACK_WEB_UMKM_CAFE:       { school: 'dieter_rams', tag: 'LIVE CAFE WEB' },
    PACK_WEB_PORTFOLIO_EVENT: { school: 'dieter_rams', tag: 'SPLIT CURSOR WEB' },
    PACK_WEB_ESPORTS_HUB:     { school: 'dieter_rams', tag: 'BRACKET TREE WEB' },
    PACK_WEB_LINK_BIO:        { school: 'dieter_rams', tag: 'BIO QR SCANNER' },
  };

  const SCHOOL_LABELS = {
    paul_rand: 'Paul Rand × Thinking*Room (In-Design Kinetic)',
    saul_bass: 'Saul Bass × Sciencewerk (Rhythmic Cut-Paper)',
    vignelli: 'Massimo Vignelli × Nusae (Architectural Grid)',
    paula_scher: 'Paula Scher × Sagmeister (Kinetic Type)',
    dieter_rams: 'Dieter Rams × TableSix (Mechanical Precision)',
    nusantara: 'Herry Dim × Monez Bali (Nusantara Living Art)',
  };

  function choreoForSku(sku) {
    return CHOREO_42[String(sku || '').toUpperCase()] || CHOREO_42.PACK_BRAND_KIT_UMKM;
  }
  function schoolForSku(sku) { return choreoForSku(sku).school; }

  function isHexDark(hex) {
    const h = String(hex || '#141413').replace('#', '').trim();
    if (h.length !== 6) return true;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 138;
  }

  function drawArchivalWM(ctx, x, y, w, h, light) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x + w / 2, y + h / 2);
    const span = Math.hypot(w, h) * 0.65;
    const gap = Math.max(light ? 58 : 74, Math.round(Math.min(w, h) * (light ? 0.27 : 0.24)));
    for (const ang of [-0.52, 0.52]) {
      ctx.save(); ctx.rotate(ang); ctx.beginPath();
      for (let p = -span; p <= span; p += gap) { ctx.moveTo(-span, p); ctx.lineTo(span, p); }
      ctx.lineWidth = light ? 0.8 : 1.05;
      ctx.strokeStyle = light ? 'rgba(0,0,0,0.11)' : 'rgba(0,0,0,0.16)'; ctx.stroke();
      ctx.lineWidth = light ? 0.45 : 0.65;
      ctx.strokeStyle = light ? 'rgba(212,184,134,0.16)' : 'rgba(212,184,134,0.22)'; ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(-0.46);
    const fs = Math.max(9, Math.round(Math.min(w, h) * (light ? 0.030 : 0.026)));
    ctx.font = `700 ${fs}px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const stepY = Math.max(light ? 88 : 112, Math.round(Math.min(w, h) * 0.31));
    const stepX = Math.max(light ? 170 : 230, Math.round(Math.min(w, h) * 0.62));
    for (let yy = -span; yy <= span; yy += stepY) {
      for (let xx = -span; xx <= span; xx += stepX) {
        const txt = light ? 'KAZEPLAY · MOTION' : 'KAZEPLAY · MOTION PREVIEW';
        if (!light) { ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(14,14,16,0.28)'; ctx.strokeText(txt, xx, yy); }
        ctx.fillStyle = light ? 'rgba(245,240,230,0.20)' : 'rgba(245,240,230,0.25)';
        ctx.fillText(txt, xx, yy);
      }
    }
    ctx.restore();
  }

  // Animated Official Full-White KAZEPLAY Logo (Pixar Hop + Squash/Stretch!) OR User's Uploaded Company Logo!
  function drawKineticBrandLogo(ctx, cx, cy, sz, acc, t, userLogoImg) {
    ctx.save();
    ctx.translate(cx, cy);
    if (userLogoImg && userLogoImg.naturalWidth && userLogoImg.naturalHeight) {
      const pulse = 1 + Math.sin(t * 2.4) * 0.035;
      const sc = Math.min(sz / userLogoImg.naturalWidth, sz / userLogoImg.naturalHeight) * pulse;
      const dw = userLogoImg.naturalWidth * sc;
      const dh = userLogoImg.naturalHeight * sc;
      const b = Math.max(dw, dh) * 0.58;
      ctx.strokeStyle = acc; ctx.lineWidth = Math.max(1.5, sz * 0.022);
      ctx.beginPath();
      ctx.moveTo(-b, -b + b * 0.35); ctx.lineTo(-b, -b); ctx.lineTo(-b + b * 0.35, -b);
      ctx.moveTo(b - b * 0.35, b); ctx.lineTo(b, b); ctx.lineTo(b, b - b * 0.35);
      ctx.stroke();
      ctx.drawImage(userLogoImg, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      return;
    }
    const s = sz / 100;
    ctx.scale(s, s);
    ctx.translate(-50, -50);
    ctx.fillStyle = '#0A0A0B';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, 100, 100, 23.5);
    else ctx.rect(0, 0, 100, 100);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.6; ctx.stroke();

    const lt = ((t % 3.2) + 3.2) % 3.2;
    ctx.fillStyle = '#FFFFFF';
    const pBump = (lt > 0.6 && lt < 0.95) ? Math.sin(((lt - 0.6) / 0.35) * Math.PI * 2) * 0.07 : 0;
    ctx.save(); ctx.translate(28.75, 78); ctx.scale(1 + pBump, 1 - pBump); ctx.translate(-28.75, -78);
    ctx.fillRect(22.5, 22, 12.5, 56); ctx.restore();
    ctx.save(); ctx.translate(56 - pBump * 24, 50); ctx.scale(1 - pBump * 0.6, 1 + pBump * 0.6); ctx.translate(-56, -50);
    ctx.beginPath(); ctx.moveTo(62, 22); ctx.lineTo(77.5, 22); ctx.lineTo(56.8, 50); ctx.lineTo(77.5, 78); ctx.lineTo(62, 78); ctx.lineTo(41.3, 50); ctx.closePath(); ctx.fill(); ctx.restore();

    let tx = 0, ty = 0, tsx = 1, tsy = 1, trot = 0;
    if (lt < 0.62) {
      const p = lt / 0.62; tx = lerp(14, 0, p); ty = -Math.sin(p * Math.PI) * 14;
      tsx = p > 0.8 ? 1.2 : 0.88; tsy = p > 0.8 ? 0.8 : 1.16; trot = -Math.sin(p * Math.PI) * 0.22;
    } else if (lt < 0.96) {
      const p = (lt - 0.62) / 0.34; const w = Math.sin(p * Math.PI * 2) * (1 - p); tsx = 1 + w * 0.2; tsy = 1 - w * 0.18;
    } else if (lt > 2.2 && lt < 2.65) {
      const p = (lt - 2.2) / 0.45; tx = Math.sin(p * Math.PI) * 3.5; ty = -Math.sin(p * Math.PI) * 2.5; trot = -Math.sin(p * Math.PI) * 0.12;
    }
    ctx.save(); ctx.translate(71.5 + tx, 50 + ty); ctx.rotate(trot); ctx.scale(tsx, tsy); ctx.translate(-71.5, -50);
    ctx.beginPath(); ctx.moveTo(66.8, 41.2); ctx.lineTo(77.5, 50); ctx.lineTo(66.8, 58.8); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.restore();
  }

  // ==================== 4 BESPOKE FULL-BLEED INTERACTIVE WEB-TEMPLATE MOTION RENDERERS ====================
  function drawAnimatedWebTemplate(ctx, W, H, sku, t, cfg) {
    const S = Math.min(W, H) / 1080;
    const ox = (W - 1080 * S) / 2, oy = (H - 1080 * S) / 2;
    ctx.save();
    ctx.fillStyle = sku === 'PACK_WEB_UMKM_CAFE' ? '#F5F0E6' : '#0B0C10';
    ctx.fillRect(0, 0, W, H);
    ctx.translate(ox, oy);
    ctx.scale(S, S);
    const title = String((cfg && cfg.title) || sku.replace('PACK_WEB_', '').replace(/_/g, ' '));
    const brand = String((cfg && cfg.brand) || 'KAZEPLAY WEB').toUpperCase();

    if (sku === 'PACK_WEB_UMKM_CAFE') {
      // Live Scrolling Cafe Storefront + Pulsing WhatsApp Order Toast!
      ctx.fillStyle = '#F5F0E6'; ctx.fillRect(0, 0, 1080, 1080);
      ctx.fillStyle = '#17120E'; ctx.fillRect(0, 0, 1080, 88);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `700 18px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(brand.slice(0, 26), 54, 44);
      ctx.fillStyle = '#D4B886'; ctx.textAlign = 'right'; ctx.fillText('● OPEN ORDER WA', 1026, 44);

      const scrollY = Math.sin(t * 0.9) * 32;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 88, 1080, 992); ctx.clip(); ctx.translate(0, -scrollY);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(54, 128, 972, 290); ctx.strokeStyle = '#17120E'; ctx.lineWidth = 2; ctx.strokeRect(54, 128, 972, 290);
      ctx.fillStyle = '#A87B3E'; ctx.fillRect(54, 128, 10, 290);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#A87B3E'; ctx.font = `700 15px ${MONO}`; ctx.fillText('LIVE DIGITAL STOREFRONT · WA CHECKOUT', 96, 162);
      ctx.fillStyle = '#17120E'; ctx.font = `italic 400 72px ${SERIF}`; ctx.fillText(title.slice(0, 24), 96, 198);
      const pulse = 1 + Math.sin(t * 4) * 0.04;
      ctx.save(); ctx.translate(216, 344); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#17120E'; ctx.fillRect(-120, -28, 240, 56);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `700 16px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PESAN VIA WA ↗', 0, 0); ctx.restore();

      // 3 Animated Menu Product Cards
      [['Kopi Susu Aren', 'Rp 18.000'], ['Uji Matcha Latte', 'Rp 26.000'], ['Butter Croissant', 'Rp 24.000']].forEach(([nm, pr], i) => {
        const cx = 54 + i * 334, active = (Math.floor(t * 1.4) % 3) === i;
        ctx.fillStyle = active ? '#17120E' : '#FFFFFF';
        ctx.fillRect(cx, 464, 304, 340);
        ctx.strokeStyle = active ? '#D4B886' : '#D6CFC2'; ctx.lineWidth = active ? 3 : 1.5; ctx.strokeRect(cx, 464, 304, 340);
        // Animated Steaming Cup Illustration
        ctx.fillStyle = active ? '#D4B886' : '#A87B3E';
        ctx.fillRect(cx + 104, 566, 96, 86);
        for (let k = 0; k < 3; k++) {
          const st = Math.sin(t * 4 + k + i) * 7;
          ctx.strokeStyle = active ? '#FAF8F3' : '#17120E'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx + 124 + k * 28, 554); ctx.quadraticCurveTo(cx + 124 + k * 28 + st, 532, cx + 124 + k * 28, 512); ctx.stroke();
        }
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = active ? '#FAF8F3' : '#17120E'; ctx.font = `700 24px ${HELV}`; ctx.fillText(nm, cx + 26, 682);
        ctx.fillStyle = active ? '#D4B886' : '#A87B3E'; ctx.font = `800 22px ${MONO}`; ctx.fillText(pr, cx + 26, 728);
      });
      ctx.restore();
      // Live Order Ping Toast
      const toastP = easeOutBack(seg(t % 4.0, 0.4, 0.95));
      ctx.save(); ctx.translate(540, lerp(1120, 964, clamp(toastP, 0, 1.05)));
      ctx.fillStyle = '#0F4D37'; ctx.fillRect(-340, -34, 680, 68);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `700 17px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('✓ PESANAN BARU MASUK KE WHATSAPP · 2× KOPI AREN', 0, 0);
      ctx.restore();
    } else if (sku === 'PACK_WEB_PORTFOLIO_EVENT') {
      // Split-Screen Interactive Portfolio With Gliding Cursor & Live Hover Card Highlight!
      ctx.fillStyle = '#0E0F12'; ctx.fillRect(0, 0, 1080, 1080);
      ctx.fillStyle = '#F6F3EC'; ctx.fillRect(540, 0, 540, 1080);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 15px ${MONO}`; ctx.fillText('PORTFOLIO & EVENT SITE · LIVE', 64, 72);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `italic 400 84px ${SERIF}`; ctx.fillText('Selected', 64, 240); ctx.fillText('Works.', 64, 332);
      ctx.fillStyle = '#A8A59E'; ctx.font = `500 20px ${HELV}`; ctx.fillText('1-file HTML siap upload Netlify / Vercel.', 64, 468);
      const activeIdx = Math.floor(t * 1.1) % 3;
      [['01 / BRANDING', 'Nusantara Studio'], ['02 / ARCHITECTURE', 'Villa Senja Bali'], ['03 / EDITORIAL', 'KazePlay Archive']].forEach(([k, v], i) => {
        const yy = 160 + i * 268;
        const on = i === activeIdx;
        ctx.fillStyle = on ? '#0E0F12' : '#ECE7DC';
        ctx.fillRect(594, yy, 424, 224);
        ctx.fillStyle = on ? '#D4B886' : '#8C6E3D'; ctx.font = `700 15px ${MONO}`; ctx.fillText(k, 632, yy + 38);
        ctx.fillStyle = on ? '#FAF8F3' : '#0E0F12'; ctx.font = `800 36px ${HELV}`; ctx.fillText(v, 632, yy + 84);
        ctx.fillStyle = on ? '#D4B886' : '#57534E'; ctx.font = `700 16px ${MONO}`; ctx.fillText('LIHAT PROYEK ↗', 632, yy + 166);
      });
      // Gliding Interactive Mouse Pointer + Coordinate Readout
      const curX = 790 + Math.sin(t * 1.8) * 90;
      const curY = 270 + activeIdx * 268 + Math.cos(t * 2.2) * 28;
      ctx.fillStyle = '#DC2626';
      ctx.beginPath(); ctx.moveTo(curX, curY); ctx.lineTo(curX + 34, curY + 24); ctx.lineTo(curX + 16, curY + 26); ctx.lineTo(curX + 10, curY + 42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#D4B886'; ctx.font = `700 15px ${MONO}`; ctx.fillText(`CURSOR  X:${Math.round(curX)}  Y:${Math.round(curY)}`, 64, 984);
    } else if (sku === 'PACK_WEB_ESPORTS_HUB') {
      // Live Broadcast Tournament Bracket Tree Progression, Tactical Sweep & Pulsing Score Telemetry!
      ctx.fillStyle = '#0B0B0F'; ctx.fillRect(0, 0, 1080, 1080);
      // Sweeping tactical broadcast radar scanline across the arena
      const sweepY = ((t * 260) % 1080);
      const sg = ctx.createLinearGradient(0, sweepY - 120, 0, sweepY + 40);
      sg.addColorStop(0, 'rgba(220,30,50,0)'); sg.addColorStop(0.75, 'rgba(220,30,50,0.16)'); sg.addColorStop(1, 'rgba(220,30,50,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, sweepY - 120, 1080, 160);
      // Animated angular stadium ribbons
      const ribShift = Math.sin(t * 2.2) * 38;
      ctx.fillStyle = 'rgba(220,30,50,0.12)';
      ctx.beginPath(); ctx.moveTo(0, 210 + ribShift); ctx.lineTo(1080, 150 - ribShift); ctx.lineTo(1080, 240 - ribShift); ctx.lineTo(0, 300 + ribShift); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#DC1E32'; ctx.fillRect(0, 0, 1080, 12);
      const blink = Math.sin(t * 7) > 0;
      ctx.fillStyle = blink ? '#DC1E32' : '#521118'; ctx.beginPath(); ctx.arc(82, 74, 11, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FAF8F3'; ctx.font = `800 18px ${MONO}`; ctx.fillText('LIVE TOURNAMENT BRACKET · 32 SQUADS', 108, 74);
      ctx.font = `400 78px ${ANTON}`; ctx.fillText('GARUDA ESPORTS HUB', 64, 176);

      const prog = (t % 2.8) / 2.8;
      const drawMatch = (x, y, a, b, sa, sb, won, pulse) => {
        ctx.fillStyle = pulse ? '#241218' : '#16171F'; ctx.fillRect(x, y, 276, 114);
        ctx.strokeStyle = won ? '#DC1E32' : '#2C2E3A'; ctx.lineWidth = won ? 3 : 1.5; ctx.strokeRect(x, y, 276, 114);
        ctx.fillStyle = '#FAF8F3'; ctx.font = `700 18px ${MONO}`; ctx.fillText(a, x + 18, y + 34); ctx.fillText(b, x + 18, y + 80);
        ctx.textAlign = 'right'; ctx.fillStyle = '#DC1E32'; ctx.fillText(sa, x + 258, y + 34); ctx.fillStyle = '#9CA3AF'; ctx.fillText(sb, x + 258, y + 80); ctx.textAlign = 'left';
      };
      drawMatch(64, 300, 'GARUDA X', 'NOVA ID', '2', '0', true, prog < 0.35);
      drawMatch(64, 510, 'KAZE FIVE', 'APEX PRO', '2', '1', true, prog >= 0.2 && prog < 0.55);
      drawMatch(404, 405, 'GARUDA X', 'KAZE FIVE', prog > 0.38 ? '3' : '1', prog > 0.38 ? '2' : '1', prog > 0.38, prog >= 0.38 && prog < 0.72);
      // Glowing Bracket Connector Lasers
      ctx.strokeStyle = '#DC1E32'; ctx.lineWidth = 4;
      const l1 = clamp(prog * 3.0, 0, 1);
      const l2 = clamp((prog - 0.32) * 3.0, 0, 1);
      ctx.beginPath(); ctx.moveTo(340, 357); ctx.lineTo(340 + 64 * l1, 357); ctx.moveTo(340, 567); ctx.lineTo(340 + 64 * l1, 567); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(680, 462); ctx.lineTo(680 + 64 * l2, 462); ctx.stroke();
      // Champion Trophy Slot
      const champOn = prog > 0.52;
      ctx.fillStyle = champOn ? '#DC1E32' : '#16171F'; ctx.fillRect(744, 405, 272, 114);
      ctx.strokeStyle = '#FAF8F3'; ctx.lineWidth = champOn ? 3 : 1; ctx.strokeRect(744, 405, 272, 114);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `800 22px ${MONO}`; ctx.textAlign = 'center';
      ctx.fillText(champOn ? '★ CHAMPION' : 'GRAND FINAL', 880, 446);
      ctx.fillText(champOn ? 'GARUDA X' : 'LIVE MATCH...', 880, 482);
      // Dynamic Live Match Power Telemetry Bars (6 Animated Squad Meters)
      ctx.textAlign = 'left';
      const teams = ['GARUDA X', 'KAZE FIVE', 'NOVA ID', 'APEX PRO'];
      teams.forEach((tm, i) => {
        const yy = 696 + i * 56;
        const pct = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.35));
        ctx.fillStyle = '#16171F'; ctx.fillRect(64, yy, 952, 36);
        ctx.fillStyle = i === 0 ? '#DC1E32' : '#F5F2EB'; ctx.fillRect(64, yy, 952 * pct, 36);
        ctx.fillStyle = i === 0 ? '#FAF8F3' : '#0B0B0F'; ctx.font = `800 16px ${MONO}`;
        ctx.fillText(`${tm}  ·  WIN PROB ${Math.round(pct * 100)}%`, 82, yy + 19);
      });
      ctx.fillStyle = '#D4B886'; ctx.font = `700 16px ${MONO}`; ctx.fillText('PRIZEPOOL RP 3.000.000  ·  AUTO REGISTER WA', 64, 968);
    } else {
      // PACK_WEB_LINK_BIO — Sleek Mobile Bio Link Stack + Active Laser QR Scanner!
      ctx.fillStyle = '#0D0E12'; ctx.fillRect(0, 0, 1080, 1080);
      ctx.fillStyle = '#15161D'; ctx.fillRect(250, 56, 580, 968);
      ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 2; ctx.strokeRect(250, 56, 580, 968);
      ctx.beginPath(); ctx.arc(540, 184, 58, 0, Math.PI * 2); ctx.fillStyle = '#D4B886'; ctx.fill();
      ctx.fillStyle = '#0D0E12'; ctx.font = `800 44px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('K', 540, 186);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `italic 400 54px ${SERIF}`; ctx.fillText('Official Bio Link.', 540, 294);
      const act = Math.floor(t * 1.4) % 4;
      ['01 / KATALOG & PROMO ↗', '02 / ORDER WHATSAPP ↗', '03 / SHOPEE OFFICIAL ↗', '04 / LOKASI MAPS ↗'].forEach((lbl, i) => {
        const y = 374 + i * 96;
        const on = i === act;
        const dx = on ? Math.sin(t * 8) * 6 : 0;
        ctx.fillStyle = on ? '#FAF8F3' : '#1E202B';
        ctx.fillRect(308 + dx, y, 464, 72);
        ctx.strokeStyle = on ? '#D4B886' : '#323546'; ctx.lineWidth = 1.8; ctx.strokeRect(308 + dx, y, 464, 72);
        ctx.fillStyle = on ? '#0D0E12' : '#FAF8F3'; ctx.font = `700 18px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(lbl, 540 + dx, y + 36);
      });
      // Animated QR Scanner Box at Bottom
      ctx.fillStyle = '#FAF8F3'; ctx.fillRect(464, 790, 152, 152);
      ctx.fillStyle = '#0D0E12';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if ((r + c) % 2 === 0 || (r < 2 && c < 2)) ctx.fillRect(482 + c * 24, 808 + r * 24, 18, 18);
      const laserY = 794 + ((Math.sin(t * 3.2) + 1) * 0.5) * 144;
      ctx.fillStyle = '#E63222'; ctx.fillRect(454, laserY, 172, 4);
    }
    ctx.restore();
  }

  // Image cache for Packs-B default artwork photos (Cafe, Beauty, Media Kit)
  const photoCache = new Map();
  function getSkuBgImage(sku, fallbackImg) {
    if (fallbackImg && fallbackImg.naturalWidth) return fallbackImg;
    const prod = (typeof BOOTSTRAP !== 'undefined' && BOOTSTRAP?.products || []).find((p) => p.sku === sku);
    const src = (prod && prod.artwork) || '';
    if (!src) return null;
    if (photoCache.has(src)) {
      const im = photoCache.get(src);
      return im.complete && im.naturalWidth ? im : null;
    }
    const im = new Image(); im.crossOrigin = 'anonymous'; im.src = src;
    photoCache.set(src, im);
    return null;
  }

  // ==================== FULL-BLEED 10-SECOND STUDIO MOTION FRAME RENDERER ====================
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
    const accHex = (opts && opts.accent) || pal[2] || pal[1] || '#B84224';
    const safeAcc = (dark && isHexDark(accHex)) ? '#E3A82B' : accHex;
    const brand = String((opts && opts.brand) || 'KAZEPLAY DESIGN HOUSE').trim().toUpperCase();
    const cta = String((opts && opts.cta) || 'KAZEPLAY.VERCEL.APP').trim().toUpperCase();
    const unlocked = Boolean(opts && opts.unlocked);
    const userLogo = opts && opts.userLogo;
    const liveCfg = (opts && opts.liveCfg) || {
      sku,
      title: opts && opts.title,
      badge: opts && opts.badge,
      sub: opts && opts.sub,
      cta: opts && opts.cta,
      brand: opts && opts.brand,
      accent: opts && opts.accent,
      accentTouched: Boolean(opts && opts.accentTouched),
    };

    // ACT 2 (8.3 .. 10.0s): Smooth Architectural Brand Colophon Finale (Full-White Pixar Logo or User's Company Logo!)
    if (t >= 8.3) {
      const ot = t - 8.3;
      const p = easeOutBack(seg(ot, 0, 0.52));
      const p2 = easeOutExpo(seg(ot, 0.22, 0.72));
      ctx.fillStyle = dark ? '#111215' : '#F4EFE6';
      ctx.fillRect(0, 0, W, H);
      const cFg = dark ? '#F4EFE6' : '#141413';
      drawKineticBrandLogo(ctx, W / 2, H / 2 - 86 * S, 122 * S * clamp(p, 0, 1.06), safeAcc, t, userLogo);
      ctx.fillStyle = safeAcc; ctx.fillRect(W / 2 - 190 * S * p2, H / 2 + 14 * S, 380 * S * p2, Math.max(2, 4 * S));
      ctx.save(); ctx.globalAlpha = clamp(p2 * 1.4, 0, 1);
      ctx.fillStyle = cFg; ctx.font = `800 ${Math.round(42 * S)}px ${HELV}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(brand.slice(0, 32), W / 2, H / 2 + 34 * S);
      ctx.fillStyle = safeAcc; ctx.font = `700 ${Math.round(18 * S)}px ${MONO}`;
      ctx.fillText(cta.slice(0, 42), W / 2, H / 2 + 92 * S);
      ctx.restore();
      return;
    }

    // ACT 1 (0.0 .. 8.3s): 100% FULL-BLEED IN-DESIGN LIVING VECTOR MOTION GRAPHICS!
    const fadeOut = easeInOutCubic(seg(t, 7.85, 8.3));
    const isWeb = sku.startsWith('PACK_WEB_');
    ctx.save();
    if (isWeb) {
      drawAnimatedWebTemplate(ctx, W, H, sku, t, liveCfg);
    } else if (root.KazeFineArt && root.KazeFineArt.has(sku)) {
      const bgImg = (opts && opts.bgImg) || getSkuBgImage(sku, null);
      root.KazeFineArt.renderFineArt(ctx, W, H, liveCfg, bgImg, userLogo, { anim: { t, dur: 8.3 } });
      // Also render any Canva Pro Freeform user layers with smooth entrance pop!
      if (root.KazeCanvaPro && Array.isArray(liveCfg.freeLayers) && liveCfg.freeLayers.length) {
        const fp = easeOutBack(seg(t, 0.45, 0.95));
        ctx.save();
        ctx.globalAlpha = clamp(fp, 0, 1);
        root.KazeCanvaPro.drawFreeLayers(ctx, W, H, liveCfg.freeLayers);
        ctx.restore();
      }
      // Apply Canva Pro color filter if active
      if (liveCfg.canvasFilterCss && liveCfg.canvasFilterCss !== 'none') {
        try {
          const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
          tmp.getContext('2d').drawImage(ctx.canvas, 0, 0);
          ctx.save(); ctx.filter = liveCfg.canvasFilterCss; ctx.drawImage(tmp, 0, 0); ctx.filter = 'none'; ctx.restore();
        } catch (_) {}
      }
    } else if (opts && opts.artSource) {
      const sw = opts.artSource.naturalWidth || opts.artSource.width || 1;
      const sh = opts.artSource.naturalHeight || opts.artSource.height || 1;
      const sc = Math.max(W / sw, H / sh) * (1.02 + Math.sin(t * 1.1) * 0.02);
      ctx.drawImage(opts.artSource, (W - sw * sc) / 2, (H - sh * sc) / 2, sw * sc, sh * sc);
    }
    if (!unlocked) drawArchivalWM(ctx, 0, 0, W, H, false);
    if (fadeOut > 0.01) {
      ctx.fillStyle = dark ? '#111215' : '#F4EFE6';
      ctx.globalAlpha = fadeOut;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // ==================== FULL-BLEED 42-SKU LIVE THUMBNAIL RENDERER (ZERO SWIPE BOX!) ====================
  function renderThumbFrame(ctx, W, H, tRaw, opts) {
    const loopDur = 6.4;
    const t = ((tRaw % loopDur) + loopDur) % loopDur;
    const sku = String((opts && opts.sku) || 'PACK_BRAND_KIT_UMKM').toUpperCase();
    const unlocked = Boolean(opts && opts.unlocked);
    const def = (root.KazeStudio && root.KazeStudio.DEFAULTS && root.KazeStudio.DEFAULTS[sku]) || {};
    const thumbCfg = { ...def, sku };

    if (sku.startsWith('PACK_WEB_')) {
      drawAnimatedWebTemplate(ctx, W, H, sku, t, thumbCfg);
    } else if (root.KazeFineArt && root.KazeFineArt.has(sku)) {
      // Smooth continuous living loop: first 1.2s assembles elements, then continuous internal animation runs smoothly!
      const bgImg = getSkuBgImage(sku, null);
      root.KazeFineArt.renderFineArt(ctx, W, H, thumbCfg, bgImg, null, { anim: { t, dur: loopDur } });
    } else if (opts && opts.artSource && (opts.artSource.naturalWidth || opts.artSource.width)) {
      ctx.drawImage(opts.artSource, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#141413'; ctx.fillRect(0, 0, W, H);
    }
    if (!unlocked) drawArchivalWM(ctx, 0, 0, W, H, true);
  }

  // ==================== REAL-TIME 120 BPM JAZZ-PERCUSSIVE WEB AUDIO SYNTH ====================
  let audioCtx = null, audioDest = null, audioTimer = null, audioMuted = false;

  function playBeatNote(ctx, dest, step) {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.18, now);
    master.connect(dest);
    const bassFreqs = [110, 0, 130.8, 0, 146.8, 0, 130.8, 123.5];
    const bf = bassFreqs[step % bassFreqs.length];
    if (bf) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(bf, now);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.45, now + 0.015); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g); g.connect(master); osc.start(now); osc.stop(now + 0.26);
    }
    if (step % 4 === 0) {
      const chords = [[261.6, 329.6, 392.0], [293.7, 349.2, 440.0], [246.9, 329.6, 392.0], [220.0, 261.6, 329.6]];
      chords[Math.floor(step / 4) % chords.length].forEach((f) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.14, now + 0.012); g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g); g.connect(master); osc.start(now); osc.stop(now + 0.45);
      });
    }
    if (step % 4 === 2) {
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.06), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.28));
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'highpass'; flt.frequency.value = 1800;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.22, now);
      src.connect(flt); flt.connect(g); g.connect(master); src.start(now);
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
      let step = 0;
      playBeatNote(audioCtx, audioDest, step++);
      audioTimer = setInterval(() => {
        if (audioCtx && audioCtx.state === 'running') playBeatNote(audioCtx, audioDest, step++);
      }, 250);
      return forRecording ? audioDest.stream : null;
    } catch (_) { return null; }
  }

  function stopAudio() {
    if (audioTimer) { clearInterval(audioTimer); audioTimer = null; }
    if (audioCtx) { try { audioCtx.close(); } catch (_) {} audioCtx = null; }
    audioDest = null;
  }

  // ==================== STUDIO INTERACTIVE PLAYER CONTROLLER ====================
  let rafId = 0, playing = false, startMs = 0, activeSchool = 'auto';
  let activeCanvas = null, activeBgImg = null, activeLogoImg = null, activeOpts = null;

  async function loadImgAsync(src) {
    if (!src) return null;
    const im = new Image(); im.crossOrigin = 'anonymous';
    await new Promise((res) => { im.onload = res; im.onerror = res; im.src = src; });
    return im.naturalWidth ? im : null;
  }

  function buildLiveStudioCfg(sku) {
    const prod = (typeof BOOTSTRAP !== 'undefined' && BOOTSTRAP?.products || []).find((p) => p.sku === sku);
    const def = (root.KazeStudio && root.KazeStudio.DEFAULTS && root.KazeStudio.DEFAULTS[sku]) || {};
    const readEl = (id, fb) => { const el = document.getElementById(id); return el ? el.value : fb; };
    return {
      ...def,
      sku,
      ratio: (typeof CURRENT_STUDIO_RATIO !== 'undefined' && CURRENT_STUDIO_RATIO) || 'feed',
      badge: readEl('edBadge', def.badge),
      title: readEl('edTitle', readEl('wbName', def.title)),
      sub: readEl('edSub', def.sub),
      cta: readEl('edCta', def.cta),
      brand: readEl('edBrand', readEl('wbName', def.brand)),
      location: readEl('edLocation', ''),
      phone: readEl('edPhone', ''),
      social: readEl('edSocial', ''),
      dateTime: readEl('edDateTime', ''),
      font: readEl('edFont', def.font || 'serif'),
      titleSize: Number(readEl('edSize', 72) || 72),
      accent: (typeof CURRENT_STUDIO_ACCENT !== 'undefined' && CURRENT_STUDIO_ACCENT) || def.accent,
      accentTouched: Boolean(typeof CURRENT_STUDIO_ACCENT_TOUCHED !== 'undefined' && CURRENT_STUDIO_ACCENT_TOUCHED),
      hasCustomProductPhoto: Boolean(typeof CURRENT_STUDIO_PRODUCT_PHOTO !== 'undefined' && CURRENT_STUDIO_PRODUCT_PHOTO),
      photoMode: readEl('edPhotoMode', 'frame'),
      logoDataUrl: (typeof CURRENT_STUDIO_LOGO !== 'undefined' && CURRENT_STUDIO_LOGO) || '',
      logoPos: readEl('edLogoPos', 'top-right'),
      logoBadge: readEl('edLogoBadge', 'none'),
      logoSize: Number(readEl('edLogoSize', 84) || 84),
      logoOffsetX: Number(readEl('edLogoOffX', 0) || 0),
      logoOffsetY: Number(readEl('edLogoOffY', 0) || 0),
      showQr: Boolean(document.getElementById('edShowQr')?.checked),
      qrUrl: readEl('edQrUrl', '').trim(),
      freeLayers: root.KazeCanvaPro ? root.KazeCanvaPro.getLayers() : [],
      canvasFilterCss: root.KazeCanvaPro ? root.KazeCanvaPro.getFilterCss() : 'none',
      artwork: (typeof CURRENT_STUDIO_PRODUCT_PHOTO !== 'undefined' && CURRENT_STUDIO_PRODUCT_PHOTO) || (prod && prod.artwork) || '',
    };
  }

  function buildCurrentStudioOpts(unlockedOverride) {
    const sku = (typeof CURRENT_STUDIO_SKU !== 'undefined' && CURRENT_STUDIO_SKU) || 'PACK_BRAND_KIT_UMKM';
    const isUnlocked = typeof unlockedOverride === 'boolean'
      ? unlockedOverride
      : (typeof isSkuUnlocked === 'function' ? isSkuUnlocked(sku, sku === 'PACK_FREE_STARTER' ? 0 : 19000) : false);
    const liveCfg = buildLiveStudioCfg(sku);
    return {
      sku,
      school: activeSchool,
      title: liveCfg.title || sku,
      badge: liveCfg.badge || '',
      cta: liveCfg.cta || 'KAZEPLAY.VERCEL.APP',
      brand: liveCfg.brand || 'KAZEPLAY',
      accent: liveCfg.accentTouched ? liveCfg.accent : '',
      accentTouched: liveCfg.accentTouched,
      unlocked: isUnlocked,
      liveCfg,
      bgImg: activeBgImg,
      userLogo: activeLogoImg,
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
    renderFrame(activeCanvas.getContext('2d'), activeCanvas.width, activeCanvas.height, (now - startMs) / 1000, activeOpts);
    rafId = requestAnimationFrame(loopTick);
  }

  async function enterMotionMode() {
    const wrap = document.getElementById('stMotionWrap');
    const stageBox = document.getElementById('cpCanvasStageBox');
    const motionCvs = document.getElementById('studioMotionCanvas');
    if (!wrap || !motionCvs) return;

    const sku = (typeof CURRENT_STUDIO_SKU !== 'undefined' && CURRENT_STUDIO_SKU) || 'PACK_BRAND_KIT_UMKM';
    const liveCfg = buildLiveStudioCfg(sku);
    [activeBgImg, activeLogoImg] = await Promise.all([
      loadImgAsync(liveCfg.artwork),
      loadImgAsync(liveCfg.logoDataUrl),
    ]);

    const [pw, ph] = getRatioDims();
    motionCvs.width = pw; motionCvs.height = ph;
    activeCanvas = motionCvs;
    activeOpts = buildCurrentStudioOpts();

    const ch = choreoForSku(sku);
    const sel = document.getElementById('stMotionSchool');
    if (sel) sel.value = activeSchool;
    const info = document.getElementById('stMotionSchoolInfo');
    if (info) info.textContent = `${ch.tag} · ${SCHOOL_LABELS[activeSchool === 'auto' ? ch.school : activeSchool] || ''}`;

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
      const ch = choreoForSku(activeOpts.sku);
      const info = document.getElementById('stMotionSchoolInfo');
      if (info) info.textContent = `${ch.tag} · ${SCHOOL_LABELS[activeSchool === 'auto' ? ch.school : activeSchool] || ''}`;
    }
  }

  function toggleAudio() {
    const ab = document.getElementById('stMotionAudioBtn');
    if (audioCtx) { audioMuted = true; stopAudio(); if (ab) ab.textContent = '🔇 Audio Off'; }
    else { audioMuted = false; startAudio(false); if (ab) ab.textContent = '🔊 Audio 120 BPM'; }
  }

  function replay() { startMs = performance.now(); if (!playing) enterMotionMode(); }

  async function exportVideo() {
    const sku = (typeof CURRENT_STUDIO_SKU !== 'undefined' && CURRENT_STUDIO_SKU) || 'PACK_BRAND_KIT_UMKM';
    const prod = (typeof BOOTSTRAP !== 'undefined' && BOOTSTRAP?.products || []).find((p) => p.sku === sku);
    const isFree = sku === 'PACK_FREE_STARTER' || Number(prod?.price_idr || 0) === 0;
    const isUnl = isFree || (typeof isSkuUnlocked === 'function' && isSkuUnlocked(sku, prod?.price_idr || 19000));
    if (!isUnl) { if (typeof proceedFromEditorToPay === 'function') proceedFromEditorToPay(); return; }

    const btn = document.getElementById('stMotionExportBtn');
    const statusEl = document.getElementById('stMotionStatus');

    if (!isFree && typeof LICENSE_TOKENS !== 'undefined') {
      if (btn) { btn.disabled = true; btn.textContent = 'Memverifikasi Lisensi...'; }
      try {
        const authRes = await fetch('/api/license', {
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

    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (_) {} }
    const liveCfg = buildLiveStudioCfg(sku);
    const [uBg, uLogo] = await Promise.all([loadImgAsync(liveCfg.artwork), loadImgAsync(liveCfg.logoDataUrl)]);
    const [, , expW, expH] = getRatioDims();
    const recCvs = document.createElement('canvas'); recCvs.width = expW; recCvs.height = expH;
    const rctx = recCvs.getContext('2d');
    const expOpts = { ...buildCurrentStudioOpts(true), liveCfg, bgImg: uBg, userLogo: uLogo, unlocked: true };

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
    const mr = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5500000 });
    mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
    const donePromise = new Promise((res) => { mr.onstop = res; });
    mr.start(250);

    const tStart = performance.now();
    await new Promise((resolve) => {
      function step(now) {
        const elapsed = now - tStart;
        renderFrame(rctx, expW, expH, Math.min(9.98, elapsed / 1000), expOpts);
        if (elapsed < 10000) requestAnimationFrame(step); else resolve();
      }
      requestAnimationFrame(step);
    });
    mr.stop(); await donePromise; stopAudio();

    const blob = new Blob(chunks, { type: mime });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `KazePlay_Motion_${sku}_${expW}x${expH}.${ext}`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 6000);
    if (btn) { btn.disabled = false; btn.textContent = '⬇ Export Video Motion HD'; }
    if (statusEl) statusEl.textContent = `✓ Video Motion HD (${(blob.size / 1048576).toFixed(2)} MB · ${ext.toUpperCase()}) berhasil diunduh tanpa watermark!`;
  }

  // ==================== MINI PLAYER FOR /FILOSOFI DOSSIER ====================
  let miniRaf = 0, miniActive = false;
  function startMiniPlayer(canvasEl, sku, title) {
    stopMiniPlayer();
    if (!canvasEl) return;
    miniActive = true;
    const t0 = performance.now();
    const def = (root.KazeStudio && root.KazeStudio.DEFAULTS && root.KazeStudio.DEFAULTS[sku]) || {};
    const loop = (now) => {
      if (!miniActive) return;
      renderFrame(canvasEl.getContext('2d'), canvasEl.width, canvasEl.height, (now - t0) / 1000, {
        sku, title: title || sku, unlocked: false, liveCfg: { ...def, sku },
      });
      miniRaf = requestAnimationFrame(loop);
    };
    miniRaf = requestAnimationFrame(loop);
  }
  function stopMiniPlayer() { miniActive = false; cancelAnimationFrame(miniRaf); }

  // ==================== FULL-BLEED VIEWPORT-AWARE LIVE THUMBNAIL ENGINE ====================
  const thumbEntries = new Map();
  let thumbObserver = null, thumbRaf = 0, thumbLastTick = 0, thumbsEnabled = true, thumbsPausedByModal = false;

  function ensureThumbObserver() {
    if (thumbObserver || typeof IntersectionObserver === 'undefined') return;
    thumbObserver = new IntersectionObserver((entries) => {
      entries.forEach((e) => { const it = thumbEntries.get(e.target); if (it) it.visible = e.isIntersecting; });
    }, { rootMargin: '120px 0px', threshold: 0.01 });
  }

  function thumbLoop(now) {
    thumbRaf = requestAnimationFrame(thumbLoop);
    if (!thumbsEnabled || thumbsPausedByModal || document.hidden) return;
    if (now - thumbLastTick < 40) return;
    thumbLastTick = now;
    const sec = now / 1000;
    for (const [el, item] of thumbEntries) {
      if (!el.isConnected) { if (thumbObserver) thumbObserver.unobserve(el); thumbEntries.delete(el); continue; }
      if (!item.visible) continue;
      if (!item.canvas.dataset.ready) { item.canvas.dataset.ready = '1'; item.canvas.style.opacity = '1'; }
      renderThumbFrame(item.ctx, item.canvas.width, item.canvas.height, sec + item.phase, {
        sku: item.sku, title: item.title, unlocked: item.unlocked, artSource: item.img,
      });
    }
  }
  function ensureThumbLoop() { if (!thumbRaf) thumbRaf = requestAnimationFrame(thumbLoop); }

  function mountThumbnailGrid(containerSelectorOrEl) {
    const rootEl = typeof containerSelectorOrEl === 'string' ? document.querySelector(containerSelectorOrEl) : containerSelectorOrEl;
    if (!rootEl) return;
    ensureThumbObserver();
    for (const [el] of thumbEntries) { if (!el.isConnected) { if (thumbObserver) thumbObserver.unobserve(el); thumbEntries.delete(el); } }

    rootEl.querySelectorAll('[data-motion-sku]').forEach((wrap, idx) => {
      if (thumbEntries.has(wrap)) return;
      const sku = wrap.getAttribute('data-motion-sku');
      const title = wrap.getAttribute('data-motion-title') || '';
      const unlocked = wrap.getAttribute('data-motion-unlocked') === '1';
      const img = wrap.querySelector('img');
      if (!sku) return;

      let cvs = wrap.querySelector('canvas.p-thumb-motion');
      if (!cvs) {
        cvs = document.createElement('canvas');
        cvs.className = 'p-thumb-motion'; cvs.width = 420; cvs.height = 420;
        cvs.setAttribute('aria-hidden', 'true');
        cvs.style.opacity = '0'; cvs.style.display = thumbsEnabled ? 'block' : 'none';
        wrap.appendChild(cvs);
      }
      if (!wrap.querySelector('.p-live-tag')) {
        const ch = choreoForSku(sku);
        const tag = document.createElement('span');
        tag.className = 'p-live-tag'; tag.setAttribute('aria-hidden', 'true');
        tag.innerHTML = `<i></i>${ch.tag}`;
        tag.style.display = thumbsEnabled ? 'inline-flex' : 'none';
        wrap.appendChild(tag);
      }
      thumbEntries.set(wrap, {
        sku, title, unlocked, img, canvas: cvs, ctx: cvs.getContext('2d'),
        phase: 0.9 + ((idx * 1.17) % 3.8), visible: true,
      });
      if (thumbObserver) thumbObserver.observe(wrap);
    });
    ensureThumbLoop();
  }

  function mountHeroStage(frameId, sku, title) {
    const wrap = document.getElementById(frameId);
    if (!wrap) return;
    ensureThumbObserver();
    const img = wrap.querySelector('img');
    let cvs = wrap.querySelector('canvas.p-thumb-motion');
    if (!cvs) {
      cvs = document.createElement('canvas');
      cvs.className = 'p-thumb-motion hero-stage-motion'; cvs.width = 720; cvs.height = 720;
      cvs.setAttribute('aria-hidden', 'true');
      cvs.style.opacity = '0'; cvs.style.display = thumbsEnabled ? 'block' : 'none';
      wrap.appendChild(cvs);
    }
    const ch = choreoForSku(sku);
    let tag = wrap.querySelector('.p-live-tag');
    if (!tag) {
      tag = document.createElement('span'); tag.className = 'p-live-tag'; tag.setAttribute('aria-hidden', 'true');
      tag.style.display = thumbsEnabled ? 'inline-flex' : 'none'; wrap.appendChild(tag);
    }
    tag.innerHTML = `<i></i>${ch.tag}`;
    const existing = thumbEntries.get(wrap);
    if (existing) {
      existing.sku = sku; existing.title = title || sku;
      existing.phase = 0.05 - (performance.now() / 1000);
    } else {
      thumbEntries.set(wrap, { sku, title: title || sku, unlocked: false, img, canvas: cvs, ctx: cvs.getContext('2d'), phase: 0.8, visible: true });
      if (thumbObserver) thumbObserver.observe(wrap);
    }
    ensureThumbLoop();
  }

  function setThumbsEnabled(on) {
    thumbsEnabled = Boolean(on);
    document.querySelectorAll('canvas.p-thumb-motion').forEach((c) => { c.style.display = thumbsEnabled ? 'block' : 'none'; });
    document.querySelectorAll('.p-live-tag').forEach((t) => { t.style.display = thumbsEnabled ? 'inline-flex' : 'none'; });
    ['thumbMotOn', 'filoMotOn'].forEach((id) => document.getElementById(id)?.classList.toggle('active', thumbsEnabled));
    ['thumbMotOff', 'filoMotOff'].forEach((id) => document.getElementById(id)?.classList.toggle('active', !thumbsEnabled));
  }

  function pauseThumbs(paused) { thumbsPausedByModal = Boolean(paused); }

  root.KazeAll42Motion = {
    CHOREO_42,
    choreoForSku,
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
