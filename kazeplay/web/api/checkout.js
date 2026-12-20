// Vercel Serverless Function: Full On-Site Multi-Method Checkout & Ad Order Processor
// Works 100% directly on the website (Zero redirect to Telegram!).
// Priority 1: Proxies transparently to TERMUX_BACKEND_URL when configured.
// Priority 2: Direct Cloud Gateway (Tripay / Mayar / Dynamic EMVCo QRIS / Bank Transfer BNI + Telegram Admin Ping).
const crypto = require('crypto');
const STATIC_CATALOG = require('../static_catalog.json');

const BANNED_KEYWORDS = [
  'slot gacor', 'gacor', 'maxwin', 'zeus slot', 'pragmatic', 'scatter', 'judol',
  'judi online', 'togel', 'toto gelap', 'sbobet', 'casino', 'poker online',
  'deposit pulsa tanpa potongan', 'rtp live', 'depo 10k', 'wd cepat', 'bola parlay',
  'bandar togel', 'situs slot', 'jp paus', 'bonanza', 'pinjol ilegal', 'galbay',
  'uang gaib', 'investasi bodong', 'profit pasti', 'hack akun', 'phishing', 'carding',
  'bokep', 'vcs', 'open bo', 'porno', 'narkoba', 'sabu', 'ganja',
];

const PAYMENT_METHODS = {
  QRIS: { label: 'QRIS (GoPay / DANA / OVO / ShopeePay / Semua Bank)', group: 'QRIS', tripay: 'QRIS' },
  BNIVA: { label: 'BNI Virtual Account', group: 'VA', tripay: 'BNIVA' },
  BCAVA: { label: 'BCA Virtual Account', group: 'VA', tripay: 'BCAVA' },
  BRIVA: { label: 'BRI Virtual Account', group: 'VA', tripay: 'BRIVA' },
  MANDIRIVA: { label: 'Mandiri Virtual Account', group: 'VA', tripay: 'MANDIRIVA' },
  BSIVA: { label: 'BSI Virtual Account', group: 'VA', tripay: 'BSIVA' },
  GOPAY: { label: 'GoPay', group: 'EWALLET', tripay: 'QRIS' },
  LINKAJA: { label: 'LinkAja', group: 'EWALLET', tripay: 'QRIS' },
  DANA: { label: 'DANA', group: 'EWALLET', tripay: 'DANA' },
  OVO: { label: 'OVO', group: 'EWALLET', tripay: 'OVO' },
  SHOPEEPAY: { label: 'ShopeePay', group: 'EWALLET', tripay: 'SHOPEEPAY' },
  ALFAMART: { label: 'Alfamart / Alfamidi', group: 'RETAIL', tripay: 'ALFAMART' },
  INDOMARET: { label: 'Indomaret', group: 'RETAIL', tripay: 'INDOMARET' },
  BANK_TRANSFER_BNI: { label: 'Transfer Bank Langsung (BI-FAST / E-Wallet ke BNI)', group: 'BANK', tripay: 'BNIVA' },
};

function qrisCrc16(payload) {
  let crc = 0xffff;
  const buf = Buffer.from(payload, 'utf8');
  for (const byte of buf) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function makeDynamicQris(staticPayload, amountIdr) {
  const raw = (staticPayload || '').trim();
  if (!raw || !raw.includes('5802ID')) return '';
  const idx = raw.lastIndexOf('6304');
  let body = idx !== -1 ? raw.slice(0, idx) : raw;
  body = body.replace('010211', '010212');
  const amt = String(Math.max(1, Math.round(amountIdr)));
  const tag54 = `54${String(amt.length).padStart(2, '0')}${amt}`;
  const [left, right] = body.split('5802ID');
  const head = left.replace(/54\d{2}\d+$/, '');
  const withoutCrc = `${head}${tag54}5802ID${right}6304`;
  return withoutCrc + qrisCrc16(withoutCrc);
}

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

async function pingTelegramAdmin(text) {
  const tok = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const cid = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
  if (!tok || !cid) return false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cid, text: text.slice(0, 3900), parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(6000),
    });
    return r.ok;
  } catch (_) {
    return false;
  }
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  const action = String((req.query && req.query.action) || '').toLowerCase();

  // --- GET: Order Status Check ---
  if (req.method === 'GET') {
    const oid = String((req.query && req.query.order_id) || '').trim().toUpperCase();
    if (!oid) return res.status(400).json({ ok: false, error: 'order_id wajib diisi' });
    if (backend) {
      try {
        const r = await fetch(`${backend}/api/orders/${encodeURIComponent(oid)}`, { signal: AbortSignal.timeout(6000) });
        const d = await r.json();
        if (d && d.download_url && d.download_url.startsWith('/')) {
          d.download_url = `${backend}${d.download_url}`;
        }
        return res.status(r.status).json(d);
      } catch (_) {}
    }
    return res.status(200).json({
      ok: true,
      order_id: oid,
      status: 'PENDING',
      message: 'Menunggu verifikasi pembayaran. Jika sudah transfer, klik tombol Konfirmasi Sudah Bayar di bawah.',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  // Manual receipt upload & manual unlock codes intentionally disabled (strict server-verified webhooks only!)
  if (action === 'confirm' || action === 'verify-code') {
    return res.status(410).json({ ok: false, error: 'Verifikasi manual dinonaktifkan demi keamanan. Gunakan pembayaran otomatis (QRIS / Saweria / Mayar / Tripay).' });
  }

  // --- POST: Create Product or Ad Order ---
  const kind = String(body.order_type || (body.package_code ? 'ad' : 'product')).toLowerCase();
  const methodKey = PAYMENT_METHODS[String(body.payment_method || 'QRIS').toUpperCase()]
    ? String(body.payment_method || 'QRIS').toUpperCase()
    : 'QRIS';
  const methodMeta = PAYMENT_METHODS[methodKey];

  // Priority 1: Proxy to live Termux backend so order is saved in SQLite for automatic Webhook fulfillment!
  const forceSaweriaUser =
    String(process.env.PAYMENT_PROVIDER || '').toUpperCase() === 'SAWERIA'
      ? (process.env.SAWERIA_USERNAME || '').trim().replace(/^@/, '')
      : '';
  if (backend) {
    const endpoint = kind === 'ad' ? '/api/orders/ad' : '/api/orders/product';
    try {
      const r = await fetch(`${backend}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, payment_method: methodKey }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await r.json();
      if (r.ok || r.status === 400 || r.status === 404 || r.status === 429) {
        // Strictly enforce Saweria-only response (NEVER leak personal BNI bank or broken local /media/qris PNGs!)
        if (r.ok && data && data.ok && forceSaweriaUser) {
          const sUrl = `https://saweria.co/${encodeURIComponent(forceSaweriaUser)}`;
          data.provider = 'SAWERIA';
          data.saweria_url = sUrl;
          data.payment_url = sUrl;
          data.unique_code = 0;
          data.payment_method = methodKey;
          data.payment_method_label = methodMeta.label;
          data.qr_string = sUrl;
          data.qr_image_url = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=10&data=${encodeURIComponent(sUrl)}`;
          data.bank_name = '';
          data.bank_account = '';
          data.bank_holder = '';
          data.va_number = '';
        }
        return res.status(r.status).json(data);
      }
    } catch (_) {}
  }

  // Priority 2: Direct Cloud Checkout (Works 24/7 even without Termux tunnel!)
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
    itemName = `Iklan: ${mod.title}`;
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
    if (promoIn && ev.promo_code && promoIn === String(ev.promo_code).toUpperCase()) {
      const disc = Math.round((amountIdr * Number(ev.discount_pct || 0)) / 100);
      amountIdr = Math.max(5000, amountIdr - disc);
      appliedPromo = ev.promo_code;
    }
  }

  const orderId = `KP${new Date().toISOString().slice(2, 10).replace(/-/g, '')}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const buyerName = String(body.buyer_name || body.advertiser_name || 'Pelanggan Web').trim().slice(0, 80);
  const buyerEmail = String(body.buyer_email || '').trim().slice(0, 120);
  const host = `https://${req.headers.host || 'kazeplay.vercel.app'}`;

  // 2A: Live Tripay Gateway (supports QRIS, VA BNI/BCA/BRI/Mandiri/BSI, OVO, DANA, ShopeePay, Alfamart, Indomaret!)
  if (process.env.TRIPAY_API_KEY && process.env.TRIPAY_PRIVATE_KEY && process.env.TRIPAY_MERCHANT_CODE && methodKey !== 'BANK_TRANSFER_BNI') {
    const isSandbox = String(process.env.TRIPAY_SANDBOX || '').toLowerCase() === 'true';
    const base = isSandbox ? 'https://tripay.co.id/api-sandbox' : 'https://tripay.co.id/api';
    const sig = crypto
      .createHmac('sha256', process.env.TRIPAY_PRIVATE_KEY)
      .update(`${process.env.TRIPAY_MERCHANT_CODE}${orderId}${amountIdr}`)
      .digest('hex');
    try {
      const tr = await fetch(`${base}/v2/transaction/create`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.TRIPAY_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: methodMeta.tripay,
          merchant_ref: orderId,
          amount: amountIdr,
          customer_name: buyerName,
          customer_email: buyerEmail || 'customer@kazeplay.id',
          customer_phone: '080000000000',
          order_items: [{ sku: skuOrPkg, name: itemName.slice(0, 80), price: amountIdr, quantity: 1 }],
          callback_url: backend ? `${backend}/api/webhooks/tripay` : `${host}/api/webhooks/tripay`,
          return_url: `${host}/?order=${orderId}`,
          expired_time: Math.floor(Date.now() / 1000) + 3600,
          signature: sig,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const td = await tr.json();
      if (td.success && td.data) {
        const d = td.data;
        const qrStr = d.qr_string || '';
        return res.status(200).json({
          ok: true,
          order_id: orderId,
          campaign_id: campaignId,
          item_name: itemName,
          amount_idr: amountIdr,
          promo_applied: appliedPromo,
          provider: 'TRIPAY',
          payment_method: methodKey,
          payment_method_label: methodMeta.label,
          payment_url: d.checkout_url || '',
          va_number: d.pay_code || '',
          qr_string: qrStr,
          qr_image_url: d.qr_url || (qrStr ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=12&data=${encodeURIComponent(qrStr)}` : ''),
          sandbox: isSandbox,
        });
      }
    } catch (_) {}
  }

  // 2B: Live Mayar Gateway (all Indonesian banks, VA, QRIS, E-Wallets, Retail)
  if (process.env.MAYAR_API_KEY && methodKey !== 'BANK_TRANSFER_BNI') {
    try {
      const mr = await fetch('https://api.mayar.id/hl/v1/payment/create', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.MAYAR_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: buyerName,
          email: buyerEmail || 'customer@kazeplay.id',
          amount: amountIdr,
          mobile: '080000000000',
          redirectUrl: `${host}/?order=${orderId}`,
          description: `${itemName} (${orderId})`,
          extraData: { noCustomer: orderId, idProd: skuOrPkg, method: methodKey },
        }),
        signal: AbortSignal.timeout(10000),
      });
      const md = await mr.json();
      const link = (md.data && (md.data.link || md.data.paymentUrl)) || '';
      if (link) {
        return res.status(200).json({
          ok: true,
          order_id: orderId,
          campaign_id: campaignId,
          item_name: itemName,
          amount_idr: amountIdr,
          promo_applied: appliedPromo,
          provider: 'MAYAR',
          payment_method: methodKey,
          payment_method_label: methodMeta.label,
          payment_url: link,
          sandbox: false,
        });
      }
    } catch (_) {}
  }

  // 2B-2: Saweria Webhook Checkout Mode (when PAYMENT_PROVIDER=SAWERIA & SAWERIA_USERNAME is configured!)
  const saweriaUser = (process.env.SAWERIA_USERNAME || '').trim().replace(/^@/, '');
  if (saweriaUser && String(process.env.PAYMENT_PROVIDER || '').toUpperCase() === 'SAWERIA') {
    const saweriaUrl = `https://saweria.co/${encodeURIComponent(saweriaUser)}`;
    await pingTelegramAdmin(
      `🧾 <b>[ORDER SAWERIA BARU]</b>\n🆔 <code>${orderId}</code>\n📦 ${escapeHtml(itemName)}\n💰 Nominal: <b>Rp ${amountIdr.toLocaleString('id-ID')}</b>\n👤 ${escapeHtml(buyerName)}`
    );
    return res.status(200).json({
      ok: true,
      order_id: orderId,
      campaign_id: campaignId,
      item_name: itemName,
      amount_idr: amountIdr,
      promo_applied: appliedPromo,
      provider: 'SAWERIA',
      payment_method: methodKey,
      payment_method_label: methodMeta.label,
      saweria_url: saweriaUrl,
      payment_url: saweriaUrl,
      qr_image_url: `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=10&data=${encodeURIComponent(saweriaUrl)}`,
      sandbox: false,
    });
  }

  // 2C: Dynamic EMVCo QRIS (GoPay Merchant 0% Fee!) + Direct Bank Transfer BNI (Unique 3-Digit Code) directly on website!
  const uniqueCode = 101 + (parseInt(crypto.createHash('sha256').update(orderId).digest('hex').slice(0, 6), 16) % 880);
  const exactAmt = amountIdr + uniqueCode;
  const staticQris = (process.env.STATIC_QRIS_PAYLOAD || '').trim();
  const bankName = (process.env.BANK_SETTLEMENT_NAME || 'BNI').trim();
  const bankAcct = (process.env.BANK_SETTLEMENT_ACCOUNT || '').trim();
  const bankHolder = (process.env.BANK_SETTLEMENT_HOLDER || 'KazePlay Studio').trim();
  const refCode = String(body.referrer || '').trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 32);

  let dynQris = '';
  let qrImgUrl = '';
  // Dynamic GoPay Merchant QRIS works from EVERY Indonesian E-Wallet (GoPay/DANA/OVO/ShopeePay) AND EVERY m-Banking (BCA/BNI/BRI/Mandiri/BSI/SeaBank)!
  if (staticQris && methodKey !== 'BANK_TRANSFER_BNI') {
    dynQris = makeDynamicQris(staticQris, exactAmt);
    if (dynQris) {
      qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=12&data=${encodeURIComponent(dynQris)}`;
    }
  }

  await pingTelegramAdmin(
    `🧾 <b>[ORDER WEB BARU]</b>\n🆔 <code>${orderId}</code>${campaignId ? ` | Ads: <code>${campaignId}</code>` : ''}\n📦 ${escapeHtml(itemName)}\n💳 Metode: <b>${escapeHtml(methodMeta.label)}</b>\n💰 Nominal Tepat: <b>Rp ${exactAmt.toLocaleString('id-ID')}</b> (kode +${uniqueCode})\n👤 ${escapeHtml(buyerName)} (${escapeHtml(buyerEmail || '-')})${refCode ? `\n🤝 Reseller Ref: <b>${escapeHtml(refCode)}</b> (Komisi 30%: Rp ${Math.round(amountIdr * 0.3).toLocaleString('id-ID')})` : ''}`
  );

  return res.status(200).json({
    ok: true,
    order_id: orderId,
    campaign_id: campaignId,
    item_name: itemName,
    amount_idr: exactAmt,
    base_amount_idr: amountIdr,
    unique_code: uniqueCode,
    referrer: refCode,
    promo_applied: appliedPromo,
    provider: dynQris ? 'STATIC_QRIS_DYNAMIC' : (bankAcct ? 'BANK_TRANSFER_BNI' : 'DIRECT_CHECKOUT'),
    payment_method: methodKey,
    payment_method_label: methodMeta.label,
    qr_string: dynQris,
    qr_image_url: qrImgUrl,
    bank_name: bankName,
    bank_account: bankAcct,
    bank_holder: bankHolder,
    needs_gateway_setup: !dynQris && !bankAcct,
    sandbox: false,
  });
};
