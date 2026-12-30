// KAZEPLAY Live Server & Connectivity Monitor (`web/server_status.js`)
// Real-time detection of Browser Offline/Online + Vercel Cloud API + Termux Broadcast Backend health.
// Never lets a user hang silently when disconnected or experiencing server disruption!
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const STATE = {
    status: 'checking', // 'online' | 'degraded' | 'offline' | 'api_error'
    online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    lastData: null,
    dismissedForStatus: '',
    timer: null,
  };

  function ensureStyles() {
    if (document.getElementById('kpHealthCss')) return;
    const st = document.createElement('style');
    st.id = 'kpHealthCss';
    st.textContent = `
      .kp-srv-banner {
        position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%) translateY(140%);
        z-index: 9500; width: min(680px, calc(100vw - 24px));
        background: #0d0d11; color: #faf9f6; border: 1px solid #d4b886;
        padding: 13px 16px; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
        box-shadow: 0 22px 48px rgba(0,0,0,0.45);
        transition: transform .42s cubic-bezier(.22,1,.36,1), opacity .3s ease;
        opacity: 0; pointer-events: none;
      }
      @media (max-width: 860px) { .kp-srv-banner { bottom: 82px; } }
      .kp-srv-banner.show { transform: translateX(-50%) translateY(0); opacity: 1; pointer-events: auto; }
      .kp-srv-banner.is-error { border-color: #ef4444; background: #160a0c; }
      .kp-srv-banner.is-ok { border-color: #22c55e; background: #09170f; }
      .kp-srv-dot { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
      .kp-srv-banner.is-warn .kp-srv-dot { background: #f59e0b; box-shadow: 0 0 10px rgba(245,158,11,.9); }
      .kp-srv-banner.is-error .kp-srv-dot { background: #ef4444; box-shadow: 0 0 10px rgba(239,68,68,.9); }
      .kp-srv-banner.is-ok .kp-srv-dot { background: #22c55e; box-shadow: 0 0 10px rgba(34,197,94,.9); }
      .kp-srv-title { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #e8ce98; margin-bottom: 3px; }
      .kp-srv-banner.is-error .kp-srv-title { color: #fca5a5; }
      .kp-srv-banner.is-ok .kp-srv-title { color: #86efac; }
      .kp-srv-msg { font-size: 12px; line-height: 1.5; color: #d6d3cc; }
      .kp-srv-acts { display: flex; gap: 6px; flex-shrink: 0; align-items: center; }
      .kp-srv-btn { background: transparent; border: 1px solid rgba(212,184,134,.55); color: #faf9f6; padding: 6px 10px; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 700; letter-spacing: .06em; cursor: pointer; white-space: nowrap; }
      .kp-srv-btn:hover { background: #d4b886; color: #0e0e10; }
      .kp-srv-close { background: transparent; border: 0; color: #9c9992; font-size: 17px; cursor: pointer; padding: 2px 6px; line-height: 1; }
      .kp-srv-close:hover { color: #fff; }
      .kp-srv-pill { display: inline-flex; align-items: center; gap: 6px; font-family: 'JetBrains Mono', monospace; font-size: 9.5px; letter-spacing: .1em; text-transform: uppercase; cursor: pointer; }
      @media (max-width: 600px) {
        .kp-srv-banner { flex-direction: column; padding: 12px 13px; }
        .kp-srv-acts { width: 100%; justify-content: flex-end; }
      }
    `;
    document.head.appendChild(st);
  }

  function getBanner() {
    ensureStyles();
    let el = document.getElementById('kpServerStatusBanner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'kpServerStatusBanner';
      el.className = 'kp-srv-banner';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.innerHTML = `
        <div style="display:flex;gap:10px;align-items:flex-start;flex:1;min-width:0;">
          <span class="kp-srv-dot" aria-hidden="true"></span>
          <div style="min-width:0;">
            <div id="kpSrvTitle" class="kp-srv-title">STATUS SERVER</div>
            <div id="kpSrvMsg" class="kp-srv-msg"></div>
          </div>
        </div>
        <div class="kp-srv-acts">
          <button type="button" id="kpSrvRetry" class="kp-srv-btn">Coba Lagi ↻</button>
          <button type="button" id="kpSrvClose" class="kp-srv-close" aria-label="Tutup">×</button>
        </div>
      `;
      document.body.appendChild(el);
      el.querySelector('#kpSrvRetry').addEventListener('click', () => {
        STATE.dismissedForStatus = '';
        checkNow(true);
      });
      el.querySelector('#kpSrvClose').addEventListener('click', () => {
        STATE.dismissedForStatus = STATE.status;
        el.classList.remove('show');
      });
    }
    return el;
  }

  function updateLedBeacon(kind, text) {
    const beacon = document.querySelector('.led-beacon');
    if (!beacon) return;
    const dot = beacon.querySelector('.led-beacon-dot');
    const lbl = beacon.querySelector('span:last-child');
    if (dot) {
      if (kind === 'online') {
        dot.style.background = '#22c55e';
        dot.style.boxShadow = '0 0 8px rgba(34,197,94,0.9), 0 0 16px rgba(34,197,94,0.45)';
      } else if (kind === 'degraded') {
        dot.style.background = '#f59e0b';
        dot.style.boxShadow = '0 0 8px rgba(245,158,11,0.9), 0 0 16px rgba(245,158,11,0.45)';
      } else {
        dot.style.background = '#ef4444';
        dot.style.boxShadow = '0 0 8px rgba(239,68,68,0.9), 0 0 16px rgba(239,68,68,0.45)';
      }
    }
    if (lbl && text) lbl.textContent = text;
    beacon.title = STATE.lastData && STATE.lastData.message ? STATE.lastData.message : 'Klik untuk cek status server live';
    if (!beacon.dataset.healthClickBound) {
      beacon.dataset.healthClickBound = '1';
      beacon.style.cursor = 'pointer';
      beacon.addEventListener('click', () => {
        STATE.dismissedForStatus = '';
        checkNow(true);
      });
    }
  }

  function showBanner(kind, title, msg, autoHideMs) {
    const el = getBanner();
    el.className = `kp-srv-banner show is-${kind}`;
    el.querySelector('#kpSrvTitle').textContent = title;
    el.querySelector('#kpSrvMsg').textContent = msg;
    if (autoHideMs > 0) {
      setTimeout(() => {
        if (STATE.status === 'online') el.classList.remove('show');
      }, autoHideMs);
    }
  }

  async function checkNow(manualClick) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      STATE.online = false;
      STATE.status = 'offline';
      updateLedBeacon('error', 'OFFLINE');
      showBanner(
        'error',
        '⚠ KONEKSI INTERNET TERPUTUS',
        'Perangkat Anda sedang offline. Editor kanvas lokal tetap bisa dibuka, namun pembayaran, verifikasi lisensi & pengiriman iklan membutuhkan koneksi internet.',
        0
      );
      return;
    }

    const prevStatus = STATE.status;
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
      const r = await fetch('/api/health', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
      if (tid) clearTimeout(tid);
      if (!r.ok) throw new Error('HTTP_' + r.status);
      const d = await r.json();
      STATE.lastData = d;
      STATE.online = true;

      if (d.status === 'online' && !d.maintenance) {
        STATE.status = 'online';
        updateLedBeacon('online', window.location.pathname.includes('iklan') ? 'ON AIR · 8 KANAL' : 'LIVE STUDIO');
        if (manualClick || (prevStatus && prevStatus !== 'checking' && prevStatus !== 'online')) {
          showBanner('ok', '✓ SERVER PULIH & KEMBALI NORMAL', d.message || 'Seluruh sistem KAZEPLAY kembali beroperasi normal.', 4500);
        } else {
          const b = document.getElementById('kpServerStatusBanner');
          if (b) b.classList.remove('show');
        }
      } else {
        STATE.status = 'maintenance';
        updateLedBeacon('error', 'MAINTENANCE');
        if (manualClick || STATE.dismissedForStatus !== 'maintenance') {
          showBanner(
            'error',
            '⚠ SERVER SEDANG GANGGUAN / MAINTENANCE SEMENTARA',
            'Mohon maaf, server pembayaran & broadcast sedang gangguan / maintenance sementara. Katalog, Studio Editor & Tools Gratis tetap bisa dicoba, namun transaksi ditutup sementara agar dana Anda tetap aman. Silakan coba lagi beberapa saat lagi. Info: kazeplayid@gmail.com',
            0
          );
        }
      }
      try { window.dispatchEvent(new CustomEvent('kaze:health-change', { detail: { status: STATE.status, maintenance: STATE.status !== 'online' } })); } catch (_) {}
    } catch (_) {
      STATE.status = 'api_error';
      updateLedBeacon('error', 'SERVER GANGGUAN');
      if (manualClick || STATE.dismissedForStatus !== 'api_error') {
        showBanner(
          'error',
          '⚠ GANGGUAN KONEKSI KE SERVER KAZEPLAY',
          'Saat ini terjadi gangguan komunikasi dengan server (timeout / jaringan terputus). Mohon jangan transfer dulu — klik "Coba Lagi" dalam beberapa menit atau hubungi kazeplayid@gmail.com.',
          0
        );
      }
      try { window.dispatchEvent(new CustomEvent('kaze:health-change', { detail: { status: STATE.status, maintenance: true } })); } catch (_) {}
    }
  }

  window.addEventListener('offline', () => {
    STATE.dismissedForStatus = '';
    checkNow(true);
  });
  window.addEventListener('online', () => {
    STATE.dismissedForStatus = '';
    checkNow(true);
  });

  window.KazeHealth = Object.freeze({
    checkNow,
    isMaintenance: () => STATE.status === 'maintenance' || STATE.status === 'api_error' || STATE.status === 'offline',
    getStatus: () => ({ status: STATE.status, online: STATE.online, maintenance: STATE.status !== 'online' && STATE.status !== 'checking', data: STATE.lastData }),
  });

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => checkNow(false), 750);
    STATE.timer = setInterval(() => {
      if (!document.hidden) checkNow(false);
    }, 45000);
  });
})();
