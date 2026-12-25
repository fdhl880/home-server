// KazePlay Canva-Native Multi-Layer Exporter (.PPTX OOXML + Multi-Layer Vector .SVG)
// Generates 100% genuine separate editable layers (aspect-matched photo, vector shapes,
// hairlines, rotated elements, and live editable text boxes) matching EVERY ONE of the 34
// KazePlay Catalog & Studio Editor masterpieces 1-to-1 when uploaded to Canva!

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

    // Center-crop cover photo to the EXACT aspect ratio of the target photo box (ZERO squishing in Canva!)
    function rasterizeCoverJpegDataUrl(img, targetW, targetH, light) {
      if (typeof document === 'undefined' || !img) return '';
      const W = Math.max(120, Math.round(targetW));
      const H = Math.max(120, Math.round(targetH));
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
      return HTMLCanvasElement.prototype.toDataURL.call(c, 'image/jpeg', 0.92);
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

    // =========================================================================
    // 1-TO-1 SKU-EXACT SEMANTIC LAYER ENGINE (ALL 34 GRAPHIC SKUs MATCHED!)
    // Shared by BOTH .PPTX (Canva native editable) & Multi-Layer Vector .SVG!
    // =========================================================================
    function buildSemanticLayers(cfg) {
      const sku = String(cfg.sku || '').toUpperCase();
      const arch = cfg.archetype || 'editorial_event';
      const isLight = Boolean(cfg.light);
      const acc = cleanHex(cfg.accent, 'B5945B');
      const title = String(cfg.title || 'JUDUL UTAMA').trim();
      const badge = String(cfg.badge || 'KAZEPLAY EDITION').trim().toUpperCase();
      const sub = String(cfg.sub || '').trim();
      const cta = String(cfg.cta || 'HUBUNGI SEKARANG').trim().toUpperCase();
      const brand = String(cfg.brand || 'KAZEPLAY').trim().toUpperCase();
      const serifF = 'Playfair Display';
      const impF = 'Montserrat';
      const monoF = 'Space Mono';
      const sansF = 'Plus Jakarta Sans';
      const layers = [];

      const addRect = (x, y, w, h, fill, alpha, stroke, strokeW, geom, rotDeg) => {
        layers.push({
          kind: 'rect', x, y, w, h,
          fill: fill ? cleanHex(fill) : '',
          alpha: alpha == null ? 1 : alpha,
          stroke: stroke ? cleanHex(stroke) : '',
          strokeW: strokeW || 1.5,
          geom: geom || 'rect',
          rotDeg: rotDeg || 0,
        });
      };
      const addPhoto = (x, y, w, h, geom, alpha) => {
        layers.push({ kind: 'photo', x, y, w, h, geom: geom || 'rect', alpha: alpha == null ? 1 : alpha });
      };
      const addText = (x, y, w, h, text, opts) => {
        const o = opts || {};
        layers.push({
          kind: 'text', x, y, w, h, text: String(text || ''),
          color: cleanHex(o.color, '141416'),
          sizePt: o.sizePt || 24,
          font: o.font || sansF,
          bold: Boolean(o.bold),
          italic: Boolean(o.italic),
          align: o.align || 'left',
          valign: o.valign || 't',
          rotDeg: o.rotDeg || 0,
        });
      };

      // 1. PACK_MERDEKA_82 — Crimson Vertical Spine RI·82 + Stacked 8 / 2 + Monument Photo Right
      if (sku === 'PACK_MERDEKA_82') {
        const red = cleanHex(cfg.accent, 'C81E1E');
        addRect(0, 0, 1, 1, 'F7F4EC', 1);
        addText(0.065, 0.045, 0.56, 0.04, badge, { color: '57534E', sizePt: 10.5, font: monoF, bold: true });
        addText(0.64, 0.045, 0.295, 0.04, brand, { color: '57534E', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        addRect(0.065, 0.095, 0.87, 0.002, '141416', 1);

        // Left Crimson Vertical Spine Ribbon (R I · 8 2)
        addRect(0.065, 0.145, 0.048, 0.445, red, 1);
        addText(0.065, 0.165, 0.048, 0.405, 'R\nI\n·\n8\n2', { color: 'FAF8F3', sizePt: 15, font: monoF, bold: true, align: 'center', valign: 'ctr' });

        // Stacked Monumental Black "8" over Crimson "2"
        addText(0.135, 0.115, 0.34, 0.25, '8', { color: '141416', sizePt: 145, font: impF, bold: true });
        addText(0.135, 0.345, 0.34, 0.26, '2', { color: red, sizePt: 145, font: impF, bold: true });

        // Right Framed Monument 35mm Photo
        addPhoto(0.515, 0.145, 0.42, 0.445);

        // Bottom Editorial Section (Zero Clipping)
        addRect(0.065, 0.635, 0.87, 0.002, 'DCD6CA', 1);
        addText(0.065, 0.66, 0.87, 0.035, 'DIRGAHAYU KE-82  ·  CANVA EDITABLE', { color: red, sizePt: 10.5, font: monoF, bold: true });
        addText(0.065, 0.695, 0.87, 0.145, title.toUpperCase(), { color: '141416', sizePt: 40, font: impF, bold: true });
        addText(0.065, 0.835, 0.87, 0.065, sub, { color: '57534E', sizePt: 13.5, font: sansF });
        addRect(0.065, 0.912, 0.87, 0.002, '141416', 1);
        addText(0.065, 0.925, 0.58, 0.04, cta, { color: '57534E', sizePt: 10, font: monoF, bold: true });
        addText(0.65, 0.925, 0.285, 0.04, 'KAZEPLAY · RI 82', { color: '57534E', sizePt: 10, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: 'F7F4EC' };
      }

      // 2. PACK_SULTAN_ALL_ACCESS & PACK_AGENCY_WHITELABEL — Area17 Emerald Prism / Titanium Monograph
      if (sku === 'PACK_SULTAN_ALL_ACCESS' || sku === 'PACK_AGENCY_WHITELABEL') {
        const isAgency = sku === 'PACK_AGENCY_WHITELABEL';
        const gold = cleanHex(cfg.accent, 'D4B886');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0, 1, 1, '080A09', 0.48);
        addRect(0, 0.54, 1, 0.46, '080A09', 0.72);
        addRect(0.048, 0.048, 0.904, 0.904, '', 0, gold, 1.2);
        addText(0.075, 0.07, 0.56, 0.038, badge, { color: 'E8E3D8', sizePt: 10.5, font: monoF, bold: true });
        addText(0.64, 0.07, 0.285, 0.038, 'EDITION 2027', { color: gold, sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        addText(0.56, 0.12, 0.36, 0.30, '30', { color: '5C5B58', sizePt: 140, font: serifF, align: 'right' });
        addRect(0.75, 0.19, 0.12, 0.12, '', 0, gold, 1.1, 'ellipse');
        addText(0.74, 0.22, 0.14, 0.065, isAgency ? 'B2B AGENCY\nWHITELABEL' : '30 DAYS\nALL ACCESS', { color: 'D4CFC5', sizePt: 8.5, font: monoF, bold: true, align: 'center', valign: 'ctr' });
        addText(0.075, 0.60, 0.85, 0.035, sub.toUpperCase(), { color: gold, sizePt: 10, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.075, 0.64, 0.85, 0.095, tLines[0] || 'Satu akses.', { color: 'FAF8F3', sizePt: 46, font: serifF });
        if (tLines[1]) addText(0.075, 0.725, 0.85, 0.095, tLines.slice(1).join(' '), { color: gold, sizePt: 46, font: serifF, italic: true });
        addRect(0.075, 0.845, 0.85, 0.002, gold, 0.45);
        addText(0.075, 0.865, 0.52, 0.065, cfg.cta || 'Rp 49.000 / 30 hari', { color: 'FAF8F3', sizePt: 22, font: serifF });
        addText(0.60, 0.88, 0.325, 0.04, brand, { color: 'B8B3A8', sizePt: 10, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '080A09' };
      }

      // 3. PACK_FREE_STARTER — First Light Orbital Monolith on Archival Cream
      if (sku === 'PACK_FREE_STARTER') {
        const sph = cleanHex(cfg.accent, '123C2D');
        addRect(0, 0, 1, 1, 'F6F3EC', 1);
        addText(0.065, 0.052, 0.58, 0.035, badge, { color: '78756E', sizePt: 10.5, font: monoF, bold: true });
        addText(0.65, 0.052, 0.285, 0.035, cta, { color: '78756E', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        addRect(0.065, 0.095, 0.87, 0.0015, 'DCD7CC', 1);
        addRect(0.19, 0.17, 0.62, 0.62, '', 0, 'C8CFC9', 1.0, 'ellipse');
        addRect(0.25, 0.23, 0.50, 0.50, '', 0, 'B8C4BC', 1.0, 'ellipse');
        addRect(0.31, 0.29, 0.38, 0.38, sph, 1, '', 0, 'ellipse');
        addText(0.32, 0.36, 0.36, 0.04, 'FIRST LIGHT · 2027', { color: 'C9B583', sizePt: 9.5, font: monoF, bold: true, align: 'center' });
        addText(0.32, 0.405, 0.36, 0.18, title, { color: 'F7F4EC', sizePt: 38, font: serifF, italic: true, align: 'center', valign: 'ctr' });
        addRect(0.065, 0.86, 0.87, 0.0015, 'DCD7CC', 1);
        addText(0.065, 0.885, 0.28, 0.06, brand, { color: '0E0E10', sizePt: 12, font: sansF, bold: true });
        addText(0.35, 0.88, 0.40, 0.08, sub, { color: '57534E', sizePt: 10.5, font: sansF });
        addText(0.76, 0.885, 0.175, 0.065, 'CANVA PPTX · SVG\nPNG HD · PDF A4', { color: '78756E', sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: 'F6F3EC' };
      }

      // 4. PACK_NEWYEAR_2027 — Vogue Nocturne Editorial Champagne
      if (sku === 'PACK_NEWYEAR_2027') {
        const gold = cleanHex(cfg.accent, 'D4AF37');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0, 1, 1, '090A0E', 0.32);
        addRect(0, 0.52, 1, 0.48, '090A0E', 0.72);
        addRect(0.045, 0.045, 0.91, 0.91, '', 0, gold, 1.2);
        addText(0.07, 0.068, 0.62, 0.035, badge, { color: 'D4B886', sizePt: 10.5, font: monoF, bold: true });
        addText(0.65, 0.06, 0.28, 0.24, '27', { color: '736B58', sizePt: 120, font: serifF, align: 'right' });
        const tLines = title.split('\n');
        addText(0.07, 0.56, 0.86, 0.10, tLines[0] || 'Selamat Tahun', { color: 'FAF7EE', sizePt: 48, font: serifF });
        if (tLines[1]) addText(0.07, 0.645, 0.86, 0.10, tLines.slice(1).join(' '), { color: gold, sizePt: 48, font: serifF, italic: true });
        addText(0.07, 0.76, 0.74, 0.09, sub, { color: 'D4D0C5', sizePt: 14, font: sansF });
        addText(0.07, 0.895, 0.58, 0.038, cta, { color: 'D4B886', sizePt: 10.5, font: monoF, bold: true });
        addText(0.66, 0.895, 0.27, 0.038, brand, { color: '9E9B95', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '090A0E' };
      }

      // 5. PACK_RAMADHAN_2027 — Full-Bleed Alabaster Moorish Arch + Gold Crescent
      if (sku === 'PACK_RAMADHAN_2027') {
        const gold = cleanHex(cfg.accent, 'D4B886');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0.58, 1, 0.42, '120E0A', 0.68);
        addText(0.42, 0.145, 0.16, 0.05, '☾', { color: gold, sizePt: 26, font: serifF, align: 'center' });
        addText(0.14, 0.21, 0.72, 0.04, badge, { color: 'FAF4E8', sizePt: 10.5, font: monoF, bold: true, align: 'center' });
        const tLines = title.split('\n');
        addText(0.10, 0.66, 0.80, 0.10, tLines[0] || 'Marhaban', { color: 'FAF8F3', sizePt: 50, font: serifF, align: 'center' });
        if (tLines[1]) addText(0.10, 0.745, 0.80, 0.10, tLines.slice(1).join(' '), { color: 'F2D99B', sizePt: 50, font: serifF, italic: true, align: 'center' });
        addRect(0.32, 0.865, 0.36, 0.002, 'F2D99B', 0.65);
        addText(0.10, 0.885, 0.80, 0.055, sub.toUpperCase(), { color: 'E8DFCE', sizePt: 10, font: monoF, bold: true, align: 'center' });
        return { layers, bgBase: '221B14' };
      }

      // 6. PACK_LEBARAN_2027 — Deep Cypress Solid + Circular Sunlit Hamper Portrait
      if (sku === 'PACK_LEBARAN_2027') {
        const gold = cleanHex(cfg.accent, 'D4B886');
        addRect(0, 0, 1, 1, '152E24', 1);
        addText(0.065, 0.052, 0.40, 0.035, 'SYAWAL · 1448H', { color: '9DB8AA', sizePt: 10, font: monoF, bold: true });
        addText(0.48, 0.052, 0.455, 0.035, 'PARCEL & GREETING ARCHIVE', { color: '9DB8AA', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addText(0.16, 0.125, 0.68, 0.035, 'TAQABBALALLAHU MINNA WA MINKUM', { color: gold, sizePt: 9.5, font: monoF, bold: true, align: 'center' });
        addRect(0.23, 0.175, 0.54, 0.54, '', 0, gold, 1.3, 'ellipse');
        addPhoto(0.25, 0.195, 0.50, 0.50, 'ellipse');
        addText(0.08, 0.75, 0.84, 0.10, title.replace(/\n/g, ' '), { color: 'FAF6EE', sizePt: 44, font: serifF, italic: true, align: 'center' });
        addRect(0.32, 0.86, 0.36, 0.002, gold, 0.55);
        addText(0.08, 0.885, 0.84, 0.045, cta, { color: '9DB8AA', sizePt: 10, font: monoF, bold: true, align: 'center' });
        return { layers, bgBase: '152E24' };
      }

      // 7. PACK_IMLEK_2027 — Left 54% Plum Blossom Photo + Right Imperial Crimson + Seal 福
      if (sku === 'PACK_IMLEK_2027') {
        const gold = cleanHex(cfg.accent, 'E5C675');
        addPhoto(0, 0, 0.54, 1);
        addRect(0.54, 0, 0.46, 1, '731414', 1);
        addRect(0.512, 0.06, 0.056, 0.056, '8F1919', 1, gold, 1.6);
        addText(0.512, 0.06, 0.056, 0.056, '福', { color: gold, sizePt: 22, font: serifF, bold: true, align: 'center', valign: 'ctr' });
        addText(0.575, 0.43, 0.36, 0.035, badge, { color: gold, sizePt: 9.5, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.575, 0.47, 0.36, 0.09, tLines[0] || 'Hongbao', { color: 'FAF4E8', sizePt: 42, font: serifF });
        if (tLines[1]) addText(0.575, 0.55, 0.36, 0.09, tLines.slice(1).join(' '), { color: gold, sizePt: 42, font: serifF, italic: true });
        addText(0.575, 0.655, 0.36, 0.16, sub, { color: 'F0D9C8', sizePt: 12.5, font: sansF });
        addRect(0.575, 0.875, 0.36, 0.0015, gold, 0.45);
        addText(0.575, 0.895, 0.36, 0.04, cta, { color: gold, sizePt: 9.5, font: monoF, bold: true });
        return { layers, bgBase: '731414' };
      }

      // 8. PACK_VALENTINE_2027 — Chiaroscuro Velvet Roses + Centered Italic L'Amour
      if (sku === 'PACK_VALENTINE_2027') {
        addPhoto(0, 0, 1, 1);
        addRect(0, 0.56, 1, 0.44, '0B0A0C', 0.72);
        addText(0.065, 0.055, 0.87, 0.035, badge, { color: 'D4B886', sizePt: 10.5, font: monoF, bold: true });
        addText(0.08, 0.66, 0.84, 0.14, title.replace(/\n/g, ' '), { color: 'FAF6EE', sizePt: 60, font: serifF, italic: true, align: 'center' });
        addRect(0.18, 0.825, 0.64, 0.002, 'D4B886', 0.6);
        addText(0.08, 0.848, 0.84, 0.045, sub.toUpperCase(), { color: 'D4CFC5', sizePt: 10.5, font: monoF, bold: true, align: 'center' });
        addText(0.065, 0.915, 0.45, 0.035, cta, { color: '9E9B95', sizePt: 9.5, font: monoF });
        addText(0.55, 0.915, 0.385, 0.035, brand, { color: '9E9B95', sizePt: 9.5, font: monoF, align: 'right' });
        return { layers, bgBase: '0B0A0C' };
      }

      // 9. PACK_IDUL_ADHA_SANTRI — Split Cypress Left + Terracotta Rub el Hizb Right
      if (sku === 'PACK_IDUL_ADHA_SANTRI') {
        const gold = cleanHex(cfg.accent, 'D8BA7C');
        addRect(0, 0, 0.46, 1, '122B22', 1);
        addRect(0.46, 0, 0.54, 1, '8F3F26', 1);
        addText(0.05, 0.055, 0.36, 0.035, badge, { color: 'D4B886', sizePt: 10, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.05, 0.11, 0.36, 0.10, tLines[0] || 'Idul Adha', { color: 'F5F1E6', sizePt: 42, font: serifF });
        if (tLines[1]) addText(0.05, 0.195, 0.36, 0.10, tLines.slice(1).join(' '), { color: gold, sizePt: 42, font: serifF, italic: true });
        addRect(0.05, 0.32, 0.36, 0.002, 'D4B886', 0.55);
        addText(0.05, 0.35, 0.36, 0.24, sub, { color: 'C9D6CE', sizePt: 13, font: sansF });
        const ctas = cta.split(/[·•]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
        ctas.forEach((c, i) => {
          addText(0.05, 0.77 + i * 0.04, 0.36, 0.035, `0${i + 1} / ${c}`, { color: 'D4B886', sizePt: 9.5, font: monoF, bold: true });
        });
        addText(0.05, 0.915, 0.36, 0.035, brand, { color: '8AA89C', sizePt: 9.5, font: monoF, bold: true });
        // Right Rub el Hizb Sacred Octagram
        addText(0.49, 0.055, 0.46, 0.035, 'RUB EL HIZB · SACRED SYMMETRY', { color: 'F5DFC6', sizePt: 10, font: monoF, bold: true });
        addRect(0.55, 0.32, 0.36, 0.36, '', 0, 'FFF8EC', 1.6, 'rect');
        addRect(0.55, 0.32, 0.36, 0.36, '', 0, 'FFF8EC', 1.6, 'diamond');
        addRect(0.62, 0.39, 0.22, 0.22, '122B22', 1, 'E5C685', 1.8, 'ellipse');
        addRect(0.655, 0.425, 0.15, 0.15, '', 0, 'FFF8EC', 1.1, 'ellipse');
        addText(0.49, 0.915, 0.46, 0.035, 'CANVA EDITABLE', { color: 'F5DFC6', sizePt: 10, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '122B22' };
      }

      // 10. PACK_KARTINI_GURU_IBU — Full-Bleed Indigo Batik + Centered Stationery Plate
      if (sku === 'PACK_KARTINI_GURU_IBU') {
        const gold = cleanHex(cfg.accent, 'B5945B');
        addPhoto(0, 0, 1, 1);
        addRect(0.14, 0.29, 0.72, 0.42, 'F8F4EA', 0.96);
        addRect(0.152, 0.302, 0.696, 0.396, '', 0, gold, 1.4);
        addText(0.18, 0.325, 0.64, 0.035, badge, { color: '9A7640', sizePt: 10, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.18, 0.365, 0.64, 0.085, tLines[0] || 'Habis Gelap', { color: '18181B', sizePt: 38, font: serifF });
        if (tLines[1]) addText(0.18, 0.435, 0.64, 0.085, tLines.slice(1).join(' '), { color: '8F6B2E', sizePt: 38, font: serifF, italic: true });
        addText(0.18, 0.53, 0.64, 0.09, sub, { color: '57534E', sizePt: 12.5, font: sansF });
        addText(0.18, 0.64, 0.64, 0.035, cta, { color: '9A7640', sizePt: 10, font: monoF, bold: true });
        return { layers, bgBase: '162138' };
      }

      // 11. PACK_WISUDA_GRAD — Cambridge Royal Cobalt Monograph + White-Matted Photo
      if (sku === 'PACK_WISUDA_GRAD') {
        const gold = cleanHex(cfg.accent, 'D8BC7A');
        addRect(0, 0, 1, 1, '0C215A', 1);
        addText(0.065, 0.052, 0.56, 0.035, badge, { color: '9BB0E3', sizePt: 10, font: monoF, bold: true });
        addText(0.64, 0.052, 0.295, 0.035, 'CLASS · MMXXVII', { color: '9BB0E3', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.065, 0.095, 0.87, 0.0015, '40568F', 1);
        addText(0.06, 0.11, 0.88, 0.18, 'MMXXVII', { color: '1C3473', sizePt: 112, font: serifF, align: 'center' });
        addText(0.10, 0.19, 0.80, 0.10, title.replace(/\n/g, ' '), { color: 'FAF8F2', sizePt: 52, font: serifF, align: 'center' });
        addText(0.10, 0.30, 0.80, 0.055, sub, { color: gold, sizePt: 19, font: serifF, italic: true, align: 'center' });
        addRect(0.13, 0.42, 0.74, 0.44, 'F7F5EE', 1);
        addPhoto(0.148, 0.438, 0.704, 0.404);
        addRect(0.64, 0.795, 0.21, 0.045, '0C215A', 1);
        addText(0.64, 0.795, 0.21, 0.045, cta, { color: gold, sizePt: 9, font: monoF, bold: true, align: 'center', valign: 'ctr' });
        addRect(0.065, 0.905, 0.87, 0.0015, '40568F', 1);
        addText(0.065, 0.922, 0.56, 0.035, brand, { color: '9BB0E3', sizePt: 10, font: monoF, bold: true });
        addText(0.65, 0.922, 0.285, 0.035, 'KAZEPLAY', { color: '9BB0E3', sizePt: 10, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '0C215A' };
      }

      // 12. PACK_PENSI_PEMUDA — Liquid Chrome Brutalist Concert Poster
      if (sku === 'PACK_PENSI_PEMUDA') {
        const red = cleanHex(cfg.accent, 'DC2626');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0, 1, 1, '0B0B0D', 0.44);
        addRect(0, 0.50, 1, 0.50, '0B0B0D', 0.65);
        addRect(0.065, 0.51, 0.26, 0.036, red, 1);
        addText(0.072, 0.51, 0.246, 0.036, badge.slice(0, 22), { color: 'FFFFFF', sizePt: 10, font: monoF, bold: true, valign: 'ctr' });
        addText(0.065, 0.565, 0.87, 0.30, title.toUpperCase(), { color: 'FFFFFF', sizePt: 52, font: impF, bold: true });
        addText(0.065, 0.91, 0.56, 0.038, cta, { color: 'A1A1AA', sizePt: 10.5, font: monoF, bold: true });
        addText(0.64, 0.91, 0.295, 0.038, brand, { color: 'A1A1AA', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '0B0B0D' };
      }

      // 13. PACK_HARBOLNAS_SALE — Studio Dumbar Kinetic 70% + White Swiss Archive Ticket
      if (sku === 'PACK_HARBOLNAS_SALE') {
        const red = cleanHex(cfg.accent, 'DF3C24');
        addRect(0, 0, 1, 1, '0B0B0D', 1);
        addText(0.065, 0.052, 0.56, 0.035, 'DOUBLE DATE CURATED DROP · 11.11 / 12.12', { color: '8E8B85', sizePt: 10, font: monoF, bold: true });
        addText(0.64, 0.052, 0.295, 0.035, brand, { color: '8E8B85', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.065, 0.095, 0.87, 0.0015, '26262C', 1);
        addRect(0.065, 0.25, 0.36, 0.035, red, 1);
        addText(0.075, 0.25, 0.34, 0.035, badge.slice(0, 30), { color: 'FFFFFF', sizePt: 10, font: monoF, bold: true, valign: 'ctr' });
        const pct = (String(sub || title).match(/\d+%/) || ['70%'])[0];
        addText(0.06, 0.33, 0.54, 0.22, pct, { color: red, sizePt: 118, font: impF, bold: true });
        addText(0.065, 0.56, 0.52, 0.04, 'KINETIC RETAIL SYSTEM · NO CLUTTER', { color: 'D4D0C8', sizePt: 11, font: monoF, bold: true });
        // Right White Swiss Archive Ticket
        addRect(0.625, 0.23, 0.31, 0.44, 'FAF8F3', 1);
        addRect(0.625, 0.23, 0.31, 0.01, red, 1);
        addText(0.645, 0.255, 0.27, 0.03, 'OFFICIAL ARCHIVE TAG', { color: '6E6C68', sizePt: 9, font: monoF, bold: true });
        addText(0.645, 0.29, 0.27, 0.13, '11·11\n12·12', { color: '0B0B0D', sizePt: 34, font: serifF });
        addText(0.645, 0.44, 0.27, 0.14, sub.replace(/^\d+%\s*\|\s*/, ''), { color: '57534E', sizePt: 10.5, font: sansF });
        addRect(0.065, 0.84, 0.87, 0.0015, '26262C', 1);
        addText(0.065, 0.865, 0.87, 0.085, title.replace(/\n/g, ' '), { color: 'FAF8F3', sizePt: 40, font: serifF, italic: true });
        return { layers, bgBase: '0B0B0D' };
      }

      // 14. PACK_NATAL_YEAREND — Solstice Pine Polaris Astrolabe
      if (sku === 'PACK_NATAL_YEAREND') {
        const gold = cleanHex(cfg.accent, 'E0C382');
        addRect(0, 0, 1, 1, '0B1A13', 1);
        addPhoto(0, 0, 1, 1, 'rect', 0.26);
        addRect(0.048, 0.048, 0.904, 0.904, '', 0, gold, 1.2);
        addText(0.075, 0.07, 0.85, 0.035, badge, { color: gold, sizePt: 10, font: monoF, bold: true });
        addRect(0.28, 0.21, 0.44, 0.44, '', 0, gold, 1.1, 'ellipse');
        addRect(0.35, 0.28, 0.30, 0.30, '', 0, gold, 1.1, 'ellipse');
        addRect(0.38, 0.31, 0.24, 0.24, 'FFF9E8', 1, '', 0, 'star4');
        addText(0.12, 0.70, 0.76, 0.035, 'POLARIS · CAHAYA PENGHUJUNG TAHUN', { color: 'C6B792', sizePt: 10, font: monoF, bold: true, align: 'center' });
        addText(0.08, 0.77, 0.84, 0.10, title.replace(/\n/g, ' '), { color: 'FAF7EE', sizePt: 44, font: serifF, align: 'center' });
        addText(0.08, 0.895, 0.84, 0.04, cta, { color: gold, sizePt: 10, font: monoF, bold: true, align: 'center' });
        return { layers, bgBase: '0B1A13' };
      }

      // 15. PACK_UNDANGAN_NIKAH — Full-Bleed Cotton Wax Seal + Rotated On-Card Calligraphy
      if (sku === 'PACK_UNDANGAN_NIKAH') {
        addPhoto(0, 0, 1, 1);
        addText(0.28, 0.36, 0.44, 0.04, badge, { color: '8F6B2E', sizePt: 10, font: monoF, bold: true, align: 'center', rotDeg: -10 });
        addText(0.26, 0.40, 0.48, 0.16, title, { color: '221C16', sizePt: 42, font: serifF, italic: true, align: 'center', rotDeg: -10 });
        const parts = sub.split('•').map((x) => x.trim()).filter(Boolean);
        addText(0.26, 0.56, 0.48, 0.04, (parts[0] || 'MINGGU · 25 MEI 2027').toUpperCase(), { color: '3F362C', sizePt: 10, font: monoF, bold: true, align: 'center', rotDeg: -10 });
        addText(0.27, 0.60, 0.46, 0.07, parts.slice(1).join(' · ') || 'Ballroom Hotel Nusantara, Medan', { color: '574C3F', sizePt: 11.5, font: sansF, align: 'center', rotDeg: -10 });
        addRect(0, 0.88, 1, 0.12, '12100E', 0.72);
        addText(0.065, 0.92, 0.62, 0.04, cta, { color: 'FAF6EE', sizePt: 10, font: monoF, bold: true });
        addText(0.70, 0.92, 0.235, 0.04, brand, { color: 'D4B886', sizePt: 10, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: 'E8E0D4' };
      }

      // 16. PACK_AQIQAH_KHITANAN — Cotton-Rag Cypress Arch Left + Letterpress Right
      if (sku === 'PACK_AQIQAH_KHITANAN') {
        const cyp = cleanHex(cfg.accent, '153328');
        addRect(0, 0, 1, 1, 'F5F1E8', 1);
        addRect(0.04, 0.04, 0.92, 0.92, '', 0, 'D5CEBE', 1.2);
        addText(0.065, 0.062, 0.87, 0.035, badge, { color: '7A7265', sizePt: 10, font: monoF, bold: true });
        addRect(0.065, 0.17, 0.39, 0.66, cyp, 1, '', 0, 'round2SameRect');
        addRect(0.082, 0.188, 0.356, 0.624, '', 0, 'DAC084', 1.1, 'round2SameRect');
        addText(0.12, 0.34, 0.28, 0.10, '☾', { color: 'E5C685', sizePt: 38, font: serifF, align: 'center' });
        addText(0.50, 0.25, 0.435, 0.035, 'WALIMATUL AQIQAH · DOA RESTU', { color: '9A7640', sizePt: 9.5, font: monoF, bold: true });
        addText(0.50, 0.30, 0.435, 0.22, title, { color: '18241E', sizePt: 38, font: serifF, italic: true });
        addText(0.50, 0.54, 0.435, 0.22, sub, { color: '57534E', sizePt: 15, font: serifF, italic: true });
        addText(0.50, 0.80, 0.435, 0.04, cta, { color: cyp, sizePt: 10, font: monoF, bold: true });
        addText(0.065, 0.915, 0.87, 0.035, brand, { color: '7A7265', sizePt: 10, font: monoF, bold: true });
        return { layers, bgBase: 'F5F1E8' };
      }

      // 17. PACK_ULANG_TAHUN_PARTY — Parisian Blush + Yves Klein Ultramarine Arch Right + Giant 17
      if (sku === 'PACK_ULANG_TAHUN_PARTY') {
        const ykb = cleanHex(cfg.accent, '1638D6');
        addRect(0, 0, 1, 1, 'F4F1EC', 1);
        addText(0.065, 0.055, 0.50, 0.035, badge, { color: '6E6C68', sizePt: 10, font: monoF, bold: true });
        addText(0.58, 0.055, 0.355, 0.035, 'PARISIAN GALLERY EDITION', { color: '6E6C68', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.515, 0.17, 0.42, 0.66, ykb, 1, '', 0, 'round2SameRect');
        addText(0.53, 0.36, 0.39, 0.28, String(cfg.monogram || '17'), { color: 'FAF9F6', sizePt: 112, font: serifF, italic: true, align: 'center', valign: 'ctr' });
        const parts = sub.split('•').map((x) => x.trim());
        addText(0.065, 0.28, 0.42, 0.035, (parts[0] || 'SABTU, 18 APRIL 2027').toUpperCase(), { color: ykb, sizePt: 10, font: monoF, bold: true });
        addText(0.065, 0.325, 0.42, 0.22, title, { color: '111112', sizePt: 42, font: serifF, italic: true });
        addText(0.065, 0.565, 0.42, 0.12, parts.slice(1).join(' · ') || 'Rooftop Senja · Dresscode: Ivory & Cobalt', { color: '57534E', sizePt: 13.5, font: sansF });
        addRect(0.065, 0.72, 0.38, 0.048, '', 0, ykb, 1.4);
        addText(0.075, 0.72, 0.36, 0.048, cta, { color: ykb, sizePt: 9.5, font: monoF, bold: true, valign: 'ctr' });
        addText(0.065, 0.915, 0.87, 0.035, brand, { color: '6E6C68', sizePt: 10, font: monoF, bold: true });
        return { layers, bgBase: 'F4F1EC' };
      }

      // 18. PACK_UMKM_CAFE — Top 52% Kyoto Espresso Photo + Bottom 48% Obsidian Menu Ledger
      if (sku === 'PACK_UMKM_CAFE') {
        addPhoto(0, 0, 1, 0.52);
        addRect(0, 0.52, 1, 0.48, '0E0D0C', 1);
        addRect(0, 0.52, 1, 0.002, 'D4B886', 0.65);
        addText(0.065, 0.555, 0.58, 0.08, title.replace(/\n/g, ' '), { color: 'FAF4EA', sizePt: 38, font: serifF, italic: true });
        addText(0.65, 0.575, 0.285, 0.038, badge, { color: 'D4B886', sizePt: 10, font: monoF, bold: true, align: 'right' });
        const rows = sub.split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 4);
        (rows.length ? rows : ['Es Kopi Susu Gula Aren | 18K', 'Ceremonial Uji Matcha | 26K', 'Single Origin V60 | 28K', 'Warm Croissant | 24K']).forEach((r, i) => {
          const [nm, pr] = r.split('|');
          const ry = 0.67 + i * 0.072;
          addText(0.065, ry, 0.64, 0.048, (nm || r).trim(), { color: 'E8E3D8', sizePt: 14.5, font: sansF });
          addText(0.72, ry, 0.215, 0.048, (pr || '24K').trim(), { color: 'D4B886', sizePt: 13.5, font: monoF, bold: true, align: 'right' });
          addRect(0.065, ry + 0.052, 0.87, 0.0015, 'FFFFFF', 0.16);
        });
        return { layers, bgBase: '0E0D0C' };
      }

      // 19. PACK_BEAUTY_SKINCARE — Top 77% Byredo Sculptural Photo + Bottom Travertine Pricelist Band
      if (sku === 'PACK_BEAUTY_SKINCARE') {
        addPhoto(0, 0, 1, 0.775);
        const bp = badge.split('·').map((x) => x.trim());
        addText(0.065, 0.048, 0.45, 0.035, bp[0] || 'APOTHECARY N° 04', { color: '26231F', sizePt: 10, font: monoF, bold: true });
        addText(0.52, 0.048, 0.415, 0.035, bp[1] || brand, { color: '26231F', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0, 0.775, 1, 0.225, 'EFEBE2', 1);
        addRect(0, 0.775, 1, 0.0015, 'D6D0C4', 1);
        addText(0.055, 0.805, 0.48, 0.03, cta, { color: '8F6B2E', sizePt: 9.5, font: monoF, bold: true });
        addText(0.055, 0.838, 0.48, 0.11, title.replace(/\n/g, ' '), { color: '181614', sizePt: 38, font: serifF, italic: true });
        const rows = sub.split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
        (rows.length ? rows : ['FACIAL LUMIERE | 95K', 'LASH LIFT TINT | 120K', 'BRIDAL MAKEUP | 250K']).forEach((r, i) => {
          const [nm, pr] = r.split('|');
          const ry = 0.805 + i * 0.052;
          addText(0.56, ry, 0.27, 0.038, (nm || r).trim().toUpperCase(), { color: '2B2825', sizePt: 10, font: monoF, bold: true });
          addText(0.83, ry, 0.115, 0.038, (pr || '95K').trim().toUpperCase(), { color: '8F6B2E', sizePt: 10, font: monoF, bold: true, align: 'right' });
          addRect(0.56, ry + 0.038, 0.385, 0.0012, 'DDD6C9', 1);
        });
        return { layers, bgBase: 'EFEBE2' };
      }

      // 20. PACK_BARBER_DISTRO — Matte Obsidian + Crimson Precision + Vertical IRON BLADE
      if (sku === 'PACK_BARBER_DISTRO') {
        const red = cleanHex(cfg.accent, 'DC2626');
        addRect(0, 0, 1, 1, '0B0B0D', 1);
        addRect(0.45, 0.18, 0.08, 0.08, '', 0, red, 1.3, 'ellipse');
        addRect(0.065, 0.22, 0.66, 0.0015, 'FFFFFF', 0.14);
        addText(0.065, 0.052, 0.65, 0.035, badge, { color: '8E8B85', sizePt: 10, font: monoF, bold: true });
        addText(0.76, 0.40, 0.36, 0.14, brand.slice(0, 14), { color: '27272C', sizePt: 52, font: impF, bold: true, rotDeg: 90 });
        addText(0.065, 0.56, 0.66, 0.035, cta, { color: red, sizePt: 10, font: monoF, bold: true });
        addText(0.065, 0.598, 0.68, 0.16, title.toUpperCase(), { color: 'FAF9F6', sizePt: 42, font: impF, bold: true });
        const rows = sub.split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
        (rows.length ? rows : ['SIGNATURE HAIRCUT | 40K', 'HOT TOWEL SHAVE | 25K', 'FULL STYLING SET | 60K']).forEach((r, i) => {
          const [nm, pr] = r.split('|');
          const ry = 0.785 + i * 0.052;
          addText(0.065, ry, 0.48, 0.038, (nm || r).trim().toUpperCase(), { color: 'D4D0C8', sizePt: 10.5, font: monoF, bold: true });
          addText(0.56, ry, 0.145, 0.038, (pr || '40K').trim().toUpperCase(), { color: 'FAF9F6', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
          addRect(0.065, ry + 0.038, 0.64, 0.0012, 'FFFFFF', 0.15);
        });
        return { layers, bgBase: '0B0B0D' };
      }

      // 21. PACK_PROPERTI_KOS — Architectural Digest Masthead RESIDENCE over Bali Villa
      if (sku === 'PACK_PROPERTI_KOS') {
        addPhoto(0, 0, 1, 1);
        addRect(0, 0, 1, 0.28, '0C121C', 0.36);
        addRect(0, 0.74, 1, 0.26, '0A0C0E', 0.76);
        addText(0.04, 0.03, 0.92, 0.16, badge.slice(0, 14), { color: 'FAF9F6', sizePt: 86, font: serifF, align: 'center' });
        addText(0.06, 0.19, 0.88, 0.035, cta, { color: 'FAF9F6', sizePt: 10, font: monoF, bold: true, align: 'center' });
        addText(0.065, 0.82, 0.50, 0.03, brand, { color: 'D4B886', sizePt: 9.5, font: monoF, bold: true });
        addText(0.065, 0.855, 0.52, 0.09, title.replace(/\n/g, ' '), { color: 'FAF9F6', sizePt: 34, font: serifF, italic: true });
        const specs = sub.split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
        specs.forEach((sp, i) => {
          addText(0.58, 0.825 + i * 0.036, 0.355, 0.032, sp.replace('|', ' · ').toUpperCase(), { color: i === 0 ? 'FAF9F6' : 'C8C4BC', sizePt: 10, font: monoF, bold: true, align: 'right' });
        });
        return { layers, bgBase: '0A0C0E' };
      }

      // 22. PACK_OTOMOTIF_BENGKEL — Dark Spec Sheet Titanium Frame + Orange Tag
      if (sku === 'PACK_OTOMOTIF_BENGKEL') {
        const org = cleanHex(cfg.accent, 'EA580C');
        addRect(0, 0, 1, 1, '0C0D10', 1);
        addText(0.065, 0.048, 0.52, 0.035, 'SPECIFICATION SHEET // N22', { color: '8E929B', sizePt: 10, font: monoF, bold: true });
        addText(0.60, 0.048, 0.335, 0.035, 'AUTO & DETAILING', { color: '8E929B', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addPhoto(0.065, 0.135, 0.87, 0.44);
        addRect(0.065, 0.135, 0.87, 0.44, '', 0, '2B2F38', 1.5);
        addRect(0.065, 0.67, 0.22, 0.034, org, 1);
        addText(0.073, 0.67, 0.204, 0.034, cta.slice(0, 20), { color: 'FFFFFF', sizePt: 9.5, font: monoF, bold: true, valign: 'ctr' });
        addText(0.065, 0.72, 0.54, 0.18, title.toUpperCase(), { color: 'FAF9F6', sizePt: 36, font: impF, bold: true });
        const rows = sub.split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
        rows.forEach((r, i) => {
          addText(0.60, 0.73 + i * 0.045, 0.335, 0.038, r.replace('|', ' · ').toUpperCase(), { color: i === 0 ? 'FAF9F6' : 'B4B7BF', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        });
        return { layers, bgBase: '0C0D10' };
      }

      // 23. PACK_BRAND_KIT_UMKM — Left 62% Linen Book Photo + Right Swatch Column
      if (sku === 'PACK_BRAND_KIT_UMKM') {
        addPhoto(0, 0, 0.62, 1);
        addRect(0.62, 0, 0.38, 1, 'F6F3EC', 1);
        addText(0.655, 0.055, 0.31, 0.035, badge.slice(0, 22), { color: '8F6B2E', sizePt: 9.5, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.655, 0.19, 0.31, 0.085, tLines[0] || 'Brand', { color: '141416', sizePt: 36, font: serifF });
        if (tLines[1]) addText(0.655, 0.265, 0.31, 0.085, tLines.slice(1).join(' '), { color: '9A7640', sizePt: 36, font: serifF, italic: true });
        [['0E0E10', '#0E0E10'], [acc, '#' + acc], ['DCD5C8', '#DCD5C8'], ['57534E', '#57534E']].forEach(([c, hx], i) => {
          const sy = 0.42 + i * 0.06;
          addRect(0.655, sy, 0.048, 0.035, c, 1, 'CFC9BE', 1);
          addText(0.715, sy + 0.005, 0.24, 0.03, hx, { color: '57534E', sizePt: 10, font: monoF, bold: true });
        });
        addText(0.655, 0.885, 0.31, 0.04, cta.slice(0, 24), { color: '6E6C68', sizePt: 9.5, font: monoF, bold: true });
        return { layers, bgBase: 'F6F3EC' };
      }

      // 24. PACK_SHOPEE_TIKTOK_FRAME — Museum Ivory Flagship Frame + Inset Product Photo + -50% Foil Tag
      if (sku === 'PACK_SHOPEE_TIKTOK_FRAME') {
        addRect(0, 0, 1, 1, 'EAE5DC', 1);
        addRect(0.038, 0.038, 0.924, 0.924, 'FAF8F3', 1, '1B1917', 1.4);
        addText(0.068, 0.052, 0.54, 0.035, badge, { color: '1B1917', sizePt: 10.5, font: monoF, bold: true });
        addText(0.62, 0.052, 0.312, 0.035, 'FREE SHIPPING · COD', { color: '8F6B2E', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        addRect(0.038, 0.095, 0.924, 0.0015, '1B1917', 1);
        addPhoto(0.068, 0.118, 0.864, 0.67);
        const pct = (String(sub || title || '-50%').match(/-?\d+%/) || ['-50%'])[0];
        addRect(0.76, 0.138, 0.15, 0.088, '141416', 1, cleanHex(cfg.accent, 'E5C685'), 1.4);
        addText(0.76, 0.142, 0.15, 0.08, `${pct}\nARCHIVE`, { color: cleanHex(cfg.accent, 'E5C685'), sizePt: 11.5, font: monoF, bold: true, align: 'center', valign: 'ctr' });
        addRect(0.038, 0.812, 0.924, 0.0015, '1B1917', 1);
        addText(0.068, 0.832, 0.56, 0.03, brand, { color: '8F6B2E', sizePt: 9.5, font: monoF, bold: true });
        addText(0.068, 0.86, 0.58, 0.08, title.replace(/\n/g, ' '), { color: '141416', sizePt: 34, font: serifF, italic: true });
        addRect(0.73, 0.858, 0.20, 0.056, '141416', 1);
        addText(0.73, 0.858, 0.20, 0.056, cta, { color: 'FAF8F3', sizePt: 10.5, font: monoF, bold: true, align: 'center', valign: 'ctr' });
        return { layers, bgBase: 'EAE5DC' };
      }

      // 25. PACK_YOUTUBE_THUMBNAIL — 35mm Anamorphic Cinema Veranda + Bold Documentary Stack
      if (sku === 'PACK_YOUTUBE_THUMBNAIL') {
        const lime = cleanHex(cfg.accent, 'D4F542');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0, 0.68, 1, '09090B', 0.68);
        addRect(0.048, 0.048, 0.904, 0.904, '', 0, 'FFFFFF', 1.1);
        addText(0.072, 0.068, 0.44, 0.035, cta, { color: 'EF4444', sizePt: 10.5, font: monoF, bold: true });
        addText(0.52, 0.068, 0.408, 0.035, '35MM ANAMORPHIC · 4K', { color: 'D4D4D8', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        addText(0.078, 0.435, 0.72, 0.035, badge, { color: lime, sizePt: 10.5, font: monoF, bold: true });
        addText(0.078, 0.475, 0.74, 0.36, title.toUpperCase(), { color: 'FFFFFF', sizePt: 44, font: impF, bold: true });
        addText(0.078, 0.895, 0.56, 0.035, sub.toUpperCase(), { color: 'A1A1AA', sizePt: 10, font: monoF, bold: true });
        addText(0.66, 0.895, 0.268, 0.035, brand, { color: 'A1A1AA', sizePt: 10, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '09090B' };
      }

      // 26. PACK_MEDIA_KIT_INFLUENCER — Left 44% Cream Talent Dossier + Right 56% Concert Photo
      if (sku === 'PACK_MEDIA_KIT_INFLUENCER') {
        const vio = cleanHex(cfg.accent, '6D28D9');
        addRect(0, 0, 0.44, 1, 'F6F3EC', 1);
        addPhoto(0.44, 0, 0.56, 1);
        addText(0.048, 0.055, 0.34, 0.035, badge, { color: vio, sizePt: 10, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.048, 0.16, 0.34, 0.09, tLines[0] || 'Media', { color: '111112', sizePt: 46, font: serifF });
        if (tLines[1]) addText(0.048, 0.245, 0.34, 0.09, tLines.slice(1).join(' '), { color: vio, sizePt: 46, font: serifF, italic: true });
        const stats = sub.split('•').map((x) => x.trim()).filter(Boolean).slice(0, 3);
        (stats.length ? stats : ['48.5K | FOLLOWERS', '6.8% | ENGAGEMENT', '350K | REELS REACH']).forEach((st, i) => {
          const [v, l] = st.split('|');
          const sy = 0.48 + i * 0.105;
          addRect(0.048, sy, 0.344, 0.0015, 'D8D2C5', 1);
          addText(0.048, sy + 0.015, 0.18, 0.06, (v || st).trim(), { color: '111112', sizePt: 26, font: serifF });
          addText(0.22, sy + 0.03, 0.172, 0.035, (l || 'METRIC').trim().toUpperCase(), { color: '6E6C68', sizePt: 9, font: monoF, bold: true, align: 'right' });
        });
        addText(0.048, 0.915, 0.36, 0.035, brand, { color: '6E6C68', sizePt: 9.5, font: monoF, bold: true });
        return { layers, bgBase: 'F6F3EC' };
      }

      // 27. PACK_ESPORTS_TOURNEY — Vermilion Left Spine + Upper Stadium Photo + GARUDA MATCHDAY
      if (sku === 'PACK_ESPORTS_TOURNEY') {
        const red = cleanHex(cfg.accent, 'D92D20');
        addRect(0, 0, 1, 1, '0B0B0D', 1);
        addRect(0, 0, 0.046, 1, red, 1);
        addText(0, 0.05, 0.046, 0.22, 'K\nA\nZ\nE', { color: 'FAF9F6', sizePt: 13, font: monoF, bold: true, align: 'center' });
        addText(0, 0.915, 0.046, 0.04, '27', { color: 'FAF9F6', sizePt: 13, font: monoF, bold: true, align: 'center' });
        addText(0.095, 0.048, 0.50, 0.035, 'KAZEPLAY BROADCAST // 2027', { color: '9E9C96', sizePt: 10, font: monoF, bold: true });
        addText(0.60, 0.048, 0.335, 0.035, '32 SLOTS · PRIZE 3JT', { color: '9E9C96', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addPhoto(0.095, 0.135, 0.84, 0.36);
        addRect(0.095, 0.135, 0.84, 0.36, '', 0, '32323A', 1.4);
        addRect(0.77, 0.29, 0.145, 0.042, '0B0B0D', 1, 'FAF9F6', 1.2);
        addText(0.77, 0.29, 0.145, 0.042, cta.slice(0, 12), { color: 'FAF9F6', sizePt: 11, font: monoF, bold: true, align: 'center', valign: 'ctr' });
        addRect(0.095, 0.535, 0.44, 0.034, red, 1);
        addText(0.105, 0.535, 0.42, 0.034, badge, { color: 'FAF9F6', sizePt: 10, font: monoF, bold: true, valign: 'ctr' });
        addText(0.095, 0.59, 0.84, 0.24, title.toUpperCase(), { color: 'FFFFFF', sizePt: 48, font: impF, bold: true, italic: true });
        addRect(0.095, 0.89, 0.84, 0.0015, '27272C', 1);
        const specs = sub.split(/[•|]/).map((x) => x.trim()).filter(Boolean);
        [0, 1, 2].forEach((i) => {
          addText(0.095 + i * 0.28, 0.912, 0.28, 0.035, (specs[i] || `0${i + 1} / SPEC`).toUpperCase(), { color: 'A1A1AA', sizePt: 9.5, font: monoF, bold: true, align: i === 0 ? 'left' : i === 2 ? 'right' : 'center' });
        });
        return { layers, bgBase: '0B0B0D' };
      }

      // 28. PACK_STUDENT_PPT_CV — ETH Swiss Graph Paper + Giant 01 + Bauhaus Dialectics Figure
      if (sku === 'PACK_STUDENT_PPT_CV') {
        const red = cleanHex(cfg.accent, 'C84B31');
        addRect(0, 0, 1, 1, 'F2EFE6', 1);
        addText(0.065, 0.05, 0.56, 0.035, badge, { color: '57534E', sizePt: 10, font: monoF, bold: true });
        addText(0.64, 0.05, 0.295, 0.035, cta, { color: '57534E', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.065, 0.095, 0.87, 0.002, '141416', 1);
        addText(0.065, 0.19, 0.38, 0.16, '01', { color: '141416', sizePt: 88, font: serifF });
        addText(0.065, 0.36, 0.42, 0.035, 'TESIS · ANTITESIS · SINTESIS', { color: red, sizePt: 10.5, font: monoF, bold: true });
        const pts = sub.split('•').map((x) => x.trim()).filter(Boolean).slice(0, 3);
        pts.forEach((pt, i) => addText(0.065, 0.415 + i * 0.042, 0.42, 0.038, pt.toUpperCase(), { color: '2C2B29', sizePt: 10, font: monoF, bold: true }));
        // Right Framed Bauhaus Dialectics Figure
        addRect(0.51, 0.21, 0.425, 0.48, 'FAF8F2', 1, '141416', 1.4);
        addText(0.528, 0.228, 0.38, 0.03, 'FIG. 01 — DIALEKTIKA ILMU', { color: '57534E', sizePt: 9, font: monoF, bold: true });
        addRect(0.57, 0.34, 0.22, 0.22, 'C84B31', 1, '', 0, 'ellipse');
        addRect(0.69, 0.35, 0.16, 0.16, '173A8A', 1);
        addRect(0.66, 0.46, 0.14, 0.14, 'D9A738', 1, '', 0, 'ellipse');
        addRect(0.065, 0.74, 0.87, 0.0015, '141416', 1);
        addText(0.065, 0.76, 0.58, 0.16, title, { color: '141416', sizePt: 38, font: serifF });
        addText(0.64, 0.915, 0.295, 0.035, brand, { color: '6E6C68', sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: 'F2EFE6' };
      }

      // 29. PACK_PROPOSAL_SPONSOR — 52/48 Split Obsidian Pitch Dossier + Mountain Dusk Photo
      if (sku === 'PACK_PROPOSAL_SPONSOR') {
        const gold = cleanHex(cfg.accent, 'C8A464');
        addRect(0, 0, 0.52, 1, '0D0E11', 1);
        addPhoto(0.52, 0, 0.48, 1);
        addText(0.055, 0.052, 0.42, 0.035, badge, { color: '9E9B95', sizePt: 10, font: monoF, bold: true });
        addText(0.56, 0.052, 0.38, 0.035, brand, { color: 'FAF8F3', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addText(0.055, 0.50, 0.43, 0.032, cta, { color: gold, sizePt: 9.5, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.055, 0.54, 0.45, 0.09, tLines[0] || 'Executive', { color: 'FAF8F3', sizePt: 42, font: serifF });
        if (tLines[1]) addText(0.055, 0.625, 0.45, 0.09, tLines.slice(1).join(' '), { color: gold, sizePt: 42, font: serifF, italic: true });
        const pts = sub.split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
        pts.forEach((pt, i) => {
          const py = 0.76 + i * 0.05;
          addRect(0.055, py - 0.008, 0.41, 0.0012, 'FFFFFF', 0.16);
          addText(0.055, py, 0.42, 0.038, pt.toUpperCase(), { color: 'D4D0C8', sizePt: 9.5, font: monoF, bold: true });
        });
        return { layers, bgBase: '0D0E11' };
      }

      // 30. PACK_WORKSHEET_ANAK — Cobalt Frame + Terracotta Spine + 3 Bauhaus Shapes (● A, ▲ B, ■ C)
      if (sku === 'PACK_WORKSHEET_ANAK') {
        const terr = cleanHex(cfg.accent, 'D94E34');
        addRect(0, 0, 1, 1, '23408E', 1);
        addRect(0.042, 0.042, 0.916, 0.916, 'F7F1E3', 1);
        addRect(0.042, 0.042, 0.028, 0.916, terr, 1);
        addText(0.105, 0.072, 0.42, 0.035, 'EDUKASI PAUD · TK', { color: '23408E', sizePt: 10.5, font: monoF, bold: true });
        addText(0.54, 0.072, 0.375, 0.035, 'PRINTABLE A4 BOOK', { color: '23408E', sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        // 3 Giant Bauhaus Gouache Shapes
        addRect(0.12, 0.19, 0.21, 0.21, 'D94E34', 1, '', 0, 'ellipse');
        addText(0.12, 0.19, 0.21, 0.21, 'A', { color: 'F7F1E3', sizePt: 58, font: impF, bold: true, align: 'center', valign: 'ctr' });
        addRect(0.395, 0.19, 0.22, 0.21, 'E5A92B', 1, '', 0, 'triangle');
        addText(0.395, 0.24, 0.22, 0.15, 'B', { color: '18215C', sizePt: 54, font: impF, bold: true, align: 'center', valign: 'ctr' });
        addRect(0.68, 0.19, 0.21, 0.21, '23408E', 1);
        addText(0.68, 0.19, 0.21, 0.21, 'C', { color: 'F7F1E3', sizePt: 58, font: impF, bold: true, align: 'center', valign: 'ctr' });
        // Counting visual strip
        addRect(0.115, 0.535, 0.042, 0.042, '2E7D5B', 1, '', 0, 'ellipse');
        addRect(0.17, 0.535, 0.042, 0.042, '2E7D5B', 1, '', 0, 'ellipse');
        addText(0.22, 0.525, 0.05, 0.06, '+', { color: '18215C', sizePt: 26, font: impF, bold: true, align: 'center', valign: 'ctr' });
        addRect(0.275, 0.535, 0.042, 0.042, 'D94E34', 1, '', 0, 'ellipse');
        addText(0.325, 0.525, 0.05, 0.06, '=', { color: '18215C', sizePt: 26, font: impF, bold: true, align: 'center', valign: 'ctr' });
        addRect(0.385, 0.525, 0.062, 0.062, '', 0, '18215C', 1.8);
        // Bottom Bold Display Title
        addText(0.105, 0.64, 0.80, 0.25, title.toUpperCase(), { color: '18215C', sizePt: 40, font: impF, bold: true });
        addText(0.105, 0.905, 0.81, 0.035, sub.toUpperCase(), { color: '57534E', sizePt: 9.5, font: monoF, bold: true });
        return { layers, bgBase: '23408E' };
      }

      // 31. PACK_BIMBEL_WEBINAR — Harvard Navy + Antique Gold Vertical Spine + White-Matted Study Photo
      if (sku === 'PACK_BIMBEL_WEBINAR') {
        const gold = cleanHex(cfg.accent, 'C99E48');
        addRect(0, 0, 1, 1, '0E1C44', 1);
        addRect(0, 0, 0.042, 1, gold, 1);
        addText(-0.12, 0.24, 0.28, 0.04, 'LECTURE SERIES · N° 027', { color: '0E1C44', sizePt: 10, font: monoF, bold: true, align: 'center', rotDeg: -90 });
        addText(0.088, 0.055, 0.52, 0.035, badge, { color: '9BB0E3', sizePt: 10, font: monoF, bold: true });
        addText(0.62, 0.055, 0.315, 0.035, cta, { color: gold, sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.088, 0.10, 0.847, 0.0015, 'FFFFFF', 0.18);
        addRect(0.57, 0.18, 0.365, 0.56, 'FAF8F3', 1);
        addPhoto(0.582, 0.192, 0.341, 0.49);
        addText(0.584, 0.695, 0.33, 0.03, 'FIG. 02 — STUDY LIGHT', { color: '0E1C44', sizePt: 9, font: monoF, bold: true });
        addText(0.088, 0.21, 0.45, 0.035, 'JENDELA PENCERAHAN ILMU', { color: gold, sizePt: 10, font: monoF, bold: true });
        addText(0.088, 0.255, 0.45, 0.22, title, { color: 'FAF8F2', sizePt: 40, font: serifF, italic: true });
        const items = sub.split('•').map((x) => x.trim()).filter(Boolean);
        ['JADWAL', 'KUOTA', 'FORMAT'].forEach((k, i) => {
          const sy = 0.67 + i * 0.055;
          addRect(0.088, sy, 0.44, 0.0012, 'FFFFFF', 0.18);
          addText(0.088, sy + 0.01, 0.14, 0.035, k, { color: '8EA6DA', sizePt: 9.5, font: monoF, bold: true });
          addText(0.23, sy + 0.01, 0.298, 0.035, (items[i] || 'TERSEDIA').toUpperCase(), { color: 'FAF8F2', sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        });
        addText(0.088, 0.915, 0.84, 0.035, brand, { color: '8EA6DA', sizePt: 10, font: monoF, bold: true });
        return { layers, bgBase: '0E1C44' };
      }

      // 32. PACK_CV_ATS_PRO — Stone Outer Mat + 2-Column Swiss Monograph Sheet
      if (sku === 'PACK_CV_ATS_PRO' || arch === 'cv_ats') {
        addRect(0, 0, 1, 1, 'E6E2D9', 1);
        addRect(0.045, 0.045, 0.91, 0.91, 'FAF9F5', 1, 'CFC8BC', 1.2);
        addText(0.09, 0.085, 0.82, 0.035, badge, { color: '8F6B2E', sizePt: 10, font: monoF, bold: true });
        addText(0.09, 0.12, 0.82, 0.085, title.replace(/\n/g, ' '), { color: '111112', sizePt: 38, font: serifF });
        addText(0.09, 0.21, 0.82, 0.045, sub, { color: '57534E', sizePt: 13, font: sansF });
        addRect(0.09, 0.265, 0.82, 0.003, '111112', 1);
        // Left Col (01 Ringkasan + 02 Pengalaman)
        addText(0.09, 0.295, 0.46, 0.032, '01 / RINGKASAN PROFIL', { color: '8F6B2E', sizePt: 10, font: monoF, bold: true });
        addText(0.09, 0.335, 0.46, 0.11, 'Profesional adaptif dengan rekam jejak terukur di strategi merek, pemasaran digital, dan otomasi operasional.', { color: '3F3D39', sizePt: 12, font: sansF });
        addText(0.09, 0.47, 0.46, 0.032, '02 / PENGALAMAN & PENCAPAIAN', { color: '8F6B2E', sizePt: 10, font: monoF, bold: true });
        addText(0.09, 0.51, 0.46, 0.28, 'Lead Brand Strategist — Studio Lokal (2025 – NOW)\n• Menyusun sistem visual editorial & menaikkan konversi +65%.\n\nOperations & Growth — Nusantara Co. (2023 – 2025)\n• Merapikan laporan performa bulanan & database 1.200+ mitra.', { color: '111112', sizePt: 12, font: sansF });
        // Right Col (03 Pendidikan + 04 Core Skills)
        addText(0.585, 0.295, 0.325, 0.032, '03 / PENDIDIKAN', { color: '8F6B2E', sizePt: 10, font: monoF, bold: true });
        addText(0.585, 0.335, 0.325, 0.09, 'S1 Sistem Informasi\nUniversitas Nusantara · IPK 3.86', { color: '111112', sizePt: 12.5, font: sansF, bold: true });
        addText(0.585, 0.47, 0.325, 0.032, '04 / KOMPETENSI UTAMA', { color: '8F6B2E', sizePt: 10, font: monoF, bold: true });
        addText(0.585, 0.51, 0.325, 0.28, 'BRAND STRATEGY\nEDITORIAL DESIGN\nDATA ANALYTICS\nCAMPAIGN GROWTH\nUI / WEB SYSTEMS', { color: '57534E', sizePt: 10.5, font: monoF, bold: true });
        addRect(0.09, 0.86, 0.82, 0.002, 'DDD7CB', 1);
        addText(0.09, 0.878, 0.52, 0.04, cta, { color: '6E6C68', sizePt: 9.5, font: monoF, bold: true });
        addText(0.61, 0.878, 0.30, 0.04, brand, { color: '6E6C68', sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: 'E6E2D9' };
      }

      // 33. PACK_BUDGET_PLANNER — Muji Dot-Grid Border + Rice-Paper Kakeibo Sheet + Red Hanko Stamp
      if (sku === 'PACK_BUDGET_PLANNER' || arch === 'budget_planner') {
        addRect(0, 0, 1, 1, 'EBE6DA', 1);
        addRect(0.05, 0.05, 0.90, 0.90, 'FBF9F3', 1, '2B2926', 1.5);
        addRect(0.82, 0.085, 0.085, 0.085, '', 0, '9F3A2C', 1.8);
        addText(0.82, 0.09, 0.085, 0.075, '2027\nA4', { color: '9F3A2C', sizePt: 10.5, font: monoF, bold: true, align: 'center', valign: 'ctr' });
        addText(0.09, 0.088, 0.70, 0.035, badge, { color: '1B4D3E', sizePt: 10, font: monoF, bold: true });
        addText(0.09, 0.125, 0.70, 0.09, title.replace(/\n/g, ' '), { color: '1D1C1A', sizePt: 36, font: serifF, italic: true });
        const vals = sub.split(/[|•]/).map((x) => x.trim());
        addRect(0.09, 0.23, 0.82, 0.002, '2B2926', 1);
        [['PEMASUKAN', vals[0] || 'Rp 3,5 Jt', '1D1C1A'], ['PENGELUARAN', vals[1] || 'Rp 2,1 Jt', '1D1C1A'], ['TABUNGAN', vals[2] || 'Rp 1,4 Jt', '1B4D3E']].forEach(([l, v, c], i) => {
          const kx = 0.09 + i * 0.275;
          addText(kx, 0.25, 0.26, 0.03, l, { color: '6E6B64', sizePt: 9.5, font: monoF, bold: true });
          addText(kx, 0.285, 0.26, 0.06, v, { color: c, sizePt: 22, font: serifF });
        });
        addRect(0.09, 0.355, 0.82, 0.002, '2B2926', 1);
        [['01 · KEBUTUHAN HARIAN', '900.000  [ ✓ ]'], ['02 · KOS & INTERNET', '750.000  [ ✓ ]'], ['03 · TRANSPORTASI', '250.000  [ ✓ ]'], ['04 · DANA DARURAT 50/30/20', '1.000.000  [ ✓ ]']].forEach(([l, v], i) => {
          const ry = 0.395 + i * 0.085;
          addText(0.09, ry, 0.54, 0.05, l, { color: '1D1C1A', sizePt: 12.5, font: monoF });
          addText(0.63, ry, 0.28, 0.05, v, { color: '1B4D3E', sizePt: 12.5, font: monoF, bold: true, align: 'right' });
          addRect(0.09, ry + 0.058, 0.82, 0.0015, 'C8C2B4', 1);
        });
        addText(0.09, 0.81, 0.82, 0.035, cta, { color: '1D1C1A', sizePt: 10.5, font: monoF, bold: true });
        addRect(0.09, 0.85, 0.82, 0.008, 'DDD7CB', 1);
        addRect(0.09, 0.85, 0.54, 0.008, '1B4D3E', 1);
        addText(0.09, 0.885, 0.82, 0.035, brand, { color: '6E6B64', sizePt: 10, font: monoF });
        return { layers, bgBase: 'EBE6DA' };
      }

      // Fallback Editorial Layout (for custom / future trend SKUs)
      addPhoto(0, 0, 1, 1);
      addRect(0, 0, 1, 1, isLight ? 'F5F2EB' : '09090B', isLight ? 0.82 : 0.52);
      addText(0.07, 0.065, 0.86, 0.035, badge, { color: isLight ? acc : 'E4E4E7', sizePt: 11, font: monoF, bold: true });
      addText(0.07, 0.50, 0.86, 0.22, title, { color: isLight ? '141416' : 'FFFFFF', sizePt: 46, font: canvaFont(cfg.font || 'serif'), bold: cfg.font === 'impact' });
      addRect(0.07, 0.735, 0.86, 0.002, isLight ? '141416' : 'FFFFFF', 0.65);
      addText(0.07, 0.76, 0.86, 0.09, sub, { color: isLight ? '57534E' : 'D4D4D8', sizePt: 14.5, font: sansF });
      addText(0.07, 0.90, 0.54, 0.035, cta, { color: isLight ? '141416' : 'D4B886', sizePt: 10.5, font: monoF, bold: true });
      addText(0.62, 0.90, 0.31, 0.035, brand, { color: isLight ? '57534E' : 'A1A1AA', sizePt: 10.5, font: monoF, align: 'right' });
      return { layers, bgBase: isLight ? 'F5F2EB' : '09090B' };
    }

    function rotAttr(deg) {
      if (!deg) return '';
      return ` rot="${Math.round(deg * 60000)}"`;
    }

    function makePptxShapeXml(id, name, x, y, w, h, fill, alpha, stroke, strokeW, geom, rotDeg) {
      const fillXml = fill
        ? `<a:solidFill><a:srgbClr val="${fill}">${alpha < 1 ? `<a:alpha val="${Math.round(alpha * 100000)}"/>` : ''}</a:srgbClr></a:solidFill>`
        : '<a:noFill/>';
      const lnXml = stroke
        ? `<a:ln w="${Math.round((strokeW || 1.5) * 12700)}"><a:solidFill><a:srgbClr val="${stroke}"/></a:solidFill></a:ln>`
        : '<a:ln><a:noFill/></a:ln>';
      const avLst = geom === 'round2SameRect'
        ? '<a:avLst><a:gd name="adj1" fmla="val 50000"/><a:gd name="adj2" fmla="val 0"/></a:avLst>'
        : '<a:avLst/>';
      return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm${rotAttr(rotDeg)}><a:off x="${x}" y="${y}"/><a:ext cx="${Math.max(12700, w)}" cy="${Math.max(12700, h)}"/></a:xfrm><a:prstGeom prst="${geom || 'rect'}">${avLst}</a:prstGeom>${fillXml}${lnXml}</p:spPr></p:sp>`;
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
      return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm${rotAttr(layer.rotDeg)}><a:off x="${x}" y="${y}"/><a:ext cx="${Math.max(50000, w)}" cy="${Math.max(50000, h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square" anchor="${anchor}" lIns="36000" tIns="18000" rIns="36000" bIns="18000"/><a:lstStyle/>${paras}</p:txBody></p:sp>`;
    }

    function makePptxPicXml(id, name, rId, x, y, w, h, geom, alpha) {
      const alphaMod = (alpha != null && alpha < 1) ? `<a:alphaModFix amt="${Math.round(alpha * 100000)}"/>` : '';
      return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="0"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rId}">${alphaMod}</a:blip><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${Math.max(12700, w)}" cy="${Math.max(12700, h)}"/></a:xfrm><a:prstGeom prst="${geom || 'rect'}"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
    }

    // Generate 100% Canva-Native Editable .PPTX Blob (1-to-1 with Catalog & Studio Editor!)
    function buildCanvaPptxBlob(cfg, bgImg, logoImg, exportSeal) {
      const dim = EMU_SIZES[cfg.ratio || 'feed'] || EMU_SIZES.feed;
      const { cx: CX, cy: CY, w: W, h: H } = dim;
      const built = buildSemanticLayers(cfg);
      const photoLayer = built.layers.find((l) => l.kind === 'photo');
      const useImg = (cfg.sku === 'PACK_SHOPEE_TIKTOK_FRAME' && logoImg) ? logoImg : bgImg;

      // Crop photo to the EXACT pixel aspect ratio of photoLayer so Canva NEVER squishes it!
      const bgDataUrl = (photoLayer && useImg)
        ? rasterizeCoverJpegDataUrl(useImg, photoLayer.w * W, photoLayer.h * H, Boolean(cfg.light))
        : '';
      const bgBytes = dataUrlToBytes(bgDataUrl);
      const logoDataUrl = (logoImg && useImg !== logoImg) ? rasterizeLogoPngDataUrl(logoImg) : '';
      const logoBytes = dataUrlToBytes(logoDataUrl);

      let shapeId = 2;
      let bgUsed = false;
      const spTreeItems = [];
      const slideRels = [
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>',
      ];

      built.layers.forEach((ly, idx) => {
        const x = Math.round(ly.x * CX), y = Math.round(ly.y * CY);
        const w = Math.round(ly.w * CX), h = Math.round(ly.h * CY);
        if (ly.kind === 'photo') {
          if (bgBytes) {
            if (!bgUsed) {
              slideRels.push('<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/bg.jpg"/>');
              bgUsed = true;
            }
            spTreeItems.push(makePptxPicXml(shapeId++, 'Featured Photo (Ganti di Canva)', 'rId2', x, y, w, h, ly.geom, ly.alpha));
          } else {
            spTreeItems.push(makePptxShapeXml(shapeId++, 'Photo Placeholder', x, y, w, h, '1D1D22', 1, '', 0, ly.geom));
          }
        } else if (ly.kind === 'rect') {
          spTreeItems.push(makePptxShapeXml(shapeId++, `Shape ${idx + 1}`, x, y, w, h, ly.fill, ly.alpha, ly.stroke, ly.strokeW, ly.geom, ly.rotDeg));
        } else {
          spTreeItems.push(makePptxTextXml(shapeId++, `Editable Text ${idx + 1}`, x, y, w, h, ly));
        }
      });

      if (logoBytes) {
        const rIdLogo = bgUsed ? 'rId3' : 'rId2';
        slideRels.push(`<Relationship Id="${rIdLogo}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/>`);
        const lw = Math.round(CX * 0.15);
        const lh = Math.round(lw * ((logoImg && logoImg.height ? logoImg.height : 1) / (logoImg && logoImg.width ? logoImg.width : 1)));
        spTreeItems.push(makePptxPicXml(shapeId++, 'Brand Logo', rIdLogo, Math.round(CX * 0.79), Math.round(CY * 0.05), lw, Math.min(lh, Math.round(CY * 0.15)), 'rect', 1));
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
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

      const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>${xmlEsc(cfg.title || 'KazePlay Canva Design')}</dc:title>
  <dc:creator>${exportSeal === 'WHITELABEL' ? 'Editorial Studio' : 'KazePlay Studio'}</dc:creator>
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
      const masterRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>`;
      const layoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
      const layoutRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`;
      const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="KazePlay"><a:themeElements><a:clrScheme name="KazePlay"><a:dk1><a:srgbClr val="0E0E10"/></a:dk1><a:lt1><a:srgbClr val="FAF9F6"/></a:lt1><a:dk2><a:srgbClr val="2C2B29"/></a:dk2><a:lt2><a:srgbClr val="F2EFE9"/></a:lt2><a:accent1><a:srgbClr val="9A7640"/></a:accent1><a:accent2><a:srgbClr val="D92D20"/></a:accent2><a:accent3><a:srgbClr val="1B4D3E"/></a:accent3><a:accent4><a:srgbClr val="23408E"/></a:accent4><a:accent5><a:srgbClr val="6E6C68"/></a:accent5><a:accent6><a:srgbClr val="D4B886"/></a:accent6><a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme><a:fontScheme name="KazePlay"><a:majorFont><a:latin typeface="Playfair Display"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Plus Jakarta Sans"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="KazePlay"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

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
      if (bgUsed && bgBytes) files.push({ name: 'ppt/media/bg.jpg', bytes: bgBytes });
      if (logoBytes) files.push({ name: 'ppt/media/logo.png', bytes: logoBytes });

      return buildZipBlob(files);
    }

    // Generate TRUE Multi-Slide Canva-Native Editable .PPTX (7-Slide Editorial Carousel!)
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
        items.push(makePptxShapeXml(sid++, 'Frame', Math.round(0.05 * CX), Math.round(0.05 * CY), Math.round(0.90 * CX), Math.round(0.90 * CY), '', 0, accHex, 1.2, 'rect'));
        items.push(makePptxTextXml(sid++, 'Kicker', Math.round(0.09 * CX), Math.round(0.09 * CY), Math.round(0.58 * CX), Math.round(0.05 * CY), { text: kicker, color: accHex, sizePt: 11, font: 'Space Mono', bold: true, align: 'left', valign: 't' }));
        items.push(makePptxTextXml(sid++, 'SlideNum', Math.round(0.70 * CX), Math.round(0.09 * CY), Math.round(0.21 * CX), Math.round(0.05 * CY), { text: `0${n} / 0${list.length}`, color: mutHex, sizePt: 11, font: 'Space Mono', bold: true, align: 'right', valign: 't' }));
        items.push(makePptxShapeXml(sid++, 'TopRule', Math.round(0.09 * CX), Math.round(0.145 * CY), Math.round(0.82 * CX), Math.round(0.002 * CY), accHex, 0.55, '', 0, 'rect'));
        if (idx > 0 && idx < list.length - 1) {
          items.push(makePptxTextXml(sid++, 'BigNum', Math.round(0.09 * CX), Math.round(0.18 * CY), Math.round(0.24 * CX), Math.round(0.14 * CY), { text: `0${idx}`, color: accHex, sizePt: 58, font: 'Playfair Display', italic: true, align: 'left', valign: 't' }));
        }
        const titleY = idx === 0 ? 0.27 : (idx === list.length - 1 ? 0.28 : 0.34);
        items.push(makePptxTextXml(sid++, 'Headline', Math.round(0.09 * CX), Math.round(titleY * CY), Math.round(0.82 * CX), Math.round(0.26 * CY), { text: title, color: fgHex, sizePt: idx === 0 ? 44 : 34, font: 'Playfair Display', bold: false, italic: idx === 0, align: 'left', valign: 't' }));
        items.push(makePptxTextXml(sid++, 'BodyCopy', Math.round(0.09 * CX), Math.round((titleY + 0.27) * CY), Math.round(0.82 * CX), Math.round(0.24 * CY), { text: body, color: mutHex, sizePt: 16, font: 'Plus Jakarta Sans', bold: false, align: 'left', valign: 't' }));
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

      const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
      const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xmlEsc(list[0].title || 'KazePlay Carousel Deck')}</dc:title><dc:creator>${exportSeal === 'WHITELABEL' ? 'Editorial Studio' : 'KazePlay Studio'}</dc:creator><dc:subject>Multi-Slide Canva Editable Deck (${xmlEsc(exportSeal || 'KP-VERIFIED')})</dc:subject></cp:coreProperties>`;
      const presXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${presSlideIds.join('')}</p:sldIdLst><p:sldSz cx="${CX}" cy="${CY}" type="custom"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`;
      const presRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>\n${presSlideRels.join('\n')}\n</Relationships>`;
      const masterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`;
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

    // Generate TRUE Multi-Layer Editable Vector SVG (1-to-1 with Catalog & Studio Editor!)
    function buildMultiLayerSvgBlob(cfg, bgImg, logoImg, exportSeal) {
      const dim = EMU_SIZES[cfg.ratio || 'feed'] || EMU_SIZES.feed;
      const W = dim.w, H = dim.h;
      const built = buildSemanticLayers(cfg);
      const photoLayer = built.layers.find((l) => l.kind === 'photo');
      const useImg = (cfg.sku === 'PACK_SHOPEE_TIKTOK_FRAME' && logoImg) ? logoImg : bgImg;
      const bgDataUrl = (photoLayer && useImg)
        ? rasterizeCoverJpegDataUrl(useImg, photoLayer.w * W, photoLayer.h * H, Boolean(cfg.light))
        : '';
      const logoDataUrl = (logoImg && useImg !== logoImg) ? rasterizeLogoPngDataUrl(logoImg) : '';

      const defs = [];
      const nodes = [];
      built.layers.forEach((ly, idx) => {
        const x = Math.round(ly.x * W), y = Math.round(ly.y * H);
        const w = Math.max(1, Math.round(ly.w * W)), h = Math.max(1, Math.round(ly.h * H));
        const rot = ly.rotDeg ? ` transform="rotate(${ly.rotDeg} ${x + w / 2} ${y + h / 2})"` : '';
        if (ly.kind === 'photo') {
          if (!bgDataUrl) return;
          if (ly.geom === 'ellipse') {
            defs.push(`<clipPath id="cp${idx}"><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}"/></clipPath>`);
            nodes.push(`<image href="${bgDataUrl}" x="${x}" y="${y}" width="${w}" height="${h}" opacity="${ly.alpha}" clip-path="url(#cp${idx})" preserveAspectRatio="xMidYMid slice"/>`);
          } else {
            nodes.push(`<image href="${bgDataUrl}" x="${x}" y="${y}" width="${w}" height="${h}" opacity="${ly.alpha}" preserveAspectRatio="xMidYMid slice"/>`);
          }
        } else if (ly.kind === 'rect') {
          const fill = ly.fill ? `#${ly.fill}` : 'none';
          const stroke = ly.stroke ? `#${ly.stroke}` : 'none';
          if (ly.geom === 'ellipse') {
            nodes.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" fill-opacity="${ly.alpha}" stroke="${stroke}" stroke-width="${ly.strokeW}"${rot}/>`);
          } else if (ly.geom === 'triangle') {
            nodes.push(`<polygon points="${x + w / 2},${y} ${x + w},${y + h} ${x},${y + h}" fill="${fill}" fill-opacity="${ly.alpha}" stroke="${stroke}" stroke-width="${ly.strokeW}"${rot}/>`);
          } else if (ly.geom === 'diamond') {
            nodes.push(`<polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}" fill="${fill}" fill-opacity="${ly.alpha}" stroke="${stroke}" stroke-width="${ly.strokeW}"${rot}/>`);
          } else if (ly.geom === 'round2SameRect') {
            const r = Math.round(w / 2);
            nodes.push(`<path d="M${x},${y + h} L${x},${y + r} A${r},${r} 0 0 1 ${x + w},${y + r} L${x + w},${y + h} Z" fill="${fill}" fill-opacity="${ly.alpha}" stroke="${stroke}" stroke-width="${ly.strokeW}"${rot}/>`);
          } else {
            nodes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" fill-opacity="${ly.alpha}" stroke="${stroke}" stroke-width="${ly.strokeW}"${rot}/>`);
          }
        } else {
          const pxSz = Math.round((ly.sizePt || 20) * (W / 720));
          const anchor = ly.align === 'center' ? 'middle' : (ly.align === 'right' ? 'end' : 'start');
          const tx = ly.align === 'center' ? x + w / 2 : (ly.align === 'right' ? x + w : x);
          const lines = String(ly.text || '').split('\n');
          const baseY = ly.valign === 'ctr' ? y + h / 2 - ((lines.length - 1) * pxSz * 0.55) : y + pxSz;
          const tspans = lines.map((ln, li) => `<tspan x="${tx}" dy="${li === 0 ? 0 : Math.round(pxSz * 1.15)}">${xmlEsc(ln)}</tspan>`).join('');
          nodes.push(`<text x="${tx}" y="${Math.round(baseY)}" fill="#${ly.color}" font-family="${xmlEsc(ly.font)}, sans-serif" font-size="${pxSz}" font-weight="${ly.bold ? 700 : 400}" font-style="${ly.italic ? 'italic' : 'normal'}" text-anchor="${anchor}"${rot}>${tspans}</text>`);
        }
      });

      const logoTag = logoDataUrl
        ? `<image href="${logoDataUrl}" x="${Math.round(W * 0.79)}" y="${Math.round(H * 0.05)}" width="${Math.round(W * 0.15)}" height="${Math.round(W * 0.15)}" preserveAspectRatio="xMidYMid meet"/>`
        : '';

      const svg = `<?xml version="1.0" encoding="UTF-8"?>
<!-- KazePlay Verified Commercial License: ${xmlEsc(exportSeal || 'KP-VERIFIED')} | Multi-Layer Editable Vector -->
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <title>${xmlEsc(cfg.title || 'KazePlay Design')}</title>
  ${defs.length ? `<defs>${defs.join('')}</defs>` : ''}
  <rect width="${W}" height="${H}" fill="#${cleanHex(built.bgBase, '0E0E10')}"/>
  <g id="kazeplay-editable-layers">
    ${nodes.join('\n    ')}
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
