// Vercel Serverless Function: Public Storefront Bootstrap (Proxies Termux Live Backend or Cloud Fallback)
const STATIC_CATALOG = require('../static_catalog.json');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=60');

  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  const ewalletNumber = (process.env.EWALLET_NUMBER || '081366948415').trim();
  const ewalletHolder = (process.env.EWALLET_HOLDER || 'Fadly Lubis').trim();
  const binancePayId = (process.env.BINANCE_PAY_ID || 'User-e795342e').trim();
  if (backend) {
    try {
      const r = await fetch(`${backend}/api/bootstrap`, { signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const data = await r.json();
        data.cloud_proxy = true;
        data.payment_provider = 'DIRECT_EWALLET_CRYPTO';
        data.ewallet_number = ewalletNumber;
        data.ewallet_holder = ewalletHolder;
        data.binance_pay_id = binancePayId;
        data.contact_email = 'kazeplayid@gmail.com';
        data.bank_settlement = { bank: '', configured: false };
        return res.status(200).json(data);
      }
    } catch (_) {}
  }

  try {
    const data = JSON.parse(JSON.stringify(STATIC_CATALOG));
    data.cloud_direct = true;
    data.payment_provider = 'DIRECT_EWALLET_CRYPTO';
    data.ewallet_number = ewalletNumber;
    data.ewallet_holder = ewalletHolder;
    data.binance_pay_id = binancePayId;
    data.contact_email = 'kazeplayid@gmail.com';
    data.bank_configured = false;
    data.bank_settlement = { bank: '', configured: false };
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Catalog unavailable' });
  }
};
