// KazePlay Pro Services v2 — Pro #5..#9: UMKM Print Kit, QR Menu (/m), Event Pass Kit,
// True-Text ATS CV PDF + Cover Letter, 7-Slide Carousel (Canva multi-slide PPTX + ZIP PNG).
// Includes a pure-JS QR encoder (byte mode, ECC-M, versions 1-20) and a multi-page PDF writer.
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
      // ECC + interleave
      const nb = BLK[ver - 1], eb = ECC[ver - 1], raw = Math.floor(rawModules(ver) / 8);
      const nShort = nb - (raw % nb), shortLen = Math.floor(raw / nb), div = rsDiv(eb);
      const blocks = []; let k = 0;
      for (let i = 0; i < nb; i++) {
        const dat = data.slice(k, k + shortLen - eb + (i < nShort ? 0 : 1)); k += dat.length;
        const ecc = rsRem(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(ecc));
      }
      const all = [];
      for (let i = 0; i < blocks[0].length; i++) blocks.forEach((bl, j) => { if (i !== shortLen - eb || j >= nShort) all.push(bl[i]); });
      // matrix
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

  // Multi-page PDF 1.4: page = { w, h, jpeg?, iw?, ih?, ops? }  (ops = raw text/vector operators using /F1 /F2 /F3)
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
  const unlocked = (sku) => window.isServiceUnlocked && window.isServiceUnlocked(sku);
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

  // ================= PRO #5 UMKM PRINT KIT =================
  function drawStandee(ctx, W, H, cfg, qrisImg, logo) {
    ctx.fillStyle = '#F6F3EC'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0E0E10'; ctx.fillRect(0, 0, W, H * 0.16);
    ctx.fillStyle = '#F6F3EC'; ctx.font = `400 ${W * 0.07}px "Instrument Serif", Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(cfg.store, W / 2, H * 0.08);
    ctx.fillStyle = '#0E0E10'; ctx.font = `700 ${W * 0.03}px "JetBrains Mono", monospace`;
    ctx.fillText('SCAN UNTUK BAYAR · QRIS', W / 2, H * 0.21);
    const box = W * 0.72, bx = (W - box) / 2, by = H * 0.25;
    ctx.fillStyle = '#fff'; ctx.fillRect(bx - 20, by - 20, box + 40, box + 40); ctx.strokeStyle = '#0E0E10'; ctx.lineWidth = 3; ctx.strokeRect(bx - 20, by - 20, box + 40, box + 40);
    if (qrisImg) { const s = Math.min(box / qrisImg.width, box / qrisImg.height); ctx.drawImage(qrisImg, bx + (box - qrisImg.width * s) / 2, by + (box - qrisImg.height * s) / 2, qrisImg.width * s, qrisImg.height * s); }
    else { ctx.fillStyle = '#9a9690'; ctx.font = `400 ${W * 0.035}px sans-serif`; ctx.fillText('Upload gambar QRIS toko', W / 2, by + box / 2); }
    if (logo) ctx.drawImage(logo, W / 2 - 50, H * 0.88 - 50, 100, 100 * logo.height / logo.width);
    ctx.fillStyle = '#57534E'; ctx.font = `400 ${W * 0.03}px "Plus Jakarta Sans", sans-serif`; ctx.fillText('GoPay · DANA · OVO · ShopeePay · Semua Bank', W / 2, H * 0.84);
    ctx.fillStyle = '#9A7640'; ctx.font = `700 ${W * 0.026}px "JetBrains Mono", monospace`; ctx.fillText(cfg.wa ? 'WA ' + cfg.wa : '', W / 2, H * 0.95);
  }
  function drawThanks(ctx, W, H, cfg) {
    ctx.fillStyle = '#0E1C14'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 2; ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.textAlign = 'center'; ctx.fillStyle = '#D4B886'; ctx.font = `700 ${W * 0.028}px "JetBrains Mono", monospace`; ctx.fillText('TERIMA KASIH SUDAH BERBELANJA', W / 2, H * 0.22);
    ctx.fillStyle = '#FAF7EE'; ctx.font = `italic 400 ${W * 0.11}px "Instrument Serif", Georgia, serif`; ctx.fillText(cfg.store, W / 2, H * 0.5);
    ctx.fillStyle = '#C9D6CE'; ctx.font = `400 ${W * 0.034}px "Plus Jakarta Sans", sans-serif`; ctx.fillText('Pesananmu dikemas dengan hati. Beri ulasan bintang 5 ya!', W / 2, H * 0.68);
    ctx.fillStyle = '#D4B886'; ctx.fillText(cfg.wa ? 'Order lagi: WA ' + cfg.wa : '', W / 2, H * 0.84);
  }
  function drawSticker(ctx, W, H, cfg) {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.46, 0, 7); ctx.fillStyle = '#0E0E10'; ctx.fill();
    ctx.strokeStyle = '#D4B886'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.41, 0, 7); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#FAF7EE'; ctx.font = `italic 400 ${W * 0.1}px "Instrument Serif", Georgia, serif`; ctx.fillText(cfg.store, W / 2, H * 0.52);
    ctx.fillStyle = '#D4B886'; ctx.font = `700 ${W * 0.04}px "JetBrains Mono", monospace`; ctx.fillText('HANDLE WITH CARE', W / 2, H * 0.32); ctx.fillText(cfg.wa || 'EST. 2027', W / 2, H * 0.7);
  }
  function drawInvoice(ctx, W, H, cfg) {
    ctx.fillStyle = '#FBF9F3'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#141416'; ctx.textAlign = 'left';
    ctx.font = `400 ${W * 0.07}px "Instrument Serif", Georgia, serif`; ctx.fillText(cfg.store, 60, 110);
    ctx.font = `700 ${W * 0.026}px "JetBrains Mono", monospace`; ctx.fillStyle = '#6E6C68'; ctx.fillText('NOTA / INVOICE · ' + new Date().toLocaleDateString('id-ID'), 60, 160);
    ctx.fillStyle = '#141416'; ctx.fillRect(60, 190, W - 120, 2);
    const lines = ['Pesanan: ______________________', 'Jumlah : ______________________', 'Total  : Rp ___________________', 'Catatan: ______________________'];
    ctx.font = `500 ${W * 0.034}px "JetBrains Mono", monospace`; lines.forEach((l, i) => ctx.fillText(l, 60, 270 + i * 80));
    ctx.save(); ctx.translate(W - 220, H - 240); ctx.rotate(-0.14); ctx.strokeStyle = '#B91C1C'; ctx.lineWidth = 5; ctx.strokeRect(-110, -40, 220, 80); ctx.fillStyle = '#B91C1C'; ctx.textAlign = 'center'; ctx.font = `800 ${W * 0.06}px sans-serif`; ctx.fillText('LUNAS', 0, 20); ctx.restore();
    ctx.fillStyle = '#6E6C68'; ctx.textAlign = 'left'; ctx.font = `400 ${W * 0.026}px sans-serif`; ctx.fillText(cfg.wa ? 'Konfirmasi via WA ' + cfg.wa : '', 60, H - 60);
  }
  async function umkmPreview() {
    const c = $('umkmPreview'); if (!c) return;
    const cfg = { store: val('umkmStore', 'Toko Saya'), wa: val('umkmWa', '') };
    c.width = 620; c.height = 880; drawStandee(c.getContext('2d'), 620, 880, cfg, window.__umkmQris || null, window.__umkmLogo || null);
  }
  async function umkmQrisPicked(input) { window.__umkmQris = await loadFile(input); umkmPreview(); }
  async function umkmLogoPicked(input) { window.__umkmLogo = await loadFile(input); umkmPreview(); }
  async function umkmGenerate() {
    const a = await gate('SVC_UMKM_PRINT_KIT'); if (!a) return;
    const cfg = { store: val('umkmStore', 'Toko Saya'), wa: val('umkmWa', '') };
    const files = [];
    const jobs = [['01_Standee_QRIS_A5', 1240, 1748, (c, w, h) => drawStandee(c, w, h, cfg, window.__umkmQris, window.__umkmLogo)], ['02_Kartu_Terima_Kasih', 1500, 1000, (c, w, h) => drawThanks(c, w, h, cfg)], ['03_Stiker_Kemasan', 900, 900, (c, w, h) => drawSticker(c, w, h, cfg)], ['04_Nota_Invoice_Lunas', 1240, 1748, (c, w, h) => drawInvoice(c, w, h, cfg)]];
    for (const [name, w, h, fn] of jobs) {
      const [cv, cx] = mk(w, h); fn(cx, w, h);
      const jpg = await canvasJpeg(cv); const ptW = w >= h ? 842 : 419.5; const ptH = Math.round(ptW * h / w * 100) / 100;
      files.push({ name: name + '.pdf', bytes: new Uint8Array(await buildPdf([{ w: ptW, h: ptH, jpeg: jpg, iw: w, ih: h }], { title: name, subject: a.seal }).arrayBuffer()) });
      files.push({ name: name + '.png', bytes: await canvasPng(cv) });
    }
    dl(zip(files), 'KazePlay_UMKM_Print_Kit.zip');
  }

  // ================= PRO #6 QR MENU =================
  function parseMenu(raw) { return String(raw || '').split(/\n/).map((l) => l.trim()).filter(Boolean).slice(0, 60).map((l) => { const p = l.split('|'); return { n: (p[0] || '').trim().slice(0, 60), p: parseInt(String(p[1] || '0').replace(/\D/g, ''), 10) || 0 }; }); }
  function menuPayload(wl) { return { s: val('qmStore', 'Kedai Saya'), wa: val('qmWa', '').replace(/\D/g, ''), t: val('qmTable', ''), m: parseMenu($('qmItems') && $('qmItems').value), w: wl ? 1 : 0 }; }
  const b64u = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function qmGenerate() {
    const a = await gate('SVC_QR_MENU'); if (!a) return;
    const d = b64u(menuPayload(a.wl));
    const r = await fetch('/api/license', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'sign-menu', d, tokens: window.getLicenseTokens() }) });
    const res = await r.json().catch(() => ({}));
    if (!r.ok || !res.sig) { $('qmOut').textContent = res.error || 'Gagal menandatangani.'; return; }
    const url = `${location.origin}/m?d=${d}&sig=${encodeURIComponent(res.sig)}`;
    $('qmOut').textContent = url;
    const [cv, cx] = mk(1240, 1748);
    cx.fillStyle = '#F6F3EC'; cx.fillRect(0, 0, 1240, 1748); cx.textAlign = 'center'; cx.fillStyle = '#0E0E10';
    cx.font = '400 110px "Instrument Serif", Georgia, serif'; cx.fillText(menuPayload().s, 620, 220);
    cx.font = '700 36px "JetBrains Mono", monospace'; cx.fillStyle = '#9A7640'; cx.fillText('SCAN · PILIH MENU · PESAN VIA WA', 620, 300);
    try { drawQr(cx, url, 170, 380, 900, '#0E0E10'); } catch (e) { cx.fillStyle = '#B91C1C'; cx.fillText('Menu terlalu panjang untuk QR (kurangi item)', 620, 800); }
    if (menuPayload().t) { cx.fillStyle = '#0E0E10'; cx.font = '400 90px "Instrument Serif", serif'; cx.fillText('Meja ' + menuPayload().t, 620, 1420); }
    if (!res.whitelabel) { cx.fillStyle = '#9a9690'; cx.font = '600 28px "JetBrains Mono", monospace'; cx.fillText('MENU DIGITAL BY KAZEPLAY', 620, 1650); }
    const jpg = await canvasJpeg(cv);
    dl(buildPdf([{ w: 419.5, h: 595.3, jpeg: jpg, iw: 1240, ih: 1748 }], { title: 'Poster QR Menu', subject: a.seal }), 'KazePlay_Poster_QR_Menu.pdf');
    window.open(url, '_blank', 'noopener');
  }

  // ================= PRO #7 EVENT PASS =================
  async function epGenerate() {
    const a = await gate('SVC_EVENT_PASS_KIT'); if (!a) return;
    const ev = val('epEvent', 'Acara 2027');
    const people = val('epNames', '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 200).map((l) => { const p = l.split('|'); return { n: p[0].trim(), d: (p[1] || 'PESERTA').trim() }; });
    if (!people.length) { alert('Isi daftar Nama | Divisi dulu.'); return; }
    const pages = [], W = 1240, H = 1754, cw = 560, ch = 400, gx = (W - cw * 2) / 3, gy = (H - ch * 4) / 5;
    for (let i = 0; i < people.length; i += 8) {
      const [cv, cx] = mk(W, H); cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H);
      people.slice(i, i + 8).forEach((p, k) => {
        const x = gx + (k % 2) * (cw + gx), y = gy + Math.floor(k / 2) * (ch + gy);
        cx.fillStyle = '#0E1C44'; cx.fillRect(x, y, cw, ch); cx.fillStyle = '#C99E48'; cx.fillRect(x, y, 14, ch);
        cx.textAlign = 'left'; cx.fillStyle = '#9BB0E3'; cx.font = '700 17px "JetBrains Mono", monospace'; cx.fillText(ev.toUpperCase().slice(0, 30), x + 36, y + 44);
        cx.fillStyle = '#FAF8F2'; cx.font = '400 46px "Instrument Serif", Georgia, serif'; wrap(cx, p.n, 300).slice(0, 2).forEach((ln, j) => cx.fillText(ln, x + 36, y + 130 + j * 52));
        cx.fillStyle = '#C99E48'; cx.font = '700 20px "JetBrains Mono", monospace'; cx.fillText(p.d.toUpperCase().slice(0, 22), x + 36, y + ch - 44);
        const code = `KPEVT-${hashHex(ev + p.n + (i + k))}`;
        try { drawQr(cx, code, x + cw - 220, y + 60, 190, '#0E0E10'); } catch (_) {}
        cx.fillStyle = '#9BB0E3'; cx.font = '600 13px "JetBrains Mono", monospace'; cx.textAlign = 'center'; cx.fillText(code, x + cw - 125, y + 275);
        cx.strokeStyle = '#999'; cx.lineWidth = 1.5; [[x, y], [x + cw, y], [x, y + ch], [x + cw, y + ch]].forEach(([mx, my]) => { cx.beginPath(); cx.moveTo(mx - 22, my); cx.lineTo(mx - 6, my); cx.moveTo(mx + 6, my); cx.lineTo(mx + 22, my); cx.moveTo(mx, my - 22); cx.lineTo(mx, my - 6); cx.moveTo(mx, my + 6); cx.lineTo(mx, my + 22); cx.stroke(); });
      });
      pages.push({ w: 595.28, h: 841.89, jpeg: await canvasJpeg(cv), iw: W, ih: H });
    }
    dl(buildPdf(pages, { title: 'Event Pass ' + ev, subject: a.seal }), 'KazePlay_EventPass_' + people.length + '.pdf');
  }

  // ================= PRO #8 CV ATS TRUE-TEXT PDF =================
  function textBlock(state, text, font, size, opts) {
    const o = opts || {}; const f = font === 'b' ? '/F2' : font === 't' ? '/F3' : '/F1'; const cw = (font === 'b' ? 0.56 : font === 't' ? 0.47 : 0.52) * size;
    const maxChars = Math.floor((state.W - state.m * 2 - (o.indent || 0)) / cw);
    const lines = []; winAnsi(text).split('\n').forEach((para) => { let line = ''; para.split(/\s+/).filter(Boolean).forEach((w) => { const t = line ? line + ' ' + w : w; if (t.length > maxChars && line) { lines.push(line); line = w; } else line = t; }); lines.push(line); });
    lines.forEach((ln) => { if (state.y < state.m + size) return; state.ops += `BT ${f} ${size} Tf ${state.m + (o.indent || 0)} ${state.y} Td (${esc(ln)}) Tj ET\n`; state.y -= size * (o.lead || 1.35); });
    state.y -= o.after || 0;
  }
  function cvBuild(kind) {
    const g = (id) => val(id, '');
    const pages = []; const W = 595.28, Hh = 841.89;
    const st = { W, m: 54, y: Hh - 64, ops: '' };
    textBlock(st, g('cvName') || 'Nama Lengkap', 'b', 22, { after: 4 });
    textBlock(st, [g('cvEmail'), g('cvPhone'), g('cvCity')].filter(Boolean).join('  |  '), 'h', 10.5, { after: 10 });
    const sec = (title, body) => { if (!body) return; st.ops += `${54} ${st.y + 2} m ${W - 54} ${st.y + 2} l S\n`; textBlock(st, title.toUpperCase(), 'b', 11.5, { after: 3 }); textBlock(st, body, 'h', 10.5, { after: 10 }); };
    sec('Ringkasan Profil', g('cvSummary'));
    sec('Pengalaman Kerja', g('cvExp'));
    sec('Pendidikan', g('cvEdu'));
    sec('Keahlian', g('cvSkills'));
    pages.push({ w: W, h: Hh, ops: '0.5 w\n' + st.ops });
    const cl = { W, m: 64, y: Hh - 90, ops: '' };
    const en = kind === 'en';
    const pos = g('cvTarget') || (en ? 'the advertised position' : 'posisi yang Bapak/Ibu buka');
    const co = g('cvCompany') || (en ? 'Hiring Manager' : 'HRD');
    const body = en
      ? `Dear ${co},\n\nI am writing to apply for ${pos}. ${g('cvSummary') || 'I am a motivated professional eager to contribute.'}\n\nMy background includes: ${g('cvSkills') || 'relevant skills'}. I would welcome the opportunity to discuss how I can support your team.\n\nSincerely,\n${g('cvName')}`
      : `Yth. ${co},\n\nDengan hormat, saya bermaksud melamar ${pos}. ${g('cvSummary') || 'Saya adalah pribadi yang berdedikasi dan siap berkontribusi.'}\n\nKeahlian saya meliputi: ${g('cvSkills') || 'keahlian yang relevan'}. Saya berharap dapat berdiskusi lebih lanjut mengenai kontribusi yang dapat saya berikan.\n\nHormat saya,\n${g('cvName')}`;
    textBlock(cl, new Date().toLocaleDateString(en ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 'h', 11, { after: 18 });
    textBlock(cl, body, 'h', 11.5, { lead: 1.6 });
    pages.push({ w: W, h: Hh, ops: cl.ops });
    return pages;
  }
  async function cvGenerate(kind) {
    const a = await gate('SVC_CV_ATS_BUILDER'); if (!a) return;
    dl(buildPdf(cvBuild(kind), { title: 'CV ' + val('cvName', ''), subject: a.seal }), `CV_ATS_${val('cvName', 'KazePlay').replace(/\W+/g, '_')}.pdf`);
  }

  // ================= PRO #9 CAROUSEL =================
  function carouselSlides() {
    const topic = val('crTopic', 'Strategi Konten 2027');
    const pts = val('crPoints', '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 5);
    while (pts.length < 5) pts.push(['Mulai dari riset audiens', 'Konsisten posting jadwal tetap', 'Hook kuat di 3 detik pertama', 'Ukur, evaluasi, ulangi', 'Kolaborasi dengan komunitas'][pts.length]);
    const handle = val('crHandle', '@brandkamu');
    const slides = [{ kicker: 'CAROUSEL EDITORIAL', title: topic, body: 'Geser untuk membaca 5 poin penting →', footer: handle, bg: '0E0E10', fg: 'FAF9F6', accent: 'D4B886', muted: 'A8A59E' }];
    pts.forEach((p, i) => { const parts = p.split(':'); slides.push({ kicker: `POIN 0${i + 1}`, title: parts[0].trim(), body: (parts[1] || '').trim() || 'Terapkan langsung hari ini dan lihat bedanya.', footer: handle, bg: i % 2 ? '0E0E10' : 'F6F3EC', fg: i % 2 ? 'FAF9F6' : '0E0E10', accent: i % 2 ? 'D4B886' : '9A7640', muted: i % 2 ? 'A8A59E' : '6E6C68' }); });
    slides.push({ kicker: 'TERIMA KASIH', title: 'Simpan & bagikan.', body: 'Follow ' + handle + ' untuk konten berikutnya.', footer: handle, bg: '123C2D', fg: 'FAF9F6', accent: 'D4B886', muted: 'C9D6CE' });
    return slides;
  }
  function drawSlide(ctx, s, idx, total, wl) {
    const W = 1080, H = 1080, hx = (x) => '#' + x;
    ctx.fillStyle = hx(s.bg); ctx.fillRect(0, 0, W, H); ctx.strokeStyle = hx(s.accent); ctx.lineWidth = 2; ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = hx(s.accent); ctx.font = '700 22px "JetBrains Mono", monospace'; ctx.fillText(s.kicker, 100, 100);
    ctx.textAlign = 'right'; ctx.fillStyle = hx(s.muted); ctx.fillText(`0${idx + 1} / 0${total}`, W - 100, 100); ctx.textAlign = 'left';
    if (idx > 0 && idx < total - 1) { ctx.fillStyle = hx(s.accent); ctx.globalAlpha = 0.28; ctx.font = 'italic 400 260px "Instrument Serif", serif'; ctx.fillText(`0${idx}`, 90, 150); ctx.globalAlpha = 1; }
    ctx.fillStyle = hx(s.fg); const ts = idx === 0 ? 112 : 78; ctx.font = `${idx === 0 ? 'italic ' : ''}400 ${ts}px "Instrument Serif", Georgia, serif`;
    let y = idx === 0 ? 330 : 440; wrap(ctx, s.title, W - 200).slice(0, 4).forEach((ln) => { ctx.fillText(ln, 100, y); y += ts * 1.02; });
    ctx.fillStyle = hx(s.muted); ctx.font = '400 34px "Plus Jakarta Sans", sans-serif'; y += 20; wrap(ctx, s.body, W - 200).slice(0, 4).forEach((ln) => { ctx.fillText(ln, 100, y); y += 48; });
    ctx.fillStyle = hx(s.muted); ctx.fillRect(100, H - 150, W - 200, 1.5);
    ctx.font = '700 22px "JetBrains Mono", monospace'; ctx.fillText(s.footer + (wl ? '' : '  ·  KAZEPLAY'), 100, H - 122);
    ctx.textAlign = 'right'; ctx.fillStyle = hx(s.accent); ctx.fillText(idx < total - 1 ? 'SWIPE →' : 'SAVE ↗', W - 100, H - 122);
  }
  async function crPreview() {
    const c = $('crPreview'); if (!c) return; c.width = 540; c.height = 540; const sl = carouselSlides();
    const [t, tx] = mk(1080, 1080); drawSlide(tx, sl[1], 1, 7, true); c.getContext('2d').drawImage(t, 0, 0, 540, 540);
  }
  async function crGenerate() {
    const a = await gate('SVC_CAROUSEL_PRO'); if (!a) return;
    const sl = carouselSlides(), files = [];
    for (let i = 0; i < sl.length; i++) { const [cv, cx] = mk(1080, 1080); drawSlide(cx, sl[i], i, sl.length, a.wl); files.push({ name: `Slide_0${i + 1}.png`, bytes: await canvasPng(cv) }); }
    const pptx = window.KazeCanvaExporter.buildMultiSlideCanvaPptxBlob(sl, 'feed', a.wl ? 'WHITELABEL' : a.seal);
    files.push({ name: 'Carousel_Canva_Editable.pptx', bytes: new Uint8Array(await pptx.arrayBuffer()) });
    dl(zip(files), 'KazePlay_Carousel_7Slide.zip');
  }

  const api = { umkmPreview, umkmQrisPicked, umkmLogoPicked, umkmGenerate, qmGenerate, epGenerate, cvGenerate, crPreview, crGenerate, _qr: QR, _drawQr: drawQr, _buildPdf: buildPdf, _zip: zip, _cvBuild: cvBuild };
  if (typeof window !== 'undefined') window.KazePro2 = api;
  if (typeof module !== 'undefined') module.exports = api;
})();


