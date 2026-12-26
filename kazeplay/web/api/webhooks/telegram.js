// Vercel Serverless Function: Telegram Bot Webhook Router + 24/7 Cloud Admin [ACC / TOLAK]
// - Handles [✅ ACC] & [❌ Tolak] inline buttons 24/7 even when Termux is offline
// - Forwards ALL bot commands (/start, /admin, /reset_test, /broadcast_5video, /katalog, /iklan, etc.)
//   and menu callbacks to Termux via HMAC-SHA256 signed POST /api/telegram/update!
const crypto = require('crypto');
const { issueLicenseToken, computeExportSeal, safeEqualStr, checkRateLimit } = require('../_crypto_license');

async function tgCall(method, payload) {
  const tok = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!tok) return null;
  try {
    const r = await fetch(`https://api.telegram.org/bot${tok}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    return await r.json();
  } catch (_) {
    return null;
  }
}

async function forwardUpdateToTermux(upd) {
  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  const tok = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const adminKey = (process.env.ADMIN_API_KEY || '').trim();
  if (!backend || !tok) return { ok: false, reason: 'no_backend' };
  const bodyStr = JSON.stringify(upd || {});
  const sig = crypto.createHmac('sha256', tok).update(bodyStr, 'utf8').digest('hex');
  try {
    const headers = { 'Content-Type': 'application/json', 'X-Kaze-Tg-Sig': sig };
    if (adminKey) headers['X-Admin-Key'] = adminKey;
    const r = await fetch(`${backend}/api/telegram/update`, {
      method: 'POST',
      headers,
      body: bodyStr,
      signal: AbortSignal.timeout(8000),
    });
    return { ok: r.ok, status: r.status };
  } catch (e) {
    return { ok: false, reason: String(e && e.message ? e.message : e) };
  }
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');
  if (req.method !== 'POST') return res.status(200).json({ ok: true, service: 'kazeplay-telegram-webhook' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!checkRateLimit(`tgwh:${ip}`, 120, 60 * 1000)) {
    return res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
  }

  const expectedHookSec = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  if (expectedHookSec) {
    const inc = String(req.headers['x-telegram-bot-api-secret-token'] || '').trim();
    if (!safeEqualStr(inc, expectedHookSec)) {
      return res.status(403).json({ ok: false, error: 'Invalid Telegram secret token' });
    }
  }

  let upd = {};
  try {
    upd = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch (_) {
    return res.status(400).json({ ok: false });
  }

  const cq = upd.callback_query;
  const data = String((cq && cq.data) || '');
  const isAdminAccRej = Boolean(cq) && (
    data === 'NOOP' ||
    data.startsWith('KPACC:') ||
    data.startsWith('ADMINACC:') ||
    data.startsWith('KPREJ:') ||
    data.startsWith('ADMINREJ:')
  );

  // Forward ALL regular messages, slash commands (/start, /admin, /reset_test, /broadcast_5video, etc.),
  // and catalog/ad menu callbacks directly to Termux bot!
  if (!isAdminAccRej) {
    const fwd = await forwardUpdateToTermux(upd);
    if (!fwd.ok && upd.message && upd.message.chat && upd.message.chat.id && String(upd.message.text || '').startsWith('/')) {
      await tgCall('sendMessage', {
        chat_id: upd.message.chat.id,
        parse_mode: 'HTML',
        text:
          `⚡ <b>KAZEPLAY BOT</b>\n` +
          `Server Termux sedang sinkronisasi / tidur (<code>${fwd.status || fwd.reason || 'offline'}</code>).\n` +
          `Buka katalog &amp; Studio Canva Pro langsung di: https://kazeplay.vercel.app`,
      });
    }
    return res.status(200).json({ ok: true, forwarded: fwd.ok, status: fwd.status || 0 });
  }

  const fromId = String((cq.from && cq.from.id) || '').trim();
  const adminList = String(process.env.TELEGRAM_ADMIN_CHAT_ID || '').split(',').map((s) => s.trim()).filter(Boolean);
  const chatId = String((cq.message && cq.message.chat && cq.message.chat.id) || fromId).trim();
  const messageId = Number((cq.message && cq.message.message_id) || 0);

  if (data === 'NOOP') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Order ini sudah diproses.' });
    return res.status(200).json({ ok: true, noop: true });
  }

  // Strict fail-closed admin check on caller's Telegram User ID (NEVER fail-open when adminList is empty!)
  if (!adminList.length || !fromId || !adminList.includes(fromId)) {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Akses ditolak (khusus Admin terverifikasi).', show_alert: true });
    return res.status(403).json({ ok: false, unauthorized: true });
  }

  const lockButton = async (label) => {
    if (!chatId || !messageId) return;
    await tgCall('editMessageReplyMarkup', {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: { inline_keyboard: [[{ text: label, callback_data: 'NOOP' }]] },
    });
  };

  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  const adminKey = (process.env.ADMIN_API_KEY || '').trim();

  // Format: KPACC:<ORDER_ID>:<SKU> or KPREJ:<ORDER_ID>
  if (data.startsWith('KPACC:') || data.startsWith('ADMINACC:')) {
    const parts = data.split(':');
    const oid = String(parts[1] || '').toUpperCase();
    const sku = String(parts[2] || 'PACK_SULTAN_ALL_ACCESS').toUpperCase();
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `✅ Order ${oid} di-ACC! Menerbitkan lisensi...` });
    await lockButton(`✅ SUDAH DI-ACC (${oid})`);

    // Notify Termux backend if reachable so SQLite + Sold-Out Vault + ZIP Delivery run!
    if (backend && adminKey) {
      try {
        await fetch(`${backend}/api/hq/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Admin-Key': adminKey },
          body: JSON.stringify({ action: 'acc_order', order_id: oid }),
          signal: AbortSignal.timeout(7000),
        });
      } catch (_) {}
    }

    const isPass = sku === 'PACK_SULTAN_ALL_ACCESS' || sku === 'PACK_AGENCY_WHITELABEL';
    const isWl = sku === 'PACK_AGENCY_WHITELABEL';
    const token = issueLicenseToken({ orderId: oid, sku, isProPass: isPass, isWhiteLabel: isWl });
    const seal = computeExportSeal(oid, sku);
    await tgCall('sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text:
        `✅ <b>ORDER ${oid} DISETUJUI (ACC)!</b>\n` +
        `📦 Item: <code>${sku}</code>\n` +
        `🔐 Seal: <code>${seal}</code>\n\n` +
        `🎟️ <b>Kode Aktivasi / Lisensi Kriptografi (cadangan kirim ke email/WA pembeli jika dibutuhkan):</b>\n` +
        `<code>${token}</code>`,
    });
    return res.status(200).json({ ok: true, approved: oid });
  }

  if (data.startsWith('KPREJ:') || data.startsWith('ADMINREJ:')) {
    const oid = String(data.split(':')[1] || '').toUpperCase();
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `❌ Bukti order ${oid} ditolak.` });
    await lockButton(`❌ BUKTI DITOLAK (${oid})`);
    if (backend && adminKey) {
      try {
        await fetch(`${backend}/api/hq/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Admin-Key': adminKey },
          body: JSON.stringify({ action: 'reject_order', order_id: oid }),
          signal: AbortSignal.timeout(7000),
        });
      } catch (_) {}
    }
    await tgCall('sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `❌ <b>BUKTI TRANSFER ORDER ${oid} DITOLAK.</b>\nOrder tidak diterbitkan. Pembeli dapat menghubungi <code>kazeplayid@gmail.com</code> bila terjadi kendala.`,
    });
    return res.status(200).json({ ok: true, rejected: oid });
  }

  return res.status(200).json({ ok: true });
};
