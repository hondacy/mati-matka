// ===== כיתה ד' ספר גאומטריה חלק 1 – a tiny 3D engine for the space station (canvas 2D, no libraries) =====
// Meshes are lists of flat faces. Each frame: rotate (yaw around Y, pitch around X), perspective-project, drop the
// faces that look away, sort far-to-near (painter's algorithm) and fill with simple light shading.
// Drag = turn the station all the way around (360°) and up/down; pinch or the mouse wheel = zoom. Tap = pick a face.
const S3 = (() => {
  const V = (x, y, z) => [x, y, z];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };

  // ---------- mesh builders (local frame: a = along, b = out, c = side) ----------
  // f(points, color, opts) -> face; opts: { glow, alpha, tag }
  const face = (pts, color, o = {}) => ({ pts, color, glow: o.glow || 0, alpha: o.alpha || 1, tag: o.tag, two: o.two });
  // make every face of a closed, roughly convex mesh wind outward (away from its centre c), so culling works
  const orient = (faces, c) => faces.map(f => { const P = f.pts, n = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    const m = P.reduce((a, q) => add(a, q), [0, 0, 0]).map(v => v / P.length); if (dot(n, sub(m, c)) < 0) f.pts = [...P].reverse(); return f; });
  function box(c, s, color, o) {   // centre c, sizes s=[sx,sy,sz]
    const [x, y, z] = c, [a, b, d] = s.map(v => v / 2);
    const p = [[x - a, y - b, z - d], [x + a, y - b, z - d], [x + a, y + b, z - d], [x - a, y + b, z - d], [x - a, y - b, z + d], [x + a, y - b, z + d], [x + a, y + b, z + d], [x - a, y + b, z + d]];
    return orient([[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]].map(q => face(q.map(i => p[i]), color, o)), c);
  }
  // cylinder along an axis 0=x 1=y 2=z
  function cyl(c, r, len, axis, color, o = {}) {
    const n = o.n || 14, out = [], ring = (h) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r;
      const p = axis === 0 ? [h, u, v] : axis === 1 ? [u, h, v] : [u, v, h]; return add(c, p); });
    const A = ring(-len / 2), B = ring(len / 2);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.push(face([A[i], A[j], B[j], B[i]], o.band && i % 2 ? o.band : color, { ...o, glow: o.band && i % 2 ? o.glow : 0 })); }
    if (!o.open) { out.push(face([...A].reverse(), o.cap || color, o)); out.push(face(B, o.cap || color, o)); }
    return o.open ? out.map(f => (f.two = true, f)) : orient(out, c);
  }
  function sphere(c, r, color, o = {}) {
    const la = o.la || 7, lo = o.lo || 12, top = o.half ? 0.5 : 1, out = [];
    const P = (i, j) => { const th = (1 - i / la * top) * Math.PI, ph = j / lo * Math.PI * 2; return add(c, [r * Math.sin(th) * Math.cos(ph), -r * Math.cos(th), r * Math.sin(th) * Math.sin(ph)]); };
    for (let i = 0; i < la; i++) for (let j = 0; j < lo; j++) {
      const pts = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)].filter((p, k, arr) => k === 0 || Math.hypot(...sub(p, arr[k - 1])) > 1e-6);
      if (pts.length >= 3) out.push(face(pts, o.alt && (i + j) % 2 ? o.alt : color, o));
    }
    if (o.half) out.push(face(Array.from({ length: lo }, (_, j) => P(la, j)), o.base || color, o));
    return orient(out, o.half ? add(c, [0, r * 0.3, 0]) : c);
  }
  function cone(c, r, h, axis, color, o = {}) {   // base at c, tip at c + h along axis
    const n = o.n || 12, out = [], tip = add(c, axis === 0 ? [h, 0, 0] : axis === 1 ? [0, h, 0] : [0, 0, h]);
    const ring = Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r; return add(c, axis === 0 ? [0, u, v] : axis === 1 ? [u, 0, v] : [u, v, 0]); });
    for (let i = 0; i < n; i++) out.push(face([ring[(i + 1) % n], ring[i], tip], color, { ...o, two: true }));
    out.push(face([...ring], color, { ...o, two: true }));
    return out;
  }
  function torus(c, R, r, color, o = {}) {   // around the x axis
    const n = o.n || 20, m = 6, out = [];
    const P = (i, j) => { const t = i / n * Math.PI * 2, s = j / m * Math.PI * 2, rr = R + r * Math.cos(s); return add(c, [r * Math.sin(s), rr * Math.cos(t), rr * Math.sin(t)]); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push(face([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], o.band && j === 0 && i % 2 ? o.band : color, { ...o, two: true, glow: o.band && j === 0 && i % 2 ? 1 : 0 }));
    return out;
  }
  // put a mesh built in a local frame (a, b, c) into the world: origin + a*A + b*B + c*C
  function place(faces, origin, A, B, C) {
    return faces.map(f => ({ ...f, pts: f.pts.map(p => add(origin, add(mul(A, p[0]), add(mul(B, p[1]), mul(C, p[2]))))) }));
  }

  // ---------- the viewer ----------
  function viewer(canvas, opts = {}) {
    const ctx = canvas.getContext('2d');
    const st = { yaw: opts.yaw ?? -0.6, pitch: opts.pitch ?? 0.35, dist: opts.dist ?? 26, faces: [], marks: [], spin: opts.spin ?? 0.004, idle: 0, onTap: null, drawn: [] };
    let W = 0, H = 0, dpr = 1, alive = true;
    const stars = Array.from({ length: 140 }, () => [Math.random(), Math.random(), Math.random() * 1.4 + 0.3, Math.random()]);
    function size() { dpr = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; }
    const light = norm([-0.5, 0.7, -0.6]);
    function project(p) {   // world -> camera -> screen
      const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
      let x = p[0] * cy - p[2] * sy, z = p[0] * sy + p[2] * cy, y = p[1];
      const y2 = y * cp - z * sp; z = y * sp + z * cp; y = y2;
      z += st.dist;
      const f = Math.min(W, H) * 1.35 / Math.max(0.5, z);
      return { x: W / 2 + x * f, y: H / 2 - y * f, z, cam: [x, y, z] };
    }
    function draw() {
      if (!alive || !canvas.isConnected) { alive = false; return; }
      if (canvas.clientWidth !== W || canvas.clientHeight !== H) size();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060918'); g.addColorStop(1, '#141a3a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // stars drift with the view so turning feels real
      for (const [sx, sy2, r, k] of stars) {
        const x = ((sx * W * 3 - st.yaw * W * 0.5) % W + W) % W, y = ((sy2 * H * 3 + st.pitch * H * 0.6) % H + H) % H;
        ctx.globalAlpha = 0.4 + 0.6 * k; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // earth far below
      const ex = W * 0.5 - Math.sin(st.yaw) * W * 0.6, ey = H * 1.25 + st.pitch * H * 0.9;
      const eg = ctx.createRadialGradient(ex - 40, ey - 60, 20, ex, ey, H * 0.6); eg.addColorStop(0, '#7fd0f0'); eg.addColorStop(.7, '#1f6fb0'); eg.addColorStop(1, 'rgba(31,111,176,0)');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, H * 0.6, 0, 7); ctx.fill();
      // faces
      const list = [];
      for (const f of st.faces) {
        const P = f.pts.map(project); if (P.some(q => q.z < 0.6)) continue;
        const n = norm(cross(sub(P[1].cam, P[0].cam), sub(P[2].cam, P[0].cam)));
        const ctr = P.reduce((a, q) => add(a, q.cam), [0, 0, 0]).map(v => v / P.length);
        let facing = dot(n, ctr) < 0;
        if (!facing && !f.two && f.alpha >= 1) continue;
        const ln = facing ? n : mul(n, -1);
        list.push({ f, P, z: ctr[2], l: 0.45 + 0.65 * Math.max(0, dot(ln, light)) });
      }
      list.sort((a, b) => b.z - a.z);
      for (const it of list) {
        const [r, g2, b] = hex(it.f.color), k = it.f.glow ? 1.1 : it.l;
        ctx.fillStyle = `rgba(${Math.min(255, r * k) | 0},${Math.min(255, g2 * k) | 0},${Math.min(255, b * k) | 0},${it.f.alpha})`;
        ctx.beginPath(); it.P.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(10,14,35,.18)'; ctx.lineWidth = 0.6; ctx.stroke();
      }
      st.drawn = list;
      // markers (build slots)
      st.markScreen = st.marks.map(m => ({ m, p: project(st.center ? sub(m.pos, st.center) : m.pos) }));
      const t = performance.now() / 400;
      for (const { m, p } of st.markScreen) {
        if (p.z < 0.6) continue;
        const rr = 11 + Math.sin(t + m.i) * 2;
        ctx.fillStyle = 'rgba(255,200,60,.85)'; ctx.strokeStyle = '#2d3454'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, 7); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#2d3454'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x - 5, p.y); ctx.lineTo(p.x + 5, p.y); ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x, p.y + 5); ctx.stroke();
      }
      if (st.idle > 0) st.idle--; else st.yaw += st.spin;
      requestAnimationFrame(draw);
    }
    // ---------- input: drag to turn, pinch / wheel to zoom, tap to pick ----------
    const ptrs = new Map(); let pinch0 = 0, dist0 = 0, moved = 0, last = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; last = [e.clientX, e.clientY];
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = st.dist; } });
    canvas.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]); st.idle = 240;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0) st.dist = clampD(dist0 * pinch0 / d); moved = 99; return; }
      const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
      st.yaw -= dx * 0.01; st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch + dy * 0.01));
    });
    const up = (e) => {
      if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0;
      if (moved < 8 && ptrs.size === 0 && st.onTap) { const r = canvas.getBoundingClientRect(); st.onTap(pickAt(e.clientX - r.left, e.clientY - r.top)); }
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); pinch0 = 0; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); st.dist = clampD(st.dist * (e.deltaY > 0 ? 1.1 : 0.9)); st.idle = 240; }, { passive: false });
    const clampD = (d) => Math.max(opts.minDist || 10, Math.min(opts.maxDist || 60, d));
    function inside(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; } return c; }
    function pickAt(x, y) {
      if (st.markScreen) { let best = null, bd = 30; for (const { m, p } of st.markScreen) { const d = Math.hypot(p.x - x, p.y - y); if (p.z > 0.6 && d < bd) { bd = d; best = m; } } if (best) return { mark: best }; }
      for (let i = st.drawn.length - 1; i >= 0; i--) if (st.drawn[i].f.tag != null && inside(st.drawn[i].P, x, y)) return { tag: st.drawn[i].f.tag };
      return {};
    }
    size(); requestAnimationFrame(draw);
    return Object.assign(st, { stop() { alive = false; }, setFaces(f) {   // centre the model so it turns around its own middle
      let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      f.forEach(fc => fc.pts.forEach(p => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } }));
      const c = lo.map((v, k) => (v + hi[k]) / 2); st.center = c;
      st.faces = f.map(fc => ({ ...fc, pts: fc.pts.map(p => sub(p, c)) })); }, setMarks(m) { st.marks = m; }, pickAt, view(yaw, pitch) { st.yaw = yaw; st.pitch = pitch; st.idle = 240; } });
  }
  return { V, add, sub, mul, cross, norm, box, cyl, sphere, cone, torus, place, viewer };
})();
