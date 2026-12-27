// KAZEPLAY — Opsi A Optional Account Portal (Hybrid · Zero Forced Login!) + Consumer How-To Guide
// Works 24/7 across /, /iklan, /tools with HttpOnly HMAC session + Termux SQLite cloud sync + portable KPACCT1 sync key.
(function (root) {
  const LS_ACCT_KEY = 'kp_acct_cache_v1';
  const LS_LINKS_KEY = 'kp_saved_links_v1';
  const LS_ORDERS_KEY = 'kp_saved_orders_v1';
  let STATE = { signedIn: false, cloudSynced: false, account: null, syncKey: '' };

  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function readJsonLS(k, fallback) {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v !== null ? v : fallback; } catch (_) { return fallback; }
  }
  function writeJsonLS(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }

  function getLocalTokens() {
    const raw = readJsonLS('kp_license_tokens', []);
    return Array.isArray(raw) ? raw.filter((t) => typeof t === 'string' && t.startsWith('KAZE1.')) : [];
  }
  function getLocalBrandKit() {
    const raw = readJsonLS('kp_brand_profile_v1', {}) || {};
    return {
      brand: raw.brand || raw.name || '',
      tagline: raw.tagline || raw.sub || '',
      wa: raw.wa || raw.contact || '',
      accent: raw.accent || '#9A7640',
    };
  }
  function getLocalOrders() {
    const arr = readJsonLS(LS_ORDERS_KEY, []);
    const sOid = (localStorage.getItem('kp_sultan_order_id') || '').trim().toUpperCase();
    const out = Array.isArray(arr) ? [...arr] : [];
    if (sOid && !out.includes(sOid)) out.unshift(sOid);
    return [...new Set(out)].slice(0, 40);
  }
  function getLocalLinks() {
    const arr = readJsonLS(LS_LINKS_KEY, []);
    return Array.isArray(arr) ? arr.slice(0, 20) : [];
  }

  function mergeAccountIntoLocal(acct) {
    if (!acct) return;
    // Merge cryptographic license tokens
    if (Array.isArray(acct.tokens) && acct.tokens.length) {
      const mergedToks = [...new Set([...getLocalTokens(), ...acct.tokens])].slice(0, 50);
      writeJsonLS('kp_license_tokens', mergedToks);
      if (typeof root.verifyStoredLicensesOnBoot === 'function') root.verifyStoredLicensesOnBoot();
      if (typeof root.verifyMotionLicenseOnBoot === 'function') root.verifyMotionLicenseOnBoot();
    }
    if (Array.isArray(acct.orders) && acct.orders.length) {
      writeJsonLS(LS_ORDERS_KEY, [...new Set([...acct.orders, ...getLocalOrders()])].slice(0, 40));
    }
    if (Array.isArray(acct.links) && acct.links.length) {
      const cur = getLocalLinks();
      const map = new Map();
      [...acct.links, ...cur].forEach((l) => { if (l && l.url) map.set(l.url, l); });
      writeJsonLS(LS_LINKS_KEY, [...map.values()].slice(0, 20));
    }
    if (acct.brand_kit && acct.brand_kit.brand) {
      const prev = readJsonLS('kp_brand_profile_v1', {}) || {};
      writeJsonLS('kp_brand_profile_v1', { ...prev, ...acct.brand_kit });
    }
    writeJsonLS(LS_ACCT_KEY, acct);
  }

  function updateNavButtons() {
    const btns = document.querySelectorAll('[data-kp-account-btn]');
    btns.forEach((b) => {
      if (STATE.signedIn && STATE.account) {
        const first = String(STATE.account.name || STATE.account.email || 'Akun').split(/\s+/)[0].slice(0, 10);
        b.textContent = `● ${first}`;
        b.classList.add('is-signed-in');
      } else {
        b.textContent = 'Akun';
        b.classList.remove('is-signed-in');
      }
    });
  }

  async function bootSession() {
    const cached = readJsonLS(LS_ACCT_KEY, null);
    if (cached && cached.email) {
      STATE.account = cached;
    }
    try {
      const r = await fetch('/api/account', { credentials: 'same-origin' });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d && d.signed_in && d.account) {
        STATE = { signedIn: true, cloudSynced: Boolean(d.cloud_synced), account: d.account, syncKey: d.sync_key || '' };
        mergeAccountIntoLocal(d.account);
      } else {
        STATE.signedIn = false;
      }
    } catch (_) {}
    updateNavButtons();
  }

  async function syncNow(extra) {
    const orders = getLocalOrders();
    const tokens = getLocalTokens();
    const brand_kit = (extra && extra.brand_kit) || getLocalBrandKit();
    const links = getLocalLinks();
    if (!STATE.signedIn) return false;
    try {
      const r = await fetch('/api/account', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync', orders, tokens, brand_kit, links, ...(extra || {}) }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok && d.account) {
        STATE.account = d.account;
        STATE.cloudSynced = Boolean(d.cloud_synced);
        if (d.sync_key) STATE.syncKey = d.sync_key;
        mergeAccountIntoLocal(d.account);
        updateNavButtons();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function recordOrder(orderId) {
    const oid = String(orderId || '').trim().toUpperCase();
    if (!oid || oid.length < 6) return;
    const list = [oid, ...getLocalOrders().filter((x) => x !== oid)].slice(0, 40);
    writeJsonLS(LS_ORDERS_KEY, list);
    if (STATE.signedIn) syncNow();
  }

  function recordLink(kind, label, url) {
    const u = String(url || '').trim();
    if (!u) return;
    const item = { kind: String(kind || 'LINK').toUpperCase(), label: String(label || 'Link').slice(0, 64), url: u, at: Date.now() };
    const list = [item, ...getLocalLinks().filter((x) => x && x.url !== u)].slice(0, 20);
    writeJsonLS(LS_LINKS_KEY, list);
    if (STATE.signedIn) syncNow();
  }

  function ensureAccountModal() {
    let m = document.getElementById('kpAccountModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'kpAccountModal';
    m.className = 'modal-backdrop';
    m.innerHTML = `
      <div class="modal-sheet" style="max-width:560px;">
        <div class="modal-head">
          <div>
            <div class="mono" style="font-size:10px;font-weight:700;color:var(--bronze);letter-spacing:.14em;">KAZEPLAY MEMBER VAULT · OPSIONAL</div>
            <h3 id="kpAcctModalTitle" style="font-size:17px;">Akun Saya (Sinkron HP &amp; Laptop)</h3>
          </div>
          <button type="button" class="modal-close" onclick="KazeAccount.close()">×</button>
        </div>
        <div class="modal-body" id="kpAcctBody"></div>
      </div>`;
    m.addEventListener('click', (e) => { if (e.target === m) closeAccountModal(); });
    document.body.appendChild(m);
    return m;
  }

  let _authTab = 'login';
  function renderAccountModal() {
    const body = document.getElementById('kpAcctBody');
    if (!body) return;

    if (!STATE.signedIn || !STATE.account) {
      body.innerHTML = `
        <div style="background:var(--bg);border:1px solid var(--line);padding:12px 14px;margin-bottom:14px;font-size:12.5px;line-height:1.55;color:var(--ink-2);">
          <strong style="color:var(--ink);">100% Opsional — Tanpa Wajib Login.</strong> Kamu tetap bebas mengedit 42+ karya, memakai 9 Pro Tools, dan checkout langsung. Masuk akun hanya jika ingin menyimpan <strong>Riwayat Order, Pro Pass, Brand Kit, &amp; Link (/u, /m, /pass, /r/)</strong> agar aman saat ganti HP atau pindah ke Laptop.
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
          <button type="button" class="r-pill ${_authTab === 'login' ? 'active' : ''}" onclick="KazeAccount._setAuthTab('login')">Masuk</button>
          <button type="button" class="r-pill ${_authTab === 'register' ? 'active' : ''}" onclick="KazeAccount._setAuthTab('register')">Daftar Baru</button>
          <button type="button" class="r-pill ${_authTab === 'key' ? 'active' : ''}" onclick="KazeAccount._setAuthTab('key')">Tempel Kunci Sinkron</button>
        </div>
        ${_authTab === 'key' ? `
          <div class="field">
            <label>Kunci Sinkronisasi Akun (<code>KPACCT1...</code>)</label>
            <textarea id="kpSyncKeyIn" rows="3" class="mono" placeholder="Tempel kode KPACCT1... dari HP/Laptop kamu yang lain"></textarea>
          </div>
          <button type="button" id="kpAcctSubmit" class="btn btn-primary btn-block" onclick="KazeAccount._submitKey()">Pulihkan Akun di Perangkat Ini →</button>
        ` : `
          ${_authTab === 'register' ? `<div class="field"><label>Nama / Nama Brand</label><input id="kpAcctName" class="input" placeholder="Contoh: Kedai Senja / Raka" /></div>` : ''}
          <div class="field"><label>Email</label><input id="kpAcctEmail" type="email" class="input" placeholder="nama@gmail.com" autocomplete="email" /></div>
          <div class="field"><label>Password atau PIN (Minimal 6 karakter)</label><input id="kpAcctPass" type="password" class="input" placeholder="Minimal 6 karakter" autocomplete="${_authTab === 'register' ? 'new-password' : 'current-password'}" /></div>
          <button type="button" id="kpAcctSubmit" class="btn btn-primary btn-block" onclick="KazeAccount._submitAuth('${_authTab}')">${_authTab === 'register' ? 'Buat Akun Opsional →' : 'Masuk ke Akun Saya →'}</button>
        `}
        <div id="kpAcctMsg" class="mono" style="font-size:11.5px;margin-top:10px;font-weight:700;"></div>
      `;
      return;
    }

    const a = STATE.account;
    const bk = a.brand_kit && a.brand_kit.brand ? a.brand_kit : getLocalBrandKit();
    const orders = [...new Set([...(a.orders || []), ...getLocalOrders()])];
    const links = (() => {
      const m = new Map();
      [...(a.links || []), ...getLocalLinks()].forEach((l) => { if (l && l.url) m.set(l.url, l); });
      return [...m.values()];
    })();
    const hasPass = typeof root.hasActiveProPass === 'function' && root.hasActiveProPass();
    const daysLeft = hasPass && typeof root.getProPassDaysLeft === 'function' ? root.getProPassDaysLeft() : 0;
    const refUrl = `${location.origin}/?ref=${encodeURIComponent(a.handle || 'kaze')}`;

    body.innerHTML = `
      <div style="background:#0e0e10;color:#faf9f6;padding:16px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border:1px solid rgba(212,184,134,0.35);">
        <div>
          <div class="mono" style="font-size:10px;color:#d4b886;letter-spacing:.12em;">${STATE.cloudSynced ? '● CLOUD SYNC AKTIF' : '● SESI KRIPTOGRAFI AKTIF'} · ${hasPass ? `PRO PASS (${daysLeft} HARI)` : 'AKUN GRATIS'}</div>
          <div style="font-size:16px;font-weight:700;margin-top:3px;">${esc(a.name || 'Kreator')}</div>
          <div class="mono" style="font-size:11px;color:#b5b2aa;">${esc(a.email)}</div>
        </div>
        <button type="button" class="btn btn-ghost" style="color:#faf9f6;border-color:#3a3a45;padding:7px 12px;font-size:11px;" onclick="KazeAccount.logout()">Keluar</button>
      </div>

      <div style="border:1px solid var(--line);padding:13px;margin-bottom:12px;background:var(--bg);">
        <div class="mono" style="font-size:10px;font-weight:700;color:var(--bronze);letter-spacing:.12em;margin-bottom:8px;">01 · BRAND KIT TERSIMPAN (OTOMATIS KE STUDIO)</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div class="field" style="margin-bottom:8px;"><label>Nama Brand / Usaha</label><input id="kpBkBrand" class="input" value="${esc(bk.brand || '')}" placeholder="Kedai Kopi Senja" /></div>
          <div class="field" style="margin-bottom:8px;"><label>No. WA / IG</label><input id="kpBkWa" class="input" value="${esc(bk.wa || '')}" placeholder="@brandkamu / 08..." /></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 90px;gap:8px;">
          <div class="field" style="margin-bottom:8px;"><label>Slogan Singkat</label><input id="kpBkTag" class="input" value="${esc(bk.tagline || '')}" placeholder="Kualitas Premium Harga Lokal" /></div>
          <div class="field" style="margin-bottom:8px;"><label>Aksen</label><input id="kpBkAcc" type="color" value="${esc(bk.accent || '#9A7640')}" style="width:100%;height:38px;padding:3px;" /></div>
        </div>
        <button type="button" class="btn btn-primary" style="padding:8px 14px;font-size:11.5px;" onclick="KazeAccount._saveBrandKit(this)">Simpan &amp; Sinkron Brand Kit</button>
      </div>

      <div style="border:1px solid var(--line);padding:13px;margin-bottom:12px;">
        <div class="mono" style="font-size:10px;font-weight:700;color:var(--bronze);letter-spacing:.12em;margin-bottom:8px;">02 · RIWAYAT ORDER &amp; AKTIVASI LISENSI (${orders.length})</div>
        ${orders.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">${orders.map((o) => `<span class="m-pill">${esc(o)}</span>`).join('')}</div>` : `<div style="font-size:12px;color:var(--muted);margin-bottom:8px;">Belum ada order tersimpan. Order baru otomatis tercatat di sini.</div>`}
        <div style="display:flex;gap:6px;">
          <input id="kpAcctAddOrder" class="input mono" placeholder="Tambah Kode Order KP... / Token KAZE1..." style="font-size:11.5px;" />
          <button type="button" class="btn btn-ghost" style="padding:8px 12px;font-size:11px;white-space:nowrap;" onclick="KazeAccount._claimOrder(this)">Sinkron</button>
        </div>
        <div id="kpAcctClaimMsg" class="mono" style="font-size:11px;margin-top:6px;"></div>
      </div>

      <div style="border:1px solid var(--line);padding:13px;margin-bottom:12px;">
        <div class="mono" style="font-size:10px;font-weight:700;color:var(--bronze);letter-spacing:.12em;margin-bottom:8px;">03 · ARSIP LINK SAYA (/u · /m · /pass · /r/ IKLAN)</div>
        ${links.length ? links.slice(0, 8).map((l, idx) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--line);font-size:12px;">
            <div style="min-width:0;flex:1;">
              <span class="mono" style="font-size:9.5px;color:var(--bronze);font-weight:700;">${esc(l.kind)}</span>
              <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(l.label)}</div>
            </div>
            <div style="display:flex;gap:5px;flex-shrink:0;">
              ${l.kind === 'IKLAN' ? `<button type="button" class="btn btn-ghost" style="padding:4px 8px;font-size:10.5px;" onclick="KazeAccount._checkAdStats('${esc(l.label)}', this)">Cek Klik</button>` : ''}
              <button type="button" class="btn btn-ghost" style="padding:4px 8px;font-size:10.5px;" onclick="navigator.clipboard.writeText('${esc(l.url)}');this.textContent='✓'">Salin</button>
              <a href="${esc(l.url)}" target="_blank" rel="noopener" class="btn btn-primary" style="padding:4px 8px;font-size:10.5px;">Buka</a>
            </div>
          </div>`).join('') : `<div style="font-size:12px;color:var(--muted);">Setiap Undangan /u, QR Menu /m, Scanner Panitia /pass, atau Link Iklan /r/ yang kamu buat akan otomatis tersimpan rapi di sini.</div>`}
      </div>

      <div style="border:1px solid var(--line);padding:13px;background:var(--bg);">
        <div class="mono" style="font-size:10px;font-weight:700;color:var(--bronze);letter-spacing:.12em;margin-bottom:6px;">04 · LINK AFFILIATE 30% &amp; KUNCI SINKRON HP↔LAPTOP</div>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <input class="input mono" readonly value="${esc(refUrl)}" style="font-size:11px;" />
          <button type="button" class="btn btn-ghost" style="padding:7px 11px;font-size:11px;white-space:nowrap;" onclick="navigator.clipboard.writeText('${esc(refUrl)}');this.textContent='Tersalin ✓'">Salin Ref</button>
        </div>
        ${STATE.syncKey ? `
          <div style="display:flex;gap:6px;align-items:center;">
            <input class="input mono" readonly value="${esc(STATE.syncKey)}" style="font-size:10.5px;" />
            <button type="button" class="btn btn-ghost" style="padding:7px 11px;font-size:11px;white-space:nowrap;" onclick="navigator.clipboard.writeText('${esc(STATE.syncKey)}');this.textContent='Tersalin ✓'">Salin Kunci</button>
          </div>
          <div style="font-size:11px;color:var(--muted);margin-top:4px;">Simpan Kunci Sinkron ini agar akunmu bisa langsung dibuka di perangkat lain kapan saja 24/7.</div>
        ` : ''}
      </div>
    `;
  }

  function openAccountModal() {
    const m = ensureAccountModal();
    renderAccountModal();
    m.classList.add('open');
  }
  function closeAccountModal() {
    document.getElementById('kpAccountModal')?.classList.remove('open');
  }

  async function submitAuth(mode) {
    const email = (document.getElementById('kpAcctEmail')?.value || '').trim();
    const password = (document.getElementById('kpAcctPass')?.value || '').trim();
    const name = (document.getElementById('kpAcctName')?.value || '').trim();
    const msg = document.getElementById('kpAcctMsg');
    const btn = document.getElementById('kpAcctSubmit');
    if (btn) btn.disabled = true;
    if (msg) { msg.style.color = 'var(--bronze)'; msg.textContent = 'Memverifikasi akun...'; }
    try {
      const r = await fetch('/api/account', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          email,
          password,
          name,
          local_data: { orders: getLocalOrders(), tokens: getLocalTokens(), brand_kit: getLocalBrandKit(), links: getLocalLinks() },
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        if (msg) { msg.style.color = 'var(--rose)'; msg.textContent = d.error || 'Gagal masuk akun.'; }
        if (btn) btn.disabled = false;
        return;
      }
      STATE = { signedIn: true, cloudSynced: Boolean(d.cloud_synced), account: d.account, syncKey: d.sync_key || '' };
      mergeAccountIntoLocal(d.account);
      updateNavButtons();
      renderAccountModal();
    } catch (_) {
      if (msg) { msg.style.color = 'var(--rose)'; msg.textContent = 'Koneksi terganggu. Coba lagi.'; }
      if (btn) btn.disabled = false;
    }
  }

  async function submitKey() {
    const k = (document.getElementById('kpSyncKeyIn')?.value || '').trim();
    const msg = document.getElementById('kpAcctMsg');
    try {
      const r = await fetch('/api/account', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'import-key', sync_key: k }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { if (msg) { msg.style.color = 'var(--rose)'; msg.textContent = d.error || 'Kunci tidak valid.'; } return; }
      STATE = { signedIn: true, cloudSynced: false, account: d.account, syncKey: d.sync_key || k };
      mergeAccountIntoLocal(d.account);
      updateNavButtons();
      renderAccountModal();
    } catch (_) {
      if (msg) { msg.style.color = 'var(--rose)'; msg.textContent = 'Gagal memulihkan kunci.'; }
    }
  }

  async function saveBrandKit(btn) {
    const bk = {
      brand: (document.getElementById('kpBkBrand')?.value || '').trim(),
      wa: (document.getElementById('kpBkWa')?.value || '').trim(),
      tagline: (document.getElementById('kpBkTag')?.value || '').trim(),
      accent: (document.getElementById('kpBkAcc')?.value || '#9A7640').trim(),
    };
    const prev = readJsonLS('kp_brand_profile_v1', {}) || {};
    writeJsonLS('kp_brand_profile_v1', { ...prev, ...bk });
    if (btn) btn.textContent = 'Menyimpan...';
    await syncNow({ brand_kit: bk });
    if (btn) { btn.textContent = 'Tersimpan ✓'; setTimeout(() => (btn.textContent = 'Simpan & Sinkron Brand Kit'), 1600); }
  }

  async function claimOrder(btn) {
    const raw = (document.getElementById('kpAcctAddOrder')?.value || '').trim();
    const msg = document.getElementById('kpAcctClaimMsg');
    if (!raw) return;
    if (btn) btn.disabled = true;
    try {
      const r = await fetch(`/api/checkout?action=pro-pass&order_id=${encodeURIComponent(raw)}`);
      const d = await r.json().catch(() => ({}));
      if (r.ok && d && (d.status === 'PAID' || d.status === 'DELIVERED')) {
        if (d.order_id) recordOrder(d.order_id);
        if (d.license_token) {
          const toks = [...new Set([...getLocalTokens(), d.license_token])];
          writeJsonLS('kp_license_tokens', toks);
          if (typeof root.addVerifiedToken === 'function') {
            root.addVerifiedToken(d.license_token, d.unlocked_sku || d.sku_or_pkg, Boolean(d.is_pro_pass), d.order_id, d.expires_at);
          }
          if (typeof root.verifyMotionLicenseOnBoot === 'function') root.verifyMotionLicenseOnBoot();
        }
        await syncNow();
        if (msg) { msg.style.color = 'var(--emerald)'; msg.textContent = `✓ ${d.order_id || 'Lisensi'} berhasil disinkronkan ke Akun!`; }
        setTimeout(() => renderAccountModal(), 900);
      } else {
        if (msg) { msg.style.color = 'var(--rose)'; msg.textContent = (d && d.error) || 'Kode Order belum lunas atau tidak ditemukan.'; }
      }
    } catch (_) {
      if (msg) { msg.style.color = 'var(--rose)'; msg.textContent = 'Gagal memeriksa order.'; }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function checkAdStats(labelOrCid, btn) {
    const m = String(labelOrCid || '').match(/AD[A-Z0-9_-]{4,24}/i);
    if (!m) return;
    const cid = m[0].toUpperCase();
    if (btn) btn.textContent = '...';
    try {
      const r = await fetch(`/api/checkout?action=ad-stats&cid=${encodeURIComponent(cid)}`);
      const d = await r.json().catch(() => ({}));
      if (btn) btn.textContent = `${Number(d.click_count || 0)} klik`;
    } catch (_) {
      if (btn) btn.textContent = 'Cek Klik';
    }
  }

  async function logout() {
    try { await fetch('/api/account', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) }); } catch (_) {}
    STATE = { signedIn: false, cloudSynced: false, account: null, syncKey: '' };
    localStorage.removeItem(LS_ACCT_KEY);
    updateNavButtons();
    renderAccountModal();
  }

  // ==================== CONSUMER HOW-TO GUIDE MODAL (CLEAR STEP-BY-STEP!) ====================
  const GUIDE_TABS = [
    {
      id: 'studio',
      label: '01 · Edit Koleksi & Canva',
      title: 'Cara Edit 42+ Koleksi & Buka di Canva Gratis',
      steps: [
        ['1. Pilih Karya di Katalog', 'Klik koleksi mana saja di halaman utama (atau coba <b>Starter Edition Gratis Rp 0</b> dulu) lalu tekan tombol <b>Buka Studio ↗</b>. Tidak perlu daftar akun!'],
        ['2. Edit Langsung di HP / Laptop', 'Ganti Judul, Subjudul, CTA, Warna Aksen, Upload Logo Brand, atau tambah Foto Produk & elemen stiker. Semua layer bisa digeser langsung di kanvas seperti Canva Pro.'],
        ['3. Export HD atau Canva Editable (.PPTX)', 'Setelah lunas (satuan mulai Rp 15rb atau Pro Pass Rp 49rb/30 hari), unduh <b>PNG 1080p/4K</b>, <b>PDF Cetak A4</b>, <b>Vector SVG</b>, atau <b>Canva Editable (.PPTX)</b>.'],
        ['4. Cara Buka di Canva Gratis', 'Buka <b>canva.com → Create Design → Import File</b> lalu pilih file <code>.PPTX</code> dari KAZEPLAY. Seluruh teks, bentuk, dan foto otomatis terpisah per layer dan bebas diedit tanpa Canva Pro!'],
      ],
    },
    {
      id: 'pro',
      label: '02 · 9 Otomatisasi Pro',
      title: 'Panduan Cepat Seluruh 9 Alat Otomatisasi Pro',
      steps: [
        ['01 · E-Sertifikat Massal + TTD Studio', 'Upload blanko sertifikat sendiri (PNG/JPG) atau pakai 6 tema bawaan → tulis daftar hingga 500 nama → <b>tanda tangan langsung di kotak TTD Studio</b> (atau ketik nama untuk auto-kaligrafi) → cetak PDF/PNG ZIP otomatis.'],
        ['02 · Undangan Web /u + 06 · QR Menu /m', 'Isi detail acara/kedai, upload foto pengantin atau klik <b>+ Foto</b> di tiap baris menu QR, cek preview HP secara langsung, lalu klik <b>Terbitkan Link Live</b> + cetak Poster QR A5 untuk meja!'],
        ['07 · ID Card & Tiket QR (Scanner Khusus Pembeli)', 'Masukkan daftar peserta/panitia (maks 300) → cetak PDF A4 siap potong → otomatis terbit <b>Link Scanner Panitia Eksklusif</b> (hanya pembeli yang bisa scan kamera & export rekap kehadiran <code>.CSV</code>!).'],
        ['03, 04, 05, 08, 09 · Kalender, Bingkai, Kit Kasir, CV ATS & Carousel', 'Semua bisa dicoba preview gratis langsung di tab <b>9 Pro</b>: Kalender 30 Hari, Bingkai 50 Foto Produk, 4 Kit Cetak Kasir UMKM, CV ATS True-Text + Surat Lamaran ID/EN, dan Carousel 7 Slide!'],
      ],
    },
    {
      id: 'bayar',
      label: '03 · Bayar, Pro Pass & Akun',
      title: 'Cara Bayar Aman, Aktivasi Pro Pass & Sinkron Akun',
      steps: [
        ['1. Pilih Metode Pembayaran', 'Klik <b>Beli</b> pada kit satuan atau aktifkan <b>★ Pro Pass (Rp 49.000 / 30 hari — buka SEMUA 42+ karya & 9 Pro Tools)</b>. Pilih GoPay, DANA, ShopeePay, OVO (<code>081366948415</code>) atau <b>Binance Pay USDT</b>.'],
        ['2. Transfer Nominal Tepat + Wajib Upload Bukti', 'Transfer sesuai nominal (termasuk 3 angka kode unik), lalu <b>unggah foto/screenshot bukti transfer</b> di halaman checkout. Bukti langsung terkirim ke Admin Telegram dengan tombol ACC.'],
        ['3. ACC Admin → Struk 3D & Akses Terbuka Otomatis', 'Begitu Admin menekan ACC, Struk 3D otomatis tercetak di layar dan seluruh watermark hilang secara kriptografis (HMAC-SHA256).'],
        ['4. Sinkron HP ↔ Laptop via Akun (Opsional)', 'Klik menu <b>Akun</b> di pojok atas (opsional) untuk menyimpan riwayat order, Pro Pass, Brand Kit, & arsip link <code>/u /m /pass /r/</code> agar tidak hilang saat ganti perangkat!'],
      ],
    },
    {
      id: 'iklan',
      label: '04 · Pasang Iklan 8 Kanal',
      title: 'Cara Pasang Iklan Motion Graphics Serentak di 8 Kanal',
      steps: [
        ['1. Tonton 7 Film & Pilih Paket di /iklan', 'Buka menu <b>Iklan ↗</b>. Pilih skala paket mulai Rp 25rb (Telegram Pin), Rp 59rb (8 Kanal + Video 9:16), atau Rp 149rb (7 Hari + Banner Spotlight Web).'],
        ['2. Tulis Brief & Cek Preview 5 Platform', 'Isi Nama Brand, Judul Promo, Penawaran, Link WA/Toko, Warna Aksen, dan opsional upload Logo + Poster. Preview <b>Telegram, IG, TikTok 9:16, Discord & Banner Web</b> langsung berubah real-time!'],
        ['3. Bayar & Unggah Bukti Transfer', 'Klik <b>Bayar & Tayangkan Kampanye Sekarang</b>, transfer sesuai nominal, dan unggah bukti transfer. Sistem otomatis menyaring konten Anti-Judol & Anti-Scam.'],
        ['4. Tayang Otomatis + Pantau Klik /r/ID', 'Setelah Admin ACC, video motion 9:16 brand Anda dirender & disiarkan serentak ke kanal paket terpilih lengkap dengan tautan pelacak klik nyata <code>kazeplay.vercel.app/r/[ID]</code>.'],
      ],
    },
  ];

  let _guideTab = 'studio';
  function ensureGuideModal() {
    let m = document.getElementById('kpGuideModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'kpGuideModal';
    m.className = 'modal-backdrop';
    m.innerHTML = `
      <div class="modal-sheet" style="max-width:680px;">
        <div class="modal-head">
          <div>
            <div class="mono" style="font-size:10px;font-weight:700;color:var(--bronze);letter-spacing:.14em;">PANDUAN KONSUMEN · LANGKAH DEMI LANGKAH</div>
            <h3 style="font-size:17px;">Cara Pakai Seluruh Fitur KAZEPLAY</h3>
          </div>
          <button type="button" class="modal-close" onclick="KazeGuide.close()">×</button>
        </div>
        <div class="modal-body" id="kpGuideBody"></div>
      </div>`;
    m.addEventListener('click', (e) => { if (e.target === m) closeGuideModal(); });
    document.body.appendChild(m);
    return m;
  }

  function renderGuideModal() {
    const body = document.getElementById('kpGuideBody');
    if (!body) return;
    const cur = GUIDE_TABS.find((t) => t.id === _guideTab) || GUIDE_TABS[0];
    body.innerHTML = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px;">
        ${GUIDE_TABS.map((t) => `<button type="button" class="r-pill ${t.id === cur.id ? 'active' : ''}" onclick="KazeGuide.open('${t.id}')">${esc(t.label)}</button>`).join('')}
      </div>
      <h4 class="serif" style="font-size:28px;font-weight:400;line-height:1.1;margin-bottom:14px;">${esc(cur.title)}</h4>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${cur.steps.map(([h, p]) => `
          <div style="border:1px solid var(--line);background:var(--bg);padding:13px 15px;">
            <div style="font-weight:700;font-size:13.5px;margin-bottom:4px;color:var(--ink);">${esc(h)}</div>
            <div style="font-size:12.5px;color:var(--ink-2);line-height:1.6;">${p}</div>
          </div>`).join('')}
      </div>
      <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--muted);">
        <span>Butuh bantuan langsung? Email <a href="mailto:kazeplayid@gmail.com" style="color:var(--ink);font-weight:700;">kazeplayid@gmail.com</a></span>
        <button type="button" class="btn btn-primary" style="padding:8px 16px;font-size:11.5px;" onclick="KazeGuide.close()">Mengerti ✓</button>
      </div>
    `;
  }

  function openGuideModal(tabId) {
    if (tabId && GUIDE_TABS.some((t) => t.id === tabId)) _guideTab = tabId;
    const m = ensureGuideModal();
    renderGuideModal();
    m.classList.add('open');
  }
  function closeGuideModal() {
    document.getElementById('kpGuideModal')?.classList.remove('open');
  }

  root.KazeAccount = {
    open: openAccountModal,
    close: closeAccountModal,
    logout,
    syncNow,
    recordOrder,
    recordLink,
    isSignedIn: () => STATE.signedIn,
    _setAuthTab: (t) => { _authTab = t; renderAccountModal(); },
    _submitAuth: submitAuth,
    _submitKey: submitKey,
    _saveBrandKit: saveBrandKit,
    _claimOrder: claimOrder,
    _checkAdStats: checkAdStats,
  };
  const LEGAL_DOCS = {
    lisensi: {
      title: 'Lisensi Komersial KAZEPLAY',
      items: [
        ['Boleh Digunakan Untuk', 'Promosi UMKM, brand pribadi, panitia acara/kampus, konten media sosial (IG, TikTok, FB, LinkedIn, X), cetak fisik (poster, kartu nama, stiker, undangan, sertifikat, ID card), serta proyek klien bagi freelancer/agensi.'],
        ['White-Label Agensi', 'Pemegang <b>KazePlay Agency White-Label Pass</b> berhak menghapus seluruh atribut/branding KAZEPLAY pada Undangan <code>/u</code>, QR Menu <code>/m</code>, CV ATS, dan file ekspor klien.'],
        ['Yang Tidak Diperbolehkan', 'Menjual ulang atau mendistribusikan file mentah KAZEPLAY sebagai paket template kompetitor, mengklaim hak cipta dasar karya seni, atau memakai konten untuk judi online, penipuan, maupun aktivitas ilegal.'],
      ],
    },
    refund: {
      title: 'Kebijakan Transaksi & Refund',
      items: [
        ['Produk Digital & Pro Pass', 'Karena seluruh produk digital, kode lisensi HMAC-SHA256, dan akses Pro Pass terbuka permanen segera setelah ACC Admin, transaksi yang sudah diterbitkan tidak dapat dibatalkan sepihak.'],
        ['Jaminan Salah Nominal / Gagal Akses', 'Jika terjadi kesalahan transfer ganda, kendala teknis aktivasi, atau penolakan moderasi pada kampanye iklan (Anti-Judol/Scam), tim kami memproses pengembalian dana penuh atau perbaikan akses dalam 1×24 jam.'],
        ['Cara Klaim Bantuan', 'Kirim Kode Order (<code>KP...</code>) dan tangkapan layar ke <b>kazeplayid@gmail.com</b> atau kanal Telegram resmi <b>@Kazeplayid</b>.'],
      ],
    },
    privasi: {
      title: 'Privasi & Keamanan Data',
      items: [
        ['Tanpa Wajib Login & Proses Lokal', 'Mayoritas alat (Editor Studio, 4 Tools Gratis UMKM/CPNS, TTD Studio, E-Sertifikat) memproses gambar dan dokumen langsung di browser perangkat Anda tanpa mengunggah data pribadi ke server pihak ketiga.'],
        ['Data Pembayaran & Akun Opsional', 'Foto bukti transfer hanya dipakai untuk verifikasi ACC Admin & perlindungan anti-duplikat SHA-256. Jika Anda memilih membuat Akun Opsional, password di-hash dengan <code>scrypt</code> dan sesi dilindungi cookie <code>HttpOnly</code> HMAC-SHA256.'],
      ],
    },
  };

  function openLegalModal(tabId) {
    const k = LEGAL_DOCS[tabId] ? tabId : 'lisensi';
    const doc = LEGAL_DOCS[k];
    const m = ensureGuideModal();
    const body = document.getElementById('kpGuideBody');
    if (body) {
      body.innerHTML = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px;">
          <button type="button" class="r-pill ${k === 'lisensi' ? 'active' : ''}" onclick="KazeGuide.openLegal('lisensi')">Lisensi Komersial</button>
          <button type="button" class="r-pill ${k === 'refund' ? 'active' : ''}" onclick="KazeGuide.openLegal('refund')">Kebijakan Refund</button>
          <button type="button" class="r-pill ${k === 'privasi' ? 'active' : ''}" onclick="KazeGuide.openLegal('privasi')">Privasi &amp; Data</button>
        </div>
        <h4 class="serif" style="font-size:28px;font-weight:400;line-height:1.1;margin-bottom:14px;">${esc(doc.title)}</h4>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${doc.items.map(([h, p]) => `
            <div style="border:1px solid var(--line);background:var(--bg);padding:13px 15px;">
              <div style="font-weight:700;font-size:13.5px;margin-bottom:4px;color:var(--ink);">${esc(h)}</div>
              <div style="font-size:12.5px;color:var(--ink-2);line-height:1.6;">${p}</div>
            </div>`).join('')}
        </div>
        <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--muted);">
          <span>CS Resmi: <a href="mailto:kazeplayid@gmail.com" style="color:var(--ink);font-weight:700;">kazeplayid@gmail.com</a> · <a href="https://t.me/Kazeplayid" target="_blank" rel="noopener" style="color:var(--ink);font-weight:700;">@Kazeplayid ↗</a></span>
          <button type="button" class="btn btn-primary" style="padding:8px 16px;font-size:11.5px;" onclick="KazeGuide.close()">Tutup</button>
        </div>`;
    }
    m.classList.add('open');
  }

  root.KazeGuide = {
    open: openGuideModal,
    openLegal: openLegalModal,
    close: closeGuideModal,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootSession);
  } else {
    bootSession();
  }
})(typeof window !== 'undefined' ? window : globalThis);
