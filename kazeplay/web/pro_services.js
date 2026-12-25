// KazePlay Pro Services v6 — 4 High-Margin Automated Online Tools (100% Client + Vercel Serverless):
//   1. Generator E-Sertifikat Massal Panitia (CSV/Daftar Nama -> ZIP berisi semua PDF + PNG A4!)
//   2. Pembuat Undangan Pernikahan / Acara Web Custom Link (https://kazeplay.vercel.app/u?d=... + HTML!)
//   3. AI Copywriter & Kalender Konten 30 Hari UMKM (Preview 3 Hari -> Full 30 Hari + Export CSV/TXT!)
//   4. Bingkai & Watermark Massal Foto Produk Shopee / TikTok Shop (Upload 1-25 foto -> ZIP HD!)

window.KazeProServices = (function () {
  // === PURE-JS VALID PKZIP BUILDER (Store mode + CRC32 — zero external CDN needed!) ===
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(files) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    for (const f of files) {
      const nameBytes = enc.encode(f.name);
      const data = f.bytes instanceof Uint8Array ? f.bytes : new Uint8Array(f.bytes);
      const crc = crc32(data);
      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(8, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lh.set(nameBytes, 30);
      localParts.push(lh, data);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(10, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);
      offset += lh.length + data.length;
    }
    const cdSize = centralParts.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
  }

  async function blobToU8(blob) {
    return new Uint8Array(await blob.arrayBuffer());
  }

  function triggerDownload(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ==================== SERVICE #1: GENERATOR E-SERTIFIKAT MASSAL A4 ====================
  const CERT_THEMES = {
    gold: { bg: '#faf7f0', inner: '#ffffff', acc: '#b45309', acc2: '#0f172a', ink: '#1c1917', mut: '#57534e', badge: 'SERTIFIKAT PENGHARGAAN' },
    navy: { bg: '#0f172a', inner: '#1e293b', acc: '#38bdf8', acc2: '#facc15', ink: '#ffffff', mut: '#cbd5e1', badge: 'OFFICIAL CERTIFICATE' },
    emerald: { bg: '#f0fdf4', inner: '#ffffff', acc: '#059669', acc2: '#b45309', ink: '#064e3b', mut: '#3f6255', badge: 'SERTIFIKAT RESMI ACARA' },
    esports: { bg: '#09090b', inner: '#18181b', acc: '#e11d48', acc2: '#facc15', ink: '#ffffff', mut: '#a1a1aa', badge: 'ESPORTS CHAMPIONSHIP AWARD' },
  };

  function drawCertificateCanvas(canvas, cfg, recipientName, unlocked) {
    const W = 1600, H = 1131; // Exact A4 Landscape aspect ratio!
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const th = CERT_THEMES[cfg.theme || 'gold'] || CERT_THEMES.gold;

    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);

    // Luxury Double Ceremonial Frame + Corner Diamonds
    ctx.fillStyle = th.inner;
    ctx.beginPath(); ctx.roundRect(54, 54, W - 108, H - 108, 22); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = th.acc; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(76, 76, W - 152, H - 152, 14);
    ctx.lineWidth = 2; ctx.strokeStyle = th.acc2; ctx.stroke();

    // Top Ribbon Accent
    ctx.fillStyle = th.acc;
    ctx.fillRect(W / 2 - 220, 126, 440, 44);
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((cfg.org || 'PANITIA RESMI').toUpperCase().slice(0, 38), W / 2, 148);

    ctx.font = '700 68px "Instrument Serif", Georgia, serif';
    ctx.fillStyle = th.ink;
    ctx.fillText(th.badge, W / 2, 246);

    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = th.mut;
    ctx.fillText('Diberikan dengan bangga kepada:', W / 2, 326);

    // Recipient Name (Auto-scales cleanly for long names!)
    const nm = String(recipientName || 'Nama Peserta').trim();
    const nmSize = nm.length > 26 ? 58 : 76;
    ctx.font = `700 ${nmSize}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = th.acc;
    ctx.fillText(nm, W / 2, 424);

    // Signature divider line under name
    ctx.fillStyle = th.acc2;
    ctx.fillRect(W / 2 - 310, 480, 620, 3);

    // Role & Event Title
    ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = th.ink;
    ctx.fillText(`Atas partisipasinya sebagai ${(cfg.role || 'PESERTA').toUpperCase()} dalam kegiatan:`, W / 2, 546);

    ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = th.ink;
    ctx.fillText((cfg.eventName || 'Webinar Nasional Kreatif 2027').slice(0, 56), W / 2, 616);

    ctx.font = '500 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = th.mut;
    ctx.fillText(`Diselenggarakan pada ${cfg.dateText || '20 Desember 2026'}  •  No. Reg: KP-${String(cfg.seq || 1).padStart(4, '0')}`, W / 2, 682);

    // Official Seal Emblem Left + Signature Right
    ctx.beginPath();
    ctx.arc(360, 880, 74, 0, Math.PI * 2);
    ctx.fillStyle = th.acc;
    ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = th.acc2; ctx.stroke();
    ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('VERIFIED', 360, 868);
    ctx.fillText('OFFICIAL', 360, 894);

    // Signatory Block
    ctx.strokeStyle = th.mut;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(1000, 910); ctx.lineTo(1360, 910); ctx.stroke();
    ctx.font = 'italic 700 44px "Instrument Serif", Georgia, serif';
    ctx.fillStyle = th.acc;
    ctx.fillText((cfg.signerName || 'Ketua Panitia').split(' ')[0], 1180, 872);
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = th.ink;
    ctx.fillText(cfg.signerName || 'Dr. Ahmad Pratama', 1180, 944);
    ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = th.mut;
    ctx.fillText(cfg.signerTitle || 'Ketua Pelaksana', 1180, 976);

    if (!unlocked) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.35);
      ctx.font = '700 54px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(185,28,28,0.18)';
      ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, -180);
      ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, 0);
      ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, 180);
      ctx.restore();
    }
  }

  function getCertCfg() {
    const namesRaw = (document.getElementById('certNames')?.value || 'Rizky Pratama\nSiti Aisyah\nBudi Santoso').trim();
    const names = namesRaw.split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean).slice(0, 300);
    return {
      names: names.length ? names : ['Rizky Pratama'],
      org: document.getElementById('certOrg')?.value || 'BEM / OSIS NUSANTARA',
      eventName: document.getElementById('certEvent')?.value || 'Webinar Nasional Digital Kreatif 2027',
      role: document.getElementById('certRole')?.value || 'PESERTA',
      dateText: document.getElementById('certDate')?.value || 'Minggu, 25 Januari 2027',
      signerName: document.getElementById('certSigner')?.value || 'Raka Mahendra, S.Kom',
      signerTitle: document.getElementById('certSignerTitle')?.value || 'Ketua Pelaksana',
      theme: document.getElementById('certTheme')?.value || 'gold',
    };
  }

  function previewCert() {
    const c = document.getElementById('certPreviewCanvas');
    if (!c) return;
    const cfg = getCertCfg();
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_BULK_CERT');
    drawCertificateCanvas(c, { ...cfg, seq: 1 }, cfg.names[0], unlocked);
    const cnt = document.getElementById('certCountBadge');
    if (cnt) cnt.textContent = `${cfg.names.length} Peserta Siap Generate (PDF + PNG)`;
  }

  async function authorizeProExport(sku) {
    try {
      const tokens = window.getLicenseTokens ? window.getLicenseTokens() : [];
      const r = await fetch('/api/license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'authorize-export', sku, tokens }),
      });
      const d = await r.json().catch(() => ({}));
      return Boolean(r.ok && d && d.authorized);
    } catch (_) {
      return false;
    }
  }

  async function generateAllCertsZip() {
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_BULK_CERT');
    if (!unlocked || !(await authorizeProExport('SVC_BULK_CERT'))) {
      window.openProductCheckout('SVC_BULK_CERT');
      return;
    }
    const cfg = getCertCfg();
    const btn = document.getElementById('certGenBtn');
    const off = document.createElement('canvas');
    const files = [];
    if (btn) { btn.disabled = true; btn.textContent = `Memproses 0/${cfg.names.length}...`; }
    for (let i = 0; i < cfg.names.length; i++) {
      const nm = cfg.names[i];
      const safe = nm.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || `Peserta_${i + 1}`;
      drawCertificateCanvas(off, { ...cfg, seq: i + 1 }, nm, true);
      const pdfBlob = window.KazeStudio.canvasToPdfBlob(off);
      files.push({ name: `PDF/${String(i + 1).padStart(3, '0')}_${safe}.pdf`, bytes: await blobToU8(pdfBlob) });
      if (btn) btn.textContent = `Memproses ${i + 1}/${cfg.names.length} PDF...`;
      if (i % 10 === 9) await new Promise((r) => setTimeout(r, 15));
    }
    const zip = buildZipBlob(files);
    triggerDownload(zip, `KazePlay_Sertifikat_Massal_${cfg.names.length}Peserta.zip`);
    if (btn) { btn.disabled = false; btn.textContent = `Download ${cfg.names.length} Sertifikat PDF (.ZIP)`; }
  }

  // ==================== SERVICE #2: UNDANGAN WEB CUSTOM LINK (/u?d=...&sig=HMAC) ====================
  function buildInvitePayload() {
    return {
      type: document.getElementById('invType')?.value || 'THE WEDDING INVITATION',
      names: document.getElementById('invNames')?.value || 'Dinda & Raka',
      dateIso: document.getElementById('invDateIso')?.value || '2027-05-25',
      dateText: document.getElementById('invDateText')?.value || 'Minggu, 25 Mei 2027',
      time: document.getElementById('invTime')?.value || '09.00 – 13.00 WIB',
      venue: document.getElementById('invVenue')?.value || 'Ballroom Hotel Nusantara, Medan',
      maps: document.getElementById('invMaps')?.value || 'https://maps.google.com',
      bank: document.getElementById('invBank')?.value || 'BANK BNI / GOPAY',
      acct: document.getElementById('invAcct')?.value || '081234567890',
      holder: document.getElementById('invHolder')?.value || 'Dinda & Raka',
      wa: document.getElementById('invWa')?.value || '6281234567890',
      theme: document.getElementById('invTheme')?.value || 'ivory',
      w: window.__kpWl ? 1 : 0,
    };
  }

  function encodeInviteData() {
    const obj = buildInvitePayload();
    return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function encodeInviteUrl(isPreview, sig) {
    const b64 = encodeInviteData();
    if (!isPreview && sig) {
      return `${window.location.origin}/u?d=${b64}&sig=${encodeURIComponent(sig)}`;
    }
    return `${window.location.origin}/u?d=${b64}&p=1`;
  }

  function previewWebInvite() {
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_WEB_INVITE');
    const url = encodeInviteUrl(true, '');
    const frame = document.getElementById('invLiveFrame');
    if (frame) frame.src = url;
    const out = document.getElementById('invShareUrl');
    if (out) out.value = unlocked ? 'Klik tombol di bawah untuk menandatangani link HMAC-SHA256 live' : `${window.location.origin}/u?d=TERKUNCI_HMAC_SHA256`;
  }

  async function actionWebInvite(btn) {
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_WEB_INVITE');
    if (!unlocked) {
      window.openProductCheckout('SVC_WEB_INVITE');
      return;
    }
    try {
      const ar = await fetch('/api/license', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'authorize-export', sku: 'SVC_WEB_INVITE', tokens: window.getLicenseTokens ? window.getLicenseTokens() : [] }) });
      const ad = await ar.json();
      window.__kpWl = Boolean(ad && ad.whitelabel);
    } catch (_) { window.__kpWl = false; }
    const dB64 = encodeInviteData();
    const tokens = window.getLicenseTokens ? window.getLicenseTokens() : [];
    const prev = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Menandatangani Link Kriptografi...'; }
    try {
      const r = await fetch('/api/license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sign-invite', d: dB64, tokens }),
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.ok || !res.sig) {
        window.openProductCheckout('SVC_WEB_INVITE');
        return;
      }
      const liveUrl = encodeInviteUrl(false, res.sig);
      const out = document.getElementById('invShareUrl');
      if (out) out.value = liveUrl;
      const frame = document.getElementById('invLiveFrame');
      if (frame) frame.src = liveUrl;
      navigator.clipboard.writeText(liveUrl).catch(() => {});
      if (btn) {
        btn.textContent = 'Link Undangan Terverifikasi Tersalin ✓';
        setTimeout(() => (btn.textContent = prev), 2200);
      }
      window.open(liveUrl, '_blank', 'noopener');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ==================== SERVICE #3: AI COPYWRITER & KALENDER KONTEN 30 HARI ====================
  let LAST_CALENDAR = null;
  async function generateAiCalendar() {
    const btn = document.getElementById('aiCalBtn');
    const box = document.getElementById('aiCalOutput');
    if (!box) return;
    const tokens = window.getLicenseTokens ? window.getLicenseTokens() : [];
    if (btn) { btn.disabled = true; btn.textContent = 'Menyusun Strategi 30 Hari...'; }
    try {
      const r = await fetch('/api/ai-calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche: document.getElementById('aiNiche')?.value || 'kuliner',
          brand: document.getElementById('aiBrand')?.value || 'Kedai Kopi Senja',
          produk: document.getElementById('aiProduk')?.value || 'Es Kopi Susu Gula Aren',
          promo: document.getElementById('aiPromo')?.value || 'Buy 1 Get 1 Minggu Ini',
          tone: document.getElementById('aiTone')?.value || 'santai',
          tokens,
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) { box.innerHTML = '<div style="color:#dc2626;">Gagal generate kalender. Coba lagi.</div>'; return; }
      const unlocked = !d.preview_only;
      LAST_CALENDAR = d;
      const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      box.innerHTML =
        d.days.map((dy) => `
          <div style="background:#fff;border:1px solid #e4e0d8;padding:14px;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <strong class="mono" style="color:#9a7640;font-size:11.5px;letter-spacing:.08em;">HARI ${dy.day} · ${esc(dy.pillar)} (${esc(dy.format)})</strong>
              <span class="mono" style="font-size:11px;background:#f2efe9;padding:2px 8px;font-weight:700;">${esc(dy.best_time)}</span>
            </div>
            <div style="font-weight:700;font-size:14px;margin-bottom:5px;">Hook: "${esc(dy.hook)}"</div>
            <div style="font-size:12.5px;color:#57534e;margin-bottom:6px;"><strong>Ide Visual:</strong> ${esc(dy.visual_idea)}</div>
            <pre style="white-space:pre-wrap;font-family:inherit;font-size:12.5px;background:#faf9f6;padding:10px;border:1px solid #e4e0d8;color:#0e0e10;">${esc(dy.caption)}</pre>
          </div>`).join('') +
        (!unlocked
          ? `<div style="background:#0e0e10;color:#faf9f6;border:1px solid #d4b886;padding:18px;text-align:center;">
               <strong class="mono" style="color:#d4b886;font-size:11.5px;letter-spacing:.1em;">TERKUNCI KRIPTOGRAFI · HARI 4 SAMPAI 30 + EXPORT CSV</strong>
               <p style="font-size:12.5px;color:#c7c4bd;margin:8px 0 14px;">Buka seluruh 30 Hari Kalender Konten + Caption + Hashtag siap posting sebulan penuh.</p>
               <button type="button" class="btn tier-btn-inv" onclick="openProductCheckout('SVC_AI_CALENDAR')">Buka Full 30 Hari — Rp 39.000 (QRIS)</button>
             </div>`
          : `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
               <button type="button" class="btn btn-emerald" onclick="KazeProServices.exportCalendarCsv()">Download Excel / CSV (30 Hari)</button>
               <button type="button" class="btn btn-primary" onclick="KazeProServices.exportCalendarTxt()">Download TXT Siap Copy-Paste</button>
             </div>`);
    } finally {
      const hasLic = window.isServiceUnlocked && window.isServiceUnlocked('SVC_AI_CALENDAR');
      if (btn) { btn.disabled = false; btn.textContent = hasLic ? 'Generate Ulang 30 Hari' : 'Preview Hari 1–3 Gratis Sekarang'; }
    }
  }

  function exportCalendarCsv() {
    if (!LAST_CALENDAR || !LAST_CALENDAR.days || LAST_CALENDAR.preview_only) return;
    const escCsv = (s) => '"' + String(s || '').replace(/"/g, '""') + '"';
    const rows = [['Hari', 'Pilar Konten', 'Format', 'Jam Posting', 'Hook', 'Ide Visual', 'Caption Siap Post']];
    LAST_CALENDAR.days.forEach((d) => rows.push([d.day, d.pillar, d.format, d.best_time, d.hook, d.visual_idea, d.caption]));
    const csv = '\uFEFF' + rows.map((r) => r.map(escCsv).join(',')).join('\n');
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `KazePlay_Kalender_30Hari_${LAST_CALENDAR.brand.replace(/\W+/g, '_')}.csv`);
  }

  function exportCalendarTxt() {
    if (!LAST_CALENDAR || !LAST_CALENDAR.days || LAST_CALENDAR.preview_only) return;
    const txt = LAST_CALENDAR.days.map((d) => `=== HARI ${d.day}: ${d.pillar} (${d.best_time}) ===\nHOOK: ${d.hook}\nVISUAL: ${d.visual_idea}\nCAPTION:\n${d.caption}\n`).join('\n');
    triggerDownload(new Blob([txt], { type: 'text/plain;charset=utf-8' }), `KazePlay_Kalender_30Hari_${LAST_CALENDAR.brand.replace(/\W+/g, '_')}.txt`);
  }

  // ==================== SERVICE #6: BINGKAI & WATERMARK MASSAL SHOPEE / TIKTOK ====================
  let BULK_IMAGES = [];
  const FRAME_THEMES = {
    shopee: { top: '#EE4D2D', bot: '#0f172a', burst: '#FACC15', burstText: '#0f172a' },
    tiktok: { top: '#06B6D4', bot: '#111827', burst: '#FE2C55', burstText: '#ffffff' },
    mall: { top: '#B45309', bot: '#1c1917', burst: '#FEF3C7', burstText: '#92400E' },
    clean: { top: '#2563EB', bot: '#0f172a', burst: '#10B981', burstText: '#ffffff' },
  };

  function drawMarketplaceFrame(canvas, imgObj, cfg, unlocked) {
    const W = 1080, H = 1080;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const th = FRAME_THEMES[cfg.theme || 'shopee'] || FRAME_THEMES.shopee;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Draw uploaded product photo centered cleanly inside frame
    if (imgObj) {
      const pad = 42, topH = 110, botH = 128;
      const boxW = W - pad * 2, boxH = H - topH - botH - 20;
      const scale = Math.min(boxW / imgObj.width, boxH / imgObj.height);
      const dw = imgObj.width * scale, dh = imgObj.height * scale;
      ctx.drawImage(imgObj, (W - dw) / 2, topH + 10 + (boxH - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(42, 120, W - 84, H - 256);
      ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Pilih 1–25 Foto Produk di Kiri untuk Preview', W / 2, H / 2);
    }

    // Outer Marketplace Border + Top Ribbon
    ctx.lineWidth = 22; ctx.strokeStyle = th.top; ctx.strokeRect(11, 11, W - 22, H - 22);
    ctx.fillStyle = th.top; ctx.fillRect(0, 0, W, 108);
    ctx.font = '900 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((cfg.topText || 'OFFICIAL STORE • GRATIS ONGKIR XTRA').toUpperCase().slice(0, 42), W / 2, 54);

    // Architectural Foil Tag Top-Right (Replaces cheap circular sticker!)
    const tagW = 190, tagH = 88, tx = W - tagW - 44, ty = 136;
    ctx.fillStyle = '#0e0e10'; ctx.fillRect(tx, ty, tagW, tagH);
    ctx.lineWidth = 2; ctx.strokeStyle = '#d4b886'; ctx.strokeRect(tx, ty, tagW, tagH);
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d4b886';
    ctx.fillText((cfg.badge || '50% OFF').toUpperCase().slice(0, 10), tx + tagW / 2, ty + tagH / 2);

    // Bottom Promo & Store Watermark Dock
    ctx.fillStyle = th.bot; ctx.fillRect(0, H - 124, W, 124);
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText((cfg.botText || 'READY STOCK · BISA COD · GARANSI ORI').slice(0, 42), W / 2, H - 78);
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d4b886';
    ctx.fillText(cfg.shopName || '@tokokamu.id', W / 2, H - 34);

    // Subtle Center Diagonal Store Watermark
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.35);
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillStyle = unlocked ? 'rgba(14,14,16,0.10)' : 'rgba(185,28,28,0.18)';
    ctx.fillText(unlocked ? (cfg.shopName || '@tokokamu.id') : 'KAZEPLAY · PROTECTED PREVIEW', 0, 0);
    ctx.restore();
  }

  function handleBulkFiles(input) {
    const flist = Array.from(input.files || []).slice(0, 25);
    BULK_IMAGES = [];
    if (!flist.length) { previewBulkFrame(); return; }
    let loaded = 0;
    flist.forEach((f) => {
      const r = new FileReader();
      r.onload = (e) => {
        const im = new Image();
        im.onload = () => {
          BULK_IMAGES.push({ name: f.name, img: im });
          loaded++;
          if (loaded === flist.length) previewBulkFrame();
        };
        im.src = e.target.result;
      };
      r.readAsDataURL(f);
    });
  }

  function getBulkCfg() {
    return {
      theme: document.getElementById('bfTheme')?.value || 'shopee',
      topText: document.getElementById('bfTop')?.value || 'FLASH SALE • GRATIS ONGKIR XTRA',
      badge: document.getElementById('bfBadge')?.value || '50% OFF',
      botText: document.getElementById('bfBot')?.value || 'READY STOCK • BISA COD • 100% ORIGINAL',
      shopName: document.getElementById('bfShop')?.value || '@tokokamu.id',
    };
  }

  function previewBulkFrame() {
    const c = document.getElementById('bfPreviewCanvas');
    if (!c) return;
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_BULK_FRAME');
    drawMarketplaceFrame(c, BULK_IMAGES[0]?.img || null, getBulkCfg(), unlocked);
    const lbl = document.getElementById('bfCountLbl');
    if (lbl) lbl.textContent = BULK_IMAGES.length ? `${BULK_IMAGES.length} Foto Produk Siap Bingkai Massal (.ZIP)` : 'Belum ada foto dipilih (bisa upload hingga 25 foto sekaligus)';
  }

  async function processBulkFramesZip() {
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_BULK_FRAME');
    if (!unlocked || !(await authorizeProExport('SVC_BULK_FRAME'))) {
      window.openProductCheckout('SVC_BULK_FRAME');
      return;
    }
    if (!BULK_IMAGES.length) { alert('Upload minimal 1 foto produk dulu ya!'); return; }
    const cfg = getBulkCfg();
    const off = document.createElement('canvas');
    const files = [];
    for (let i = 0; i < BULK_IMAGES.length; i++) {
      drawMarketplaceFrame(off, BULK_IMAGES[i].img, cfg, true);
      const blob = await new Promise((res) => off.toBlob(res, 'image/jpeg', 0.93));
      const base = BULK_IMAGES[i].name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
      files.push({ name: `Framed_${String(i + 1).padStart(2, '0')}_${base}.jpg`, bytes: await blobToU8(blob) });
    }
    triggerDownload(buildZipBlob(files), `KazePlay_FotoProduk_${files.length}pcs.zip`);
  }

  return {
    previewCert,
    generateAllCertsZip,
    previewWebInvite,
    actionWebInvite,
    generateAiCalendar,
    exportCalendarCsv,
    exportCalendarTxt,
    handleBulkFiles,
    previewBulkFrame,
    processBulkFramesZip,
  };
})();
