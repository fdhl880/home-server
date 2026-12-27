// Vercel Serverless Function: Real-Time Server & Backend Health Probe
// Safely checks Termux backend tunnel connectivity & core cloud capabilities WITHOUT leaking secrets or backend URLs!
const { checkRateLimit } = require('./_crypto_license');

function getClientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || String(req.socket && req.socket.remoteAddress) || 'unknown';
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  const ip = getClientIp(req);
  if (!checkRateLimit(`health:${ip}`, 120, 60 * 1000)) {
    return res.status(429).json({ ok: false, status: 'rate_limited', error: 'Terlalu banyak permintaan cek status.' });
  }

  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  const telegramReady = Boolean((process.env.TELEGRAM_BOT_TOKEN || '').trim() && (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim());
  const cryptoReady = Boolean((process.env.LICENSE_SECRET || process.env.TELEGRAM_BOT_TOKEN || '').trim());

  let backendConnected = false;
  let backendLatencyMs = null;
  let backendReason = '';

  if (!backend) {
    backendReason = 'Server broadcast utama sedang dalam mode Cloud Direct (standby).';
  } else {
    const t0 = Date.now();
    try {
      const r = await fetch(`${backend}/api/bootstrap`, {
        method: 'GET',
        signal: AbortSignal.timeout(4500),
      });
      backendLatencyMs = Date.now() - t0;
      if (r.ok) {
        backendConnected = true;
      } else {
        backendReason = `Server broadcast merespons HTTP ${r.status} (sedang restart / gangguan tunnel sementara).`;
      }
    } catch (err) {
      backendLatencyMs = Date.now() - t0;
      const isTimeout = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
      backendReason = isTimeout
        ? 'Koneksi ke server utama timeout (>4.5 detik) — kemungkinan server sedang sibuk atau restart.'
        : 'Server broadcast utama sedang offline atau tunnel terputus sementara.';
    }
  }

  const overallStatus = backendConnected
    ? 'online'
    : (cryptoReady && telegramReady ? 'degraded' : 'limited');

  const headline = overallStatus === 'online'
    ? 'Seluruh sistem KAZEPLAY (Web Studio, Kriptografi & Server Broadcast 8 Kanal) beroperasi normal.'
    : (overallStatus === 'degraded'
      ? 'Gangguan koneksi sementara ke Server Broadcast Utama — Studio Editor, 42+ Katalog, 9 Otomatisasi Pro & Checkout E-Wallet tetap aktif normal di Cloud; pengiriman otomatis 8 kanal sedang menunggu pemulihan server.'
      : 'Sebagian layanan server sedang dalam pemeliharaan sementara. Hubungi kazeplayid@gmail.com bila butuh bantuan cepat.');

  return res.status(200).json({
    ok: true,
    status: overallStatus,
    cloud_web: 'online',
    backend_configured: Boolean(backend),
    backend_connected: backendConnected,
    backend_latency_ms: backendLatencyMs,
    backend_reason: backendConnected ? '' : backendReason,
    telegram_acc_ready: telegramReady,
    crypto_license_ready: cryptoReady,
    capabilities: {
      studio_editor: true,
      catalog_42: true,
      pro_tools_9: true,
      checkout_and_telegram_acc: telegramReady && cryptoReady,
      auto_broadcast_8ch: backendConnected,
    },
    message: headline,
    contact: 'kazeplayid@gmail.com',
    checked_at: new Date().toISOString(),
  });
};
