// KAZEPLAY Pro Services Automation Suite — PRO #1 to #4 (Maximized Edition)
//   1. Generator E-Sertifikat Massal Panitia (Custom Blanko PNG/JPG + Drag-on-Canvas + CSV/TXT + Logo/TTD + PDF/PNG ZIP)
//   2. Undangan Web Custom Link (/u?d=...&sig=HMAC) + 5 Tema Luxury + Generator Link & WA Personal per Tamu
//   3. Copywriter & Kalender Konten 30 Hari (Kota + CTA + Filter Pilar + 1-Klik Salin Caption + CSV/TXT)
//   4. Bingkai & Watermark Massal Foto Produk (50 Foto + Logo PNG + 1:1/4:5 + Contain/Cover + Preview Switcher)
window.KazeProServices = (function () {
  // ---------- Pure-JS Zero-Dependency ZIP Writer (Store method, CRC32) ----------
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(files) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    for (const f of files) {
      const nameBytes = enc.encode(f.name);
      const data = f.bytes;
      const crc = crc32(data);
      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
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

  function loadImgFile(input, cb) {
    const f = input && input.files && input.files[0];
    if (!f) { cb(null, ''); return; }
    const r = new FileReader();
    r.onload = (e) => {
      const im = new Image();
      im.onload = () => cb(im, f.name);
      im.onerror = () => cb(null, '');
      im.src = e.target.result;
    };
    r.readAsDataURL(f);
  }

  let _lastProSeal = 'KA-CERT';
  async function authorizeProExport(sku) {
    try {
      const tokens = window.getLicenseTokens ? window.getLicenseTokens() : [];
      const r = await fetch('/api/license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'authorize-export', sku, tokens }),
      });
      const d = await r.json().catch(() => ({}));
      if (d && d.export_seal) _lastProSeal = d.export_seal;
      return Boolean(r.ok && d && d.authorized);
    } catch (_) {
      return false;
    }
  }

  // ==================== PRO #1: GENERATOR E-SERTIFIKAT MASSAL + CUSTOM BLANKO ====================
  const CERT_THEMES = {
    gold: { bg: '#faf7f0', inner: '#ffffff', acc: '#b45309', acc2: '#0f172a', ink: '#1c1917', mut: '#57534e', badge: 'SERTIFIKAT PENGHARGAAN' },
    ivory: { bg: '#f6f3ec', inner: '#fffdfa', acc: '#9a7640', acc2: '#0e0e10', ink: '#0e0e10', mut: '#6e6c68', badge: 'CERTIFICATE OF ACHIEVEMENT' },
    navy: { bg: '#0f172a', inner: '#1e293b', acc: '#d4b886', acc2: '#38bdf8', ink: '#ffffff', mut: '#cbd5e1', badge: 'OFFICIAL CERTIFICATE' },
    emerald: { bg: '#0e241b', inner: '#143225', acc: '#d4b886', acc2: '#faf7f0', ink: '#faf7f0', mut: '#b6cfc1', badge: 'SERTIFIKAT RESMI ACARA' },
    batik: { bg: '#211814', inner: '#2c201a', acc: '#d4a853', acc2: '#f6efe2', ink: '#faf6ee', mut: '#cbbba4', badge: 'PIAGAM PENGHARGAAN' },
    esports: { bg: '#09090b', inner: '#18181b', acc: '#e11d48', acc2: '#facc15', ink: '#ffffff', mut: '#a1a1aa', badge: 'CHAMPIONSHIP AWARD' },
  };

  const CERT_STATE = {
    tplImg: null,
    tplName: '',
    logoImg: null,
    signImg: null,
    signMode: 'draw',
    signInk: '#0e0e10',
    signWidth: 3.6,
    padBound: false,
    padDrawing: false,
    padHasInk: false,
    padHistory: [],
    previewIdx: 0,
    dragTarget: null,
    pos: {
      name: { x: 0.50, y: 0.44 },
      role: { x: 0.50, y: 0.56 },
      num: { x: 0.50, y: 0.30 },
      sign: { x: 0.74, y: 0.77 },
    },
    dragBound: false,
  };

  // Auto-adapt dark-ink signatures so they stay razor-visible on dark certificate themes (navy/emerald/batik/esports)
  function _getContrastAwareSignCanvas(img, isDarkBg) {
    if (!img || !isDarkBg) return img;
    const w = Math.max(16, img.naturalWidth || img.width || 16);
    const h = Math.max(16, img.naturalHeight || img.height || 16);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const cx = cv.getContext('2d');
    cx.drawImage(img, 0, 0, w, h);
    try {
      const id = cx.getImageData(0, 0, w, h);
      const d = id.data;
      let lumSum = 0, visCount = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 35) {
          lumSum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          visCount++;
        }
      }
      if (visCount > 0 && (lumSum / visCount) < 110) {
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 20) {
            d[i] = 246; d[i + 1] = 236; d[i + 2] = 208;
          }
        }
        cx.putImageData(id, 0, 0);
        return cv;
      }
    } catch (_) {}
    return img;
  }

  function compressImageToDataUrl(file, maxW, quality, cb) {
    if (!file) { cb(''); return; }
    const r = new FileReader();
    r.onload = (e) => {
      const im = new Image();
      im.onload = () => {
        const sc = Math.min(1, maxW / Math.max(im.width, im.height));
        const w = Math.max(40, Math.round(im.width * sc));
        const h = Math.max(40, Math.round(im.height * sc));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const cx = cv.getContext('2d');
        cx.drawImage(im, 0, 0, w, h);
        let out = '';
        try { out = cv.toDataURL('image/webp', quality); } catch (_) {}
        if (!out || !out.startsWith('data:image/webp')) out = cv.toDataURL('image/jpeg', quality);
        cb(out);
      };
      im.onerror = () => cb('');
      im.src = e.target.result;
    };
    r.readAsDataURL(file);
  }

  // Smart Background Removal + Auto-Trim for ANY Signature Upload (PNG/JPG/WEBP/SVG/Paper Photo)
  function processSignatureImage(im, removeWhiteBg, cb) {
    const maxDim = 900;
    const sc = Math.min(1, maxDim / Math.max(1, im.width, im.height));
    const w = Math.max(16, Math.round(im.width * sc));
    const h = Math.max(16, Math.round(im.height * sc));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const cx = cv.getContext('2d');
    cx.drawImage(im, 0, 0, w, h);
    const id = cx.getImageData(0, 0, w, h);
    const d = id.data;
    let minX = w, minY = h, maxX = 0, maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        let a = d[i + 3];
        if (removeWhiteBg && a > 0) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (lum > 228 && sat < 30) {
            a = 0;
          } else if (lum > 175 && sat < 35) {
            // Smooth feathered anti-aliased edge
            a = Math.round(a * Math.max(0, (228 - lum) / 53));
          }
          d[i + 3] = a;
        }
        if (a > 18) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    cx.putImageData(id, 0, 0);
    if (maxX <= minX || maxY <= minY) { cb(im); return; }
    const pad = 10;
    const tx = Math.max(0, minX - pad), ty = Math.max(0, minY - pad);
    const tw = Math.min(w - tx, maxX - minX + pad * 2), th = Math.min(h - ty, maxY - minY + pad * 2);
    const out = document.createElement('canvas');
    out.width = tw; out.height = th;
    out.getContext('2d').drawImage(cv, tx, ty, tw, th, 0, 0, tw, th);
    const fin = new Image();
    fin.onload = () => cb(fin);
    fin.src = out.toDataURL('image/png');
  }

  function _initCertSignPad() {
    const pad = document.getElementById('certSignPad');
    if (!pad || CERT_STATE.padBound) return;
    CERT_STATE.padBound = true;
    pad.style.pointerEvents = 'auto';
    pad.style.touchAction = 'none';
    const ctx = pad.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let lastPt = null;
    const getPt = (e) => {
      const r = pad.getBoundingClientRect();
      const cl = e.touches ? e.touches[0] : e;
      return {
        x: ((cl.clientX - r.left) / Math.max(1, r.width)) * pad.width,
        y: ((cl.clientY - r.top) / Math.max(1, r.height)) * pad.height,
      };
    };
    const start = (e) => {
      if (e.button != null && e.button !== 0 && e.pointerType === 'mouse') return;
      try {
        CERT_STATE.padHistory.push(ctx.getImageData(0, 0, pad.width, pad.height));
        if (CERT_STATE.padHistory.length > 20) CERT_STATE.padHistory.shift();
      } catch (_) {}
      CERT_STATE.padDrawing = true;
      CERT_STATE.padHasInk = true;
      lastPt = getPt(e);
      if (pad.setPointerCapture && e.pointerId != null) {
        try { pad.setPointerCapture(e.pointerId); } catch (_) {}
      }
      ctx.strokeStyle = CERT_STATE.signInk;
      ctx.lineWidth = CERT_STATE.signWidth;
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(lastPt.x + 0.5, lastPt.y + 0.5);
      ctx.stroke();
      if (e.cancelable) e.preventDefault();
    };
    const move = (e) => {
      if (!CERT_STATE.padDrawing || !lastPt) return;
      const pt = getPt(e);
      ctx.strokeStyle = CERT_STATE.signInk;
      ctx.lineWidth = CERT_STATE.signWidth;
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      const mx = (lastPt.x + pt.x) / 2, my = (lastPt.y + pt.y) / 2;
      ctx.quadraticCurveTo(lastPt.x, lastPt.y, mx, my);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      lastPt = pt;
      if (e.cancelable) e.preventDefault();
    };
    const end = () => {
      if (!CERT_STATE.padDrawing) return;
      CERT_STATE.padDrawing = false;
      lastPt = null;
      applyCertSignPad();
    };
    if (window.PointerEvent) {
      pad.addEventListener('pointerdown', start);
      pad.addEventListener('pointermove', move);
      pad.addEventListener('pointerup', end);
      pad.addEventListener('pointercancel', end);
    } else {
      pad.addEventListener('mousedown', start);
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', end);
      pad.addEventListener('touchstart', start, { passive: false });
      pad.addEventListener('touchmove', move, { passive: false });
      pad.addEventListener('touchend', end);
    }
  }

  function setCertSignInk(hex, btn) {
    CERT_STATE.signInk = hex || '#0e0e10';
    document.querySelectorAll('#certInkSwatches button[data-ink]').forEach((b) => { b.style.outline = b === btn ? '2px solid #d4b886' : 'none'; });
  }

  function setCertSignWidth(val) {
    const n = parseFloat(val);
    if (!Number.isNaN(n)) CERT_STATE.signWidth = Math.max(1.5, Math.min(9, n));
  }

  function undoCertSignPad() {
    const pad = document.getElementById('certSignPad');
    if (!pad || !CERT_STATE.padHistory.length) return;
    const prev = CERT_STATE.padHistory.pop();
    pad.getContext('2d').putImageData(prev, 0, 0);
    if (!CERT_STATE.padHistory.length) {
      // Check if canvas still has visible pixels
      const id = pad.getContext('2d').getImageData(0, 0, pad.width, pad.height).data;
      let hasPx = false;
      for (let i = 3; i < id.length; i += 4) { if (id[i] > 20) { hasPx = true; break; } }
      CERT_STATE.padHasInk = hasPx;
      if (!hasPx) {
        CERT_STATE.signImg = null;
        const st = document.getElementById('certSignStatus');
        if (st) st.textContent = 'Coretan di-undo (kosong).';
        previewCert();
        return;
      }
    }
    applyCertSignPad();
  }

  function clearCertSignPad() {
    const pad = document.getElementById('certSignPad');
    if (pad) pad.getContext('2d').clearRect(0, 0, pad.width, pad.height);
    CERT_STATE.padHistory = [];
    CERT_STATE.padHasInk = false;
    CERT_STATE.signImg = null;
    const st = document.getElementById('certSignStatus');
    if (st) st.textContent = 'Pad dibersihkan. Gambar TTD di atas, klik Auto-Generate, atau upload gambar TTD.';
    previewCert();
  }

  function applyCertSignPad() {
    const pad = document.getElementById('certSignPad');
    if (!pad || !CERT_STATE.padHasInk) return;
    const im = new Image();
    im.onload = () => {
      processSignatureImage(im, false, (trimmed) => {
        CERT_STATE.signImg = trimmed;
        const st = document.getElementById('certSignStatus');
        if (st) st.textContent = '✓ Tanda tangan web aktif & otomatis menempel di semua sertifikat!';
        previewCert();
      });
    };
    im.src = pad.toDataURL('image/png');
  }

  // Strip academic/honorific prefixes & post-nominal degrees so Auto-TTD signs the person's actual name (never "Prof.")!
  function _extractCorePersonName(fullName) {
    let base = String(fullName || '').split(',')[0].trim();
    const prefixRe = /^(?:(?:prof|dr|drg|ir|drs|dra|ns|apt|kh|k\.h|h|hj|ust|ustadz|ustadzah|tgl|tgh|mayjen|brigjen|kol|letkol|komjen|irjen|akbp|pdt|rm|rd|sr|br)\.?\s*|\([^)]{1,14}\)\s*)+/i;
    base = base.replace(prefixRe, '').trim();
    return base || String(fullName || 'Raka Mahendra').replace(/,.*$/, '').trim() || 'Raka Mahendra';
  }

  // Museum-grade auto-fitting multi-line text renderer (handles 120+ char academic names cleanly with ZERO overflow!)
  function _drawFittedMultiline(ctx, rawText, cx, cy, maxW, maxH, maxLines, family, startSz, minSz, weight, align) {
    const text = String(rawText || '').trim();
    if (!text) return { topY: cy, bottomY: cy, lines: [], fontSize: startSz };
    ctx.save();
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';

    const buildWrapped = (str, sz) => {
      ctx.font = _certFontSpec(family, sz, weight);
      if (ctx.measureText(str).width <= maxW) return [str];
      // Smart Indonesian academic break: if there's a comma separating full name & degrees, try breaking right after that comma first!
      const firstComma = str.indexOf(',');
      if (firstComma > 8 && firstComma < str.length - 4) {
        const partA = str.slice(0, firstComma + 1).trim();
        const partB = str.slice(firstComma + 1).trim();
        const wrapPart = (s) => {
          const ws = s.split(/\s+/).filter(Boolean);
          const out = [];
          let cur = '';
          for (const w of ws) {
            const t = cur ? cur + ' ' + w : w;
            if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; }
            else cur = t;
          }
          if (cur) out.push(cur);
          return out;
        };
        const cand = [...wrapPart(partA), ...wrapPart(partB)];
        if (cand.length <= maxLines && cand.every((l) => ctx.measureText(l).width <= maxW)) return cand;
      }
      // Balanced word wrap
      const words = str.split(/\s+/).filter(Boolean);
      const lines = [];
      let cur = '';
      for (const w of words) {
        const t = cur ? cur + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = t;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    };

    let chosenSz = startSz;
    let chosenLines = [text];
    // Step 1: Try single line down to 70% of startSz before wrapping
    let fitSingle = false;
    for (let sz = startSz; sz >= Math.max(minSz, startSz * 0.70); sz -= 2) {
      ctx.font = _certFontSpec(family, sz, weight);
      if (ctx.measureText(text).width <= maxW) {
        chosenSz = sz;
        chosenLines = [text];
        fitSingle = true;
        break;
      }
    }
    // Step 2: Otherwise wrap cleanly up to maxLines and shrink smoothly until BOTH width & height fit!
    if (!fitSingle) {
      let found = false;
      for (let sz = Math.round(startSz * 0.86); sz >= minSz; sz -= 2) {
        const ls = buildWrapped(text, sz);
        const lh = sz * 1.24;
        const totH = ls.length * lh;
        const allFitW = ls.every((l) => { ctx.font = _certFontSpec(family, sz, weight); return ctx.measureText(l).width <= maxW; });
        if (ls.length <= maxLines && allFitW && totH <= maxH) {
          chosenSz = sz;
          chosenLines = ls;
          found = true;
          break;
        }
      }
      if (!found) {
        chosenSz = minSz;
        chosenLines = buildWrapped(text, minSz).slice(0, maxLines);
      }
    }

    ctx.font = _certFontSpec(family, chosenSz, weight);
    const lh = chosenSz * 1.24;
    const totalH = (chosenLines.length - 1) * lh;
    const startY = cy - totalH / 2;
    chosenLines.forEach((ln, idx) => {
      ctx.fillText(ln, cx, startY + idx * lh, maxW);
    });
    ctx.restore();
    return {
      topY: startY - chosenSz * 0.52,
      bottomY: startY + totalH + chosenSz * 0.52,
      lines: chosenLines,
      fontSize: chosenSz,
    };
  }

  // Instant Auto-Generate Executive Signature from Signer Name (4 Curated Styles!)
  function autoGenerateCertSignature(styleOverride) {
    const style = styleOverride || document.getElementById('certAutoSignStyle')?.value || 'calligraphic';
    const rawName = _extractCorePersonName(document.getElementById('certSigner')?.value || 'Raka Mahendra');
    const ink = CERT_STATE.signInk || '#0e0e10';
    const cv = document.createElement('canvas');
    cv.width = 640; cv.height = 240;
    const cx = cv.getContext('2d');
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.strokeStyle = ink;
    cx.fillStyle = ink;
    cx.lineCap = 'round';
    cx.lineJoin = 'round';

    const parts = rawName.split(/\s+/).filter(Boolean);
    const first = parts[0] || 'Raka';
    const initials = parts.slice(0, 2).map((w) => w[0].toUpperCase()).join('');

    if (style === 'monogram') {
      // Modern Architect Monogram Seal + Expressive Slash
      cx.save();
      cx.translate(320, 118);
      cx.rotate(-0.08);
      cx.font = 'italic 700 104px "Instrument Serif", Georgia, serif';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(initials, 0, -6);
      cx.lineWidth = 4;
      cx.beginPath();
      cx.moveTo(-140, 42); cx.bezierCurveTo(-40, 16, 60, 56, 158, 22);
      cx.stroke();
      cx.lineWidth = 2.2;
      cx.beginPath();
      cx.moveTo(-90, 56); cx.quadraticCurveTo(10, 44, 110, 52);
      cx.stroke();
      cx.restore();
    } else if (style === 'executive') {
      // Dynamic Executive Pen Flourish (Initial Loop + Tapered Tail)
      cx.save();
      cx.translate(320, 115);
      cx.rotate(-0.09);
      cx.lineWidth = 4.5;
      cx.beginPath();
      cx.moveTo(-210, 26); cx.bezierCurveTo(-235, -52, -130, -68, -125, -4);
      cx.bezierCurveTo(-120, 38, -172, 48, -196, 14);
      cx.stroke();
      cx.font = 'italic 400 94px "Instrument Serif", Georgia, serif';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(first + (parts[1] ? ' ' + parts[1][0] + '.' : ''), 24, -4);
      cx.lineWidth = 3.2;
      cx.beginPath();
      cx.moveTo(-150, 46); cx.bezierCurveTo(-20, 24, 110, 52, 225, 16);
      cx.stroke();
      cx.restore();
    } else if (style === 'brush') {
      // Expressive Picasso Single-Stroke Ink Signature
      cx.save();
      cx.translate(320, 115);
      cx.rotate(-0.06);
      cx.font = 'italic 700 90px Georgia, "Times New Roman", serif';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(rawName.slice(0, 18), 0, -8);
      cx.lineWidth = 5;
      cx.beginPath();
      cx.moveTo(-220, 46); cx.quadraticCurveTo(-40, 26, 220, 34);
      cx.stroke();
      cx.lineWidth = 2.5;
      cx.beginPath();
      cx.moveTo(-120, 62); cx.quadraticCurveTo(20, 52, 160, 58);
      cx.stroke();
      cx.restore();
    } else {
      // Calligraphic Classic (Graceful Italic + Double Underline Flourish)
      cx.save();
      cx.translate(320, 112);
      cx.rotate(-0.07);
      cx.font = 'italic 400 102px "Instrument Serif", Georgia, serif';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(rawName.slice(0, 20), 0, -10);
      cx.lineWidth = 3.4;
      cx.beginPath();
      cx.moveTo(-210, 44); cx.bezierCurveTo(-80, 30, 80, 54, 215, 26);
      cx.stroke();
      cx.beginPath();
      cx.arc(224, 22, 3.2, 0, Math.PI * 2); cx.fill();
      cx.restore();
    }

    // Mirror onto signature pad canvas so user can see & even add manual touches!
    const pad = document.getElementById('certSignPad');
    if (pad) {
      const pctx = pad.getContext('2d');
      pctx.clearRect(0, 0, pad.width, pad.height);
      pctx.drawImage(cv, 0, 0, pad.width, pad.height);
      CERT_STATE.padHasInk = true;
    }

    const im = new Image();
    im.onload = () => {
      processSignatureImage(im, false, (trimmed) => {
        CERT_STATE.signImg = trimmed;
        const st = document.getElementById('certSignStatus');
        if (st) st.textContent = `✓ TTD Auto-Generate (${style}) aktif untuk "${rawName}"!`;
        previewCert();
      });
    };
    im.src = cv.toDataURL('image/png');
  }

  function parseCertParticipants(raw, defaultRole, prefix) {
    const lines = String(raw || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const out = [];
    for (const ln of lines) {
      if (ln.includes('|')) {
        const p = ln.split('|').map((x) => x.trim());
        if (p[0]) out.push({ name: p[0], role: p[1] || defaultRole, customNum: p[2] || '' });
      } else if (ln.includes(';') && !ln.includes(',')) {
        const p = ln.split(';').map((x) => x.trim());
        if (p[0]) out.push({ name: p[0], role: p[1] || defaultRole, customNum: p[2] || '' });
      } else {
        // Keep academic titles like "Rizky Pratama, S.Kom" intact!
        out.push({ name: ln, role: defaultRole, customNum: '' });
      }
      if (out.length >= 500) break;
    }
    if (!out.length) out.push({ name: 'Rizky Pratama, S.Kom', role: defaultRole, customNum: '' });
    return out.map((item, idx) => ({
      ...item,
      seq: idx + 1,
      regNo: item.customNum || `${prefix || 'KP-'}${String(idx + 1).padStart(4, '0')}`,
    }));
  }

  function getCertCfg() {
    const namesRaw = (document.getElementById('certNames')?.value || 'Rizky Pratama, S.Kom\nSiti Aisyah Rahma\nBudi Santoso').trim();
    const roleDef = document.getElementById('certRole')?.value || 'PESERTA';
    const prefix = document.getElementById('certNumPrefix')?.value || 'KP-2027-';
    const participants = parseCertParticipants(namesRaw, roleDef, prefix);
    return {
      participants,
      names: participants.map((p) => p.name),
      org: document.getElementById('certOrg')?.value || 'BEM / OSIS NUSANTARA',
      eventName: document.getElementById('certEvent')?.value || 'Webinar Nasional Digital Kreatif 2027',
      role: roleDef,
      dateText: document.getElementById('certDate')?.value || 'Minggu, 25 Januari 2027',
      signerName: document.getElementById('certSigner')?.value || 'Raka Mahendra, S.Kom',
      signerTitle: document.getElementById('certSignerTitle')?.value || 'Ketua Pelaksana',
      theme: document.getElementById('certTheme')?.value || 'gold',
      numPrefix: prefix,
      fontFamily: document.getElementById('certFont')?.value || '"Instrument Serif", Georgia, serif',
      nameSize: parseInt(document.getElementById('certNameSize')?.value || '78', 10) || 78,
      nameColor: document.getElementById('certNameColor')?.value || '#1c1917',
      align: document.getElementById('certAlign')?.value || 'center',
      showRoleCustom: document.getElementById('certShowRole')?.checked !== false,
      showNumCustom: document.getElementById('certShowNum')?.checked !== false,
      exportFmt: document.getElementById('certExportFmt')?.value || 'pdf_png',
      activeLayer: document.getElementById('certActiveLayer')?.value || 'name',
    };
  }

  function _certFontSpec(family, sizePx, weight) {
    const isItalic = family.includes('italic');
    const cleanFam = family.replace(/^italic\s+/, '');
    return `${isItalic ? 'italic ' : ''}${weight || '700'} ${Math.round(sizePx)}px ${cleanFam}`;
  }

  function drawCertificateCanvas(canvas, cfg, participant, unlocked, showGuides) {
    const pObj = typeof participant === 'string'
      ? { name: participant, role: cfg.role || 'PESERTA', regNo: `${cfg.numPrefix || 'KP-'}${String(cfg.seq || 1).padStart(4, '0')}` }
      : participant;

    let W = 1600, H = 1131;
    if (CERT_STATE.tplImg) {
      const iw = CERT_STATE.tplImg.naturalWidth || CERT_STATE.tplImg.width || 1600;
      const ih = CERT_STATE.tplImg.naturalHeight || CERT_STATE.tplImg.height || 1131;
      const maxDim = 2400;
      const sc = Math.min(1, maxDim / Math.max(iw, ih));
      W = Math.max(800, Math.round(iw * sc));
      H = Math.max(600, Math.round(ih * sc));
    }
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    if (CERT_STATE.tplImg) {
      // === CUSTOM TEMPLATE MODE (Blanko User Sendiri!) ===
      ctx.drawImage(CERT_STATE.tplImg, 0, 0, W, H);
      ctx.textAlign = cfg.align || 'center';
      ctx.textBaseline = 'middle';

      const scaleK = W / 1600;
      const nm = String(pObj.name || 'Nama Peserta').trim();
      const baseSz = (cfg.nameSize || 78) * scaleK;
      const safeMaxW = Math.round(W * 0.84);

      // 1. Nama Peserta (auto-fit & smart multi-line wrapping for long academic titles!)
      const nx = CERT_STATE.pos.name.x * W;
      const ny = CERT_STATE.pos.name.y * H;
      ctx.fillStyle = cfg.nameColor || '#1c1917';
      _drawFittedMultiline(ctx, nm, nx, ny, safeMaxW, Math.round(H * 0.22), 3, cfg.fontFamily, baseSz, Math.round(24 * scaleK), '700', cfg.align || 'center');

      // 2. Peran / Predikat (opsional)
      if (cfg.showRoleCustom && pObj.role) {
        const rx = CERT_STATE.pos.role.x * W;
        const ry = CERT_STATE.pos.role.y * H;
        ctx.font = `700 ${Math.round(30 * scaleK)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = cfg.nameColor || '#1c1917';
        ctx.fillText(String(pObj.role).toUpperCase(), rx, ry, safeMaxW);
      }

      // 3. Nomor Sertifikat (opsional)
      if (cfg.showNumCustom && pObj.regNo) {
        const ux = CERT_STATE.pos.num.x * W;
        const uy = CERT_STATE.pos.num.y * H;
        ctx.font = `700 ${Math.round(22 * scaleK)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = cfg.nameColor || '#1c1917';
        ctx.fillText(`No. ${pObj.regNo}`, ux, uy, safeMaxW);
      }

      // Optional Logo top-left & Signature bottom-right on custom blanko if uploaded
      if (CERT_STATE.logoImg) {
        const lh = Math.round(H * 0.11);
        const lw = Math.round(lh * (CERT_STATE.logoImg.width / Math.max(1, CERT_STATE.logoImg.height)));
        ctx.drawImage(CERT_STATE.logoImg, Math.round(W * 0.06), Math.round(H * 0.06), lw, lh);
      }
      if (CERT_STATE.signImg) {
        const sh = Math.round(H * 0.12);
        const sw = Math.round(sh * (CERT_STATE.signImg.width / Math.max(1, CERT_STATE.signImg.height)));
        const sx0 = (CERT_STATE.pos.sign ? CERT_STATE.pos.sign.x : 0.74) * W;
        const sy0 = (CERT_STATE.pos.sign ? CERT_STATE.pos.sign.y : 0.77) * H;
        ctx.drawImage(CERT_STATE.signImg, Math.round(sx0 - sw / 2), Math.round(sy0 - sh / 2), sw, sh);
      }

      // Interactive drag handles in preview mode only!
      if (showGuides) {
        const drawHandle = (pt, lbl, active) => {
          const hx = pt.x * W, hy = pt.y * H;
          ctx.save();
          ctx.strokeStyle = active ? '#d4b886' : 'rgba(212,184,134,0.55)';
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = active ? 3 : 2;
          ctx.strokeRect(hx - 180 * scaleK, hy - 34 * scaleK, 360 * scaleK, 68 * scaleK);
          ctx.setLineDash([]);
          ctx.fillStyle = active ? '#0e0e10' : 'rgba(14,14,16,0.75)';
          ctx.fillRect(hx - 180 * scaleK, hy - 58 * scaleK, 130 * scaleK, 22 * scaleK);
          ctx.fillStyle = '#d4b886';
          ctx.font = `700 ${Math.round(13 * scaleK)}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.fillText('DRAG: ' + lbl, hx - 172 * scaleK, hy - 47 * scaleK);
          ctx.restore();
        };
        drawHandle(CERT_STATE.pos.name, 'NAMA', cfg.activeLayer === 'name');
        if (cfg.showRoleCustom) drawHandle(CERT_STATE.pos.role, 'PERAN', cfg.activeLayer === 'role');
        if (cfg.showNumCustom) drawHandle(CERT_STATE.pos.num, 'NOMOR', cfg.activeLayer === 'num');
        if (CERT_STATE.signImg && CERT_STATE.pos.sign) drawHandle(CERT_STATE.pos.sign, 'TTD', cfg.activeLayer === 'sign');
      }
    } else {
      // === BUILT-IN LUXURY EDITORIAL THEMES (6 Tema) ===
      const th = CERT_THEMES[cfg.theme || 'gold'] || CERT_THEMES.gold;
      ctx.fillStyle = th.bg;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = th.inner;
      ctx.beginPath(); ctx.roundRect(54, 54, W - 108, H - 108, 22); ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = th.acc; ctx.stroke();
      ctx.beginPath(); ctx.roundRect(76, 76, W - 152, H - 152, 14);
      ctx.lineWidth = 2; ctx.strokeStyle = th.acc2; ctx.stroke();

      // Corner ornaments
      [[96, 96], [W - 96, 96], [96, H - 96], [W - 96, H - 96]].forEach(([cx0, cy0]) => {
        ctx.fillStyle = th.acc;
        ctx.beginPath();
        ctx.moveTo(cx0, cy0 - 10); ctx.lineTo(cx0 + 10, cy0); ctx.lineTo(cx0, cy0 + 10); ctx.lineTo(cx0 - 10, cy0);
        ctx.closePath(); ctx.fill();
      });

      // Optional Uploaded Organization Logo (top-left inside frame)
      if (CERT_STATE.logoImg) {
        const lh = 96;
        const lw = Math.min(200, Math.round(lh * (CERT_STATE.logoImg.width / Math.max(1, CERT_STATE.logoImg.height))));
        ctx.drawImage(CERT_STATE.logoImg, 118, 110, lw, lh);
      }

      const orgTxt = (cfg.org || 'PANITIA RESMI').toUpperCase();
      ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
      const orgRibbonW = Math.min(820, Math.max(460, Math.round(ctx.measureText(orgTxt).width + 72)));
      ctx.fillStyle = th.acc;
      ctx.fillRect(W / 2 - orgRibbonW / 2, 122, orgRibbonW, 44);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(orgTxt, W / 2, 144, orgRibbonW - 36);

      ctx.font = '700 64px "Instrument Serif", Georgia, serif';
      ctx.fillStyle = th.ink;
      ctx.fillText(th.badge, W / 2, 234, 1280);

      ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = th.mut;
      ctx.fillText('Diberikan dengan bangga kepada:', W / 2, 304);

      // Smart Academic-Title-Proof Multi-Line Auto-Fit Name Block (never overflows or collides!)
      const nm = String(pObj.name || 'Nama Peserta').trim();
      const baseSz = cfg.nameSize || 78;
      ctx.fillStyle = th.acc;
      const nmBox = _drawFittedMultiline(ctx, nm, W / 2, 412, 1260, 178, 3, cfg.fontFamily, baseSz, 28, '700', 'center');

      const ruleY = Math.max(474, Math.min(524, Math.round(nmBox.bottomY + 18)));
      ctx.fillStyle = th.acc2;
      ctx.fillRect(W / 2 - 310, ruleY, 620, 3);

      const roleY = ruleY + 46;
      ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = th.ink;
      ctx.fillText(`Atas partisipasinya sebagai ${(pObj.role || cfg.role || 'PESERTA').toUpperCase()} dalam kegiatan:`, W / 2, roleY, 1260);

      ctx.fillStyle = th.ink;
      const evBox = _drawFittedMultiline(
        ctx,
        cfg.eventName || 'Webinar Nasional Kreatif 2027',
        W / 2,
        roleY + 64,
        1240,
        88,
        2,
        '"Plus Jakarta Sans", sans-serif',
        40,
        24,
        '800',
        'center'
      );

      const dateY = Math.min(732, Math.max(roleY + 116, Math.round(evBox.bottomY + 26)));
      ctx.font = '500 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = th.mut;
      ctx.fillText(`Diselenggarakan pada ${cfg.dateText || '25 Januari 2027'}  •  No. Reg: ${pObj.regNo}`, W / 2, dateY, 1260);

      // Official Seal Emblem Left
      ctx.beginPath();
      ctx.arc(360, 882, 72, 0, Math.PI * 2);
      ctx.fillStyle = th.acc;
      ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = th.acc2; ctx.stroke();
      ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('VERIFIED', 360, 870);
      ctx.fillText('OFFICIAL', 360, 896);

      // Signatory Block Right (supports transparent signature PNG + long Professor signatory names!)
      ctx.strokeStyle = th.mut;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(960, 902); ctx.lineTo(1400, 902); ctx.stroke();
      if (CERT_STATE.signImg) {
        const isDarkCert = !['gold', 'ivory'].includes(cfg.theme || 'gold');
        const drawSrc = _getContrastAwareSignCanvas(CERT_STATE.signImg, isDarkCert);
        const sh = 104;
        const sw = Math.min(280, Math.round(sh * (CERT_STATE.signImg.width / Math.max(1, CERT_STATE.signImg.height))));
        ctx.drawImage(drawSrc, 1180 - sw / 2, 894 - sh, sw, sh);
      } else {
        ctx.font = 'italic 700 44px "Instrument Serif", Georgia, serif';
        ctx.fillStyle = th.acc;
        ctx.fillText(_extractCorePersonName(cfg.signerName || 'Ketua Panitia').split(/\s+/)[0], 1180, 864, 380);
      }
      ctx.fillStyle = th.ink;
      const sigBox = _drawFittedMultiline(
        ctx,
        cfg.signerName || 'Raka Mahendra, S.Kom',
        1180,
        938,
        520,
        54,
        2,
        '"Plus Jakarta Sans", sans-serif',
        23,
        14,
        '800',
        'center'
      );
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = th.mut;
      ctx.fillText(cfg.signerTitle || 'Ketua Pelaksana', 1180, Math.min(1012, Math.round(sigBox.bottomY + 18)), 520);
    }

    if (window.KazeStudio && window.KazeStudio.applyCanvasExportLock) {
      window.KazeStudio.applyCanvasExportLock(canvas, !unlocked);
    }
    if (!unlocked) {
      const isLightCert = CERT_STATE.tplImg ? true : ['gold', 'ivory'].includes(cfg.theme || 'gold');
      if (window.KazeStudio && window.KazeStudio.drawAntiRipMesh) {
        window.KazeStudio.drawAntiRipMesh(ctx, W, H, isLightCert);
      } else {
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(-0.34);
        ctx.font = `700 ${Math.round(W * 0.033)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = 'rgba(185,28,28,0.22)';
        ctx.textAlign = 'center';
        ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, -H * 0.18);
        ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, 0);
        ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, H * 0.18);
        ctx.restore();
      }
    }
  }

  function _syncCertSlidersFromState() {
    const layer = document.getElementById('certActiveLayer')?.value || 'name';
    const pt = CERT_STATE.pos[layer] || CERT_STATE.pos.name;
    const sx = document.getElementById('certPosX');
    const sy = document.getElementById('certPosY');
    if (sx) sx.value = String(Math.round(pt.x * 100));
    if (sy) sy.value = String(Math.round(pt.y * 100));
    const lbl = document.getElementById('certPosReadout');
    if (lbl) lbl.textContent = `X ${Math.round(pt.x * 100)}% · Y ${Math.round(pt.y * 100)}%`;
  }

  function updateCertLayerPos() {
    const layer = document.getElementById('certActiveLayer')?.value || 'name';
    const sx = parseInt(document.getElementById('certPosX')?.value || '50', 10);
    const sy = parseInt(document.getElementById('certPosY')?.value || '44', 10);
    CERT_STATE.pos[layer] = { x: Math.max(0.05, Math.min(0.95, sx / 100)), y: Math.max(0.05, Math.min(0.95, sy / 100)) };
    _syncCertSlidersFromState();
    previewCert();
  }

  function switchCertLayer() {
    _syncCertSlidersFromState();
    previewCert();
  }

  function _bindCertCanvasDrag(canvas) {
    if (CERT_STATE.dragBound || !canvas) return;
    CERT_STATE.dragBound = true;
    const getRel = (ev) => {
      const r = canvas.getBoundingClientRect();
      const cl = ev.touches ? ev.touches[0] : ev;
      return {
        x: Math.max(0.05, Math.min(0.95, (cl.clientX - r.left) / Math.max(1, r.width))),
        y: Math.max(0.05, Math.min(0.95, (cl.clientY - r.top) / Math.max(1, r.height))),
      };
    };
    const startDrag = (ev) => {
      if (!CERT_STATE.tplImg) return;
      const rel = getRel(ev);
      const cfg = getCertCfg();
      const candidates = ['name'];
      if (cfg.showRoleCustom) candidates.push('role');
      if (cfg.showNumCustom) candidates.push('num');
      if (CERT_STATE.signImg && CERT_STATE.pos.sign) candidates.push('sign');
      let best = 'name', bestD = 99;
      candidates.forEach((k) => {
        const pt = CERT_STATE.pos[k];
        const d = Math.hypot(rel.x - pt.x, (rel.y - pt.y) * 1.4);
        if (d < bestD) { bestD = d; best = k; }
      });
      CERT_STATE.dragTarget = best;
      const sel = document.getElementById('certActiveLayer');
      if (sel) sel.value = best;
      CERT_STATE.pos[best] = rel;
      _syncCertSlidersFromState();
      previewCert();
      if (ev.cancelable) ev.preventDefault();
    };
    const moveDrag = (ev) => {
      if (!CERT_STATE.dragTarget || !CERT_STATE.tplImg) return;
      CERT_STATE.pos[CERT_STATE.dragTarget] = getRel(ev);
      _syncCertSlidersFromState();
      previewCert();
      if (ev.cancelable) ev.preventDefault();
    };
    const endDrag = () => { CERT_STATE.dragTarget = null; };
    canvas.addEventListener('mousedown', startDrag);
    window.addEventListener('mousemove', moveDrag);
    window.addEventListener('mouseup', endDrag);
    canvas.addEventListener('touchstart', startDrag, { passive: false });
    window.addEventListener('touchmove', moveDrag, { passive: false });
    window.addEventListener('touchend', endDrag);
  }

  function handleCertTemplateUpload(input) {
    loadImgFile(input, (im, name) => {
      CERT_STATE.tplImg = im;
      CERT_STATE.tplName = name;
      const st = document.getElementById('certTplStatus');
      if (st) st.textContent = im ? `✓ Blanko Custom Aktif: ${name} (${im.width}×${im.height}) — geser teks langsung di preview!` : 'Menggunakan 6 tema bawaan KAZEPLAY.';
      const customBox = document.getElementById('certCustomControls');
      if (customBox) customBox.style.display = im ? 'block' : 'none';
      const clrBtn = document.getElementById('certTplClearBtn');
      if (clrBtn) clrBtn.style.display = im ? 'inline-flex' : 'none';
      _syncCertSlidersFromState();
      previewCert();
    });
  }

  function clearCertTemplate() {
    CERT_STATE.tplImg = null;
    CERT_STATE.tplName = '';
    const inp = document.getElementById('certTplFile');
    if (inp) inp.value = '';
    const st = document.getElementById('certTplStatus');
    if (st) st.textContent = 'Menggunakan tema bawaan KAZEPLAY (atau upload blanko PNG/JPG sendiri di atas).';
    const customBox = document.getElementById('certCustomControls');
    if (customBox) customBox.style.display = 'none';
    const clrBtn = document.getElementById('certTplClearBtn');
    if (clrBtn) clrBtn.style.display = 'none';
    previewCert();
  }

  function handleCertLogoUpload(input) {
    loadImgFile(input, (im) => { CERT_STATE.logoImg = im; previewCert(); });
  }

  function handleCertSignUpload(input) {
    loadImgFile(input, (im, fname) => {
      if (!im) { CERT_STATE.signImg = null; previewCert(); return; }
      const rmBg = document.getElementById('certSignRemoveBg')?.checked !== false;
      processSignatureImage(im, rmBg, (processed) => {
        CERT_STATE.signImg = processed;
        const pad = document.getElementById('certSignPad');
        if (pad) {
          const pctx = pad.getContext('2d');
          pctx.clearRect(0, 0, pad.width, pad.height);
          const sc = Math.min((pad.width - 24) / processed.width, (pad.height - 24) / processed.height);
          const dw = processed.width * sc, dh = processed.height * sc;
          pctx.drawImage(processed, (pad.width - dw) / 2, (pad.height - dh) / 2, dw, dh);
        }
        const st = document.getElementById('certSignStatus');
        if (st) st.textContent = `✓ TTD diunggah (${fname})${rmBg ? ' · Background putih dihapus otomatis!' : ''}`;
        previewCert();
      });
    });
  }

  function handleCertCsvUpload(input) {
    const f = input && input.files && input.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = (e) => {
      const text = String(e.target.result || '');
      const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      // Skip common CSV header row like "Nama,Peran,Nomor"
      const cleaned = rows.filter((ln, idx) => !(idx === 0 && /^(nama|name|peserta)/i.test(ln))).map((ln) => {
        if (ln.includes('|')) return ln;
        if (ln.includes(';')) return ln.split(';').map((x) => x.replace(/^"|"$/g, '').trim()).join(' | ');
        return ln.replace(/^"|"$/g, '');
      });
      const ta = document.getElementById('certNames');
      if (ta && cleaned.length) ta.value = cleaned.slice(0, 500).join('\n');
      CERT_STATE.previewIdx = 0;
      previewCert();
    };
    r.readAsText(f, 'utf-8');
  }

  function stepCertPreview(delta) {
    const cfg = getCertCfg();
    CERT_STATE.previewIdx = (CERT_STATE.previewIdx + delta + cfg.participants.length) % cfg.participants.length;
    previewCert();
  }

  function previewCert() {
    const c = document.getElementById('certPreviewCanvas');
    if (!c) return;
    c.style.pointerEvents = 'auto';
    _initCertSignPad();
    _bindCertCanvasDrag(c);
    const cfg = getCertCfg();
    if (CERT_STATE.previewIdx >= cfg.participants.length) CERT_STATE.previewIdx = 0;
    const cur = cfg.participants[CERT_STATE.previewIdx];
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_BULK_CERT');
    drawCertificateCanvas(c, cfg, cur, unlocked, Boolean(CERT_STATE.tplImg));
    c.style.cursor = CERT_STATE.tplImg ? 'grab' : 'default';
    const cnt = document.getElementById('certCountBadge');
    if (cnt) cnt.textContent = `${cfg.participants.length} Peserta · Preview #${CERT_STATE.previewIdx + 1}: ${cur.name.slice(0, 22)}`;
    const navLbl = document.getElementById('certNavLbl');
    if (navLbl) navLbl.textContent = `${CERT_STATE.previewIdx + 1} / ${cfg.participants.length}`;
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
    const wantPdf = cfg.exportFmt !== 'png';
    const wantPng = cfg.exportFmt !== 'pdf';
    if (btn) { btn.disabled = true; btn.textContent = `Memproses 0/${cfg.participants.length}...`; }
    for (let i = 0; i < cfg.participants.length; i++) {
      const pObj = cfg.participants[i];
      const safe = pObj.name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || `Peserta_${i + 1}`;
      const numStr = String(i + 1).padStart(3, '0');
      drawCertificateCanvas(off, cfg, pObj, true, false);
      if (wantPdf) {
        const pdfBlob = window.KazeStudio.canvasToPdfBlob(off, _lastProSeal);
        files.push({ name: `PDF/${numStr}_${safe}.pdf`, bytes: await blobToU8(pdfBlob) });
      }
      if (wantPng) {
        const pngBlob = await new Promise((res) => off.toBlob(res, 'image/png'));
        files.push({ name: `PNG/${numStr}_${safe}.png`, bytes: await blobToU8(pngBlob) });
      }
      if (btn) btn.textContent = `Memproses ${i + 1}/${cfg.participants.length} sertifikat...`;
      if (i % 8 === 7) await new Promise((r) => setTimeout(r, 15));
    }
    const zip = buildZipBlob(files);
    triggerDownload(zip, `KazePlay_Sertifikat_Massal_${cfg.participants.length}Peserta.zip`);
    if (btn) { btn.disabled = false; btn.textContent = `Download ${cfg.participants.length} Sertifikat (${wantPdf && wantPng ? 'PDF + PNG' : wantPdf ? 'PDF' : 'PNG'} .ZIP)`; }
  }

  // ==================== PRO #2: UNDANGAN WEB CUSTOM LINK (/u) + FOTO PENGANTIN + GENERATOR TAMU ====================
  let LAST_LIVE_INVITE_URL = '';
  const INV_STATE = { photoData: '', photo2Data: '' };

  function handleInvPhotoUpload(input, slot) {
    const f = input && input.files && input.files[0];
    if (!f) return;
    // Compress smartly to ~320px WebP/JPEG (~5-8KB) so HMAC-signed invite URL stays crisp & fast!
    compressImageToDataUrl(f, slot === 2 ? 360 : 320, 0.72, (dataUrl) => {
      if (slot === 2) {
        INV_STATE.photo2Data = dataUrl;
        const st = document.getElementById('invPhoto2Status');
        if (st) st.textContent = dataUrl ? `✓ Foto Galeri #2 terpasang (${Math.round(dataUrl.length / 1024)}KB)` : '';
      } else {
        INV_STATE.photoData = dataUrl;
        const st = document.getElementById('invPhotoStatus');
        if (st) st.textContent = dataUrl ? `✓ Foto Pengantin terpasang (${Math.round(dataUrl.length / 1024)}KB)` : '';
      }
      previewWebInvite();
    });
  }

  function clearInvPhoto(slot) {
    if (slot === 2) {
      INV_STATE.photo2Data = '';
      const u = document.getElementById('invPhoto2Url'); if (u) u.value = '';
      const st = document.getElementById('invPhoto2Status'); if (st) st.textContent = '';
    } else {
      INV_STATE.photoData = '';
      const u = document.getElementById('invPhotoUrl'); if (u) u.value = '';
      const st = document.getElementById('invPhotoStatus'); if (st) st.textContent = '';
    }
    previewWebInvite();
  }

  function buildInvitePayload() {
    const url1 = (document.getElementById('invPhotoUrl')?.value || '').trim();
    const url2 = (document.getElementById('invPhoto2Url')?.value || '').trim();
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
      quote: document.getElementById('invQuote')?.value || '',
      story: document.getElementById('invStory')?.value || '',
      photo: INV_STATE.photoData || (/^https?:\/\//i.test(url1) ? url1 : ''),
      photo2: INV_STATE.photo2Data || (/^https?:\/\//i.test(url2) ? url2 : ''),
      w: window.__kpWl ? 1 : 0,
    };
  }

  function encodeInviteData() {
    const obj = buildInvitePayload();
    return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function encodeInviteUrl(isPreview, sig) {
    const b64 = encodeInviteData();
    if (!isPreview && sig) return `${window.location.origin}/u?d=${b64}&sig=${encodeURIComponent(sig)}`;
    return `${window.location.origin}/u?d=${b64}&p=1`;
  }

  function previewWebInvite() {
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_WEB_INVITE');
    const guestSample = (document.getElementById('invGuestList')?.value || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0] || '';
    const url = encodeInviteUrl(true, '') + (guestSample ? `&to=${encodeURIComponent(guestSample)}` : '');
    const frame = document.getElementById('invLiveFrame');
    if (frame) frame.src = url;
    const out = document.getElementById('invShareUrl');
    if (out) out.value = LAST_LIVE_INVITE_URL || (unlocked ? 'Klik tombol di bawah untuk menandatangani link HMAC-SHA256 live' : `${window.location.origin}/u?d=TERKUNCI_HMAC_SHA256`);
    renderInviteGuestLinks();
  }

  function renderInviteGuestLinks() {
    const mount = document.getElementById('invGuestOutput');
    if (!mount) return;
    const guests = (document.getElementById('invGuestList')?.value || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 60);
    if (!guests.length) {
      mount.innerHTML = '<div style="font-size:11.5px;color:var(--muted);">Tulis daftar nama tamu di atas untuk otomatis membuat link personal <code>?to=Nama+Tamu</code> + pesan WA.</div>';
      return;
    }
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    if (!LAST_LIVE_INVITE_URL) {
      mount.innerHTML = `<div style="background:#0e0e10;color:#faf9f6;border:1px solid #d4b886;padding:10px 12px;font-size:11.5px;margin-bottom:6px;">
        <strong class="mono" style="color:#d4b886;font-size:10px;letter-spacing:.1em;">TERKUNCI HMAC-SHA256 (${guests.length} TAMU SIAP)</strong><br>
        Aktifkan &amp; tandatangani Link Undangan Live di atas dulu agar tombol <strong>Salin Link &amp; Kirim WA Personal</strong> terbuka tanpa watermark.
      </div>`;
      return;
    }
    const base = LAST_LIVE_INVITE_URL;
    const names = document.getElementById('invNames')?.value || 'Dinda & Raka';
    mount.innerHTML = guests.map((g, i) => {
      const link = `${base}&to=${encodeURIComponent(g)}`;
      const waMsg = `Yth. ${g},\n\nTanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara bahagia ${names}.\n\nBuka undangan digital:\n${link}\n\nMerupakan kehormatan bagi kami apabila berkenan hadir. Terima kasih.`;
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;background:#fff;border:1px solid var(--line);margin-bottom:5px;font-size:12px;">
        <span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${esc(g)}</span>
        <div style="display:flex;gap:5px;flex-shrink:0;">
          <button type="button" class="btn btn-ghost" style="padding:4px 8px;font-size:10.5px;" onclick="navigator.clipboard.writeText(${JSON.stringify(link)}); this.textContent='Tersalin ✓'; setTimeout(()=>this.textContent='Salin Link',1500);">Salin Link</button>
          <a class="btn btn-primary" style="padding:4px 8px;font-size:10.5px;text-decoration:none;" href="https://wa.me/?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">Kirim WA ↗</a>
        </div>
      </div>`;
    }).join('');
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
      LAST_LIVE_INVITE_URL = liveUrl;
      if (window.KazeAccount) window.KazeAccount.recordLink('UNDANGAN', (document.getElementById('invNames')?.value || 'Undangan /u').trim(), liveUrl);
      const out = document.getElementById('invShareUrl');
      if (out) out.value = liveUrl;
      const frame = document.getElementById('invLiveFrame');
      if (frame) frame.src = liveUrl;
      renderInviteGuestLinks();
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

  // ==================== PRO #3: COPYWRITER & KALENDER KONTEN 30 HARI ====================
  let LAST_CALENDAR = null;
  let AI_CAL_FILTER = 'ALL';

  function renderAiCalendarList() {
    const box = document.getElementById('aiCalOutput');
    if (!box || !LAST_CALENDAR) return;
    const d = LAST_CALENDAR;
    const unlocked = !d.preview_only;
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const filtered = d.days.filter((dy) => {
      if (AI_CAL_FILTER === 'ALL') return true;
      const p = String(dy.pillar || '').toLowerCase();
      if (AI_CAL_FILTER === 'REELS') return p.includes('reels') || p.includes('behind');
      if (AI_CAL_FILTER === 'CAROUSEL') return p.includes('carousel') || p.includes('faq');
      if (AI_CAL_FILTER === 'PROMO') return p.includes('promo') || p.includes('proof');
      return true;
    });
    const filterBar = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
      ${[['ALL', 'Semua'], ['REELS', 'Reels/TikTok'], ['CAROUSEL', 'Carousel/FAQ'], ['PROMO', 'Promo & Proof']].map(([k, l]) =>
        `<button type="button" class="r-pill ${AI_CAL_FILTER === k ? 'active' : ''}" onclick="KazeProServices.setAiFilter('${k}')">${l}</button>`
      ).join('')}
    </div>`;
    box.innerHTML =
      filterBar +
      filtered.map((dy) => `
        <div style="background:#fff;border:1px solid #e4e0d8;padding:14px;margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;align-items:center;">
            <strong class="mono" style="color:#9a7640;font-size:11.5px;letter-spacing:.08em;">HARI ${dy.day} · ${esc(dy.pillar)} (${esc(dy.format)})</strong>
            <div style="display:flex;gap:6px;align-items:center;">
              <span class="mono" style="font-size:11px;background:#f2efe9;padding:2px 8px;font-weight:700;">${esc(dy.best_time)}</span>
              <button type="button" class="btn btn-ghost" style="padding:3px 9px;font-size:10.5px;" onclick="navigator.clipboard.writeText(${JSON.stringify(dy.caption)}); this.textContent='Tersalin ✓'; setTimeout(()=>this.textContent='Salin Caption',1400);">Salin Caption</button>
            </div>
          </div>
          <div style="font-weight:700;font-size:14px;margin-bottom:5px;">Hook: "${esc(dy.hook)}"</div>
          <div style="font-size:12.5px;color:#57534e;margin-bottom:6px;"><strong>Ide Visual:</strong> ${esc(dy.visual_idea)}</div>
          <pre style="white-space:pre-wrap;font-family:inherit;font-size:12.5px;background:#faf9f6;padding:10px;border:1px solid #e4e0d8;color:#0e0e10;">${esc(dy.caption)}</pre>
        </div>`).join('') +
      (!unlocked
        ? `<div style="background:#0e0e10;color:#faf9f6;border:1px solid #d4b886;padding:18px;text-align:center;">
             <strong class="mono" style="color:#d4b886;font-size:11.5px;letter-spacing:.1em;">TERKUNCI KRIPTOGRAFI · HARI 4 SAMPAI 30 + EXPORT CSV</strong>
             <p style="font-size:12.5px;color:#c7c4bd;margin:8px 0 14px;">Buka seluruh 30 Hari Kalender Konten + Caption + Hashtag siap posting sebulan penuh.</p>
             <button type="button" class="btn tier-btn-inv" onclick="openProductCheckout('SVC_AI_CALENDAR')">Buka Full 30 Hari — Rp 39.000</button>
           </div>`
        : `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
             <button type="button" class="btn btn-emerald" onclick="KazeProServices.exportCalendarCsv()">Download Excel / CSV (30 Hari)</button>
             <button type="button" class="btn btn-primary" onclick="KazeProServices.exportCalendarTxt()">Download TXT Siap Copy-Paste</button>
             <button type="button" class="btn btn-ghost" onclick="KazeProServices.copyAllCalendar(this)">Salin Semua 30 Hari</button>
           </div>`);
  }

  function setAiFilter(f) { AI_CAL_FILTER = f; renderAiCalendarList(); }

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
          kota: document.getElementById('aiCity')?.value || '',
          ctaLink: document.getElementById('aiCta')?.value || '',
          tokens,
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) { box.innerHTML = '<div style="color:#dc2626;">Gagal generate kalender. Coba lagi.</div>'; return; }
      LAST_CALENDAR = d;
      AI_CAL_FILTER = 'ALL';
      renderAiCalendarList();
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

  function copyAllCalendar(btn) {
    if (!LAST_CALENDAR || !LAST_CALENDAR.days || LAST_CALENDAR.preview_only) return;
    const txt = LAST_CALENDAR.days.map((d) => `HARI ${d.day} (${d.pillar} · ${d.best_time})\nHOOK: ${d.hook}\n${d.caption}`).join('\n\n---\n\n');
    navigator.clipboard.writeText(txt).catch(() => {});
    if (btn) { const o = btn.textContent; btn.textContent = '30 Hari Tersalin ✓'; setTimeout(() => (btn.textContent = o), 1800); }
  }

  // ==================== PRO #4: BINGKAI & WATERMARK MASSAL (50 FOTO + LOGO + 1:1/4:5) ====================
  let BULK_IMAGES = [];
  let BULK_LOGO_IMG = null;
  let BULK_PREVIEW_IDX = 0;

  const FRAME_THEMES = {
    mall: { top: '#0e0e10', bot: '#18181b', acc: '#d4b886', topTxt: '#faf9f6', tagBg: '#d4b886', tagTxt: '#0e0e10' },
    clean: { top: '#faf9f6', bot: '#0e0e10', acc: '#9a7640', topTxt: '#0e0e10', tagBg: '#0e0e10', tagTxt: '#d4b886' },
    shopee: { top: '#EE4D2D', bot: '#0f172a', acc: '#FACC15', topTxt: '#ffffff', tagBg: '#0e0e10', tagTxt: '#FACC15' },
    tiktok: { top: '#09090b', bot: '#111827', acc: '#FE2C55', topTxt: '#ffffff', tagBg: '#FE2C55', tagTxt: '#ffffff' },
    ramadhan: { top: '#0e281d', bot: '#0a1c14', acc: '#d4a843', topTxt: '#faf7f0', tagBg: '#d4a843', tagTxt: '#0e281d' },
  };

  function drawMarketplaceFrame(canvas, imgObj, cfg, unlocked) {
    const W = 1080;
    const H = cfg.ratio === '4:5' ? 1350 : 1080;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const th = FRAME_THEMES[cfg.theme || 'mall'] || FRAME_THEMES.mall;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const pad = 34, topH = 108, botH = 128;
    const boxX = pad, boxY = topH + 10, boxW = W - pad * 2, boxH = H - topH - botH - 20;

    if (imgObj) {
      ctx.save();
      ctx.beginPath(); ctx.rect(boxX, boxY, boxW, boxH); ctx.clip();
      const sc = cfg.fit === 'cover'
        ? Math.max(boxW / imgObj.width, boxH / imgObj.height)
        : Math.min(boxW / imgObj.width, boxH / imgObj.height);
      const dw = imgObj.width * sc, dh = imgObj.height * sc;
      ctx.drawImage(imgObj, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Pilih 1–50 Foto Produk di Kiri untuk Preview', W / 2, boxY + boxH / 2);
    }

    // Outer Marketplace Border + Top Ribbon
    ctx.lineWidth = 20; ctx.strokeStyle = th.top; ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = th.top; ctx.fillRect(0, 0, W, topH);
    ctx.font = '900 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = th.topTxt;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((cfg.topText || 'OFFICIAL STORE · GRATIS ONGKIR XTRA').toUpperCase(), W / 2, topH / 2, W - 72);

    // Optional Store Logo Top-Left
    if (BULK_LOGO_IMG) {
      const lh = 76;
      const lw = Math.min(180, Math.round(lh * (BULK_LOGO_IMG.width / Math.max(1, BULK_LOGO_IMG.height))));
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(42, topH + 24, lw + 18, lh + 16);
      ctx.drawImage(BULK_LOGO_IMG, 51, topH + 32, lw, lh);
    }

    // Architectural Foil Tag Top-Right
    if (cfg.badge) {
      const tagW = 196, tagH = 84, tx = W - tagW - 42, ty = topH + 26;
      ctx.fillStyle = th.tagBg; ctx.fillRect(tx, ty, tagW, tagH);
      ctx.lineWidth = 2; ctx.strokeStyle = th.acc; ctx.strokeRect(tx, ty, tagW, tagH);
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillStyle = th.tagTxt;
      ctx.fillText(cfg.badge.toUpperCase().slice(0, 14), tx + tagW / 2, ty + tagH / 2, tagW - 22);
    }

    // Bottom Promo & Store Watermark Dock
    ctx.fillStyle = th.bot; ctx.fillRect(0, H - botH, W, botH);
    ctx.font = '700 29px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cfg.botText || 'READY STOCK · BISA COD · 100% ORIGINAL', W / 2, H - 80, W - 72);
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillStyle = th.acc;
    ctx.fillText(cfg.shopName || '@tokokamu.id', W / 2, H - 34, W - 72);

    if (window.KazeStudio && window.KazeStudio.applyCanvasExportLock) {
      window.KazeStudio.applyCanvasExportLock(canvas, !unlocked);
    }
    // Center Store Watermark (when unlocked) OR Full Cryptographic Anti-Rip Mesh (when locked)
    if (!unlocked) {
      if (window.KazeStudio && window.KazeStudio.drawAntiRipMesh) {
        window.KazeStudio.drawAntiRipMesh(ctx, W, H, true);
      } else {
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(-0.34);
        ctx.font = '700 34px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(185,28,28,0.22)';
        ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, 0);
        ctx.restore();
      }
    } else if (cfg.wmCenter) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.34);
      ctx.font = '700 34px "JetBrains Mono", monospace';
      const op = Math.max(0.06, Math.min(0.45, (cfg.wmOpacity || 14) / 100));
      ctx.fillStyle = `rgba(14,14,16,${op})`;
      ctx.fillText(cfg.shopName || '@tokokamu.id', 0, 0);
      ctx.restore();
    }
  }

  function handleBulkFiles(input) {
    const flist = Array.from(input.files || []).slice(0, 50);
    BULK_IMAGES = [];
    BULK_PREVIEW_IDX = 0;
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

  function handleBulkLogo(input) {
    loadImgFile(input, (im) => { BULK_LOGO_IMG = im; previewBulkFrame(); });
  }

  function stepBulkPreview(delta) {
    if (!BULK_IMAGES.length) return;
    BULK_PREVIEW_IDX = (BULK_PREVIEW_IDX + delta + BULK_IMAGES.length) % BULK_IMAGES.length;
    previewBulkFrame();
  }

  function getBulkCfg() {
    return {
      theme: document.getElementById('bfTheme')?.value || 'mall',
      ratio: document.getElementById('bfRatio')?.value || '1:1',
      fit: document.getElementById('bfFit')?.value || 'contain',
      topText: document.getElementById('bfTop')?.value || 'OFFICIAL STORE · GRATIS ONGKIR XTRA',
      badge: document.getElementById('bfBadge')?.value || '50% OFF',
      botText: document.getElementById('bfBot')?.value || 'READY STOCK · BISA COD · 100% ORIGINAL',
      shopName: document.getElementById('bfShop')?.value || '@tokokamu.id',
      wmCenter: document.getElementById('bfWmCenter')?.checked !== false,
      wmOpacity: parseInt(document.getElementById('bfWmOp')?.value || '14', 10) || 14,
    };
  }

  function previewBulkFrame() {
    const c = document.getElementById('bfPreviewCanvas');
    if (!c) return;
    const unlocked = window.isServiceUnlocked && window.isServiceUnlocked('SVC_BULK_FRAME');
    const cur = BULK_IMAGES[BULK_PREVIEW_IDX] || null;
    drawMarketplaceFrame(c, cur ? cur.img : null, getBulkCfg(), unlocked);
    const lbl = document.getElementById('bfCountLbl');
    if (lbl) lbl.textContent = BULK_IMAGES.length ? `${BULK_IMAGES.length} Foto Produk Siap Bingkai Massal (.ZIP) — Preview #${BULK_PREVIEW_IDX + 1}` : 'Belum ada foto dipilih (bisa upload hingga 50 foto sekaligus)';
    const nav = document.getElementById('bfNavLbl');
    if (nav) nav.textContent = BULK_IMAGES.length ? `${BULK_PREVIEW_IDX + 1} / ${BULK_IMAGES.length}` : '0 / 0';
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

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => { _initCertSignPad(); });
  }

  return Object.freeze({
    previewCert,
    generateAllCertsZip,
    handleCertTemplateUpload,
    clearCertTemplate,
    handleCertLogoUpload,
    handleCertSignUpload,
    setCertSignInk,
    setCertSignWidth,
    undoCertSignPad,
    clearCertSignPad,
    applyCertSignPad,
    autoGenerateCertSignature,
    handleCertCsvUpload,
    updateCertLayerPos,
    switchCertLayer,
    stepCertPreview,
    handleInvPhotoUpload,
    clearInvPhoto,
    previewWebInvite,
    renderInviteGuestLinks,
    actionWebInvite,
    generateAiCalendar,
    setAiFilter,
    exportCalendarCsv,
    exportCalendarTxt,
    copyAllCalendar,
    handleBulkFiles,
    handleBulkLogo,
    stepBulkPreview,
    previewBulkFrame,
    processBulkFramesZip,
  });
})();
