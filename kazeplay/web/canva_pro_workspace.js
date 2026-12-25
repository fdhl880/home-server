// KazePlay Canva Pro Interactive Visual Canvas Workspace Engine (`web/canva_pro_workspace.js`)
// True Canva Pro direct canvas manipulation: click/drag/resize/rotate, magnetic snap alignment guides,
// grid & zoom, undo/redo history, inline text editing, vector sticker/shape library, multi-photo overlays,
// direct Company Logo drag/resize on canvas, Layers panel, contextual properties toolbar, and filter presets.
// Renders selection UI on a separate overlay canvas so handles NEVER leak into HD PNG/PDF/PPTX/SVG exports!

(function (root) {
  const KazeCanvaPro = (function () {
    let layers = [];
    let selectedId = null;
    let undoStack = [];
    let redoStack = [];
    let zoomPct = 100;
    let showGrid = false;
    let snapEnabled = true;
    let canvasFilter = 'none';
    let activeSnapLines = []; // { axis: 'x'|'y', pos: 0..1 }
    let dragState = null;
    let onChangeCb = null;
    let getLogoInfoCb = null;
    let updateLogoCb = null;
    let boundCanvas = null;
    let boundOverlay = null;
    let idSeq = 1;
    const imgCache = new Map();

    const FILTERS = {
      none: { label: 'Original (Asli)', css: 'none' },
      warm: { label: '35mm Warm Film', css: 'sepia(0.16) saturate(1.14) contrast(1.04) brightness(1.02)' },
      bw: { label: 'Monochrome Noir', css: 'grayscale(1) contrast(1.18) brightness(1.02)' },
      contrast: { label: 'Editorial Punch', css: 'contrast(1.20) saturate(1.12)' },
      matte: { label: 'Kinfolk Matte', css: 'contrast(0.92) brightness(1.06) saturate(0.84) sepia(0.08)' },
      golden: { label: 'Golden Hour', css: 'sepia(0.24) saturate(1.24) brightness(1.03) hue-rotate(-6deg)' },
    };

    const ELEMENT_PRESETS = [
      // Curated Commerce & Editorial Badges (Indonesian market bestsellers, luxury museum palette)
      { id: 'b_diskon', group: 'badge', label: 'DISKON 50%', previewBg: '#B91C1C', previewFg: '#FAF9F6', layer: { type: 'badge', text: 'DISKON 50%', cx: 0.78, cy: 0.22, w: 0.28, h: 0.082, bgColor: '#B91C1C', color: '#FAF9F6', borderColor: '#FDE68A', borderW: 2, radius: 99, font: 'JetBrains Mono', fontSize: 28, bold: true, rot: -6 } },
      { id: 'b_best', group: 'badge', label: 'BEST SELLER', previewBg: '#0E0E10', previewFg: '#D4B886', layer: { type: 'badge', text: '★ BEST SELLER', cx: 0.24, cy: 0.22, w: 0.30, h: 0.078, bgColor: '#0E0E10', color: '#D4B886', borderColor: '#D4B886', borderW: 2, radius: 99, font: 'JetBrains Mono', fontSize: 24, bold: true, rot: 0 } },
      { id: 'b_halal', group: 'badge', label: '100% HALAL', previewBg: '#113A2A', previewFg: '#E6D3A3', layer: { type: 'badge', text: '✦ 100% HALAL', cx: 0.80, cy: 0.19, w: 0.26, h: 0.074, bgColor: '#113A2A', color: '#FAF4E4', borderColor: '#D4B886', borderW: 2, radius: 99, font: 'JetBrains Mono', fontSize: 23, bold: true, rot: 0 } },
      { id: 'b_new', group: 'badge', label: 'NEW ARRIVAL', previewBg: '#FAF9F6', previewFg: '#0E0E10', layer: { type: 'badge', text: 'NEW ARRIVAL', cx: 0.25, cy: 0.20, w: 0.28, h: 0.072, bgColor: '#FAF9F6', color: '#0E0E10', borderColor: '#0E0E10', borderW: 2, radius: 4, font: 'JetBrains Mono', fontSize: 24, bold: true, rot: 0 } },
      { id: 'b_ongkir', group: 'badge', label: 'FREE ONGKIR', previewBg: '#9A7640', previewFg: '#FAF9F6', layer: { type: 'badge', text: 'FREE ONGKIR', cx: 0.76, cy: 0.28, w: 0.28, h: 0.076, bgColor: '#9A7640', color: '#FAF9F6', borderColor: '#FAF4E4', borderW: 1.5, radius: 99, font: 'JetBrains Mono', fontSize: 24, bold: true, rot: 4 } },
      { id: 'b_limited', group: 'badge', label: 'LIMITED', previewBg: '#1C1917', previewFg: '#FAF4E4', layer: { type: 'badge', text: 'LIMITED EDITION', cx: 0.50, cy: 0.20, w: 0.34, h: 0.072, bgColor: '#1C1917', color: '#FAF4E4', borderColor: '#D4B886', borderW: 1.8, radius: 0, font: 'JetBrains Mono', fontSize: 22, bold: true, rot: 0 } },
      { id: 'b_openpo', group: 'badge', label: 'OPEN PO', previewBg: '#7C2D12', previewFg: '#FEF3C7', layer: { type: 'badge', text: 'OPEN PRE-ORDER', cx: 0.74, cy: 0.24, w: 0.32, h: 0.076, bgColor: '#7C2D12', color: '#FEF3C7', borderColor: '#F59E0B', borderW: 2, radius: 99, font: 'JetBrains Mono', fontSize: 23, bold: true, rot: -4 } },
      { id: 'b_rating', group: 'badge', label: '★ 4.9 / 5.0', previewBg: '#D4B886', previewFg: '#0E0E10', layer: { type: 'badge', text: '★★★★★ 4.9', cx: 0.24, cy: 0.80, w: 0.28, h: 0.074, bgColor: '#D4B886', color: '#0E0E10', borderColor: '#0E0E10', borderW: 1.5, radius: 99, font: 'JetBrains Mono', fontSize: 23, bold: true, rot: 0 } },

      // Curated Vector Shapes, Frames & Museum Emblems
      { id: 's_rect', group: 'shape', label: 'Kotak Solid', icon: '■', layer: { type: 'shape', shape: 'rect', cx: 0.50, cy: 0.50, w: 0.36, h: 0.16, bgColor: '#0E0E10', borderColor: '#D4B886', borderW: 2, radius: 0, opacity: 0.86, rot: 0 } },
      { id: 's_round', group: 'shape', label: 'Kartu Glass', icon: '▢', layer: { type: 'shape', shape: 'roundRect', cx: 0.50, cy: 0.52, w: 0.44, h: 0.20, bgColor: '#0E0E10', borderColor: '#D4B886', borderW: 2, radius: 18, opacity: 0.78, rot: 0 } },
      { id: 's_circle', group: 'shape', label: 'Lingkaran', icon: '●', layer: { type: 'shape', shape: 'ellipse', cx: 0.76, cy: 0.28, w: 0.22, h: 0.22, bgColor: '#D4B886', borderColor: '#FAF9F6', borderW: 2, opacity: 0.92, rot: 0 } },
      { id: 's_frame', group: 'shape', label: 'Bingkai Emas', icon: '⬚', layer: { type: 'shape', shape: 'frame', cx: 0.50, cy: 0.50, w: 0.86, h: 0.86, bgColor: '', borderColor: '#D4B886', borderW: 3, radius: 0, opacity: 0.9, rot: 0 } },
      { id: 's_star8', group: 'shape', label: 'Bintang 8', icon: '✴', layer: { type: 'shape', shape: 'star8', cx: 0.80, cy: 0.22, w: 0.18, h: 0.18, bgColor: '#D4B886', borderColor: '#FAF4E4', borderW: 1.5, opacity: 0.95, rot: 0 } },
      { id: 's_seal', group: 'shape', label: 'Segel Stempel', icon: '❂', layer: { type: 'shape', shape: 'seal', cx: 0.80, cy: 0.76, w: 0.19, h: 0.19, bgColor: '#991B1B', borderColor: '#FDE68A', borderW: 2.5, opacity: 0.94, rot: -10, text: 'OFFICIAL' } },
      { id: 's_line', group: 'shape', label: 'Garis Emas', icon: '━', layer: { type: 'shape', shape: 'line', cx: 0.50, cy: 0.62, w: 0.52, h: 0.025, bgColor: '#D4B886', borderColor: '#D4B886', borderW: 3, opacity: 0.9, rot: 0 } },
      { id: 's_diamond', group: 'shape', label: 'Berlian', icon: '◆', layer: { type: 'shape', shape: 'diamond', cx: 0.50, cy: 0.32, w: 0.16, h: 0.16, bgColor: '#D4B886', borderColor: '#FAF9F6', borderW: 2, opacity: 0.92, rot: 0 } },
    ];

    function uid() {
      return 'cp_' + (idSeq++) + '_' + Math.random().toString(36).slice(2, 6);
    }

    function cloneState() {
      return JSON.stringify({
        layers: layers.map((l) => ({ ...l })),
        canvasFilter,
        selectedId,
      });
    }

    function pushHistory() {
      const snap = cloneState();
      if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
      undoStack.push(snap);
      if (undoStack.length > 40) undoStack.shift();
      redoStack = [];
      syncToolbarUI();
    }

    function restoreSnap(snap) {
      try {
        const parsed = JSON.parse(snap);
        layers = Array.isArray(parsed.layers) ? parsed.layers : [];
        canvasFilter = parsed.canvasFilter || 'none';
        selectedId = parsed.selectedId || null;
        if (selectedId && selectedId !== '__logo__' && !layers.some((l) => l.id === selectedId)) {
          selectedId = null;
        }
        const fSel = document.getElementById('cpFilterSelect');
        if (fSel) fSel.value = canvasFilter;
        emitChange();
      } catch (_) {}
    }

    function undo() {
      if (undoStack.length <= 1) return;
      const cur = undoStack.pop();
      redoStack.push(cur);
      restoreSnap(undoStack[undoStack.length - 1]);
    }

    function redo() {
      if (!redoStack.length) return;
      const nxt = redoStack.pop();
      undoStack.push(nxt);
      restoreSnap(nxt);
    }

    function resetAll(silent) {
      layers = [];
      selectedId = null;
      canvasFilter = 'none';
      zoomPct = 100;
      activeSnapLines = [];
      undoStack = [cloneState()];
      redoStack = [];
      const fSel = document.getElementById('cpFilterSelect');
      if (fSel) fSel.value = 'none';
      applyZoomTransform();
      if (!silent) emitChange();
      else {
        syncToolbarUI();
        renderLayersPanel();
        renderPropsBar();
        drawOverlay();
      }
    }

    function getLayers() {
      return layers.map((l) => ({ ...l }));
    }

    function getFilterCss() {
      return (FILTERS[canvasFilter] && FILTERS[canvasFilter].css) || 'none';
    }

    function getFilterKey() {
      return canvasFilter;
    }

    function setFilter(key) {
      canvasFilter = FILTERS[key] ? key : 'none';
      pushHistory();
      emitChange();
    }

    function setZoom(pct) {
      zoomPct = Math.max(55, Math.min(150, Math.round(pct)));
      applyZoomTransform();
      syncToolbarUI();
    }

    function applyZoomTransform() {
      const box = document.getElementById('cpCanvasStageBox');
      if (!box) return;
      const scale = zoomPct / 100;
      box.style.transform = scale === 1 ? '' : `scale(${scale})`;
      box.style.transformOrigin = 'top center';
    }

    function toggleGrid() {
      showGrid = !showGrid;
      syncToolbarUI();
      drawOverlay();
    }

    function toggleSnap() {
      snapEnabled = !snapEnabled;
      syncToolbarUI();
    }

    function getSelectedLayer() {
      if (!selectedId || selectedId === '__logo__') return null;
      return layers.find((l) => l.id === selectedId) || null;
    }

    function selectLayer(id) {
      selectedId = id || null;
      renderLayersPanel();
      renderPropsBar();
      drawOverlay();
    }

    function addTextLayer(variant) {
      const n = layers.filter((l) => l.type === 'text').length;
      const off = (n % 4) * 0.035;
      let item;
      if (variant === 'heading') {
        item = {
          id: uid(), type: 'text', label: 'Heading Teks',
          text: 'Judul Tambahan', cx: 0.50, cy: 0.34 + off, w: 0.62, h: 0.11,
          font: 'Instrument Serif', fontSize: 64, bold: false, italic: true, align: 'center',
          color: '#FAF9F6', bgColor: '', radius: 8, opacity: 1, rot: 0, locked: false, hidden: false,
        };
      } else if (variant === 'pill') {
        item = {
          id: uid(), type: 'badge', label: 'Label Harga',
          text: 'MULAI RP 49.000', cx: 0.50, cy: 0.72 + off, w: 0.36, h: 0.078,
          font: 'JetBrains Mono', fontSize: 26, bold: true, italic: false, align: 'center',
          color: '#0E0E10', bgColor: '#D4B886', borderColor: '#FAF9F6', borderW: 1.5, radius: 99, opacity: 1, rot: 0, locked: false, hidden: false,
        };
      } else {
        item = {
          id: uid(), type: 'text', label: 'Sub-Judul Teks',
          text: 'Tulis info promo, alamat, atau catatan di sini', cx: 0.50, cy: 0.50 + off, w: 0.66, h: 0.085,
          font: 'Plus Jakarta Sans', fontSize: 28, bold: true, italic: false, align: 'center',
          color: '#FAF9F6', bgColor: 'rgba(14,14,16,0.68)', radius: 8, opacity: 1, rot: 0, locked: false, hidden: false,
        };
      }
      layers.push(item);
      selectedId = item.id;
      pushHistory();
      emitChange();
    }

    function addPresetElement(presetId) {
      const p = ELEMENT_PRESETS.find((x) => x.id === presetId);
      if (!p) return;
      const n = layers.length;
      const jitter = ((n % 5) - 2) * 0.025;
      const item = {
        id: uid(),
        label: p.label,
        opacity: 1,
        locked: false,
        hidden: false,
        align: 'center',
        italic: false,
        ...p.layer,
        cx: Math.max(0.16, Math.min(0.84, (p.layer.cx || 0.5) + jitter)),
        cy: Math.max(0.14, Math.min(0.86, (p.layer.cy || 0.5) + jitter)),
      };
      layers.push(item);
      selectedId = item.id;
      pushHistory();
      emitChange();
    }

    function addImageLayer(dataUrl, fileName, mask) {
      if (!dataUrl) return;
      const im = new Image();
      im.onload = () => {
        imgCache.set(dataUrl, im);
        const ratio = (im.naturalWidth || 1) / (im.naturalHeight || 1);
        const baseW = ratio >= 1 ? 0.34 : 0.26;
        const baseH = Math.max(0.14, Math.min(0.46, baseW / ratio));
        const item = {
          id: uid(),
          type: 'image',
          label: (fileName || 'Foto Tambahan').slice(0, 22),
          imgDataUrl: dataUrl,
          mask: mask || 'rect', // rect | rounded | circle | arch
          cx: 0.50, cy: 0.48, w: baseW, h: baseH,
          borderColor: '#D4B886', borderW: 2,
          opacity: 1, rot: 0, locked: false, hidden: false,
        };
        layers.push(item);
        selectedId = item.id;
        pushHistory();
        emitChange();
      };
      im.src = dataUrl;
    }

    function updateSelected(patch, recordHistory) {
      const ly = getSelectedLayer();
      if (!ly) return;
      Object.assign(ly, patch);
      if (recordHistory) pushHistory();
      emitChange();
    }

    function duplicateSelected() {
      const ly = getSelectedLayer();
      if (!ly) return;
      const copy = {
        ...ly,
        id: uid(),
        label: `${ly.label || ly.type} (Salinan)`,
        cx: Math.min(0.88, ly.cx + 0.04),
        cy: Math.min(0.88, ly.cy + 0.04),
        locked: false,
      };
      layers.push(copy);
      selectedId = copy.id;
      pushHistory();
      emitChange();
    }

    function deleteLayer(id) {
      const target = id || selectedId;
      if (!target || target === '__logo__') return;
      layers = layers.filter((l) => l.id !== target);
      if (selectedId === target) selectedId = null;
      pushHistory();
      emitChange();
    }

    function moveLayerOrder(id, delta) {
      const idx = layers.findIndex((l) => l.id === id);
      if (idx < 0) return;
      const nxt = idx + delta;
      if (nxt < 0 || nxt >= layers.length) return;
      const [sp] = layers.splice(idx, 1);
      layers.splice(nxt, 0, sp);
      pushHistory();
      emitChange();
    }

    function toggleLockLayer(id) {
      const ly = layers.find((l) => l.id === id);
      if (!ly) return;
      ly.locked = !ly.locked;
      pushHistory();
      emitChange();
    }

    function toggleHideLayer(id) {
      const ly = layers.find((l) => l.id === id);
      if (!ly) return;
      ly.hidden = !ly.hidden;
      pushHistory();
      emitChange();
    }

    // === LAYER RENDERER ONTO EXPORTABLE #studioCanvas (BEFORE WATERMARK MESH!) ===
    function getCachedImage(dataUrl) {
      if (!dataUrl) return null;
      if (imgCache.has(dataUrl)) return imgCache.get(dataUrl);
      const im = new Image();
      im.onload = () => {
        imgCache.set(dataUrl, im);
        if (onChangeCb) onChangeCb();
      };
      im.src = dataUrl;
      return null;
    }

    function wrapCanvasLines(ctx, text, maxW) {
      const out = [];
      String(text || '').split('\n').forEach((para) => {
        const words = para.trim().split(/\s+/).filter(Boolean);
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
      return out.length ? out : [''];
    }

    function drawStar8Path(ctx, rOut, rIn) {
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI) / 8 - Math.PI / 2;
        const r = i % 2 === 0 ? rOut : rIn;
        const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    function drawFreeLayers(ctx, W, H, list) {
      const arr = Array.isArray(list) ? list : layers;
      if (!arr.length) return;
      const sc = Math.min(W, H) / 1080;

      for (const ly of arr) {
        if (ly.hidden) continue;
        const cx = ly.cx * W;
        const cy = ly.cy * H;
        const bw = ly.w * W;
        const bh = ly.h * H;
        const hw = bw / 2;
        const hh = bh / 2;

        ctx.save();
        ctx.globalAlpha = ly.opacity == null ? 1 : Math.max(0.05, Math.min(1, ly.opacity));
        ctx.translate(cx, cy);
        if (ly.rot) ctx.rotate((ly.rot * Math.PI) / 180);

        if (ly.type === 'shape') {
          const sh = ly.shape || 'rect';
          const fill = ly.bgColor || '';
          const stroke = ly.borderColor || '';
          const lw = Math.max(1, (ly.borderW || 2) * sc);
          if (sh === 'ellipse') {
            ctx.beginPath();
            ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
            if (fill) { ctx.fillStyle = fill; ctx.fill(); }
            if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
          } else if (sh === 'diamond') {
            ctx.beginPath();
            ctx.moveTo(0, -hh); ctx.lineTo(hw, 0); ctx.lineTo(0, hh); ctx.lineTo(-hw, 0);
            ctx.closePath();
            if (fill) { ctx.fillStyle = fill; ctx.fill(); }
            if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
          } else if (sh === 'star8') {
            const rad = Math.min(hw, hh);
            drawStar8Path(ctx, rad, rad * 0.44);
            if (fill) { ctx.fillStyle = fill; ctx.fill(); }
            if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
          } else if (sh === 'seal') {
            const rad = Math.min(hw, hh);
            ctx.beginPath();
            const teeth = 24;
            for (let i = 0; i < teeth * 2; i++) {
              const a = (i * Math.PI) / teeth;
              const r = i % 2 === 0 ? rad : rad * 0.88;
              const px = Math.cos(a) * r, py = Math.sin(a) * r;
              if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = fill || '#991B1B';
            ctx.fill();
            ctx.strokeStyle = stroke || '#FDE68A';
            ctx.lineWidth = lw;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, rad * 0.72, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = stroke || '#FAF4E4';
            ctx.font = `700 ${Math.max(10, Math.round(rad * 0.28))}px "JetBrains Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(ly.text || 'OFFICIAL').toUpperCase().slice(0, 12), 0, 1);
          } else if (sh === 'line') {
            ctx.strokeStyle = stroke || fill || '#D4B886';
            ctx.lineWidth = Math.max(2, (ly.borderW || 3) * sc);
            ctx.beginPath();
            ctx.moveTo(-hw, 0); ctx.lineTo(hw, 0);
            ctx.stroke();
            // Architectural diamond midpoint accent
            ctx.fillStyle = stroke || fill || '#D4B886';
            const d = 6 * sc;
            ctx.beginPath();
            ctx.moveTo(0, -d); ctx.lineTo(d, 0); ctx.lineTo(0, d); ctx.lineTo(-d, 0);
            ctx.closePath(); ctx.fill();
          } else {
            const rad = Math.min(hw, hh, (ly.radius || 0) * sc);
            ctx.beginPath();
            ctx.roundRect(-hw, -hh, bw, bh, rad);
            if (fill) { ctx.fillStyle = fill; ctx.fill(); }
            if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
          }
        } else if (ly.type === 'image') {
          const im = getCachedImage(ly.imgDataUrl);
          if (im && im.naturalWidth) {
            const mask = ly.mask || 'rect';
            const makeMaskPath = () => {
              ctx.beginPath();
              if (mask === 'circle') {
                ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
              } else if (mask === 'arch') {
                const ar = hw;
                ctx.moveTo(-hw, hh);
                ctx.lineTo(-hw, -hh + ar);
                ctx.arc(0, -hh + ar, ar, Math.PI, 0, false);
                ctx.lineTo(hw, hh);
                ctx.closePath();
              } else if (mask === 'rounded') {
                ctx.roundRect(-hw, -hh, bw, bh, Math.min(hw, hh, 24 * sc));
              } else {
                ctx.rect(-hw, -hh, bw, bh);
              }
            };
            ctx.save();
            makeMaskPath();
            ctx.clip();
            // Cover-fit inside layer frame
            const ir = im.naturalWidth / im.naturalHeight;
            const br = bw / bh;
            let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
            if (ir > br) { sw = im.naturalHeight * br; sx = (im.naturalWidth - sw) / 2; }
            else { sh = im.naturalWidth / br; sy = (im.naturalHeight - sh) / 2; }
            ctx.drawImage(im, sx, sy, sw, sh, -hw, -hh, bw, bh);
            ctx.restore();
            if (ly.borderColor && (ly.borderW || 0) > 0) {
              makeMaskPath();
              ctx.strokeStyle = ly.borderColor;
              ctx.lineWidth = Math.max(1, ly.borderW * sc);
              ctx.stroke();
            }
          }
        } else {
          // 'text' or 'badge'
          const rad = ly.radius >= 90 ? Math.min(hw, hh) : Math.min(hw, hh, (ly.radius || 0) * sc);
          if (ly.bgColor) {
            ctx.beginPath();
            ctx.roundRect(-hw, -hh, bw, bh, rad);
            ctx.fillStyle = ly.bgColor;
            ctx.fill();
            if (ly.borderColor && (ly.borderW || 0) > 0) {
              ctx.strokeStyle = ly.borderColor;
              ctx.lineWidth = Math.max(1, ly.borderW * sc);
              ctx.stroke();
            }
          }
          const fam = ly.font || 'Plus Jakarta Sans';
          const pxSz = Math.max(12, Math.round((ly.fontSize || 34) * sc));
          const wt = ly.bold ? '700' : '400';
          const it = ly.italic ? 'italic ' : '';
          ctx.font = `${it}${wt} ${pxSz}px "${fam}", Georgia, sans-serif`;
          ctx.fillStyle = ly.color || '#FAF9F6';
          ctx.textBaseline = 'middle';
          const al = ly.align || 'center';
          ctx.textAlign = al;
          const padX = Math.round(14 * sc);
          const lines = wrapCanvasLines(ctx, ly.text || '', Math.max(40, bw - padX * 2));
          const lh = pxSz * 1.16;
          const startY = -((lines.length - 1) * lh) / 2;
          const tx = al === 'left' ? (-hw + padX) : (al === 'right' ? (hw - padX) : 0);
          lines.forEach((ln, i) => {
            ctx.fillText(ln, tx, startY + i * lh + 1);
          });
        }
        ctx.restore();
      }
    }

    // === COMPUTE COMPANY LOGO VIRTUAL INTERACTIVE BOX (DIRECT DRAG & RESIZE ON CANVAS!) ===
    function getLogoBoxPx(W, H) {
      if (!getLogoInfoCb) return null;
      const info = getLogoInfoCb();
      if (!info || !info.hasLogo) return null;
      const pos = String(info.logoPos || 'top-right');
      const isBottom = pos.startsWith('bottom');
      const maxSz = Math.max(40, Math.min(isBottom ? 64 : 180, Number(info.logoSize || 84)));
      const pad = info.logoBadge && info.logoBadge !== 'none' ? (isBottom ? 10 : 14) : 0;
      const r = info.aspect || 1;
      const lw = r >= 1 ? maxSz : maxSz * r;
      const lh = r >= 1 ? maxSz / r : maxSz;
      const boxW = lw + pad * 2;
      const boxH = lh + pad * 2;
      let bx = 1016 - boxW, by = 102;
      if (pos === 'top-left') { bx = 64; by = 102; }
      else if (pos === 'top-center') { bx = (1080 - boxW) / 2; by = 96; }
      else if (pos === 'bottom-right') { bx = 1016 - boxW; by = 994 - boxH; }
      else if (pos === 'bottom-left') { bx = 64; by = 994 - boxH; }
      bx = Math.max(16, Math.min(1064 - boxW, bx + Number(info.logoOffsetX || 0)));
      by = Math.max(16, Math.min(1064 - boxH, by + Number(info.logoOffsetY || 0)));
      const sx = W / 1080, sy = H / 1080;
      return {
        cx: (bx + boxW / 2) * sx,
        cy: (by + boxH / 2) * sy,
        w: boxW * sx,
        h: boxH * sy,
        rot: 0,
      };
    }

    // === OVERLAY CANVAS (SELECTION HANDLES, ROTATION KNOB, MAGNETIC SNAP GUIDES, GRID) ===
    function syncOverlaySize() {
      if (!boundCanvas || !boundOverlay) return;
      if (boundOverlay.width !== boundCanvas.width || boundOverlay.height !== boundCanvas.height) {
        boundOverlay.width = boundCanvas.width;
        boundOverlay.height = boundCanvas.height;
      }
    }

    function drawOverlay() {
      if (!boundCanvas || !boundOverlay) return;
      syncOverlaySize();
      const ctx = boundOverlay.getContext('2d');
      const W = boundOverlay.width;
      const H = boundOverlay.height;
      ctx.clearRect(0, 0, W, H);
      if (!W || !H) return;
      const sc = Math.min(W, H) / 1080;

      // 1. Optional Rule-of-Thirds & Safe Margin Alignment Grid
      if (showGrid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(212,184,134,0.34)';
        ctx.lineWidth = Math.max(1, 1.2 * sc);
        ctx.setLineDash([6 * sc, 6 * sc]);
        [1 / 3, 0.5, 2 / 3].forEach((f) => {
          ctx.beginPath(); ctx.moveTo(W * f, 0); ctx.lineTo(W * f, H); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, H * f); ctx.lineTo(W, H * f); ctx.stroke();
        });
        ctx.strokeStyle = 'rgba(244,63,94,0.36)';
        ctx.strokeRect(W * 0.06, H * 0.06, W * 0.88, H * 0.88);
        ctx.restore();
      }

      // 2. Active Magnetic Snap Guides (Glowing Canva-Pro alignment laser lines!)
      if (activeSnapLines.length) {
        ctx.save();
        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = Math.max(1.5, 2 * sc);
        ctx.setLineDash([7 * sc, 5 * sc]);
        activeSnapLines.forEach((ln) => {
          ctx.beginPath();
          if (ln.axis === 'x') { ctx.moveTo(ln.pos * W, 0); ctx.lineTo(ln.pos * W, H); }
          else { ctx.moveTo(0, ln.pos * H); ctx.lineTo(W, ln.pos * H); }
          ctx.stroke();
        });
        ctx.restore();
      }

      // 3. Selected Layer or Company Logo Bounding Box + Handles
      let box = null;
      let isLogo = false;
      let isLocked = false;
      if (selectedId === '__logo__') {
        box = getLogoBoxPx(W, H);
        isLogo = true;
      } else if (selectedId) {
        const ly = getSelectedLayer();
        if (ly && !ly.hidden) {
          box = { cx: ly.cx * W, cy: ly.cy * H, w: ly.w * W, h: ly.h * H, rot: ly.rot || 0 };
          isLocked = Boolean(ly.locked);
        }
      }
      if (!box) return;

      const hw = box.w / 2;
      const hh = box.h / 2;
      ctx.save();
      ctx.translate(box.cx, box.cy);
      if (box.rot) ctx.rotate((box.rot * Math.PI) / 180);

      // Selection border
      ctx.strokeStyle = isLocked ? '#EF4444' : '#D4B886';
      ctx.lineWidth = Math.max(2, 2.4 * sc);
      if (isLocked) ctx.setLineDash([6 * sc, 4 * sc]);
      ctx.strokeRect(-hw, -hh, box.w, box.h);
      ctx.setLineDash([]);

      // Tag pill at top-left of box
      const tagTxt = isLogo ? 'LOGO (GESER / RESIZE)' : (isLocked ? '🔒 TERKUNCI' : `${Math.round(box.rot)}°`);
      if (isLogo || isLocked || (dragState && dragState.mode === 'rotate')) {
        ctx.font = `700 ${Math.max(10, Math.round(13 * sc))}px "JetBrains Mono", monospace`;
        const tw = ctx.measureText(tagTxt).width + 14 * sc;
        const th = 22 * sc;
        ctx.fillStyle = '#0E0E10';
        ctx.fillRect(-hw, -hh - th - 6 * sc, tw, th);
        ctx.strokeStyle = '#D4B886';
        ctx.lineWidth = 1;
        ctx.strokeRect(-hw, -hh - th - 6 * sc, tw, th);
        ctx.fillStyle = '#FAF9F6';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(tagTxt, -hw + 7 * sc, -hh - th / 2 - 6 * sc);
      }

      if (!isLocked) {
        const hs = Math.max(10, 14 * sc);
        const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
        corners.forEach(([cx0, cy0]) => {
          ctx.fillStyle = '#FAF9F6';
          ctx.strokeStyle = '#0E0E10';
          ctx.lineWidth = Math.max(1.8, 2.2 * sc);
          ctx.fillRect(cx0 - hs / 2, cy0 - hs / 2, hs, hs);
          ctx.strokeRect(cx0 - hs / 2, cy0 - hs / 2, hs, hs);
        });

        // Side resize pills (for non-logo layers)
        if (!isLogo) {
          const ph = Math.min(hh * 0.7, 22 * sc);
          const pw = Math.max(5, 7 * sc);
          [[-hw, 0], [hw, 0]].forEach(([sx0, sy0]) => {
            ctx.fillStyle = '#FAF9F6';
            ctx.strokeStyle = '#0E0E10';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(sx0 - pw / 2, sy0 - ph / 2, pw, ph, 4);
            ctx.fill(); ctx.stroke();
          });

          // Rotation knob on top stem
          const stemLen = Math.max(26, 36 * sc);
          ctx.strokeStyle = '#D4B886';
          ctx.lineWidth = Math.max(1.8, 2.2 * sc);
          ctx.beginPath(); ctx.moveTo(0, -hh); ctx.lineTo(0, -hh - stemLen); ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -hh - stemLen, Math.max(8, 11 * sc), 0, Math.PI * 2);
          ctx.fillStyle = '#0E0E10';
          ctx.fill();
          ctx.strokeStyle = '#D4B886';
          ctx.stroke();
          // Tiny rotate icon dot
          ctx.beginPath();
          ctx.arc(0, -hh - stemLen, Math.max(2.5, 3.5 * sc), 0, Math.PI * 2);
          ctx.fillStyle = '#D4B886';
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // === POINTER INTERACTION (DRAG / RESIZE / ROTATE / DOUBLE-CLICK INLINE TEXT EDIT) ===
    function clientToCanvasPx(e) {
      const rect = boundOverlay.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: ((e.clientX - rect.left) / rect.width) * boundOverlay.width,
        y: ((e.clientY - rect.top) / rect.height) * boundOverlay.height,
      };
    }

    function toLocal(px, py, cx, cy, rotDeg) {
      const dx = px - cx, dy = py - cy;
      const rad = -((rotDeg || 0) * Math.PI) / 180;
      const c = Math.cos(rad), s = Math.sin(rad);
      return { x: dx * c - dy * s, y: dx * s + dy * c };
    }

    function hitTestHandles(px, py, W, H) {
      const sc = Math.min(W, H) / 1080;
      const hitR = Math.max(18, 24 * sc);
      if (selectedId === '__logo__') {
        const box = getLogoBoxPx(W, H);
        if (!box) return null;
        const loc = toLocal(px, py, box.cx, box.cy, 0);
        const hw = box.w / 2, hh = box.h / 2;
        const corners = [['tl', -hw, -hh], ['tr', hw, -hh], ['br', hw, hh], ['bl', -hw, hh]];
        for (const [key, cx0, cy0] of corners) {
          if (Math.hypot(loc.x - cx0, loc.y - cy0) <= hitR) return { mode: 'logo-resize', handle: key, box };
        }
        return null;
      }
      const ly = getSelectedLayer();
      if (!ly || ly.hidden || ly.locked) return null;
      const cx = ly.cx * W, cy = ly.cy * H, hw = (ly.w * W) / 2, hh = (ly.h * H) / 2;
      const loc = toLocal(px, py, cx, cy, ly.rot || 0);
      const stemLen = Math.max(26, 36 * sc);
      if (Math.hypot(loc.x, loc.y - (-hh - stemLen)) <= hitR * 1.1) {
        return { mode: 'rotate', layer: ly };
      }
      const corners = [['tl', -hw, -hh], ['tr', hw, -hh], ['br', hw, hh], ['bl', -hw, hh]];
      for (const [key, cx0, cy0] of corners) {
        if (Math.hypot(loc.x - cx0, loc.y - cy0) <= hitR) return { mode: 'resize', handle: key, layer: ly };
      }
      if (Math.hypot(loc.x - (-hw), loc.y) <= hitR) return { mode: 'resize-x', handle: 'ml', layer: ly };
      if (Math.hypot(loc.x - hw, loc.y) <= hitR) return { mode: 'resize-x', handle: 'mr', layer: ly };
      return null;
    }

    function hitTestBody(px, py, W, H) {
      for (let i = layers.length - 1; i >= 0; i--) {
        const ly = layers[i];
        if (ly.hidden) continue;
        const loc = toLocal(px, py, ly.cx * W, ly.cy * H, ly.rot || 0);
        const hw = Math.max(22, (ly.w * W) / 2), hh = Math.max(22, (ly.h * H) / 2);
        if (Math.abs(loc.x) <= hw && Math.abs(loc.y) <= hh) return { kind: 'layer', layer: ly };
      }
      const lbox = getLogoBoxPx(W, H);
      if (lbox) {
        if (Math.abs(px - lbox.cx) <= lbox.w / 2 + 8 && Math.abs(py - lbox.cy) <= lbox.h / 2 + 8) {
          return { kind: 'logo', box: lbox };
        }
      }
      return null;
    }

    function openInlineTextEditor(ly) {
      if (!ly || (ly.type !== 'text' && ly.type !== 'badge')) return;
      const box = document.getElementById('cpCanvasStageBox');
      if (!box || !boundOverlay) return;
      closeInlineTextEditor();
      const ta = document.createElement('textarea');
      ta.id = 'cpInlineEdit';
      ta.className = 'cp-inline-edit';
      ta.value = ly.text || '';
      const z = Math.max(0.5, zoomPct / 100);
      const rect = boundOverlay.getBoundingClientRect();
      const boxRect = box.getBoundingClientRect();
      const rw = rect.width / z;
      const rh = rect.height / z;
      const wPx = Math.max(150, ly.w * rw);
      const hPx = Math.max(44, ly.h * rh);
      const leftPx = ((rect.left - boxRect.left) / z) + ly.cx * rw - wPx / 2;
      const topPx = ((rect.top - boxRect.top) / z) + ly.cy * rh - hPx / 2;
      ta.style.left = `${Math.max(6, leftPx)}px`;
      ta.style.top = `${Math.max(6, topPx)}px`;
      ta.style.width = `${Math.min(rw - 12, wPx)}px`;
      ta.style.minHeight = `${hPx}px`;
      ta.oninput = () => {
        ly.text = ta.value;
        emitChange();
      };
      const finish = () => {
        if (!ta.parentNode) return;
        ly.text = ta.value;
        ta.remove();
        pushHistory();
        emitChange();
      };
      ta.onblur = finish;
      ta.onkeydown = (ev) => {
        if (ev.key === 'Escape' || (ev.key === 'Enter' && (ev.ctrlKey || ly.type === 'badge'))) {
          ev.preventDefault();
          finish();
        }
      };
      box.appendChild(ta);
      ta.focus();
      ta.select();
    }

    function closeInlineTextEditor() {
      const old = document.getElementById('cpInlineEdit');
      if (old) old.remove();
    }

    function handlePointerDown(e) {
      if (e.button === 2) return;
      closeInlineTextEditor();
      const W = boundOverlay.width, H = boundOverlay.height;
      const pt = clientToCanvasPx(e);

      const hHit = hitTestHandles(pt.x, pt.y, W, H);
      if (hHit) {
        e.preventDefault();
        boundOverlay.setPointerCapture(e.pointerId);
        if (hHit.mode === 'logo-resize') {
          const info = getLogoInfoCb ? getLogoInfoCb() : {};
          dragState = {
            mode: 'logo-resize',
            startX: pt.x, startY: pt.y,
            initSize: Number(info.logoSize || 84),
            center: { x: hHit.box.cx, y: hHit.box.cy },
            initDist: Math.max(20, Math.hypot(pt.x - hHit.box.cx, pt.y - hHit.box.cy)),
          };
        } else {
          const ly = hHit.layer;
          dragState = {
            mode: hHit.mode,
            handle: hHit.handle,
            layer: ly,
            startX: pt.x, startY: pt.y,
            initCx: ly.cx, initCy: ly.cy, initW: ly.w, initH: ly.h,
            initFontSize: ly.fontSize || 32,
            initRot: ly.rot || 0,
            startAng: Math.atan2(pt.y - ly.cy * H, pt.x - ly.cx * W),
            moved: false,
          };
        }
        return;
      }

      const bHit = hitTestBody(pt.x, pt.y, W, H);
      if (bHit) {
        e.preventDefault();
        boundOverlay.setPointerCapture(e.pointerId);
        if (bHit.kind === 'logo') {
          selectedId = '__logo__';
          const info = getLogoInfoCb ? getLogoInfoCb() : {};
          dragState = {
            mode: 'logo-move',
            startX: pt.x, startY: pt.y,
            initOffX: Number(info.logoOffsetX || 0),
            initOffY: Number(info.logoOffsetY || 0),
            moved: false,
          };
          renderLayersPanel();
          renderPropsBar();
          drawOverlay();
        } else {
          const ly = bHit.layer;
          selectedId = ly.id;
          if (!ly.locked) {
            dragState = {
              mode: 'move',
              layer: ly,
              startX: pt.x, startY: pt.y,
              initCx: ly.cx, initCy: ly.cy,
              moved: false,
            };
          }
          renderLayersPanel();
          renderPropsBar();
          drawOverlay();
        }
      } else {
        if (selectedId) {
          selectedId = null;
          renderLayersPanel();
          renderPropsBar();
          drawOverlay();
        }
      }
    }

    function handlePointerMove(e) {
      if (!boundOverlay) return;
      const W = boundOverlay.width, H = boundOverlay.height;
      const pt = clientToCanvasPx(e);

      if (!dragState) {
        const hHit = hitTestHandles(pt.x, pt.y, W, H);
        if (hHit) {
          boundOverlay.style.cursor = hHit.mode === 'rotate' ? 'grab' : (hHit.mode === 'resize-x' ? 'ew-resize' : 'nwse-resize');
        } else {
          const bHit = hitTestBody(pt.x, pt.y, W, H);
          boundOverlay.style.cursor = bHit ? 'move' : 'default';
        }
        return;
      }

      e.preventDefault();
      activeSnapLines = [];

      if (dragState.mode === 'logo-move') {
        const dx = ((pt.x - dragState.startX) / W) * 1080;
        const dy = ((pt.y - dragState.startY) / H) * 1080;
        dragState.moved = true;
        if (updateLogoCb) {
          updateLogoCb({
            logoOffsetX: Math.max(-180, Math.min(180, Math.round(dragState.initOffX + dx))),
            logoOffsetY: Math.max(-180, Math.min(180, Math.round(dragState.initOffY + dy))),
          });
        }
        drawOverlay();
        return;
      }

      if (dragState.mode === 'logo-resize') {
        const dist = Math.hypot(pt.x - dragState.center.x, pt.y - dragState.center.y);
        const ratio = dist / dragState.initDist;
        const newSize = Math.max(44, Math.min(168, Math.round(dragState.initSize * ratio)));
        dragState.moved = true;
        if (updateLogoCb) updateLogoCb({ logoSize: newSize });
        drawOverlay();
        return;
      }

      const ly = dragState.layer;
      if (dragState.mode === 'move') {
        let ncx = dragState.initCx + (pt.x - dragState.startX) / W;
        let ncy = dragState.initCy + (pt.y - dragState.startY) / H;
        ncx = Math.max(0.04, Math.min(0.96, ncx));
        ncy = Math.max(0.04, Math.min(0.96, ncy));

        // Magnetic Alignment Snap Guides
        if (snapEnabled) {
          const tol = 0.015;
          const xTargets = [0.5, 0.06 + ly.w / 2, 0.94 - ly.w / 2];
          const yTargets = [0.5, 0.06 + ly.h / 2, 0.94 - ly.h / 2];
          layers.forEach((other) => {
            if (other.id !== ly.id && !other.hidden) {
              xTargets.push(other.cx);
              yTargets.push(other.cy);
            }
          });
          for (const tx of xTargets) {
            if (Math.abs(ncx - tx) < tol) {
              ncx = tx;
              const guideX = tx === 0.5 ? 0.5 : (tx === 0.06 + ly.w / 2 ? 0.06 : (tx === 0.94 - ly.w / 2 ? 0.94 : tx));
              activeSnapLines.push({ axis: 'x', pos: guideX });
              break;
            }
          }
          for (const ty of yTargets) {
            if (Math.abs(ncy - ty) < tol) {
              ncy = ty;
              const guideY = ty === 0.5 ? 0.5 : (ty === 0.06 + ly.h / 2 ? 0.06 : (ty === 0.94 - ly.h / 2 ? 0.94 : ty));
              activeSnapLines.push({ axis: 'y', pos: guideY });
              break;
            }
          }
        }
        ly.cx = ncx;
        ly.cy = ncy;
        dragState.moved = true;
        emitChange(true);
      } else if (dragState.mode === 'resize') {
        const cxPx = ly.cx * W, cyPx = ly.cy * H;
        const initDist = Math.max(16, Math.hypot(dragState.startX - cxPx, dragState.startY - cyPx));
        const curDist = Math.max(16, Math.hypot(pt.x - cxPx, pt.y - cyPx));
        const factor = Math.max(0.25, Math.min(3.2, curDist / initDist));
        ly.w = Math.max(0.08, Math.min(0.96, dragState.initW * factor));
        ly.h = Math.max(0.03, Math.min(0.96, dragState.initH * factor));
        if (ly.type === 'text' || ly.type === 'badge') {
          ly.fontSize = Math.max(14, Math.min(132, Math.round(dragState.initFontSize * factor)));
        }
        dragState.moved = true;
        emitChange(true);
      } else if (dragState.mode === 'resize-x') {
        const loc = toLocal(pt.x, pt.y, ly.cx * W, ly.cy * H, ly.rot || 0);
        ly.w = Math.max(0.10, Math.min(0.96, (Math.abs(loc.x) * 2) / W));
        dragState.moved = true;
        emitChange(true);
      } else if (dragState.mode === 'rotate') {
        const curAng = Math.atan2(pt.y - ly.cy * H, pt.x - ly.cx * W);
        let deg = dragState.initRot + ((curAng - dragState.startAng) * 180) / Math.PI;
        // Normalize -180..180
        while (deg > 180) deg -= 360;
        while (deg < -180) deg += 360;
        if (snapEnabled) {
          const snapped = Math.round(deg / 45) * 45;
          if (Math.abs(deg - snapped) < 4.5) deg = snapped;
        }
        ly.rot = Math.round(deg);
        dragState.moved = true;
        emitChange(true);
      }
    }

    function handlePointerUp(e) {
      if (!dragState) return;
      const wasMoved = dragState.moved;
      const wasLayer = dragState.mode !== 'logo-move' && dragState.mode !== 'logo-resize';
      try { boundOverlay.releasePointerCapture(e.pointerId); } catch (_) {}
      dragState = null;
      activeSnapLines = [];
      if (wasMoved && wasLayer) pushHistory();
      renderPropsBar();
      drawOverlay();
    }

    function handleDblClick(e) {
      const W = boundOverlay.width, H = boundOverlay.height;
      const pt = clientToCanvasPx(e);
      const bHit = hitTestBody(pt.x, pt.y, W, H);
      if (bHit && bHit.kind === 'layer' && !bHit.layer.locked && (bHit.layer.type === 'text' || bHit.layer.type === 'badge')) {
        selectedId = bHit.layer.id;
        openInlineTextEditor(bHit.layer);
      } else {
        const qt = document.getElementById('cpQuickTitle');
        if (qt) { qt.focus(); qt.select(); }
      }
    }

    function handleKeyDown(e) {
      const modal = document.getElementById('studioModal');
      if (!modal || !modal.classList.contains('open')) return;
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      const inInput = tag === 'input' || tag === 'textarea' || tag === 'select';

      if ((e.ctrlKey || e.metaKey) && !inInput) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
        if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) { e.preventDefault(); redo(); return; }
        if (e.key.toLowerCase() === 'd' && selectedId && selectedId !== '__logo__') { e.preventDefault(); duplicateSelected(); return; }
      }
      if (inInput) return;
      if (e.key === 'Escape') {
        selectedId = null; renderLayersPanel(); renderPropsBar(); drawOverlay();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && selectedId !== '__logo__') {
        e.preventDefault(); deleteLayer(selectedId);
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedId && selectedId !== '__logo__') {
        const ly = getSelectedLayer();
        if (!ly || ly.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 0.018 : 0.004;
        if (e.key === 'ArrowLeft') ly.cx = Math.max(0.04, ly.cx - step);
        if (e.key === 'ArrowRight') ly.cx = Math.min(0.96, ly.cx + step);
        if (e.key === 'ArrowUp') ly.cy = Math.max(0.04, ly.cy - step);
        if (e.key === 'ArrowDown') ly.cy = Math.min(0.96, ly.cy + step);
        emitChange();
      }
    }

    // === UI RENDERERS (ELEMENTS GRID, LAYERS PANEL, CONTEXTUAL PROPERTIES BAR, TOPBAR) ===
    function renderElementLibrary() {
      const bMount = document.getElementById('cpBadgeGrid');
      const sMount = document.getElementById('cpShapeGrid');
      if (bMount) {
        bMount.innerHTML = ELEMENT_PRESETS.filter((p) => p.group === 'badge').map((p) => (
          `<button type="button" class="cp-elem-btn badge-pill" style="background:${p.previewBg};color:${p.previewFg};" onclick="KazeCanvaPro.addPresetElement('${p.id}')">${p.label}</button>`
        )).join('');
      }
      if (sMount) {
        sMount.innerHTML = ELEMENT_PRESETS.filter((p) => p.group === 'shape').map((p) => (
          `<button type="button" class="cp-elem-btn shape-tile" onclick="KazeCanvaPro.addPresetElement('${p.id}')"><span class="cp-elem-ico">${p.icon}</span><span>${p.label}</span></button>`
        )).join('');
      }
    }

    function renderLayersPanel() {
      const mount = document.getElementById('cpLayersList');
      const badge = document.getElementById('cpLayerCountBadge');
      if (badge) badge.textContent = String(layers.length);
      if (!mount) return;
      if (!layers.length) {
        mount.innerHTML = `<div class="cp-empty-note">Belum ada elemen tambahan.<br><span style="color:#d4b886;">Klik tab <strong>Teks</strong>, <strong>Elemen</strong>, atau <strong>Foto</strong> untuk menambah layer bebas, lalu geser &amp; putar langsung di kanvas!</span></div>`;
        return;
      }
      const rows = [];
      for (let i = layers.length - 1; i >= 0; i--) {
        const ly = layers[i];
        const active = ly.id === selectedId ? 'active' : '';
        const icon = ly.type === 'text' ? 'Aa' : (ly.type === 'badge' ? '◈' : (ly.type === 'image' ? '▣' : '◆'));
        const name = (ly.text || ly.label || ly.type).replace(/</g, '&lt;').slice(0, 22);
        rows.push(`
          <div class="cp-layer-item ${active} ${ly.hidden ? 'is-hidden' : ''}" onclick="KazeCanvaPro.selectLayer('${ly.id}')">
            <span class="cp-layer-ico">${icon}</span>
            <span class="cp-layer-name">${name}</span>
            <div class="cp-layer-acts" onclick="event.stopPropagation()">
              <button type="button" title="Naikkan Layer" onclick="KazeCanvaPro.moveLayerOrder('${ly.id}', 1)">↑</button>
              <button type="button" title="Turunkan Layer" onclick="KazeCanvaPro.moveLayerOrder('${ly.id}', -1)">↓</button>
              <button type="button" title="${ly.locked ? 'Buka Kunci' : 'Kunci Layer'}" onclick="KazeCanvaPro.toggleLockLayer('${ly.id}')">${ly.locked ? '🔒' : '🔓'}</button>
              <button type="button" title="${ly.hidden ? 'Tampilkan' : 'Sembunyikan'}" onclick="KazeCanvaPro.toggleHideLayer('${ly.id}')">${ly.hidden ? '🚫' : '👁'}</button>
              <button type="button" title="Hapus" class="danger" onclick="KazeCanvaPro.deleteLayer('${ly.id}')">×</button>
            </div>
          </div>
        `);
      }
      rows.push(`<div class="cp-layer-item base-art"><span class="cp-layer-ico">✦</span><span class="cp-layer-name">Desain Master KazePlay (Dasar)</span><span class="mono" style="font-size:9px;color:#9e9b95;">BASE</span></div>`);
      mount.innerHTML = rows.join('');
    }

    function renderPropsBar() {
      const bar = document.getElementById('cpPropsBar');
      if (!bar) return;
      if (selectedId === '__logo__') {
        const info = getLogoInfoCb ? getLogoInfoCb() : {};
        bar.innerHTML = `
          <span class="cp-prop-tag">LOGO PERUSAHAAN</span>
          <label class="cp-prop-lbl">Ukuran <input type="range" min="44" max="168" value="${info.logoSize || 84}" oninput="KazeCanvaPro._setLogoFromBar('logoSize', Number(this.value))" /></label>
          <button type="button" class="cp-tb-btn" onclick="KazeCanvaPro._setLogoFromBar('reset', 0)">Reset Posisi</button>
          <span class="mono" style="font-size:10px;color:#9e9b95;">Tarik langsung logo atau sudutnya di kanvas!</span>
        `;
        bar.classList.add('has-sel');
        return;
      }
      const ly = getSelectedLayer();
      if (!ly) {
        const titleEl = document.getElementById('edTitle');
        const curTitle = String((titleEl && titleEl.value) || '').replace(/\n/g, ' ').replace(/"/g, '&quot;');
        bar.innerHTML = `
          <span class="cp-prop-tag">TEMPLATE</span>
          <input type="text" id="cpQuickTitle" class="cp-prop-txt" style="width:175px !important;flex:1 1 140px;" value="${curTitle}" placeholder="Edit judul utama template..." oninput="const t=document.getElementById('edTitle');if(t){t.value=this.value;if(window.rerenderStudioCanvas)rerenderStudioCanvas();}" />
          <button type="button" class="cp-tb-btn" onclick="KazeCanvaPro.addTextLayer('heading')">+ Teks</button>
          <button type="button" class="cp-tb-btn" onclick="if(window.setStudioTab)setStudioTab('elements')">+ Stiker</button>
          <button type="button" class="cp-tb-btn" onclick="if(window.setStudioTab)setStudioTab('photo')">+ Foto</button>
          <button type="button" class="cp-tb-btn" onclick="if(window.setStudioTab)setStudioTab('brand')">+ Logo/QR</button>
        `;
        bar.classList.remove('has-sel');
        return;
      }
      const safeVal = String(ly.text || '').replace(/"/g, '&quot;');
      const isTextLike = ly.type === 'text' || ly.type === 'badge';
      const isImg = ly.type === 'image';
      const parts = [];
      parts.push(`<span class="cp-prop-tag">${ly.type.toUpperCase()}</span>`);
      if (isTextLike) {
        parts.push(`<input type="text" class="cp-prop-txt" value="${safeVal}" placeholder="Ketik teks..." oninput="KazeCanvaPro.updateSelected({text: this.value}, false)" onchange="KazeCanvaPro.updateSelected({text: this.value}, true)" />`);
        parts.push(`<select class="cp-prop-sel" onchange="KazeCanvaPro.updateSelected({font: this.value}, true)">
          <option value="Instrument Serif" ${ly.font === 'Instrument Serif' ? 'selected' : ''}>Instrument Serif</option>
          <option value="Plus Jakarta Sans" ${ly.font === 'Plus Jakarta Sans' ? 'selected' : ''}>Jakarta Sans</option>
          <option value="JetBrains Mono" ${ly.font === 'JetBrains Mono' ? 'selected' : ''}>JetBrains Mono</option>
          <option value="Montserrat" ${ly.font === 'Montserrat' ? 'selected' : ''}>Montserrat</option>
        </select>`);
        parts.push(`<button type="button" class="cp-tb-btn ${ly.bold ? 'active' : ''}" title="Tebal" onclick="KazeCanvaPro.updateSelected({bold: !KazeCanvaPro.getSelectedLayer().bold}, true)"><strong>B</strong></button>`);
        parts.push(`<button type="button" class="cp-tb-btn ${ly.italic ? 'active' : ''}" title="Miring" onclick="KazeCanvaPro.updateSelected({italic: !KazeCanvaPro.getSelectedLayer().italic}, true)"><em>I</em></button>`);
        parts.push(`<label class="cp-prop-col" title="Warna Teks">T<input type="color" value="${ly.color && ly.color.startsWith('#') ? ly.color : '#FAF9F6'}" oninput="KazeCanvaPro.updateSelected({color: this.value}, false)" onchange="KazeCanvaPro.updateSelected({color: this.value}, true)" /></label>`);
      }
      if (!isImg) {
        const bgHex = ly.bgColor && ly.bgColor.startsWith('#') ? ly.bgColor : '#0E0E10';
        parts.push(`<label class="cp-prop-col" title="Warna Latar / Fill">BG<input type="color" value="${bgHex}" oninput="KazeCanvaPro.updateSelected({bgColor: this.value}, false)" onchange="KazeCanvaPro.updateSelected({bgColor: this.value}, true)" /></label>`);
        if (ly.type === 'text') {
          parts.push(`<button type="button" class="cp-tb-btn" title="Hapus Latar Teks" onclick="KazeCanvaPro.updateSelected({bgColor: ''}, true)">No BG</button>`);
        }
      }
      if (isImg) {
        parts.push(`<select class="cp-prop-sel" title="Bentuk Masking Foto" onchange="KazeCanvaPro.updateSelected({mask: this.value}, true)">
          <option value="rect" ${ly.mask === 'rect' ? 'selected' : ''}>Mask: Kotak</option>
          <option value="rounded" ${ly.mask === 'rounded' ? 'selected' : ''}>Mask: Rounded</option>
          <option value="circle" ${ly.mask === 'circle' ? 'selected' : ''}>Mask: Lingkaran</option>
          <option value="arch" ${ly.mask === 'arch' ? 'selected' : ''}>Mask: Lengkung Arch</option>
        </select>`);
      }
      parts.push(`<label class="cp-prop-lbl" title="Transparansi">Op <input type="range" min="15" max="100" value="${Math.round((ly.opacity == null ? 1 : ly.opacity) * 100)}" oninput="KazeCanvaPro.updateSelected({opacity: Number(this.value)/100}, false)" onchange="KazeCanvaPro.updateSelected({opacity: Number(this.value)/100}, true)" /></label>`);
      parts.push(`<button type="button" class="cp-tb-btn" title="Putar 0°" onclick="KazeCanvaPro.updateSelected({rot: 0}, true)">${Math.round(ly.rot || 0)}°</button>`);
      parts.push(`<button type="button" class="cp-tb-btn" title="Duplikat (Ctrl+D)" onclick="KazeCanvaPro.duplicateSelected()">❐</button>`);
      parts.push(`<button type="button" class="cp-tb-btn danger" title="Hapus (Del)" onclick="KazeCanvaPro.deleteLayer()">🗑</button>`);
      bar.innerHTML = parts.join('');
      bar.classList.add('has-sel');
    }

    function _setLogoFromBar(key, val) {
      if (!updateLogoCb) return;
      if (key === 'reset') updateLogoCb({ logoOffsetX: 0, logoOffsetY: 0, logoSize: 84 });
      else updateLogoCb({ [key]: val });
      drawOverlay();
    }

    function syncToolbarUI() {
      const uBtn = document.getElementById('cpUndoBtn');
      const rBtn = document.getElementById('cpRedoBtn');
      const zLbl = document.getElementById('cpZoomVal');
      const gBtn = document.getElementById('cpGridBtn');
      const sBtn = document.getElementById('cpSnapBtn');
      if (uBtn) uBtn.disabled = undoStack.length <= 1;
      if (rBtn) rBtn.disabled = redoStack.length === 0;
      if (zLbl) zLbl.textContent = `${zoomPct}%`;
      if (gBtn) gBtn.classList.toggle('active', showGrid);
      if (sBtn) sBtn.classList.toggle('active', snapEnabled);
    }

    let rafPending = false;
    function emitChange(fast) {
      renderLayersPanel();
      if (!fast) renderPropsBar();
      syncToolbarUI();
      if (fast) {
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(() => {
            rafPending = false;
            if (onChangeCb) Promise.resolve(onChangeCb()).then(() => drawOverlay());
            else drawOverlay();
          });
        }
      } else {
        if (onChangeCb) Promise.resolve(onChangeCb()).then(() => drawOverlay());
        else drawOverlay();
      }
    }

    function init(opts) {
      onChangeCb = opts.onChange || null;
      getLogoInfoCb = opts.getLogoInfo || null;
      updateLogoCb = opts.updateLogo || null;
      boundCanvas = document.getElementById('studioCanvas');
      boundOverlay = document.getElementById('studioOverlayCanvas');
      if (boundOverlay && !boundOverlay._cpBound) {
        boundOverlay._cpBound = true;
        boundOverlay.addEventListener('pointerdown', handlePointerDown);
        boundOverlay.addEventListener('pointermove', handlePointerMove);
        boundOverlay.addEventListener('pointerup', handlePointerUp);
        boundOverlay.addEventListener('pointercancel', handlePointerUp);
        boundOverlay.addEventListener('dblclick', handleDblClick);
        boundOverlay.addEventListener('contextmenu', (e) => { e.preventDefault(); return false; });
      }
      if (!window._cpKeyBound) {
        window._cpKeyBound = true;
        window.addEventListener('keydown', handleKeyDown);
      }
      renderElementLibrary();
      resetAll(true);
    }

    return {
      FILTERS,
      ELEMENT_PRESETS,
      init,
      resetAll,
      getLayers,
      getFilterCss,
      getFilterKey,
      setFilter,
      setZoom,
      toggleGrid,
      toggleSnap,
      undo,
      redo,
      selectLayer,
      getSelectedLayer,
      addTextLayer,
      addPresetElement,
      addImageLayer,
      updateSelected,
      duplicateSelected,
      deleteLayer,
      moveLayerOrder,
      toggleLockLayer,
      toggleHideLayer,
      drawFreeLayers,
      drawOverlay,
      _setLogoFromBar,
    };
  })();

  root.KazeCanvaPro = KazeCanvaPro;
  if (typeof module !== 'undefined' && module.exports) module.exports = KazeCanvaPro;
})(typeof window !== 'undefined' ? window : globalThis);
