// KazePlay Pro Services v2 (Maximized Edition) — Pro #5..#9:
//   5. Kit Cetak Kasir UMKM (4 Tab Live Preview + 4 Tema Brand + QR WA + Standee/Thanks/Stiker/Nota ZIP)
//   6. QR Menu Interaktif (/m) (Live Dual Preview: Interactive Mobile Iframe + A5 QR Poster + Kategori + 3 Tema)
//   7. ID Card Panitia & Tiket QR Unik (Live Card Preview + Switcher + 4 Tema + Logo + CSV Import + 8/A4 PDF)
//   8. CV ATS True-Text PDF + Cover Letter (Live 2-Page Preview + Real-Time ATS Score 0-100% + LinkedIn + Sertifikasi)
//   9. Carousel Editorial 7 Slide (Live 1-7 Slide Navigator + 4 Palet + 1:1/4:5 Ratio + Avatar/Logo + Custom CTA + PPTX/PNG ZIP)
(function () {
  const $ = (id) => document.getElementById(id);
  const val = (id, d) => (($(id) && $(id).value) || d || '').trim();
  const enc = new TextEncoder();

  // ================= QR ENCODER (Nayuki-style, ECC level M) =================
  const QR = (function () {
    const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
    const BLK = [1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
    const rawModules = (v) => {
      let r = (16 * v + 128) * v + 64;
      if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
      return r;
    };
    const dataCw = (v) => Math.floor(rawModules(v) / 8) - ECC[v - 1] * BLK[v - 1];
    const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 255; };
    function rsDiv(deg) {
      const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
      for (let i = 0; i < deg; i++) { for (let j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); }
      return r;
    }
    function rsRem(data, div) {
      const r = new Array(div.length).fill(0);
      for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }
      return r;
    }
    function make(text) {
      const bytes = Array.from(enc.encode(String(text)));
      let ver = 0;
      for (let v = 1; v <= 20; v++) { const cc = v <= 9 ? 8 : 16; if (4 + cc + bytes.length * 8 <= dataCw(v) * 8) { ver = v; break; } }
      if (!ver) throw new Error('QR data terlalu panjang');
      const bits = [];
      const put = (val2, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val2 >>> i) & 1); };
      put(4, 4); put(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach((b) => put(b, 8));
      const cap = dataCw(ver) * 8;
      put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
      for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) put(p, 8);
      const data = []; for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
      const nb = BLK[ver - 1], eb = ECC[ver - 1], raw = Math.floor(rawModules(ver) / 8);
      const nShort = nb - (raw % nb), shortLen = Math.floor(raw / nb), div = rsDiv(eb);
      const blocks = []; let k = 0;
      for (let i = 0; i < nb; i++) {
        const dat = data.slice(k, k + shortLen - eb + (i < nShort ? 0 : 1)); k += dat.length;
        const ecc = rsRem(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(ecc));
      }
      const all = [];
      for (let i = 0; i < blocks[0].length; i++) blocks.forEach((bl, j) => { if (i !== shortLen - eb || j >= nShort) all.push(bl[i]); });
      const size = ver * 4 + 17;
      const m = Array.from({ length: size }, () => new Array(size).fill(false));
      const fn = Array.from({ length: size }, () => new Array(size).fill(false));
      const setF = (x, y, d) => { m[y][x] = d; fn[y][x] = true; };
      for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
      const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, Math.max(Math.abs(dx), Math.abs(dy)) !== 2 && Math.max(Math.abs(dx), Math.abs(dy)) !== 4); } };
      finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
      let pos = [];
      if (ver > 1) { const n = Math.floor(ver / 7) + 2; const step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2; pos = [6]; for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p); }
      pos.forEach((cx, i) => pos.forEach((cy, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }));
      const drawFormat = (mask) => {
        const d = (0 << 3) | mask; let rem = d;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const f = ((d << 10) | rem) ^ 0x5412; const g = (i) => ((f >>> i) & 1) === 1;
        for (let i = 0; i <= 5; i++) setF(8, i, g(i)); setF(8, 7, g(6)); setF(8, 8, g(7)); setF(7, 8, g(8));
        for (let i = 9; i < 15; i++) setF(14 - i, 8, g(i));
        for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, g(i));
        for (let i = 8; i < 15; i++) setF(8, size - 15 + i, g(i));
        setF(8, size - 8, true);
      };
      drawFormat(0);
      if (ver >= 7) {
        let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        const vb = (ver << 12) | rem;
        for (let i = 0; i < 18; i++) { const bit = ((vb >>> i) & 1) === 1; const a = size - 11 + (i % 3), b = Math.floor(i / 3); setF(a, b, bit); setF(b, a, bit); }
      }
      let i = 0;
      for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
          const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
          if (!fn[y][x] && i < all.length * 8) { m[y][x] = ((all[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
        }
      }
      const maskFn = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
        (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
        (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
      const applyMask = (mk) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && maskFn[mk](x, y)) m[y][x] = !m[y][x]; };
      const penalty = () => {
        let p = 0;
        for (let a = 0; a < size; a++) for (const row of [true, false]) {
          let run = 1;
          for (let b = 1; b < size; b++) {
            const cur = row ? m[a][b] : m[b][a], prev = row ? m[a][b - 1] : m[b - 1][a];
            if (cur === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
          }
        }
        for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
        return p;
      };
      let best = 0, bestP = Infinity;
      for (let mk = 0; mk < 8; mk++) { applyMask(mk); drawFormat(mk); const p = penalty(); if (p < bestP) { bestP = p; best = mk; } applyMask(mk); }
      applyMask(best); drawFormat(best);
      return { size, modules: m };
    }
    return { make };
  })();

  function drawQr(ctx, text, x, y, box, fg) {
    const q = QR.make(text), quiet = 2, n = q.size + quiet * 2, cell = box / n;
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, box, box);
    ctx.fillStyle = fg || '#0e0e10';
    for (let r = 0; r < q.size; r++) for (let c = 0; c < q.size; c++) if (q.modules[r][c]) ctx.fillRect(x + (c + quiet) * cell, y + (r + quiet) * cell, Math.ceil(cell), Math.ceil(cell));
  }

  // ================= ZIP + PDF helpers =================
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const lp = [], cp = []; let off = 0;
    for (const f of files) {
      const nb = enc.encode(f.name), d = f.bytes, crc = crc32(d);
      const lh = new Uint8Array(30 + nb.length), lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint32(14, crc, true); lv.setUint32(18, d.length, true); lv.setUint32(22, d.length, true); lv.setUint16(26, nb.length, true); lh.set(nb, 30);
      lp.push(lh, d);
      const ch = new Uint8Array(46 + nb.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint32(16, crc, true); cv.setUint32(20, d.length, true); cv.setUint32(24, d.length, true); cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true); ch.set(nb, 46);
      cp.push(ch); off += lh.length + d.length;
    }
    const cd = cp.reduce((a, b) => a + b.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cd, true); ev.setUint32(16, off, true);
    return new Blob([...lp, ...cp, e], { type: 'application/zip' });
  }
  const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const canvasJpeg = async (c) => new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.93))).arrayBuffer());
  const canvasPng = async (c) => new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/png'))).arrayBuffer());

  function buildPdf(pages, meta) {
    const chunks = []; const offs = []; let pos = 0;
    const S = (s) => { const u = enc.encode(s); chunks.push(u); pos += u.length; };
    const B = (u) => { chunks.push(u); pos += u.length; };
    const obj = (n) => { offs[n] = pos; S(`${n} 0 obj\n`); };
    const nPages = pages.length;
    S('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
    obj(1); S('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    const kids = pages.map((_, i) => `${10 + i * 3} 0 R`).join(' ');
    obj(2); S(`<< /Type /Pages /Kids [${kids}] /Count ${nPages} >>\nendobj\n`);
    obj(3); S('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n');
    obj(4); S('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n');
    obj(5); S('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>\nendobj\n');
    obj(6); S(`<< /Producer (KazePlay Studio) /Title (${esc(meta && meta.title || 'KazePlay')}) /Subject (${esc(meta && meta.subject || '')}) >>\nendobj\n`);
    pages.forEach((p, i) => {
      const pg = 10 + i * 3, im = pg + 1, ct = pg + 2;
      const content = p.jpeg ? `q\n${p.w} 0 0 ${p.h} 0 0 cm\n/Im0 Do\nQ\n` : p.ops;
      obj(pg); S(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.w} ${p.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >>${p.jpeg ? ` /XObject << /Im0 ${im} 0 R >>` : ''} >> /Contents ${ct} 0 R >>\nendobj\n`);
      obj(im);
      if (p.jpeg) { S(`<< /Type /XObject /Subtype /Image /Width ${p.iw} /Height ${p.ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`); B(p.jpeg); S('\nendstream\nendobj\n'); } else S('null\nendobj\n');
      obj(ct); S(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);
    });
    const total = 10 + nPages * 3, xr = pos;
    S(`xref\n0 ${total}\n0000000000 65535 f \n`);
    for (let n = 1; n < total; n++) S(offs[n] !== undefined ? `${String(offs[n]).padStart(10, '0')} 00000 n \n` : '0000000000 65535 f \n');
    S(`trailer\n<< /Size ${total} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xr}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }
  function esc(s) { return String(s).replace(/[\\()]/g, (c) => '\\' + c); }
  function winAnsi(s) {
    const map = { '—': '-', '–': '-', '•': '\u0095', '“': '"', '”': '"', '‘': "'", '’': "'", '…': '...', '→': '->' };
    return String(s).split('').map((ch) => { if (map[ch]) return map[ch]; const c = ch.charCodeAt(0); return c < 256 ? ch : (ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').charCodeAt(0) < 128 ? ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '?'); }).join('');
  }

  // ================= licensing =================
  async function auth(sku) {
    const tokens = window.getLicenseTokens ? window.getLicenseTokens() : [];
    try {
      const r = await fetch('/api/license', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'authorize-export', sku, tokens }) });
      const d = await r.json();
      return { ok: Boolean(r.ok && d.authorized), wl: Boolean(d.whitelabel), seal: d.export_seal || 'KP-VERIFIED' };
    } catch (_) { return { ok: false, wl: false }; }
  }
  const unlocked = (sku) => Boolean(typeof window !== 'undefined' && window.isServiceUnlocked && window.isServiceUnlocked(sku));
  function protectCanvas(canvas, ctx, sku, isLight) {
    const isUnl = unlocked(sku);
    if (typeof window !== 'undefined' && window.KazeStudio) {
      if (window.KazeStudio.applyCanvasExportLock) window.KazeStudio.applyCanvasExportLock(canvas, !isUnl);
      if (!isUnl && window.KazeStudio.drawAntiRipMesh) {
        window.KazeStudio.drawAntiRipMesh(ctx, canvas.width, canvas.height, Boolean(isLight));
        return;
      }
    }
    if (!isUnl) {
      const W = canvas.width, H = canvas.height;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.46);
      ctx.font = `700 ${Math.max(14, Math.round(W * 0.036))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = isLight ? 'rgba(14,14,16,0.24)' : 'rgba(212,184,134,0.28)';
      ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, -H * 0.18);
      ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, 0);
      ctx.fillText('KAZEPLAY · PROTECTED PREVIEW', 0, H * 0.18);
      ctx.restore();
    }
  }
  async function gate(sku) {
    if (!unlocked(sku)) { window.openProductCheckout(sku); return null; }
    const a = await auth(sku);
    if (!a.ok) { window.openProductCheckout(sku); return null; }
    return a;
  }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const loadFile = (input) => new Promise((res) => {
    const f = input && input.files && input.files[0]; if (!f) return res(null);
    const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = r.result; }; r.readAsDataURL(f);
  });
  function wrap(ctx, text, maxW) {
    const out = []; String(text).split('\n').forEach((para) => { let line = ''; para.split(/\s+/).filter(Boolean).forEach((w) => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); out.push(line); });
    return out;
  }
  const hashHex = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).toUpperCase().padStart(8, '0'); };

  // ================= PRO #5 UMKM PRINT KIT (4 LIVE PREVIEWS + 4 THEMES + QR WA) =================
  const UMKM_THEMES = {
    obsidian: { bg: '#F6F3EC', hdr: '#0E0E10', acc: '#D4B886', ink: '#0E0E10', mut: '#57534E', dark: '#0E0E10' },
    emerald: { bg: '#F2F6F2', hdr: '#0E281D', acc: '#D4A843', ink: '#0E281D', mut: '#486054', dark: '#0E281D' },
    terracotta: { bg: '#FAF4EE', hdr: '#5A2A1B', acc: '#D99B52', ink: '#2B1812', mut: '#6E554B', dark: '#3B1C12' },
    ivory: { bg: '#FFFFFF', hdr: '#1C1917', acc: '#9A7640', ink: '#1C1917', mut: '#6B665F', dark: '#1C1917' },
  };
  let UMKM_TAB = 'standee';

  function _umkmCfg() {
    const thKey = val('umkmTheme', 'obsidian');
    return {
      store: val('umkmStore', 'Kedai Senja'),
      wa: val('umkmWa', '0812-3456-7890'),
      ig: val('umkmIg', '@kedaisenja.id'),
      addr: val('umkmAddr', 'Jl. Sudirman No. 88'),
      th: UMKM_THEMES[thKey] || UMKM_THEMES.obsidian,
    };
  }
  function drawStandee(ctx, W, H, cfg, qrisImg, logo) {
    const th = cfg.th;
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = th.hdr; ctx.fillRect(0, 0, W, H * 0.17);
    ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${W * 0.072}px "Instrument Serif", Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(cfg.store, W / 2, H * 0.085);
    ctx.fillStyle = th.acc; ctx.font = `700 ${W * 0.024}px "JetBrains Mono", monospace`;
    ctx.fillText((cfg.ig || '').toUpperCase(), W / 2, H * 0.14);
    ctx.fillStyle = th.ink; ctx.font = `700 ${W * 0.03}px "JetBrains Mono", monospace`;
    ctx.fillText('SCAN UNTUK BAYAR · QRIS', W / 2, H * 0.22);
    const box = W * 0.68, bx = (W - box) / 2, by = H * 0.26;
    ctx.fillStyle = '#fff'; ctx.fillRect(bx - 18, by - 18, box + 36, box + 36); ctx.strokeStyle = th.hdr; ctx.lineWidth = 3; ctx.strokeRect(bx - 18, by - 18, box + 36, box + 36);
    if (qrisImg) { const s = Math.min(box / qrisImg.width, box / qrisImg.height); ctx.drawImage(qrisImg, bx + (box - qrisImg.width * s) / 2, by + (box - qrisImg.height * s) / 2, qrisImg.width * s, qrisImg.height * s); }
    else { ctx.fillStyle = '#9a9690'; ctx.font = `600 ${W * 0.034}px sans-serif`; ctx.fillText('Upload gambar QRIS toko', W / 2, by + box / 2); }
    if (logo) { const lh = H * 0.06; const lw = lh * (logo.width / Math.max(1, logo.height)); ctx.drawImage(logo, W / 2 - lw / 2, H * 0.875, lw, lh); }
    ctx.fillStyle = th.mut; ctx.font = `500 ${W * 0.028}px "Plus Jakarta Sans", sans-serif`; ctx.fillText('GoPay · DANA · OVO · ShopeePay · Semua Bank', W / 2, H * 0.835);
    ctx.fillStyle = th.acc; ctx.font = `700 ${W * 0.024}px "JetBrains Mono", monospace`; ctx.fillText([cfg.wa ? 'WA ' + cfg.wa : '', cfg.addr].filter(Boolean).join(' · '), W / 2, H * 0.955);
  }
  function drawThanks(ctx, W, H, cfg) {
    const th = cfg.th;
    ctx.fillStyle = th.dark; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = th.acc; ctx.lineWidth = 3; ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.textAlign = 'left'; ctx.fillStyle = th.acc; ctx.font = `700 ${W * 0.024}px "JetBrains Mono", monospace`;
    ctx.fillText('TERIMA KASIH SUDAH BERBELANJA', 68, H * 0.20);
    ctx.fillStyle = '#FAF7EE'; ctx.font = `italic 400 ${W * 0.092}px "Instrument Serif", Georgia, serif`;
    ctx.fillText(cfg.store, 68, H * 0.42);
    ctx.fillStyle = '#D5D2CA'; ctx.font = `400 ${W * 0.03}px "Plus Jakarta Sans", sans-serif`;
    wrap(ctx, 'Pesananmu dikemas dengan sepenuh hati. Jangan lupa tag kami & beri ulasan bintang 5 ya!', W * 0.56).forEach((ln, i) => ctx.fillText(ln, 68, H * 0.58 + i * (W * 0.042)));
    ctx.fillStyle = th.acc; ctx.font = `700 ${W * 0.024}px "JetBrains Mono", monospace`;
    ctx.fillText([cfg.ig, cfg.wa ? 'WA ' + cfg.wa : ''].filter(Boolean).join('  ·  '), 68, H * 0.84);
    const waDigits = String(cfg.wa || '').replace(/\D/g, '');
    if (waDigits) {
      const qsz = Math.round(H * 0.38);
      try { drawQr(ctx, `https://wa.me/${waDigits.startsWith('0') ? '62' + waDigits.slice(1) : waDigits}`, W - qsz - 68, H / 2 - qsz / 2 - 14, qsz, '#0e0e10'); } catch (_) {}
      ctx.textAlign = 'center'; ctx.fillStyle = th.acc; ctx.font = `700 ${W * 0.018}px "JetBrains Mono", monospace`;
      ctx.fillText('SCAN REPEAT ORDER', W - qsz / 2 - 68, H / 2 + qsz / 2 + 24);
    }
  }
  function drawSticker(ctx, W, H, cfg) {
    const th = cfg.th;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.46, 0, Math.PI * 2); ctx.fillStyle = th.hdr; ctx.fill();
    ctx.strokeStyle = th.acc; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.41, 0, Math.PI * 2); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#FAF7EE'; ctx.font = `italic 400 ${W * 0.1}px "Instrument Serif", Georgia, serif`; ctx.fillText(cfg.store, W / 2, H * 0.51);
    ctx.fillStyle = th.acc; ctx.font = `700 ${W * 0.036}px "JetBrains Mono", monospace`; ctx.fillText('HANDLE WITH CARE · SEAL', W / 2, H * 0.31);
    ctx.fillText(cfg.ig || cfg.wa || 'EST. 2027', W / 2, H * 0.69);
  }
  function drawInvoice(ctx, W, H, cfg) {
    const th = cfg.th;
    ctx.fillStyle = '#FBF9F3'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = th.hdr; ctx.fillRect(0, 0, W, 24);
    ctx.fillStyle = th.ink; ctx.textAlign = 'left';
    ctx.font = `400 ${W * 0.072}px "Instrument Serif", Georgia, serif`; ctx.fillText(cfg.store, 60, 118);
    ctx.font = `700 ${W * 0.025}px "JetBrains Mono", monospace`; ctx.fillStyle = th.mut;
    ctx.fillText('NOTA RESMI / INVOICE · ' + new Date().toLocaleDateString('id-ID'), 60, 164);
    ctx.fillStyle = th.acc; ctx.fillRect(60, 194, W - 120, 3);
    const lines = ['Kepada : ______________________', 'Pesanan: ______________________', 'Jumlah : ______________________', 'Total  : Rp ___________________', 'Catatan: ______________________'];
    ctx.fillStyle = th.ink; ctx.font = `500 ${W * 0.032}px "JetBrains Mono", monospace`; lines.forEach((l, i) => ctx.fillText(l, 60, 272 + i * 74));
    ctx.save(); ctx.translate(W - 220, H - 230); ctx.rotate(-0.14); ctx.strokeStyle = '#B91C1C'; ctx.lineWidth = 5; ctx.strokeRect(-110, -40, 220, 80); ctx.fillStyle = '#B91C1C'; ctx.textAlign = 'center'; ctx.font = `800 ${W * 0.06}px sans-serif`; ctx.fillText('LUNAS', 0, 20); ctx.restore();
    ctx.fillStyle = th.mut; ctx.textAlign = 'left'; ctx.font = `500 ${W * 0.025}px sans-serif`; ctx.fillText([cfg.addr, cfg.wa ? 'WA ' + cfg.wa : '', cfg.ig].filter(Boolean).join(' · '), 60, H - 56);
  }
  function umkmSetTab(tab, btn) {
    UMKM_TAB = tab || 'standee';
    document.querySelectorAll('#umkmPrevTabs .r-pill').forEach((b) => b.classList.toggle('active', b === btn));
    umkmPreview();
  }
  async function umkmPreview() {
    const c = $('umkmPreview'); if (!c) return;
    const cfg = _umkmCfg();
    const cx = c.getContext('2d');
    if (UMKM_TAB === 'thanks') { c.width = 750; c.height = 500; drawThanks(cx, 750, 500, cfg); protectCanvas(c, cx, 'SVC_UMKM_PRINT_KIT', false); }
    else if (UMKM_TAB === 'sticker') { c.width = 600; c.height = 600; drawSticker(cx, 600, 600, cfg); protectCanvas(c, cx, 'SVC_UMKM_PRINT_KIT', false); }
    else if (UMKM_TAB === 'invoice') { c.width = 620; c.height = 880; drawInvoice(cx, 620, 880, cfg); protectCanvas(c, cx, 'SVC_UMKM_PRINT_KIT', true); }
    else { c.width = 620; c.height = 880; drawStandee(cx, 620, 880, cfg, window.__umkmQris || null, window.__umkmLogo || null); protectCanvas(c, cx, 'SVC_UMKM_PRINT_KIT', true); }
  }
  async function umkmQrisPicked(input) { window.__umkmQris = await loadFile(input); umkmPreview(); }
  async function umkmLogoPicked(input) { window.__umkmLogo = await loadFile(input); umkmPreview(); }
  async function umkmGenerate() {
    const a = await gate('SVC_UMKM_PRINT_KIT'); if (!a) return;
    const cfg = _umkmCfg();
    const files = [];
    const jobs = [
      ['01_Standee_QRIS_A5', 1240, 1748, (c, w, h) => drawStandee(c, w, h, cfg, window.__umkmQris, window.__umkmLogo)],
      ['02_Kartu_Terima_Kasih', 1500, 1000, (c, w, h) => drawThanks(c, w, h, cfg)],
      ['03_Stiker_Kemasan', 1200, 1200, (c, w, h) => drawSticker(c, w, h, cfg)],
      ['04_Nota_Invoice_Lunas', 1240, 1748, (c, w, h) => drawInvoice(c, w, h, cfg)],
    ];
    for (const [name, w, h, fn] of jobs) {
      const [cv, cx] = mk(w, h); fn(cx, w, h);
      const jpg = await canvasJpeg(cv); const ptW = w >= h ? 842 : 419.5; const ptH = Math.round(ptW * h / w * 100) / 100;
      files.push({ name: name + '.pdf', bytes: new Uint8Array(await buildPdf([{ w: ptW, h: ptH, jpeg: jpg, iw: w, ih: h }], { title: name, subject: a.seal }).arrayBuffer()) });
      files.push({ name: name + '.png', bytes: await canvasPng(cv) });
    }
    dl(zip(files), 'KazePlay_UMKM_Print_Kit.zip');
  }

  // ================= PRO #6 QR MENU INTERAKTIF (/m) + DUAL LIVE PREVIEW =================
  let QM_PREV_MODE = 'mobile';
  function parseMenu(raw) {
    return String(raw || '').split(/\n/).map((l) => l.trim()).filter(Boolean).slice(0, 60).map((l) => {
      const p = l.split('|');
      return { n: (p[0] || '').trim().slice(0, 60), p: parseInt(String(p[1] || '0').replace(/\D/g, ''), 10) || 0, c: (p[2] || '').trim().slice(0, 30) };
    });
  }
  function menuPayload(wl) {
    return {
      s: val('qmStore', 'Kedai Senja'),
      wa: val('qmWa', '6281234567890').replace(/\D/g, ''),
      t: val('qmTable', ''),
      th: val('qmTheme', 'ivory'),
      note: val('qmNote', 'Buka 08.00 – 22.00 WIB · Pesan langsung dari meja'),
      m: parseMenu($('qmItems') && $('qmItems').value),
      w: wl ? 1 : 0,
    };
  }
  const b64u = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  function _drawQrPoster(cx, url, payload, whitelabel) {
    const dark = payload.th === 'obsidian';
    const match = payload.th === 'matcha';
    cx.fillStyle = dark ? '#0E0E10' : (match ? '#F2F6F2' : '#F6F3EC');
    cx.fillRect(0, 0, 1240, 1748);
    cx.strokeStyle = dark ? '#D4B886' : (match ? '#2B6B4B' : '#9A7640');
    cx.lineWidth = 4; cx.strokeRect(48, 48, 1144, 1652);
    cx.textAlign = 'center';
    cx.fillStyle = dark ? '#FAF9F6' : '#0E0E10';
    cx.font = '400 106px "Instrument Serif", Georgia, serif'; cx.fillText(payload.s.slice(0, 24), 620, 210);
    cx.font = '700 32px "JetBrains Mono", monospace';
    cx.fillStyle = dark ? '#D4B886' : (match ? '#2B6B4B' : '#9A7640');
    cx.fillText('SCAN · PILIH MENU · PESAN VIA WA', 620, 290);
    try { drawQr(cx, url, 190, 360, 860, '#0E0E10'); } catch (_) { cx.fillStyle = '#B91C1C'; cx.font = '700 32px sans-serif'; cx.fillText('Menu terlalu panjang untuk 1 QR (kurangi item)', 620, 780); }
    if (payload.t) { cx.fillStyle = dark ? '#FAF9F6' : '#0E0E10'; cx.font = '400 84px "Instrument Serif", serif'; cx.fillText('Meja ' + payload.t, 620, 1370); }
    if (payload.note) { cx.fillStyle = dark ? '#A8A59E' : '#57534E'; cx.font = '500 28px "Plus Jakarta Sans", sans-serif'; cx.fillText(payload.note.slice(0, 52), 620, 1468); }
    if (!whitelabel) { cx.fillStyle = '#8a8680'; cx.font = '600 26px "JetBrains Mono", monospace'; cx.fillText('MENU DIGITAL BY KAZEPLAY', 620, 1620); }
  }

  function qmSetPrevMode(mode, btn) {
    QM_PREV_MODE = mode || 'mobile';
    document.querySelectorAll('#qmPrevTabs .r-pill').forEach((b) => b.classList.toggle('active', b === btn));
    qmPreview();
  }

  function qmPreview() {
    const frame = $('qmLiveFrame');
    const cv = $('qmPosterPreview');
    const payload = menuPayload(false);
    const d = b64u(payload);
    const prevUrl = `${location.origin}/m?d=${d}&p=1`;
    if (frame) {
      frame.style.display = QM_PREV_MODE === 'mobile' ? 'inline-block' : 'none';
      if (QM_PREV_MODE === 'mobile') frame.src = prevUrl;
    }
    if (cv) {
      cv.style.display = QM_PREV_MODE === 'poster' ? 'inline-block' : 'none';
      if (QM_PREV_MODE === 'poster') {
        const isUnl = unlocked('SVC_QR_MENU');
        const [off, ox] = mk(1240, 1748);
        _drawQrPoster(ox, isUnl ? prevUrl.slice(0, 320) : 'KAZEPLAY-PREVIEW-LOCKED', payload, false);
        cv.width = 440; cv.height = 620;
        const pctx = cv.getContext('2d');
        pctx.drawImage(off, 0, 0, 440, 620);
        protectCanvas(cv, pctx, 'SVC_QR_MENU', payload.th !== 'obsidian');
      }
    }
  }

  async function qmGenerate() {
    const a = await gate('SVC_QR_MENU'); if (!a) return;
    const payload = menuPayload(a.wl);
    const d = b64u(payload);
    const r = await fetch('/api/license', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'sign-menu', d, tokens: window.getLicenseTokens() }) });
    const res = await r.json().catch(() => ({}));
    if (!r.ok || !res.sig) { $('qmOut').textContent = res.error || 'Gagal menandatangani.'; return; }
    const url = `${location.origin}/m?d=${d}&sig=${encodeURIComponent(res.sig)}`;
    $('qmOut').innerHTML = `<strong>Link Live Terverifikasi:</strong> <a href="${url}" target="_blank" rel="noopener" style="color:var(--bronze);">${url}</a> <button type="button" class="btn btn-ghost" style="padding:4px 9px;font-size:10.5px;margin-left:6px;" onclick="navigator.clipboard.writeText(${JSON.stringify(url)});this.textContent='Tersalin ✓'">Salin Link</button>`;
    const [cv, cx] = mk(1240, 1748);
    _drawQrPoster(cx, url, payload, Boolean(res.whitelabel));
    const jpg = await canvasJpeg(cv);
    dl(buildPdf([{ w: 419.5, h: 595.3, jpeg: jpg, iw: 1240, ih: 1748 }], { title: 'Poster QR Menu', subject: a.seal }), 'KazePlay_Poster_QR_Menu.pdf');
    window.open(url, '_blank', 'noopener');
  }

  // ================= PRO #7 EVENT PASS / ID CARD & TIKET QR (LIVE PREVIEW + 4 THEMES + LOGO + CSV) =================
  const EP_THEMES = {
    navy: { bg: '#0E1C44', bar: '#C99E48', ink: '#FAF8F2', sub: '#9BB0E3', acc: '#C99E48' },
    obsidian: { bg: '#0E0E10', bar: '#E11D48', ink: '#FAF9F6', sub: '#A1A1AA', acc: '#FACC15' },
    emerald: { bg: '#0C291E', bar: '#D4B886', ink: '#FAF7F0', sub: '#9DC4B1', acc: '#D4B886' },
    swiss: { bg: '#FAF9F6', bar: '#0E0E10', ink: '#0E0E10', sub: '#6E6C68', acc: '#B91C1C' },
  };
  let EP_PREV_IDX = 0;

  function _epPeople() {
    const list = val('epNames', 'Rizky Pratama | Ketua\nSiti Aisyah | Acara\nBudi Santoso | Humas')
      .split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 300)
      .map((l) => { const p = l.split(/[|;]/); return { n: (p[0] || '').trim(), d: (p[1] || 'PESERTA').trim() }; });
    return list.length ? list : [{ n: 'Rizky Pratama', d: 'Ketua' }];
  }

  function _drawEventPassCard(cx, x, y, cw, ch, p, idx, cfg) {
    const th = EP_THEMES[cfg.theme] || EP_THEMES.navy;
    cx.fillStyle = th.bg; cx.fillRect(x, y, cw, ch);
    cx.fillStyle = th.bar; cx.fillRect(x, y, 16, ch);
    if (cfg.mode === 'ticket') {
      cx.setLineDash([6, 6]); cx.strokeStyle = th.acc; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(x + cw - 235, y + 18); cx.lineTo(x + cw - 235, y + ch - 18); cx.stroke();
      cx.setLineDash([]);
    }
    if (window.__epLogo) {
      const lh = 46; const lw = Math.min(110, Math.round(lh * (window.__epLogo.width / Math.max(1, window.__epLogo.height))));
      cx.drawImage(window.__epLogo, x + 36, y + 22, lw, lh);
    }
    cx.textAlign = 'left';
    cx.fillStyle = th.sub; cx.font = '700 16px "JetBrains Mono", monospace';
    cx.fillText((cfg.mode === 'ticket' ? 'TIKET RESMI · ' : '') + cfg.ev.toUpperCase().slice(0, 26), x + 36, y + (window.__epLogo ? 92 : 48));
    cx.fillStyle = th.ink; cx.font = '400 44px "Instrument Serif", Georgia, serif';
    wrap(cx, p.n, 290).slice(0, 2).forEach((ln, j) => cx.fillText(ln, x + 36, y + (window.__epLogo ? 150 : 126) + j * 50));
    if (cfg.dateLoc) {
      cx.fillStyle = th.sub; cx.font = '500 16px "Plus Jakarta Sans", sans-serif';
      cx.fillText(cfg.dateLoc.slice(0, 34), x + 36, y + ch - 84);
    }
    cx.fillStyle = th.acc; cx.font = '700 20px "JetBrains Mono", monospace';
    cx.fillText(p.d.toUpperCase().slice(0, 22), x + 36, y + ch - 42);
    const code = cfg.previewLocked ? 'KAZEPLAY-LOCKED' : `KPEVT-${hashHex(cfg.ev + p.n + idx)}`;
    try { drawQr(cx, code, x + cw - 216, y + 66, 186, '#0E0E10'); } catch (_) {}
    cx.fillStyle = th.sub; cx.font = '700 13px "JetBrains Mono", monospace'; cx.textAlign = 'center';
    cx.fillText(code, x + cw - 123, y + 278);
    cx.fillStyle = th.acc; cx.font = '700 12px "JetBrains Mono", monospace';
    cx.fillText(`#${String(idx + 1).padStart(3, '0')}`, x + cw - 123, y + 302);
  }

  function epPreview() {
    const c = $('epPreviewCanvas'); if (!c) return;
    const people = _epPeople();
    if (EP_PREV_IDX >= people.length) EP_PREV_IDX = 0;
    const isUnl = unlocked('SVC_EVENT_PASS_KIT');
    const cfg = { ev: val('epEvent', 'Pensi Akbar 2027'), dateLoc: val('epDateLoc', '25 Jan 2027 · Hall Utama'), theme: val('epTheme', 'navy'), mode: val('epMode', 'idcard'), previewLocked: !isUnl };
    c.width = 600; c.height = 440;
    const cx = c.getContext('2d');
    cx.fillStyle = '#18181c'; cx.fillRect(0, 0, 600, 440);
    _drawEventPassCard(cx, 20, 20, 560, 400, people[EP_PREV_IDX], EP_PREV_IDX, cfg);
    protectCanvas(c, cx, 'SVC_EVENT_PASS_KIT', cfg.theme === 'swiss');
    const nav = $('epNavLbl'); if (nav) nav.textContent = `${EP_PREV_IDX + 1} / ${people.length}`;
  }

  function epStep(delta) {
    const people = _epPeople();
    EP_PREV_IDX = (EP_PREV_IDX + delta + people.length) % people.length;
    epPreview();
  }

  async function epLogoPicked(input) { window.__epLogo = await loadFile(input); epPreview(); }

  function epCsvPicked(input) {
    const f = input && input.files && input.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = (e) => {
      const rows = String(e.target.result || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
        .filter((l, i) => !(i === 0 && /^(nama|name)/i.test(l)))
        .map((l) => l.includes('|') ? l : l.replace(/[,;]/, ' | '));
      if (rows.length && $('epNames')) $('epNames').value = rows.slice(0, 300).join('\n');
      EP_PREV_IDX = 0; epPreview();
    };
    r.readAsText(f, 'utf-8');
  }

  async function epGenerate() {
    const a = await gate('SVC_EVENT_PASS_KIT'); if (!a) return;
    const cfg = { ev: val('epEvent', 'Acara 2027'), dateLoc: val('epDateLoc', ''), theme: val('epTheme', 'navy'), mode: val('epMode', 'idcard') };
    const people = _epPeople();
    const pages = [], W = 1240, H = 1754, cw = 560, ch = 400, gx = (W - cw * 2) / 3, gy = (H - ch * 4) / 5;
    for (let i = 0; i < people.length; i += 8) {
      const [cv, cx] = mk(W, H); cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H);
      people.slice(i, i + 8).forEach((p, k) => {
        const x = gx + (k % 2) * (cw + gx), y = gy + Math.floor(k / 2) * (ch + gy);
        _drawEventPassCard(cx, x, y, cw, ch, p, i + k, cfg);
        cx.strokeStyle = '#999'; cx.lineWidth = 1.5;
        [[x, y], [x + cw, y], [x, y + ch], [x + cw, y + ch]].forEach(([mx, my]) => { cx.beginPath(); cx.moveTo(mx - 22, my); cx.lineTo(mx - 6, my); cx.moveTo(mx + 6, my); cx.lineTo(mx + 22, my); cx.moveTo(mx, my - 22); cx.lineTo(mx, my - 6); cx.moveTo(mx, my + 6); cx.lineTo(mx, my + 22); cx.stroke(); });
      });
      pages.push({ w: 595.28, h: 841.89, jpeg: await canvasJpeg(cv), iw: W, ih: H });
    }
    dl(buildPdf(pages, { title: 'Event Pass ' + cfg.ev, subject: a.seal }), 'KazePlay_EventPass_' + people.length + '.pdf');
  }

  // ================= PRO #8 CV ATS TRUE-TEXT PDF + LIVE 2-PAGE PREVIEW & ATS SCORE =================
  let CV_PREV_PAGE = 'cv';

  function _cvData() {
    const g = (id) => val(id, '');
    return {
      name: g('cvName') || 'Rizky Pratama, S.Kom',
      email: g('cvEmail'),
      phone: g('cvPhone'),
      city: g('cvCity'),
      linkedin: g('cvLinkedin'),
      summary: g('cvSummary'),
      exp: g('cvExp'),
      edu: g('cvEdu'),
      skills: g('cvSkills'),
      certs: g('cvCerts'),
      target: g('cvTarget') || 'Marketing Executive',
      company: g('cvCompany') || 'HRD PT Maju Jaya',
    };
  }

  function _computeAtsScore(d) {
    let score = 0; const notes = [];
    if (d.name.length >= 4 && d.email.includes('@') && d.phone.length >= 8) { score += 20; notes.push('✓ Kontak lengkap'); } else notes.push('• Lengkapi email & WA');
    if (d.summary.length >= 40) { score += 15; notes.push('✓ Ringkasan profil jelas'); } else notes.push('• Tambah ringkasan 2–3 kalimat');
    if (d.exp.length >= 40) { score += 20; notes.push('✓ Pengalaman kerja terisi'); } else notes.push('• Isi pengalaman / organisasi');
    if (/\d+%|\d+\+|\brp\b|\d{2,}/i.test(d.exp + ' ' + d.summary)) { score += 15; notes.push('✓ Ada angka pencapaian terukur'); } else notes.push('• Tambahkan angka hasil (mis. +45%)');
    if (d.edu.length >= 10) { score += 10; notes.push('✓ Pendidikan terisi'); } else notes.push('• Lengkapi pendidikan');
    if (d.skills.split(/,|\n/).filter((x) => x.trim()).length >= 4) { score += 10; notes.push('✓ Minimal 4 keyword skill ATS'); } else notes.push('• Tambah minimal 4 skill');
    if (d.linkedin || d.certs) { score += 10; notes.push('✓ Bonus LinkedIn / Sertifikasi'); } else notes.push('• Opsional: isi LinkedIn / Sertifikasi');
    return { score: Math.min(100, score), notes };
  }

  function cvSetPreviewPage(pg, btn) {
    CV_PREV_PAGE = pg || 'cv';
    document.querySelectorAll('#cvPrevTabs .r-pill').forEach((b) => b.classList.toggle('active', b === btn));
    cvPreview();
  }

  function cvPreview() {
    const box = $('cvLivePreview');
    const scoreBox = $('cvAtsScoreBox');
    if (!box) return;
    const isUnl = unlocked('SVC_CV_ATS_BUILDER');
    box.classList.toggle('pro-wm-locked', !isUnl);
    const d = _cvData();
    const ats = _computeAtsScore(d);
    const escH = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    if (scoreBox) {
      const col = ats.score >= 80 ? '#10b981' : ats.score >= 60 ? '#d4b886' : '#f87171';
      scoreBox.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span class="mono" style="font-size:10.5px;color:#d4b886;letter-spacing:.1em;">SKOR KELAYAKAN ATS REAL-TIME</span>
        <strong class="mono" style="font-size:15px;color:${col};">${ats.score}/100</strong>
      </div>
      <div style="height:5px;background:#26262d;margin-bottom:8px;"><div style="height:100%;width:${ats.score}%;background:${col};transition:width .2s;"></div></div>
      <div style="font-size:11px;color:#c7c4bd;display:flex;flex-wrap:wrap;gap:6px 12px;">${ats.notes.map((n) => `<span>${escH(n)}</span>`).join('')}</div>`;
    }
    const contactLine = [d.email, d.phone, d.city, d.linkedin].filter(Boolean).join('  |  ');
    if (CV_PREV_PAGE === 'letter_en') {
      box.innerHTML = `<div style="font-family:Helvetica,Arial,sans-serif;color:#111;text-align:left;font-size:12px;line-height:1.65;">
        <div style="margin-bottom:14px;color:#555;">${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        <p style="margin-bottom:10px;">Dear ${escH(d.company)},</p>
        <p style="margin-bottom:10px;">I am writing to apply for the <strong>${escH(d.target)}</strong> position. ${escH(d.summary)}</p>
        <p style="margin-bottom:10px;">My core competencies include: ${escH(d.skills)}. I would welcome the opportunity to discuss how I can contribute measurable impact to your team.</p>
        <p>Sincerely,<br><strong>${escH(d.name)}</strong><br><span style="color:#555;font-size:11px;">${escH(contactLine)}</span></p>
      </div>`;
    } else if (CV_PREV_PAGE === 'letter_id') {
      box.innerHTML = `<div style="font-family:Helvetica,Arial,sans-serif;color:#111;text-align:left;font-size:12px;line-height:1.65;">
        <div style="margin-bottom:14px;color:#555;">${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        <p style="margin-bottom:10px;">Yth. ${escH(d.company)},</p>
        <p style="margin-bottom:10px;">Dengan hormat, saya bermaksud melamar posisi <strong>${escH(d.target)}</strong>. ${escH(d.summary)}</p>
        <p style="margin-bottom:10px;">Keahlian utama saya meliputi: ${escH(d.skills)}. Saya berharap dapat berdiskusi lebih lanjut mengenai kontribusi yang dapat saya berikan.</p>
        <p>Hormat saya,<br><strong>${escH(d.name)}</strong><br><span style="color:#555;font-size:11px;">${escH(contactLine)}</span></p>
      </div>`;
    } else {
      const sec = (t, b) => b ? `<div style="margin-top:11px;border-top:1px solid #222;padding-top:5px;"><div style="font-weight:800;font-size:11px;letter-spacing:.08em;margin-bottom:4px;">${t}</div><div style="white-space:pre-wrap;font-size:11.5px;color:#222;">${escH(b)}</div></div>` : '';
      box.innerHTML = `<div style="font-family:Helvetica,Arial,sans-serif;color:#111;text-align:left;line-height:1.48;">
        <div style="font-size:20px;font-weight:800;letter-spacing:-.01em;">${escH(d.name)}</div>
        <div style="font-size:11px;color:#444;margin-top:2px;">${escH(contactLine)}</div>
        ${sec('RINGKASAN PROFIL', d.summary)}
        ${sec('PENGALAMAN KERJA', d.exp)}
        ${sec('PENDIDIKAN', d.edu)}
        ${sec('KEAHLIAN', d.skills)}
        ${sec('SERTIFIKASI & BAHASA', d.certs)}
      </div>`;
    }
  }

  function textBlock(state, text, font, size, opts) {
    const o = opts || {}; const f = font === 'b' ? '/F2' : font === 't' ? '/F3' : '/F1'; const cw = (font === 'b' ? 0.56 : font === 't' ? 0.47 : 0.52) * size;
    const maxChars = Math.floor((state.W - state.m * 2 - (o.indent || 0)) / cw);
    const lines = []; winAnsi(text).split('\n').forEach((para) => { let line = ''; para.split(/\s+/).filter(Boolean).forEach((w) => { const t = line ? line + ' ' + w : w; if (t.length > maxChars && line) { lines.push(line); line = w; } else line = t; }); lines.push(line); });
    lines.forEach((ln) => { if (state.y < state.m + size) return; state.ops += `BT ${f} ${size} Tf ${state.m + (o.indent || 0)} ${state.y} Td (${esc(ln)}) Tj ET\n`; state.y -= size * (o.lead || 1.35); });
    state.y -= o.after || 0;
  }
  function cvBuild(kind) {
    const d = _cvData();
    const pages = []; const W = 595.28, Hh = 841.89;
    const st = { W, m: 54, y: Hh - 62, ops: '' };
    textBlock(st, d.name, 'b', 22, { after: 4 });
    textBlock(st, [d.email, d.phone, d.city, d.linkedin].filter(Boolean).join('  |  '), 'h', 10, { after: 10 });
    const sec = (title, body) => { if (!body) return; st.ops += `${54} ${st.y + 2} m ${W - 54} ${st.y + 2} l S\n`; textBlock(st, title.toUpperCase(), 'b', 11.5, { after: 3 }); textBlock(st, body, 'h', 10.5, { after: 9 }); };
    sec('Ringkasan Profil', d.summary);
    sec('Pengalaman Kerja', d.exp);
    sec('Pendidikan', d.edu);
    sec('Keahlian', d.skills);
    sec('Sertifikasi & Bahasa', d.certs);
    pages.push({ w: W, h: Hh, ops: '0.5 w\n' + st.ops });
    const cl = { W, m: 64, y: Hh - 90, ops: '' };
    const en = kind === 'en';
    const body = en
      ? `Dear ${d.company},\n\nI am writing to apply for ${d.target}. ${d.summary || 'I am a motivated professional eager to contribute.'}\n\nMy background includes: ${d.skills || 'relevant skills'}. I would welcome the opportunity to discuss how I can support your team.\n\nSincerely,\n${d.name}`
      : `Yth. ${d.company},\n\nDengan hormat, saya bermaksud melamar posisi ${d.target}. ${d.summary || 'Saya adalah pribadi yang berdedikasi dan siap berkontribusi.'}\n\nKeahlian saya meliputi: ${d.skills || 'keahlian yang relevan'}. Saya berharap dapat berdiskusi lebih lanjut mengenai kontribusi yang dapat saya berikan.\n\nHormat saya,\n${d.name}`;
    textBlock(cl, new Date().toLocaleDateString(en ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 'h', 11, { after: 18 });
    textBlock(cl, body, 'h', 11.5, { lead: 1.6 });
    pages.push({ w: W, h: Hh, ops: cl.ops });
    return pages;
  }
  async function cvGenerate(kind) {
    const a = await gate('SVC_CV_ATS_BUILDER'); if (!a) return;
    dl(buildPdf(cvBuild(kind), { title: 'CV ' + val('cvName', ''), subject: a.seal }), `CV_ATS_${val('cvName', 'KazePlay').replace(/\W+/g, '_')}.pdf`);
  }

  // ================= PRO #9 CAROUSEL 7 SLIDE (LIVE 1-7 NAVIGATOR + 4 PALET + 1:1/4:5 + LOGO) =================
  const CR_THEMES = {
    obsidian: { cBg: '0E0E10', cFg: 'FAF9F6', cAcc: 'D4B886', cMut: 'A8A59E', lBg: 'F6F3EC', lFg: '0E0E10', lAcc: '9A7640', lMut: '6E6C68', eBg: '123C2D' },
    emerald: { cBg: '0E281D', cFg: 'FAF7F0', cAcc: 'D4A843', cMut: 'B6CFC1', lBg: 'F4F7F3', lFg: '0E281D', lAcc: '1E6B4B', lMut: '536B5E', eBg: '0E0E10' },
    navy: { cBg: '0B132B', cFg: 'FAF7F0', cAcc: 'D4AF37', cMut: '94A3B8', lBg: 'F8F9FC', lFg: '0B132B', lAcc: '1D4ED8', lMut: '64748B', eBg: '141F3D' },
    swiss: { cBg: '0E0E10', cFg: 'FAF8F3', cAcc: 'E63928', cMut: 'A8A59E', lBg: 'FAF8F3', lFg: '0E0E10', lAcc: 'D92D20', lMut: '66645E', eBg: 'E63928' },
  };
  let CR_SLIDE_IDX = 0;

  function carouselSlides() {
    const th = CR_THEMES[val('crTheme', 'obsidian')] || CR_THEMES.obsidian;
    const topic = val('crTopic', '5 Strategi Konten UMKM 2027');
    const ctaText = val('crCta', 'Simpan & bagikan ke tim kamu.');
    const pts = val('crPoints', '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 5);
    while (pts.length < 5) pts.push(['Riset audiens: kenali siapa pembelimu.', 'Konsisten: jadwal tetap tiap hari.', 'Hook 3 detik: tarik perhatian dulu.', 'Ukur hasil: lihat data tiap minggu.', 'Kolaborasi: gandeng komunitas lokal.'][pts.length]);
    const handle = val('crHandle', '@brandkamu');
    const slides = [{ kicker: 'CAROUSEL EDITORIAL', title: topic, body: 'Geser untuk membaca 5 poin penting →', footer: handle, bg: th.cBg, fg: th.cFg, accent: th.cAcc, muted: th.cMut }];
    pts.forEach((p, i) => {
      const parts = p.split(':');
      const isDark = i % 2 === 1;
      slides.push({ kicker: `POIN 0${i + 1}`, title: parts[0].trim(), body: (parts[1] || '').trim() || 'Terapkan langsung hari ini dan lihat bedanya.', footer: handle, bg: isDark ? th.cBg : th.lBg, fg: isDark ? th.cFg : th.lFg, accent: isDark ? th.cAcc : th.lAcc, muted: isDark ? th.cMut : th.lMut });
    });
    slides.push({ kicker: 'TERIMA KASIH', title: ctaText, body: 'Follow ' + handle + ' untuk strategi & konten berikutnya.', footer: handle, bg: th.eBg, fg: 'FAF9F6', accent: th.cAcc, muted: 'E2E0D8' });
    return slides;
  }
  function drawSlide(ctx, s, idx, total, wl, H) {
    const W = 1080, hh = H || 1080, hx = (x) => '#' + x;
    ctx.fillStyle = hx(s.bg); ctx.fillRect(0, 0, W, hh); ctx.strokeStyle = hx(s.accent); ctx.lineWidth = 2; ctx.strokeRect(54, 54, W - 108, hh - 108);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = hx(s.accent); ctx.font = '700 22px "JetBrains Mono", monospace'; ctx.fillText(s.kicker, 100, 100);
    ctx.textAlign = 'right'; ctx.fillStyle = hx(s.muted); ctx.fillText(`0${idx + 1} / 0${total}`, W - 100, 100); ctx.textAlign = 'left';
    if (window.__crLogo) {
      const lr = 52;
      ctx.save(); ctx.beginPath(); ctx.arc(100 + lr / 2, hh - 122 + 12, lr / 2, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(window.__crLogo, 100, hh - 122 - 14, lr, lr); ctx.restore();
    }
    if (idx > 0 && idx < total - 1) { ctx.fillStyle = hx(s.accent); ctx.globalAlpha = 0.25; ctx.font = 'italic 400 260px "Instrument Serif", serif'; ctx.fillText(`0${idx}`, 90, 165); ctx.globalAlpha = 1; }
    ctx.fillStyle = hx(s.fg); const ts = idx === 0 ? 110 : 76; ctx.font = `${idx === 0 ? 'italic ' : ''}400 ${ts}px "Instrument Serif", Georgia, serif`;
    let y = idx === 0 ? Math.round(hh * 0.30) : Math.round(hh * 0.40);
    wrap(ctx, s.title, W - 200).slice(0, 4).forEach((ln) => { ctx.fillText(ln, 100, y); y += ts * 1.04; });
    ctx.fillStyle = hx(s.muted); ctx.font = '400 34px "Plus Jakarta Sans", sans-serif'; y += 22;
    wrap(ctx, s.body, W - 200).slice(0, 4).forEach((ln) => { ctx.fillText(ln, 100, y); y += 48; });
    ctx.fillStyle = hx(s.muted); ctx.fillRect(100, hh - 150, W - 200, 1.5);
    ctx.font = '700 22px "JetBrains Mono", monospace'; ctx.fillText(s.footer + (wl ? '' : '  ·  KAZEPLAY'), window.__crLogo ? 168 : 100, hh - 122);
    ctx.textAlign = 'right'; ctx.fillStyle = hx(s.accent); ctx.fillText(idx < total - 1 ? 'SWIPE →' : 'SAVE ↗', W - 100, hh - 122);
  }
  function crSetSlide(idx) {
    CR_SLIDE_IDX = Math.max(0, Math.min(6, idx));
    crPreview();
  }
  function crStep(delta) {
    CR_SLIDE_IDX = (CR_SLIDE_IDX + delta + 7) % 7;
    crPreview();
  }
  async function crLogoPicked(input) { window.__crLogo = await loadFile(input); crPreview(); }
  async function crPreview() {
    const c = $('crPreview'); if (!c) return;
    const is45 = val('crRatio', '1:1') === '4:5';
    const fullH = is45 ? 1350 : 1080;
    const sl = carouselSlides();
    const curSlide = sl[CR_SLIDE_IDX] || sl[0];
    const [t, tx] = mk(1080, fullH);
    drawSlide(tx, curSlide, CR_SLIDE_IDX, sl.length, false, fullH);
    c.width = 540; c.height = is45 ? 675 : 540;
    const cctx = c.getContext('2d');
    cctx.drawImage(t, 0, 0, c.width, c.height);
    const isLightSlide = curSlide.bg && ['F', 'E', 'D'].includes(String(curSlide.bg).charAt(0).toUpperCase());
    protectCanvas(c, cctx, 'SVC_CAROUSEL_PRO', isLightSlide);
    const lbl = $('crSlideLbl'); if (lbl) lbl.textContent = `Slide ${CR_SLIDE_IDX + 1} / ${sl.length}`;
    document.querySelectorAll('#crSlidePills .r-pill').forEach((b, i) => b.classList.toggle('active', i === CR_SLIDE_IDX));
  }
  async function crGenerate() {
    const a = await gate('SVC_CAROUSEL_PRO'); if (!a) return;
    const is45 = val('crRatio', '1:1') === '4:5';
    const fullH = is45 ? 1350 : 1080;
    const sl = carouselSlides(), files = [];
    for (let i = 0; i < sl.length; i++) {
      const [cv, cx] = mk(1080, fullH);
      drawSlide(cx, sl[i], i, sl.length, a.wl, fullH);
      files.push({ name: `Slide_0${i + 1}.png`, bytes: await canvasPng(cv) });
    }
    const pptx = window.KazeCanvaExporter.buildMultiSlideCanvaPptxBlob(sl, is45 ? 'portrait' : 'feed', a.wl ? 'WHITELABEL' : a.seal);
    files.push({ name: 'Carousel_Canva_Editable.pptx', bytes: new Uint8Array(await pptx.arrayBuffer()) });
    dl(zip(files), 'KazePlay_Carousel_7Slide.zip');
  }

  const api = Object.freeze({
    umkmPreview, umkmSetTab, umkmQrisPicked, umkmLogoPicked, umkmGenerate,
    qmPreview, qmSetPrevMode, qmGenerate,
    epPreview, epStep, epLogoPicked, epCsvPicked, epGenerate,
    cvPreview, cvSetPreviewPage, cvGenerate,
    crPreview, crSetSlide, crStep, crLogoPicked, crGenerate,
    _qr: QR, _drawQr: drawQr, _buildPdf: buildPdf, _zip: zip, _cvBuild: cvBuild,
  });
  if (typeof window !== 'undefined') window.KazePro2 = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
