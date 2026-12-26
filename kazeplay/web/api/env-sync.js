// Vercel Serverless Function: Zero-Nano Encrypted .env Auto-Sync for Termux HP Server.
// Zero secrets are ever committed to GitHub — Termux authenticates once with ENV_SYNC_PIN
// over HTTPS and receives the ready-to-run .env straight from Vercel's Encrypted Env Vault!
const crypto = require('crypto');
const { checkRateLimit, hashSha256 } = require('./_crypto_license');

const SYNC_KEYS = [
  'BRAND_NAME',
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_ADMIN_CHAT_ID',
  'TELEGRAM_CHANNEL_ID',
  'PAYMENT_PROVIDER',
  'STATIC_QRIS_PAYLOAD',
  'BANK_SETTLEMENT_NAME',
  'BANK_SETTLEMENT_ACCOUNT',
  'BANK_SETTLEMENT_HOLDER',
  'ADMIN_API_KEY',
  'MUTATION_WEBHOOK_SECRET',
  'TRIPAY_API_KEY',
  'TRIPAY_PRIVATE_KEY',
  'TRIPAY_MERCHANT_CODE',
  'MAYAR_API_KEY',
  'MAYAR_WEBHOOK_SECRET',
  'SAWERIA_USERNAME',
  'SAWERIA_STREAM_KEY',
  'QIOSPAY_MERCHANT_CODE',
  'QIOSPAY_API_KEY',
  'QIOSPAY_PRIVATE_KEY',
  'MAKE_SOCIAL_WEBHOOK_URL',
  'BUFFER_API_KEY',
  'BUFFER_ORG_ID',
  'BUFFER_TIKTOK_CHANNEL_ID',
  'BUFFER_INSTAGRAM_CHANNEL_ID',
  'BUFFER_X_CHANNEL_ID',
  'ZERNIO_API_KEY',
  'DISCORD_WEBHOOK_URLS',
  'BLUESKY_HANDLE',
  'BLUESKY_APP_PASSWORD',
  'IG_USER_ID',
  'IG_ACCESS_TOKEN',
  'THREADS_USER_ID',
  'THREADS_ACCESS_TOKEN',
  'FB_PAGE_ID',
  'FB_ACCESS_TOKEN',
  'PINTEREST_ACCESS_TOKEN',
  'PINTEREST_BOARD_ID',
  'X_API_KEY',
  'X_API_SECRET',
  'X_ACCESS_TOKEN',
  'X_ACCESS_TOKEN_SECRET',
  'X_CLIENT_ID',
  'X_CLIENT_SECRET',
  'X_BEARER_USER_TOKEN',
  'X_REFRESH_TOKEN',
  'LINKEDIN_ACCESS_TOKEN',
  'LINKEDIN_AUTHOR_URN',
  'WHATSAPP_WEBHOOK_URL',
  'WHATSAPP_WEBHOOK_TOKEN',
  'WHATSAPP_CHANNEL_TARGET',
];

function safeEqual(a, b) {
  if (!a || !b) return false;
  // Constant-time SHA-256 digest comparison eliminates secret length timing side-channels
  const ha = Buffer.from(hashSha256(a), 'hex');
  const hb = Buffer.from(hashSha256(b), 'hex');
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!checkRateLimit(`envsync:${ip}`, 10, 15 * 60 * 1000)) {
    return res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
  }

  const expectedPin = (process.env.ENV_SYNC_PIN || '').trim();
  if (!expectedPin) {
    return res.status(503).json({ ok: false, error: 'ENV_SYNC_PIN not configured on Vercel' });
  }

  const providedPin = String(req.headers['x-sync-pin'] || (req.body && req.body.pin) || '').trim();
  if (!safeEqual(providedPin, expectedPin)) {
    return res.status(403).json({ ok: false, error: 'Invalid sync PIN' });
  }

  const lines = [
    '# Auto-synced securely from KAZEPLAY Vercel Encrypted Vault',
    'PORT=8090',
    'PUBLIC_BASE_URL=https://kazeplay.vercel.app',
    'ENABLE_NOTIF_LISTENER=true',
    'AUTO_POST_ENABLED=true',
    'RADAR_INTERVAL_MINUTES=180',
    'SOCIAL_PROMO_INTERVAL_HOURS=12',
    'RECONCILE_INTERVAL_MINUTES=5',
    'BACKUP_INTERVAL_HOURS=24',
  ];

  for (const k of SYNC_KEYS) {
    const val = (process.env[k] || '').trim();
    if (val) {
      lines.push(`${k}=${val}`);
    }
  }

  return res.status(200).json({
    ok: true,
    env_text: lines.join('\n') + '\n',
    keys_synced: lines.length - 1,
  });
};
