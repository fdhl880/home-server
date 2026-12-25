// KazePlay Media Network — Standalone Corporate Advertising, 7-Beat Signature Kinetic Motion Graphics
// & Mandatory Transfer-Proof E-Wallet / Binance Pay Checkout Engine (Zero Holder Name, 3D Printed Receipt)
let AD_BOOT = null;
let SELECTED_AD_PKG = 'AD_PRO_SOCIAL';
let AD_PREVIEW_MODE = 'tg';
let UPLOADED_BANNER_LOCAL = '';
let UPLOADED_BANNER_URL = '';
let UPLOADED_BANNER_IMG = null;
let SELECTED_PM = 'GOPAY';
let AD_CHECKOUT_CTX = null;
let POLL_TIMER = null;
let CD_TIMER = null;
let AD_PROOF = '';
let LAST_AD_INV = null;

const CONTACT_EMAIL = 'kazeplayid@gmail.com';
const EW_NUMBER = '081366948415';

const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PKG_METRICS = {
  AD_BASIC_TG: {
    kicker: '01 / STARTER', tag: '3 KANAL', reach: '4K – 8K', chLabel: '3 Kanal', dur: '24 Jam', featured: false,
    bullets: ['Telegram Channel + Discord Partner + Bluesky', 'Auto-render poster editorial 35mm bila tanpa gambar', 'Link click-tracker /r/[ID] + moderasi Anti-Judol'],
  },
  AD_PRO_SOCIAL: {
    kicker: '02 / PALING DIMINATI', tag: '7 KANAL + MOTION', reach: '14K – 26K', chLabel: '7 Kanal', dur: '24 Jam', featured: true,
    bullets: ['Semua 7 Kanal: TikTok Video Motion 9:16, X, IG, FB, Telegram Pin, Discord & Bluesky', 'PIN 24 jam di Channel Telegram @Kazeplayid', 'Auto-render Video Motion Graphics 9:16 + Poster 35mm', 'Laporan klik real-time via tautan /r/[ID]'],
  },
  AD_SULTAN_7D: {
    kicker: '03 / FULL SPOTLIGHT', tag: '7 HARI + WEB', reach: '32K – 60K', chLabel: '7 Kanal + Web', dur: '7 Hari', featured: false,
    bullets: ['Seluruh jaringan media + Video Motion 9:16 TikTok & X', 'PIN Telegram + Banner Spotlight 7 Hari penuh di kazeplay.vercel.app', 'Prioritas penayangan & laporan klik lengkap'],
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
    mount.innerHTML = `<div class="tiktok-mock"><img src="${esc(img)}" alt="" /><div class="tiktok-mock-ov"><div class="mono" style="font-size:9px;letter-spacing:.14em;color:#d4b886;background:rgba(9,9,11,0.72);padding:4px 8px;width:fit-content;">● MOTION REEL 9:16 · SPONSORED</div><div><div class="serif" style="font-size:22px;line-height:1.05;color:#fff;margin-bottom:6px;">${esc(title.slice(0, 48))}</div><div style="font-size:10.5px;color:#d4d4d8;line-height:1.4;margin-bottom:10px;">${esc(body.slice(0, 88))}</div><div class="mono" style="background:#faf9f6;color:#0e0e10;font-size:9.5px;font-weight:700;text-align:center;padding:6px 8px;letter-spacing:.08em;">KUNJUNGI ${esc(brand.toUpperCase().slice(0, 18))} ↗</div></div></div></div>`;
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
    const im = new Image();
    im.onload = () => { UPLOADED_BANNER_IMG = im; };
    im.src = UPLOADED_BANNER_LOCAL;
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
  if (!['GOPAY', 'DANA', 'SHOPEEPAY', 'OVO', 'BINANCE_PAY'].includes(SELECTED_PM)) SELECTED_PM = 'GOPAY';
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
    payload: {
      order_type: 'ad',
      package_code: pkg.code,
      advertiser_name: advName,
      title,
      body,
      target_url: url,
      banner_image_url: UPLOADED_BANNER_URL,
      motion_preset: MOTION.preset,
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
        sku: inv.sku,
        item_name: inv.item_name,
        amount_idr: inv.amount_idr,
        amount_usdt: inv.amount_usdt,
        payment_method: inv.payment_method,
        payment_method_label: inv.payment_method_label,
        buyer_name: document.getElementById('ckBuyerName').value,
        buyer_email: document.getElementById('ckBuyerEmail').value,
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
    msg.style.color = '#fca5a5'; msg.textContent = 'Koneksi terganggu.';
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

// ================= KAZEPLAY 7-BEAT SIGNATURE KINETIC MOTION GRAPHICS ENGINE (60FPS + WEBAUDIO SFX) =================
const MOTION = {
  preset: 'kazeplay_kinetic',
  mode: 'kazeplay', // 'kazeplay' (iklan KazePlay sendiri) | 'client' (iklan brand/produk mitra)
  playing: true,
  sound: false,
  t0: performance.now(),
  frozen: 0,
  raf: 0,
  lastBeatCue: -1,
  audioCtx: null,
};

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(x)));
const easeOutBack = (x) => {
  const t = clamp01(x);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeInOutCubic = (x) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

function playMotionSfx(kind) {
  if (!MOTION.sound) return;
  try {
    if (!MOTION.audioCtx) MOTION.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const ac = MOTION.audioCtx;
    if (ac.state === 'suspended') ac.resume();
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    if (kind === 'pop') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.065);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.start(now); osc.stop(now + 0.09);
    } else if (kind === 'click') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.start(now); osc.stop(now + 0.06);
    } else if (kind === 'whoosh') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(130, now + 0.34);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now); osc.stop(now + 0.36);
    } else if (kind === 'chime') {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const o2 = ac.createOscillator(), g2 = ac.createGain();
        o2.type = 'sine'; o2.frequency.setValueAtTime(freq, now + idx * 0.055);
        g2.gain.setValueAtTime(0.055, now + idx * 0.055);
        g2.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.38);
        o2.connect(g2); g2.connect(ac.destination);
        o2.start(now + idx * 0.055); o2.stop(now + idx * 0.055 + 0.4);
      });
    }
  } catch (_) {}
}

function drawKazeEmblem(ctx, x, y, sz, col) {
  ctx.save();
  ctx.fillStyle = col;
  const px = (nx) => x + sz * (nx - 22.5) / 55.0;
  const py = (ny) => y + sz * (ny - 22.0) / 56.0;
  ctx.beginPath();
  ctx.moveTo(px(22.5), py(22)); ctx.lineTo(px(35), py(22)); ctx.lineTo(px(35), py(78)); ctx.lineTo(px(22.5), py(78));
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px(62), py(22)); ctx.lineTo(px(77.5), py(22)); ctx.lineTo(px(56.8), py(50)); ctx.lineTo(px(77.5), py(78));
  ctx.lineTo(px(62), py(78)); ctx.lineTo(px(41.3), py(50));
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px(66.8), py(41.2)); ctx.lineTo(px(77.5), py(50)); ctx.lineTo(px(66.8), py(58.8));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function motionData() {
  if (MOTION.mode === 'kazeplay') {
    return {
      isSelf: true,
      hookWords: ['Desain', 'biasa...', 'masih', 'pasaran?'],
      introLead: 'Kenalkan',
      brand: 'KazePlay',
      flankTop: 'Satu studio.',
      flankBot: 'Semua berkelas.',
      ribbonCardTitle: '37+ Koleksi 35mm',
      ribbonCardSub: 'Anti-Canva · Siap Edit',
      searchLabel: 'Cari kebutuhan brand kamu...',
      cards: [
        { k: '01 · STUDIO', title: '37+ Koleksi 35mm', sub: 'Menu, Event ID, Undangan & Deck' },
        { k: '02 · TERLARIS', title: 'Canva Editable .PPTX', sub: 'Semua teks & layer langsung diedit' },
        { k: '03 · OTOMATIS', title: 'QR Menu & 9 Pro Tools', sub: 'Sertifikat, Undangan /u, CV ATS' },
      ],
      cta: 'Buka Studio →',
      url: 'kazeplay.vercel.app',
      title: 'Berhenti pakai template pasaran.',
    };
  }
  const b = (document.getElementById('adName')?.value || 'Kopi Senja').trim().slice(0, 22);
  const t = (document.getElementById('adTitle')?.value || 'Grand Opening Buy 1 Get 1').trim().slice(0, 54);
  const u = (document.getElementById('adUrl')?.value || 'kazeplay.vercel.app').replace(/^https?:\/\//i, '').slice(0, 28);
  const wArr = t.split(/\s+/).filter(Boolean).slice(0, 4);
  while (wArr.length < 4) wArr.push('Sekarang!');
  return {
    isSelf: false,
    hookWords: wArr,
    introLead: 'Hadir dari',
    brand: b,
    flankTop: 'Promo pilihan.',
    flankBot: 'Langsung pesan.',
    ribbonCardTitle: t.slice(0, 24),
    ribbonCardSub: b + ' · Penawaran Resmi',
    searchLabel: 'Promo ' + b + '...',
    cards: [
      { k: '01 · PROMO', title: t.slice(0, 24), sub: 'Berlaku minggu ini — slot terbatas' },
      { k: '02 · REKOMENDASI', title: 'Pesan Cepat via Link', sub: 'Respon langsung tanpa antre' },
      { k: '03 · VERIFIED', title: b + ' Official', sub: 'Distribusi 7 Kanal KazePlay' },
    ],
    cta: 'Pesan Sekarang →',
    url: u || 'kazeplay.vercel.app',
    title: t,
  };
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

function drawKazePlaySignatureKinetic(ctx, W, H, t) {
  const D = motionData();
  const dur = 14.0;
  const L = t % dur;
  const cx = W / 2, cy = H / 2;

  // Trigger synchronized WebAudio SFX once per beat milestone
  const cueIdx = L < 0.45 ? 0 : L < 0.9 ? 1 : L < 1.35 ? 2 : L < 1.8 ? 3 : L < 2.25 ? 4 : L < 4.25 ? 5 : L < 6.55 ? 6 : L < 9.25 ? 7 : L < 10.65 ? 8 : L < 12.45 ? 9 : 10;
  if (MOTION.playing && cueIdx !== MOTION.lastBeatCue) {
    MOTION.lastBeatCue = cueIdx;
    if (cueIdx <= 3) playMotionSfx('pop');
    else if (cueIdx === 4 || cueIdx === 7 || cueIdx === 8) playMotionSfx('click');
    else if (cueIdx === 5 || cueIdx === 6) playMotionSfx('whoosh');
    else if (cueIdx === 9) playMotionSfx('chime');
  }

  // Palette: Warm Archival Cream + Deep Cypress + Antique Gold + Obsidian
  const IVORY = '#F5F2EB';
  const CYPRESS = '#123C2D';
  const CYPRESS_HI = '#1D5C45';
  const GOLD = '#C8A464';
  const INK = '#0E0E10';

  const drawSoftStudioBg = (glowStrength = 1) => {
    ctx.fillStyle = IVORY;
    ctx.fillRect(0, 0, W, H);
    const g1 = ctx.createRadialGradient(cx, cy * 0.95, 10, cx, cy * 0.95, W * 0.85);
    g1.addColorStop(0, `rgba(18, 60, 45, ${0.14 * glowStrength})`);
    g1.addColorStop(0.55, `rgba(200, 164, 100, ${0.11 * glowStrength})`);
    g1.addColorStop(1, 'rgba(245, 242, 235, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
  };

  // --- BEAT 1 (0.0 – 2.2s): Clean Soft-Glow Word-by-Word Kinetic Hook ---
  if (L < 2.2) {
    drawSoftStudioBg(1.0);
    const step = 0.42;
    const words = D.hookWords;
    const exitP = easeInOutCubic((L - 1.85) / 0.35);
    ctx.save();
    ctx.globalAlpha = 1 - exitP;
    ctx.translate(cx, cy - 10 - exitP * 28);
    ctx.scale(1 + exitP * 0.12, 1 + exitP * 0.12);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 2 crisp lines (2 words per line) popping word-by-word with spring bounce
    const pairs = [[words[0], words[1]], [words[2], words[3]]];
    pairs.forEach((pair, row) => {
      const yRow = (row - 0.5) * 56;
      const lineStr = pair.join(' ');
      ctx.font = row === 1 ? 'italic 400 44px "Instrument Serif", Georgia, serif' : '800 34px "Plus Jakarta Sans", sans-serif';
      const totalW = ctx.measureText(lineStr).width;
      let curX = -totalW / 2;
      pair.forEach((w, col) => {
        const idx = row * 2 + col;
        const p = easeOutBack((L - 0.12 - idx * step) / 0.34);
        const ww = ctx.measureText(w).width;
        const sp = ctx.measureText(' ').width;
        if (L >= 0.12 + idx * step) {
          ctx.save();
          ctx.translate(curX + ww / 2, yRow + (1 - clamp01(p)) * 18);
          ctx.scale(0.75 + 0.25 * p, 0.75 + 0.25 * p);
          ctx.fillStyle = idx === 3 ? CYPRESS : INK;
          ctx.fillText(w, 0, 0);
          ctx.restore();
        }
        curX += ww + sp;
      });
    });
    // Minimal progress hairline pill at top
    ctx.fillStyle = 'rgba(18,60,45,0.16)';
    ctx.beginPath(); ctx.roundRect(-42, -165, 84, 4, 2); ctx.fill();
    ctx.fillStyle = CYPRESS;
    ctx.beginPath(); ctx.roundRect(-42, -165, 84 * clamp01(L / 2.0), 4, 2); ctx.fill();
    ctx.restore();
    return;
  }

  // --- BEAT 2 (2.2 – 4.2s): Brand Emblem Snap + Macro Camera Zoom-In ---
  if (L < 4.2) {
    const p = (L - 2.2) / 2.0;
    const enter = easeOutBack(p / 0.32);
    const zoom = easeInOutCubic((p - 0.52) / 0.48);
    drawSoftStudioBg(1.15);

    ctx.save();
    ctx.translate(cx, cy);
    const camScale = 1.0 + zoom * 0.85;
    ctx.scale(camScale, camScale);
    ctx.globalAlpha = 1 - clamp01((p - 0.8) / 0.2);

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#78756E';
    ctx.fillText(D.introLead.toUpperCase(), 0, -54 * clamp01(enter));

    // Rounded Cypress Emblem Badge + Crisp Logotype
    const pillW = Math.min(W * 0.82, 260);
    ctx.save();
    ctx.scale(0.8 + 0.2 * enter, 0.8 + 0.2 * enter);
    ctx.fillStyle = CYPRESS;
    ctx.shadowColor = 'rgba(18,60,45,0.22)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.beginPath(); ctx.roundRect(-pillW / 2, -32, pillW, 64, 32); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    drawKazeEmblem(ctx, -pillW / 2 + 22, -13, 26, '#FAF9F6');
    ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FAF9F6';
    ctx.textAlign = 'left';
    ctx.fillText(D.brand.slice(0, 14), -pillW / 2 + 62, 1);
    ctx.restore();

    ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#57534E';
    ctx.textAlign = 'center';
    ctx.fillText('Anti-Canva Editorial Studio · ID', 0, 56);
    ctx.restore();
    return;
  }

  // --- BEAT 3 (4.2 – 6.5s): Floating Phone Studio Mockup + Flanking Kinetic Copy ---
  if (L < 6.5) {
    const p = (L - 4.2) / 2.3;
    const rise = easeOutExpo(p / 0.36);
    const drift = Math.sin(p * Math.PI) * 8;
    const outP = easeInOutCubic((p - 0.82) / 0.18);
    drawSoftStudioBg(1.25);

    // Subtle cypress halo behind phone
    const hg = ctx.createRadialGradient(cx, cy + 10, 18, cx, cy + 10, 175);
    hg.addColorStop(0, 'rgba(18, 60, 45, 0.24)');
    hg.addColorStop(0.6, 'rgba(200, 164, 100, 0.14)');
    hg.addColorStop(1, 'rgba(245, 242, 235, 0)');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 1 - outP;

    // Top & Bottom Kinetic Flanking Words
    const txtIn = easeOutExpo((p - 0.14) / 0.3);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(D.flankTop, cx, 78 + (1 - txtIn) * 24);
    ctx.font = 'italic 400 34px "Instrument Serif", Georgia, serif';
    ctx.fillStyle = CYPRESS;
    ctx.fillText(D.flankBot, cx, H - 72 - (1 - txtIn) * 20);

    // Floating Sleek Smartphone Mockup
    const pw = 198, ph = 382;
    const px = cx - pw / 2;
    const py = cy - ph / 2 + 8 + (1 - rise) * 240 - drift;
    ctx.save();
    ctx.shadowColor = 'rgba(14,14,16,0.28)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#0E0E10';
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 32); ctx.fill();
    ctx.restore();
    // Screen inner area
    const sx = px + 9, sy = py + 9, sw = pw - 18, sh = ph - 18;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 24); ctx.clip();
    ctx.fillStyle = '#FAF8F3'; ctx.fillRect(sx, sy, sw, sh);
    // Phone top notch + status
    ctx.fillStyle = '#0E0E10'; ctx.beginPath(); ctx.roundRect(cx - 26, sy + 7, 52, 12, 6); ctx.fill();
    // Mini Studio UI Header inside phone
    ctx.fillStyle = CYPRESS; ctx.fillRect(sx, sy + 28, sw, 42);
    drawKazeEmblem(ctx, sx + 12, sy + 40, 16, '#FAF9F6');
    ctx.fillStyle = '#FAF9F6'; ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(D.brand.toUpperCase().slice(0, 12), sx + 34, sy + 49);
    // Mini Artwork Card inside phone (uses uploaded banner in client mode!)
    const artY = sy + 82, artH = 158;
    if (!D.isSelf && UPLOADED_BANNER_IMG) {
      ctx.drawImage(UPLOADED_BANNER_IMG, sx + 10, artY, sw - 20, artH);
    } else {
      const ag = ctx.createLinearGradient(sx + 10, artY, sx + sw - 10, artY + artH);
      ag.addColorStop(0, '#123C2D'); ag.addColorStop(1, '#091E16');
      ctx.fillStyle = ag; ctx.beginPath(); ctx.roundRect(sx + 10, artY, sw - 20, artH, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(200,164,100,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, artY + artH / 2, 46, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#FAF8F3'; ctx.textAlign = 'center';
      ctx.font = 'italic 400 22px "Instrument Serif", Georgia, serif';
      ctx.fillText(D.isSelf ? 'Editorial 35mm' : D.brand.slice(0, 14), cx, artY + artH / 2);
    }
    // Mini Live Edit Pills inside phone
    ctx.fillStyle = '#EAE5D9'; ctx.beginPath(); ctx.roundRect(sx + 10, artY + artH + 12, sw - 20, 26, 6); ctx.fill();
    ctx.fillStyle = '#57534E'; ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Edit Teks · Export Canva .PPTX', sx + 18, artY + artH + 25);
    ctx.fillStyle = CYPRESS; ctx.beginPath(); ctx.roundRect(sx + 10, artY + artH + 46, sw - 20, 32, 16); ctx.fill();
    ctx.fillStyle = '#FAF9F6'; ctx.font = '700 10px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('EXPORT HD TANPA WATERMARK', cx, artY + artH + 62);
    ctx.restore();
    ctx.restore();
    return;
  }

  // --- BEAT 4 (6.5 – 8.0s): Bold Flowing Curved Brand Ribbon + Flying Preview Card ---
  if (L < 8.0) {
    const p = (L - 6.5) / 1.5;
    const sweep = easeInOutCubic(p);
    drawSoftStudioBg(1.0);

    // Sweeping Curved Brand Ribbon crossing diagonally
    ctx.save();
    ctx.strokeStyle = CYPRESS;
    ctx.lineWidth = 128;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const xStart = -140 + sweep * (W + 180);
    ctx.moveTo(xStart - 260, H * 0.78);
    ctx.bezierCurveTo(xStart - 90, H * 0.54, xStart + 40, H * 0.42, xStart + 210, H * 0.22);
    ctx.stroke();
    // Gold thin pinstripe running along the ribbon center
    ctx.strokeStyle = 'rgba(200,164,100,0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Tilted Floating Feature Card gliding along the ribbon curve
    const cardX = -110 + sweep * (W + 220);
    const cardY = H * 0.66 - sweep * (H * 0.34);
    const tilt = -0.22 + sweep * 0.16;
    ctx.save();
    ctx.translate(cardX, cardY);
    ctx.rotate(tilt);
    ctx.shadowColor = 'rgba(14,14,16,0.26)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#FAF9F6';
    ctx.beginPath(); ctx.roundRect(-118, -56, 236, 112, 18); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-118, -56, 236, 112, 18); ctx.stroke();
    ctx.fillStyle = CYPRESS; ctx.beginPath(); ctx.roundRect(-100, -38, 44, 44, 12); ctx.fill();
    drawKazeEmblem(ctx, -90, -28, 24, '#FAF9F6');
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = INK; ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(D.ribbonCardTitle.slice(0, 18), -44, -36);
    ctx.fillStyle = '#6E6C68'; ctx.font = '500 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(D.ribbonCardSub.slice(0, 22), -44, -12);
    ctx.fillStyle = GOLD; ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText('● LIVE STUDIO READY', -100, 24);
    ctx.restore();
    return;
  }

  // --- BEAT 5 (8.0 – 10.6s): Interactive UI Card Stack + Depth-of-Field Focus + Animated Cursor Tap ---
  if (L < 10.6) {
    const p = (L - 8.0) / 2.6;
    const tapT = clamp01((p - 0.46) / 0.18); // Tap occurs around t = 9.2s!
    const focusP = easeOutExpo(tapT);
    const enterP = easeOutExpo(p / 0.34);
    drawSoftStudioBg(0.95);

    const padX = 28, cardW = W - padX * 2;
    // Clean Search / Command Bar Header
    ctx.save();
    ctx.globalAlpha = clamp01(enterP) * (1 - focusP * 0.65);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(14,14,16,0.08)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    ctx.beginPath(); ctx.roundRect(padX, 68 + (1 - enterP) * 20, cardW, 44, 22); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = CYPRESS; ctx.beginPath(); ctx.arc(padX + 22, 90 + (1 - enterP) * 20, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6E6C68'; ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(D.searchLabel, padX + 40, 90 + (1 - enterP) * 20);
    ctx.restore();

    // 3 Stacked Studio Cards (Card #1 & #3 soften/recede on tap, Card #2 pops into crisp hero focus!)
    const baseYs = [152, 266, 380];
    [0, 2, 1].forEach((idx) => {
      const card = D.cards[idx];
      const isTarget = idx === 1;
      const cEnter = easeOutExpo((p - idx * 0.08) / 0.32);
      const yCard = baseYs[idx] + (1 - cEnter) * 44;
      const sc = isTarget ? (1.0 + focusP * 0.065) : (1.0 - focusP * 0.05);
      const alp = isTarget ? 1.0 : (1.0 - focusP * 0.68);

      ctx.save();
      ctx.globalAlpha = clamp01(cEnter) * alp;
      ctx.translate(cx, yCard + 48);
      ctx.scale(sc, sc);
      if (isTarget) {
        ctx.shadowColor = `rgba(18,60,45,${0.12 + focusP * 0.24})`;
        ctx.shadowBlur = 16 + focusP * 22;
        ctx.shadowOffsetY = 8 + focusP * 8;
      } else {
        ctx.shadowColor = 'rgba(14,14,16,0.06)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      }
      ctx.fillStyle = isTarget && focusP > 0.2 ? '#FFFFFF' : '#FAF9F6';
      ctx.beginPath(); ctx.roundRect(-cardW / 2, -48, cardW, 96, 18); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = isTarget ? (focusP > 0.15 ? CYPRESS : '#D6D1C6') : '#E4DFD4';
      ctx.lineWidth = isTarget && focusP > 0.15 ? 2.2 : 1.2;
      ctx.beginPath(); ctx.roundRect(-cardW / 2, -48, cardW, 96, 18); ctx.stroke();

      // Icon square
      ctx.fillStyle = isTarget ? CYPRESS : '#EAE5DA';
      ctx.beginPath(); ctx.roundRect(-cardW / 2 + 16, -26, 52, 52, 14); ctx.fill();
      if (isTarget) {
        drawKazeEmblem(ctx, -cardW / 2 + 29, -13, 26, '#FAF9F6');
      } else {
        ctx.fillStyle = CYPRESS; ctx.font = '800 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`0${idx + 1}`, -cardW / 2 + 42, 0);
      }

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = isTarget ? GOLD : '#8C887E';
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.fillText(card.k, -cardW / 2 + 80, -30);
      ctx.fillStyle = INK;
      ctx.font = '800 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(card.title, -cardW / 2 + 80, -14);
      ctx.fillStyle = '#57534E';
      ctx.font = '500 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(card.sub, -cardW / 2 + 80, 10);

      // Selected Checkmark Badge appears on tap!
      if (isTarget && focusP > 0.25) {
        ctx.fillStyle = CYPRESS;
        ctx.beginPath(); ctx.arc(cardW / 2 - 24, 0, 13 * focusP, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FAF9F6'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cardW / 2 - 29, 0); ctx.lineTo(cardW / 2 - 25, 4); ctx.lineTo(cardW / 2 - 18, -4);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Animated Vector Pointer Cursor gliding in & tapping Card #2!
    const curMove = easeInOutCubic((p - 0.14) / 0.32);
    const curX = W * 0.84 - curMove * (W * 0.30);
    const curY = H * 0.78 - curMove * (H * 0.27);
    const tapSquash = p >= 0.45 && p < 0.56 ? 0.84 : 1.0;

    // Tap ripple ring
    if (p >= 0.46 && p < 0.78) {
      const rp0 = (p - 0.46) / 0.32;
      ctx.strokeStyle = `rgba(18, 60, 45, ${0.55 * (1 - rp0)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(curX, curY, 10 + rp0 * 44, 0, Math.PI * 2); ctx.stroke();
    }
    if (p > 0.1) {
      ctx.save();
      ctx.translate(curX, curY);
      ctx.scale(tapSquash, tapSquash);
      ctx.fillStyle = '#0E0E10';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.lineTo(7, 20); ctx.lineTo(13, 30); ctx.lineTo(17, 28); ctx.lineTo(11, 18); ctx.lineTo(20, 17);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // --- BEAT 6 (10.6 – 12.4s): Full-Bleed Cypress Takeover + Pill CTA Morph into Circle Arrow ---
  if (L < 12.4) {
    const p = (L - 10.6) / 1.8;
    const wipe = easeOutExpo(p / 0.28);
    const morph = easeInOutCubic((p - 0.55) / 0.32);
    const exitScale = easeInOutCubic((p - 0.84) / 0.16);

    drawSoftStudioBg(0.8);
    // Expanding Deep Cypress Full-Bleed Takeover
    ctx.save();
    ctx.fillStyle = CYPRESS;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(W, H) * 0.85 * wipe, 0, Math.PI * 2);
    ctx.fill();

    // Subtle radial spotlight inside cypress takeover
    const cg = ctx.createRadialGradient(cx, cy, 10, cx, cy, W * 0.75);
    cg.addColorStop(0, 'rgba(200,164,100,0.16)');
    cg.addColorStop(1, 'rgba(18,60,45,0)');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);

    // Kicker above CTA pill
    ctx.globalAlpha = clamp01((p - 0.1) / 0.2) * (1 - morph);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = GOLD;
    ctx.fillText(D.isSelf ? 'COBA GRATIS DI BROWSER' : 'PENAWARAN TERBATAS', cx, cy - 68);
    ctx.font = 'italic 400 32px "Instrument Serif", Georgia, serif';
    ctx.fillStyle = '#FAF9F6';
    ctx.fillText(D.isSelf ? 'Siap naik kelas?' : D.brand.slice(0, 18), cx, cy - 34);

    // Crisp White Pill CTA that smoothly morphs into a circular arrow button!
    ctx.globalAlpha = 1 - exitScale;
    const pillStartW = 228, pillEndW = 64, pillH = 64;
    const curW = pillStartW - (pillStartW - pillEndW) * morph;
    const popS = easeOutBack((p - 0.12) / 0.26) * (1 + exitScale * 0.5);
    ctx.save();
    ctx.translate(cx, cy + 34);
    ctx.scale(popS, popS);
    ctx.fillStyle = '#FAF9F6';
    ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.beginPath(); ctx.roundRect(-curW / 2, -pillH / 2, curW, pillH, pillH / 2); ctx.fill();
    ctx.shadowBlur = 0;

    if (morph < 0.45) {
      ctx.globalAlpha = (1 - morph / 0.45) * (1 - exitScale);
      ctx.fillStyle = CYPRESS;
      ctx.font = '800 17px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.cta.slice(0, 20), 0, 1);
    } else {
      ctx.globalAlpha = clamp01((morph - 0.45) / 0.3) * (1 - exitScale);
      ctx.fillStyle = CYPRESS;
      ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('→', 0, 1);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // --- BEAT 7 (12.4 – 14.0s): Pure Archival Emblem Closer + Sonic Chime ---
  const p = (L - 12.4) / 1.6;
  const pop = easeOutBack(p / 0.38);
  const ringP = easeOutExpo(p / 0.72);
  drawSoftStudioBg(0.85);

  // Expanding thin antique-gold chime ring
  ctx.strokeStyle = `rgba(200,164,100,${0.65 * (1 - ringP)})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy - 28, 34 + ringP * 92, 0, Math.PI * 2); ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy - 28);
  ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
  ctx.fillStyle = CYPRESS;
  ctx.shadowColor = 'rgba(18,60,45,0.22)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  ctx.beginPath(); ctx.roundRect(-38, -38, 76, 76, 22); ctx.fill();
  ctx.shadowBlur = 0;
  drawKazeEmblem(ctx, -18, -18, 36, '#FAF9F6');
  ctx.restore();

  const txtA = easeOutExpo((p - 0.16) / 0.35);
  ctx.globalAlpha = txtA;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(D.brand, cx, cy + 44);
  ctx.fillStyle = CYPRESS_HI;
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText(D.url.toUpperCase(), cx, cy + 74);
  ctx.fillStyle = '#78756E';
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillText('KAZEPLAY · EDITORIAL DESIGN HOUSE', cx, H - 44);
  ctx.globalAlpha = 1;
}

function drawMotion(ctx, W, H, t, preset) {
  if (preset === 'kazeplay_kinetic') {
    drawKazePlaySignatureKinetic(ctx, W, H, t);
    return;
  }
  const T = motionData();
  const L = t % 6;
  ctx.clearRect(0, 0, W, H); ctx.textBaseline = 'top';
  if (preset === 'apple_kinetic') {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const words = T.title.split(/\s+/);
    words.forEach((w, i) => {
      const p = easeOutExpo((L - 0.3 - i * 0.28) / 0.7);
      const out = clamp01((L - 5) / 0.8);
      ctx.globalAlpha = p * (1 - out);
      ctx.font = `700 ${Math.min(64, W / (Math.max(5, w.length) * 0.62))}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = i % 3 === 2 ? '#d4b886' : '#f5f5f7';
      ctx.textAlign = 'left'; ctx.save(); ctx.translate(W * 0.1, H * 0.16 + i * (H * 0.085));
      ctx.scale(0.9 + 0.1 * p, 0.9 + 0.1 * p); ctx.fillText(w, 0, (1 - p) * 24); ctx.restore();
    });
    ctx.globalAlpha = easeOutExpo((L - 2.8) / 0.6) * (1 - clamp01((L - 5) / 0.8));
    ctx.fillStyle = '#f5f5f7'; ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText(T.brand.toUpperCase(), W * 0.1, H * 0.86); ctx.globalAlpha = 1;
  } else if (preset === 'dumbar_grid') {
    ctx.fillStyle = '#0c0c0e'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.08)';
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo((W / 6) * i, 0); ctx.lineTo((W / 6) * i, H); ctx.stroke(); }
    const bar = easeOutExpo(L / 0.8); ctx.fillStyle = '#df3c24'; ctx.fillRect(0, H * 0.3, W * bar, H * 0.11);
    ctx.fillStyle = '#faf8f3'; ctx.textAlign = 'left';
    const sl = easeOutExpo((L - 0.4) / 0.8); ctx.save(); ctx.beginPath(); ctx.rect(0, H * 0.45, W, H * 0.3); ctx.clip();
    ctx.font = `800 ${W * 0.11}px "Plus Jakarta Sans", sans-serif`;
    mWrap(ctx, T.title.toUpperCase(), W * 0.84).slice(0, 3).forEach((ln, i) => ctx.fillText(ln, W * 0.08, H * 0.46 + i * W * 0.12 + (1 - sl) * 80));
    ctx.restore();
    for (let y = H * 0.3; y < H * 0.41; y += 8) { ctx.fillStyle = `rgba(12,12,14,${0.6 + 0.4 * Math.sin(L * 6 + y)})`; ctx.fillRect(0, y, W, 2); }
    ctx.fillStyle = '#8e8b85'; ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(T.brand.toUpperCase() + ' · SWISS KINETIC', W * 0.08, H * 0.08);
    ctx.fillStyle = '#faf8f3'; ctx.fillRect(W * 0.08, H * 0.88, W * 0.84 * easeOutExpo((L - 2) / 0.7), 3);
  } else if (preset === 'linear_3d') {
    const g = ctx.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H * 0.4, W); g.addColorStop(0, '#1b1b22'); g.addColorStop(1, '#09090b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H * 0.4);
    for (let i = 4; i >= 0; i--) {
      const a = L * 0.6 + i * 0.5; const sc = 0.55 + 0.1 * i; ctx.save();
      ctx.transform(Math.cos(a) * sc, Math.sin(a) * 0.35 * sc, -Math.sin(a) * 0.35 * sc, Math.cos(a) * sc, 0, i * 18);
      ctx.strokeStyle = `rgba(212,184,134,${0.15 + i * 0.12})`; ctx.lineWidth = 1.5; ctx.strokeRect(-W * 0.3, -W * 0.3, W * 0.6, W * 0.6); ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = '#fafafa'; ctx.textAlign = 'center'; ctx.font = `700 ${W * 0.09}px "Plus Jakarta Sans", sans-serif`;
    const p = easeOutExpo((L - 0.5) / 0.9); ctx.globalAlpha = p;
    mWrap(ctx, T.title, W * 0.8).slice(0, 3).forEach((ln, i) => ctx.fillText(ln, W / 2, H * 0.66 + i * W * 0.1 + (1 - p) * 20)); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fafafa'; ctx.beginPath(); ctx.roundRect(W * 0.25, H * 0.9, W * 0.5, 38, 19); ctx.fill();
    ctx.fillStyle = '#09090b'; ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(T.cta.replace(' →', ''), W / 2, H * 0.9 + 12);
  } else {
    ctx.fillStyle = '#f4efe4'; ctx.fillRect(0, 0, W, H);
    const bars = H * 0.09 * easeOutExpo(L / 0.8); ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, W, bars); ctx.fillRect(0, H - bars, W, bars);
    ctx.fillStyle = '#9a7640'; ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.globalAlpha = easeOutExpo((L - 0.8) / 0.6); ctx.fillText(T.brand.toUpperCase() + ' PRESENTS', W / 2, H * 0.3); ctx.globalAlpha = 1;
    ctx.fillStyle = '#141416';
    ctx.font = `italic 400 ${W * 0.13}px "Instrument Serif", Georgia, serif`;
    mWrap(ctx, T.title, W * 0.82).slice(0, 3).forEach((ln, i) => { ctx.globalAlpha = easeOutExpo((L - 1 - i * 0.2) / 1); ctx.fillText(ln, W / 2, H * 0.38 + i * W * 0.14); });
    ctx.globalAlpha = 1;
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
  }
}

function motionLoop(now) {
  const c = document.getElementById('motionCanvas'); if (!c) return;
  const t = MOTION.playing ? (now - MOTION.t0) / 1000 : MOTION.frozen || 0;
  if (MOTION.playing) MOTION.frozen = t;
  drawMotion(c.getContext('2d'), c.width, c.height, t, MOTION.preset);
  MOTION.raf = requestAnimationFrame(motionLoop);
}

function setMotionPreset(p, btn) {
  MOTION.preset = p; MOTION.t0 = performance.now(); MOTION.playing = true; MOTION.lastBeatCue = -1;
  document.querySelectorAll('#motionPresets .r-pill').forEach((b) => b.classList.toggle('active', b === btn));
  const lbl = document.getElementById('motionSel'); if (lbl) lbl.textContent = btn ? btn.textContent : p;
}

function setMotionMode(mode, btn) {
  MOTION.mode = mode; MOTION.t0 = performance.now(); MOTION.playing = true; MOTION.lastBeatCue = -1;
  document.querySelectorAll('#motionModeTabs .r-pill').forEach((b) => b.classList.toggle('active', b === btn));
}

function toggleMotionSound(btn) {
  MOTION.sound = !MOTION.sound;
  if (btn) btn.textContent = MOTION.sound ? 'Suara UI: ON' : 'Suara UI: OFF';
  if (MOTION.sound) playMotionSfx('pop');
}

function toggleMotion() {
  MOTION.playing = !MOTION.playing;
  if (MOTION.playing) MOTION.t0 = performance.now() - (MOTION.frozen || 0) * 1000;
}

function accMotionPreset() {
  localStorage.setItem('kp_motion_preset', MOTION.preset);
  const m = document.getElementById('motionAccMsg');
  if (m) m.textContent = `Gaya "${MOTION.preset}" disimpan sebagai pilihan kampanye kamu.`;
}

function recordMotion() {
  const c = document.getElementById('motionCanvas');
  if (!c || !c.captureStream || !window.MediaRecorder) { alert('Browser tidak mendukung perekaman video.'); return; }
  const chunks = [];
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: 'video/webm' });
  const durMs = MOTION.preset === 'kazeplay_kinetic' ? 14000 : 6000;
  const m = document.getElementById('motionAccMsg');
  if (m) m.textContent = `Merekam video motion graphics (${Math.round(durMs / 1000)} detik)...`;
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
    a.download = `kazeplay_motion_${MOTION.preset}_${MOTION.mode}.webm`;
    a.click();
    if (m) m.textContent = 'Video preview .webm berhasil diunduh!';
  };
  MOTION.t0 = performance.now(); MOTION.playing = true; MOTION.lastBeatCue = -1;
  rec.start();
  setTimeout(() => rec.stop(), durMs);
}

window.addEventListener('DOMContentLoaded', () => {
  initAdsPage();
  if (document.getElementById('motionCanvas')) MOTION.raf = requestAnimationFrame(motionLoop);
});
