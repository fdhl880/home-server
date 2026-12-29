// KAZEPLAY Dedicated Interactive Philosophy Exhibition Engine (`web/filosofi.js`)
// Drives:
//   - Hero Interactive Split-Prism Kinetic Canvas (60fps tactile spring morph)
//   - 6 Live Animated Geometric Principle Studios (Paul Rand, Saul Bass, Vignelli, Paula Scher, Dieter Rams, Nusantara Print)
//   - 42-Artwork Curatorial Explorer backed 1-to-1 by `window.KazeCorporateSpecs` & `/static_catalog.json`
(function () {
  const HELV = '"Inter", "Helvetica Neue", Arial, sans-serif';
  const ANTON = '"Anton", sans-serif';
  const SERIF = '"Instrument Serif", Georgia, serif';
  const MONO = '"JetBrains Mono", monospace';

  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ==================== 1. HERO SPLIT-PRISM INTERACTIVE KINETIC CANVAS ====================
  let heroMode = 0;
  let heroMorph = 0;
  let heroTarget = 0;
  const HERO_MODES = ['MODULAR SPLIT-PRISM', 'SWISS RULE ALIGNMENT', 'NUSANTARA HORIZON'];

  function drawHeroStage(t) {
    const cv = document.getElementById('heroKineticCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    heroMorph += (heroTarget - heroMorph) * 0.085;

    ctx.fillStyle = '#F4EFE6'; ctx.fillRect(0, 0, W, H);
    // Subtle architectural registration lines
    ctx.strokeStyle = 'rgba(20,20,19,0.12)'; ctx.lineWidth = 1;
    for (let x = 95; x < W; x += 95) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 90; y < H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const breath = Math.sin(t * 1.6) * 8;
    const m = heroMode % 3;

    // 4 Pantone architectural blocks morphing smoothly between 3 visual philosophies
    const layouts = [
      // Mode 0: Paul Rand Modular Identity Blocks + Split-Prism K
      [[42, 42, 310, 320, '#141413'], [372, 42, 346, 150, '#B84224'], [372, 212, 162, 150, '#1B4965'], [554, 212, 164, 150, '#E3A82B']],
      // Mode 1: Vignelli Strict Vertical Columns
      [[42, 42, 180, 320, '#141413'], [240, 42, 150, 320, '#B84224'], [408, 42, 146, 320, '#1B4965'], [572, 42, 146, 320, '#E3A82B']],
      // Mode 2: Nusantara Horizon Stacked Strata
      [[42, 42, 676, 86, '#14213D'], [42, 144, 440, 102, '#C8553D'], [500, 144, 218, 102, '#E3A82B'], [42, 262, 676, 100, '#0D2B22']],
    ];
    const target = layouts[m];
    target.forEach(([x, y, w, h, col], i) => {
      const wave = Math.sin(t * 1.8 + i * 1.1) * 4;
      ctx.fillStyle = col;
      ctx.fillRect(x, y + wave * 0.5, w, h);
    });

    // Exact Official Full-White KAZEPLAY Logo (Pixar Hop + Squash/Stretch!) inside primary dark block!
    ctx.save();
    if (m === 0) {
      ctx.translate(197, 202);
      ctx.scale(2.55, 2.55);
      ctx.translate(-50, -50);
      ctx.fillStyle = '#FFFFFF';
      const lt = ((t % 3.2) + 3.2) % 3.2;
      const pBump = (lt > 0.6 && lt < 0.95) ? Math.sin(((lt - 0.6) / 0.35) * Math.PI * 2) * 0.07 : 0;
      ctx.save(); ctx.translate(28.75, 78); ctx.scale(1 + pBump, 1 - pBump); ctx.translate(-28.75, -78);
      ctx.fillRect(22.5, 22, 12.5, 56); ctx.restore();
      ctx.save(); ctx.translate(56 - pBump * 20, 50); ctx.scale(1 - pBump * 0.5, 1 + pBump * 0.5); ctx.translate(-56, -50);
      ctx.beginPath(); ctx.moveTo(62, 22); ctx.lineTo(77.5, 22); ctx.lineTo(56.8, 50); ctx.lineTo(77.5, 78); ctx.lineTo(62, 78); ctx.lineTo(41.3, 50); ctx.closePath(); ctx.fill(); ctx.restore();
      let tx = 0, ty = 0, tsx = 1, tsy = 1, trot = 0;
      if (lt < 0.62) { const p = lt / 0.62; tx = lerp(14, 0, p); ty = -Math.sin(p * Math.PI) * 14; tsx = p > 0.8 ? 1.2 : 0.88; tsy = p > 0.8 ? 0.8 : 1.16; trot = -Math.sin(p * Math.PI) * 0.22; }
      else if (lt < 0.96) { const p = (lt - 0.62) / 0.34; const w = Math.sin(p * Math.PI * 2) * (1 - p); tsx = 1 + w * 0.2; tsy = 1 - w * 0.18; }
      ctx.save(); ctx.translate(71.5 + tx, 50 + ty); ctx.rotate(trot); ctx.scale(tsx, tsy); ctx.translate(-71.5, -50);
      ctx.beginPath(); ctx.moveTo(66.8, 41.2); ctx.lineTo(77.5, 50); ctx.lineTo(66.8, 58.8); ctx.closePath(); ctx.fill(); ctx.restore();

      // Secondary geometric wit shapes breathing smoothly
      ctx.restore();
      ctx.save();
      ctx.fillStyle = '#F4EFE6'; ctx.fillRect(408, 72, 82, 88);
      ctx.fillStyle = '#141413'; ctx.fillRect(470, 72, 82, 88);
      const eyeX = 636 + Math.cos(t * 1.7) * 10;
      ctx.beginPath(); ctx.arc(624, 116, 44, 0, Math.PI * 2); ctx.fillStyle = '#F4EFE6'; ctx.fill();
      ctx.beginPath(); ctx.arc(eyeX, 116, 17, 0, Math.PI * 2); ctx.fillStyle = '#141413'; ctx.fill();

      ctx.fillStyle = '#F4EFE6';
      ctx.beginPath(); ctx.moveTo(400, 336); ctx.arc(400, 336, 94, -Math.PI / 2, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E3A82B';
      ctx.beginPath(); ctx.arc(482, 256 + Math.sin(t * 2.2) * 5, 16, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#141413';
      ctx.beginPath(); ctx.moveTo(582, 240); ctx.lineTo(688, 240); ctx.lineTo(582, 336); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#B84224';
      ctx.beginPath(); ctx.arc(664, 314, 21 + Math.sin(t * 2.5) * 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (m === 1) {
      // Vignelli live axis markers & rising Swiss optical beam
      ctx.fillStyle = '#F4EFE6'; ctx.font = `800 54px ${HELV}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('01', 64, 68); ctx.fillText('02', 262, 68); ctx.fillText('03', 430, 68); ctx.fillText('04', 594, 68);
      const scanY = 170 + ((Math.sin(t * 1.6) + 1) * 0.5) * 140;
      ctx.fillStyle = '#FAF8F3'; ctx.fillRect(42, scanY, 676, 4);
      ctx.fillStyle = '#141413'; ctx.fillRect(42, scanY + 4, 676, 2);
    } else {
      // Nusantara rotating Surya rays inside horizon strata
      const cx = 609, cy = 195;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.35);
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.fillStyle = i % 2 === 0 ? '#14213D' : '#FAF8F3';
        ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(5, -38); ctx.lineTo(-5, -38); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#FAF8F3'; ctx.font = `italic 400 44px ${SERIF}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('Surya · Candi · Harmoni.', 68, 196);
    }
    ctx.restore();

    // Crisp Swiss Caption Bar below art
    ctx.fillStyle = '#141413'; ctx.fillRect(42, 392, W - 84, 5);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#141413'; ctx.font = `800 32px ${HELV}`;
    ctx.fillText(HERO_MODES[m], 42, 412);
    ctx.fillStyle = '#524E47'; ctx.font = `500 15px ${HELV}`;
    ctx.fillText('Disiplin grid Swiss · Tinta datar Pantone · Ruang negatif bernapas · 0% estetika AI.', 42, 456);
    ctx.fillStyle = '#B84224'; ctx.font = `700 11.5px ${MONO}`;
    ctx.fillText(`MODE 0${m + 1} / 03  —  KLIK KANVAS UNTUK BERPINDAH`, 42, 492);
  }

  // ==================== 2. SIX INTERACTIVE PRINCIPLE STUDIOS ====================
  let randState = 0;
  let bassPulse = 0;
  let showVignelliGrid = true;
  let scherMouse = { x: 0.5, y: 0.5 };
  let ramsSavings = 20;
  let nusantaraMode = 0; // 0 = Surya/Candi, 1 = Vesica Piscis

  function drawLabRand(t) {
    const cv = document.getElementById('labRand'); if (!cv) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    ctx.fillStyle = '#F4EFE6'; ctx.fillRect(0, 0, W, H);
    const s = randState % 3;
    const ang = t * 0.8 + s * 1.05;
    // 4 interactive Pantone blocks rearranging in rhythmic visual wit
    const colors = ['#141413', '#B84224', '#1B4965', '#E3A82B'];
    for (let i = 0; i < 4; i++) {
      const col = i % 2, row = Math.floor(i / 2);
      const bx = 56 + col * 270 + Math.sin(t * 1.4 + i + s) * 6;
      const by = 34 + row * 150 + Math.cos(t * 1.2 + i) * 4;
      ctx.fillStyle = colors[(i + s) % 4];
      ctx.fillRect(bx, by, 246, 132);
    }
    // Kinetic geometric signs inside each block
    ctx.fillStyle = '#F4EFE6';
    ctx.save(); ctx.translate(179, 100); ctx.rotate(Math.sin(ang) * 0.14);
    ctx.fillRect(-52, -40, 28, 80);
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(44, -40); ctx.lineTo(54, -40); ctx.lineTo(54, -18); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E3A82B';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(6, 0); ctx.lineTo(54, 18); ctx.lineTo(54, 40); ctx.lineTo(44, 40); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Orbiting eye motif (Block 2)
    ctx.beginPath(); ctx.arc(449, 100, 42, 0, Math.PI * 2); ctx.fillStyle = '#F4EFE6'; ctx.fill();
    ctx.beginPath(); ctx.arc(449 + Math.cos(t * 2) * 14, 100 + Math.sin(t * 2) * 8, 16, 0, Math.PI * 2); ctx.fillStyle = '#141413'; ctx.fill();

    // Rotating quarter compass arc (Block 3)
    ctx.save(); ctx.translate(179, 250); ctx.rotate(s * Math.PI / 2 + Math.sin(t) * 0.25);
    ctx.fillStyle = '#F4EFE6'; ctx.beginPath(); ctx.moveTo(-40, 40); ctx.arc(-40, 40, 82, -Math.PI / 2, 0); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Interlocking balance circle + triangle (Block 4)
    ctx.fillStyle = '#141413'; ctx.beginPath(); ctx.moveTo(366, 206); ctx.lineTo(458, 206); ctx.lineTo(366, 294); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#F4EFE6'; ctx.beginPath(); ctx.arc(504, 252, 34 + Math.sin(t * 2.4) * 4, 0, Math.PI * 2); ctx.fill();
  }

  function drawLabBass(t) {
    const cv = document.getElementById('labBass'); if (!cv) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    bassPulse *= 0.91;
    ctx.fillStyle = '#CC331E'; ctx.fillRect(0, 0, W, H);
    const beat = Math.abs(Math.sin(t * Math.PI * 2)) + bassPulse;

    // Hand-cut oblique dark stage paper block
    ctx.fillStyle = '#131211';
    ctx.beginPath(); ctx.moveTo(36, 36); ctx.lineTo(318, 26); ctx.lineTo(302, 232); ctx.lineTo(48, 244); ctx.closePath(); ctx.fill();

    // Hand-cut bone cutout with live dancing acoustic bars!
    ctx.fillStyle = '#F3ECE0';
    ctx.beginPath(); ctx.moveTo(340, 42); ctx.lineTo(604, 30); ctx.lineTo(592, 248); ctx.lineTo(328, 236); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#131211';
    ctx.beginPath(); ctx.moveTo(362, 128); ctx.lineTo(436, 78); ctx.lineTo(440, 204); ctx.lineTo(360, 166); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const h = 48 + Math.abs(Math.sin(t * 4.2 + i * 0.9 + bassPulse * 4)) * 92;
      ctx.fillStyle = i === 1 ? '#CC331E' : '#131211';
      ctx.fillRect(458 + i * 32, 142 - h / 2, 18, h);
    }

    // Psycho-inspired horizontal sliced kinetic typography at bottom!
    const sliceShift = Math.sin(t * 2.5) * 10 + bassPulse * 24;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 252, W, 42); ctx.clip();
    ctx.fillStyle = '#131211'; ctx.font = `400 84px ${ANTON}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('CUT-PAPER KINETIC', W / 2 - sliceShift, 254);
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 294, W, 56); ctx.clip();
    ctx.fillStyle = '#F3ECE0'; ctx.font = `400 84px ${ANTON}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('CUT-PAPER KINETIC', W / 2 + sliceShift, 254);
    ctx.restore();

    // Tilted cadmium rhythm stamp
    ctx.save(); ctx.translate(176, 134); ctx.rotate(-0.07 + beat * 0.03);
    ctx.fillStyle = '#F0B418'; ctx.fillRect(-108, -42, 216, 84);
    ctx.fillStyle = '#131211'; ctx.font = `800 18px ${HELV}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('120 BPM · LIVE CUT', 0, 0);
    ctx.restore();
  }

  function drawLabVignelli(t) {
    const cv = document.getElementById('labVignelli'); if (!cv) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    ctx.fillStyle = '#F6F4EE'; ctx.fillRect(0, 0, W, H);
    // Left deep slate spine + crimson optical rail
    ctx.fillStyle = '#161922'; ctx.fillRect(0, 0, 176, H);
    ctx.fillStyle = '#C42525'; ctx.fillRect(176, 0, 8, H);

    if (showVignelliGrid) {
      ctx.strokeStyle = 'rgba(196,37,37,0.22)'; ctx.lineWidth = 1;
      for (let c = 1; c < 6; c++) { const gx = 184 + (W - 184) * (c / 6); ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let r = 1; r < 6; r++) { const gy = H * (r / 6); ctx.beginPath(); ctx.moveTo(184, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    }

    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#F6F4EE'; ctx.font = `800 28px ${HELV}`; ctx.fillText('UNI', 26, 34); ctx.fillText('GRID.', 26, 66);
    ctx.fillStyle = '#C42525'; ctx.fillRect(26, 108, 46, 4);
    ctx.fillStyle = '#B8B4AA'; ctx.font = `700 10px ${MONO}`;
    ['01 SPINE', '02 RAIL', '03 COLUMNS', '04 CLARITY'].forEach((s, i) => ctx.fillText(s, 26, 130 + i * 24));

    // Animated rising ROI monolith columns locked to strict Unigrid columns
    const phase = (Math.sin(t * 1.4) + 1) * 0.5;
    const bars = [
      [216, 118, 86 + phase * 32, '#161922', '01 AUDIENS', '120K+'],
      [352, 118, 138 + phase * 42, '#1D4ED8', '02 EXPOSURE', '3.4×'],
      [488, 120, 184 + phase * 52, '#D97706', '03 ROI', '+284%'],
    ];
    bars.forEach(([x, w, h, c, lbl, val]) => {
      ctx.fillStyle = c; ctx.fillRect(x, 326 - h, w, h);
      ctx.fillStyle = 'rgba(246,244,238,0.82)'; ctx.font = `700 9.5px ${MONO}`; ctx.fillText(lbl, x + 12, 326 - h + 12);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `800 26px ${HELV}`; ctx.fillText(val, x + 12, 326 - h + 30);
    });
    ctx.fillStyle = '#161922'; ctx.fillRect(216, 326, 392, 4);
    ctx.font = `800 20px ${HELV}`; ctx.fillText('Arsitektur Baca 6 Detik.', 216, 28);
  }

  function drawLabScher(t) {
    const cv = document.getElementById('labScher'); if (!cv) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    const mx = (scherMouse.x - 0.5) * 44;
    const my = (scherMouse.y - 0.5) * 24;
    ctx.fillStyle = '#0E0F12'; ctx.fillRect(0, 0, W, H);

    // Bold diagonal Paula Scher architecture plane shifting smoothly with mouse/time
    ctx.fillStyle = '#DF3C1F';
    ctx.beginPath(); ctx.moveTo(0, 120 + my); ctx.lineTo(W, 64 - my); ctx.lineTo(W, 250 - my); ctx.lineTo(0, 308 + my); ctx.closePath(); ctx.fill();

    // Sagmeister Horizon-Split Monumental Typography
    ctx.save(); ctx.translate(W / 2 + mx * 0.6, H / 2); ctx.rotate(-0.08 + (scherMouse.x - 0.5) * 0.08);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F2BD1F'; ctx.font = `400 132px ${ANTON}`; ctx.fillText('TYPE IS', 0, -56);
    ctx.fillStyle = '#FAF8F3'; ctx.font = `400 132px ${ANTON}`; ctx.fillText('POWER.', 0, 62);
    ctx.restore();

    // Sharp champagne midnight horizon slice
    const hy = H / 2 + Math.sin(t * 1.6) * 8;
    ctx.fillStyle = '#0E0F12'; ctx.fillRect(0, hy - 9, W, 18);
    ctx.fillStyle = '#DFB96B'; ctx.fillRect(36, hy - 1.5, W - 72, 3);
    ctx.beginPath(); ctx.arc(W / 2 + mx, hy, 7, 0, Math.PI * 2); ctx.fillStyle = '#FAF8F3'; ctx.fill();
  }

  function drawLabRams(t) {
    const cv = document.getElementById('labRams'); if (!cv) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    ctx.fillStyle = '#EBE7DF'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#C2BDB2'; ctx.lineWidth = 2; ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.fillStyle = '#D9480F'; ctx.fillRect(W - 56, 36, 16, 16);

    const sav = Math.max(10, Math.min(50, Number(ramsSavings) || 20));
    const need = Math.round((100 - sav) * 0.625);
    const want = 100 - sav - need;

    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#191918'; ctx.font = `800 38px ${HELV}`;
    ctx.fillText(`${need} · ${want} · ${sav}`, 44, 42);
    ctx.fillStyle = '#57534E'; ctx.font = `600 12px ${MONO}`;
    ctx.fillText('FUNCTIONAL PROPORTION INSTRUMENT (LESS, BUT BETTER)', 44, 90);

    // Engraved linear proportional scale
    const bx = 44, by = 128, bw = W - 88, bh = 54;
    const w1 = bw * (need / 100);
    const w2 = bw * (want / 100);
    const w3 = bw - w1 - w2;
    ctx.fillStyle = '#191918'; ctx.fillRect(bx, by, w1 - 2, bh);
    ctx.fillStyle = '#7A766E'; ctx.fillRect(bx + w1 + 2, by, w2 - 4, bh);
    ctx.fillStyle = '#D9480F'; ctx.fillRect(bx + w1 + w2 + 2, by, w3 - 2, bh);

    for (let i = 0; i <= 20; i++) {
      const tx = bx + (bw / 20) * i;
      const maj = i % 5 === 0;
      ctx.fillStyle = maj ? '#191918' : '#8C8880';
      ctx.fillRect(tx, by + bh + 6, maj ? 2 : 1, maj ? 14 : 8);
    }

    // Readouts + animated active day dot on 15-day tactile bar
    const cols = [[`${need}% KEBUTUHAN`, '#191918', 44], [`${want}% GAYA HIDUP`, '#57534E', 240], [`${sav}% TABUNGAN`, '#D9480F', 436]];
    cols.forEach(([txt, c, x]) => { ctx.fillStyle = c; ctx.font = `800 12px ${MONO}`; ctx.fillText(txt, x, 214); });

    const activeIdx = Math.floor(t * 2.5) % 15;
    for (let i = 0; i < 15; i++) {
      ctx.fillStyle = i < activeIdx ? '#191918' : (i === activeIdx ? '#D9480F' : '#D6D2C9');
      ctx.fillRect(44 + i * 37.5, 256, 26, 24);
    }
    ctx.fillStyle = '#191918'; ctx.font = `700 11px ${MONO}`;
    ctx.fillText('CONSISTENCY LEDGER — HONEST LINEAR FEEDBACK', 44, 298);
  }

  function drawLabNusantara(t) {
    const cv = document.getElementById('labNusantara'); if (!cv) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    if (nusantaraMode % 2 === 0) {
      // Mode 0: Rotating 16-Ray Surya Majapahit behind Candi Bentar Gate!
      ctx.fillStyle = '#14213D'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#C8553D';
      ctx.beginPath(); ctx.moveTo(86, 330); ctx.lineTo(86, 175); ctx.arc(W / 2, 175, 234, Math.PI, 0); ctx.lineTo(W - 86, 330); ctx.closePath(); ctx.fill();

      ctx.save(); ctx.translate(W / 2, 178); ctx.rotate(t * 0.28);
      for (let i = 0; i < 16; i++) {
        ctx.rotate((Math.PI * 2) / 16);
        ctx.fillStyle = i % 2 === 0 ? '#EAB308' : '#F4E8D1';
        ctx.beginPath(); ctx.moveTo(0, -64); ctx.quadraticCurveTo(14, -108, 0, i % 2 === 0 ? -152 : -124); ctx.quadraticCurveTo(-14, -108, 0, -64); ctx.fill();
      }
      ctx.restore();

      // Parting Candi Bentar stepped silhouette
      const gap = 16 + Math.sin(t * 1.4) * 5;
      ctx.fillStyle = '#14213D';
      [-1, 1].forEach((d) => {
        ctx.beginPath();
        ctx.moveTo(W / 2 + d * gap, 330); ctx.lineTo(W / 2 + d * gap, 200);
        ctx.lineTo(W / 2 + d * (gap + 56), 200); ctx.lineTo(W / 2 + d * (gap + 56), 232);
        ctx.lineTo(W / 2 + d * (gap + 108), 232); ctx.lineTo(W / 2 + d * (gap + 108), 268);
        ctx.lineTo(W / 2 + d * (gap + 168), 268); ctx.lineTo(W / 2 + d * (gap + 168), 330);
        ctx.closePath(); ctx.fill();
      });
      ctx.beginPath(); ctx.arc(W / 2, 178, 56, 0, Math.PI * 2); ctx.fillStyle = '#14213D'; ctx.fill();
      ctx.beginPath(); ctx.arc(W / 2, 178, 48, 0, Math.PI * 2); ctx.strokeStyle = '#EAB308'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#FAF3E3'; ctx.font = `700 10px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('SURYA', W / 2, 178);
    } else {
      // Mode 1: Breathing Sacred Vesica Piscis Twin Union Circles (Undangan Nikah Philosophy!)
      ctx.fillStyle = '#F5F0E6'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#9C7A3C'; ctx.lineWidth = 2; ctx.strokeRect(22, 22, W - 44, H - 44);
      const sep = 62 + Math.sin(t * 1.6) * 14;
      const cx = W / 2, cy = H / 2 - 8, r = 112;
      ctx.strokeStyle = '#1A1816'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx - sep, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + sep, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.beginPath(); ctx.arc(cx - sep, cy, r, 0, Math.PI * 2); ctx.clip();
      ctx.beginPath(); ctx.arc(cx + sep, cy, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(156,122,60,0.24)'; ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fillStyle = '#9C7A3C'; ctx.fill();
      ctx.fillStyle = '#F5F0E6'; ctx.font = `italic 400 22px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('&', cx, cy + 1);
      ctx.fillStyle = '#1A1816'; ctx.font = `700 11px ${MONO}`; ctx.fillText('VESICA PISCIS — DUA INDIVIDU MENYATU HARMONIS', cx, H - 44);
    }
  }

  // Single lightweight 60fps RAF loop for all 7 animated geometric canvases!
  function animateAll(ms) {
    const t = ms * 0.001;
    drawHeroStage(t);
    drawLabRand(t);
    drawLabBass(t);
    drawLabVignelli(t);
    drawLabScher(t);
    drawLabRams(t);
    drawLabNusantara(t);
    requestAnimationFrame(animateAll);
  }

  // ==================== 3. INTERACTIVE 42-ARTWORK CURATORIAL EXPLORER ====================
  let ALL_ITEMS = [];
  let ACTIVE_CAT = 'ALL';
  let SELECTED_SKU = 'PACK_BRAND_KIT_UMKM';

  function mapCat(sku) {
    const s = String(sku || '');
    if (s.startsWith('PACK_WEB_')) return 'WEB';
    if (/RAMADHAN|LEBARAN|IMLEK|NEWYEAR|NATAL|DEEPAVALI|NYEPI|WAISAK|PASKAH|IDUL_ADHA|KARTINI|MERDEKA|VALENTINE|PENSI/.test(s)) return 'EVENT';
    if (/UNDANGAN|AQIQAH|ULANG_TAHUN|WISUDA/.test(s)) return 'FAMILY';
    if (/CV_ATS|STUDENT|WORKSHEET|BUDGET|BIMBEL/.test(s)) return 'CAREER';
    if (/YOUTUBE|MEDIA_KIT|ESPORTS|SHOPEE|HARBOLNAS/.test(s)) return 'CREATOR';
    return 'UMKM';
  }

  async function initExplorer() {
    const specs = (window.KazeCorporateSpecs && window.KazeCorporateSpecs.all()) || [];
    let catalogMap = {};
    try {
      const r = await fetch('/static_catalog.json');
      if (r.ok) {
        const j = await r.json();
        (j.products || []).forEach((p) => { catalogMap[String(p.sku || '').toUpperCase()] = p; });
      }
    } catch (_) {}

    ALL_ITEMS = specs.map((sp) => {
      const catProd = catalogMap[sp.sku] || {};
      return {
        ...sp,
        name: catProd.name || sp.sku.replace(/^PACK_/, '').replace(/_/g, ' '),
        artwork: `/assets/catalog/${sp.sku}.webp?v=20261229f`,
        fallbackArtwork: catProd.artwork || `/assets/catalog/${sp.sku}.webp`,
        catGroup: mapCat(sp.sku),
      };
    });

    renderExplorerGrid();
    selectArtwork(SELECTED_SKU);
  }

  function renderExplorerGrid() {
    const mount = document.getElementById('expGrid');
    if (!mount) return;
    const q = (document.getElementById('expSearch')?.value || '').trim().toLowerCase();
    const filtered = ALL_ITEMS.filter((it) => {
      if (ACTIVE_CAT !== 'ALL' && it.catGroup !== ACTIVE_CAT) return false;
      if (!q) return true;
      const hay = `${it.sku} ${it.name} ${it.agencyRef} ${it.philosophy} ${(it.palette || []).map((c) => c.name + ' ' + c.hex).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
    if (!filtered.length) {
      mount.innerHTML = `<div style="grid-column:1/-1;padding:28px;border:2px dashed var(--ink);text-align:center;" class="mono">Tidak ada karya cocok dengan pencarian "${esc(q)}".</div>`;
      return;
    }
    mount.innerHTML = filtered.map((it) => {
      const sw = (it.palette || []).slice(0, 5).map((c) => `<i style="background:${esc(c.hex)}"></i>`).join('');
      return `
        <button type="button" class="exp-item ${it.sku === SELECTED_SKU ? 'active' : ''}" data-sku="${esc(it.sku)}" onclick="window.KazeFilosofi.selectArtwork('${esc(it.sku)}')">
          <div class="exp-thumb-wrap" data-motion-sku="${esc(it.sku)}" data-motion-title="${esc(it.name)}" data-motion-unlocked="0" oncontextmenu="return false;">
            <img class="exp-thumb" src="${esc(it.artwork)}" onerror="this.onerror=null;this.src='${esc(it.fallbackArtwork)}';" alt="${esc(it.name)}" loading="lazy" draggable="false" />
            <div class="wm-guard-mesh" aria-hidden="true"></div>
          </div>
          <div class="exp-sw-strip">${sw}</div>
          <div class="exp-meta">
            <div class="exp-meta-sku">${esc(it.sku.replace(/^PACK_/, ''))}</div>
            <div class="exp-meta-name">${esc(it.name)}</div>
          </div>
        </button>`;
    }).join('');
    if (window.KazeAll42Motion && window.KazeAll42Motion.mountThumbnailGrid) {
      window.KazeAll42Motion.mountThumbnailGrid(mount);
    }
  }

  let DOSSIER_MOTION_ON = false;

  function toggleDossierMotion() {
    const item = ALL_ITEMS.find((x) => x.sku === SELECTED_SKU);
    const wrapImg = document.getElementById('dossierStaticWrap');
    const wrapMot = document.getElementById('dossierMotionWrap');
    const motCvs = document.getElementById('dossierMotionCanvas');
    const btn = document.getElementById('dossierMotionBtn');
    if (!item || !wrapImg || !wrapMot || !motCvs || !window.KazeAll42Motion) return;
    DOSSIER_MOTION_ON = !DOSSIER_MOTION_ON;
    if (DOSSIER_MOTION_ON) {
      wrapImg.style.display = 'none';
      wrapMot.style.display = 'block';
      window.KazeAll42Motion.startMiniPlayer(motCvs, item.sku, item.name, item.artwork);
      if (btn) btn.textContent = '■ Kembali ke Poster Statis';
    } else {
      window.KazeAll42Motion.stopMiniPlayer();
      wrapMot.style.display = 'none';
      wrapImg.style.display = 'block';
      if (btn) btn.textContent = '▶ Putar Motion Graphic Karya Ini';
    }
  }

  function selectArtwork(sku) {
    if (window.KazeAll42Motion) window.KazeAll42Motion.stopMiniPlayer();
    DOSSIER_MOTION_ON = false;
    const item = ALL_ITEMS.find((x) => x.sku === sku) || ALL_ITEMS[0];
    if (!item) return;
    SELECTED_SKU = item.sku;
    document.querySelectorAll('.exp-item').forEach((el) => el.classList.toggle('active', el.dataset.sku === SELECTED_SKU));

    const mount = document.getElementById('expDossier');
    if (!mount) return;
    const shapesHtml = (item.shapes || []).map((sh, i) => `
      <div class="shape-row">
        <div class="shape-idx">0${i + 1}</div>
        <div><b>${esc(sh.form)}</b><p>${esc(sh.meaning)}</p></div>
      </div>`).join('');

    const swHtml = (item.palette || []).map((sw) => `
      <div class="swatch-card" onclick="window.KazeFilosofi.copyHex('${esc(sw.hex)}', this)" title="Klik untuk salin kode warna ${esc(sw.hex)}">
        <div class="swatch-block" style="background:${esc(sw.hex)};"><span class="swatch-copy">SALIN ${esc(sw.hex)}</span></div>
        <div class="swatch-info">
          <b>${esc(sw.name)}</b>
          <div class="swatch-codes">RGB ${esc(sw.rgb)} · CMYK ${esc(sw.cmyk)}</div>
          <p>${esc(sw.psychology)}</p>
        </div>
      </div>`).join('');

    mount.innerHTML = `
      <div class="dossier-head">
        <span class="mono" style="font-size:10.5px;letter-spacing:.12em;color:#E3A82B;font-weight:700;">DOSSIER · ${esc(item.sku)}</span>
        <span class="mono" style="font-size:10px;color:#D6D2C9;">${esc(item.agencyRef)}</span>
      </div>
      <div class="dossier-body">
        <div class="dossier-top">
          <div>
            <div id="dossierStaticWrap" class="dossier-img-wrap" oncontextmenu="return false;">
              <img class="dossier-img" src="${esc(item.artwork)}" onerror="this.onerror=null;this.src='${esc(item.fallbackArtwork)}';" alt="${esc(item.name)}" draggable="false" />
              <div class="wm-guard-mesh" aria-hidden="true"></div>
            </div>
            <div id="dossierMotionWrap" style="display:none;">
              <canvas id="dossierMotionCanvas" width="420" height="420" style="width:100%;aspect-ratio:1/1;border:2px solid var(--ink);display:block;background:#141413;"></canvas>
            </div>
            <button type="button" id="dossierMotionBtn" class="phi-btn" style="width:100%;margin-top:8px;justify-content:center;font-size:10px;padding:8px 10px;" onclick="window.KazeFilosofi.toggleDossierMotion()">▶ Putar Motion Graphic Karya Ini</button>
          </div>
          <div>
            <h3 style="font-size:22px;font-weight:800;line-height:1.15;margin-bottom:8px;">${esc(item.name)}</h3>
            <p style="font-size:13.5px;color:var(--muted);line-height:1.6;">${esc(item.philosophy)}</p>
            <div style="margin-top:12px;padding:10px 12px;background:var(--paper);border-left:3px solid var(--sienna);font-size:12px;">
              <div><strong>Tipografi:</strong> ${esc(item.typography)}</div>
              <div style="margin-top:4px;"><strong>Kertas &amp; Output:</strong> ${esc(item.paperRec)}</div>
            </div>
          </div>
        </div>

        <div>
          <div class="dossier-sec-lbl">01 / ANATOMI BENTUK &amp; MAKNA SETIAP SHAPE</div>
          ${shapesHtml}
        </div>

        <div>
          <div class="dossier-sec-lbl">02 / EKOSISTEM WARNA &amp; PSIKOLOGI (KLIK UNTUK SALIN HEX)</div>
          <div class="swatch-grid">${swHtml}</div>
        </div>

        <div class="dossier-actions">
          <button type="button" class="phi-btn" onclick="KazeCorporateSpecs.downloadPng('${esc(item.sku)}', ${JSON.stringify(item.name)})">⬇ Unduh Lembar Filosofi (.PNG)</button>
          <a href="/?open=${encodeURIComponent(item.sku)}" class="phi-btn ghost" style="justify-content:center;">Buka &amp; Edit di Studio ↗</a>
        </div>
      </div>`;
  }

  // ==================== 4. 12 MASTERS REFERENCE DIRECTORY ====================
  const MASTERS_12 = [
    ['GLOBAL · AS', 'Paul Rand', 'Kesederhanaan yang cerdas dan tahan lama (visual wit). Kami mensintesisnya lewat blok modular primer dan monogram Split-Prism K yang tak lekang tren.'],
    ['GLOBAL · AS', 'Saul Bass', 'Potongan kertas organik, siluet simbolis, dan gerak performatif. Hadir dalam poster festival, esports, serta title sequence motion graphics KAZEPLAY.'],
    ['GLOBAL · ITALIA', 'Massimo Vignelli', 'Disiplin Unigrid ketat, tulang punggung vertikal, dan kejernihan bacaan instan — fondasi utama CV ATS, Proposal Sponsor, dan slide akademik kami.'],
    ['GLOBAL · AS', 'Paula Scher', 'Tipografi ekspresif sebagai arsitektur visual yang langsung menghentikan scroll — memotori Bingkai Produk Shopee/TikTok dan Thumbnail YouTube kami.'],
    ['GLOBAL · AS', 'Milton Glaser', 'Puisi visual yang hangat, ramah, dan penuh makna emosional dalam kesederhanaan bentuk — menghidupkan edisi Valentine, Paskah, dan Worksheet Anak.'],
    ['GLOBAL · AUSTRIA', 'Stefan Sagmeister', 'Konsep provokatif dan ketegangan optis yang membuat audiens berhenti sejenak — melandasi pembelahan horizon Tahun Baru 2027 dan komposisi thumbnail.'],
    ['GLOBAL · JERMAN', 'Dieter Rams', 'Prinsip jujur "Less, but better": setiap garis harus berfungsi. Melahirkan Budget Planner skala 50·30·20, Barber Atelier, Otomotif & B2B White-Label.'],
    ['INDONESIA · BANDUNG', 'Herry Dim', 'Kepekaan cetak cukil kayu, poster budaya & teater Nusantara yang berwibawa — menghidupkan atmosfer Nyepi, Waisak Borobudur, dan Ramadhan.'],
    ['INDONESIA · JAKARTA', 'Eric Wijaya / Thinking*Room', 'Konsep editorial rapi, permainan ruang positif-negatif, dan tata letak butik modern — menjadi jiwa Undangan Nikah Vesica Piscis, Brand Kit & Kafe.'],
    ['INDONESIA · SURABAYA', 'Sciencewerk', 'Eksplorasi visual kontemporer dan arahan seni berani — memadukan tipografi kinetik tajam untuk Pensi Akbar, Esports & Bingkai Commerce.'],
    ['INDONESIA · STUDIO', 'Nusae & TableSix', 'Sistem tipografi presisi, wayfinding modern, dan konstruktivisme bersih — mempertegas struktur Lebaran Ketupat, Properti, CV ATS & Proposal Sponsor.'],
    ['INDONESIA · BALI', 'Monez (Gede Mahendra Yasa)', 'Kekayaan warna cerah Nusantara dan sentuhan ukiran budaya Bali modern — menyinari Surya Majapahit, Batik Kawung, Deepavali & Aqiqah.'],
  ];

  function renderMasters() {
    const mount = document.getElementById('mastersGrid');
    if (!mount) return;
    mount.innerHTML = MASTERS_12.map(([org, name, desc]) => `
      <div class="master-cell">
        <div class="master-origin">${esc(org)}</div>
        <h3 class="master-name">${esc(name)}</h3>
        <p class="master-prin">${esc(desc)}</p>
      </div>`).join('');
  }

  // Wire Interactive Controls
  window.KazeFilosofi = {
    cycleHero() {
      heroMode = (heroMode + 1) % 3;
      heroTarget = heroMode;
      const lbl = document.getElementById('heroModeLbl');
      if (lbl) lbl.textContent = HERO_MODES[heroMode];
    },
    triggerRand() { randState = (randState + 1) % 3; },
    triggerBass() { bassPulse = 1.0; },
    toggleGrid() {
      showVignelliGrid = !showVignelliGrid;
      const b = document.getElementById('btnGridToggle');
      if (b) b.textContent = showVignelliGrid ? 'Sembunyikan Garis Grid ⊞' : 'Tampilkan Garis Grid ⊞';
    },
    setRamsSavings(val) {
      ramsSavings = Number(val) || 20;
      const lbl = document.getElementById('ramsPctLbl');
      if (lbl) lbl.textContent = ramsSavings + '%';
    },
    toggleNusantara() { nusantaraMode = (nusantaraMode + 1) % 2; },
    toggleDossierMotion,
    selectArtwork,
    copyHex(hex, cardEl) {
      if (navigator.clipboard) navigator.clipboard.writeText(hex).catch(() => {});
      const tag = cardEl && cardEl.querySelector('.swatch-copy');
      if (tag) {
        const prev = tag.textContent;
        tag.textContent = 'TERSALIN ✓';
        setTimeout(() => { tag.textContent = prev; }, 1200);
      }
    },
  };

  window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('heroKineticCanvas')?.addEventListener('click', () => window.KazeFilosofi.cycleHero());
    document.getElementById('labRand')?.addEventListener('click', () => window.KazeFilosofi.triggerRand());
    document.getElementById('labBass')?.addEventListener('click', () => window.KazeFilosofi.triggerBass());
    document.getElementById('labVignelli')?.addEventListener('click', () => window.KazeFilosofi.toggleGrid());
    document.getElementById('labNusantara')?.addEventListener('click', () => window.KazeFilosofi.toggleNusantara());

    const sc = document.getElementById('labScher');
    if (sc) {
      const updatePos = (cx, cy) => {
        const r = sc.getBoundingClientRect();
        scherMouse.x = Math.max(0, Math.min(1, (cx - r.left) / r.width));
        scherMouse.y = Math.max(0, Math.min(1, (cy - r.top) / r.height));
      };
      sc.addEventListener('mousemove', (e) => updatePos(e.clientX, e.clientY));
      sc.addEventListener('touchmove', (e) => { if (e.touches[0]) updatePos(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    }

    document.querySelectorAll('#expTabs .exp-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        ACTIVE_CAT = btn.dataset.cat || 'ALL';
        document.querySelectorAll('#expTabs .exp-tab').forEach((b) => b.classList.toggle('active', b === btn));
        renderExplorerGrid();
      });
    });
    document.getElementById('expSearch')?.addEventListener('input', () => renderExplorerGrid());

    renderMasters();
    initExplorer();
    // Anti-tamper observer re-enforcing archival watermark mesh on all catalog previews!
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => {
        document.querySelectorAll('.exp-thumb-wrap, .dossier-img-wrap').forEach((w) => {
          const m = w.querySelector('.wm-guard-mesh');
          if (!m) { const d = document.createElement('div'); d.className = 'wm-guard-mesh'; d.setAttribute('aria-hidden', 'true'); w.appendChild(d); }
          else if (m.style.display === 'none' || m.style.opacity === '0' || m.style.visibility === 'hidden') m.removeAttribute('style');
        });
      }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    }
    requestAnimationFrame(animateAll);
  });
})();
