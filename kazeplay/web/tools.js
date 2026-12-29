// KAZEPLAY 6-in-1 Free Swiss Utility Suite (`web/tools.js`) — 100% Client-Side, Rp 0, Zero Upload!
//   01. Kalkulator HPP & Fee Marketplace (Shopee/TikTok/Tokped/GoFood presets + Dieter Rams Margin Bar + CSV)
//   02. Kompres & Konversi Foto Massal CPNS / BUMN / Shopee (Batch + JPG/WebP + Preview)
//   03. Pas Foto Resmi 2x3 / 3x4 / 4x6 (Smart Edge-Connected Flood-Fill Background Removal + A4 12-up Sheet PDF!)
//   04. Gabung Gambar jadi 1 PDF (Interactive Page Reorder + CPNS Lightweight Compression)
//   05. Generator Link & Poster QR WhatsApp HD (ISO QR Encoder)
//   06. Pembuat Invoice & Kuitansi Kilat UMKM (Swiss Ledger PNG HD + PDF A4)
const $ = (id) => document.getElementById(id);
const num = (id) => Number($(id)?.value) || 0;
const rp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');

function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function loadImg(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = r.result;
    };
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

const toBlob = (c, type, q) => new Promise((r) => c.toBlob(r, type || 'image/jpeg', q));

// ==================== 01. KALKULATOR HPP & FEE MARKETPLACE ====================
const HPP_PRESETS = {
  shopee: { admin: 8, svc: 4, fixed: 1250 },
  tiktok: { admin: 6.5, svc: 4.5, fixed: 2000 },
  tokped: { admin: 6, svc: 4, fixed: 1000 },
  gofood: { admin: 20, svc: 0, fixed: 1000 },
};

function applyHppPreset(key, btn) {
  const p = HPP_PRESETS[key];
  if (!p) return;
  $('fAdmin').value = p.admin;
  $('fSvc').value = p.svc;
  $('fFixed').value = p.fixed;
  document.querySelectorAll('#hppPresets .preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
  calc();
}

function calc() {
  const price = num('fPrice'), cost = num('fCost'), a = num('fAdmin'), s = num('fSvc');
  const fixed = num('fFixed'), v = num('fVoucher'), pack = num('fPack'), tgt = num('fTarget');
  const fee = price * (a + s) / 100 + fixed + v;
  const net = price - fee;
  const profit = net - cost - pack;
  const margin = price ? (profit / price) * 100 : 0;
  const denom = 1 - (a + s) / 100 - tgt / 100;
  const need = denom > 0 ? (cost + pack + fixed + v) / denom : NaN;
  const bep = (1 - (a + s) / 100) > 0 ? (cost + pack + fixed + v) / (1 - (a + s) / 100) : NaN;

  // Update Dieter Rams Proportional Margin Bar
  const base = Math.max(1, price);
  const pCost = Math.max(0, Math.min(100, (cost / base) * 100));
  const pFee = Math.max(0, Math.min(100 - pCost, (fee / base) * 100));
  const pPack = Math.max(0, Math.min(100 - pCost - pFee, (pack / base) * 100));
  const pProf = Math.max(0, 100 - pCost - pFee - pPack);
  if ($('barCost')) $('barCost').style.width = pCost.toFixed(1) + '%';
  if ($('barFee')) $('barFee').style.width = pFee.toFixed(1) + '%';
  if ($('barPack')) $('barPack').style.width = pPack.toFixed(1) + '%';
  if ($('barProfit')) {
    $('barProfit').style.width = (profit > 0 ? pProf : 0).toFixed(1) + '%';
    $('barProfit').style.background = profit > 0 ? '#0E4D3B' : '#B91C1C';
  }

  const out = $('fOut');
  if (out) {
    out.textContent =
      `Total potongan marketplace : ${rp(fee)}\n` +
      `Diterima seller            : ${rp(net)}\n` +
      `Laba bersih / order        : ${rp(profit)}  (${margin.toFixed(1)}%)\n` +
      `Harga impas (BEP)          : ${isNaN(bep) ? '-' : rp(bep)}\n` +
      `Harga untuk margin ${tgt}%   : ${isNaN(need) ? 'tidak tercapai (fee+target >= 100%)' : rp(Math.ceil(need / 100) * 100)}` +
      (profit < 0 ? '\n⚠ BONCOS: harga jual di bawah titik impas.' : '');
    out.style.color = profit < 0 ? '#b91c1c' : '#141413';
  }
  return { price, cost, a, s, fixed, v, pack, fee, net, profit, margin, bep, need };
}

function applyRecommendedPrice() {
  const r = calc();
  if (!isNaN(r.need) && r.need > 0) {
    $('fPrice').value = Math.ceil(r.need / 100) * 100;
    calc();
  }
}

['fPrice', 'fCost', 'fAdmin', 'fSvc', 'fFixed', 'fVoucher', 'fPack', 'fTarget'].forEach((id) => {
  const el = $(id); if (el) el.addEventListener('input', calc);
});
calc();

function exportCsv() {
  const r = calc();
  const rows = [
    ['Harga Jual', 'HPP', 'Admin %', 'Layanan %', 'Biaya Tetap', 'Voucher', 'Packing', 'Potongan', 'Diterima', 'Laba', 'Margin %', 'BEP', 'Harga Target'],
    [r.price, r.cost, r.a, r.s, r.fixed, r.v, r.pack, Math.round(r.fee), Math.round(r.net), Math.round(r.profit), r.margin.toFixed(2), Math.round(r.bep || 0), Math.round(r.need || 0)],
  ];
  save(new Blob(['\uFEFF' + rows.map((x) => x.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }), 'kalkulator_hpp_kazeplay.csv');
}

// ==================== 02. KOMPRES & KONVERSI FOTO MASSAL ====================
function applyCompPreset(kb, w, fmt, btn) {
  $('cMax').value = kb;
  $('cW').value = w;
  $('cFmt').value = fmt;
  if (btn && btn.parentElement) {
    btn.parentElement.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
  }
}

async function compressSingleFile(file, maxB, initW, mime) {
  const im = await loadImg(file);
  let w = Math.min(initW || 1200, 4000);
  let best = null, bestUrl = '';
  for (let attempt = 0; attempt < 9 && !best; attempt++) {
    const sc = Math.min(1, w / Math.max(1, im.width));
    const c = document.createElement('canvas');
    c.width = Math.max(64, Math.round(im.width * sc));
    c.height = Math.max(64, Math.round(im.height * sc));
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
    for (let q = 0.92; q >= 0.24; q -= 0.06) {
      const b = await toBlob(c, mime, q);
      if (b && b.size <= maxB) { best = b; bestUrl = c.toDataURL(mime, q); break; }
    }
    w = Math.round(w * 0.78);
  }
  return { best, bestUrl };
}

async function compressImg() {
  const files = Array.from(($('cFile') && $('cFile').files) || []);
  const out = $('cOut');
  if (!files.length) { out.textContent = 'Pilih minimal 1 foto dulu.'; return; }
  const maxB = Math.max(10, num('cMax')) * 1024;
  const initW = Math.max(200, num('cW') || 1000);
  const mime = ($('cFmt') && $('cFmt').value) || 'image/jpeg';
  const ext = mime === 'image/webp' ? 'webp' : 'jpg';
  out.textContent = `Memproses ${files.length} foto di browser...`;

  const logs = [];
  const zipEntries = [];
  let firstThumb = '', firstSummary = '';
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const { best, bestUrl } = await compressSingleFile(f, maxB, initW, mime);
    const base = f.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
    if (!best) {
      logs.push(`✕ ${f.name}: gagal mencapai <${Math.round(maxB / 1024)} KB (naikkan batas KB).`);
      continue;
    }
    const savedPct = Math.max(0, Math.round((1 - best.size / Math.max(1, f.size)) * 100));
    const line = `✓ ${f.name}: ${(f.size / 1024).toFixed(0)} KB → ${(best.size / 1024).toFixed(0)} KB (-${savedPct}%)`;
    logs.push(line);
    if (!firstThumb) { firstThumb = bestUrl; firstSummary = line; }
    if (files.length === 1) {
      save(best, `${base}_kompres.${ext}`);
    } else {
      zipEntries.push({ name: `${String(i + 1).padStart(2, '0')}_${base}.${ext}`, bytes: new Uint8Array(await best.arrayBuffer()) });
    }
  }
  if (zipEntries.length && window.KazePro2 && window.KazePro2._zip) {
    save(window.KazePro2._zip(zipEntries), `KazePlay_Kompres_${zipEntries.length}Foto.zip`);
    logs.push(`\n⬇ ${zipEntries.length} foto berhasil dibundel & diunduh (.ZIP).`);
  }
  if (firstThumb && $('cPreviewRow')) {
    $('cPreviewRow').style.display = 'flex';
    $('cThumb').src = firstThumb;
    $('cStat').textContent = firstSummary;
  }
  out.textContent = logs.join('\n');
}

// ==================== 03. PAS FOTO RESMI (SMART EDGE-CONNECTED FLOOD-FILL + A4 12-UP!) ====================
const PASS_SIZES = {
  '2x3': { w: 400, h: 600, label: '2×3 cm' },
  '3x4': { w: 600, h: 800, label: '3×4 cm' },
  '4x6': { w: 600, h: 900, label: '4×6 cm' },
};
let LAST_PASS_CANVAS_READY = false;

async function makePass(previewOnly) {
  const f = $('pFile') && $('pFile').files && $('pFile').files[0];
  const out = $('pOut');
  if (!f) { if (!previewOnly) out.textContent = 'Pilih foto berlatar polos dulu.'; return; }
  const im = await loadImg(f);
  const szKey = ($('pSize') && $('pSize').value) || '3x4';
  const spec = PASS_SIZES[szKey] || PASS_SIZES['3x4'];
  const W = spec.w, H = spec.h;
  const c = $('pCanvas'); c.width = W; c.height = H;
  if ($('pPrevWrap')) $('pPrevWrap').style.display = 'block';
  const x = c.getContext('2d');

  // Vertical shift adjustment for head framing
  const shiftPct = (Number($('pShift')?.value) || 0) / 100;
  const ir = im.width / im.height, cr = W / H;
  let sw = im.width, sh = im.height, sx = 0, sy = 0;
  if (ir > cr) { sw = im.height * cr; sx = (im.width - sw) / 2; }
  else { sh = im.width / cr; sy = (im.height - sh) / 2; }
  sy = Math.max(0, Math.min(im.height - sh, sy + sh * shiftPct * 0.6));
  x.drawImage(im, sx, sy, sw, sh, 0, 0, W, H);

  const imgData = x.getImageData(0, 0, W, H);
  const p = imgData.data;

  // Sample average border background color (top corners + top-edge midpoints)
  const samplePts = [[4, 4], [W - 5, 4], [4, Math.round(H * 0.14)], [W - 5, Math.round(H * 0.14)], [Math.round(W * 0.2), 4], [Math.round(W * 0.8), 4]];
  const bg = samplePts.reduce((acc, [px, py]) => {
    const idx = (py * W + px) * 4;
    return [acc[0] + p[idx] / samplePts.length, acc[1] + p[idx + 1] / samplePts.length, acc[2] + p[idx + 2] / samplePts.length];
  }, [0, 0, 0]);

  const tol = Math.max(15, Math.min(115, Number($('pTol')?.value) || 52));
  const softTol = tol * 1.42;
  const col = ($('pColor') && $('pColor').value) || '#C8102E';
  const nr = parseInt(col.slice(1, 3), 16), ng = parseInt(col.slice(3, 5), 16), nb = parseInt(col.slice(5, 7), 16);

  // Edge-Connected BFS Flood-Fill from top, left & right edges (protects white shirts inside the body!)
  const visited = new Uint8Array(W * H);
  const mask = new Float32Array(W * H); // 1.0 = full bg, 0..1 = feathered edge
  const queue = new Int32Array(W * H);
  let head = 0, tail = 0;

  const pushSeed = (px, py) => {
    const pos = py * W + px;
    if (visited[pos]) return;
    const i = pos * 4;
    const dist = Math.hypot(p[i] - bg[0], p[i + 1] - bg[1], p[i + 2] - bg[2]);
    if (dist < softTol) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };
  for (let px = 0; px < W; px++) pushSeed(px, 0);
  for (let py = 0; py < Math.round(H * 0.85); py++) { pushSeed(0, py); pushSeed(W - 1, py); }

  while (head < tail) {
    const pos = queue[head++];
    const i = pos * 4;
    const dist = Math.hypot(p[i] - bg[0], p[i + 1] - bg[1], p[i + 2] - bg[2]);
    mask[pos] = dist <= tol ? 1.0 : Math.max(0, 1 - (dist - tol) / (softTol - tol));
    if (dist > tol * 1.25) continue;
    const px = pos % W, py = (pos - px) / W;
    if (px > 0) { const n = pos - 1; if (!visited[n]) { visited[n] = 1; queue[tail++] = n; } }
    if (px + 1 < W) { const n = pos + 1; if (!visited[n]) { visited[n] = 1; queue[tail++] = n; } }
    if (py > 0) { const n = pos - W; if (!visited[n]) { visited[n] = 1; queue[tail++] = n; } }
    if (py + 1 < H) { const n = pos + W; if (!visited[n]) { visited[n] = 1; queue[tail++] = n; } }
  }

  for (let pos = 0; pos < W * H; pos++) {
    const a = mask[pos];
    if (a > 0) {
      const i = pos * 4;
      p[i] = Math.round(p[i] * (1 - a) + nr * a);
      p[i + 1] = Math.round(p[i + 1] * (1 - a) + ng * a);
      p[i + 2] = Math.round(p[i + 2] * (1 - a) + nb * a);
    }
  }
  x.putImageData(imgData, 0, 0);
  LAST_PASS_CANVAS_READY = true;

  const b = await toBlob(c, 'image/jpeg', 0.92);
  out.textContent = `✓ Pas foto ${spec.label} (${W}×${H}px · ${(b.size / 1024).toFixed(0)} KB). Sesuaikan Toleransi / Posisi Kepala bila perlu.`;
  if (!previewOnly) save(b, `pas_foto_${szKey}.jpg`);
}

async function downloadPassA4() {
  if (!LAST_PASS_CANVAS_READY) {
    await makePass(true);
    if (!LAST_PASS_CANVAS_READY) { $('pOut').textContent = 'Upload foto dulu sebelum mencetak lembar A4.'; return; }
  }
  const src = $('pCanvas');
  const szKey = ($('pSize') && $('pSize').value) || '3x4';
  // A4 @ 200 DPI = 1654 x 2339 px
  const a4 = document.createElement('canvas'); a4.width = 1654; a4.height = 2339;
  const x = a4.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, a4.width, a4.height);

  // Header cut instructions
  x.fillStyle = '#141413'; x.font = '700 26px "JetBrains Mono", monospace';
  x.fillText(`LEMBAR CETAK PAS FOTO ${szKey.toUpperCase()} CM (12 FOTO · SKALA ASLI A4 · POTONG IKUTI GARIS)`, 92, 92);

  // True physical dimensions at 200 DPI (1 cm = 78.74 px)
  const cmPx = 78.74;
  const dims = szKey === '2x3' ? [2, 3] : (szKey === '4x6' ? [4, 6] : [3, 4]);
  const pw = Math.round(dims[0] * cmPx), ph = Math.round(dims[1] * cmPx);
  const cols = szKey === '4x6' ? 3 : 4;
  const rows = szKey === '4x6' ? 4 : 3;
  const gap = 46;
  const startX = Math.round((a4.width - (cols * pw + (cols - 1) * gap)) / 2);
  const startY = 170;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dx = startX + c * (pw + gap), dy = startY + r * (ph + gap);
      x.drawImage(src, dx, dy, pw, ph);
      x.strokeStyle = '#9ca3af'; x.lineWidth = 2; x.setLineDash([8, 6]);
      x.strokeRect(dx - 4, dy - 4, pw + 8, ph + 8);
      x.setLineDash([]);
    }
  }
  const jpg = new Uint8Array(await (await toBlob(a4, 'image/jpeg', 0.94)).arrayBuffer());
  if (window.KazePro2 && window.KazePro2._buildPdf) {
    const pdf = window.KazePro2._buildPdf([{ w: 595.28, h: 841.89, jpeg: jpg, iw: a4.width, ih: a4.height }], { title: `Pas Foto ${szKey} A4`, subject: 'KazePlay Free Tools' });
    save(pdf, `PasFoto_${szKey}_Cetak_A4_12Foto.pdf`);
    $('pOut').textContent = `✓ Lembar cetak A4 (${cols * rows} foto ukuran ${szKey} cm asli) berhasil diunduh (.PDF)!`;
  } else {
    save(await toBlob(a4, 'image/jpeg', 0.94), `PasFoto_${szKey}_Cetak_A4.jpg`);
  }
}

// ==================== 04. GABUNG GAMBAR JADI 1 PDF (REORDER + COMPACT CPNS) ====================
let PDF_QUEUE = [];

function renderPdfQueue() {
  const mount = $('mQueue');
  if (!mount) return;
  if (!PDF_QUEUE.length) { mount.innerHTML = ''; return; }
  mount.innerHTML = PDF_QUEUE.map((f, i) => `
    <div class="pdf-q-row">
      <span class="mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong>${String(i + 1).padStart(2, '0')}.</strong> ${f.name} (${(f.size / 1024).toFixed(0)} KB)</span>
      <div class="pdf-q-btns">
        <button type="button" onclick="movePdfItem(${i}, -1)" title="Naik">↑</button>
        <button type="button" onclick="movePdfItem(${i}, 1)" title="Turun">↓</button>
        <button type="button" onclick="removePdfItem(${i})" title="Hapus">×</button>
      </div>
    </div>`).join('');
  $('mOut').textContent = `${PDF_QUEUE.length} halaman siap digabung. Atur urutan pakai ↑/↓ lalu klik Gabung & Unduh PDF.`;
}

function addPdfFiles(input) {
  const added = Array.from((input && input.files) || []);
  PDF_QUEUE = PDF_QUEUE.concat(added).slice(0, 40);
  if (input) input.value = '';
  renderPdfQueue();
}

function movePdfItem(idx, dir) {
  const ni = idx + dir;
  if (ni < 0 || ni >= PDF_QUEUE.length) return;
  const tmp = PDF_QUEUE[idx]; PDF_QUEUE[idx] = PDF_QUEUE[ni]; PDF_QUEUE[ni] = tmp;
  renderPdfQueue();
}

function removePdfItem(idx) {
  PDF_QUEUE.splice(idx, 1);
  renderPdfQueue();
}

function clearPdfQueue() {
  PDF_QUEUE = [];
  renderPdfQueue();
  $('mOut').textContent = 'Antrean dibersihkan.';
}

async function mergePdf() {
  const files = PDF_QUEUE.length ? PDF_QUEUE : Array.from(($('mFiles') && $('mFiles').files) || []);
  const out = $('mOut');
  if (!files.length) { out.textContent = 'Pilih minimal 1 gambar dulu.'; return; }
  const qual = Number($('mQual')?.value) || 0.82;
  const layout = ($('mLayout') && $('mLayout').value) || 'a4';
  const maxDim = qual < 0.7 ? 1240 : (qual < 0.88 ? 1600 : 2100);
  out.textContent = `Menyusun ${files.length} halaman PDF...`;

  const pages = [];
  for (const f of files.slice(0, 40)) {
    const im = await loadImg(f);
    const c = document.createElement('canvas');
    let pw = 595.28, ph = 841.89;
    if (layout === 'a4') {
      const land = im.width > im.height * 1.15;
      c.width = land ? maxDim : Math.round(maxDim / 1.4142);
      c.height = land ? Math.round(maxDim / 1.4142) : maxDim;
      pw = land ? 841.89 : 595.28;
      ph = land ? 595.28 : 841.89;
      const x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
      const pad = Math.round(c.width * 0.04);
      const sc = Math.min((c.width - pad * 2) / im.width, (c.height - pad * 2) / im.height);
      const dw = im.width * sc, dh = im.height * sc;
      x.drawImage(im, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    } else {
      const sc = Math.min(1, maxDim / Math.max(im.width, im.height));
      c.width = Math.round(im.width * sc);
      c.height = Math.round(im.height * sc);
      const x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(im, 0, 0, c.width, c.height);
      pw = c.width >= c.height ? 841.89 : 595.28;
      ph = Math.round(pw * c.height / c.width * 100) / 100;
    }
    const jpeg = new Uint8Array(await (await toBlob(c, 'image/jpeg', qual)).arrayBuffer());
    pages.push({ w: pw, h: ph, jpeg, iw: c.width, ih: c.height });
  }
  const blob = window.KazePro2._buildPdf(pages, { title: 'Gabungan Dokumen', subject: 'KazePlay Free Tools' });
  out.textContent = `✓ ${pages.length} halaman PDF berhasil dibuat (${(blob.size / 1024).toFixed(0)} KB). File otomatis diunduh.`;
  save(blob, `KazePlay_Gabungan_${pages.length}Hal.pdf`);
}

// ==================== 05. GENERATOR LINK & POSTER QR WHATSAPP HD ====================
function buildWaUrl() {
  let digits = String($('waPhone')?.value || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  if (!digits) digits = '6281234567890';
  const msg = String($('waMsg')?.value || '').trim();
  return `https://wa.me/${digits}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
}

function drawWaPoster(canvas, scale) {
  const S = scale || 1;
  const W = Math.round(320 * S), H = Math.round(380 * S);
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const url = buildWaUrl();
  const brand = String($('waBrand')?.value || 'KEDAI ANDA').trim().toUpperCase();

  ctx.fillStyle = '#F4EFE6'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#141413'; ctx.fillRect(0, 0, W, 56 * S);
  ctx.fillStyle = '#B84224'; ctx.fillRect(0, 56 * S, W, 4 * S);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FAF8F3'; ctx.font = `800 ${Math.round(15 * S)}px "Inter", sans-serif`;
  ctx.fillText(brand.slice(0, 26), W / 2, 28 * S);

  const qSize = Math.round(220 * S);
  const qx = Math.round((W - qSize) / 2), qy = Math.round(78 * S);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(qx - 8 * S, qy - 8 * S, qSize + 16 * S, qSize + 16 * S);
  ctx.strokeStyle = '#141413'; ctx.lineWidth = Math.max(1.5, 2 * S);
  ctx.strokeRect(qx - 8 * S, qy - 8 * S, qSize + 16 * S, qSize + 16 * S);
  if (window.KazePro2 && window.KazePro2._drawQr) {
    try { window.KazePro2._drawQr(ctx, url, qx, qy, qSize, '#141413'); } catch (_) {}
  }

  ctx.fillStyle = '#141413'; ctx.font = `800 ${Math.round(14 * S)}px "Inter", sans-serif`;
  ctx.fillText('SCAN UNTUK ORDER VIA WHATSAPP', W / 2, 326 * S);
  ctx.fillStyle = '#B84224'; ctx.font = `700 ${Math.round(10.5 * S)}px "JetBrains Mono", monospace`;
  ctx.fillText(String($('waPhone')?.value || '').trim().slice(0, 24), W / 2, 350 * S);
}

function renderWaQr() {
  const url = buildWaUrl();
  if ($('waLinkOut')) $('waLinkOut').textContent = url;
  const cv = $('waQrCanvas');
  if (cv) drawWaPoster(cv, 1);
}

function copyWaLink(btn) {
  const url = buildWaUrl();
  if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
  if (btn) { const prev = btn.textContent; btn.textContent = 'Tersalin ✓'; setTimeout(() => { btn.textContent = prev; }, 1400); }
}

async function downloadWaQrPng() {
  const hi = document.createElement('canvas');
  drawWaPoster(hi, 3.375); // 1080x1282 Ultra HD Poster!
  const b = await toBlob(hi, 'image/png', 1);
  save(b, 'KazePlay_Poster_QR_WhatsApp_HD.png');
}

// ==================== 06. PEMBUAT INVOICE & KUITANSI KILAT SWISS LEDGER ====================
function parseInvoiceItems() {
  const raw = String($('invItems')?.value || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return raw.map((l) => {
    const [nm, qtyS, prS] = l.split('|').map((x) => (x || '').trim());
    const qty = Math.max(1, Number(qtyS) || 1);
    const pr = Math.max(0, Number(String(prS || '0').replace(/[^0-9]/g, '')) || 0);
    return { name: nm || 'Item', qty, price: pr, sub: qty * pr };
  });
}

function renderInvoice() {
  const cv = $('invCanvas'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const biz = String($('invBiz')?.value || 'USAHA ANDA').trim().toUpperCase();
  const client = String($('invClient')?.value || 'Pelanggan').trim();
  const invNo = String($('invNo')?.value || 'INV-001').trim();
  const status = String($('invStatus')?.value || 'LUNAS').trim();
  const disc = Math.max(0, Number($('invDisc')?.value) || 0);
  const items = parseInvoiceItems();
  const subtotal = items.reduce((a, b) => a + b.sub, 0);
  const grand = Math.max(0, subtotal - disc);
  const today = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

  ctx.fillStyle = '#FAF8F3'; ctx.fillRect(0, 0, W, H);
  // Vignelli Heavy Architectural Top Bar
  ctx.fillStyle = '#141413'; ctx.fillRect(0, 0, W, 138);
  ctx.fillStyle = '#B84224'; ctx.fillRect(0, 138, W, 8);

  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = '#E3A82B'; ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText('OFFICIAL INVOICE / KUITANSI', 56, 34);
  ctx.fillStyle = '#FAF8F3'; ctx.font = '800 34px "Inter", sans-serif';
  ctx.fillText(biz.slice(0, 34), 56, 68);

  // Status Stamp Box top right
  const stCol = status === 'LUNAS' ? '#0E4D3B' : (status === 'DP 50%' ? '#D97706' : '#B84224');
  ctx.fillStyle = stCol; ctx.fillRect(W - 246, 44, 190, 52);
  ctx.fillStyle = '#FAF8F3'; ctx.font = '800 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(status, W - 151, 70);

  // Metadata Columns
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = '#524E47'; ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText('DITUJUKAN KEPADA:', 56, 184);
  ctx.fillStyle = '#141413'; ctx.font = '800 28px "Inter", sans-serif';
  ctx.fillText(client.slice(0, 32), 56, 212);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#524E47'; ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText(`NO. ${invNo}`, W - 56, 184);
  ctx.fillStyle = '#141413'; ctx.font = '600 20px "Inter", sans-serif';
  ctx.fillText(today, W - 56, 216);

  // Table Header
  let y = 296;
  ctx.fillStyle = '#141413'; ctx.fillRect(56, y, W - 112, 46);
  ctx.fillStyle = '#FAF8F3'; ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'left'; ctx.fillText('DESKRIPSI ITEM', 76, y + 14);
  ctx.textAlign = 'center'; ctx.fillText('QTY', 562, y + 14);
  ctx.textAlign = 'right'; ctx.fillText('HARGA', 704, y + 14);
  ctx.fillText('SUBTOTAL', W - 76, y + 14);
  y += 62;

  items.slice(0, 9).forEach((it) => {
    ctx.textAlign = 'left'; ctx.fillStyle = '#141413'; ctx.font = '600 18.5px "Inter", sans-serif';
    ctx.fillText(it.name.slice(0, 42), 76, y);
    ctx.textAlign = 'center'; ctx.font = '700 18.5px "JetBrains Mono", monospace';
    ctx.fillText(String(it.qty), 562, y + 1);
    ctx.textAlign = 'right'; ctx.fillStyle = '#524E47'; ctx.font = '500 17.5px "JetBrains Mono", monospace';
    ctx.fillText(rp(it.price), 704, y + 2);
    ctx.fillStyle = '#141413'; ctx.font = '700 18.5px "JetBrains Mono", monospace';
    ctx.fillText(rp(it.sub), W - 76, y + 1);
    y += 54;
    ctx.fillStyle = 'rgba(20,20,19,0.14)'; ctx.fillRect(56, y - 14, W - 112, 1.5);
  });

  // Totals Block
  const ty = Math.max(y + 24, 830);
  ctx.fillStyle = '#141413'; ctx.fillRect(56, ty, W - 112, 3);
  ctx.textAlign = 'left'; ctx.fillStyle = '#524E47'; ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillText('SUBTOTAL', 460, ty + 24);
  ctx.textAlign = 'right'; ctx.fillStyle = '#141413'; ctx.fillText(rp(subtotal), W - 56, ty + 24);
  if (disc > 0) {
    ctx.textAlign = 'left'; ctx.fillStyle = '#B84224'; ctx.fillText('DISKON', 460, ty + 58);
    ctx.textAlign = 'right'; ctx.fillText('- ' + rp(disc), W - 56, ty + 58);
  }
  const boxY = ty + (disc > 0 ? 102 : 70);
  ctx.fillStyle = '#141413'; ctx.fillRect(440, boxY, W - 496, 76);
  ctx.textAlign = 'left'; ctx.fillStyle = '#E3A82B'; ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillText('TOTAL TAGIHAN', 464, boxY + 28);
  ctx.textAlign = 'right'; ctx.fillStyle = '#FAF8F3'; ctx.font = '800 30px "Inter", sans-serif';
  ctx.fillText(rp(grand), W - 72, boxY + 22);

  // Footer
  ctx.fillStyle = '#524E47'; ctx.font = '500 15px "Inter", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Terima kasih atas kepercayaan Anda. Dokumen ini sah sebagai bukti transaksi.', 56, H - 72);
}

async function downloadInvoice(fmt) {
  renderInvoice();
  const cv = $('invCanvas');
  const safeNo = String($('invNo')?.value || 'INV').replace(/[^a-zA-Z0-9_-]/g, '_');
  if (fmt === 'pdf' && window.KazePro2 && window.KazePro2._buildPdf) {
    const jpg = new Uint8Array(await (await toBlob(cv, 'image/jpeg', 0.94)).arrayBuffer());
    const pdf = window.KazePro2._buildPdf([{ w: 595.28, h: 780, jpeg: jpg, iw: cv.width, ih: cv.height }], { title: `Invoice ${safeNo}`, subject: 'KazePlay Free Tools' });
    save(pdf, `Invoice_${safeNo}.pdf`);
  } else {
    save(await toBlob(cv, 'image/png', 1), `Invoice_${safeNo}.png`);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  renderWaQr();
  renderInvoice();
});
if (document.readyState !== 'loading') {
  renderWaQr();
  renderInvoice();
}
