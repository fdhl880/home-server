// KAZEPLAY Startup Multi-Mockup Bento & Gallery Bundle Engine (`web/fine_art_bento.js`)
// Unites 3 Pillars: Corporate Design Precision (Pentagram/Linear/Apple) + Artistic Soul & Philosophy + Indonesian Market Conversion (Creative Market/Envato/UI8/Shopee/Lynk.id).
// Zero emojis — 100% crisp pure vector micro-icons, real legible deliverables, layered depth shadows & color token specs.
(function (root) {
  const SERIF = '"Instrument Serif", Georgia, serif';
  const SANS = '"Plus Jakarta Sans", sans-serif';
  const SYNE = '"Syne", "Plus Jakarta Sans", sans-serif';
  const MONO = '"JetBrains Mono", monospace';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawCover(ctx, img, x, y, w, h) {
    if (!img || !img.naturalWidth) return false;
    const ir = img.naturalWidth / img.naturalHeight;
    const cr = w / h;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (ir > cr) { sw = img.naturalHeight * cr; sx = (img.naturalWidth - sw) / 2; }
    else { sh = img.naturalWidth / cr; sy = (img.naturalHeight - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    return true;
  }

  function drawDotGrid(ctx, W, H, col, step) {
    const s = step || 26;
    ctx.save();
    ctx.fillStyle = col;
    for (let y = s / 2; y < H; y += s) {
      for (let x = s / 2; x < W; x += s) ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();
  }

  function drawPill(ctx, x, y, text, bg, fg, borderCol, fontSize) {
    ctx.save();
    ctx.font = `700 ${fontSize || 14}px ${MONO}`;
    const tw = ctx.measureText(text).width;
    const pw = tw + 30;
    const ph = (fontSize || 14) + 20;
    rr(ctx, x, y, pw, ph, ph / 2);
    ctx.fillStyle = bg; ctx.fill();
    if (borderCol) { ctx.strokeStyle = borderCol; ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 15, y + ph / 2 + 0.5);
    ctx.restore();
    return pw;
  }

  // Crisp pure-vector icons (zero OS emoji inconsistency!)
  function drawIconCheck(ctx, cx, cy, r, bg, fg) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = fg; ctx.lineWidth = r * 0.24; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy + r * 0.02);
    ctx.lineTo(cx - r * 0.10, cy + r * 0.34);
    ctx.lineTo(cx + r * 0.46, cy - r * 0.30);
    ctx.stroke();
    ctx.restore();
  }

  function drawIconStar(ctx, cx, cy, r, col) {
    ctx.save();
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.44;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawIconBolt(ctx, cx, cy, r, col) {
    ctx.save();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.1, cy - r);
    ctx.lineTo(cx - r * 0.65, cy + r * 0.12);
    ctx.lineTo(cx - r * 0.05, cy + r * 0.12);
    ctx.lineTo(cx - r * 0.18, cy + r);
    ctx.lineTo(cx + r * 0.65, cy - r * 0.12);
    ctx.lineTo(cx + r * 0.05, cy - r * 0.12);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawSwatches(ctx, x, y, palette, size) {
    const sz = size || 16;
    (palette || []).slice(0, 4).forEach((hex, i) => {
      ctx.save();
      ctx.beginPath(); ctx.arc(x + i * (sz + 7) + sz / 2, y + sz / 2, sz / 2, 0, Math.PI * 2);
      ctx.fillStyle = hex; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
    });
  }

  function wrapSimple(ctx, text, maxW, maxLines) {
    const words = String(text || '').replace(/\n/g, ' ').trim().split(/\s+/).filter(Boolean);
    const out = []; let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; }
      else line = test;
    }
    if (line) out.push(line);
    return out.slice(0, maxLines || 2);
  }

  // ==================== 12 FLAGSHIP STARTUP MULTI-MOCKUP BENTO RENDERERS ====================

  // 1. PACK_CV_ATS_PRO — 2-Page Swiss Executive Resume + Cover Letter + 98% ATS Verified Badge
  function bentoCvAts(ctx, W, H, cfg) {
    const acc = (cfg && cfg.accentTouched && cfg.accent) || '#2563EB';
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#EEF2F8'); bg.addColorStop(0.55, '#E4EAF4'); bg.addColorStop(1, '#D6E0F0');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(15,23,42,0.06)', 26);

    const glow = ctx.createRadialGradient(860, 210, 30, 860, 210, 500);
    glow.addColorStop(0, 'rgba(37,99,235,0.18)'); glow.addColorStop(1, 'rgba(37,99,235,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    // Back Page: Cover Letter cleanly offset right (zero text peek!)
    ctx.save();
    ctx.translate(746, 530); ctx.rotate(0.06);
    ctx.shadowColor = 'rgba(15,23,42,0.16)'; ctx.shadowBlur = 42; ctx.shadowOffsetY = 20;
    rr(ctx, -215, -295, 430, 590, 14); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(15,23,42,0.09)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#0F172A'; ctx.fillRect(-105, -252, 110, 6);
    ctx.font = `700 12px ${MONO}`; ctx.fillStyle = acc; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('COVER LETTER · ID & EN', -105, -232);
    ctx.font = `700 19px ${SANS}`; ctx.fillStyle = '#0F172A'; ctx.fillText('Surat Lamaran Resmi', -105, -196);
    ctx.fillStyle = '#CBD5E1';
    for (let i = 0; i < 10; i++) {
      rr(ctx, -105, -150 + i * 24, (i === 3 || i === 7 || i === 9) ? 175 : 275, 8.5, 4); ctx.fill();
    }
    ctx.font = `italic 400 26px ${SERIF}`; ctx.fillStyle = '#0F172A'; ctx.fillText('Rizky Pratama', -105, 134);
    ctx.restore();

    // Front Hero Page: Actual Swiss Executive ATS Resume!
    ctx.save();
    ctx.translate(432, 514); ctx.rotate(-0.02);
    ctx.shadowColor = 'rgba(15,23,42,0.22)'; ctx.shadowBlur = 52; ctx.shadowOffsetY = 26;
    rr(ctx, -268, -348, 536, 696, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(15,23,42,0.10)'; ctx.lineWidth = 1.5; ctx.stroke();

    rr(ctx, -268, -348, 536, 116, [16, 16, 0, 0]); ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const cand = String((cfg && cfg.title && cfg.title !== 'Executive CV ATS & Surat Lamaran.') ? cfg.title : 'RIZKY PRATAMA, S.Kom.').replace(/\n/g, ' ').slice(0, 28);
    ctx.font = `800 27px ${SANS}`; ctx.fillText(cand, -234, -320);
    ctx.font = `500 13px ${SANS}`; ctx.fillStyle = '#93C5FD';
    ctx.fillText('Senior Product Designer · Growth & Design Systems', -234, -284);
    ctx.font = `500 11px ${MONO}`; ctx.fillStyle = '#94A3B8';
    ctx.fillText('jakarta · rizky@studio.id · linkedin.com/in/rizky', -234, -258);

    ctx.fillStyle = acc; ctx.font = `800 11px ${MONO}`; ctx.fillText('01 / EXECUTIVE SUMMARY', -234, -208);
    ctx.fillStyle = '#E2E8F0'; ctx.fillRect(-234, -190, 468, 1.5);
    ctx.fillStyle = '#334155'; ctx.font = `500 12.5px ${SANS}`;
    ctx.fillText('5+ tahun memimpin produk SaaS & fintech dengan kenaikan konversi +42%', -234, -178);
    ctx.fillText('serta sistem desain modular untuk 1,2 juta pengguna aktif bulanan.', -234, -160);

    ctx.fillStyle = acc; ctx.font = `800 11px ${MONO}`; ctx.fillText('02 / WORK EXPERIENCE', -234, -120);
    ctx.fillStyle = '#E2E8F0'; ctx.fillRect(-234, -102, 468, 1.5);
    const jobs = [
      ['Lead Product Designer — Nusantara Tech', '2024 – Present', '• Redesigned checkout funnel increasing conversion by +38% YoY', '• Built 140-component Figma token library across Web & iOS'],
      ['UI/UX Designer — FinPay Digital', '2022 – 2024', '• Reduced onboarding drop-off from 41% to 16% in Q2', '• Shipped merchant QR dashboard used by 85,000+ UMKM'],
    ];
    let jy = -88;
    jobs.forEach(([role, yr, b1, b2]) => {
      ctx.fillStyle = '#0F172A'; ctx.font = `700 14px ${SANS}`; ctx.fillText(role, -234, jy);
      ctx.fillStyle = '#64748B'; ctx.font = `600 11px ${MONO}`; ctx.textAlign = 'right'; ctx.fillText(yr, 234, jy + 2);
      ctx.textAlign = 'left'; ctx.fillStyle = '#475569'; ctx.font = `400 12px ${SANS}`;
      ctx.fillText(b1, -234, jy + 22); ctx.fillText(b2, -234, jy + 40);
      jy += 76;
    });

    ctx.fillStyle = acc; ctx.font = `800 11px ${MONO}`; ctx.fillText('03 / CORE COMPETENCIES & EDUCATION', -234, 74);
    ctx.fillStyle = '#E2E8F0'; ctx.fillRect(-234, 92, 468, 1.5);
    let sx = -234;
    ['Figma Systems', 'SQL Analytics', 'Product Strategy', 'A/B Testing', 'HTML/CSS'].forEach((sk) => {
      ctx.font = `600 11px ${SANS}`; const sw = ctx.measureText(sk).width + 18;
      rr(ctx, sx, 106, sw, 26, 6); ctx.fillStyle = '#EFF6FF'; ctx.fill();
      ctx.fillStyle = '#1D4ED8'; ctx.fillText(sk, sx + 9, 113);
      sx += sw + 8;
    });
    ctx.fillStyle = '#0F172A'; ctx.font = `700 13px ${SANS}`;
    ctx.fillText('S1 Ilmu Komputer — Universitas Indonesia (Cum Laude, GPA 3.87)', -234, 150);
    rr(ctx, -234, 188, 468, 46, 10); ctx.fillStyle = '#F8FAFC'; ctx.fill();
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#0F172A'; ctx.font = `700 10.8px ${MONO}`;
    ctx.fillText('TRUE-TEXT PDF  ·  100% ATS MACHINE READABLE  ·  SWISS GRID', -216, 206);
    ctx.restore();

    // Floating Verified ATS Metric Tile
    ctx.save();
    ctx.shadowColor = 'rgba(16,185,129,0.28)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 14;
    rr(ctx, 728, 122, 298, 134, 20); ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(16,185,129,0.52)'; ctx.lineWidth = 2; ctx.stroke();
    drawIconCheck(ctx, 760, 156, 11, '#10B981', '#0F172A');
    ctx.fillStyle = '#10B981'; ctx.font = `700 12px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('ATS CHECKER PASSED', 780, 156);
    ctx.textBaseline = 'top'; ctx.fillStyle = '#FFFFFF'; ctx.font = `800 44px ${SANS}`; ctx.fillText('98%', 752, 182);
    ctx.fillStyle = '#94A3B8'; ctx.font = `600 14px ${SANS}`;
    ctx.fillText('HRD & BUMN', 862, 188); ctx.fillText('Parse Score', 862, 208);
    ctx.restore();

    const p1 = drawPill(ctx, 54, 48, 'BESTSELLER KARIER · ID & EN', '#0F172A', '#FFFFFF');
    drawPill(ctx, 54 + p1 + 14, 48, 'TRUE-TEXT PDF + CANVA', '#FFFFFF', acc, 'rgba(37,99,235,0.28)');

    // Bottom Startup Dock
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.20)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = -6;
    rr(ctx, 44, 886, W - 88, 152, 24); ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('Executive CV ATS Pro.', 80, 912);
    ctx.fillStyle = '#94A3B8'; ctx.font = `500 19px ${SANS}`; ctx.fillText('Struktur Swiss HRD + Surat Lamaran ID/EN · Edit di Browser', 80, 968);
    drawSwatches(ctx, 80, 1004, ['#0F172A', '#2563EB', '#10B981', '#FFFFFF'], 13);
    rr(ctx, 826, 924, 178, 72, 16); ctx.fillStyle = acc; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 22px ${SANS}`; ctx.fillText('CV + CL', 915, 950);
    ctx.font = `600 11px ${MONO}`; ctx.fillStyle = '#DBEAFE'; ctx.fillText('A4 PRINT READY', 915, 976);
  }

  // 2. PACK_PROPOSAL_SPONSOR — Linear x Sequoia 4-Slide Startup Pitch Deck Bento
  function bentoPitchDeck(ctx, W, H, cfg) {
    const acc = (cfg && cfg.accentTouched && cfg.accent) || '#6366F1';
    ctx.fillStyle = '#090B12'; ctx.fillRect(0, 0, W, H);
    const g1 = ctx.createRadialGradient(230, 230, 20, 230, 230, 560);
    g1.addColorStop(0, 'rgba(99,102,241,0.34)'); g1.addColorStop(1, 'rgba(99,102,241,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(860, 720, 20, 860, 720, 500);
    g2.addColorStop(0, 'rgba(16,185,129,0.22)'); g2.addColorStop(1, 'rgba(16,185,129,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(255,255,255,0.06)', 28);

    const p1 = drawPill(ctx, 56, 48, '8 SLIDES · 16:9 WIDESCREEN', 'rgba(99,102,241,0.22)', '#A5B4FC', 'rgba(129,140,248,0.48)');
    drawPill(ctx, 56 + p1 + 14, 48, 'PPTX + CANVA EDITABLE', 'rgba(255,255,255,0.07)', '#E2E8F0', 'rgba(255,255,255,0.16)');

    // Slide 1 Cover
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 45; ctx.shadowOffsetY = 20;
    rr(ctx, 56, 126, 620, 354, 20);
    const s1g = ctx.createLinearGradient(56, 126, 676, 480);
    s1g.addColorStop(0, '#161B2E'); s1g.addColorStop(1, '#0F1322');
    ctx.fillStyle = s1g; ctx.fill();
    ctx.strokeStyle = 'rgba(129,140,248,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#818CF8'; ctx.font = `700 13px ${MONO}`; ctx.fillText('01 / SERIES A & SPONSORSHIP DECK 2027', 92, 160);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 50px ${SANS}`;
    ctx.fillText('Scale Beyond', 92, 198); ctx.fillText('Boundaries.', 92, 254);
    ctx.fillStyle = '#94A3B8'; ctx.font = `500 17px ${SANS}`;
    ctx.fillText('Executive Proposal · Event Sponsorship · Investor Pitch', 92, 330);
    rr(ctx, 92, 388, 196, 46, 10); ctx.fillStyle = acc; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `700 14px ${MONO}`; ctx.fillText('PARTNER NOW →', 118, 404);

    // Slide 2 KPI Chart
    rr(ctx, 704, 126, 320, 354, 20); ctx.fillStyle = '#111524'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#10B981'; ctx.font = `700 12px ${MONO}`; ctx.fillText('AUDIENCE & ROI', 734, 158);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 52px ${SANS}`; ctx.fillText('+284%', 734, 190);
    ctx.fillStyle = '#94A3B8'; ctx.font = `500 15px ${SANS}`; ctx.fillText('Projected Sponsor Reach', 734, 254);
    [42, 68, 56, 94, 126, 162].forEach((bh, i) => {
      rr(ctx, 734 + i * 44, 448 - bh, 30, bh, 6);
      ctx.fillStyle = i === 5 ? '#10B981' : (i >= 3 ? acc : '#262E48');
      ctx.fill();
    });

    // Slide 3 Sponsor Tiers
    rr(ctx, 56, 508, 540, 316, 20); ctx.fillStyle = '#111524'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#A5B4FC'; ctx.font = `700 12px ${MONO}`; ctx.fillText('05 / SKEMA PAKET SPONSORSHIP', 84, 538);
    [['SILVER', 'Rp 5 Jt', '#1E2438', '#94A3B8'], ['GOLD', 'Rp 15 Jt', '#1E2438', '#FBBF24'], ['PLATINUM', 'Rp 35 Jt', '#312E81', '#A5B4FC']].forEach(([nm, pr, bgc, col], i) => {
      const tx = 84 + i * 164;
      rr(ctx, tx, 576, 150, 218, 14); ctx.fillStyle = bgc; ctx.fill();
      if (i === 2) { ctx.strokeStyle = '#818CF8'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = col; ctx.font = `700 12px ${MONO}`; ctx.fillText(nm, tx + 16, 596);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 22px ${SANS}`; ctx.fillText(pr, tx + 16, 622);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 12px ${SANS}`;
      ['Logo Stage', 'Booth VIP', 'Adlibs MC', 'Report PDF'].forEach((it, j) => ctx.fillText('— ' + it, tx + 16, 668 + j * 25));
    });

    // Slide 4 Light-Mode Contrast & Area Chart
    rr(ctx, 624, 508, 400, 316, 20); ctx.fillStyle = '#F8FAFC'; ctx.fill();
    ctx.fillStyle = acc; ctx.font = `700 12px ${MONO}`; ctx.fillText('07 / TIMELINE & RAB OTOMATIS', 654, 538);
    ctx.fillStyle = '#0F172A'; ctx.font = `800 26px ${SANS}`; ctx.fillText('Light + Dark Mode', 654, 566);
    ctx.beginPath(); ctx.moveTo(654, 778); ctx.lineTo(654, 728); ctx.lineTo(730, 696); ctx.lineTo(810, 710); ctx.lineTo(900, 642); ctx.lineTo(990, 612); ctx.lineTo(990, 778); ctx.closePath();
    const ag = ctx.createLinearGradient(0, 612, 0, 778);
    ag.addColorStop(0, 'rgba(99,102,241,0.38)'); ag.addColorStop(1, 'rgba(99,102,241,0.02)');
    ctx.fillStyle = ag; ctx.fill();
    ctx.beginPath(); ctx.moveTo(654, 728); ctx.lineTo(730, 696); ctx.lineTo(810, 710); ctx.lineTo(900, 642); ctx.lineTo(990, 612);
    ctx.strokeStyle = '#4F46E5'; ctx.lineWidth = 4; ctx.stroke();

    const title = String((cfg && cfg.title) || 'Proposal Sponsor & Pitch Deck.').replace(/\n/g, ' ');
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText(title, 56, 868);
    ctx.fillStyle = '#94A3B8'; ctx.font = `500 19px ${SANS}`;
    ctx.fillText('Deck Presentasi B2B, Investor & Event — Siap Edit PowerPoint & Canva', 56, 926);
    ctx.fillStyle = acc; ctx.fillRect(56, 986, W - 112, 2);
    ctx.fillStyle = '#E2E8F0'; ctx.font = `700 13.5px ${MONO}`; ctx.fillText('KAZEPLAY · SEQUOIA × LINEAR SYSTEM', 56, 1008);
    ctx.textAlign = 'right'; ctx.fillStyle = '#A5B4FC'; ctx.fillText('PPTX 16:9 · CHART · RAB · SPONSOR TIER', W - 56, 1008);
  }

  // 3. PACK_BRAND_KIT_UMKM — 5-in-1 Corporate Identity System Board
  function bentoBrandKit(ctx, W, H, cfg) {
    ctx.fillStyle = '#F7F6F2'; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(15,23,42,0.055)', 24);

    const p1 = drawPill(ctx, 56, 46, 'ALL-IN-ONE BRAND IDENTITY SYSTEM', '#111827', '#FFFFFF');
    drawPill(ctx, 56 + p1 + 14, 46, 'LOGO + KARTU + STIKER + NOTA', '#FEF3C7', '#92400E', '#F59E0B');

    // Tile 1: Logo Mark
    rr(ctx, 56, 118, 460, 360, 24); ctx.fillStyle = '#0D2818'; ctx.fill();
    ctx.fillStyle = '#D9F99D'; ctx.font = `700 12px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('01 / PRIMARY LOGO MARK', 86, 148);
    ctx.save(); ctx.translate(286, 286);
    ctx.fillStyle = '#F59E0B'; rr(ctx, -56, -56, 112, 112, 28); ctx.fill();
    ctx.fillStyle = '#0D2818'; ctx.font = `800 58px ${SYNE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('K.', 2, 4);
    ctx.restore();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 28px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('KARYA ROASTERY', 286, 386);
    ctx.fillStyle = '#A7F3D0'; ctx.font = `600 12px ${MONO}`; ctx.fillText('ARTISAN COFFEE & BAKERY · EST. 2027', 286, 424);

    // Tile 2: Front/Back Business Cards (clean clearance below eyebrow!)
    rr(ctx, 540, 118, 484, 360, 24); ctx.fillStyle = '#EBE6DC'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#57534E'; ctx.font = `700 11.5px ${MONO}`; ctx.fillText('02 / KARTU NAMA SIAP CETAK (9×5.5 CM)', 568, 142);
    ctx.save(); ctx.translate(712, 266); ctx.rotate(-0.06);
    ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 14;
    rr(ctx, -138, -78, 276, 156, 14); ctx.fillStyle = '#111827'; ctx.fill();
    ctx.fillStyle = '#F59E0B'; ctx.font = `800 25px ${SYNE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KARYA.', 0, -6);
    ctx.fillStyle = '#9CA3AF'; ctx.font = `600 10px ${MONO}`; ctx.fillText('WWW.KARYAROASTERY.ID', 0, 26);
    ctx.restore();
    ctx.save(); ctx.translate(828, 364); ctx.rotate(0.045);
    ctx.shadowColor = 'rgba(0,0,0,0.20)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 14;
    rr(ctx, -138, -78, 276, 156, 14); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.fillStyle = '#0D2818'; ctx.fillRect(-138, -78, 10, 156);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#111827'; ctx.font = `800 17px ${SANS}`; ctx.fillText('NADIA KUSUMA', -110, -52);
    ctx.fillStyle = '#D97706'; ctx.font = `700 9.5px ${MONO}`; ctx.fillText('FOUNDER & CREATIVE DIRECTOR', -110, -30);
    ctx.fillStyle = '#4B5563'; ctx.font = `500 10.5px ${MONO}`;
    ctx.fillText('TEL  0812-3456-7890', -110, 6);
    ctx.fillText('IG   @karyaroastery', -110, 25);
    ctx.fillText('LOC  Jl. Senopati No. 18, JKT', -110, 44);
    ctx.restore();

    // Tile 3: Color System
    rr(ctx, 56, 502, 310, 326, 24); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#E5E7EB'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#111827'; ctx.font = `700 12px ${MONO}`; ctx.fillText('03 / COLOR TOKENS', 84, 530);
    [['#0D2818', 'Forest Ink', '#FFF'], ['#F59E0B', 'Amber Gold', '#111'], ['#FAF7F2', 'Cotton Paper', '#111'], ['#111827', 'Obsidian', '#FFF']].forEach(([hex, nm, fg], i) => {
      rr(ctx, 84, 566 + i * 60, 254, 48, 10); ctx.fillStyle = hex; ctx.fill();
      if (hex === '#FAF7F2') { ctx.strokeStyle = '#D6D3D1'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.fillStyle = fg; ctx.font = `700 13px ${MONO}`; ctx.fillText(hex, 100, 582 + i * 60);
      ctx.font = `600 13px ${SANS}`; ctx.textAlign = 'right'; ctx.fillText(nm, 322, 582 + i * 60); ctx.textAlign = 'left';
    });

    // Tile 4: Packaging Sticker
    rr(ctx, 390, 502, 300, 326, 24); ctx.fillStyle = '#FFFBEB'; ctx.fill();
    ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#92400E'; ctx.font = `700 12px ${MONO}`; ctx.fillText('04 / STIKER KEMASAN', 418, 530);
    ctx.save(); ctx.translate(540, 684);
    ctx.shadowColor = 'rgba(146,64,14,0.18)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.fillStyle = '#0D2818'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 80, 0, Math.PI * 2); ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#F59E0B'; ctx.font = `700 10.5px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText('100% FRESH ROASTED', 0, -34);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 30px ${SYNE}`; ctx.fillText('KARYA', 0, -6);
    ctx.fillStyle = '#D9F99D'; ctx.font = `600 10.5px ${MONO}`; ctx.fillText('THANK YOU FOR', 0, 34); ctx.fillText('SUPPORTING LOCAL', 0, 50);
    ctx.restore();

    // Tile 5: Official Invoice
    rr(ctx, 714, 502, 310, 326, 24); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#E5E7EB'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#111827'; ctx.font = `700 12px ${MONO}`; ctx.fillText('05 / INVOICE & NOTA', 742, 530);
    rr(ctx, 742, 566, 254, 42, 8); ctx.fillStyle = '#0D2818'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `700 13px ${MONO}`; ctx.fillText('INVOICE #KP-2027', 756, 580);
    [['1x Hampers Box', 'Rp 185.000'], ['2x Kopi 1 Liter', 'Rp 160.000'], ['TOTAL LUNAS', 'Rp 345.000']].forEach(([k, v], i) => {
      const ry = 632 + i * 44;
      ctx.fillStyle = i === 2 ? '#0D2818' : '#4B5563'; ctx.font = (i === 2 ? '800' : '500') + ` 13px ${SANS}`;
      ctx.fillText(k, 742, ry); ctx.textAlign = 'right'; ctx.fillText(v, 996, ry); ctx.textAlign = 'left';
      if (i < 2) { ctx.fillStyle = '#E5E7EB'; ctx.fillRect(742, ry + 26, 254, 1); }
    });
    rr(ctx, 742, 766, 132, 34, 8); ctx.fillStyle = '#DCFCE7'; ctx.fill();
    drawIconCheck(ctx, 758, 783, 8, '#166534', '#DCFCE7');
    ctx.fillStyle = '#166534'; ctx.font = `700 12px ${MONO}`; ctx.fillText('PAID QRIS', 774, 777);

    rr(ctx, 56, 860, W - 112, 168, 24); ctx.fillStyle = '#111827'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('Brand Kit UMKM Komplit.', 92, 892);
    ctx.fillStyle = '#9CA3AF'; ctx.font = `500 19px ${SANS}`; ctx.fillText('Logo + Kartu Nama + Stiker Kemasan + Invoice + Warna Brand', 92, 952);
    rr(ctx, 824, 904, 168, 72, 16); ctx.fillStyle = '#F59E0B'; ctx.fill();
    ctx.fillStyle = '#111827'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 20px ${SANS}`; ctx.fillText('5-IN-1', 908, 932);
    ctx.font = `700 11px ${MONO}`; ctx.fillText('CANVA + PNG', 908, 956);
  }

  // 4. PACK_BUDGET_PLANNER — Modern Financial Dashboard + 50/30/20 Donut + A4 Printable Ledger
  function bentoBudgetPlanner(ctx, W, H, cfg) {
    ctx.fillStyle = '#F4F7F5'; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(16,84,58,0.06)', 24);
    const p1 = drawPill(ctx, 56, 48, '50 / 30 / 20 · SMART FINANCE', '#064E3B', '#ECFDF5');
    drawPill(ctx, 56 + p1 + 14, 48, 'PRINTABLE A4 + EXCEL CSV', '#FFFFFF', '#065F46', 'rgba(6,95,70,0.24)');

    // Top-Left: Cashflow Dashboard KPI Card
    rr(ctx, 56, 122, 608, 360, 24); ctx.fillStyle = '#072A20'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#6EE7B7'; ctx.font = `700 12px ${MONO}`; ctx.fillText('01 / ARUS KAS BULANAN · OKTOBER 2027', 88, 152);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 48px ${SANS}`; ctx.fillText('Rp 8.500.000', 88, 184);
    ctx.fillStyle = '#A7F3D0'; ctx.font = `600 15px ${SANS}`; ctx.fillText('Total Pemasukan  ·  Saving Rate +38% bulan ini', 88, 246);
    // 3 Metric sub-pills
    [['KEBUTUHAN 50%', 'Rp 4.25 Jt', '#10B981'], ['KEINGINAN 30%', 'Rp 1.95 Jt', '#F59E0B'], ['TABUNGAN 20%', 'Rp 2.30 Jt', '#38BDF8']].forEach(([l, v, c], i) => {
      const bx = 88 + i * 184;
      rr(ctx, bx, 294, 170, 152, 16); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = c; ctx.fillRect(bx + 18, 314, 34, 5);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `700 10.5px ${MONO}`; ctx.fillText(l, bx + 18, 332);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 23px ${SANS}`; ctx.fillText(v, bx + 18, 360);
      rr(ctx, bx + 18, 404, 134, 8, 4); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
      rr(ctx, bx + 18, 404, [110, 76, 98][i], 8, 4); ctx.fillStyle = c; ctx.fill();
    });

    // Top-Right: Donut Chart Card
    rr(ctx, 688, 122, 336, 360, 24); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#DCE7E1'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#065F46'; ctx.font = `700 12px ${MONO}`; ctx.fillText('02 / ALOKASI OTOMATIS', 718, 152);
    const cx = 856, cy = 304, rad = 94;
    const segs = [[0, Math.PI, '#10B981'], [Math.PI, Math.PI * 1.56, '#F59E0B'], [Math.PI * 1.56, Math.PI * 2, '#0EA5E9']];
    segs.forEach(([a0, a1, col]) => {
      ctx.beginPath(); ctx.arc(cx, cy, rad, a0 - Math.PI / 2, a1 - Math.PI / 2);
      ctx.strokeStyle = col; ctx.lineWidth = 30; ctx.stroke();
    });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0F172A'; ctx.font = `800 28px ${SANS}`; ctx.fillText('50/30/20', cx, cy - 6);
    ctx.fillStyle = '#64748B'; ctx.font = `600 11px ${MONO}`; ctx.fillText('KAKEIBO RULE', cx, cy + 20);

    // Mid-Left: Printable A4 Ledger Sheet
    rr(ctx, 56, 506, 584, 326, 24); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#DCE7E1'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#065F46'; ctx.font = `700 12px ${MONO}`; ctx.fillText('03 / PRINTABLE A4 LEDGER & HABIT TRACKER', 86, 534);
    const entries = [['01 Okt · Gaji Bulanan', '+ Rp 8.500.000', '#059669'], ['03 Okt · Kost & Listrik', '- Rp 1.850.000', '#DC2626'], ['06 Okt · Tabungan Emas', '- Rp 1.500.000', '#0284C7'], ['10 Okt · Belanja Mingguan', '- Rp 640.000', '#DC2626']];
    entries.forEach(([lbl, amt, c], i) => {
      const y = 576 + i * 58;
      rr(ctx, 86, y, 524, 46, 10); ctx.fillStyle = i % 2 === 0 ? '#F8FAF9' : '#FFFFFF'; ctx.fill();
      ctx.fillStyle = '#1E293B'; ctx.font = `600 15px ${SANS}`; ctx.fillText(lbl, 104, y + 14);
      ctx.fillStyle = c; ctx.font = `700 15px ${MONO}`; ctx.textAlign = 'right'; ctx.fillText(amt, 592, y + 14); ctx.textAlign = 'left';
    });

    // Mid-Right: Habit Streak Grid
    rr(ctx, 664, 506, 360, 326, 24); ctx.fillStyle = '#ECFDF5'; ctx.fill();
    ctx.strokeStyle = '#A7F3D0'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#065F46'; ctx.font = `700 12px ${MONO}`; ctx.fillText('04 / 30-DAY HABIT STREAK', 694, 534);
    ctx.fillStyle = '#064E3B'; ctx.font = `800 28px ${SANS}`; ctx.fillText('24 Hari Konsisten', 694, 562);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) {
        const idx = r * 7 + c;
        rr(ctx, 694 + c * 43, 616 + r * 46, 35, 35, 8);
        ctx.fillStyle = idx < 24 ? (idx % 5 === 0 ? '#065F46' : '#10B981') : '#D1FAE5';
        ctx.fill();
      }
    }

    // Bottom Dock
    rr(ctx, 56, 860, W - 112, 168, 24); ctx.fillStyle = '#072A20'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('Budget Planner & Tracker.', 92, 892);
    ctx.fillStyle = '#A7F3D0'; ctx.font = `500 19px ${SANS}`; ctx.fillText('Tracker Keuangan, Jadwal Kuliah & Habit Aesthetic · PDF + CSV', 92, 952);
    rr(ctx, 814, 904, 178, 72, 16); ctx.fillStyle = '#10B981'; ctx.fill();
    ctx.fillStyle = '#052E16'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 20px ${SANS}`; ctx.fillText('A4 + CSV', 903, 932);
    ctx.font = `700 11px ${MONO}`; ctx.fillText('AUTO FORMULA', 903, 956);
  }

  // 5. PACK_SHOPEE_TIKTOK_FRAME — Luxury Commercial Marketplace Showcase IN ACTION (pure vector badges!)
  function bentoShopeeFrame(ctx, W, H, cfg, bgImg) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#FFF7ED'); bg.addColorStop(0.5, '#FFEDD5'); bg.addColorStop(1, '#FED7AA');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    rr(ctx, 32, 32, W - 64, H - 64, 34); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 4.5; ctx.stroke();

    rr(ctx, 32, 32, W - 64, 106, [32, 32, 0, 0]);
    const hdr = ctx.createLinearGradient(32, 32, W - 32, 138);
    hdr.addColorStop(0, '#EA580C'); hdr.addColorStop(1, '#DC2626');
    ctx.fillStyle = hdr; ctx.fill();

    rr(ctx, 64, 61, 162, 48, 12); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.fillStyle = '#DC2626'; ctx.font = `800 18px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('OFFICIAL MALL', 145, 86);
    ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = `800 25px ${SANS}`;
    ctx.fillText('FLASH SALE 12.12 · STOK TERBATAS', 248, 86);

    // Hero Product Stage (real studio product photography inside rounded viewport!)
    ctx.save();
    rr(ctx, 68, 170, 588, 640, 26); ctx.clip();
    if (!drawCover(ctx, bgImg, 68, 170, 588, 640)) {
      ctx.fillStyle = '#EAE4D8'; ctx.fillRect(68, 170, 588, 640);
    }
    ctx.restore();
    rr(ctx, 68, 170, 588, 640, 26); ctx.strokeStyle = 'rgba(234,88,12,0.20)'; ctx.lineWidth = 2; ctx.stroke();

    // Floating 50% OFF Conversion Tag
    ctx.save();
    ctx.shadowColor = 'rgba(220,38,38,0.36)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    rr(ctx, 92, 194, 172, 78, 18); ctx.fillStyle = '#DC2626'; ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FDE047'; ctx.font = `700 12.5px ${MONO}`; ctx.fillText('DISKON HARI INI', 178, 217);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 33px ${SANS}`; ctx.fillText('50% OFF', 178, 249);

    // Right Conversion Stack (pure crisp vector icons!)
    const rx = 684, rw = 328;
    rr(ctx, rx, 170, rw, 94, 20); ctx.fillStyle = '#0F172A'; ctx.fill();
    for (let i = 0; i < 5; i++) drawIconStar(ctx, rx + 30 + i * 24, 204, 9.5, '#FACC15');
    ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = `800 22px ${SANS}`; ctx.fillText('4.9', rx + 158, 205);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 14.5px ${SANS}`; ctx.fillText('2.400+ Terjual · Instant Ship', rx + 22, 240);

    const trust = [
      ['GRATIS ONGKIR XTRA', 'Subsidi ongkir seluruh Indonesia', '#ECFDF5', '#065F46', '#10B981'],
      ['100% ORIGINAL BPOM', 'Garansi uang kembali 2× lipat', '#EFF6FF', '#1E40AF', '#2563EB'],
      ['BISA BAYAR COD', 'Bayar di tempat & kirim 2 jam', '#FEF3C7', '#92400E', '#F59E0B'],
    ];
    trust.forEach(([t, sub, bgc, fg, dot], i) => {
      const by = 286 + i * 108;
      rr(ctx, rx, by, rw, 92, 18); ctx.fillStyle = bgc; ctx.fill();
      drawIconCheck(ctx, rx + 32, by + 46, 15, dot, '#FFFFFF');
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = fg; ctx.font = `800 16.5px ${SANS}`; ctx.fillText(t, rx + 58, by + 23);
      ctx.fillStyle = '#475569'; ctx.font = `500 13.5px ${SANS}`; ctx.fillText(sub, rx + 58, by + 51);
    });

    rr(ctx, rx, 618, rw, 192, 22); ctx.fillStyle = '#FFF1F2'; ctx.fill();
    ctx.strokeStyle = '#FDA4AF'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textBaseline = 'middle'; ctx.fillStyle = '#64748B'; ctx.font = `600 20px ${SANS}`; ctx.fillText('Rp 249.000', rx + 24, 654);
    ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(rx + 22, 654); ctx.lineTo(rx + 144, 654); ctx.stroke();
    ctx.fillStyle = '#DC2626'; ctx.font = `800 44px ${SANS}`; ctx.fillText('Rp 119.000', rx + 24, 708);
    rr(ctx, rx + 24, 746, rw - 48, 44, 12); ctx.fillStyle = '#EA580C'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.font = `800 15px ${MONO}`; ctx.fillText('CHECKOUT SEKARANG →', rx + rw / 2, 769);

    rr(ctx, 68, 844, W - 136, 168, 22); ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('Shopee & TikTok Shop Frame.', 102, 874);
    ctx.fillStyle = '#FDBA74'; ctx.font = `600 19px ${SANS}`; ctx.fillText('Upload foto produkmu → otomatis masuk bingkai flagship konversi tinggi!', 102, 932);
    ctx.fillStyle = '#94A3B8'; ctx.font = `700 13px ${MONO}`; ctx.fillText('FRAME 1:1 · VOUCHER TOKO · BADGE COD · CANVA DRAG & DROP', 102, 974);
  }

  // 6. PACK_YOUTUBE_THUMBNAIL — 3-Style High-CTR Viral Creator Thumbnail Bento Grid!
  function bentoYoutubeCtr(ctx, W, H, cfg, bgImg) {
    ctx.fillStyle = '#09090D'; ctx.fillRect(0, 0, W, H);
    const gl = ctx.createRadialGradient(540, 260, 40, 540, 260, 560);
    gl.addColorStop(0, 'rgba(185,249,46,0.20)'); gl.addColorStop(1, 'rgba(185,249,46,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(255,255,255,0.06)', 28);

    const p1 = drawPill(ctx, 56, 46, 'HIGH-CTR THUMBNAIL SYSTEM', '#B9F92E', '#09090D');
    drawPill(ctx, 56 + p1 + 14, 46, '16:9 YOUTUBE + 9:16 REELS', 'rgba(255,255,255,0.08)', '#FFFFFF', 'rgba(255,255,255,0.18)');

    // HERO THUMBNAIL #1 (16:9 Finance/Startup Viral — "RP 0 -> 10 JT" + Rising Profit Curve + Red Arrow!)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 45; ctx.shadowOffsetY = 20;
    rr(ctx, 56, 120, 968, 430, 24);
    const tg = ctx.createLinearGradient(56, 120, 1024, 550);
    tg.addColorStop(0, '#12151F'); tg.addColorStop(0.55, '#0B1314'); tg.addColorStop(1, '#091A12');
    ctx.fillStyle = tg; ctx.fill();
    ctx.strokeStyle = 'rgba(185,249,46,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    // Rising Exponential Profit Chart on right half of Thumbnail #1!
    ctx.save();
    rr(ctx, 56, 120, 968, 430, 24); ctx.clip();
    ctx.beginPath(); ctx.moveTo(520, 550); ctx.lineTo(520, 468); ctx.lineTo(630, 442); ctx.lineTo(740, 380); ctx.lineTo(850, 290); ctx.lineTo(975, 178); ctx.lineTo(1024, 178); ctx.lineTo(1024, 550); ctx.closePath();
    const cg = ctx.createLinearGradient(0, 178, 0, 550);
    cg.addColorStop(0, 'rgba(185,249,46,0.44)'); cg.addColorStop(1, 'rgba(185,249,46,0.02)');
    ctx.fillStyle = cg; ctx.fill();
    ctx.beginPath(); ctx.moveTo(520, 468); ctx.lineTo(630, 442); ctx.lineTo(740, 380); ctx.lineTo(850, 290); ctx.lineTo(975, 178);
    ctx.strokeStyle = '#B9F92E'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
    // Glowing peak dot
    ctx.beginPath(); ctx.arc(975, 178, 16, 0, Math.PI * 2); ctx.fillStyle = '#B9F92E'; ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    rr(ctx, 96, 158, 198, 38, 8); ctx.fillStyle = '#EF4444'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 16px ${MONO}`; ctx.fillText('● CTR +14.8%', 114, 169);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 78px ${SYNE}`; ctx.fillText('RP 0 →', 96, 214);
    ctx.fillStyle = '#B9F92E'; ctx.font = `800 92px ${SYNE}`; ctx.fillText('10 JUTA.', 96, 298);
    ctx.fillStyle = '#E2E8F0'; ctx.font = `700 26px ${SANS}`; ctx.fillText('CARA MULAI DARI HP DI 2027', 96, 412);
    // Duration timestamp pill bottom-right of YT thumb
    rr(ctx, 910, 492, 92, 34, 8); ctx.fillStyle = 'rgba(0,0,0,0.82)'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `700 15px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText('14:27', 956, 502);

    // SUB-THUMBNAIL #2 (Bottom-Left: Cinema Documentary Review with Leica lens photo!)
    ctx.save();
    rr(ctx, 56, 578, 472, 260, 20); ctx.clip();
    if (!drawCover(ctx, bgImg, 56, 578, 472, 260)) { ctx.fillStyle = '#18181B'; ctx.fillRect(56, 578, 472, 260); }
    const g2 = ctx.createLinearGradient(56, 578, 528, 838);
    g2.addColorStop(0, 'rgba(9,9,13,0.88)'); g2.addColorStop(0.65, 'rgba(9,9,13,0.25)'); g2.addColorStop(1, 'rgba(9,9,13,0.85)');
    ctx.fillStyle = g2; ctx.fillRect(56, 578, 472, 260);
    ctx.restore();
    rr(ctx, 56, 578, 472, 260, 20); ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#FACC15'; ctx.font = `700 12px ${MONO}`; ctx.fillText('02 / TECH & PODCAST REVIEW', 82, 606);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 40px ${SYNE}`; ctx.fillText('JUJUR AJA,', 82, 652);
    ctx.fillStyle = '#EF4444'; ctx.fillText('STOP INI!', 82, 700);
    ctx.fillStyle = '#D4D4D8'; ctx.font = `600 15px ${SANS}`; ctx.fillText('Split Kontras + Rim Light Preset', 82, 782);

    // SUB-THUMBNAIL #3 (Bottom-Right: Reels / TikTok 9:16 Cover Preview!)
    rr(ctx, 552, 578, 472, 260, 20); ctx.fillStyle = '#151824'; ctx.fill();
    ctx.strokeStyle = 'rgba(99,102,241,0.42)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#A5B4FC'; ctx.font = `700 12px ${MONO}`; ctx.fillText('03 / COVER REELS & TIKTOK 9:16', 580, 606);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 32px ${SANS}`; ctx.fillText('3 Hook Viral', 580, 646);
    ctx.fillText('Dalam 2 Detik.', 580, 686);
    drawPill(ctx, 580, 746, 'SAFE-ZONE IG & TIKTOK', 'rgba(99,102,241,0.24)', '#C7D2FE', 'rgba(129,140,248,0.5)', 12);
    // Mini vertical phone card inside
    rr(ctx, 858, 604, 138, 208, 16); ctx.fillStyle = '#09090D'; ctx.fill();
    ctx.strokeStyle = '#B9F92E'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#B9F92E'; ctx.font = `800 22px ${SYNE}`; ctx.textAlign = 'center'; ctx.fillText('VIRAL', 927, 672);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `700 14px ${SANS}`; ctx.fillText('1M VIEWS', 927, 704);
    ctx.fillStyle = '#94A3B8'; ctx.font = `600 10px ${MONO}`; ctx.fillText('9:16 COVER', 927, 774);

    // Bottom Startup Footer
    ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('YouTube & Reels Viral Kit.', 56, 876);
    ctx.fillStyle = '#A1A1AA'; ctx.font = `500 19px ${SANS}`; ctx.fillText('Template Thumbnail High-CTR + Cover Reels · Siap Edit Browser & Canva', 56, 932);
    ctx.fillStyle = '#B9F92E'; ctx.fillRect(56, 988, W - 112, 2);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `700 13.5px ${MONO}`; ctx.fillText('KAZEPLAY CREATOR STUDIO', 56, 1010);
    ctx.textAlign = 'right'; ctx.fillStyle = '#B9F92E'; ctx.fillText('16:9 YOUTUBE · 9:16 REELS · CANVA PPTX', W - 56, 1010);
  }

  // 7. PACK_WORKSHEET_ANAK — Real Adorable Scandinavian Montessori A4 Printable Worksheet Spread!
  function bentoWorksheetKids(ctx, W, H, cfg) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#FFFDF7'); bg.addColorStop(1, '#FEF3E2');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(194,89,52,0.08)', 26);

    const p1 = drawPill(ctx, 56, 46, 'PAUD & TK · MONTESSORI A4', '#C25934', '#FFFFFF');
    drawPill(ctx, 56 + p1 + 14, 46, '8 HALAMAN SIAP PRINT PDF', '#FFFFFF', '#0F766E', 'rgba(15,118,110,0.3)');

    // Sheet 1 (Left Tilted A4 Tracing Huruf A-Z!)
    ctx.save();
    ctx.translate(324, 492); ctx.rotate(-0.03);
    ctx.shadowColor = 'rgba(120,53,15,0.16)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20;
    rr(ctx, -238, -320, 476, 640, 20); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#FDBA74'; ctx.lineWidth = 3; ctx.stroke();

    rr(ctx, -214, -296, 428, 72, 14); ctx.fillStyle = '#FEF3C7'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#B45309'; ctx.font = `800 13px ${MONO}`; ctx.fillText('HALAMAN 01 · MENEBALKAN HURUF', -194, -280);
    ctx.fillStyle = '#1E293B'; ctx.font = `800 24px ${SANS}`; ctx.fillText('Belajar Huruf A — Apel', -194, -258);

    // Big Geometric Apple Illustration (Scandinavian clean art!)
    ctx.save(); ctx.translate(-120, -134);
    ctx.beginPath(); ctx.arc(0, 12, 48, 0, Math.PI * 2); ctx.fillStyle = '#EF4444'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, -38, 18, 9, -0.5, 0, Math.PI * 2); ctx.fillStyle = '#10B981'; ctx.fill();
    ctx.strokeStyle = '#78350F'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(4, -52); ctx.stroke();
    ctx.restore();

    // Big Bold Letter Aa + Dotted Tracing Guides!
    ctx.fillStyle = '#0F766E'; ctx.font = `800 112px ${SANS}`; ctx.fillText('Aa', -42, -196);
    for (let row = 0; row < 3; row++) {
      const ry = -32 + row * 94;
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-206, ry); ctx.lineTo(206, ry); ctx.stroke();
      ctx.setLineDash([6, 6]); ctx.strokeStyle = '#CBD5E1';
      ctx.beginPath(); ctx.moveTo(-206, ry + 34); ctx.lineTo(206, ry + 34); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#94A3B8';
      ctx.beginPath(); ctx.moveTo(-206, ry + 68); ctx.lineTo(206, ry + 68); ctx.stroke();
      ctx.fillStyle = row === 0 ? '#0F766E' : '#CBD5E1';
      ctx.font = `800 56px ${SANS}`;
      ['A', 'a', 'A', 'a', 'A'].forEach((ch, ci) => ctx.fillText(ch, -190 + ci * 82, ry + 4));
    }
    ctx.restore();

    // Sheet 2 (Right Tilted A4 Berhitung + Bintang Reward!)
    ctx.save();
    ctx.translate(768, 514); ctx.rotate(0.035);
    ctx.shadowColor = 'rgba(15,118,110,0.16)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20;
    rr(ctx, -226, -310, 452, 620, 20); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#5EEAD4'; ctx.lineWidth = 3; ctx.stroke();

    rr(ctx, -202, -286, 404, 70, 14); ctx.fillStyle = '#CCFBF1'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#0F766E'; ctx.font = `800 13px ${MONO}`; ctx.fillText('HALAMAN 02 · BERHITUNG VISUAL', -182, -270);
    ctx.fillStyle = '#1E293B'; ctx.font = `800 23px ${SANS}`; ctx.fillText('Hitung & Cocokkan Angka!', -182, -248);

    // 3 Visual Counting Rows
    const cRows = [[3, '#F59E0B', '3'], [5, '#EC4899', '5'], [4, '#3B82F6', '4']];
    cRows.forEach(([cnt, col, ans], r) => {
      const ry = -182 + r * 124;
      rr(ctx, -202, ry, 404, 102, 16); ctx.fillStyle = '#F8FAFC'; ctx.fill();
      for (let i = 0; i < cnt; i++) {
        ctx.beginPath(); ctx.arc(-166 + i * 50, ry + 51, 18, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      }
      rr(ctx, 114, ry + 18, 68, 66, 14); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = col; ctx.font = `800 36px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(ans, 148, ry + 32);
      ctx.textAlign = 'left';
    });

    // Reward Stars Footer on Sheet 2
    rr(ctx, -202, 206, 404, 78, 16); ctx.fillStyle = '#FEF9C3'; ctx.fill();
    ctx.fillStyle = '#854D0E'; ctx.font = `800 15px ${SANS}`; ctx.fillText('HEBAT! BINTANG KAMU:', -180, 234);
    for (let i = 0; i < 5; i++) drawIconStar(ctx, 56 + i * 32, 245, 13, i < 4 ? '#EAB308' : '#E2E8F0');
    ctx.restore();

    // Bottom Dock
    rr(ctx, 56, 862, W - 112, 166, 24); ctx.fillStyle = '#1E293B'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('Worksheet Anak PAUD & TK.', 92, 892);
    ctx.fillStyle = '#FDE68A'; ctx.font = `500 19px ${SANS}`; ctx.fillText('Tracing A–Z, Berhitung Visual & Flashcard — Siap Print Kertas A4', 92, 952);
    rr(ctx, 818, 906, 174, 72, 16); ctx.fillStyle = '#F59E0B'; ctx.fill();
    ctx.fillStyle = '#1E293B'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 20px ${SANS}`; ctx.fillText('A4 PRINT', 905, 934);
    ctx.font = `700 11px ${MONO}`; ctx.fillText('PDF + CANVA', 905, 958);
  }

  // 8. PACK_STUDENT_PPT_CV — Copenhagen Academic Keynote Slide + Data Chart + CV Magang Spread
  function bentoStudentPpt(ctx, W, H, cfg) {
    ctx.fillStyle = '#F3F6FC'; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(29,78,216,0.06)', 26);
    const p1 = drawPill(ctx, 56, 46, 'CAMPUS & SKRIPSI · 3-IN-1', '#1D4ED8', '#FFFFFF');
    drawPill(ctx, 56 + p1 + 14, 46, 'PPTX 16:9 + CV MAGANG + PPDB', '#FFFFFF', '#1E3A8A', 'rgba(29,78,216,0.28)');

    // Slide 1: Main Academic Cover Slide (16:9)
    ctx.save();
    ctx.shadowColor = 'rgba(30,58,138,0.16)'; ctx.shadowBlur = 42; ctx.shadowOffsetY = 18;
    rr(ctx, 56, 122, 650, 382, 22); ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#3B82F6'; ctx.fillRect(56, 122, 14, 382);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#60A5FA'; ctx.font = `700 12.5px ${MONO}`; ctx.fillText('SIDANG SKRIPSI & SEMINAR · 2027', 102, 158);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 44px ${SANS}`;
    ctx.fillText('Analisis Strategi', 102, 200); ctx.fillText('Transformasi Digital.', 102, 252);
    ctx.fillStyle = '#94A3B8'; ctx.font = `500 16px ${SANS}`;
    ctx.fillText('Bab I Latar Belakang  ·  Bab III Metodologi  ·  Bab V Kesimpulan', 102, 326);
    rr(ctx, 102, 398, 226, 44, 10); ctx.fillStyle = '#2563EB'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `700 13px ${MONO}`; ctx.fillText('8 SLIDES · CLEAN GRID', 124, 413);

    // Slide 2 (Right): Poster PPDB / Lomba OSIS Card
    rr(ctx, 732, 122, 292, 382, 22); ctx.fillStyle = '#1D4ED8'; ctx.fill();
    ctx.fillStyle = '#BFDBFE'; ctx.font = `700 12px ${MONO}`; ctx.fillText('BONUS · POSTER PPDB', 760, 154);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 34px ${SANS}`; ctx.fillText('OPEN', 760, 194); ctx.fillText('RECRUIT', 760, 232); ctx.fillText('MENT.', 760, 270);
    ctx.fillStyle = '#DBEAFE'; ctx.font = `500 14px ${SANS}`; ctx.fillText('OSIS · BEM · UKM · PPDB', 760, 330);
    rr(ctx, 760, 412, 236, 54, 12); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.fillStyle = '#1D4ED8'; ctx.font = `800 15px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText('DAFTAR SEKARANG →', 878, 431);

    // Slide 3 (Bottom-Left): Research Data Slide
    rr(ctx, 56, 530, 560, 300, 22); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#DCE5F7'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#2563EB'; ctx.font = `700 12px ${MONO}`; ctx.fillText('SLIDE 04 · HASIL PENELITIAN (n = 240)', 86, 558);
    ctx.fillStyle = '#0F172A'; ctx.font = `800 32px ${SANS}`; ctx.fillText('+42.6% Efisiensi', 86, 588);
    [['Kontrol', 180, '#CBD5E1'], ['Eksperimen A', 290, '#60A5FA'], ['Model Baru', 430, '#2563EB']].forEach(([lbl, w, c], i) => {
      const y = 648 + i * 54;
      ctx.fillStyle = '#475569'; ctx.font = `600 13px ${SANS}`; ctx.fillText(lbl, 86, y);
      rr(ctx, 86, y + 22, 480, 18, 9); ctx.fillStyle = '#EFF6FF'; ctx.fill();
      rr(ctx, 86, y + 22, w, 18, 9); ctx.fillStyle = c; ctx.fill();
    });

    // Slide 4 (Bottom-Right): Bonus CV Magang Preview
    rr(ctx, 640, 530, 384, 300, 22); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#DCE5F7'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#0F766E'; ctx.font = `700 12px ${MONO}`; ctx.fillText('BONUS · CV MAGANG ATS', 670, 558);
    rr(ctx, 670, 594, 324, 54, 10); ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `700 16px ${SANS}`; ctx.fillText('PUTRI MAHARANI', 688, 606);
    ctx.fillStyle = '#93C5FD'; ctx.font = `500 11px ${MONO}`; ctx.fillText('MAHASISWA AKHIR · IPK 3.91', 688, 628);
    ctx.fillStyle = '#CBD5E1';
    for (let i = 0; i < 5; i++) { rr(ctx, 670, 668 + i * 24, i === 4 ? 190 : 324, 10, 5); ctx.fill(); }

    rr(ctx, 56, 860, W - 112, 168, 24); ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('Campus & Student Pack.', 92, 892);
    ctx.fillStyle = '#93C5FD'; ctx.font = `500 19px ${SANS}`; ctx.fillText('Slide Sidang Skripsi + CV Magang ATS + Poster PPDB · PowerPoint & Canva', 92, 952);
    rr(ctx, 822, 904, 170, 72, 16); ctx.fillStyle = '#2563EB'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 20px ${SANS}`; ctx.fillText('3-IN-1', 907, 932);
    ctx.font = `700 11px ${MONO}`; ctx.fillText('PPTX + CV', 907, 956);
  }

  // 9. PACK_BIMBEL_WEBINAR — Speaker Poster + Zoom Virtual BG + Gold-Seal E-Sertifikat Bundle
  function bentoWebinarKit(ctx, W, H, cfg, bgImg) {
    ctx.fillStyle = '#0B0F1A'; ctx.fillRect(0, 0, W, H);
    const gl = ctx.createRadialGradient(800, 240, 20, 800, 240, 520);
    gl.addColorStop(0, 'rgba(212,184,134,0.22)'); gl.addColorStop(1, 'rgba(212,184,134,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(255,255,255,0.06)', 28);

    const p1 = drawPill(ctx, 56, 46, 'SEMINAR · UTBK · BOOTCAMP', '#D4B886', '#0B0F1A');
    drawPill(ctx, 56 + p1 + 14, 46, 'POSTER + ZOOM BG + E-SERTIFIKAT', 'rgba(255,255,255,0.08)', '#FAF8F3', 'rgba(255,255,255,0.18)');

    // Left: Speaker Event Poster with studio atelier photo
    ctx.save();
    rr(ctx, 56, 122, 460, 710, 24); ctx.clip();
    if (!drawCover(ctx, bgImg, 56, 122, 460, 710)) { ctx.fillStyle = '#181C2A'; ctx.fillRect(56, 122, 460, 710); }
    const sg = ctx.createLinearGradient(0, 122, 0, 832);
    sg.addColorStop(0, 'rgba(11,15,26,0.55)'); sg.addColorStop(0.45, 'rgba(11,15,26,0.18)'); sg.addColorStop(1, 'rgba(11,15,26,0.95)');
    ctx.fillStyle = sg; ctx.fillRect(56, 122, 460, 710);
    ctx.restore();
    rr(ctx, 56, 122, 460, 710, 24); ctx.strokeStyle = 'rgba(212,184,134,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#D4B886'; ctx.font = `700 12px ${MONO}`; ctx.fillText('01 / POSTER PEMBICARA', 88, 154);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `400 58px ${SERIF}`; ctx.fillText('Masterclass', 88, 560);
    ctx.fillStyle = '#D4B886'; ctx.font = `italic 400 56px ${SERIF}`; ctx.fillText('Akademik 2027.', 88, 616);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `500 16px ${SANS}`; ctx.fillText('Sabtu, 18 Mei · 19.00 WIB · Live Zoom', 88, 694);
    rr(ctx, 88, 744, 224, 48, 12); ctx.fillStyle = '#D4B886'; ctx.fill();
    ctx.fillStyle = '#0B0F1A'; ctx.font = `800 14px ${MONO}`; ctx.fillText('DAFTAR GRATIS →', 114, 761);

    // Top-Right: Zoom Virtual Background 16:9 Mockup
    rr(ctx, 542, 122, 482, 320, 22); ctx.fillStyle = '#141B2D'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#60A5FA'; ctx.font = `700 12px ${MONO}`; ctx.fillText('02 / VIRTUAL BACKGROUND ZOOM 16:9', 572, 152);
    rr(ctx, 572, 192, 422, 218, 14); ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.strokeStyle = '#3B82F6'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#D4B886'; ctx.font = `700 11px ${MONO}`; ctx.fillText('WEBINAR NASIONAL · 2027', 596, 216);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 24px ${SANS}`; ctx.fillText('KAZEPLAY ACADEMY', 596, 240);
    rr(ctx, 596, 356, 118, 30, 6); ctx.fillStyle = 'rgba(59,130,246,0.28)'; ctx.fill();
    ctx.fillStyle = '#93C5FD'; ctx.font = `700 11px ${MONO}`; ctx.fillText('● LIVE 1080P', 608, 365);

    // Bottom-Right: Official E-Sertifikat Peserta Preview!
    rr(ctx, 542, 468, 482, 364, 22); ctx.fillStyle = '#FAF8F3'; ctx.fill();
    ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(154,118,64,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(560, 486, 446, 328);
    ctx.fillStyle = '#9A7640'; ctx.font = `700 11.5px ${MONO}`; ctx.fillText('03 / E-SERTIFIKAT PESERTA RESMI', 584, 508);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A'; ctx.font = `700 13px ${MONO}`; ctx.fillText('CERTIFICATE OF ACHIEVEMENT', 783, 558);
    ctx.fillStyle = '#0F172A'; ctx.font = `italic 400 44px ${SERIF}`; ctx.fillText('dr. Nadia Pratiwi', 783, 594);
    ctx.fillStyle = '#9A7640'; ctx.fillRect(683, 650, 200, 2);
    ctx.fillStyle = '#475569'; ctx.font = `500 13px ${SANS}`; ctx.fillText('Telah menyelesaikan Masterclass Akademik & UTBK 2027', 783, 668);
    // Gold Seal Emblem
    ctx.beginPath(); ctx.arc(932, 744, 34, 0, Math.PI * 2); ctx.fillStyle = '#D4B886'; ctx.fill();
    drawIconCheck(ctx, 932, 744, 18, '#0B0F1A', '#D4B886');
    ctx.textAlign = 'left'; ctx.fillStyle = '#0F172A'; ctx.font = `italic 400 24px ${SERIF}`; ctx.fillText('Ketua Panitia', 588, 728);
    ctx.fillStyle = '#64748B'; ctx.font = `600 10px ${MONO}`; ctx.fillText('QR VERIFIED · MASS PDF READY', 588, 764);

    ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('Bimbel & Webinar Kit.', 56, 874);
    ctx.fillStyle = '#94A3B8'; ctx.font = `500 19px ${SANS}`; ctx.fillText('Poster Pembicara + Zoom Background + E-Sertifikat Massal Otomatis', 56, 932);
    ctx.fillStyle = '#D4B886'; ctx.fillRect(56, 988, W - 112, 2);
    ctx.fillStyle = '#FAF8F3'; ctx.font = `700 13.5px ${MONO}`; ctx.fillText('KAZEPLAY ACADEMY SUITE', 56, 1010);
    ctx.textAlign = 'right'; ctx.fillStyle = '#D4B886'; ctx.fillText('POSTER · ZOOM BG · E-SERTIFIKAT · PPTX', W - 56, 1010);
  }

  // 10. PACK_AGENCY_WHITELABEL — 3-Device B2B White-Label Studio Showcase (0% Branding!)
  function bentoAgencyWl(ctx, W, H, cfg, bgImg) {
    ctx.fillStyle = '#090A0E'; ctx.fillRect(0, 0, W, H);
    const gl = ctx.createRadialGradient(540, 320, 40, 540, 320, 560);
    gl.addColorStop(0, 'rgba(212,184,134,0.18)'); gl.addColorStop(1, 'rgba(212,184,134,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(255,255,255,0.055)', 28);

    const p1 = drawPill(ctx, 56, 46, 'B2B AGENCY · 0% WATERMARK', '#D4B886', '#090A0E');
    drawPill(ctx, 56 + p1 + 14, 46, 'JUAL ULANG UNLIMITED KLIEN', 'rgba(255,255,255,0.07)', '#FAF8F3', 'rgba(212,184,134,0.38)');

    // Left Tile: Physical Black Linen Hardcover Dossier Photo
    ctx.save();
    rr(ctx, 56, 122, 460, 440, 24); ctx.clip();
    drawCover(ctx, bgImg, 56, 122, 460, 440);
    const dg = ctx.createLinearGradient(0, 122, 0, 562);
    dg.addColorStop(0, 'rgba(9,10,14,0.2)'); dg.addColorStop(1, 'rgba(9,10,14,0.86)');
    ctx.fillStyle = dg; ctx.fillRect(56, 122, 460, 440);
    ctx.restore();
    rr(ctx, 56, 122, 460, 440, 24); ctx.strokeStyle = 'rgba(212,184,134,0.36)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#D4B886'; ctx.font = `700 12px ${MONO}`; ctx.fillText('01 / ATAS NAMA AGENSIMU SENDIRI', 86, 456);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `400 44px ${SERIF}`; ctx.fillText('Zero Footer Branding.', 86, 486);

    // Right Tile: Live Multi-Device Profit Simulator (/u, /m, PDF Klien)
    rr(ctx, 542, 122, 482, 440, 24); ctx.fillStyle = '#12141C'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#10B981'; ctx.font = `700 12px ${MONO}`; ctx.fillText('02 / SIMULASI PROFIT AGENSI & WO', 572, 152);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 32px ${SANS}`; ctx.fillText('Modal 149rb → Cuan Jutaan', 572, 182);
    const rev = [
      ['Undangan Web /u Klien', 'Jual Rp 250rb / pasang', '0% Footer KazePlay'],
      ['QR Menu Kafe /m Live', 'Jual Rp 450rb / kafe', 'Custom Logo Kafe'],
      ['Paket Feed UMKM 30H', 'Jual Rp 1,5 Jt / bulan', 'Export Canva .PPTX'],
    ];
    rev.forEach(([t, p, s], i) => {
      const y = 244 + i * 96;
      rr(ctx, 572, y, 422, 82, 16); ctx.fillStyle = '#1B1F2B'; ctx.fill();
      ctx.strokeStyle = 'rgba(212,184,134,0.22)'; ctx.lineWidth = 1; ctx.stroke();
      drawIconCheck(ctx, 602, y + 41, 13, '#D4B886', '#090A0E');
      ctx.fillStyle = '#FFFFFF'; ctx.font = `700 16px ${SANS}`; ctx.fillText(t, 628, y + 18);
      ctx.fillStyle = '#D4B886'; ctx.font = `700 14px ${MONO}`; ctx.fillText(p + '  ·  ' + s, 628, y + 46);
    });

    // Wide Mid Bento Strip: 3 White-Label Guarantees
    [['0% FOOTER', 'Bebas logo di /u, /m & PDF'], ['UNLIMITED KLIEN', 'Tanpa bagi hasil / royalti'], ['30 HARI PENUH', 'Akses 42+ Kit & 9 Pro Tools']].forEach(([k, v], i) => {
      const bx = 56 + i * 330;
      rr(ctx, bx, 588, 308, 126, 20); ctx.fillStyle = '#141722'; ctx.fill();
      ctx.strokeStyle = 'rgba(212,184,134,0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#D4B886'; ctx.font = `800 22px ${MONO}`; ctx.fillText(k, bx + 24, 616);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 15px ${SANS}`; ctx.fillText(v, bx + 24, 656);
    });

    // Bottom Executive Bar
    rr(ctx, 56, 744, W - 112, 282, 26); ctx.fillStyle = '#13151F'; ctx.fill();
    ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#D4B886'; ctx.font = `700 13px ${MONO}`; ctx.fillText('KAZEPLAY AGENCY WHITE-LABEL PASS', 92, 778);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 46px ${SANS}`; ctx.fillText('Studio Kamu. Tanpa Branding.', 92, 814);
    ctx.fillStyle = '#94A3B8'; ctx.font = `500 20px ${SANS}`; ctx.fillText('Dibangun khusus untuk Agensi Kreatif, Wedding Organizer, Percetakan & Freelancer.', 92, 878);
    rr(ctx, 92, 934, 344, 62, 14); ctx.fillStyle = '#D4B886'; ctx.fill();
    ctx.fillStyle = '#090A0E'; ctx.font = `800 24px ${SANS}`; ctx.fillText('Rp 149.000 / 30 Hari', 124, 952);
    ctx.textAlign = 'right'; ctx.fillStyle = '#E2E8F0'; ctx.font = `700 14px ${MONO}`; ctx.fillText('TANPA AUTO-DEBIT · LISENSI KOMERSIAL B2B', W - 92, 958);
  }

  // 11. PACK_SULTAN_ALL_ACCESS — Apple Keynote All-In-One Ecosystem Bento Showcase!
  function bentoProPass(ctx, W, H, cfg, bgImg) {
    ctx.fillStyle = '#070B09'; ctx.fillRect(0, 0, W, H);
    const gl = ctx.createRadialGradient(780, 260, 40, 780, 260, 560);
    gl.addColorStop(0, 'rgba(16,185,129,0.28)'); gl.addColorStop(1, 'rgba(16,185,129,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(255,255,255,0.055)', 28);

    const p1 = drawPill(ctx, 56, 46, 'PALING HEMAT · ALL-IN-ONE PASS', '#10B981', '#052E16');
    drawPill(ctx, 56 + p1 + 14, 46, 'HEMAT 94% DARI BELI SATUAN', 'rgba(255,255,255,0.08)', '#ECFDF5', 'rgba(16,185,129,0.4)');

    // Hero Metric Bento Tiles (4 Giant Pillars!)
    const tiles = [
      ['42+', 'Template Desain Kelas Korporat', 'UMKM, Karier, Pitch Deck & 17 Event ID', '#0D261C', '#10B981', 56, 122, 470, 270],
      ['9 PRO', 'Alat Otomatisasi Bisnis', 'CV ATS, QR Menu, Undangan /u & Sertifikat', '#111622', '#60A5FA', 550, 122, 474, 270],
      ['4 WEB', 'Website Live Siap Online', 'Kafe, Portofolio, Esports & Link-in-Bio', '#1A1510', '#F59E0B', 56, 416, 470, 270],
    ];
    tiles.forEach(([num, h1, h2, bgc, acc, x, y, w, h]) => {
      rr(ctx, x, y, w, h, 24); ctx.fillStyle = bgc; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = acc; ctx.font = `800 68px ${SYNE}`; ctx.fillText(num, x + 32, y + 32);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 24px ${SANS}`; ctx.fillText(h1, x + 32, y + 132);
      ctx.fillStyle = '#94A3B8'; ctx.font = `500 16px ${SANS}`; ctx.fillText(h2, x + 32, y + 174);
      ctx.fillStyle = acc; ctx.fillRect(x + 32, y + 228, 72, 4);
    });

    // Bottom-Right Sculptural Emerald Prism Artwork Tile
    ctx.save();
    rr(ctx, 550, 416, 474, 270, 24); ctx.clip();
    drawCover(ctx, bgImg, 550, 416, 474, 270);
    const pg = ctx.createLinearGradient(550, 416, 550, 686);
    pg.addColorStop(0, 'rgba(7,11,9,0.12)'); pg.addColorStop(1, 'rgba(7,11,9,0.88)');
    ctx.fillStyle = pg; ctx.fillRect(550, 416, 474, 270);
    ctx.restore();
    rr(ctx, 550, 416, 474, 270, 24); ctx.strokeStyle = 'rgba(16,185,129,0.45)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#D4B886'; ctx.font = `700 12px ${MONO}`; ctx.fillText('CROSS-DEVICE · HP & LAPTOP', 582, 594);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `400 36px ${SERIF}`; ctx.fillText('Satu Kunci. Semua Terbuka.', 582, 620);

    // Bottom Pricing Hero Dock
    rr(ctx, 56, 718, W - 112, 306, 28); ctx.fillStyle = '#0F1A15'; ctx.fill();
    ctx.strokeStyle = '#10B981'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#6EE7B7'; ctx.font = `700 13px ${MONO}`; ctx.fillText('KAZEPLAY PRO PASS · 30 HARI PENUH', 92, 754);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 50px ${SANS}`; ctx.fillText('Satu akses. Tiga puluh hari.', 92, 790);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${SANS}`; ctx.fillText('Export PNG/PDF Ultra HD + Canva Editable (.PPTX) tanpa batas & tanpa auto-debit.', 92, 862);
    rr(ctx, 92, 924, 336, 68, 16); ctx.fillStyle = '#10B981'; ctx.fill();
    ctx.fillStyle = '#052E16'; ctx.font = `800 28px ${SANS}`; ctx.fillText('Rp 49.000 / 30H', 132, 942);
    ctx.textAlign = 'right'; ctx.fillStyle = '#A7F3D0'; ctx.font = `700 14px ${MONO}`; ctx.fillText('TANPA LANGGANAN OTOMATIS · QRIS INSTAN', W - 92, 954);
  }

  // 12. PACK_FREE_STARTER — Interactive Free Studio Specimen Card (0% Watermark!)
  function bentoFreeStarter(ctx, W, H, cfg, bgImg) {
    ctx.fillStyle = '#FAF8F3'; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, 'rgba(18,60,45,0.06)', 24);
    const p1 = drawPill(ctx, 56, 46, 'GRATIS RP 0 · TANPA LOGIN', '#123C2D', '#FFFFFF');
    drawPill(ctx, 56 + p1 + 14, 46, '0% WATERMARK · TEST DRIVE', '#DCFCE7', '#166534', '#86EFAC');

    // Left: Real Tactile Linen Book Photo
    ctx.save();
    rr(ctx, 56, 122, 480, 700, 24); ctx.clip();
    drawCover(ctx, bgImg, 56, 122, 480, 700);
    ctx.restore();
    rr(ctx, 56, 122, 480, 700, 24); ctx.strokeStyle = 'rgba(18,60,45,0.18)'; ctx.lineWidth = 1.5; ctx.stroke();

    // Right: Interactive Browser Studio Capabilities Checklist
    rr(ctx, 560, 122, 464, 700, 24); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#E5E0D5'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#123C2D'; ctx.font = `700 12px ${MONO}`; ctx.fillText('00 / OPEN STUDIO SPECIMEN', 592, 156);
    ctx.fillStyle = '#0F172A'; ctx.font = `400 60px ${SERIF}`; ctx.fillText('Buktikan', 592, 194);
    ctx.fillStyle = '#123C2D'; ctx.font = `italic 400 60px ${SERIF}`; ctx.fillText('Sendiri.', 592, 254);
    ctx.fillStyle = '#475569'; ctx.font = `500 17px ${SANS}`;
    ctx.fillText('Coba langsung Studio Editor KAZEPLAY', 592, 336);
    ctx.fillText('di browser HP atau Laptop tanpa bayar.', 592, 362);

    const perks = [
      ['Edit Teks, Logo & Warna Live', 'Langsung di browser tanpa install app'],
      ['Export PNG HD 0% Watermark', 'Siap langsung posting ke Instagram'],
      ['Download Canva Editable .PPTX', 'Semua layer teks & bentuk bisa diedit'],
      ['Brand Spec Sheet HEX/CMYK', 'Standar panduan warna korporat'],
    ];
    perks.forEach(([t, s], i) => {
      const y = 426 + i * 86;
      drawIconCheck(ctx, 608, y + 18, 13, '#123C2D', '#FFFFFF');
      ctx.fillStyle = '#0F172A'; ctx.font = `700 16px ${SANS}`; ctx.fillText(t, 634, y + 2);
      ctx.fillStyle = '#64748B'; ctx.font = `500 13.5px ${SANS}`; ctx.fillText(s, 634, y + 26);
    });

    rr(ctx, 56, 854, W - 112, 174, 24); ctx.fillStyle = '#123C2D'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 42px ${SANS}`; ctx.fillText('Starter Edition Gratis.', 92, 886);
    ctx.fillStyle = '#BBF7D0'; ctx.font = `500 19px ${SANS}`; ctx.fillText('Uji seluruh fitur editor & export Canva gratis sebelum upgrade!', 92, 946);
    rr(ctx, 824, 902, 168, 74, 16); ctx.fillStyle = '#FAF8F3'; ctx.fill();
    ctx.fillStyle = '#123C2D'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 26px ${SANS}`; ctx.fillText('RP 0', 908, 930);
    ctx.font = `700 11px ${MONO}`; ctx.fillText('COBA SEKARANG', 908, 956);
  }

  // ==================== MULTI-FORMAT GALLERY BUNDLE WRAPPER (21 EVENT, INVITATION & NICHE SKUS!) ====================
  // Unites: Real Studio Fine-Art Photography (Feed 1:1) + Matching Vertical Mobile Story (9:16) + Value Pills + Philosophy/Color Bar!
  function renderMultiFormatBundle(ctx, W, H, cfg, bgImg, logoImg, meta, renderCoreFn) {
    const isDark = meta.movement === 'chiaroscuro_bleed' || meta.movement === 'kinetic_impact' || Boolean(meta.dark) || (meta.paper && parseInt(meta.paper.slice(1, 3), 16) < 120);
    const stageBg = isDark ? '#0B0C10' : '#F3F1EC';
    const ink = isDark ? '#FAF9F6' : '#111318';
    const muted = isDark ? '#9CA3AF' : '#57534E';
    const acc = (cfg && cfg.accentTouched && cfg.accent) ? cfg.accent : (meta.acc || '#D4B886');

    ctx.fillStyle = stageBg;
    ctx.fillRect(0, 0, W, H);
    // Atmospheric accent studio bloom
    const glow = ctx.createRadialGradient(340, 440, 40, 340, 440, 560);
    glow.addColorStop(0, isDark ? 'rgba(212,184,134,0.16)' : 'rgba(154,118,64,0.10)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, W, H, isDark ? 'rgba(255,255,255,0.05)' : 'rgba(17,19,24,0.055)', 26);

    // Top Startup Multi-Format Value Pills (instant clarity in <0.5s!)
    const pillText = meta.bundleTag || 'FEED 1:1 · STORY 9:16 · POSTER A4';
    const p1 = drawPill(ctx, 48, 38, pillText, isDark ? 'rgba(255,255,255,0.08)' : '#111318', '#FAF9F6', isDark ? 'rgba(255,255,255,0.16)' : null, 13);
    drawPill(ctx, 48 + p1 + 12, 38, 'CANVA EDITABLE', acc, isDark && acc !== '#EF4444' && acc !== '#E11D48' && acc !== '#DC2626' ? '#0B0C10' : '#FFFFFF', null, 13);

    // 1. RIGHT FLOATING 9:16 VERTICAL STORY / MOBILE PHONE PREVIEW (behind & overlapping slightly for 3D depth!)
    const mx = 716, my = 122, mw = 316, mh = 640;
    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.65)' : 'rgba(15,23,42,0.22)';
    ctx.shadowBlur = 46; ctx.shadowOffsetY = 22;
    rr(ctx, mx, my, mw, mh, 38); ctx.fillStyle = '#111318'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(17,19,24,0.26)'; ctx.lineWidth = 2.5; ctx.stroke();

    // Inner 9:16 Screen Viewport
    rr(ctx, mx + 12, my + 12, mw - 24, mh - 24, 28); ctx.clip();
    if (!drawCover(ctx, bgImg, mx + 12, my + 12, mw - 24, mh - 24)) {
      ctx.fillStyle = meta.bg || '#141418'; ctx.fillRect(mx + 12, my + 12, mw - 24, mh - 24);
    }
    const mg = ctx.createLinearGradient(0, my + 12, 0, my + mh - 12);
    mg.addColorStop(0, 'rgba(8,8,10,0.60)'); mg.addColorStop(0.35, 'rgba(8,8,10,0.12)');
    mg.addColorStop(0.68, 'rgba(8,8,10,0.45)'); mg.addColorStop(1, 'rgba(8,8,10,0.94)');
    ctx.fillStyle = mg; ctx.fillRect(mx + 12, my + 12, mw - 24, mh - 24);

    // Dynamic Island + Story Progress Bars
    rr(ctx, mx + mw / 2 - 36, my + 24, 72, 16, 8); ctx.fillStyle = '#000000'; ctx.fill();
    for (let i = 0; i < 3; i++) {
      rr(ctx, mx + 26 + i * 90, my + 52, 82, 3, 2);
      ctx.fillStyle = i === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.34)'; ctx.fill();
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = acc; ctx.font = `700 10.5px ${MONO}`; ctx.fillText('9:16 STORY / REELS', mx + 28, my + 70);
    const shortTitle = String(meta.defTitle || '').replace(/\n/g, ' ').trim();
    ctx.fillStyle = '#FAF9F6';
    const mMaxW = mw - 56;
    const isKin = meta.movement === 'kinetic_impact';
    ctx.font = isKin ? `800 24px ${SYNE}` : `italic 400 34px ${SERIF}`;
    const mLines = wrapSimple(ctx, shortTitle, mMaxW, 2);
    mLines.forEach((ln, i) => {
      let sz = isKin ? 24 : 34;
      while (sz > 16) {
        ctx.font = isKin ? `800 ${sz}px ${SYNE}` : `italic 400 ${sz}px ${SERIF}`;
        if (ctx.measureText(ln).width <= mMaxW) break;
        sz -= 1;
      }
      ctx.fillText(ln, mx + 28, my + 464 + i * (isKin ? 30 : 38));
    });
    rr(ctx, mx + 28, my + 558, mw - 56, 44, 22); ctx.fillStyle = acc; ctx.fill();
    ctx.fillStyle = (acc === '#EF4444' || acc === '#E11D48' || acc === '#DC2626' || acc === '#B54A28' || acc === '#9A7640') ? '#FFFFFF' : '#0B0C10';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 12px ${MONO}`; ctx.fillText('SWIPE · EDIT DI CANVA →', mx + mw / 2, my + 580);
    ctx.restore();

    // 2. HERO LEFT 1:1 MASTER ARTWORK CARD (rendered at crisp 1080x1080 offscreen & mounted with museum shadow!)
    const hx = 48, hy = 112, hSize = 682;
    let off = null;
    if (typeof document !== 'undefined') {
      off = document.createElement('canvas');
      off.width = 1080; off.height = 1080;
      const octx = off.getContext('2d');
      renderCoreFn(octx, 1080, 1080, cfg, bgImg, logoImg, {}, meta);
    }
    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.72)' : 'rgba(15,23,42,0.24)';
    ctx.shadowBlur = 50; ctx.shadowOffsetY = 24;
    rr(ctx, hx, hy, hSize, hSize, 22); ctx.fillStyle = '#0E0E10'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.clip();
    if (off) ctx.drawImage(off, hx, hy, hSize, hSize);
    ctx.restore();
    rr(ctx, hx, hy, hSize, hSize, 22);
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,19,24,0.14)'; ctx.lineWidth = 1.6; ctx.stroke();

    // 3. BOTTOM CORPORATE PHILOSOPHY + COLOR SYSTEM + DELIVERABLES DOCK (Soul + Corporate + Market!)
    const dy = 824, dh = 212;
    rr(ctx, 48, dy, W - 96, dh, 22);
    ctx.fillStyle = isDark ? '#12141B' : '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.11)' : 'rgba(17,19,24,0.10)'; ctx.lineWidth = 1.5; ctx.stroke();

    // Left accent spine
    rr(ctx, 48, dy, 7, dh, [22, 0, 0, 22]); ctx.fillStyle = acc; ctx.fill();

    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = acc; ctx.font = `700 12.5px ${MONO}`;
    ctx.fillText(String(meta.agencyRef || 'CORPORATE EDITORIAL EDITION').toUpperCase(), 80, dy + 24);

    ctx.fillStyle = ink; ctx.font = `800 34px ${SANS}`;
    const dockTitle = String(meta.defTitle || '').replace(/\n/g, ' ').trim();
    ctx.fillText(dockTitle, 80, dy + 48);

    // Philosophy line (keeps the soul & design meaning visible right on the storefront!)
    ctx.fillStyle = muted; ctx.font = `500 16.5px ${SANS}`;
    const philClean = String(meta.philosophy || meta.defSub || '').replace(/\*/g, '');
    wrapSimple(ctx, philClean, 700, 2).forEach((ln, i) => ctx.fillText(ln, 80, dy + 96 + i * 24));

    // Bottom spec strip inside dock (Color Swatches + Format Deliverables)
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(17,19,24,0.09)';
    ctx.fillRect(80, dy + 156, W - 160, 1.2);
    drawSwatches(ctx, 80, dy + 172, meta.palette || ['#0E0E10', acc, '#FAF8F3'], 15);
    ctx.fillStyle = muted; ctx.font = `700 12px ${MONO}`;
    ctx.fillText('HEX · CMYK SPEC INCLUDED', 176, dy + 174);
    ctx.textAlign = 'right'; ctx.fillStyle = acc; ctx.font = `700 12.5px ${MONO}`;
    ctx.fillText(String(meta.defCta || 'IG FEED · STORY · PPTX').toUpperCase().slice(0, 44), W - 80, dy + 174);

    // Right mini format badge inside dock
    rr(ctx, W - 240, dy + 32, 160, 92, 16);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.05)' : '#F8F7F4'; ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#E5E2DA'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ink; ctx.font = `800 22px ${SANS}`; ctx.fillText('4 FORMAT', W - 160, dy + 64);
    ctx.fillStyle = acc; ctx.font = `700 11px ${MONO}`; ctx.fillText('1:1 · 9:16 · A4 · PPTX', W - 160, dy + 94);
  }

  root.KazeFineArtBento = {
    renderers: {
      bento_cv_ats: bentoCvAts,
      bento_pitch_deck: bentoPitchDeck,
      bento_brand_kit: bentoBrandKit,
      bento_budget_planner: bentoBudgetPlanner,
      bento_shopee_frame: bentoShopeeFrame,
      bento_youtube_ctr: bentoYoutubeCtr,
      bento_worksheet_kids: bentoWorksheetKids,
      bento_student_ppt: bentoStudentPpt,
      bento_webinar_kit: bentoWebinarKit,
      bento_agency_wl: bentoAgencyWl,
      bento_pro_pass: bentoProPass,
      bento_free_starter: bentoFreeStarter,
    },
    renderMultiFormatBundle,
  };
})(typeof window !== 'undefined' ? window : globalThis);
