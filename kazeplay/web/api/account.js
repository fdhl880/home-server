// Vercel Serverless Function: Opsi A Optional Account System (Hybrid · 100% Optional, Zero Forced Login!)
// - Works 24/7 even when Termux is offline via HKDF/HMAC-SHA256 signed HttpOnly session cookie + portable Sync Key (KPACCT1.*)
// - Automatically persists & syncs Email + scrypt password hash + Orders + Tokens + Brand Kit + Saved Links (/u, /m, /pass, /r/)
//   to Termux SQLite (`web_accounts`) whenever TERMUX_BACKEND_URL is reachable!
const crypto = require('crypto');
const { checkRateLimit, safeEqualStr } = require('./_crypto_license');

const COOKIE_NAME = 'kp_acct_v1';
const ACCT_PREFIX = 'KPACCT1';

function getSecret() {
  for (const c of [
    process.env.LICENSE_SIGNING_SECRET,
    process.env.ADMIN_API_KEY,
    process.env.ADMIN_QA_CODE,
    process.env.TELEGRAM_BOT_TOKEN,
    process.env.ENV_SYNC_PIN,
  ]) {
    const v = String(c || '').trim();
    if (v.length >= 12) return v;
  }
  return '';
}

function deriveAcctKey() {
  const s = getSecret();
  if (!s) return null;
  return Buffer.from(crypto.hkdfSync('sha256', Buffer.from(s, 'utf8'), Buffer.from('kazeplay-acct-salt-v1', 'utf8'), Buffer.from('kazeplay/optional-account-v1', 'utf8'), 32));
}

function b64uEnc(bufOrStr) {
  const b = Buffer.isBuffer(bufOrStr) ? bufOrStr : Buffer.from(String(bufOrStr), 'utf8');
  return b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function b64uDec(str) {
  const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  return Buffer.from(s + pad, 'base64');
}

function hashPassword(email, password) {
  const salt = crypto.createHash('sha256').update(`kp_pw_v1:${email.toLowerCase()}`).digest().slice(0, 16);
  return crypto.scryptSync(String(password), salt, 32).toString('hex');
}

function sanitizeProfile(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const email = String(src.email || '').trim().toLowerCase().slice(0, 120);
  const name = String(src.name || email.split('@')[0] || 'Kreator').trim().slice(0, 60);
  const handle = String(src.handle || name.toLowerCase().replace(/[^a-z0-9_.-]/g, '') || 'kaze').slice(0, 28);
  const orders = Array.isArray(src.orders) ? [...new Set(src.orders.map((x) => String(x || '').trim().toUpperCase()).filter((x) => /^(KP|AD|QA)[A-Z0-9_-]{5,26}$/.test(x)))].slice(0, 40) : [];
  const tokens = Array.isArray(src.tokens) ? [...new Set(src.tokens.map((x) => String(x || '').trim()).filter((x) => x.startsWith('KAZE1.') && x.length < 1800))].slice(0, 25) : [];
  const bkRaw = src.brand_kit && typeof src.brand_kit === 'object' ? src.brand_kit : {};
  const brand_kit = {
    brand: String(bkRaw.brand || '').trim().slice(0, 50),
    tagline: String(bkRaw.tagline || '').trim().slice(0, 90),
    wa: String(bkRaw.wa || '').trim().slice(0, 32),
    accent: /^#[0-9a-fA-F]{6}$/.test(String(bkRaw.accent || '')) ? bkRaw.accent : '#9A7640',
  };
  const links = Array.isArray(src.links)
    ? src.links
        .filter((l) => l && typeof l === 'object' && String(l.url || '').length > 0 && String(l.url || '').length < 36000)
        .slice(0, 20)
        .map((l) => ({
          kind: String(l.kind || 'LINK').slice(0, 16),
          label: String(l.label || 'Tautan Tersimpan').slice(0, 64),
          url: String(l.url || '').slice(0, 36000),
          at: Number(l.at || Date.now()),
        }))
    : [];
  return { email, name, handle, orders, tokens, brand_kit, links };
}

function signAccountToken(profile, expDays = 90) {
  const key = deriveAcctKey();
  if (!key) return '';
  const clean = sanitizeProfile(profile);
  // Keep cookie-safe compact snapshot (trim huge data-URL links out of cookie while preserving full list in response/SQLite)
  const compactLinks = clean.links.map((l) => ({ ...l, url: l.url.length > 260 ? l.url.slice(0, 260) : l.url })).slice(0, 8);
  const payload = {
    v: 1,
    em: clean.email,
    nm: clean.name,
    hd: clean.handle,
    od: clean.orders.slice(0, 12),
    bk: clean.brand_kit,
    lk: compactLinks,
    iat: Date.now(),
    exp: Date.now() + expDays * 86400 * 1000,
  };
  const body = b64uEnc(JSON.stringify(payload));
  const sig = b64uEnc(crypto.createHmac('sha256', key).update(`${ACCT_PREFIX}.${body}`).digest());
  return `${ACCT_PREFIX}.${body}.${sig}`;
}

function verifyAccountToken(tok) {
  const key = deriveAcctKey();
  if (!key) return null;
  const parts = String(tok || '').trim().split('.');
  if (parts.length !== 3 || parts[0] !== ACCT_PREFIX) return null;
  const expected = b64uEnc(crypto.createHmac('sha256', key).update(`${parts[0]}.${parts[1]}`).digest());
  if (!safeEqualStr(parts[2], expected)) return null;
  try {
    const p = JSON.parse(b64uDec(parts[1]).toString('utf8'));
    if (!p || !p.em || (p.exp && Date.now() > Number(p.exp))) return null;
    return {
      email: p.em,
      name: p.nm || p.em.split('@')[0],
      handle: p.hd || 'kaze',
      orders: Array.isArray(p.od) ? p.od : [],
      tokens: [],
      brand_kit: p.bk || {},
      links: Array.isArray(p.lk) ? p.lk : [],
      exp: p.exp,
    };
  } catch (_) {
    return null;
  }
}

function parseCookies(req) {
  const out = {};
  const raw = String(req.headers.cookie || '');
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  });
  return out;
}

function setSessionCookie(res, token) {
  const maxAge = 90 * 86400;
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${maxAge}`);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0`);
}

async function callTermuxAccount(path, payload) {
  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  const adminKey = (process.env.ADMIN_API_KEY || '').trim();
  if (!backend || !adminKey) return { ok: false, offline: true };
  try {
    const r = await fetch(`${backend}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': adminKey },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000),
    });
    const d = await r.json().catch(() => ({}));
    // If Termux node hasn't pulled /api/accounts/* yet (404/405) or tunnel is waking (502/503/504),
    // treat as offline so Vercel Cloud Cryptographic Account works 24/7 with zero errors!
    if (r.status === 404 || r.status === 405 || r.status >= 500) {
      return { ok: false, offline: true, httpStatus: r.status };
    }
    return { ...d, httpStatus: r.status, offline: false };
  } catch (_) {
    return { ok: false, offline: true };
  }
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!checkRateLimit(`acct:${ip}`, 40, 60 * 1000)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan akun. Tunggu 1 menit.' });
  }

  // GET /api/account — inspect current optional account session
  if (req.method === 'GET') {
    const cookies = parseCookies(req);
    const sess = verifyAccountToken(cookies[COOKIE_NAME]);
    if (!sess) return res.status(200).json({ ok: true, signed_in: false, account: null });
    // Pull fresher snapshot from Termux SQLite if awake
    const remote = await callTermuxAccount('/api/accounts/get', { email: sess.email });
    const merged = (remote && remote.ok && remote.account) ? sanitizeProfile({ ...sess, ...remote.account }) : sanitizeProfile(sess);
    return res.status(200).json({
      ok: true,
      signed_in: true,
      cloud_synced: Boolean(remote && remote.ok),
      account: merged,
      sync_key: signAccountToken(merged),
    });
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
  const op = String(body.action || '').toLowerCase();

  if (op === 'logout') {
    clearSessionCookie(res);
    return res.status(200).json({ ok: true, signed_in: false });
  }

  // Import portable KPACCT1.* Sync Key across HP <-> Laptop (works 24/7 even offline!)
  if (op === 'import-key') {
    const sess = verifyAccountToken(body.sync_key);
    if (!sess) return res.status(403).json({ ok: false, error: 'Kunci Sinkronisasi Akun (KPACCT1...) tidak valid atau sudah kedaluwarsa.' });
    const clean = sanitizeProfile(sess);
    const tok = signAccountToken(clean);
    setSessionCookie(res, tok);
    return res.status(200).json({ ok: true, signed_in: true, account: clean, sync_key: tok, message: `Akun ${clean.email} berhasil dipulihkan di perangkat ini.` });
  }

  // Register or Sign In with Email + Password/PIN (>= 6 chars)
  if (op === 'register' || op === 'login') {
    if (!checkRateLimit(`acct_auth:${ip}`, 12, 15 * 60 * 1000)) {
      return res.status(429).json({ ok: false, error: 'Terlalu banyak percobaan masuk. Tunggu 15 menit.' });
    }
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '').trim();
    const name = String(body.name || email.split('@')[0] || 'Kreator').trim().slice(0, 60);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'Masukkan alamat email yang valid (contoh: nama@gmail.com).' });
    }
    if (password.length < 6 || password.length > 64) {
      return res.status(400).json({ ok: false, error: 'Password / PIN minimal 6 karakter.' });
    }
    const pwHash = hashPassword(email, password);
    const incomingLocal = sanitizeProfile({ email, name, ...(body.local_data || {}) });

    const remote = await callTermuxAccount(op === 'register' ? '/api/accounts/register' : '/api/accounts/login', {
      email,
      name,
      password_hash: pwHash,
      local_data: incomingLocal,
    });

    if (remote && !remote.offline && !remote.ok) {
      return res.status(remote.httpStatus || 401).json({ ok: false, error: remote.error || 'Email atau password tidak sesuai.' });
    }

    const finalAcct = (remote && remote.ok && remote.account)
      ? sanitizeProfile({ ...incomingLocal, ...remote.account })
      : incomingLocal;
    const tok = signAccountToken(finalAcct);
    if (!tok) return res.status(503).json({ ok: false, error: 'Server signing key belum siap.' });
    setSessionCookie(res, tok);

    return res.status(200).json({
      ok: true,
      signed_in: true,
      cloud_synced: Boolean(remote && remote.ok),
      account: finalAcct,
      sync_key: tok,
      message: remote && remote.ok
        ? (op === 'register' ? 'Akun berhasil dibuat & tersinkron ke Cloud KAZEPLAY.' : 'Berhasil masuk! Data & lisensi kamu tersinkron.')
        : 'Berhasil masuk (Mode Cloud Key)! Simpan Kunci Sinkronisasi untuk buka cepat di HP/Laptop lain.',
    });
  }

  // Sync Brand Kit, Orders, License Tokens & Saved Links (/u, /m, /pass, /r/)
  if (op === 'sync') {
    const cookies = parseCookies(req);
    const sess = verifyAccountToken(cookies[COOKIE_NAME]);
    if (!sess) return res.status(401).json({ ok: false, error: 'Silakan masuk ke Akun terlebih dahulu.' });
    const merged = sanitizeProfile({
      email: sess.email,
      name: body.name || sess.name,
      handle: body.handle || sess.handle,
      orders: [...(sess.orders || []), ...(Array.isArray(body.orders) ? body.orders : [])],
      tokens: Array.isArray(body.tokens) ? body.tokens : [],
      brand_kit: body.brand_kit || sess.brand_kit,
      links: Array.isArray(body.links) ? body.links : sess.links,
    });
    const remote = await callTermuxAccount('/api/accounts/sync', { email: merged.email, account: merged });
    const finalAcct = (remote && remote.ok && remote.account) ? sanitizeProfile(remote.account) : merged;
    const tok = signAccountToken(finalAcct);
    setSessionCookie(res, tok);
    return res.status(200).json({
      ok: true,
      signed_in: true,
      cloud_synced: Boolean(remote && remote.ok),
      account: finalAcct,
      sync_key: tok,
    });
  }

  return res.status(400).json({ ok: false, error: 'Aksi akun tidak dikenal.' });
};
