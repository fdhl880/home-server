// KazePlay Media Network — Standalone Corporate Advertising & Self-Serve QRIS Checkout Engine
let AD_BOOT = null;
let SELECTED_AD_PKG = 'AD_PRO_SOCIAL';
let AD_PREVIEW_MODE = 'tg';
let UPLOADED_BANNER_LOCAL = '';
let UPLOADED_BANNER_URL = '';
let SELECTED_PM = 'QRIS';
let AD_CHECKOUT_CTX = null;
let POLL_TIMER = null;
let CD_TIMER = null;

const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PKG_METRICS = {
  AD_BASIC_TG: { kicker: '01 / STARTER', tag: '3 KANAL', reach: '4K – 8K', chLabel: '3 Kanal', dur: '24 Jam', featured: false, bullets: ['Telegram Channel + Discord Partner + Bluesky', 'Auto-render poster editorial 35mm bila tanpa gambar', 'Link click-tracker /r/[ID] + moderasi Anti-Judol'] },
  AD_PRO_SOCIAL: { kicker: '02 / PALING DIMINATI', tag: '7 KANAL + VIDEO', reach: '14K – 26K', chLabel: '7 Kanal', dur: '24 Jam', featured: true, bullets: ['Semua 7 Kanal: TikTok Video 9:16, X, IG, FB, Telegram Pin, Discord & Bluesky', 'PIN 24 jam di Channel Telegram @Kazeplayid', 'Auto-render Video Vertikal 9:16 + Poster 35mm', 'Laporan klik real-time via tautan /r/[ID]'] },
  AD_SULTAN_7D: { kicker: '03 / FULL SPOTLIGHT', tag: '7 HARI + WEB', reach: '32K – 60K', chLabel: '7 Kanal + Web', dur: '7 Hari', featured: false, bullets: ['Seluruh jaringan media + Video 9:16 TikTok & X', 'PIN Telegram + Banner Spotlight 7 Hari penuh di kazeplay.vercel.app', 'Prioritas penayangan & laporan klik lengkap'] },
};

const PM_GROUPS = [
  { title: 'QRIS Dinamis Otomatis (Nominal Langsung Terisi Saat Scan)', items: [{ code: 'QRIS', name: 'QRIS Dinamis', sub: 'BCA · BNI · BRI · Mandiri · SeaBank · Jago · E-Wallet' }] },
  { title: 'Scan Langsung dari E-Wallet', items: [{ code: 'GOPAY', name: 'GoPay', sub: 'Auto-Nominal' }, { code: 'DANA', name: 'DANA', sub: 'Auto-Nominal' }, { code: 'OVO', name: 'OVO', sub: 'Auto-Nominal' }, { code: 'SHOPEEPAY', name: 'ShopeePay', sub: 'Auto-Nominal' }] },
];

async function initAdsPage() {
  try {
    const r = await fetch('/api/bootstrap');
    if (r.ok) {
      AD_BOOT = await r.json();
    }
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
  if (scrollToForm) {
    document.getElementById('studio-kampanye')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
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
  document.getElementById('roiPkgName').textContent = `${pkg.name.split('(')[0].trim()} — ${rp(pkg.price_idr)}`;
  document.getElementById('roiReach').textContent = m.reach;
  document.getElementById('roiChannels').textContent = m.chLabel;
  document.getElementById('roiDuration').textContent = m.dur;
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
    mount.innerHTML = `<div class="tiktok-mock"><img src="${esc(img)}" alt="" /><div class="tiktok-mock-ov"><div class="mono" style="font-size:9px;letter-spacing:.14em;color:#d4b886;background:rgba(9,9,11,0.72);padding:4px 8px;width:fit-content;">● AUTO REEL 9:16 · SPONSORED</div><div><div class="serif" style="font-size:22px;line-height:1.05;color:#fff;margin-bottom:6px;">${esc(title.slice(0, 48))}</div><div style="font-size:10.5px;color:#d4d4d8;line-height:1.4;margin-bottom:10px;">${esc(body.slice(0, 88))}</div><div class="mono" style="background:#faf9f6;color:#0e0e10;font-size:9.5px;font-weight:700;text-align:center;padding:6px 8px;letter-spacing:.08em;">KUNJUNGI ${esc(brand.toUpperCase().slice(0, 18))} ↗</div></div></div></div>`;
  } else if (AD_PREVIEW_MODE === 'dc') {
    mount.innerHTML = `<div style="background:#1e1f22;border-left:4px solid #d4b886;padding:16px;width:100%;display:flex;gap:14px;align-items:center;"><div style="flex:1;"><div class="mono" style="font-size:10px;color:#d4b886;letter-spacing:.1em;">KAZEPLAY PARTNER DISCORD</div><div style="font-weight:800;color:#faf9f6;font-size:14.5px;margin:4px 0;">[SPONSORED] ${esc(title)}</div><div style="font-size:12px;color:#cbd5e1;line-height:1.5;">${esc(body.slice(0, 160))}</div><div class="mono" style="font-size:10px;color:#94a3b8;margin-top:8px;">${esc(url.slice(0, 42))}</div></div><img src="${esc(img)}" style="width:82px;height:82px;object-fit:cover;flex-shrink:0;" /></div>`;
  } else if (AD_PREVIEW_MODE === 'web') {
    mount.innerHTML = `<div style="background:#faf9f6;color:#0e0e10;border:1px solid #9a7640;padding:14px 16px;width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;"><div style="display:flex;align-items:center;gap:12px;flex:1;min-width:200px;"><img src="${esc(img)}" style="width:58px;height:58px;object-fit:cover;" /><div><div class="mono" style="font-size:9.5px;font-weight:700;color:#9a7640;letter-spacing:.12em;">SPOTLIGHT BANNER · ${esc(brand.toUpperCase())}</div><div style="font-weight:800;font-size:13.5px;margin-top:2px;">${esc(title)}</div><div style="font-size:11.5px;color:#57534e;">${esc(body.slice(0, 80))}</div></div></div><span class="mono" style="background:#0e0e10;color:#faf9f6;font-size:10.5px;font-weight:700;padding:8px 12px;">KUNJUNGI ↗</span></div>`;
  } else {
    mount.innerHTML = `<div style="background:#141a22;border:1px solid #263242;width:100%;overflow:hidden;"><img src="${esc(img)}" style="width:100%;max-height:170px;object-fit:cover;display:block;" /><div style="padding:14px;"><div class="mono" style="font-size:10px;color:#d4b886;letter-spacing:.1em;">PINNED 24J · TELEGRAM @KAZEPLAYID</div><div style="font-weight:800;font-size:15px;margin:5px 0;color:#faf9f6;">${esc(title)}</div><div style="font-size:12.5px;color:#cbd5e1;line-height:1.55;margin-bottom:12px;">${esc(body.slice(0, 180))}</div><div class="mono" style="background:#faf9f6;color:#0e0e10;text-align:center;padding:8px;font-size:11px;font-weight:700;letter-spacing:.06em;">KUNJUNGI ${esc(brand.toUpperCase())} (${esc(url.slice(0, 26))}) ↗</div></div></div>`;
  }
}

async function handleAdImageUpload(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const stEl = document.getElementById('adUploadStatus');
  if (file.size > 2 * 1024 * 1024) { stEl.textContent = 'Maksimal ukuran gambar 2 MB.'; stEl.style.color = 'var(--rose)'; return; }
  const reader = new FileReader();
  reader.onload = (e) => {
    UPLOADED_BANNER_LOCAL = e.target.result;
    const t = document.getElementById('adUploadThumb');
    t.src = UPLOADED_BANNER_LOCAL; t.style.display = 'block';
    updateAdPreview();
  };
  reader.readAsDataURL(file);
  stEl.textContent = 'Memverifikasi keamanan berkas...';
  try {
    const fd = new FormData(); fd.append('banner', file);
    const r = await fetch('/api/ads/upload', { method: 'POST', body: fd });
    const d = await r.json();
    if (r.ok && d.ok) { UPLOADED_BANNER_URL = d.banner_url; stEl.textContent = `Poster terverifikasi aman (${d.width}x${d.height}px)`; stEl.style.color = 'var(--emerald)'; return; }
  } catch (_) {}
  UPLOADED_BANNER_URL = ''; stEl.textContent = `Poster siap tayang (${file.name})`; stEl.style.color = 'var(--emerald)';
}

function renderShowcase() {
  const mount = document.getElementById('adShowcaseGrid');
  if (!mount) return;
  const list = AD_BOOT?.ad_showcase_samples || [];
  mount.innerHTML = list.map((ad) => {
    const chs = Array.isArray(ad.channels) ? ad.channels : String(ad.channels || '').split('+').map((s) => s.trim()).filter(Boolean);
    return `
      <div class="ad-demo-card">
        <div class="ad-demo-visual">
          <img src="${esc(ad.artwork)}" alt="${esc(ad.title)}" />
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
  const mount = document.getElementById('paymentMethodsMount');
  if (!mount) return;
  mount.innerHTML = PM_GROUPS.map((g) => `
    <div class="pm-group-title">${esc(g.title)}</div>
    <div class="pm-grid">${g.items.map((m) => `<button type="button" class="pm-opt ${SELECTED_PM === m.code ? 'active' : ''}" onclick="SELECTED_PM='${m.code}'; renderPmOptions();"><div class="pm-name">${esc(m.name)}</div><div class="pm-sub">${esc(m.sub)}</div></button>`).join('')}</div>`).join('');
}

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
    payload: { order_type: 'ad', package_code: pkg.code, advertiser_name: advName, title, body, target_url: url, banner_image_url: UPLOADED_BANNER_URL },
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
  btn.disabled = true; btn.textContent = 'Memverifikasi & Membuat QRIS...';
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
  } catch (e) {
    errEl.textContent = 'Koneksi terganggu. Coba lagi sebentar.';
  } finally {
    btn.disabled = false; btn.textContent = 'Buat Invoice →';
  }
}

function showInvoiceStep(inv) {
  setSteps(2);
  document.getElementById('ckStep1').style.display = 'none';
  const step2 = document.getElementById('ckStep2');
  step2.style.display = 'block';
  let secs = 900;
  step2.innerHTML = `
    <div class="invoice-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span class="mono" style="font-size:11px;color:#d4b886;font-weight:700;">ORDER #${esc(inv.order_id)}</span>
        <span id="invTimer" class="mono" style="font-size:11px;color:#faf9f6;">15:00</span>
      </div>
      <div style="font-size:12px;color:#b5b2aa;margin-bottom:4px;">Total Bayar QRIS Dinamis (Nominal otomatis terisi saat scan):</div>
      <div style="font-size:28px;font-weight:800;color:#faf9f6;margin-bottom:12px;">${rp(inv.amount_idr)}</div>
      ${inv.qr_image_url ? `<div style="background:#fff;padding:14px;text-align:center;margin-bottom:12px;"><img src="${esc(inv.qr_image_url)}" alt="QRIS Dinamis" style="width:240px;max-width:100%;height:auto;display:block;margin:0 auto;" /></div>` : ''}
      ${inv.payment_url ? `<a href="${esc(inv.payment_url)}" target="_blank" rel="noopener" class="btn tier-btn-inv btn-block" style="margin-bottom:10px;">Buka Halaman Pembayaran ↗</a>` : ''}
      <div id="pollStatusLine" class="mono" style="font-size:10.5px;color:#d4b886;text-align:center;letter-spacing:.08em;">MEMANTAU PEMBAYARAN OTOMATIS TIAP 3 DETIK...</div>
    </div>`;

  CD_TIMER = setInterval(() => {
    secs = Math.max(0, secs - 1);
    const el = document.getElementById('invTimer');
    if (el) el.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    if (secs <= 0) clearInterval(CD_TIMER);
  }, 1000);

  setSteps(3);
  POLL_TIMER = setInterval(async () => {
    try {
      const pr = await fetch(`/api/checkout?order_id=${encodeURIComponent(inv.order_id)}`);
      const pd = await pr.json();
      if (pd && (pd.status === 'PAID' || pd.status === 'DELIVERED')) {
        clearInterval(POLL_TIMER);
        clearInterval(CD_TIMER);
        setSteps(4);
        const trackId = inv.campaign_id || pd.campaign_id || inv.order_id;
        step2.innerHTML = `
          <div class="invoice-box" style="text-align:center;padding:28px 20px;">
            <div class="mono" style="font-size:11px;color:#86efac;letter-spacing:.14em;margin-bottom:8px;">PEMBAYARAN TERVERIFIKASI ✓</div>
            <h3 class="serif" style="font-size:32px;font-weight:400;margin-bottom:8px;">Kampanye Anda Sedang Tayang!</h3>
            <p style="font-size:13px;color:#d4d4d8;margin-bottom:16px;">Server KAZEPLAY otomatis mendistribusikan materi iklan ke seluruh kanal paket terpilih. Simpan ID Kampanye di bawah untuk laporan klik:</p>
            <div class="copy-row"><span class="mono" style="font-size:12px;">ID: ${esc(trackId)}</span><span class="mono" style="font-size:11px;color:#d4b886;">/r/${esc(trackId)}</span></div>
            <button type="button" class="btn tier-btn-inv btn-block" style="margin-top:16px;" onclick="closeCheckoutModal()">Selesai</button>
          </div>`;
      }
    } catch (_) {}
  }, 3000);
}

window.addEventListener('DOMContentLoaded', initAdsPage);

// ================= v2 OVERRIDES: E-Wallet / Binance + proof upload (replaces legacy QRIS flow) =================
const PM_V2 = [
  { title: 'E-Wallet \u00b7 transfer ke 081366948415 a.n. Fadly Lubis', items: [{ code: 'GOPAY', name: 'GoPay', sub: 'Kode unik 3 digit' }, { code: 'DANA', name: 'DANA', sub: 'Kode unik 3 digit' }, { code: 'SHOPEEPAY', name: 'ShopeePay', sub: 'Kode unik 3 digit' }, { code: 'OVO', name: 'OVO', sub: 'Kode unik 3 digit' }] },
  { title: 'Crypto \u00b7 Binance Pay (USDT)', items: [{ code: 'BINANCE_PAY', name: 'Binance Pay QR', sub: 'Scan & bayar USDT' }] },
];
function renderPmOptions() {
  if (!['GOPAY', 'DANA', 'SHOPEEPAY', 'OVO', 'BINANCE_PAY'].includes(SELECTED_PM)) SELECTED_PM = 'GOPAY';
  const mount = document.getElementById('paymentMethodsMount'); if (!mount) return;
  mount.innerHTML = PM_V2.map((g) => `<div class="pm-group-title">${esc(g.title)}</div><div class="pm-grid">${g.items.map((m) => `<button type="button" class="pm-opt ${SELECTED_PM === m.code ? 'active' : ''}" onclick="SELECTED_PM='${m.code}'; renderPmOptions();"><div class="pm-name">${esc(m.name)}</div><div class="pm-sub">${esc(m.sub)}</div></button>`).join('')}</div>`).join('');
}
let AD_PROOF = '';
function adProofPicked(input) {
  const f = input.files && input.files[0]; if (!f) return;
  if (f.size > 2 * 1024 * 1024) { document.getElementById('adProofMsg').textContent = 'Maksimal 2 MB.'; input.value = ''; return; }
  const r = new FileReader(); r.onload = (e) => { AD_PROOF = e.target.result; }; r.readAsDataURL(f);
}
async function adSubmitProof(inv) {
  const msg = document.getElementById('adProofMsg');
  if (!AD_PROOF) { msg.textContent = 'Pilih foto bukti transfer dulu.'; return; }
  msg.textContent = 'Mengirim...';
  try {
    const r = await fetch('/api/checkout?action=submit-proof', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_id: inv.order_id, sku: inv.sku, item_name: inv.item_name, amount_idr: inv.amount_idr, amount_usdt: inv.amount_usdt, payment_method: inv.payment_method, payment_method_label: inv.payment_method_label, buyer_name: document.getElementById('ckBuyerName').value, buyer_email: document.getElementById('ckBuyerEmail').value, proof_image: AD_PROOF }) });
    const d = await r.json();
    if (r.ok && d.ok) { setSteps(3); msg.style.color = '#86efac'; msg.textContent = 'Bukti terkirim. Menunggu ACC admin...'; } else msg.textContent = d.error || 'Gagal mengirim.';
  } catch (_) { msg.textContent = 'Koneksi terganggu.'; }
}
function showInvoiceStep(inv) {
  setSteps(2); AD_PROOF = '';
  document.getElementById('ckStep1').style.display = 'none';
  const step2 = document.getElementById('ckStep2'); step2.style.display = 'block';
  const crypto = inv.provider === 'BINANCE_PAY'; let secs = 900;
  step2.innerHTML = `<div class="invoice-box">
    <div style="display:flex;justify-content:space-between;margin-bottom:10px;"><span class="mono" style="font-size:11px;color:#d4b886;font-weight:700;">ORDER #${esc(inv.order_id)}</span><span id="invTimer" class="mono" style="font-size:11px;">15:00</span></div>
    ${crypto ? `<div style="font-size:26px;font-weight:800;margin-bottom:10px;">${esc(inv.amount_usdt)} USDT</div><div style="background:#fff;padding:12px;text-align:center;margin-bottom:12px;"><img src="${esc(inv.binance_qr_url)}" alt="Binance Pay QR" style="width:min(250px,100%);height:auto;pointer-events:auto;"/><div class="mono" style="font-size:11px;color:#0e0e10;margin-top:6px;">${esc(inv.binance_pay_id)}</div></div>`
    : `<div style="font-size:12px;color:#b5b2aa;">Transfer nominal tepat (kode unik +${esc(inv.unique_code)}):</div><div style="font-size:28px;font-weight:800;margin-bottom:10px;">${rp(inv.amount_idr)}</div><div class="copy-row"><div><div style="font-size:11px;color:#9c9992;">${esc(inv.payment_method)} \u00b7 a.n. Fadly Lubis</div><div class="mono" style="font-size:20px;font-weight:800;">081366948415</div></div><button type="button" class="copy-btn" onclick="navigator.clipboard.writeText('081366948415')">Salin</button></div>`}
    <div class="mono" style="font-size:10.5px;color:#d4b886;letter-spacing:.12em;margin:14px 0 6px;">UNGGAH BUKTI TRANSFER</div>
    <input type="file" accept="image/png,image/jpeg,image/webp" class="input" style="background:#18181c;color:#f7f5f0;" onchange="adProofPicked(this)" />
    <button type="button" class="btn tier-btn-inv btn-block" style="margin-top:10px;" id="adProofBtn">Kirim Bukti & Minta ACC</button>
    <div id="adProofMsg" class="mono" style="font-size:11px;color:#d4b886;margin-top:8px;"></div>
    <div id="pollStatusLine" class="mono" style="font-size:10.5px;color:#a8a59e;margin-top:10px;">Kendala? kazeplayid@gmail.com</div></div>`;
  document.getElementById('adProofBtn').onclick = () => adSubmitProof(inv);
  CD_TIMER = setInterval(() => { secs = Math.max(0, secs - 1); const el = document.getElementById('invTimer'); if (el) el.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`; }, 1000);
  POLL_TIMER = setInterval(async () => {
    try {
      const pd = await (await fetch(`/api/checkout?order_id=${encodeURIComponent(inv.order_id)}`)).json();
      if (pd && (pd.status === 'PAID' || pd.status === 'DELIVERED')) {
        clearInterval(POLL_TIMER); clearInterval(CD_TIMER); setSteps(4);
        const trackId = inv.campaign_id || pd.campaign_id || inv.order_id;
        step2.innerHTML = `<div class="invoice-box" style="text-align:center;padding:28px 20px;"><div class="mono" style="font-size:11px;color:#86efac;letter-spacing:.14em;margin-bottom:8px;">PEMBAYARAN TERVERIFIKASI</div><h3 class="serif" style="font-size:32px;font-weight:400;margin-bottom:8px;">Kampanye Anda Diproses.</h3><div class="copy-row"><span class="mono" style="font-size:12px;">ID: ${esc(trackId)}</span><span class="mono" style="font-size:11px;color:#d4b886;">/r/${esc(trackId)}</span></div><button type="button" class="btn tier-btn-inv btn-block" style="margin-top:16px;" onclick="closeCheckoutModal()">Selesai</button></div>`;
      }
    } catch (_) {}
  }, 3000);
}

// ================= LIVE MOTION GRAPHICS AD PLAYER (4 corporate presets, 60fps canvas) =================
const MOTION = { preset: 'apple_kinetic', playing: true, t0: performance.now(), raf: 0, rec: null };
const ease = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const clamp01 = (x) => Math.max(0, Math.min(1, x));
function motionText() {
  return {
    brand: (document.getElementById('adName')?.value || 'Kopi Senja').trim().slice(0, 24),
    title: (document.getElementById('adTitle')?.value || 'Grand Opening Buy 1 Get 1').trim().slice(0, 60),
    cta: 'PESAN SEKARANG',
  };
}
function mWrap(ctx, text, maxW) { const out = []; let line = ''; text.split(/\s+/).forEach((w) => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); return out; }
function drawMotion(ctx, W, H, t, preset) {
  const T = motionText(); const L = (t % 6) ;
  ctx.clearRect(0, 0, W, H); ctx.textBaseline = 'top';
  if (preset === 'apple_kinetic') {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const words = T.title.split(/\s+/);
    words.forEach((w, i) => { const p = ease(clamp01((L - 0.3 - i * 0.28) / 0.7)); const out = clamp01((L - 5) / 0.8);
      ctx.globalAlpha = p * (1 - out); ctx.font = `700 ${Math.min(64, W / (Math.max(5, w.length) * 0.62))}px "Plus Jakarta Sans", sans-serif`; ctx.fillStyle = i % 3 === 2 ? '#d4b886' : '#f5f5f7';
      ctx.textAlign = 'left'; ctx.save(); ctx.translate(W * 0.1, H * 0.16 + i * (H * 0.085)); ctx.scale(0.9 + 0.1 * p, 0.9 + 0.1 * p); ctx.fillText(w, 0, (1 - p) * 24); ctx.restore(); });
    ctx.globalAlpha = ease(clamp01((L - 2.8) / 0.6)) * (1 - clamp01((L - 5) / 0.8)); ctx.fillStyle = '#f5f5f7'; ctx.font = '700 14px "JetBrains Mono", monospace'; ctx.fillText(T.brand.toUpperCase(), W * 0.1, H * 0.86); ctx.globalAlpha = 1;
  } else if (preset === 'dumbar_grid') {
    ctx.fillStyle = '#0c0c0e'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo((W / 6) * i, 0); ctx.lineTo((W / 6) * i, H); ctx.stroke(); }
    const bar = ease(clamp01(L / 0.8)); ctx.fillStyle = '#df3c24'; ctx.fillRect(0, H * 0.3, W * bar, H * 0.11);
    ctx.fillStyle = '#faf8f3'; ctx.font = `900 ${W * 0.2}px "Plus Jakarta Sans", Impact, sans-serif`; ctx.textAlign = 'left';
    const sl = ease(clamp01((L - 0.4) / 0.8)); ctx.save(); ctx.beginPath(); ctx.rect(0, H * 0.45, W, H * 0.3); ctx.clip();
    ctx.font = `800 ${W * 0.11}px "Plus Jakarta Sans", sans-serif`; mWrap(ctx, T.title.toUpperCase(), W * 0.84).slice(0, 3).forEach((ln, i) => ctx.fillText(ln, W * 0.08, H * 0.46 + i * W * 0.12 + (1 - sl) * 80)); ctx.restore();
    for (let y = H * 0.3; y < H * 0.41; y += 8) { ctx.fillStyle = `rgba(12,12,14,${0.6 + 0.4 * Math.sin(L * 6 + y)})`; ctx.fillRect(0, y, W, 2); }
    ctx.fillStyle = '#8e8b85'; ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(T.brand.toUpperCase() + ' \u00b7 SWISS KINETIC', W * 0.08, H * 0.08);
    ctx.fillStyle = '#faf8f3'; ctx.fillRect(W * 0.08, H * 0.88, W * 0.84 * ease(clamp01((L - 2) / 0.7)), 3);
  } else if (preset === 'linear_3d') {
    const g = ctx.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H * 0.4, W); g.addColorStop(0, '#1b1b22'); g.addColorStop(1, '#09090b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H * 0.4);
    for (let i = 4; i >= 0; i--) { const a = L * 0.6 + i * 0.5; const sc = 0.55 + 0.1 * i; ctx.save(); ctx.transform(Math.cos(a) * sc, Math.sin(a) * 0.35 * sc, -Math.sin(a) * 0.35 * sc, Math.cos(a) * sc, 0, i * 18); ctx.strokeStyle = `rgba(212,184,134,${0.15 + i * 0.12})`; ctx.lineWidth = 1.5; ctx.strokeRect(-W * 0.3, -W * 0.3, W * 0.6, W * 0.6); ctx.restore(); }
    ctx.restore();
    ctx.fillStyle = '#fafafa'; ctx.textAlign = 'center'; ctx.font = `700 ${W * 0.09}px "Plus Jakarta Sans", sans-serif`; const p = ease(clamp01((L - 0.5) / 0.9)); ctx.globalAlpha = p;
    mWrap(ctx, T.title, W * 0.8).slice(0, 3).forEach((ln, i) => ctx.fillText(ln, W / 2, H * 0.66 + i * W * 0.1 + (1 - p) * 20)); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fafafa'; ctx.beginPath(); ctx.roundRect(W * 0.25, H * 0.9, W * 0.5, 38, 19); ctx.fill(); ctx.fillStyle = '#09090b'; ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(T.cta, W / 2, H * 0.9 + 12);
  } else {
    ctx.fillStyle = '#f4efe4'; ctx.fillRect(0, 0, W, H);
    const bars = H * 0.09 * ease(clamp01(L / 0.8)); ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, W, bars); ctx.fillRect(0, H - bars, W, bars);
    ctx.fillStyle = '#9a7640'; ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.globalAlpha = ease(clamp01((L - 0.8) / 0.6)); ctx.fillText(T.brand.toUpperCase() + ' PRESENTS', W / 2, H * 0.3); ctx.globalAlpha = 1;
    ctx.fillStyle = '#141416'; const sp = (1 - ease(clamp01((L - 1) / 1.4))) * 14; ctx.font = `italic 400 ${W * 0.13}px "Instrument Serif", Georgia, serif`; ctx.letterSpacing = sp + 'px';
    mWrap(ctx, T.title, W * 0.82).slice(0, 3).forEach((ln, i) => { ctx.globalAlpha = ease(clamp01((L - 1 - i * 0.2) / 1)); ctx.fillText(ln, W / 2, H * 0.38 + i * W * 0.14); }); ctx.letterSpacing = '0px'; ctx.globalAlpha = 1;
    for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
  }
}
function motionLoop(now) {
  const c = document.getElementById('motionCanvas'); if (!c) return;
  const t = MOTION.playing ? (now - MOTION.t0) / 1000 : MOTION.frozen || 0; if (MOTION.playing) MOTION.frozen = t;
  drawMotion(c.getContext('2d'), c.width, c.height, t, MOTION.preset);
  MOTION.raf = requestAnimationFrame(motionLoop);
}
function setMotionPreset(p, btn) {
  MOTION.preset = p; MOTION.t0 = performance.now(); MOTION.playing = true;
  document.querySelectorAll('#motionPresets .r-pill').forEach((b) => b.classList.toggle('active', b === btn));
  const lbl = document.getElementById('motionSel'); if (lbl) lbl.textContent = btn ? btn.textContent : p;
}
function toggleMotion() { MOTION.playing = !MOTION.playing; if (MOTION.playing) MOTION.t0 = performance.now() - (MOTION.frozen || 0) * 1000; }
function accMotionPreset() { localStorage.setItem('kp_motion_preset', MOTION.preset); const m = document.getElementById('motionAccMsg'); if (m) m.textContent = `Preset "${MOTION.preset}" ditandai favorit. Beri tahu admin: ACC ${MOTION.preset}.`; }
function recordMotion() {
  const c = document.getElementById('motionCanvas'); if (!c.captureStream || !window.MediaRecorder) { alert('Browser tidak mendukung perekaman.'); return; }
  const chunks = []; const rec = new MediaRecorder(c.captureStream(30), { mimeType: 'video/webm' });
  rec.ondataavailable = (e) => chunks.push(e.data); rec.onstop = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })); a.download = `kazeplay_motion_${MOTION.preset}.webm`; a.click(); };
  MOTION.t0 = performance.now(); MOTION.playing = true; rec.start(); setTimeout(() => rec.stop(), 6000);
}
window.addEventListener('DOMContentLoaded', () => { if (document.getElementById('motionCanvas')) MOTION.raf = requestAnimationFrame(motionLoop); });
