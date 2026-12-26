// Permanent Vercel HTTPS Webhook for QiosPay v1 (HMAC-SHA256 + Anti-Replay + Termux Relay)
// URL: https://kazeplay.vercel.app/api/webhooks/qiospay
const crypto = require('crypto');
const { safeEqualStr, checkRateLimit } = require('../_crypto_license');

async function readRawBody(req) {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  }
  if (chunks.length > 0) return Buffer.concat(chunks).toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  return '';
}

function verifyQiosPaySignature(rawBody, sigHeader, privateKey) {
  if (!privateKey || privateKey.length < 12 || !sigHeader) return false;
  const sig = {};
  for (const part of String(sigHeader).split(',')) {
    const idx = part.indexOf('=');
    if (idx > 0) sig[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  const t = Number(sig.t || 0);
  const v1 = String(sig.v1 || '').toLowerCase();
  if (!t || !v1 || v1.length !== 64) return false;
  if (Math.abs(Date.now() / 1000 - t) > 600) return false;
  const expected = crypto.createHmac('sha256', privateKey).update(`${sig.t}.${rawBody}`).digest('hex');
  return safeEqualStr(v1, expected);
}

async function pingTelegramAdmin(text) {
  const tok = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const cid = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
  if (!tok || !cid) return;
  try {
    await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cid, text: text.slice(0, 3900), parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (_) {}
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!checkRateLimit(`qpwh:${ip}`, 90, 60 * 1000)) {
    return res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
  }

  const mode = String(req.headers['x-qiospay-mode'] || '').toLowerCase();
  if (mode === 'test') {
    return res.status(400).json({ ok: false, error: 'Test webhook rejected in live mode' });
  }

  const privateKey = (process.env.QIOSPAY_PRIVATE_KEY || '').trim();
  const rawBody = await readRawBody(req);
  const sigHeader = String(req.headers['x-qiospay-signature'] || '');
  if (!verifyQiosPaySignature(rawBody, sigHeader, privateKey)) {
    return res.status(401).json({ ok: false, error: 'Invalid X-QiosPay-Signature' });
  }

  let payload = {};
  try {
    payload = JSON.parse(rawBody || '{}');
  } catch (_) {
    return res.status(400).json({ ok: false, error: 'Invalid JSON' });
  }

  if (String(payload.mode || '').toLowerCase() === 'test') {
    return res.status(400).json({ ok: false, error: 'Test payload rejected in live mode' });
  }

  const event = String(payload.event || req.headers['x-qiospay-event'] || '').toLowerCase();
  if (event === 'ping') {
    return res.status(200).json({ ok: true, pong: true });
  }

  // Forward verified webhook verbatim to Termux HP server for SQLite fulfillment + Ad/ZIP delivery
  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  let relayed = false;
  if (backend) {
    try {
      const r = await fetch(`${backend}/api/webhooks/qiospay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-QiosPay-Signature': sigHeader,
          'X-QiosPay-Event': event,
          'X-QiosPay-Timestamp': String(req.headers['x-qiospay-timestamp'] || ''),
          'X-QiosPay-Delivery': String(req.headers['x-qiospay-delivery'] || ''),
        },
        body: rawBody,
        signal: AbortSignal.timeout(8000),
      });
      relayed = r.ok;
    } catch (_) {}
  }

  if (event === 'invoice.paid') {
    const d = payload.data || {};
    const oid = String(d.ref_id || d.id || '-');
    const amt = Number(d.total_amount || d.amount || 0);
    const payer = String(d.paid_by || 'Pembeli QRIS');
    await pingTelegramAdmin(
      `💰 <b>[QIOSPAY QRIS LUNAS!]</b>\n🆔 Order: <code>${oid}</code>\n💵 Nominal: <b>Rp ${amt.toLocaleString('id-ID')}</b>\n👤 Pembayar: ${payer}\n⚡ Status Relay Termux: ${relayed ? '✅ Terkirim' : '⚠️ Fallback Cloud'}`
    );
  }

  return res.status(200).json({ ok: true, event, relayed });
};

module.exports.config = {
  api: {
    bodyParser: false,
  },
};
