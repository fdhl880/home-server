// KazePlay — Cryptographic License, Invitation/Menu Signing & Anti-Forgery Engine
// Uses RFC 5869 HKDF-SHA256 domain-separated 256-bit keys + HMAC-SHA256 signatures
// + constant-time timingSafeEqual verification + per-IP sliding window rate limiter.
const crypto = require('crypto');

const TOKEN_PREFIX = 'KAZE1';

function getMasterSecret() {
  const candidates = [
    process.env.LICENSE_SIGNING_SECRET,
    process.env.ADMIN_QA_CODE,
    process.env.ADMIN_API_KEY,
    process.env.ENV_SYNC_PIN,
    process.env.QIOSPAY_PRIVATE_KEY,
    process.env.TELEGRAM_BOT_TOKEN,
  ];
  for (const c of candidates) {
    const v = String(c || '').trim();
    if (v.length >= 12) return v;
  }
  return '';
}

function deriveKey(domainInfo) {
  const master = getMasterSecret();
  if (!master) return null;
  const ikm = Buffer.from(master, 'utf8');
  const salt = Buffer.from('kaze-atelier-crypto-salt-v1-2027', 'utf8');
  const info = Buffer.from(domainInfo, 'utf8');
  return Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, 32));
}

function b64urlEncode(bufOrStr) {
  const b = Buffer.isBuffer(bufOrStr) ? bufOrStr : Buffer.from(String(bufOrStr), 'utf8');
  return b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlDecode(str) {
  const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  return Buffer.from(s + pad, 'base64');
}

function safeEqualStr(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (!sa || !sb) return false;
  // Constant-time SHA-256 digest comparison eliminates string-length timing side-channels
  const ha = crypto.createHash('sha256').update(sa, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(sb, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

function issueLicenseToken({ orderId, sku, isProPass, isWhiteLabel, isQa, expiresAtMs }) {
  const key = deriveKey('kaze-atelier/license-hmac-v1');
  if (!key) return '';
  const now = Date.now();
  const skuClean = String(sku || '').trim().toUpperCase();
  const wl = Boolean(isWhiteLabel || skuClean === 'PACK_AGENCY_WHITELABEL' || isQa);
  const scope = isProPass || wl || skuClean === 'PACK_SULTAN_ALL_ACCESS' ? 'ALL' : skuClean;
  if (!scope) return '';
  const exp = Number(expiresAtMs) > 0
    ? Math.floor(Number(expiresAtMs))
    : now + (isQa ? 6 * 3600 * 1000 : scope === 'ALL' ? 30 * 86400 * 1000 : 365 * 86400 * 1000);

  const payload = {
    v: 1,
    iss: 'kazeplay',
    oid: String(orderId || '').trim().toUpperCase(),
    sku: skuClean || (scope === 'ALL' ? (wl ? 'PACK_AGENCY_WHITELABEL' : 'PACK_SULTAN_ALL_ACCESS') : ''),
    scope,
    wl: wl ? 1 : 0,
    qa: isQa ? 1 : 0,
    iat: now,
    exp,
    jti: crypto.randomBytes(10).toString('hex'),
  };
  const body = b64urlEncode(JSON.stringify(payload));
  const sig = b64urlEncode(crypto.createHmac('sha256', key).update(`${TOKEN_PREFIX}.${body}`).digest());
  return `${TOKEN_PREFIX}.${body}.${sig}`;
}

function verifyLicenseToken(token, requiredSku) {
  const key = deriveKey('kaze-atelier/license-hmac-v1');
  if (!key) return { valid: false, reason: 'server_key_unavailable' };
  const raw = String(token || '').trim();
  if (raw.length < 24 || raw.length > 2048) {
    return { valid: false, reason: 'invalid_length' };
  }
  const parts = raw.split('.');
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    return { valid: false, reason: 'malformed_token' };
  }
  const [prefix, body, sig] = parts;
  const expectedSig = b64urlEncode(crypto.createHmac('sha256', key).update(`${prefix}.${body}`).digest());
  if (!safeEqualStr(sig, expectedSig)) {
    return { valid: false, reason: 'invalid_signature' };
  }
  let payload = null;
  try {
    payload = JSON.parse(b64urlDecode(body).toString('utf8'));
  } catch (_) {
    return { valid: false, reason: 'corrupt_payload' };
  }
  if (!payload || (payload.iss !== 'kazeplay' && payload.iss !== 'kaze-atelier') || !payload.exp) {
    return { valid: false, reason: 'invalid_claims' };
  }
  if (payload.iat && Number(payload.iat) > Date.now() + 60 * 1000) {
    return { valid: false, reason: 'future_iat' };
  }
  if (Date.now() > Number(payload.exp)) {
    return { valid: false, reason: 'expired', expired: true, payload };
  }
  const reqSku = String(requiredSku || '').trim().toUpperCase();
  if (reqSku && payload.scope !== 'ALL' && payload.scope !== reqSku) {
    return { valid: false, reason: 'scope_mismatch', payload };
  }
  return {
    valid: true,
    payload,
    whitelabel: Boolean(payload.wl || payload.sku === 'PACK_AGENCY_WHITELABEL'),
    is_qa: Boolean(payload.qa),
    export_seal: computeExportSeal(payload.oid, reqSku || payload.sku),
  };
}

function signInvitePayload(encodedData) {
  const key = deriveKey('kaze-atelier/invite-hmac-v1');
  if (!key) return '';
  const clean = String(encodedData || '').trim();
  if (!clean || clean.length > 32000) return '';
  return b64urlEncode(crypto.createHmac('sha256', key).update(`INV1.${clean}`).digest());
}

function verifyInviteSignature(encodedData, sig) {
  const expected = signInvitePayload(encodedData);
  if (!expected || !sig) return false;
  return safeEqualStr(String(sig).trim(), expected);
}

function signMenuPayload(encodedData) {
  const key = deriveKey('kazeplay/menu-hmac-v1');
  if (!key) return '';
  const clean = String(encodedData || '').trim();
  if (!clean || clean.length > 32000) return '';
  return b64urlEncode(crypto.createHmac('sha256', key).update(`MENU1.${clean}`).digest());
}

function verifyMenuSignature(encodedData, sig) {
  const expected = signMenuPayload(encodedData);
  if (!expected || !sig) return false;
  return safeEqualStr(String(sig).trim(), expected);
}

function signEventScannerPayload(encodedData) {
  const key = deriveKey('kazeplay/event-scanner-hmac-v1');
  if (!key) return '';
  const clean = String(encodedData || '').trim();
  if (!clean || clean.length > 16000) return '';
  return b64urlEncode(crypto.createHmac('sha256', key).update(`EVSCAN1.${clean}`).digest());
}

function verifyEventScannerSignature(encodedData, sig) {
  const expected = signEventScannerPayload(encodedData);
  if (!expected || !sig) return false;
  return safeEqualStr(String(sig).trim(), expected);
}

function deriveEventPassKey(orderId, eventId) {
  const key = deriveKey('kazeplay/event-pass-key-v1');
  if (!key) return '';
  return crypto
    .createHmac('sha256', key)
    .update(`${String(orderId || '').trim().toUpperCase()}|${String(eventId || '').trim().toUpperCase()}`)
    .digest('hex')
    .slice(0, 20)
    .toUpperCase();
}

function computeExportSeal(orderId, sku) {
  const key = deriveKey('kaze-atelier/export-seal-v1');
  if (!key) return '';
  const digest = crypto
    .createHmac('sha256', key)
    .update(`${String(orderId || 'FREE')}|${String(sku || '')}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  return `KP-${digest}`;
}

function signOrderInvoice({ orderId, sku, amountIdr, campaignId }) {
  const key = deriveKey('kazeplay/order-invoice-hmac-v1');
  if (!key) return '';
  const msg = [
    'ORD1',
    String(orderId || '').trim().toUpperCase(),
    String(sku || '').trim().toUpperCase(),
    String(Math.round(Number(amountIdr || 0))),
    String(campaignId || '').trim().toUpperCase(),
  ].join('|');
  return b64urlEncode(crypto.createHmac('sha256', key).update(msg).digest());
}

function verifyOrderInvoice({ orderId, sku, amountIdr, campaignId, sig }) {
  const expected = signOrderInvoice({ orderId, sku, amountIdr, campaignId });
  if (!expected || !sig) return false;
  return safeEqualStr(String(sig).trim(), expected);
}

// 24/7 Serverless Cloud ACC token (bound strictly to one order + 72h expiry, immune to Termux/J5 Pro downtime)
function signCloudAccToken({ orderId, sku, amountIdr, buyerName, buyerEmail, ttlMs }) {
  const key = deriveKey('kaze-atelier/cloud-acc-v1');
  if (!key) return '';
  const payload = {
    v: 1,
    oid: String(orderId || '').trim().toUpperCase().slice(0, 32),
    sku: String(sku || 'PACK_SULTAN_ALL_ACCESS').trim().toUpperCase().slice(0, 48),
    amt: Math.max(0, Math.round(Number(amountIdr || 0))),
    bn: String(buyerName || 'Pelanggan').trim().slice(0, 60),
    be: String(buyerEmail || '').trim().slice(0, 96),
    exp: Date.now() + Math.max(300000, Number(ttlMs || 72 * 3600 * 1000)),
  };
  const body = b64urlEncode(JSON.stringify(payload));
  const sig = b64urlEncode(crypto.createHmac('sha256', key).update(`CACC1.${body}`).digest());
  return `${body}.${sig}`;
}

function verifyCloudAccToken(token) {
  const key = deriveKey('kaze-atelier/cloud-acc-v1');
  if (!key) return { valid: false, reason: 'server_key_unavailable' };
  const raw = String(token || '').trim();
  const parts = raw.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1] || raw.length > 2048) {
    return { valid: false, reason: 'malformed_token' };
  }
  const [body, sig] = parts;
  const expected = b64urlEncode(crypto.createHmac('sha256', key).update(`CACC1.${body}`).digest());
  if (!safeEqualStr(sig, expected)) return { valid: false, reason: 'invalid_signature' };
  let payload = null;
  try {
    payload = JSON.parse(b64urlDecode(body).toString('utf8'));
  } catch (_) {
    return { valid: false, reason: 'corrupt_payload' };
  }
  if (!payload || !payload.oid || !payload.sku || !payload.exp) return { valid: false, reason: 'invalid_claims' };
  if (Date.now() > Number(payload.exp)) return { valid: false, reason: 'expired', expired: true, payload };
  return { valid: true, payload };
}

function computeAdminQaCode() {
  const explicit = String(process.env.ADMIN_QA_CODE || '').trim();
  if (explicit.length >= 8) return explicit;
  const key = deriveKey('kazeplay/admin-qa-code-v1');
  if (!key) return '';
  return 'KP-ADMIN-' + crypto.createHmac('sha256', key).update('kazeplay-qa-2027').digest('hex').slice(0, 10).toUpperCase();
}

function verifyAdminQaCode(candidate) {
  const clean = String(candidate || '').trim();
  if (clean.length < 8) return false;
  // Strict privilege separation: ENV_SYNC_PIN is strictly excluded from Admin QA!
  const allowed = [
    computeAdminQaCode(),
    String(process.env.ADMIN_API_KEY || '').trim(),
  ].filter((x) => x && x.length >= 8);
  for (const a of allowed) {
    if (safeEqualStr(clean, a)) return true;
  }
  return false;
}

function hashSha256(strOrBuf) {
  return crypto.createHash('sha256').update(strOrBuf || '').digest('hex');
}

// Lightweight per-instance sliding window rate limiter
const RATE_BUCKETS = new Map();
function checkRateLimit(bucketKey, maxHits, windowMs) {
  const now = Date.now();
  let arr = RATE_BUCKETS.get(bucketKey) || [];
  arr = arr.filter((t) => now - t < windowMs);
  if (arr.length >= maxHits) {
    RATE_BUCKETS.set(bucketKey, arr);
    return false;
  }
  arr.push(now);
  RATE_BUCKETS.set(bucketKey, arr);
  if (RATE_BUCKETS.size > 2000) {
    for (const [k, v] of RATE_BUCKETS.entries()) {
      if (!v.length || now - v[v.length - 1] > windowMs) RATE_BUCKETS.delete(k);
    }
  }
  return true;
}

module.exports = {
  issueLicenseToken,
  verifyLicenseToken,
  signInvitePayload,
  verifyInviteSignature,
  signMenuPayload,
  verifyMenuSignature,
  signEventScannerPayload,
  verifyEventScannerSignature,
  deriveEventPassKey,
  signOrderInvoice,
  verifyOrderInvoice,
  signCloudAccToken,
  verifyCloudAccToken,
  computeExportSeal,
  computeAdminQaCode,
  verifyAdminQaCode,
  hashSha256,
  safeEqualStr,
  checkRateLimit,
};
