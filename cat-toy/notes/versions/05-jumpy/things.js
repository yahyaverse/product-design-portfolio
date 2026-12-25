// The loose things on the page: the letters of "meet kengo".
//
// Each one is a solid shape with weight. It is always one of these:
//   home   in its place in the words
//   back   on its way there
//   hand   hanging from your mouse or finger, by the point where you took hold of it
//   mouth  hanging from the cat's mouth
//   loose  on its own: it falls, tumbles, bounces off the sides, and comes to rest on the line or on other letters
// Lengths are in px. The page tells it how strong gravity is and where the line is.
window.THINGS = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), cross = (ax, ay, bx, by) => ax * by - ay * bx;
  const BOUNCE = .24, GRIP = .7, STEP = 1 / 240;        // how much speed a bounce keeps, how much things rub, and how finely time is cut

  // ---- The shape of a letter: its outline without the hollows, where it balances, and how hard it is to turn ----
  function hullOf(points) {
    const p = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h.at(-1)[0] - h.at(-2)[0], h.at(-1)[1] - h.at(-2)[1], q[0] - h.at(-2)[0], q[1] - h.at(-2)[1]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    const h = [...half(p), ...half(p.slice().reverse())];
    for (let least; h.length > 10;) {        // drop the corners that matter least
      least = [Infinity, 0]; h.forEach((q, i) => { const a = h.at(i - 1), b = h[(i + 1) % h.length], size = Math.abs(cross(q[0] - a[0], q[1] - a[1], b[0] - a[0], b[1] - a[1])); if (size < least[0]) least = [size, i]; }); if (least[0] > 60 && h.length < 15) break; h.splice(least[1], 1);
    }
    return h;
  }
  const shapes = {};
  function shapeOf(text, font) {             // drawn once at 100px and measured from its ink
    if (shapes[text]) return shapes[text];
    const c = document.createElement('canvas'), n = c.width = c.height = 200, g = c.getContext('2d', { willReadFrequently: true }); g.font = font(100); g.fillText(text, 40, 140);
    const ink = g.getImageData(0, 0, n, n).data, edge = []; let sum = 0, x = 0, y = 0, spin = 0;
    for (let j = 0; j < n; j++) { let a = -1, b = -1; for (let i = 0; i < n; i++) if (ink[4 * (j * n + i) + 3] > 100) { if (a < 0) a = i; b = i + 1; sum++; x += i + .5; y += j + .5; } if (a >= 0) edge.push([a, j], [b, j], [a, j + 1], [b, j + 1]); }
    if (!sum) return { hull: [[-25, -35], [25, -35], [25, 35], [-25, 35]], x: 25, y: -35, mass: 3500, spin: 617 };          // no ink to measure: call it a plain block
    x /= sum; y /= sum; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (ink[4 * (j * n + i) + 3] > 100) spin += (i + .5 - x) ** 2 + (j + .5 - y) ** 2;
    const inked = (i, j) => i < 0 || j < 0 || i >= n || j >= n || ink[4 * ((j | 0) * n + (i | 0)) + 3] > 100, far = (dx, dy) => { let k = 0; while (!inked(x + dx * k, y + dy * k)) k++; return k; };
    const hole = [(far(1, 0) + far(-1, 0)) / 2, (far(0, 1) + far(0, -1)) / 2];          // how far the middle of it is empty, across and down: for the o
    return shapes[text] = { hole, hull: hullOf(edge).map(([i, j]) => [i - x, j - y]), x: x - 40, y: y - 140, mass: sum, spin: spin / sum };       // x and y: from the start of the letter on its baseline to its balance point
  }

  const all = []; const world = { g: 1000, line: 0, wide: 0, calm: false };
  function add(text, shape) { const o = { text, shape, state: 'home', x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, size: 1, home: { x: 0, y: 0 }, rest: 0, asleep: false, wob: 0, wobv: 0, hull: shape.hull, far: 0, seen: 1 }; all.push(o); return o; }
  function resize(o, k) { o.size = k; o.hull = o.shape.hull.map(([x, y]) => [x * k, y * k]); o.far = Math.max(...o.hull.map(([x, y]) => Math.hypot(x, y))); o.mass = o.shape.mass * k * k; o.turn = o.shape.spin * k * k; }       // turn: how hard it is to spin, for each unit of mass
  const spots = (o) => { const c = Math.cos(o.a), s = Math.sin(o.a); return o.hull.map(([x, y]) => [o.x + x * c - y * s, o.y + x * s + y * c]); };
  const inside = (o, [x, y]) => { const c = Math.cos(o.a), s = Math.sin(o.a); return [(x - o.x) * c + (y - o.y) * s, (y - o.y) * c - (x - o.x) * s]; };        // a point on the page, as seen from the thing
  const outside = (o, [x, y]) => { const c = Math.cos(o.a), s = Math.sin(o.a); return [o.x + x * c - y * s, o.y + x * s + y * c]; };
  function gap(o, x, y) {                    // how far a point is from it, less than 0 when it is on it; and the nearest point of it
    const [px, py] = inside(o, [x, y]), h = o.hull; let best = Infinity, at = null, on = true;
    for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ey = b[1] - a[1], u = clamp(((px - a[0]) * ex + (py - a[1]) * ey) / (ex * ex + ey * ey), 0, 1), qx = a[0] + ex * u, qy = a[1] + ey * u, d = Math.hypot(px - qx, py - qy); if (cross(ex, ey, px - a[0], py - a[1]) < 0) on = false; if (d < best) { best = d; at = [qx, qy]; } }
    return { d: on ? -best : best, at };
  }

  // ---- Loose things: push them apart where they touch ----
  const wake = () => { for (const o of all) { o.asleep = false; o.rest = 0; } };
  const heavy = (o) => (o.state === 'hand' ? 0 : 1 / o.mass);          // what you hold can't be pushed away by what it touches
  function overlap(A, B, p, q) {             // the shortest way to part two shapes, and where they touch
    let deep = Infinity, nx = 0, ny = 0, flip = false;
    for (const [a, b, f] of [[p, q, false], [q, p, true]]) for (let i = 0; i < a.length; i++) {
      const [x, y] = a[i], [x2, y2] = a[(i + 1) % a.length], l = Math.hypot(x2 - x, y2 - y), ex = (y2 - y) / l, ey = -(x2 - x) / l; let least = Infinity;
      for (const [u, v] of b) least = Math.min(least, (u - x) * ex + (v - y) * ey);
      if (least >= 0) return null; if (-least < deep - .01) { deep = -least; nx = ex; ny = ey; flip = f; }
    }
    const at = [], [a, b] = flip ? [q, p] : [p, q], side = Math.max(...a.map(([x, y]) => x * nx + y * ny)); for (const [x, y] of b) { const d = side - (x * nx + y * ny); if (d > -.3) at.push([x, y, d]); }
    at.sort((a, b) => b[2] - a[2]); if (at.length > 2) at.length = 2; if (flip) { nx = -nx; ny = -ny; } return { nx, ny, at };          // the direction is always from A to B
  }
  const touches = [];
  function push(c, h) {
    const { A, B, nx, ny, x, y, deep } = c, ia = heavy(A), ib = B ? heavy(B) : 0, ja = ia && ia / A.turn, jb = ib && ib / B.turn, ax = x - A.x, ay = y - A.y, bx = B ? x - B.x : 0, by = B ? y - B.y : 0;
    const speed = () => [(B ? B.vx - B.w * by : 0) - (A.vx - A.w * ay), (B ? B.vy + B.w * bx : 0) - (A.vy + A.w * ax)], give = (px, py) => { A.vx -= px * ia; A.vy -= py * ia; A.w -= cross(ax, ay, px, py) * ja; if (B) { B.vx += px * ib; B.vy += py * ib; B.w += cross(bx, by, px, py) * jb; } };
    let [ux, uy] = speed(); const rn = cross(ax, ay, nx, ny), sn = cross(bx, by, nx, ny), k = ia + ib + rn * rn * ja + sn * sn * jb, un = ux * nx + uy * ny; if (c.first === undefined) c.first = un < -90 ? -BOUNCE * un : 0;
    const was = c.p; c.p = Math.max(0, was + (c.first + Math.min(400, .2 * Math.max(0, deep - .4) / h) - un) / k); give(nx * (c.p - was), ny * (c.p - was));
    [ux, uy] = speed(); const tx = -ny, ty = nx, rt = cross(ax, ay, tx, ty), st = cross(bx, by, tx, ty), kt = ia + ib + rt * rt * ja + st * st * jb, before = c.f; c.f = clamp(before - (ux * tx + uy * ty) / kt, -GRIP * c.p, GRIP * c.p); give(tx * (c.f - before), ty * (c.f - before));
  }
  function fallOnce(h) {
    const live = all.filter((o) => o.state === 'loose'), { g, line, wide } = world; touches.length = 0;
    for (const o of live) if (!o.asleep) { o.vy += g * h; o.w *= 1 - .5 * h; }
    const solid = [...live, ...all.filter((o) => o.state === 'hand')], at = new Map(solid.map((o) => [o, spots(o)]));
    for (const o of live) if (!o.asleep) for (const [x, y] of at.get(o)) {
      if (y > line - .3) touches.push({ A: o, B: null, nx: 0, ny: 1, x, y, deep: y - line, p: 0, f: 0 });
      if (x < 0) touches.push({ A: o, B: null, nx: -1, ny: 0, x, y, deep: -x, p: 0, f: 0 }); else if (x > wide) touches.push({ A: o, B: null, nx: 1, ny: 0, x, y, deep: x - wide, p: 0, f: 0 });
    }
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
      const A = solid[i], B = solid[j]; if ((A.asleep && B.asleep) || (A.state === 'hand' && B.state === 'hand') || Math.hypot(A.x - B.x, A.y - B.y) > A.far + B.far) continue;
      const hit = overlap(A, B, at.get(A), at.get(B)); if (!hit) continue;
      for (const o of [A, B]) if (o.asleep) { const other = o === A ? B : A; if (Math.hypot(other.vx, other.vy) > 25 || hit.at[0]?.[2] > 1.5) { o.asleep = false; o.rest = 0; } }
      for (const [x, y, deep] of hit.at) touches.push({ A, B, nx: hit.nx, ny: hit.ny, x, y, deep, p: 0, f: 0 });
    }
    for (let k = 0; k < 8; k++) for (const c of touches) push(c, h);
    for (const c of touches) if (c.p) for (const o of [c.A, c.B]) if (o && o.state === 'loose') { o.w *= 1 - 5 * h; o.vx *= 1 - 1.6 * h; }          // corners dig in a little, so nothing rolls for ever
    for (const o of live) {
      if (o.asleep) { o.vx = o.vy = o.w = 0; continue; }
      const v = Math.hypot(o.vx, o.vy), most = 4200; if (v > most) { o.vx *= most / v; o.vy *= most / v; } o.w = clamp(o.w, -26, 26); o.x += o.vx * h; o.y += o.vy * h; o.a += o.w * h;
      let low = -Infinity, l = Infinity, r = -Infinity; for (const [x, y] of spots(o)) { low = Math.max(low, y); l = Math.min(l, x); r = Math.max(r, x); }        // however hard it is pushed, it stays on the page
      if (low > line + 2) { o.y -= low - line - 2; o.vy = Math.min(o.vy, 0); } if (l < -2) { o.x -= l + 2; o.vx = Math.max(0, o.vx); } else if (r > wide + 2) { o.x -= r - wide - 2; o.vx = Math.min(0, o.vx); }
      o.rest = v < 14 && Math.abs(o.w) < .35 ? o.rest + h : 0; if (o.rest > .35) o.asleep = true;
    }
  }

  // ---- Held things hang from one point and swing ----
  // "at" is that point on the thing, "to" is where it should be.
  function hold(o, how, x, y, at, lower = 0) {          // lower: how far below your finger it ends up, so you can see it
    wake(); o.state = how; o.lower = lower; o.at = at || (() => { const g = gap(o, x, y), p = inside(o, [x, y]); return g.d < 0 ? p : g.at; })(); o.since = 0;
    const [px, py] = outside(o, o.at); o.px = px; o.py = py; o.ox = px - x; o.oy = py - y; o.hx = px; o.hy = py; o.hvx = o.vx; o.hvy = o.vy; o.jx = o.jy = o.jvx = o.jvy = 0; o.vx = o.vy = 0; o.asleep = false;
  }
  function hang(o, x, y, dt) {
    o.since += dt; const k = 1 - Math.min(1, o.since / .16) ** 2 * (3 - 2 * Math.min(1, o.since / .16)), n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, { g } = world, r = o.at, x0 = o.px, y0 = o.py;
    for (let i = 0; i < n; i++) {            // knocked by a paw it jumps off your finger a little, and springs back
      o.jvx += (-900 * o.jx - 26 * o.jvx) * h; o.jvy += (-900 * o.jy - 26 * o.jvy) * h; o.jx += o.jvx * h; o.jy += o.jvy * h;
    }
    let px = x + o.ox * k + o.jx, py = y + o.oy * k + o.lower * (1 - k) + o.jy; const mouse = o.state === 'mouth' ? 60 : 42;
    for (let i = 1; i <= n; i++) {
      const tx = lerp(x0, px, i / n), ty = lerp(y0, py, i / n); let ax = mouse * mouse * (tx - o.hx) - 2 * mouse * o.hvx, ay = mouse * mouse * (ty - o.hy) - 2 * mouse * o.hvy; o.hvx += ax * h; o.hvy += ay * h; o.hx += o.hvx * h; o.hy += o.hvy * h;
      const m = Math.hypot(ax, ay), cap = 2.6 * g; if (m > cap) { ax *= cap / m; ay *= cap / m; }
      const c = Math.cos(o.a), s = Math.sin(o.a), rx = -(r[0] * c - r[1] * s), ry = -(r[0] * s + r[1] * c); o.w += (cross(rx, ry, -ax, g - ay) / (o.turn + rx * rx + ry * ry) - (o.state === 'mouth' ? 9 : 3.4) * o.w) * h; o.w = clamp(o.w, -24, 24); o.a += o.w * h;
    }
    // Held close to the line, its low end drags along the ground: it leans over instead of standing on its tip.
    let c, s, rx, ry, low, side; const reach = () => { c = Math.cos(o.a); s = Math.sin(o.a); rx = -(r[0] * c - r[1] * s); ry = -(r[0] * s + r[1] * c); low = -Infinity; for (const [u, v] of o.hull) { const d = ry + u * s + v * c; if (d > low) { low = d; side = rx + u * c - v * s; } } };
    reach(); for (let spare = 16 * dt, i = 0; i < 6 && spare > 0 && py + low > world.line + .2; i++) {
      const arm = Math.abs(side) > 5 ? side : 5 * Math.sign((Math.abs(o.hvx) > 30 ? -o.hvx : side) || 1), by = clamp(-(py + low - world.line) / arm, -spare, spare); spare -= Math.abs(by); o.a += by; if (o.w * by < 0) o.w *= .5; reach();
    }
    py = Math.min(py, world.line - low); o.vx = (px + rx - o.x) / (dt || 1); o.vy = (py + ry - o.y) / (dt || 1); if (!dt) o.vx = o.vy = 0; o.px = px; o.py = py; o.x = px + rx; o.y = py + ry;
  }
  const lerp = (a, b, u) => a + (b - a) * u;
  function release(o, vx = o.hvx, vy = o.hvy) { const [px, py] = [o.px, o.py]; o.state = 'loose'; o.vx = vx - o.w * (o.y - py); o.vy = vy + o.w * (o.x - px); o.rest = 0; o.asleep = false; wake(); }
  function goHome(o) { o.state = 'back'; o.a -= TAU * Math.round(o.a / TAU); wake(); }

  function tick(dt) {
    const n = Math.ceil(dt / STEP - .001); if (n && all.some((o) => o.state === 'loose' && !o.asleep)) for (let i = 0; i < n; i++) fallOnce(dt / n);
    for (const o of all) {
      if (o.seen < 1) o.seen = Math.min(1, o.seen + dt / .2);
      if (o.state === 'back') {              // a spring with a little bounce, starting at the speed you let it go
        const m = Math.max(1, Math.ceil(dt * 240)), h = dt / m, k = 24 * 24, r = 2 * .72 * 24; for (let i = 0; i < m; i++) { o.vx += (k * (o.home.x - o.x) - r * o.vx) * h; o.vy += (k * (o.home.y - o.y) - r * o.vy) * h; o.w += (-k * o.a - r * o.w) * h; o.x += o.vx * h; o.y += o.vy * h; o.a += o.w * h; }
        if (Math.hypot(o.x - o.home.x, o.y - o.home.y) < .3 && Math.hypot(o.vx, o.vy) < 8 && Math.abs(o.a) < .005) Object.assign(o, { state: 'home', x: o.home.x, y: o.home.y, a: 0, vx: 0, vy: 0, w: 0 });
      }
      if (o.wob || o.wobv) { const m = Math.max(1, Math.ceil(dt * 240)), h = dt / m; for (let i = 0; i < m; i++) { o.wobv += (-700 * o.wob - 9 * o.wobv) * h; o.wob += o.wobv * h; } if (Math.abs(o.wob) < .002 && Math.abs(o.wobv) < .02) o.wob = o.wobv = 0; }
    }
  }
  // Reduced motion: work out where it ends up, and fade it in there.
  function settle(o) { o.vx = o.vy = 0; for (let i = 0; i < 1200 && !o.asleep; i++) fallOnce(STEP); o.asleep = true; o.vx = o.vy = o.w = 0; o.seen = 0; }

  function paint(ctx, o, ink, halo, font) {
    ctx.save(); if (o.seen < 1) ctx.globalAlpha *= o.seen; ctx.translate(o.x, o.y); ctx.rotate(o.a);
    if (o.state === 'home' && o.wob) { const y = o.hull.reduce((m, [, v]) => Math.max(m, v), 0); ctx.translate(0, y); ctx.rotate(o.wob); ctx.translate(0, -y); }       // a letter at home rocks on its foot
    const draw = (kind) => { ctx.font = font(o.size * 100); ctx.textBaseline = 'alphabetic'; ctx[kind + 'Text'](o.text, -o.shape.x * o.size, -o.shape.y * o.size); };
    if (halo) { ctx.strokeStyle = '#fff'; ctx.lineWidth = halo * 2; ctx.lineJoin = 'round'; draw('stroke'); } ctx.fillStyle = ink; draw('fill'); ctx.restore();
  }
  return { all, world, add, resize, shapeOf, gap, spots, outside, hold, hang, release, goHome, tick, settle, wake, paint };
})();
