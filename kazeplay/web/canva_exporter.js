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
      feed: { cx: 10287000, cy: 10287000, w: 2160, h: 2160 },
      portrait: { cx: 8572500, cy: 10715625, w: 1620, h: 2025 },
      story: { cx: 6858000, cy: 12192000, w: 1080, h: 1920 },
      poster: { cx: 8572500, cy: 11430000, w: 1620, h: 2160 },
      ppt: { cx: 12192000, cy: 6858000, w: 1920, h: 1080 },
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
    function rasterizeCoverJpegDataUrl(img, targetW, targetH, light, filterCss, photoMode) {
      if (typeof document === 'undefined' || !img) return '';
      const W = Math.max(160, Math.round(targetW));
      const H = Math.max(160, Math.round(targetH));
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      try { ctx.imageSmoothingQuality = 'high'; } catch (_) {}
      ctx.fillStyle = light ? '#FAF9F6' : '#0E0E10';
      ctx.fillRect(0, 0, W, H);
      if (filterCss && filterCss !== 'none') {
        try { ctx.filter = filterCss; } catch (_) {}
      }
      if (photoMode === 'contain') {
        const sc = Math.min((W - 16) / img.width, (H - 16) / img.height);
        const dw = img.width * sc, dh = img.height * sc;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else {
        const ir = img.width / img.height;
        const cr = W / H;
        let sw = img.width, sh = img.height, sx = 0, sy = 0;
        if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; }
        else { sh = img.width / cr; sy = (img.height - sh) / 2; }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      }
      ctx.filter = 'none';
      return HTMLCanvasElement.prototype.toDataURL.call(c, 'image/jpeg', 0.96);
    }

    function rasterizeLogoPngDataUrl(img) {
      if (typeof document === 'undefined' || !img) return '';
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return HTMLCanvasElement.prototype.toDataURL.call(c, 'image/png');
    }

    function rasterizeQrPngDataUrl(cfg) {
      if (typeof document === 'undefined' || !cfg || !cfg.showQr) return '';
      if (!root.KazePro2 || !root.KazePro2._drawQr) return '';
      const rawUrl = String(cfg.qrUrl || '').trim();
      const digits = String(cfg.phone || '').replace(/\D/g, '');
      const qrText = rawUrl || (digits ? `https://wa.me/${digits.startsWith('0') ? '62' + digits.slice(1) : digits}` : 'https://kazeplay.vercel.app');
      try {
        const c = document.createElement('canvas');
        c.width = 320;
        c.height = 320;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 320, 320);
        root.KazePro2._drawQr(ctx, qrText, 18, 18, 284, '#0E0E10');
        return HTMLCanvasElement.prototype.toDataURL.call(c, 'image/png');
      } catch (_) {
        return '';
      }
    }

    function buildCorpInfoFallback(cfg) {
      if (!cfg) return '';
      return [
        cfg.dateTime ? String(cfg.dateTime).trim() : '',
        cfg.location ? String(cfg.location).trim() : '',
        cfg.phone ? String(cfg.phone).trim() : '',
        cfg.social ? String(cfg.social).trim() : '',
      ].filter(Boolean).join('  ·  ');
    }

    // =========================================================================
    // 1-TO-1 SKU-EXACT SEMANTIC LAYER ENGINE (ALL 38 GRAPHIC SKUs MATCHED!)
    // Shared by BOTH .PPTX (Canva native editable) & Multi-Layer Vector .SVG!
    // Maps EVERY coordinate through exact KazeFineArt stageTransform so 1:1, 9:16,
    // 3:4, and 16:9 exports align pixel-for-pixel with Studio Canvas!
    // =========================================================================
    function buildSemanticLayers(cfg, dimOverride) {
      const sku = String(cfg.sku || '').toUpperCase();
      const dim = dimOverride || EMU_SIZES[cfg.ratio || 'feed'] || EMU_SIZES.feed;
      // 1-to-1 sync with KazeFineArt Museum & 12-Legends Engine (38 graphic SKUs!)
      // Only bypass FineArt if user explicitly chose a non-auto agency layoutMode override!
      const useFineArt = !(cfg.layoutMode && cfg.layoutMode !== 'auto');
      const faEngine = useFineArt ? (root.KazeFineArt || (typeof require === 'function' ? (() => { try { return require('./fine_art_core'); } catch (_) { return null; } })() : null)) : null;
      if (faEngine && faEngine.has(sku)) {
        const spec = faEngine.getCanvaSpec(sku, cfg);
        const tr = faEngine.getStageTransform
          ? faEngine.getStageTransform(dim.w, dim.h, cfg, { allowQrHeadless: true })
          : { W: dim.w, H: dim.h, ox: 0, oy: 0, stageW: dim.w, stageH: dim.h, outerOx: 0, outerOy: 0, outerScale: dim.w / 1080, hasCorpBar: false, hasQr: false };

        const mapStage = (nx, ny, nw, nh, isOuter) => {
          const sx = isOuter ? tr.outerOx : tr.ox;
          const sy = isOuter ? tr.outerOy : tr.oy;
          const sw = isOuter ? (1080 * tr.outerScale) : tr.stageW;
          const sh = isOuter ? (1080 * tr.outerScale) : tr.stageH;
          return {
            x: (sx + nx * sw) / dim.w,
            y: (sy + ny * sh) / dim.h,
            w: (nw * sw) / dim.w,
            h: (nh * sh) / dim.h,
          };
        };

        const slideWPt = (dim.cx / 914400) * 72;
        const stagePtPer1080 = ((tr.stageW / dim.w) * slideWPt) / 1080;
        const outerPtPer1080 = (((1080 * tr.outerScale) / dim.w) * slideWPt) / 1080;

        const faLayers = [];
        const hasCustomPhoto = Boolean(cfg.hasCustomProductPhoto || cfg.productPhotoDataUrl);

        // 1. Base Ultra-HD Vector Artwork Layer (clean artOnly without baked text -> ZERO double text in Canva!)
        // For Packs-B photo-slot SKUs (e.g. Cafe/Beauty/MediaKit), the photo sits inside an architectural cutout window,
        // so place the photo layer ABOVE art.png (clickable & swappable in Canva!) with matching clip geometry.
        if (!spec.photoSlot && hasCustomPhoto && String(cfg.photoMode || 'frame') === 'backdrop') {
          const m = mapStage(0, 0, 1, 1, false);
          faLayers.push({ kind: 'photo', ...m, geom: 'rect', alpha: 0.18 });
        }

        faLayers.push({ kind: 'fine_art', x: 0, y: 0, w: 1, h: 1, sku });

        // 2. Separate Clickable & Swappable Photo Layer ABOVE art.png!
        //    - For Legends SKUs: ONLY when user actually uploaded a product/couple/speaker photo (`hasCustomPhoto`)
        //    - For Packs-B photo-slot SKUs (`!spec.isLegends && spec.photoSlot`): ALWAYS editable & swappable!
        if (spec.photoSlot && (hasCustomPhoto || !spec.isLegends)) {
          const m = mapStage(spec.photoSlot.x, spec.photoSlot.y, spec.photoSlot.w, spec.photoSlot.h, false);
          faLayers.push({
            kind: 'photo', ...m,
            geom: spec.photoSlot.geom || 'rect', alpha: 1,
          });
        } else if (!spec.photoSlot && hasCustomPhoto && String(cfg.photoMode || 'frame') !== 'backdrop') {
          const hasTopRightLogo = Boolean(cfg.logoDataUrl) && String(cfg.logoPos || 'top-right') === 'top-right';
          const fx = (1012 - 196) / 1080, fy = (hasTopRightLogo ? 264 : 114) / 1080;
          const fm = mapStage(fx - 8 / 1080, fy - 8 / 1080, 212 / 1080, 212 / 1080, false);
          const pm = mapStage(fx, fy, 196 / 1080, 196 / 1080, false);
          const strokeHex = cleanHex((cfg.accentTouched && cfg.accent) ? cfg.accent : 'D4B886', 'D4B886');
          faLayers.push({ kind: 'rect', ...fm, fill: '0E0E10', alpha: 1, stroke: strokeHex, strokeW: 2.2, geom: 'rect', rotDeg: 0 });
          faLayers.push({ kind: 'photo', ...pm, geom: 'rect', alpha: 1 });
        }

        // 3. Exact 1-to-1 Editable Native Shapes & Text Boxes (mapped through stageTransform!)
        const pushLayer = (tl) => {
          const isOuter = Boolean(tl.isOuterStage);
          const m = mapStage(tl.x, tl.y, tl.w, tl.h, isOuter);
          if (tl.kind === 'rect') {
            faLayers.push({
              kind: 'rect', ...m,
              fill: tl.fill ? cleanHex(tl.fill) : '',
              alpha: tl.alpha == null ? 1 : tl.alpha,
              stroke: tl.stroke ? cleanHex(tl.stroke) : '',
              strokeW: tl.strokeW || 1.2,
              geom: tl.geom || 'rect',
              rotDeg: tl.rotDeg || 0,
            });
            return;
          }
          const str = String(tl.text || '').trim();
          if (!str) return;
          const ptMul = isOuter ? outerPtPer1080 : stagePtPer1080;
          const exactPt = tl.px1080
            ? Math.max(7.5, Math.round(tl.px1080 * ptMul * 10) / 10)
            : Math.max(7.5, Math.round((tl.sizePt || 20) * (ptMul / 0.75) * 10) / 10);
          faLayers.push({
            kind: 'text', ...m,
            text: str,
            color: cleanHex(tl.color, '141416'),
            sizePt: exactPt,
            exactPt: true,
            font: tl.font || 'Playfair Display',
            bold: Boolean(tl.bold),
            italic: Boolean(tl.italic),
            align: tl.align || 'left',
            valign: tl.valign || 't',
            rotDeg: tl.rotDeg || 0,
          });
        };

        (spec.textLayers || []).forEach(pushLayer);
        (spec.corpLayers || []).forEach(pushLayer);

        return { bgBase: cleanHex(spec.bgBase, 'FAF9F6'), layers: faLayers, isFineArt: true, stageTransform: tr, mapStage };
      }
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

      // 2A. PACK_AGENCY_WHITELABEL — Distinct Architectural Obsidian & Burnished Gold B2B Monograph
      if (sku === 'PACK_AGENCY_WHITELABEL') {
        const gold = cleanHex((cfg.accent && !['#0E0E10', '#0A0A0B', '#111112', '#000000'].includes(String(cfg.accent).toUpperCase())) ? cfg.accent : '#D4B886', 'D4B886');
        addRect(0, 0, 1, 1, '0D0D0F', 1);
        addRect(0.048, 0.048, 0.904, 0.904, '', 0, gold, 1.3);
        addText(0.075, 0.07, 0.56, 0.038, badge, { color: gold, sizePt: 10.5, font: monoF, bold: true });
        addText(0.64, 0.07, 0.285, 0.038, 'COMMERCIAL LICENSE', { color: '9E9B95', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.71, 0.20, 0.19, 0.19, '', 0, gold, 1.5, 'ellipse');
        addText(0.71, 0.23, 0.19, 0.13, 'B2B AGENCY\n0% Mark', { color: 'FAF8F3', sizePt: 13, font: serifF, italic: true, align: 'center', valign: 'ctr' });
        ['01 / ZERO FOOTER KAZEPLAY DI /u & /m', '02 / EXPORT PDF & PPTX ATAS NAMA AGENSI', '03 / UNLIMITED KLIEN · 30 HARI PENUH'].forEach((sp, i) => {
          addText(0.075, 0.22 + i * 0.045, 0.58, 0.036, sp, { color: 'D4CFC5', sizePt: 10, font: monoF, bold: true });
        });
        addText(0.075, 0.56, 0.85, 0.035, sub.toUpperCase(), { color: gold, sizePt: 10, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.075, 0.605, 0.85, 0.10, tLines[0] || 'Studio Kamu.', { color: 'FAF8F3', sizePt: 48, font: serifF });
        if (tLines[1]) addText(0.075, 0.695, 0.85, 0.10, tLines.slice(1).join(' '), { color: gold, sizePt: 48, font: serifF, italic: true });
        addRect(0.075, 0.845, 0.85, 0.002, gold, 0.45);
        addText(0.075, 0.865, 0.52, 0.065, cfg.cta || 'Rp 149.000 / 30 hari', { color: 'FAF8F3', sizePt: 22, font: serifF });
        addText(0.60, 0.88, 0.325, 0.04, brand, { color: gold, sizePt: 10, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '0D0D0F' };
      }

      // 2B. PACK_SULTAN_ALL_ACCESS — Area17 Emerald Prism Pro Pass Monograph
      if (sku === 'PACK_SULTAN_ALL_ACCESS') {
        const isAgency = false;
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

      // 3. PACK_FREE_STARTER — Stripe Press / Criterion Specimen Edition N° 00 (35mm Linen Monograph)
      if (sku === 'PACK_FREE_STARTER') {
        const cyp = cleanHex(cfg.accent, '123C2D');
        addRect(0, 0, 1, 1, 'F4F0E6', 1);
        addText(0.065, 0.055, 0.58, 0.035, badge, { color: '6E6A63', sizePt: 10, font: monoF, bold: true });
        addText(0.65, 0.055, 0.285, 0.035, cta, { color: cyp, sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.065, 0.095, 0.87, 0.002, '0E0E10', 1);
        addText(0.065, 0.21, 0.40, 0.032, 'EDITION N° 00 · FIRST LIGHT', { color: '9A7640', sizePt: 9.5, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.065, 0.255, 0.41, 0.11, tLines[0] || 'Starter', { color: '0E0E10', sizePt: 48, font: serifF });
        if (tLines[1]) addText(0.065, 0.345, 0.41, 0.11, tLines.slice(1).join(' '), { color: cyp, sizePt: 48, font: serifF, italic: true });
        addRect(0.065, 0.485, 0.33, 0.0015, 'D5CFC2', 1);
        addText(0.065, 0.515, 0.40, 0.24, sub, { color: '4B4843', sizePt: 12.5, font: sansF });
        // Right Gallery-Matted 35mm Fine-Art Photograph Plate
        addRect(0.49, 0.19, 0.445, 0.59, 'FAF8F3', 1, 'D4CFC3', 1.2);
        addPhoto(0.506, 0.206, 0.413, 0.51);
        addText(0.506, 0.735, 0.36, 0.03, 'PLATE 00 — 35MM LINEN ARCHIVE', { color: '6E6A63', sizePt: 9, font: monoF, bold: true });
        addRect(0.065, 0.87, 0.87, 0.0015, '0E0E10', 1);
        addText(0.065, 0.90, 0.42, 0.04, brand, { color: '0E0E10', sizePt: 10.5, font: monoF, bold: true });
        addText(0.52, 0.90, 0.415, 0.04, 'CANVA PPTX · SVG · PNG HD · PDF A4', { color: '6E6A63', sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: 'F4F0E6' };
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

      // 9. PACK_IDUL_ADHA_SANTRI — Split Cypress Left + Full-Bleed Sunlit 35mm Alabaster Arch Right
      if (sku === 'PACK_IDUL_ADHA_SANTRI') {
        const gold = cleanHex(cfg.accent, 'D4B886');
        addRect(0, 0, 0.48, 1, '10271E', 1);
        addPhoto(0.48, 0, 0.52, 1);
        addRect(0.48, 0, 0.52, 1, '10271E', 0.36);
        addRect(0.50, 0.048, 0.46, 0.904, '', 0, gold, 1.2);
        addText(0.055, 0.055, 0.37, 0.035, badge, { color: gold, sizePt: 10, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.055, 0.185, 0.37, 0.10, tLines[0] || 'Idul Adha', { color: 'FAF6EE', sizePt: 44, font: serifF });
        if (tLines[1]) addText(0.055, 0.275, 0.37, 0.10, tLines.slice(1).join(' '), { color: gold, sizePt: 44, font: serifF, italic: true });
        addRect(0.055, 0.40, 0.30, 0.002, gold, 0.55);
        addText(0.055, 0.43, 0.37, 0.24, sub, { color: 'CBD8D1', sizePt: 12.5, font: sansF });
        const ctas = cta.split(/[·•]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
        ctas.forEach((c, i) => {
          addText(0.055, 0.77 + i * 0.042, 0.37, 0.035, `0${i + 1} / ${c}`, { color: gold, sizePt: 9.5, font: monoF, bold: true });
        });
        addText(0.055, 0.915, 0.37, 0.035, brand, { color: '8FA89C', sizePt: 9.5, font: monoF, bold: true });
        addRect(0.62, 0.38, 0.24, 0.24, '', 0, 'FAF6EE', 1.3, 'rect');
        addRect(0.62, 0.38, 0.24, 0.24, '', 0, 'FAF6EE', 1.3, 'diamond');
        addText(0.52, 0.905, 0.42, 0.035, '1448H · RUB EL HIZB ARCHIVE', { color: 'FAF6EE', sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '10271E' };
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

      // 11. PACK_WISUDA_GRAD — Oxford / Yale Midnight Sculptural Convocation Monograph
      if (sku === 'PACK_WISUDA_GRAD') {
        const gold = cleanHex((cfg.accent && !['#1E3A8A', '#0C215A', '#0E0E10', '#1D4ED8'].includes(String(cfg.accent).toUpperCase())) ? cfg.accent : '#D8BC7A', 'D8BC7A');
        addRect(0, 0, 1, 1, '0B1A42', 1);
        addRect(0.042, 0.042, 0.916, 0.916, '', 0, gold, 1.4);
        addRect(0.054, 0.054, 0.892, 0.892, '', 0, '5E5C60', 0.9);
        addText(0.075, 0.072, 0.56, 0.035, badge, { color: '9EB4E4', sizePt: 10, font: monoF, bold: true });
        addText(0.64, 0.072, 0.285, 0.035, 'HONORIS · MMXXVII', { color: gold, sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.42, 0.22, 0.16, 0.16, '', 0, gold, 1.6, 'ellipse');
        addText(0.42, 0.25, 0.16, 0.10, '27', { color: gold, sizePt: 34, font: serifF, italic: true, align: 'center', valign: 'ctr' });
        addText(0.08, 0.43, 0.84, 0.12, title.replace(/\n/g, ' '), { color: 'FAF8F2', sizePt: 58, font: serifF, align: 'center' });
        addRect(0.39, 0.565, 0.22, 0.002, gold, 0.55);
        addText(0.10, 0.59, 0.80, 0.06, sub, { color: gold, sizePt: 21, font: serifF, italic: true, align: 'center' });
        addRect(0.14, 0.70, 0.72, 0.13, 'FAF7F0', 1, gold, 1.4);
        addText(0.16, 0.72, 0.68, 0.04, 'OFFICIAL GRADUATION EDITION · 4 FORMATS INCLUDED', { color: '0B1A42', sizePt: 9.5, font: monoF, bold: true, align: 'center' });
        addText(0.16, 0.765, 0.68, 0.045, cta, { color: '8F6B2E', sizePt: 11, font: monoF, bold: true, align: 'center' });
        addText(0.075, 0.905, 0.50, 0.035, brand, { color: '9EB4E4', sizePt: 10, font: monoF, bold: true });
        addText(0.60, 0.905, 0.325, 0.035, 'KAZEPLAY ARCHIVE', { color: gold, sizePt: 10, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: '0B1A42' };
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

      // 13. PACK_HARBOLNAS_SALE — Full-Bleed 35mm Obsidian Flagship Bag + Studio Dumbar 70%
      if (sku === 'PACK_HARBOLNAS_SALE') {
        const red = cleanHex(cfg.accent, 'DF3C24');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0, 0.56, 1, '09090B', 0.62);
        addRect(0, 0.66, 1, 0.34, '09090B', 0.80);
        addText(0.065, 0.055, 0.56, 0.035, 'DOUBLE DATE ARCHIVE · 11.11 / 12.12', { color: 'D4D0C8', sizePt: 10, font: monoF, bold: true });
        addText(0.64, 0.055, 0.295, 0.035, brand, { color: 'FAF8F3', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.065, 0.19, 0.34, 0.034, red, 1);
        addText(0.075, 0.19, 0.32, 0.034, badge.slice(0, 28), { color: 'FAF9F6', sizePt: 9.5, font: monoF, bold: true, valign: 'ctr' });
        const pct = (String(sub || title).match(/\d+%/) || ['70%'])[0];
        addText(0.06, 0.245, 0.50, 0.22, pct, { color: 'FAF9F6', sizePt: 112, font: impF, bold: true });
        addText(0.065, 0.455, 0.45, 0.038, 'OFF · CURATED DROP', { color: red, sizePt: 10.5, font: monoF, bold: true });
        addRect(0.065, 0.80, 0.87, 0.0015, 'FAF8F3', 0.28);
        addText(0.065, 0.825, 0.87, 0.09, title.replace(/\n/g, ' '), { color: 'FAF8F3', sizePt: 44, font: serifF, italic: true });
        addText(0.065, 0.92, 0.87, 0.035, cta, { color: 'C8C4BC', sizePt: 9.5, font: monoF, bold: true });
        return { layers, bgBase: '09090B' };
      }

      // 14. PACK_NATAL_YEAREND — Diptyque / Kinfolk Full-Bleed 35mm Nordic Brass Candle & Crystal Caustics
      if (sku === 'PACK_NATAL_YEAREND') {
        const gold = cleanHex(cfg.accent, 'E0C382');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0, 1, 0.24, '08120E', 0.52);
        addRect(0, 0.64, 1, 0.36, '08120E', 0.82);
        addRect(0.045, 0.045, 0.91, 0.91, '', 0, gold, 1.2);
        addText(0.072, 0.068, 0.58, 0.035, badge, { color: gold, sizePt: 10, font: monoF, bold: true });
        addText(0.66, 0.068, 0.268, 0.035, '25 · 12 · 2027', { color: 'E8DFCE', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addText(0.10, 0.69, 0.80, 0.032, 'SOLSTICE EDITION · HAMPERS & YEAR-END GALA', { color: gold, sizePt: 9.5, font: monoF, bold: true, align: 'center' });
        addText(0.08, 0.735, 0.84, 0.11, title.replace(/\n/g, ' '), { color: 'FAF7EE', sizePt: 48, font: serifF, italic: true, align: 'center' });
        addRect(0.32, 0.865, 0.36, 0.0015, gold, 0.45);
        addText(0.08, 0.888, 0.84, 0.038, cta, { color: 'DFD5BE', sizePt: 9.5, font: monoF, bold: true, align: 'center' });
        return { layers, bgBase: '08120E' };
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

      // 16. PACK_AQIQAH_KHITANAN — Full-Bleed 35mm Sunlit Olive & Deckle-Edge Cotton Paper Letterpress
      if (sku === 'PACK_AQIQAH_KHITANAN') {
        const cyp = cleanHex(cfg.accent, '153328');
        addPhoto(0, 0, 1, 1);
        addText(0.055, 0.045, 0.56, 0.032, badge, { color: '4A4338', sizePt: 9.5, font: monoF, bold: true });
        addText(0.62, 0.045, 0.325, 0.032, 'COTTON-RAG LETTERPRESS', { color: '4A4338', sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        addText(0.34, 0.23, 0.41, 0.045, '☾', { color: '9A7640', sizePt: 22, font: serifF, align: 'center' });
        addText(0.34, 0.295, 0.41, 0.03, 'WALIMATUL AQIQAH · DOA RESTU', { color: '8F6B2E', sizePt: 9, font: monoF, bold: true, align: 'center' });
        addText(0.34, 0.34, 0.41, 0.19, title, { color: '18241E', sizePt: 36, font: serifF, italic: true, align: 'center' });
        addRect(0.47, 0.545, 0.15, 0.0015, '8F6B2E', 0.55);
        addText(0.34, 0.57, 0.41, 0.18, sub, { color: '4B463F', sizePt: 13.5, font: serifF, italic: true, align: 'center' });
        addText(0.34, 0.77, 0.41, 0.035, cta, { color: cyp, sizePt: 9, font: monoF, bold: true, align: 'center' });
        addText(0.055, 0.925, 0.48, 0.03, brand, { color: '575046', sizePt: 9, font: monoF, bold: true });
        return { layers, bgBase: 'E8DFCE' };
      }

      // 17. PACK_ULANG_TAHUN_PARTY — Vogue Living Parisian Soirée (Full-Bleed 35mm Cake & Candle)
      if (sku === 'PACK_ULANG_TAHUN_PARTY') {
        const gold = cleanHex(cfg.accent, 'E5C685');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0, 1, 0.22, '0E0C0A', 0.52);
        addRect(0, 0.60, 1, 0.40, '0E0C0A', 0.80);
        addRect(0.045, 0.045, 0.91, 0.91, '', 0, gold, 1.2);
        addText(0.072, 0.068, 0.54, 0.035, badge, { color: 'FAF6EE', sizePt: 10, font: monoF, bold: true });
        addText(0.62, 0.068, 0.308, 0.035, `N° ${String(cfg.monogram || '17')} · PARISIAN SOIRÉE`, { color: gold, sizePt: 10, font: monoF, bold: true, align: 'right' });
        const parts = sub.split('•').map((x) => x.trim());
        addText(0.10, 0.655, 0.80, 0.032, parts.slice(0, 2).join(' · ').toUpperCase(), { color: gold, sizePt: 9.5, font: monoF, bold: true, align: 'center' });
        addText(0.08, 0.695, 0.84, 0.16, title, { color: 'FAF8F3', sizePt: 46, font: serifF, italic: true, align: 'center' });
        addRect(0.35, 0.865, 0.30, 0.0015, gold, 0.45);
        addText(0.10, 0.888, 0.80, 0.038, cta, { color: 'E5DFD3', sizePt: 9.5, font: monoF, bold: true, align: 'center' });
        return { layers, bgBase: '0E0C0A' };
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

      // 20. PACK_BARBER_DISTRO — Aesop x Tokyo Atelier Full-Bleed 35mm Damascus Shears & Basalt Grooming Menu
      if (sku === 'PACK_BARBER_DISTRO') {
        const gold = cleanHex(cfg.accent === '#DC2626' ? '#D4B886' : cfg.accent, 'D4B886');
        addPhoto(0, 0, 1, 1);
        addRect(0, 0.50, 1, 0.50, '0A0A0C', 0.82);
        addRect(0.045, 0.045, 0.91, 0.91, '', 0, gold, 1.1);
        addText(0.072, 0.068, 0.58, 0.035, badge, { color: gold, sizePt: 10, font: monoF, bold: true });
        addText(0.66, 0.068, 0.268, 0.035, brand, { color: 'D4D0C8', sizePt: 10, font: monoF, bold: true, align: 'right' });
        addText(0.072, 0.545, 0.85, 0.032, cta, { color: gold, sizePt: 9.5, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.072, 0.585, 0.85, 0.095, tLines[0] || 'Precision', { color: 'FAF9F6', sizePt: 46, font: serifF });
        if (tLines[1]) addText(0.072, 0.665, 0.85, 0.095, tLines.slice(1).join(' '), { color: gold, sizePt: 46, font: serifF, italic: true });
        const rows = sub.split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
        (rows.length ? rows : ['SIGNATURE HAIRCUT | 40K', 'HOT TOWEL SHAVE | 25K', 'FULL STYLING SET | 60K']).forEach((r, i) => {
          const [nm, pr] = r.split('|');
          const ry = 0.775 + i * 0.048;
          addRect(0.072, ry - 0.008, 0.856, 0.0012, gold, 0.24);
          addText(0.072, ry, 0.62, 0.035, (nm || r).trim().toUpperCase(), { color: 'E4E0D8', sizePt: 10.5, font: monoF, bold: true });
          addText(0.70, ry, 0.228, 0.035, (pr || '40K').trim().toUpperCase(), { color: gold, sizePt: 10.5, font: monoF, bold: true, align: 'right' });
        });
        return { layers, bgBase: '0A0A0C' };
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

      // 26. PACK_MEDIA_KIT_INFLUENCER — Vogue Business Obsidian & Champagne Gold Talent Monograph
      if (sku === 'PACK_MEDIA_KIT_INFLUENCER') {
        const gold = cleanHex(cfg.accent === '#6D28D9' ? '#D4B886' : cfg.accent, 'D4B886');
        addRect(0, 0, 0.48, 1, '0E0E10', 1);
        addPhoto(0.48, 0, 0.52, 1);
        addRect(0.50, 0.048, 0.46, 0.904, '', 0, gold, 1.1);
        addText(0.055, 0.055, 0.37, 0.035, badge, { color: gold, sizePt: 10, font: monoF, bold: true });
        const tLines = title.split('\n');
        addText(0.055, 0.175, 0.37, 0.10, tLines[0] || 'Media', { color: 'FAF9F6', sizePt: 48, font: serifF });
        if (tLines[1]) addText(0.055, 0.265, 0.37, 0.10, tLines.slice(1).join(' '), { color: gold, sizePt: 48, font: serifF, italic: true });
        const stats = sub.split('•').map((x) => x.trim()).filter(Boolean).slice(0, 3);
        (stats.length ? stats : ['48.5K | FOLLOWERS', '6.8% | ENGAGEMENT', '350K | REELS REACH']).forEach((st, i) => {
          const [v, l] = st.split('|');
          const sy = 0.49 + i * 0.105;
          addRect(0.055, sy, 0.37, 0.0015, gold, 0.32);
          addText(0.055, sy + 0.015, 0.20, 0.06, (v || st).trim(), { color: 'FAF9F6', sizePt: 28, font: serifF });
          addText(0.24, sy + 0.03, 0.185, 0.035, (l || 'METRIC').trim().toUpperCase(), { color: gold, sizePt: 9, font: monoF, bold: true, align: 'right' });
        });
        addText(0.055, 0.915, 0.38, 0.035, brand, { color: '9E9B95', sizePt: 9.5, font: monoF, bold: true });
        return { layers, bgBase: '0E0E10' };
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

      // 28. PACK_STUDENT_PPT_CV — Pentagram x ETH Layered Archival 16:9 Presentation Deck Mockup
      if (sku === 'PACK_STUDENT_PPT_CV') {
        const red = cleanHex(cfg.accent, 'C84B31');
        addRect(0, 0, 1, 1, '161618', 1);
        addText(0.065, 0.052, 0.56, 0.035, badge, { color: 'B8B3A8', sizePt: 10, font: monoF, bold: true });
        addText(0.64, 0.052, 0.295, 0.035, cta, { color: 'D4B886', sizePt: 10, font: monoF, bold: true, align: 'right' });
        // Back Slide 02
        addRect(0.275, 0.15, 0.66, 0.37, 'EAE5D9', 1, 'C8C2B4', 1.2);
        addText(0.30, 0.172, 0.38, 0.03, '02 / METODOLOGI & ANALISIS DATA', { color: '57534E', sizePt: 9, font: monoF, bold: true });
        addText(0.70, 0.172, 0.21, 0.03, '+42.8% GROWTH', { color: red, sizePt: 9, font: monoF, bold: true, align: 'right' });
        // Front Hero Slide 01
        addRect(0.065, 0.41, 0.78, 0.44, 'FAF8F2', 1, '141416', 1.4);
        addRect(0.065, 0.41, 0.012, 0.44, red, 1);
        addText(0.105, 0.435, 0.38, 0.03, 'SLIDE 01 · TESIS & STRATEGI', { color: '6E6C68', sizePt: 9.5, font: monoF, bold: true });
        addText(0.50, 0.435, 0.31, 0.03, 'CANVA & POWERPOINT 16:9', { color: red, sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        addRect(0.105, 0.468, 0.705, 0.0015, '141416', 1);
        addText(0.105, 0.485, 0.12, 0.14, '01', { color: '141416', sizePt: 56, font: serifF });
        addText(0.22, 0.49, 0.58, 0.16, title, { color: '141416', sizePt: 34, font: serifF, italic: true });
        addText(0.105, 0.76, 0.70, 0.055, sub.toUpperCase(), { color: '2C2B29', sizePt: 9, font: monoF, bold: true });
        addText(0.065, 0.915, 0.56, 0.035, brand, { color: '9E9A90', sizePt: 9.5, font: monoF, bold: true });
        return { layers, bgBase: '161618' };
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

      // 30. PACK_WORKSHEET_ANAK — Muji x Kinfolk Kids Tactile Montessori Publication (35mm Beechwood Blocks)
      if (sku === 'PACK_WORKSHEET_ANAK') {
        const terra = cleanHex(cfg.accent, 'C84B31');
        addRect(0, 0, 1, 1, 'F5F1E8', 1);
        addRect(0, 0, 0.018, 1, terra, 1);
        addText(0.068, 0.055, 0.52, 0.035, badge, { color: '57534E', sizePt: 10, font: monoF, bold: true });
        addText(0.60, 0.055, 0.34, 0.035, 'PRINTABLE A4 BOOK', { color: terra, sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.068, 0.148, 0.872, 0.415, 'FAF8F3', 1, 'D4CDC0', 1.2);
        addPhoto(0.08, 0.16, 0.848, 0.391);
        [['A', 'C84B31'], ['a', '23408E'], ['B', 'C99335'], ['b', '2E7D5B'], ['C', 'C84B31'], ['c', '23408E']].forEach(([ch, col], i) => {
          const tx = 0.068 + i * 0.148;
          addRect(tx, 0.60, 0.134, 0.075, 'FCF9F2', 1, 'CFC7B8', 1.1);
          addRect(tx, 0.60, 0.134, 0.006, col, 1);
          addText(tx, 0.606, 0.134, 0.068, ch, { color: '1C1917', sizePt: 26, font: serifF, align: 'center', valign: 'ctr' });
        });
        addText(0.068, 0.705, 0.872, 0.16, title, { color: '1C1917', sizePt: 44, font: serifF, italic: true });
        addRect(0.068, 0.89, 0.872, 0.0015, 'D8D1C4', 1);
        addText(0.068, 0.91, 0.60, 0.035, sub.toUpperCase(), { color: '57534E', sizePt: 9.5, font: monoF, bold: true });
        addText(0.68, 0.91, 0.26, 0.035, 'CANVA PPTX · PDF A4', { color: terra, sizePt: 9.5, font: monoF, bold: true, align: 'right' });
        return { layers, bgBase: 'F5F1E8' };
      }

      // 31. PACK_BIMBEL_WEBINAR — Harvard / Monocle Editorial Masterclass Monograph
      if (sku === 'PACK_BIMBEL_WEBINAR') {
        const gold = cleanHex((cfg.accent && !['#1D4ED8', '#1E3A8A', '#0E0E10', '#0D1321'].includes(String(cfg.accent).toUpperCase())) ? cfg.accent : '#D4B886', 'D4B886');
        addRect(0, 0, 1, 1, '0D1321', 1);
        addRect(0, 0, 0.012, 1, gold, 1);
        addText(0.065, 0.055, 0.56, 0.035, badge, { color: 'A8B2C8', sizePt: 10, font: monoF, bold: true });
        addText(0.63, 0.055, 0.305, 0.035, 'LECTURE SERIES · N° 027', { color: gold, sizePt: 10, font: monoF, bold: true, align: 'right' });
        addRect(0.065, 0.095, 0.87, 0.0015, 'FFFFFF', 0.16);
        addRect(0.54, 0.18, 0.395, 0.56, 'F6F3EC', 1, gold, 1.1);
        addPhoto(0.553, 0.193, 0.369, 0.495);
        addText(0.553, 0.70, 0.36, 0.03, 'LIVE ZOOM · E-SERTIFIKAT', { color: '18181B', sizePt: 9, font: monoF, bold: true });
        addText(0.065, 0.21, 0.44, 0.032, 'JENDELA PENCERAHAN ILMU', { color: gold, sizePt: 9.5, font: monoF, bold: true });
        addText(0.065, 0.255, 0.44, 0.24, title, { color: 'FAF8F2', sizePt: 44, font: serifF, italic: true });
        const items = sub.split('•').map((x) => x.trim()).filter(Boolean);
        addRect(0.065, 0.785, 0.87, 0.0015, gold, 0.45);
        ['01 / JADWAL', '02 / KUOTA', '03 / FORMAT'].forEach((k, i) => {
          const cxCol = 0.065 + i * 0.295;
          addText(cxCol, 0.805, 0.28, 0.028, k, { color: gold, sizePt: 9, font: monoF, bold: true });
          addText(cxCol, 0.835, 0.28, 0.038, (items[i] || 'TERSEDIA').slice(0, 26), { color: 'FAF8F2', sizePt: 11, font: sansF, bold: true });
        });
        addText(0.065, 0.92, 0.54, 0.032, brand, { color: '8D98B0', sizePt: 9.5, font: monoF, bold: true });
        return { layers, bgBase: '0D1321' };
      }

      // 32. PACK_CV_ATS_PRO — Monocle Dark-Charcoal Studio Desk + Elevated Swiss Monograph Sheet
      if (sku === 'PACK_CV_ATS_PRO' || arch === 'cv_ats') {
        addRect(0, 0, 1, 1, '191817', 1);
        addRect(0.055, 0.055, 0.89, 0.89, 'FCFBF7', 1, 'D8D2C5', 1.2);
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

      // 33. PACK_BUDGET_PLANNER — Muji Dark-Stone Studio Desk + Floating Rice-Paper Kakeibo Sheet
      if (sku === 'PACK_BUDGET_PLANNER' || arch === 'budget_planner') {
        addRect(0, 0, 1, 1, '1D1C19', 1);
        addRect(0.055, 0.055, 0.89, 0.89, 'FAF7F0', 1, 'D4CDC0', 1.4);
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
        `<a:p><a:pPr algn="${algn}"><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft></a:pPr><a:r><a:rPr lang="id-ID" sz="${sz}"${bAttr}${iAttr} dirty="0"><a:solidFill><a:srgbClr val="${layer.color}"/></a:solidFill><a:latin typeface="${xmlEsc(layer.font)}"/><a:cs typeface="${xmlEsc(layer.font)}"/></a:rPr><a:t>${xmlEsc(ln)}</a:t></a:r></a:p>`
      )).join('');
      return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm${rotAttr(layer.rotDeg)}><a:off x="${x}" y="${y}"/><a:ext cx="${Math.max(50000, w)}" cy="${Math.max(50000, h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square" anchor="${anchor}" lIns="0" tIns="0" rIns="0" bIns="0"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paras}</p:txBody></p:sp>`;
    }

    function makePptxPicXml(id, name, rId, x, y, w, h, geom, alpha) {
      const alphaMod = (alpha != null && alpha < 1) ? `<a:alphaModFix amt="${Math.round(alpha * 100000)}"/>` : '';
      const avLst = geom === 'round2SameRect'
        ? '<a:avLst><a:gd name="adj1" fmla="val 50000"/><a:gd name="adj2" fmla="val 0"/></a:avLst>'
        : '<a:avLst/>';
      return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="0"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rId}">${alphaMod}</a:blip><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${Math.max(12700, w)}" cy="${Math.max(12700, h)}"/></a:xfrm><a:prstGeom prst="${geom || 'rect'}">${avLst}</a:prstGeom></p:spPr></p:pic>`;
    }

    // Compute EXACT Company Logo box matching `FA.drawOptionalLogo` 1-to-1 across ALL ratios!
    function computeLogoExportBox(cfg, logoImg, built, W, H) {
      const pos = String(cfg.logoPos || 'top-right');
      const isBottom = pos.startsWith('bottom');
      const maxSz = Math.max(40, Math.min(isBottom ? 64 : 180, Number(cfg.logoSize || 84)));
      const badge = String(cfg.logoBadge || 'none');
      const r = (logoImg && logoImg.width && logoImg.height) ? (logoImg.width / logoImg.height) : 1;
      const lw = r >= 1 ? maxSz : maxSz * r;
      const lh = r >= 1 ? maxSz / r : maxSz;
      const pad = badge !== 'none' ? (isBottom ? 10 : 14) : 0;
      const boxW = lw + pad * 2;
      const boxH = lh + pad * 2;
      let bx = 1016 - boxW, by = 102;
      if (pos === 'top-left') { bx = 64; by = 102; }
      else if (pos === 'top-center') { bx = (1080 - boxW) / 2; by = 96; }
      else if (pos === 'bottom-right') { bx = 1016 - boxW; by = 994 - boxH; }
      else if (pos === 'bottom-left') { bx = 64; by = 994 - boxH; }
      const ox = Math.max(-220, Math.min(220, Number(cfg.logoOffsetX || 0)));
      const oy = Math.max(-220, Math.min(220, Number(cfg.logoOffsetY || 0)));
      bx = Math.max(16, Math.min(1064 - boxW, bx + ox));
      by = Math.max(16, Math.min(1064 - boxH, by + oy));
      const mapper = (built && built.mapStage)
        ? (nx, ny, nw, nh) => built.mapStage(nx, ny, nw, nh, false)
        : (nx, ny, nw, nh) => ({ x: nx, y: ny, w: nw, h: nh });
      return {
        badge,
        outer: mapper(bx / 1080, by / 1080, boxW / 1080, boxH / 1080),
        inner: mapper((bx + pad) / 1080, (by + pad) / 1080, lw / 1080, lh / 1080),
      };
    }

    // Generate 100% Canva-Native Editable .PPTX Blob (1-to-1 with Catalog & Studio Editor, Ultra HD!)
    function buildCanvaPptxBlob(cfg, bgImg, logoImg, exportSeal) {
      const dim = EMU_SIZES[cfg.ratio || 'feed'] || EMU_SIZES.feed;
      const { cx: CX, cy: CY, w: W, h: H } = dim;
      const built = buildSemanticLayers(cfg, dim);
      const photoLayer = built.layers.find((l) => l.kind === 'photo');
      const useImg = (!built.isFineArt && cfg.sku === 'PACK_SHOPEE_TIKTOK_FRAME' && logoImg) ? logoImg : bgImg;

      // Crop photo to the EXACT Ultra HD pixel aspect ratio of photoLayer so Canva NEVER squishes or blurs it!
      const bgDataUrl = (photoLayer && useImg)
        ? rasterizeCoverJpegDataUrl(useImg, photoLayer.w * W, photoLayer.h * H, Boolean(cfg.light), cfg.canvasFilterCss, cfg.photoMode)
        : '';
      const bgBytes = dataUrlToBytes(bgDataUrl);
      const logoDataUrl = (logoImg && useImg !== logoImg) ? rasterizeLogoPngDataUrl(logoImg) : '';
      const logoBytes = dataUrlToBytes(logoDataUrl);
      const qrDataUrl = rasterizeQrPngDataUrl(cfg);
      const qrBytes = dataUrlToBytes(qrDataUrl);
      const ptScale = Math.max(0.72, Math.min(1, Math.min(CX, CY) / 10287000));
      const minDimPtPer1080 = ((Math.min(CX, CY) / 914400) * 72) / 1080;
      const hasFineArt = built.layers.some((l) => l.kind === 'fine_art');
      const artDataUrl = (hasFineArt && root.KazeFineArt)
        ? root.KazeFineArt.renderArtOnlyPngDataUrl(cfg.sku, W, H, cfg, useImg, logoImg)
        : '';
      const artBytes = dataUrlToBytes(artDataUrl);

      let shapeId = 2;
      let nextRel = 2;
      let bgUsed = false;
      let artUsed = false;
      const spTreeItems = [];
      const slideRels = [
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>',
      ];

      built.layers.forEach((ly, idx) => {
        const x = Math.round(ly.x * CX), y = Math.round(ly.y * CY);
        const w = Math.round(ly.w * CX), h = Math.round(ly.h * CY);
        if (ly.kind === 'photo') {
          if (bgBytes) {
            const rid = `rId${nextRel++}`;
            if (!bgUsed) {
              slideRels.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/bg.jpg"/>`);
              bgUsed = rid;
            }
            spTreeItems.push(makePptxPicXml(shapeId++, 'Featured Photo (Ganti di Canva)', bgUsed, x, y, w, h, ly.geom, ly.alpha));
          } else {
            spTreeItems.push(makePptxShapeXml(shapeId++, 'Photo Placeholder', x, y, w, h, '1D1D22', 1, '', 0, ly.geom));
          }
        } else if (ly.kind === 'fine_art') {
          if (artBytes) {
            const rid = `rId${nextRel++}`;
            slideRels.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/art.png"/>`);
            artUsed = true;
            spTreeItems.push(makePptxPicXml(shapeId++, 'Fine-Art Vector Layer (Pindah/Resize di Canva)', rid, 0, 0, CX, CY, 'rect', 1));
          } else {
            spTreeItems.push(makePptxShapeXml(shapeId++, 'Editorial Art Frame', Math.round(0.04 * CX), Math.round(0.04 * CY), Math.round(0.92 * CX), Math.round(0.92 * CY), '', 0, 'D4B886', 1.4, 'rect'));
          }
        } else if (ly.kind === 'rect') {
          spTreeItems.push(makePptxShapeXml(shapeId++, `Shape ${idx + 1}`, x, y, w, h, ly.fill, ly.alpha, ly.stroke, ly.strokeW, ly.geom, ly.rotDeg));
        } else {
          const scaledLayer = (!ly.exactPt && ptScale < 0.99)
            ? { ...ly, sizePt: Math.max(8.5, Math.round((ly.sizePt || 20) * ptScale * 10) / 10) }
            : ly;
          spTreeItems.push(makePptxTextXml(shapeId++, `Editable Text ${idx + 1}`, x, y, w, h, scaledLayer));
        }
      });

      if (!built.isFineArt) {
        const corpFallback = buildCorpInfoFallback(cfg);
        if (corpFallback) {
          spTreeItems.push(makePptxTextXml(shapeId++, 'Corporate Contact Info', Math.round(0.05 * CX), Math.round(0.942 * CY), Math.round(0.76 * CX), Math.round(0.046 * CY), {
            text: corpFallback.toUpperCase(), color: cfg.light ? '0E0E10' : 'FAF9F6',
            sizePt: Math.max(9, Math.round(10.5 * ptScale)), font: 'Space Mono', bold: true, align: 'left', valign: 'ctr',
          }));
        }
      }

      if (qrBytes) {
        const rIdQr = `rId${nextRel++}`;
        slideRels.push(`<Relationship Id="${rIdQr}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/qr.png"/>`);
        if (built.isFineArt && built.mapStage) {
          const qm = built.mapStage(31 / 1080, 969 / 1080, 100 / 1080, 100 / 1080, true);
          spTreeItems.push(makePptxPicXml(shapeId++, 'Scannable QR Code (Pindah/Resize di Canva)', rIdQr, Math.round(qm.x * CX), Math.round(qm.y * CY), Math.round(qm.w * CX), Math.round(qm.h * CY), 'rect', 1));
        } else {
          const qSide = Math.round(Math.min(CX, CY) * 0.115);
          const qx = Math.round(CX - qSide - CX * 0.042);
          const qy = Math.round(CY - qSide - CY * 0.032);
          spTreeItems.push(makePptxPicXml(shapeId++, 'Scannable QR Code (Pindah/Resize di Canva)', rIdQr, qx, qy, qSide, qSide, 'rect', 1));
        }
      }

      if (logoBytes) {
        const rIdLogo = `rId${nextRel++}`;
        slideRels.push(`<Relationship Id="${rIdLogo}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/>`);
        const lb = computeLogoExportBox(cfg, logoImg, built, W, H);
        if (lb.badge === 'light' || lb.badge === 'dark' || lb.badge === 'gold') {
          const bgFill = lb.badge === 'light' ? 'FAF9F6' : '0E0E10';
          const stCol = lb.badge === 'gold' ? 'D4B886' : (lb.badge === 'light' ? 'D8D4CC' : 'D4B886');
          spTreeItems.push(makePptxShapeXml(shapeId++, 'Logo Badge Frame', Math.round(lb.outer.x * CX), Math.round(lb.outer.y * CY), Math.round(lb.outer.w * CX), Math.round(lb.outer.h * CY), bgFill, 0.94, stCol, lb.badge === 'gold' ? 2.2 : 1.4, 'roundRect', 0));
        }
        spTreeItems.push(makePptxPicXml(shapeId++, 'Company Logo (Pindah/Resize di Canva)', rIdLogo, Math.max(0, Math.round(lb.inner.x * CX)), Math.max(0, Math.round(lb.inner.y * CY)), Math.round(lb.inner.w * CX), Math.round(lb.inner.h * CY), 'rect', 1));
      }

      // Sync Canva Pro Interactive Freeform Layers (Text Boxes, Promo Badges, Shapes, Extra Uploaded Photos!)
      const extraMediaFiles = [];
      const freeLayers = Array.isArray(cfg.freeLayers) ? cfg.freeLayers : [];
      freeLayers.forEach((fl, fi) => {
        if (!fl || fl.hidden) return;
        const fw = Math.round(Math.max(0.04, fl.w || 0.25) * CX);
        const fh = Math.round(Math.max(0.02, fl.h || 0.08) * CY);
        const fx = Math.round((fl.cx || 0.5) * CX - fw / 2);
        const fy = Math.round((fl.cy || 0.5) * CY - fh / 2);
        const alpha = fl.opacity == null ? 1 : Math.max(0.05, Math.min(1, fl.opacity));
        const rot = Number(fl.rot || 0);

        if (fl.type === 'image' && fl.imgDataUrl) {
          const eb = dataUrlToBytes(fl.imgDataUrl);
          if (eb) {
            const isJpg = String(fl.imgDataUrl).startsWith('data:image/jpeg');
            const ext = isJpg ? 'jpg' : 'png';
            const fname = `extra_${fi + 1}.${ext}`;
            const rid = `rId${nextRel++}`;
            slideRels.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${fname}"/>`);
            extraMediaFiles.push({ name: `ppt/media/${fname}`, bytes: eb });
            const geom = fl.mask === 'circle' ? 'ellipse' : (fl.mask === 'rounded' ? 'roundRect' : (fl.mask === 'arch' ? 'round2SameRect' : 'rect'));
            spTreeItems.push(makePptxPicXml(shapeId++, `Foto Tambahan ${fi + 1}`, rid, fx, fy, fw, fh, geom, alpha));
          }
        } else if (fl.type === 'shape') {
          const sh = fl.shape || 'rect';
          const geom = sh === 'ellipse' || sh === 'seal' ? 'ellipse' : (sh === 'diamond' ? 'diamond' : (sh === 'star8' ? 'star8' : (sh === 'roundRect' ? 'roundRect' : 'rect')));
          const fillHex = fl.bgColor ? cleanHex(fl.bgColor, '') : '';
          const strokeHex = fl.borderColor ? cleanHex(fl.borderColor, '') : '';
          spTreeItems.push(makePptxShapeXml(shapeId++, `Canva Shape ${fi + 1}`, fx, fy, fw, fh, fillHex, alpha, strokeHex, fl.borderW || 2, geom, rot));
          if (sh === 'seal' && fl.text) {
            spTreeItems.push(makePptxTextXml(shapeId++, `Seal Text ${fi + 1}`, fx, fy, fw, fh, {
              text: String(fl.text).toUpperCase(), color: cleanHex(fl.borderColor, 'FAF4E4'),
              sizePt: Math.max(9, Math.round(18 * minDimPtPer1080 * 10) / 10), font: 'Space Mono', bold: true, align: 'center', valign: 'ctr', rotDeg: rot,
            }));
          }
        } else {
          // 'text' or 'badge'
          if (fl.bgColor && !String(fl.bgColor).startsWith('rgba(')) {
            const bgGeom = (fl.radius || 0) >= 12 ? 'roundRect' : 'rect';
            spTreeItems.push(makePptxShapeXml(shapeId++, `Badge BG ${fi + 1}`, fx, fy, fw, fh, cleanHex(fl.bgColor, '0E0E10'), alpha, fl.borderColor ? cleanHex(fl.borderColor, '') : '', fl.borderW || 1.5, bgGeom, rot));
          } else if (fl.bgColor && String(fl.bgColor).startsWith('rgba(')) {
            spTreeItems.push(makePptxShapeXml(shapeId++, `Text BG ${fi + 1}`, fx, fy, fw, fh, '0E0E10', 0.68 * alpha, '', 0, 'roundRect', rot));
          }
          const ptSz = Math.max(9, Math.round((fl.fontSize || 28) * minDimPtPer1080 * 10) / 10);
          const mapFont = fl.font === 'Instrument Serif' ? 'Playfair Display' : (fl.font === 'JetBrains Mono' ? 'Space Mono' : (fl.font || 'Plus Jakarta Sans'));
          spTreeItems.push(makePptxTextXml(shapeId++, `Canva Text ${fi + 1}`, fx, fy, fw, fh, {
            text: String(fl.text || ''), color: cleanHex(fl.color, 'FAF9F6'),
            sizePt: ptSz, font: mapFont, bold: Boolean(fl.bold), italic: Boolean(fl.italic),
            align: fl.align || 'center', valign: 'ctr', rotDeg: rot,
          }));
        }
      });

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
      if (artUsed && artBytes) files.push({ name: 'ppt/media/art.png', bytes: artBytes });
      if (logoBytes) files.push({ name: 'ppt/media/logo.png', bytes: logoBytes });
      if (qrBytes) files.push({ name: 'ppt/media/qr.png', bytes: qrBytes });
      extraMediaFiles.forEach((ef) => files.push(ef));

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

    // Generate TRUE Multi-Layer Editable Vector SVG (1-to-1 with Catalog & Studio Editor, Ultra HD!)
    function buildMultiLayerSvgBlob(cfg, bgImg, logoImg, exportSeal) {
      const dim = EMU_SIZES[cfg.ratio || 'feed'] || EMU_SIZES.feed;
      const W = dim.w, H = dim.h;
      const built = buildSemanticLayers(cfg, dim);
      const photoLayer = built.layers.find((l) => l.kind === 'photo');
      const useImg = (!built.isFineArt && cfg.sku === 'PACK_SHOPEE_TIKTOK_FRAME' && logoImg) ? logoImg : bgImg;
      const bgDataUrl = (photoLayer && useImg)
        ? rasterizeCoverJpegDataUrl(useImg, photoLayer.w * W, photoLayer.h * H, Boolean(cfg.light), cfg.canvasFilterCss, cfg.photoMode)
        : '';
      const logoDataUrl = (logoImg && useImg !== logoImg) ? rasterizeLogoPngDataUrl(logoImg) : '';
      const qrDataUrl = rasterizeQrPngDataUrl(cfg);
      const hasFineArt = built.layers.some((l) => l.kind === 'fine_art');
      const artDataUrl = (hasFineArt && root.KazeFineArt)
        ? root.KazeFineArt.renderArtOnlyPngDataUrl(cfg.sku, W, H, cfg, useImg, logoImg)
        : '';
      const slideWPt = (dim.cx / 914400) * 72;
      const pxPerPt = W / slideWPt;

      const defs = [];
      const nodes = [];
      built.layers.forEach((ly, idx) => {
        const x = Math.round(ly.x * W), y = Math.round(ly.y * H);
        const w = Math.max(1, Math.round(ly.w * W)), h = Math.max(1, Math.round(ly.h * H));
        const rot = ly.rotDeg ? ` transform="rotate(${ly.rotDeg} ${x + w / 2} ${y + h / 2})"` : '';
        if (ly.kind === 'fine_art') {
          if (artDataUrl) {
            nodes.push(`<g id="layer-fine-art"><image href="${artDataUrl}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet"/></g>`);
          } else {
            nodes.push(`<rect x="${Math.round(0.04 * W)}" y="${Math.round(0.04 * H)}" width="${Math.round(0.92 * W)}" height="${Math.round(0.92 * H)}" fill="none" stroke="#D4B886" stroke-width="1.5"/>`);
          }
        } else if (ly.kind === 'photo') {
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
          const pxSz = Math.max(12, Math.round((ly.sizePt || 20) * pxPerPt));
          const anchor = ly.align === 'center' ? 'middle' : (ly.align === 'right' ? 'end' : 'start');
          const tx = ly.align === 'center' ? x + w / 2 : (ly.align === 'right' ? x + w : x);
          const lines = String(ly.text || '').split('\n');
          const baseY = ly.valign === 'ctr' ? y + h / 2 - ((lines.length - 1) * pxSz * 0.55) : y + pxSz;
          const tspans = lines.map((ln, li) => `<tspan x="${tx}" dy="${li === 0 ? 0 : Math.round(pxSz * 1.15)}">${xmlEsc(ln)}</tspan>`).join('');
          nodes.push(`<text x="${tx}" y="${Math.round(baseY)}" fill="#${ly.color}" font-family="${xmlEsc(ly.font)}, sans-serif" font-size="${pxSz}" font-weight="${ly.bold ? 700 : 400}" font-style="${ly.italic ? 'italic' : 'normal'}" text-anchor="${anchor}"${rot}>${tspans}</text>`);
        }
      });

      let logoTag = '';
      if (logoDataUrl) {
        const lb = computeLogoExportBox(cfg, logoImg, built, W, H);
        const lx = Math.round(lb.inner.x * W), ly = Math.round(lb.inner.y * H);
        const lw = Math.round(lb.inner.w * W), lh = Math.round(lb.inner.h * H);
        let badgeTag = '';
        if (lb.badge === 'light' || lb.badge === 'dark' || lb.badge === 'gold') {
          const ox = Math.round(lb.outer.x * W), oy = Math.round(lb.outer.y * H), ow = Math.round(lb.outer.w * W), oh = Math.round(lb.outer.h * H);
          const bgFill = lb.badge === 'light' ? '#FAF9F6' : '#0E0E10';
          const stCol = lb.badge === 'gold' ? '#D4B886' : (lb.badge === 'light' ? '#D8D4CC' : '#D4B886');
          badgeTag = `<rect x="${ox}" y="${oy}" width="${ow}" height="${oh}" rx="12" fill="${bgFill}" fill-opacity="0.94" stroke="${stCol}" stroke-width="${lb.badge === 'gold' ? 2.4 : 1.5}"/>`;
        }
        logoTag = `${badgeTag}<image href="${logoDataUrl}" x="${lx}" y="${ly}" width="${lw}" height="${lh}" preserveAspectRatio="xMidYMid meet"/>`;
      }

      // Sync Canva Pro Interactive Freeform Layers into Multi-Layer SVG!
      const freeSvgNodes = [];
      const freeLayers = Array.isArray(cfg.freeLayers) ? cfg.freeLayers : [];
      freeLayers.forEach((fl, fi) => {
        if (!fl || fl.hidden) return;
        const bw = Math.max(8, Math.round((fl.w || 0.25) * W));
        const bh = Math.max(8, Math.round((fl.h || 0.08) * H));
        const cx = Math.round((fl.cx || 0.5) * W);
        const cy = Math.round((fl.cy || 0.5) * H);
        const x = Math.round(cx - bw / 2);
        const y = Math.round(cy - bh / 2);
        const op = fl.opacity == null ? 1 : Math.max(0.05, Math.min(1, fl.opacity));
        const rot = fl.rot ? ` transform="rotate(${fl.rot} ${cx} ${cy})"` : '';
        if (fl.type === 'image' && fl.imgDataUrl) {
          if (fl.mask === 'circle') {
            defs.push(`<clipPath id="flcp${fi}"><ellipse cx="${cx}" cy="${cy}" rx="${bw / 2}" ry="${bh / 2}"/></clipPath>`);
            freeSvgNodes.push(`<image href="${fl.imgDataUrl}" x="${x}" y="${y}" width="${bw}" height="${bh}" opacity="${op}" clip-path="url(#flcp${fi})" preserveAspectRatio="xMidYMid slice"${rot}/>`);
          } else {
            freeSvgNodes.push(`<image href="${fl.imgDataUrl}" x="${x}" y="${y}" width="${bw}" height="${bh}" opacity="${op}" preserveAspectRatio="xMidYMid slice"${rot}/>`);
          }
        } else if (fl.type === 'shape') {
          const fill = fl.bgColor || 'none';
          const stroke = fl.borderColor || 'none';
          const sw = fl.borderW || 2;
          if (fl.shape === 'ellipse' || fl.shape === 'seal') {
            freeSvgNodes.push(`<ellipse cx="${cx}" cy="${cy}" rx="${bw / 2}" ry="${bh / 2}" fill="${fill}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${sw}"${rot}/>`);
          } else if (fl.shape === 'diamond') {
            freeSvgNodes.push(`<polygon points="${cx},${y} ${x + bw},${cy} ${cx},${y + bh} ${x},${cy}" fill="${fill}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${sw}"${rot}/>`);
          } else {
            const rx = Math.min(bw / 2, bh / 2, fl.radius || 0);
            freeSvgNodes.push(`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${rx}" fill="${fill}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${sw}"${rot}/>`);
          }
        } else {
          const gParts = [];
          if (fl.bgColor) {
            const rx = (fl.radius || 0) >= 90 ? Math.round(Math.min(bw, bh) / 2) : Math.min(bw / 2, bh / 2, fl.radius || 0);
            gParts.push(`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${rx}" fill="${fl.bgColor}" stroke="${fl.borderColor || 'none'}" stroke-width="${fl.borderW || 1.5}"/>`);
          }
          const pxSz = Math.max(12, Math.round((fl.fontSize || 28) * (Math.min(W, H) / 1080)));
          const anchor = fl.align === 'left' ? 'start' : (fl.align === 'right' ? 'end' : 'middle');
          const tx = fl.align === 'left' ? x + 14 : (fl.align === 'right' ? x + bw - 14 : cx);
          const lines = String(fl.text || '').split('\n');
          const startY = cy - ((lines.length - 1) * pxSz * 0.58) + pxSz * 0.34;
          const tspans = lines.map((ln, li) => `<tspan x="${tx}" dy="${li === 0 ? 0 : Math.round(pxSz * 1.16)}">${xmlEsc(ln)}</tspan>`).join('');
          gParts.push(`<text x="${tx}" y="${Math.round(startY)}" fill="${fl.color || '#FAF9F6'}" font-family="${xmlEsc(fl.font || 'Plus Jakarta Sans')}, sans-serif" font-size="${pxSz}" font-weight="${fl.bold ? 700 : 400}" font-style="${fl.italic ? 'italic' : 'normal'}" text-anchor="${anchor}">${tspans}</text>`);
          freeSvgNodes.push(`<g id="canva-free-${fi + 1}" opacity="${op}"${rot}>${gParts.join('')}</g>`);
        }
      });

      if (!built.isFineArt) {
        const corpFallback = buildCorpInfoFallback(cfg);
        if (corpFallback) {
          const cfSz = Math.max(12, Math.round(10.5 * (Math.min(W, H) / 720)));
          nodes.push(`<text x="${Math.round(W * 0.05)}" y="${Math.round(H * 0.968)}" fill="#${cfg.light ? '0E0E10' : 'FAF9F6'}" font-family="Space Mono, monospace" font-size="${cfSz}" font-weight="700" text-anchor="start">${xmlEsc(corpFallback.toUpperCase())}</text>`);
        }
      }

      let qrTag = '';
      if (qrDataUrl) {
        const qSide = Math.round(Math.min(W, H) * 0.115);
        const qx = Math.round(W - qSide - W * 0.042);
        const qy = Math.round(H - qSide - H * 0.032);
        qrTag = `<image href="${qrDataUrl}" x="${qx}" y="${qy}" width="${qSide}" height="${qSide}" preserveAspectRatio="xMidYMid meet"/>`;
      }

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
  ${qrTag ? `<g id="layer-qr">${qrTag}</g>` : ''}
  ${freeSvgNodes.length ? `<g id="layer-canva-pro-custom">\n    ${freeSvgNodes.join('\n    ')}\n  </g>` : ''}
</svg>`;
      return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    }

    return { buildCanvaPptxBlob, buildMultiSlideCanvaPptxBlob, buildMultiLayerSvgBlob, buildSemanticLayers };
  })();
  root.KazeCanvaExporter = KazeCanvaExporter;
  if (typeof module !== 'undefined' && module.exports) module.exports = KazeCanvaExporter;
})(typeof window !== 'undefined' ? window : globalThis);
