// Vercel Serverless Function: Cryptographic License, Invite/Menu Signing & Admin QA Verification
const {
  issueLicenseToken,
  verifyLicenseToken,
  signInvitePayload,
  verifyInviteSignature,
  signMenuPayload,
  verifyMenuSignature,
  signEventScannerPayload,
  verifyEventScannerSignature,
  deriveEventPassKey,
  computeExportSeal,
  verifyAdminQaCode,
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

  // GET /api/license?action=verify-invite|verify-menu&d=...&sig=...
  if (req.method === 'GET') {
    const d = String((req.query && req.query.d) || '').trim();
    const sig = String((req.query && req.query.sig) || '').trim();
    if (action === 'verify-invite') {
      return res.status(200).json({ ok: true, authentic: verifyInviteSignature(d, sig) });
    }
    if (action === 'verify-menu') {
      return res.status(200).json({ ok: true, authentic: verifyMenuSignature(d, sig) });
    }
    if (action === 'verify-scanner') {
      return res.status(200).json({ ok: true, authentic: verifyEventScannerSignature(d, sig) });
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

  // 0. Server-Verified Admin QA Test Mode (strictly rate-limited 8/15min + timingSafeEqual)
  if (op === 'admin-qa') {
    if (!checkRateLimit(`qa_fail:${ip}`, 8, 15 * 60 * 1000)) {
      return res.status(429).json({ ok: false, error: 'Terlalu banyak percobaan kode admin. Tunggu 15 menit.' });
    }
    const code = String(body.code || '').trim();
    if (!verifyAdminQaCode(code)) {
      return res.status(403).json({ ok: false, error: 'Kode Admin QA tidak valid.' });
    }
    const qaOrderId = `QA${new Date().toISOString().slice(2, 10).replace(/-/g, '')}ADMIN`;
    const token = issueLicenseToken({
      orderId: qaOrderId,
      sku: 'PACK_AGENCY_WHITELABEL',
      isProPass: true,
      isWhiteLabel: true,
      isQa: true,
    });
    return res.status(200).json({
      ok: true,
      qa_mode: true,
      whitelabel: true,
      order_id: qaOrderId,
      license_token: token,
      export_seal: computeExportSeal(qaOrderId, 'PACK_AGENCY_WHITELABEL'),
      expires_in_hours: 6,
      message: 'Admin QA Mode aktif 6 jam — seluruh 42+ karya seni, 9 Otomatisasi Pro, White-Label & Simulasi Struk 3D terbuka untuk pengujian!',
    });
  }

  // 1. Verify stored tokens on page load
  if (op === 'verify') {
    const rawTokens = Array.isArray(body.tokens) ? body.tokens.slice(0, 50) : [];
    const validTokens = [];
    const unlockedSkus = ['PACK_FREE_STARTER'];
    let proPass = null;
    let whitelabel = false;
    let isQa = false;
    for (const tok of rawTokens) {
      const chk = verifyLicenseToken(tok);
      if (chk.valid && chk.payload) {
        validTokens.push(tok);
        if (chk.whitelabel) whitelabel = true;
        if (chk.is_qa) isQa = true;
        if (chk.payload.scope === 'ALL') {
          unlockedSkus.push('PACK_SULTAN_ALL_ACCESS');
          if (chk.whitelabel) unlockedSkus.push('PACK_AGENCY_WHITELABEL');
          const daysLeft = Math.max(1, Math.ceil((chk.payload.exp - Date.now()) / 86400000));
          if (!proPass || chk.payload.exp > proPass.expires_at_ms) {
            proPass = {
              order_id: chk.payload.oid,
              expires_at_ms: chk.payload.exp,
              expires_at: new Date(chk.payload.exp).toISOString(),
              days_remaining: daysLeft,
              whitelabel: chk.whitelabel,
              qa: chk.is_qa,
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
      whitelabel,
      qa_mode: isQa,
    });
  }

  // 2. Cryptographically authorize HD / Canva / Website / Pro Tool export
  if (op === 'authorize-export') {
    const sku = String(body.sku || '').trim().toUpperCase();
    if (!sku) return res.status(400).json({ ok: false, error: 'SKU wajib diisi.' });
    if (sku === 'PACK_FREE_STARTER') {
      return res.status(200).json({
        ok: true,
        authorized: true,
        sku,
        whitelabel: false,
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
          whitelabel: chk.whitelabel,
          export_seal: chk.export_seal,
        });
      }
    }
    return res.status(403).json({
      ok: false,
      authorized: false,
      error: 'Lisensi kriptografi tidak valid atau belum disetujui. Selesaikan transfer & tunggu verifikasi ACC terlebih dahulu.',
    });
  }

  // 3. Sign live /u invitation URL with server HMAC-SHA256
  if (op === 'sign-invite') {
    const dataB64 = String(body.d || '').trim();
    if (!dataB64 || dataB64.length > 32000) {
      return res.status(400).json({ ok: false, error: 'Payload undangan terlalu besar (maksimal 32KB termasuk foto terkompresi).' });
    }
    const tokens = Array.isArray(body.tokens) ? body.tokens.slice(0, 50) : (body.token ? [body.token] : []);
    let authorized = false;
    let wl = false;
    for (const tok of tokens) {
      const chk = verifyLicenseToken(tok, 'SVC_WEB_INVITE');
      if (chk.valid) {
        authorized = true;
        if (chk.whitelabel) wl = true;
        break;
      }
    }
    if (!authorized) {
      return res.status(403).json({ ok: false, error: 'Aktifkan Undangan Web atau KazePlay Pro Pass untuk menandatangani link live.' });
    }
    try {
      const pl0 = JSON.parse(Buffer.from(dataB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
      if (pl0 && pl0.w === 1 && !wl) return res.status(403).json({ ok: false, error: 'White-Label membutuhkan KazePlay Agency White-Label Pass.' });
    } catch (_) {
      return res.status(400).json({ ok: false, error: 'Payload undangan tidak valid.' });
    }
    const sig = signInvitePayload(dataB64);
    if (!sig) return res.status(503).json({ ok: false, error: 'Signing key unavailable' });
    return res.status(200).json({ ok: true, sig, whitelabel: wl });
  }

  // 4. Sign live /m QR Menu URL with server HMAC-SHA256
  if (op === 'sign-menu') {
    const dataB64 = String(body.d || '').trim();
    if (!dataB64 || dataB64.length > 32000) {
      return res.status(400).json({ ok: false, error: 'Payload QR Menu terlalu besar (maksimal 32KB termasuk foto terkompresi).' });
    }
    const tokens = Array.isArray(body.tokens) ? body.tokens.slice(0, 50) : (body.token ? [body.token] : []);
    let authorized = false;
    let wl = false;
    for (const tok of tokens) {
      const chk = verifyLicenseToken(tok, 'SVC_QR_MENU');
      if (chk.valid) {
        authorized = true;
        if (chk.whitelabel) wl = true;
        break;
      }
    }
    if (!authorized) {
      return res.status(403).json({ ok: false, error: 'Aktifkan QR Menu Digital atau KazePlay Pro Pass untuk menerbitkan link live /m.' });
    }
    // Only genuine White-Label licenses may sign a payload that hides KazePlay branding (w:1).
    try {
      const pl = JSON.parse(Buffer.from(dataB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
      if (pl && pl.w === 1 && !wl) return res.status(403).json({ ok: false, error: 'White-Label membutuhkan KazePlay Agency White-Label Pass.' });
    } catch (_) {
      return res.status(400).json({ ok: false, error: 'Payload QR Menu tidak valid.' });
    }
    const sig = signMenuPayload(dataB64);
    if (!sig) return res.status(503).json({ ok: false, error: 'Signing key unavailable' });
    return res.status(200).json({ ok: true, sig, whitelabel: wl });
  }

  // 5. Issue buyer-only Event Pass QR Scanner Portal Link & cryptographic Event Key (Pro #7)
  if (op === 'sign-event-pass') {
    const tokens = Array.isArray(body.tokens) ? body.tokens.slice(0, 50) : (body.token ? [body.token] : []);
    let authorized = false;
    let oid = '';
    let wl = false;
    for (const tok of tokens) {
      const chk = verifyLicenseToken(tok, 'SVC_EVENT_PASS_KIT');
      if (chk.valid) {
        authorized = true;
        oid = chk.payload.oid || 'KP-PASS';
        if (chk.whitelabel) wl = true;
        break;
      }
    }
    if (!authorized) {
      return res.status(403).json({ ok: false, error: 'Aktifkan paket ID Card & Tiket QR atau Pro Pass untuk menerbitkan Link Scanner Panitia.' });
    }
    const evName = String(body.ev || 'Acara Resmi 2027').trim().slice(0, 80);
    const dateLoc = String(body.date_loc || '').trim().slice(0, 80);
    const totalCount = Math.max(1, Math.min(500, Number(body.total || 1)));
    const evId = 'EV' + require('crypto').randomBytes(4).toString('hex').toUpperCase();
    const passKey = deriveEventPassKey(oid, evId);
    const roster = Array.isArray(body.roster)
      ? body.roster.slice(0, 300).map((x) => ({
          c: String(x.c || '').slice(0, 24),
          n: String(x.n || '').slice(0, 90),
          d: String(x.d || '').slice(0, 32),
        }))
      : [];
    const payloadObj = {
      id: evId,
      e: evName,
      l: dateLoc,
      t: totalCount,
      k: passKey,
      w: wl ? 1 : 0,
      r: roster.length <= 120 ? roster : [],
    };
    const d = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const sig = signEventScannerPayload(d);
    if (!sig) return res.status(503).json({ ok: false, error: 'Signing key unavailable' });
    return res.status(200).json({ ok: true, ev_id: evId, pass_key: passKey, d, sig, whitelabel: wl });
  }

  return res.status(400).json({ ok: false, error: 'Unknown action' });
};
