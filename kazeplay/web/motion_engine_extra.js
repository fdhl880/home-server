// KAZEPLAY Full HD (1920x1080 & 1080x1920) Motion Films 04 & 05 + Luxury Brand Signature Overlay
//   04. bhinneka_heritage — Nusantara 21-Event Multicultural Heritage Cinema (14s Full HD)
//   05. agency_monolith   — Corporate Luxury & Live Studio Architecture Film (14s Full HD)
(function (root) {
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOutExpo = (x) => { const t = clamp01(x); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
  const easeOutCubic = (x) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 3); };
  const easeOutBack = (x, o = 1.45) => { const t = clamp01(x); const c3 = o + 1; return 1 + c3 * Math.pow(t - 1, 3) + o * Math.pow(t - 1, 2); };

  // Prominent luxury brand corner stamp (crisp & readable even on mobile TikTok/Reels!)
  function drawCornerBrandStamp(ctx, W, H, D, dark) {
    const S = Math.min(W, H) / 1080;
    const M = root.KazeMotionEngine;
    ctx.save();
    const pad = 36 * S;
    const pillH = 54 * S;
    const brandTxt = (D.isSelf ? 'KAZEPLAY' : D.brandLower.toUpperCase()) + ' · STUDIO';
    ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
    const bw = ctx.measureText(brandTxt).width + 82 * S;
    ctx.fillStyle = dark ? 'rgba(9,9,11,0.72)' : 'rgba(250,249,246,0.88)';
    ctx.strokeStyle = dark ? 'rgba(212,184,134,0.45)' : 'rgba(154,118,64,0.38)';
    ctx.lineWidth = 1.6 * S;
    ctx.beginPath(); ctx.roundRect(pad, pad, bw, pillH, 12 * S); ctx.fill(); ctx.stroke();
    if (M && M.drawKazeMark) M.drawKazeMark(ctx, pad + 29 * S, pad + pillH / 2, 38 * S, dark ? '#FAF9F6' : '#0E0E10', dark ? '#0E0E10' : '#FAF9F6', '#D4B886');
    ctx.fillStyle = dark ? '#FAF9F6' : '#0E0E10';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(brandTxt, pad + 58 * S, pad + pillH / 2);

    const urlTxt = D.url.toUpperCase();
    const uw = ctx.measureText(urlTxt).width + 36 * S;
    ctx.fillStyle = dark ? 'rgba(9,9,11,0.72)' : 'rgba(250,249,246,0.88)';
    ctx.beginPath(); ctx.roundRect(W - pad - uw, pad, uw, pillH, 12 * S); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark ? '#D4B886' : '#9A7640';
    ctx.textAlign = 'right';
    ctx.fillText(urlTxt, W - pad - 18 * S, pad + pillH / 2);
    ctx.restore();
  }

  // Original [K] + KAZEPLAY + Brass Rule + Diamond Pin Closer (Zero Amazon smile!)
  function drawOriginalCloser(ctx, W, H, p, D, dark) {
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const M = root.KazeMotionEngine;
    const BG = dark ? '#09090B' : '#FAF9F6';
    const INK = dark ? '#FAF9F6' : '#0E0E10';
    const ACC = dark ? '#D4B886' : '#9A7640';

    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    if (dark) {
      const vg = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * 0.55);
      vg.addColorStop(0, 'rgba(212,184,134,0.18)'); vg.addColorStop(1, 'rgba(9,9,11,0)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    const pop = easeOutBack(p / 0.38, 1.35);
    const ruleP = easeOutExpo((p - 0.14) / 0.44);
    const fsz = (isWide ? 142 : 98) * S;
    const word = D.isSelf ? 'KAZEPLAY' : D.brandLower.toUpperCase().slice(0, 12);

    ctx.save();
    ctx.translate(cx, cy - 48 * S);
    ctx.scale(0.86 + 0.14 * pop, 0.86 + 0.14 * pop);
    const markSz = fsz * 0.92;
    ctx.font = `800 ${Math.round(fsz * 0.72)}px "Plus Jakarta Sans", sans-serif`;
    const tw = ctx.measureText(word).width;
    const gap = fsz * 0.24;
    const totalW = markSz + gap + tw;
    const sx = -totalW / 2;
    if (M && M.drawKazeMark) M.drawKazeMark(ctx, sx + markSz / 2, 0, markSz, dark ? '#16161A' : '#0E0E10', '#FAF9F6', '#D4B886');
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(word, sx + markSz + gap, fsz * 0.03);
    if (ruleP > 0.02) {
      const rx1 = sx + totalW * clamp01(ruleP), ry = markSz * 0.68;
      ctx.strokeStyle = ACC; ctx.lineWidth = Math.max(3, fsz * 0.032);
      ctx.beginPath(); ctx.moveTo(sx, ry); ctx.lineTo(rx1, ry); ctx.stroke();
      const ds = Math.max(6, fsz * 0.07);
      ctx.fillStyle = ACC;
      ctx.beginPath(); ctx.moveTo(rx1 + ds, ry); ctx.lineTo(rx1, ry - ds); ctx.lineTo(rx1 - ds, ry); ctx.lineTo(rx1, ry + ds); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    if (p > 0.26) {
      const ta = easeOutCubic((p - 0.26) / 0.34);
      ctx.save(); ctx.globalAlpha = ta;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = INK; ctx.font = `400 ${Math.round((isWide ? 44 : 32) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Satu Studio. 41+ Karya Seni Dunia & 21 Event Indonesia.', cx, cy + 124 * S + (1 - ta) * 16 * S);
      ctx.fillStyle = ACC; ctx.font = `700 ${Math.round(24 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(D.url.toLowerCase(), cx, cy + 186 * S + (1 - ta) * 16 * S);
      ctx.restore();
    }
  }

  // =========================================================================
  // FILM 04: NUSANTARA 21-EVENT HERITAGE CINEMA (14s Full HD)
  // Showcases Deepavali, Nyepi/Galungan, Ramadhan/Lebaran, Waisak, Natal, Paskah!
  // =========================================================================
  function drawBhinnekaHeritageFilm(ctx, W, H, t, D, cueState) {
    const L = t % 14.0;
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const AudioStudio = root.KazeMotionEngine && root.KazeMotionEngine.AudioStudio;

    const cue = L < 3.2 ? 0 : L < 6.4 ? 1 : L < 9.4 ? 2 : L < 11.8 ? 3 : 4;
    if (cueState && cueState.playing && cue !== cueState.lastCue) {
      cueState.lastCue = cue;
      if (AudioStudio) AudioStudio.sfx(cue === 0 ? 'pop' : (cue === 4 ? 'chime' : (cue === 3 ? 'click' : 'whoosh')));
    }

    // Act 1 (0.0–3.2s): Deepavali 16-Petal Rangoli Mandala Rotating + Golden Diya Flame
    if (L < 3.2) {
      const p = L / 3.2;
      const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(W, H) * 0.7);
      g.addColorStop(0, '#3D1029'); g.addColorStop(0.62, '#1C0814'); g.addColorStop(1, '#0C0308');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const grow = easeOutExpo(p / 0.50);
      const mx = isWide ? W * 0.68 : cx, my = isWide ? cy : H * 0.36;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(p * 0.42);
      for (let i = 0; i < 16; i++) {
        ctx.save(); ctx.rotate((i * Math.PI * 2) / 16);
        ctx.strokeStyle = i % 2 === 0 ? '#F2B738' : 'rgba(232,74,127,0.75)';
        ctx.lineWidth = (i % 2 === 0 ? 3 : 1.8) * S;
        const r = 310 * S * grow;
        ctx.beginPath(); ctx.moveTo(0, -110 * S * grow); ctx.quadraticCurveTo(48 * S * grow, -r * 0.66, 0, -r);
        ctx.quadraticCurveTo(-48 * S * grow, -r * 0.66, 0, -110 * S * grow); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      // Golden Diya Bowl + Flame
      ctx.fillStyle = '#F2B738';
      ctx.beginPath(); ctx.arc(mx, my + 24 * S, 84 * S * grow, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FAF4E4';
      ctx.beginPath(); ctx.moveTo(mx, my - 88 * S * grow); ctx.bezierCurveTo(mx + 42 * S, my - 26 * S, mx + 32 * S, my + 20 * S, mx, my + 22 * S);
      ctx.bezierCurveTo(mx - 32 * S, my + 20 * S, mx - 42 * S, my - 26 * S, mx, my - 88 * S * grow); ctx.closePath(); ctx.fill();

      const tx = 86 * S, ty = isWide ? H * 0.30 : H * 0.68;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#F2B738'; ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('01 / FESTIVAL OF LIGHTS · DEEPAVALI', tx, ty);
      ctx.fillStyle = '#FAF4E4'; ctx.font = `400 ${Math.round((isWide ? 102 : 72) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Setiap budaya,', tx, ty + 44 * S);
      ctx.fillStyle = '#F2B738'; ctx.font = `italic 400 ${Math.round((isWide ? 102 : 72) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('dirayakan berkelas.', tx, ty + (isWide ? 148 : 116) * S);
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    // Act 2 (3.2–6.4s): Bali Nyepi & Galungan — Poleng Rwa Bhineda + Rotating Cakra Surya
    if (L < 6.4) {
      const p = (L - 3.2) / 3.2;
      ctx.fillStyle = '#F4EFE4'; ctx.fillRect(0, 0, W, H);
      const slide = easeOutExpo(p / 0.45);
      // Rising Poleng Checkerboard Columns (Left Edge)
      const sq = 54 * S;
      for (let r = 0; r < 18; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#111214' : '#FAF8F3';
          ctx.fillRect(72 * S + c * sq, H - slide * H + r * sq, sq, sq);
        }
      }
      // Rotating 8-Ray Cakra Surya Majapahit
      const sx = isWide ? W * 0.72 : cx, sy = isWide ? cy : H * 0.36;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(p * 0.5);
      for (let i = 0; i < 8; i++) {
        ctx.save(); ctx.rotate((i * Math.PI * 2) / 8);
        ctx.fillStyle = i % 2 === 0 ? '#111214' : '#C9A45C';
        ctx.beginPath(); ctx.moveTo(-28 * S, -110 * S); ctx.lineTo(0, -280 * S * slide); ctx.lineTo(28 * S, -110 * S); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#111214'; ctx.beginPath(); ctx.arc(0, 0, 118 * S, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.arc(0, 0, 74 * S, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F4EFE4'; ctx.beginPath(); ctx.arc(0, 0, 32 * S, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const tx = isWide ? 286 * S : 260 * S, ty = isWide ? H * 0.30 : H * 0.66;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#9A7640'; ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('02 / NYEPI · GALUNGAN · WAISAK · NATAL', tx, ty);
      ctx.fillStyle = '#111214'; ctx.font = `400 ${Math.round((isWide ? 98 : 68) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Geometri Nusantara,', tx, ty + 44 * S);
      ctx.fillStyle = '#9A7640'; ctx.font = `italic 400 ${Math.round((isWide ? 98 : 68) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('standar museum.', tx, ty + (isWide ? 142 : 110) * S);
      drawCornerBrandStamp(ctx, W, H, D, false);
      return;
    }

    // Act 3 (6.4–9.4s): Borobudur Waisak Full Moon + Woven Ketupat + Polaris Convergence
    if (L < 9.4) {
      const p = (L - 6.4) / 3.0;
      ctx.fillStyle = '#0C1422'; ctx.fillRect(0, 0, W, H);
      const rise = easeOutExpo(p / 0.45);
      // Floating Golden Waisak Lanterns
      [[0.16, 0.25], [0.24, 0.45], [0.78, 0.28], [0.86, 0.52], [0.34, 0.18], [0.68, 0.19]].forEach(([fx, fy], idx) => {
        const ly = H * fy - p * (55 + idx * 14) * S;
        ctx.fillStyle = 'rgba(229,198,117,0.82)';
        ctx.beginPath(); ctx.roundRect(W * fx - 14 * S, ly, 28 * S, 38 * S, 10 * S); ctx.fill();
      });
      // Monumental Golden Full Moon + Borobudur Stupa Silhouette
      ctx.fillStyle = '#E5C675'; ctx.beginPath(); ctx.arc(cx, cy - 60 * S, 210 * S * rise, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0C1422';
      ctx.fillRect(cx - 12 * S, cy - 260 * S, 24 * S, 72 * S);
      ctx.beginPath(); ctx.moveTo(cx - 145 * S, cy + 120 * S); ctx.bezierCurveTo(cx - 145 * S, cy - 85 * S, cx - 80 * S, cy - 188 * S, cx, cy - 188 * S);
      ctx.bezierCurveTo(cx + 80 * S, cy - 188 * S, cx + 145 * S, cy - 85 * S, cx + 145 * S, cy + 120 * S); ctx.closePath(); ctx.fill();

      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#E5C675'; ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('RAMADHAN · LEBARAN · NATAL · PASKAH · IMLEK · WAISAK · DEEPAVALI · NYEPI', cx, H - 236 * S);
      ctx.fillStyle = '#FAF4E4'; ctx.font = `400 ${Math.round((isWide ? 84 : 62) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('21 Hari Besar Indonesia — Siap Pakai.', cx, H - 176 * S);
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    // Act 4 (9.4–11.8s): High-Impact Value & Branding Matrix
    if (L < 11.8) {
      const p = (L - 9.4) / 2.4;
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(0, 0, W, H);
      const stats = [
        ['21', 'EVENT MULTIKULTURAL', 'Islam · Kristen · Hindu · Buddha · Imlek'],
        ['41+', 'KARYA SENI VECTOR', '100% Editable di Browser & Canva PPTX'],
        ['49K', 'PRO PASS 30 HARI', 'Semua koleksi, 4 Web & 9 Pro Tools'],
      ];
      const cw = (W - 180 * S) / (isWide ? 3 : 1);
      stats.forEach(([num, k, sub], idx) => {
        const sp = easeOutBack((p - idx * 0.12) / 0.36, 1.3);
        const bx = isWide ? (64 * S + idx * (cw + 26 * S)) : 72 * S;
        const by = isWide ? cy - 175 * S : (180 * S + idx * 245 * S);
        const bh = isWide ? 350 * S : 215 * S;
        const bw = isWide ? cw : W - 144 * S;
        ctx.save(); ctx.globalAlpha = clamp01(sp);
        ctx.fillStyle = idx === 2 ? '#9A7640' : '#16161A';
        ctx.fillRect(bx, by + (1 - clamp01(sp)) * 40 * S, bw, bh);
        ctx.strokeStyle = idx === 2 ? '#D4B886' : '#2C2C34'; ctx.lineWidth = 2 * S;
        ctx.strokeRect(bx, by + (1 - clamp01(sp)) * 40 * S, bw, bh);
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = idx === 2 ? '#FAF9F6' : '#D4B886';
        ctx.font = `800 ${Math.round(92 * S)}px "Syne", "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(num, bx + 32 * S, by + 36 * S);
        ctx.fillStyle = '#FAF9F6'; ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(k, bx + 32 * S, by + 162 * S);
        ctx.fillStyle = idx === 2 ? '#FAF4E4' : '#A1A1AA'; ctx.font = `400 ${Math.round(20 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(sub, bx + 32 * S, by + 204 * S);
        ctx.restore();
      });
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    drawOriginalCloser(ctx, W, H, (L - 11.8) / 2.2, D, false);
  }

  // =========================================================================
  // FILM 05: CORPORATE LUXURY & LIVE STUDIO ARCHITECTURE FILM (14s Full HD)
  // Inspired by Linear x Pentagram x Apple Pro — Obsidian, Brass Fibonacci,
  // Live Studio Logo/Location Mockup, Exploded 3-Layer Format Stack & Pro Pass!
  // =========================================================================
  function drawAgencyMonolithFilm(ctx, W, H, t, D, cueState) {
    const L = t % 14.0;
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const AudioStudio = root.KazeMotionEngine && root.KazeMotionEngine.AudioStudio;
    const M = root.KazeMotionEngine;

    const cue = L < 3.0 ? 0 : L < 6.2 ? 1 : L < 9.4 ? 2 : L < 11.8 ? 3 : 4;
    if (cueState && cueState.playing && cue !== cueState.lastCue) {
      cueState.lastCue = cue;
      if (AudioStudio) AudioStudio.sfx(cue === 0 ? 'pop' : (cue === 4 ? 'chime' : (cue === 1 ? 'click' : 'whoosh')));
    }

    // Act 1 (0.0–3.0s): Laser-Drawn Fibonacci Golden Ratio (φ 1.618) Grid on Deep Obsidian
    if (L < 3.0) {
      const p = L / 3.0;
      ctx.fillStyle = '#09090B'; ctx.fillRect(0, 0, W, H);
      const drawP = easeOutExpo(p / 0.65);
      // Animated Golden Ratio Construction Rectangles & Spiral Arc
      const gw = (isWide ? 760 : 680) * S, gh = gw / 1.618;
      const gx = isWide ? W * 0.48 : cx - gw / 2, gy = isWide ? cy - gh / 2 : H * 0.18;
      ctx.strokeStyle = 'rgba(212,184,134,0.42)'; ctx.lineWidth = 2 * S;
      ctx.strokeRect(gx, gy, gw * drawP, gh);
      ctx.strokeRect(gx, gy, gh * drawP, gh);
      ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 3.5 * S;
      ctx.beginPath(); ctx.arc(gx + gh, gy + gh, gh, Math.PI, Math.PI + (Math.PI / 2) * drawP); ctx.stroke();
      ctx.beginPath(); ctx.arc(gx + gh, gy + (gw - gh), (gw - gh), -Math.PI / 2, -Math.PI / 2 + (Math.PI / 2) * drawP); ctx.stroke();
      ctx.fillStyle = '#F9572A'; ctx.beginPath(); ctx.arc(gx + gh, gy + gh, 8 * S, 0, Math.PI * 2); ctx.fill();

      const tx = 84 * S, ty = isWide ? H * 0.30 : H * 0.62;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('GOLDEN RATIO ARCHITECTURE · φ 1.618', tx, ty);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 94 : 68) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Dirancang layaknya', tx, ty + 48 * S);
      ctx.fillStyle = '#D4B886'; ctx.font = `italic 400 ${Math.round((isWide ? 94 : 68) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('agensi Rp 50 juta.', tx, ty + (isWide ? 148 : 114) * S);
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    // Act 2 (3.0–6.2s): Live Browser Studio Editor Showcase (Logo + Location + Accent Live!)
    if (L < 6.2) {
      const p = (L - 3.0) / 3.2;
      ctx.fillStyle = '#0B0B0E'; ctx.fillRect(0, 0, W, H);
      const winW = (isWide ? 1420 : 940) * S, winH = (isWide ? 720 : 960) * S;
      const wx = cx - winW / 2, wy = cy - winH / 2 + 28 * S;
      const sc = 0.90 + 0.10 * easeOutExpo(p / 0.35);
      ctx.save(); ctx.translate(cx, cy + 28 * S); ctx.scale(sc, sc); ctx.translate(-cx, -(cy + 28 * S));
      // Studio Browser Shell
      ctx.fillStyle = '#141418'; ctx.strokeStyle = '#2E2E38'; ctx.lineWidth = 2 * S;
      ctx.beginPath(); ctx.roundRect(wx, wy, winW, winH, 16 * S); ctx.fill(); ctx.stroke();
      // Left Sidebar showing Live Logo + Nama Perusahaan + Lokasi
      const sbW = isWide ? 430 * S : winW;
      ctx.fillStyle = '#0F0F13'; ctx.fillRect(wx + 2 * S, wy + 52 * S, sbW, isWide ? winH - 54 * S : 320 * S);
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(16 * S)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('KAZEPLAY BROWSER STUDIO · LIVE', wx + 32 * S, wy + 18 * S);

      const fields = [
        ['LOGO PERUSAHAAN', '✓ logo-perusahaan.png (Kanan Atas)'],
        ['NAMA PERUSAHAAN', D.isSelf ? 'PT Nusantara Karya Kreatif' : D.brandLower.toUpperCase()],
        ['ALAMAT / LOKASI', 'Jl. Sudirman No. 88, Medan'],
        ['WHATSAPP / IG', '0812-3456-7890 · @brandkamu.id'],
      ];
      fields.forEach(([lbl, val], idx) => {
        const fy = wy + 84 * S + idx * 124 * S;
        if (!isWide && idx > 2) return;
        const active = Math.floor(p * 4) === idx;
        ctx.fillStyle = '#9C9CA6'; ctx.font = `700 ${Math.round(14 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(lbl, wx + 32 * S, fy);
        ctx.fillStyle = '#09090B'; ctx.strokeStyle = active ? '#D4B886' : '#2C2C34'; ctx.lineWidth = 2 * S;
        ctx.beginPath(); ctx.roundRect(wx + 32 * S, fy + 26 * S, sbW - 64 * S, 62 * S, 8 * S); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FAF9F6'; ctx.font = `600 ${Math.round(19 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(val, wx + 48 * S, fy + 45 * S);
      });

      // Right Live Preview Art Card with Live Corporate Location Footer Appearing!
      const artSz = isWide ? 550 * S : 510 * S;
      const ax = isWide ? (wx + sbW + (winW - sbW - artSz) / 2) : (cx - artSz / 2);
      const ay = isWide ? (wy + 88 * S) : (wy + 400 * S);
      if (M && M.drawMiniArtCard) M.drawMiniArtCard(ctx, ax, ay, artSz, artSz - 48 * S, 0, 8 * S);
      // Animated Corporate Location Bar snapping in!
      if (p > 0.35) {
        ctx.fillStyle = '#0E0E10'; ctx.fillRect(ax, ay + artSz - 48 * S, artSz, 48 * S);
        ctx.fillStyle = '#D4B886'; ctx.fillRect(ax, ay + artSz - 48 * S, artSz, 3 * S);
        ctx.fillStyle = '#FAF9F6'; ctx.font = `700 ${Math.round(12.5 * S)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⌖ JL. SUDIRMAN NO. 88, MEDAN  ·  ☎ 0812-3456-7890', ax + artSz / 2, ay + artSz - 24 * S);
      }
      ctx.restore();
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    // Act 3 (6.2–9.4s): Exploded 3-Layer Export Stack (.PPTX · .SVG · .PDF A4)
    if (L < 9.4) {
      const p = (L - 6.2) / 3.2;
      ctx.fillStyle = '#09090B'; ctx.fillRect(0, 0, W, H);
      const layers = [
        { lbl: '03 / PRINT READY A4 (.PDF)', col: '#141418', str: '#52525B', z: 160 },
        { lbl: '02 / MULTI-LAYER VECTOR (.SVG)', col: '#1D1C19', str: '#9A7640', z: 0 },
        { lbl: '01 / CANVA EDITABLE (.PPTX)', col: '#D4B886', str: '#FAF9F6', z: -160 },
      ];
      const sz = (isWide ? 240 : 185) * S;
      const sx = isWide ? W * 0.64 : cx, sy = isWide ? cy + 20 * S : cy - 110 * S;
      layers.forEach((ly, idx) => {
        const sp = easeOutBack((p - idx * 0.14) / 0.42, 1.3);
        const yy = sy + ly.z * S * sp;
        ctx.save(); ctx.globalAlpha = clamp01(sp);
        ctx.fillStyle = ly.col; ctx.strokeStyle = ly.str; ctx.lineWidth = 2.5 * S;
        ctx.beginPath(); ctx.moveTo(sx, yy - sz * 0.48); ctx.lineTo(sx + sz, yy); ctx.lineTo(sx, yy + sz * 0.48); ctx.lineTo(sx - sz, yy); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = idx === 2 ? '#D4B886' : '#FAF9F6'; ctx.font = `700 ${Math.round(23 * S)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(ly.lbl, 84 * S, isWide ? (H * 0.34 + (2 - idx) * 116 * S) : (H * 0.64 + (2 - idx) * 76 * S));
        ctx.restore();
      });
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    // Act 4 (9.4–11.8s): High-Contrast Swiss Pricing Clarity Flash (Pro Pass vs Agency)
    if (L < 11.8) {
      const p = (L - 9.4) / 2.4;
      ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
      const pop = easeOutExpo(p / 0.38);
      const cardW = (isWide ? 720 : 880) * S, cardH = (isWide ? 540 : 420) * S;
      const x1 = isWide ? (cx - cardW - 24 * S) : cx - cardW / 2;
      const x2 = isWide ? (cx + 24 * S) : cx - cardW / 2;
      const y1 = isWide ? cy - cardH / 2 + 20 * S : 165 * S;
      const y2 = isWide ? cy - cardH / 2 + 20 * S : 620 * S;

      // Card 1: Pro Pass Rp 49.000
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(x1, y1 + (1 - pop) * 50 * S, cardW, cardH);
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(18 * S)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('01 / KAZEPLAY PRO PASS · 30 HARI', x1 + 44 * S, y1 + 48 * S);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round(112 * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Rp 49.000', x1 + 44 * S, y1 + 108 * S);
      ctx.fillStyle = '#C8C4BA'; ctx.font = `500 ${Math.round(24 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('Semua 41+ Karya Seni · 4 Web Live · 9 Pro Tools', x1 + 44 * S, y1 + 258 * S);
      ctx.fillStyle = '#D4B886'; ctx.fillText('Tanpa auto-debit · 50% lebih hemat dari Canva Pro', x1 + 44 * S, y1 + 306 * S);

      // Card 2: Agency White-Label Rp 149.000
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#0E0E10'; ctx.lineWidth = 3 * S;
      ctx.fillRect(x2, y2 + (1 - pop) * 50 * S, cardW, cardH); ctx.strokeRect(x2, y2 + (1 - pop) * 50 * S, cardW, cardH);
      ctx.fillStyle = '#9A7640'; ctx.font = `700 ${Math.round(18 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('02 / AGENCY WHITE-LABEL B2B', x2 + 44 * S, y2 + 48 * S);
      ctx.fillStyle = '#0E0E10'; ctx.font = `400 ${Math.round(112 * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Rp 149.000', x2 + 44 * S, y2 + 108 * S);
      ctx.fillStyle = '#4A4843'; ctx.font = `500 ${Math.round(24 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('0% Watermark & 0% Branding KazePlay di file klien', x2 + 44 * S, y2 + 258 * S);
      ctx.fillStyle = '#9A7640'; ctx.fillText('Khusus agensi kreatif, percetakan & freelancer', x2 + 44 * S, y2 + 306 * S);

      drawCornerBrandStamp(ctx, W, H, D, false);
      return;
    }

    drawOriginalCloser(ctx, W, H, (L - 11.8) / 2.2, D, true);
  }

  // Preload official KAZEPLAY museum catalog posters for Films 06 & 07 (1-to-1 sync with core/video_reels_extra.py!)
  const MUSEUM_POSTERS = {};
  (function preloadMuseumPosters() {
    if (typeof Image === 'undefined') return;
    ['PACK_NEWYEAR_2027', 'PACK_UMKM_CAFE', 'PACK_RAMADHAN_2027', 'PACK_SULTAN_ALL_ACCESS', 'PACK_AGENCY_WHITELABEL', 'PACK_HARBOLNAS_SALE'].forEach((sku) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => { MUSEUM_POSTERS[sku] = im; };
      im.src = `/assets/catalog/${sku}.webp?v=20261226f`;
    });
  })();

  function drawMuseumPoster(ctx, sku, x, y, w, h, rad) {
    const im = MUSEUM_POSTERS[sku];
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.clip();
    if (im && im.naturalWidth) {
      const ir = im.naturalWidth / im.naturalHeight, cr = w / h;
      let sw = im.naturalWidth, sh = im.naturalHeight, sx = 0, sy = 0;
      if (ir > cr) { sw = im.naturalHeight * cr; sx = (im.naturalWidth - sw) / 2; }
      else { sh = im.naturalWidth / cr; sy = (im.naturalHeight - sh) / 2; }
      ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
    } else if (root.KazeMotionEngine && root.KazeMotionEngine.drawMiniArtCard) {
      root.KazeMotionEngine.drawMiniArtCard(ctx, x, y, w, h, 1, rad);
    }
    ctx.restore();
  }

  // =========================================================================
  // FILM 06: TAHUN BARU 2027 BEFORE/AFTER LASER WIPE (15s Full HD — Synced with video_reels_extra.py!)
  // =========================================================================
  function drawNewYearBeforeAfterFilm(ctx, W, H, t, D, cueState) {
    const L = t % 15.0;
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const AudioStudio = root.KazeMotionEngine && root.KazeMotionEngine.AudioStudio;
    const cue = L < 2.8 ? 0 : L < 6.4 ? 1 : L < 9.8 ? 2 : L < 12.6 ? 3 : 4;
    if (cueState && cueState.playing && cue !== cueState.lastCue) {
      cueState.lastCue = cue;
      if (AudioStudio) AudioStudio.sfx(cue === 0 ? 'pop' : cue === 4 ? 'chime' : cue === 2 ? 'click' : 'whoosh');
    }

    // Act 1 (0–2.8s): High-Retention 2027 Hook
    if (L < 2.8) {
      const p = L / 2.8;
      ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#9A7640'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('EDISI TAHUN BARU 2027  ·  KODE NEWYEAR27 (-15%)', cx, cy - (isWide ? 185 : 270) * S);
      const words = ['Tahun', 'Baru', '2027,', 'Desain', 'Naik Kelas.'];
      words.forEach((w, i) => {
        const ep = easeOutBack((p - i * 0.10) / 0.28, 1.3);
        const y0 = cy - 120 * S + i * (isWide ? 72 : 96) * S;
        ctx.save(); ctx.globalAlpha = clamp01(ep);
        ctx.fillStyle = i >= 3 ? '#9A7640' : '#0E0E10';
        ctx.font = i >= 3 ? `italic 400 ${Math.round((isWide ? 78 : 84) * S)}px "Instrument Serif", Georgia, serif` : `800 ${Math.round((isWide ? 62 : 66) * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(w, cx, y0 + (1 - clamp01(ep)) * 28 * S);
        ctx.restore();
      });
      drawCornerBrandStamp(ctx, W, H, D, false);
      return;
    }

    // Act 2 (2.8–6.4s): Before (Template Pasaran) vs After (KAZEPLAY Museum 2027) Laser Wipe!
    if (L < 6.4) {
      const p = (L - 2.8) / 3.6;
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      const pw = (isWide ? 680 : 860) * S, ph = (isWide ? 680 : 920) * S;
      const px = cx - pw / 2, py = cy - ph / 2 + (isWide ? 40 : -30) * S;
      const wipeX = px + pw * easeOutExpo((p - 0.15) / 0.65);

      // Left / Background: "BEFORE — Template Pasaran"
      ctx.save();
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 20 * S); ctx.clip();
      ctx.fillStyle = '#FEE2E2'; ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#DC2626'; ctx.fillRect(px, py, pw, 120 * S);
      ctx.fillStyle = '#FEF08A'; ctx.font = `900 ${Math.round(52 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PROMO MURAH!!', cx, py + ph * 0.36);
      ctx.fillStyle = '#1E3A8A'; ctx.fillText('TEMPLATE PASARAN', cx, py + ph * 0.52);
      ctx.fillStyle = '#B91C1C'; ctx.font = `700 ${Math.round(24 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('✕ DESAIN BIASA · GAMPANG DISKIP', cx, py + ph * 0.72);
      ctx.restore();

      // Right / Revealed by Golden Laser Wipe: "AFTER — KAZEPLAY Museum Poster!"
      ctx.save();
      ctx.beginPath(); ctx.rect(px, py, Math.max(0, wipeX - px), ph); ctx.clip();
      drawMuseumPoster(ctx, 'PACK_NEWYEAR_2027', px, py, pw, ph, 20 * S);
      ctx.restore();

      // Glowing Gold Laser Divider
      ctx.fillStyle = '#E8CE98'; ctx.fillRect(wipeX - 3 * S, py - 16 * S, 6 * S, ph + 32 * S);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('BEFORE VS AFTER  ·  LEVEL MUSEUM INTERNASIONAL', cx, py + ph + 38 * S);
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    // Act 3 (6.4–9.8s): Live 3-Poster Museum Showcase (New Year · Cafe · Ramadhan)
    if (L < 9.8) {
      const p = (L - 6.4) / 3.4;
      ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
      const skus = ['PACK_NEWYEAR_2027', 'PACK_UMKM_CAFE', 'PACK_RAMADHAN_2027'];
      const labels = ['TAHUN BARU 2027', 'CAFE & UMKM', 'RAMADHAN 1448H'];
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#9A7640'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('42+ KOLEKSI MUSEUM  ·  EDIT LANGSUNG DI BROWSER & CANVA', cx, isWide ? 132 * S : 190 * S);
      skus.forEach((sku, i) => {
        const sp = easeOutBack((p - i * 0.14) / 0.35, 1.25);
        const sz = isWide ? 470 * S : 520 * S;
        const bx = isWide ? (cx - 750 * S + i * 515 * S) : (cx - sz / 2 + (i - 1) * 40 * S);
        const by = isWide ? (250 * S + (1 - clamp01(sp)) * 60 * S) : (320 * S + i * 440 * S + (1 - clamp01(sp)) * 45 * S);
        if (!isWide && i === 2) return;
        ctx.save(); ctx.globalAlpha = clamp01(sp);
        drawMuseumPoster(ctx, sku, bx, by, sz, isWide ? sz : 390 * S, 18 * S);
        ctx.fillStyle = '#0E0E10'; ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(labels[i], bx + sz / 2, by + (isWide ? sz + 18 * S : 400 * S));
        ctx.restore();
      });
      drawCornerBrandStamp(ctx, W, H, D, false);
      return;
    }

    // Act 4 (9.8–12.6s): Promo Code NEWYEAR27 + Pro Pass Rp 49.000
    if (L < 12.6) {
      const p = (L - 9.8) / 2.8;
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      const pop = easeOutBack(p / 0.36, 1.3);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(0.85 + 0.15 * clamp01(pop), 0.85 + 0.15 * clamp01(pop));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(24 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('PROMO TAHUN BARU 2027  ·  KODE NEWYEAR27 (-15%)', 0, -190 * S);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 148 : 118) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Rp 49.000 / 30 Hari', 0, -40 * S);
      ctx.fillStyle = '#B8B3A8'; ctx.font = `500 ${Math.round(30 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('Semua 42+ Karya Seni · 4 Website · 9 Otomatisasi Pro', 0, 96 * S);
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(26 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('KAZEPLAY.VERCEL.APP', 0, 185 * S);
      ctx.restore();
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    drawOriginalCloser(ctx, W, H, (L - 12.6) / 2.4, D, false);
  }

  // =========================================================================
  // FILM 07: AGENCY WHITE-LABEL CUAN 2027 B2B (15s Full HD — Synced with video_reels_extra.py!)
  // =========================================================================
  function drawAgencyCuanB2bFilm(ctx, W, H, t, D, cueState) {
    const L = t % 15.0;
    const cx = W / 2, cy = H / 2, isWide = W >= H, S = Math.min(W, H) / 1080;
    const AudioStudio = root.KazeMotionEngine && root.KazeMotionEngine.AudioStudio;
    const cue = L < 2.8 ? 0 : L < 6.4 ? 1 : L < 10.2 ? 2 : L < 12.6 ? 3 : 4;
    if (cueState && cueState.playing && cue !== cueState.lastCue) {
      cueState.lastCue = cue;
      if (AudioStudio) AudioStudio.sfx(cue === 0 ? 'pop' : cue === 4 ? 'chime' : cue === 1 ? 'click' : 'whoosh');
    }

    // Act 1 (0–2.8s): B2B Agency Hook
    if (L < 2.8) {
      const p = L / 2.8;
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('B2B AGENCY WHITE-LABEL 2027  ·  0% BRANDING KAZEPLAY', cx, cy - 200 * S);
      const pop = easeOutExpo(p / 0.45);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 104 : 88) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Modal Rp 149rb,', cx, cy - 55 * S + (1 - pop) * 32 * S);
      ctx.fillStyle = '#D4B886'; ctx.font = `italic 400 ${Math.round((isWide ? 108 : 92) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Jual jasa desain Rp 3–15 jt.', cx, cy + 72 * S + (1 - pop) * 32 * S);
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    // Act 2 (2.8–6.4s): Profit Margin Breakdown Cards
    if (L < 6.4) {
      const p = (L - 2.8) / 3.6;
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      const rows = [
        ['01 / UNDANGAN DIGITAL /u', 'Jual Rp 150rb – 350rb / klien · 0% Watermark'],
        ['02 / QR MENU KAFE /m + STAND', 'Jual Rp 250rb – 500rb / kafe · Live HP'],
        ['03 / PAKET SOSMED UMKM 30 HARI', 'Jual Rp 1,5jt – 3jt / bulan · Canva PPTX'],
      ];
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('SIMULASI PROFIT AGENSI & FREELANCER', cx, isWide ? 145 * S : 200 * S);
      rows.forEach(([h, s], i) => {
        const sp = easeOutBack((p - i * 0.16) / 0.34, 1.25);
        const bw = W - 152 * S, bh = isWide ? 180 * S : 265 * S;
        const by = (isWide ? 240 : 340) * S + i * (bh + 32 * S) + (1 - clamp01(sp)) * 55 * S;
        ctx.save(); ctx.globalAlpha = clamp01(sp);
        ctx.fillStyle = '#151519'; ctx.strokeStyle = i === 2 ? '#D4B886' : '#2E2E36'; ctx.lineWidth = 2.2 * S;
        ctx.beginPath(); ctx.roundRect(76 * S, by, bw, bh, 18 * S); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(h, 118 * S, by + 42 * S);
        ctx.fillStyle = '#FAF9F6'; ctx.font = `600 ${Math.round((isWide ? 34 : 36) * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(s, 118 * S, by + (isWide ? 96 : 112) * S);
        ctx.restore();
      });
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    // Act 3 (6.4–10.2s): 2x2 Museum Portfolio Bento Grid (Real Clean Museum Posters!)
    if (L < 10.2) {
      const p = (L - 6.4) / 3.8;
      ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#9A7640'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('PORTOFOLIO SIAP JUAL ATAS NAMA AGENSI KAMU', cx, isWide ? 124 * S : 190 * S);
      const gridSkus = ['PACK_AGENCY_WHITELABEL', 'PACK_SULTAN_ALL_ACCESS', 'PACK_UMKM_CAFE', 'PACK_HARBOLNAS_SALE'];
      const cell = isWide ? 345 * S : 420 * S;
      const gap = 28 * S;
      const startX = cx - cell - gap / 2;
      const startY = isWide ? 210 * S : 320 * S;
      gridSkus.forEach((sku, i) => {
        const sp = easeOutBack((p - i * 0.12) / 0.34, 1.25);
        const col = i % 2, row = Math.floor(i / 2);
        const x = startX + col * (cell + gap), y = startY + row * (cell + gap) + (1 - clamp01(sp)) * 42 * S;
        ctx.save(); ctx.globalAlpha = clamp01(sp);
        drawMuseumPoster(ctx, sku, x, y, cell, cell, 16 * S);
        ctx.restore();
      });
      drawCornerBrandStamp(ctx, W, H, D, false);
      return;
    }

    // Act 4 (10.2–12.6s): Agency White-Label Pass Price Card
    if (L < 12.6) {
      const p = (L - 10.2) / 2.4;
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      const pop = easeOutBack(p / 0.36, 1.3);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(0.86 + 0.14 * clamp01(pop), 0.86 + 0.14 * clamp01(pop));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(24 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('AGENCY WHITE-LABEL PASS · 30 HARI FULL', 0, -180 * S);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 142 : 114) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Rp 149.000', 0, -35 * S);
      ctx.fillStyle = '#B8B3A8'; ctx.font = `500 ${Math.round(28 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('Tanpa branding KazePlay di /u, /m, CV & PDF klien', 0, 86 * S);
      ctx.fillStyle = '#D4B886'; ctx.font = `700 ${Math.round(26 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('UNLIMITED KLIEN  ·  KAZEPLAY.VERCEL.APP', 0, 174 * S);
      ctx.restore();
      drawCornerBrandStamp(ctx, W, H, D, true);
      return;
    }

    drawOriginalCloser(ctx, W, H, (L - 12.6) / 2.4, D, true);
  }

  root.KazeMotionExtra = {
    drawBhinnekaHeritageFilm,
    drawAgencyMonolithFilm,
    drawNewYearBeforeAfterFilm,
    drawAgencyCuanB2bFilm,
    drawCornerBrandStamp,
  };
})(typeof window !== 'undefined' ? window : globalThis);
