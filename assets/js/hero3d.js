/* Guardian 3D hero: rotating globe of protected sites inside a force-field dome.
   Pure canvas, no libraries. */
(function () {
  const canvas = document.getElementById('hero3d');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, DPR = 1, cx = 0, cy = 0, R = 0, running = true;
  let mouseX = 0, mouseY = 0, tMouseX = 0, tMouseY = 0;

  const CYAN = [56, 225, 255], GOLD = [255, 181, 71], RED = [255, 77, 109], BLUE = [96, 150, 255];
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // globe points (fibonacci sphere)
  const N = 1800, pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
    pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  // protected sites (camera nodes)
  const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
  const nodes = [];
  for (let i = 0; i < 16; i++) {
    const lat = (rand() * 1.1 - 0.35), lon = rand() * Math.PI * 2;
    nodes.push({ v: [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)], phase: rand() * 6.28, alert: i % 5 === 2 });
  }
  const hub = nodes[0];
  // arcs from hub to nodes
  const slerp = (a, b, t) => {
    const d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    const om = Math.acos(d), so = Math.sin(om) || 1e-6;
    const k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so;
    return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
  };
  const arcs = nodes.slice(1).map((n, i) => {
    const seg = [];
    for (let s = 0; s <= 40; s++) {
      const t = s / 40, p = slerp(hub.v, n.v, t), lift = 1 + 0.22 * Math.sin(Math.PI * t);
      seg.push([p[0] * lift, p[1] * lift, p[2] * lift]);
    }
    return { seg, speed: 0.12 + rand() * 0.15, off: rand() };
  });
  // force-field dome lines
  const domeLat = [], domeLon = [];
  for (let la = -60; la <= 60; la += 30) {
    const ring = [], y = Math.sin(la * Math.PI / 180), r = Math.cos(la * Math.PI / 180);
    for (let s = 0; s <= 72; s++) { const a = s / 72 * Math.PI * 2; ring.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    domeLat.push(ring);
  }
  for (let lo = 0; lo < 180; lo += 30) {
    const ring = [], a = lo * Math.PI / 180;
    for (let s = 0; s <= 72; s++) { const b = s / 72 * Math.PI * 2; ring.push([Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]); }
    domeLon.push(ring);
  }
  // stars
  const stars = Array.from({ length: 160 }, () => [rand(), rand(), rand() * 1.2 + .2, rand() * 6.28]);
  // orbits
  const orbits = [
    { tiltX: 1.15, tiltZ: 0.35, r: 1.55, speed: 0.35, sats: 3, col: CYAN },
    { tiltX: 1.35, tiltZ: -0.6, r: 1.78, speed: -0.22, sats: 2, col: GOLD }
  ];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    W = rect.width; H = rect.height;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const mobile = W < 900;
    cx = mobile ? W * 0.5 : W * 0.72;
    cy = mobile ? H * 0.42 : H * 0.52;
    R = Math.min(W, H) * (mobile ? 0.3 : 0.27);
  }

  let rotY = 0, rotX = -0.35;
  function proj(p, scale) {
    // rotate Y
    const cY = Math.cos(rotY), sY = Math.sin(rotY);
    let x = p[0] * cY + p[2] * sY, z = -p[0] * sY + p[2] * cY, y = p[1];
    // rotate X
    const cX = Math.cos(rotX), sX = Math.sin(rotX);
    const y2 = y * cX - z * sX, z2 = y * sX + z * cX;
    const f = 3.2 / (3.2 + z2);
    const s = (scale || 1) * R * f;
    return [cx + x * s, cy + y2 * s, z2, f];
  }
  function projOrbit(o, a) {
    // point on circle in XZ plane, tilted
    let x = Math.cos(a) * o.r, y = 0, z = Math.sin(a) * o.r;
    const cx1 = Math.cos(o.tiltX), sx1 = Math.sin(o.tiltX);
    let y1 = y * cx1 - z * sx1, z1 = y * sx1 + z * cx1;
    const cz = Math.cos(o.tiltZ), sz = Math.sin(o.tiltZ);
    const x2 = x * cz - y1 * sz, y2 = x * sz + y1 * cz;
    return proj([x2, y2, z1]);
  }
  function polyline(list, scale, col, baseA) {
    for (let i = 1; i < list.length; i++) {
      const a = proj(list[i - 1], scale), b = proj(list[i], scale);
      const depth = (a[2] + b[2]) / 2; // -1 front .. 1 back
      const alpha = baseA * (depth < 0 ? 1 : 0.35);
      ctx.strokeStyle = rgba(col, alpha);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  }

  let t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    mouseX += (tMouseX - mouseX) * 0.05; mouseY += (tMouseY - mouseY) * 0.05;
    rotY = t * 0.12 + mouseX * 0.5;
    rotX = -0.35 + mouseY * 0.25;
    ctx.clearRect(0, 0, W, H);

    // stars
    for (const s of stars) {
      const tw = 0.35 + 0.35 * Math.sin(t * 1.5 + s[3]);
      ctx.fillStyle = `rgba(200,230,255,${tw * 0.6})`;
      ctx.fillRect(s[0] * W, s[1] * H, s[2], s[2]);
    }

    // glow behind globe
    const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.9);
    g.addColorStop(0, 'rgba(56,225,255,0.16)'); g.addColorStop(0.5, 'rgba(59,130,246,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.9, 0, 6.283); ctx.fill();

    // back halves of orbits
    ctx.lineWidth = 1;
    for (const o of orbits) {
      ctx.beginPath();
      for (let s = 0; s <= 120; s++) {
        const p = projOrbit(o, s / 120 * 6.283);
        s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
      }
      ctx.strokeStyle = rgba(o.col, 0.16); ctx.stroke();
    }

    // dome (force field)
    ctx.lineWidth = 0.8;
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.3);
    domeLat.forEach(r => polyline(r, 1.32, CYAN, 0.10 + 0.05 * pulse));
    domeLon.forEach(r => polyline(r, 1.32, CYAN, 0.08 + 0.04 * pulse));
    // dome rim
    ctx.strokeStyle = rgba(CYAN, 0.25 + 0.15 * pulse); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.32 * 0.985, 0, 6.283); ctx.stroke();

    // globe sphere shading
    const sg = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.02);
    sg.addColorStop(0, 'rgba(30,60,110,0.55)'); sg.addColorStop(1, 'rgba(5,10,22,0.9)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, R * 0.99, 0, 6.283); ctx.fill();

    // scan band latitude
    const scanY = Math.sin(t * 0.6) * 0.95;
    // globe points
    for (const p of pts) {
      const q = proj(p);
      if (q[2] > 0.15) continue; // hide back side
      const front = Math.min(1, (0.15 - q[2]) / 1.15);
      const near = Math.abs(p[1] - scanY) < 0.06;
      const size = (near ? 2.4 : 1.6) * q[3];
      ctx.fillStyle = near ? rgba(GOLD, 0.9 * front + 0.1) : rgba(CYAN, 0.25 + 0.75 * front);
      ctx.fillRect(q[0] - size / 2, q[1] - size / 2, size, size);
    }

    // arcs + traveling pulses
    ctx.lineWidth = 1.1;
    for (const a of arcs) {
      ctx.beginPath();
      let visible = false;
      a.seg.forEach((p, i) => {
        const q = proj(p);
        if (q[2] < 0.25) visible = true;
        i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]);
      });
      if (!visible) continue;
      ctx.strokeStyle = rgba(BLUE, 0.28); ctx.stroke();
      const k = ((t * a.speed + a.off) % 1);
      const idx = Math.floor(k * (a.seg.length - 1));
      const q = proj(a.seg[idx]);
      if (q[2] < 0.3) {
        const gr = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 7);
        gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.4, rgba(CYAN, 0.6)); gr.addColorStop(1, rgba(CYAN, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, 6.283); ctx.fill();
      }
    }

    // nodes
    nodes.forEach((n, i) => {
      const q = proj(n.v);
      if (q[2] > 0.1) return;
      const ph = (t * 0.8 + n.phase) % 2;
      // alert nodes blink red, then get "secured" gold
      const secured = n.alert && Math.floor(t / 3 + i) % 2 === 1;
      const col = i === 0 ? GOLD : n.alert ? (secured ? GOLD : RED) : CYAN;
      const rr = 3 + ph * 9;
      ctx.strokeStyle = rgba(col, Math.max(0, 0.7 - ph * 0.35)); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(q[0], q[1], rr * q[3], 0, 6.283); ctx.stroke();
      ctx.fillStyle = rgba(col, 1);
      ctx.beginPath(); ctx.arc(q[0], q[1], (i === 0 ? 4 : 2.8) * q[3], 0, 6.283); ctx.fill();
    });

    // front halves of orbits + satellites
    for (const o of orbits) {
      for (let s = 0; s < o.sats; s++) {
        const a = t * o.speed + s * 6.283 / o.sats;
        const p = projOrbit(o, a);
        const front = p[2] < 0;
        const sz = 3.4 * p[3];
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = rgba(o.col, front ? 1 : 0.35);
        ctx.shadowColor = rgba(o.col, 1); ctx.shadowBlur = front ? 14 : 0;
        ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
        ctx.restore();
      }
    }

    // radar sweep across dome
    const sweep = t * 0.9;
    const sw = ctx.createConicGradient ? ctx.createConicGradient(sweep, cx, cy) : null;
    if (sw) {
      sw.addColorStop(0, 'rgba(56,225,255,0.16)'); sw.addColorStop(0.08, 'rgba(56,225,255,0)'); sw.addColorStop(1, 'rgba(56,225,255,0)');
      ctx.fillStyle = sw; ctx.beginPath(); ctx.arc(cx, cy, R * 1.3, 0, 6.283); ctx.fill();
    }

    if (running && !reduce) requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', e => {
    tMouseX = (e.clientX / window.innerWidth - 0.5);
    tMouseY = (e.clientY / window.innerHeight - 0.5);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      const was = running; running = e.isIntersecting;
      if (running && !was && !reduce) requestAnimationFrame(frame);
    }).observe(canvas);
  }
  resize();
  requestAnimationFrame(frame);
})();
