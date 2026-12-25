// KazePlay Canva-Native Multi-Layer Exporter (.PPTX OOXML + Multi-Layer Vector .SVG)
// Generates 100% genuine separate editable layers (background photo, shapes, hairlines,
// buttons, and live editable text boxes) so buyers can upload ANY of the 37 designs
// directly to canva.com (or PowerPoint / Google Slides / Figma) and edit every word freely!

(function (root) {
  const KazeCanvaExporter = (function () {
  // === PURE-JS PKZIP STORE BUILDER WITH CRC32 ===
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

  function buildZipBlob(files, mime) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    for (const f of files) {
      const nameBytes = enc.encode(f.name);
      const data = f.bytes instanceof Uint8Array ? f.bytes : enc.encode(String(f.bytes || ''));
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
    return new Blob([...localParts, ...centralParts, eocd], {
      type: mime || 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    });
  }

  function xmlEsc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function cleanHex(hex, fallback) {
    const m = String(hex || '').replace('#', '').trim().toUpperCase();
    return /^[0-9A-F]{6}$/.test(m) ? m : (fallback || '0E0E10');
  }

  function canvaFont(style) {
    if (style === 'serif') return 'Playfair Display';
    if (style === 'impact') return 'Montserrat';
    if (style === 'mono') return 'Space Mono';
    return 'Plus Jakarta Sans';
  }

  const EMU_SIZES = {
    feed: { cx: 10287000, cy: 10287000, w: 1080, h: 1080 },
    story: { cx: 6858000, cy: 12192000, w: 1080, h: 1920 },
    poster: { cx: 8572500, cy: 11430000, w: 1080, h: 1440 },
    ppt: { cx: 12192000, cy: 6858000, w: 1280, h: 720 },
  };

  function dataUrlToBytes(dataUrl) {
    if (!dataUrl || !dataUrl.includes(',')) return null;
    const b64 = dataUrl.split(',')[1];
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }

  function rasterizeCoverJpegDataUrl(img, W, H, light) {
    if (typeof document === 'undefined' || !img) return '';
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = light ? '#FAF9F6' : '#0E0E10';
    ctx.fillRect(0, 0, W, H);
    const ir = img.width / img.height;
    const cr = W / H;
    let sw = img.width, sh = img.height, sx = 0, sy = 0;
    if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; }
    else { sh = img.width / cr; sy = (img.height - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    return HTMLCanvasElement.prototype.toDataURL.call(c, 'image/jpeg', 0.9);
  }

  function rasterizeLogoPngDataUrl(img) {
    if (typeof document === 'undefined' || !img) return '';
    const maxDim = 480;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return HTMLCanvasElement.prototype.toDataURL.call(c, 'image/png');
  }

  // Build normalized semantic layer list shared by BOTH .PPTX and multi-layer .SVG exporters!
  function buildSemanticLayers(cfg) {
    const arch = cfg.archetype || 'editorial_event';
    const isLight = Boolean(cfg.light);
    const acc = cleanHex(cfg.accent, 'B5945B');
    const title = String(cfg.title || 'JUDUL UTAMA').trim();
    const badge = String(cfg.badge || 'KAZEPLAY EDITION').trim().toUpperCase();
    const sub = String(cfg.sub || '').trim();
    const cta = String(cfg.cta || 'HUBUNGI SEKARANG').trim().toUpperCase();
    const brand = String(cfg.brand || 'KAZEPLAY').trim().toUpperCase();
    const fontName = canvaFont(cfg.font || 'serif');
    const monoName = canvaFont('mono');
    const sansName = canvaFont('clean');
    const layers = [];

    const addRect = (x, y, w, h, fill, alpha, stroke, strokeW, geom) => {
      layers.push({ kind: 'rect', x, y, w, h, fill: fill ? cleanHex(fill) : '', alpha: alpha == null ? 1 : alpha, stroke: stroke ? cleanHex(stroke) : '', strokeW: strokeW || 1.5, geom: geom || 'rect' });
    };
    const addText = (x, y, w, h, text, opts) => {
      layers.push({
        kind: 'text', x, y, w, h, text: String(text || ''),
        color: cleanHex(opts.color, '141416'),
        sizePt: opts.sizePt || 24,
        font: opts.font || sansName,
        bold: Boolean(opts.bold),
        italic: Boolean(opts.italic),
        align: opts.align || 'left',
        valign: opts.valign || 't',
      });
    };

    if (arch === 'wedding_invite') {
      const bgCard = isLight ? 'FAF7F0' : '0D100F';
      const fg = isLight ? '231C15' : 'FAF6EE';
      const mut = isLight ? '695B4B' : 'C8C1B4';
      addRect(0.09, 0.11, 0.82, 0.78, bgCard, 0.93, 'B5945B', 1.8);
      addRect(0.115, 0.135, 0.77, 0.73, '', 0, 'B5945B', 1.0);
      addRect(0.44, 0.175, 0.12, 0.085, '', 0, 'B5945B', 1.4, 'ellipse');
      addText(0.42, 0.185, 0.16, 0.065, String(cfg.monogram || 'D · R').replace(/♡/g, 'K · P'), { color: 'B5945B', sizePt: 20, font: 'Playfair Display', italic: true, align: 'center', valign: 'ctr' });
      addText(0.15, 0.28, 0.70, 0.045, badge, { color: 'B5945B', sizePt: 11, font: monoName, bold: true, align: 'center' });
      addText(0.14, 0.33, 0.72, 0.18, title, { color: fg, sizePt: 46, font: 'Playfair Display', italic: true, align: 'center' });
      addRect(0.22, 0.54, 0.56, 0.002, 'B5945B', 0.65);
      const parts = sub.split('•').map((s) => s.trim()).filter(Boolean);
      addText(0.16, 0.56, 0.68, 0.05, (parts[0] || 'MINGGU · 25 MEI 2027').toUpperCase(), { color: fg, sizePt: 14, font: monoName, bold: true, align: 'center' });
      addText(0.16, 0.615, 0.68, 0.07, parts.slice(1).join(' · ') || '09.00 – 13.00 WIB · Ballroom Nusantara', { color: mut, sizePt: 14, font: sansName, align: 'center' });
      addRect(0.22, 0.695, 0.56, 0.002, 'B5945B', 0.65);
      addRect(0.24, 0.74, 0.52, 0.062, isLight ? '1C1917' : 'FAF6EE', 1);
      addText(0.24, 0.74, 0.52, 0.062, cta, { color: isLight ? 'FAF7F0' : '0E0E10', sizePt: 12, font: monoName, bold: true, align: 'center', valign: 'ctr' });
      addText(0.15, 0.82, 0.70, 0.04, brand, { color: mut, sizePt: 10.5, font: monoName, align: 'center' });
      return { layers, useBgPhoto: true, bgBase: bgCard };
    }

    if (arch === 'menu_pricelist') {
      const cardCol = isLight ? 'FAF8F2' : '0E0D0C';
      const fg = isLight ? '141311' : 'FAF4EA';
      const mut = isLight ? '6E6B64' : 'B6A896';
      const prCol = isLight ? '8F6B2E' : 'D4B886';
      addRect(0.07, 0.09, 0.86, 0.82, cardCol, 0.92, prCol, 1.5);
      addText(0.12, 0.135, 0.76, 0.04, badge, { color: prCol, sizePt: 11, font: monoName, bold: true });
      addText(0.12, 0.18, 0.76, 0.13, title, { color: fg, sizePt: 40, font: 'Playfair Display' });
      addRect(0.12, 0.325, 0.76, 0.002, prCol, 0.7);
      const rawItems = sub.split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 4);
      const rows = rawItems.length ? rawItems : ['Signature Item | Rp 24.000', 'Artisan Matcha | Rp 26.000', 'Warm Pastry | Rp 22.000'];
      rows.forEach((row, i) => {
        const sp = row.split('|');
        const y = 0.365 + i * 0.095;
        addText(0.12, y, 0.52, 0.06, (sp[0] || row).trim(), { color: fg, sizePt: 17, font: sansName, bold: true });
        addText(0.64, y, 0.24, 0.06, (sp[1] || 'Tersedia').trim(), { color: prCol, sizePt: 16, font: monoName, bold: true, align: 'right' });
        addRect(0.12, y + 0.072, 0.76, 0.0015, fg, 0.18);
      });
      addRect(0.12, 0.77, 0.76, 0.065, isLight ? '141311' : 'FAF4EA', 1);
      addText(0.12, 0.77, 0.76, 0.065, cta, { color: isLight ? 'FAF4EA' : '141311', sizePt: 13, font: monoName, bold: true, align: 'center', valign: 'ctr' });
      addText(0.12, 0.85, 0.76, 0.04, brand, { color: mut, sizePt: 10.5, font: monoName, align: 'center' });
      return { layers, useBgPhoto: true, bgBase: cardCol };
    }

    if (arch === 'cv_ats') {
      addRect(0, 0, 1, 1, 'E6E2D9', 1);
      addRect(0.045, 0.045, 0.91, 0.91, 'FAF9F5', 1, 'CFC8BC', 1.2);
      addText(0.09, 0.085, 0.82, 0.035, badge, { color: '8F6B2E', sizePt: 10.5, font: monoName, bold: true });
      addText(0.09, 0.12, 0.82, 0.085, title.replace(/\n/g, ' '), { color: '111112', sizePt: 36, font: 'Playfair Display' });
      addText(0.09, 0.21, 0.82, 0.045, sub, { color: '57534E', sizePt: 13, font: sansName });
      addRect(0.09, 0.265, 0.82, 0.003, '111112', 1);
      addText(0.09, 0.29, 0.82, 0.035, '01 / RINGKASAN PROFIL', { color: '8F6B2E', sizePt: 10.5, font: monoName, bold: true });
      addText(0.09, 0.33, 0.82, 0.09, 'Profesional adaptif dengan rekam jejak terukur di strategi merek, pemasaran digital, dan otomasi operasional. Siap berkontribusi langsung dalam tim.', { color: '3F3D39', sizePt: 12.5, font: sansName });
      addText(0.09, 0.44, 0.82, 0.035, '02 / PENGALAMAN & PENCAPAIAN', { color: '8F6B2E', sizePt: 10.5, font: monoName, bold: true });
      addText(0.09, 0.48, 0.82, 0.13, 'Lead Brand Strategist — Studio Lokal (2025 – Sekarang)\n• Menyusun sistem visual editorial & menaikkan konversi +65%.\nOperations & Growth — Nusantara Co. (2023 – 2025)\n• Merapikan laporan performa bulanan & database 1.200+ mitra.', { color: '111112', sizePt: 12.5, font: sansName });
      addText(0.09, 0.64, 0.82, 0.035, '03 / PENDIDIKAN & KOMPETENSI', { color: '8F6B2E', sizePt: 10.5, font: monoName, bold: true });
      addText(0.09, 0.68, 0.82, 0.055, 'S1 Sistem Informasi — Universitas Nusantara (IPK 3.86)', { color: '111112', sizePt: 13.5, font: sansName, bold: true });
      addText(0.09, 0.745, 0.82, 0.075, 'BRAND STRATEGY  ·  EDITORIAL DESIGN  ·  DATA ANALYTICS  ·  CAMPAIGN GROWTH  ·  UI / WEB SYSTEMS', { color: '57534E', sizePt: 10.5, font: monoName });
      addRect(0.09, 0.86, 0.82, 0.002, 'DDD7CB', 1);
      addText(0.09, 0.875, 0.52, 0.04, cta, { color: '6E6C68', sizePt: 10, font: monoName });
      addText(0.61, 0.875, 0.30, 0.04, brand, { color: '6E6C68', sizePt: 10, font: monoName, align: 'right' });
      return { layers, useBgPhoto: false, bgBase: 'E6E2D9' };
    }

    if (arch === 'budget_planner') {
      addRect(0, 0, 1, 1, 'EBE6DA', 1);
      addRect(0.05, 0.05, 0.90, 0.90, 'FBF9F3', 1, '2B2926', 1.5);
      addRect(0.82, 0.085, 0.085, 0.068, '', 0, '9F3A2C', 1.8);
      addText(0.82, 0.088, 0.085, 0.062, '2027\nA4', { color: '9F3A2C', sizePt: 10.5, font: monoName, bold: true, align: 'center', valign: 'ctr' });
      addText(0.09, 0.088, 0.70, 0.035, badge, { color: '1B4D3E', sizePt: 10.5, font: monoName, bold: true });
      addText(0.09, 0.125, 0.70, 0.09, title.replace(/\n/g, ' '), { color: '1D1C1A', sizePt: 34, font: 'Playfair Display' });
      const vals = sub.split(/[|•]/).map((x) => x.trim());
      addRect(0.09, 0.23, 0.82, 0.002, '2B2926', 1);
      [['PEMASUKAN', vals[0] || 'Rp 3.500.000', '1D1C1A'], ['PENGELUARAN', vals[1] || 'Rp 2.100.000', '1D1C1A'], ['TABUNGAN', vals[2] || 'Rp 1.400.000', '1B4D3E']].forEach(([l, v, c], i) => {
        const kx = 0.09 + i * 0.275;
        addText(kx, 0.25, 0.26, 0.03, l, { color: '6E6B64', sizePt: 9.5, font: monoName, bold: true });
        addText(kx, 0.285, 0.26, 0.06, v, { color: c, sizePt: 20, font: 'Playfair Display' });
      });
      addRect(0.09, 0.355, 0.82, 0.002, '2B2926', 1);
      [['01 · KEBUTUHAN HARIAN', '900.000  [ ✓ ]'], ['02 · KOS & INTERNET', '750.000  [ ✓ ]'], ['03 · TRANSPORTASI', '250.000  [ ✓ ]'], ['04 · DANA DARURAT 50/30/20', '1.000.000  [ ✓ ]'], ['05 · INVESTASI & SELF-REWARD', '400.000  [ ○ ]']].forEach(([l, v], i) => {
        const ry = 0.39 + i * 0.075;
        addText(0.09, ry, 0.54, 0.05, l, { color: '1D1C1A', sizePt: 12.5, font: monoName });
        addText(0.63, ry, 0.28, 0.05, v, { color: '1B4D3E', sizePt: 12.5, font: monoName, bold: true, align: 'right' });
        addRect(0.09, ry + 0.056, 0.82, 0.0015, 'C8C2B4', 1);
      });
      addText(0.09, 0.81, 0.82, 0.035, cta, { color: '1D1C1A', sizePt: 11, font: monoName, bold: true });
      addRect(0.09, 0.85, 0.82, 0.01, 'DDD7CB', 1);
      addRect(0.09, 0.85, 0.54, 0.01, '1B4D3E', 1);
      addText(0.09, 0.885, 0.82, 0.035, brand, { color: '6E6B64', sizePt: 10, font: monoName });
      return { layers, useBgPhoto: false, bgBase: 'EBE6DA' };
    }

    if (arch === 'worksheet') {
      addRect(0, 0, 1, 1, '23408E', 1);
      addRect(0.045, 0.045, 0.91, 0.91, 'F7F1E3', 1);
      addRect(0.045, 0.045, 0.03, 0.91, 'D94E34', 1);
      addText(0.11, 0.078, 0.44, 0.035, 'NAMA: ___________________', { color: '23408E', sizePt: 11, font: monoName, bold: true });
      addText(0.55, 0.078, 0.36, 0.035, 'TGL: ___________', { color: '23408E', sizePt: 11, font: monoName, bold: true, align: 'right' });
      addRect(0.11, 0.12, 0.80, 0.002, '18215C', 1);
      addText(0.11, 0.145, 0.80, 0.035, badge, { color: 'D94E34', sizePt: 11, font: monoName, bold: true });
      addText(0.11, 0.185, 0.80, 0.13, title.toUpperCase(), { color: '18215C', sizePt: 34, font: 'Montserrat', bold: true });
      addText(0.11, 0.32, 0.80, 0.06, sub, { color: '57534E', sizePt: 13.5, font: sansName });
      const lets = ['A', 'a', 'B', 'b', 'C', 'c'];
      const cols = ['D94E34', 'E5A92B', '23408E', '2E7D5B', 'D94E34', '23408E'];
      lets.forEach((ch, idx) => {
        const r = Math.floor(idx / 3), c = idx % 3;
        const bx = 0.11 + c * 0.273, by = 0.42 + r * 0.175;
        addRect(bx, by, 0.252, 0.15, 'FCF9F2', 1, 'C8C0AE', 1.4);
        addRect(bx, by, 0.022, 0.022, cols[idx], 1);
        addText(bx, by + 0.015, 0.252, 0.12, ch, { color: 'B4B0A8', sizePt: 48, font: 'Montserrat', bold: true, align: 'center', valign: 'ctr' });
      });
      addRect(0.11, 0.855, 0.80, 0.002, '18215C', 1);
      addText(0.11, 0.875, 0.45, 0.04, cta, { color: '18215C', sizePt: 11, font: monoName, bold: true });
      addText(0.56, 0.875, 0.35, 0.04, brand, { color: '57534E', sizePt: 11, font: monoName, align: 'right' });
      return { layers, useBgPhoto: false, bgBase: '23408E' };
    }

    if (arch === 'commerce_frame') {
      addRect(0, 0, 1, 1, 'E9E4DA', 1);
      addRect(0.04, 0.04, 0.92, 0.92, 'FAF8F3', 1, '1B1917', 1.5);
      addText(0.075, 0.058, 0.56, 0.04, badge, { color: '1B1917', sizePt: 11, font: monoName, bold: true });
      addText(0.64, 0.058, 0.285, 0.04, 'FREE SHIPPING · COD', { color: '8C6E3D', sizePt: 11, font: monoName, bold: true, align: 'right' });
      addRect(0.04, 0.108, 0.92, 0.002, '1B1917', 1);
      addRect(0.74, 0.15, 0.16, 0.09, '141416', 1, 'E5C685', 1.5);
      const pctMatch = title.match(/\d+%/);
      addText(0.74, 0.155, 0.16, 0.08, `${pctMatch ? '-' + pctMatch[0] : 'ARCHIVE'}\nFLAGSHIP`, { color: 'E5C685', sizePt: 12, font: monoName, bold: true, align: 'center', valign: 'ctr' });
      addRect(0.04, 0.79, 0.92, 0.002, '1B1917', 1);
      addText(0.075, 0.81, 0.54, 0.03, brand, { color: '8C6E3D', sizePt: 10, font: monoName, bold: true });
      addText(0.075, 0.84, 0.54, 0.09, title.replace(/\n/g, ' '), { color: '141416', sizePt: 30, font: 'Playfair Display' });
      addRect(0.64, 0.835, 0.285, 0.068, '141416', 1);
      addText(0.64, 0.835, 0.285, 0.068, cta, { color: 'FAF8F3', sizePt: 11, font: monoName, bold: true, align: 'center', valign: 'ctr' });
      return { layers, useBgPhoto: true, photoBox: { x: 0.075, y: 0.132, w: 0.85, h: 0.635 }, bgBase: 'E9E4DA' };
    }

    if (arch === 'esports_hud') {
      addRect(0, 0, 1, 1, '0B0B0D', 0.84);
      addRect(0, 0, 0.05, 1, 'D92D20', 1);
      addText(0, 0.06, 0.05, 0.24, 'K\nA\nZ\nE', { color: 'FFFFFF', sizePt: 14, font: monoName, bold: true, align: 'center' });
      addText(0.10, 0.055, 0.50, 0.035, 'KAZEPLAY BROADCAST // 2027', { color: 'A1A1AA', sizePt: 10.5, font: monoName, bold: true });
      addText(0.60, 0.055, 0.34, 0.035, '● LIVE DROP', { color: 'FAF9F6', sizePt: 10.5, font: monoName, bold: true, align: 'right' });
      addRect(0.10, 0.095, 0.84, 0.002, '27272C', 1);
      addRect(0.10, 0.15, 0.44, 0.045, 'D92D20', 1);
      addText(0.11, 0.15, 0.42, 0.045, badge, { color: 'FFFFFF', sizePt: 11, font: monoName, bold: true, valign: 'ctr' });
      addText(0.10, 0.22, 0.84, 0.24, title.toUpperCase(), { color: 'FFFFFF', sizePt: 46, font: 'Montserrat', bold: true });
      const vals = sub.split(/[|•]/).map((x) => x.trim());
      [['01 / PRIZE POOL', vals[0] || 'Rp 3.000.000'], ['02 / KUOTA SLOT', vals[1] || '32 TIM'], ['03 / BIAYA DAFTAR', vals[2] || 'Rp 25.000']].forEach(([l, v], i) => {
        const tx = 0.10 + i * 0.28;
        addRect(tx, 0.64, 0.27, 0.12, '141418', 0.9, '32323A', 1.2);
        addText(tx + 0.015, 0.655, 0.24, 0.035, l, { color: i === 0 ? 'D92D20' : '9E9C96', sizePt: 9.5, font: monoName, bold: true });
        addText(tx + 0.015, 0.695, 0.24, 0.055, v, { color: 'FFFFFF', sizePt: 17, font: sansName, bold: true });
      });
      addRect(0.10, 0.81, 0.84, 0.072, 'FAF9F6', 1);
      addText(0.10, 0.81, 0.84, 0.072, cta, { color: '0B0B0D', sizePt: 14, font: monoName, bold: true, align: 'center', valign: 'ctr' });
      addText(0.10, 0.91, 0.84, 0.035, brand, { color: '9E9C96', sizePt: 10.5, font: monoName });
      return { layers, useBgPhoto: true, bgBase: '0B0B0D' };
    }

    if (arch === 'proposal_deck') {
      const bgCol = isLight ? 'F3EFE6' : '0E1014';
      const fg = isLight ? '141416' : 'FAF8F4';
      const mut = isLight ? '57534E' : 'A8A59E';
      const aCol = isLight ? 'C84B31' : 'C8B082';
      addRect(0, 0, 1, 1, bgCol, 1);
      addText(0.07, 0.06, 0.60, 0.035, badge, { color: aCol, sizePt: 10.5, font: monoName, bold: true });
      addText(0.68, 0.06, 0.25, 0.035, 'SLIDE 01 / 08', { color: mut, sizePt: 10.5, font: monoName, align: 'right' });
      addRect(0.07, 0.105, 0.86, 0.002, fg, 0.85);
      addText(0.07, 0.15, 0.86, 0.20, title, { color: fg, sizePt: 42, font: 'Playfair Display' });
      const pts = sub.split('•').map((s) => s.trim()).filter(Boolean).slice(0, 3);
      (pts.length ? pts : ['Strategi & Analisa Utama', 'Data & Pencapaian', 'Rekomendasi Implementasi']).forEach((pt, i) => {
        const y = 0.40 + i * 0.13;
        addRect(0.07, y, 0.86, 0.002, fg, 0.2);
        addText(0.07, y + 0.02, 0.09, 0.08, `0${i + 1}`, { color: aCol, sizePt: 26, font: 'Playfair Display', italic: true });
        addText(0.17, y + 0.025, 0.76, 0.085, pt, { color: fg, sizePt: 16, font: sansName, bold: true });
      });
      addRect(0.07, 0.82, 0.86, 0.062, fg, 1);
      addText(0.07, 0.82, 0.86, 0.062, cta, { color: bgCol, sizePt: 12, font: monoName, bold: true, align: 'center', valign: 'ctr' });
      addText(0.07, 0.91, 0.86, 0.035, brand, { color: mut, sizePt: 10, font: monoName });
      return { layers, useBgPhoto: false, bgBase: bgCol };
    }

    if (arch === 'sultan_bundle') {
      addRect(0, 0, 1, 1, '090A0C', 0.62);
      addRect(0.055, 0.055, 0.89, 0.89, '', 0, 'D4B886', 1.2);
      addText(0.09, 0.085, 0.55, 0.035, 'KAZEPLAY · PRO PASS', { color: 'E8E3D8', sizePt: 11, font: monoName, bold: true });
      addText(0.65, 0.085, 0.26, 0.035, 'EDITION 2027', { color: 'D4B886', sizePt: 11, font: monoName, bold: true, align: 'right' });
      addText(0.58, 0.16, 0.34, 0.32, '30', { color: 'D4B886', sizePt: 140, font: 'Playfair Display', align: 'right' });
      addText(0.09, 0.54, 0.82, 0.035, badge, { color: 'D4B886', sizePt: 11, font: monoName, bold: true });
      addText(0.09, 0.585, 0.82, 0.16, title, { color: 'FAF8F3', sizePt: 44, font: 'Playfair Display' });
      addText(0.09, 0.75, 0.82, 0.07, sub, { color: 'D4D0C5', sizePt: 14, font: sansName });
      addRect(0.09, 0.84, 0.82, 0.002, 'D4B886', 0.45);
      addText(0.09, 0.86, 0.56, 0.06, cta, { color: 'FAF8F3', sizePt: 20, font: 'Playfair Display' });
      addText(0.65, 0.87, 0.26, 0.04, brand, { color: 'B8B3A8', sizePt: 10.5, font: monoName, align: 'right' });
      return { layers, useBgPhoto: true, bgBase: '090A0C' };
    }

    // Default Editorial Event / Thumbnail Creator (Cinema Full-Bleed or Kinfolk Light Gallery)
    if (isLight) {
      addRect(0, 0, 1, 1, 'F5F2EB', 1);
      addRect(0.045, 0.045, 0.91, 0.91, '', 0, 'D6CEBE', 1.2);
      addText(0.08, 0.075, 0.84, 0.035, badge, { color: acc, sizePt: 11, font: monoName, bold: true, align: 'right' });
      addText(0.08, 0.56, 0.84, 0.15, title, { color: '182A21', sizePt: 40, font: fontName, align: 'center' });
      addRect(0.42, 0.725, 0.16, 0.002, acc, 1);
      addText(0.10, 0.745, 0.80, 0.075, sub, { color: '5F6B62', sizePt: 14, font: sansName, align: 'center' });
      addRect(0.22, 0.835, 0.56, 0.06, '182A21', 1);
      addText(0.22, 0.835, 0.56, 0.06, cta, { color: 'F5F2EB', sizePt: 12, font: monoName, bold: true, align: 'center', valign: 'ctr' });
      addText(0.08, 0.91, 0.84, 0.035, brand, { color: '5F6B62', sizePt: 10, font: monoName, align: 'center' });
      return { layers, useBgPhoto: true, photoBox: { x: 0.08, y: 0.125, w: 0.84, h: 0.405 }, bgBase: 'F5F2EB' };
    }

    addRect(0, 0, 1, 1, '09090B', 0.52);
    addText(0.07, 0.065, 0.44, 0.035, arch === 'thumbnail_creator' ? '● REC  00:14:27:08' : 'KAZEPLAY · 2027', { color: arch === 'thumbnail_creator' ? 'EF4444' : 'E4E4E7', sizePt: 11, font: monoName, bold: true });
    addText(0.51, 0.065, 0.42, 0.035, badge, { color: 'E4E4E7', sizePt: 11, font: monoName, bold: true, align: 'right' });
    addText(0.07, 0.52, 0.86, 0.20, title, { color: 'FFFFFF', sizePt: 46, font: fontName, bold: cfg.font === 'impact' });
    addRect(0.07, 0.735, 0.86, 0.002, 'FFFFFF', 0.65);
    addText(0.07, 0.76, 0.56, 0.09, sub, { color: 'D4D4D8', sizePt: 15, font: sansName });
    addRect(0.65, 0.765, 0.28, 0.065, 'FFFFFF', 1);
    addText(0.65, 0.765, 0.28, 0.065, cta, { color: '09090B', sizePt: 11.5, font: monoName, bold: true, align: 'center', valign: 'ctr' });
    addText(0.07, 0.905, 0.86, 0.035, brand, { color: 'A1A1AA', sizePt: 10.5, font: monoName });
    return { layers, useBgPhoto: true, bgBase: '09090B' };
  }

  function makePptxShapeXml(id, name, x, y, w, h, fill, alpha, stroke, strokeW, geom) {
    const fillXml = fill
      ? `<a:solidFill><a:srgbClr val="${fill}">${alpha < 1 ? `<a:alpha val="${Math.round(alpha * 100000)}"/>` : ''}</a:srgbClr></a:solidFill>`
      : '<a:noFill/>';
    const lnXml = stroke
      ? `<a:ln w="${Math.round((strokeW || 1.5) * 12700)}"><a:solidFill><a:srgbClr val="${stroke}"/></a:solidFill></a:ln>`
      : '<a:ln><a:noFill/></a:ln>';
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${Math.max(12700, w)}" cy="${Math.max(12700, h)}"/></a:xfrm><a:prstGeom prst="${geom || 'rect'}"><a:avLst/></a:prstGeom>${fillXml}${lnXml}</p:spPr></p:sp>`;
  }

  function makePptxTextXml(id, name, x, y, w, h, layer) {
    const algn = layer.align === 'center' ? 'ctr' : (layer.align === 'right' ? 'r' : 'l');
    const anchor = layer.valign === 'ctr' ? 'ctr' : 't';
    const sz = Math.round((layer.sizePt || 20) * 100);
    const bAttr = layer.bold ? ' b="1"' : '';
    const iAttr = layer.italic ? ' i="1"' : '';
    const paras = String(layer.text || '').split('\n').map((ln) => (
      `<a:p><a:pPr algn="${algn}"/><a:r><a:rPr lang="id-ID" sz="${sz}"${bAttr}${iAttr} dirty="0"><a:solidFill><a:srgbClr val="${layer.color}"/></a:solidFill><a:latin typeface="${xmlEsc(layer.font)}"/><a:cs typeface="${xmlEsc(layer.font)}"/></a:rPr><a:t>${xmlEsc(ln)}</a:t></a:r></a:p>`
    )).join('');
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${Math.max(50000, w)}" cy="${Math.max(50000, h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square" anchor="${anchor}" lIns="36000" tIns="18000" rIns="36000" bIns="18000"/><a:lstStyle/>${paras}</p:txBody></p:sp>`;
  }

  function makePptxPicXml(id, name, rId, x, y, w, h) {
    return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="0"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
  }

  // Generate 100% Canva-Native Editable .PPTX Blob (every photo, shape & text is an editable layer!)
  function buildCanvaPptxBlob(cfg, bgImg, logoImg, exportSeal) {
    const dim = EMU_SIZES[cfg.ratio || 'feed'] || EMU_SIZES.feed;
    const { cx: CX, cy: CY, w: W, h: H } = dim;
    const built = buildSemanticLayers(cfg);
    const bgDataUrl = built.useBgPhoto ? rasterizeCoverJpegDataUrl(bgImg, W, H, Boolean(cfg.light)) : '';
    const bgBytes = dataUrlToBytes(bgDataUrl);
    const logoDataUrl = logoImg ? rasterizeLogoPngDataUrl(logoImg) : '';
    const logoBytes = dataUrlToBytes(logoDataUrl);

    let shapeId = 2;
    const spTreeItems = [];
    const slideRels = [
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>',
    ];

    // Layer 1: Separate Editable Background Photo (placed cleanly behind overlays or inside photoBox)
    const pBox = built.photoBox || { x: 0, y: 0, w: 1, h: 1 };
    if (bgBytes && !built.photoBox) {
      slideRels.push('<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/bg.jpg"/>');
      spTreeItems.push(makePptxPicXml(shapeId++, 'Background Photo (Ganti di Canva)', 'rId2', 0, 0, CX, CY));
    }

    // Layer 2..N: Native Editable Shapes, Frames & Text Boxes
    let bgInserted = !built.photoBox;
    built.layers.forEach((ly, idx) => {
      if (!bgInserted && bgBytes && idx === 2) {
        slideRels.push('<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/bg.jpg"/>');
        spTreeItems.push(makePptxPicXml(
          shapeId++, 'Featured Photo (Ganti di Canva)', 'rId2',
          Math.round(pBox.x * CX), Math.round(pBox.y * CY),
          Math.round(pBox.w * CX), Math.round(pBox.h * CY)
        ));
        bgInserted = true;
      }
      const x = Math.round(ly.x * CX), y = Math.round(ly.y * CY);
      const w = Math.round(ly.w * CX), h = Math.round(ly.h * CY);
      if (ly.kind === 'rect') {
        spTreeItems.push(makePptxShapeXml(shapeId++, `Shape ${idx + 1}`, x, y, w, h, ly.fill, ly.alpha, ly.stroke, ly.strokeW, ly.geom));
      } else {
        spTreeItems.push(makePptxTextXml(shapeId++, `Editable Text ${idx + 1}`, x, y, w, h, ly));
      }
    });
    if (!bgInserted && bgBytes) {
      slideRels.push('<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/bg.jpg"/>');
      spTreeItems.push(makePptxPicXml(
        shapeId++, 'Featured Photo (Ganti di Canva)', 'rId2',
        Math.round(pBox.x * CX), Math.round(pBox.y * CY),
        Math.round(pBox.w * CX), Math.round(pBox.h * CY)
      ));
    }

    // Optional Separate Editable Logo Layer
    if (logoBytes) {
      const rIdLogo = bgBytes ? 'rId3' : 'rId2';
      slideRels.push(`<Relationship Id="${rIdLogo}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/>`);
      const lw = Math.round(CX * 0.16);
      const lh = Math.round(lw * ((logoImg && logoImg.height ? logoImg.height : 1) / (logoImg && logoImg.width ? logoImg.width : 1)));
      spTreeItems.push(makePptxPicXml(shapeId++, 'Brand Logo', rIdLogo, Math.round(CX * 0.78), Math.round(CY * 0.05), lw, Math.min(lh, Math.round(CY * 0.16))));
    }

    const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="${cleanHex(built.bgBase, '0E0E10')}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${spTreeItems.join('\n      ')}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

    const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>${xmlEsc(cfg.title || 'KazePlay Canva Design')}</dc:title>
  <dc:creator>KazePlay Studio</dc:creator>
  <dc:subject>KazePlay Verified Commercial License: ${xmlEsc(exportSeal || 'KP-VERIFIED')}</dc:subject>
</cp:coreProperties>`;

    const presXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst>
  <p:sldSz cx="${CX}" cy="${CY}" type="custom"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

    const presRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
</Relationships>`;

    const masterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`;

    const masterRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;

    const layoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`;

    const layoutRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;

    const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="KazePlay">
  <a:themeElements>
    <a:clrScheme name="KazePlay">
      <a:dk1><a:srgbClr val="0E0E10"/></a:dk1><a:lt1><a:srgbClr val="FAF9F6"/></a:lt1>
      <a:dk2><a:srgbClr val="2C2B29"/></a:dk2><a:lt2><a:srgbClr val="F2EFE9"/></a:lt2>
      <a:accent1><a:srgbClr val="9A7640"/></a:accent1><a:accent2><a:srgbClr val="D92D20"/></a:accent2>
      <a:accent3><a:srgbClr val="1B4D3E"/></a:accent3><a:accent4><a:srgbClr val="23408E"/></a:accent4>
      <a:accent5><a:srgbClr val="6E6C68"/></a:accent5><a:accent6><a:srgbClr val="D4B886"/></a:accent6>
      <a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="KazePlay">
      <a:majorFont><a:latin typeface="Playfair Display"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="Plus Jakarta Sans"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="KazePlay">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;

    const files = [
      { name: '[Content_Types].xml', bytes: contentTypes },
      { name: '_rels/.rels', bytes: rootRels },
      { name: 'docProps/core.xml', bytes: coreXml },
      { name: 'ppt/presentation.xml', bytes: presXml },
      { name: 'ppt/_rels/presentation.xml.rels', bytes: presRels },
      { name: 'ppt/theme/theme1.xml', bytes: themeXml },
      { name: 'ppt/slideMasters/slideMaster1.xml', bytes: masterXml },
      { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', bytes: masterRels },
      { name: 'ppt/slideLayouts/slideLayout1.xml', bytes: layoutXml },
      { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', bytes: layoutRels },
      { name: 'ppt/slides/slide1.xml', bytes: slideXml },
      { name: 'ppt/slides/_rels/slide1.xml.rels', bytes: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${slideRels.join('')}</Relationships>` },
    ];
    if (bgBytes) files.push({ name: 'ppt/media/bg.jpg', bytes: bgBytes });
    if (logoBytes) files.push({ name: 'ppt/media/logo.png', bytes: logoBytes });

    return buildZipBlob(files);
  }

  // Generate TRUE Multi-Slide Canva-Native Editable .PPTX (e.g. 7-Slide Editorial Carousel!)
  function buildMultiSlideCanvaPptxBlob(slidesArray, ratioKey, exportSeal) {
    const dim = EMU_SIZES[ratioKey || 'feed'] || EMU_SIZES.feed;
    const { cx: CX, cy: CY } = dim;
    const list = (Array.isArray(slidesArray) && slidesArray.length ? slidesArray : [{ title: 'Slide 1', body: '' }]).slice(0, 15);

    const files = [];
    const slideOverrides = [];
    const presSlideIds = [];
    const presSlideRels = [];

    const layoutRelXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/></Relationships>';

    list.forEach((sl, idx) => {
      const n = idx + 1;
      const bgHex = cleanHex(sl.bg || (idx % 2 === 0 ? '0E0E10' : 'FAF9F6'));
      const fgHex = cleanHex(sl.fg || (idx % 2 === 0 ? 'FAF9F6' : '0E0E10'));
      const accHex = cleanHex(sl.accent || 'D4B886');
      const mutHex = cleanHex(sl.muted || (idx % 2 === 0 ? 'A8A59E' : '6E6C68'));
      const kicker = String(sl.kicker || `SLIDE 0${n} / 0${list.length}`).toUpperCase();
      const title = String(sl.title || `Poin Utama ${n}`);
      const body = String(sl.body || '');
      const footer = String(sl.footer || '');

      let sid = 2;
      const items = [];
      // Subtle outer editorial frame
      items.push(makePptxShapeXml(sid++, 'Frame', Math.round(0.05 * CX), Math.round(0.05 * CY), Math.round(0.90 * CX), Math.round(0.90 * CY), '', 0, accHex, 1.2, 'rect'));
      // Top kicker + slide index
      items.push(makePptxTextXml(sid++, 'Kicker', Math.round(0.09 * CX), Math.round(0.09 * CY), Math.round(0.58 * CX), Math.round(0.05 * CY), { text: kicker, color: accHex, sizePt: 11, font: 'Space Mono', bold: true, align: 'left', valign: 't' }));
      items.push(makePptxTextXml(sid++, 'SlideNum', Math.round(0.70 * CX), Math.round(0.09 * CY), Math.round(0.21 * CX), Math.round(0.05 * CY), { text: `0${n} / 0${list.length}`, color: mutHex, sizePt: 11, font: 'Space Mono', bold: true, align: 'right', valign: 't' }));
      // Divider rule
      items.push(makePptxShapeXml(sid++, 'TopRule', Math.round(0.09 * CX), Math.round(0.145 * CY), Math.round(0.82 * CX), Math.round(0.002 * CY), accHex, 0.55, '', 0, 'rect'));
      // Giant Ghost Number on content slides
      if (idx > 0 && idx < list.length - 1) {
        items.push(makePptxTextXml(sid++, 'BigNum', Math.round(0.09 * CX), Math.round(0.18 * CY), Math.round(0.24 * CX), Math.round(0.14 * CY), { text: `0${idx}`, color: accHex, sizePt: 58, font: 'Playfair Display', italic: true, align: 'left', valign: 't' }));
      }
      // Headline
      const titleY = idx === 0 ? 0.27 : (idx === list.length - 1 ? 0.28 : 0.34);
      items.push(makePptxTextXml(sid++, 'Headline', Math.round(0.09 * CX), Math.round(titleY * CY), Math.round(0.82 * CX), Math.round(0.26 * CY), { text: title, color: fgHex, sizePt: idx === 0 ? 44 : 34, font: 'Playfair Display', bold: false, italic: idx === 0, align: 'left', valign: 't' }));
      // Body Copy
      items.push(makePptxTextXml(sid++, 'BodyCopy', Math.round(0.09 * CX), Math.round((titleY + 0.27) * CY), Math.round(0.82 * CX), Math.round(0.24 * CY), { text: body, color: mutHex, sizePt: 16, font: 'Plus Jakarta Sans', bold: false, align: 'left', valign: 't' }));
      // Footer line & brand handle
      items.push(makePptxShapeXml(sid++, 'BotRule', Math.round(0.09 * CX), Math.round(0.855 * CY), Math.round(0.82 * CX), Math.round(0.002 * CY), mutHex, 0.35, '', 0, 'rect'));
      items.push(makePptxTextXml(sid++, 'FooterLeft', Math.round(0.09 * CX), Math.round(0.875 * CY), Math.round(0.54 * CX), Math.round(0.045 * CY), { text: footer, color: mutHex, sizePt: 10.5, font: 'Space Mono', bold: true, align: 'left', valign: 't' }));
      items.push(makePptxTextXml(sid++, 'SwipeHint', Math.round(0.65 * CX), Math.round(0.875 * CY), Math.round(0.26 * CX), Math.round(0.045 * CY), { text: idx < list.length - 1 ? 'SWIPE →' : 'SAVE & SHARE ↗', color: accHex, sizePt: 10.5, font: 'Space Mono', bold: true, align: 'right', valign: 't' }));

      const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="${bgHex}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${items.join('\n      ')}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;

      files.push({ name: `ppt/slides/slide${n}.xml`, bytes: slideXml });
      files.push({ name: `ppt/slides/_rels/slide${n}.xml.rels`, bytes: layoutRelXml });
      slideOverrides.push(`  <Override PartName="/ppt/slides/slide${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`);
      const rId = `rId${n + 2}`;
      presSlideIds.push(`<p:sldId id="${255 + n}" r:id="${rId}"/>`);
      presSlideRels.push(`  <Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${n}.xml"/>`);
    });

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
${slideOverrides.join('\n')}
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

    const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>${xmlEsc(list[0].title || 'KazePlay Carousel Deck')}</dc:title>
  <dc:creator>${exportSeal === 'WHITELABEL' ? 'Editorial Studio' : 'KazePlay Studio'}</dc:creator>
  <dc:subject>Multi-Slide Canva Editable Deck (${xmlEsc(exportSeal || 'KP-VERIFIED')})</dc:subject>
</cp:coreProperties>`;

    const presXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${presSlideIds.join('')}</p:sldIdLst>
  <p:sldSz cx="${CX}" cy="${CY}" type="custom"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

    const presRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
${presSlideRels.join('\n')}
</Relationships>`;

    const masterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`;
    const masterRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>`;
    const layoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
    const layoutRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`;
    const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="KazePlay"><a:themeElements><a:clrScheme name="KazePlay"><a:dk1><a:srgbClr val="0E0E10"/></a:dk1><a:lt1><a:srgbClr val="FAF9F6"/></a:lt1><a:dk2><a:srgbClr val="2C2B29"/></a:dk2><a:lt2><a:srgbClr val="F2EFE9"/></a:lt2><a:accent1><a:srgbClr val="9A7640"/></a:accent1><a:accent2><a:srgbClr val="D92D20"/></a:accent2><a:accent3><a:srgbClr val="1B4D3E"/></a:accent3><a:accent4><a:srgbClr val="23408E"/></a:accent4><a:accent5><a:srgbClr val="6E6C68"/></a:accent5><a:accent6><a:srgbClr val="D4B886"/></a:accent6><a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme><a:fontScheme name="KazePlay"><a:majorFont><a:latin typeface="Playfair Display"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Plus Jakarta Sans"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="KazePlay"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

    return buildZipBlob([
      { name: '[Content_Types].xml', bytes: contentTypes },
      { name: '_rels/.rels', bytes: rootRels },
      { name: 'docProps/core.xml', bytes: coreXml },
      { name: 'ppt/presentation.xml', bytes: presXml },
      { name: 'ppt/_rels/presentation.xml.rels', bytes: presRels },
      { name: 'ppt/theme/theme1.xml', bytes: themeXml },
      { name: 'ppt/slideMasters/slideMaster1.xml', bytes: masterXml },
      { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', bytes: masterRels },
      { name: 'ppt/slideLayouts/slideLayout1.xml', bytes: layoutXml },
      { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', bytes: layoutRels },
      ...files,
    ]);
  }

  // Generate TRUE Multi-Layer Editable Vector SVG (Separate Background Photo + Vector Shapes + Live Text Nodes!)
  function buildMultiLayerSvgBlob(cfg, bgImg, logoImg, exportSeal) {
    const dim = EMU_SIZES[cfg.ratio || 'feed'] || EMU_SIZES.feed;
    const W = dim.w, H = dim.h;
    const built = buildSemanticLayers(cfg);
    const bgDataUrl = built.useBgPhoto ? rasterizeCoverJpegDataUrl(bgImg, W, H, Boolean(cfg.light)) : '';
    const logoDataUrl = logoImg ? rasterizeLogoPngDataUrl(logoImg) : '';
    const pBox = built.photoBox || { x: 0, y: 0, w: 1, h: 1 };

    const shapeNodes = [];
    const textNodes = [];
    built.layers.forEach((ly) => {
      const x = Math.round(ly.x * W), y = Math.round(ly.y * H);
      const w = Math.max(1, Math.round(ly.w * W)), h = Math.max(1, Math.round(ly.h * H));
      if (ly.kind === 'rect') {
        const fill = ly.fill ? `#${ly.fill}` : 'none';
        const stroke = ly.stroke ? `#${ly.stroke}` : 'none';
        if (ly.geom === 'ellipse') {
          shapeNodes.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" fill-opacity="${ly.alpha}" stroke="${stroke}" stroke-width="${ly.strokeW}"/>`);
        } else {
          shapeNodes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" fill-opacity="${ly.alpha}" stroke="${stroke}" stroke-width="${ly.strokeW}"/>`);
        }
      } else {
        const pxSz = Math.round((ly.sizePt || 20) * (W / 720));
        const anchor = ly.align === 'center' ? 'middle' : (ly.align === 'right' ? 'end' : 'start');
        const tx = ly.align === 'center' ? x + w / 2 : (ly.align === 'right' ? x + w : x);
        const lines = String(ly.text || '').split('\n');
        const baseY = ly.valign === 'ctr' ? y + h / 2 - ((lines.length - 1) * pxSz * 0.55) : y + pxSz;
        const tspans = lines.map((ln, li) => `<tspan x="${tx}" dy="${li === 0 ? 0 : Math.round(pxSz * 1.18)}">${xmlEsc(ln)}</tspan>`).join('');
        textNodes.push(`<text x="${tx}" y="${Math.round(baseY)}" fill="#${ly.color}" font-family="${xmlEsc(ly.font)}, sans-serif" font-size="${pxSz}" font-weight="${ly.bold ? 700 : 400}" font-style="${ly.italic ? 'italic' : 'normal'}" text-anchor="${anchor}">${tspans}</text>`);
      }
    });

    const bgTag = bgDataUrl
      ? `<image href="${bgDataUrl}" x="${Math.round(pBox.x * W)}" y="${Math.round(pBox.y * H)}" width="${Math.round(pBox.w * W)}" height="${Math.round(pBox.h * H)}" preserveAspectRatio="xMidYMid slice"/>`
      : '';
    const logoTag = logoDataUrl
      ? `<image href="${logoDataUrl}" x="${Math.round(W * 0.78)}" y="${Math.round(H * 0.05)}" width="${Math.round(W * 0.16)}" height="${Math.round(W * 0.16)}" preserveAspectRatio="xMidYMid meet"/>`
      : '';

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<!-- KazePlay Verified Commercial License: ${xmlEsc(exportSeal || 'KP-VERIFIED')} | Multi-Layer Editable Vector -->
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <title>${xmlEsc(cfg.title || 'KazePlay Design')}</title>
  <g id="layer-background">
    <rect width="${W}" height="${H}" fill="#${cleanHex(built.bgBase, '0E0E10')}"/>
    ${!built.photoBox ? bgTag : ''}
  </g>
  <g id="layer-shapes">
    ${shapeNodes.join('\n    ')}
    ${built.photoBox ? bgTag : ''}
  </g>
  <g id="layer-typography">
    ${textNodes.join('\n    ')}
  </g>
  ${logoTag ? `<g id="layer-logo">${logoTag}</g>` : ''}
</svg>`;
    return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  }

  return { buildCanvaPptxBlob, buildMultiSlideCanvaPptxBlob, buildMultiLayerSvgBlob, buildSemanticLayers };
  })();
  root.KazeCanvaExporter = KazeCanvaExporter;
  if (typeof module !== 'undefined' && module.exports) module.exports = KazeCanvaExporter;
})(typeof window !== 'undefined' ? window : globalThis);
