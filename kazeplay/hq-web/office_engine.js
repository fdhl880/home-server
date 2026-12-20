// KazePlay HQ — Viral 2.5D Isometric Startup Virtual Office Renderer (60fps High-DPI Canvas)
// True 3D isometric floorplan with Oak Parquet, Glass Partitions, Panoramic Skyline Windows,
// Day/Sunset/Night Lighting, Blinking Server Racks, Espresso Steam, & Living Walking AI Employees.

window.KazeOffice = (function () {
  let canvas, ctx;
  let originX = 560, originY = 148;
  const TW = 48; // half tile width
  const TH = 24; // half tile height
  const ZU = 22; // height unit

  let state = {
    selectedId: 'bima',
    nightMode: false,
    autoLight: true,
    workersData: {},
    netProfitText: 'Rp 0',
    paidOrders: 0,
    gateway: 'MULTI-PAY',
    onSelect: null,
  };

  // Isometric projection helper (grid x, y, height z -> screen sx, sy)
  function iso(gx, gy, gz = 0) {
    return {
      x: originX + (gx - gy) * (TW / 2),
      y: originY + (gx + gy) * (TH / 2) - gz * ZU,
    };
  }

  function poly(pts, fill, stroke, lw = 1) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  // Draw a true 3D extruded isometric box
  function isoBox(gx, gy, gz, w, d, h, topCol, leftCol, rightCol, stroke = null) {
    const p000 = iso(gx, gy, gz);
    const p100 = iso(gx + w, gy, gz);
    const p110 = iso(gx + w, gy + d, gz);
    const p010 = iso(gx, gy + d, gz);

    const p001 = iso(gx, gy, gz + h);
    const p101 = iso(gx + w, gy, gz + h);
    const p111 = iso(gx + w, gy + d, gz + h);
    const p011 = iso(gx, gy + d, gz + h);

    // Left face (facing +y)
    poly([p010, p110, p111, p011], leftCol, stroke, 0.8);
    // Right face (facing +x)
    poly([p100, p110, p111, p101], rightCol, stroke, 0.8);
    // Top face
    poly([p001, p101, p111, p011], topCol, stroke, 0.8);
  }

  function isoTile(gx, gy, w, d, fill, stroke = null, lw = 1) {
    poly([iso(gx, gy, 0), iso(gx + w, gy, 0), iso(gx + w, gy + d, 0), iso(gx, gy + d, 0)], fill, stroke, lw);
  }

  // Living Employee Agents with desk position + periodic autonomous walk loops!
  const AGENTS = [
    {
      id: 'raka', name: 'Raka', role: 'Studio Desain', shirt: '#ec4899', shirtDark: '#be185d', hair: '#1e1b4b', pants: '#1e293b',
      desk: { x: 2.2, y: 5.5 }, seat: { x: 2.1, y: 6.4 },
      waypoints: [
        { x: 2.1, y: 6.4, hold: 11, act: 'DESIGN', prop: null },
        { x: 5.4, y: 6.8, hold: 1, act: 'WALK', prop: null },
        { x: 5.4, y: 10.1, hold: 4, act: 'COFFEE', prop: 'mug' },
        { x: 5.4, y: 6.8, hold: 1, act: 'WALK', prop: 'mug' },
        { x: 2.1, y: 6.4, hold: 6, act: 'DESIGN', prop: null },
      ],
      phaseOffset: 0,
    },
    {
      id: 'sinta', name: 'Sinta', role: 'Medsos & Iklan', shirt: '#8b5cf6', shirtDark: '#6d28d9', hair: '#3b0764', pants: '#312e81',
      desk: { x: 2.2, y: 9.2 }, seat: { x: 2.1, y: 10.1 },
      waypoints: [
        { x: 2.1, y: 10.1, hold: 9, act: 'BROADCAST', prop: null },
        { x: 4.5, y: 9.6, hold: 1, act: 'WALK', prop: 'doc' },
        { x: 5.4, y: 3.6, hold: 3.5, act: 'REPORT', prop: 'doc' },
        { x: 4.5, y: 9.6, hold: 1, act: 'WALK', prop: null },
        { x: 2.1, y: 10.1, hold: 7, act: 'BROADCAST', prop: null },
      ],
      phaseOffset: 5.5,
    },
    {
      id: 'bima', name: 'Bima', role: 'Kasir & Finance', shirt: '#10b981', shirtDark: '#047857', hair: '#064e3b', pants: '#1e293b',
      desk: { x: 8.6, y: 5.5 }, seat: { x: 8.5, y: 6.4 },
      waypoints: [
        { x: 8.5, y: 6.4, hold: 8, act: 'CASHIER', prop: null },
        { x: 6.4, y: 5.6, hold: 1, act: 'WALK', prop: 'cash' },
        { x: 6.0, y: 3.4, hold: 3.5, act: 'DEPOSIT', prop: 'cash' },
        { x: 6.4, y: 5.6, hold: 1, act: 'WALK', prop: null },
        { x: 8.5, y: 6.4, hold: 8, act: 'CASHIER', prop: null },
      ],
      phaseOffset: 10.2,
    },
    {
      id: 'ardi', name: 'Ardi', role: 'Security & Server', shirt: '#f59e0b', shirtDark: '#b45309', hair: '#451a03', pants: '#0f172a',
      desk: { x: 8.6, y: 9.2 }, seat: { x: 8.5, y: 10.1 },
      waypoints: [
        { x: 8.5, y: 10.1, hold: 10, act: 'GUARD', prop: null },
        { x: 10.1, y: 9.8, hold: 1, act: 'WALK', prop: null },
        { x: 10.3, y: 4.2, hold: 4, act: 'SERVER', prop: null },
        { x: 10.1, y: 9.8, hold: 1, act: 'WALK', prop: null },
        { x: 8.5, y: 10.1, hold: 6, act: 'GUARD', prop: null },
      ],
      phaseOffset: 15.8,
    },
  ];

  let screenPositions = {}; // id -> {x, y} for hit-testing clicks

  function getAgentPose(agent, t) {
    const wps = agent.waypoints;
    const segDurs = wps.map((w, i) => {
      const nxt = wps[(i + 1) % wps.length];
      const dist = Math.hypot(nxt.x - w.x, nxt.y - w.y);
      return { hold: w.hold, move: dist * 0.65 };
    });
    const total = segDurs.reduce((a, b) => a + b.hold + b.move, 0);
    let local = (t + agent.phaseOffset) % total;

    for (let i = 0; i < wps.length; i++) {
      const cur = wps[i];
      const nxt = wps[(i + 1) % wps.length];
      const { hold, move } = segDurs[i];
      if (local <= hold) {
        const seated = Math.hypot(cur.x - agent.seat.x, cur.y - agent.seat.y) < 0.25;
        return { x: cur.x, y: cur.y, walking: false, seated, act: cur.act, prop: cur.prop };
      }
      local -= hold;
      if (local <= move && move > 0.01) {
        const u = local / move;
        return {
          x: cur.x + (nxt.x - cur.x) * u,
          y: cur.y + (nxt.y - cur.y) * u,
          walking: true,
          seated: false,
          act: 'WALK',
          prop: cur.prop,
        };
      }
      local -= move;
    }
    return { x: agent.seat.x, y: agent.seat.y, walking: false, seated: true, act: 'WORK', prop: null };
  }

  function drawSkyBackdrop(W, H, night, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (night) {
      grad.addColorStop(0, '#070d1f');
      grad.addColorStop(0.55, '#0f1b38');
      grad.addColorStop(1, '#111827');
    } else {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.45, '#1e293b');
      grad.addColorStop(1, '#0f172a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle glowing stars / ambient studio dots in outer void
    for (let i = 0; i < 26; i++) {
      const sx = (i * 97 + 43) % W;
      const sy = (i * 53 + 21) % (H * 0.48);
      const a = 0.25 + 0.35 * Math.sin(t * 1.8 + i);
      ctx.fillStyle = `rgba(148, 163, 184, ${a.toFixed(2)})`;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  function drawWallsAndWindows(night, t) {
    const N = 12;
    const wallH = 3.2;

    // Floor Slab Thickness (3D floating diorama platform!)
    isoBox(0, 0, -0.55, N, N, 0.55, '#d6b68c', '#475569', '#334155');

    // Warm Oak Wood Parquet Tiles (12x12)
    for (let gx = 0; gx < N; gx++) {
      for (let gy = 0; gy < N; gy++) {
        const alt = (gx + gy) % 2 === 0;
        const fill = night
          ? (alt ? '#8c6d4f' : '#806246')
          : (alt ? '#deb98a' : '#d4ae7f');
        const stroke = night ? 'rgba(30,20,10,0.22)' : 'rgba(120,76,34,0.16)';
        isoTile(gx, gy, 1, 1, fill, stroke, 0.7);
      }
    }

    // Zone Carpets (gives true architectural room identity!)
    isoTile(3.8, 0.5, 4.4, 3.2, night ? '#1e3a5f' : '#2563eb', 'rgba(255,255,255,0.2)', 1.2); // CEO Executive Rug
    isoTile(0.6, 4.4, 3.6, 3.3, night ? '#4c1d4b' : '#db2777', 'rgba(255,255,255,0.16)', 1);   // Raka Design Rug
    isoTile(0.6, 8.2, 3.6, 3.3, night ? '#3b1d6a' : '#7c3aed', 'rgba(255,255,255,0.16)', 1);   // Sinta Medsos Rug
    isoTile(7.0, 4.4, 3.6, 3.3, night ? '#064e3b' : '#059669', 'rgba(255,255,255,0.16)', 1);   // Bima Finance Rug
    isoTile(7.0, 8.2, 4.4, 3.3, night ? '#451a03' : '#d97706', 'rgba(255,255,255,0.16)', 1);   // Ardi Security Rug
    isoTile(4.5, 8.8, 2.2, 2.7, night ? '#334155' : '#f1f5f9', 'rgba(15,23,42,0.14)', 1);      // Lounge Pantry Rug

    // Back Left Wall (along y = 0, x from 0..12)
    poly([iso(0, 0, 0), iso(N, 0, 0), iso(N, 0, wallH), iso(0, 0, wallH)], night ? '#1e293b' : '#f1f5f9', '#334155', 1.2);
    // Back Right Wall (along x = 0, y from 0..12)
    poly([iso(0, 0, 0), iso(0, N, 0), iso(0, N, wallH), iso(0, 0, wallH)], night ? '#162032' : '#e2e8f0', '#334155', 1.2);

    // Wall Trim Baseboard
    poly([iso(0, 0, 0), iso(N, 0, 0), iso(N, 0, 0.25), iso(0, 0, 0.25)], '#475569');
    poly([iso(0, 0, 0), iso(0, N, 0), iso(0, N, 0.25), iso(0, 0, 0.25)], '#334155');

    // Panoramic Office Windows on Left Wall (showing City Skyline!)
    const winSky = night ? '#09152e' : '#38bdf8';
    const drawWin = (x1, x2) => {
      const pts = [iso(x1, 0.02, 0.9), iso(x2, 0.02, 0.9), iso(x2, 0.02, 2.65), iso(x1, 0.02, 2.65)];
      poly(pts, winSky, '#0f172a', 2.2);
      // City skyline silhouettes inside window
      const b1 = [iso(x1 + 0.2, 0.02, 0.9), iso(x1 + 0.85, 0.02, 0.9), iso(x1 + 0.85, 0.02, 1.9), iso(x1 + 0.2, 0.02, 1.9)];
      const b2 = [iso(x1 + 0.95, 0.02, 0.9), iso(x2 - 0.2, 0.02, 0.9), iso(x2 - 0.2, 0.02, 2.2), iso(x1 + 0.95, 0.02, 2.2)];
      poly(b1, night ? '#1e293b' : '#0284c7');
      poly(b2, night ? '#172554' : '#0369a1');
      if (night) {
        // Twinkling office skyscraper lights
        for (let wy = 1.15; wy < 2.0; wy += 0.32) {
          const wp = iso(x1 + 1.15, 0.03, wy);
          ctx.fillStyle = Math.sin(t * 2 + wy * 5) > -0.3 ? '#fde047' : '#38bdf8';
          ctx.fillRect(wp.x, wp.y, 3, 3);
        }
      }
      // Glass diagonal reflection streak
      poly([iso(x1 + 0.1, 0.03, 1.2), iso(x1 + 0.45, 0.03, 1.2), iso(x1 + 1.0, 0.03, 2.55), iso(x1 + 0.65, 0.03, 2.55)], 'rgba(255,255,255,0.14)');
    };
    drawWin(0.9, 3.1);
    drawWin(8.6, 11.1);

    // Executive Giant Wall Telemetry Screen in CEO Suite (x = 4.2..7.8 on Back Wall)
    const tvPts = [iso(4.1, 0.04, 0.85), iso(7.9, 0.04, 0.85), iso(7.9, 0.04, 2.7), iso(4.1, 0.04, 2.7)];
    poly(tvPts, '#090f1d', '#38bdf8', 2.4);

    // Draw skewed telemetry text cleanly near CEO TV center
    const tvC = iso(6.0, 0.05, 1.85);
    ctx.save();
    ctx.translate(tvC.x, tvC.y);
    ctx.transform(1, 0.5, 0, 1, 0, 0);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 9.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KAZEPLAY HQ LIVE TELEMETRY', 0, -14);
    ctx.fillStyle = '#34d399';
    ctx.font = '800 14px Plus Jakarta Sans, sans-serif';
    ctx.fillText(state.netProfitText, 0, 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 8.5px Plus Jakarta Sans, sans-serif';
    ctx.fillText(`${state.paidOrders} Order Lunas • 4/4 Bot Aktif`, 0, 18);
    ctx.restore();

    // Pantone & Social Wall Art on Right-Back Wall (x = 0, y = 4.8..10.5)
    // Creative Studio Color Swatch Board
    poly([iso(0.04, 4.7, 1.1), iso(0.04, 7.1, 1.1), iso(0.04, 7.1, 2.45), iso(0.04, 4.7, 2.45)], '#ffffff', '#94a3b8', 1.4);
    const swCols = ['#ec4899', '#f59e0b', '#10b981', '#38bdf8', '#6366f1'];
    swCols.forEach((col, i) => {
      const sy1 = 4.9 + i * 0.42;
      poly([iso(0.06, sy1, 1.35), iso(0.06, sy1 + 0.3, 1.35), iso(0.06, sy1 + 0.3, 2.2), iso(0.06, sy1, 2.2)], col);
    });

    // Social Media Growth Whiteboard (Sinta wall)
    poly([iso(0.04, 8.5, 1.05), iso(0.04, 11.1, 1.05), iso(0.04, 11.1, 2.45), iso(0.04, 8.5, 2.45)], '#0f172a', '#a855f7', 1.8);
    const gp1 = iso(0.08, 8.8, 1.35), gp2 = iso(0.08, 9.5, 1.65), gp3 = iso(0.08, 10.1, 1.55), gp4 = iso(0.08, 10.8, 2.15);
    ctx.beginPath();
    ctx.moveTo(gp1.x, gp1.y); ctx.lineTo(gp2.x, gp2.y); ctx.lineTo(gp3.x, gp3.y); ctx.lineTo(gp4.x, gp4.y);
    ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.4; ctx.stroke();

    // Glass Partition separating CEO Office from Floor
    poly([iso(3.8, 3.7, 0), iso(5.2, 3.7, 0), iso(5.2, 3.7, 2.0), iso(3.8, 3.7, 2.0)], 'rgba(56,189,248,0.14)', 'rgba(148,163,184,0.55)', 1.2);
    poly([iso(6.8, 3.7, 0), iso(8.2, 3.7, 0), iso(8.2, 3.7, 2.0), iso(6.8, 3.7, 2.0)], 'rgba(56,189,248,0.14)', 'rgba(148,163,184,0.55)', 1.2);
  }

  function drawPlant(gx, gy) {
    isoBox(gx, gy, 0, 0.55, 0.55, 0.5, '#b45309', '#92400e', '#78350f');
    const c = iso(gx + 0.28, gy + 0.28, 0.85);
    ctx.fillStyle = '#059669'; ctx.beginPath(); ctx.arc(c.x, c.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.arc(c.x - 6, c.y - 5, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(c.x + 6, c.y - 4, 8, 0, Math.PI * 2); ctx.fill();
  }

  function drawServerRacks(t) {
    // 3 Tall 3D Server Racks in Ardi's Right-Wing Server Room
    for (let i = 0; i < 3; i++) {
      const gx = 10.6;
      const gy = 1.6 + i * 1.15;
      isoBox(gx, gy, 0, 0.85, 0.85, 2.2, '#334155', '#0f172a', '#1e293b', '#475569');
      for (let r = 0; r < 5; r++) {
        const lp = iso(gx + 0.18, gy + 0.86, 0.35 + r * 0.36);
        const on = Math.sin(t * 6 + i * 2 + r * 1.3) > 0;
        ctx.fillStyle = on ? '#10b981' : '#065f46';
        ctx.fillRect(lp.x, lp.y, 4, 3);
        ctx.fillStyle = !on ? '#38bdf8' : '#1e3a8a';
        ctx.fillRect(lp.x + 7, lp.y + 3, 4, 3);
      }
    }
    // Rotating Anti-Judol Green Firewall Hologram Radar near Server Room
    const rc = iso(10.5, 6.1, 0.6);
    ctx.save();
    ctx.strokeStyle = 'rgba(16,185,129,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(rc.x, rc.y, 18, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    const ang = t * 2.6;
    ctx.beginPath();
    ctx.moveTo(rc.x, rc.y);
    ctx.lineTo(rc.x + Math.cos(ang) * 17, rc.y + Math.sin(ang) * 8.5);
    ctx.strokeStyle = '#34d399';
    ctx.stroke();
    ctx.restore();
  }

  function drawEspressoBar(t) {
    // Pantry Counter
    isoBox(4.7, 9.6, 0, 1.8, 0.75, 0.82, '#f8fafc', '#cbd5e1', '#94a3b8', '#64748b');
    // Chrome Espresso Machine
    isoBox(5.1, 9.7, 0.82, 0.55, 0.45, 0.55, '#475569', '#1e293b', '#334155');
    // Rising Animated Coffee Steam Wisps!
    const stBase = iso(5.38, 9.9, 1.45);
    for (let s = 0; s < 3; s++) {
      const cyc = (t * 0.8 + s * 0.33) % 1;
      const sx = stBase.x + Math.sin(t * 3 + s * 2) * 4;
      const sy = stBase.y - cyc * 24;
      ctx.fillStyle = `rgba(255,255,255,${(0.65 * (1 - cyc)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5 + cyc * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cozy Lounge Sofa
    isoBox(4.8, 10.75, 0, 1.65, 0.65, 0.42, '#3b82f6', '#1d4ed8', '#1e40af');
    isoBox(4.8, 11.2, 0.42, 1.65, 0.2, 0.45, '#60a5fa', '#2563eb', '#1e40af');
  }

  function drawCEODesk(night) {
    // Executive Mahogany Desk
    isoBox(4.9, 1.7, 0, 2.2, 0.95, 0.72, '#92400e', '#78350f', '#451a03');
    // CEO Laptop + Warm Desk Lamp
    isoBox(5.6, 1.95, 0.72, 0.65, 0.42, 0.08, '#e2e8f0', '#94a3b8', '#64748b');
    isoBox(5.6, 1.95, 0.8, 0.65, 0.07, 0.38, '#38bdf8', '#0f172a', '#1e293b');
    // Gold Lamp Halo at Night
    if (night) {
      const lp = iso(6.7, 2.0, 1.0);
      const gr = ctx.createRadialGradient(lp.x, lp.y, 2, lp.x, lp.y, 58);
      gr.addColorStop(0, 'rgba(251,191,36,0.42)');
      gr.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(lp.x, lp.y, 58, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawWorkstation(agent, monitorCol, isSel, night, t) {
    const { x, y } = agent.desk;
    // Selection Floor Glow Ring
    if (isSel) {
      isoTile(x - 0.8, y - 0.5, 3.0, 2.6, 'rgba(56,189,248,0.16)', '#38bdf8', 2);
    }
    // Modern Desk
    isoBox(x - 0.4, y, 0, 2.0, 0.85, 0.68, night ? '#475569' : '#f8fafc', '#cbd5e1', '#94a3b8', 'rgba(15,23,42,0.18)');
    // Dual Glowing Monitors
    const pulse = 0.78 + 0.22 * Math.sin(t * 3.2 + agent.phaseOffset);
    isoBox(x - 0.15, y + 0.15, 0.68, 0.75, 0.12, 0.55, '#1e293b', '#0f172a', '#0f172a');
    isoBox(x + 0.72, y + 0.15, 0.68, 0.68, 0.12, 0.5, '#1e293b', '#0f172a', '#0f172a');

    // Screen Glow Faces
    ctx.save();
    ctx.globalAlpha = pulse;
    poly([iso(x - 0.1, y + 0.28, 0.76), iso(x + 0.55, y + 0.28, 0.76), iso(x + 0.55, y + 0.28, 1.18), iso(x - 0.1, y + 0.28, 1.18)], monitorCol);
    poly([iso(x + 0.76, y + 0.28, 0.76), iso(x + 1.35, y + 0.28, 0.76), iso(x + 1.35, y + 0.28, 1.13), iso(x + 0.76, y + 0.28, 1.13)], monitorCol);
    ctx.restore();

    // Floating Money Sparkles on Bima's Finance Desk!
    if (agent.id === 'bima') {
      const mC = iso(x + 0.6, y + 0.4, 1.5 + ((t * 0.6) % 0.9));
      ctx.fillStyle = `rgba(52, 211, 153, ${(1 - ((t * 0.6) % 0.9)).toFixed(2)})`;
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText('Rp+', mC.x - 10, mC.y);
    }

    // Broadcast Signal Waves on Sinta's Medsos Desk!
    if (agent.id === 'sinta') {
      const rC = iso(x + 0.1, y + 0.2, 1.45);
      const rad = 6 + ((t * 14) % 18);
      ctx.strokeStyle = `rgba(168, 85, 247, ${(1 - ((t * 14) % 18) / 18).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(rC.x, rC.y, rad, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();
    }
  }

  function drawAgentCharacter(agent, pose, isSel, t) {
    const bob = pose.walking ? Math.abs(Math.sin(t * 11)) * 0.12 : Math.sin(t * 4 + agent.phaseOffset) * 0.04;
    const base = iso(pose.x, pose.y, 0);
    screenPositions[agent.id] = { x: base.x, y: base.y - 24 };

    // Soft Floor Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 2, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swivel Chair when seated
    if (pose.seated) {
      isoBox(pose.x - 0.25, pose.y - 0.25, 0.05, 0.55, 0.55, 0.38, '#334155', '#1e293b', '#0f172a');
    }

    // Legs / Pants
    const legOff = pose.walking ? Math.sin(t * 11) * 4 : 0;
    const pFoot = iso(pose.x, pose.y, 0.18 + bob);
    ctx.fillStyle = agent.pants;
    ctx.fillRect(pFoot.x - 7, pFoot.y - 10 + legOff * 0.4, 5, 11);
    ctx.fillRect(pFoot.x + 2, pFoot.y - 10 - legOff * 0.4, 5, 11);

    // Torso / Shirt (3D shaded)
    const pBody = iso(pose.x, pose.y, 0.65 + bob);
    ctx.fillStyle = agent.shirt;
    ctx.beginPath();
    ctx.roundRect(pBody.x - 10, pBody.y - 14, 20, 20, 5);
    ctx.fill();
    ctx.fillStyle = agent.shirtDark;
    ctx.fillRect(pBody.x + 2, pBody.y - 14, 8, 20);

    // Typing / Carrying Arms
    const armY = pose.seated ? Math.sin(t * 15 + agent.phaseOffset) * 2.5 : 0;
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(pBody.x - 13, pBody.y - 6 + armY, 5, 7);
    ctx.fillRect(pBody.x + 8, pBody.y - 6 - armY, 5, 7);

    // Carried Prop (Coffee Mug / Cash Order / Report Folder)
    if (pose.prop === 'mug') {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(pBody.x + 11, pBody.y - 8, 6, 6);
      ctx.fillStyle = '#92400e'; ctx.fillRect(pBody.x + 12, pBody.y - 8, 4, 2);
    } else if (pose.prop === 'cash') {
      ctx.fillStyle = '#10b981'; ctx.fillRect(pBody.x + 10, pBody.y - 9, 9, 6);
    } else if (pose.prop === 'doc') {
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(pBody.x + 10, pBody.y - 10, 8, 9);
    }

    // Head + Hair + Eyes
    const pHead = iso(pose.x, pose.y, 1.38 + bob);
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath(); ctx.arc(pHead.x, pHead.y, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = agent.hair;
    ctx.beginPath(); ctx.arc(pHead.x, pHead.y - 3, 10.8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(pHead.x - 4.5, pHead.y - 1, 2.5, 3);
    ctx.fillRect(pHead.x + 2, pHead.y - 1, 2.5, 3);

    // Floating Name Pill
    ctx.font = '800 10.5px Plus Jakarta Sans, sans-serif';
    const label = `${agent.name} • ${agent.role}`;
    const lw = ctx.measureText(label).width + 16;
    const ny = pHead.y - 26;
    ctx.fillStyle = isSel ? '#2563eb' : 'rgba(15, 23, 42, 0.84)';
    ctx.beginPath(); ctx.roundRect(pHead.x - lw / 2, ny, lw, 18, 9); ctx.fill();
    if (isSel) {
      ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.fillStyle = '#10b981';
    ctx.beginPath(); ctx.arc(pHead.x - lw / 2 + 7, ny + 9, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(label, pHead.x - lw / 2 + 13, ny + 12.5);

    // Live Speech Bubble for Selected or Active Rotating Worker
    const wInfo = state.workersData[agent.id];
    const showBubble = isSel || pose.act === 'COFFEE' || pose.act === 'DEPOSIT' || (Math.floor(t / 4.5) % 4 === AGENTS.indexOf(agent));
    if (showBubble) {
      const bText = pose.act === 'COFFEE'
        ? '☕ Ambil kopi dulu...'
        : pose.act === 'DEPOSIT'
          ? '💰 Setor laporan ke CEO!'
          : (wInfo?.metric || 'Online 24/7');
      ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
      const bw = Math.min(185, ctx.measureText(bText).width + 18);
      const bx = pHead.x - bw / 2;
      const by = ny - 26;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 21, 8); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(bText.slice(0, 26), pHead.x, by + 14);
      ctx.textAlign = 'left';
    }
  }

  function render(ts) {
    const t = ts / 1000;
    const W = 1120, H = 560;
    if (state.autoLight) {
      const hWib = (new Date().getUTCHours() + 7) % 24;
      state.nightMode = hWib >= 18 || hWib < 6;
    }
    const night = state.nightMode;

    drawSkyBackdrop(W, H, night, t);
    drawWallsAndWindows(night, t);
    drawCEODesk(night);
    drawServerRacks(t);
    drawPlant(3.9, 0.8);
    drawPlant(7.6, 0.8);
    drawPlant(0.7, 11.1);
    drawEspressoBar(t);

    // Draw desks + agents depth-sorted by (x + y) so isometric overlap is 100% physically accurate!
    const monColors = { raka: '#38bdf8', sinta: '#c084fc', bima: '#34d399', ardi: '#fbbf24' };
    const drawables = [];
    AGENTS.forEach((a) => {
      const isSel = state.selectedId === a.id;
      drawables.push({ depth: a.desk.x + a.desk.y, fn: () => drawWorkstation(a, monColors[a.id], isSel, night, t) });
      const pose = getAgentPose(a, t);
      drawables.push({ depth: pose.x + pose.y + 0.1, fn: () => drawAgentCharacter(a, pose, isSel, t) });
    });
    drawables.sort((a, b) => a.depth - b.depth);
    drawables.forEach((d) => d.fn());

    // Subtle Night Atmosphere Overlay
    if (night) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(0, 0, W, H);
    }

    requestAnimationFrame(render);
  }

  function init(canvasEl, onSelectCb) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    state.onSelect = onSelectCb;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = 1120 * dpr;
    canvas.height = 560 * dpr;
    ctx.scale(dpr, dpr);

    canvas.addEventListener('click', (ev) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (ev.clientX - rect.left) * (1120 / rect.width);
      const my = (ev.clientY - rect.top) * (560 / rect.height);
      for (const a of AGENTS) {
        const sp = screenPositions[a.id];
        if (sp && Math.hypot(mx - sp.x, my - sp.y) < 52) {
          state.selectedId = a.id;
          if (state.onSelect) state.onSelect(a.id);
          break;
        }
      }
    });

    requestAnimationFrame(render);
  }

  function updateTelemetry(opts) {
    if (opts.workersData) state.workersData = opts.workersData;
    if (opts.netProfitText !== undefined) state.netProfitText = opts.netProfitText;
    if (opts.paidOrders !== undefined) state.paidOrders = opts.paidOrders;
    if (opts.gateway !== undefined) state.gateway = opts.gateway;
    if (opts.selectedId) state.selectedId = opts.selectedId;
  }

  function toggleLighting() {
    state.autoLight = false;
    state.nightMode = !state.nightMode;
    return state.nightMode;
  }

  return { init, updateTelemetry, toggleLighting };
})();
