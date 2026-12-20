// KazePlay Studio — Real Canva-Style In-Website Graphic & Website Template Editor!
// Renders crisp 1080px HTML5 Canvas compositing REAL photorealistic studio artworks + custom typography + uploaded logos,
// AND includes a Live Website Builder (with instant HTML export upon payment unlock!).

window.KazeStudio = (function () {
  const DEFAULTS = {
    PACK_NEWYEAR_2027: { badge: 'EDISI TAHUN BARU 2027', title: 'SELAMAT TAHUN\nBARU 2027', sub: 'Promo Spesial Awal Tahun • Diskon 25% Semua Menu & Layanan', cta: 'ORDER WA • 0812-3456-7890', brand: '@brandkamu.id', font: 'serif', accent: '#D4AF37' },
    PACK_RAMADHAN_2027: { badge: 'RAMADHAN KAREEM 1448H', title: 'MARHABAN YA\nRAMADHAN', sub: 'Open PO Hampers Lebaran • Jadwal Imsakiyah & Buka Bersama', cta: 'PESAN HAMPERS • MULAI Rp 85RB', brand: '@berkahhampers.id', font: 'serif', accent: '#EAB308' },
    PACK_LEBARAN_2027: { badge: 'IDUL FITRI 1448 HIJRIAH', title: 'TAQABBALALLAHU\nMINNA WA MINKUM', sub: 'Mohon Maaf Lahir & Batin • Toko Buka Kembali 25 Maret', cta: 'PARCEL LEBARAN READY STOCK', brand: '@tokokamu.id', font: 'serif', accent: '#10B981' },
    PACK_IMLEK_2027: { badge: 'IMLEK 2578 • GONG XI FA CAI', title: 'HONGBAO SALE\nDISKON 28%', sub: 'Kue Keranjang, Lapis Legit & Hampers Spesial Tahun Baru Imlek', cta: 'KLAIM ANGPAO • WA 0812-XXXX', brand: '@kedaimakmur.id', font: 'serif', accent: '#FACC15' },
    PACK_VALENTINE_2027: { badge: 'SWEET VALENTINE EDITION', title: 'COUPLE PROMO\nBUY 1 GET 1', sub: 'Buket Bunga Mawar, Cake & Menu Spesial Pasangan 10–16 Feb', cta: 'RESERVASI MEJA / PESAN BUKET', brand: '@floristcantik.id', font: 'serif', accent: '#E11D48' },
    PACK_MERDEKA_82: { badge: 'DIRGAHAYU RI KE-82 • 17 AGUSTUS', title: 'GEBYAR LOMBA\nKEMERDEKAAN', sub: 'Panjat Pinang • Balap Karung • Jalan Sehat • Doorprize Menarik', cta: 'DAFTAR GRATIS • MINGGU 07.30 WIB', brand: 'KARANG TARUNA MERDEKA', font: 'bold', accent: '#DC2626' },
    PACK_IDUL_ADHA_SANTRI: { badge: 'IDUL ADHA 1448H & QURBAN', title: 'PANITIA QURBAN\nMASJID AL-IKHLAS', sub: 'Penerimaan Hewan Qurban Sapi & Kambing • Penyaluran Amanah', cta: 'INFO PENDAFTARAN • 0812-XXXX', brand: 'DKM MASJID AL-IKHLAS', font: 'serif', accent: '#F59E0B' },
    PACK_KARTINI_GURU_IBU: { badge: 'SELAMAT HARI KARTINI / GURU / IBU', title: 'HABIS GELAP\nTERBITLAH TERANG', sub: 'Apresiasi Spesial Perempuan & Pendidik Hebat Indonesia • Diskon 20%', cta: 'PROMO SPESIAL HARI INI', brand: '@butiknusantara.id', font: 'serif', accent: '#BE185D' },
    PACK_WISUDA_GRAD: { badge: 'HAPPY GRADUATION • CLASS OF 2027', title: 'SELAMAT WISUDA\nSARJANA MUDA', sub: 'Katalog Buket Bunga, Boneka Wisuda & Sesi Foto Studio Elegan', cta: 'ORDER BUKET • SAME-DAY DELIVERY', brand: '@gradstudio.id', font: 'serif', accent: '#1E3A8A' },
    PACK_PENSI_PEMUDA: { badge: 'SUMPAH PEMUDA • MUSIC FEST 2027', title: 'PENSI AKBAR\nYOUTH VIBES', sub: 'Guest Star Nasional • Food Bazaar • Band Competition • Doorprize', cta: 'PRESALE TIKET Rp 35.000', brand: 'OSIS SMAN NUSANTARA', font: 'impact', accent: '#A3E635' },
    PACK_HARBOLNAS_SALE: { badge: 'HARBOLNAS 11.11 / 12.12 MEGA SALE', title: 'FLASH SALE\nUP TO 70% OFF', sub: 'Gratis Ongkir Se-Indonesia + Ekstra Voucher Cashback Khusus Hari Ini!', cta: 'CHECKOUT SEKARANG • STOK TERBATAS', brand: '@olshopresmi.id', font: 'bold', accent: '#F97316' },
    PACK_NATAL_YEAREND: { badge: 'MERRY CHRISTMAS & YEAR-END SALE', title: 'SEASON OF JOY\nCLEARANCE 40%', sub: 'Hampers Natal Eksklusif & Promo Akhir Tahun Seluruh Koleksi', cta: 'KIRIM HAMPERS HARI INI', brand: '@giftspecial.id', font: 'serif', accent: '#D4AF37' },
    PACK_UMKM_CAFE: { badge: 'BEST SELLER • KOPI & PASTRY', title: 'KOPI SUSU AREN\n& CROISSANT', sub: 'Kopi Susu Rp 18rb • Matcha Latte Rp 22rb • Bundling Hemat Rp 32rb', cta: 'PESAN VIA GOFOOD / WA 0812-XXXX', brand: 'KEDAI KOPI SENJA', font: 'serif', accent: '#B45309' },
    PACK_ESPORTS_TOURNEY: { badge: 'OPEN REGISTRATION • MLBB / FF / VALO', title: 'GARUDA ESPORTS\nCUP SEASON 2027', sub: 'Total Prize Pool Rp 3.000.000 • 32 Slot Tim • Live Stream Grand Final', cta: 'REGISTRASI Rp 25RB/TIM • WA PANITIA', brand: 'GARUDA ARENA ID', font: 'impact', accent: '#EF4444' },
    PACK_STUDENT_PPT_CV: { badge: 'PRESENTASI • SKRIPSI • CV ATS • PPDB', title: 'SLIDE DECK &\nPORTFOLIO PRO', sub: 'Layout Bersih Editorial Siap Presentasi Dosen, Beasiswa & PPDB Sekolah', cta: 'EDIT DI PPT / CANVA / BROWSER', brand: 'NAMA KAMU • NIM / KELAS', font: 'clean', accent: '#4F46E5' },
  };

  const RATIOS = {
    feed: { w: 1080, h: 1080, label: 'IG Feed (1:1)' },
    story: { w: 1080, h: 1920, label: 'IG Story / TikTok (9:16)' },
    poster: { w: 1080, h: 1440, label: 'Poster Cetak A4 (3:4)' },
    ppt: { w: 1280, h: 720, label: 'Slide PPT (16:9)' },
  };

  const imgCache = {};
  function loadImg(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      if (imgCache[src]) return resolve(imgCache[src]);
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => { imgCache[src] = im; resolve(im); };
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  function fontSpec(style, size, weight = '800') {
    if (style === 'serif') return `${weight} ${size}px "Instrument Serif", Georgia, serif`;
    if (style === 'impact') return `900 ${size}px "Plus Jakarta Sans", Impact, sans-serif`;
    if (style === 'clean') return `700 ${size}px "Plus Jakarta Sans", sans-serif`;
    return `800 ${size}px "Plus Jakarta Sans", sans-serif`;
  }

  function wrapLines(ctx, text, maxW) {
    const out = [];
    String(text || '').split('\n').forEach((para) => {
      const words = para.trim().split(/\s+/);
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxW && line) {
          out.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
    });
    return out;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  async function renderToCanvas(canvas, cfg) {
    const ratio = RATIOS[cfg.ratio || 'feed'] || RATIOS.feed;
    canvas.width = ratio.w;
    canvas.height = ratio.h;
    const ctx = canvas.getContext('2d');
    const W = ratio.w, H = ratio.h;
    const scale = W / 1080;

    // 1. Background real studio artwork (center-crop cover!)
    const bgImg = await loadImg(cfg.artwork);
    if (bgImg) {
      const ir = bgImg.width / bgImg.height;
      const cr = W / H;
      let sw = bgImg.width, sh = bgImg.height, sx = 0, sy = 0;
      if (ir > cr) { sw = bgImg.height * cr; sx = (bgImg.width - sw) / 2; }
      else { sh = bgImg.width / cr; sy = (bgImg.height - sh) / 2; }
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);
    } else {
      ctx.fillStyle = cfg.light ? '#faf9f6' : '#0f172a';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Subtle customizable glass panel behind text (adjustable opacity so artwork shines!)
    const op = typeof cfg.glassOpacity === 'number' ? cfg.glassOpacity : 0.72;
    const isLight = Boolean(cfg.light);
    const padX = Math.round(W * 0.1);
    const cardW = W - padX * 2;
    const cardH = Math.round(H * (cfg.ratio === 'ppt' ? 0.76 : 0.58));
    const cardY = Math.round((H - cardH) / 2);

    if (op > 0.02) {
      ctx.save();
      drawRoundedRect(ctx, padX, cardY, cardW, cardH, Math.round(34 * scale));
      ctx.fillStyle = isLight ? `rgba(255,255,255,${op})` : `rgba(10,16,34,${op})`;
      ctx.fill();
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.strokeStyle = cfg.accent || '#D4AF37';
      ctx.stroke();
      ctx.restore();
    }

    const fg = isLight ? '#0f172a' : '#ffffff';
    const subCol = isLight ? '#334155' : '#e2e8f0';
    const accent = cfg.accent || '#D4AF37';
    const cx = W / 2;
    let curY = cardY + Math.round(cardH * 0.14);

    // 3. Optional Uploaded Buyer Logo!
    if (cfg.logoDataUrl) {
      const logoImg = await loadImg(cfg.logoDataUrl);
      if (logoImg) {
        const lh = Math.round(78 * scale);
        const lw = Math.min(Math.round(220 * scale), Math.round((logoImg.width / logoImg.height) * lh));
        ctx.save();
        drawRoundedRect(ctx, cx - lw / 2, curY - lh * 0.45, lw, lh, 12 * scale);
        ctx.clip();
        ctx.drawImage(logoImg, cx - lw / 2, curY - lh * 0.45, lw, lh);
        ctx.restore();
        curY += Math.round(66 * scale);
      }
    }

    // 4. Badge Pill
    if (cfg.badge) {
      const bSize = Math.round(22 * scale);
      ctx.font = `800 ${bSize}px "Plus Jakarta Sans", sans-serif`;
      const bTxt = cfg.badge.toUpperCase().slice(0, 44);
      const bw = ctx.measureText(bTxt).width + Math.round(44 * scale);
      const bh = Math.round(44 * scale);
      drawRoundedRect(ctx, cx - bw / 2, curY, bw, bh, bh / 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = ['#FACC15', '#EAB308', '#D4AF37', '#A3E635', '#F59E0B'].includes(accent.toUpperCase()) ? '#0f172a' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bTxt, cx, curY + bh / 2 + 1);
      curY += bh + Math.round(34 * scale);
    }

    // 5. Main Headline (Editable + Live Font Size)
    const hSize = Math.round((cfg.titleSize || 74) * scale * (cfg.ratio === 'ppt' ? 0.85 : 1));
    ctx.font = fontSpec(cfg.font || 'serif', hSize, '800');
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const hLines = wrapLines(ctx, cfg.title || 'JUDUL PROMO KAMU', cardW - Math.round(90 * scale)).slice(0, 3);
    hLines.forEach((ln) => {
      ctx.fillText(ln, cx, curY);
      curY += Math.round(hSize * 1.12);
    });

    // Accent bar
    curY += Math.round(12 * scale);
    drawRoundedRect(ctx, cx - Math.round(65 * scale), curY, Math.round(130 * scale), Math.round(6 * scale), 3);
    ctx.fillStyle = accent;
    ctx.fill();
    curY += Math.round(28 * scale);

    // 6. Subtitle
    const sSize = Math.round(30 * scale * (cfg.ratio === 'ppt' ? 0.85 : 1));
    ctx.font = `500 ${sSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = subCol;
    const sLines = wrapLines(ctx, cfg.sub || '', cardW - Math.round(110 * scale)).slice(0, 3);
    sLines.forEach((ln) => {
      ctx.fillText(ln, cx, curY);
      curY += Math.round(sSize * 1.38);
    });

    // 7. CTA Pill at bottom of card
    const ctaH = Math.round(74 * scale);
    const ctaW = Math.min(cardW - Math.round(96 * scale), Math.round(720 * scale));
    const ctaY = cardY + cardH - ctaH - Math.round(58 * scale);
    if (cfg.cta) {
      drawRoundedRect(ctx, cx - ctaW / 2, ctaY, ctaW, ctaH, Math.round(18 * scale));
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.font = `800 ${Math.round(27 * scale)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = ['#FACC15', '#EAB308', '#D4AF37', '#A3E635', '#F59E0B'].includes(accent.toUpperCase()) ? '#0f172a' : '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 42), cx, ctaY + ctaH / 2 + 1);
    }

    // 8. Brand Handle Footer
    if (cfg.brand) {
      ctx.font = `700 ${Math.round(21 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = subCol;
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.brand, cx, cardY + cardH - Math.round(26 * scale));
    }

    // 9. Protective Preview Watermark (vanishes automatically once paid!)
    if (!cfg.unlocked) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.42);
      ctx.font = `800 ${Math.round(48 * scale)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = isLight ? 'rgba(15,23,42,0.11)' : 'rgba(255,255,255,0.13)';
      ctx.textAlign = 'center';
      ctx.fillText('KAZEPLAY STUDIO PREVIEW', 0, -Math.round(150 * scale));
      ctx.fillText('KAZEPLAY STUDIO PREVIEW', 0, Math.round(180 * scale));
      ctx.restore();
    }
  }

  // Generate real deployable single-file HTML for the 3 Website Templates using the buyer's live edits!
  function buildEditableWebsiteHTML(sku, wcfg) {
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const name = esc(wcfg.siteName || 'Kedai Kopi Nusantara');
    const tag = esc(wcfg.tagline || 'Produk berkualitas tinggi — langsung pesan cepat via WhatsApp.');
    const wa = String(wcfg.whatsapp || '6281234567890').replace(/[^0-9]/g, '') || '6281234567890';
    const acc = esc(wcfg.accent || '#0F766E');
    const items = [
      { n: esc(wcfg.item1 || 'Paket Best Seller A'), p: esc(wcfg.price1 || 'Rp 18.000') },
      { n: esc(wcfg.item2 || 'Paket Favorit B'), p: esc(wcfg.price2 || 'Rp 24.000') },
      { n: esc(wcfg.item3 || 'Paket Komplit Hemat'), p: esc(wcfg.price3 || 'Rp 35.000') },
    ];
    const dark = sku === 'PACK_WEB_ESPORTS_HUB';
    const bg = dark ? '#09090b' : '#faf9f6';
    const card = dark ? '#18181b' : '#ffffff';
    const fg = dark ? '#ffffff' : '#0f172a';
    const mut = dark ? '#a1a1aa' : '#475569';
    const bdr = dark ? '#27272a' : '#e2e8f0';
    return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name}</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui,-apple-system,sans-serif;background:${bg};color:${fg};line-height:1.55}.wrap{max-width:920px;margin:0 auto;padding:28px 18px 70px}.hero{background:${acc};color:#fff;border-radius:22px;padding:34px 26px;margin-bottom:22px}.hero h1{font-size:32px;line-height:1.15;margin-bottom:8px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}.card{background:${card};border:1px solid ${bdr};border-radius:16px;padding:18px;display:flex;flex-direction:column;justify-content:space-between;gap:12px}.price{font-size:20px;font-weight:800;color:${acc}}.btn{display:inline-block;background:${acc};color:#fff;text-decoration:none;font-weight:800;padding:11px 16px;border-radius:10px;text-align:center}</style></head>
<body><div class="wrap"><div class="hero"><div style="font-size:11px;font-weight:800;letter-spacing:1px;opacity:.9;margin-bottom:6px;">OFFICIAL WEBSITE • INSTANT WHATSAPP</div><h1>${name}</h1><p style="opacity:.92;margin-bottom:16px;">${tag}</p><a class="btn" style="background:#fff;color:${acc};" href="https://wa.me/${wa}?text=${encodeURIComponent('Halo ' + wcfg.siteName + ', saya tertarik info & pemesanan!')}" target="_blank">Hubungi via WhatsApp ↗</a></div>
<div class="grid">${items.map((it) => `<div class="card"><div><h3 style="margin-bottom:4px;">${it.n}</h3><p style="font-size:13px;color:${mut};">Siap pesan langsung tanpa antre.</p></div><div><div class="price" style="margin-bottom:10px;">${it.p}</div><a class="btn" style="display:block;" href="https://wa.me/${wa}?text=${encodeURIComponent('Halo ' + wcfg.siteName + ', saya mau pesan ' + it.n)}" target="_blank">Pesan via WA</a></div></div>`).join('')}</div></div></body></html>`;
  }

  return { DEFAULTS, RATIOS, renderToCanvas, buildEditableWebsiteHTML };
})();
