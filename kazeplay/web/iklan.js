// KazePlay Media Network — After-Effects-Grade 60FPS Motion Graphics Engine (16:9 Cinema & 9:16 Reels)
// With Real Optical Depth-of-Field Rack Focus (`ctx.filter = blur`), Progressive Bezier Ribbon Draw,
// 3D Bokeh Parallax, Live Typing UI List + Gloved Hand Cursor Click, Pill-to-Circle CTA Morph,
// & Mandatory Transfer-Proof E-Wallet / Binance Pay Checkout (Zero Holder Name, 3D Printed Receipt)
let AD_BOOT = null;
let SELECTED_AD_PKG = 'AD_PRO_SOCIAL';
let AD_PREVIEW_MODE = 'tg';
let UPLOADED_BANNER_LOCAL = '';
let UPLOADED_BANNER_COMPRESSED = '';
let UPLOADED_BANNER_URL = '';
let UPLOADED_BANNER_IMG = null;
let UPLOADED_LOGO_IMG = null;
let SELECTED_PM = 'GOPAY';
let AD_CHECKOUT_CTX = null;
let POLL_TIMER = null;
let CD_TIMER = null;
let AD_PROOF = '';
let LAST_AD_INV = null;

const CONTACT_EMAIL = 'kazeplayid@gmail.com';
const EW_NUMBER = '081366948415';

// === CRYPTOGRAPHIC LICENSE & ANTI-RIP WATERMARK SHIELD FOR /iklan ===
const NATIVE_TO_DATA_URL = HTMLCanvasElement.prototype.toDataURL;
const NATIVE_TO_BLOB = HTMLCanvasElement.prototype.toBlob;
const NATIVE_CAPTURE_STREAM = HTMLCanvasElement.prototype.captureStream;
const MOTION_SESSION_TAG = (() => {
  const arr = new Uint8Array(4);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(arr);
  return 'KP-' + Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
})();
let _VERIFIED_MOTION_LICENSE = false;
let _APPROVED_AD_ORDER_ID = '';
let _AUTHORIZED_RECORD_ACTIVE = false;

function getStoredLicenseTokens() {
  try {
    const raw = JSON.parse(localStorage.getItem('kp_license_tokens') || '[]');
    return Array.isArray(raw) ? raw.filter((t) => typeof t === 'string' && t.startsWith('KAZE1.')) : [];
  } catch (_) { return []; }
}

async function verifyMotionLicenseOnBoot() {
  const tokens = getStoredLicenseTokens();
  if (!tokens.length) return;
  try {
    const r = await fetch('/api/license', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', tokens }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d && d.ok && (d.pro_pass || (Array.isArray(d.unlocked_skus) && (d.unlocked_skus.includes('PACK_SULTAN_ALL_ACCESS') || d.unlocked_skus.includes('PACK_AGENCY_WHITELABEL'))))) {
      _VERIFIED_MOTION_LICENSE = true;
      updateMotionLockUI();
    }
  } catch (_) {}
}

function isMotionExportClean() {
  return Boolean(_VERIFIED_MOTION_LICENSE || _APPROVED_AD_ORDER_ID);
}

function updateMotionLockUI() {
  const clean = isMotionExportClean();
  const badge = document.getElementById('motionWmBadge');
  const recBtn = document.getElementById('motionRecordBtn');
  const pv = document.getElementById('adMultiPreviewMount');
  const wrap = document.getElementById('motionStageWrap');
  if (badge) {
    badge.innerHTML = clean
      ? '✓ LISENSI KRIPTOGRAFI TERVERIFIKASI · PRATINJAU &amp; UNDUH FULL HD BEBAS WATERMARK <button type="button" onclick="resetIklanVisitorMode()" style="margin-left:8px;background:transparent;border:1px solid #d4b886;color:#d4b886;font:inherit;font-size:9.5px;padding:2px 7px;cursor:pointer;">Uji Mode Pengunjung (WM)</button>'
      : '🔒 PRATINJAU DILINDUNGI JARING WM &amp; KRIPTOGRAFI HMAC-SHA256 · BERSIH OTOMATIS SAAT TAYANG / BERLISENSI';
    badge.style.color = clean ? '#86efac' : '#d4b886';
  }
  if (recBtn) recBtn.textContent = clean ? 'Unduh Video 1080p HD (Bersih)' : '🔒 Unduh HD Tanpa WM (Berlisensi)';
  if (pv) pv.classList.toggle('pro-wm-locked', !clean);
  const heroStage = document.getElementById('heroVideoStage');
  if (heroStage) heroStage.classList.toggle('pro-wm-locked', !clean);
  // Show hairline WM overlay on #motionStageWrap ONLY when playing official MP4 video; canvas mode draws its own anti-rip mesh!
  if (wrap) wrap.classList.toggle('pro-wm-locked', !clean && MOTION.mode === 'kazeplay');
  applyMotionCanvasLock(document.getElementById('motionCanvas'), !clean);
}

function applyMotionCanvasLock(canvas, locked) {
  if (!canvas) return;
  if (locked) {
    const blocked = () => { throw new Error('KAZEPLAY_CRYPTO_LOCK: Aktivasi lisensi / pembayaran iklan diperlukan untuk export video bersih.'); };
    Object.defineProperty(canvas, 'toDataURL', { value: () => '', configurable: true });
    Object.defineProperty(canvas, 'toBlob', { value: (cb) => { if (typeof cb === 'function') cb(null); }, configurable: true });
    Object.defineProperty(canvas, 'captureStream', { value: blocked, configurable: true });
  } else {
    Object.defineProperty(canvas, 'toDataURL', { value: NATIVE_TO_DATA_URL.bind(canvas), configurable: true });
    Object.defineProperty(canvas, 'toBlob', { value: NATIVE_TO_BLOB.bind(canvas), configurable: true });
    Object.defineProperty(canvas, 'captureStream', { value: NATIVE_CAPTURE_STREAM ? NATIVE_CAPTURE_STREAM.bind(canvas) : undefined, configurable: true });
  }
}

function drawMotionAntiRipMesh(ctx, W, H) {
  if (!ctx || !W || !H) return;
  const s = Math.min(W, H) / 1080;
  ctx.save();
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.translate(W / 2, H / 2);
  const maxSpan = Math.hypot(W, H) * 0.74;
  const gridGap = Math.max(135, Math.round(190 * s));
  // Museum-grade archival hairline mesh — crystal clear motion preview while blocking unauthorized rips!
  for (const ang of [-0.52, 0.52]) {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    for (let p = -maxSpan; p <= maxSpan; p += gridGap) {
      ctx.moveTo(-maxSpan, p);
      ctx.lineTo(maxSpan, p);
    }
    ctx.lineWidth = Math.max(1.1, 1.4 * s);
    ctx.strokeStyle = 'rgba(14,14,16,0.16)';
    ctx.stroke();
    ctx.lineWidth = Math.max(0.7, 0.9 * s);
    ctx.strokeStyle = 'rgba(212,184,134,0.22)';
    ctx.stroke();
    ctx.restore();
  }
  ctx.rotate(-0.46);
  const wmSz = Math.max(14, Math.round(21 * s));
  ctx.font = `600 ${wmSz}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const stepY = Math.max(165, Math.round(240 * s));
  const stepX = Math.max(360, Math.round(520 * s));
  for (let yy = -maxSpan; yy <= maxSpan; yy += stepY) {
    for (let xx = -maxSpan; xx <= maxSpan; xx += stepX) {
      const txt = `KAZEPLAY · PREVIEW · ${MOTION_SESSION_TAG}`;
      ctx.lineWidth = Math.max(1.2, 1.6 * s);
      ctx.strokeStyle = 'rgba(14,14,16,0.32)';
      ctx.strokeText(txt, xx, yy);
      ctx.fillStyle = ((Math.round(yy / stepY) + Math.round(xx / stepX)) % 2 === 0)
        ? 'rgba(232,206,152,0.28)'
        : 'rgba(250,249,246,0.24)';
      ctx.fillText(txt, xx, yy);
    }
  }
  ctx.restore();
}

// Anti-Tamper DOM MutationObserver: re-enforces .pro-wm-locked on HTML multi-preview mount if stripped in DevTools!
function installMotionAntiTamperObserver() {
  if (typeof MutationObserver === 'undefined') return;
  const guardIds = ['adMultiPreviewMount'];
  const enforce = () => {
    if (isMotionExportClean() || _AUTHORIZED_RECORD_ACTIVE) return;
    guardIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('pro-wm-locked')) el.classList.add('pro-wm-locked');
    });
  };
  const mo = new MutationObserver(enforce);
  mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['class', 'style'] });
}

// Global Anti-Copy / Anti-Screenshot Blur Shield on /iklan
(function installIklanAntiRipShield() {
  if (typeof document === 'undefined') return;
  document.addEventListener('contextmenu', (e) => {
    if (!e.target.closest('input, textarea, select')) e.preventDefault();
  });
  document.addEventListener('keydown', (e) => {
    const k = String(e.key || '').toLowerCase();
    if (e.key === 'PrintScreen' || ((e.ctrlKey || e.metaKey) && e.shiftKey && ['s', '3', '4', 'i', 'j', 'c'].includes(k)) || ((e.ctrlKey || e.metaKey) && ['u', 'p'].includes(k))) {
      if (e.key === 'PrintScreen' || (e.shiftKey && ['s', '3', '4'].includes(k))) {
        document.body.classList.add('capture-blur');
        setTimeout(() => document.body.classList.remove('capture-blur'), 1400);
      } else {
        e.preventDefault();
      }
    }
  });
})();

const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PKG_METRICS = {
  AD_BASIC_TG: {
    kicker: '01 / STARTER', tag: '3 KANAL', reach: '4K – 8K', chLabel: '3 Kanal', dur: '24 Jam', featured: false,
    bullets: ['Telegram Channel + Discord Partner + Bluesky', 'Auto-render poster editorial 35mm bila tanpa gambar', 'Link click-tracker /r/[ID] + moderasi Anti-Judol'],
  },
  AD_PRO_SOCIAL: {
    kicker: '02 / PALING DIMINATI', tag: '8 KANAL + MOTION', reach: '15K – 28K', chLabel: '8 Kanal', dur: '24 Jam', featured: true,
    bullets: ['Semua 8 Kanal: TikTok Video Motion, IG Reels, FB, LinkedIn, X, Telegram Pin, Discord & Bluesky', 'PIN 24 jam di Channel Telegram @Kazeplayid', 'Auto-render Video Motion Graphics Brand 9:16 + Poster 35mm', 'Laporan klik real-time via tautan /r/[ID]'],
  },
  AD_SULTAN_7D: {
    kicker: '03 / FULL SPOTLIGHT', tag: '7 HARI + WEB', reach: '35K – 65K', chLabel: '8 Kanal + Web', dur: '7 Hari', featured: false,
    bullets: ['Seluruh 8 kanal media + Video Motion Brand 9:16 Full HD', 'PIN Telegram + Banner Spotlight & LED Ticker 7 Hari penuh di kazeplay.vercel.app', 'Prioritas penayangan & laporan klik lengkap'],
  },
};

const PM_GROUPS = [
  {
    title: `E-Wallet · transfer ke ${EW_NUMBER} (Wajib Unggah Bukti Transfer)`,
    items: [
      { code: 'GOPAY', name: 'GoPay', sub: 'Kode unik 3 digit' },
      { code: 'DANA', name: 'DANA', sub: 'Kode unik 3 digit' },
      { code: 'SHOPEEPAY', name: 'ShopeePay', sub: 'Kode unik 3 digit' },
      { code: 'OVO', name: 'OVO', sub: 'Kode unik 3 digit' },
    ],
  },
  {
    title: 'Crypto · Binance Pay USDT (Wajib Unggah Bukti Transfer)',
    items: [{ code: 'BINANCE_PAY', name: 'Binance Pay QR', sub: 'Scan & unggah bukti' }],
  },
];

async function initAdsPage() {
  try {
    const r = await fetch('/api/bootstrap');
    if (r.ok) AD_BOOT = await r.json();
  } catch (_) {}
  if (!AD_BOOT || !AD_BOOT.ad_packages || !AD_BOOT.ad_packages.length) {
    try {
      const r2 = await fetch('/static_catalog.json');
      if (r2.ok) AD_BOOT = await r2.json();
    } catch (_) {}
  }
  if (!AD_BOOT) return;
  if (!AD_BOOT.ad_showcase_samples || !AD_BOOT.ad_showcase_samples.length) {
    try {
      const r3 = await fetch('/static_catalog.json');
      if (r3.ok) {
        const stc = await r3.json();
        AD_BOOT.ad_showcase_samples = stc.ad_showcase_samples || [];
      }
    } catch (_) {}
  }
  renderRateCards();
  renderPackageSelector();
  renderShowcase();
  updateRoiBar();
  updateAdPreview();
}

function selectAdPackage(code, scrollToForm) {
  SELECTED_AD_PKG = code;
  renderRateCards();
  renderPackageSelector();
  updateRoiBar();
  if (scrollToForm) document.getElementById('studio-kampanye')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderRateCards() {
  const mount = document.getElementById('rateCardLedger');
  if (!mount) return;
  const pkgs = AD_BOOT?.ad_packages || [];
  mount.innerHTML = pkgs.map((pkg) => {
    const m = PKG_METRICS[pkg.code] || { kicker: 'CAMPAIGN TIER', tag: `${(pkg.channels || []).length} KANAL`, reach: '5K+', bullets: [pkg.description] };
    const isSel = pkg.code === SELECTED_AD_PKG;
    return `
      <div class="tier-col ${m.featured ? 'featured' : ''}" style="${isSel && !m.featured ? 'box-shadow:inset 0 3px 0 var(--ink);' : ''}">
        <div>
          <div class="tier-kicker"><span>${esc(m.kicker)}</span><span>${esc(m.tag)}</span></div>
          <h3 class="tier-name">${esc(pkg.name.split('(')[0].trim())}</h3>
          <div class="tier-price-wrap"><span class="tier-price">${rp(pkg.price_idr)}</span><span class="tier-period">/ ${pkg.duration_hours >= 168 ? '7 hari' : `${pkg.duration_hours} jam`}</span></div>
          <p class="tier-desc">${esc(pkg.description)}</p>
          <ul class="tier-list">${m.bullets.map((b) => `<li>— ${esc(b)}</li>`).join('')}</ul>
        </div>
        <button type="button" class="btn ${m.featured ? 'tier-btn-inv' : 'btn-ghost'} btn-block" onclick="selectAdPackage('${esc(pkg.code)}', true)">
          ${isSel ? 'Paket Terpilih · Isi Brief →' : 'Pilih Paket Ini →'}
        </button>
      </div>`;
  }).join('');
}

function renderPackageSelector() {
  const mount = document.getElementById('adPackagesList');
  if (!mount) return;
  mount.innerHTML = (AD_BOOT?.ad_packages || []).map((pkg) => `
    <div class="ad-tier ${pkg.code === SELECTED_AD_PKG ? 'selected' : ''}" onclick="selectAdPackage('${esc(pkg.code)}', false)">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:3px;">
        <h4 style="font-size:13.5px;font-weight:800;">${esc(pkg.name.split('(')[0].trim())}</h4>
        <span style="font-size:16px;font-weight:800;color:var(--ink);white-space:nowrap;">${rp(pkg.price_idr)}</span>
      </div>
      <div class="mono" style="font-size:10px;color:var(--bronze);letter-spacing:.06em;">${pkg.duration_hours >= 168 ? '7 HARI + BANNER WEB' : `${pkg.duration_hours} JAM`} · ${(pkg.channels || []).length} KANAL</div>
    </div>`).join('');
}

function updateRoiBar() {
  const pkg = (AD_BOOT?.ad_packages || []).find((p) => p.code === SELECTED_AD_PKG) || (AD_BOOT?.ad_packages || [])[0];
  if (!pkg) return;
  const m = PKG_METRICS[pkg.code] || { reach: '10K+', chLabel: `${(pkg.channels || []).length} Kanal`, dur: `${pkg.duration_hours} Jam` };
  const nEl = document.getElementById('roiPkgName'); if (nEl) nEl.textContent = `${pkg.name.split('(')[0].trim()} — ${rp(pkg.price_idr)}`;
  const rEl = document.getElementById('roiReach'); if (rEl) rEl.textContent = m.reach;
  const cEl = document.getElementById('roiChannels'); if (cEl) cEl.textContent = m.chLabel;
  const dEl = document.getElementById('roiDuration'); if (dEl) dEl.textContent = m.dur;
}

function setAdPreviewMode(m) {
  AD_PREVIEW_MODE = m;
  ['Tg', 'Ig', 'Tt', 'Dc', 'Web'].forEach((k) => document.getElementById('adPvTab' + k)?.classList.toggle('active', k.toLowerCase() === m));
  updateAdPreview();
}

function updateAdPreview() {
  const brand = (document.getElementById('adName')?.value || 'Kopi Senja Roastery').trim();
  const title = (document.getElementById('adTitle')?.value || 'Grand Opening Kopi Susu Aren Buy 1 Get 1').trim();
  const body = (document.getElementById('adBody')?.value || 'Seduhan kopi susu gula aren & croissant butter hangat setiap pagi. Klik tautan untuk pesan langsung via WhatsApp tanpa antre.').trim();
  const url = (document.getElementById('adUrl')?.value || 'https://kazeplay.vercel.app/r/AD27LIVE').trim();
  const img = UPLOADED_BANNER_LOCAL || '/assets/templates/art_kyoto_espresso.webp';
  const mount = document.getElementById('adMultiPreviewMount');
  if (!mount) return;

  if (AD_PREVIEW_MODE === 'ig') {
    mount.innerHTML = `<div style="background:#fff;color:#0e0e10;width:100%;max-width:340px;border:1px solid #2e2e36;"><div style="padding:10px 12px;font-size:11.5px;font-weight:700;display:flex;justify-content:space-between;border-bottom:1px solid #ece8e0;"><span>kazeplay.studio · Sponsored</span><span>•••</span></div><img src="${esc(img)}" style="width:100%;aspect-ratio:1/1;object-fit:cover;display:block;" /><div style="padding:12px;font-size:12px;line-height:1.5;"><strong>${esc(brand)}</strong> ${esc(title)} — ${esc(body.slice(0, 120))}</div></div>`;
  } else if (AD_PREVIEW_MODE === 'tt') {
    mount.innerHTML = `<div class="tiktok-mock"><img src="${esc(img)}" alt="" /><div class="tiktok-mock-ov"><div class="mono" style="font-size:9px;letter-spacing:.14em;color:#d4b886;background:rgba(9,9,11,0.72);padding:4px 8px;width:fit-content;">● MOTION REEL · SPONSORED</div><div><div class="serif" style="font-size:22px;line-height:1.05;color:#fff;margin-bottom:6px;">${esc(title.slice(0, 48))}</div><div style="font-size:10.5px;color:#d4d4d8;line-height:1.4;margin-bottom:10px;">${esc(body.slice(0, 88))}</div><div class="mono" style="background:#faf9f6;color:#0e0e10;font-size:9.5px;font-weight:700;text-align:center;padding:6px 8px;letter-spacing:.08em;">KUNJUNGI ${esc(brand.toUpperCase().slice(0, 18))} ↗</div></div></div></div>`;
  } else if (AD_PREVIEW_MODE === 'dc') {
    mount.innerHTML = `<div style="background:#1e1f22;border-left:4px solid #d4b886;padding:16px;width:100%;display:flex;gap:14px;align-items:center;"><div style="flex:1;"><div class="mono" style="font-size:10px;color:#d4b886;letter-spacing:.1em;">KAZEPLAY PARTNER DISCORD</div><div style="font-weight:800;color:#faf9f6;font-size:14.5px;margin:4px 0;">[SPONSORED] ${esc(title)}</div><div style="font-size:12px;color:#cbd5e1;line-height:1.5;">${esc(body.slice(0, 160))}</div><div class="mono" style="font-size:10px;color:#94a3b8;margin-top:8px;">${esc(url.slice(0, 42))}</div></div><img src="${esc(img)}" style="width:82px;height:82px;object-fit:cover;flex-shrink:0;" /></div>`;
  } else if (AD_PREVIEW_MODE === 'web') {
    mount.innerHTML = `<div style="background:#faf9f6;color:#0e0e10;border:1px solid #9a7640;padding:14px 16px;width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;"><div style="display:flex;align-items:center;gap:12px;flex:1;min-width:200px;"><img src="${esc(img)}" style="width:58px;height:58px;object-fit:cover;" /><div><div class="mono" style="font-size:9.5px;font-weight:700;color:#9a7640;letter-spacing:.12em;">SPOTLIGHT BANNER · ${esc(brand.toUpperCase())}</div><div style="font-weight:800;font-size:13.5px;margin-top:2px;">${esc(title)}</div><div style="font-size:11.5px;color:#57534e;">${esc(body.slice(0, 80))}</div></div></div><span class="mono" style="background:#0e0e10;color:#faf9f6;font-size:10.5px;font-weight:700;padding:8px 12px;">KUNJUNGI ↗</span></div>`;
  } else {
    mount.innerHTML = `<div style="background:#141a22;border:1px solid #263242;width:100%;overflow:hidden;"><img src="${esc(img)}" style="width:100%;max-height:170px;object-fit:cover;display:block;" /><div style="padding:14px;"><div class="mono" style="font-size:10px;color:#d4b886;letter-spacing:.1em;">PINNED 24J · TELEGRAM @KAZEPLAYID</div><div style="font-weight:800;font-size:15px;margin:5px 0;color:#faf9f6;">${esc(title)}</div><div style="font-size:12.5px;color:#cbd5e1;line-height:1.55;margin-bottom:12px;">${esc(body.slice(0, 180))}</div><div class="mono" style="background:#faf9f6;color:#0e0e10;text-align:center;padding:8px;font-size:11px;font-weight:700;letter-spacing:.06em;">KUNJUNGI ${esc(brand.toUpperCase())} (${esc(url.slice(0, 26))}) ↗</div></div></div>`;
  }
}

function handleAdLogoUpload(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const lbl = document.getElementById('adLogoLabel');
  const reader = new FileReader();
  reader.onload = (e) => {
    const im = new Image();
    im.onload = () => {
      UPLOADED_LOGO_IMG = im;
      if (lbl) lbl.textContent = `✓ ${file.name.slice(0, 20)}`;
      if (MOTION.mode !== 'client') setMotionMode('client');
    };
    im.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function handleAdImageUpload(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const stEl = document.getElementById('adUploadStatus');
  if (file.size > 2 * 1024 * 1024) { stEl.textContent = 'Maksimal ukuran gambar 2 MB.'; stEl.style.color = 'var(--rose)'; return; }
  const reader = new FileReader();
  reader.onload = (e) => {
    UPLOADED_BANNER_LOCAL = e.target.result;
    const im = new Image();
    im.onload = () => {
      UPLOADED_BANNER_IMG = im;
      // Compress to lightweight JPEG (<180KB) so Vercel /api/checkout forwards poster seamlessly to Termux!
      try {
        const maxSide = 760;
        const sc = Math.min(1, maxSide / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
        const cw = Math.max(64, Math.round((im.naturalWidth || 640) * sc));
        const ch = Math.max(64, Math.round((im.naturalHeight || 640) * sc));
        const tmp = document.createElement('canvas');
        tmp.width = cw; tmp.height = ch;
        tmp.getContext('2d').drawImage(im, 0, 0, cw, ch);
        UPLOADED_BANNER_COMPRESSED = tmp.toDataURL('image/jpeg', 0.84);
      } catch (_) { UPLOADED_BANNER_COMPRESSED = ''; }
      if (MOTION.mode !== 'client') setMotionMode('client');
    };
    im.src = UPLOADED_BANNER_LOCAL;
    const t = document.getElementById('adUploadThumb');
    t.src = UPLOADED_BANNER_LOCAL; t.style.display = 'block';
    updateAdPreview();
  };
  reader.readAsDataURL(file);
  stEl.textContent = `Poster siap tayang (${file.name})`;
  stEl.style.color = 'var(--emerald)';
}

function renderShowcase() {
  const mount = document.getElementById('adShowcaseGrid');
  if (!mount) return;
  const list = AD_BOOT?.ad_showcase_samples || [];
  mount.innerHTML = list.map((ad) => {
    const chs = Array.isArray(ad.channels) ? ad.channels : String(ad.channels || '').split('+').map((s) => s.trim()).filter(Boolean);
    return `
      <div class="ad-demo-card">
        <div class="ad-demo-visual pro-wm-locked" oncontextmenu="return false;">
          <img src="${esc(ad.artwork)}" alt="${esc(ad.title)}" draggable="false" />
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,14,16,0.12) 0%,rgba(14,14,16,0.9) 100%);padding:16px;display:flex;flex-direction:column;justify-content:flex-end;color:#fff;">
            <span class="mono" style="font-size:10px;font-weight:700;color:#d4b886;letter-spacing:.1em;">SPONSORED · ${esc(ad.brand)}${ad.reach_est ? ` · ${esc(ad.reach_est)}` : ''}</span>
            <div class="serif" style="font-size:24px;line-height:1.05;margin-top:4px;">${esc(ad.title)}</div>
          </div>
        </div>
        <div style="padding:16px;">
          <p style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px;">${esc(ad.body || '')}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
            <span class="mono" style="font-size:11px;font-weight:700;color:var(--emerald);">${esc(ad.clicks)} klik terlacak${ad.campaign_id ? ` (/r/${esc(ad.campaign_id)})` : ''}</span>
            <span class="mono" style="font-size:10px;color:var(--muted);">VERIFIED CAMPAIGN ✓</span>
          </div>
          <div class="media-pills">${chs.map((c) => `<span class="m-pill">${esc(c)}</span>`).join('')}</div>
        </div>
      </div>`;
  }).join('');
}

function setSteps(n) {
  for (let i = 1; i <= 4; i++) {
    const el = document.getElementById('st' + i);
    if (el) el.className = 'b-step' + (i < n ? ' done' : i === n ? ' active' : '');
  }
}

function renderPmOptions() {
  if (!['GOPAY', 'DANA', 'SHOPEEPAY', 'OVO', 'BINANCE_PAY'].includes(SELECTED_PM)) SELECTED_PM = 'GOPAY';
  const mount = document.getElementById('paymentMethodsMount');
  if (!mount) return;
  const submitBtn = document.getElementById('ckSubmitBtn');
  const inMaint = Boolean(window.KazeHealth && window.KazeHealth.isMaintenance && window.KazeHealth.isMaintenance());
  if (inMaint) {
    mount.innerHTML = `
      <div style="background:#1c0c0e;border:1px solid #ef4444;padding:16px;color:#fecaca;margin:8px 0;">
        <div class="mono" style="font-size:11px;font-weight:800;letter-spacing:.12em;color:#fca5a5;margin-bottom:6px;">⚠ SEDANG GANGGUAN / MAINTENANCE</div>
        <div style="font-size:13px;line-height:1.55;color:#f5f2eb;">Mohon maaf, server pembayaran &amp; broadcast iklan sedang dalam gangguan / maintenance sementara. <strong>Mohon jangan transfer terlebih dahulu</strong> — silakan coba beberapa menit lagi.</div>
        <button type="button" class="btn btn-ghost" style="margin-top:12px;color:#faf9f6;border-color:#fca5a5;padding:8px 12px;font-size:12px;" onclick="window.KazeHealth&&window.KazeHealth.checkNow(true).then(()=>renderPmOptions())">🔄 Cek Status Server Sekarang</button>
      </div>`;
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Pemasangan Iklan Sedang Maintenance'; }
    return;
  }
  if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Buat Invoice →'; }
  mount.innerHTML = PM_GROUPS.map((g) => `
    <div class="pm-group-title">${esc(g.title)}</div>
    <div class="pm-grid">${g.items.map((m) => `<button type="button" class="pm-opt ${SELECTED_PM === m.code ? 'active' : ''}" onclick="SELECTED_PM='${m.code}'; renderPmOptions();"><div class="pm-name">${esc(m.name)}</div><div class="pm-sub">${esc(m.sub)}</div></button>`).join('')}</div>`).join('');
}
window.addEventListener('kaze:health-change', () => {
  const m = document.getElementById('checkoutModal');
  if (m && m.classList.contains('open')) renderPmOptions();
});

function openAdCheckoutModal() {
  const errEl = document.getElementById('adError'); errEl.textContent = '';
  const title = (document.getElementById('adTitle').value || '').trim();
  const body = (document.getElementById('adBody').value || '').trim();
  const url = (document.getElementById('adUrl').value || '').trim();
  const advName = (document.getElementById('adName').value || 'Pengiklan Web').trim();
  if (title.length < 4) { errEl.textContent = 'Judul kampanye minimal 4 karakter.'; return; }
  if (body.length < 15) { errEl.textContent = 'Isi penawaran minimal 15 karakter.'; return; }
  const pkg = (AD_BOOT?.ad_packages || []).find((p) => p.code === SELECTED_AD_PKG) || (AD_BOOT?.ad_packages || [])[0];
  if (!pkg) return;

  AD_CHECKOUT_CTX = {
    pkg: pkg.code,
    price: pkg.price_idr,
    itemName: `Iklan ${pkg.name.split('(')[0].trim()}: ${title}`,
    payload: {
      order_type: 'ad',
      package_code: pkg.code,
      advertiser_name: advName,
      title,
      body,
      target_url: url,
      banner_image_url: UPLOADED_BANNER_URL,
      banner_image_data: UPLOADED_BANNER_COMPRESSED,
      motion_preset: String(MOTION.preset || '').startsWith('client_') ? MOTION.preset : 'client_keynote',
      accent_hex: document.getElementById('adAccent')?.value || '#9A7640',
    },
  };
  if (POLL_TIMER) clearInterval(POLL_TIMER);
  if (CD_TIMER) clearInterval(CD_TIMER);
  setSteps(1);
  document.getElementById('ckStep1').style.display = 'block';
  document.getElementById('ckStep2').style.display = 'none';
  document.getElementById('ckError').textContent = '';
  document.getElementById('ckItemName').textContent = AD_CHECKOUT_CTX.itemName;
  document.getElementById('ckFinalPrice').textContent = rp(pkg.price_idr);
  document.getElementById('ckBuyerName').value = advName;
  renderPmOptions();
  document.getElementById('checkoutModal').classList.add('open');
}

function closeCheckoutModal() {
  if (POLL_TIMER) clearInterval(POLL_TIMER);
  if (CD_TIMER) clearInterval(CD_TIMER);
  document.getElementById('checkoutModal').classList.remove('open');
}

async function submitAdCheckout() {
  const errEl = document.getElementById('ckError'); errEl.textContent = '';
  const btn = document.getElementById('ckSubmitBtn');
  btn.disabled = true; btn.textContent = 'Membuat Invoice Pembayaran...';
  try {
    const payload = {
      ...AD_CHECKOUT_CTX.payload,
      buyer_name: document.getElementById('ckBuyerName').value.trim() || AD_CHECKOUT_CTX.payload.advertiser_name,
      buyer_email: document.getElementById('ckBuyerEmail').value.trim(),
      payment_method: SELECTED_PM,
    };
    const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const d = await r.json();
    if (!r.ok || !d.ok) {
      const reasons = Array.isArray(d.reasons) && d.reasons.length ? ' — ' + d.reasons.join(' ') : '';
      errEl.textContent = (d.error || 'Gagal membuat invoice kampanye.') + reasons;
      return;
    }
    showInvoiceStep(d);
    if (window.KazeAccount) {
      if (d.order_id) window.KazeAccount.recordOrder(d.order_id);
      if (d.campaign_id) window.KazeAccount.recordLink('IKLAN', `${d.campaign_id} · ${AD_CHECKOUT_CTX.payload.title.slice(0, 32)}`, `${location.origin}/r/${d.campaign_id}`);
    }
  } catch (_) {
    errEl.textContent = 'Koneksi terganggu. Coba lagi sebentar.';
  } finally {
    btn.disabled = false; btn.textContent = 'Buat Invoice →';
  }
}

function adProofPicked(input) {
  const f = input.files && input.files[0]; if (!f) return;
  const msg = document.getElementById('adProofMsg');
  if (f.size > 2 * 1024 * 1024) { msg.style.color = '#fca5a5'; msg.textContent = 'Maksimal 2 MB.'; input.value = ''; return; }
  const r = new FileReader();
  r.onload = (e) => {
    AD_PROOF = e.target.result;
    const th = document.getElementById('adProofThumb');
    if (th) { th.src = AD_PROOF; th.style.display = 'block'; }
    msg.style.color = '#d4b886'; msg.textContent = 'Foto bukti siap dikirim. Tekan tombol Kirim Bukti di bawah.';
  };
  r.readAsDataURL(f);
}

async function adSubmitProof(inv) {
  const msg = document.getElementById('adProofMsg');
  const btn = document.getElementById('adProofBtn');
  if (!AD_PROOF) { msg.style.color = '#fca5a5'; msg.textContent = 'Wajib pilih foto bukti transfer terlebih dahulu.'; return; }
  btn.disabled = true; btn.textContent = 'Mengirim Bukti ke Admin...';
  msg.style.color = '#d4b886'; msg.textContent = 'Mengunggah bukti transfer...';
  try {
    const r = await fetch('/api/checkout?action=submit-proof', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: inv.order_id,
        order_sig: inv.order_sig || '',
        campaign_id: inv.campaign_id || '',
        sku: inv.sku,
        item_name: inv.item_name,
        amount_idr: inv.amount_idr,
        amount_usdt: inv.amount_usdt,
        payment_method: inv.payment_method,
        payment_method_label: inv.payment_method_label,
        buyer_name: document.getElementById('ckBuyerName').value,
        buyer_email: document.getElementById('ckBuyerEmail').value,
        ad_brief: {
          title: AD_CHECKOUT_CTX?.payload?.title || '',
          body: AD_CHECKOUT_CTX?.payload?.body || '',
          target_url: AD_CHECKOUT_CTX?.payload?.target_url || '',
          motion_preset: AD_CHECKOUT_CTX?.payload?.motion_preset || 'client_keynote',
        },
        proof_image: AD_PROOF,
      }),
    });
    const d = await r.json();
    if (r.ok && d.ok) {
      setSteps(3);
      msg.style.color = '#86efac';
      msg.textContent = 'Bukti transfer terkirim ke Admin Telegram. Menunggu ACC...';
      btn.textContent = 'Menunggu ACC Admin';
      return;
    }
    msg.style.color = '#fca5a5'; msg.textContent = d.error || 'Gagal mengirim bukti.';
  } catch (_) {
    msg.style.color = '#fca5a5';
    msg.textContent = '⚠ Koneksi ke server terganggu/terputus. Cek banner status di atas lalu coba lagi, atau kirim ke kazeplayid@gmail.com.';
    if (window.KazeHealth) window.KazeHealth.checkNow(true);
  }
  btn.disabled = false; btn.textContent = 'Kirim Bukti & Minta ACC';
}

function showAdReceipt3D(d) {
  const old = document.getElementById('receiptOverlay'); if (old) old.remove();
  const seal = d.export_seal || ('KP-' + Math.random().toString(16).slice(2, 10).toUpperCase());
  const el = document.createElement('div');
  el.id = 'receiptOverlay'; el.className = 'receipt-overlay';
  el.innerHTML = `
    <div class="receipt-printer-stage">
      <div class="receipt-printer-body"><span class="mono">KAZEPLAY · PRINTER</span><i class="rp-led"></i></div>
      <div class="receipt-slot"></div>
      <div class="receipt-paper-3d">
        <div class="rc-head"><b class="serif">KazePlay Media</b><span class="mono">STRUK LUNAS</span></div>
        <div class="rc-row"><span>Order</span><b class="mono">${esc(d.order_id || '-')}</b></div>
        <div class="rc-row"><span>Kampanye</span><b>${esc(d.item_name || '-')}</b></div>
        <div class="rc-row"><span>Nominal</span><b class="mono">${d.amount_idr ? rp(d.amount_idr) : '-'}</b></div>
        <div class="rc-row"><span>Tracker</span><b class="mono">/r/${esc(d.campaign_id || d.order_id || '-')}</b></div>
        <div class="rc-row"><span>Waktu</span><b class="mono">${new Date().toLocaleString('id-ID')}</b></div>
        <div class="rc-stamp mono">LUNAS · ACC<br>${esc(seal)}</div>
        <div class="rc-foot mono">${CONTACT_EMAIL}</div>
        <div class="rc-tear"></div>
      </div>
      <div class="rc-actions"><button class="btn tier-btn-inv" onclick="window.print()">Cetak / Simpan</button><button class="btn btn-ghost" style="color:#fff;border-color:#555;" onclick="document.getElementById('receiptOverlay').remove()">Tutup</button></div>
    </div>`;
  document.body.appendChild(el);
}

function showInvoiceStep(inv) {
  setSteps(2); AD_PROOF = ''; LAST_AD_INV = inv;
  document.getElementById('ckStep1').style.display = 'none';
  const step2 = document.getElementById('ckStep2'); step2.style.display = 'block';
  const crypto = inv.provider === 'BINANCE_PAY';
  let secs = 900;
  step2.innerHTML = `
    <div class="invoice-box">
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
        <span class="mono" style="font-size:11px;color:#d4b886;font-weight:700;">ORDER #${esc(inv.order_id)}</span>
        <span id="invTimer" class="mono" style="font-size:11px;">15:00</span>
      </div>
      ${crypto ? `
        <div style="font-size:12px;color:#b5b2aa;">1 · Scan QR &amp; bayar nominal USDT berikut:</div>
        <div style="font-size:26px;font-weight:800;margin-bottom:10px;">${esc(inv.amount_usdt)} USDT</div>
        <div style="background:#fff;padding:12px;text-align:center;margin-bottom:12px;">
          <img src="${esc(inv.binance_qr_url)}" alt="Binance Pay QR" style="width:min(250px,100%);height:auto;pointer-events:auto;" />
          <div class="mono" style="font-size:11px;color:#0e0e10;margin-top:6px;">Binance Pay ID: ${esc(inv.binance_pay_id)}</div>
        </div>`
      : `
        <div style="font-size:12px;color:#b5b2aa;">1 · Transfer nominal tepat (kode unik +${esc(inv.unique_code)}):</div>
        <div style="font-size:28px;font-weight:800;margin-bottom:10px;">${rp(inv.amount_idr)}</div>
        <div class="copy-row">
          <div>
            <div style="font-size:11px;color:#9c9992;">2 · Tujuan ${esc(inv.payment_method)} (GoPay / DANA / ShopeePay / OVO)</div>
            <div class="mono" style="font-size:20px;font-weight:800;">${EW_NUMBER}</div>
          </div>
          <button type="button" class="copy-btn" onclick="navigator.clipboard.writeText('${EW_NUMBER}'); this.textContent='Tersalin ✓';">Salin</button>
        </div>`}
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid #2a2a30;">
        <div class="mono" style="font-size:10.5px;color:#d4b886;letter-spacing:.12em;margin-bottom:6px;">3 · WAJIB UNGGAH BUKTI TRANSFER (SEMUA PEMBAYARAN)</div>
        <input type="file" accept="image/png,image/jpeg,image/webp" class="input" style="background:#18181c;color:#f7f5f0;" onchange="adProofPicked(this)" />
        <img id="adProofThumb" alt="" style="display:none;max-height:110px;margin-top:8px;border:1px solid #2e2e36;" />
        <button type="button" class="btn tier-btn-inv btn-block" style="margin-top:10px;" id="adProofBtn">Kirim Bukti &amp; Minta ACC Admin</button>
        <div id="adProofMsg" class="mono" style="font-size:11px;color:#d4b886;margin-top:8px;"></div>
      </div>
      <div id="pollStatusLine" class="mono" style="font-size:10.5px;color:#a8a59e;margin-top:10px;">Verifikasi hanya diproses setelah bukti transfer diunggah &amp; di-ACC Admin. Bantuan: ${CONTACT_EMAIL}</div>
      <details style="margin-top:10px;border-top:1px solid #24242c;padding-top:8px;">
        <summary class="mono" style="font-size:10px;color:#d4b886;cursor:pointer;letter-spacing:.1em;">PUNYA KODE AKTIVASI KAZE1... DARI ADMIN? TEMPEL DI SINI ▾</summary>
        <div style="display:flex;gap:6px;margin-top:8px;">
          <input id="adDirectTokIn" class="input mono" placeholder="Tempel KAZE1..." style="font-size:11px;" />
          <button type="button" class="btn tier-btn-inv" style="padding:8px 12px;font-size:11px;white-space:nowrap;" onclick="activateAdTokenDirect()">Aktifkan</button>
        </div>
        <div id="adDirectTokMsg" class="mono" style="font-size:11px;margin-top:6px;"></div>
      </details>
    </div>`;
  document.getElementById('adProofBtn').onclick = () => adSubmitProof(inv);
  CD_TIMER = setInterval(() => {
    secs = Math.max(0, secs - 1);
    const el = document.getElementById('invTimer');
    if (el) el.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    if (secs <= 0) clearInterval(CD_TIMER);
  }, 1000);
  POLL_TIMER = setInterval(async () => {
    try {
      const pd = await (await fetch(`/api/checkout?order_id=${encodeURIComponent(inv.order_id)}`)).json();
      if (pd && (pd.status === 'PAID' || pd.status === 'DELIVERED')) {
        clearInterval(POLL_TIMER); clearInterval(CD_TIMER); setSteps(4);
        _APPROVED_AD_ORDER_ID = inv.order_id;
        if (pd.license_token && String(pd.license_token).startsWith('KAZE1.')) {
          const cur = getStoredLicenseTokens();
          if (!cur.includes(pd.license_token)) {
            cur.push(pd.license_token);
            localStorage.setItem('kp_license_tokens', JSON.stringify(cur.slice(0, 50)));
          }
          _VERIFIED_MOTION_LICENSE = true;
        }
        updateMotionLockUI();
        const trackId = inv.campaign_id || pd.campaign_id || inv.order_id;
        step2.innerHTML = `
          <div class="invoice-box" style="text-align:center;padding:28px 20px;">
            <div class="mono" style="font-size:11px;color:#86efac;letter-spacing:.14em;margin-bottom:8px;">PEMBAYARAN DI-ACC &amp; TERVERIFIKASI ✓</div>
            <h3 class="serif" style="font-size:32px;font-weight:400;margin-bottom:8px;">Kampanye Anda Sedang Diproses.</h3>
            <div class="copy-row"><span class="mono" style="font-size:12px;">ID: ${esc(trackId)}</span><span class="mono" style="font-size:11px;color:#d4b886;">/r/${esc(trackId)}</span></div>
            <button type="button" class="btn tier-btn-inv btn-block" style="margin-top:16px;" onclick="closeCheckoutModal()">Selesai</button>
          </div>`;
        showAdReceipt3D({ ...pd, order_id: inv.order_id, item_name: inv.item_name, amount_idr: inv.amount_idr, campaign_id: trackId });
      }
    } catch (_) {}
  }, 3000);
}

// =====================================================================================
// AFTER-EFFECTS-GRADE 60FPS MOTION GRAPHICS ENGINE (REAL RACK-FOCUS GAUSSIAN BLUR)
// =====================================================================================
const KAZEPLAY_SHOWCASE_PRESETS = [
  { id: 'keynote_commerce', label: '01 · Paul Rand × Saul Bass Reel (16:9 HD)', short: 'House Reel (16:9)', dur: 16, aspect: '16:9', mp4: '/assets/motion/keynote_commerce_16x9.mp4?v=20261229f' },
  { id: 'kazeplay_kinetic', label: '02 · Paula Scher Kinetic Type (16:9 HD)', short: 'Kinetic Type (16:9)', dur: 14, aspect: '16:9', mp4: '/assets/motion/kazeplay_kinetic_16x9.mp4?v=20261229f' },
  { id: 'picasso_gallery', label: '03 · Filosofi & Anatomi Bentuk (16:9 HD)', short: 'Filosofi & Shape (16:9)', dur: 14, aspect: '16:9', mp4: '/assets/motion/picasso_gallery_16x9.mp4?v=20261229f' },
  { id: 'bhinneka_heritage', label: '04 · Nusantara Printmaking (16:9 HD)', short: '17 Event Nusantara (16:9)', dur: 14, aspect: '16:9', mp4: '/assets/motion/bhinneka_heritage_16x9.mp4?v=20261229f' },
  { id: 'agency_monolith', label: '05 · Dieter Rams B2B White-Label (16:9 HD)', short: 'Agency B2B (16:9)', dur: 14, aspect: '16:9', mp4: '/assets/motion/agency_monolith_16x9.mp4?v=20261229f' },
  { id: 'newyear_before_after', label: '06 · Cut-Paper Before/After Reels (9:16 HD)', short: 'Cut-Paper Reels (9:16)', dur: 14, aspect: '9:16', mp4: '/assets/motion/newyear_before_after_9x16.mp4?v=20261229f' },
  { id: 'agency_cuan_b2b', label: '07 · Swiss Ledger Agency Reels (9:16 HD)', short: 'Agency Ledger (9:16)', dur: 14, aspect: '9:16', mp4: '/assets/motion/agency_cuan_b2b_9x16.mp4?v=20261229f' },
];

const HERO_CINEMA = {
  idx: 0,
  playing: true,
  muted: true,
};

async function activateAdTokenDirect() {
  const inp = document.getElementById('adDirectTokIn');
  const msg = document.getElementById('adDirectTokMsg');
  const tok = (inp?.value || '').trim();
  if (!tok.startsWith('KAZE1.')) { if (msg) { msg.style.color = '#fca5a5'; msg.textContent = 'Tempel kode lisensi diawali KAZE1.'; } return; }
  try {
    const r = await fetch(`/api/checkout?action=pro-pass&order_id=${encodeURIComponent(tok)}`);
    const d = await r.json().catch(() => ({}));
    if (r.ok && d && d.status === 'PAID') {
      const cur = getStoredLicenseTokens();
      if (!cur.includes(tok)) { cur.push(tok); localStorage.setItem('kp_license_tokens', JSON.stringify(cur.slice(0, 50))); }
      _VERIFIED_MOTION_LICENSE = true;
      _APPROVED_AD_ORDER_ID = d.order_id || (LAST_AD_INV && LAST_AD_INV.order_id) || '';
      updateMotionLockUI();
      if (POLL_TIMER) clearInterval(POLL_TIMER);
      if (CD_TIMER) clearInterval(CD_TIMER);
      setSteps(4);
      if (window.KazeAccount && _APPROVED_AD_ORDER_ID) window.KazeAccount.recordOrder(_APPROVED_AD_ORDER_ID);
      if (msg) { msg.style.color = '#86efac'; msg.textContent = '✓ Lisensi terverifikasi! Struk 3D & export HD bersih aktif.'; }
      showAdReceipt3D({ order_id: _APPROVED_AD_ORDER_ID, item_name: (LAST_AD_INV && LAST_AD_INV.item_name) || 'Kampanye Iklan KAZEPLAY', amount_idr: LAST_AD_INV && LAST_AD_INV.amount_idr, campaign_id: (LAST_AD_INV && LAST_AD_INV.campaign_id) || _APPROVED_AD_ORDER_ID, export_seal: d.export_seal });
    } else if (msg) {
      msg.style.color = '#fca5a5'; msg.textContent = (d && d.error) || 'Token tidak valid.';
    }
  } catch (_) {
    if (msg) { msg.style.color = '#fca5a5'; msg.textContent = 'Gagal memverifikasi token.'; }
  }
}

function getKazePlayOfficialData() {
  return {
    isSelf: true,
    hookWords: ['Butuh', 'desain', 'kelas', 'dunia?'],
    introLead: 'Kenalkan',
    brandLower: 'kazeplay',
    flankLeft: 'Satu studio',
    flankRight: 'Semua jadi.',
    searchTyping: 'Cari desain brand & Canva...',
    listItems: [
      { title: 'Menu & Brand Kit 35mm', sub: 'Kopi, Kuliner, Skincare & Flagship UMKM' },
      { title: '21 Event Nasional & Multikultural', sub: 'Ramadhan, Natal, Deepavali, Nyepi, Waisak & Merdeka' },
      { title: 'Canva Editable (.PPTX Layer)', sub: 'Semua teks, foto & bentuk bebas diedit 1:1' },
      { title: 'QR Menu /m & 9 Otomatisasi Pro', sub: 'Sertifikat Massal, Undangan /u & CV ATS' },
    ],
    ctaText: 'Buka Studio',
    url: 'kazeplay.vercel.app',
    title: 'Butuh desain kelas dunia?',
  };
}

const MOTION = {
  preset: 'client_keynote',
  mode: 'client',
  aspect: '9:16',
  playing: true,
  sound: false,
  t0: performance.now(),
  frozen: 0,
  raf: 0,
  lastBeatCue: -1,
  audioCtx: null,
  heroArt: null,
  cardArt: null,
};
// Preload authentic 35mm KazePlay studio specimens for live Phone & Card showcase (zero map slop!)
(function preloadMotionSpecimens() {
  if (typeof Image === 'undefined') return;
  const a1 = new Image(); a1.crossOrigin = 'anonymous';
  a1.onload = () => { MOTION.heroArt = a1; };
  a1.src = '/assets/templates/art_kyoto_espresso.webp';
  const a2 = new Image(); a2.crossOrigin = 'anonymous';
  a2.onload = () => { MOTION.cardArt = a2; };
  a2.src = '/assets/templates/art_sculptural_fragrance.webp';
})();

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOutExpo = (x) => { const t = clamp01(x); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
const easeOutCubic = (x) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 3); };
const easeInOutCubic = (x) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOutBack = (x, overshoot = 1.65) => {
  const t = clamp01(x);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + overshoot * Math.pow(t - 1, 2);
};
function lerpColor(rgbA, rgbB, t) {
  const k = clamp01(t);
  return `rgb(${Math.round(rgbA[0] + (rgbB[0] - rgbA[0]) * k)},${Math.round(rgbA[1] + (rgbB[1] - rgbA[1]) * k)},${Math.round(rgbA[2] + (rgbB[2] - rgbA[2]) * k)})`;
}

function playMotionSfx(kind) {
  if (!MOTION.sound) return;
  if (window.KazeMotionEngine && window.KazeMotionEngine.AudioStudio) {
    window.KazeMotionEngine.AudioStudio.sfx(kind);
  }
}

// Crisp KazePlay Canonical Obsidian & Champagne-Gold Emblem (1-to-1 with favicon.svg!)
function drawKazeModernMark(ctx, cx, cy, size, mainColor = '#0E0E10', innerColor = '#FAF9F6', rimColor = '') {
  const r = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.roundRect(-r, -r, size, size, size * 0.24);
  ctx.fill();
  if (rimColor) {
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = Math.max(1, size * 0.032);
    ctx.stroke();
  }

  ctx.fillStyle = innerColor;
  const u = size * 0.56;
  const px = (nx) => -u / 2 + u * (nx - 22.5) / 55.0;
  const py = (ny) => -u / 2 + u * (ny - 22.0) / 56.0;
  ctx.beginPath();
  ctx.moveTo(px(22.5), py(22)); ctx.lineTo(px(35.0), py(22)); ctx.lineTo(px(35.0), py(78)); ctx.lineTo(px(22.5), py(78));
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px(62.0), py(22)); ctx.lineTo(px(77.5), py(22)); ctx.lineTo(px(56.8), py(50)); ctx.lineTo(px(77.5), py(78));
  ctx.lineTo(px(62.0), py(78)); ctx.lineTo(px(41.3), py(50));
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px(66.8), py(41.2)); ctx.lineTo(px(77.5), py(50)); ctx.lineTo(px(66.8), py(58.8));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Helper: aspect-cover image draw inside rounded rect without distortion
function drawCoverRounded(ctx, img, x, y, w, h, rad) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return false;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.clip();
  const ir = img.naturalWidth / img.naturalHeight, cr = w / h;
  let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
  if (ir > cr) { sw = img.naturalHeight * cr; sx = (img.naturalWidth - sw) / 2; }
  else { sh = img.naturalWidth / cr; sy = (img.naturalHeight - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
  return true;
}

// Crisp White Gloved Pointer Hand Cursor with Dark Outline & Champagne Ripple
function drawGlovedHandCursor(ctx, x, y, scale = 1.0, pressed = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * (pressed ? 0.88 : 1.0), scale * (pressed ? 0.88 : 1.0));
  if (pressed) {
    ctx.strokeStyle = 'rgba(154, 118, 64, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(2, 0, 22, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.shadowColor = 'rgba(14, 14, 16, 0.24)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#FAF9F6';
  ctx.strokeStyle = '#0E0E10';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -1, 4, 4);
  ctx.lineTo(4, 14);
  ctx.quadraticCurveTo(8, 12, 9, 16);
  ctx.quadraticCurveTo(13, 14, 14, 18);
  ctx.quadraticCurveTo(18, 17, 18, 22);
  ctx.lineTo(18, 29);
  ctx.quadraticCurveTo(18, 36, 9, 36);
  ctx.lineTo(1, 36);
  ctx.quadraticCurveTo(-5, 36, -8, 27);
  ctx.lineTo(-11, 20);
  ctx.quadraticCurveTo(-12, 16, -8, 16);
  ctx.quadraticCurveTo(-5, 16, -3, 20);
  ctx.lineTo(-3, 4);
  ctx.quadraticCurveTo(-3, -1, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.stroke();
  ctx.restore();
}

// Evaluate point on Cubic Bezier at t in [0..1] and draw progressive sub-curve cleanly
function cubicPt(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

function drawProgressiveBezierRibbon(ctx, p0, p1, p2, p3, tStart, tEnd, width, color) {
  const steps = 44;
  const s0 = clamp01(tStart), s1 = clamp01(tEnd);
  if (s1 <= s0 + 0.002) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = s0 + (s1 - s0) * (i / steps);
    const [x, y] = cubicPt(p0, p1, p2, p3, t);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function motionData() {
  if (MOTION.mode === 'kazeplay') {
    return {
      isSelf: true,
      hookWords: ['Butuh', 'desain', 'kelas', 'dunia?'],
      introLead: 'Kenalkan',
      brandLower: 'kazeplay',
      flankLeft: 'Satu studio',
      flankRight: 'Semua jadi.',
      searchTyping: 'Cari desain brand & Canva...',
      listItems: [
        { title: 'Menu & Brand Kit 35mm', sub: 'Kopi, Kuliner, Skincare & Flagship UMKM' },
        { title: '21 Event Nasional & Multikultural', sub: 'Ramadhan, Natal, Deepavali, Nyepi, Waisak & Merdeka' },
        { title: 'Canva Editable (.PPTX Layer)', sub: 'Semua teks, foto & bentuk bebas diedit 1:1' },
        { title: 'QR Menu /m & 9 Otomatisasi Pro', sub: 'Sertifikat Massal, Undangan /u & CV ATS' },
      ],
      ctaText: 'Buka Studio',
      url: 'kazeplay.vercel.app',
      title: 'Butuh desain kelas dunia?',
    };
  }
  const b = (document.getElementById('adName')?.value || 'Kopi Senja Roastery').trim().slice(0, 26);
  const t = (document.getElementById('adTitle')?.value || 'Grand Opening Kopi Susu Aren Buy 1 Get 1').trim().slice(0, 64);
  const body = (document.getElementById('adBody')?.value || 'Seduhan kopi susu gula aren & croissant butter hangat setiap pagi. Promo terbatas minggu ini. Klik tautan untuk pesan langsung via WhatsApp tanpa antre.').trim().slice(0, 260);
  const u = (document.getElementById('adUrl')?.value || 'wa.me/6281234567890').replace(/^https?:\/\//i, '').slice(0, 34);
  const acc = (document.getElementById('adAccent')?.value || '#9A7640').trim();
  const ws = t.split(/\s+/).filter(Boolean).slice(0, 4);
  while (ws.length < 4) ws.push(['Promo', 'Spesial', 'Hari', 'Ini?'][ws.length]);
  return {
    isSelf: false,
    brand: b,
    hookWords: ws,
    introLead: 'Kenalkan',
    brandLower: b.toLowerCase(),
    flankLeft: 'Satu klik',
    flankRight: 'Langsung siap.',
    searchTyping: `Cari promo ${b}...`,
    listItems: [
      { title: `${b} — Signature`, sub: 'Kualitas pilihan & pelayanan cepat' },
      { title: 'Promo Terbatas Minggu Ini', sub: 'Harga khusus pelanggan tercepat' },
      { title: t.slice(0, 28), sub: `Penawaran resmi ${b} · Klik langsung` },
      { title: 'Terverifikasi KazePlay Media', sub: 'Tayang serentak di 8 kanal aktif' },
    ],
    ctaText: 'Kunjungi Sekarang',
    url: u || 'kazeplay.vercel.app',
    title: t,
    body,
    accentHex: acc,
    posterImg: UPLOADED_BANNER_IMG,
    logoImg: UPLOADED_LOGO_IMG,
  };
}

function drawKazePlayAfterEffectsShowcase(ctx, W, H, t, customData, silent) {
  const D = customData || motionData();
  const L = t % 14.0;
  const cx = W / 2, cy = H / 2;
  const isWide = W >= H;
  const S = Math.min(W, H) / 540; // unified optical scale factor

  // 100% Authentic KazePlay Luxury Editorial Palette (synced with styles.css)
  const IVORY_HEX = '#FAF9F6';
  const SURFACE_HEX = '#FFFFFF';
  const INK_HEX = '#0E0E10';
  const INK_RGB = [14, 14, 16];
  const BRONZE_HEX = '#9A7640';
  const BRONZE_RGB = [154, 118, 64];
  const GOLD_HEX = '#D4B886';
  const MUTED_HEX = '#6E6C68';
  const LINE_HEX = '#E4E0D8';

  // Synchronized subtle UI audio cues (disabled on silent hero showcase canvas)
  if (!silent) {
    const cue = L < 0.30 ? 0 : L < 0.54 ? 1 : L < 0.78 ? 2 : L < 1.02 ? 3 : L < 2.38 ? 4 : L < 4.30 ? 5 : L < 6.00 ? 6 : L < 8.15 ? 7 : L < 9.10 ? 8 : L < 10.60 ? 9 : 10;
    if (MOTION.playing && cue !== MOTION.lastBeatCue) {
      MOTION.lastBeatCue = cue;
      if (cue <= 3) playMotionSfx('pop');
      else if (cue === 4 || cue === 7 || cue === 8) playMotionSfx('click');
      else if (cue === 5 || cue === 6) playMotionSfx('whoosh');
      else if (cue === 9) playMotionSfx('chime');
    }
  }

  // Base warm archival ivory gallery canvas (#FAF9F6)
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.fillStyle = IVORY_HEX;
  ctx.fillRect(0, 0, W, H);

  const drawAmbientChampagneWash = (alpha, radiusMul = 0.78, offX = 0, offY = 0) => {
    if (alpha <= 0.002) return;
    const g = ctx.createRadialGradient(cx + offX, cy + offY, 8, cx + offX, cy + offY, Math.max(W, H) * radiusMul);
    g.addColorStop(0, `rgba(196, 158, 96, ${alpha})`);
    g.addColorStop(0.50, `rgba(218, 194, 148, ${alpha * 0.52})`);
    g.addColorStop(1, 'rgba(250, 249, 246, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };

  // =========================================================================
  // SCENE 1 (0.00s – 1.85s): Single-Line Elastic Word-by-Word Bronze->Obsidian + Peel Exit
  // =========================================================================
  if (L < 1.85) {
    const washAlpha = 0.24 * (1 - easeInOutCubic((L - 0.55) / 0.65));
    drawAmbientChampagneWash(washAlpha, 0.85, -W * 0.08, H * 0.08);

    const fontSize = Math.round((isWide ? 44 : 31) * S);
    const serifSize = Math.round(fontSize * 1.18);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const fontForIdx = (idx) => (idx === D.hookWords.length - 1
      ? `italic 400 ${serifSize}px "Instrument Serif", Georgia, serif`
      : `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`);

    ctx.font = fontForIdx(0);
    const spaceW = ctx.measureText(' ').width * 1.12;
    const wordWidths = D.hookWords.map((w, idx) => { ctx.font = fontForIdx(idx); return ctx.measureText(w).width; });
    const totalW = wordWidths.reduce((a, b) => a + b, 0) + spaceW * (D.hookWords.length - 1);
    let curX = cx - totalW / 2;

    D.hookWords.forEach((word, i) => {
      const tIn = 0.08 + i * 0.21;
      const age = L - tIn;
      const ww = wordWidths[i];
      if (age > 0) {
        const enterP = easeOutBack(age / 0.28, 1.45);
        // Smooth luxury color shift: burnished bronze while newest -> deep obsidian ink once settled!
        const toInk = clamp01((age - 0.16) / 0.28);
        const exitAge = L - (1.28 + i * 0.09);
        const exitP = exitAge > 0 ? easeInOutCubic(exitAge / 0.26) : 0;
        const alpha = clamp01(age / 0.12) * (1 - exitP);

        if (alpha > 0.01) {
          ctx.save();
          const blurPx = Math.max(0, (1 - clamp01(age / 0.16)) * 4 + exitP * 3.5);
          ctx.filter = blurPx > 0.25 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
          ctx.globalAlpha = alpha;
          const yOff = (1 - clamp01(enterP)) * 16 * S - exitP * 16 * S;
          const sc = 0.78 + 0.22 * enterP;
          ctx.translate(curX + ww / 2, cy + yOff);
          ctx.scale(sc, sc);
          const isItalicLast = i === D.hookWords.length - 1;
          ctx.font = fontForIdx(i);
          ctx.fillStyle = exitAge > 0
            ? lerpColor(isItalicLast ? BRONZE_RGB : INK_RGB, [182, 176, 166], exitP)
            : (isItalicLast ? BRONZE_HEX : lerpColor(BRONZE_RGB, INK_RGB, toInk));
          ctx.textAlign = 'center';
          ctx.fillText(word, 0, isItalicLast ? 2 * S : 0);
          ctx.restore();
        }
      }
      curX += ww + spaceW;
    });
    return;
  }

  // =========================================================================
  // SCENE 2 (1.85s – 4.25s): "Kenalkan  [K]  kazeplay" + REAL Rack-Focus Camera Blur Zoom!
  // =========================================================================
  if (L < 4.25) {
    const p = L - 1.85;
    drawAmbientChampagneWash(0.14 * (1 - clamp01(p / 1.1)), 0.8);

    const meetIn = easeOutCubic(p / 0.36);
    const splitP = easeOutBack((p - 0.48) / 0.46, 1.25);
    const zoomT = clamp01((p - 1.38) / 1.02);
    const camZoom = 1 + easeInOutCubic(zoomT) * 1.88;
    const textBlur = zoomT * 12.8;
    const emblemBlur = Math.max(0, (zoomT - 0.62) / 0.38) * 7.0;
    const sceneFadeOut = 1 - clamp01((zoomT - 0.76) / 0.24);

    const fSz = Math.round((isWide ? 52 : 36) * S);
    const fLeadFont = `italic 400 ${Math.round(fSz * 1.18)}px "Instrument Serif", Georgia, serif`;
    const fBrandFont = `800 ${fSz}px "Plus Jakarta Sans", sans-serif`;
    ctx.font = fLeadFont; const wLead = ctx.measureText(D.introLead).width;
    ctx.font = fBrandFont; const wBrand = ctx.measureText(D.brandLower).width;
    const iconSz = Math.round(fSz * 1.04);
    const gap = Math.round(20 * S);

    const fullW = wLead + gap + iconSz + gap + wBrand;
    const finalLeadCenter = -fullW / 2 + wLead / 2;
    const finalIconCenter = -fullW / 2 + wLead + gap + iconSz / 2;
    const finalBrandCenter = fullW / 2 - wBrand / 2;

    const curLeadX = finalLeadCenter * clamp01(splitP);
    const curIconX = finalIconCenter * clamp01(splitP);
    const curBrandX = finalBrandCenter * clamp01(splitP);

    ctx.save();
    ctx.translate(cx - curIconX * easeInOutCubic(zoomT), cy);
    ctx.scale(camZoom, camZoom);

    // 1. Left Editorial Word ("Kenalkan" in Instrument Serif Italic) — genuinely blurs on camera push!
    ctx.save();
    ctx.filter = textBlur > 0.3 ? `blur(${textBlur.toFixed(1)}px)` : 'none';
    ctx.globalAlpha = meetIn * sceneFadeOut;
    ctx.fillStyle = BRONZE_HEX;
    ctx.font = fLeadFont;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(D.introLead, curLeadX, (1 - meetIn) * 10 * S + 2 * S);
    ctx.restore();

    // 2. Right Brand Word ("kazeplay" in crisp Obsidian)
    if (p > 0.46) {
      const bAlpha = clamp01((p - 0.46) / 0.25) * sceneFadeOut;
      ctx.save();
      ctx.filter = textBlur > 0.3 ? `blur(${textBlur.toFixed(1)}px)` : 'none';
      ctx.globalAlpha = bAlpha;
      ctx.fillStyle = INK_HEX;
      ctx.font = fBrandFont;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.brandLower, curBrandX, 0);
      ctx.restore();
    }

    // 3. Center Canonical Obsidian + Champagne-Gold KazePlay [K] Emblem — razor-sharp focal anchor!
    if (p > 0.44) {
      const icP = easeOutBack((p - 0.44) / 0.38, 1.8);
      ctx.save();
      ctx.filter = emblemBlur > 0.3 ? `blur(${emblemBlur.toFixed(1)}px)` : 'none';
      ctx.globalAlpha = clamp01((p - 0.44) / 0.14) * sceneFadeOut;
      ctx.translate(curIconX, 0);
      ctx.rotate((1 - clamp01(icP)) * -0.55);
      ctx.scale(icP, icP);
      drawKazeModernMark(ctx, 0, 0, iconSz, INK_HEX, IVORY_HEX, GOLD_HEX);
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // =========================================================================
  // SCENE 3 (4.25s – 5.95s): Volumetric Champagne-Bronze Studio Orb + Titanium Phone (Real 35mm Studio UI) + 3D Bokeh
  // =========================================================================
  if (L < 5.95) {
    const p = (L - 4.25) / 1.70;
    const orbIn = easeOutCubic(p / 0.25);
    const phoneRise = easeOutExpo(p / 0.44);
    const txtIn = easeOutCubic((p - 0.20) / 0.30);

    // Rich warm studio champagne-bronze volumetric light orb blooming cleanly behind phone
    const orbR = Math.max(W, H) * (isWide ? 0.56 : 0.66) * (0.85 + 0.15 * orbIn);
    const og = ctx.createRadialGradient(cx, cy, orbR * 0.05, cx, cy, orbR);
    og.addColorStop(0, 'rgba(154, 118, 64, 0.86)');
    og.addColorStop(0.42, 'rgba(212, 184, 134, 0.56)');
    og.addColorStop(0.75, 'rgba(232, 218, 190, 0.24)');
    og.addColorStop(1, 'rgba(250, 249, 246, 0)');
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, W, H);

    // Horizontal Flanking Copy LEFT and RIGHT of the Smartphone (crisp high-contrast obsidian & serif italic!)
    if (isWide) {
      ctx.save();
      ctx.globalAlpha = txtIn;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = INK_HEX;
      ctx.font = `800 ${Math.round(23 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(D.flankLeft, cx - 126 * S - (1 - txtIn) * 18 * S, cy - 6 * S);
      ctx.font = `italic 400 ${Math.round(31 * S)}px "Instrument Serif", Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText(D.flankRight, cx + 126 * S + (1 - txtIn) * 18 * S, cy - 4 * S);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = txtIn;
      ctx.font = `800 ${Math.round(27 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = INK_HEX;
      ctx.textAlign = 'center';
      ctx.fillText(`${D.flankLeft} · ${D.flankRight}`, cx, H * 0.14 + (1 - txtIn) * 16 * S);
      ctx.restore();
    }

    // Modern Titanium Smartphone Rising from Bottom Edge
    const pw = Math.round(188 * S), ph = Math.round(380 * S);
    const px = cx - pw / 2;
    const targetPy = isWide ? H * 0.27 : H * 0.26;
    const py = targetPy + (1 - phoneRise) * (H * 0.75);

    ctx.save();
    ctx.shadowColor = 'rgba(14, 14, 16, 0.34)';
    ctx.shadowBlur = 38 * S; ctx.shadowOffsetY = 14 * S;
    ctx.fillStyle = '#0E0E10';
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 30 * S); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#3C3A35'; ctx.lineWidth = 1.6 * S;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 30 * S); ctx.stroke();

    // Inner Authentic KazePlay Mobile Studio Screen (ZERO maps, ZERO green!)
    const sx = px + 7 * S, sy = py + 7 * S, sw = pw - 14 * S, sh = ph - 14 * S;
    ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 24 * S); ctx.clip();
    ctx.fillStyle = IVORY_HEX; ctx.fillRect(sx, sy, sw, sh);

    // Obsidian Editorial Studio Header + Dynamic Island + [K] Mark
    ctx.fillStyle = INK_HEX;
    ctx.beginPath(); ctx.roundRect(sx + 6 * S, sy + 6 * S, sw - 12 * S, 86 * S, 18 * S); ctx.fill();
    ctx.fillStyle = '#1E1E22';
    ctx.beginPath(); ctx.roundRect(cx - 24 * S, sy + 11 * S, 48 * S, 10 * S, 5 * S); ctx.fill();
    drawKazeModernMark(ctx, cx, sy + 49 * S, 32 * S, IVORY_HEX, INK_HEX);
    ctx.font = `700 ${Math.round(7.5 * S)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = GOLD_HEX; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('KAZEPLAY STUDIO · 35MM', cx, sy + 78 * S);

    // Live 35mm Editorial Artwork Preview inside the Phone Screen!
    const artImg = (!D.isSelf && UPLOADED_BANNER_IMG) ? UPLOADED_BANNER_IMG : MOTION.heroArt;
    const ax = sx + 8 * S, ay = sy + 100 * S, aw = sw - 16 * S, ah = 122 * S;
    if (!drawCoverRounded(ctx, artImg, ax, ay, aw, ah, 10 * S)) {
      ctx.fillStyle = '#1C1B19';
      ctx.beginPath(); ctx.roundRect(ax, ay, aw, ah, 10 * S); ctx.fill();
    }
    // Crisp editorial dark scrim + typography overlay inside phone canvas preview
    const pg = ctx.createLinearGradient(0, ay + ah * 0.35, 0, ay + ah);
    pg.addColorStop(0, 'rgba(14,14,16,0)');
    pg.addColorStop(1, 'rgba(14,14,16,0.88)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.roundRect(ax, ay, aw, ah, 10 * S); ctx.fill();
    ctx.strokeStyle = 'rgba(212,184,134,0.45)'; ctx.lineWidth = 1 * S;
    ctx.strokeRect(ax + 6 * S, ay + 6 * S, aw - 12 * S, ah - 12 * S);
    ctx.fillStyle = GOLD_HEX; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.font = `700 ${Math.round(7 * S)}px "JetBrains Mono", monospace`;
    ctx.fillText('EDITION N° 27 · CANVA .PPTX', ax + 11 * S, ay + ah - 24 * S);
    ctx.fillStyle = IVORY_HEX;
    ctx.font = `italic 400 ${Math.round(17 * S)}px "Instrument Serif", Georgia, serif`;
    ctx.fillText(D.isSelf ? 'Editorial Monograph' : D.brandLower, ax + 11 * S, ay + ah - 8 * S);

    // Studio Layer Action Chips at bottom of Phone Screen
    ['EDIT TEKS & WARNA', 'EXPORT CANVA .PPTX'].forEach((lbl, ci) => {
      const cy0 = sy + 230 * S + ci * 34 * S;
      ctx.fillStyle = ci === 0 ? INK_HEX : SURFACE_HEX;
      ctx.beginPath(); ctx.roundRect(sx + 8 * S, cy0, sw - 16 * S, 26 * S, 6 * S); ctx.fill();
      if (ci === 1) {
        ctx.strokeStyle = LINE_HEX; ctx.lineWidth = 1 * S; ctx.stroke();
      }
      ctx.fillStyle = ci === 0 ? GOLD_HEX : BRONZE_HEX;
      ctx.beginPath(); ctx.arc(sx + 20 * S, cy0 + 13 * S, 3.8 * S, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ci === 0 ? IVORY_HEX : INK_HEX;
      ctx.font = `700 ${Math.round(8 * S)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(lbl, sx + 30 * S, cy0 + 13.5 * S);
    });
    ctx.restore();

    // Floating Out-of-Focus 3D Ivory & Champagne Bokeh Capsules
    ctx.save();
    ctx.filter = `blur(${(2.4 * S).toFixed(1)}px)`;
    ctx.fillStyle = 'rgba(250, 249, 246, 0.94)';
    ctx.save();
    ctx.translate(cx - 12 * S + p * 22 * S, targetPy - 40 * S - p * 18 * S);
    ctx.rotate(-0.42);
    ctx.beginPath(); ctx.roundRect(-13 * S, -6 * S, 26 * S, 12 * S, 6 * S); ctx.fill();
    ctx.restore();
    if (p > 0.35) {
      ctx.fillStyle = 'rgba(212, 184, 134, 0.85)';
      ctx.save();
      ctx.translate(px - 4 * S - (p - 0.35) * 26 * S, targetPy + 128 * S - (p - 0.35) * 34 * S);
      ctx.rotate(0.55);
      ctx.beginPath(); ctx.roundRect(-16 * S, -8 * S, 32 * S, 16 * S, 8 * S); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // SCENE 4 (5.95s – 7.05s): Progressive Obsidian-Gold S-Bezier Ribbon + Gliding Studio Specimen Card
  // =========================================================================
  if (L < 7.05) {
    const p = (L - 5.95) / 1.10;
    const drawEnd = easeOutCubic(p / 0.68);
    const drawStart = easeInOutCubic((p - 0.55) / 0.45) * 0.32;

    // Thick Luxury Obsidian S-Curved Bezier Ribbon + Fine Champagne Silk Pinstripe
    const p0 = [-W * 0.08, H * 0.76];
    const p1 = [W * 0.32, H * 0.68];
    const p2 = [W * 0.58, H * 0.44];
    const p3 = [W * 0.94, H * 0.16];
    drawProgressiveBezierRibbon(ctx, p0, p1, p2, p3, drawStart, drawEnd, Math.round(92 * S), INK_HEX);
    drawProgressiveBezierRibbon(ctx, p0, p1, p2, p3, drawStart, drawEnd, Math.round(3.5 * S), GOLD_HEX);

    // Warm Champagne-Bronze Diffused Ambient Glow Under the Floating Card
    const cardP = easeOutBack((p - 0.06) / 0.56, 1.15);
    const cardX = cx + (1 - clamp01(cardP)) * 46 * S;
    const cardY = cy + 6 * S + (1 - clamp01(cardP)) * 18 * S;
    const sg = ctx.createRadialGradient(cardX, cardY + 26 * S, 10, cardX, cardY + 26 * S, 185 * S);
    sg.addColorStop(0, 'rgba(154, 118, 64, 0.34)');
    sg.addColorStop(0.55, 'rgba(212, 184, 134, 0.14)');
    sg.addColorStop(1, 'rgba(250, 249, 246, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);

    // Gliding Horizontal Editorial Specimen Card
    const cw = Math.round((isWide ? 372 : 308) * S), ch = Math.round(116 * S);
    ctx.save();
    ctx.translate(cardX, cardY);
    ctx.scale(0.84 + 0.16 * cardP, 0.84 + 0.16 * cardP);
    ctx.shadowColor = 'rgba(14, 14, 16, 0.18)';
    ctx.shadowBlur = 32 * S; ctx.shadowOffsetY = 14 * S;
    ctx.fillStyle = SURFACE_HEX;
    ctx.beginPath(); ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 12 * S); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = LINE_HEX; ctx.lineWidth = 1.4 * S;
    ctx.beginPath(); ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 12 * S); ctx.stroke();

    // Left 35mm Editorial Artwork Thumbnail inside floating card (real craft, zero GPS lines!)
    const thumbSz = Math.round(78 * S);
    const tx = -cw / 2 + 18 * S, ty = -thumbSz / 2;
    const cardImg = (!D.isSelf && UPLOADED_BANNER_IMG) ? UPLOADED_BANNER_IMG : MOTION.cardArt;
    if (!drawCoverRounded(ctx, cardImg, tx, ty, thumbSz, thumbSz, 8 * S)) {
      drawKazeModernMark(ctx, tx + thumbSz / 2, 0, thumbSz * 0.72, INK_HEX, IVORY_HEX, GOLD_HEX);
    } else {
      drawKazeModernMark(ctx, tx + thumbSz - 10 * S, ty + thumbSz - 10 * S, 22 * S, INK_HEX, IVORY_HEX, GOLD_HEX);
    }

    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = BRONZE_HEX;
    ctx.font = `700 ${Math.round(9.2 * S)}px "JetBrains Mono", monospace`;
    ctx.fillText(D.isSelf ? 'STUDIO ARCHIVE · 2027' : 'KAZEPLAY MEDIA NETWORK', -cw / 2 + 110 * S, -26 * S);
    ctx.fillStyle = INK_HEX;
    ctx.font = `800 ${Math.round(16 * S)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(D.isSelf ? '38+ Sistem Visual 35mm' : D.title.slice(0, 22), -cw / 2 + 110 * S, -4 * S);
    ctx.fillStyle = MUTED_HEX;
    ctx.font = `500 ${Math.round(11.5 * S)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(D.isSelf ? 'Edit di Browser · Export Canva .PPTX' : `${D.brandLower} · Kampanye Resmi`, -cw / 2 + 110 * S, 18 * S);

    // Antique Bronze Seal Dot
    ctx.fillStyle = BRONZE_HEX;
    ctx.beginPath(); ctx.arc(cw / 2 - 24 * S, -24 * S, 6.5 * S, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = IVORY_HEX;
    ctx.beginPath(); ctx.arc(cw / 2 - 24 * S, -24 * S, 2.3 * S, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  // =========================================================================
  // SCENE 5 (7.05s – 9.05s): Live Typing Search + Scrolling List + REAL Blur DOF + Gloved Hand Click!
  // =========================================================================
  if (L < 9.05) {
    const p = (L - 7.05) / 2.00;
    const scrollP = easeInOutCubic((p - 0.18) / 0.34);
    const focusP = easeOutCubic((p - 0.46) / 0.22);
    const clickDown = p >= 0.68 && p <= 0.80;
    const clicked = p >= 0.70;

    drawAmbientChampagneWash(0.24 + focusP * 0.14, 0.62, 0, 0);

    const listW = Math.round((isWide ? 416 : 332) * S);
    const rowH = Math.round(64 * S);
    const gapY = Math.round(14 * S);
    const scrollShift = scrollP * (rowH + gapY) * 0.85;
    const baseTopY = cy - 105 * S - scrollShift;

    const drawListRow = (item, idx, elevated) => {
      const ry = baseTopY + 68 * S + idx * (rowH + gapY);
      const sc = elevated ? (1 + focusP * 0.10) : (1 - focusP * 0.04);
      ctx.save();
      ctx.translate(cx, ry + rowH / 2);
      ctx.scale(sc, sc);
      if (elevated) {
        ctx.shadowColor = 'rgba(14, 14, 16, 0.18)';
        ctx.shadowBlur = (18 + focusP * 24) * S;
        ctx.shadowOffsetY = (6 + focusP * 9) * S;
      } else {
        ctx.shadowColor = 'rgba(14, 14, 16, 0.05)';
        ctx.shadowBlur = 10 * S; ctx.shadowOffsetY = 3 * S;
      }
      ctx.fillStyle = SURFACE_HEX;
      ctx.beginPath(); ctx.roundRect(-listW / 2, -rowH / 2, listW, rowH, 10 * S); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = elevated && focusP > 0.2 ? BRONZE_HEX : LINE_HEX;
      ctx.lineWidth = (elevated && focusP > 0.2 ? 1.8 : 1.1) * S;
      ctx.beginPath(); ctx.roundRect(-listW / 2, -rowH / 2, listW, rowH, 10 * S); ctx.stroke();

      // Left Architectural Icon Badge
      ctx.fillStyle = elevated ? '#F7F3EB' : '#F2EFE9';
      ctx.beginPath(); ctx.roundRect(-listW / 2 + 15 * S, -15 * S, 30 * S, 30 * S, 6 * S); ctx.fill();
      if (elevated) {
        drawKazeModernMark(ctx, -listW / 2 + 30 * S, 0, 22 * S, INK_HEX, IVORY_HEX, GOLD_HEX);
      } else {
        ctx.fillStyle = MUTED_HEX;
        ctx.beginPath(); ctx.arc(-listW / 2 + 30 * S, 0, 4.5 * S, 0, Math.PI * 2); ctx.fill();
      }

      // Row Title & Subtitle
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = INK_HEX;
      ctx.font = `700 ${Math.round(14.5 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(item.title, -listW / 2 + 56 * S, -8 * S);
      ctx.fillStyle = MUTED_HEX;
      ctx.font = `500 ${Math.round(10.5 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(item.sub, -listW / 2 + 56 * S, 10 * S);

      // Right Bookmark Ribbon Icon (snaps to burnished antique bronze on click!)
      const bx = listW / 2 - 28 * S, by = -9 * S;
      ctx.fillStyle = (elevated && clicked) ? BRONZE_HEX : '#B8B2A6';
      ctx.beginPath();
      ctx.moveTo(bx - 6 * S, by);
      ctx.lineTo(bx + 6 * S, by);
      ctx.lineTo(bx + 6 * S, by + 18 * S);
      ctx.lineTo(bx, by + 13 * S);
      ctx.lineTo(bx - 6 * S, by + 18 * S);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return ry + rowH / 2;
    };

    // Pass 1: Background Search Bar + Unselected Rows (#0, #1, #3) with REAL Gaussian Blur DOF!
    ctx.save();
    const bgBlur = focusP * 6.5;
    ctx.filter = bgBlur > 0.25 ? `blur(${bgBlur.toFixed(1)}px)` : 'none';
    ctx.globalAlpha = 1 - focusP * 0.22;

    const sbY = baseTopY;
    ctx.fillStyle = SURFACE_HEX;
    ctx.strokeStyle = 'rgba(154, 118, 64, 0.55)'; ctx.lineWidth = 1.4 * S;
    ctx.beginPath(); ctx.roundRect(cx - listW / 2, sbY, listW, 48 * S, 24 * S); ctx.fill(); ctx.stroke();
    ctx.fillStyle = BRONZE_HEX;
    ctx.beginPath(); ctx.arc(cx - listW / 2 + 24 * S, sbY + 24 * S, 6.5 * S, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = IVORY_HEX;
    ctx.beginPath(); ctx.arc(cx - listW / 2 + 24 * S, sbY + 24 * S, 2.5 * S, 0, Math.PI * 2); ctx.fill();

    const typedLen = Math.max(1, Math.floor(clamp01(p / 0.36) * D.searchTyping.length));
    const typedStr = D.searchTyping.slice(0, typedLen);
    ctx.fillStyle = INK_HEX;
    ctx.font = `600 ${Math.round(13 * S)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(typedStr, cx - listW / 2 + 42 * S, sbY + 24 * S);
    if (Math.floor(L * 5) % 2 === 0 && focusP < 0.4) {
      const tw = ctx.measureText(typedStr).width;
      ctx.fillStyle = BRONZE_HEX;
      ctx.fillRect(cx - listW / 2 + 44 * S + tw, sbY + 14 * S, 2 * S, 20 * S);
    }
    ctx.strokeStyle = MUTED_HEX; ctx.lineWidth = 1.8 * S;
    ctx.beginPath(); ctx.arc(cx + listW / 2 - 26 * S, sbY + 22 * S, 6 * S, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + listW / 2 - 21 * S, sbY + 27 * S); ctx.lineTo(cx + listW / 2 - 17 * S, sbY + 31 * S); ctx.stroke();

    [0, 1, 3].forEach((idx) => drawListRow(D.listItems[idx], idx, false));
    ctx.restore();

    // Pass 2: Hero Target Row (#2: Canva Editable .PPTX Layer) — 100% RAZOR SHARP!
    ctx.filter = 'none';
    const targetCenterY = drawListRow(D.listItems[2], 2, true);

    // Pass 3: White Gloved Hand Cursor gliding in from bottom-right & clicking the bookmark icon!
    if (p > 0.22) {
      const handMove = easeOutCubic((p - 0.22) / 0.38);
      const targetX = cx + (listW * 1.10) / 2 - 30 * S;
      const targetY = targetCenterY + 2 * S;
      const startX = cx + listW * 0.65;
      const startY = H + 30 * S;
      const hx = startX + (targetX - startX) * handMove;
      const hy = startY + (targetY - startY) * handMove;
      drawGlovedHandCursor(ctx, hx, hy, 1.05 * S, clickDown);
    }
    return;
  }

  // =========================================================================
  // SCENE 6 (9.05s – 10.55s): Hard Cut to Full-Bleed Deep Obsidian + Pill-to-Circle CTA Morph
  // =========================================================================
  if (L < 10.55) {
    const p = (L - 9.05) / 1.50;
    ctx.fillStyle = INK_HEX;
    ctx.fillRect(0, 0, W, H);
    // Subtle warm antique-bronze vignette glow in center of obsidian canvas
    const vg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.56);
    vg.addColorStop(0, 'rgba(154, 118, 64, 0.26)');
    vg.addColorStop(0.55, 'rgba(154, 118, 64, 0.06)');
    vg.addColorStop(1, 'rgba(14, 14, 16, 0)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    const pillIn = easeOutBack(p / 0.24, 1.35);
    const collapseP = easeInOutCubic((p - 0.38) / 0.26);
    const pulseP = p > 0.66 ? 1 + Math.sin(((p - 0.66) / 0.34) * Math.PI) * 0.08 : 1;

    const fullPillW = Math.round(256 * S);
    const circleD = Math.round(66 * S);
    const curW = fullPillW - (fullPillW - circleD) * collapseP;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pillIn * pulseP, pillIn * pulseP);

    // Translucent champagne motion-blur halo ring during horizontal collapse!
    if (collapseP > 0.05 && collapseP < 0.95) {
      ctx.fillStyle = `rgba(212, 184, 134, ${0.34 * Math.sin(collapseP * Math.PI)})`;
      ctx.beginPath();
      ctx.roundRect(-curW / 2 - 14 * S, -circleD / 2 - 6 * S, curW + 28 * S, circleD + 12 * S, (circleD + 12 * S) / 2);
      ctx.fill();
    }

    // Main Crisp Warm Ivory Pill -> Circle
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 28 * S; ctx.shadowOffsetY = 10 * S;
    ctx.fillStyle = IVORY_HEX;
    ctx.beginPath(); ctx.roundRect(-curW / 2, -circleD / 2, curW, circleD, circleD / 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    if (collapseP < 0.48) {
      const txtA = 1 - collapseP / 0.48;
      ctx.save();
      ctx.globalAlpha = txtA;
      ctx.fillStyle = INK_HEX;
      ctx.font = `800 ${Math.round(18 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(D.ctaText, -curW / 2 + 28 * S, 1 * S);

      const badgeX = curW / 2 - circleD / 2;
      ctx.fillStyle = BRONZE_HEX;
      ctx.beginPath(); ctx.arc(badgeX, 0, 19 * S, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = IVORY_HEX; ctx.lineWidth = 2.6 * S; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(badgeX - 6 * S, 0); ctx.lineTo(badgeX + 6 * S, 0);
      ctx.moveTo(badgeX + 1 * S, -5 * S); ctx.lineTo(badgeX + 6.5 * S, 0); ctx.lineTo(badgeX + 1 * S, 5 * S);
      ctx.stroke();
      ctx.restore();
    } else {
      const arwA = clamp01((collapseP - 0.42) / 0.28);
      ctx.save();
      ctx.globalAlpha = arwA;
      ctx.strokeStyle = INK_HEX;
      ctx.lineWidth = 4.2 * S; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-10 * S, 0); ctx.lineTo(10 * S, 0);
      ctx.moveTo(2 * S, -8 * S); ctx.lineTo(10.5 * S, 0); ctx.lineTo(2 * S, 8 * S);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // SCENE 7 (10.55s – 14.00s): Archival Ivory Ink-Seed Drop -> Elastic [K] Unfold -> Champagne Mist Finale!
  // =========================================================================
  const p = (L - 10.55) / 3.45;

  // Soft Warm Champagne-Gold & Rose-Bronze Watercolor Aura Mist blooming behind emblem!
  if (p > 0.44) {
    const mistP = easeOutCubic((p - 0.44) / 0.42);
    ctx.save();
    ctx.filter = `blur(${(28 * S).toFixed(1)}px)`;
    ctx.globalAlpha = mistP * 0.44;
    ctx.fillStyle = GOLD_HEX;
    ctx.beginPath(); ctx.ellipse(cx - 26 * S, cy - 14 * S, 98 * S * mistP, 54 * S * mistP, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#C69A7B';
    ctx.beginPath(); ctx.ellipse(cx + 28 * S, cy + 8 * S, 88 * S * mistP, 48 * S * mistP, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (p < 0.14) {
    const sp = p / 0.14;
    const dropY = cy - (1 - easeOutBack(sp, 2.2)) * 42 * S;
    ctx.save();
    ctx.translate(cx, dropY);
    ctx.rotate(0.45);
    ctx.fillStyle = INK_HEX;
    ctx.beginPath(); ctx.ellipse(0, 0, 7.5 * S, 5 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  const unfold = easeOutBack((p - 0.14) / 0.24, 1.65);
  ctx.save();
  ctx.translate(cx, cy - 18 * S);
  ctx.scale(unfold, unfold);
  ctx.rotate((1 - clamp01(unfold)) * -0.4);
  drawKazeModernMark(ctx, 0, 0, Math.round(66 * S), INK_HEX, IVORY_HEX, GOLD_HEX);
  ctx.restore();

  if (p > 0.32) {
    const tA = easeOutCubic((p - 0.32) / 0.28);
    ctx.save();
    ctx.globalAlpha = tA;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = INK_HEX;
    ctx.font = `700 ${Math.round(18 * S)}px "JetBrains Mono", monospace`;
    ctx.fillText(D.brandLower.toUpperCase().split('').join(' '), cx, cy + 38 * S + (1 - tA) * 10 * S);
    ctx.fillStyle = BRONZE_HEX;
    ctx.font = `600 ${Math.round(11.5 * S)}px "JetBrains Mono", monospace`;
    ctx.fillText(D.url.toLowerCase(), cx, cy + 64 * S + (1 - tA) * 10 * S);
    ctx.restore();
  }
}

function mWrap(ctx, text, maxW) {
  const out = []; let line = '';
  String(text || '').split(/\s+/).forEach((w) => {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; }
    else line = test;
  });
  if (line) out.push(line);
  return out;
}

function drawMotion(ctx, W, H, t, preset) {
  const cueState = {
    get playing() { return MOTION.playing; },
    get lastCue() { return MOTION.lastBeatCue; },
    set lastCue(v) { MOTION.lastBeatCue = v; },
  };
  const D = motionData();

  // Dedicated 100% Advertiser-Owned Client Brand Commercial Engine (ZERO KazePlay ad copy inside!)
  if (MOTION.mode === 'client' && window.KazeClientMotion) {
    const clientPreset = String(preset || '').startsWith('client_') ? preset : 'client_keynote';
    window.KazeClientMotion.drawClientAd(ctx, W, H, t, clientPreset, D, cueState);
    return;
  }

  // Official 7 KAZEPLAY Studio Showcase Films (Synced 1-to-1 with 7 Social Broadcast Films!)
  if (preset === 'keynote_commerce' && window.KazeMotionEngine) {
    window.KazeMotionEngine.drawKeynoteCommerce(ctx, W, H, t, D, cueState);
    const L1 = t % 16.0;
    if (L1 >= 2.4 && L1 < 13.6 && window.KazeMotionExtra && window.KazeMotionExtra.drawCornerBrandStamp) {
      window.KazeMotionExtra.drawCornerBrandStamp(ctx, W, H, D, false);
    }
    return;
  }
  if (preset === 'picasso_gallery' && window.KazeMotionEngine) {
    window.KazeMotionEngine.drawPicassoGalleryReel(ctx, W, H, t, D, cueState);
    const L3 = t % 14.0;
    if (L3 < 11.8 && window.KazeMotionExtra && window.KazeMotionExtra.drawCornerBrandStamp) {
      window.KazeMotionExtra.drawCornerBrandStamp(ctx, W, H, D, !(L3 >= 3.2 && L3 < 6.4));
    }
    return;
  }
  if (preset === 'bhinneka_heritage' && window.KazeMotionExtra) {
    window.KazeMotionExtra.drawBhinnekaHeritageFilm(ctx, W, H, t, D, cueState);
    return;
  }
  if (preset === 'agency_monolith' && window.KazeMotionExtra) {
    window.KazeMotionExtra.drawAgencyMonolithFilm(ctx, W, H, t, D, cueState);
    return;
  }
  if (preset === 'newyear_before_after' && window.KazeMotionExtra && window.KazeMotionExtra.drawNewYearBeforeAfterFilm) {
    window.KazeMotionExtra.drawNewYearBeforeAfterFilm(ctx, W, H, t, D, cueState);
    return;
  }
  if (preset === 'agency_cuan_b2b' && window.KazeMotionExtra && window.KazeMotionExtra.drawAgencyCuanB2bFilm) {
    window.KazeMotionExtra.drawAgencyCuanB2bFilm(ctx, W, H, t, D, cueState);
    return;
  }
  drawKazePlayAfterEffectsShowcase(ctx, W, H, t);
  const L2 = t % 14.0;
  if (L2 >= 1.5 && L2 < 12.1 && window.KazeMotionExtra && window.KazeMotionExtra.drawCornerBrandStamp) {
    window.KazeMotionExtra.drawCornerBrandStamp(ctx, W, H, D, L2 < 4.5);
  }
}

function renderMotionPresetButtons() {
  const mount = document.getElementById('motionPresets');
  const head = document.getElementById('motionPresetHeading');
  const hint = document.getElementById('motionClientHint');
  if (!mount) return;
  const list = MOTION.mode === 'client'
    ? (window.KazeClientMotion ? window.KazeClientMotion.CLIENT_PRESETS : [{ id: 'client_keynote', label: '01 · Brand Keynote Reveal (14 dtk HD)' }])
    : KAZEPLAY_SHOWCASE_PRESETS;
  if (!list.some((x) => x.id === MOTION.preset)) MOTION.preset = list[0].id;
  if (head) {
    head.textContent = MOTION.mode === 'client'
      ? '02 · 4 TEMPLATE MOTION KHUSUS BRAND PENGIKLAN (SINKRON 1-TO-1 DENGAN MP4 SERVER)'
      : '02 · 7 FILM MOTION GRAPHICS RESMI KAZEPLAY (SINKRON 1-TO-1 DENGAN BROADCAST 8 KANAL)';
  }
  if (hint) hint.style.display = MOTION.mode === 'client' ? 'block' : 'none';
  mount.innerHTML = list.map((item) => `
    <button type="button" class="r-pill ${item.id === MOTION.preset ? 'active' : ''}" onclick="setMotionPreset('${esc(item.id)}', this)">${esc(item.label)}</button>
  `).join('');
  const activeItem = list.find((x) => x.id === MOTION.preset) || list[0];
  const lbl = document.getElementById('motionSel');
  if (lbl && activeItem) lbl.textContent = activeItem.label;
}

function syncTheaterStageMedia() {
  const c = document.getElementById('motionCanvas');
  const v = document.getElementById('theaterOfficialVideo');
  const wrap = document.getElementById('motionStageWrap');
  const isOfficial = MOTION.mode === 'kazeplay';
  if (c) c.style.display = isOfficial ? 'none' : 'block';
  if (v) {
    v.style.display = isOfficial ? 'block' : 'none';
    if (isOfficial) {
      const film = KAZEPLAY_SHOWCASE_PRESETS.find((x) => x.id === MOTION.preset) || KAZEPLAY_SHOWCASE_PRESETS[0];
      if (wrap) wrap.style.maxWidth = film.aspect === '9:16' ? '320px' : '580px';
      if (v.dataset.srcId !== film.id) {
        v.dataset.srcId = film.id;
        v.src = film.mp4;
        v.load();
      }
      v.muted = !MOTION.sound;
      if (MOTION.playing) v.play().catch(() => {}); else v.pause();
    } else {
      v.pause();
      if (wrap) wrap.style.maxWidth = MOTION.aspect === '9:16' ? '320px' : '600px';
    }
  }
  updateMotionLockUI();
}

function motionLoop(now) {
  const c = document.getElementById('motionCanvas'); if (!c) return;
  if (MOTION.mode === 'client' && !document.hidden) {
    const t = MOTION.playing ? (now - MOTION.t0) / 1000 : MOTION.frozen || 0;
    if (MOTION.playing) MOTION.frozen = t;
    const ctx = c.getContext('2d');
    drawMotion(ctx, c.width, c.height, t, MOTION.preset);
    if (!isMotionExportClean() && !_AUTHORIZED_RECORD_ACTIVE) {
      drawMotionAntiRipMesh(ctx, c.width, c.height);
    }
  }
  MOTION.raf = requestAnimationFrame(motionLoop);
}

function setMotionAspect(aspect, btn) {
  MOTION.aspect = aspect;
  const c = document.getElementById('motionCanvas');
  if (c) {
    if (aspect === '9:16') { c.width = 1080; c.height = 1920; }
    else { c.width = 1920; c.height = 1080; }
  }
  MOTION.t0 = performance.now(); MOTION.playing = true; MOTION.lastBeatCue = -1;
  if (window.KazeMotionEngine) window.KazeMotionEngine.AudioStudio.resetPattern();
  document.querySelectorAll('#motionAspectTabs .r-pill').forEach((b) => b.classList.toggle('active', b === btn));
  syncTheaterStageMedia();
}

function setMotionPreset(p, btn) {
  MOTION.preset = p; MOTION.t0 = performance.now(); MOTION.playing = true; MOTION.lastBeatCue = -1;
  if (window.KazeMotionEngine) window.KazeMotionEngine.AudioStudio.resetPattern();
  document.querySelectorAll('#motionPresets .r-pill').forEach((b) => b.classList.toggle('active', b === btn));
  const lbl = document.getElementById('motionSel'); if (lbl) lbl.textContent = btn ? btn.textContent : p;
  syncTheaterStageMedia();
}

function setMotionMode(mode, btn) {
  MOTION.mode = mode === 'kazeplay' ? 'kazeplay' : 'client';
  MOTION.t0 = performance.now(); MOTION.playing = true; MOTION.lastBeatCue = -1;
  if (window.KazeMotionEngine) window.KazeMotionEngine.AudioStudio.resetPattern();
  document.querySelectorAll('#motionModeTabs .r-pill').forEach((b) => b.classList.toggle('active', btn ? b === btn : b.dataset.mode === MOTION.mode));
  renderMotionPresetButtons();
  syncTheaterStageMedia();
}

function restartMotion() {
  MOTION.t0 = performance.now(); MOTION.frozen = 0; MOTION.playing = true; MOTION.lastBeatCue = -1;
  if (window.KazeMotionEngine) window.KazeMotionEngine.AudioStudio.resetPattern();
  const v = document.getElementById('theaterOfficialVideo');
  if (v && MOTION.mode === 'kazeplay') { v.currentTime = 0; v.play().catch(() => {}); }
}

function toggleMotionSound(btn) {
  MOTION.sound = !MOTION.sound;
  if (window.KazeMotionEngine && window.KazeMotionEngine.AudioStudio) {
    window.KazeMotionEngine.AudioStudio.setEnabled(MOTION.sound);
  }
  const v = document.getElementById('theaterOfficialVideo');
  if (v) v.muted = !MOTION.sound;
  if (btn) btn.textContent = MOTION.sound ? 'Suara Studio: ON' : 'Suara Studio: OFF';
}

function toggleMotion() {
  MOTION.playing = !MOTION.playing;
  if (MOTION.playing) MOTION.t0 = performance.now() - (MOTION.frozen || 0) * 1000;
  const v = document.getElementById('theaterOfficialVideo');
  if (v && MOTION.mode === 'kazeplay') {
    if (MOTION.playing) v.play().catch(() => {}); else v.pause();
  }
}

function accMotionPreset() {
  localStorage.setItem('kp_motion_preset', MOTION.preset);
  const m = document.getElementById('motionAccMsg');
  if (m) m.textContent = `Film "${MOTION.preset}" (${MOTION.aspect} 1080p HD) dipilih untuk kampanye kamu.`;
}

async function recordMotion() {
  const c = document.getElementById('motionCanvas');
  const m = document.getElementById('motionAccMsg');
  if (!c || !NATIVE_CAPTURE_STREAM || !window.MediaRecorder) { alert('Browser tidak mendukung perekaman video.'); return; }

  // Cryptographic HMAC-SHA256 Server Authorization Gate (ZERO free clean HD downloads!)
  let authorized = false;
  if (_APPROVED_AD_ORDER_ID) {
    try {
      const rOrd = await fetch(`/api/checkout?order_id=${encodeURIComponent(_APPROVED_AD_ORDER_ID)}`);
      const dOrd = await rOrd.json().catch(() => ({}));
      if (rOrd.ok && dOrd && (dOrd.status === 'PAID' || dOrd.status === 'DELIVERED')) authorized = true;
    } catch (_) {}
  }
  if (!authorized) {
    if (m) { m.style.color = '#d4b886'; m.textContent = 'Memverifikasi lisensi kriptografi HMAC-SHA256...'; }
    try {
      const tokens = getStoredLicenseTokens();
      for (const checkSku of ['PACK_SULTAN_ALL_ACCESS', 'AD_PRO_SOCIAL', 'AD_SULTAN_7D', 'AD_BASIC_TG']) {
        const r = await fetch('/api/license', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'authorize-export', sku: checkSku, tokens }),
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d && d.authorized) {
          authorized = true;
          _VERIFIED_MOTION_LICENSE = true;
          updateMotionLockUI();
          break;
        }
      }
    } catch (_) {}
  }

  if (!authorized) {
    if (m) {
      m.style.color = '#b91c1c';
      m.textContent = '🔒 Unduh Video HD Tanpa Watermark hanya untuk pengiklan terbayar atau pemilik KazePlay Pro Pass. Selesaikan brief & pembayaran iklan di bawah — video MP4 bersih 9:16 otomatis dirender & tayang di 8 kanal!';
    }
    document.getElementById('studio-kampanye')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  _AUTHORIZED_RECORD_ACTIVE = true;
  applyMotionCanvasLock(c, false);
  const chunks = [];
  const videoStream = NATIVE_CAPTURE_STREAM.call(c, 30);
  const tracks = [...videoStream.getVideoTracks()];
  if (MOTION.sound && window.KazeMotionEngine && window.KazeMotionEngine.AudioStudio) {
    const aStream = window.KazeMotionEngine.AudioStudio.getAudioStream();
    if (aStream) aStream.getAudioTracks().forEach((tr) => tracks.push(tr));
  }
  const combined = new MediaStream(tracks);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ? 'video/webm;codecs=vp8,opus' : 'video/webm');
  const rec = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 10000000 });
  const durMs = MOTION.preset === 'keynote_commerce' ? 16000 : ((MOTION.preset === 'newyear_before_after' || MOTION.preset === 'agency_cuan_b2b') ? 15000 : 14000);
  if (m) { m.style.color = 'var(--emerald)'; m.textContent = `Merekam 1080p Full HD Bersih (${c.width}×${c.height}${MOTION.sound ? ' + Studio Audio' : ''}, ${Math.round(durMs / 1000)} dtk)...`; }
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    _AUTHORIZED_RECORD_ACTIVE = false;
    updateMotionLockUI();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
    const brandSlug = (MOTION.mode === 'client' ? (document.getElementById('adName')?.value || 'brand') : 'kazeplay').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 20);
    a.download = `${brandSlug}_${MOTION.preset}_${c.width}x${c.height}_HD_Licensed.webm`;
    a.click();
    if (m) { m.style.color = 'var(--emerald)'; m.textContent = `✓ Video Full HD Terlisensi ${c.width}×${c.height} (.webm) berhasil diunduh!`; }
  };
  MOTION.t0 = performance.now(); MOTION.playing = true; MOTION.lastBeatCue = -1;
  if (window.KazeMotionEngine) window.KazeMotionEngine.AudioStudio.resetPattern();
  rec.start();
  setTimeout(() => rec.stop(), durMs);
}

function resetIklanVisitorMode() {
  _VERIFIED_MOTION_LICENSE = false;
  _APPROVED_AD_ORDER_ID = '';
  localStorage.removeItem('kp_license_tokens');
  localStorage.removeItem('kp_sultan_order_id');
  updateMotionLockUI();
}

function initIklanScrollReveal() {
  const els = document.querySelectorAll('.ad-kpi-band, .sec-block, .safety-seal, .faq-ledger');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-visible')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
  }, { threshold: 0.06 });
  els.forEach((el) => { el.classList.add('kp-reveal'); io.observe(el); });
}

function fmtHeroSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `00:${String(s).padStart(2, '0')}`;
}

function updateHeroDockUI() {
  const film = KAZEPLAY_SHOWCASE_PRESETS[HERO_CINEMA.idx] || KAZEPLAY_SHOWCASE_PRESETS[0];
  const idxEl = document.getElementById('heroFilmIdx');
  const ttlEl = document.getElementById('heroFilmTitle');
  const playBtn = document.getElementById('heroPlayBtn');
  const soundBtn = document.getElementById('heroSoundBtn');
  if (idxEl) idxEl.textContent = `${String(HERO_CINEMA.idx + 1).padStart(2, '0')} / 07`;
  if (ttlEl) ttlEl.textContent = film.short || film.label;
  if (playBtn) playBtn.textContent = HERO_CINEMA.playing ? 'PAUSE' : 'PLAY';
  if (soundBtn) soundBtn.textContent = HERO_CINEMA.muted ? 'SUARA: OFF' : 'SUARA: ON';
  document.querySelectorAll('#heroFilmTabs .cinema-film-btn').forEach((b, i) => {
    b.classList.toggle('active', i === HERO_CINEMA.idx);
  });
}

function selectHeroFilm(index, keepPlaying) {
  const n = KAZEPLAY_SHOWCASE_PRESETS.length;
  HERO_CINEMA.idx = ((Number(index) || 0) % n + n) % n;
  if (typeof keepPlaying === 'boolean') HERO_CINEMA.playing = keepPlaying;
  else HERO_CINEMA.playing = true;
  const film = KAZEPLAY_SHOWCASE_PRESETS[HERO_CINEMA.idx];
  const v = document.getElementById('heroMotionVideo');
  if (v && film) {
    v.src = film.mp4;
    v.muted = HERO_CINEMA.muted;
    v.load();
    if (HERO_CINEMA.playing) v.play().catch(() => {});
  }
  updateHeroDockUI();
}

function toggleHeroFilm() {
  const v = document.getElementById('heroMotionVideo');
  HERO_CINEMA.playing = !HERO_CINEMA.playing;
  if (v) {
    if (HERO_CINEMA.playing) v.play().catch(() => {}); else v.pause();
  }
  updateHeroDockUI();
}

function toggleHeroSound() {
  const v = document.getElementById('heroMotionVideo');
  HERO_CINEMA.muted = !HERO_CINEMA.muted;
  if (v) {
    v.muted = HERO_CINEMA.muted;
    if (!HERO_CINEMA.muted && v.paused) { HERO_CINEMA.playing = true; v.play().catch(() => {}); }
  }
  updateHeroDockUI();
}

function nextHeroFilm() {
  selectHeroFilm(HERO_CINEMA.idx + 1, true);
}

function scrubHeroFilm(ev) {
  const track = document.getElementById('heroScrubTrack');
  const v = document.getElementById('heroMotionVideo');
  if (!track || !v || !ev) return;
  const r = track.getBoundingClientRect();
  const pct = Math.max(0, Math.min(0.99, (ev.clientX - r.left) / Math.max(1, r.width)));
  const dur = (v.duration && isFinite(v.duration)) ? v.duration : (KAZEPLAY_SHOWCASE_PRESETS[HERO_CINEMA.idx]?.dur || 14);
  try { v.currentTime = pct * dur; } catch (_) {}
}

function openHeroFilmInTheater() {
  const film = KAZEPLAY_SHOWCASE_PRESETS[HERO_CINEMA.idx] || KAZEPLAY_SHOWCASE_PRESETS[0];
  setMotionMode('kazeplay');
  const btn = Array.from(document.querySelectorAll('#motionPresets .r-pill')).find((b) => (b.getAttribute('onclick') || '').includes(film.id));
  setMotionPreset(film.id, btn || null);
  document.getElementById('motion-player')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initHeroCinemaStage() {
  const v = document.getElementById('heroMotionVideo');
  if (!v) return;
  const syncProgress = () => {
    const film = KAZEPLAY_SHOWCASE_PRESETS[HERO_CINEMA.idx] || KAZEPLAY_SHOWCASE_PRESETS[0];
    const dur = (v.duration && isFinite(v.duration)) ? v.duration : (film.dur || 14);
    const cur = v.currentTime || 0;
    const fill = document.getElementById('heroScrubFill');
    if (fill) fill.style.width = `${Math.min(100, (cur / Math.max(0.1, dur)) * 100).toFixed(2)}%`;
    const tm = document.getElementById('heroFilmTime');
    if (tm) tm.textContent = `${fmtHeroSec(cur)} // ${fmtHeroSec(dur)}`;
  };
  v.addEventListener('timeupdate', syncProgress);
  v.addEventListener('loadedmetadata', syncProgress);
  v.addEventListener('ended', () => {
    if (HERO_CINEMA.playing) selectHeroFilm(HERO_CINEMA.idx + 1, true);
  });
  updateHeroDockUI();
  v.muted = true;
  v.play().catch(() => {});
}

window.addEventListener('DOMContentLoaded', () => {
  initAdsPage();
  renderMotionPresetButtons();
  updateMotionLockUI();
  installMotionAntiTamperObserver();
  verifyMotionLicenseOnBoot();
  initIklanScrollReveal();
  initHeroCinemaStage();
  syncTheaterStageMedia();
  if (document.getElementById('motionCanvas')) MOTION.raf = requestAnimationFrame(motionLoop);
});
