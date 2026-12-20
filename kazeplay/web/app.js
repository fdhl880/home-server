let BOOTSTRAP = null;
let SELECTED_SKU = null;

function rp(val) {
  return 'Rp ' + Number(val || 0).toLocaleString('id-ID');
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

function switchTab(tab) {
  document.querySelectorAll('.pill').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === 'tab-' + tab));
}

document.querySelectorAll('.pill').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

async function loadBootstrap() {
  try {
    const res = await fetch('/api/bootstrap');
    BOOTSTRAP = await res.json();
    renderAll();
  } catch (err) {
    // Graceful Cloud Edge / Offline Fallback: Gaming Tools remain 100% usable!
    document.getElementById('eventRibbon').innerHTML =
      '⚡ Mode Hemat / Edge — Tools Gaming Gratis tetap aktif 100%! Server toko utama sedang sinkronisasi.';
  }
}

function renderAll() {
  if (!BOOTSTRAP) return;
  const ev = BOOTSTRAP.active_event || {};
  const st = BOOTSTRAP.stats || {};

  document.getElementById('eventRibbon').innerHTML =
    `🔥 EVENT TERDEKAT: <strong>${escapeHtml(ev.name)} (${escapeHtml(ev.countdown_label)})</strong> — Pakai kode <code>${escapeHtml(ev.promo_code)}</code> diskon <strong>${ev.discount_pct || 0}%</strong> otomatis!`;

  document.getElementById('heroBadge').textContent = `${BOOTSTRAP.payment_provider} OTOMATIS 24 JAM • ${ev.countdown_label || 'LIVE'}`;
  document.getElementById('stProvider').textContent = BOOTSTRAP.payment_provider || 'QRIS';
  document.getElementById('stOrders').textContent = st.paid_orders_count || 0;
  document.getElementById('stAds').textContent = st.active_ads_count || 0;
  document.getElementById('stEvent').textContent = ev.countdown_label || 'LIVE';

  // Active Paid Web Banners
  const bWrap = document.getElementById('sponsoredBanners');
  const banners = BOOTSTRAP.active_web_banners || [];
  bWrap.innerHTML = banners.map(b => `
    <div class="banner-slot">
      <div>
        <div style="font-size:11px; color:var(--warn); font-weight:700;">📢 SPONSORED • KAZEPLAY SELF-SERVE ADS</div>
        <strong>${escapeHtml(b.title)}</strong> — <span style="color:var(--muted); font-size:13.5px;">${escapeHtml(b.body)}</span>
      </div>
      ${b.tracked_url ? `<a class="btn" style="width:auto; padding:8px 14px;" href="${escapeHtml(b.tracked_url)}" target="_blank" rel="noopener">Kunjungi ↗</a>` : ''}
    </div>
  `).join('');

  // Products Catalog (with live studio design preview thumbnails!)
  const pGrid = document.getElementById('productGrid');
  pGrid.innerHTML = (BOOTSTRAP.products || []).map(p => `
    <div class="card ${p.is_event_hero ? 'hero-event' : ''}">
      <div>
        ${p.preview_url ? `<img src="${escapeHtml(p.preview_url)}" alt="${escapeHtml(p.name)}" style="width:100%; aspect-ratio:1/1; object-fit:cover; border-radius:12px; margin-bottom:12px; border:1px solid var(--border);" loading="lazy" />` : ''}
        <div class="badge" style="border-color:${escapeHtml(p.accent_color)}; color:${escapeHtml(p.accent_color)};">
          ${p.is_event_hero ? '🔥 SOROTAN EVENT TERDEKAT' : escapeHtml(p.category)}
        </div>
        <h3>${escapeHtml(p.name)}</h3>
        <p class="desc" style="margin:8px 0;">${escapeHtml(p.description)}</p>
        <div style="font-size:12px; color:#cbd5e1;">📦 ${escapeHtml(p.format_label)} + Editor Browser Offline</div>
      </div>
      <div>
        <div class="price-row" style="margin-bottom:10px;">
          <span class="price">${rp(p.price_idr)}</span>
          <span class="strike">${rp(p.original_price_idr)}</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-outline" style="width:44%;" onclick="openPreview('${escapeHtml(p.sku)}')">👁️ Preview</button>
          <button class="btn" style="width:56%;" onclick="openCheckout('${escapeHtml(p.sku)}')">💳 Beli</button>
        </div>
      </div>
    </div>
  `).join('');

  // Live Media Kit summary line
  const mkEl = document.getElementById('mediaKitLine');
  if (mkEl) {
    mkEl.textContent = `👥 ${st.users_count || 0} Member Bot • 🌐 ${st.web_visits || 0} Kunjungan Web • 👆 ${st.total_ad_clicks || 0} Klik Iklan Terlacak • 🛡️ Anti-Judol 100%`;
  }

  // Ad Packages
  const adList = document.getElementById('adPackagesList');
  const adSel = document.getElementById('adPackageSelect');
  adList.innerHTML = (BOOTSTRAP.ad_packages || []).map(pkg => `
    <div class="card">
      <div>
        <div class="badge">${escapeHtml(pkg.code)} • ${pkg.duration_hours} JAM</div>
        <h3>${escapeHtml(pkg.name)}</h3>
        <p class="desc" style="margin-top:6px;">${escapeHtml(pkg.description)}</p>
      </div>
      <div class="price">${rp(pkg.price_idr)}</div>
    </div>
  `).join('');
  adSel.innerHTML = (BOOTSTRAP.ad_packages || []).map(pkg =>
    `<option value="${escapeHtml(pkg.code)}">${escapeHtml(pkg.name)} — ${rp(pkg.price_idr)}</option>`
  ).join('');

  // Radar Giveaways
  const rGrid = document.getElementById('radarGrid');
  const gives = BOOTSTRAP.recent_giveaways || [];
  if (!gives.length) {
    rGrid.innerHTML = '<div class="card"><h3>🎮 Radar Game Gratis</h3><p class="desc">Server sedang menarik data giveaway terbaru dari GamerPower.com. Coba refresh beberapa saat lagi atau ketik /radar di Bot Telegram KazePlay!</p></div>';
  } else {
    rGrid.innerHTML = gives.map(g => `
      <div class="card">
        <div>
          <div class="badge">${escapeHtml(g.platform)} • ${escapeHtml(g.worth)} → GRATIS</div>
          <h3>${escapeHtml(g.title)}</h3>
        </div>
        <a class="btn btn-ok" style="text-align:center;" href="${escapeHtml(g.open_url)}" target="_blank" rel="noopener">🎁 Klaim Game Gratis ↗</a>
      </div>
    `).join('');
  }
}

function openPreview(sku) {
  const prod = (BOOTSTRAP?.products || []).find(p => p.sku === sku);
  if (!prod) return;
  document.getElementById('pvTitle').textContent = prod.name;
  document.getElementById('pvImg').src = prod.preview_url || '';
  document.getElementById('pvDesc').textContent = prod.description;
  const isWeb = prod.category === 'WEBSITE_TEMPLATE';
  document.getElementById('pvDeliverables').innerHTML =
    `<strong>📦 Isi Lengkap File di Dalam ZIP:</strong><br>` +
    (isWeb ? `• <strong>Full Source Code Website Responsif</strong> (HTML/CSS/JS + 1-File Config + Panduan Deploy Gratis)<br>` : '') +
    `• <strong>EDIT_LANGSUNG_DI_BROWSER.html</strong> (Editor offline HP/Laptop → download PNG HD 1 klik)<br>` +
    `• <strong>Template_Presentasi_5Slide.pptx</strong> (PowerPoint / Google Slides / Canva)<br>` +
    `• <strong>IG Feed 1080×1080 + IG Story 1080×1920 + Poster A4</strong> (Vektor SVG Tajam)`;
  document.getElementById('pvBuyBtn').onclick = () => { closePreview(); openCheckout(sku); };
  document.getElementById('previewModal').classList.add('open');
}

function closePreview() {
  document.getElementById('previewModal').classList.remove('open');
}

function updateAdPreview() {
  const t = document.getElementById('adTitle')?.value?.trim() || 'Open Registration Turnamen MLBB Prize Pool 2 Juta!';
  const b = document.getElementById('adBody')?.value?.trim() || 'Tulis detail promo kamu di atas untuk melihat tampilan langsung iklanmu di Web & Telegram KazePlay.';
  const u = document.getElementById('adUrl')?.value?.trim() || '';
  document.getElementById('adPrevTitle').textContent = '📢 [SPONSORED] ' + t;
  document.getElementById('adPrevBody').textContent = b + (u ? ' • 🔗 ' + u : '');
}

function openCheckout(sku) {
  SELECTED_SKU = sku;
  const prod = (BOOTSTRAP?.products || []).find(p => p.sku === sku);
  if (!prod) return;
  document.getElementById('mTitle').textContent = prod.name;
  document.getElementById('mSubtitle').textContent = `Harga normal ${rp(prod.price_idr)} — Pembayaran QRIS (GoPay/DANA/OVO/Bank) → download instan!`;
  document.getElementById('mPromoCode').value = BOOTSTRAP?.active_event?.promo_code || '';
  document.getElementById('mForm').style.display = 'block';
  document.getElementById('mInvoice').style.display = 'none';
  document.getElementById('checkoutModal').classList.add('open');
}

function closeModal() {
  document.getElementById('checkoutModal').classList.remove('open');
}

async function confirmProductCheckout() {
  const res = await fetch('/api/orders/product', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sku: SELECTED_SKU,
      buyer_name: document.getElementById('mBuyerName').value || 'Pelanggan Web',
      buyer_email: document.getElementById('mBuyerEmail').value || '',
      promo_code: document.getElementById('mPromoCode').value || '',
    }),
  });
  const data = await res.json();
  if (!data.ok) {
    alert(data.error || 'Gagal membuat invoice');
    return;
  }
  showInvoiceBox(data);
}

async function submitAdOrder() {
  const errEl = document.getElementById('adError');
  errEl.textContent = '';
  const res = await fetch('/api/orders/ad', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      package_code: document.getElementById('adPackageSelect').value,
      advertiser_name: document.getElementById('adName').value || 'Pengiklan Web',
      title: document.getElementById('adTitle').value,
      body: document.getElementById('adBody').value,
      target_url: document.getElementById('adUrl').value,
    }),
  });
  const data = await res.json();
  if (!data.ok) {
    errEl.textContent = (data.reasons ? data.reasons.join(' | ') : data.error) || 'Gagal memproses iklan.';
    return;
  }
  document.getElementById('mTitle').textContent = 'Invoice Iklan Self-Serve';
  document.getElementById('mSubtitle').textContent = `Campaign ${data.campaign_id} lolos moderasi!`;
  document.getElementById('mForm').style.display = 'none';
  document.getElementById('checkoutModal').classList.add('open');
  showInvoiceBox(data);
}

function showInvoiceBox(inv) {
  document.getElementById('mForm').style.display = 'none';
  const box = document.getElementById('mInvoice');
  box.style.display = 'block';
  box.innerHTML = `
    <div class="result-box">
      <div><strong>Order ID:</strong> <code>${escapeHtml(inv.order_id)}</code></div>
      <div><strong>Total Bayar:</strong> <span style="color:var(--ok); font-weight:800;">${rp(inv.amount_idr)}</span></div>
      <div><strong>Metode:</strong> ${escapeHtml(inv.provider)}</div>
      ${inv.qr_image_url ? `<div style="text-align:center; margin-top:10px;"><img src="${escapeHtml(inv.qr_image_url)}" alt="QRIS Dinamis" style="width:220px; height:220px; border-radius:12px; background:#fff; padding:8px;" /></div>` : ''}
      ${inv.provider === 'BANK_TRANSFER_BNI' && inv.qr_string ? `<div style="margin-top:8px; color:var(--warn); font-weight:600;">🏦 ${escapeHtml(inv.qr_string)}</div>` : ''}
    </div>
    <div style="display:flex; flex-direction:column; gap:8px; margin-top:12px;">
      ${inv.sandbox ? `<button class="btn btn-ok" onclick="triggerMockPay('${escapeHtml(inv.order_id)}')">✅ [SANDBOX] Simulasi Bayar Lunas Sekarang</button>` : (inv.provider === 'BANK_TRANSFER_BNI' ? '<div class="desc">Setelah transfer nominal tepat ke BNI, klik Cek Status Pembayaran setelah admin konfirmasi.</div>' : `<a class="btn" style="text-align:center;" href="${escapeHtml(inv.payment_url)}" target="_blank">💳 Bayar QRIS Sekarang ↗</a>`)}
      <button class="btn btn-outline" onclick="checkOrder('${escapeHtml(inv.order_id)}')">🔄 Cek Status Pembayaran</button>
      <button class="btn btn-outline" onclick="closeModal()">Tutup</button>
    </div>
  `;
}

async function triggerMockPay(orderId) {
  const res = await fetch(`/api/payments/mock-pay/${encodeURIComponent(orderId)}`, { method: 'POST' });
  const data = await res.json();
  if (data.ok) {
    await checkOrder(orderId);
    loadBootstrap();
  }
}

async function checkOrder(orderId) {
  const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
  const d = await res.json();
  const box = document.getElementById('mInvoice');
  if (d.status === 'PAID' || d.status === 'DELIVERED') {
    box.innerHTML = `
      <div class="result-box" style="border-color:var(--ok);">
        <strong style="color:var(--ok);">✅ PEMBAYARAN LUNAS & TERKIRIM!</strong><br/>
        Order <code>${escapeHtml(d.order_id)}</code> selesai diproses otomatis.
      </div>
      <div style="display:flex; flex-direction:column; gap:8px; margin-top:12px;">
        ${d.download_url ? `<a class="btn btn-ok" style="text-align:center;" href="${escapeHtml(d.download_url)}">⬇️ Download Paket ZIP (.PPTX + IG + Poster)</a>` : '<div class="desc">📢 Iklan kamu sudah aktif tayang! Refresh halaman untuk melihat banner web.</div>'}
        <button class="btn btn-outline" onclick="closeModal()">Selesai</button>
      </div>
    `;
  } else {
    alert(`Status order ${orderId}: ${d.status}. Selesaikan pembayaran QRIS lalu cek kembali.`);
  }
}

// === SEO GAMING TOOLS (100% Client-Side Fast) ===
function calcWinrate() {
  const m = parseFloat(document.getElementById('wrMatch').value);
  const w = parseFloat(document.getElementById('wrNow').value);
  const t = parseFloat(document.getElementById('wrTarget').value);
  const out = document.getElementById('wrResult');
  if (!m || isNaN(w) || isNaN(t) || t >= 100 || t <= 0) {
    out.textContent = 'Masukkan angka valid (target < 100%).';
    return;
  }
  if (t <= w) {
    out.innerHTML = `🎉 Winrate kamu (<strong>${w}%</strong>) sudah mencapai / melebihi target <strong>${t}%</strong>!`;
    return;
  }
  const curWin = m * (w / 100);
  const need = Math.ceil((t * m - 100 * curWin) / (100 - t));
  out.innerHTML = `🔥 Kamu butuh <strong>${need} kali WIN berturut-turut</strong> (tanpa kalah) untuk mencapai Winrate <strong>${t}%</strong>!`;
}

function generateNicks() {
  const base = (document.getElementById('nickInput').value || 'Kaze').trim();
  const styles = [
    `⚡ Ｋａｚｅ・${base} ツ`,
    `★彡[${base}]彡★`,
    `꧁༺${base}༻꧂`,
    `『${base.toUpperCase()}』×͜×`,
    `亗 ${base} • ID 亗`,
    `✦ ${base}.exe ✦`,
  ];
  const wrap = document.getElementById('nickResults');
  wrap.innerHTML = styles.map(s => `
    <div class="nick-item">
      <span>${escapeHtml(s)}</span>
      <button class="small-btn" onclick="navigator.clipboard.writeText('${escapeHtml(s).replace(/'/g, "\\'")}'); this.textContent='Copied!'">Copy</button>
    </div>
  `).join('');
}

function calcDiamond() {
  const need = parseFloat(document.getElementById('dmNeed').value) || 0;
  const rate = parseFloat(document.getElementById('dmRate').value) || 28500;
  const est = Math.ceil((need / 100) * rate);
  document.getElementById('dmResult').innerHTML =
    `💰 Estimasi biaya untuk <strong>${need} Diamond</strong> ≈ <strong>${rp(est)}</strong> (hemat pakai promo event bulanan!).`;
}

generateNicks();
loadBootstrap();
