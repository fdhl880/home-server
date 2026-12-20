// Vercel Serverless Function: Public Storefront Bootstrap (Proxies Termux Live Backend or Cloud Fallback)
const STATIC_CATALOG = require('../static_catalog.json');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=60');

  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  const forceSaweria = String(process.env.PAYMENT_PROVIDER || '').toUpperCase() === 'SAWERIA' && Boolean((process.env.SAWERIA_USERNAME || '').trim());
  if (backend) {
    try {
      const r = await fetch(`${backend}/api/bootstrap`, { signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const data = await r.json();
        data.cloud_proxy = true;
        if (forceSaweria) {
          data.payment_provider = 'SAWERIA';
          data.bank_settlement = { bank: '', configured: false };
        }
        return res.status(200).json(data);
      }
    } catch (_) {}
  }

  try {
    const data = JSON.parse(JSON.stringify(STATIC_CATALOG));
    data.cloud_direct = true;
    data.payment_provider =
      String(process.env.PAYMENT_PROVIDER || '').toUpperCase() === 'SAWERIA' && process.env.SAWERIA_USERNAME
        ? 'SAWERIA'
        : process.env.TRIPAY_API_KEY
          ? 'TRIPAY'
          : process.env.MAYAR_API_KEY
            ? 'MAYAR'
            : process.env.STATIC_QRIS_PAYLOAD
              ? 'STATIC_QRIS_DYNAMIC'
              : 'MULTI_PAYMENT';
    data.bank_configured = Boolean(process.env.BANK_SETTLEMENT_ACCOUNT);
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Catalog unavailable' });
  }
};
