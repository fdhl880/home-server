// KazePlay free tools: fee calculator, image compressor, passport photo, images->PDF. All client-side.
const $ = (id) => document.getElementById(id);
const num = (id) => Number($(id).value) || 0;
const rp = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

function calc() {
  const price = num('fPrice'), cost = num('fCost'), a = num('fAdmin'), s = num('fSvc'), fixed = num('fFixed'), v = num('fVoucher'), pack = num('fPack'), tgt = num('fTarget');
  const fee = price * (a + s) / 100 + fixed + v;
  const net = price - fee, profit = net - cost - pack;
  const margin = price ? (profit / price) * 100 : 0;
  // Price needed for target margin: P*(1-(a+s)/100 - t/100) = cost + pack + fixed + v
  const denom = 1 - (a + s) / 100 - tgt / 100;
  const need = denom > 0 ? (cost + pack + fixed + v) / denom : NaN;
  const bep = 1 - (a + s) / 100 > 0 ? (cost + pack + fixed + v) / (1 - (a + s) / 100) : NaN;
  const out = $('fOut');
  out.textContent = `Total potongan marketplace : ${rp(fee)}\nDiterima seller            : ${rp(net)}\nLaba bersih / order        : ${rp(profit)}  (${margin.toFixed(1)}%)\nHarga impas (BEP)          : ${isNaN(bep) ? '-' : rp(bep)}\nHarga untuk margin ${tgt}%   : ${isNaN(need) ? 'tidak tercapai (fee+target ≥ 100%)' : rp(need)}\n${profit < 0 ? '\n⚠ BONCOS: harga jual di bawah impas.' : ''}`;
  out.style.color = profit < 0 ? '#b91c1c' : '';
  return { price, cost, a, s, fixed, v, pack, fee, net, profit, margin, bep, need };
}
['fPrice', 'fCost', 'fAdmin', 'fSvc', 'fFixed', 'fVoucher', 'fPack', 'fTarget'].forEach((id) => $(id).addEventListener('input', calc));
calc();
function exportCsv() {
  const r = calc();
  const rows = [['Harga Jual', 'HPP', 'Admin %', 'Layanan %', 'Biaya Tetap', 'Voucher', 'Packing', 'Potongan', 'Diterima', 'Laba', 'Margin %', 'BEP', 'Harga Target'], [r.price, r.cost, r.a, r.s, r.fixed, r.v, r.pack, Math.round(r.fee), Math.round(r.net), Math.round(r.profit), r.margin.toFixed(2), Math.round(r.bep || 0), Math.round(r.need || 0)]];
  const blob = new Blob(['\uFEFF' + rows.map((x) => x.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  save(blob, 'kalkulator_hpp.csv');
}
function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function loadImg(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); }); }
const toBlob = (c, q) => new Promise((r) => c.toBlob(r, 'image/jpeg', q));

async function compressImg() {
  const f = $('cFile').files[0]; const out = $('cOut');
  if (!f) { out.textContent = 'Pilih foto dulu.'; return; }
  const maxB = num('cMax') * 1024; let w = Math.min(num('cW') || 1200, 4000);
  const im = await loadImg(f);
  let best = null;
  for (let attempt = 0; attempt < 8 && !best; attempt++) {
    const sc = Math.min(1, w / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    for (let q = 0.92; q >= 0.3; q -= 0.06) { const b = await toBlob(c, q); if (b.size <= maxB) { best = b; break; } }
    w = Math.round(w * 0.8);
  }
  if (!best) { out.textContent = 'Gagal mencapai batas ukuran. Naikkan batas KB.'; return; }
  out.textContent = `Asli ${(f.size / 1024).toFixed(0)} KB → ${(best.size / 1024).toFixed(0)} KB. File diunduh.`;
  save(best, 'foto_kompres.jpg');
}

async function makePass() {
  const f = $('pFile').files[0]; const out = $('pOut');
  if (!f) { out.textContent = 'Pilih foto dulu.'; return; }
  const im = await loadImg(f);
  const W = 600, H = 800; const c = $('pCanvas'); c.width = W; c.height = H; c.style.display = 'block';
  const x = c.getContext('2d');
  const ir = im.width / im.height, cr = W / H; let sw = im.width, sh = im.height, sx = 0, sy = 0;
  if (ir > cr) { sw = im.height * cr; sx = (im.width - sw) / 2; } else { sh = im.width / cr; sy = (im.height - sh) / 2; }
  x.drawImage(im, sx, sy, sw, sh, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  const samp = [[4, 4], [W - 5, 4], [4, 60], [W - 5, 60]].map(([a, b]) => { const i = (b * W + a) * 4; return [p[i], p[i + 1], p[i + 2]]; });
  const bg = samp.reduce((acc, v) => acc.map((n, k) => n + v[k] / samp.length), [0, 0, 0]);
  const tol = Math.max(10, Math.min(120, num('pTol')));
  const col = $('pColor').value; const nr = parseInt(col.slice(1, 3), 16), ng = parseInt(col.slice(3, 5), 16), nb = parseInt(col.slice(5, 7), 16);
  for (let i = 0; i < p.length; i += 4) {
    const dist = Math.hypot(p[i] - bg[0], p[i + 1] - bg[1], p[i + 2] - bg[2]);
    if (dist < tol) { p[i] = nr; p[i + 1] = ng; p[i + 2] = nb; }
    else if (dist < tol * 1.5) { const t = (dist - tol) / (tol * 0.5); p[i] = nr + (p[i] - nr) * t; p[i + 1] = ng + (p[i + 1] - ng) * t; p[i + 2] = nb + (p[i + 2] - nb) * t; }
  }
  x.putImageData(d, 0, 0);
  const b = await toBlob(c, 0.9);
  out.textContent = `Pas foto 3×4 (600×800) ${(b.size / 1024).toFixed(0)} KB. Jika masih ada sisa latar, naikkan toleransi.`;
  save(b, 'pas_foto_3x4.jpg');
}

async function mergePdf() {
  const files = Array.from($('mFiles').files); const out = $('mOut');
  if (!files.length) { out.textContent = 'Pilih minimal 1 gambar.'; return; }
  const pages = [];
  for (const f of files.slice(0, 40)) {
    const im = await loadImg(f); const sc = Math.min(1, 1600 / Math.max(im.width, im.height));
    const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    const jpeg = new Uint8Array(await (await toBlob(c, 0.85)).arrayBuffer());
    const k = 595.28 / Math.max(c.width, c.height) * (c.width >= c.height ? 1 : 1.414);
    const pw = c.width >= c.height ? 841.89 : 595.28; const ph = Math.round(pw * c.height / c.width * 100) / 100;
    pages.push({ w: pw, h: ph, jpeg, iw: c.width, ih: c.height });
  }
  const blob = window.KazePro2._buildPdf(pages, { title: 'Gabungan Gambar', subject: 'KazePlay Free Tools' });
  out.textContent = `${pages.length} halaman, ${(blob.size / 1024).toFixed(0)} KB. PDF diunduh.`;
  save(blob, 'gabungan.pdf');
}
