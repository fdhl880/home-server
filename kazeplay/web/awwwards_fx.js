// KAZEPLAY Awwwards SOTD Interactive Experience Layer (`web/awwwards_fx.js`)
// 1. Top-edge Champagne Scroll Progress Hairline
// 2. First-Visit Architectural Monogram Curtain Reveal (0.65s smooth lift, sessionStorage gated)
// 3. 60FPS Generative Fine-Art Canvas Behind Hero (Picasso/Fibonacci Orbitals on /, Broadcast Telemetry Wave on /iklan)
// 4. Subtle 3D Museum Plinth Tilt + Cursor-Tracking Gallery Spotlight Sheen
// 5. Magnetic Desktop Exhibition Hover Cursor ("EDIT ↗" / "SERI ↗")
// 6. Kinetic Staggered Split-Word Hero Headline Choreography
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE_POINTER = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  // 1. Scroll Progress Hairline
  function mountScrollProgress() {
    if (document.getElementById('kpScrollProgress')) return;
    const bar = document.createElement('div');
    bar.id = 'kpScrollProgress';
    bar.className = 'kp-scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.max(0, Math.min(1, window.scrollY / h)) : 0;
      bar.style.transform = `scaleX(${pct.toFixed(4)})`;
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  // 2. Swift Editorial Curtain Intro (Only once per browser session, never blocks crawlers/tools!)
  function runEditorialCurtain() {
    if (REDUCED) return;
    const p = window.location.pathname || '/';
    if (p !== '/' && p !== '/index.html' && p !== '/iklan' && p !== '/iklan.html') return;
    try {
      if (sessionStorage.getItem('kp_curtain_seen') === '1') return;
      sessionStorage.setItem('kp_curtain_seen', '1');
    } catch (_) {}

    const isIklan = p.includes('iklan');
    const c = document.createElement('div');
    c.className = 'kp-curtain';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = `
      <div class="kp-curtain-inner">
        <div class="kp-curtain-mark">K</div>
        <div class="kp-curtain-lbl mono">${isIklan ? 'KAZEPLAY MEDIA NETWORK · 8 CHANNELS' : 'KAZEPLAY DESIGN HOUSE · MMXXVII'}</div>
        <div class="kp-curtain-line"></div>
      </div>`;
    document.body.appendChild(c);
    setTimeout(() => c.classList.add('lift'), 380);
    setTimeout(() => c.remove(), 1150);
  }

  // 3. Kinetic Split-Word Reveal for Hero H1
  function mountSplitHeroHeading() {
    if (REDUCED) return;
    const h1 = document.querySelector('.split-left h1, .hero h1, .ad-hero h1');
    if (!h1 || h1.dataset.kpSplit) return;
    h1.dataset.kpSplit = '1';
    let idx = 0;
    const wrapNode = (node) => {
      if (node.nodeType === 3) {
        const parts = node.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) {
            frag.appendChild(document.createTextNode(tok));
          } else {
            const outer = document.createElement('span');
            outer.className = 'kp-w-mask';
            const inner = document.createElement('span');
            inner.className = 'kp-w-in';
            inner.style.transitionDelay = `${Math.min(620, 90 + idx * 55)}ms`;
            inner.textContent = tok;
            outer.appendChild(inner);
            frag.appendChild(outer);
            idx++;
          }
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        Array.from(node.childNodes).forEach(wrapNode);
      }
    };
    Array.from(h1.childNodes).forEach(wrapNode);
    requestAnimationFrame(() => requestAnimationFrame(() => h1.classList.add('kp-split-live')));
  }

  // 4. 60FPS Generative Fine-Art Canvas Behind Hero
  function mountGenerativeHeroCanvas() {
    if (REDUCED) return;
    const hero = document.querySelector('.split-right, .hero, .ad-hero');
    if (!hero || hero.querySelector('.kp-hero-art-bg')) return;
    hero.style.position = 'relative';
    const cv = document.createElement('canvas');
    cv.className = 'kp-hero-art-bg';
    cv.setAttribute('aria-hidden', 'true');
    hero.prepend(cv);

    const ctx = cv.getContext('2d');
    const isBroadcast = document.body.classList.contains('theme-broadcast');
    const isDarkHero = isBroadcast || hero.classList.contains('split-right');
    let W = 0, H = 0, mx = 0.65, my = 0.45, tx = 0.65, ty = 0.45, raf = 0;

    const resize = () => {
      const r = hero.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      W = Math.max(300, r.width);
      H = Math.max(300, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      ty = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
    }, { passive: true });

    let t0 = performance.now();
    const draw = (now) => {
      if (document.hidden) { raf = requestAnimationFrame(draw); return; }
      const dt = (now - t0) * 0.001;
      mx += (tx - mx) * 0.055;
      my += (ty - my) * 0.055;
      ctx.clearRect(0, 0, W, H);

      const cx = W * (0.28 + mx * 0.16);
      const cy = H * (0.42 + my * 0.16);

      if (isBroadcast) {
        // Broadcast Kinetic Telemetry Sine Waves + Signal Crosshair
        ctx.save();
        for (let w = 0; w < 3; w++) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 14) {
            const amp = (16 + w * 9) * (0.7 + 0.3 * Math.sin(dt * 0.8 + w));
            const y = H * (0.35 + w * 0.16) + Math.sin(x * 0.0085 + dt * (1.2 + w * 0.35) + mx * 3.5) * amp;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = w === 0 ? 'rgba(212,184,134,0.22)' : 'rgba(250,249,246,0.06)';
          ctx.lineWidth = w === 0 ? 1.5 : 1;
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Fine-Art Museum Golden-Ratio Orbital Geometry + Picasso Single-Line Ribbon
        ctx.save();
        ctx.strokeStyle = isDarkHero ? 'rgba(212,184,134,0.16)' : 'rgba(154,118,64,0.14)';
        ctx.lineWidth = 1.1;
        [140, 226, 366].forEach((rad, i) => {
          ctx.beginPath();
          ctx.arc(cx, cy, rad, dt * (0.14 * (i % 2 ? -1 : 1)), dt * (0.14 * (i % 2 ? -1 : 1)) + Math.PI * 1.45);
          ctx.stroke();
        });
        // Delicate diagonal Swiss construction axis
        ctx.strokeStyle = isDarkHero ? 'rgba(250,249,246,0.06)' : 'rgba(14,14,16,0.055)';
        ctx.beginPath();
        ctx.moveTo(0, cy + 160);
        ctx.lineTo(W, cy - 160);
        ctx.stroke();
        // Flowing Picasso continuous gold line
        ctx.strokeStyle = isDarkHero ? 'rgba(212,184,134,0.22)' : 'rgba(154,118,64,0.19)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const ox = W * 0.44 + (mx - 0.5) * 40;
        const oy = H * 0.5 + (my - 0.5) * 32;
        ctx.moveTo(ox - 170, oy + 120);
        ctx.bezierCurveTo(
          ox - 90 + Math.sin(dt * 0.7) * 26, oy - 130,
          ox + 95, oy + 150 + Math.cos(dt * 0.6) * 24,
          ox + 190, oy - 110
        );
        ctx.stroke();
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  }

  // 5. 3D Museum Plinth Perspective Tilt + Dynamic Gallery Light Sheen
  function mountMuseumPlinthTilt() {
    if (REDUCED || !FINE_POINTER) return;
    const selector = '.split-stage-frame, .hero-frame, .p-card, .trend-card, .rm-cell';
    let activeCard = null;

    document.addEventListener('pointermove', (e) => {
      const card = e.target && e.target.closest ? e.target.closest(selector) : null;
      if (activeCard && activeCard !== card) {
        activeCard.style.transform = '';
        activeCard.style.removeProperty('--mx');
        activeCard.style.removeProperty('--my');
      }
      activeCard = card;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / Math.max(1, r.width);
      const py = (e.clientY - r.top) / Math.max(1, r.height);
      const rx = (0.5 - py) * 5.2;
      const ry = (px - 0.5) * 5.2;
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
    }, { passive: true });

    document.addEventListener('pointerout', (e) => {
      if (activeCard && (!e.relatedTarget || !activeCard.contains(e.relatedTarget))) {
        activeCard.style.transform = '';
        activeCard = null;
      }
    }, { passive: true });
  }

  // 6. Magnetic Exhibition Cursor Lens (Desktop Fine-Pointer Only!)
  function mountExhibitionCursor() {
    if (REDUCED || !FINE_POINTER) return;
    const dot = document.createElement('div');
    dot.id = 'kpMagCursor';
    dot.className = 'kp-mag-cursor';
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = 'EDIT ↗';
    document.body.appendChild(dot);

    let cx = -120, cy = -120, tx = -120, ty = -120, visible = false;
    document.addEventListener('mousemove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      const art = e.target && e.target.closest ? e.target.closest('.split-stage-frame, .hero-frame, .p-art-wrap, .trend-thumb, .rm-cell') : null;
      if (art) {
        dot.textContent = art.classList.contains('rm-cell') ? 'SERI ↗' : 'EDIT ↗';
        if (!visible) { visible = true; dot.classList.add('active'); }
      } else if (visible) {
        visible = false;
        dot.classList.remove('active');
      }
    }, { passive: true });
    document.addEventListener('mouseleave', () => { visible = false; dot.classList.remove('active'); });

    const tick = () => {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      dot.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${visible ? 1 : 0.45})`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  window.addEventListener('DOMContentLoaded', () => {
    mountScrollProgress();
    runEditorialCurtain();
    mountSplitHeroHeading();
    mountGenerativeHeroCanvas();
    mountMuseumPlinthTilt();
    mountExhibitionCursor();
  });
})();
