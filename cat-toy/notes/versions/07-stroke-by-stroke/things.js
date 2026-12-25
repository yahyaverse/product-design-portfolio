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

  // ---- The font ----
  // The seven letters of the words, drawn from Cal Sans Bold at 100px, so they look the same everywhere and there is no font to load.
  // Cal Sans: copyright 2021 The Cal Sans Project Authors (https://github.com/calcom/font), SIL Open Font License 1.1.
  const GLYPHS = {
    m: 'M4 0V-53.5H17.9V-44.2H17.85Q19.75 -49.4 23.62 -52.05Q27.5 -54.7 33.4 -54.7Q39.4 -54.7 43.7 -52.05Q48 -49.4 50.45 -44.4H50.35Q53.15 -49.4 57.58 -52.05Q62 -54.7 68.7 -54.7Q74.95 -54.7 79.78 -52.03Q84.6 -49.35 87.35 -44.4Q90.1 -39.45 90.1 -32.7V0H76.2V-29.3Q76.2 -36.3 73.28 -39.45Q70.35 -42.6 66 -42.6Q60.75 -42.6 57.67 -39.83Q54.6 -37.05 54.6 -29.3V0H40.7V-29.3Q40.7 -36.3 37.6 -39.45Q34.5 -42.6 29.7 -42.6Q24.9 -42.6 21.5 -39.45Q18.1 -36.3 18.1 -29.3V0Z',
    e: 'M30.7 1.3Q24.2 1.3 18.93 -0.78Q13.65 -2.85 9.85 -6.62Q6.05 -10.4 4.03 -15.48Q2 -20.55 2 -26.5Q2 -34.6 5.6 -41Q9.2 -47.4 15.45 -51.1Q21.7 -54.8 29.6 -54.8Q35.1 -54.8 39.6 -53.08Q44.1 -51.35 47.5 -48.25Q50.9 -45.15 53.08 -40.95Q55.25 -36.75 56.1 -31.75Q56.95 -26.75 56.3 -21.3L9.2 -21.1V-32.7H46.6L42.9 -28.5Q42.9 -31.8 41.35 -35Q39.8 -38.2 36.83 -40.3Q33.85 -42.4 29.6 -42.4Q25.6 -42.4 22.43 -40.53Q19.25 -38.65 17.43 -35.5Q15.6 -32.35 15.6 -28.5V-24.3Q16.25 -20.15 18.18 -17.2Q20.1 -14.25 23.15 -12.68Q26.2 -11.1 30.2 -11.1Q34.35 -11.1 37.4 -12.8Q40.45 -14.5 42.7 -18L53.5 -10.1Q51.7 -7.25 48.7 -4.62Q45.7 -2 41.25 -0.35Q36.8 1.3 30.7 1.3Z',
    t: 'M0 -41.6V-53.5H34.2V-41.6ZM26.4 0Q20.8 0 16.93 -1.95Q13.05 -3.9 11.03 -7.83Q9 -11.75 9 -17.6V-64.5L22.9 -66V-19.5Q22.9 -15.45 24.12 -13.88Q25.35 -12.3 28.2 -12.3Q29.7 -12.3 31.2 -12.3Q32.7 -12.3 34.2 -12.3V0Q32.7 0 30.98 0Q29.25 0 26.4 0Z',
    k: 'M4 0V-72H17.9V-32L38.2 -53.5H57.2L32.25 -29.35L57.8 0H39.4L17.9 -25.5V0Z',
    n: 'M4 0V-53.5H17.9V-45.6Q19.3 -48.6 21.45 -50.62Q23.6 -52.65 26.5 -53.68Q29.4 -54.7 33.1 -54.7Q39.25 -54.7 44.12 -52.03Q49 -49.35 51.8 -44.4Q54.6 -39.45 54.6 -32.7V0H40.7V-29.3Q40.7 -36.3 37.6 -39.45Q34.5 -42.6 29.7 -42.6Q24.9 -42.6 21.5 -39.45Q18.1 -36.3 18.1 -29.3V0Z',
    g: 'M28.4 24.3Q23.15 24.3 18.78 23.23Q14.4 22.15 10.62 19.93Q6.85 17.7 3.4 14.2L13.3 4.3Q16.75 8.2 20.73 9.8Q24.7 11.4 28.6 11.4Q35.5 11.4 39.75 7.33Q44 3.25 44 -3.2V-8.1Q42.6 -5.6 40.53 -3.7Q38.45 -1.8 35.45 -0.75Q32.45 0.3 28.3 0.3Q22.65 0.3 17.85 -1.77Q13.05 -3.85 9.5 -7.6Q5.95 -11.35 3.98 -16.35Q2 -21.35 2 -27.2Q2 -35.05 5.42 -41.3Q8.85 -47.55 14.8 -51.18Q20.75 -54.8 28.3 -54.8Q34.7 -54.8 38.4 -52.38Q42.1 -49.95 44.2 -46.2V-53.5H57.9V-5.2Q57.9 4.45 54.45 11.03Q51 17.6 44.4 20.95Q37.8 24.3 28.4 24.3ZM30.1 -12.5Q34.7 -12.5 37.95 -14.47Q41.2 -16.45 42.9 -19.77Q44.6 -23.1 44.6 -27.2Q44.6 -31.35 42.9 -34.67Q41.2 -38 37.95 -39.95Q34.7 -41.9 30.1 -41.9Q25.6 -41.9 22.4 -39.95Q19.2 -38 17.5 -34.67Q15.8 -31.35 15.8 -27.2Q15.8 -23.2 17.5 -19.85Q19.2 -16.5 22.4 -14.5Q25.6 -12.5 30.1 -12.5Z',
    o: 'M30.4 1.3Q24.2 1.3 19.03 -0.88Q13.85 -3.05 10.03 -6.88Q6.2 -10.7 4.1 -15.78Q2 -20.85 2 -26.6Q2 -34.3 5.67 -40.68Q9.35 -47.05 15.75 -50.88Q22.15 -54.7 30.4 -54.7Q36.65 -54.7 41.85 -52.5Q47.05 -50.3 50.88 -46.43Q54.7 -42.55 56.8 -37.48Q58.9 -32.4 58.9 -26.6Q58.9 -18.9 55.23 -12.58Q51.55 -6.25 45.12 -2.48Q38.7 1.3 30.4 1.3ZM30.4 -11.6Q34.85 -11.6 38.12 -13.62Q41.4 -15.65 43.2 -19.05Q45 -22.45 45 -26.6Q45 -30.8 43.2 -34.23Q41.4 -37.65 38.12 -39.67Q34.85 -41.7 30.4 -41.7Q26 -41.7 22.73 -39.67Q19.45 -37.65 17.62 -34.23Q15.8 -30.8 15.8 -26.6Q15.8 -22.45 17.62 -19.05Q19.45 -15.65 22.73 -13.62Q26 -11.6 30.4 -11.6Z'
  };
  const SET = { 'meet kengo': { wide: 550.05, at: [0.0, 93.7, 151.75, 208.3, 243.0, 259.7, 310.5, 369.05, 427.25, 489.15] }, 'meet': { wide: 243.0, at: [0.0, 93.7, 151.75, 208.3] }, 'kengo': { wide: 290.35, at: [0.0, 50.8, 109.35, 167.55, 229.45] } };          // how wide each line is, and where each of its letters starts
  const outline = {}; for (const c in GLYPHS) outline[c] = new Path2D(GLYPHS[c]);

  // How each letter is written. Each stroke has the part of the letter's time it takes, then the path the pen takes down the middle of it, with how wide the pen is.
  // The pen is a little wider than the stroke and only leaves ink inside the letter, so a finished letter is exactly the font's. Where it passes another stroke it narrows, so it shows none of that one early, and there its two parts overlap by 2.
  const PENS = {
    m: [[0, .5, ['M10.95 -56V1', 14.6]], [.18, .72, ['M10.5 -32C12 -43 20.5 -48.6 31.2 -48.6C41 -48.6 47.65 -42 47.65 -31V1', 15.6]], [.5, 1, ['M47.4 -32C48.8 -43 57 -48.6 67 -48.6C77 -48.6 83.15 -42 83.15 -31V1', 17]]],
    e: [[0, 1, ['M0 -26.9H57', 11.8], ['M49.4 -19C49.6 -39 41.5 -48.6 29.6 -48.6C17 -48.6 8.8 -39.5 8.8 -26.7C8.8 -13.5 17.5 -4.9 30.5 -4.9C39 -4.9 44.8 -8.5 50.5 -17.5', 18]]],
    t: [[0, .85, ['M15.95 -68V-20', 14.2], ['M15.95 -22V-19.5C15.95 -9.5 19.5 -6.1 27.5 -6.1H36', 18]], [.35, 1, ['M-1 -47.55H36', 14]]],
    k: [[0, .55, ['M10.95 -74V1', 14.6]], [.25, 1, ['M52.5 -58.5L23.8 -29.35L52.8 4.9', 18]]],
    n: [[0, .55, ['M10.95 -56V1', 14.6]], [.28, 1, ['M10.5 -32C12 -43 20.5 -48.6 31.2 -48.6C41 -48.6 47.65 -42 47.65 -31V1', 17]]],
    g: [[0, .72, ['M44.6 -45.5C40 -47.6 35 -48.4 29.3 -48.4C17 -48.4 8.9 -39.5 8.9 -27.2C8.9 -15 17 -6.1 29.3 -6.1C36 -6.1 41.5 -7.5 46 -11.5', 16.5]], [.34, 1, ['M49 -56V-3', 20], ['M50.95 -5V-3.5C50.95 10.5 42.5 17.9 28.5 17.9C20 17.9 14 15 8.35 9.25L6 6.9', 18]]],
    o: [[0, 1, ['M30.4 -48.1A21.5 21.5 0 0 0 30.4 -5.1A21.5 21.5 0 0 0 30.4 -48.1', 18]]],
  };
  for (const c in PENS) PENS[c] = PENS[c].map(([from, to, ...parts]) => {
    let long = 0; parts = parts.map(([d, wide]) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), at = Math.max(0, long - 2); p.setAttribute('d', d); const own = p.getTotalLength(); long = at + own; return { path: new Path2D(d), wide, at, long: own }; });
    return { from, to, parts, long };
  });
  const flow = (u) => 1 - (1 - clamp(u, 0, 1) ** 1.5) ** 2.3;          // how the pen moves: off gently, quick through the middle, and a long soft finish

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
  function shapeOf(text) {                   // drawn once at 100px and measured from its ink
    if (shapes[text]) return shapes[text];
    const c = document.createElement('canvas'), n = c.width = c.height = 200, g = c.getContext('2d', { willReadFrequently: true }); g.translate(40, 140); g.fill(outline[text]);
    const ink = g.getImageData(0, 0, n, n).data, edge = []; let sum = 0, x = 0, y = 0, spin = 0;
    for (let j = 0; j < n; j++) { let a = -1, b = -1; for (let i = 0; i < n; i++) if (ink[4 * (j * n + i) + 3] > 100) { if (a < 0) a = i; b = i + 1; sum++; x += i + .5; y += j + .5; } if (a >= 0) edge.push([a, j], [b, j], [a, j + 1], [b, j + 1]); }
    if (!sum) return { hull: [[-25, -35], [25, -35], [25, 35], [-25, 35]], x: 25, y: -35, mass: 3500, spin: 617 };          // no ink to measure: call it a plain block
    x /= sum; y /= sum; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (ink[4 * (j * n + i) + 3] > 100) spin += (i + .5 - x) ** 2 + (j + .5 - y) ** 2;
    const inked = (i, j) => i < 0 || j < 0 || i >= n || j >= n || ink[4 * ((j | 0) * n + (i | 0)) + 3] > 100, far = (dx, dy) => { let k = 0; while (!inked(x + dx * k, y + dy * k)) k++; return k; };
    const hole = [(far(1, 0) + far(-1, 0)) / 2, (far(0, 1) + far(0, -1)) / 2];          // how far the middle of it is empty, across and down: for the o
    return shapes[text] = { hole, hull: hullOf(edge).map(([i, j]) => [i - x, j - y]), x: x - 40, y: y - 140, mass: sum, spin: spin / sum };       // x and y: from the start of the letter on its baseline to its balance point
  }

  const all = []; const world = { g: 1000, line: 0, wide: 0, calm: false };
  function add(text, shape) { const o = { text, shape, state: 'home', x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, size: 1, home: { x: 0, y: 0 }, rest: 0, asleep: false, wob: 0, wobv: 0, hull: shape.hull, far: 0, seen: 1, pen: 1 }; all.push(o); return o; }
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

  function paint(ctx, o, ink, halo) {
    ctx.save(); if (o.seen < 1) ctx.globalAlpha *= o.seen; ctx.translate(o.x, o.y); ctx.rotate(o.a);
    if (o.state === 'home' && o.wob) { const y = o.hull.reduce((m, [, v]) => Math.max(m, v), 0); ctx.translate(0, y); ctx.rotate(o.wob); ctx.translate(0, -y); }       // a letter at home rocks on its foot
    const k = o.size, path = outline[o.text]; ctx.translate(-o.shape.x * k, -o.shape.y * k); ctx.scale(k, k);
    if (halo) { ctx.strokeStyle = '#fff'; ctx.lineWidth = halo * 2 / k; ctx.lineJoin = 'round'; ctx.stroke(path); }
    if (o.pen < 1) {                         // still being written
      ctx.clip(path); ctx.strokeStyle = ink; ctx.lineJoin = 'miter';
      for (const { from, to, parts, long } of PENS[o.text]) for (const one of parts) { const done = flow((o.pen - from) / (to - from)) * long - one.at; if (done <= 0) continue; ctx.lineWidth = one.wide; ctx.setLineDash(done < one.long ? [done, one.long * 2] : []); ctx.stroke(one.path); }
    } else { ctx.fillStyle = ink; ctx.fill(path); }
    ctx.restore();
  }
  return { SET, all, world, add, resize, shapeOf, gap, spots, outside, hold, hang, release, goHome, tick, settle, wake, paint };
})();
