// Vercel Serverless Function: Real-Time Ad Click Tracker Redirect (/r/:cid)
// Proxies clicks to Termux SQLite click-counter (/r/<cid>) and preserves 302 redirect to advertiser URL!
const { checkRateLimit } = require('./_crypto_license');

module.exports = async (req, res) => {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!checkRateLimit(`rclick:${ip}`, 90, 60 * 1000)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(429).send('Terlalu banyak permintaan. Coba lagi sebentar.');
  }

  const rawCid = String((req.query && req.query.cid) || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{4,36}$/.test(rawCid)) {
    res.setHeader('Location', '/iklan');
    return res.status(302).end();
  }

  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  if (backend) {
    try {
      const r = await fetch(`${backend}/r/${encodeURIComponent(rawCid)}`, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': String(req.headers['user-agent'] || 'KazePlay-ClickTracker/1.0'),
          'X-Forwarded-For': ip,
        },
        signal: AbortSignal.timeout(6000),
      });
      const loc = r.headers.get('location') || '';
      if (loc && /^https?:\/\//i.test(loc)) {
        res.setHeader('Cache-Control', 'no-store, no-cache');
        res.setHeader('Location', loc);
        return res.status(302).end();
      }
      if (loc && loc.startsWith('/')) {
        res.setHeader('Location', loc);
        return res.status(302).end();
      }
    } catch (_) {}
  }

  // Graceful branded fallback when campaign expired or Termux node is briefly syncing
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(`<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Campaign ${rawCid} — KAZEPLAY Media</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#08080a;color:#faf9f6;font-family:system-ui,sans-serif;padding:24px}
.box{max-width:460px;border:1px solid #2b2b36;background:#101015;padding:28px;text-align:center}
.k{font-family:monospace;font-size:11px;letter-spacing:.16em;color:#d4b886;margin-bottom:8px}
h1{font-size:24px;margin:0 0 10px;font-weight:600}p{font-size:13.5px;color:#a8a59e;line-height:1.6;margin:0 0 20px}
a{display:inline-block;background:#faf9f6;color:#08080a;text-decoration:none;padding:10px 18px;font-family:monospace;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}</style>
</head><body><div class="box"><div class="k">KAZEPLAY MEDIA TRACKER · ${rawCid}</div>
<h1>Kampanye Sedang Disinkronkan</h1>
<p>Tautan kampanye <b>${rawCid}</b> telah berakhir atau server media sedang sinkronisasi singkat. Kembali ke jaringan resmi KAZEPLAY di bawah.</p>
<a href="/iklan">Kembali ke KAZEPLAY Media →</a></div></body></html>`);
};
