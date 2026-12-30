// Vercel Serverless Function: KazePlay Direct E-Wallet (081366948415) + Binance Pay QR Checkout
// + Mandatory Transfer Proof Upload (SHA-256 anti-duplicate + Telegram Admin [ACC / TOLAK] Inline Buttons!)
const crypto = require('crypto');
const STATIC_CATALOG = require('../static_catalog.json');
const { issueLicenseToken, verifyLicenseToken, signOrderInvoice, verifyOrderInvoice, signCloudAccToken, verifyCloudAccToken, computeExportSeal, hashSha256, checkRateLimit } = require('./_crypto_license');
const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://kazeplay.vercel.app').trim().replace(/\/$/, '');

function buildCloudAccUrl({ orderId, sku, amountIdr, buyerName, buyerEmail }) {
  const tok = signCloudAccToken({ orderId, sku, amountIdr, buyerName, buyerEmail });
  return tok ? `${SITE_ORIGIN}/api/checkout?action=cloud-acc&t=${encodeURIComponent(tok)}` : '';
}

function renderCloudAccHtml({ title, badge, bodyHtml, ok }) {
  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${escapeHtml(title)} — KAZEPLAY</title><meta name="robots" content="noindex,nofollow"/>
  <link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml"/>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0b0b0e;color:#f5f2eb;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}
    .card{width:100%;max-width:480px;background:#141418;border:1px solid ${ok ? '#d4b886' : '#dc2626'};padding:26px 22px}
    .eyebrow{font-family:monospace;font-size:11px;letter-spacing:.14em;color:${ok ? '#d4b886' : '#f87171'};margin-bottom:8px;text-transform:uppercase}
    h1{font-size:22px;font-weight:700;margin-bottom:14px;line-height:1.25}
    .row{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #24242b;font-size:13px}
    .row span{color:#9c9992}.row b{text-align:right;word-break:break-word}
    .box{margin:14px 0;padding:12px;background:#0d0d10;border:1px solid #2b2b33;font-family:monospace;font-size:12px;word-break:break-all;color:#e7d3a8}
    .btn{display:block;width:100%;padding:13px 16px;margin-top:10px;border:0;font-weight:700;font-size:14px;text-align:center;text-decoration:none;cursor:pointer}
    .btn-gold{background:#d4b886;color:#0b0b0e}.btn-green{background:#16a34a;color:#fff}.btn-ghost{background:#1d1d24;color:#f5f2eb;border:1px solid #32323d}
    .hint{margin-top:12px;font-size:12px;color:#9c9992;line-height:1.5}
  </style></head><body><div class="card"><div class="eyebrow">${escapeHtml(badge)}</div><h1>${escapeHtml(title)}</h1>${bodyHtml}</div></body></html>`;
}

const EWALLET_NUMBER = (process.env.EWALLET_NUMBER || '081366948415').trim();
const BINANCE_USER_ID = (process.env.BINANCE_PAY_ID || 'User-e795342e').trim();
const BINANCE_QR_PATH = '/assets/payment/binance_pay_qr.jpg';
const USDT_IDR_RATE = Number(process.env.USDT_IDR_RATE || 16000);
const CONTACT_EMAIL = 'kazeplayid@gmail.com';

const BANNED_KEYWORDS = [
  'slot gacor', 'gacor', 'maxwin', 'zeus slot', 'pragmatic', 'scatter', 'judol',
  'judi online', 'togel', 'toto gelap', 'sbobet', 'casino', 'poker online',
  'deposit pulsa tanpa potongan', 'rtp live', 'depo 10k', 'wd cepat', 'bola parlay',
  'bandar togel', 'situs slot', 'jp paus', 'bonanza', 'pinjol ilegal', 'galbay',
  'uang gaib', 'investasi bodong', 'profit pasti', 'hack akun', 'phishing', 'carding',
  'bokep', 'vcs', 'open bo', 'porno', 'narkoba', 'sabu', 'ganja',
];

const PAYMENT_METHODS = {
  GOPAY: { label: 'GoPay (081366948415)', group: 'EWALLET', rail: 'EWALLET' },
  DANA: { label: 'DANA (081366948415)', group: 'EWALLET', rail: 'EWALLET' },
  SHOPEEPAY: { label: 'ShopeePay (081366948415)', group: 'EWALLET', rail: 'EWALLET' },
  OVO: { label: 'OVO (081366948415)', group: 'EWALLET', rail: 'EWALLET' },
  BINANCE_PAY: { label: 'Binance Pay Crypto QR (USDT · Global)', group: 'CRYPTO', rail: 'CRYPTO' },
};

// Per-instance anti-duplicate proof hash store
const SEEN_PROOF_HASHES = new Set();

function escapeHtml(s) {
  return String(s || '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function validatePublicUrl(u) {
  const raw = String(u || '').trim();
  if (!raw) return { ok: true, url: '' };
  if (raw.length > 300 || /[\r\n\t\s]/.test(raw)) return { ok: false, error: 'URL mengandung karakter tidak valid.' };
  try {
    const p = new URL(raw);
    if (p.protocol !== 'https:' && p.protocol !== 'http:') return { ok: false, error: 'URL harus diawali https:// atau http://.' };
    const h = (p.hostname || '').toLowerCase();
    if (!h.includes('.') || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h)) {
      return { ok: false, error: 'Domain lokal/privat tidak diizinkan.' };
    }
    if (/(slot|gacor|togel|maxwin|judi|bet88|777bet|casino|sbobet)/i.test(raw)) {
      return { ok: false, error: 'URL terindikasi domain terlarang (judol/scam).' };
    }
    return { ok: true, url: raw };
  } catch (_) {
    return { ok: false, error: 'Format URL tidak valid.' };
  }
}

function moderateAd(title, body, url) {
  const t = String(title || '').trim();
  const b = String(body || '').trim();
  const reasons = [];
  if (t.length < 4 || t.length > 90) reasons.push('Judul iklan harus 4–90 karakter.');
  if (b.length < 15 || b.length > 700) reasons.push('Isi iklan harus 15–700 karakter.');
  const uCheck = validatePublicUrl(url);
  if (!uCheck.ok) reasons.push(uCheck.error);
  const blob = `${t} ${b} ${url || ''}`.toLowerCase();
  const norm = blob.replace(/[.\-_,*]+/g, ' ');
  const compact = norm.replace(/\s+/g, '');
  for (const kw of BANNED_KEYWORDS) {
    const kwc = kw.replace(/\s+/g, '');
    if (norm.includes(kw) || (kwc.length >= 5 && compact.includes(kwc))) {
      reasons.push(`Konten terlarang terdeteksi ('${kw}') — KazePlay 100% Anti-Judol & Anti-Scam.`);
      break;
    }
  }
  return { approved: reasons.length === 0, reasons, title: t.slice(0, 90), body: b.slice(0, 700), url: uCheck.url };
}

function loadCatalog() {
  return JSON.parse(JSON.stringify(STATIC_CATALOG));
}

function parseProofImageDataUrl(dataUrl) {
  const raw = String(dataUrl || '').trim();
  const m = raw.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!m) return { ok: false, error: 'Format bukti transfer wajib berupa gambar PNG, JPG, atau WEBP.' };
  const mime = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
  const buf = Buffer.from(m[2].replace(/\s+/g, ''), 'base64');
  if (buf.length < 1024 || buf.length > 2.2 * 1024 * 1024) {
    return { ok: false, error: 'Ukuran foto bukti transfer harus antara 1 KB hingga 2 MB.' };
  }
  // Verify real image magic bytes (PNG / JPEG / RIFF-WEBP)
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isWebp = buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
  if (!isPng && !isJpg && !isWebp) {
    return { ok: false, error: 'File tidak valid sebagai gambar asli (gagal validasi magic bytes).' };
  }
  return { ok: true, mime, buf, ext: isPng ? 'png' : (isWebp ? 'webp' : 'jpg') };
}

async function sendTelegramProofWithButtons({ orderId, sku, itemName, amountIdr, amountUsdt, methodLabel, buyerName, buyerEmail, note, proof, proofHash, campaignId, adBrief }) {
  const tok = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const cid = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
  if (!tok || !cid) return { ok: false, reason: 'telegram_not_configured' };

  const cleanSku = String(sku || 'PACK_SULTAN_ALL_ACCESS').toUpperCase().slice(0, 28);
  const hashTag = proofHash ? `\n🔐 SHA-256 Bukti: <code>${escapeHtml(String(proofHash).slice(0, 16).toUpperCase())}</code>` : '';
  const adMeta = (campaignId || adBrief)
    ? `\n📣 Campaign: <code>${escapeHtml(campaignId || '-')}</code>` +
      (adBrief && adBrief.target_url ? `\n🔗 Link: ${escapeHtml(String(adBrief.target_url).slice(0, 120))}` : '') +
      (adBrief && adBrief.body ? `\n📋 Penawaran: ${escapeHtml(String(adBrief.body).slice(0, 180))}` : '')
    : '';
  const caption =
    `🧾 <b>[BUKTI TRANSFER MASUK — KAZEPLAY]</b>\n` +
    `🆔 Order: <code>${escapeHtml(orderId)}</code>\n` +
    `📦 Item: <b>${escapeHtml(itemName)}</b>\n` +
    `💳 Jalur: <b>${escapeHtml(methodLabel)}</b>\n` +
    `💰 Nominal: <b>Rp ${Number(amountIdr || 0).toLocaleString('id-ID')}</b>` +
    (amountUsdt ? ` (~<b>${escapeHtml(amountUsdt)} USDT</b>)` : '') +
    `\n👤 Pembeli: ${escapeHtml(buyerName)} (${escapeHtml(buyerEmail || '-')})` +
    adMeta +
    hashTag +
    `\n📝 Catatan: ${escapeHtml(String(note || '-').slice(0, 140))}\n\n` +
    `<i>Cek mutasi ${EWALLET_NUMBER} / Binance (${BINANCE_USER_ID}) lalu tap ACC atau TOLAK di bawah:</i>`;

  const cloudUrl = buildCloudAccUrl({ orderId, sku: cleanSku, amountIdr, buyerName, buyerEmail });
  const replyMarkup = {
    inline_keyboard: [
      [
        { text: `✅ ACC Bot (${orderId})`, callback_data: `KPACC:${orderId}:${cleanSku}` },
        { text: '❌ Tolak Bukti', callback_data: `KPREJ:${orderId}` },
      ],
      ...(cloudUrl ? [[{ text: '⚡ ACC Cloud 24/7 (Tanpa HP J5 Pro)', url: cloudUrl }]] : []),
    ],
  };

  try {
    if (proof && proof.buf) {
      const fd = new FormData();
      fd.append('chat_id', cid);
      fd.append('caption', caption.slice(0, 1020));
      fd.append('parse_mode', 'HTML');
      fd.append('reply_markup', JSON.stringify(replyMarkup));
      fd.append('photo', new Blob([proof.buf], { type: proof.mime }), `proof_${orderId}.${proof.ext}`);
      const r = await fetch(`https://api.telegram.org/bot${tok}/sendPhoto`, {
        method: 'POST',
        body: fd,
        signal: AbortSignal.timeout(12000),
      });
      const j = await r.json().catch(() => ({}));
      return { ok: Boolean(r.ok && j.ok), tg_message_id: (j.result && j.result.message_id) || 0 };
    }
    const r = await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cid, text: caption.slice(0, 3900), parse_mode: 'HTML', reply_markup: replyMarkup }),
      signal: AbortSignal.timeout(8000),
    });
    const j = await r.json().catch(() => ({}));
    return { ok: Boolean(r.ok && j.ok) };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
}

async function pingTelegramAdmin(text, replyMarkup) {
  const tok = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const cid = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
  if (!tok || !cid) return false;
  try {
    const payload = { chat_id: cid, text: text.slice(0, 3900), parse_mode: 'HTML', disable_web_page_preview: true };
    if (replyMarkup) payload.reply_markup = replyMarkup;
    const r = await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000),
    });
    return r.ok;
  } catch (_) {
    return false;
  }
}

function computePassWindow(paidAtInput) {
  let paidMs = 0;
  if (typeof paidAtInput === 'number' && paidAtInput > 0) {
    paidMs = paidAtInput > 1e12 ? paidAtInput : paidAtInput * 1000;
  } else if (typeof paidAtInput === 'string' && paidAtInput.trim()) {
    const p = Date.parse(paidAtInput);
    if (!Number.isNaN(p)) paidMs = p;
  }
  if (!paidMs) paidMs = Date.now();
  const expiresMs = paidMs + 30 * 86400 * 1000;
  const expired = Date.now() > expiresMs;
  const daysRemaining = expired ? 0 : Math.max(1, Math.ceil((expiresMs - Date.now()) / 86400000));
  return { pass_duration_days: 30, paid_at: new Date(paidMs).toISOString(), expires_at: new Date(expiresMs).toISOString(), days_remaining: daysRemaining, expired };
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');
  const clientIp = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (req.method === 'POST' && !checkRateLimit(`ck:${clientIp}`, 25, 60 * 1000)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan checkout. Tunggu 1 menit.' });
  }

  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  const action = String((req.query && req.query.action) || '').toLowerCase();

  // --- 24/7 Serverless Cloud ACC Portal (Immune to Termux / HP J5 Pro Freeze, Zero Telegram Webhook Conflict) ---
  if (action === 'cloud-acc') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (req.method === 'GET') {
      const tok = String((req.query && req.query.t) || '').trim();
      const chk = verifyCloudAccToken(tok);
      if (!chk.valid) {
        return res.status(403).send(renderCloudAccHtml({
          ok: false,
          badge: 'CLOUD ACC 24/7 · DITOLAK',
          title: chk.expired ? 'Tautan ACC Sudah Kedaluwarsa (72 Jam)' : 'Tanda Tangan Kriptografi Tidak Valid',
          bodyHtml: '<p class="hint">Tautan ACC Cloud hanya berlaku dari notifikasi Telegram Admin resmi dan tidak dapat dimodifikasi.</p>',
        }));
      }
      const p = chk.payload;
      return res.status(200).send(renderCloudAccHtml({
        ok: true,
        badge: 'KAZEPLAY CLOUD ACC 24/7 · KONFIRMASI ADMIN',
        title: `Terbitkan Lisensi #${p.oid}?`,
        bodyHtml: `
          <div class="row"><span>Kode Order</span><b>${escapeHtml(p.oid)}</b></div>
          <div class="row"><span>SKU / Paket</span><b>${escapeHtml(p.sku)}</b></div>
          <div class="row"><span>Nominal Tagihan</span><b>Rp ${Number(p.amt || 0).toLocaleString('id-ID')}</b></div>
          <div class="row"><span>Pembeli</span><b>${escapeHtml(p.bn)}${p.be ? ` (${escapeHtml(p.be)})` : ''}</b></div>
          <form method="POST" action="/api/checkout?action=cloud-acc" style="margin-top:16px;">
            <input type="hidden" name="t" value="${escapeHtml(tok)}" />
            <button type="submit" class="btn btn-green">✅ Konfirmasi Dana Masuk &amp; Terbitkan Lisensi 24/7</button>
          </form>
          <p class="hint">Tombol ini jalan 100% di server Vercel (tidak bergantung pada HP J5 Pro / Termux). Halaman ini tidak menerbitkan lisensi sebelum kamu menekan tombol hijau di atas.</p>`,
      }));
    }
    if (req.method === 'POST') {
      let tok = '';
      if (req.body && typeof req.body === 'object' && req.body.t) {
        tok = String(req.body.t).trim();
      } else if (typeof req.body === 'string') {
        const raw = req.body.trim();
        if (raw.startsWith('{')) {
          try { tok = String(JSON.parse(raw).t || '').trim(); } catch (_) {}
        } else {
          tok = String(new URLSearchParams(raw).get('t') || '').trim();
        }
      }
      if (!tok && req.query && req.query.t) tok = String(req.query.t).trim();
      const chk = verifyCloudAccToken(tok);
      if (!chk.valid) {
        return res.status(403).send(renderCloudAccHtml({
          ok: false,
          badge: 'CLOUD ACC 24/7 · DITOLAK',
          title: 'Token Otorisasi Tidak Valid atau Kedaluwarsa',
          bodyHtml: '<p class="hint">Minta ulang tautan dari pesan Telegram bukti transfer terbaru.</p>',
        }));
      }
      const p = chk.payload;
      const isWl = p.sku === 'PACK_AGENCY_WHITELABEL';
      const isPass = p.sku === 'PACK_SULTAN_ALL_ACCESS' || isWl;
      const licenseToken = issueLicenseToken({
        orderId: p.oid,
        sku: p.sku,
        isProPass: isPass,
        isWhiteLabel: isWl,
      });
      const seal = computeExportSeal(p.oid, p.sku);
      const magicUrl = `${SITE_ORIGIN}/?activate=${encodeURIComponent(licenseToken)}`;
      const waText = `Halo ${p.bn}! Pembayaran KAZEPLAY #${p.oid} (${p.sku}) sudah LUNAS ✅.\n\nKlik link 1-tap ini untuk langsung membuka akses HD & Canva tanpa watermark:\n${magicUrl}\n\n(Atau tempel kode lisensi ini di menu Pro Pass / Restore: ${licenseToken})`;
      const waHref = `https://wa.me/?text=${encodeURIComponent(waText)}`;
      const mailHref = p.be
        ? `mailto:${encodeURIComponent(p.be)}?subject=${encodeURIComponent(`Lisensi KAZEPLAY #${p.oid} Aktif`)}&body=${encodeURIComponent(waText)}`
        : '';

      await pingTelegramAdmin(
        `✅ <b>[CLOUD ACC 24/7 — LISENSI DITERBITKAN]</b>\n` +
        `🆔 Order: <code>${escapeHtml(p.oid)}</code> | SKU: <code>${escapeHtml(p.sku)}</code>\n` +
        `👤 ${escapeHtml(p.bn)} (${escapeHtml(p.be || '-')}) · Seal: <code>${escapeHtml(seal)}</code>\n\n` +
        `🔗 <b>Magic Link 1-Klik Pembeli:</b>\n${escapeHtml(magicUrl)}\n\n` +
        `🔑 <b>Kode Lisensi:</b>\n<code>${escapeHtml(licenseToken)}</code>`
      );

      return res.status(200).send(renderCloudAccHtml({
        ok: true,
        badge: `LISENSI TERBIT · SEAL ${seal}`,
        title: `Order #${p.oid} LUNAS ✅`,
        bodyHtml: `
          <div class="row"><span>SKU Aktif</span><b>${escapeHtml(p.sku)}</b></div>
          <div class="row"><span>Pembeli</span><b>${escapeHtml(p.bn)}${p.be ? ` (${escapeHtml(p.be)})` : ''}</b></div>
          <div class="hint" style="margin-top:12px;color:#d4b886;font-weight:700;">1 · Magic Link 1-Klik (kirim ke pembeli — otomatis buka akses + struk 3D):</div>
          <div class="box" id="magicBox">${escapeHtml(magicUrl)}</div>
          <button type="button" class="btn btn-gold" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('magicBox').textContent);this.textContent='✓ Magic Link Tersalin!'">📋 Salin Magic Link 1-Klik</button>
          <a class="btn btn-green" href="${escapeHtml(waHref)}" target="_blank" rel="noopener">💬 Kirim via WhatsApp</a>
          ${mailHref ? `<a class="btn btn-ghost" href="${escapeHtml(mailHref)}">✉️ Kirim ke Email Pembeli (${escapeHtml(p.be)})</a>` : ''}
          <div class="hint" style="margin-top:14px;">Salinan kode lisensi juga sudah tersimpan permanen di chat Telegram Admin kamu.</div>`,
      }));
    }
    return res.status(405).send('Method not allowed');
  }

  // --- GET: Order Status Check / License Restore / Ad Campaign Click Stats ---
  if (req.method === 'GET') {
    if (action === 'ad-stats') {
      const cid = String((req.query && req.query.cid) || '').trim().toUpperCase();
      if (!/^AD[A-Z0-9_-]{4,30}$/.test(cid)) return res.status(400).json({ ok: false, error: 'Campaign ID tidak valid.' });
      if (backend) {
        try {
          const r = await fetch(`${backend}/api/ads/stats/${encodeURIComponent(cid)}`, { signal: AbortSignal.timeout(5000) });
          const d = await r.json().catch(() => ({}));
          if (r.ok && d && d.ok) return res.status(200).json(d);
        } catch (_) {}
      }
      return res.status(200).json({ ok: true, campaign_id: cid, status: 'SYNCING', click_count: 0, note: 'Statistik real-time tersinkron saat server media aktif.' });
    }
    const isRestoreReq = action === 'restore' || action === 'sultan-pass' || action === 'pro-pass';
    if (!checkRateLimit(`ck_get:${clientIp}`, isRestoreReq ? 12 : 45, isRestoreReq ? 15 * 60 * 1000 : 60 * 1000)) {
      return res.status(429).json({ ok: false, error: 'Terlalu banyak pengecekan order. Tunggu sebentar.' });
    }
    const oid = String((req.query && req.query.order_id) || '').trim();
    if (!oid || oid.length > 2048) return res.status(400).json({ ok: false, error: 'order_id atau kode lisensi wajib diisi' });

    // Support direct KAZE1.* signed license token paste in the Restore/Sync box!
    if (oid.startsWith('KAZE1.')) {
      const chk = verifyLicenseToken(oid);
      if (!chk.valid) {
        return res.status(403).json({ ok: false, error: chk.expired ? 'Masa aktif lisensi (30 hari) telah berakhir.' : 'Kode lisensi kriptografi tidak valid.' });
      }
      const p = chk.payload;
      const isPass = p.scope === 'ALL';
      return res.status(200).json({
        ok: true,
        order_id: p.oid,
        status: 'PAID',
        provider: 'DIRECT_EWALLET_CRYPTO',
        sku_or_pkg: p.sku,
        unlocked_sku: p.sku,
        license_token: oid,
        export_seal: chk.export_seal,
        is_sultan: isPass,
        is_pro_pass: isPass,
        whitelabel: chk.whitelabel,
        days_remaining: Math.max(1, Math.ceil((p.exp - Date.now()) / 86400000)),
        expires_at: new Date(p.exp).toISOString(),
      });
    }

    const oidUp = oid.toUpperCase();
    if (!/^(KP|AD|QA)[A-Z0-9_-]{6,26}$/.test(oidUp)) {
      return res.status(400).json({ ok: false, error: 'Format kode order tidak valid.' });
    }
    const isRestore = action === 'restore' || action === 'sultan-pass' || action === 'pro-pass';
    if (backend) {
      try {
        const r = await fetch(`${backend}/api/orders/${encodeURIComponent(oidUp)}`, { signal: AbortSignal.timeout(6000) });
        const d = await r.json();
        if (d && d.download_url && d.download_url.startsWith('/')) d.download_url = `${backend}${d.download_url}`;
        if (r.ok && d && (d.status === 'PAID' || d.status === 'DELIVERED')) {
          const skuUp = String(d.sku_or_pkg || d.sku || '').toUpperCase();
          const isWl = skuUp === 'PACK_AGENCY_WHITELABEL';
          const isPass = skuUp === 'PACK_SULTAN_ALL_ACCESS' || isWl;
          const win = isPass ? computePassWindow(d.paid_at || d.created_at) : null;
          const activePass = Boolean(isPass && win && !win.expired);
          const unlockedSku = activePass ? skuUp : (isPass ? '' : skuUp);
          const licenseToken = unlockedSku
            ? issueLicenseToken({
                orderId: oidUp,
                sku: unlockedSku,
                isProPass: activePass,
                isWhiteLabel: activePass && isWl,
                expiresAtMs: activePass && win ? Date.parse(win.expires_at) : 0,
              })
            : '';
          return res.status(200).json({
            ...d,
            ...(win || {}),
            is_sultan: activePass,
            is_pro_pass: activePass,
            whitelabel: Boolean(activePass && isWl),
            unlocked_sku: unlockedSku,
            license_token: licenseToken,
            export_seal: computeExportSeal(oidUp, unlockedSku || skuUp),
          });
        }
        if (r.ok && d && d.status === 'REJECTED') {
          return res.status(200).json({ ok: true, order_id: oidUp, status: 'REJECTED', error: `Bukti transfer ditolak oleh verifikator. Hubungi ${CONTACT_EMAIL} bila terjadi kekeliruan.` });
        }
        if (r.ok && !isRestore) return res.status(200).json(d);
      } catch (_) {}
    }

    if (isRestore) {
      return res.status(404).json({
        ok: false,
        error: `Kode Order ${oidUp} belum berstatus LUNAS. Jika kamu menerima Kode Lisensi KAZE1... dari Admin, langsung tempel kode tersebut di kotak ini.`,
      });
    }
    return res.status(200).json({
      ok: true,
      order_id: oidUp,
      status: 'PENDING',
      message: 'Wajib unggah bukti transfer — menunggu verifikasi ACC Admin Telegram...',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch (_) {
    return res.status(400).json({ ok: false, error: 'Invalid JSON body' });
  }

  // --- POST ?action=submit-proof : Cryptographically Verified Invoice -> Anti-Duplicate Hash -> Telegram [ACC / TOLAK] ---
  if (action === 'submit-proof' || action === 'confirm') {
    const orderId = String(body.order_id || '').trim().toUpperCase();
    const reqSku = String(body.sku || '').trim().toUpperCase();
    const reqAmount = Math.round(Number(body.amount_idr || 0));
    const reqCampaign = String(body.campaign_id || '').trim().toUpperCase();
    const reqSig = String(body.order_sig || '').trim();
    if (!/^KP[A-Z0-9]{6,20}$/.test(orderId)) {
      return res.status(400).json({ ok: false, error: 'Kode Order tidak valid.' });
    }
    // Cryptographic HMAC-SHA256 anti-tamper check: blocks client-side SKU/price substitution!
    if (!verifyOrderInvoice({ orderId, sku: reqSku, amountIdr: reqAmount, campaignId: reqCampaign, sig: reqSig })) {
      return res.status(403).json({
        ok: false,
        error: 'Tanda tangan kriptografi invoice tidak valid atau dimodifikasi. Buat ulang invoice dari halaman resmi.',
      });
    }
    const parsed = parseProofImageDataUrl(body.proof_image);
    if (!parsed.ok) {
      return res.status(400).json({ ok: false, error: parsed.error });
    }
    const proofHash = hashSha256(parsed.buf);
    if (SEEN_PROOF_HASHES.has(proofHash)) {
      return res.status(409).json({ ok: false, error: 'Bukti transfer yang sama sudah pernah dikirim sebelumnya (anti-duplikat aktif).' });
    }
    SEEN_PROOF_HASHES.add(proofHash);
    if (SEEN_PROOF_HASHES.size > 1500) SEEN_PROOF_HASHES.clear();

    // Forward proof to Termux backend if online so SQLite stores proof hash + triggers Bot ACC button!
    let termuxSent = false;
    if (backend) {
      try {
        const r = await fetch(`${backend}/api/orders/${encodeURIComponent(orderId)}/confirm-transfer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            proof_image: body.proof_image,
            note: String(body.note || '').slice(0, 200),
            payment_method: String(body.payment_method || 'GOPAY'),
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (r.ok) termuxSent = true;
      } catch (_) {}
    }

    // Always also dispatch proof photo + inline [ACC / TOLAK] directly via Telegram Bot API so it works 24/7 even when Termux sleeps!
    let tgRes = { ok: termuxSent };
    if (!termuxSent) {
      tgRes = await sendTelegramProofWithButtons({
        orderId,
        sku: body.sku || 'PACK_SULTAN_ALL_ACCESS',
        itemName: String(body.item_name || 'KazePlay Order').slice(0, 110),
        amountIdr: Number(body.amount_idr || 0),
        amountUsdt: body.amount_usdt || '',
        methodLabel: String(body.payment_method_label || body.payment_method || 'E-Wallet 081366948415'),
        buyerName: String(body.buyer_name || 'Pelanggan Web').slice(0, 80),
        buyerEmail: String(body.buyer_email || '').slice(0, 120),
        note: body.note || '',
        proof: parsed,
        proofHash,
        campaignId: reqCampaign,
        adBrief: body.ad_brief || null,
      });
    }

    return res.status(200).json({
      ok: true,
      order_id: orderId,
      status: 'AWAITING_ACC',
      proof_sha256: proofHash.slice(0, 16).toUpperCase(),
      telegram_dispatched: Boolean(tgRes.ok || termuxSent),
      contact_email: CONTACT_EMAIL,
      message: 'Bukti transfer diterima & terkirim ke Admin Telegram dengan tombol ACC/Tolak. Akses terbuka otomatis begitu Admin menekan ACC!',
    });
  }

  // --- POST: Create Product or Ad Order (Direct E-Wallet 081366948415 + Binance Pay QR) ---
  const kind = String(body.order_type || (body.package_code ? 'ad' : 'product')).toLowerCase();
  const reqPm = String(body.payment_method || 'GOPAY').toUpperCase();
  const methodKey = PAYMENT_METHODS[reqPm] ? reqPm : 'GOPAY';
  const methodMeta = PAYMENT_METHODS[methodKey];

  const catalog = loadCatalog();
  let itemName = '';
  let skuOrPkg = '';
  let amountIdr = 0;
  let appliedPromo = '';
  let campaignId = '';

  if (kind === 'ad') {
    const pkgCode = String(body.package_code || '').trim().toUpperCase();
    const pkg = (catalog.ad_packages || []).find((p) => p.code === pkgCode);
    if (!pkg) return res.status(404).json({ ok: false, error: 'Paket iklan tidak ditemukan.' });
    const mod = moderateAd(body.title, body.body, body.target_url);
    if (!mod.approved) return res.status(400).json({ ok: false, error: 'Iklan ditolak moderasi.', reasons: mod.reasons });
    itemName = `Iklan Motion Graphic: ${mod.title}`;
    skuOrPkg = pkg.code;
    amountIdr = Number(pkg.price_idr);
    campaignId = `AD${new Date().toISOString().slice(2, 10).replace(/-/g, '')}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  } else {
    const sku = String(body.sku || '').trim().toUpperCase();
    const prod = (catalog.products || []).find((p) => p.sku === sku);
    if (!prod) return res.status(404).json({ ok: false, error: 'Produk tidak ditemukan.' });
    itemName = prod.name;
    skuOrPkg = prod.sku;
    amountIdr = Number(prod.price_idr);
    const promoIn = String(body.promo_code || '').trim().toUpperCase();
    const ev = catalog.active_event || {};
    const noPromo = sku === 'PACK_SULTAN_ALL_ACCESS' || sku === 'PACK_AGENCY_WHITELABEL';
    if (!noPromo && promoIn && ev.promo_code && promoIn === String(ev.promo_code).toUpperCase()) {
      const disc = Math.round((amountIdr * Number(ev.discount_pct || 0)) / 100);
      amountIdr = Math.max(5000, amountIdr - disc);
      appliedPromo = ev.promo_code;
    }
  }

  let orderId = `KP${new Date().toISOString().slice(2, 10).replace(/-/g, '')}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const buyerName = String(body.buyer_name || body.advertiser_name || 'Pelanggan Web').trim().slice(0, 80);
  const buyerEmail = String(body.buyer_email || '').trim().slice(0, 120);
  const refCode = String(body.referrer || '').trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 32);

  // Sync order creation into Termux SQLite when online so Auto-Mutation, Ad Broadcast & Sold-Out Vault track the exact order_id!
  let syncedExactAmt = 0;
  let syncedUniqueCode = 0;
  if (backend) {
    const endpoint = kind === 'ad' ? '/api/orders/ad' : '/api/orders/product';
    try {
      const r = await fetch(`${backend}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, payment_method: methodKey }),
        signal: AbortSignal.timeout(9000),
      });
      const td = await r.json().catch(() => null);
      if (r.ok && td && td.order_id) {
        orderId = td.order_id;
        if (td.campaign_id) campaignId = td.campaign_id;
        if (Number(td.amount_idr) > 0) syncedExactAmt = Number(td.amount_idr);
        if (Number(td.unique_code) > 0) syncedUniqueCode = Number(td.unique_code);
      }
    } catch (_) {}
  }

  const isCrypto = methodMeta.rail === 'CRYPTO';
  const uniqueCode = isCrypto ? 0 : (syncedUniqueCode || (101 + (parseInt(crypto.createHash('sha256').update(orderId).digest('hex').slice(0, 6), 16) % 880)));
  const exactAmt = isCrypto ? amountIdr : (syncedExactAmt >= amountIdr ? syncedExactAmt : amountIdr + uniqueCode);
  const amountUsdt = (amountIdr / USDT_IDR_RATE).toFixed(2);
  const orderSig = signOrderInvoice({ orderId, sku: skuOrPkg, amountIdr: exactAmt, campaignId });

  const adExtraTg = kind === 'ad'
    ? `\n🔗 Target: ${escapeHtml(String(body.target_url || '-').slice(0, 100))}\n🎬 Preset: <code>${escapeHtml(String(body.motion_preset || 'client_keynote'))}</code>`
    : '';
  const invCloudUrl = buildCloudAccUrl({ orderId, sku: skuOrPkg, amountIdr: exactAmt, buyerName, buyerEmail });
  await pingTelegramAdmin(
    `🧾 <b>[INVOICE BARU — ${escapeHtml(methodKey)}]</b>\n` +
    `🆔 <code>${orderId}</code>${campaignId ? ` | Ads: <code>${campaignId}</code>` : ''}\n` +
    `📦 ${escapeHtml(itemName)}\n` +
    `💰 Tagihan: <b>${isCrypto ? `${amountUsdt} USDT (Rp ${amountIdr.toLocaleString('id-ID')})` : `Rp ${exactAmt.toLocaleString('id-ID')} (kode +${uniqueCode})`}</b>\n` +
    `👤 ${escapeHtml(buyerName)} (${escapeHtml(buyerEmail || '-')})` +
    adExtraTg +
    (refCode ? `\n🤝 Ref: <b>${escapeHtml(refCode)}</b>` : ''),
    invCloudUrl ? { inline_keyboard: [[{ text: '⚡ ACC Cloud 24/7 (Cadangan Tanpa J5 Pro)', url: invCloudUrl }]] } : undefined
  );

  return res.status(200).json({
    ok: true,
    order_id: orderId,
    order_sig: orderSig,
    campaign_id: campaignId,
    sku: skuOrPkg,
    item_name: itemName,
    amount_idr: exactAmt,
    base_amount_idr: amountIdr,
    unique_code: uniqueCode,
    amount_usdt: amountUsdt,
    promo_applied: appliedPromo,
    provider: isCrypto ? 'BINANCE_PAY' : 'DIRECT_EWALLET',
    payment_method: methodKey,
    payment_method_label: methodMeta.label,
    ewallet_number: EWALLET_NUMBER,
    ewallet_apps: ['GoPay', 'DANA', 'ShopeePay', 'OVO'],
    binance_pay_id: BINANCE_USER_ID,
    binance_qr_url: BINANCE_QR_PATH,
    contact_email: CONTACT_EMAIL,
    requires_proof_upload: true,
    sandbox: false,
  });
};
