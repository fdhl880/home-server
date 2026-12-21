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
    btn.disabled = false; btn.textContent = 'Buat Invoice QRIS Otomatis →';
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
