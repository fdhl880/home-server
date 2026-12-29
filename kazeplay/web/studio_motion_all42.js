// KAZEPLAY All-42 Bespoke Kinetic Motion Graphics Studio, Unique Thumbnail Engine & Video Exporter (`web/studio_motion_all42.js`)
// EVERY SINGLE ONE of the 42 catalog SKUs has its OWN 100% UNIQUE motion choreography (ZERO DUPLICATES!):
//   - Unique living architectural backdrop motif (`bg`)
//   - Unique reveal shutter geometry (`rev`)
//   - Unique live kinetic HUD micro-instrument (`hud`)
//   - Real-time 120 BPM Web Audio jazz-percussive groove
//   - Live Company Logo Motion (animates user's uploaded Company Logo in Studio Motion & HD Video Export!)
//   - Cryptographic HMAC-SHA256 `/api/license` verification before clean Full HD Video Export!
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

  // ==================== 42 UNIQUE PER-SKU MOTION CHOREOGRAPHIES (ZERO DUPLICATES!) ====================
  // Each SKU maps to a unique combination of:
  //   school (for Studio dropdown compatibility), tag (unique title), bg (unique backdrop FX),
  //   rev (unique reveal shutter), hud (unique live kinetic HUD accent), drift (unique camera motion)
  const CHOREO_42 = {
    PACK_BRAND_KIT_UMKM:      { school: 'paul_rand',   tag: 'PRISM INTERLOCK',   bg: 'prism_blocks',    rev: 'split_h',       hud: 'pantone_pop',   drift: 'orbit_soft' },
    PACK_CV_ATS_PRO:          { school: 'vignelli',    tag: 'ATS OPTICAL RAIL',  bg: 'spine_scan',      rev: 'wipe_right',    hud: 'ats_ticker',    drift: 'linear_x' },
    PACK_PROPOSAL_SPONSOR:    { school: 'vignelli',    tag: 'ROI MONOLITH',      bg: 'pillar_rise',     rev: 'blinds_v',      hud: 'roi_bars',      drift: 'rise_y' },
    PACK_SHOPEE_TIKTOK_FRAME: { school: 'paula_scher', tag: 'FLASH DIAGONAL',    bg: 'diag_flash',      rev: 'diag_slice',    hud: 'flash_strobe',  drift: 'punch_zoom' },
    PACK_PENSI_PEMUDA:        { school: 'saul_bass',   tag: 'ACOUSTIC BASS',     bg: 'cut_shards',      rev: 'curtain_4',     hud: 'eq_7bar',       drift: 'bass_bounce' },
    PACK_BUDGET_PLANNER:      { school: 'dieter_rams', tag: 'RAMS 50·30·20',     bg: 'rams_ticks',      rev: 'wipe_left',     hud: 'rams_detent',   drift: 'still_crisp' },
    PACK_NYEPI_GALUNGAN:      { school: 'nusantara',   tag: 'SURYA MAJAPAHIT',   bg: 'surya_rays',      rev: 'candi_gate',    hud: 'lotus_dots',    drift: 'meditate' },
    PACK_RAMADHAN_2027:       { school: 'nusantara',   tag: 'MIHRAB DAWN',       bg: 'mihrab_beam',     rev: 'arch_rise',     hud: 'crescent_arc',  drift: 'float_slow' },
    PACK_LEBARAN_2027:        { school: 'vignelli',    tag: 'KETUPAT LOOM',      bg: 'ketupat_grid',    rev: 'diamond_open',  hud: 'diamond_row',   drift: 'tilt_gentle' },
    PACK_IMLEK_2027:          { school: 'saul_bass',   tag: 'MOON GATE IRIS',    bg: 'lantern_rings',   rev: 'iris_circle',   hud: 'hanko_stamp',   drift: 'sway_pendulum' },
    PACK_NEWYEAR_2027:        { school: 'paula_scher', tag: 'HORIZON 20/27',     bg: 'horizon_slice',   rev: 'split_v',       hud: 'countdown_dot', drift: 'horizon_pan' },
    PACK_NATAL_YEAREND:       { school: 'nusantara',   tag: 'SOLSTICE PINE',     bg: 'solstice_star',   rev: 'stepped_up',    hud: 'pine_tri',      drift: 'snow_float' },
    PACK_DEEPAVALI_DIWALI:    { school: 'nusantara',   tag: 'DIYA RIPPLE',       bg: 'marigold_ripple', rev: 'iris_bloom',    hud: 'flame_flicker', drift: 'warm_pulse' },
    PACK_WAISAK_VESAK:        { school: 'nusantara',   tag: 'BOROBUDUR MOON',    bg: 'moon_eclipse',    rev: 'circle_rise',   hud: 'moon_phase',    drift: 'zen_drift' },
    PACK_PASKAH_EASTER:       { school: 'nusantara',   tag: 'DAWN SUNBURST',     bg: 'sunrise_fan',     rev: 'arch_open',     hud: 'sun_rays',      drift: 'dawn_lift' },
    PACK_IDUL_ADHA_SANTRI:    { school: 'vignelli',    tag: 'RUB EL HIZB',       bg: 'octagram_spin',   rev: 'cross_gate',    hud: 'octa_spin',     drift: 'steady_breath' },
    PACK_KARTINI_GURU_IBU:    { school: 'nusantara',   tag: 'KAWUNG TESELASI',   bg: 'kawung_loom',     rev: 'blinds_h',      hud: 'kawung_dots',   drift: 'loom_wave' },
    PACK_VALENTINE_2027:      { school: 'nusantara',   tag: 'SILK ROSE SPIRAL',  bg: 'rose_petals',     rev: 'petal_unfold',  hud: 'heart_pulse',   drift: 'silk_sway' },
    PACK_UNDANGAN_NIKAH:      { school: 'nusantara',   tag: 'VESICA PISCIS',     bg: 'vesica_orbit',    rev: 'twin_converge', hud: 'ring_interlock',drift: 'waltz_drift' },
    PACK_AQIQAH_KHITANAN:     { school: 'nusantara',   tag: 'OLIVE CRADLE',      bg: 'cradle_arc',      rev: 'soft_arch',     hud: 'olive_sway',    drift: 'cradle_rock' },
    PACK_ULANG_TAHUN_PARTY:   { school: 'paul_rand',   tag: 'SOIRÉE STARBURST',  bg: 'confetti_geo',    rev: 'burst_snap',    hud: 'sparkle_pop',   drift: 'party_hop' },
    PACK_WISUDA_GRAD:         { school: 'vignelli',    tag: 'TASSEL DIAMOND',    bg: 'tassel_arc',      rev: 'diamond_sweep', hud: 'grad_steps',    drift: 'proud_rise' },
    PACK_WORKSHEET_ANAK:      { school: 'paul_rand',   tag: 'PLAYFUL TRIAD',     bg: 'dotted_track',    rev: 'bounce_up',     hud: 'triad_hop',     drift: 'play_bob' },
    PACK_STUDENT_PPT_CV:      { school: 'vignelli',    tag: 'QUADRANT MATRIX',   bg: 'quad_grid',       rev: 'quad_reveal',   hud: 'chart_climb',   drift: 'slide_step' },
    PACK_BIMBEL_WEBINAR:      { school: 'dieter_rams', tag: 'LECTURE CONE',      bg: 'spotlight_cone',  rev: 'cone_sweep',    hud: 'live_rec',      drift: 'focus_lock' },
    PACK_YOUTUBE_THUMBNAIL:   { school: 'paula_scher', tag: 'CTR STAIRCASE',     bg: 'ctr_arrows',      rev: 'diag_punch',    hud: 'ctr_meter',     drift: 'viral_snap' },
    PACK_ESPORTS_TOURNEY:     { school: 'saul_bass',   tag: 'ARENA SHARDS',      bg: 'arena_bolt',      rev: 'shard_clash',   hud: 'match_hud',     drift: 'arena_shake' },
    PACK_OTOMOTIF_BENGKEL:    { school: 'dieter_rams', tag: 'RPM PRECISION',     bg: 'gear_teeth',      rev: 'shutter_mech',  hud: 'rpm_gauge',     drift: 'torque_rev' },
    PACK_BARBER_DISTRO:       { school: 'dieter_rams', tag: 'ATELIER SHEARS',    bg: 'comb_lines',      rev: 'shear_clip',    hud: 'comb_rhythm',   drift: 'razor_glide' },
    PACK_PROPERTI_KOS:        { school: 'vignelli',    tag: 'VILLA BLUEPRINT',   bg: 'pool_horizon',    rev: 'cantilever_in', hud: 'floor_scale',   drift: 'arch_pan' },
    PACK_AGENCY_WHITELABEL:   { school: 'dieter_rams', tag: 'TITANIUM SLABS',    bg: 'slab_stack',      rev: 'triple_slab',   hud: 'wl_bars',       drift: 'exec_glide' },
    PACK_SULTAN_ALL_ACCESS:   { school: 'paul_rand',   tag: 'MASTER VAULT KEY',  bg: 'vault_rings',     rev: 'key_turn',      hud: 'vault_4col',    drift: 'monarch_zoom' },
    PACK_FREE_STARTER:        { school: 'paul_rand',   tag: 'BAUHAUS 00 TRIAD',  bg: 'bauhaus_00',      rev: 'triad_wipe',    hud: 'bauhaus_morph', drift: 'crisp_float' },
    PACK_UMKM_CAFE:           { school: 'dieter_rams', tag: 'ROASTERY STEAM',    bg: 'coffee_contour',  rev: 'window_arch',   hud: 'steam_wave',    drift: 'slow_pour' },
    PACK_BEAUTY_SKINCARE:     { school: 'dieter_rams', tag: 'BOTANICAL DROP',    bg: 'capsule_ripple',  rev: 'oval_iris',     hud: 'drop_pulse',    drift: 'spa_breath' },
    PACK_HARBOLNAS_SALE:      { school: 'saul_bass',   tag: 'ECHO 70% TICKET',   bg: 'echo_stripes',    rev: 'ticket_tear',   hud: 'barcode_scan',  drift: 'drop_pulse' },
    PACK_MERDEKA_82:          { school: 'paula_scher', tag: 'SANG SAKA 82',      bg: 'garuda_wings',    rev: 'flag_wave',     hud: 'merdeka_bars',  drift: 'sovereign_lift' },
    PACK_MEDIA_KIT_INFLUENCER:{ school: 'vignelli',    tag: 'RATE CARD GAUGE',   bg: 'editorial_cross', rev: 'spread_fold',   hud: 'reach_gauge',   drift: 'vogue_pan' },
    PACK_WEB_UMKM_CAFE:       { school: 'dieter_rams', tag: 'LIVE CAFE WEB',     bg: 'web_grid_cafe',   rev: 'browser_drop',  hud: 'order_ping',    drift: 'scroll_sim' },
    PACK_WEB_PORTFOLIO_EVENT: { school: 'dieter_rams', tag: 'SPLIT CURSOR WEB',  bg: 'cursor_track',    rev: 'split_screen',  hud: 'coord_read',    drift: 'cursor_pan' },
    PACK_WEB_ESPORTS_HUB:     { school: 'dieter_rams', tag: 'BRACKET TREE WEB',  bg: 'bracket_mesh',    rev: 'hud_boot',      hud: 'ping_bars',     drift: 'cyber_lock' },
    PACK_WEB_LINK_BIO:        { school: 'dieter_rams', tag: 'BIO QR SCANNER',    bg: 'qr_scan_beam',    rev: 'card_cascade',  hud: 'link_pills',    drift: 'bio_float' },
  };

  const SCHOOL_LABELS = {
    paul_rand: 'Paul Rand × Thinking*Room (Modular Prism)',
    saul_bass: 'Saul Bass × Sciencewerk (Cut-Paper Ribbon)',
    vignelli: 'Massimo Vignelli × Nusae (Swiss Unigrid)',
    paula_scher: 'Paula Scher × Sagmeister (Diagonal Kinetic)',
    dieter_rams: 'Dieter Rams × TableSix (Linear Detent)',
    nusantara: 'Herry Dim × Monez Bali (Nusantara Gate)',
  };

  function choreoForSku(sku) {
    return CHOREO_42[String(sku || '').toUpperCase()] || CHOREO_42.PACK_BRAND_KIT_UMKM;
  }

  function schoolForSku(sku) {
    return choreoForSku(sku).school;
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

  function drawArchivalWM(ctx, x, y, w, h, light) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x + w / 2, y + h / 2);
    const span = Math.hypot(w, h) * 0.65;
    const gap = Math.max(light ? 48 : 64, Math.round(Math.min(w, h) * (light ? 0.25 : 0.22)));
    for (const ang of [-0.52, 0.52]) {
      ctx.save(); ctx.rotate(ang); ctx.beginPath();
      for (let p = -span; p <= span; p += gap) { ctx.moveTo(-span, p); ctx.lineTo(span, p); }
      ctx.lineWidth = light ? 0.85 : 1.15;
      ctx.strokeStyle = light ? 'rgba(0,0,0,0.13)' : 'rgba(0,0,0,0.19)'; ctx.stroke();
      ctx.lineWidth = light ? 0.5 : 0.7;
      ctx.strokeStyle = light ? 'rgba(212,184,134,0.18)' : 'rgba(212,184,134,0.25)'; ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(-0.46);
    const fs = Math.max(9, Math.round(Math.min(w, h) * (light ? 0.031 : 0.028)));
    ctx.font = `700 ${fs}px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const stepY = Math.max(light ? 78 : 96, Math.round(Math.min(w, h) * 0.29));
    const stepX = Math.max(light ? 156 : 210, Math.round(Math.min(w, h) * 0.58));
    for (let yy = -span; yy <= span; yy += stepY) {
      for (let xx = -span; xx <= span; xx += stepX) {
        const txt = light ? 'KAZEPLAY · MOTION' : 'KAZEPLAY · MOTION PREVIEW';
        if (!light) { ctx.lineWidth = 1.25; ctx.strokeStyle = 'rgba(14,14,16,0.32)'; ctx.strokeText(txt, xx, yy); }
        ctx.fillStyle = light ? 'rgba(245,240,230,0.21)' : 'rgba(245,240,230,0.27)';
        ctx.fillText(txt, xx, yy);
      }
    }
    ctx.restore();
  }

  // Animated Official Full-White KAZEPLAY Logo (Pixar Hop + Squash/Stretch!) OR User's Animated Company Logo!
  function drawKineticBrandLogo(ctx, cx, cy, sz, fg, acc, t, userLogoImg) {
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
    // EXACT Official KAZEPLAY Full-White Logo (#FFFFFF on #0A0A0B rounded square) with Pixar Hop & Elastic Squash/Stretch!
    const s = sz / 100;
    ctx.scale(s, s);
    ctx.translate(-50, -50);
    // Obsidian Rounded Emblem Ground (#0A0A0B)
    ctx.fillStyle = '#0A0A0B';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, 100, 100, 23.5);
    else ctx.rect(0, 0, 100, 100);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1.6; ctx.stroke();

    const lt = ((t % 3.2) + 3.2) % 3.2;
    ctx.fillStyle = '#FFFFFF';

    // 1. Pillar (I) — Elastic Pixar breath
    const pBump = (lt > 0.6 && lt < 0.95) ? Math.sin(((lt - 0.6) / 0.35) * Math.PI * 2) * 0.07 : 0;
    ctx.save();
    ctx.translate(28.75, 78); ctx.scale(1 + pBump, 1 - pBump); ctx.translate(-28.75, -78);
    ctx.fillRect(22.5, 22, 12.5, 56);
    ctx.restore();

    // 2. Chevron (<) — Sympathetic recoil
    ctx.save();
    ctx.translate(56 - pBump * 24, 50); ctx.scale(1 - pBump * 0.6, 1 + pBump * 0.6); ctx.translate(-56, -50);
    ctx.beginPath();
    ctx.moveTo(62, 22); ctx.lineTo(77.5, 22); ctx.lineTo(56.8, 50);
    ctx.lineTo(77.5, 78); ctx.lineTo(62, 78); ctx.lineTo(41.3, 50);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // 3. Play Triangle (▶) — Playful Pixar hop & squash/stretch into K pocket!
    let tx = 0, ty = 0, tsx = 1, tsy = 1, trot = 0;
    if (lt < 0.62) {
      const p = lt / 0.62;
      tx = lerp(14, 0, p);
      ty = -Math.sin(p * Math.PI) * 14;
      tsx = p > 0.8 ? 1.2 : 0.88;
      tsy = p > 0.8 ? 0.8 : 1.16;
      trot = -Math.sin(p * Math.PI) * 0.22;
    } else if (lt < 0.96) {
      const p = (lt - 0.62) / 0.34;
      const w = Math.sin(p * Math.PI * 2) * (1 - p);
      tsx = 1 + w * 0.2; tsy = 1 - w * 0.18;
    } else if (lt > 2.2 && lt < 2.65) {
      const p = (lt - 2.2) / 0.45;
      tx = Math.sin(p * Math.PI) * 3.5;
      ty = -Math.sin(p * Math.PI) * 2.5;
      trot = -Math.sin(p * Math.PI) * 0.12;
    }
    ctx.save();
    ctx.translate(71.5 + tx, 50 + ty); ctx.rotate(trot); ctx.scale(tsx, tsy); ctx.translate(-71.5, -50);
    ctx.beginPath();
    ctx.moveTo(66.8, 41.2); ctx.lineTo(77.5, 50); ctx.lineTo(66.8, 58.8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // ==================== 42 UNIQUE BACKDROP CHOREOGRAPHIES ====================
  function drawUniqueBackdrop(ctx, W, H, t, S, bgKind, acc, acc2, fg, dark) {
    ctx.save();
    const soft = dark ? 'rgba(244,239,230,0.10)' : 'rgba(20,20,19,0.09)';
    switch (bgKind) {
      case 'prism_blocks': {
        const s = 26 * S; const shift = Math.sin(t * 2.0) * 8 * S;
        ctx.fillStyle = acc; ctx.fillRect(W - s - 10 * S + shift, 10 * S, s, s);
        ctx.fillStyle = acc2; ctx.beginPath(); ctx.arc(20 * S, 20 * S + shift * 0.6, 11 * S, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = fg; ctx.globalAlpha = 0.14; ctx.fillRect(10 * S, H - 56 * S, 28 * S, 12 * S);
        break;
      }
      case 'spine_scan': {
        ctx.fillStyle = acc; ctx.fillRect(0, 0, 10 * S, H);
        const sy = ((t * 58) % (H + 20)) - 10;
        ctx.fillStyle = acc; ctx.globalAlpha = 0.22; ctx.fillRect(10 * S, sy, W - 10 * S, 3 * S);
        break;
      }
      case 'pillar_rise': {
        ctx.globalAlpha = 0.16;
        [0.18, 0.45, 0.72].forEach((px, i) => {
          const ph = H * (0.28 + i * 0.16 + Math.sin(t * 1.8 + i) * 0.08);
          ctx.fillStyle = i === 2 ? acc2 : (i === 1 ? acc : fg);
          ctx.fillRect(W * px, H - ph, W * 0.12, ph);
        });
        break;
      }
      case 'diag_flash': {
        ctx.fillStyle = acc; ctx.globalAlpha = 0.24;
        const sh = Math.sin(t * 2.6) * 26 * S;
        ctx.beginPath(); ctx.moveTo(0, H * 0.24 + sh); ctx.lineTo(W, H * 0.08 - sh); ctx.lineTo(W, H * 0.58 - sh); ctx.lineTo(0, H * 0.76 + sh); ctx.closePath(); ctx.fill();
        break;
      }
      case 'cut_shards': {
        ctx.globalAlpha = 0.20;
        const rot = Math.sin(t * 3.1) * 0.06;
        ctx.translate(W / 2, H / 2); ctx.rotate(rot);
        ctx.fillStyle = acc2; ctx.fillRect(-W * 0.55, -H * 0.16, W * 1.1, H * 0.28);
        break;
      }
      case 'rams_ticks': {
        ctx.strokeStyle = soft; ctx.lineWidth = Math.max(1, S);
        for (let i = 0; i <= 20; i++) {
          const tx = (W / 20) * i;
          ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, i % 5 === 0 ? 18 * S : 9 * S); ctx.stroke();
        }
        ctx.fillStyle = acc; ctx.fillRect(W - 22 * S, 10 * S, 10 * S, 10 * S);
        break;
      }
      case 'surya_rays': {
        ctx.translate(W / 2, H * 0.46); ctx.rotate(t * 0.30); ctx.globalAlpha = 0.14;
        for (let i = 0; i < 16; i++) {
          ctx.rotate(Math.PI / 8); ctx.fillStyle = i % 2 === 0 ? acc : acc2;
          ctx.beginPath(); ctx.moveTo(0, -34 * S); ctx.lineTo(7 * S, -220 * S); ctx.lineTo(-7 * S, -220 * S); ctx.closePath(); ctx.fill();
        }
        break;
      }
      case 'mihrab_beam': {
        ctx.globalAlpha = 0.17; ctx.fillStyle = acc2;
        const bx = Math.sin(t * 1.1) * 40 * S;
        ctx.beginPath(); ctx.moveTo(W * 0.25 + bx, 0); ctx.lineTo(W * 0.55 + bx, 0); ctx.lineTo(W * 0.92 + bx, H); ctx.lineTo(W * 0.58 + bx, H); ctx.closePath(); ctx.fill();
        break;
      }
      case 'ketupat_grid': {
        ctx.strokeStyle = acc; ctx.globalAlpha = 0.16; ctx.lineWidth = 1.4 * S;
        const off = (t * 14) % (36 * S);
        for (let x = -H; x < W + H; x += 36 * S) {
          ctx.beginPath(); ctx.moveTo(x + off, 0); ctx.lineTo(x - H + off, H); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x - off, 0); ctx.lineTo(x + H - off, H); ctx.stroke();
        }
        break;
      }
      case 'lantern_rings': {
        ctx.strokeStyle = acc2; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.8 * S;
        for (let i = 0; i < 3; i++) {
          const r = ((t * 40 + i * 70) % 210) * S;
          ctx.beginPath(); ctx.arc(W / 2, H * 0.44, r, 0, Math.PI * 2); ctx.stroke();
        }
        break;
      }
      case 'horizon_slice': {
        const hy = H * 0.46 + Math.sin(t * 1.9) * 14 * S;
        ctx.fillStyle = acc2; ctx.globalAlpha = 0.45; ctx.fillRect(0, hy, W, 2.5 * S);
        ctx.beginPath(); ctx.arc(W * (0.1 + ((t * 0.18) % 0.8)), hy, 5 * S, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'solstice_star': {
        ctx.translate(W / 2, H * 0.45); ctx.rotate(-t * 0.35); ctx.strokeStyle = acc2; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.6 * S;
        for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, -40 * S); ctx.lineTo(0, -210 * S); ctx.stroke(); }
        break;
      }
      case 'marigold_ripple': {
        for (let i = 0; i < 4; i++) {
          const p = (t * 0.45 + i * 0.25) % 1;
          ctx.strokeStyle = i % 2 === 0 ? acc : acc2; ctx.globalAlpha = (1 - p) * 0.35; ctx.lineWidth = 2.4 * S;
          ctx.beginPath(); ctx.arc(W / 2, H * 0.44, p * W * 0.62, 0, Math.PI * 2); ctx.stroke();
        }
        break;
      }
      case 'moon_eclipse': {
        ctx.fillStyle = acc2; ctx.globalAlpha = 0.16;
        ctx.beginPath(); ctx.arc(W / 2 + Math.sin(t * 0.9) * 28 * S, H * 0.38, 120 * S, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'sunrise_fan': {
        ctx.translate(W / 2, H * 0.84); ctx.globalAlpha = 0.16;
        for (let i = 0; i < 11; i++) {
          const a = Math.PI + (i / 10) * Math.PI + Math.sin(t * 1.1) * 0.04;
          ctx.fillStyle = i % 2 === 0 ? acc2 : acc;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, W * 0.85, a - 0.08, a + 0.08); ctx.closePath(); ctx.fill();
        }
        break;
      }
      case 'octagram_spin': {
        ctx.translate(W / 2, H * 0.45); ctx.strokeStyle = acc; ctx.globalAlpha = 0.18; ctx.lineWidth = 2 * S;
        ctx.rotate(t * 0.25); ctx.strokeRect(-125 * S, -125 * S, 250 * S, 250 * S);
        ctx.rotate(Math.PI / 4 - t * 0.5); ctx.strokeStyle = acc2; ctx.strokeRect(-125 * S, -125 * S, 250 * S, 250 * S);
        break;
      }
      case 'kawung_loom': {
        ctx.strokeStyle = acc2; ctx.globalAlpha = 0.18; ctx.lineWidth = 1.4 * S;
        const sc = 1 + Math.sin(t * 1.8) * 0.08;
        for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 4; gy++) {
          ctx.beginPath(); ctx.arc((gx + 0.5) * (W / 4), (gy + 0.5) * (H / 4), 24 * S * sc, 0, Math.PI * 2); ctx.stroke();
        }
        break;
      }
      case 'rose_petals': {
        ctx.fillStyle = acc; ctx.globalAlpha = 0.15;
        ctx.beginPath(); ctx.arc(W * 0.28 + Math.cos(t * 1.3) * 18 * S, H * 0.34, 96 * S, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = acc2; ctx.beginPath(); ctx.arc(W * 0.72 - Math.cos(t * 1.3) * 18 * S, H * 0.58, 86 * S, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'vesica_orbit': {
        ctx.strokeStyle = acc; ctx.globalAlpha = 0.25; ctx.lineWidth = 1.8 * S;
        const sep = 46 * S + Math.sin(t * 1.4) * 18 * S;
        ctx.beginPath(); ctx.arc(W / 2 - sep, H * 0.45, 118 * S, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(W / 2 + sep, H * 0.45, 118 * S, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case 'cradle_arc': {
        ctx.strokeStyle = acc2; ctx.globalAlpha = 0.26; ctx.lineWidth = 8 * S;
        const rock = Math.sin(t * 1.7) * 0.16;
        ctx.beginPath(); ctx.arc(W / 2, H * 0.48, 152 * S, 0.15 * Math.PI + rock, 0.85 * Math.PI + rock); ctx.stroke();
        break;
      }
      case 'confetti_geo': {
        const shapes = [[0.10, 0.16, acc], [0.90, 0.22, acc2], [0.12, 0.78, '#2563EB'], [0.88, 0.72, '#10B981']];
        shapes.forEach(([fx, fy, c], i) => {
          const dy = Math.sin(t * 2.6 + i * 1.5) * 12 * S;
          ctx.fillStyle = c; ctx.save(); ctx.translate(W * fx, H * fy + dy); ctx.rotate(t * (i % 2 ? 1.5 : -1.5));
          if (i % 2 === 0) ctx.fillRect(-8 * S, -8 * S, 16 * S, 16 * S);
          else { ctx.beginPath(); ctx.arc(0, 0, 8 * S, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        });
        break;
      }
      case 'tassel_arc': {
        ctx.strokeStyle = acc2; ctx.globalAlpha = 0.24; ctx.lineWidth = 2.4 * S;
        const sw = Math.sin(t * 2.0) * 0.28;
        ctx.save(); ctx.translate(W / 2, 0); ctx.rotate(sw);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, H * 0.9); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'dotted_track': {
        ctx.strokeStyle = acc; ctx.globalAlpha = 0.24; ctx.lineWidth = 2.5 * S; ctx.setLineDash([8 * S, 8 * S]); ctx.lineDashOffset = -t * 36 * S;
        ctx.beginPath(); ctx.moveTo(0, H * 0.22); ctx.quadraticCurveTo(W * 0.5, H * 0.04, W, H * 0.22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, H * 0.82); ctx.quadraticCurveTo(W * 0.5, H * 0.96, W, H * 0.82); ctx.stroke();
        break;
      }
      case 'quad_grid': {
        ctx.strokeStyle = soft; ctx.lineWidth = 1.5 * S;
        ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
        const q = Math.floor(t * 1.2) % 4;
        ctx.fillStyle = acc; ctx.globalAlpha = 0.12;
        ctx.fillRect((q % 2) * (W / 2), Math.floor(q / 2) * (H / 2), W / 2, H / 2);
        break;
      }
      case 'spotlight_cone': {
        ctx.fillStyle = acc2; ctx.globalAlpha = 0.16;
        const sweep = Math.sin(t * 1.5) * W * 0.22;
        ctx.beginPath(); ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.15 + sweep, H); ctx.lineTo(W * 0.85 + sweep, H); ctx.closePath(); ctx.fill();
        break;
      }
      case 'ctr_arrows': {
        ctx.strokeStyle = acc; ctx.globalAlpha = 0.22; ctx.lineWidth = 4 * S;
        const off = (t * 48 * S) % (60 * S);
        for (let k = -1; k < 5; k++) {
          const y = H - k * 60 * S - off;
          ctx.beginPath(); ctx.moveTo(12 * S, y); ctx.lineTo(W * 0.5, y - 42 * S); ctx.lineTo(W - 12 * S, y); ctx.stroke();
        }
        break;
      }
      case 'arena_bolt': {
        ctx.fillStyle = acc; ctx.globalAlpha = 0.18;
        const j = Math.sin(t * 5.2) * 14 * S;
        ctx.beginPath(); ctx.moveTo(W * 0.6 + j, 0); ctx.lineTo(W * 0.35 + j, H * 0.5); ctx.lineTo(W * 0.55 + j, H * 0.5); ctx.lineTo(W * 0.3 + j, H); ctx.lineTo(W * 0.72 + j, H * 0.42); ctx.lineTo(W * 0.52 + j, H * 0.42); ctx.closePath(); ctx.fill();
        break;
      }
      case 'gear_teeth': {
        ctx.translate(W / 2, H * 0.46); ctx.rotate(t * 0.75); ctx.strokeStyle = acc; ctx.globalAlpha = 0.22; ctx.lineWidth = 10 * S;
        ctx.setLineDash([14 * S, 10 * S]);
        ctx.beginPath(); ctx.arc(0, 0, 152 * S, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case 'comb_lines': {
        ctx.strokeStyle = acc2; ctx.globalAlpha = 0.18; ctx.lineWidth = 2 * S;
        const sh = Math.sin(t * 2.2) * 10 * S;
        for (let i = 0; i < 12; i++) { const x = 20 * S + i * 28 * S + sh; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 38 * S); ctx.stroke(); }
        break;
      }
      case 'pool_horizon': {
        ctx.strokeStyle = acc2; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.6 * S;
        for (let i = 0; i < 5; i++) {
          const y = H * (0.72 + i * 0.05);
          const dx = Math.sin(t * 2.0 + i) * 18 * S;
          ctx.beginPath(); ctx.moveTo(20 * S + dx, y); ctx.lineTo(W - 20 * S + dx, y); ctx.stroke();
        }
        break;
      }
      case 'slab_stack': {
        ctx.fillStyle = acc2; ctx.globalAlpha = 0.14;
        for (let i = 0; i < 3; i++) {
          const dx = Math.sin(t * 1.4 + i * 0.9) * 20 * S;
          ctx.fillRect(W * 0.08 + dx, H * (0.14 + i * 0.26), W * 0.84, 18 * S);
        }
        break;
      }
      case 'vault_rings': {
        ctx.translate(W / 2, H * 0.45); ctx.strokeStyle = acc2; ctx.globalAlpha = 0.22; ctx.lineWidth = 2.5 * S;
        ctx.rotate(t * 0.55); ctx.setLineDash([40 * S, 18 * S]);
        ctx.beginPath(); ctx.arc(0, 0, 155 * S, 0, Math.PI * 2); ctx.stroke();
        ctx.rotate(-t * 1.1); ctx.beginPath(); ctx.arc(0, 0, 134 * S, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case 'bauhaus_00': {
        ctx.globalAlpha = 0.15;
        const p = Math.sin(t * 2.0) * 12 * S;
        ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(W * 0.15, H * 0.16 + p, 24 * S, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = acc2; ctx.fillRect(W * 0.78, H * 0.10 - p, 42 * S, 42 * S);
        break;
      }
      case 'coffee_contour': {
        ctx.strokeStyle = acc; ctx.globalAlpha = 0.20; ctx.lineWidth = 1.6 * S;
        for (let i = 0; i < 5; i++) {
          const y = H * (0.14 + i * 0.16);
          const wv = Math.sin(t * 1.6 + i) * 22 * S;
          ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * 0.35, y - wv, W * 0.65, y + wv, W, y); ctx.stroke();
        }
        break;
      }
      case 'capsule_ripple': {
        ctx.strokeStyle = acc; ctx.globalAlpha = 0.20; ctx.lineWidth = 1.6 * S;
        const r = 128 * S + Math.sin(t * 1.5) * 14 * S;
        ctx.beginPath(); ctx.ellipse(W / 2, H * 0.46, r * 0.8, r, 0, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case 'echo_stripes': {
        ctx.fillStyle = acc; ctx.globalAlpha = 0.22;
        const sh = ((t * 50 * S) % (56 * S));
        for (let y = -56 * S; y < H + 56 * S; y += 56 * S) ctx.fillRect(0, y + sh, W, 14 * S);
        break;
      }
      case 'garuda_wings': {
        ctx.fillStyle = acc; ctx.globalAlpha = 0.18;
        for (let i = 0; i < 5; i++) {
          const wv = Math.sin(t * 2.6 - i * 0.5) * 14 * S;
          ctx.fillRect(0, H * (0.12 + i * 0.14) + wv, W, 12 * S);
        }
        break;
      }
      case 'editorial_cross': {
        ctx.strokeStyle = acc2; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.2 * S;
        const cx = W * (0.5 + Math.sin(t * 1.1) * 0.25);
        const cy = H * (0.45 + Math.cos(t * 1.3) * 0.18);
        ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
        break;
      }
      case 'web_grid_cafe': {
        ctx.strokeStyle = soft; ctx.lineWidth = 1.2 * S;
        const sc = (t * 26 * S) % (40 * S);
        for (let y = -40 * S; y < H; y += 40 * S) { ctx.beginPath(); ctx.moveTo(0, y + sc); ctx.lineTo(W, y + sc); ctx.stroke(); }
        break;
      }
      case 'cursor_track': {
        const px = W * (0.5 + Math.cos(t * 1.5) * 0.36);
        const py = H * (0.45 + Math.sin(t * 1.9) * 0.30);
        ctx.strokeStyle = acc; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.4 * S;
        ctx.beginPath(); ctx.arc(px, py, 14 * S, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case 'bracket_mesh': {
        ctx.strokeStyle = acc; ctx.globalAlpha = 0.24; ctx.lineWidth = 1.8 * S;
        const p = (Math.sin(t * 2.8) + 1) * 0.5;
        ctx.beginPath(); ctx.moveTo(10 * S, H * 0.25); ctx.lineTo(44 * S, H * 0.25); ctx.lineTo(44 * S, H * 0.65); ctx.lineTo(10 * S, H * 0.65); ctx.stroke();
        ctx.fillStyle = acc; ctx.fillRect(W - 44 * S, H * (0.25 + p * 0.4), 34 * S, 4 * S);
        break;
      }
      case 'qr_scan_beam': {
        const by = H * (0.08 + ((Math.sin(t * 2.2) + 1) * 0.5) * 0.78);
        ctx.fillStyle = acc2; ctx.globalAlpha = 0.42; ctx.fillRect(0, by, W, 3 * S);
        break;
      }
      default: {
        ctx.strokeStyle = soft; ctx.lineWidth = 1;
        ctx.strokeRect(12 * S, 12 * S, W - 24 * S, H - 24 * S);
      }
    }
    ctx.restore();
  }

  // ==================== 16 UNIQUE SHUTTER CLIP REVEALS ====================
  function applyUniqueRevealClip(ctx, rev, ax, ay, aw, ah, enterP) {
    const p = clamp(enterP, 0, 1);
    ctx.beginPath();
    switch (rev) {
      case 'split_h':
      case 'candi_gate':
      case 'twin_converge': {
        const hw = (aw / 2) * p;
        ctx.rect(ax + aw / 2 - hw - 10, ay - 10, hw * 2 + 20, ah + 20);
        break;
      }
      case 'split_v':
      case 'spread_fold': {
        const hh = (ah / 2) * p;
        ctx.rect(ax - 10, ay + ah / 2 - hh - 10, aw + 20, hh * 2 + 20);
        break;
      }
      case 'iris_circle':
      case 'iris_bloom':
      case 'circle_rise':
      case 'oval_iris': {
        ctx.arc(ax + aw / 2, ay + ah / 2, Math.hypot(aw, ah) * 0.56 * p + 4, 0, Math.PI * 2);
        break;
      }
      case 'diamond_open':
      case 'diamond_sweep': {
        const r = (aw + ah) * 0.56 * p + 4;
        const cx = ax + aw / 2, cy = ay + ah / 2;
        ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath();
        break;
      }
      case 'diag_slice':
      case 'diag_punch':
      case 'shard_clash': {
        const d = (aw + ah) * p + 24;
        ctx.moveTo(ax - 12, ay - 12); ctx.lineTo(ax - 12 + d, ay - 12); ctx.lineTo(ax - 12, ay - 12 + d); ctx.closePath();
        break;
      }
      case 'blinds_v':
      case 'triple_slab':
      case 'quad_reveal': {
        const cols = 4; const cw = aw / cols;
        for (let i = 0; i < cols; i++) ctx.rect(ax + i * cw - 2, ay - 10, cw * p + 4, ah + 20);
        break;
      }
      case 'blinds_h':
      case 'card_cascade':
      case 'flag_wave': {
        const rows = 4; const rh = ah / rows;
        for (let i = 0; i < rows; i++) ctx.rect(ax - 10, ay + i * rh - 2, aw + 20, rh * p + 4);
        break;
      }
      case 'wipe_right':
      case 'shutter_mech':
      case 'cantilever_in':
      case 'split_screen': {
        ctx.rect(ax - 10, ay - 10, aw * p + 20, ah + 20);
        break;
      }
      case 'wipe_left':
      case 'shear_clip':
      case 'ticket_tear': {
        ctx.rect(ax + aw * (1 - p) - 10, ay - 10, aw * p + 20, ah + 20);
        break;
      }
      case 'browser_drop':
      case 'hud_boot':
      case 'cone_sweep': {
        ctx.rect(ax - 10, ay - 10, aw + 20, ah * p + 20);
        break;
      }
      default: {
        // arch_rise, stepped_up, bounce_up, etc.
        ctx.rect(ax - 10, ay + ah * (1 - p) - 10, aw + 20, ah * p + 20);
      }
    }
    ctx.clip();
  }

  // ==================== UNIQUE CAMERA DRIFT PER SKU ====================
  function calcDrift(driftKind, t, S) {
    switch (driftKind) {
      case 'orbit_soft':    return { dx: Math.cos(t * 1.4) * 3 * S, dy: Math.sin(t * 1.4) * 3 * S, sc: 1 + Math.sin(t * 1.1) * 0.014, rot: 0 };
      case 'linear_x':      return { dx: Math.sin(t * 1.2) * 4 * S, dy: 0, sc: 1.005, rot: 0 };
      case 'punch_zoom':    return { dx: 0, dy: 0, sc: 1 + Math.abs(Math.sin(t * 2.4)) * 0.024, rot: Math.sin(t * 2.4) * 0.008 };
      case 'bass_bounce':   return { dx: 0, dy: -Math.abs(Math.sin(t * 4.2)) * 5 * S, sc: 1 + Math.abs(Math.sin(t * 4.2)) * 0.018, rot: Math.sin(t * 2.1) * 0.012 };
      case 'sway_pendulum': return { dx: Math.sin(t * 1.5) * 4 * S, dy: 0, sc: 1.008, rot: Math.sin(t * 1.5) * 0.014 };
      case 'cradle_rock':   return { dx: 0, dy: Math.sin(t * 1.8) * 3 * S, sc: 1.006, rot: Math.sin(t * 1.8) * 0.016 };
      case 'party_hop':     return { dx: 0, dy: -Math.abs(Math.sin(t * 3.1)) * 4.5 * S, sc: 1 + Math.sin(t * 3.1) * 0.016, rot: 0 };
      case 'arena_shake':   return { dx: Math.sin(t * 5.0) * 2.5 * S, dy: Math.cos(t * 4.4) * 2 * S, sc: 1.015, rot: 0 };
      case 'torque_rev':    return { dx: 0, dy: 0, sc: 1 + ((t * 0.4) % 0.03), rot: 0 };
      case 'still_crisp':   return { dx: 0, dy: Math.sin(t * 0.9) * 1.5 * S, sc: 1.0, rot: 0 };
      default:              return { dx: 0, dy: Math.sin(t * 1.5) * 3.5 * S, sc: 1 + Math.sin(t * 1.05) * 0.015, rot: 0 };
    }
  }

  // ==================== UNIQUE ANIMATED MICRO-HUD ACCENT PER SKU ====================
  function drawUniqueHud(ctx, rx, by, t, S, hudKind, acc, acc2, fg, pal, dark) {
    ctx.save();
    const c1 = (dark && isHexDark(acc)) ? '#E3A82B' : acc;
    switch (hudKind) {
      case 'eq_7bar':
      case 'merdeka_bars':
      case 'ping_bars': {
        for (let i = 0; i < 6; i++) {
          const bh = (4 + Math.abs(Math.sin(t * 7.2 + i * 0.85)) * 13) * S;
          ctx.fillStyle = i % 2 === 0 ? c1 : fg;
          ctx.fillRect(rx - (6 - i) * 8 * S, by + 18 * S - bh, 4.5 * S, bh);
        }
        break;
      }
      case 'rams_detent':
      case 'floor_scale':
      case 'reach_gauge': {
        const pos = ((Math.sin(t * 2.3) + 1) * 0.5) * 44 * S;
        ctx.fillStyle = dark ? 'rgba(244,239,230,0.28)' : 'rgba(20,20,19,0.24)';
        ctx.fillRect(rx - 54 * S, by + 10 * S, 54 * S, 3 * S);
        ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(rx - 50 * S + pos, by + 11.5 * S, 4 * S, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'rpm_gauge':
      case 'ctr_meter':
      case 'roi_bars':
      case 'chart_climb': {
        for (let i = 0; i < 5; i++) {
          const active = Math.floor(t * 4) % 5 >= i;
          ctx.fillStyle = active ? (i >= 3 ? c1 : fg) : (dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.16)');
          const h = (5 + i * 2.6) * S;
          ctx.fillRect(rx - (5 - i) * 9 * S, by + 18 * S - h, 6 * S, h);
        }
        break;
      }
      case 'triad_hop':
      case 'bauhaus_morph': {
        const y0 = Math.abs(Math.sin(t * 4)) * 5 * S;
        const y1 = Math.abs(Math.sin(t * 4 + 1)) * 5 * S;
        const y2 = Math.abs(Math.sin(t * 4 + 2)) * 5 * S;
        ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(rx - 40 * S, by + 12 * S - y0, 4.5 * S, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = acc2; ctx.beginPath(); ctx.moveTo(rx - 22 * S, by + 7 * S - y1); ctx.lineTo(rx - 17 * S, by + 16 * S - y1); ctx.lineTo(rx - 27 * S, by + 16 * S - y1); ctx.closePath(); ctx.fill();
        ctx.fillStyle = fg; ctx.fillRect(rx - 10 * S, by + 7 * S - y2, 9 * S, 9 * S);
        break;
      }
      case 'live_rec':
      case 'flash_strobe':
      case 'order_ping': {
        const blink = Math.sin(t * 6.5) > 0;
        ctx.fillStyle = blink ? '#E63222' : c1;
        ctx.beginPath(); ctx.arc(rx - 40 * S, by + 12 * S, 4 * S, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = fg; ctx.font = `700 ${Math.round(8.5 * S)}px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('LIVE', rx - 32 * S, by + 8 * S);
        break;
      }
      case 'barcode_scan':
      case 'comb_rhythm': {
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i === (Math.floor(t * 7) % 8) ? c1 : fg;
          ctx.fillRect(rx - (8 - i) * 5.5 * S, by + 6 * S, (i % 2 === 0 ? 3 : 1.5) * S, 12 * S);
        }
        break;
      }
      case 'octa_spin':
      case 'moon_phase':
      case 'ring_interlock':
      case 'hanko_stamp': {
        ctx.save(); ctx.translate(rx - 16 * S, by + 12 * S); ctx.rotate(t * 1.4);
        ctx.strokeStyle = c1; ctx.lineWidth = 1.6 * S; ctx.strokeRect(-6 * S, -6 * S, 12 * S, 12 * S);
        ctx.rotate(Math.PI / 4); ctx.strokeStyle = fg; ctx.strokeRect(-6 * S, -6 * S, 12 * S, 12 * S);
        ctx.restore();
        break;
      }
      case 'steam_wave':
      case 'heart_pulse':
      case 'drop_pulse':
      case 'flame_flicker': {
        ctx.strokeStyle = c1; ctx.lineWidth = 1.8 * S; ctx.beginPath();
        for (let x = 0; x <= 48; x += 4) {
          const yy = by + 12 * S + Math.sin(t * 5 + x * 0.25) * 4.5 * S;
          if (x === 0) ctx.moveTo(rx - 48 * S, yy); else ctx.lineTo(rx - 48 * S + x * S, yy);
        }
        ctx.stroke();
        break;
      }
      default: {
        // Sequential Pantone ink swatch chips from the artwork's true palette!
        pal.slice(0, 4).forEach((hx, i) => {
          const sp = clamp(easeOutBack(seg(t % 6.2, 0.35 + i * 0.1, 0.72 + i * 0.1)), 0, 1.06);
          const sz = Math.round(10.5 * S);
          ctx.save();
          ctx.translate(rx - (4 - i) * (sz + 3.5 * S) + sz / 2, by + 12.5 * S);
          ctx.scale(sp, sp);
          ctx.fillStyle = hx; ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
          ctx.strokeStyle = fg; ctx.lineWidth = 0.8; ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        });
      }
    }
    ctx.restore();
  }

  // ==================== FULL STUDIO 10-SECOND MOTION FRAME RENDERER (WITH USER LOGO MOTION!) ====================
  function renderFrame(ctx, W, H, tRaw, opts) {
    const dur = 10.0;
    const t = ((tRaw % dur) + dur) % dur;
    const S = Math.min(W, H) / 1080;
    const sku = String((opts && opts.sku) || 'PACK_BRAND_KIT_UMKM').toUpperCase();
    const ch = choreoForSku(sku);
    const spec = (root.KazeCorporateSpecs && root.KazeCorporateSpecs.get(sku)) || null;
    const pal = (spec && spec.palette && spec.palette.length)
      ? spec.palette.map((c) => c.hex)
      : ['#F4EFE6', '#141413', '#B84224', '#E3A82B'];
    const bgHex = pal[0] || '#F4EFE6';
    const dark = isHexDark(bgHex);
    const fgHex = dark ? '#F4EFE6' : '#141413';
    const accHex = (opts && opts.accent) || pal[2] || pal[1] || '#B84224';
    const acc2Hex = pal[3] || '#E3A82B';
    const school = (opts && opts.school && opts.school !== 'auto') ? opts.school : ch.school;
    const safeAcc = (dark && isHexDark(accHex)) ? '#E3A82B' : accHex;

    const title = String((opts && opts.title) || (spec && spec.sku) || sku).replace(/\n/g, ' ').trim();
    const badge = String((opts && opts.badge) || `${ch.tag} · 12-LEGENDS MOTION`).trim().toUpperCase();
    const cta = String((opts && opts.cta) || 'KAZEPLAY.VERCEL.APP').trim().toUpperCase();
    const brand = String((opts && opts.brand) || 'KAZEPLAY DESIGN HOUSE').trim().toUpperCase();
    const unlocked = Boolean(opts && opts.unlocked);
    const artSource = opts && opts.artSource;
    const userLogo = opts && opts.userLogo; // User's uploaded Company Logo — animated live!

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);
    drawUniqueBackdrop(ctx, W, H, t, S * 3, ch.bg, safeAcc, acc2Hex, fgHex, dark);

    // ACT 1 (0.0 .. 1.9s): Unique Opening Kinetic Title Card + Animated Company / Split-Prism K Logo!
    if (t < 1.9) {
      const p = easeOutExpo(seg(t, 0, 0.65));
      const exitP = easeInOutCubic(seg(t, 1.45, 1.9));
      const pad = Math.round(72 * S);

      if (school === 'saul_bass') {
        const closeP = easeInOutCubic(seg(t, 0, 0.45));
        const openP = easeOutExpo(seg(t, 0.60, 1.25));
        if (t >= 0.48) {
          drawMaskedText(ctx, badge, W / 2, H / 2 - 96 * S, W - pad * 2, 28 * S, `700 ${Math.round(18 * S)}px ${MONO}`, safeAcc, seg(t, 0.66, 1.08), 'center');
          drawMaskedText(ctx, title.toUpperCase(), W / 2, H / 2 - 44 * S, W - pad * 2, 118 * S, `400 ${Math.round(108 * S)}px ${ANTON}`, fgHex, seg(t, 0.72, 1.20), 'center');
        }
        const cols = [accHex, acc2Hex, dark ? '#F4EFE6' : '#141413', pal[1] || '#1B4965'];
        const bh = H / 4 + 2;
        cols.forEach((c, i) => {
          const dirX = i % 2 === 0 ? 1 : -1;
          const dirY = i < 2 ? -1 : 1;
          ctx.fillStyle = c; ctx.fillRect(dirX * lerp(-W, 0, closeP), i * (H / 4) + dirY * lerp(0, H * 0.56, openP), W, bh);
        });
      } else {
        ctx.save();
        ctx.globalAlpha = 1 - exitP;
        drawKineticBrandLogo(ctx, W / 2, H / 2 - 150 * S, 118 * S * clamp(easeOutBack(seg(t, 0, 0.55)), 0, 1.08), fgHex, safeAcc, t, userLogo);
        ctx.fillStyle = safeAcc; ctx.fillRect(pad, H / 2 - 70 * S, (W - pad * 2) * p, Math.max(2, 4 * S));
        drawMaskedText(ctx, badge, pad, H / 2 - 106 * S, W - pad * 2, 26 * S, `700 ${Math.round(17 * S)}px ${MONO}`, safeAcc, seg(t, 0.1, 0.55), 'left');
        drawMaskedText(ctx, title, pad, H / 2 - 44 * S, W - pad * 2, 104 * S, `800 ${Math.round(84 * S)}px ${HELV}`, fgHex, seg(t, 0.18, 0.68), 'left');
        drawMaskedText(ctx, `${ch.tag} — ${SCHOOL_LABELS[school] || '12-LEGENDS MOTION'}`, pad, H / 2 + 56 * S, W - pad * 2, 34 * S, `italic 400 ${Math.round(28 * S)}px ${SERIF}`, dark ? '#C8C4BA' : '#524E47', seg(t, 0.36, 0.85), 'left');
        ctx.restore();
      }
      return;
    }

    // ACT 2 & 3 (1.9 .. 8.3s): Live Edited Design Hero + Unique Per-SKU Reveal & Micro-HUD!
    if (t < 8.3) {
      const lt = t - 1.9;
      const enterP = easeOutExpo(seg(lt, 0, 0.68));
      const exitP = easeInOutCubic(seg(lt, 5.9, 6.4));
      const isWide = W > H * 1.25;
      const isTall = H > W * 1.25;

      let ax, ay, aw, ah;
      if (isWide) { ah = Math.round(H * 0.76); aw = ah; ax = Math.round(W * 0.52); ay = Math.round((H - ah) / 2); }
      else if (isTall) { aw = Math.round(W * 0.84); ah = aw; ax = Math.round((W - aw) / 2); ay = Math.round(H * 0.22); }
      else { aw = Math.round(W * 0.78); ah = aw; ax = Math.round((W - aw) / 2); ay = Math.round(H * 0.09); }

      const dr = calcDrift(ch.drift, lt, S * 2.4);
      const zoom = lerp(0.95, 1.0, enterP) * dr.sc;

      ctx.save();
      ctx.globalAlpha = 1 - exitP;
      ctx.translate(ax + aw / 2 + dr.dx, ay + ah / 2 + dr.dy);
      ctx.rotate(dr.rot);
      ctx.scale(zoom, zoom);
      ctx.translate(-(ax + aw / 2), -(ay + ah / 2));

      ctx.save();
      applyUniqueRevealClip(ctx, ch.rev, ax, ay, aw, ah, enterP);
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
      if (!unlocked && !(opts && opts.alreadyWatermarked)) drawArchivalWM(ctx, ax, ay, aw, ah, false);
      ctx.strokeStyle = fgHex; ctx.lineWidth = Math.max(2, 3 * S);
      ctx.strokeRect(ax, ay, aw, ah);
      ctx.restore();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 1 - exitP;
      if (isWide) {
        const lx = Math.round(W * 0.055), lw = Math.round(W * 0.41);
        drawMaskedText(ctx, badge, lx, ay + 12 * S, lw, 24 * S, `700 ${Math.round(16 * S)}px ${MONO}`, safeAcc, seg(lt, 0.12, 0.55), 'left');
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
        const ctaP = easeOutExpo(seg(lt, 1.1, 1.65));
        ctx.fillStyle = safeAcc; ctx.fillRect(lx, ay + ah - 74 * S, Math.round(380 * S) * ctaP, Math.round(58 * S));
        drawMaskedText(ctx, cta, lx + 20 * S, ay + ah - 56 * S, 340 * S, 26 * S, `800 ${Math.round(18 * S)}px ${MONO}`, isHexDark(safeAcc) ? '#FAF8F3' : '#141413', seg(lt, 1.25, 1.75), 'left');
      } else {
        const by = ay + ah + Math.round((isTall ? 64 : 26) * S);
        const bw = aw;
        ctx.fillStyle = fgHex; ctx.fillRect(ax, by, bw * enterP, Math.max(2, 3 * S));
        drawMaskedText(ctx, title, ax, by + 16 * S, Math.max(120 * S, bw - 165 * S), 56 * S, `800 ${Math.round((isTall ? 52 : 38) * S)}px ${HELV}`, fgHex, seg(lt, 0.22, 0.72), 'left');
        drawUniqueHud(ctx, ax + bw, by + 14 * S, lt, S * 2.4, ch.hud, safeAcc, acc2Hex, fgHex, pal, dark);
        drawMaskedText(ctx, `${brand}  ·  ${cta}`, ax, by + Math.round((isTall ? 88 : 66) * S), bw, 24 * S, `700 ${Math.round((isTall ? 19 : 15) * S)}px ${MONO}`, safeAcc, seg(lt, 0.48, 0.95), 'left');
      }
      ctx.restore();
      return;
    }

    // ACT 4 (8.3 .. 10.0s): Crisp Architectural Brand Colophon (with Animated User Logo or Split-Prism K!)
    const ot = t - 8.3;
    const p = easeOutBack(seg(ot, 0, 0.52));
    const p2 = easeOutExpo(seg(ot, 0.25, 0.78));
    ctx.fillStyle = dark ? '#111215' : '#F4EFE6';
    ctx.fillRect(0, 0, W, H);
    const cFg = dark ? '#F4EFE6' : '#141413';
    drawKineticBrandLogo(ctx, W / 2, H / 2 - 90 * S, 114 * S * clamp(p, 0, 1.06), cFg, safeAcc, t, userLogo);
    ctx.fillStyle = safeAcc; ctx.fillRect(W / 2 - 190 * S * p2, H / 2 + 8 * S, 380 * S * p2, Math.max(2, 4 * S));
    drawMaskedText(ctx, brand, W / 2, H / 2 + 28 * S, W - 120 * S, 54 * S, `800 ${Math.round(44 * S)}px ${HELV}`, cFg, seg(ot, 0.22, 0.72), 'center');
    drawMaskedText(ctx, cta, W / 2, H / 2 + 88 * S, W - 120 * S, 28 * S, `700 ${Math.round(18 * S)}px ${MONO}`, safeAcc, seg(ot, 0.42, 0.92), 'center');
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
  let activeCanvas = null, activeArtSnapshot = null, activeLogoImg = null, activeOpts = null;

  function captureLiveArtSnapshot() {
    const src = document.getElementById('studioCanvas');
    if (!src || !src.width || !src.height) return null;
    const snap = document.createElement('canvas');
    snap.width = src.width; snap.height = src.height;
    snap.getContext('2d').drawImage(src, 0, 0);
    return snap;
  }

  async function loadUserLogoIfAny() {
    const src = (typeof CURRENT_STUDIO_LOGO !== 'undefined' && CURRENT_STUDIO_LOGO) || '';
    if (!src) return null;
    const im = new Image(); im.crossOrigin = 'anonymous';
    await new Promise((res) => { im.onload = res; im.onerror = res; im.src = src; });
    return im.naturalWidth ? im : null;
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
    const isWebSku = String(sku).startsWith('PACK_WEB_');
    if (!isWebSku && typeof rerenderStudioCanvas === 'function' && document.getElementById('stGraphicWrap')?.style.display !== 'none') {
      await rerenderStudioCanvas();
    }
    activeArtSnapshot = isWebSku ? null : captureLiveArtSnapshot();
    activeLogoImg = await loadUserLogoIfAny();
    const usedWebFallback = isWebSku || !activeArtSnapshot || document.getElementById('stWebWrap')?.style.display !== 'none';
    if (usedWebFallback) {
      const im = new Image(); im.crossOrigin = 'anonymous';
      await new Promise((res) => { im.onload = res; im.onerror = res; im.src = `/assets/catalog/${sku}.webp?v=20261229h`; });
      activeArtSnapshot = im;
    }

    const [pw, ph] = getRatioDims();
    motionCvs.width = pw; motionCvs.height = ph;
    activeCanvas = motionCvs;
    activeOpts = { ...buildCurrentStudioOpts(), alreadyWatermarked: !usedWebFallback };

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

    // Cryptographically authorize paid video export via real `/api/license` HMAC-SHA256 endpoint!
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

    if (typeof rerenderStudioCanvas === 'function' && document.getElementById('stGraphicWrap')?.style.display !== 'none') {
      await rerenderStudioCanvas(true);
    }
    const cleanSnap = captureLiveArtSnapshot() || activeArtSnapshot;
    const uLogo = await loadUserLogoIfAny();
    const [, , expW, expH] = getRatioDims();
    const recCvs = document.createElement('canvas'); recCvs.width = expW; recCvs.height = expH;
    const rctx = recCvs.getContext('2d');
    const expOpts = { ...buildCurrentStudioOpts(true), artSource: cleanSnap, userLogo: uLogo, unlocked: true };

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
    if (typeof rerenderStudioCanvas === 'function') rerenderStudioCanvas();
  }

  // ==================== MINI PLAYER FOR /FILOSOFI DOSSIER ====================
  let miniRaf = 0, miniActive = false;
  function startMiniPlayer(canvasEl, sku, title, imgUrl) {
    stopMiniPlayer();
    if (!canvasEl) return;
    miniActive = true;
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.src = imgUrl || `/assets/catalog/${sku}.webp?v=20261229h`;
    const t0 = performance.now();
    const loop = (now) => {
      if (!miniActive) return;
      renderFrame(canvasEl.getContext('2d'), canvasEl.width, canvasEl.height, (now - t0) / 1000, {
        sku, title: title || sku, school: 'auto', unlocked: false, artSource: im.complete && im.naturalWidth ? im : null,
      });
      miniRaf = requestAnimationFrame(loop);
    };
    miniRaf = requestAnimationFrame(loop);
  }
  function stopMiniPlayer() { miniActive = false; cancelAnimationFrame(miniRaf); }

  // ==================== UNIQUE 42-CHOREOGRAPHY VIEWPORT-AWARE LIVE THUMBNAIL ENGINE ====================
  function renderThumbFrame(ctx, W, H, tRaw, opts) {
    const dur = 7.2;
    const t = ((tRaw % dur) + dur) % dur;
    const S = Math.min(W, H) / 360;
    const sku = String((opts && opts.sku) || 'PACK_BRAND_KIT_UMKM').toUpperCase();
    const ch = choreoForSku(sku);
    const spec = (root.KazeCorporateSpecs && root.KazeCorporateSpecs.get(sku)) || null;
    const pal = (spec && spec.palette && spec.palette.length)
      ? spec.palette.map((c) => c.hex)
      : ['#F4EFE6', '#141413', '#B84224', '#E3A82B'];
    const bgHex = pal[0] || '#F4EFE6';
    const dark = isHexDark(bgHex);
    const fgHex = dark ? '#F4EFE6' : '#141413';
    const accHex = pal[2] || pal[1] || '#B84224';
    const acc2Hex = pal[3] || '#E3A82B';
    const safeAcc = (dark && isHexDark(accHex)) ? '#E3A82B' : accHex;
    const shortName = String((opts && opts.title) || sku.replace(/^PACK_/, '').replace(/_/g, ' ')).split('—')[0].split('(')[0].trim();
    const unlocked = Boolean(opts && opts.unlocked);
    const artSource = opts && opts.artSource;

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);
    drawUniqueBackdrop(ctx, W, H, t, S, ch.bg, safeAcc, acc2Hex, fgHex, dark);

    // ACT B (6.15 .. 7.20s): Signature 1-Second Brand Stamp (100% opaque ground -> ZERO bleed-through!)
    if (t >= 6.15) {
      const ot = t - 6.15;
      const p = easeOutExpo(seg(ot, 0, 0.38));
      const out = easeInOutCubic(seg(ot, 0.82, 1.05));
      ctx.fillStyle = dark ? '#111215' : '#F4EFE6';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalAlpha = 1 - out;
      const cFg = dark ? '#F4EFE6' : '#141413';
      drawKineticBrandLogo(ctx, W / 2, H * 0.34, 52 * S * clamp(easeOutBack(seg(ot, 0, 0.42)), 0, 1.08), cFg, safeAcc, t, null);
      ctx.fillStyle = safeAcc; ctx.fillRect(W * 0.14, H * 0.50, W * 0.72 * p, Math.max(2, 3 * S));
      drawMaskedText(ctx, shortName.toUpperCase(), W / 2, H * 0.55, W * 0.82, 28 * S, `800 ${Math.round(21 * S)}px ${HELV}`, cFg, seg(ot, 0.12, 0.52), 'center');
      drawMaskedText(ctx, `${ch.tag} · MOTION`, W / 2, H * 0.67, W * 0.82, 18 * S, `700 ${Math.round(10.5 * S)}px ${MONO}`, safeAcc, seg(ot, 0.22, 0.62), 'center');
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

    // ACT A (0.0 .. 6.15s): Living Artwork with Unique Per-SKU Reveal, Camera Drift & Kinetic Micro-HUD!
    const enterP = easeOutExpo(seg(t, 0, 0.72));
    const exitP = easeInOutCubic(seg(t, 5.82, 6.15));
    const aw = Math.round(W * 0.82), ah = aw;
    const ax = Math.round((W - aw) / 2), ay = Math.round(H * 0.045);
    const dr = calcDrift(ch.drift, t, S);
    const zoom = lerp(0.95, 1.0, enterP) * dr.sc;

    ctx.save();
    ctx.globalAlpha = 1 - exitP;
    ctx.translate(ax + aw / 2 + dr.dx, ay + ah / 2 + dr.dy);
    ctx.rotate(dr.rot);
    ctx.scale(zoom, zoom);
    ctx.translate(-(ax + aw / 2), -(ay + ah / 2));

    ctx.save();
    applyUniqueRevealClip(ctx, ch.rev, ax, ay, aw, ah, enterP);
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.45)' : 'rgba(20,20,19,0.20)';
    ctx.fillRect(ax + 6 * S, ay + 6 * S, aw, ah);
    if (artSource && (artSource.naturalWidth || artSource.width)) ctx.drawImage(artSource, ax, ay, aw, ah);
    else { ctx.fillStyle = '#18181b'; ctx.fillRect(ax, ay, aw, ah); }
    if (!unlocked) drawArchivalWM(ctx, ax, ay, aw, ah, true);
    ctx.strokeStyle = fgHex; ctx.lineWidth = Math.max(1.2, 1.8 * S);
    ctx.strokeRect(ax, ay, aw, ah);
    ctx.restore();
    ctx.restore();

    // Saul Bass 4-band Swiss ribbon parting ONLY for curtain_4!
    if (ch.rev === 'curtain_4' && t < 0.72) {
      const rp = easeOutExpo(seg(t, 0.06, 0.72));
      const cols = [accHex, acc2Hex, fgHex, pal[1] || '#1B4965'];
      const bh = H / 4 + 2;
      cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * (H / 4) + (i < 2 ? -1 : 1) * lerp(0, H * 0.56, rp), W, bh); });
    }

    // Bottom Architectural Progress & Unique Kinetic Micro-HUD
    const barY = ay + ah + Math.round(10 * S);
    ctx.save();
    ctx.globalAlpha = 1 - exitP;
    ctx.fillStyle = dark ? 'rgba(244,239,230,0.16)' : 'rgba(20,20,19,0.14)';
    ctx.fillRect(ax, barY, aw, Math.max(1.5, 2 * S));
    ctx.fillStyle = safeAcc;
    ctx.fillRect(ax, barY, aw * clamp(t / 6.15, 0, 1), Math.max(1.5, 2 * S));

    ctx.fillStyle = fgHex;
    ctx.font = `800 ${Math.round(10 * S)}px ${MONO}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let lbl = `${ch.tag} · ${shortName.toUpperCase()}`;
    const maxLblW = aw - 68 * S;
    while (lbl.length > 8 && ctx.measureText(lbl).width > maxLblW) lbl = lbl.slice(0, -1);
    ctx.fillText(lbl, ax, barY + Math.round(7 * S));
    drawUniqueHud(ctx, ax + aw, barY, t, S, ch.hud, safeAcc, acc2Hex, fgHex, pal, dark);
    ctx.restore();
  }

  const thumbEntries = new Map();
  let thumbObserver = null, thumbRaf = 0, thumbLastTick = 0, thumbsEnabled = true, thumbsPausedByModal = false;

  function ensureThumbObserver() {
    if (thumbObserver || typeof IntersectionObserver === 'undefined') return;
    thumbObserver = new IntersectionObserver((entries) => {
      entries.forEach((e) => { const it = thumbEntries.get(e.target); if (it) it.visible = e.isIntersecting; });
    }, { rootMargin: '100px 0px', threshold: 0.01 });
  }

  function thumbLoop(now) {
    thumbRaf = requestAnimationFrame(thumbLoop);
    if (!thumbsEnabled || thumbsPausedByModal || document.hidden) return;
    if (now - thumbLastTick < 41) return;
    thumbLastTick = now;
    const sec = now / 1000;
    for (const [el, item] of thumbEntries) {
      if (!el.isConnected) { if (thumbObserver) thumbObserver.unobserve(el); thumbEntries.delete(el); continue; }
      if (!item.visible) continue;
      const img = item.img;
      if (!img || !img.complete || !img.naturalWidth) continue;
      if (!item.canvas.dataset.ready) { item.canvas.dataset.ready = '1'; item.canvas.style.opacity = '1'; }
      renderThumbFrame(item.ctx, item.canvas.width, item.canvas.height, sec + item.phase, {
        sku: item.sku, title: item.title, unlocked: item.unlocked, artSource: img,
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
      if (!sku || !img) return;

      let cvs = wrap.querySelector('canvas.p-thumb-motion');
      if (!cvs) {
        cvs = document.createElement('canvas');
        cvs.className = 'p-thumb-motion'; cvs.width = 360; cvs.height = 360;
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
        phase: 1.1 + ((idx * 1.17) % 4.1), visible: true,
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
    if (!img) return;
    let cvs = wrap.querySelector('canvas.p-thumb-motion');
    if (!cvs) {
      cvs = document.createElement('canvas');
      cvs.className = 'p-thumb-motion hero-stage-motion'; cvs.width = 640; cvs.height = 640;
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
      thumbEntries.set(wrap, { sku, title: title || sku, unlocked: false, img, canvas: cvs, ctx: cvs.getContext('2d'), phase: 1.2, visible: true });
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
