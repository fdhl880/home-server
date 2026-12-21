// KazePlay Studio v5 — 18+ Photorealistic Templates, Canva-Style In-Web Editor,
// Broker-Style Auto-Mutation Cashier Checkout (3-sec auto-lunas!), & All-Media Ad Studio.
let BOOTSTRAP = null;
let LIVE_TRENDS = [];
let ACTIVE_CAT = 'ALL';
let CURRENT_STUDIO_SKU = null;
let CURRENT_STUDIO_RATIO = 'feed';
let CURRENT_STUDIO_ACCENT = '#D4AF37';
let CURRENT_STUDIO_LOGO = '';
let CURRENT_STUDIO_CUSTOM_ARTWORK = '';
let CURRENT_STUDIO_CUSTOM_LIGHT = null;
let UNLOCKED_SKUS = new Set(JSON.parse(localStorage.getItem('kp_unlocked_skus') || '["PACK_FREE_STARTER"]'));
UNLOCKED_SKUS.add('PACK_FREE_STARTER');
const PRO_PASS_DAYS = 30;
const PRO_PASS_MS = PRO_PASS_DAYS * 86400 * 1000;

function getProPassExpiryMs() {
  const raw = localStorage.getItem('kp_pro_pass_expires_at') || '';
  const n = Number(raw);
  if (!Number.isNaN(n) && n > 1e11) return n;
  if (raw) {
    const p = Date.parse(raw);
    if (!Number.isNaN(p)) return p;
  }
  return 0;
}

function hasActiveProPass() {
  if (!UNLOCKED_SKUS.has('PACK_SULTAN_ALL_ACCESS')) return false;
  const exp = getProPassExpiryMs();
  if (exp > 0 && Date.now() > exp) {
    UNLOCKED_SKUS.delete('PACK_SULTAN_ALL_ACCESS');
    localStorage.setItem('kp_unlocked_skus', JSON.stringify([...UNLOCKED_SKUS]));
    return false;
  }
  return true;
}

function getProPassDaysLeft() {
  if (!hasActiveProPass()) return 0;
  const exp = getProPassExpiryMs();
  if (!exp) return PRO_PASS_DAYS;
  return Math.max(1, Math.ceil((exp - Date.now()) / 86400000));
}

function grantProPass(orderId, expiresAtIsoOrMs) {
  let expMs = 0;
  if (typeof expiresAtIsoOrMs === 'number' && expiresAtIsoOrMs > 0) {
    expMs = expiresAtIsoOrMs > 1e12 ? expiresAtIsoOrMs : expiresAtIsoOrMs * 1000;
  } else if (typeof expiresAtIsoOrMs === 'string' && expiresAtIsoOrMs) {
    const p = Date.parse(expiresAtIsoOrMs);
    if (!Number.isNaN(p)) expMs = p;
  }
  if (!expMs) expMs = Date.now() + PRO_PASS_MS;
  UNLOCKED_SKUS.add('PACK_SULTAN_ALL_ACCESS');
  (BOOTSTRAP?.products || []).forEach((p) => UNLOCKED_SKUS.add(p.sku));
  if (orderId) localStorage.setItem('kp_sultan_order_id', orderId);
  localStorage.setItem('kp_pro_pass_expires_at', String(expMs));
  localStorage.setItem('kp_unlocked_skus', JSON.stringify([...UNLOCKED_SKUS]));
  updateSultanNavUI();
}

function isSkuUnlocked(sku, priceIdr) {
  if (Number(priceIdr) === 0 || sku === 'PACK_FREE_STARTER') return true;
  if (hasActiveProPass()) return true;
  return UNLOCKED_SKUS.has(sku) && sku !== 'PACK_SULTAN_ALL_ACCESS';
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

function switchTab(tab) {
  document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.section').forEach((s) => s.classList.toggle('active', s.id === 'tab-' + tab));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function scrollToCatalog() {
  switchTab('katalog');
  document.getElementById('tab-katalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
document.querySelectorAll('.nav-tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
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
          live.products = (live.products && live.products.length >= 15 ? live.products : stc.products).map((p) => ({
            ...(artMap[p.sku] || {}),
            ...p,
            artwork: p.artwork || (artMap[p.sku] && artMap[p.sku].artwork) || '/assets/templates/tpl_newyear_2027.webp',
            light: typeof p.light === 'boolean' ? p.light : Boolean(artMap[p.sku]?.light),
          }));
          live.indonesia_events = live.indonesia_events || stc.indonesia_events;
          live.ad_showcase_samples = live.ad_showcase_samples || stc.ad_showcase_samples;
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

  renderProducts();
  renderAdPackages();
  renderAdShowcase();
  updateAdPreview();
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
    worksheet: '📄 Worksheet A4',
    cv_ats: '📋 CV ATS HRD',
    budget_planner: '💰 Budget Planner',
    wedding_invite: '💍 Undangan Digital',
    menu_pricelist: '☕ Pricelist & Menu',
    esports_hud: '🎮 Esports HUD',
    commerce_frame: '🛒 Bingkai Shopee/Live',
    thumbnail_creator: '🎬 Thumbnail 16:9',
    proposal_deck: '📊 Slide PPT / Deck',
    sultan_bundle: '🔥 37-in-1 Sultan',
    editorial_event: '🎨 HD Event Studio',
  };

  const HERO_SOCIAL_PREVIEWS = {
    PACK_SULTAN_ALL_ACCESS: '/assets/social/promo_sultan.jpg',
    PACK_FREE_STARTER: '/assets/social/promo_launch.jpg',
    PACK_NEWYEAR_2027: '/assets/social/promo_newyear.jpg',
    PACK_RAMADHAN_2027: '/assets/social/promo_ramadhan.jpg',
    PACK_UMKM_CAFE: '/assets/social/promo_umkm.jpg',
    PACK_ESPORTS_TOURNEY: '/assets/social/promo_esports.jpg',
  };

  grid.innerHTML = prods.map((p, idx) => {
    const isWeb = p.category === 'WEBSITE_TEMPLATE';
    const def = window.KazeStudio.DEFAULTS[p.sku] || { archetype: 'editorial_event', badge: p.format_label.slice(0, 30), title: p.name.split('—')[0], sub: p.description };
    const archTag = isWeb ? 'WEB BUILDER' : (ARCH_LABELS[def.archetype] || 'EDITORIAL').replace(/^[^\w\s]+\s*/, '');
    const discPct = p.original_price_idr > p.price_idr ? Math.round((1 - p.price_idr / p.original_price_idr) * 100) : 0;
    const isFree = Number(p.price_idr) === 0;
    const isProPassSku = p.sku === 'PACK_SULTAN_ALL_ACCESS';
    const isUnlocked = isSkuUnlocked(p.sku, p.price_idr);

    const directPreview = HERO_SOCIAL_PREVIEWS[p.sku];
    let overlayHtml = '';
    if (!directPreview) {
      const cleanTitle = (isWeb ? p.name.replace('Template Website ', '') : def.title).replace(/\n/g, ' ');
      const kicker = (isWeb ? 'WEBSITE LIVE' : def.badge).slice(0, 28).toUpperCase();
      if (['esports_hud', 'commerce_frame', 'thumbnail_creator'].includes(def.archetype) || p.sku === 'PACK_MERDEKA_82' || p.sku === 'PACK_PENSI_PEMUDA') {
        overlayHtml = `<div class="p-ed-brutal"><span class="ed-k">${esc(kicker)}</span><div class="ed-t">${esc(cleanTitle)}</div></div>`;
      } else if (['wedding_invite', 'menu_pricelist'].includes(def.archetype) || p.sku === 'PACK_LEBARAN_2027' || p.sku === 'PACK_KARTINI_GURU_IBU' || p.sku === 'PACK_BEAUTY_SKINCARE') {
        overlayHtml = `<div class="p-ed-kinfolk"><div class="ed-k">${esc(kicker)}</div><div class="ed-t">${esc(cleanTitle)}</div></div>`;
      } else if (['cv_ats', 'worksheet', 'budget_planner', 'proposal_deck'].includes(def.archetype) || isWeb || p.light) {
        overlayHtml = `<div class="p-ed-apple"><div class="ed-k">${esc(kicker)}</div><div class="ed-t">${esc(cleanTitle)}</div></div>`;
      } else {
        overlayHtml = `<div class="p-ed-a24"><div class="ed-k">${esc(kicker)}</div><div class="ed-t">${esc(cleanTitle)}</div></div>`;
      }
    }

    const metaBadge = isProPassSku ? 'PRO PASS · 30 HARI' : (isFree ? 'STARTER GRATIS' : esc(archTag));
    return `
      <article class="p-card ${p.is_event_hero ? 'hero-pick' : ''}">
        <div>
          <div class="p-art-wrap" onclick="openStudioEditor('${esc(p.sku)}')">
            <img src="${esc(directPreview || p.artwork)}" alt="${esc(p.name)}" loading="lazy" />
            ${overlayHtml}
          </div>
          <div class="p-body">
            <div class="p-meta-top">
              <span>${metaBadge}</span>
              <span class="${isUnlocked ? 'p-status-ok' : ''}">${isUnlocked ? (isFree ? 'GRATIS' : 'TERBUKA ✓') : 'EDIT DI BROWSER ↗'}</span>
            </div>
            <h3>${esc(p.name)}</h3>
            <p class="p-desc">${esc(p.description)}</p>
          </div>
        </div>
        <div class="p-footer">
          <div class="p-price-row">
            <div><span class="p-price" style="${isFree ? 'color:var(--emerald);' : ''}">${isFree ? 'Rp 0' : rp(p.price_idr)}${isProPassSku ? '<span style="font-size:12px;font-weight:500;color:var(--muted);"> / 30 hr</span>' : ''}</span><span class="p-strike">${rp(p.original_price_idr)}</span></div>
            ${isFree ? '<span class="p-disc">FREE</span>' : (discPct ? `<span class="p-disc">-${discPct}%</span>` : '')}
          </div>
          <div class="p-actions">
            <button type="button" class="btn btn-ghost" style="padding:9px 10px;font-size:12px;" onclick="openStudioEditor('${esc(p.sku)}')">Edit Studio</button>
            <button type="button" class="btn ${isFree ? 'btn-emerald' : 'btn-primary'}" style="padding:9px 10px;font-size:12px;" onclick="${isFree ? `openStudioEditor('${esc(p.sku)}')` : `openProductCheckout('${esc(p.sku)}')`}">${isFree ? 'Pakai Gratis' : (isUnlocked ? 'Export HD' : (isProPassSku ? 'Aktifkan 30 Hr' : 'Beli Kit'))}</button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

// === CANVA-STYLE IN-WEBSITE STUDIO EDITOR ===
function openStudioEditor(sku) {
  const prod = (BOOTSTRAP?.products || []).find((p) => p.sku === sku);
  if (!prod) return;
  CURRENT_STUDIO_SKU = sku;
  CURRENT_STUDIO_RATIO = 'feed';
  CURRENT_STUDIO_LOGO = '';
  CURRENT_STUDIO_CUSTOM_ARTWORK = '';
  CURRENT_STUDIO_CUSTOM_LIGHT = null;
  const isWeb = prod.category === 'WEBSITE_TEMPLATE';
  const unlocked = isSkuUnlocked(sku, prod.price_idr);

  document.getElementById('stTitleTop').textContent = prod.name;
  document.getElementById('stBadgeTop').textContent = isWeb ? 'LIVE WEBSITE BUILDER — EDIT DI TEMPAT' : 'CANVA-STYLE HD GRAPHIC STUDIO — EDIT DI TEMPAT';
  document.getElementById('stGraphicWrap').style.display = isWeb ? 'none' : 'grid';
  document.getElementById('stWebWrap').style.display = isWeb ? 'grid' : 'none';

  const topBtn = document.getElementById('stUnlockOrDownloadBtn');
  topBtn.textContent = unlocked
    ? (isWeb ? '⬇️ Download Website HTML Siap Online' : '⬇️ Download PNG HD (Tanpa Watermark)')
    : `💳 Beli ${rp(prod.price_idr)} & Hapus Watermark`;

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
    if (fmtSel) { fmtSel.style.display = 'inline-block'; fmtSel.value = uiCfg.defaultExport || 'png'; }
    document.getElementById('edRatioPills').innerHTML = uiCfg.ratios.map(
      (r) => `<button type="button" class="r-pill ${r.id === CURRENT_STUDIO_RATIO ? 'active' : ''}" data-ratio="${r.id}" onclick="setStudioRatio('${r.id}')">${esc(r.label)}</button>`
    ).join('');

    document.getElementById('edBadge').value = def.badge;
    document.getElementById('edTitle').value = def.title;
    document.getElementById('edSub').value = def.sub;
    document.getElementById('edCta').value = def.cta;
    document.getElementById('edBrand').value = def.brand;
    document.getElementById('edFont').value = def.font || 'serif';
    document.getElementById('edSize').value = arch === 'cv_ats' || arch === 'budget_planner' ? 58 : 72;
    document.getElementById('edGlass').value = 78;
    document.getElementById('edLogoFile').value = '';
    const laySel = document.getElementById('edLayoutMode');
    if (laySel) laySel.value = 'auto';
    const artSel = document.getElementById('edArtwork');
    if (artSel && window.KazeStudio.ARTWORKS) {
      artSel.innerHTML = window.KazeStudio.ARTWORKS.map((a, idx) => `<option value="${idx}">${esc(a.label)}</option>`).join('');
      artSel.value = '0';
    }
    CURRENT_STUDIO_ACCENT = def.accent || prod.accent_color || '#D4AF37';
    document.getElementById('edSwatches').innerHTML = ACCENT_SWATCHES.map(
      (c) => `<span class="swatch" style="background:${c};" onclick="CURRENT_STUDIO_ACCENT='${c}'; rerenderStudioCanvas();"></span>`
    ).join('');
    rerenderStudioCanvas();
  }

  document.getElementById('studioModal').classList.add('open');
}

function setStudioRatio(ratio) {
  CURRENT_STUDIO_RATIO = ratio;
  document.querySelectorAll('#edRatioPills .r-pill').forEach((b) => b.classList.toggle('active', b.dataset.ratio === ratio));
  rerenderStudioCanvas();
}

function handleStudioLogo(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (e) => { CURRENT_STUDIO_LOGO = e.target.result; rerenderStudioCanvas(); };
  r.readAsDataURL(f);
}

function randomizeStudioLook() {
  const laySel = document.getElementById('edLayoutMode');
  const artSel = document.getElementById('edArtwork');
  const fontSel = document.getElementById('edFont');
  const layouts = ['apple_minimal', 'a24_cinema', 'kinfolk_paper', 'vct_brutalist', 'linear_dark', 'swiss', 'magazine', 'bento', 'split'];
  if (laySel) laySel.value = layouts[Math.floor(Math.random() * layouts.length)];
  if (artSel && window.KazeStudio.ARTWORKS) {
    artSel.value = String(Math.floor(Math.random() * window.KazeStudio.ARTWORKS.length));
  }
  if (fontSel) {
    const fonts = ['serif', 'bold', 'impact', 'clean'];
    fontSel.value = fonts[Math.floor(Math.random() * fonts.length)];
  }
  CURRENT_STUDIO_ACCENT = ACCENT_SWATCHES[Math.floor(Math.random() * ACCENT_SWATCHES.length)];
  rerenderStudioCanvas();
}

function rerenderStudioCanvas() {
  const prod = (BOOTSTRAP?.products || []).find((p) => p.sku === CURRENT_STUDIO_SKU);
  if (!prod) return;
  const def = window.KazeStudio.DEFAULTS[CURRENT_STUDIO_SKU] || {};
  const isUnlocked = isSkuUnlocked(CURRENT_STUDIO_SKU, prod.price_idr);
  const artIdx = Number(document.getElementById('edArtwork')?.value || 0);
  const artPick = (window.KazeStudio.ARTWORKS && window.KazeStudio.ARTWORKS[artIdx]) || null;
  const chosenArtwork = (artPick && artPick.src) ? artPick.src : (CURRENT_STUDIO_CUSTOM_ARTWORK || prod.artwork);
  const chosenLight = (artPick && artPick.light !== null)
    ? Boolean(artPick.light)
    : (CURRENT_STUDIO_CUSTOM_LIGHT !== null ? Boolean(CURRENT_STUDIO_CUSTOM_LIGHT) : Boolean(prod.light));
  window.KazeStudio.renderToCanvas(document.getElementById('studioCanvas'), {
    sku: CURRENT_STUDIO_SKU,
    archetype: def.archetype || 'editorial_event',
    layoutMode: document.getElementById('edLayoutMode')?.value || 'auto',
    monogram: def.monogram || '',
    artwork: chosenArtwork,
    light: chosenLight,
    ratio: CURRENT_STUDIO_RATIO,
    badge: document.getElementById('edBadge').value,
    title: document.getElementById('edTitle').value,
    sub: document.getElementById('edSub').value,
    cta: document.getElementById('edCta').value,
    brand: document.getElementById('edBrand').value,
    font: document.getElementById('edFont').value,
    titleSize: Number(document.getElementById('edSize').value || 72),
    glassOpacity: Number(document.getElementById('edGlass').value || 78) / 100,
    accent: CURRENT_STUDIO_ACCENT,
    logoDataUrl: CURRENT_STUDIO_LOGO,
    unlocked: isUnlocked,
  });
}

function getWebBuilderConfig() {
  return {
    siteName: document.getElementById('wbName').value,
    tagline: document.getElementById('wbTag').value,
    whatsapp: document.getElementById('wbWa').value,
    accent: document.getElementById('wbAccent').value,
    item1: document.getElementById('wbItem1').value, price1: document.getElementById('wbPrice1').value,
    item2: document.getElementById('wbItem2').value, price2: document.getElementById('wbPrice2').value,
    item3: document.getElementById('wbItem3').value, price3: document.getElementById('wbPrice3').value,
  };
}

function rerenderWebBuilder() {
  const html = window.KazeStudio.buildEditableWebsiteHTML(CURRENT_STUDIO_SKU, getWebBuilderConfig());
  document.getElementById('wbLiveFrame').srcdoc = html;
}

function setWebPreviewWidth(w) {
  document.getElementById('wbLiveFrame').style.width = w;
  document.getElementById('wbDeskBtn').classList.toggle('active', w === '100%');
  document.getElementById('wbMobBtn').classList.toggle('active', w !== '100%');
}

function proceedFromEditorToPay() {
  const prod = (BOOTSTRAP?.products || []).find((p) => p.sku === CURRENT_STUDIO_SKU);
  if (!prod) return;
  const isUnlocked = isSkuUnlocked(CURRENT_STUDIO_SKU, prod.price_idr);
  if (isUnlocked) {
    if (prod.category === 'WEBSITE_TEMPLATE') {
      const html = window.KazeStudio.buildEditableWebsiteHTML(CURRENT_STUDIO_SKU, getWebBuilderConfig());
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      a.download = `KazePlay_${CURRENT_STUDIO_SKU}_index.html`;
      a.click();
    } else {
      const c = document.getElementById('studioCanvas');
      const fmt = (document.getElementById('edExportFmt')?.value || 'png').toLowerCase();
      const base = `KazePlay_${CURRENT_STUDIO_SKU}_${CURRENT_STUDIO_RATIO}`;
      const a = document.createElement('a');
      if (fmt === 'pdf') {
        a.href = URL.createObjectURL(window.KazeStudio.canvasToPdfBlob(c));
        a.download = `${base}.pdf`;
      } else if (fmt === 'jpg') {
        a.href = c.toDataURL('image/jpeg', 0.94);
        a.download = `${base}.jpg`;
      } else if (fmt === 'svg') {
        a.href = URL.createObjectURL(window.KazeStudio.canvasToSvgBlob(c, prod.name));
        a.download = `${base}.svg`;
      } else if (fmt === 'html') {
        a.href = URL.createObjectURL(window.KazeStudio.canvasToDocHtmlBlob(c, prod.name));
        a.download = `${base}_print.html`;
      } else {
        a.href = c.toDataURL('image/png');
        a.download = `${base}.png`;
      }
      a.click();
    }
    return;
  }
  closeStudioEditor();
  openProductCheckout(CURRENT_STUDIO_SKU);
}

window.isServiceUnlocked = function (sku) {
  return hasActiveProPass() || UNLOCKED_SKUS.has(sku);
};
function switchProSub(id, btn) {
  document.querySelectorAll('.pro-pane').forEach((el) => (el.style.display = el.id === 'pro-' + id ? 'block' : 'none'));
  document.querySelectorAll('#proSvcTabs .f-pill').forEach((b) => b.classList.toggle('active', b === btn));
  if (window.KazeProServices) {
    if (id === 'cert') window.KazeProServices.previewCert();
    if (id === 'invite') window.KazeProServices.previewWebInvite();
    if (id === 'bulkframe') window.KazeProServices.previewBulkFrame();
  }
}

function closeStudioEditor() { document.getElementById('studioModal').classList.remove('open'); }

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
  const list = BOOTSTRAP?.ad_showcase_samples || [];
  document.getElementById('adShowcaseGrid').innerHTML = list.map((ad) => `
    <div class="ad-demo-card">
      <div class="ad-demo-visual">
        <img src="${esc(ad.artwork)}" alt="${esc(ad.title)}" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,23,42,0.15) 0%,rgba(15,23,42,0.88) 100%);padding:16px;display:flex;flex-direction:column;justify-content:flex-end;color:#fff;">
          <span style="font-size:10px;font-weight:800;color:#fde047;">SPONSORED • ${esc(ad.brand)} • ${esc(ad.reach_est)}</span>
          <div style="font-size:16px;font-weight:800;line-height:1.2;margin-top:3px;">${esc(ad.title)}</div>
        </div>
      </div>
      <div style="padding:14px 16px;">
        <p style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px;">${esc(ad.body)}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <span style="font-size:11.5px;font-weight:800;color:var(--emerald);">👆 ${ad.clicks} klik terlacak (/r/${esc(ad.campaign_id)})</span>
          <span style="font-size:11px;color:var(--muted);">Status: SELESAI TAYANG ✓</span>
        </div>
        <div class="media-pills">${(ad.channels || []).map((c) => `<span class="m-pill">${esc(c)}</span>`).join('')}</div>
      </div>
    </div>`).join('');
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
  const img = UPLOADED_BANNER_LOCAL || '/assets/templates/tpl_harbolnas_sale.webp';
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
  if (isSkuUnlocked(sku, prod.price_idr) && sku !== 'PACK_SULTAN_ALL_ACCESS') { openStudioEditor(sku); return; }
  CHECKOUT_CTX = { type: 'product', sku: prod.sku, pkg: null, basePrice: prod.price_idr, itemName: prod.name, adPayload: null };
  document.getElementById('ckPromoCode').value = sku === 'PACK_SULTAN_ALL_ACCESS' ? '' : (BOOTSTRAP?.active_event?.promo_code || '');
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
    if (CHECKOUT_CTX.sku === 'PACK_SULTAN_ALL_ACCESS') {
      grantProPass(d.order_id, d.expires_at);
    } else {
      UNLOCKED_SKUS.add(CHECKOUT_CTX.sku);
      localStorage.setItem('kp_unlocked_skus', JSON.stringify([...UNLOCKED_SKUS]));
    }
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
      <h3 class="serif" style="font-size:30px;font-weight:400;color:#0e0e10;margin-bottom:6px;">${isSultanBuy ? `Kaze Pro Pass Aktif (${daysLeft} Hari)` : 'Pembayaran Lunas.'}</h3>
      <p style="font-size:13px;color:#166534;margin-bottom:14px;">Order <code>${esc(d.order_id)}</code> terverifikasi — seluruh akses tanpa watermark telah terbuka.</p>
      ${isSultanBuy ? `<div style="background:#fff;border:1px solid var(--line);padding:12px;margin-bottom:14px;text-align:left;font-size:12px;color:#0e0e10;"><strong>Simpan Kode Pro Pass kamu (berlaku 30 hari di HP &amp; Laptop):</strong><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;"><code class="mono" style="font-size:15px;font-weight:800;">${esc(d.order_id)}</code><button type="button" class="copy-btn" onclick="copyText('${esc(d.order_id)}', this)">Salin Kode</button></div></div>` : ''}
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${CHECKOUT_CTX.type === 'product' && CHECKOUT_CTX.sku && !isProSvc ? `<button type="button" class="btn btn-primary btn-block" onclick="closeCheckout(); openStudioEditor('${esc(CHECKOUT_CTX.sku)}');">Buka Studio HD Tanpa Watermark &amp; Export</button>` : ''}
        ${isProSvc ? `<button type="button" class="btn btn-primary btn-block" onclick="closeCheckout(); switchTab('layanan');">Kembali ke Otomatisasi Pro &amp; Download</button>` : ''}
        ${d.download_url ? `<a class="btn btn-emerald btn-block" href="${esc(d.download_url)}">Download Bundel Lengkap (.ZIP + PPTX)</a>` : (CHECKOUT_CTX.type === 'ad' ? '<div style="font-weight:700;color:#166534;font-size:13px;">Kampanye langsung didistribusikan ke jaringan media Kaze Atelier.</div>' : '')}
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
    } else if (manualClick) {
      alert(`Status ${orderId}: ${d.status || 'PENDING'}. Pastikan transfer nominal tepat hingga 3 digit terakhir ya.`);
    }
  } catch (_) {}
}

function closeCheckout() {
  if (ACTIVE_POLL_TIMER) clearInterval(ACTIVE_POLL_TIMER);
  if (COUNTDOWN_TIMER) clearInterval(COUNTDOWN_TIMER);
  document.getElementById('checkoutModal').classList.remove('open');
}

// === RADAR & FREE GAMING TOOLS ===
function renderRadar() {
  const grid = document.getElementById('radarGrid'), gives = BOOTSTRAP?.recent_giveaways || [];
  if (!gives.length) { grid.innerHTML = `<div class="card-box"><h3>🎮 Radar Game Gratis Aktif</h3><p style="font-size:13px;color:var(--muted);margin-top:6px;">Giveaway PC &amp; Mobile resmi dari Epic Games &amp; Steam akan muncul otomatis saat server Termux sinkron.</p></div>`; return; }
  grid.innerHTML = gives.map((g) => `<div class="card-box"><span class="m-pill" style="margin-bottom:8px;display:inline-block;">${esc(g.platform)} • ${esc(g.worth)} → GRATIS</span><h3 style="font-size:15.5px;margin-bottom:12px;">${esc(g.title)}</h3><a class="btn btn-emerald btn-block" href="${esc(g.open_url)}" target="_blank" rel="noopener">Klaim Gratis ↗</a></div>`).join('');
}
function calcWinrate() {
  const m = parseFloat(document.getElementById('wrMatch').value), w = parseFloat(document.getElementById('wrNow').value), t = parseFloat(document.getElementById('wrTarget').value), out = document.getElementById('wrResult');
  if (!m || isNaN(w) || isNaN(t) || t >= 100 || t <= 0) { out.textContent = 'Masukkan angka valid.'; return; }
  out.innerHTML = t <= w ? `🎉 Winrate kamu sudah mencapai <strong>${t}%</strong>!` : `🔥 Butuh <strong>${Math.ceil((t * m - 100 * (m * (w / 100))) / (100 - t))} WIN berturut-turut</strong> untuk tembus <strong>${t}%</strong>!`;
}
function generateNicks() {
  const base = (document.getElementById('nickInput').value || 'Kaze').trim();
  const styles = [`⚡ Ｋａｚｅ・${base} ツ`, `★彡[${base}]彡★`, `꧁༺${base}༻꧂`, `『${base.toUpperCase()}』×͜×`, `亗 ${base} • ID 亗`, `✦ ${base}.exe ✦`];
  document.getElementById('nickResults').innerHTML = styles.map((s) => `<div class="nick-row"><span>${esc(s)}</span><button type="button" class="copy-btn" onclick="copyText('${esc(s).replace(/'/g, "\\'")}', this)">Salin</button></div>`).join('');
}
function calcDiamond() {
  const need = parseFloat(document.getElementById('dmNeed').value) || 0, rate = parseFloat(document.getElementById('dmRate').value) || 28500;
  document.getElementById('dmResult').innerHTML = `💰 Estimasi <strong>${need} Diamond</strong> ≈ <strong>${rp(Math.ceil((need / 100) * rate))}</strong>`;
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
  const btn = document.getElementById('sultanNavBtn');
  if (!btn) return;
  if (hasActiveProPass()) {
    const left = getProPassDaysLeft();
    btn.textContent = `★ Pro Pass · ${left} Hari`;
    btn.style.background = '#f0fdf4';
    btn.style.borderColor = '#166534';
    btn.style.color = '#166534';
  } else {
    btn.textContent = 'Pro Pass · 30 Hari';
    btn.style.background = 'transparent';
    btn.style.borderColor = '';
    btn.style.color = '';
  }
}

function openSultanPassModal() {
  const saved = localStorage.getItem('kp_sultan_order_id') || '';
  const inp = document.getElementById('sultanOrderInput');
  if (inp && saved && !inp.value) inp.value = saved;
  const msg = document.getElementById('sultanVerifyMsg');
  if (msg) {
    if (hasActiveProPass()) {
      msg.style.color = 'var(--emerald)';
      msg.textContent = `Kaze Pro Pass aktif di perangkat ini (sisa ${getProPassDaysLeft()} hari).`;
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
  const oid = ((silent ? localStorage.getItem('kp_sultan_order_id') : inp?.value) || '').trim().toUpperCase();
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
        UNLOCKED_SKUS.delete('PACK_SULTAN_ALL_ACCESS');
        localStorage.removeItem('kp_pro_pass_expires_at');
        localStorage.setItem('kp_unlocked_skus', JSON.stringify([...UNLOCKED_SKUS]));
        updateSultanNavUI();
        renderProducts();
        if (!silent && msg) { msg.style.color = 'var(--rose)'; msg.textContent = d.error || 'Masa aktif Kaze Pro Pass (30 hari) telah berakhir. Silakan perpanjang Rp 49.000 / 30 hari.'; }
      } else if (d.is_pro_pass || d.is_sultan || d.unlocked_sku === 'PACK_SULTAN_ALL_ACCESS') {
        grantProPass(oid, d.expires_at);
        renderProducts();
        const left = d.days_remaining || getProPassDaysLeft();
        if (!silent && msg) { msg.style.color = 'var(--emerald)'; msg.textContent = `Kaze Pro Pass aktif (${oid}) — sisa ${left} hari. Seluruh 37+ Koleksi, 4 Website, 4 Otomatisasi Pro & Drop Tren terbuka.`; }
      } else if (d.unlocked_sku) {
        UNLOCKED_SKUS.add(d.unlocked_sku);
        localStorage.setItem('kp_unlocked_skus', JSON.stringify([...UNLOCKED_SKUS]));
        renderProducts();
        if (!silent && msg) { msg.style.color = 'var(--emerald)'; msg.textContent = `Akses produk ${d.unlocked_sku} berhasil dipulihkan di perangkat ini.`; }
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
      <div class="trend-thumb">
        <img src="${esc(t.artwork_url || '/assets/trends/trend_indie_film_dusk.webp')}" alt="${esc(t.topic || '')}" loading="lazy" />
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
    const laySel = document.getElementById('edLayoutMode');
    if (laySel && drop.layout_mode) laySel.value = drop.layout_mode;
    const fSel = document.getElementById('edFont');
    if (fSel && drop.font_style) fSel.value = drop.font_style;
    const artSel = document.getElementById('edArtwork');
    if (artSel) artSel.value = '0';
    const bEl = document.getElementById('edBadge'); if (bEl) bEl.value = drop.design_badge || 'LIVE TREND DROP';
    const tEl = document.getElementById('edTitle'); if (tEl) tEl.value = drop.design_title || drop.topic;
    const sEl = document.getElementById('edSub'); if (sEl) sEl.value = drop.design_sub || '';
    const cEl = document.getElementById('edCta'); if (cEl) cEl.value = drop.design_cta || 'COBA SEKARANG';
    const brEl = document.getElementById('edBrand'); if (brEl) brEl.value = drop.design_brand || '@brandkamu.id';
    if (drop.accent_hex) CURRENT_STUDIO_ACCENT = drop.accent_hex;
    rerenderStudioCanvas();
  }, 60);
}

updateSultanNavUI();
if (localStorage.getItem('kp_sultan_order_id')) { verifySultanPass(true); }
loadBootstrap();
loadLiveTrends();
setTimeout(() => { if (window.KazeProServices) { window.KazeProServices.previewCert(); window.KazeProServices.previewBulkFrame(); } }, 400);
