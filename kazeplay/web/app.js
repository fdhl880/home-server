// KAZEPLAY — 37 Unique Museum Catalog Systems, Essential Studio Editor,
// Cryptographic HKDF/HMAC-SHA256 Licensing, Anti-Copy Shield & Verified QRIS Cashier.
let BOOTSTRAP = null;
let LIVE_TRENDS = [];
let ACTIVE_CAT = 'ALL';
let CURRENT_STUDIO_SKU = null;
let CURRENT_STUDIO_RATIO = 'feed';
let CURRENT_STUDIO_ACCENT = '#D4AF37';
let CURRENT_STUDIO_ACCENT_TOUCHED = false;
let CURRENT_STUDIO_LOGO = '';
let CURRENT_STUDIO_LOGO_ASPECT = 1;
let CURRENT_STUDIO_PRODUCT_PHOTO = '';
let CURRENT_STUDIO_CUSTOM_ARTWORK = '';
let CURRENT_STUDIO_CUSTOM_LIGHT = null;
let CURRENT_STUDIO_LAYOUT_MODE = 'auto';
const BRAND_PROFILE_KEY = 'kp_brand_profile_v1';
const ASSET_VER = '20261229i';

// Cryptographic License Vault (ONLY server-signed KAZE1.<payload>.<hmac_sha256> tokens are trusted!)
localStorage.removeItem('kp_unlocked_skus'); // Purge legacy non-cryptographic cache
let LICENSE_TOKENS = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem('kp_license_tokens') || '[]');
    return Array.isArray(raw) ? raw.filter((t) => typeof t === 'string' && t.startsWith('KAZE1.')) : [];
  } catch (_) { return []; }
})();
let VERIFIED_SKUS = new Set(['PACK_FREE_STARTER']);
let VERIFIED_PRO_PASS_EXP_MS = 0;
const PRO_PASS_DAYS = 30;
const PRO_PASS_MS = PRO_PASS_DAYS * 86400 * 1000;

Object.defineProperty(window, 'getLicenseTokens', {
  value: () => [...LICENSE_TOKENS],
  writable: false,
  configurable: false,
});

function saveLicenseTokens() {
  localStorage.setItem('kp_license_tokens', JSON.stringify([...new Set(LICENSE_TOKENS)].slice(0, 50)));
}

function addVerifiedToken(token, unlockedSku, isProPass, orderId, expiresAtIsoOrMs) {
  if (typeof token === 'string' && token.startsWith('KAZE1.')) {
    if (!LICENSE_TOKENS.includes(token)) LICENSE_TOKENS.push(token);
    saveLicenseTokens();
  }
  if (isProPass || unlockedSku === 'PACK_SULTAN_ALL_ACCESS') {
    let expMs = 0;
    if (typeof expiresAtIsoOrMs === 'number' && expiresAtIsoOrMs > 0) {
      expMs = expiresAtIsoOrMs > 1e12 ? expiresAtIsoOrMs : expiresAtIsoOrMs * 1000;
    } else if (typeof expiresAtIsoOrMs === 'string' && expiresAtIsoOrMs) {
      const p = Date.parse(expiresAtIsoOrMs);
      if (!Number.isNaN(p)) expMs = p;
    }
    VERIFIED_PRO_PASS_EXP_MS = expMs || (Date.now() + PRO_PASS_MS);
    VERIFIED_SKUS.add('PACK_SULTAN_ALL_ACCESS');
    if (orderId) localStorage.setItem('kp_sultan_order_id', orderId);
    updateSultanNavUI();
  } else if (unlockedSku) {
    VERIFIED_SKUS.add(unlockedSku);
  }
  refreshAllProPreviews();
}

function hasActiveProPass() {
  if (!VERIFIED_SKUS.has('PACK_SULTAN_ALL_ACCESS')) return false;
  if (VERIFIED_PRO_PASS_EXP_MS > 0 && Date.now() > VERIFIED_PRO_PASS_EXP_MS) {
    VERIFIED_SKUS.delete('PACK_SULTAN_ALL_ACCESS');
    VERIFIED_PRO_PASS_EXP_MS = 0;
    return false;
  }
  return true;
}

function getProPassDaysLeft() {
  if (!hasActiveProPass()) return 0;
  if (!VERIFIED_PRO_PASS_EXP_MS) return PRO_PASS_DAYS;
  return Math.max(1, Math.ceil((VERIFIED_PRO_PASS_EXP_MS - Date.now()) / 86400000));
}

function isSkuUnlocked(sku, priceIdr) {
  if (Number(priceIdr) === 0 || sku === 'PACK_FREE_STARTER') return true;
  if (hasActiveProPass()) return true;
  return VERIFIED_SKUS.has(sku) && sku !== 'PACK_SULTAN_ALL_ACCESS';
}

async function verifyStoredLicensesOnBoot() {
  if (!LICENSE_TOKENS.length) {
    if (localStorage.getItem('kp_sultan_order_id')) { await verifySultanPass(true); }
    return;
  }
  try {
    const r = await fetch('/api/license', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', tokens: LICENSE_TOKENS }),
    });
    if (!r.ok) return;
    const d = await r.json();
    if (d && d.ok) {
      LICENSE_TOKENS = Array.isArray(d.valid_tokens) ? d.valid_tokens : [];
      saveLicenseTokens();
      VERIFIED_SKUS = new Set(['PACK_FREE_STARTER', ...(d.unlocked_skus || [])]);
      VERIFIED_PRO_PASS_EXP_MS = d.pro_pass && d.pro_pass.expires_at_ms ? Number(d.pro_pass.expires_at_ms) : 0;
      if (d.pro_pass && d.pro_pass.order_id) localStorage.setItem('kp_sultan_order_id', d.pro_pass.order_id);
      updateSultanNavUI();
      if (BOOTSTRAP) renderProducts();
      refreshAllProPreviews();
    }
  } catch (_) {}
}

// Global Anti-Copy, Anti-Drag, Anti-Right-Click & Anti-Inspect Shield
let _shieldToastTimer = null;
function showShieldNotice(msg) {
  let el = document.getElementById('kazeShieldToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'kazeShieldToast';
    el.className = 'kaze-shield-toast';
    document.body.appendChild(el);
  }
  el.textContent = msg || 'KARYA DILINDUNGI HAK CIPTA · KAZEPLAY';
  el.classList.add('show');
  clearTimeout(_shieldToastTimer);
  _shieldToastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function initAntiCopyShield() {
  const isEditable = (target) => Boolean(target && (target.closest('input, textarea, select, [data-allow-select="true"]')));
  document.addEventListener('contextmenu', (e) => {
    if (!isEditable(e.target)) {
      e.preventDefault();
      showShieldNotice('KLIK KANAN DINONAKTIFKAN · KARYA DILINDUNGI KAZEPLAY');
    }
  });
  document.addEventListener('dragstart', (e) => { e.preventDefault(); });
  document.addEventListener('copy', (e) => {
    if (!isEditable(document.activeElement)) {
      e.preventDefault();
      showShieldNotice('SALIN KONTEN DINONAKTIFKAN · GUNAKAN EXPORT HD RESMI');
    }
  });
  document.addEventListener('cut', (e) => {
    if (!isEditable(document.activeElement)) e.preventDefault();
  });
  document.addEventListener('keydown', (e) => {
    const k = String(e.key || '').toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (k === 'f12' || (ctrl && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k)) || (ctrl && ['u', 's', 'p'].includes(k))) {
      e.preventDefault();
      showShieldNotice('AKSES INSPEKSI & SIMPAN HALAMAN DILINDUNGI · KAZEPLAY');
      return;
    }
    if (k === 'printscreen') {
      const targets = document.querySelectorAll('.canvas-stage-box, .pro-pane canvas, #cvLivePreview, #invLiveFrame, #qmLiveFrame');
      targets.forEach((el) => el.classList.add('capture-blur'));
      setTimeout(() => targets.forEach((el) => el.classList.remove('capture-blur')), 1400);
      showShieldNotice('PRATINJAU DILINDUNGI WATERMARK KRIPTOGRAFI · KAZEPLAY');
    }
  });
}
const URL_REF = new URLSearchParams(window.location.search).get('ref');
if (URL_REF) localStorage.setItem('kp_referrer', URL_REF.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 32));
function getActiveRef() { return localStorage.getItem('kp_referrer') || ''; }
function copyResellerLink(btn) {
  const code = (document.getElementById('refCodeInput')?.value || 'kaze').trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 24) || 'kaze';
  copyText(`${window.location.origin}/?ref=${encodeURIComponent(code)}`, btn);
}

let CHECKOUT_CTX = { type: 'product', sku: null, pkg: null, basePrice: 0, itemName: '', adPayload: null };
let SELECTED_PM = 'QRIS';
let SELECTED_AD_PKG = 'AD_PRO_SOCIAL';
let AD_PREVIEW_MODE = 'tg';
let UPLOADED_BANNER_URL = '';
let UPLOADED_BANNER_LOCAL = '';
let ACTIVE_POLL_TIMER = null;
let COUNTDOWN_TIMER = null;

const ACCENT_SWATCHES = ['#D4AF37', '#2563EB', '#059669', '#DC2626', '#E11D48', '#7C3AED', '#F97316', '#0F766E', '#A3E635', '#0F172A'];

const PAYMENT_GROUPS = [
  {
    title: '⚡ QRIS Instan (Auto-Mutasi 0% Fee — Semua E-Wallet & Bank)',
    items: [{ code: 'QRIS', name: 'QRIS Dinamis', sub: 'Scan DANA/GoPay/OVO/ShopeePay/m-Banking' }],
  },
  {
    title: '📱 E-Wallet Indonesia',
    items: [
      { code: 'DANA', name: 'DANA', sub: 'Instant Auto-Match' },
      { code: 'GOPAY', name: 'GoPay', sub: 'Instant Auto-Match' },
      { code: 'OVO', name: 'OVO', sub: 'Instant Auto-Match' },
      { code: 'SHOPEEPAY', name: 'ShopeePay', sub: 'Instant Auto-Match' },
    ],
  },
  {
    title: '🏦 Virtual Account & Transfer Bank',
    items: [
      { code: 'BANK_TRANSFER_BNI', name: 'Transfer BNI', sub: 'BI-FAST dari semua Bank' },
      { code: 'BCAVA', name: 'BCA VA', sub: 'Virtual Account BCA' },
      { code: 'BNIVA', name: 'BNI VA', sub: 'Virtual Account BNI' },
      { code: 'BRIVA', name: 'BRI VA', sub: 'Virtual Account BRI' },
      { code: 'MANDIRIVA', name: 'Mandiri VA', sub: 'Virtual Account Mandiri' },
      { code: 'BSIVA', name: 'BSI VA', sub: 'Bank Syariah Indonesia' },
    ],
  },
  {
    title: '🏪 Gerai Minimarket',
    items: [
      { code: 'ALFAMART', name: 'Alfamart', sub: 'Bayar tunai di kasir' },
      { code: 'INDOMARET', name: 'Indomaret', sub: 'Bayar tunai di kasir' },
    ],
  },
];

function rp(val) { return 'Rp ' + Number(val || 0).toLocaleString('id-ID'); }
function esc(s) { return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function copyText(text, btn) {
  navigator.clipboard.writeText(String(text || '')).then(() => {
    if (btn) { const prev = btn.textContent; btn.textContent = 'Tersalin ✓'; setTimeout(() => (btn.textContent = prev), 1500); }
  });
}

function switchTab(tab, skipScroll) {
  document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.mobile-dock .md-item[data-mdtab]').forEach((b) => b.classList.toggle('active', b.dataset.mdtab === tab));
  document.querySelectorAll('.section').forEach((s) => s.classList.toggle('active', s.id === 'tab-' + tab));
  if (!skipScroll) {
    const target = tab === 'layanan' ? document.getElementById('tab-layanan') : null;
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function setGalleryViewMode(mode) {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  const isExh = mode === 'exhibition';
  grid.classList.toggle('exhibition-mode', isExh);
  document.getElementById('galModeGrid')?.classList.toggle('active', !isExh);
  document.getElementById('galModeExh')?.classList.toggle('active', isExh);
}

function resetToVisitorMode() {
  LICENSE_TOKENS = [];
  VERIFIED_SKUS = new Set(['PACK_FREE_STARTER']);
  VERIFIED_PRO_PASS_EXP_MS = 0;
  localStorage.removeItem('kp_license_tokens');
  localStorage.removeItem('kp_sultan_order_id');
  localStorage.removeItem('kp_pro_pass_expires_at');
  updateSultanNavUI();
  renderProducts();
  refreshAllProPreviews();
  closeSultanPassModal();
  showShieldNotice('MODE PENGUNJUNG AKTIF · SEMUA JARING WATERMARK TERLIHAT');
}

function initScrollChoreography() {
  const els = document.querySelectorAll('.kp-reveal, .pricing-ledger, .trends-section, .manifesto-band, .faq-ledger');
  if (!('IntersectionObserver' in window)) {
    els.forEach((e) => e.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    });
  }, { threshold: 0.08 });
  els.forEach((el) => {
    el.classList.add('kp-reveal');
    io.observe(el);
  });
}

// Anti-Tamper DOM Observer for Catalog & Trend Watermarks (re-enforces shields if stripped in DevTools!)
function initCatalogWatermarkObserver() {
  if (typeof MutationObserver === 'undefined') return;
  const enforce = () => {
    if (hasActiveProPass()) return;
    document.querySelectorAll('.p-art-wrap').forEach((wrap) => {
      const sh = wrap.querySelector('.p-art-shield');
      if (!sh) {
        const d = document.createElement('div'); d.className = 'p-art-shield'; d.setAttribute('aria-hidden', 'true');
        wrap.appendChild(d);
      } else if (sh.style.display === 'none' || sh.style.opacity === '0' || sh.style.visibility === 'hidden') {
        sh.removeAttribute('style');
      }
    });
  };
  new MutationObserver(enforce).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
}
function scrollToCatalog() {
  switchTab('katalog');
  document.getElementById('tab-katalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
document.querySelectorAll('.nav-tab[data-tab]').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
document.querySelectorAll('#filterPills .f-pill').forEach((b) => {
  b.addEventListener('click', () => {
    ACTIVE_CAT = b.dataset.cat;
    document.querySelectorAll('#filterPills .f-pill').forEach((x) => x.classList.toggle('active', x === b));
    renderProducts();
  });
});
function copyEventCode() { copyText(BOOTSTRAP?.active_event?.promo_code || 'NEWYEAR27', document.getElementById('promoCopyBtn')); }

async function loadBootstrap() {
  try {
    const r = await fetch('/api/bootstrap');
    if (r.ok) {
      const live = await r.json();
      // Merge artwork paths from static catalog if backend omitted artwork field
      try {
        const sr = await fetch('/static_catalog.json');
        if (sr.ok) {
          const stc = await sr.json();
          const artMap = {};
          (stc.products || []).forEach((p) => { artMap[p.sku] = p; });
          live.products = (live.products && live.products.length >= 15 ? live.products : stc.products).map((p) => {
            const st = artMap[p.sku] || {};
            const useCleanTitle = p.sku === 'PACK_FREE_STARTER' || p.sku === 'PACK_SULTAN_ALL_ACCESS';
            return {
              ...st,
              ...p,
              name: useCleanTitle && st.name ? st.name : String(p.name || st.name || '').replace(/🎁\s*/g, ''),
              description: useCleanTitle && st.description ? st.description : String(p.description || st.description || '').replace(/KazePlay/gi, 'KAZEPLAY'),
              artwork: st.artwork || p.artwork || '/assets/templates/tpl_newyear_2027.webp',
              light: typeof st.light === 'boolean' ? st.light : Boolean(p.light),
            };
          });
          live.indonesia_events = live.indonesia_events || stc.indonesia_events;
          live.ad_showcase_samples = (live.ad_showcase_samples && live.ad_showcase_samples.length)
            ? live.ad_showcase_samples
            : (stc.ad_showcase_samples || stc.ad_showcase || []);
        }
      } catch (_) {}
      BOOTSTRAP = live;
      renderAll();
      return;
    }
  } catch (_) {}
  const r2 = await fetch('/static_catalog.json');
  if (r2.ok) { BOOTSTRAP = await r2.json(); renderAll(); }
}

function renderAll() {
  if (!BOOTSTRAP) return;
  const ev = BOOTSTRAP.active_event || {};
  const ed = BOOTSTRAP.design_edition || {};
  const edTag = ed.month_name ? ` · Koleksi ${esc(ed.month_name)}` : '';
  const pb = document.getElementById('promoBarText');
  if (pb) pb.innerHTML = `Edisi Terdekat: <strong>${esc(ev.name || 'Tahun Baru 2027')} (${esc(ev.countdown_label || 'LIVE')})</strong> — Diskon <strong>${ev.discount_pct || 15}%</strong> semua koleksi satuan${edTag}`;
  const pc = document.getElementById('promoCopyBtn');
  if (pc) pc.textContent = `${ev.promo_code || 'NEWYEAR27'} · SALIN`;

  // 17-Event Indonesian Calendar Rail
  const rail = document.getElementById('eventCalendarRail');
  if (rail) {
    rail.innerHTML = (BOOTSTRAP.indonesia_events || []).map((e) => `
      <button type="button" class="ev-chip" onclick="openStudioEditor('${esc(e.sku)}')">
        <span class="ev-dt">${esc(e.date)}</span><span>${esc(e.name)}</span>
      </button>
    `).join('');
  }

  // Live Paid Web Sponsors
  const sb = document.getElementById('sponsoredBanners');
  if (sb) {
    sb.innerHTML = (BOOTSTRAP.active_web_banners || []).map((b) => `
      <div class="sponsored-banner">
        <div style="display:flex;align-items:center;gap:12px;">
          ${b.banner_image_url ? `<img src="${esc(b.banner_image_url)}" style="width:62px;height:62px;object-fit:cover;" alt="" />` : ''}
          <div><div class="mono" style="font-size:10px;font-weight:700;color:var(--bronze);letter-spacing:.1em;">SPONSORED PARTNER</div><div style="font-weight:700;font-size:14.5px;">${esc(b.title)}</div><div style="font-size:12.5px;color:var(--ink-2);">${esc(b.body)}</div></div>
        </div>
        ${b.tracked_url ? `<a class="btn btn-primary" style="padding:8px 14px;font-size:12px;" href="${esc(b.tracked_url)}" target="_blank" rel="noopener">Kunjungi ↗</a>` : ''}
      </div>`).join('');
  }

  // Dynamic Luxury LED Running Ticker Banner Sync (Active Event + Live Sponsors + Catalog Stats)
  renderLedTicker(ev, BOOTSTRAP.active_web_banners || [], (BOOTSTRAP.products || []).length || 42);

  renderProducts();
  renderAdPackages();
  renderAdShowcase();
  updateAdPreview();
}

function renderLedTicker(ev, sponsors, totalProducts) {
  const track = document.getElementById('kazeLedTrack');
  if (!track) return;
  const items = [];
  (sponsors || []).slice(0, 3).forEach((b) => {
    const href = b.tracked_url ? esc(b.tracked_url) : '/iklan';
    items.push(`<a class="led-item" href="${href}" target="_blank" rel="noopener"><span class="led-tag gold">★ SPONSORED</span><span>${esc(b.title)} — ${esc(String(b.body || '').slice(0, 68))} ↗</span></a>`);
  });
  const evName = esc(ev.name || 'Tahun Baru 2027');
  const evCd = ev.countdown_label ? ` (${esc(ev.countdown_label)})` : '';
  const evCode = esc(ev.promo_code || 'NEWYEAR27');
  const evDisc = Number(ev.discount_pct || 15);
  items.push(`<button type="button" class="led-item" onclick="copyEventCode(); scrollToCatalog();"><span class="led-tag gold">EVENT ${evCode}</span><span>${evName}${evCd} · Diskon Otomatis ${evDisc}% Semua Kit</span></button>`);
  items.push(`<button type="button" class="led-item" onclick="scrollToCatalog()"><span class="led-tag">${totalProducts}+ KOLEKSI</span><span>Karya Seni Museum &amp; 21 Event Indonesia · 100% Editable Canva .PPTX &amp; .SVG</span></button>`);
  items.push(`<button type="button" class="led-item" onclick="openStudioEditor('PACK_FREE_STARTER')"><span class="led-tag hot">ULTRA HD</span><span>Export 1440×1440 · 1080×1920 · 1440×1920 2K Print · 1920×1080 Full HD</span></button>`);
  items.push(`<button type="button" class="led-item" onclick="openSultanPassModal()"><span class="led-tag gold">PRO PASS</span><span>Rp 49.000 / 30 Hari · Bebas Watermark Semua Kit, 4 Website &amp; 9 Otomatisasi Pro</span></button>`);
  items.push(`<button type="button" class="led-item" onclick="switchTab('layanan')"><span class="led-tag">9 PRO TOOLS</span><span>Sertifikat Custom Blanko · Undangan /u · QR Menu /m · Carousel Canva 7-Slide</span></button>`);
  items.push(`<a href="/iklan" class="led-item"><span class="led-tag hot">8 KANAL LIVE</span><span>Pasang Iklan Motion Graphics 9:16 · TG · IG · TikTok · FB · LinkedIn · X · DC · Bsky ↗</span></a>`);
  const seqHtml = items.join('<span class="led-sep" aria-hidden="true">◆</span>') + '<span class="led-sep" aria-hidden="true">◆</span>';
  const seqMirror = seqHtml.replace(/<(button|a)\b/g, '<$1 tabindex="-1"');
  track.innerHTML = `<div class="led-seq">${seqHtml}</div><div class="led-seq" aria-hidden="true">${seqMirror}</div>`;
}

function renderProducts() {
  const q = (document.getElementById('catalogSearch')?.value || '').trim().toLowerCase();
  const prods = (BOOTSTRAP?.products || []).filter((p) => {
    if (p.category === 'PRO_SERVICE') return false;
    if (ACTIVE_CAT === 'BUNDLE_AND_FREE') {
      if (p.category !== 'BUNDLE_SULTAN' && p.category !== 'FREE_STARTER') return false;
    } else if (ACTIVE_CAT === 'CREATOR_COMMERCE') {
      if (p.category !== 'CREATOR_COMMERCE' && p.category !== 'GAMING_EVERGREEN') return false;
    } else if (ACTIVE_CAT !== 'ALL' && p.category !== ACTIVE_CAT) {
      return false;
    }
    if (q && !`${p.name} ${p.description} ${p.format_label} ${p.event_id}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const grid = document.getElementById('productGrid');
  if (!prods.length) { grid.innerHTML = '<div class="card-box">Tidak ada desain yang cocok dengan pencarianmu.</div>'; return; }

  const ARCH_LABELS = {
    worksheet: 'Worksheet A4',
    cv_ats: 'CV ATS HRD',
    budget_planner: 'Budget Planner',
    wedding_invite: 'Undangan Digital',
    menu_pricelist: 'Pricelist & Menu',
    esports_hud: 'Esports Broadcast',
    commerce_frame: 'Flagship Frame',
    thumbnail_creator: 'Thumbnail 16:9',
    proposal_deck: 'Slide PPT / Deck',
    sultan_bundle: 'Pro Pass 30 Hari',
    editorial_event: 'Editorial 35mm',
  };

  const DESIGN_MEANINGS = {
    PACK_SULTAN_ALL_ACCESS: 'Dial brankas emas konsentris & prisma zamrud — satu kunci master membuka seluruh 42+ karya KazePlay.',
    PACK_AGENCY_WHITELABEL: 'Monolit arsitektur isometrik 3 lapis Teenage Engineering × Linear — infrastruktur B2B agensi tanpa watermark.',
    PACK_FREE_STARTER: 'Tiga bentuk primordial Bauhaus di atas grid rasio emas — titik mula kebebasan berkarya.',
    PACK_NEWYEAR_2027: 'Meridian langit Art Deco & gerhana fajar emas — cakrawala 2027 terbit presisi dalam ruang berdaulat.',
    PACK_RAMADHAN_2027: 'Lengkungan Mihrab dua cahaya & bintang gantung — peralihan dari sunyi malam menuju fajar berkah.',
    PACK_LEBARAN_2027: 'Anyaman diagonal ketupat Nusantara merangkai lingkaran emas — simbol fitri dan silaturahmi.',
    PACK_IMLEK_2027: 'Gerbang Bulan (Yuedongmen) & simpul Shuangxi emas — kemakmuran abadi dan harmoni keluarga.',
    PACK_DEEPAVALI_DIWALI: 'Mandala Rangoli 16 kelopak & pelita Diya 24K — kemenangan cahaya dan kebijaksanaan Deepavali.',
    PACK_NYEPI_GALUNGAN: 'Cakra Surya Majapahit & anyaman Poleng Bali (Rwa Bhineda) — keheningan Nyepi & Tri Hita Karana.',
    PACK_WAISAK_VESAK: 'Stupa Borobudur, teratai Padma 8 kelopak & lampion langit — pencerahan dan kedamaian Waisak.',
    PACK_PASKAH_EASTER: 'Salib cahaya ruang negatif Tadao Ando & Merpati Damai satu garis Pablo Picasso — simbol kasih & pembaruan.',
    PACK_VALENTINE_2027: 'Dualitas kubisme Pablo Picasso — dua profil wajah menyatu dalam satu garis emas tak terputus.',
    PACK_MERDEKA_82: 'Pilar merah konstruktivis El Lissitzky, sayap bertingkat Garuda & monolit obsidian 82 — kedaulatan RI.',
    PACK_IDUL_ADHA_SANTRI: 'Bintang Rub el Hizb bersudut delapan & 6 ubin geometri suci Ikko Tanaka — simbol keikhlasan.',
    PACK_KARTINI_GURU_IBU: 'Tenun Batik Kawung bertemu garis tunggal Pablo Picasso & matahari terbit — Habis Gelap Terbitlah Terang.',
    PACK_WISUDA_GRAD: 'Lima anak tangga arsitektural menuju mahkota laurel emas — dedikasi ilmu dan kelulusan terhormat.',
    PACK_PENSI_PEMUDA: 'Busur resonansi akustik Musica Viva Müller-Brockmann × Kandinsky — denyut panggung festival pemuda.',
    PACK_HARBOLNAS_SALE: 'Tipografi kinetik Studio Dumbar & tiket arsip Swiss — urgensi promo mahal tanpa stiker pasaran.',
    PACK_NATAL_YEAREND: '72 pancaran rasio emas Swiss Op-Art & Bintang Polaris — cahaya penuntun akhir tahun.',
    PACK_UMKM_CAFE: 'Cahaya pagi & daftar harga tipis Kyoto — kejujuran rasa yang menghormati seduhan.',
    PACK_ESPORTS_TOURNEY: 'Sayap chevron taktis & reticle arena oktagonal — presisi dan rivalitas kejuaraan nasional.',
    PACK_STUDENT_PPT_CV: 'Grid modular asimetris Swiss Müller-Brockmann — kejernihan berpikir dan presentasi skripsi kelas dunia.',
    PACK_WEB_UMKM_CAFE: 'Etalase bersih beruang lega — membiarkan produk kuliner berbicara sendiri.',
    PACK_WEB_PORTFOLIO_EVENT: 'Galeri kurasi dua kolom — menampilkan rekam jejak karya setara studio profesional.',
    PACK_UNDANGAN_NIKAH: 'Vesica Piscis emas, siluet garis tunggal Pablo Picasso dua jiwa berhadapan & segel lilin — penyatuan abadi.',
    PACK_AQIQAH_KHITANAN: 'Lengkungan fajar & tunas zaitun garis tunggal — awal kehidupan yang bersih dan penuh doa keluarga.',
    PACK_ULANG_TAHUN_PARTY: 'Patung gantung kinetik Alexander Calder × Joan Miró — keseimbangan warna murni merayakan usia baru.',
    PACK_BEAUTY_SKINCARE: 'Kaca patung & batu travertine — ritual kecantikan yang murni, tenang, dan terukur.',
    PACK_BARBER_DISTRO: '14 busur konsentris dibelah bilah tajam Bureau Borsche — presisi seni cukur & distro.',
    PACK_PROPERTI_KOS: 'Arsitektur beton tropis senja — menghadirkan ketenangan ruang tinggal berkarakter.',
    PACK_OTOMOTIF_BENGKEL: 'Dial takometer RPM 240° industrial Swiss — simbol tenaga mesin, kalibrasi, dan bengkel modern.',
    PACK_BRAND_KIT_UMKM: 'Grid konstruksi Rasio Emas Fibonacci (φ 1.618) — fondasi identitas visual setara agensi dunia.',
    PACK_SHOPEE_TIKTOK_FRAME: 'Bingkai butik arsitektural — mengangkat produk harian ke kelas flagship store.',
    PACK_YOUTUBE_THUMBNAIL: 'Diafragma lensa sinema 9 bilah Saul Bass × Leica — daya tarik optik kelas kreator dunia.',
    PACK_MEDIA_KIT_INFLUENCER: 'Dossier data & potret panggung — memposisikan kreator setara mitra brand besar.',
    PACK_CV_ATS_PRO: 'Poros garis waktu karier vertikal & proporsi Swiss — keterbacaan ATS 100% berstandar eksekutif.',
    PACK_PROPOSAL_SPONSOR: 'Lengkungan kembar Pentagram & kurva parabola emas — kemitraan kokoh yang mudah disetujui sponsor.',
    PACK_WORKSHEET_ANAK: 'Kolase warna primer lembut Paul Klee — menumbuhkan rasa ingin tahu anak lewat visual bersih.',
    PACK_BUDGET_PLANNER: 'Buku kas Kakeibo kertas beras — kesadaran finansial yang tenang dan teratur.',
    PACK_BIMBEL_WEBINAR: 'Amfiteater Bauhaus, astrolabe emas & prisma fokus ilmu — ruang belajar yang mencerahkan.',
    PACK_WEB_ESPORTS_HUB: 'Portal turnamen gelap bergrid tajam — panggung digital profesional bagi komunitas.',
    PACK_WEB_LINK_BIO: 'Kartu identitas obsidian minimalis — menyatukan seluruh tautan bisnis dalam satu pintu.',
  };

  grid.innerHTML = prods.map((p, idx) => {
    const isWeb = p.category === 'WEBSITE_TEMPLATE';
    const def = window.KazeStudio.DEFAULTS[p.sku] || { archetype: 'editorial_event', badge: p.format_label.slice(0, 30), title: p.name.split('—')[0], sub: p.description };
    const archTag = isWeb ? 'WEB BUILDER' : (ARCH_LABELS[def.archetype] || 'EDITORIAL').toUpperCase();
    const discPct = p.original_price_idr > p.price_idr ? Math.round((1 - p.price_idr / p.original_price_idr) * 100) : 0;
    const isFree = Number(p.price_idr) === 0;
    const isProPassSku = p.sku === 'PACK_SULTAN_ALL_ACCESS';
    const isUnlocked = isSkuUnlocked(p.sku, p.price_idr);
    const bespokeCatalogImg = `/assets/catalog/${p.sku}.webp?v=${ASSET_VER}`;
    const cSpec = window.KazeCorporateSpecs && window.KazeCorporateSpecs.get(p.sku);
    const meaningTxt = (cSpec && cSpec.philosophy) || DESIGN_MEANINGS[p.sku] || p.description || '';
    const swatchHtml = (cSpec && cSpec.palette && cSpec.palette.length)
      ? `<div style="display:flex;align-items:center;gap:6px;margin:8px 0 6px;flex-wrap:wrap;" title="Palet Warna & Makna Bentuk (buka Studio untuk penjelasan lengkap)">
          ${cSpec.palette.slice(0, 5).map((sw) => `<span style="width:12px;height:12px;background:${esc(sw.hex)};border:1px solid rgba(20,20,19,.24);display:inline-block;" title="${esc(sw.name)} (${esc(sw.hex)} · CMYK ${esc(sw.cmyk)}) — ${esc(sw.psychology)}"></span>`).join('')}
          <span class="mono" style="font-size:9px;color:#78746c;letter-spacing:.06em;margin-left:4px;">${esc((cSpec.palette || []).slice(0, 3).map((s) => s.hex).join(' · '))}</span>
        </div>`
      : '';
    const idxNum = String(idx + 1).padStart(2, '0');

    const metaBadge = isProPassSku ? 'Pro Pass · 30 Hari' : (isFree ? 'Starter Gratis' : esc(archTag));
    const shapesInline = ((cSpec && cSpec.shapes) || []).slice(0, 3).map((sh, i) => `
      <div class="p-phi-sh">
        <span class="p-phi-sh-n">0${i + 1}</span>
        <div><b>${esc(sh.form)}</b><span>${esc(sh.meaning)}</span></div>
      </div>`).join('');
    const paletteInline = ((cSpec && cSpec.palette) || []).slice(0, 5).map((sw) => `
      <button type="button" class="p-pal-row" onclick="copyCardHex('${esc(sw.hex)}', this)" title="Klik salin ${esc(sw.hex)}">
        <span class="p-pal-chip" style="background:${esc(sw.hex)};"></span>
        <span class="p-pal-meta">
          <b><span>${esc(sw.name)}</span><code>${esc(sw.hex)}</code></b>
          <p>CMYK ${esc(sw.cmyk)} — ${esc(sw.psychology)}</p>
        </span>
      </button>`).join('');
    return `
      <article class="p-card ${p.is_event_hero ? 'hero-pick' : ''}">
        <div>
          <div class="p-plinth-stage">
            <div class="p-card-deck" onscroll="syncCardDeckDots(this)">
              <div class="p-deck-slide">
                <div class="p-art-wrap" data-motion-sku="${esc(p.sku)}" data-motion-title="${esc(p.name)}" data-motion-unlocked="${isUnlocked || isFree ? '1' : '0'}" onclick="openStudioEditor('${esc(p.sku)}')" oncontextmenu="return false;">
                  <img src="${esc(bespokeCatalogImg)}" onerror="this.onerror=null;this.src='${esc(p.artwork)}';" alt="${esc(p.name)}" loading="lazy" draggable="false" />
                  <div class="p-art-shield${isUnlocked || isFree ? ' unlocked-clean' : ''}" aria-hidden="true"></div>
                </div>
              </div>
              <div class="p-deck-slide p-phi-slide">
                <div class="p-phi-kicker">
                  <span>02 / FILOSOFI &amp; BENTUK</span>
                  <span>${esc((cSpec && cSpec.agencyRef) ? cSpec.agencyRef.replace(/^Sintesis Orisinal — /, '') : '12 LEGENDA')}</span>
                </div>
                <div class="p-phi-quote">“${esc(meaningTxt)}”</div>
                <div class="p-phi-shapes">${shapesInline}</div>
                <div class="p-phi-spec"><strong>Tipografi &amp; Kertas:</strong> ${esc((cSpec && cSpec.typography) || 'Inter + Instrument Serif')} · ${esc((cSpec && cSpec.paperRec) || 'Fine Cotton 300gsm')}</div>
              </div>
              <div class="p-deck-slide p-pal-slide">
                <div class="p-phi-kicker">
                  <span>03 / PALET WARNA &amp; PSIKOLOGI</span>
                  <span>KLIK SALIN HEX</span>
                </div>
                <div class="p-pal-list">${paletteInline}</div>
                <button type="button" class="p-pal-dl" onclick="KazeCorporateSpecs && KazeCorporateSpecs.downloadPng('${esc(p.sku)}', ${JSON.stringify(p.name)})">⬇ Unduh Lembar Filosofi (.PNG)</button>
              </div>
            </div>
          </div>
          <div class="p-slide-nav" aria-label="Geser Karya, Filosofi, dan Warna">
            <button type="button" class="p-slide-arrow" onclick="stepCardDeck(this, -1)" title="Geser Kiri">‹</button>
            <div class="p-slide-pills">
              <button type="button" class="p-slide-pill active" onclick="slideCardDeck(this, 0)">Karya</button>
              <button type="button" class="p-slide-pill" onclick="slideCardDeck(this, 1)">Filosofi</button>
              <button type="button" class="p-slide-pill" onclick="slideCardDeck(this, 2)">Warna</button>
            </div>
            <button type="button" class="p-slide-arrow" onclick="stepCardDeck(this, 1)" title="Geser Kanan">›</button>
          </div>
          <div class="p-body">
            <div class="p-meta-top">
              <span>${idxNum} — ${metaBadge}</span>
              <span class="${isUnlocked ? 'p-status-ok' : ''}">${isUnlocked ? (isFree ? 'Gratis' : 'Aktif') : (isFree ? 'Rp 0' : rp(p.price_idr))}</span>
            </div>
            <h3>${esc(p.name)}</h3>
            ${meaningTxt ? `<p class="p-meaning serif-italic">${esc(meaningTxt)}</p>` : ''}
            ${swatchHtml}
            <p class="p-desc">${esc(p.description)}</p>
          </div>
        </div>
        <div class="p-footer">
          <div class="p-actions">
            <button type="button" class="p-link-btn" onclick="openStudioEditor('${esc(p.sku)}')">Studio ↗</button>
            <button type="button" class="p-link-btn" style="color:var(--bronze);font-weight:700;" onclick="openStudioMotion('${esc(p.sku)}')" title="Putar &amp; Export Motion Graphic untuk karya ini">▶ Motion</button>
            <button type="button" class="p-link-btn accent" onclick="${isFree ? `openStudioEditor('${esc(p.sku)}')` : `openProductCheckout('${esc(p.sku)}')`}">${isFree ? 'Gratis →' : (isUnlocked ? 'Export →' : (isProPassSku ? '30 Hr →' : `${rp(p.price_idr)} →`))}</button>
          </div>
        </div>
      </article>
    `;
  }).join('');
  if (window.KazeAll42Motion && window.KazeAll42Motion.mountThumbnailGrid) {
    window.KazeAll42Motion.mountThumbnailGrid(grid);
  }
}

// === INLINE SWIPEABLE FILOSOFI & WARNA CAROUSEL CONTROLLERS (PER CARD + GLOBAL FLIP) ===
function slideCardDeck(el, idx) {
  const card = el.closest('.p-card');
  const deck = card && card.querySelector('.p-card-deck');
  if (!deck) return;
  const target = Math.max(0, Math.min(2, idx));
  deck.scrollTo({ left: target * deck.clientWidth, behavior: 'smooth' });
  card.querySelectorAll('.p-slide-pill').forEach((b, i) => b.classList.toggle('active', i === target));
}

function stepCardDeck(btn, delta) {
  const card = btn.closest('.p-card');
  const deck = card && card.querySelector('.p-card-deck');
  if (!deck || !deck.clientWidth) return;
  const cur = Math.round(deck.scrollLeft / deck.clientWidth);
  slideCardDeck(btn, (cur + delta + 3) % 3);
}

function syncCardDeckDots(deck) {
  if (!deck || !deck.clientWidth) return;
  const idx = Math.max(0, Math.min(2, Math.round(deck.scrollLeft / deck.clientWidth)));
  const card = deck.closest('.p-card');
  if (card) card.querySelectorAll('.p-slide-pill').forEach((b, i) => b.classList.toggle('active', i === idx));
}

function flipAllCardsToSlide(idx) {
  const target = Math.max(0, Math.min(2, idx));
  document.querySelectorAll('#productGrid .p-card').forEach((card) => {
    const deck = card.querySelector('.p-card-deck');
    if (deck && deck.clientWidth) deck.scrollTo({ left: target * deck.clientWidth, behavior: 'smooth' });
    card.querySelectorAll('.p-slide-pill').forEach((b, i) => b.classList.toggle('active', i === target));
  });
  ['deckAllArt', 'deckAllPhi', 'deckAllPal'].forEach((id, i) => document.getElementById(id)?.classList.toggle('active', i === target));
}

function openInlineFilosofiView() {
  switchTab('katalog');
  setTimeout(() => {
    document.getElementById('tab-katalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => flipAllCardsToSlide(1), 220);
  }, 60);
}

function copyCardHex(hex, btn) {
  if (navigator.clipboard) navigator.clipboard.writeText(hex).catch(() => {});
  const code = btn && btn.querySelector('code');
  if (code) {
    const prev = code.textContent;
    code.textContent = 'TERSALIN ✓';
    setTimeout(() => { code.textContent = prev; }, 1100);
  }
}

function clearStudioField(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.value = '';
  rerenderStudioCanvas();
}

// === OPSI C: AVANT-GARDE SWISS SPLIT-STAGE HERO CONTROLLER ===
const SPLIT_HERO_WORKS = [
  { num: '01', sku: 'PACK_NEWYEAR_2027', tag: 'EDITORIAL · MOTION', year: '2027', title: 'VOGUE NOCTURNE 2027', sub: 'Midnight Champagne Still-Life · Tahun Baru', meaning: 'Cahaya lilin hangat & sampanye editorial — kemewahan tanpa kembang api klise.' },
  { num: '02', sku: 'PACK_UMKM_CAFE', tag: 'IDENTITY · MENU', year: '2027', title: 'KEDAI SENJU ROASTERY', sub: 'Kyoto Paper & Artisan Coffee System', meaning: 'Kesederhanaan kertas Kinfolk — menaikkan nilai rasa tiap cangkir.' },
  { num: '03', sku: 'PACK_RAMADHAN_2027', tag: 'ARCHITECTURAL LIGHT', year: '1448H', title: 'ALABASTER ARCH RAMADHAN', sub: 'Sunlit Alabaster & Cypress Monograph', meaning: 'Lengkung batu alabaster & cahaya fajar — khidmat, berwibawa & bebas klise.' },
  { num: '04', sku: 'PACK_UNDANGAN_NIKAH', tag: 'LETTERPRESS · PRINT', year: 'COTTON', title: 'ROYAL WAX SEAL INVITATION', sub: 'Deckle-Edge Cotton Paper & Gold Seal', meaning: 'Tekstur kertas katun sobek tangan & segel lilin emas abadi.' },
  { num: '05', sku: 'PACK_AGENCY_WHITELABEL', tag: 'B2B · WHITE-LABEL', year: 'PRO', title: 'AGENCY DOSSIER B2B', sub: 'Black Linen White-Label Studio System', meaning: 'Infrastruktur studio agensi 100% bebas logo untuk jual ulang klien.' },
];
let ACTIVE_SPLIT_IDX = 0;

function selectSplitWork(idx) {
  const item = SPLIT_HERO_WORKS[idx] || SPLIT_HERO_WORKS[0];
  ACTIVE_SPLIT_IDX = idx;
  document.querySelectorAll('.split-row').forEach((btn, i) => btn.classList.toggle('active', i === idx));
  const frame = document.getElementById('splitStageFrame');
  const img = document.getElementById('splitStageImg');
  const tagL = document.getElementById('splitStageCat');
  const tagR = document.getElementById('splitStageYear');
  const meanEl = document.getElementById('splitStageMeaning');
  const cntEl = document.getElementById('splitCounterLbl');
  if (tagL) tagL.textContent = item.tag;
  if (tagR) tagR.textContent = item.year;
  if (meanEl) meanEl.textContent = item.meaning;
  if (cntEl) cntEl.textContent = `${item.num} / 0${SPLIT_HERO_WORKS.length} — SELECTED WORKS`;
  if (img) {
    const nextSrc = `/assets/catalog/${item.sku}.webp?v=${ASSET_VER}`;
    if (img.getAttribute('src') !== nextSrc) {
      if (frame) frame.classList.add('switching');
      setTimeout(() => {
        img.src = nextSrc;
        img.alt = item.title;
        if (frame) frame.classList.remove('switching');
        if (window.KazeAll42Motion && window.KazeAll42Motion.mountHeroStage) {
          window.KazeAll42Motion.mountHeroStage('splitStageFrame', item.sku, item.title);
        }
      }, 120);
    } else if (window.KazeAll42Motion && window.KazeAll42Motion.mountHeroStage) {
      window.KazeAll42Motion.mountHeroStage('splitStageFrame', item.sku, item.title);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (window.KazeAll42Motion && window.KazeAll42Motion.mountHeroStage) {
    const w0 = SPLIT_HERO_WORKS[0];
    window.KazeAll42Motion.mountHeroStage('splitStageFrame', w0.sku, w0.title);
  }
});

function openActiveSplitStudio() {
  const item = SPLIT_HERO_WORKS[ACTIVE_SPLIT_IDX] || SPLIT_HERO_WORKS[0];
  openStudioEditor(item.sku);
}

// === CANVA-STYLE IN-WEBSITE STUDIO EDITOR ===
function openStudioMotion(sku) {
  openStudioEditor(sku);
  const isWeb = String(sku || '').startsWith('PACK_WEB_');
  if (isWeb) {
    // Allow Website Templates to use the Motion Showcase right inside Studio!
    const gw = document.getElementById('stGraphicWrap'), ww = document.getElementById('stWebWrap');
    if (gw) gw.style.display = 'grid';
    if (ww) ww.style.display = 'none';
  }
  setTimeout(() => { if (window.KazeAll42Motion) window.KazeAll42Motion.enterMotionMode(); }, 220);
}

function openStudioEditor(sku) {
  if (window.KazeAll42Motion) {
    window.KazeAll42Motion.exitMotionMode();
    window.KazeAll42Motion.pauseThumbs(true);
  }
  const prod = (BOOTSTRAP?.products || []).find((p) => p.sku === sku);
  if (!prod) return;
  CURRENT_STUDIO_SKU = sku;
  CURRENT_STUDIO_RATIO = 'feed';
  CURRENT_STUDIO_LOGO = '';
  CURRENT_STUDIO_PRODUCT_PHOTO = '';
  CURRENT_STUDIO_ACCENT_TOUCHED = false;
  CURRENT_STUDIO_CUSTOM_ARTWORK = '';
  CURRENT_STUDIO_CUSTOM_LIGHT = null;
  CURRENT_STUDIO_LAYOUT_MODE = 'auto';
  setStudioTab('text');
  const isWeb = prod.category === 'WEBSITE_TEMPLATE';
  const unlocked = isSkuUnlocked(sku, prod.price_idr);

  document.getElementById('stTitleTop').textContent = prod.name;
  document.getElementById('stBadgeTop').textContent = isWeb ? 'LIVE WEBSITE BUILDER — EDIT DI TEMPAT' : 'KAZEPLAY — CANVA PRO STUDIO WORKSPACE';
  document.getElementById('stGraphicWrap').style.display = isWeb ? 'none' : 'grid';
  document.getElementById('stWebWrap').style.display = isWeb ? 'grid' : 'none';

  // Populate Canva Pro Visual Template Browser (ONLY 38 Graphic Packs — ZERO Layanan Pro / SVC_* leaks!)
  if (!isWeb) {
    renderStudioTemplateGrid('');
    const ts = document.getElementById('cpTemplateSearch');
    if (ts) ts.value = '';
  } else {
    renderWebTemplateGrid();
    setWebStudioTab('brand');
  }
  if (!isWeb && window.KazeCanvaPro) {
    window.KazeCanvaPro.init({
      onChange: () => rerenderStudioCanvas(),
      getLogoInfo: () => ({
        hasLogo: Boolean(CURRENT_STUDIO_LOGO),
        aspect: CURRENT_STUDIO_LOGO_ASPECT || 1,
        logoPos: document.getElementById('edLogoPos')?.value || 'top-right',
        logoBadge: document.getElementById('edLogoBadge')?.value || 'none',
        logoSize: Number(document.getElementById('edLogoSize')?.value || 84),
        logoOffsetX: Number(document.getElementById('edLogoOffX')?.value || 0),
        logoOffsetY: Number(document.getElementById('edLogoOffY')?.value || 0),
      }),
      updateLogo: (patch) => {
        if (patch.logoSize != null) {
          const el = document.getElementById('edLogoSize'); if (el) el.value = patch.logoSize;
          const v = document.getElementById('edLogoSizeVal'); if (v) v.textContent = String(patch.logoSize);
        }
        if (patch.logoOffsetX != null) {
          const el = document.getElementById('edLogoOffX'); if (el) el.value = patch.logoOffsetX;
          const v = document.getElementById('edLogoOffXVal'); if (v) v.textContent = String(patch.logoOffsetX);
        }
        if (patch.logoOffsetY != null) {
          const el = document.getElementById('edLogoOffY'); if (el) el.value = patch.logoOffsetY;
          const v = document.getElementById('edLogoOffYVal'); if (v) v.textContent = String(patch.logoOffsetY);
        }
        rerenderStudioCanvas();
      },
    });
  }

  const topBtn = document.getElementById('stUnlockOrDownloadBtn');
  topBtn.textContent = unlocked
    ? (isWeb ? 'Download Website HTML Siap Online' : 'Export HD / Canva Editable')
    : `Beli ${rp(prod.price_idr)} & Hapus Watermark`;

  if (isWeb) {
    const fmtSel = document.getElementById('edExportFmt');
    if (fmtSel) fmtSel.style.display = 'none';
    if (sku === 'PACK_WEB_LINK_BIO') {
      document.getElementById('wbName').value = '@BrandKamu.ID — Link-in-Bio Pro';
      document.getElementById('wbTag').value = 'Pengganti Linktree & Lynk.id sendiri tanpa biaya bulanan! Klik tombol di bawah untuk order.';
      document.getElementById('wbAccent').value = '#7C3AED';
      document.getElementById('wbItem1').value = 'Order Cepat via WhatsApp'; document.getElementById('wbPrice1').value = 'Chat WA';
      document.getElementById('wbItem2').value = 'Toko Shopee / TikTok Shop'; document.getElementById('wbPrice2').value = 'Buka Toko';
      document.getElementById('wbItem3').value = 'Katalog Produk & Pricelist'; document.getElementById('wbPrice3').value = 'Lihat';
    } else if (sku === 'PACK_WEB_ESPORTS_HUB') {
      document.getElementById('wbName').value = 'Garuda MLBB Championship 2027';
      document.getElementById('wbTag').value = 'Total Prize Pool Rp 3.000.000 • 32 Slot Tim • Daftar langsung via WhatsApp panitia!';
      document.getElementById('wbAccent').value = '#E11D48';
      document.getElementById('wbItem1').value = 'Slot Reguler Tim (5 Player)'; document.getElementById('wbPrice1').value = 'Rp 25.000';
      document.getElementById('wbItem2').value = 'Slot VIP + Shoutout Live'; document.getElementById('wbPrice2').value = 'Rp 45.000';
      document.getElementById('wbItem3').value = 'Sponsorship Media Partner'; document.getElementById('wbPrice3').value = 'Rp 250.000';
    } else if (sku === 'PACK_WEB_PORTFOLIO_EVENT') {
      document.getElementById('wbName').value = 'Undangan Wisuda & Portofolio 2027';
      document.getElementById('wbTag').value = 'Halo! Cek karya desain & konfirmasi kehadiran acara langsung lewat WhatsApp.';
      document.getElementById('wbAccent').value = '#1D4ED8';
      document.getElementById('wbItem1').value = 'Jasa Desain Brand & IG'; document.getElementById('wbPrice1').value = 'Rp 150.000';
      document.getElementById('wbItem2').value = 'Landing Page UMKM'; document.getElementById('wbPrice2').value = 'Rp 350.000';
      document.getElementById('wbItem3').value = 'Konfirmasi RSVP Kehadiran'; document.getElementById('wbPrice3').value = 'Gratis';
    } else {
      document.getElementById('wbName').value = 'Kedai Kopi Senja Nusantara';
      document.getElementById('wbTag').value = 'Seduhan kopi gula aren & pastry hangat setiap hari — pesan langsung via WhatsApp.';
      document.getElementById('wbAccent').value = '#0F766E';
      document.getElementById('wbItem1').value = 'Es Kopi Susu Gula Aren'; document.getElementById('wbPrice1').value = 'Rp 18.000';
      document.getElementById('wbItem2').value = 'Butter Croissant Hangat'; document.getElementById('wbPrice2').value = 'Rp 24.000';
      document.getElementById('wbItem3').value = 'Paket Hemat Berdua'; document.getElementById('wbPrice3').value = 'Rp 35.000';
    }
    rerenderWebBuilder();
  } else {
    const def = window.KazeStudio.DEFAULTS[sku] || {
      archetype: 'editorial_event',
      defaultRatio: 'feed',
      badge: (prod.format_label || 'KAZEPLAY STUDIO').slice(0, 38),
      title: prod.name.split('—')[0].trim().toUpperCase(),
      sub: prod.description || '',
      cta: 'HUBUNGI WA • 0812-3456-7890',
      brand: '@brandkamu.id',
      font: 'serif',
      accent: prod.accent_color || '#D4AF37',
    };
    const arch = def.archetype || 'editorial_event';
    const uiCfg = (window.KazeStudio.ARCHETYPE_UI && window.KazeStudio.ARCHETYPE_UI[arch]) || window.KazeStudio.ARCHETYPE_UI.editorial_event;
    CURRENT_STUDIO_RATIO = def.defaultRatio || (uiCfg.ratios[0] && uiCfg.ratios[0].id) || 'feed';
    // Update Left Form Labels & Ratio Pills dynamically to match exact product type!
    document.getElementById('lblBadge').textContent = uiCfg.labels.badge;
    document.getElementById('lblTitle').textContent = uiCfg.labels.title;
    document.getElementById('lblSub').textContent = uiCfg.labels.sub;
    document.getElementById('lblCta').textContent = uiCfg.labels.cta;
    document.getElementById('lblBrand').textContent = uiCfg.labels.brand;
    const fmtSel = document.getElementById('edExportFmt');
    if (fmtSel) { fmtSel.style.display = 'inline-block'; fmtSel.value = uiCfg.defaultExport || 'pptx'; }
    document.getElementById('edRatioPills').innerHTML = uiCfg.ratios.map(
      (r) => `<button type="button" class="r-pill ${r.id === CURRENT_STUDIO_RATIO ? 'active' : ''}" data-ratio="${r.id}" onclick="setStudioRatio('${r.id}')">${esc(r.label)}</button>`
    ).join('');

    document.getElementById('edBadge').value = def.badge;
    document.getElementById('edTitle').value = def.title;
    document.getElementById('edSub').value = def.sub;
    document.getElementById('edCta').value = def.cta;
    document.getElementById('edBrand').value = def.brand;
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal('edDateTime', '');
    setVal('edLocation', '');
    setVal('edPhone', '');
    setVal('edSocial', '');
    setVal('edLogoPos', 'top-right');
    setVal('edLogoBadge', 'none');
    setVal('edLogoSize', 84);
    const lsv = document.getElementById('edLogoSizeVal'); if (lsv) lsv.textContent = '84';
    setVal('edLogoOffX', 0);
    setVal('edLogoOffY', 0);
    const oxv0 = document.getElementById('edLogoOffXVal'); if (oxv0) oxv0.textContent = '0';
    const oyv0 = document.getElementById('edLogoOffYVal'); if (oyv0) oyv0.textContent = '0';
    const qrChk0 = document.getElementById('edShowQr'); if (qrChk0) qrChk0.checked = false;
    setVal('edQrUrl', '');
    setVal('edPhotoMode', 'frame');
    setVal('edFont', def.font || 'serif');
    const initSz = arch === 'cv_ats' || arch === 'budget_planner' ? 68 : 72;
    setVal('edSize', initSz);
    const sv = document.getElementById('edSizeVal'); if (sv) sv.textContent = String(Math.round((initSz / 72) * 100));
    clearStudioLogo(true);
    clearStudioProductPhoto(true);
    CURRENT_STUDIO_ACCENT = def.accent || prod.accent_color || '#D4AF37';
    setVal('edAccentPicker', CURRENT_STUDIO_ACCENT);
    const pm = document.getElementById('edProfileMsg'); if (pm) pm.textContent = localStorage.getItem(BRAND_PROFILE_KEY) ? 'Profil brand tersimpan siap dipakai (klik Pakai Profil).' : '';
    document.getElementById('edSwatches').innerHTML = ACCENT_SWATCHES.map(
      (c) => `<span class="swatch" style="background:${c};" onclick="pickStudioAccent('${c}')"></span>`
    ).join('');
    if (window.KazeCanvaPro) window.KazeCanvaPro.selectLayer(null);
    renderStudioBrandSpec(sku, prod.name);
    rerenderStudioCanvas();
  }

  document.getElementById('studioModal').classList.add('open');
}

function setStudioTab(tabKey) {
  document.querySelectorAll('#stGraphicWrap .cp-rail .cp-rail-btn').forEach((b) => b.classList.toggle('active', b.dataset.sttab === tabKey));
  const map = {
    text: 'stTabText',
    elements: 'stTabElements',
    brand: 'stTabBrand',
    photo: 'stTabPhoto',
    layers: 'stTabLayers',
    style: 'stTabStyle',
  };
  Object.entries(map).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('active', k === tabKey);
  });
}

function handleStudioExtraImage(input) {
  const f = input.files && input.files[0];
  if (!f || !window.KazeCanvaPro) return;
  const mask = document.getElementById('cpExtraImgMask')?.value || 'rounded';
  const r = new FileReader();
  r.onload = (e) => {
    window.KazeCanvaPro.addImageLayer(e.target.result, f.name, mask);
    input.value = '';
  };
  r.readAsDataURL(f);
}

function renderStudioTemplateGrid(query) {
  const mount = document.getElementById('cpTemplateGrid');
  if (!mount) return;
  const q = String(query || '').trim().toLowerCase();
  const list = (BOOTSTRAP?.products || []).filter((p) => {
    if (!String(p.sku || '').startsWith('PACK_')) return false;
    if (p.category === 'WEBSITE_TEMPLATE' || p.category === 'PRO_SERVICE') return false;
    if (q && !`${p.name} ${p.description} ${p.sku}`.toLowerCase().includes(q)) return false;
    return true;
  });
  mount.innerHTML = list.map((p) => `
    <button type="button" class="cp-tmpl-card ${p.sku === CURRENT_STUDIO_SKU ? 'active' : ''}" onclick="switchStudioTemplate('${esc(p.sku)}')">
      <img src="/assets/catalog/${esc(p.sku)}.webp?v=${ASSET_VER}" alt="${esc(p.name)}" loading="lazy" draggable="false" />
      <span>${esc(p.name.split('—')[0].trim())}</span>
    </button>
  `).join('') || '<div class="cp-empty-note" style="grid-column:1/-1;">Tidak ada template cocok.</div>';
}

function filterStudioTemplates(q) {
  renderStudioTemplateGrid(q);
}

function renderWebTemplateGrid() {
  const mount = document.getElementById('wbTemplateGrid');
  if (!mount) return;
  const list = (BOOTSTRAP?.products || []).filter((p) => p.category === 'WEBSITE_TEMPLATE' && String(p.sku || '').startsWith('PACK_'));
  mount.innerHTML = list.map((p) => `
    <button type="button" class="cp-tmpl-card ${p.sku === CURRENT_STUDIO_SKU ? 'active' : ''}" onclick="openStudioEditor('${esc(p.sku)}')">
      <img src="/assets/catalog/${esc(p.sku)}.webp?v=${ASSET_VER}" alt="${esc(p.name)}" loading="lazy" draggable="false" />
      <span>${esc(p.name.split('—')[0].trim())}</span>
    </button>
  `).join('');
}

function setWebStudioTab(tabKey) {
  document.querySelectorAll('#stWebWrap .cp-rail-btn').forEach((b) => b.classList.toggle('active', b.dataset.wbtab === tabKey));
  const map = { brand: 'wbTabBrand', items: 'wbTabItems', templates: 'wbTabTemplates' };
  Object.entries(map).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('active', k === tabKey);
  });
}

function switchStudioTemplate(newSku) {
  if (!newSku || newSku === CURRENT_STUDIO_SKU) return;
  openStudioEditor(newSku);
  setStudioTab('style');
}

function setStudioRatio(ratio) {
  CURRENT_STUDIO_RATIO = ratio;
  document.querySelectorAll('#edRatioPills .r-pill').forEach((b) => b.classList.toggle('active', b.dataset.ratio === ratio));
  if (window.KazeAll42Motion && window.KazeAll42Motion.isPlaying()) {
    window.KazeAll42Motion.enterMotionMode();
  } else {
    rerenderStudioCanvas();
  }
}

function pickStudioAccent(hex) {
  CURRENT_STUDIO_ACCENT = hex;
  CURRENT_STUDIO_ACCENT_TOUCHED = true;
  const pk = document.getElementById('edAccentPicker');
  if (pk && /^#[0-9A-Fa-f]{6}$/.test(hex)) pk.value = hex;
  rerenderStudioCanvas();
}

function handleStudioLogo(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (e) => {
    CURRENT_STUDIO_LOGO = e.target.result;
    const probe = new Image();
    probe.onload = () => {
      CURRENT_STUDIO_LOGO_ASPECT = (probe.naturalWidth || 1) / (probe.naturalHeight || 1);
      rerenderStudioCanvas();
    };
    probe.src = CURRENT_STUDIO_LOGO;
    const th = document.getElementById('edLogoThumb');
    if (th) { th.src = CURRENT_STUDIO_LOGO; th.style.display = 'block'; }
    const st = document.getElementById('edLogoStatus');
    if (st) { st.textContent = f.name; st.style.color = '#d4b886'; }
    const stQ = document.getElementById('edLogoStatusQuick');
    if (stQ) { stQ.textContent = '✓ ' + f.name; stQ.style.color = '#d4b886'; }
    rerenderStudioCanvas();
  };
  r.readAsDataURL(f);
}

function clearStudioLogo(silent) {
  CURRENT_STUDIO_LOGO = '';
  const f = document.getElementById('edLogoFile'); if (f) f.value = '';
  const th = document.getElementById('edLogoThumb'); if (th) { th.src = ''; th.style.display = 'none'; }
  const st = document.getElementById('edLogoStatus'); if (st) { st.textContent = 'Belum ada logo'; st.style.color = '#9e9b95'; }
  const stQ = document.getElementById('edLogoStatusQuick'); if (stQ) { stQ.textContent = 'Tambahkan logo PNG transparan brand Anda'; stQ.style.color = '#b2afa8'; }
  if (!silent) rerenderStudioCanvas();
}

function handleStudioProductPhoto(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (e) => {
    CURRENT_STUDIO_PRODUCT_PHOTO = e.target.result;
    const th = document.getElementById('edProdThumb');
    if (th) { th.src = CURRENT_STUDIO_PRODUCT_PHOTO; th.style.display = 'block'; }
    const st = document.getElementById('edProdStatus');
    if (st) { st.textContent = f.name; st.style.color = '#d4b886'; }
    const stq = document.getElementById('edProdStatusQuick');
    if (stq) { stq.textContent = '✓ ' + f.name; stq.style.color = '#d4b886'; }
    rerenderStudioCanvas();
  };
  r.readAsDataURL(f);
}

function clearStudioProductPhoto(silent) {
  CURRENT_STUDIO_PRODUCT_PHOTO = '';
  const f = document.getElementById('edProdFile'); if (f) f.value = '';
  const th = document.getElementById('edProdThumb'); if (th) { th.src = ''; th.style.display = 'none'; }
  const st = document.getElementById('edProdStatus'); if (st) { st.textContent = 'Pakai visual bawaan'; st.style.color = '#9e9b95'; }
  const stq = document.getElementById('edProdStatusQuick'); if (stq) { stq.textContent = 'Klik Upload → langsung masuk bingkai produk / thumbnail'; stq.style.color = '#b2afa8'; }
  if (!silent) rerenderStudioCanvas();
}

function saveStudioBrandProfile() {
  const profile = {
    brand: (document.getElementById('edBrand')?.value || '').trim(),
    location: (document.getElementById('edLocation')?.value || '').trim(),
    phone: (document.getElementById('edPhone')?.value || '').trim(),
    social: (document.getElementById('edSocial')?.value || '').trim(),
    logoPos: document.getElementById('edLogoPos')?.value || 'top-right',
    logoBadge: document.getElementById('edLogoBadge')?.value || 'none',
    logoSize: Number(document.getElementById('edLogoSize')?.value || 84),
    logoOffsetX: Number(document.getElementById('edLogoOffX')?.value || 0),
    logoOffsetY: Number(document.getElementById('edLogoOffY')?.value || 0),
    showQr: Boolean(document.getElementById('edShowQr')?.checked),
    qrUrl: (document.getElementById('edQrUrl')?.value || '').trim(),
    accent: CURRENT_STUDIO_ACCENT,
    logoDataUrl: CURRENT_STUDIO_LOGO && CURRENT_STUDIO_LOGO.length < 350000 ? CURRENT_STUDIO_LOGO : '',
  };
  try {
    localStorage.setItem(BRAND_PROFILE_KEY, JSON.stringify(profile));
    const m = document.getElementById('edProfileMsg');
    if (m) m.textContent = '✓ Profil perusahaan & logo tersimpan! Bisa dipakai 1-klik di semua 41+ koleksi.';
  } catch (_) {
    const m = document.getElementById('edProfileMsg');
    if (m) m.textContent = 'Profil tersimpan (logo terlalu besar untuk cache browser).';
  }
}

function applyStudioBrandProfile() {
  try {
    const raw = localStorage.getItem(BRAND_PROFILE_KEY);
    if (!raw) {
      const m = document.getElementById('edProfileMsg');
      if (m) m.textContent = 'Belum ada profil tersimpan — isi data lalu klik Simpan Profil dulu.';
      return;
    }
    const p = JSON.parse(raw);
    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v != null) el.value = v; };
    if (p.brand) setVal('edBrand', p.brand);
    setVal('edLocation', p.location || '');
    setVal('edPhone', p.phone || '');
    setVal('edSocial', p.social || '');
    setVal('edLogoPos', p.logoPos || 'top-right');
    setVal('edLogoBadge', p.logoBadge || 'none');
    setVal('edLogoSize', p.logoSize || 84);
    const lsv = document.getElementById('edLogoSizeVal'); if (lsv) lsv.textContent = String(p.logoSize || 84);
    setVal('edLogoOffX', p.logoOffsetX || 0);
    setVal('edLogoOffY', p.logoOffsetY || 0);
    const oxv = document.getElementById('edLogoOffXVal'); if (oxv) oxv.textContent = String(p.logoOffsetX || 0);
    const oyv = document.getElementById('edLogoOffYVal'); if (oyv) oyv.textContent = String(p.logoOffsetY || 0);
    const qrChk = document.getElementById('edShowQr'); if (qrChk) qrChk.checked = Boolean(p.showQr);
    setVal('edQrUrl', p.qrUrl || '');
    if (p.logoDataUrl) {
      CURRENT_STUDIO_LOGO = p.logoDataUrl;
      const probe = new Image();
      probe.onload = () => { CURRENT_STUDIO_LOGO_ASPECT = (probe.naturalWidth || 1) / (probe.naturalHeight || 1); rerenderStudioCanvas(); };
      probe.src = CURRENT_STUDIO_LOGO;
      const th = document.getElementById('edLogoThumb'); if (th) { th.src = CURRENT_STUDIO_LOGO; th.style.display = 'block'; }
      const st = document.getElementById('edLogoStatus'); if (st) { st.textContent = 'Logo profil aktif'; st.style.color = '#d4b886'; }
    }
    const m = document.getElementById('edProfileMsg');
    if (m) m.textContent = '⚡ Profil perusahaan & logo berhasil diterapkan ke desain ini!';
    rerenderStudioCanvas();
  } catch (_) {}
}

function renderStudioBrandSpec(sku, prodName) {
  const mount = document.getElementById('cpBrandSpecMount');
  if (!mount || !window.KazeCorporateSpecs) return;
  const spec = window.KazeCorporateSpecs.get(sku);
  if (!spec) { mount.innerHTML = ''; return; }
  const shapesHtml = (spec.shapes || []).map((sh) => `
    <div style="padding:5px 7px;background:#14141a;border-left:2px solid #d4b886;margin-bottom:5px;">
      <div style="font-size:10.5px;font-weight:700;color:#faf9f6;">${esc(sh.form)}</div>
      <div style="font-size:10px;color:#b2afa8;line-height:1.45;">${esc(sh.meaning)}</div>
    </div>`).join('');
  const colorsHtml = (spec.palette || []).map((sw) => `
    <div style="display:flex;align-items:flex-start;gap:7px;padding:5px 7px;background:#14141a;border:1px solid #262630;margin-bottom:5px;">
      <i style="width:16px;height:16px;margin-top:2px;flex:0 0 16px;background:${esc(sw.hex)};border:1px solid rgba(255,255,255,.35);display:block;"></i>
      <div style="min-width:0;">
        <div class="mono" style="font-size:9.5px;color:#faf9f6;font-weight:700;">${esc(sw.name || sw.hex)} · ${esc(sw.hex)} · CMYK ${esc(sw.cmyk)}</div>
        <div style="font-size:10px;color:#a8a59e;line-height:1.4;">${esc(sw.psychology || '')}</div>
      </div>
    </div>`).join('');
  mount.innerHTML = `
    <details open style="background:#0d0d11;border:1px solid #2b2b36;padding:10px 11px;">
      <summary class="mono" style="font-size:10px;font-weight:700;color:#d4b886;letter-spacing:.1em;cursor:pointer;">✦ FILOSOFI, MAKNA BENTUK &amp; WARNA (CMYK/HEX) ▾</summary>
      <div style="margin-top:9px;font-size:11px;color:#c7c4bd;line-height:1.5;">
        <div class="mono" style="font-size:9px;color:#9c9992;margin-bottom:4px;">${esc(spec.agencyRef)}</div>
        <div style="margin-bottom:9px;">${esc(spec.philosophy)}</div>
        <div class="mono" style="font-size:9px;color:#d4b886;margin:8px 0 4px;letter-spacing:.08em;">ANATOMI BENTUK &amp; SHAPE</div>
        ${shapesHtml}
        <div class="mono" style="font-size:9px;color:#d4b886;margin:8px 0 4px;letter-spacing:.08em;">PALET WARNA &amp; PSIKOLOGI</div>
        ${colorsHtml}
        <div style="font-size:10px;color:#a8a59e;margin:6px 0 8px;"><strong>Tipografi:</strong> ${esc(spec.typography || '')}<br/><strong>Kertas/Output:</strong> ${esc(spec.paperRec)}</div>
        <button type="button" class="st-mini-btn accent" style="width:100%;" onclick="KazeCorporateSpecs.downloadPng('${esc(sku)}', ${JSON.stringify(String(prodName || sku))})">⬇ Unduh Lembar Filosofi, Bentuk &amp; Warna (.PNG)</button>
      </div>
    </details>`;
}

function resetStudioToDefault() {
  if (CURRENT_STUDIO_SKU) openStudioEditor(CURRENT_STUDIO_SKU);
}

function rerenderStudioCanvas(forceUnlockedOverride, exportCanvasOverride) {
  const prod = (BOOTSTRAP?.products || []).find((p) => p.sku === CURRENT_STUDIO_SKU);
  if (!prod) return Promise.resolve();
  const def = window.KazeStudio.DEFAULTS[CURRENT_STUDIO_SKU] || {};
  const isUnlocked = typeof forceUnlockedOverride === 'boolean'
    ? forceUnlockedOverride
    : isSkuUnlocked(CURRENT_STUDIO_SKU, prod.price_idr);
  const chosenArtwork = CURRENT_STUDIO_PRODUCT_PHOTO || CURRENT_STUDIO_CUSTOM_ARTWORK || prod.artwork;
  const chosenLight = CURRENT_STUDIO_CUSTOM_LIGHT !== null ? Boolean(CURRENT_STUDIO_CUSTOM_LIGHT) : Boolean(prod.light);
  const targetCvs = exportCanvasOverride || document.getElementById('studioCanvas');
  return window.KazeStudio.renderToCanvas(targetCvs, {
    sku: CURRENT_STUDIO_SKU,
    archetype: def.archetype || 'editorial_event',
    layoutMode: CURRENT_STUDIO_LAYOUT_MODE || 'auto',
    monogram: def.monogram || '',
    artwork: chosenArtwork,
    productPhotoDataUrl: CURRENT_STUDIO_PRODUCT_PHOTO,
    hasCustomProductPhoto: Boolean(CURRENT_STUDIO_PRODUCT_PHOTO),
    photoMode: document.getElementById('edPhotoMode')?.value || 'frame',
    light: chosenLight,
    ratio: CURRENT_STUDIO_RATIO,
    badge: document.getElementById('edBadge').value,
    title: document.getElementById('edTitle').value,
    sub: document.getElementById('edSub').value,
    cta: document.getElementById('edCta').value,
    brand: document.getElementById('edBrand').value,
    location: document.getElementById('edLocation')?.value || '',
    phone: document.getElementById('edPhone')?.value || '',
    social: document.getElementById('edSocial')?.value || '',
    dateTime: document.getElementById('edDateTime')?.value || '',
    font: document.getElementById('edFont').value,
    titleSize: Number(document.getElementById('edSize').value || 72),
    glassOpacity: 0.88,
    accent: CURRENT_STUDIO_ACCENT,
    accentTouched: CURRENT_STUDIO_ACCENT_TOUCHED,
    logoDataUrl: CURRENT_STUDIO_LOGO,
    logoPos: document.getElementById('edLogoPos')?.value || 'top-right',
    logoBadge: document.getElementById('edLogoBadge')?.value || 'none',
    logoSize: Number(document.getElementById('edLogoSize')?.value || 84),
    logoOffsetX: Number(document.getElementById('edLogoOffX')?.value || 0),
    logoOffsetY: Number(document.getElementById('edLogoOffY')?.value || 0),
    showQr: Boolean(document.getElementById('edShowQr')?.checked),
    qrUrl: (document.getElementById('edQrUrl')?.value || '').trim(),
    freeLayers: window.KazeCanvaPro ? window.KazeCanvaPro.getLayers() : [],
    canvasFilter: window.KazeCanvaPro ? window.KazeCanvaPro.getFilterKey() : 'none',
    canvasFilterCss: window.KazeCanvaPro ? window.KazeCanvaPro.getFilterCss() : 'none',
    unlocked: isUnlocked,
    exportHD: Boolean(exportCanvasOverride),
  });
}

let CURRENT_WEB_LOGO = '';

function handleWebBuilderLogo(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (e) => {
    CURRENT_WEB_LOGO = e.target.result;
    const th = document.getElementById('wbLogoThumb'); if (th) { th.src = CURRENT_WEB_LOGO; th.style.display = 'block'; }
    const st = document.getElementById('wbLogoStatus'); if (st) { st.textContent = f.name; st.style.color = '#d4b886'; }
    rerenderWebBuilder();
  };
  r.readAsDataURL(f);
}

function clearWebBuilderLogo() {
  CURRENT_WEB_LOGO = '';
  const f = document.getElementById('wbLogoFile'); if (f) f.value = '';
  const th = document.getElementById('wbLogoThumb'); if (th) { th.src = ''; th.style.display = 'none'; }
  const st = document.getElementById('wbLogoStatus'); if (st) { st.textContent = 'Pakai inisial otomatis'; st.style.color = '#9e9b95'; }
  rerenderWebBuilder();
}

function getWebBuilderConfig() {
  return {
    logoDataUrl: CURRENT_WEB_LOGO,
    siteName: document.getElementById('wbName').value,
    tagline: document.getElementById('wbTag').value,
    location: document.getElementById('wbLocation')?.value || '',
    hours: document.getElementById('wbHours')?.value || '',
    whatsapp: document.getElementById('wbWa').value,
    accent: document.getElementById('wbAccent').value,
    item1: document.getElementById('wbItem1').value, price1: document.getElementById('wbPrice1').value,
    item2: document.getElementById('wbItem2').value, price2: document.getElementById('wbPrice2').value,
    item3: document.getElementById('wbItem3').value, price3: document.getElementById('wbPrice3').value,
  };
}

function rerenderWebBuilder() {
  const prod = (BOOTSTRAP?.products || []).find((p) => p.sku === CURRENT_STUDIO_SKU);
  const unlocked = prod ? isSkuUnlocked(CURRENT_STUDIO_SKU, prod.price_idr) : false;
  const html = window.KazeStudio.buildEditableWebsiteHTML(CURRENT_STUDIO_SKU, getWebBuilderConfig(), { unlocked });
  document.getElementById('wbLiveFrame').srcdoc = html;
}

function setWebPreviewWidth(w) {
  document.getElementById('wbLiveFrame').style.width = w;
  document.getElementById('wbDeskBtn')?.classList.toggle('active', w === '100%');
  document.getElementById('wbTabBtn')?.classList.toggle('active', w === '680px');
  document.getElementById('wbMobBtn')?.classList.toggle('active', w !== '100%' && w !== '680px');
}

async function proceedFromEditorToPay() {
  const prod = (BOOTSTRAP?.products || []).find((p) => p.sku === CURRENT_STUDIO_SKU);
  if (!prod) return;
  const isUnlocked = isSkuUnlocked(CURRENT_STUDIO_SKU, prod.price_idr);
  if (!isUnlocked) {
    closeStudioEditor();
    openProductCheckout(CURRENT_STUDIO_SKU);
    return;
  }

  // Cryptographically authorize export via HMAC-SHA256 server endpoint before releasing HD output!
  const topBtn = document.getElementById('stUnlockOrDownloadBtn');
  const prevLbl = topBtn ? topBtn.textContent : '';
  if (topBtn) { topBtn.disabled = true; topBtn.textContent = 'Memverifikasi Lisensi Kriptografi...'; }
  try {
    const authRes = await fetch('/api/license', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'authorize-export', sku: CURRENT_STUDIO_SKU, tokens: LICENSE_TOKENS }),
    });
    const authData = await authRes.json().catch(() => ({}));
    if (!authRes.ok || !authData.authorized) {
      closeStudioEditor();
      openProductCheckout(CURRENT_STUDIO_SKU);
      return;
    }
    const seal = authData.export_seal || 'KA-VERIFIED';
    if (prod.category === 'WEBSITE_TEMPLATE') {
      const html = window.KazeStudio.buildEditableWebsiteHTML(CURRENT_STUDIO_SKU, getWebBuilderConfig(), { unlocked: true, exportSeal: seal });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      a.download = `KazePlay_${CURRENT_STUDIO_SKU}_index.html`;
      a.click();
    } else {
      if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (_) {}
      }
      const hdCanvas = document.createElement('canvas');
      await rerenderStudioCanvas(true, hdCanvas);
      const fmt = (document.getElementById('edExportFmt')?.value || 'pptx').toLowerCase();
      const base = `KazePlay_${CURRENT_STUDIO_SKU}_${CURRENT_STUDIO_RATIO}`;
      window.KazeStudio.exportAuthorized(hdCanvas, fmt, base, prod.name, seal);
    }
  } finally {
    if (topBtn) { topBtn.disabled = false; topBtn.textContent = prevLbl; }
  }
}

Object.defineProperty(window, 'isServiceUnlocked', {
  value: function (sku) {
    return hasActiveProPass() || VERIFIED_SKUS.has(sku);
  },
  writable: false,
  configurable: false,
});

function refreshAllProPreviews() {
  try {
    if (window.KazeProServices) {
      window.KazeProServices.previewCert();
      window.KazeProServices.previewBulkFrame();
    }
    if (window.KazePro2) {
      window.KazePro2.umkmPreview();
      window.KazePro2.qmPreview();
      window.KazePro2.epPreview();
      window.KazePro2.cvPreview();
      window.KazePro2.crPreview();
    }
  } catch (_) {}
}
function switchProSub(id, btn) {
  document.querySelectorAll('.pro-pane').forEach((el) => (el.style.display = el.id === 'pro-' + id ? 'block' : 'none'));
  document.querySelectorAll('#proSvcTabs .f-pill').forEach((b) => b.classList.toggle('active', b === btn));
  if (window.KazeProServices) {
    if (id === 'cert') window.KazeProServices.previewCert();
    if (id === 'invite') window.KazeProServices.previewWebInvite();
    if (id === 'bulkframe') window.KazeProServices.previewBulkFrame();
  }
  if (window.KazePro2) {
    if (id === 'umkmkit') window.KazePro2.umkmPreview();
    if (id === 'qrmenu') window.KazePro2.qmPreview();
    if (id === 'eventpass') window.KazePro2.epPreview();
    if (id === 'cvats') window.KazePro2.cvPreview();
    if (id === 'carousel') window.KazePro2.crPreview();
  }
}

function closeStudioEditor() {
  if (window.KazeAll42Motion) {
    window.KazeAll42Motion.exitMotionMode();
    window.KazeAll42Motion.pauseThumbs(false);
  }
  document.getElementById('studioModal').classList.remove('open');
}

// === ADVERTISING ALL-MEDIA STUDIO & LIVE MULTI-PLATFORM PREVIEW ===
function renderAdPackages() {
  document.getElementById('adPackagesList').innerHTML = (BOOTSTRAP?.ad_packages || []).map((pkg) => `
    <div class="ad-tier ${pkg.code === SELECTED_AD_PKG ? 'selected' : ''}" onclick="SELECTED_AD_PKG='${esc(pkg.code)}'; renderAdPackages();">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px;">
        <h4 style="font-size:14.5px;font-weight:800;">${esc(pkg.name)}</h4>
        <span style="font-size:17px;font-weight:800;color:var(--brand);white-space:nowrap;">${rp(pkg.price_idr)}</span>
      </div>
      <div style="font-size:11.5px;color:var(--muted);margin-bottom:5px;">Durasi <strong>${pkg.duration_hours} jam</strong> • ${(pkg.channels || []).length} Media ${pkg.web_banner ? '+ Banner Web' : ''}</div>
      <div style="font-size:12.5px;color:var(--ink-2);">${esc(pkg.description)}</div>
    </div>`).join('');
}

function renderAdShowcase() {
  const list = BOOTSTRAP?.ad_showcase_samples || BOOTSTRAP?.ad_showcase || [];
  const mount = document.getElementById('adShowcaseGrid');
  if (!mount) return;
  mount.innerHTML = list.map((ad) => {
    const channels = Array.isArray(ad.channels) ? ad.channels : String(ad.channels || '').split('+').map((s) => s.trim()).filter(Boolean);
    return `
    <div class="ad-demo-card">
      <div class="ad-demo-visual">
        <img src="${esc(ad.artwork)}" alt="${esc(ad.title)}" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,14,16,0.12) 0%,rgba(14,14,16,0.88) 100%);padding:16px;display:flex;flex-direction:column;justify-content:flex-end;color:#fff;">
          <span class="mono" style="font-size:10px;font-weight:700;color:#d4b886;letter-spacing:.1em;">SPONSORED · ${esc(ad.brand)}${ad.reach_est ? ` · ${esc(ad.reach_est)}` : ''}</span>
          <div class="serif" style="font-size:24px;line-height:1.05;margin-top:4px;">${esc(ad.title)}</div>
        </div>
      </div>
      <div style="padding:14px 16px;">
        <p style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px;">${esc(ad.body || '')}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <span class="mono" style="font-size:11px;font-weight:700;color:var(--emerald);">${esc(ad.clicks)} klik terlacak${ad.campaign_id ? ` (/r/${esc(ad.campaign_id)})` : ''}</span>
          <span class="mono" style="font-size:10.5px;color:var(--muted);">SELESAI TAYANG ✓</span>
        </div>
        <div class="media-pills">${channels.map((c) => `<span class="m-pill">${esc(c)}</span>`).join('')}</div>
      </div>
    </div>`;
  }).join('');
}

function setAdPreviewMode(m) {
  AD_PREVIEW_MODE = m;
  ['Tg', 'Ig', 'Dc', 'Web'].forEach((k) => document.getElementById('adPvTab' + k)?.classList.toggle('active', k.toLowerCase() === m));
  updateAdPreview();
}

function updateAdPreview() {
  const brand = (document.getElementById('adName')?.value || 'Kedai Kopi Senja').trim();
  const title = (document.getElementById('adTitle')?.value || 'Grand Opening Kopi Susu Aren Buy 1 Get 1!').trim();
  const body = (document.getElementById('adBody')?.value || 'Diskon spesial minggu ini untuk semua menu kopi & croissant hangat. Klik link untuk pesan langsung via WhatsApp!').trim();
  const url = (document.getElementById('adUrl')?.value || 'https://kazeplay.vercel.app/r/AD2612LIVE').trim();
  const img = UPLOADED_BANNER_LOCAL || '/assets/catalog/PACK_HARBOLNAS_SALE.webp';
  const mount = document.getElementById('adMultiPreviewMount');
  if (!mount) return;

  if (AD_PREVIEW_MODE === 'ig') {
    mount.innerHTML = `<div style="background:#fff;color:#0f172a;border-radius:12px;overflow:hidden;max-width:320px;margin:0 auto;"><div style="padding:8px 10px;font-size:11.5px;font-weight:800;display:flex;justify-content:space-between;"><span>kazeplay.studio • Sponsored</span><span>•••</span></div><img src="${esc(img)}" style="width:100%;aspect-ratio:1/1;object-fit:cover;display:block;" /><div style="padding:10px;font-size:12px;"><strong>${esc(brand)}</strong> ${esc(title)} — ${esc(body.slice(0, 110))}</div></div>`;
  } else if (AD_PREVIEW_MODE === 'dc') {
    mount.innerHTML = `<div style="background:#1e1f22;border-left:4px solid #5865f2;border-radius:8px;padding:12px;display:flex;gap:12px;align-items:center;"><div style="flex:1;"><div style="font-size:11px;color:#94a3b8;font-weight:700;">KazePlay Ads Bot • Discord Embed</div><div style="font-weight:800;color:#60a5fa;margin:3px 0;">📢 [SPONSORED] ${esc(title)}</div><div style="font-size:12px;color:#cbd5e1;">${esc(body.slice(0, 140))}</div></div><img src="${esc(img)}" style="width:68px;height:68px;border-radius:8px;object-fit:cover;" /></div>`;
  } else if (AD_PREVIEW_MODE === 'web') {
    mount.innerHTML = `<div style="background:#fffbeb;color:#0f172a;border:1px solid #f59e0b;border-radius:12px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;"><div style="display:flex;align-items:center;gap:10px;"><img src="${esc(img)}" style="width:52px;height:52px;border-radius:8px;object-fit:cover;" /><div><div style="font-size:10px;font-weight:800;color:#d97706;">SPONSORED BANNER • ${esc(brand)}</div><div style="font-weight:800;font-size:13px;">${esc(title)}</div></div></div><span style="background:#0f172a;color:#fff;font-size:11px;font-weight:800;padding:6px 10px;border-radius:8px;">Kunjungi ↗</span></div>`;
  } else {
    mount.innerHTML = `<div style="background:#17212b;border-radius:12px;overflow:hidden;border:1px solid #2b3c52;"><img src="${esc(img)}" style="width:100%;max-height:150px;object-fit:cover;display:block;" /><div style="padding:11px;"><div style="font-size:11px;color:#38bdf8;font-weight:800;">📌 PINNED • Channel Telegram KazePlay</div><div style="font-weight:800;margin:4px 0;">📢 [SPONSORED] ${esc(title)}</div><div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">${esc(body.slice(0, 150))}</div><div style="background:#2b5278;text-align:center;padding:7px;border-radius:8px;font-size:12px;font-weight:700;">🔗 Kunjungi ${esc(brand)} (${esc(url.slice(0, 28))})</div></div></div>`;
  }
}

async function handleAdImageUpload(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const stEl = document.getElementById('adUploadStatus');
  if (file.size > 2 * 1024 * 1024) { stEl.textContent = '❌ Maksimal 2 MB!'; stEl.style.color = 'var(--rose)'; return; }
  const reader = new FileReader();
  reader.onload = (e) => {
    UPLOADED_BANNER_LOCAL = e.target.result;
    const t1 = document.getElementById('adUploadThumb');
    t1.src = UPLOADED_BANNER_LOCAL; t1.style.display = 'block';
    updateAdPreview();
  };
  reader.readAsDataURL(file);
  stEl.textContent = '⏳ Memverifikasi gambar...';
  try {
    const fd = new FormData(); fd.append('banner', file);
    const r = await fetch('/api/ads/upload', { method: 'POST', body: fd });
    const d = await r.json();
    if (r.ok && d.ok) { UPLOADED_BANNER_URL = d.banner_url; stEl.textContent = `✓ Poster aman terverifikasi (${d.width}×${d.height}px)`; stEl.style.color = 'var(--emerald)'; return; }
  } catch (_) {}
  UPLOADED_BANNER_URL = ''; stEl.textContent = `✓ Poster siap tayang (${file.name})`; stEl.style.color = 'var(--emerald)';
}

function openAdCheckoutModal() {
  const errEl = document.getElementById('adError'); errEl.textContent = '';
  const title = (document.getElementById('adTitle').value || '').trim();
  const body = (document.getElementById('adBody').value || '').trim();
  const url = (document.getElementById('adUrl').value || '').trim();
  const advName = (document.getElementById('adName').value || 'Pengiklan Web').trim();
  if (title.length < 4) { errEl.textContent = 'Judul iklan minimal 4 karakter.'; return; }
  if (body.length < 15) { errEl.textContent = 'Isi promosi minimal 15 karakter.'; return; }
  const pkg = (BOOTSTRAP?.ad_packages || []).find((p) => p.code === SELECTED_AD_PKG) || (BOOTSTRAP?.ad_packages || [])[0];
  if (!pkg) return;
  CHECKOUT_CTX = {
    type: 'ad', sku: null, pkg: pkg.code, basePrice: pkg.price_idr,
    itemName: `Iklan All-Media (${pkg.code}): ${title}`,
    adPayload: { order_type: 'ad', package_code: pkg.code, advertiser_name: advName, title, body, target_url: url, banner_image_url: UPLOADED_BANNER_URL },
  };
  document.getElementById('ckBuyerName').value = advName;
  openCheckoutModalUI();
}

// === BROKER-STYLE AUTO-MUTATION CHECKOUT ===
function openProductCheckout(sku) {
  const prod = (BOOTSTRAP?.products || []).find((p) => p.sku === sku);
  if (!prod) return;
  if (isSkuUnlocked(sku, prod.price_idr) && sku !== 'PACK_SULTAN_ALL_ACCESS' && sku !== 'PACK_AGENCY_WHITELABEL') { openStudioEditor(sku); return; }
  CHECKOUT_CTX = { type: 'product', sku: prod.sku, pkg: null, basePrice: prod.price_idr, itemName: prod.name, adPayload: null };
  document.getElementById('ckPromoCode').value = (sku === 'PACK_SULTAN_ALL_ACCESS' || sku === 'PACK_AGENCY_WHITELABEL') ? '' : (BOOTSTRAP?.active_event?.promo_code || '');
  openCheckoutModalUI();
}

function setBrokerStep(n) {
  for (let i = 1; i <= 4; i++) {
    const el = document.getElementById('st' + i);
    if (!el) continue;
    el.className = 'b-step' + (i < n ? ' done' : i === n ? ' active' : '');
  }
}

function openCheckoutModalUI() {
  if (ACTIVE_POLL_TIMER) clearInterval(ACTIVE_POLL_TIMER);
  if (COUNTDOWN_TIMER) clearInterval(COUNTDOWN_TIMER);
  setBrokerStep(1);
  document.getElementById('ckStep1').style.display = 'block';
  document.getElementById('ckStep2').style.display = 'none';
  document.getElementById('ckError').textContent = '';
  document.getElementById('ckItemName').textContent = CHECKOUT_CTX.itemName;
  document.getElementById('ckPromoRow').style.display = CHECKOUT_CTX.type === 'product' ? 'block' : 'none';
  renderPaymentMethods(); recalcCheckoutPrice();
  document.getElementById('checkoutModal').classList.add('open');
}

const SAWERIA_PAYMENT_GROUPS = [
  {
    title: '⚡ Instan QRIS (Otomatis Lunas — Semua Bank & E-Wallet Indonesia)',
    items: [{ code: 'QRIS', name: 'QRIS Nasional', sub: 'BCA • BNI • BRI • Mandiri • SeaBank • Jago • E-Wallet' }],
  },
  {
    title: '📱 E-Wallet Langsung (Verifikasi Real-Time)',
    items: [
      { code: 'GOPAY', name: 'GoPay', sub: 'Instant Checkout' },
      { code: 'DANA', name: 'DANA', sub: 'Instant Checkout' },
      { code: 'OVO', name: 'OVO', sub: 'Instant Checkout' },
      { code: 'LINKAJA', name: 'LinkAja', sub: 'Instant Checkout' },
    ],
  },
];

const QIOSPAY_PAYMENT_GROUPS = [
  {
    title: '⚡ QRIS Dinamis Otomatis (Nominal Langsung Terisi Saat Scan!)',
    items: [{ code: 'QRIS', name: 'QRIS Dinamis', sub: 'BCA • BNI • BRI • Mandiri • SeaBank • Jago • E-Wallet' }],
  },
  {
    title: '📱 Scan Langsung dari E-Wallet Favorit',
    items: [
      { code: 'GOPAY', name: 'GoPay', sub: 'Auto-Nominal QRIS' },
      { code: 'DANA', name: 'DANA', sub: 'Auto-Nominal QRIS' },
      { code: 'OVO', name: 'OVO', sub: 'Auto-Nominal QRIS' },
      { code: 'SHOPEEPAY', name: 'ShopeePay', sub: 'Auto-Nominal QRIS' },
    ],
  },
];

function renderPaymentMethods() {
  const prov = String(BOOTSTRAP?.payment_provider || 'QIOSPAY').toUpperCase();
  const groups = (prov === 'TRIPAY' || prov === 'MAYAR')
    ? PAYMENT_GROUPS
    : prov === 'SAWERIA'
      ? SAWERIA_PAYMENT_GROUPS
      : QIOSPAY_PAYMENT_GROUPS;
  const validCodes = groups.flatMap((g) => g.items.map((i) => i.code));
  if (!validCodes.includes(SELECTED_PM)) SELECTED_PM = 'QRIS';
  document.getElementById('paymentMethodsMount').innerHTML = groups.map((grp) => `
    <div class="pm-group-title">${esc(grp.title)}</div>
    <div class="pm-grid">${grp.items.map((m) => `<button type="button" class="pm-opt ${SELECTED_PM === m.code ? 'active' : ''}" onclick="SELECTED_PM='${m.code}'; renderPaymentMethods();"><div class="pm-name">${esc(m.name)}</div><div class="pm-sub">${esc(m.sub)}</div></button>`).join('')}</div>`).join('');
}

function recalcCheckoutPrice() {
  let price = CHECKOUT_CTX.basePrice;
  const ev = BOOTSTRAP?.active_event || {};
  const promoIn = (document.getElementById('ckPromoCode')?.value || '').trim().toUpperCase();
  const hint = document.getElementById('ckPromoHint');
  if (CHECKOUT_CTX.type === 'product' && promoIn && ev.promo_code && promoIn === ev.promo_code.toUpperCase()) {
    price = Math.max(5000, price - Math.round((price * (ev.discount_pct || 0)) / 100));
    hint.textContent = `✓ Promo ${ev.promo_code} (-${ev.discount_pct}%) aktif`;
  } else {
    hint.textContent = CHECKOUT_CTX.type === 'ad' ? 'Broadcast serentak ke 10+ media setelah lunas' : 'Otomatis buka Editor HD Tanpa Watermark + Download ZIP';
  }
  document.getElementById('ckFinalPrice').textContent = rp(price);
}

async function submitWebsiteCheckout() {
  const btn = document.getElementById('ckSubmitBtn'), errEl = document.getElementById('ckError');
  errEl.textContent = ''; btn.disabled = true; btn.textContent = 'Membuat Invoice & Nominal Unik...';
  const buyerName = (document.getElementById('ckBuyerName').value || 'Pelanggan Web').trim();
  const buyerEmail = (document.getElementById('ckBuyerEmail').value || '').trim();
  const payload = CHECKOUT_CTX.type === 'ad'
    ? { ...CHECKOUT_CTX.adPayload, buyer_name: buyerName, buyer_email: buyerEmail, payment_method: SELECTED_PM, referrer: getActiveRef() }
    : { order_type: 'product', sku: CHECKOUT_CTX.sku, buyer_name: buyerName, buyer_email: buyerEmail, promo_code: (document.getElementById('ckPromoCode').value || '').trim(), payment_method: SELECTED_PM, referrer: getActiveRef() };
  try {
    let res = await fetch(CHECKOUT_CTX.type === 'ad' ? '/api/orders/ad' : '/api/orders/product', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (res.status === 404 || res.status === 405) res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok || !data.ok) { errEl.textContent = (data.reasons ? data.reasons.join(' | ') : data.error) || 'Gagal membuat invoice.'; return; }
    renderBrokerInvoice(data, buyerEmail);
  } catch (_) { errEl.textContent = 'Koneksi terganggu. Coba lagi.'; }
  finally { btn.disabled = false; btn.textContent = 'Buat Invoice & Nominal Unik Sekarang →'; }
}

function openSaweriaWithAutoCopy(url, orderId, btn) {
  setBrokerStep(3);
  if (navigator.clipboard) navigator.clipboard.writeText(orderId).catch(() => {});
  const tip = document.getElementById('saweriaAutoTip');
  if (tip) {
    tip.style.display = 'block';
    tip.innerHTML = `✅ Kode Referensi <strong>${esc(orderId)}</strong> sudah otomatis tersalin ke clipboard! Tinggal <strong>Tempel (Paste)</strong> di kolom Pesan lalu selesaikan pembayaran <strong>QRIS / E-Wallet</strong>.`;
  }
  if (btn) {
    const prev = btn.textContent;
    btn.textContent = '✓ Kode Tersalin — Membuka Kasir...';
    setTimeout(() => (btn.textContent = prev), 2200);
  }
  window.open(url, '_blank', 'noopener');
}

function renderBrokerInvoice(inv, buyerContact) {
  setBrokerStep(2);
  document.getElementById('ckStep1').style.display = 'none';
  const step2 = document.getElementById('ckStep2'); step2.style.display = 'block';
  const isSaweria = inv.provider === 'SAWERIA' || Boolean(inv.saweria_url);
  const isQiosPay = inv.provider === 'QIOSPAY';
  const hasQR = Boolean(inv.qr_image_url) && !String(inv.qr_image_url).includes('/media/qris_');
  const hasVA = Boolean(inv.va_number);
  const hasGateway = Boolean(inv.payment_url && (inv.provider === 'TRIPAY' || inv.provider === 'MAYAR' || isQiosPay));

  if (isQiosPay) {
    step2.innerHTML = `
      <div class="invoice-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
          <span class="mono" style="font-size:12px;color:#38bdf8;font-weight:800;">🔒 QRIS DINAMIS OTOMATIS • #${esc(inv.order_id)}</span>
          <span id="ckTimer" class="mono" style="background:rgba(245,158,11,0.18);color:#fbbf24;font-size:12px;font-weight:800;padding:3px 9px;border-radius:99px;">⏱ 15:00</span>
        </div>
        <div style="font-size:12px;color:#94a3b8;margin-bottom:8px;">Metode: <strong style="color:#fff;">${esc(inv.payment_method_label || inv.payment_method)}</strong></div>

        <div class="copy-row">
          <div>
            <div style="font-size:11px;color:#a7f3d0;font-weight:700;">✨ Nominal Otomatis Terisi Saat Scan ${inv.unique_code ? `(kode unik +${inv.unique_code})` : ''}</div>
            <div class="mono" style="font-size:23px;font-weight:800;color:#34d399;">${rp(inv.amount_idr)}</div>
          </div>
          <button type="button" class="copy-btn" onclick="copyText('${inv.amount_idr}', this)">Salin</button>
        </div>

        ${hasQR ? `<div style="text-align:center;margin:13px 0;background:#fff;border-radius:14px;padding:14px;color:#0f172a;"><div style="font-size:12px;font-weight:800;margin-bottom:8px;">Scan QRIS Dinamis — GoPay • DANA • OVO • ShopeePay • Semua Bank</div><img src="${esc(inv.qr_image_url)}" alt="QRIS Dinamis" style="width:225px;height:225px;border-radius:10px;border:1px solid #e2e8f0;object-fit:contain;" /><div style="font-size:11px;color:#475569;margin-top:7px;">Nominal <strong>${rp(inv.amount_idr)}</strong> langsung terisi &amp; terkunci di aplikasi pembayaran kamu.</div></div>` : ''}

        <div style="margin-top:11px;padding:9px 11px;border-radius:10px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.35);font-size:11.5px;color:#a7f3d0;">
          🔄 <strong>Auto-Deteksi Aktif (tiap 3 detik):</strong> Begitu pembayaran QRIS sukses, halaman ini otomatis berubah jadi <strong>LUNAS</strong> &amp; langsung membuka akses file/iklan kamu!
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;margin-top:13px;">
        ${hasGateway ? `<a class="btn btn-emerald btn-block" style="padding:12px;" href="${esc(inv.payment_url)}" target="_blank" rel="noopener">📱 Buka / Download QRIS di Halaman Bayar ↗</a>` : ''}
        <button type="button" class="btn btn-ghost btn-block" onclick="checkOrderStatus('${esc(inv.order_id)}', true)">🔄 Cek Status Pembayaran Sekarang</button>
      </div>`;
  } else if (isSaweria) {
    step2.innerHTML = `
      <div class="invoice-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
          <span class="mono" style="font-size:12px;color:#38bdf8;font-weight:800;">🔒 SECURE GATEWAY • #${esc(inv.order_id)}</span>
          <span id="ckTimer" class="mono" style="background:rgba(245,158,11,0.18);color:#fbbf24;font-size:12px;font-weight:800;padding:3px 9px;border-radius:99px;">⏱ 15:00</span>
        </div>
        <div style="font-size:12px;color:#94a3b8;margin-bottom:10px;">Metode Terpilih: <strong style="color:#fff;">${esc(inv.payment_method_label || inv.payment_method)}</strong></div>

        <div class="copy-row">
          <div>
            <div style="font-size:11px;color:#94a3b8;">1. Nominal Pembayaran Tepat</div>
            <div class="mono" style="font-size:23px;font-weight:800;color:#34d399;">${rp(inv.amount_idr)}</div>
          </div>
          <button type="button" class="copy-btn" onclick="copyText('${inv.amount_idr}', this)">Salin Angka</button>
        </div>

        <div class="copy-row" style="border-color:rgba(56,189,248,0.45);background:rgba(56,189,248,0.10);">
          <div>
            <div style="font-size:11px;color:#bae6fd;">2. Kode Referensi Wajib (Tempel di kolom Pesan)</div>
            <div class="mono" style="font-size:19px;font-weight:800;color:#ffffff;letter-spacing:.05em;">${esc(inv.order_id)}</div>
          </div>
          <button type="button" class="copy-btn" onclick="copyText('${esc(inv.order_id)}', this)">Salin Kode</button>
        </div>

        <div style="display:flex;gap:12px;align-items:center;margin-top:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:14px;padding:12px;flex-wrap:wrap;">
          ${hasQR ? `<div style="background:#fff;padding:7px;border-radius:10px;flex-shrink:0;"><img src="${esc(inv.qr_image_url)}" alt="QR Gateway" style="width:94px;height:94px;display:block;" /></div>` : ''}
          <div style="flex:1;min-width:170px;font-size:12px;color:#cbd5e1;line-height:1.5;">
            <strong style="color:#fff;display:block;margin-bottom:3px;">Panduan Bayar 20 Detik:</strong>
            • Klik tombol hijau di bawah (Kode otomatis tersalin)<br>
            • Isi nominal <strong>${rp(inv.amount_idr)}</strong> &amp; tempel <strong>${esc(inv.order_id)}</strong> di Pesan<br>
            • Pilih <strong>QRIS / GoPay / DANA / OVO / LinkAja</strong>
          </div>
        </div>

        <div id="saweriaAutoTip" style="display:none;margin-top:10px;padding:9px 11px;border-radius:10px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.4);font-size:11.5px;color:#e0f2fe;"></div>

        <div style="margin-top:10px;padding:9px 11px;border-radius:10px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.35);font-size:11.5px;color:#a7f3d0;">
          🔄 <strong>Auto-Verify Webhook Aktif (tiap 3 detik):</strong> Begitu pembayaran sukses, halaman ini otomatis berubah jadi <strong>LUNAS</strong> &amp; langsung membuka akses file/iklan kamu!
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;margin-top:13px;">
        <button type="button" class="btn btn-emerald btn-block" style="padding:13px;font-size:14px;" onclick="openSaweriaWithAutoCopy('${esc(inv.saweria_url || inv.payment_url)}', '${esc(inv.order_id)}', this)">💳 Salin Kode &amp; Lanjut Bayar Sekarang ↗</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="checkOrderStatus('${esc(inv.order_id)}', true)">🔄 Cek Status Pembayaran Sekarang</button>
      </div>`;
  } else {
    step2.innerHTML = `
      <div class="invoice-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span class="mono" style="font-size:12px;color:#38bdf8;font-weight:700;">#${esc(inv.order_id)}</span>
          <span id="ckTimer" class="mono" style="background:rgba(245,158,11,0.18);color:#fbbf24;font-size:12px;font-weight:800;padding:3px 9px;border-radius:99px;">⏱ 15:00</span>
        </div>
        <div style="font-size:12.5px;color:#94a3b8;">Metode: <strong style="color:#fff;">${esc(inv.payment_method_label || inv.payment_method)}</strong></div>

        <div class="copy-row">
          <div>
            <div style="font-size:11px;color:#94a3b8;">Bayar / Transfer NOMINAL TEPAT ${inv.unique_code ? `(kode unik +${inv.unique_code} untuk auto-lunas!)` : ''}</div>
            <div class="mono" style="font-size:22px;font-weight:800;color:#34d399;">${rp(inv.amount_idr)}</div>
          </div>
          <button type="button" class="copy-btn" onclick="copyText('${inv.amount_idr}', this)">Salin</button>
        </div>

        ${hasQR ? `<div style="text-align:center;margin:13px 0;background:#fff;border-radius:14px;padding:14px;color:#0f172a;"><div style="font-size:12px;font-weight:800;margin-bottom:8px;">Scan QRIS — DANA • GoPay • OVO • LinkAja • Semua Bank</div><img src="${esc(inv.qr_image_url)}" alt="QRIS" style="width:215px;height:215px;border-radius:10px;border:1px solid #e2e8f0;" /></div>` : ''}
        ${hasVA ? `<div class="copy-row"><div><div style="font-size:11px;color:#94a3b8;">Nomor Virtual Account / Kode Bayar</div><div class="mono" style="font-size:17px;font-weight:800;">${esc(inv.va_number)}</div></div><button type="button" class="copy-btn" onclick="copyText('${esc(inv.va_number)}', this)">Salin</button></div>` : ''}

        <div style="margin-top:11px;padding:9px 11px;border-radius:10px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.35);font-size:11.5px;color:#a7f3d0;">
          🔄 <strong>Auto-Deteksi Aktif (tiap 3 detik):</strong> Begitu dana <strong>${rp(inv.amount_idr)}</strong> masuk, halaman ini otomatis berubah jadi <strong>LUNAS</strong> tanpa perlu refresh!
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;margin-top:13px;">
        ${hasGateway ? `<a class="btn btn-brand btn-block" href="${esc(inv.payment_url)}" target="_blank" rel="noopener">💳 Buka Halaman Bayar ${esc(inv.provider)} ↗</a>` : ''}
        ${inv.sandbox ? `<button type="button" class="btn btn-emerald btn-block" onclick="triggerMockPay('${esc(inv.order_id)}')">✅ [TEST MODE] Simulasi Auto-Lunas Sekarang</button>` : ''}
        <button type="button" class="btn btn-ghost btn-block" onclick="checkOrderStatus('${esc(inv.order_id)}', true)">🔄 Refresh Status Manual</button>
      </div>`;
  }

  // 15-minute live countdown timer
  let sec = 900;
  COUNTDOWN_TIMER = setInterval(() => {
    sec = Math.max(0, sec - 1);
    const el = document.getElementById('ckTimer');
    if (el) el.textContent = `⏱ ${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }, 1000);

  // Real-time 3-second auto-refresh polling (Kasir Auto-Lunas!)
  ACTIVE_POLL_TIMER = setInterval(() => checkOrderStatus(inv.order_id, false), 3000);
}

async function triggerMockPay(orderId) {
  const r = await fetch(`/api/payments/mock-pay/${encodeURIComponent(orderId)}`, { method: 'POST' });
  if (r.ok) { await checkOrderStatus(orderId, true); loadBootstrap(); }
}

function markCheckoutDeliveredUI(d) {
  if (ACTIVE_POLL_TIMER) clearInterval(ACTIVE_POLL_TIMER);
  if (COUNTDOWN_TIMER) clearInterval(COUNTDOWN_TIMER);
  setBrokerStep(4);
  if (CHECKOUT_CTX.type === 'product' && CHECKOUT_CTX.sku) {
    const isPass = CHECKOUT_CTX.sku === 'PACK_SULTAN_ALL_ACCESS' || Boolean(d.is_pro_pass);
    addVerifiedToken(d.license_token || '', CHECKOUT_CTX.sku, isPass, d.order_id, d.expires_at);
    renderProducts();
    if (window.KazeProServices) {
      window.KazeProServices.previewCert();
      window.KazeProServices.previewWebInvite();
      window.KazeProServices.previewBulkFrame();
    }
  }
  const isProSvc = CHECKOUT_CTX.sku && CHECKOUT_CTX.sku.startsWith('SVC_');
  const isSultanBuy = CHECKOUT_CTX.sku === 'PACK_SULTAN_ALL_ACCESS';
  const daysLeft = getProPassDaysLeft();
  document.getElementById('ckStep2').innerHTML = `
    <div style="background:var(--emerald-soft);border:1px solid #166534;padding:22px;text-align:center;">
      <div class="mono" style="font-size:11px;font-weight:700;color:#166534;letter-spacing:.12em;margin-bottom:6px;">VERIFIED PAYMENT</div>
      <h3 class="serif" style="font-size:30px;font-weight:400;color:#0e0e10;margin-bottom:6px;">${isSultanBuy ? `KazePlay Pro Pass Aktif (${daysLeft} Hari)` : 'Pembayaran Lunas.'}</h3>
      <p style="font-size:13px;color:#166534;margin-bottom:14px;">Order <code>${esc(d.order_id)}</code> terverifikasi — seluruh akses tanpa watermark telah terbuka.</p>
      ${isSultanBuy ? `<div style="background:#fff;border:1px solid var(--line);padding:12px;margin-bottom:14px;text-align:left;font-size:12px;color:#0e0e10;"><strong>Simpan Kode Pro Pass kamu (berlaku 30 hari di HP &amp; Laptop):</strong><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;"><code class="mono" style="font-size:15px;font-weight:800;">${esc(d.order_id)}</code><button type="button" class="copy-btn" onclick="copyText('${esc(d.order_id)}', this)">Salin Kode</button></div></div>` : ''}
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${CHECKOUT_CTX.type === 'product' && CHECKOUT_CTX.sku && !isProSvc ? `<button type="button" class="btn btn-primary btn-block" onclick="closeCheckout(); openStudioEditor('${esc(CHECKOUT_CTX.sku)}');">Buka Studio HD Tanpa Watermark &amp; Export</button>` : ''}
        ${isProSvc ? `<button type="button" class="btn btn-primary btn-block" onclick="closeCheckout(); switchTab('layanan');">Kembali ke Otomatisasi Pro &amp; Download</button>` : ''}
        ${d.download_url ? `<a class="btn btn-emerald btn-block" href="${esc(d.download_url)}">Download Bundel Lengkap (.ZIP + PPTX)</a>` : (CHECKOUT_CTX.type === 'ad' ? '<div style="font-weight:700;color:#166534;font-size:13px;">Kampanye langsung didistribusikan ke jaringan media KAZEPLAY.</div>' : '')}
        <button type="button" class="btn btn-ghost btn-block" onclick="closeCheckout()">Tutup</button>
      </div>
    </div>`;
}

async function checkOrderStatus(orderId, manualClick) {
  try {
    let r = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
    if (r.status === 404) r = await fetch(`/api/checkout?order_id=${encodeURIComponent(orderId)}`);
    const d = await r.json();
  if (d.status === 'PAID' || d.status === 'DELIVERED') {
      markCheckoutDeliveredUI(d);
    } else if (d.status === 'REJECTED') {
      if (ACTIVE_POLL_TIMER) clearInterval(ACTIVE_POLL_TIMER);
      const pm = document.getElementById('ckProofMsg');
      if (pm) { pm.style.color = '#fca5a5'; pm.textContent = d.error || 'Bukti transfer ditolak oleh Admin. Hubungi kazeplayid@gmail.com.'; }
      const pb = document.getElementById('ckProofBtn');
      if (pb) { pb.disabled = false; pb.textContent = 'Unggah Ulang Bukti Transfer'; }
    } else if (manualClick) {
      alert(`Status ${orderId}: ${d.status || 'PENDING'}. Pastikan transfer nominal tepat & sudah unggah bukti transfer ya.`);
    }
  } catch (_) {}
}

function closeCheckout() {
  if (ACTIVE_POLL_TIMER) clearInterval(ACTIVE_POLL_TIMER);
  if (COUNTDOWN_TIMER) clearInterval(COUNTDOWN_TIMER);
  document.getElementById('checkoutModal').classList.remove('open');
}

// === LIVE VIRAL TREND RESEARCHER INDONESIA ===
async function loadLiveTrends() {
  const mount = document.getElementById('liveTrendsGrid');
  const badge = document.getElementById('trendsSyncBadge');
  if (!mount) return;
  try {
    const r = await fetch('/api/trends');
    if (r.ok) {
      const data = await r.json();
      LIVE_TRENDS = Array.isArray(data.drops) ? data.drops : [];
      if (badge) {
        const srcs = (data.sources_ok || []).length;
        badge.textContent = data.live ? `● LIVE (${srcs} Feed Indonesia Aktif)` : '● Edisi Kurasi Editorial';
      }
      renderLiveTrends();
      return;
    }
  } catch (_) {}
  if (badge) badge.textContent = '● Offline Fallback';
}

function updateSultanNavUI() {
  const btns = [document.getElementById('sultanNavBtn'), document.getElementById('sultanNavBtnMob')].filter(Boolean);
  if (!btns.length) return;
  const active = hasActiveProPass();
  const left = active ? getProPassDaysLeft() : 0;
  btns.forEach((btn) => {
    btn.classList.toggle('is-active', active);
    btn.textContent = active ? `★ Pro · ${left}Hr` : '★ Pro Pass';
  });
}

function openSultanPassModal() {
  const saved = localStorage.getItem('kp_sultan_order_id') || '';
  const inp = document.getElementById('sultanOrderInput');
  if (inp && saved && !inp.value) inp.value = saved;
  const msg = document.getElementById('sultanVerifyMsg');
  if (msg) {
    if (hasActiveProPass()) {
      msg.style.color = 'var(--emerald)';
      msg.textContent = `KazePlay Pro Pass aktif di perangkat ini (sisa ${getProPassDaysLeft()} hari).`;
    } else {
      msg.textContent = '';
    }
  }
  document.getElementById('sultanModal').classList.add('open');
}

function closeSultanPassModal() {
  document.getElementById('sultanModal').classList.remove('open');
}

async function verifySultanPass(silent) {
  const inp = document.getElementById('sultanOrderInput');
  const msg = document.getElementById('sultanVerifyMsg');
  const btn = document.getElementById('sultanVerifyBtn');
    const rawOid = ((silent ? localStorage.getItem('kp_sultan_order_id') : inp?.value) || '').trim();
  const oid = rawOid.startsWith('KAZE1.') ? rawOid : rawOid.toUpperCase();
  if (!oid || oid.length < 6) {
    if (!silent && msg) { msg.style.color = 'var(--rose)'; msg.textContent = 'Masukkan Kode Order lunas yang valid (contoh: KP261221XXXXXX).'; }
    return;
  }
  if (!silent && btn) { btn.disabled = true; btn.textContent = 'Memverifikasi ke server pembayaran...'; }
  try {
    const r = await fetch(`/api/checkout?action=pro-pass&order_id=${encodeURIComponent(oid)}`);
    const d = await r.json();
    if (r.ok && d && (d.status === 'PAID' || d.status === 'DELIVERED')) {
      if (d.expired) {
        VERIFIED_SKUS.delete('PACK_SULTAN_ALL_ACCESS');
        VERIFIED_PRO_PASS_EXP_MS = 0;
        localStorage.removeItem('kp_pro_pass_expires_at');
        updateSultanNavUI();
        renderProducts();
        if (!silent && msg) { msg.style.color = 'var(--rose)'; msg.textContent = d.error || 'Masa aktif KazePlay Pro Pass (30 hari) telah berakhir. Silakan perpanjang Rp 49.000 / 30 hari.'; }
      } else if (d.is_pro_pass || d.is_sultan || d.unlocked_sku === 'PACK_SULTAN_ALL_ACCESS') {
        addVerifiedToken(d.license_token || '', 'PACK_SULTAN_ALL_ACCESS', true, oid, d.expires_at);
        renderProducts();
        const left = d.days_remaining || getProPassDaysLeft();
        if (!silent && msg) { msg.style.color = 'var(--emerald)'; msg.textContent = `KazePlay Pro Pass aktif (${oid}) — sisa ${left} hari. Token lisensi HMAC-SHA256 tersinkronisasi.`; }
      } else if (d.unlocked_sku) {
        addVerifiedToken(d.license_token || '', d.unlocked_sku, false, oid, d.expires_at);
        renderProducts();
        if (!silent && msg) { msg.style.color = 'var(--emerald)'; msg.textContent = `Akses produk ${d.unlocked_sku} berhasil dipulihkan & diverifikasi kriptografi.`; }
      } else if (!silent && msg) {
        msg.style.color = 'var(--emerald)'; msg.textContent = `Order ${oid} terkonfirmasi LUNAS.`;
      }
    } else if (!silent && msg) {
      msg.style.color = 'var(--rose)'; msg.textContent = (d && d.error) || 'Kode Order belum berstatus LUNAS atau tidak ditemukan.';
    }
  } catch (_) {
    if (!silent && msg) { msg.style.color = 'var(--rose)'; msg.textContent = 'Gagal menghubungi server verifikasi. Coba lagi.'; }
  } finally {
    if (!silent && btn) { btn.disabled = false; btn.textContent = 'Verifikasi & Sinkronkan Akses 30 Hari'; }
  }
}

function renderLiveTrends() {
  const mount = document.getElementById('liveTrendsGrid');
  if (!mount || !LIVE_TRENDS.length) return;
  mount.innerHTML = LIVE_TRENDS.slice(0, 4).map((t) => {
    const cleanHead = (t.design_title || t.topic || '').replace(/\n/g, ' ').replace(/\s*[&|/-]\s*$/, '');
    return `
    <button type="button" class="trend-card" onclick="openTrendDropInStudio('${esc(t.id)}')">
      <div class="trend-thumb" oncontextmenu="return false;">
        <img src="${esc(t.artwork_url || '/assets/trends/trend_indie_film_dusk.webp')}" alt="${esc(t.topic || '')}" loading="lazy" draggable="false" />
        <div class="trend-wm-mesh" aria-hidden="true"></div>
      </div>
      <div class="trend-body">
        <div>
          <div class="trend-cat">${esc(t.category_label || 'TREN INDONESIA')} · ${esc(t.theme_mood || '35mm')}</div>
          <div class="trend-title" style="margin-top:6px;">${esc(cleanHead)}</div>
          <div class="trend-sub" style="margin-top:6px;">${esc((t.topic || '').slice(0, 74))}</div>
        </div>
        <div class="trend-foot">
          <span style="color:var(--muted);">Tema Otomatis</span>
          <span>Edit Studio ↗</span>
        </div>
      </div>
    </button>
  `;
  }).join('');
}

function openTrendDropInStudio(trendId) {
  const drop = LIVE_TRENDS.find((t) => t.id === trendId);
  if (!drop) return;
  openStudioEditor(drop.target_sku || 'PACK_NEWYEAR_2027');
  setTimeout(() => {
    CURRENT_STUDIO_CUSTOM_ARTWORK = drop.artwork_url || '';
    CURRENT_STUDIO_CUSTOM_LIGHT = typeof drop.is_light === 'boolean' ? drop.is_light : null;
    CURRENT_STUDIO_LAYOUT_MODE = drop.layout_mode || 'auto';
    const fSel = document.getElementById('edFont');
    if (fSel && drop.font_style) fSel.value = drop.font_style;
    const bEl = document.getElementById('edBadge'); if (bEl) bEl.value = drop.design_badge || 'LIVE TREND DROP';
    const tEl = document.getElementById('edTitle'); if (tEl) tEl.value = drop.design_title || drop.topic;
    const sEl = document.getElementById('edSub'); if (sEl) sEl.value = drop.design_sub || '';
    const cEl = document.getElementById('edCta'); if (cEl) cEl.value = drop.design_cta || 'COBA SEKARANG';
    const brEl = document.getElementById('edBrand'); if (brEl) brEl.value = drop.design_brand || '@brandkamu.id';
    if (drop.accent_hex) CURRENT_STUDIO_ACCENT = drop.accent_hex;
    rerenderStudioCanvas();
  }, 60);
}

function applyInitialHash() {
  const h = (window.location.hash || '').toLowerCase();
  if (h === '#tab-layanan') {
    switchTab('layanan', false);
  } else if (h === '#vaultband') {
    setTimeout(() => document.getElementById('vaultBand')?.scrollIntoView({ behavior: 'smooth' }), 350);
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const activateTok = (params.get('activate') || '').trim();
    if (activateTok && activateTok.startsWith('KAZE1.')) {
      // Immediately strip token from URL bar so it isn't leaked in history or screenshots
      try {
        params.delete('activate');
        const cleanQs = params.toString();
        window.history.replaceState({}, document.title, window.location.pathname + (cleanQs ? '?' + cleanQs : '') + (window.location.hash || ''));
      } catch (_) {}
      fetch(`/api/checkout?order_id=${encodeURIComponent(activateTok)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d && d.ok && d.status === 'PAID') {
            const isPass = Boolean(d.is_pro_pass || d.is_sultan || d.unlocked_sku === 'PACK_SULTAN_ALL_ACCESS' || d.unlocked_sku === 'PACK_AGENCY_WHITELABEL');
            addVerifiedToken(d.license_token || activateTok, d.unlocked_sku || d.sku_or_pkg, isPass, d.order_id, d.expires_at);
            renderProducts();
            if (window.KazeProServices) {
              window.KazeProServices.previewCert();
              window.KazeProServices.previewWebInvite();
              window.KazeProServices.previewBulkFrame();
            }
            if (typeof window.showReceipt3D === 'function') {
              window.showReceipt3D({
                order_id: d.order_id,
                item_name: d.unlocked_sku || d.sku_or_pkg,
                export_seal: d.export_seal,
              }, false);
            }
          }
        })
        .catch(() => {});
    }
    const openSku = params.get('open');
    if (openSku) {
      const tryOpen = (tries) => {
        if (BOOTSTRAP && Array.isArray(BOOTSTRAP.products) && BOOTSTRAP.products.length) {
          openStudioEditor(openSku.trim().toUpperCase());
        } else if (tries > 0) {
          setTimeout(() => tryOpen(tries - 1), 220);
        }
      };
      setTimeout(() => tryOpen(15), 200);
    }
  } catch (_) {}
}

initAntiCopyShield();
initCatalogWatermarkObserver();
initScrollChoreography();
updateSultanNavUI();
verifyStoredLicensesOnBoot();
loadBootstrap();
loadLiveTrends();
applyInitialHash();
setTimeout(() => { if (window.KazeProServices) { window.KazeProServices.previewCert(); window.KazeProServices.previewBulkFrame(); } }, 400);
