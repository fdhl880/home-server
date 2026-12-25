// KAZEPLAY Full HD (1920x1080 & 1080x1920) Motion Graphics Engine + Studio-Mastered Web Audio Foley
// 3 Full-Length Commercial Films (60 FPS, Real DOF Blur, 3D Foreshortening, Studio Audio):
//   01. keynote_commerce — Apple x Amazon Keynote Showcase (16s HD: Liquid Morph -> 3D Phone -> Floating Art -> Live Typing -> Colorway Spin -> Tap Notifs -> Bento Collage -> Closer)
//   02. kazeplay_kinetic — Editorial Ribbon & Rack-Focus DOF Showcase (14s HD: Bronze->Obsidian Reveal -> DOF Rack-Focus -> Titanium Phone -> Bezier S-Ribbon -> Gloved Hand Click -> Pill Morph -> Mist)
//   03. picasso_gallery  — Picasso x Ikko Tanaka x Studio Dumbar x Swiss Op-Art Kinetic Museum Reel (14s HD: 100% Animated Vector Fine Art)
window.KazeMotionEngine = (function () {
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOutExpo = (x) => { const t = clamp01(x); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
  const easeOutCubic = (x) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 3); };
  const easeInOutCubic = (x) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const easeOutBack = (x, o = 1.55) => { const t = clamp01(x); const c3 = o + 1; return 1 + c3 * Math.pow(t - 1, 3) + o * Math.pow(t - 1, 2); };
  const lerp = (a, b, t) => a + (b - a) * clamp01(t);
  const lerpRgb = (a, b, t) => {
    const k = clamp01(t);
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;
  };

  // =========================================================================
  // STUDIO-MASTERED WEB AUDIO FOLEY & WARM FELT-PIANO BED (ZERO BEEPY SYNTH!)
  // =========================================================================
  const AudioStudio = (function () {
    let ac = null;
    let masterGain = null;
    let recordDest = null;
    let noiseBuf = null;
    let bedTimer = null;
    let bedStep = 0;
    let popStep = 0;
    let enabled = false;

    const CHORDS = [
      [146.83, 220.00, 261.63, 329.63, 392.00], // Dm9
      [196.00, 246.94, 329.63, 392.00, 440.00], // G13
      [130.81, 196.00, 246.94, 293.66, 329.63], // Cmaj9
      [110.00, 164.81, 220.00, 293.66, 329.63], // A7sus4
    ];
    const PENTA_MARIMBA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];

    function ensure() {
      if (ac) {
        if (ac.state === 'suspended') ac.resume().catch(() => {});
        return ac;
      }
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ac = new Ctx();
      const lpf = ac.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 6800;
      lpf.Q.value = 0.6;

      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 20;
      comp.ratio.value = 4;
      comp.attack.value = 0.008;
      comp.release.value = 0.18;

      masterGain = ac.createGain();
      masterGain.gain.value = 0.85;

      // Subtle warm studio room delay bus (2-tap acoustic space, never muddy)
      const dlyL = ac.createDelay(0.5); dlyL.delayTime.value = 0.13;
      const dlyR = ac.createDelay(0.5); dlyR.delayTime.value = 0.19;
      const dlyFilt = ac.createBiquadFilter(); dlyFilt.type = 'lowpass'; dlyFilt.frequency.value = 2100;
      const dlyWet = ac.createGain(); dlyWet.gain.value = 0.16;

      masterGain.connect(lpf);
      lpf.connect(comp);
      comp.connect(ac.destination);
      masterGain.connect(dlyL);
      dlyL.connect(dlyFilt);
      dlyFilt.connect(dlyR);
      dlyR.connect(dlyWet);
      dlyWet.connect(comp);

      if (ac.createMediaStreamDestination) {
        recordDest = ac.createMediaStreamDestination();
        comp.connect(recordDest);
      }

      // Generate warm pink-weighted noise buffer (1.5s) for authentic air whooshes & mechanical clicks
      const sr = ac.sampleRate;
      noiseBuf = ac.createBuffer(1, Math.floor(sr * 1.5), sr);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      }
      return ac;
    }

    // Warm Rhodes / Felt-Piano voice (fundamental + gentle 2nd overtone through warm lowpass)
    function playWarmNote(freq, startTime, dur, vol) {
      if (!ac || !masterGain) return;
      const g = ac.createGain();
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(Math.min(2800, freq * 5.5), startTime);
      flt.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.8), startTime + dur);

      const o1 = ac.createOscillator();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(freq, startTime);
      const o2 = ac.createOscillator();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(freq * 2, startTime);
      const g2 = ac.createGain();
      g2.gain.value = 0.14;

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      o1.connect(flt);
      o2.connect(g2);
      g2.connect(flt);
      flt.connect(g);
      g.connect(masterGain);

      o1.start(startTime); o2.start(startTime);
      o1.stop(startTime + dur + 0.04); o2.stop(startTime + dur + 0.04);
    }

    function playFeltPulse() {
      if (!enabled || !ac) return;
      const now = ac.currentTime;
      const chord = CHORDS[Math.floor(bedStep / 4) % CHORDS.length];
      const subStep = bedStep % 4;
      // Soft chord swell on beat 0
      if (subStep === 0) {
        chord.forEach((f, idx) => playWarmNote(f, now + idx * 0.018, 1.95, 0.042));
      }
      // Subtle deep studio heartbeat pulse on beat 0 & 2
      if (subStep === 0 || subStep === 2) {
        const ko = ac.createOscillator(), kg = ac.createGain();
        ko.type = 'sine';
        ko.frequency.setValueAtTime(92, now);
        ko.frequency.exponentialRampToValueAtTime(42, now + 0.09);
        kg.gain.setValueAtTime(0.0001, now);
        kg.gain.linearRampToValueAtTime(subStep === 0 ? 0.14 : 0.08, now + 0.005);
        kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        ko.connect(kg); kg.connect(masterGain);
        ko.start(now); ko.stop(now + 0.2);
      }
      // Ultra-soft brushed shaker on off-beats
      if (noiseBuf && (subStep === 1 || subStep === 3)) {
        const ns = ac.createBufferSource(); ns.buffer = noiseBuf;
        const hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 5400; hp.Q.value = 1.8;
        const ng = ac.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.025, now + 0.008);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
        ns.connect(hp); hp.connect(ng); ng.connect(masterGain);
        ns.start(now, Math.random() * 0.6, 0.08);
      }
      bedStep += 1;
    }

    function startBed() {
      if (bedTimer) return;
      ensure();
      bedStep = 0;
      playFeltPulse();
      bedTimer = setInterval(playFeltPulse, 500); // silky 120 BPM editorial groove
    }

    function stopBed() {
      if (bedTimer) { clearInterval(bedTimer); bedTimer = null; }
    }

    function sfx(kind) {
      if (!enabled) return;
      if (!ensure()) return;
      const now = ac.currentTime;
      if (kind === 'pop') {
        // Warm wooden kalimba / marimba note climbing harmonically (zero sine-sweep beep!)
        const f = PENTA_MARIMBA[popStep % PENTA_MARIMBA.length];
        popStep += 1;
        playWarmNote(f, now, 0.24, 0.095);
        // Tiny soft tactile air transient
        if (noiseBuf) {
          const ns = ac.createBufferSource(); ns.buffer = noiseBuf;
          const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 2.0;
          const ng = ac.createGain();
          ng.gain.setValueAtTime(0.045, now);
          ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
          ns.connect(bp); bp.connect(ng); ng.connect(masterGain);
          ns.start(now, Math.random() * 0.5, 0.03);
        }
      } else if (kind === 'click' || kind === 'key') {
        // Authentic damped mechanical key / glass tap foley (NO triangle beep!)
        if (noiseBuf) {
          const ns = ac.createBufferSource(); ns.buffer = noiseBuf;
          const bp = ac.createBiquadFilter(); bp.type = 'bandpass';
          bp.frequency.value = kind === 'key' ? (2400 + Math.random() * 600) : 1650;
          bp.Q.value = 2.2;
          const ng = ac.createGain();
          ng.gain.setValueAtTime(kind === 'key' ? 0.085 : 0.12, now);
          ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
          ns.connect(bp); bp.connect(ng); ng.connect(masterGain);
          ns.start(now, Math.random() * 0.8, 0.03);
        }
        // Soft woody body thud
        const bo = ac.createOscillator(), bg = ac.createGain();
        bo.type = 'sine';
        bo.frequency.setValueAtTime(kind === 'key' ? 420 : 320, now);
        bo.frequency.exponentialRampToValueAtTime(140, now + 0.022);
        bg.gain.setValueAtTime(kind === 'key' ? 0.05 : 0.09, now);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
        bo.connect(bg); bg.connect(masterGain);
        bo.start(now); bo.stop(now + 0.03);
      } else if (kind === 'whoosh') {
        // Silky studio air-whoosh using filtered pink noise (ZERO sine siren!)
        if (noiseBuf) {
          const ns = ac.createBufferSource(); ns.buffer = noiseBuf;
          const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.15;
          bp.frequency.setValueAtTime(240, now);
          bp.frequency.exponentialRampToValueAtTime(1480, now + 0.16);
          bp.frequency.exponentialRampToValueAtTime(280, now + 0.38);
          const ng = ac.createGain();
          ng.gain.setValueAtTime(0.0001, now);
          ng.gain.linearRampToValueAtTime(0.22, now + 0.14);
          ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.40);
          ns.connect(bp); bp.connect(ng); ng.connect(masterGain);
          ns.start(now, Math.random() * 0.4, 0.44);
        }
      } else if (kind === 'chime') {
        // Lush warm felt-piano Cmaj9 finale shimmer
        [261.63, 329.63, 392.00, 493.88, 587.33, 783.99].forEach((f, idx) => {
          playWarmNote(f, now + idx * 0.055, 1.35, 0.068);
        });
      }
    }

    return {
      setEnabled(v) {
        enabled = Boolean(v);
        if (enabled) { ensure(); startBed(); sfx('pop'); }
        else stopBed();
      },
      isEnabled() { return enabled; },
      sfx,
      getAudioStream() {
        ensure();
        return recordDest ? recordDest.stream : null;
      },
      resetPattern() { popStep = 0; },
    };
  })();

  // =========================================================================
  // MINIATURE MUSEUM-GRADE FINE-ART POSTER PAINTERS (USED LIVE INSIDE MOTION!)
  // =========================================================================
  function drawMiniArtCard(ctx, x, y, w, h, kind, rad = 12) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.clip();
    if (kind === 0) {
      // Ikko Tanaka Sacred Geometry (Bone + Cypress + Terracotta + Gold)
      ctx.fillStyle = '#F3EEE2'; ctx.fillRect(x, y, w, h);
      const bx = x + w * 0.48, bw = w * 0.24, bh = h * 0.28;
      ctx.fillStyle = '#0F3124'; ctx.fillRect(bx, y + h * 0.08, bw, bh);
      ctx.fillStyle = '#C9A45C'; ctx.beginPath(); ctx.arc(bx + bw / 2, y + h * 0.08 + bh, bw / 2, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#B54A28'; ctx.fillRect(bx + bw, y + h * 0.08, bw, bh);
      ctx.fillStyle = '#F3EEE2'; ctx.beginPath(); ctx.moveTo(bx + bw, y + h * 0.08 + bh); ctx.arc(bx + bw, y + h * 0.08 + bh, bw, -Math.PI / 2, 0); ctx.fill();
      ctx.fillStyle = '#141416'; ctx.fillRect(bx, y + h * 0.36, bw, bh);
      ctx.strokeStyle = '#C9A45C'; ctx.lineWidth = Math.max(1.2, w * 0.012);
      ctx.save(); ctx.translate(bx + bw / 2, y + h * 0.36 + bh / 2);
      ctx.strokeRect(-bw * 0.26, -bw * 0.26, bw * 0.52, bw * 0.52);
      ctx.rotate(Math.PI / 4); ctx.strokeRect(-bw * 0.26, -bw * 0.26, bw * 0.52, bw * 0.52); ctx.restore();
      ctx.fillStyle = '#0F3124'; ctx.fillRect(bx + bw, y + h * 0.36, bw, bh);
      ctx.fillStyle = '#F3EEE2'; ctx.beginPath(); ctx.arc(bx + bw * 1.48, y + h * 0.36 + bh * 0.5, bw * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F3124'; ctx.beginPath(); ctx.arc(bx + bw * 1.60, y + h * 0.36 + bh * 0.42, bw * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9A45C'; ctx.fillRect(bx, y + h * 0.64, bw, bh);
      ctx.fillStyle = '#B54A28'; ctx.fillRect(bx + bw, y + h * 0.64, bw, bh);
      ctx.fillStyle = '#0F3124'; ctx.font = `400 ${Math.round(w * 0.13)}px "Instrument Serif", Georgia, serif`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('Idul', x + w * 0.08, y + h * 0.16);
      ctx.fillStyle = '#B54A28'; ctx.fillText('Adha.', x + w * 0.08, y + h * 0.30);
    } else if (kind === 1) {
      // Swiss Op-Art Polaris (Deep Evergreen + 24 Gold Rays)
      ctx.fillStyle = '#081913'; ctx.fillRect(x, y, w, h);
      const cx = x + w / 2, cy = y + h * 0.44;
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI * 2) / 36;
        const pk = Math.pow(Math.abs(Math.cos(a * 2)), 2.8);
        const rOut = w * (0.16 + pk * 0.24);
        ctx.strokeStyle = i % 9 === 0 ? 'rgba(245,226,176,0.92)' : 'rgba(212,184,134,0.34)';
        ctx.lineWidth = i % 9 === 0 ? Math.max(1.4, w * 0.008) : Math.max(0.7, w * 0.004);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * w * 0.04, cy + Math.sin(a) * w * 0.04);
        ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut); ctx.stroke();
      }
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4; const r = i % 2 === 0 ? w * 0.13 : w * 0.025;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E2C88E'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.font = `italic 400 ${Math.round(w * 0.11)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Winter Gala', cx, y + h * 0.90);
    } else if (kind === 2) {
      // Studio Dumbar Kinetic 70% Wave (Obsidian + Vermilion)
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#E63222'; ctx.fillRect(x + w * 0.06, y + h * 0.34, w * 0.62, h * 0.20);
      ctx.font = `800 ${Math.round(w * 0.25)}px "Syne", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(244,240,230,0.28)'; ctx.lineWidth = Math.max(1, w * 0.008);
      ctx.strokeText('70%', x + w * 0.08, y + h * 0.28);
      ctx.fillStyle = '#0B0B0D'; ctx.fillText('70%', x + w * 0.08, y + h * 0.44);
      ctx.fillStyle = '#F4F0E6'; ctx.fillText('70%', x + w * 0.08, y + h * 0.60);
      ctx.fillStyle = '#F4F0E6'; ctx.fillRect(x + w * 0.72, y + h * 0.24, w * 0.22, h * 0.44);
      ctx.fillStyle = '#E63222'; ctx.fillRect(x + w * 0.72, y + h * 0.24, w * 0.22, h * 0.04);
    } else if (kind === 3) {
      // Bureau Borsche Brutalist Barber Arc + Blade
      ctx.fillStyle = '#F2EFE7'; ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = i === 2 ? '#D92B2B' : 'rgba(10,10,11,0.35)';
        ctx.lineWidth = Math.max(1, w * 0.007);
        ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.36, w * (0.10 + i * 0.065), 0, Math.PI * 1.45); ctx.stroke();
      }
      ctx.fillStyle = '#0A0A0B';
      ctx.beginPath(); ctx.moveTo(x + w * 0.56, y + h * 0.08); ctx.lineTo(x + w * 0.90, y + h * 0.08);
      ctx.lineTo(x + w * 0.66, y + h * 0.58); ctx.lineTo(x + w * 0.58, y + h * 0.58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#D92B2B';
      ctx.beginPath(); ctx.moveTo(x + w * 0.76, y + h * 0.08); ctx.lineTo(x + w * 0.81, y + h * 0.08);
      ctx.lineTo(x + w * 0.51, y + h * 0.58); ctx.lineTo(x + w * 0.46, y + h * 0.58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0A0A0B'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `800 ${Math.round(w * 0.14)}px "Syne", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('CUT', x + w * 0.08, y + h * 0.14);
      ctx.fillStyle = '#D92B2B'; ctx.fillText('&ART', x + w * 0.08, y + h * 0.30);
    } else if (kind === 4) {
      // Teenage Engineering x Linear Isometric Stack
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(x, y, w, h);
      const cx = x + w * 0.55, cy = y + h * 0.50, sz = w * 0.26;
      const drawSlab = (dy, topCol, strCol) => {
        ctx.fillStyle = topCol; ctx.strokeStyle = strCol; ctx.lineWidth = Math.max(1, w * 0.006);
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy - sz * 0.55); ctx.lineTo(cx + sz, cy + dy);
        ctx.lineTo(cx, cy + dy + sz * 0.55); ctx.lineTo(cx - sz, cy + dy); ctx.closePath();
        ctx.fill(); ctx.stroke();
      };
      drawSlab(sz * 0.55, '#15151A', '#52525B');
      drawSlab(0, '#1E1D1A', '#9A7640');
      drawSlab(-sz * 0.55, '#D4B886', '#FAF9F6');
      ctx.strokeStyle = '#F9572A'; ctx.lineWidth = Math.max(1.5, w * 0.008);
      ctx.beginPath(); ctx.arc(cx, cy - sz * 0.55, w * 0.05, 0, Math.PI * 2); ctx.stroke();
    } else {
      // Picasso Cubist L'Amour Two-Faces-In-One
      ctx.fillStyle = '#1B090D'; ctx.fillRect(x, y, w, h);
      const cx = x + w * 0.5, cy = y + h * 0.45, r = w * 0.28;
      ctx.fillStyle = '#F4EFE4'; ctx.beginPath(); ctx.arc(cx - r * 0.14, cy, r, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
      ctx.fillStyle = '#C9344B'; ctx.beginPath(); ctx.arc(cx + r * 0.12, cy, r, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
      ctx.strokeStyle = '#E5C685'; ctx.lineWidth = Math.max(1.5, w * 0.011);
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.95);
      ctx.bezierCurveTo(cx + r * 0.26, cy - r * 0.2, cx - r * 0.22, cy + r * 0.1, cx + r * 0.04, cy + r * 0.95);
      ctx.stroke();
      ctx.fillStyle = '#1B090D'; ctx.beginPath(); ctx.arc(cx - r * 0.35, cy - r * 0.12, r * 0.10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath(); ctx.arc(cx + r * 0.36, cy - r * 0.12, r * 0.10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Canonical KazePlay [K] Emblem
  function drawKazeMark(ctx, cx, cy, size, bg = '#0E0E10', fg = '#FAF9F6', rim = '#D4B886') {
    const r = size / 2;
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-r, -r, size, size, size * 0.24); ctx.fill();
    if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = Math.max(1, size * 0.032); ctx.stroke(); }
    ctx.fillStyle = fg;
    const u = size * 0.56;
    const px = (nx) => -u / 2 + u * (nx - 22.5) / 55.0;
    const py = (ny) => -u / 2 + u * (ny - 22.0) / 56.0;
    ctx.beginPath(); ctx.moveTo(px(22.5), py(22)); ctx.lineTo(px(35), py(22)); ctx.lineTo(px(35), py(78)); ctx.lineTo(px(22.5), py(78)); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px(62), py(22)); ctx.lineTo(px(77.5), py(22)); ctx.lineTo(px(56.8), py(50)); ctx.lineTo(px(77.5), py(78)); ctx.lineTo(px(62), py(78)); ctx.lineTo(px(41.3), py(50)); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px(66.8), py(41.2)); ctx.lineTo(px(77.5), py(50)); ctx.lineTo(px(66.8), py(58.8)); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // FILM 01: APPLE x AMAZON KEYNOTE SHOWCASE (REF 2 · @alianimator6 · 16s HD)
  // =========================================================================
  function drawKeynoteCommerce(ctx, W, H, t, D, cueState) {
    const L = t % 16.0;
    const cx = W / 2, cy = H / 2;
    const isWide = W >= H;
    const S = Math.min(W, H) / 1080; // True 1080p Full HD coordinate scale!

    const BG = '#FAF9F6';
    const INK = '#0E0E10';
    const BRONZE = '#9A7640';
    const GOLD = '#D4B886';
    const MUTED = '#6E6C68';
    const LINE = '#E4E0D8';

    // Synchronized organic audio cues (warm kalimba pops, mechanical key clicks, silky air whooshes!)
    const cue = L < 0.45 ? 0 : L < 1.15 ? 1 : L < 2.45 ? 2 : L < 4.25 ? 3 : L < 6.65 ? 4 : L < 7.25 ? 5 : L < 7.85 ? 6 : L < 8.85 ? 7 : L < 10.1 ? 8 : L < 11.45 ? 9 : L < 12.2 ? 10 : L < 13.65 ? 11 : L < 14.9 ? 12 : 13;
    if (cueState && cueState.playing && cue !== cueState.lastCue) {
      cueState.lastCue = cue;
      if (cue === 0 || cue === 3 || cue === 11) AudioStudio.sfx('pop');
      else if (cue === 1 || cue === 13) AudioStudio.sfx('chime');
      else if (cue === 2 || cue === 7 || cue === 12) AudioStudio.sfx('whoosh');
      else if (cue === 4 || cue === 5 || cue === 6) AudioStudio.sfx('key');
      else if (cue === 8 || cue === 9 || cue === 10) AudioStudio.sfx('click');
    }

    ctx.filter = 'none';
    ctx.globalAlpha = 1;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    const wordmark = D.isSelf ? 'kazeplay' : D.brandLower.slice(0, 12);
    const drawWordmarkAndArc = (x0, y0, fsz, arcP, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.round(fsz)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = INK;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(wordmark, x0, y0);
      const tw = ctx.measureText(wordmark).width;
      if (arcP > 0.02) {
        const ax0 = x0 - tw * 0.34, ax1 = x0 + tw * 0.36;
        const ay = y0 + fsz * 0.56;
        ctx.strokeStyle = BRONZE;
        ctx.lineWidth = Math.max(4, fsz * 0.088);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const steps = 28;
        for (let i = 0; i <= Math.floor(steps * clamp01(arcP)); i++) {
          const u = i / steps;
          const px = lerp(ax0, ax1, u);
          const py = ay + Math.sin(u * Math.PI) * fsz * 0.24;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        if (arcP > 0.85) {
          const headA = clamp01((arcP - 0.85) / 0.15);
          ctx.globalAlpha = alpha * headA;
          ctx.beginPath();
          ctx.moveTo(ax1 - fsz * 0.12, ay - fsz * 0.02);
          ctx.lineTo(ax1 + fsz * 0.02, ay + fsz * 0.01);
          ctx.lineTo(ax1 - fsz * 0.04, ay + fsz * 0.14);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    // Helper: crisp titanium iPhone shell positioned at (px, py, pw, ph)
    const drawTitaniumPhone = (px, py, pw, ph, contentFn) => {
      ctx.save();
      ctx.shadowColor = 'rgba(14,14,16,0.16)'; ctx.shadowBlur = 54 * S; ctx.shadowOffsetY = 24 * S;
      ctx.fillStyle = '#121215';
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 54 * S); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#3F3F46'; ctx.lineWidth = 3 * S;
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 54 * S); ctx.stroke();

      const pad = 14 * S;
      const sx = px + pad, sy = py + pad, sw = pw - pad * 2, sh = ph - pad * 2;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 42 * S); ctx.clip();
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(sx, sy, sw, sh);
      if (contentFn) contentFn(sx, sy, sw, sh);
      // Dynamic Island + Status Bar
      ctx.fillStyle = '#0E0E10';
      ctx.beginPath(); ctx.roundRect(px + pw / 2 - 48 * S, sy + 14 * S, 96 * S, 24 * S, 12 * S); ctx.fill();
      ctx.font = `700 ${Math.round(16 * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('9:41', sx + 22 * S, sy + 27 * S);
      ctx.restore();
      ctx.restore();
    };

    // --- SCENE 1 (0.00–2.40s): Liquid Glossy Pebble -> Beads Split -> Wordmark + Gold Smile Arc ---
    if (L < 2.40) {
      if (L < 0.55) {
        const p = easeOutBack(L / 0.45, 1.4);
        ctx.save();
        ctx.translate(cx, cy - (1 - clamp01(p)) * 180 * S);
        ctx.shadowColor = 'rgba(14,14,16,0.22)'; ctx.shadowBlur = 42 * S; ctx.shadowOffsetY = 18 * S;
        const g = ctx.createRadialGradient(-24 * S, -36 * S, 10 * S, 0, 0, 115 * S);
        g.addColorStop(0, '#44444A'); g.addColorStop(0.45, '#18181B'); g.addColorStop(1, '#09090B');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 0, 68 * S * p, 92 * S * p, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (L < 1.15) {
        const p = easeOutCubic((L - 0.55) / 0.52);
        const chars = wordmark.length;
        const span = Math.min(W * 0.62, chars * 84 * S);
        for (let i = 0; i < chars; i++) {
          const tx = cx - span / 2 + (i / Math.max(1, chars - 1)) * span;
          const bx = lerp(cx, tx, p);
          const by = cy + Math.sin(p * Math.PI + i * 0.6) * 28 * S * (1 - p);
          const r = (32 - (i % 2) * 5) * S;
          ctx.save();
          ctx.shadowColor = 'rgba(14,14,16,0.18)'; ctx.shadowBlur = 22 * S; ctx.shadowOffsetY = 10 * S;
          const g = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, 2, bx, by, r * 1.1);
          g.addColorStop(0, '#52525B'); g.addColorStop(1, '#0E0E10');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        // Small antique gold seed bouncing underneath
        ctx.fillStyle = BRONZE;
        ctx.beginPath(); ctx.arc(lerp(cx - span * 0.32, cx - span * 0.25, p), cy + 108 * S, 14 * S * p, 0, Math.PI * 2); ctx.fill();
      } else {
        const p = (L - 1.15) / 1.25;
        const pop = easeOutBack(p / 0.35, 1.3);
        const arcP = easeOutExpo((p - 0.14) / 0.52);
        const exitA = 1 - clamp01((p - 0.82) / 0.18);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(0.86 + 0.14 * pop, 0.86 + 0.14 * pop);
        drawWordmarkAndArc(0, -14 * S, (isWide ? 164 : 118) * S, arcP, exitA);
        ctx.restore();
      }
      return;
    }

    // --- SCENE 2 (2.40–4.20s): 3D Titanium Phone Spin -> Docks Cleanly Left ---
    if (L < 4.20) {
      const p = (L - 2.40) / 1.80;
      const spinAngle = lerp(0, Math.PI * 2, easeInOutCubic(p / 0.78));
      const cosA = Math.cos(spinAngle);
      const scaleX = Math.max(0.08, Math.abs(cosA));
      const isBack = cosA < 0;
      const dockP = easeOutExpo((p - 0.65) / 0.35);
      const pw = (isWide ? 390 : 410) * S, ph = (isWide ? 790 : 810) * S;
      const targetX = isWide ? W * 0.12 : cx - pw / 2;
      const curCx = lerp(cx, targetX + pw / 2, dockP);
      const curCy = cy;

      ctx.save();
      ctx.translate(curCx, curCy);
      ctx.scale(scaleX, 1);
      // Titanium edge thickness when turning
      ctx.fillStyle = '#A1A1AA';
      ctx.beginPath(); ctx.roundRect(-pw / 2 - 14 * S, -ph / 2, pw + 28 * S, ph, 56 * S); ctx.fill();
      if (isBack) {
        const bgGrad = ctx.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
        bgGrad.addColorStop(0, '#E4E2DD'); bgGrad.addColorStop(0.5, '#C8C5BE'); bgGrad.addColorStop(1, '#9E9B94');
        ctx.fillStyle = bgGrad;
        ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 54 * S); ctx.fill();
        // Triple pro camera module
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath(); ctx.roundRect(-pw / 2 + 28 * S, -ph / 2 + 28 * S, 134 * S, 134 * S, 32 * S); ctx.fill();
        [[62, 62], [126, 94], [62, 126]].forEach(([lx, ly]) => {
          ctx.fillStyle = '#18181B'; ctx.beginPath(); ctx.arc(-pw / 2 + lx * S, -ph / 2 + ly * S, 24 * S, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#71717A'; ctx.lineWidth = 3 * S; ctx.stroke();
        });
      } else {
        ctx.fillStyle = '#0E0E10';
        ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 54 * S); ctx.fill();
        drawKazeMark(ctx, 0, 0, 96 * S, '#18181C', '#FAF9F6', '#D4B886');
      }
      ctx.restore();
      return;
    }

    // Shared docked phone geometry for Scenes 3, 4, 5, 6
    const pw = (isWide ? 390 : 390) * S, ph = (isWide ? 790 : 770) * S;
    const phoneX = isWide ? W * 0.10 : cx - pw / 2;
    const phoneY = isWide ? cy - ph / 2 : H * 0.08;
    const rightCx = isWide ? W * 0.655 : cx;
    const headY = isWide ? H * 0.165 : H * 0.54;

    // --- SCENE 3 (4.20–6.60s): "Temukan gayamu." + 6 Floating Picasso/Ikko/Dumbar Art Cards! ---
    if (L < 6.60) {
      const p = (L - 4.20) / 2.40;
      const burst = easeOutBack(p / 0.36, 1.35);
      const scrollY = easeInOutCubic((p - 0.18) / 0.72) * 180 * S;

      drawTitaniumPhone(phoneX, phoneY, pw, ph, (sx, sy, sw, sh) => {
        // Header inside phone
        ctx.fillStyle = INK; ctx.font = `800 ${Math.round(24 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(wordmark, sx + 22 * S, sy + 56 * S);
        ctx.fillStyle = '#F2EFE9';
        ctx.beginPath(); ctx.roundRect(sx + 18 * S, sy + 96 * S, sw - 36 * S, 44 * S, 22 * S); ctx.fill();
        ctx.fillStyle = MUTED; ctx.font = `500 ${Math.round(16 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText('Cari template seni grafis...', sx + 38 * S, sy + 109 * S);

        // 2x3 scrolling art catalog inside phone
        const cardW = (sw - 48 * S) / 2, cardH = cardW * 1.05;
        for (let i = 0; i < 6; i++) {
          const col = i % 2, row = Math.floor(i / 2);
          const cx0 = sx + 18 * S + col * (cardW + 12 * S);
          const cy0 = sy + 162 * S + row * (cardH + 44 * S) - scrollY;
          drawMiniArtCard(ctx, cx0, cy0, cardW, cardH, i, 12 * S);
          ctx.fillStyle = INK; ctx.font = `700 ${Math.round(14 * S)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(['Idul Adha Art', 'Polaris Op-Art', 'Harbolnas 70%', 'Borsche Cut', 'Agency 3D', 'Picasso Love'][i], cx0 + 4 * S, cy0 + cardH + 8 * S);
        }
      });

      // Right headline ("Temukan gayamu.")
      ctx.save();
      ctx.globalAlpha = easeOutCubic(p / 0.22);
      ctx.fillStyle = INK;
      ctx.font = `800 ${Math.round((isWide ? 84 : 62) * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.isSelf ? 'Temukan gayamu.' : 'Tampil berkelas.', rightCx, headY - (1 - easeOutCubic(p / 0.25)) * 28 * S);
      ctx.restore();

      // 6 Floating Fine-Art Museum Specimens orbiting cleanly BELOW headline (zero overlap!)
      const artOffsets = isWide
        ? [[-275, 210, 162], [0, 185, 174], [275, 215, 162], [-210, 440, 168], [45, 465, 180], [290, 430, 160]]
        : [[-260, 185, 142], [0, 160, 152], [260, 185, 142], [-190, 365, 146], [60, 380, 152], [270, 360, 140]];
      artOffsets.forEach(([ox, oy, sz], idx) => {
        const delay = idx * 0.045;
        const ap = easeOutBack((p - delay) / 0.34, 1.4);
        const bob = Math.sin(L * 2.6 + idx * 1.1) * 10 * S;
        const ax = rightCx + ox * S * ap;
        const ay = headY + oy * S * ap + bob;
        const sNow = sz * S * clamp01(ap);
        if (sNow < 10) return;
        ctx.save();
        ctx.shadowColor = 'rgba(14,14,16,0.16)'; ctx.shadowBlur = 32 * S; ctx.shadowOffsetY = 14 * S;
        drawMiniArtCard(ctx, ax - sNow / 2, ay - sNow / 2, sNow, sNow, idx, 16 * S);
        ctx.restore();
      });
      return;
    }

    // --- SCENE 4 (6.60–8.80s): "Ketik & Edit." (Live Keyboard Typing in Phone + Synchronized Right Caret!) ---
    if (L < 8.80) {
      const p = (L - 6.60) / 2.20;
      const query = D.isSelf ? 'poster seni idul adha' : `promo ${D.brandLower}`;
      const typed = query.slice(0, Math.max(1, Math.floor(clamp01(p / 0.62) * query.length)));
      const headFull = D.isSelf ? 'Ketik & Edit.' : 'Cepat & Rapi.';
      const headTyped = headFull.slice(0, Math.max(1, Math.floor(clamp01(p / 0.45) * headFull.length)));

      drawTitaniumPhone(phoneX, phoneY, pw, ph, (sx, sy, sw, sh) => {
        ctx.fillStyle = '#F2EFE9';
        ctx.beginPath(); ctx.roundRect(sx + 18 * S, sy + 64 * S, sw - 36 * S, 48 * S, 24 * S); ctx.fill();
        ctx.strokeStyle = BRONZE; ctx.lineWidth = 2 * S; ctx.stroke();
        ctx.fillStyle = INK; ctx.font = `700 ${Math.round(18 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(typed, sx + 36 * S, sy + 88 * S);
        // Blinking search caret
        const tw = ctx.measureText(typed).width;
        if (Math.floor(L * 7) % 2 === 0) {
          ctx.fillStyle = BRONZE; ctx.fillRect(sx + 38 * S + tw, sy + 74 * S, 3 * S, 28 * S);
        }
        // Autocomplete results
        ['Idul Adha · Ikko Tanaka Art', 'Winter Gala · Swiss Op-Art', 'Harbolnas · Dumbar 70%', 'Agency · Isometric 3D'].forEach((s, idx) => {
          const ry = sy + 146 * S + idx * 54 * S;
          ctx.fillStyle = idx === 0 ? INK : MUTED;
          ctx.font = `${idx === 0 ? 700 : 500} ${Math.round(17 * S)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(s, sx + 28 * S, ry);
          ctx.fillStyle = LINE; ctx.fillRect(sx + 24 * S, ry + 24 * S, sw - 48 * S, 1.5 * S);
        });
        // Sleek iOS Keyboard at bottom with live pressed key highlight!
        const kbY = sy + sh - 255 * S;
        ctx.fillStyle = '#E8E5DE'; ctx.fillRect(sx, kbY, sw, 255 * S);
        const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
        const activeCh = typed.slice(-1).toLowerCase();
        rows.forEach((row, ri) => {
          const kw = (sw - 28 * S) / 10;
          const ox = sx + (sw - row.length * kw) / 2;
          for (let ci = 0; ci < row.length; ci++) {
            const ch = row[ci];
            const hit = ch === activeCh && p < 0.65;
            const kx = ox + ci * kw + 3 * S, ky = kbY + 18 * S + ri * 56 * S;
            ctx.fillStyle = hit ? BRONZE : '#FFFFFF';
            ctx.beginPath(); ctx.roundRect(kx, ky, kw - 6 * S, 44 * S, 8 * S); ctx.fill();
            ctx.fillStyle = hit ? '#FFFFFF' : INK;
            ctx.font = `700 ${Math.round(18 * S)}px "Plus Jakarta Sans", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(ch, kx + (kw - 6 * S) / 2, ky + 22 * S);
          }
        });
      });

      // Right live typing headline + blinking bronze vertical bar!
      ctx.font = `800 ${Math.round((isWide ? 88 : 66) * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(headTyped, rightCx, headY);
      const hw = ctx.measureText(headTyped).width;
      if (Math.floor(L * 6) % 2 === 0) {
        ctx.fillStyle = BRONZE;
        ctx.fillRect(rightCx + hw / 2 + 8 * S, headY - 46 * S, 6 * S, 92 * S);
      }

      // Floating specimens gently focus toward Hero Card #0 cleanly below headline!
      const focusP = easeOutCubic((p - 0.35) / 0.55);
      for (let i = 0; i < 6; i++) {
        const isHero = i === 0;
        const ox = isHero ? lerp(-240, 0, focusP) : ([-270, 275, -205, 235, 0][i - 1] * (1 + focusP * 0.22));
        const oy = isHero ? lerp(215, 345, focusP) : ([200, 210, 435, 430, 470][i - 1]);
        const sz = isHero ? lerp(170, 370, focusP) : lerp(152, 108, focusP);
        ctx.save();
        ctx.globalAlpha = isHero ? 1 : (1 - focusP * 0.68);
        ctx.shadowColor = 'rgba(14,14,16,0.18)'; ctx.shadowBlur = 36 * S; ctx.shadowOffsetY = 16 * S;
        drawMiniArtCard(ctx, rightCx + ox * S - sz * S / 2, headY + oy * S - sz * S / 2, sz * S, sz * S, i, 20 * S);
        ctx.restore();
      }
      return;
    }

    // --- SCENE 5 (8.80–11.40s): "Setiap palet." (3D Rotating Hero Art Switching 4 World-Class Styles!) ---
    if (L < 11.40) {
      const p = (L - 8.80) / 2.60;
      const artIdx = Math.min(3, Math.floor(p * 4));
      const localP = (p * 4) % 1;
      const rotScaleX = Math.max(0.12, Math.abs(Math.cos((localP < 0.25 ? localP / 0.25 : 0) * Math.PI)));
      const labels = ['Setiap sudut.', 'Setiap palet.', '100% Vector.', 'Siap Canva.'];
      const swatches = ['#F3EEE2', '#081913', '#E63222', '#0B0B0D'];

      drawTitaniumPhone(phoneX, phoneY, pw, ph, (sx, sy, sw, sh) => {
        drawMiniArtCard(ctx, sx + 22 * S, sy + 64 * S, sw - 44 * S, sw - 44 * S, artIdx, 18 * S);
        ctx.fillStyle = INK; ctx.font = `800 ${Math.round(22 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(['Ikko Tanaka Edition', 'Swiss Op-Art Print', 'Studio Dumbar 70%', 'Borsche Brutalist'][artIdx], sx + 22 * S, sy + sw + 38 * S);
        ctx.fillStyle = BRONZE; ctx.font = `700 ${Math.round(16 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText('RP 19.000 · CANVA .PPTX + SVG', sx + 22 * S, sy + sw + 72 * S);
        // Interactive swatch selectors inside phone
        swatches.forEach((col, si) => {
          const cx0 = sx + 42 * S + si * 54 * S, cy0 = sy + sw + 132 * S;
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx0, cy0, 17 * S, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = si === artIdx ? BRONZE : LINE;
          ctx.lineWidth = (si === artIdx ? 4 : 1.5) * S; ctx.stroke();
        });
        // CTA bar at bottom of phone
        ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(sx + 22 * S, sy + sh - 86 * S, sw - 44 * S, 56 * S, 28 * S); ctx.fill();
        ctx.fillStyle = '#FAF9F6'; ctx.font = `700 ${Math.round(18 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Export Canva .PPTX', sx + sw / 2, sy + sh - 58 * S);
      });

      // Right bold headline
      ctx.fillStyle = INK; ctx.font = `800 ${Math.round((isWide ? 82 : 60) * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(labels[artIdx], rightCx, headY);

      // Large 3D Rotating Museum Print
      const bigSz = (isWide ? 470 : 380) * S;
      ctx.save();
      ctx.translate(rightCx, headY + (isWide ? 310 : 265) * S);
      ctx.scale(rotScaleX, 1);
      ctx.shadowColor = 'rgba(14,14,16,0.22)'; ctx.shadowBlur = 52 * S; ctx.shadowOffsetY = 24 * S;
      drawMiniArtCard(ctx, -bigSz / 2, -bigSz / 2, bigSz, bigSz, artIdx, 24 * S);
      ctx.restore();
      return;
    }

    // --- SCENE 6 (11.40–13.60s): "Satu klik." (One Tap + Glassmorphic Notification Stack!) ---
    if (L < 13.60) {
      const p = (L - 11.40) / 2.20;
      const tapped = p > 0.24;
      const checkPop = easeOutBack((p - 0.24) / 0.24, 1.5);

      drawTitaniumPhone(phoneX, phoneY, pw, ph, (sx, sy, sw, sh) => {
        drawMiniArtCard(ctx, sx + 22 * S, sy + 64 * S, sw - 44 * S, sw * 0.62, 0, 18 * S);
        if (tapped) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.roundRect(sx + 14 * S, sy + sh * 0.40, sw - 28 * S, sh * 0.54, 28 * S); ctx.fill();
          ctx.strokeStyle = LINE; ctx.lineWidth = 2 * S; ctx.stroke();
          ctx.save(); ctx.translate(sx + sw / 2, sy + sh * 0.53); ctx.scale(checkPop, checkPop);
          ctx.fillStyle = BRONZE; ctx.beginPath(); ctx.arc(0, 0, 42 * S, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FAF9F6'; ctx.lineWidth = 6 * S; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(-16 * S, 2 * S); ctx.lineTo(-4 * S, 14 * S); ctx.lineTo(18 * S, -12 * S); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = `800 ${Math.round(24 * S)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText('Export Berhasil', sx + sw / 2, sy + sh * 0.65);
          ctx.fillStyle = MUTED; ctx.font = `500 ${Math.round(16 * S)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText('Canva .PPTX + SVG HD Siap', sx + sw / 2, sy + sh * 0.70);
        } else {
          ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(sx + 22 * S, sy + sh - 86 * S, sw - 44 * S, 56 * S, 28 * S); ctx.fill();
          ctx.fillStyle = '#FAF9F6'; ctx.font = `700 ${Math.round(18 * S)}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('Export Canva .PPTX', sx + sw / 2, sy + sh - 58 * S);
          // Tap ripple ring
          ctx.strokeStyle = BRONZE; ctx.lineWidth = 5 * S;
          ctx.beginPath(); ctx.arc(sx + sw / 2, sy + sh - 58 * S, (22 + p * 60) * S, 0, Math.PI * 2); ctx.stroke();
        }
      });

      ctx.fillStyle = INK; ctx.font = `800 ${Math.round((isWide ? 86 : 64) * S)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Satu klik.', rightCx, headY);

      // Sliding iOS/macOS Notification Stack on right
      const notifs = [
        { t: 'Export HD 1080p Selesai', s: 'Canva Editable .PPTX & Vector .SVG siap edit.', delay: 0.22 },
        { t: 'Lisensi Komersial Aktif', s: 'Bebas watermark · siap cetak & posting 7 kanal.', delay: 0.44 },
        { t: 'KazePlay Pro Pass · 30 Hari', s: 'Buka semua 37+ seni grafis & 9 otomatisasi pro.', delay: 0.64 },
      ];
      const nw = (isWide ? 640 : 540) * S, nh = 114 * S;
      notifs.forEach((nf, idx) => {
        const np = easeOutBack((p - nf.delay) / 0.28, 1.25);
        if (np <= 0.02) return;
        const ny = headY + 125 * S + idx * (nh + 22 * S) + (1 - clamp01(np)) * 44 * S;
        ctx.save();
        ctx.globalAlpha = clamp01(np);
        ctx.shadowColor = 'rgba(14,14,16,0.10)'; ctx.shadowBlur = 32 * S; ctx.shadowOffsetY = 12 * S;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.roundRect(rightCx - nw / 2, ny, nw, nh, 24 * S); ctx.fill();
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.strokeStyle = LINE; ctx.lineWidth = 1.8 * S; ctx.stroke();
        drawKazeMark(ctx, rightCx - nw / 2 + 56 * S, ny + nh / 2, 62 * S);
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = INK; ctx.font = `800 ${Math.round(23 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(nf.t, rightCx - nw / 2 + 108 * S, ny + nh * 0.36);
        ctx.fillStyle = MUTED; ctx.font = `500 ${Math.round(17 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(nf.s, rightCx - nw / 2 + 108 * S, ny + nh * 0.68);
        ctx.fillStyle = BRONZE; ctx.textAlign = 'right'; ctx.font = `700 ${Math.round(14 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText('BARU SAJA', rightCx + nw / 2 - 28 * S, ny + nh * 0.34);
        ctx.restore();
      });
      return;
    }

    // --- SCENE 7 (13.60–16.00s): Bento All-In-One Collage -> Obsidian Flip -> Signature Closer! ---
    const p = (L - 13.60) / 2.40;
    if (p < 0.56) {
      const bp = p / 0.56;
      const inP = easeOutExpo(bp / 0.25);
      const flipDark = clamp01((bp - 0.72) / 0.22);
      const margin = 64 * S;
      const gw = W - margin * 2, gh = H - margin * 2;
      const gap = 24 * S;
      const topH = gh * 0.68, botH = gh - topH - gap;

      const cardBg = lerpRgb([255, 255, 255], [14, 14, 16], flipDark);
      const cardInk = lerpRgb([14, 14, 16], [250, 249, 246], flipDark);
      const drawBentoTile = (x, y, w, h, fn) => {
        ctx.save();
        ctx.translate(x + w / 2, y + h / 2);
        const sc = 0.88 + 0.12 * inP - flipDark * 0.08;
        ctx.scale(sc, sc);
        ctx.shadowColor = 'rgba(14,14,16,0.08)'; ctx.shadowBlur = 28 * S; ctx.shadowOffsetY = 10 * S;
        ctx.fillStyle = cardBg;
        ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 28 * S); ctx.fill();
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.strokeStyle = flipDark > 0.4 ? '#2A2A32' : LINE; ctx.lineWidth = 2 * S; ctx.stroke();
        if (fn && flipDark < 0.65) {
          ctx.globalAlpha = 1 - flipDark / 0.65;
          fn(-w / 2, -h / 2, w, h);
        }
        ctx.restore();
      };

      const c1w = gw * 0.34, c2w = gw * 0.34, c3w = gw - c1w - c2w - gap * 2;
      // Tile 1: Tall Featured Picasso Art Specimen
      drawBentoTile(margin, margin, c1w, topH, (x, y, w, h) => {
        drawMiniArtCard(ctx, x + 26 * S, y + 72 * S, w - 52 * S, h - 134 * S, 0, 18 * S);
        ctx.fillStyle = cardInk; ctx.font = `800 ${Math.round(24 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('Fine Art Collection', x + 28 * S, y + 28 * S);
        ctx.fillStyle = BRONZE; ctx.font = `700 ${Math.round(15 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText('✓ 100% VECTOR EDITABLE', x + 28 * S, y + h - 42 * S);
      });
      // Tile 2 Top: Op-Art Preview + Live Counter Bottom
      const midH = (topH - gap) / 2;
      drawBentoTile(margin + c1w + gap, margin, c2w, midH, (x, y, w, h) => {
        drawMiniArtCard(ctx, x + 20 * S, y + 20 * S, w - 40 * S, h - 40 * S, 1, 16 * S);
      });
      drawBentoTile(margin + c1w + gap, margin + midH + gap, c2w, midH, (x, y, w, h) => {
        const rating = (3.8 + easeOutCubic(bp / 0.55) * 1.1).toFixed(1);
        ctx.fillStyle = cardInk; ctx.font = `800 ${Math.round(88 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(rating, x + 36 * S, y + h * 0.42);
        ctx.fillStyle = BRONZE; ctx.font = `700 ${Math.round(28 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText('★ ★ ★ ★ ★', x + 36 * S, y + h * 0.72);
        ctx.fillStyle = MUTED; ctx.font = `600 ${Math.round(16 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText('STANDAR STUDIO DUNIA', x + 36 * S, y + h * 0.87);
      });
      // Tile 3: Export Formats & Live Speed
      drawBentoTile(margin + c1w + c2w + gap * 2, margin, c3w, midH, (x, y, w, h) => {
        ctx.fillStyle = BRONZE; ctx.font = `700 ${Math.round(15 * S)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('EXPORT INSTAN', x + 28 * S, y + 28 * S);
        ctx.fillStyle = cardInk; ctx.font = `400 ${Math.round(48 * S)}px "Instrument Serif", Georgia, serif`;
        ctx.fillText('PPTX · SVG · PDF', x + 28 * S, y + 66 * S);
        // Sun-arc progress meter
        ctx.strokeStyle = BRONZE; ctx.lineWidth = 4 * S;
        ctx.beginPath(); ctx.arc(x + w / 2, y + h - 36 * S, Math.min(w, h) * 0.34, Math.PI, Math.PI + Math.PI * clamp01(bp * 1.6)); ctx.stroke();
      });
      drawBentoTile(margin + c1w + c2w + gap * 2, margin + midH + gap, c3w, midH, (x, y, w, h) => {
        drawMiniArtCard(ctx, x + 24 * S, y + 24 * S, h - 48 * S, h - 48 * S, 4, 16 * S);
        ctx.fillStyle = cardInk; ctx.font = `800 ${Math.round(22 * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('Pro Pass', x + h - 8 * S, y + 40 * S);
        ctx.fillStyle = BRONZE; ctx.font = `700 ${Math.round(20 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText('Rp 49rb', x + h - 8 * S, y + 76 * S);
      });
      // Bottom Full-Width Burnished Bronze Bar ("Semua dalam satu studio.")
      ctx.save();
      ctx.fillStyle = lerpRgb([154, 118, 64], [14, 14, 16], flipDark);
      ctx.beginPath(); ctx.roundRect(margin, margin + topH + gap, gw, botH, 28 * S); ctx.fill();
      if (flipDark < 0.65) {
        ctx.globalAlpha = 1 - flipDark / 0.65;
        ctx.fillStyle = '#FAF9F6'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round((isWide ? 56 : 40) * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText('Semua dalam satu studio.', margin + 44 * S, margin + topH + gap + botH / 2);
        // Sliding art thumbnails on right side of bronze bar
        for (let i = 0; i < 4; i++) {
          const tsz = botH * 0.66;
          drawMiniArtCard(ctx, margin + gw - (i + 1) * (tsz + 18 * S) - 24 * S, margin + topH + gap + (botH - tsz) / 2, tsz, tsz, (i + 2) % 6, 12 * S);
        }
      }
      ctx.restore();
    } else {
      // Signature Clean Finale Closer
      const fp = (p - 0.56) / 0.44;
      const pop = easeOutBack(fp / 0.42, 1.3);
      ctx.save();
      ctx.translate(cx, cy - 34 * S);
      ctx.scale(0.84 + 0.16 * pop, 0.84 + 0.16 * pop);
      drawWordmarkAndArc(0, 0, (isWide ? 156 : 112) * S, easeOutExpo((fp - 0.12) / 0.45), 1);
      ctx.restore();
      if (fp > 0.25) {
        const ta = easeOutCubic((fp - 0.25) / 0.35);
        ctx.save(); ctx.globalAlpha = ta;
        ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `500 ${Math.round((isWide ? 36 : 28) * S)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText('Dari ide hingga karya kelas dunia.', cx, cy + 162 * S + (1 - ta) * 18 * S);
        ctx.fillStyle = BRONZE; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(D.url.toLowerCase(), cx, cy + 216 * S + (1 - ta) * 18 * S);
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // FILM 03: PICASSO x IKKO TANAKA x STUDIO DUMBAR MUSEUM KINETIC REEL (14s HD)
  // =========================================================================
  function drawPicassoGalleryReel(ctx, W, H, t, D, cueState) {
    const L = t % 14.0;
    const cx = W / 2, cy = H / 2;
    const isWide = W >= H;
    const S = Math.min(W, H) / 1080;

    const cue = L < 3.2 ? 0 : L < 6.4 ? 1 : L < 9.6 ? 2 : L < 11.8 ? 3 : 4;
    if (cueState && cueState.playing && cue !== cueState.lastCue) {
      cueState.lastCue = cue;
      if (cue === 0) AudioStudio.sfx('pop');
      else if (cue === 1 || cue === 2) AudioStudio.sfx('whoosh');
      else if (cue === 3) AudioStudio.sfx('click');
      else AudioStudio.sfx('chime');
    }

    ctx.filter = 'none'; ctx.globalAlpha = 1;

    // Act 1 (0.0–3.2s): Animated Swiss Op-Art 72-Ray Polaris Starburst
    if (L < 3.2) {
      const p = L / 3.2;
      const g = ctx.createRadialGradient(cx, cy * 0.9, 20, cx, cy, Math.max(W, H) * 0.72);
      g.addColorStop(0, '#143326'); g.addColorStop(0.6, '#081812'); g.addColorStop(1, '#040A07');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      const grow = easeOutExpo(p / 0.55);
      const rot = p * 0.35;
      ctx.save(); ctx.translate(cx, cy - 60 * S); ctx.rotate(rot);
      for (let i = 0; i < 72; i++) {
        const a = (i * Math.PI * 2) / 72;
        const pk = Math.pow(Math.abs(Math.cos(a * 2)), 3.0);
        const rIn = 46 * S, rOut = (165 + pk * 250) * S * grow;
        ctx.strokeStyle = i % 9 === 0 ? 'rgba(245,226,176,0.95)' : (i % 3 === 0 ? 'rgba(212,184,134,0.52)' : 'rgba(212,184,134,0.20)');
        ctx.lineWidth = (i % 9 === 0 ? 3.2 : 1.3) * S;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn); ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut); ctx.stroke();
      }
      ctx.fillStyle = '#FAF4E4'; ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4; const r = (i % 2 === 0 ? 115 : 22) * S * easeOutBack(p / 0.45);
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();

      const ta = easeOutCubic((p - 0.22) / 0.35);
      ctx.save(); ctx.globalAlpha = ta;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#E2C88E'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('SWISS OP-ART  ·  PURE VECTOR FINE ART', cx, H - 220 * S);
      ctx.fillStyle = '#FAF4E4'; ctx.font = `400 ${Math.round((isWide ? 96 : 74) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText(D.isSelf ? 'Seni Mahal. Bukan Template.' : D.title.slice(0, 30), cx, H - 135 * S);
      ctx.restore();
      return;
    }

    // Act 2 (3.2–6.4s): Ikko Tanaka 6-Tile Sacred Geometry Live Assembly
    if (L < 6.4) {
      const p = (L - 3.2) / 3.2;
      ctx.fillStyle = '#F3EEE2'; ctx.fillRect(0, 0, W, H);
      const artSz = (isWide ? 760 : 720) * S;
      const ax = isWide ? W * 0.54 : cx - artSz / 2;
      const ay = isWide ? cy - artSz / 2 : H * 0.38;
      ctx.save();
      ctx.globalAlpha = easeOutExpo(p / 0.25);
      const slide = (1 - easeOutExpo(p / 0.42)) * 90 * S;
      drawMiniArtCard(ctx, ax + slide, ay, artSz, artSz, 0, 0);
      ctx.restore();

      ctx.save();
      const tx = isWide ? W * 0.08 : W * 0.08;
      const ty = isWide ? H * 0.28 : H * 0.12;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#B54A28'; ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('02 / IKKO TANAKA × PENTAGRAM', tx, ty);
      ctx.fillStyle = '#0F3124'; ctx.font = `400 ${Math.round((isWide ? 112 : 82) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Setiap garis', tx, ty + 48 * S);
      ctx.fillStyle = '#B54A28'; ctx.font = `italic 400 ${Math.round((isWide ? 112 : 82) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('punya makna.', tx, ty + (isWide ? 158 : 132) * S);
      ctx.restore();
      return;
    }

    // Act 3 (6.4–9.6s): Studio Dumbar Kinetic Wave + Picasso Cubist Duality Split
    if (L < 9.6) {
      const p = (L - 6.4) / 3.2;
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      // Swiss precision grid
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1.5;
      for (let gx = 0; gx < W; gx += 160 * S) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy < H; gy += 160 * S) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

      const barW = W * easeOutExpo(p / 0.35);
      ctx.fillStyle = '#E63222';
      ctx.fillRect(0, cy - 110 * S, barW * 0.68, 190 * S);
      const slide = (1 - easeOutExpo(p / 0.42)) * 120 * S;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round((isWide ? 185 : 132) * S)}px "Syne", "Plus Jakarta Sans", sans-serif`;
      ctx.strokeStyle = 'rgba(244,240,230,0.28)'; ctx.lineWidth = 3 * S;
      ctx.strokeText('KINETIC', 84 * S + slide, cy - 175 * S);
      ctx.fillStyle = '#0B0B0D'; ctx.fillText('KINETIC', 84 * S - slide * 0.5, cy - 15 * S);
      ctx.fillStyle = '#F4F0E6'; ctx.fillText('DESIGN.', 84 * S + slide * 0.3, cy + 165 * S);

      // Picasso Cubist fine-art print framed cleanly on right
      const cSz = (isWide ? 360 : 280) * S;
      const pop = easeOutBack((p - 0.18) / 0.35, 1.3);
      ctx.save();
      ctx.translate(isWide ? W * 0.80 : cx, isWide ? cy : H * 0.22);
      ctx.scale(pop, pop);
      drawMiniArtCard(ctx, -cSz / 2, -cSz / 2, cSz, cSz, 5, 6 * S);
      ctx.restore();
      return;
    }

    // Act 4 (9.6–11.8s): Teenage Engineering Isometric 3D Monolith Unfolding
    if (L < 11.8) {
      const p = (L - 9.6) / 2.2;
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      const sz = (isWide ? 240 : 190) * S;
      const sx = isWide ? W * 0.62 : cx, sy = isWide ? cy + 30 * S : cy - 80 * S;
      const slabs = [
        { z: 120, col: '#141418', str: '#52525B', d: 0.0 },
        { z: 0, col: '#1E1D1A', str: '#9A7640', d: 0.14 },
        { z: -120, col: '#D4B886', str: '#FAF9F6', d: 0.28 },
      ];
      slabs.forEach((sl) => {
        const sp = easeOutBack((p - sl.d) / 0.42, 1.3);
        const yy = sy + sl.z * S + (1 - clamp01(sp)) * 180 * S;
        ctx.save(); ctx.globalAlpha = clamp01(sp);
        ctx.fillStyle = sl.col; ctx.strokeStyle = sl.str; ctx.lineWidth = 2.5 * S;
        ctx.beginPath();
        ctx.moveTo(sx, yy - sz * 0.52); ctx.lineTo(sx + sz, yy); ctx.lineTo(sx, yy + sz * 0.52); ctx.lineTo(sx - sz, yy); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
      });
      // Red Teenage Engineering datum target
      const tp = easeOutBack((p - 0.42) / 0.3);
      ctx.save(); ctx.translate(sx, sy - 120 * S); ctx.scale(tp, tp);
      ctx.strokeStyle = '#F9572A'; ctx.lineWidth = 4 * S;
      ctx.beginPath(); ctx.arc(0, 0, 28 * S, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#F9572A'; ctx.beginPath(); ctx.arc(0, 0, 7 * S, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#D4B886'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(22 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText('04 / CORPORATE ARCHITECTURAL 3D', 84 * S, isWide ? H * 0.30 : H * 0.66);
      ctx.fillStyle = '#FAF9F6'; ctx.font = `400 ${Math.round((isWide ? 96 : 68) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('100% Editable', 84 * S, isWide ? H * 0.37 : H * 0.72);
      ctx.fillStyle = '#D4B886'; ctx.font = `italic 400 ${Math.round((isWide ? 96 : 68) * S)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('di Browser & Canva.', 84 * S, isWide ? H * 0.48 : H * 0.80);
      return;
    }

    // Act 5 (11.8–14.0s): Archival Museum Closer
    const p = (L - 11.8) / 2.2;
    ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
    const pop = easeOutBack(p / 0.35, 1.5);
    ctx.save(); ctx.translate(cx, cy - 42 * S); ctx.scale(pop, pop);
    drawKazeMark(ctx, 0, 0, 148 * S);
    ctx.restore();
    if (p > 0.24) {
      const ta = easeOutCubic((p - 0.24) / 0.35);
      ctx.save(); ctx.globalAlpha = ta;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0E0E10'; ctx.font = `700 ${Math.round(38 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(D.brandLower.toUpperCase().split('').join(' '), cx, cy + 88 * S);
      ctx.fillStyle = '#9A7640'; ctx.font = `700 ${Math.round(24 * S)}px "JetBrains Mono", monospace`;
      ctx.fillText(D.url.toLowerCase(), cx, cy + 146 * S);
      ctx.restore();
    }
  }

  return { AudioStudio, drawKeynoteCommerce, drawPicassoGalleryReel, drawMiniArtCard, drawKazeMark };
})();
