// KAZEPLAY Signature Kinetic Split-Prism K Logo Engine (`web/kaze_logo_motion.js`)
// Replaces static navbar logos across /, /iklan, /tools & /filosofi with a live, razor-sharp
// Paul Rand x Saul Bass animated Split-Prism K SVG emblem + interactive /iklan Media Emblem!
(function (root) {
  const STYLE_ID = 'kp-logo-motion-css';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      .kp-k-svg { display: block; width: 100%; height: 100%; overflow: visible; }
      .kp-k-pillar { transform-origin: 26% 50%; animation: kpPillarBreath 5.4s cubic-bezier(.22,1,.36,1) infinite; }
      .kp-k-top { transform-origin: 48% 50%; animation: kpBladeTop 5.4s cubic-bezier(.22,1,.36,1) infinite; }
      .kp-k-bot { transform-origin: 48% 50%; animation: kpBladeBot 5.4s cubic-bezier(.22,1,.36,1) infinite; }
      .kp-k-accent-dot { transform-origin: 82% 20%; animation: kpDotPulse 5.4s ease-in-out infinite; }
      a:hover .kp-k-top, .kp-emblem-card:hover .kp-k-top { animation: kpBladeTopHover .65s cubic-bezier(.22,1,.36,1) forwards; }
      a:hover .kp-k-bot, .kp-emblem-card:hover .kp-k-bot { animation: kpBladeBotHover .65s cubic-bezier(.22,1,.36,1) forwards; }
      @keyframes kpPillarBreath {
        0%, 100% { transform: scaleY(1); }
        10% { transform: scaleY(0.88); }
        22% { transform: scaleY(1); }
      }
      @keyframes kpBladeTop {
        0%, 72%, 100% { transform: translate(0, 0); opacity: 1; }
        8% { transform: translate(8px, -7px); opacity: 0.85; }
        20% { transform: translate(0, 0); opacity: 1; }
      }
      @keyframes kpBladeBot {
        0%, 72%, 100% { transform: translate(0, 0); }
        12% { transform: translate(9px, 8px); }
        24% { transform: translate(0, 0); }
      }
      @keyframes kpDotPulse {
        0%, 100% { opacity: 0.9; transform: scale(1); }
        50% { opacity: 0.35; transform: scale(0.7); }
      }
      @keyframes kpBladeTopHover {
        0% { transform: translate(-7px, 5px); }
        55% { transform: translate(4px, -3px); }
        100% { transform: translate(0, 0); }
      }
      @keyframes kpBladeBotHover {
        0% { transform: translate(-5px, -5px); }
        60% { transform: translate(5px, 4px); }
        100% { transform: translate(0, 0); }
      }
      /* Interactive Kinetic Brand Emblem for /iklan Hero & Header */
      .kp-emblem-card {
        display: inline-flex;
        align-items: center;
        gap: 14px;
        padding: 10px 16px 10px 12px;
        background: #111116;
        border: 1px solid rgba(212, 184, 134, 0.38);
        margin-bottom: 18px;
        cursor: pointer;
        user-select: none;
      }
      .kp-emblem-box {
        width: 46px;
        height: 46px;
        flex-shrink: 0;
        position: relative;
        background: #0b0b0e;
        border: 1px solid rgba(212, 184, 134, 0.5);
        display: grid;
        place-items: center;
        padding: 6px;
      }
      .kp-emblem-meta { display: flex; flex-direction: column; gap: 2px; text-align: left; }
      .kp-emblem-k {
        font-family: 'JetBrains Mono', monospace;
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.16em;
        color: #d4b886;
      }
      .kp-emblem-t {
        font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
        font-size: 12.5px;
        font-weight: 700;
        color: #faf9f6;
      }
      @media (prefers-reduced-motion: reduce) {
        .kp-k-pillar, .kp-k-top, .kp-k-bot, .kp-k-accent-dot { animation: none !important; }
      }
    `;
    document.head.appendChild(st);
  }

  function buildSvg(variant) {
    const isLightBg = variant === 'light';
    const bg = isLightBg ? '#141413' : '#0E0E10';
    const fg = '#FAF9F6';
    const acc = variant === 'sienna' ? '#C84B28' : '#E3A82B';
    return `
      <svg class="kp-k-svg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="2" y="2" width="96" height="96" rx="14" fill="${bg}"/>
        <rect class="kp-k-pillar" x="21" y="18" width="16" height="64" fill="${fg}"/>
        <polygon class="kp-k-top" points="42,50 69,18 81,18 81,32 54,50" fill="${fg}"/>
        <polygon class="kp-k-bot" points="42,50 54,50 81,68 81,82 69,82" fill="${acc}"/>
        <rect class="kp-k-accent-dot" x="76" y="14" width="6" height="6" fill="${acc}"/>
      </svg>`;
  }

  function mountHeaderLogos() {
    injectStyles();
    const selectors = [
      '.split-tb-brand .brand-mark',
      '.navbar .brand-mark',
      '.phi-brand .phi-mark',
      '.tl-brand .tl-mark',
    ];
    document.querySelectorAll(selectors.join(', ')).forEach((el) => {
      if (el.dataset.kpLogoMounted) return;
      el.dataset.kpLogoMounted = '1';
      el.style.padding = '0';
      el.style.overflow = 'hidden';
      const isFilo = el.classList.contains('phi-mark');
      el.innerHTML = buildSvg(isFilo ? 'sienna' : 'gold');
    });

    // Also upgrade optional /iklan Kinetic Brand Emblem mount if present!
    const emblemMount = document.getElementById('kpIklanLogoEmblem');
    if (emblemMount && !emblemMount.dataset.kpLogoMounted) {
      emblemMount.dataset.kpLogoMounted = '1';
      emblemMount.innerHTML = `
        <div class="kp-emblem-card" title="KAZEPLAY Split-Prism Kinetic Identity (Klik untuk replay motion)" onclick="this.classList.remove('replaying'); void this.offsetWidth; this.classList.add('replaying');">
          <div class="kp-emblem-box">${buildSvg('gold')}</div>
          <div class="kp-emblem-meta">
            <span class="kp-emblem-k">KAZEPLAY · KINETIC LOGO SYSTEM</span>
            <span class="kp-emblem-t">Split-Prism K · 8-Channel Broadcast Identity</span>
          </div>
        </div>`;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountHeaderLogos);
  } else {
    mountHeaderLogos();
  }

  root.KazeLogoMotion = { mountHeaderLogos, buildSvg };
})(typeof window !== 'undefined' ? window : globalThis);
