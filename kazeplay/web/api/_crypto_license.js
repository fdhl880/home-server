// KazePlay — Cryptographic License & Anti-Forgery Engine
// Uses RFC 5869 HKDF-SHA256 domain-separated 256-bit keys + HMAC-SHA256 signatures
// + constant-time timingSafeEqual verification so client-side localStorage tampering
// or URL parameter stripping (?p=1 removal) is cryptographically impossible.
const crypto = require('crypto');

const TOKEN_PREFIX = 'KAZE1';

function getMasterSecret() {
  const candidates = [
    process.env.LICENSE_SIGNING_SECRET,
    process.env.QIOSPAY_PRIVATE_KEY,
    process.env.ADMIN_API_KEY,
    process.env.ENV_SYNC_PIN,
    process.env.TELEGRAM_BOT_TOKEN,
  ];
  for (const c of candidates) {
    const v = String(c || '').trim();
    if (v.length >= 16) return v;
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
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length === 0 || ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function issueLicenseToken({ orderId, sku, isProPass, expiresAtMs }) {
  const key = deriveKey('kaze-atelier/license-hmac-v1');
  if (!key) return '';
  const now = Date.now();
  const skuClean = String(sku || '').trim().toUpperCase();
  const scope = isProPass || skuClean === 'PACK_SULTAN_ALL_ACCESS' ? 'ALL' : skuClean;
  if (!scope) return '';
  const exp = Number(expiresAtMs) > 0
    ? Math.floor(Number(expiresAtMs))
    : now + (scope === 'ALL' ? 30 * 86400 * 1000 : 365 * 86400 * 1000);

  const payload = {
    v: 1,
    iss: 'kazeplay',
    oid: String(orderId || '').trim().toUpperCase(),
    sku: skuClean || (scope === 'ALL' ? 'PACK_SULTAN_ALL_ACCESS' : ''),
    scope,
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
    export_seal: computeExportSeal(payload.oid, reqSku || payload.sku),
  };
}

function signInvitePayload(encodedData) {
  const key = deriveKey('kaze-atelier/invite-hmac-v1');
  if (!key) return '';
  const clean = String(encodedData || '').trim();
  if (!clean || clean.length > 6000) return '';
  return b64urlEncode(crypto.createHmac('sha256', key).update(`INV1.${clean}`).digest());
}

function verifyInviteSignature(encodedData, sig) {
  const expected = signInvitePayload(encodedData);
  if (!expected || !sig) return false;
  return safeEqualStr(String(sig).trim(), expected);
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
  return `KA-${digest}`;
}

function hashSha256(str) {
  return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest('hex');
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
  computeExportSeal,
  hashSha256,
  safeEqualStr,
  checkRateLimit,
};
