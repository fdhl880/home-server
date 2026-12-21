// Vercel Serverless Function: Cryptographic License Verification & Invitation Signing
// Verifies HKDF/HMAC-SHA256 license tokens, signs live /u invitations, and authorizes HD exports.
const {
  verifyLicenseToken,
  signInvitePayload,
  verifyInviteSignature,
  computeExportSeal,
  checkRateLimit,
} = require('./_crypto_license');

function getClientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || String(req.socket && req.socket.remoteAddress) || 'unknown';
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');

  const ip = getClientIp(req);
  if (!checkRateLimit(`lic:${ip}`, 90, 60 * 1000)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan. Coba lagi 1 menit.' });
  }

  const action = String((req.query && req.query.action) || '').toLowerCase();

  // GET /api/license?action=verify-invite&d=...&sig=...
  if (req.method === 'GET') {
    if (action === 'verify-invite') {
      const d = String((req.query && req.query.d) || '').trim();
      const sig = String((req.query && req.query.sig) || '').trim();
      const authentic = verifyInviteSignature(d, sig);
      return res.status(200).json({ ok: true, authentic });
    }
    return res.status(400).json({ ok: false, error: 'Unsupported action' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch (_) {
    return res.status(400).json({ ok: false, error: 'Invalid JSON' });
  }
  const op = String(body.action || action || 'verify').toLowerCase();

  // 1. Verify stored tokens on page load (rejects any forged localStorage!)
  if (op === 'verify') {
    const rawTokens = Array.isArray(body.tokens) ? body.tokens.slice(0, 50) : [];
    const validTokens = [];
    const unlockedSkus = ['PACK_FREE_STARTER'];
    let proPass = null;
    for (const tok of rawTokens) {
      const chk = verifyLicenseToken(tok);
      if (chk.valid && chk.payload) {
        validTokens.push(tok);
        if (chk.payload.scope === 'ALL') {
          unlockedSkus.push('PACK_SULTAN_ALL_ACCESS');
          const daysLeft = Math.max(1, Math.ceil((chk.payload.exp - Date.now()) / 86400000));
          if (!proPass || chk.payload.exp > proPass.expires_at_ms) {
            proPass = {
              order_id: chk.payload.oid,
              expires_at_ms: chk.payload.exp,
              expires_at: new Date(chk.payload.exp).toISOString(),
              days_remaining: daysLeft,
            };
          }
        } else if (chk.payload.scope) {
          unlockedSkus.push(chk.payload.scope);
        }
      }
    }
    return res.status(200).json({
      ok: true,
      valid_tokens: [...new Set(validTokens)],
      unlocked_skus: [...new Set(unlockedSkus)],
      pro_pass: proPass,
    });
  }

  // 2. Cryptographically authorize an HD export / website HTML download
  if (op === 'authorize-export') {
    const sku = String(body.sku || '').trim().toUpperCase();
    if (!sku) return res.status(400).json({ ok: false, error: 'SKU wajib diisi.' });
    if (sku === 'PACK_FREE_STARTER') {
      return res.status(200).json({
        ok: true,
        authorized: true,
        sku,
        export_seal: computeExportSeal('FREE-STARTER', sku),
      });
    }
    const tokens = Array.isArray(body.tokens) ? body.tokens.slice(0, 50) : (body.token ? [body.token] : []);
    for (const tok of tokens) {
      const chk = verifyLicenseToken(tok, sku);
      if (chk.valid) {
        return res.status(200).json({
          ok: true,
          authorized: true,
          sku,
          order_id: chk.payload.oid,
          export_seal: chk.export_seal,
        });
      }
    }
    return res.status(403).json({
      ok: false,
      authorized: false,
      error: 'Lisensi kriptografi tidak valid atau belum lunas. Selesaikan pembayaran QRIS terlebih dahulu.',
    });
  }

  // 3. Sign a live /u invitation URL with server-side HMAC-SHA256 (blocks ?p=1 deletion hack!)
  if (op === 'sign-invite') {
    const dataB64 = String(body.d || '').trim();
    if (!dataB64 || dataB64.length > 6000) {
      return res.status(400).json({ ok: false, error: 'Payload undangan tidak valid.' });
    }
    const tokens = Array.isArray(body.tokens) ? body.tokens.slice(0, 50) : (body.token ? [body.token] : []);
    let authorized = false;
    for (const tok of tokens) {
      if (verifyLicenseToken(tok, 'SVC_WEB_INVITE').valid) {
        authorized = true;
        break;
      }
    }
    if (!authorized) {
      return res.status(403).json({ ok: false, error: 'Aktifkan Undangan Web atau KazePlay Pro Pass untuk menandatangani link live.' });
    }
    const sig = signInvitePayload(dataB64);
    if (!sig) return res.status(503).json({ ok: false, error: 'Signing key unavailable' });
    return res.status(200).json({ ok: true, sig });
  }

  return res.status(400).json({ ok: false, error: 'Unknown action' });
};
