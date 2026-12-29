// KAZEPLAY Official Full-White Pixar-Style Kinetic Logo Engine (`web/kaze_logo_motion.js`)
// Uses the EXACT 3 pure-white (#FFFFFF) paths from `/assets/brand/favicon.svg` on `#0A0A0B`:
//   1. Pillar (I)    : M22.5 22H35V78H22.5V22Z
//   2. Chevron (<)   : M62 22H77.5L56.8 50L77.5 78H62L41.3 50L62 22Z
//   3. Play Tri (▶)  : M66.8 41.2L77.5 50L66.8 58.8V41.2Z
// Animated with Pixar 12-Principles-of-Animation character craft (anticipation, squash & stretch,
// Luxo-style parabolic hopping Play triangle, elastic landing settle, and crisp cinema spotlight sweep)
// while keeping the logo 100% FULL WHITE (#FFFFFF) — zero fake recoloring!
(function (root) {
  const STYLE_ID = 'kp-pixar-logo-css';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      .kp-logo-svg { display: block; width: 100%; height: 100%; overflow: visible; }
      .kp-px-pillar { transform-box: fill-box; transform-origin: 50% 100%; animation: kpPxPillar 6.2s cubic-bezier(.22,1,.36,1) infinite; }
      .kp-px-chevron { transform-box: fill-box; transform-origin: 20% 50%; animation: kpPxChevron 6.2s cubic-bezier(.22,1,.36,1) infinite; }
      .kp-px-play { transform-box: fill-box; transform-origin: 50% 85%; animation: kpPxPlayHop 6.2s cubic-bezier(.22,1,.36,1) infinite; }
      .kp-px-gleam { transform-box: fill-box; animation: kpPxGleam 6.2s ease-in-out infinite; pointer-events: none; }

      /* Replay playful Pixar hop immediately on hover or click! */
      .kp-logo-trigger:hover .kp-px-pillar, .kp-replay .kp-px-pillar { animation: kpPxPillarHover 1.15s cubic-bezier(.22,1,.36,1) forwards; }
      .kp-logo-trigger:hover .kp-px-chevron, .kp-replay .kp-px-chevron { animation: kpPxChevronHover 1.15s cubic-bezier(.22,1,.36,1) forwards; }
      .kp-logo-trigger:hover .kp-px-play, .kp-replay .kp-px-play { animation: kpPxPlayHover 1.15s cubic-bezier(.22,1,.36,1) forwards; }

      /* PIXAR PRINCIPLE: Pillar drops in with squash-and-stretch, wobbles when ▶ hops in, then rests crisp */
      @keyframes kpPxPillar {
        0%      { transform: translateY(-22px) scaleX(0.84) scaleY(1.22); opacity: 0; }
        5%      { transform: translateY(0px)   scaleX(1.24) scaleY(0.76); opacity: 1; }
        9%      { transform: translateY(-4px)  scaleX(0.92) scaleY(1.09); }
        13%     { transform: translateY(0px)   scaleX(1.03) scaleY(0.97); }
        16%, 29%{ transform: translateY(0px)   scaleX(1)    scaleY(1); }
        /* Gentle sympathetic bump when ▶ lands inside < */
        32%     { transform: translateX(-2.5px) scaleX(1.06) scaleY(0.95); }
        36%     { transform: translateX(1px)    scaleX(0.98) scaleY(1.02); }
        40%,100%{ transform: translate(0, 0)    scale(1, 1); opacity: 1; }
      }

      /* PIXAR PRINCIPLE: Chevron swings in with anticipation & reacts playfully to ▶ landing */
      @keyframes kpPxChevron {
        0%, 6%  { transform: translateX(26px) scaleX(0.82) scaleY(1.12); opacity: 0; }
        12%     { transform: translateX(-4px) scaleX(1.12) scaleY(0.91); opacity: 1; }
        16%     { transform: translateX(2px)  scaleX(0.97) scaleY(1.03); }
        20%, 29%{ transform: translateX(0)    scale(1, 1); }
        /* Elastic recoil when Play Triangle lands inside its pocket */
        32%     { transform: translateX(-3px) scaleX(0.94) scaleY(1.08); }
        36%     { transform: translateX(1.5px) scaleX(1.03) scaleY(0.98); }
        40%,100%{ transform: translate(0, 0)  scale(1, 1); opacity: 1; }
      }

      /* PIXAR LUXO-STYLE STAR: Play Triangle (▶) hops across in 2 bouncy arcs with squash/stretch & settles inside K! */
      @keyframes kpPxPlayHop {
        0%, 12% { transform: translate(24px, -28px) rotate(-18deg) scale(0.7, 1.28); opacity: 0; }
        16%     { transform: translate(16px, 12px)  rotate(6deg)   scale(1.28, 0.72); opacity: 1; }
        20%     { transform: translate(10px, -16px) rotate(-12deg) scale(0.82, 1.24); }
        24%     { transform: translate(5px,  7px)   rotate(5deg)   scale(1.24, 0.76); }
        28%     { transform: translate(1px,  -9px)  rotate(-6deg)  scale(0.88, 1.16); }
        32%     { transform: translate(0px,  1px)   rotate(0deg)   scale(1.22, 0.80); }
        36%     { transform: translate(0px, -1.5px) rotate(0deg)   scale(0.94, 1.07); }
        40%, 74%{ transform: translate(0px,  0px)   rotate(0deg)   scale(1, 1); opacity: 1; }
        /* Subtle playful Luxo-curiosity nod mid-idle (still 100% pure white!) */
        77%     { transform: translate(0px, 1px)    rotate(0deg)   scale(1.12, 0.88); }
        81%     { transform: translate(3.5px, -3px) rotate(-8deg)  scale(0.92, 1.10); }
        85%     { transform: translate(0px, 0.5px)  rotate(0deg)   scale(1.08, 0.93); }
        89%,100%{ transform: translate(0px, 0px)    rotate(0deg)   scale(1, 1); opacity: 1; }
      }

      /* Crisp pure-white cinema spotlight sweep right after ▶ settles */
      @keyframes kpPxGleam {
        0%, 35%  { transform: translateX(-120px) skewX(-22deg); opacity: 0; }
        44%      { opacity: 0.28; }
        54%, 100%{ transform: translateX(130px) skewX(-22deg); opacity: 0; }
      }

      @keyframes kpPxPillarHover {
        0%   { transform: scale(1, 1); }
        28%  { transform: scaleX(1.14) scaleY(0.86); }
        58%  { transform: translateY(-4px) scaleX(0.94) scaleY(1.07); }
        100% { transform: scale(1, 1); }
      }
      @keyframes kpPxChevronHover {
        0%   { transform: translateX(0) scale(1, 1); }
        30%  { transform: translateX(-4px) scaleX(0.92) scaleY(1.08); }
        62%  { transform: translateX(3px)  scaleX(1.04) scaleY(0.97); }
        100% { transform: translateX(0) scale(1, 1); }
      }
      @keyframes kpPxPlayHover {
        0%   { transform: translate(0, 0) scale(1, 1); }
        20%  { transform: translate(0, 3px) scale(1.24, 0.76); }
        48%  { transform: translate(7px, -11px) rotate(-14deg) scale(0.84, 1.22); }
        74%  { transform: translate(0, 2px) rotate(4deg) scale(1.20, 0.82); }
        100% { transform: translate(0, 0) rotate(0deg) scale(1, 1); }
      }

      /* /iklan Pixar Cinema Logo Showcase Card (Full White on Obsidian — Zero Fake Colors!) */
      .kp-pixar-stage-card {
        display: inline-flex;
        align-items: center;
        gap: 16px;
        padding: 10px 18px 10px 10px;
        background: #0a0a0b;
        border: 1px solid rgba(255, 255, 255, 0.18);
        margin-bottom: 18px;
        cursor: pointer;
        user-select: none;
        transition: border-color .2s;
      }
      .kp-pixar-stage-card:hover { border-color: rgba(255, 255, 255, 0.55); }
      .kp-pixar-canvas-box {
        width: 56px;
        height: 56px;
        flex-shrink: 0;
        border-radius: 13px;
        overflow: hidden;
        background: #0a0a0b;
        border: 1px solid rgba(255, 255, 255, 0.16);
      }
      .kp-pixar-meta { display: flex; flex-direction: column; gap: 3px; text-align: left; }
      .kp-pixar-k {
        font-family: 'JetBrains Mono', monospace;
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.16em;
        color: #ffffff;
        opacity: 0.72;
      }
      .kp-pixar-t {
        font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
        font-size: 13px;
        font-weight: 700;
        color: #ffffff;
      }
      .kp-pixar-hint {
        font-family: 'JetBrains Mono', monospace;
        font-size: 9px;
        color: #a1a1aa;
        letter-spacing: 0.08em;
      }

      @media (prefers-reduced-motion: reduce) {
        .kp-px-pillar, .kp-px-chevron, .kp-px-play, .kp-px-gleam { animation: none !important; }
      }
    `;
    document.head.appendChild(st);
  }

  // Exact 1:1 original KAZEPLAY Full-White SVG from `/assets/brand/favicon.svg` + Pixar squash/stretch animation!
  function buildOriginalWhiteSvg(uid) {
    const clipId = 'kpLogoClip_' + (uid || Math.random().toString(36).slice(2, 7));
    return `
      <svg class="kp-logo-svg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <clipPath id="${clipId}">
            <rect width="100" height="100" rx="23.5"/>
          </clipPath>
        </defs>
        <g clip-path="url(#${clipId})">
          <rect width="100" height="100" rx="23.5" fill="#0A0A0B"/>
          <path class="kp-px-pillar" fill="#FFFFFF" d="M22.5 22H35V78H22.5V22Z"/>
          <path class="kp-px-chevron" fill="#FFFFFF" d="M62 22H77.5L56.8 50L77.5 78H62L41.3 50L62 22Z"/>
          <path class="kp-px-play" fill="#FFFFFF" d="M66.8 41.2L77.5 50L66.8 58.8V41.2Z"/>
          <rect class="kp-px-gleam" x="0" y="0" width="28" height="100" fill="#FFFFFF"/>
        </g>
      </svg>`;
  }

  // Interactive 60fps Canvas Pixar Hop Cinema for /iklan Showcase (100% Pure White on Obsidian + Soft Spotlight Cone!)
  function startPixarCanvas(canvas) {
    if (!canvas || canvas.dataset.kpPixarRun) return;
    canvas.dataset.kpPixarRun = '1';
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const S = W / 100;
    let t0 = performance.now();

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const seg = (t, a, b) => clamp((t - a) / Math.max(0.0001, b - a), 0, 1);
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);

    function drawPillarPath() {
      ctx.beginPath(); ctx.rect(22.5, 22, 12.5, 56); ctx.fill();
    }
    function drawChevronPath() {
      ctx.beginPath();
      ctx.moveTo(62, 22); ctx.lineTo(77.5, 22); ctx.lineTo(56.8, 50);
      ctx.lineTo(77.5, 78); ctx.lineTo(62, 78); ctx.lineTo(41.3, 50);
      ctx.closePath(); ctx.fill();
    }
    function drawPlayPath() {
      ctx.beginPath();
      ctx.moveTo(66.8, 41.2); ctx.lineTo(77.5, 50); ctx.lineTo(66.8, 58.8);
      ctx.closePath(); ctx.fill();
    }

    function frame(now) {
      const dur = 5.4;
      const t = ((now - t0) / 1000) % dur;
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.scale(S, S);
      ctx.fillStyle = '#0A0A0B';
      ctx.fillRect(0, 0, 100, 100);

      // Subtle Pixar studio overhead soft white floor spotlight cone!
      const spotA = t < 0.35 ? seg(t, 0, 0.35) * 0.14 : 0.14;
      const grd = ctx.createRadialGradient(50, 22, 4, 50, 56, 56);
      grd.addColorStop(0, `rgba(255,255,255,${spotA.toFixed(3)})`);
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, 100, 100);

      // Soft studio floor contact shadow ellipse directly under the logo
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.beginPath(); ctx.ellipse(50, 82, 28, 3.2, 0, 0, Math.PI * 2); ctx.fill();

      // 1. PILLAR (I): Pixar drop + elastic squash on floor + sympathetic bump when ▶ lands!
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      let py = 0, psx = 1, psy = 1, pAlpha = 1;
      if (t < 0.42) {
        const p = seg(t, 0, 0.42);
        py = lerp(-46, 0, p * p);
        psx = 0.85; psy = 1.22; pAlpha = clamp(p * 3, 0, 1);
      } else if (t < 0.72) {
        const p = seg(t, 0.42, 0.72);
        const w = Math.sin(p * Math.PI * 2) * (1 - p);
        psx = 1 + 0.24 * (1 - p) - w * 0.08;
        psy = 1 - 0.24 * (1 - p) + w * 0.10;
      } else if (t > 2.02 && t < 2.38) {
        const p = seg(t, 2.02, 2.38);
        const w = Math.sin(p * Math.PI * 2) * (1 - p);
        psx = 1 + w * 0.07; psy = 1 - w * 0.06;
      }
      ctx.globalAlpha = pAlpha;
      ctx.translate(28.75, 78 + py); ctx.scale(psx, psy); ctx.translate(-28.75, -78);
      drawPillarPath();
      ctx.restore();

      // 2. CHEVRON (<): Slides in with anticipation + elastic recoil when ▶ lands inside!
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      let cx = 0, csx = 1, csy = 1, cAlpha = 1;
      if (t < 0.35) { cAlpha = 0; }
      else if (t < 0.82) {
        const p = easeOut(seg(t, 0.35, 0.82));
        cx = lerp(34, 0, p);
        csx = lerp(0.82, 1.0, p); csy = lerp(1.12, 1.0, p);
        cAlpha = clamp(p * 2.5, 0, 1);
      } else if (t > 2.02 && t < 2.42) {
        const p = seg(t, 2.02, 2.42);
        const w = Math.sin(p * Math.PI * 2) * (1 - p);
        cx = -w * 3.5; csx = 1 - w * 0.06; csy = 1 + w * 0.08;
      }
      ctx.globalAlpha = cAlpha;
      ctx.translate(56 + cx, 50); ctx.scale(csx, csy); ctx.translate(-56, -50);
      drawChevronPath();
      ctx.restore();

      // 3. PLAY TRIANGLE (▶): Luxo Jr. 3-Hop Parabolic Arc with Squash & Stretch landing cleanly in the K pocket!
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      let tx = 0, ty = 0, tsx = 1, tsy = 1, trot = 0, tAlpha = 1;
      if (t < 0.72) {
        tAlpha = 0;
      } else if (t < 1.18) {
        // Hop 1: enters from right edge -> bounces
        const p = seg(t, 0.72, 1.18);
        tx = lerp(28, 13, p);
        ty = -Math.sin(p * Math.PI) * 26 + 10 * (1 - Math.sin(p * Math.PI));
        tsx = lerp(0.82, 1.24, Math.abs(p - 0.5) * 2);
        tsy = lerp(1.22, 0.76, Math.abs(p - 0.5) * 2);
        trot = lerp(-0.32, 0.14, p);
        tAlpha = clamp(p * 3, 0, 1);
      } else if (t < 1.62) {
        // Hop 2: bouncy mid-arc closer to K
        const p = seg(t, 1.18, 1.62);
        tx = lerp(13, 5, p);
        ty = -Math.sin(p * Math.PI) * 20 + 6 * (1 - Math.sin(p * Math.PI));
        tsx = p < 0.15 || p > 0.85 ? 1.24 : 0.84;
        tsy = p < 0.15 || p > 0.85 ? 0.76 : 1.20;
        trot = -0.22 * Math.sin(p * Math.PI);
      } else if (t < 2.04) {
        // Hop 3: joyful final leap straight into the exact center pocket of < !
        const p = seg(t, 1.62, 2.04);
        tx = lerp(5, 0, p);
        ty = -Math.sin(p * Math.PI) * 14;
        tsx = p > 0.84 ? 1.24 : 0.86;
        tsy = p > 0.84 ? 0.78 : 1.18;
        trot = -0.14 * Math.sin(p * Math.PI);
      } else if (t < 2.42) {
        // Elastic Pixar settle inside pocket!
        const p = seg(t, 2.04, 2.42);
        const w = Math.sin(p * Math.PI * 2.5) * (1 - p);
        tsx = 1 + w * 0.22; tsy = 1 - w * 0.20;
      } else if (t > 4.05 && t < 4.55) {
        // Playful Pixar curiosity nudge (looks forward, settles back!)
        const p = seg(t, 4.05, 4.55);
        tx = Math.sin(p * Math.PI) * 3.8;
        ty = -Math.sin(p * Math.PI) * 2.5;
        trot = -Math.sin(p * Math.PI) * 0.14;
      }
      ctx.globalAlpha = tAlpha;
      ctx.translate(71.5 + tx, 50 + ty); ctx.rotate(trot); ctx.scale(tsx, tsy); ctx.translate(-71.5, -50);
      drawPlayPath();
      ctx.restore();

      // 4. Subtle pure-white radial burst ring right when ▶ clicks into place!
      if (t > 2.02 && t < 2.55) {
        const p = seg(t, 2.02, 2.55);
        ctx.strokeStyle = `rgba(255,255,255,${((1 - p) * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(71.5, 50, 6 + p * 26, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }

    canvas._resetPixar = () => { t0 = performance.now(); };
    requestAnimationFrame(frame);
  }

  function mountHeaderLogos() {
    injectStyles();
    const selectors = [
      '.split-tb-brand .brand-mark',
      '.navbar .brand-mark',
      '.phi-brand .phi-brand-box',
      '.phi-brand .phi-mark',
      '.tl-brand .tl-mark',
    ];
    let idx = 0;
    document.querySelectorAll(selectors.join(', ')).forEach((el) => {
      if (el.dataset.kpLogoMounted) return;
      el.dataset.kpLogoMounted = '1';
      el.style.padding = '0';
      el.style.overflow = 'hidden';
      el.style.background = '#0A0A0B';
      el.style.borderRadius = '6px';
      el.innerHTML = buildOriginalWhiteSvg('hdr' + (++idx));
      const link = el.closest('a');
      if (link) link.classList.add('kp-logo-trigger');
    });

    // Upgrade /iklan Kinetic Logo Showcase to 100% Full-White Pixar Cinema Stage!
    const emblemMount = document.getElementById('kpIklanLogoEmblem');
    if (emblemMount && !emblemMount.dataset.kpLogoMounted) {
      emblemMount.dataset.kpLogoMounted = '1';
      emblemMount.innerHTML = `
        <div class="kp-pixar-stage-card" title="Klik untuk ulang animasi logo KAZEPLAY">
          <div class="kp-pixar-canvas-box">
            <canvas id="kpIklanPixarCanvas" width="160" height="160" style="width:100%;height:100%;display:block;"></canvas>
          </div>
          <div class="kp-pixar-meta">
            <span class="kp-pixar-k">KAZEPLAY · OFFICIAL MONOGRAM</span>
            <span class="kp-pixar-t">Full-White Kinetic Logo · 8 Channels</span>
            <span class="kp-pixar-hint">KLIK UNTUK REPLAY ANIMASI ↺</span>
          </div>
        </div>`;
      const cvs = document.getElementById('kpIklanPixarCanvas');
      startPixarCanvas(cvs);
      emblemMount.querySelector('.kp-pixar-stage-card')?.addEventListener('click', () => {
        if (cvs && cvs._resetPixar) cvs._resetPixar();
      });
    }
  }

  function replaySvg(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.classList.remove('kp-replay');
    void el.offsetWidth;
    el.classList.add('kp-replay');
    setTimeout(() => el.classList.remove('kp-replay'), 1200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountHeaderLogos);
  } else {
    mountHeaderLogos();
  }

  root.KazeLogoMotion = { mountHeaderLogos, buildOriginalWhiteSvg, startPixarCanvas, replaySvg };
})(typeof window !== 'undefined' ? window : globalThis);
