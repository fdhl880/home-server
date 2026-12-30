// KazePlay Checkout v2 — E-Wallet 081366948415 + Binance Pay QR + Proof Upload -> Telegram ACC,
// 3D Printed Receipt, Admin QA Mode, Sold-Out Vault & 5-Year Roadmap UI.
// Loaded AFTER app.js: these declarations intentionally override the legacy QiosPay UI.
(function () {
  const CONTACT = 'kazeplayid@gmail.com';
  const EW_NUMBER = '081366948415';
  const PM_GROUPS_V2 = [
    { title: 'E-Wallet · transfer ke 081366948415 (Wajib Unggah Bukti Transfer)', items: [
      { code: 'GOPAY', name: 'GoPay', sub: 'Kode unik 3 digit' },
      { code: 'DANA', name: 'DANA', sub: 'Kode unik 3 digit' },
      { code: 'SHOPEEPAY', name: 'ShopeePay', sub: 'Kode unik 3 digit' },
      { code: 'OVO', name: 'OVO', sub: 'Kode unik 3 digit' },
    ] },
    { title: 'Crypto · Binance Pay USDT (Wajib Unggah Bukti Transfer)', items: [{ code: 'BINANCE_PAY', name: 'Binance Pay QR', sub: 'Scan & unggah bukti' }] },
  ];
  const $ = (id) => document.getElementById(id);
  const money = (v) => 'Rp ' + Number(v || 0).toLocaleString('id-ID');
  const h = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let PROOF_DATAURL = '';
  let LAST_INV = null;

  window.renderPaymentMethods = function () {
    if (!['GOPAY', 'DANA', 'SHOPEEPAY', 'OVO', 'BINANCE_PAY'].includes(SELECTED_PM)) SELECTED_PM = 'GOPAY';
    const mount = $('paymentMethodsMount');
    if (!mount) return;
    const submitBtn = $('ckSubmitBtn');
    const inMaint = Boolean(window.KazeHealth && window.KazeHealth.isMaintenance && window.KazeHealth.isMaintenance());
    if (inMaint) {
      mount.innerHTML = `
        <div style="background:#1c0c0e;border:1px solid #ef4444;padding:16px;color:#fecaca;margin:8px 0;">
          <div class="mono" style="font-size:11px;font-weight:800;letter-spacing:.12em;color:#fca5a5;margin-bottom:6px;">⚠ SEDANG GANGGUAN / MAINTENANCE</div>
          <div style="font-size:13px;line-height:1.55;color:#f5f2eb;">Mohon maaf, server pembayaran sedang dalam gangguan / maintenance sementara. <strong>Mohon jangan transfer terlebih dahulu</strong> agar dana Anda tetap aman — silakan coba beberapa menit lagi.</div>
          <button type="button" class="btn btn-ghost" style="margin-top:12px;color:#faf9f6;border-color:#fca5a5;padding:8px 12px;font-size:12px;" onclick="window.KazeHealth&&window.KazeHealth.checkNow(true).then(()=>window.renderPaymentMethods())">🔄 Cek Status Server Sekarang</button>
        </div>`;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Pembayaran Sedang Maintenance'; }
      return;
    }
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Buat Invoice & Nominal Unik Sekarang →'; }
    mount.innerHTML = PM_GROUPS_V2.map((g) => `
      <div class="pm-group-title">${h(g.title)}</div>
      <div class="pm-grid">${g.items.map((m) => `<button type="button" class="pm-opt ${SELECTED_PM === m.code ? 'active' : ''}" onclick="SELECTED_PM='${m.code}'; renderPaymentMethods();"><div class="pm-name">${h(m.name)}</div><div class="pm-sub">${h(m.sub)}</div></button>`).join('')}</div>`).join('');
  };
  window.addEventListener('kaze:health-change', () => {
    const m = $('checkoutModal');
    if (m && m.classList.contains('open')) window.renderPaymentMethods();
  });

  window.renderBrokerInvoice = function (inv) {
    LAST_INV = inv; PROOF_DATAURL = '';
    if (window.KazeAccount && inv && inv.order_id) window.KazeAccount.recordOrder(inv.order_id);
    window.setBrokerStep(2);
    $('ckStep1').style.display = 'none';
    const step2 = $('ckStep2'); step2.style.display = 'block';
    const crypto = inv.provider === 'BINANCE_PAY';
    step2.innerHTML = `
      <div class="invoice-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap;">
          <span class="mono" style="font-size:12px;color:#d4b886;font-weight:800;">#${h(inv.order_id)}</span>
          <span id="ckTimer" class="mono" style="font-size:12px;color:#fbbf24;font-weight:800;">15:00</span>
        </div>
        <div style="font-size:12px;color:#9c9992;margin-bottom:6px;">Metode: <strong style="color:#fff;">${h(inv.payment_method_label || inv.payment_method)}</strong></div>
        ${crypto ? `
          <div class="copy-row"><div><div style="font-size:11px;color:#9c9992;">Total bayar (USDT)</div><div class="mono" style="font-size:24px;font-weight:800;color:#d4b886;">${h(inv.amount_usdt)} USDT</div></div><button type="button" class="copy-btn" onclick="copyText('${h(inv.amount_usdt)}', this)">Salin</button></div>
          <div style="background:#fff;padding:12px;margin:12px 0;text-align:center;"><img src="${h(inv.binance_qr_url)}" alt="Binance Pay QR" style="width:min(260px,100%);height:auto;pointer-events:auto;" /><div class="mono" style="font-size:11px;color:#0e0e10;margin-top:6px;">Binance Pay ID: ${h(inv.binance_pay_id)}</div></div>`
        : `
          <div class="copy-row"><div><div style="font-size:11px;color:#9c9992;">1 · Transfer NOMINAL TEPAT (kode unik +${h(inv.unique_code)})</div><div class="mono" style="font-size:24px;font-weight:800;color:#d4b886;">${money(inv.amount_idr)}</div></div><button type="button" class="copy-btn" onclick="copyText('${h(inv.amount_idr)}', this)">Salin</button></div>
          <div class="copy-row"><div><div style="font-size:11px;color:#9c9992;">2 · Tujuan ${h(inv.payment_method)} (GoPay / DANA / ShopeePay / OVO)</div><div class="mono" style="font-size:22px;font-weight:800;letter-spacing:.04em;">${EW_NUMBER}</div></div><button type="button" class="copy-btn" onclick="copyText('${EW_NUMBER}', this)">Salin</button></div>`}
        <div style="margin-top:14px;padding-top:12px;border-top:1px solid #2a2a30;">
          <div class="mono" style="font-size:10.5px;color:#d4b886;letter-spacing:.12em;margin-bottom:8px;">3 · WAJIB UNGGAH BUKTI TRANSFER (SEMUA PEMBAYARAN)</div>
          <input id="ckProofFile" type="file" accept="image/png,image/jpeg,image/webp" class="input" style="background:#18181c;color:#f7f5f0;border-color:#2d2d34;" onchange="ckProofPicked(this)" />
          <img id="ckProofThumb" alt="" style="display:none;max-height:120px;margin-top:8px;border:1px solid #2d2d34;" />
          <button id="ckProofBtn" type="button" class="btn tier-btn-inv btn-block" style="margin-top:10px;" onclick="ckSubmitProof()">Kirim Bukti &amp; Minta ACC Admin</button>
          <div id="ckProofMsg" style="font-size:12px;margin-top:8px;font-weight:700;color:#d4b886;"></div>
        </div>
        <div style="margin-top:10px;font-size:11.5px;color:#a7f3d0;">Semua pembayaran wajib menyertakan foto bukti transfer. Setelah admin menekan ACC di Telegram, halaman ini otomatis berubah LUNAS &amp; struk 3D tercetak. Kendala: ${CONTACT}</div>
      </div>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:10px;" onclick="checkOrderStatus('${h(inv.order_id)}', true)">Cek Status Sekarang</button>`;
    let sec = 900;
    COUNTDOWN_TIMER = setInterval(() => {
      sec = Math.max(0, sec - 1);
      const el = $('ckTimer'); if (el) el.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    }, 1000);
    ACTIVE_POLL_TIMER = setInterval(() => window.checkOrderStatus(inv.order_id, false), 3000);
  };

  window.ckProofPicked = function (input) {
    const f = input.files && input.files[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { $('ckProofMsg').textContent = 'Maksimal 2 MB.'; input.value = ''; return; }
    const r = new FileReader();
    r.onload = (e) => { PROOF_DATAURL = e.target.result; const t = $('ckProofThumb'); t.src = PROOF_DATAURL; t.style.display = 'block'; };
    r.readAsDataURL(f);
  };

  window.ckSubmitProof = async function () {
    const msg = $('ckProofMsg'), btn = $('ckProofBtn');
    if (!PROOF_DATAURL) { msg.style.color = '#fca5a5'; msg.textContent = 'Pilih foto bukti transfer dulu.'; return; }
    btn.disabled = true; btn.textContent = 'Mengirim...';
    try {
      const ctx = CHECKOUT_CTX || {};
      const r = await fetch('/api/checkout?action=submit-proof', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: LAST_INV.order_id, order_sig: LAST_INV.order_sig || '', campaign_id: LAST_INV.campaign_id || '',
          sku: LAST_INV.sku, item_name: LAST_INV.item_name,
          amount_idr: LAST_INV.amount_idr, amount_usdt: LAST_INV.amount_usdt,
          payment_method: LAST_INV.payment_method, payment_method_label: LAST_INV.payment_method_label,
          buyer_name: ($('ckBuyerName') || {}).value || '', buyer_email: ($('ckBuyerEmail') || {}).value || '',
          proof_image: PROOF_DATAURL, note: ctx.itemName || '',
        }),
      });
      const d = await r.json();
      if (r.ok && d.ok) { window.setBrokerStep(3); msg.style.color = '#86efac'; msg.textContent = 'Bukti terkirim ke admin. Menunggu ACC...'; btn.textContent = 'Menunggu ACC Admin'; return; }
      msg.style.color = '#fca5a5'; msg.textContent = d.error || 'Gagal mengirim bukti.';
    } catch (_) {
      msg.style.color = '#fca5a5';
      msg.textContent = '⚠ Koneksi ke server terganggu/terputus. Cek status jaringan di atas lalu coba lagi, atau kirim bukti ke kazeplayid@gmail.com.';
      if (window.KazeHealth) window.KazeHealth.checkNow(true);
    }
    btn.disabled = false; btn.textContent = 'Kirim Bukti & Minta Verifikasi';
  };

  // ---------- 3D printed receipt ----------
  window.showReceipt3D = function (d, simulated) {
    const old = $('receiptOverlay'); if (old) old.remove();
    const seal = d.export_seal || ('KP-' + Math.random().toString(16).slice(2, 10).toUpperCase());
    const el = document.createElement('div');
    el.id = 'receiptOverlay'; el.className = 'receipt-overlay';
    el.innerHTML = `
      <div class="receipt-printer-stage">
        <div class="receipt-printer-body"><span class="mono">KAZEPLAY · PRINTER</span><i class="rp-led"></i></div>
        <div class="receipt-slot"></div>
        <div class="receipt-paper-3d">
          <div class="rc-head"><b class="serif">KazePlay</b><span class="mono">${simulated ? 'SIMULASI · QA' : 'STRUK LUNAS'}</span></div>
          <div class="rc-row"><span>Order</span><b class="mono">${h(d.order_id || '-')}</b></div>
          <div class="rc-row"><span>Item</span><b>${h(d.item_name || d.sku_or_pkg || (CHECKOUT_CTX && CHECKOUT_CTX.itemName) || '-')}</b></div>
          <div class="rc-row"><span>Nominal</span><b class="mono">${d.amount_idr ? money(d.amount_idr) : '-'}</b></div>
          <div class="rc-row"><span>Waktu</span><b class="mono">${new Date().toLocaleString('id-ID')}</b></div>
          <div class="rc-stamp mono">LUNAS<br>${h(seal)}</div>
          <div class="rc-foot mono">${CONTACT}</div>
          <div class="rc-tear"></div>
        </div>
        <div class="rc-actions"><button class="btn tier-btn-inv" onclick="window.print()">Cetak / Simpan</button><button class="btn btn-ghost" style="color:#fff;border-color:#555;" onclick="document.getElementById('receiptOverlay').remove()">Tutup</button></div>
      </div>`;
    document.body.appendChild(el);
  };

  const prevDelivered = window.markCheckoutDeliveredUI;
  window.markCheckoutDeliveredUI = function (d) {
    prevDelivered(d);
    window.showReceipt3D({ ...d, amount_idr: LAST_INV && LAST_INV.amount_idr, item_name: LAST_INV && LAST_INV.item_name }, false);
  };

  // ---------- Admin QA ----------
  window.submitAdminQa = async function () {
    const inp = $('qaCodeInput'), msg = $('qaMsg');
    if (!inp) return;
    msg.style.color = 'var(--muted)'; msg.textContent = 'Memverifikasi...';
    try {
      const r = await fetch('/api/license', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'admin-qa', code: inp.value.trim() }) });
      const d = await r.json();
      if (!r.ok || !d.ok) { msg.style.color = 'var(--rose)'; msg.textContent = d.error || 'Kode salah.'; return; }
      window.addVerifiedToken(d.license_token, 'PACK_SULTAN_ALL_ACCESS', true, d.order_id, Date.now() + 6 * 3600 * 1000);
      msg.style.color = 'var(--emerald)'; msg.textContent = d.message;
      window.renderProducts();
      $('qaTools').style.display = 'flex';
    } catch (_) { msg.style.color = 'var(--rose)'; msg.textContent = 'Koneksi gagal.'; }
  };
  window.qaSimulateReceipt = function () { window.showReceipt3D({ order_id: 'QA-DEMO-0001', item_name: 'Simulasi Pro Pass', amount_idr: 49123, export_seal: 'KP-QA-DEMO' }, true); };
  window.qaSimulateVault = async function () {
    const r = await fetch('/api/vault'); const d = await r.json().catch(() => ({}));
    alert('Vault OK. Edisi tersedia: ' + (d.vault_editions || []).map((e) => e.edition_code).join(', '));
  };

  // ---------- Vault + 5-year interactive collector roadmap ----------
  let VAULT_ROADMAP_DATA = [];
  window.selectVaultYear = function (yr) {
    const item = VAULT_ROADMAP_DATA.find((x) => Number(x.year) === Number(yr)) || VAULT_ROADMAP_DATA[0];
    document.querySelectorAll('#roadmapStrip .rm-cell').forEach((el) => el.classList.toggle('active-year', Number(el.dataset.year) === Number(item && item.year)));
    const det = $('vaultYearDetail');
    if (det && item) {
      const kd = item.key_dates || {};
      const dates = Object.entries(kd).slice(0, 5).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join(' · ');
      det.innerHTML = `✦ SERI ${h(item.year)} (${h(item.hijri || '')} · HUT RI ke-${h(item.hut_ri || '')}) — <strong>${h(item.art_direction)}</strong>${dates ? ` <span style="color:#a8a59e;display:block;margin-top:4px;">${h(dates)}</span>` : ''}`;
    }
  };

  async function loadVault() {
    try {
      const r = await fetch('/api/vault'); if (!r.ok) return;
      const d = await r.json();
      VAULT_ROADMAP_DATA = d.five_year_roadmap || [];
      const rm = $('roadmapStrip');
      if (rm) {
        rm.innerHTML = VAULT_ROADMAP_DATA.map((y, idx) => {
          const cols = String(y.palette || '').split('/').map((c) => c.trim()).filter((c) => /^#[0-9a-fA-F]{3,6}$/.test(c));
          const swHtml = cols.map((c) => `<span class="rm-sw" style="background:${c};" title="${c}"></span>`).join('');
          return `<div class="rm-cell ${idx === 0 ? 'active-year' : ''}" data-year="${y.year}" onclick="selectVaultYear(${y.year})">
            <div class="mono rm-y"><span>${y.year}</span><span style="font-size:9px;opacity:.7;">ED-${String(y.year).slice(-2)}${String.fromCharCode(65 + idx)}</span></div>
            <div class="rm-d serif">${h(y.art_direction)}</div>
            <div class="rm-swatches">${swHtml}</div>
            <div class="mono rm-p">${h(y.palette)}</div>
          </div>`;
        }).join('');
        if (VAULT_ROADMAP_DATA.length) window.selectVaultYear(VAULT_ROADMAP_DATA[0].year);
      }
      const sold = $('soldArchive');
      if (sold) sold.innerHTML = (d.sold_archive || []).length
        ? d.sold_archive.map((s) => `<span class="m-pill">🔒 SOLD OUT 1-OF-1 · ${h(s.sku || s.edition_code)}</span>`).join('')
        : (d.vault_editions || []).map((ed) => `<button type="button" class="m-pill" style="cursor:pointer;background:#18181f;color:#faf9f6;border:1px solid #32323d;" onclick="selectVaultYear(${Number(ed.year) || 2027})">✦ ${h(ed.edition_code)} · ${h(ed.style_label)} (TERSEDIA 1-OF-1)</button>`).join('')
          || '<span class="mono" style="font-size:11px;color:#b5b2aa;">Belum ada karya 1-of-1 yang terjual. Beli satu, dan ia masuk arsip permanen ini selamanya.</span>';
    } catch (_) {}
  }

  window.addEventListener('DOMContentLoaded', () => { loadVault(); });
  if (document.readyState !== 'loading') loadVault();
})();

