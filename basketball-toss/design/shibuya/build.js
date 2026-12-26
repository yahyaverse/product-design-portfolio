// Puts the painted walls together into the few files the game loads: one big sheet of walls, a stack of repeating
// walls, the road from above, brush marks, the pole, and city.json with the shapes.
//
// In the game a real metre is half a metre. The hoop stands on the long diagonal crossing, and the thrower looks
// 57.5 degrees west of north: the corner with Hisamitsu on its roof is behind the board, IKEA to the right of it, and
// Q-FRONT further right.

const Build = (() => {
  const HOOP = [-1.5, -2.1], TURN = 57.5 * Math.PI / 180, SCALE = .5, RIM_Z = -3.72;
  const ahead = [-Math.sin(TURN), Math.cos(TURN)], right = [Math.cos(TURN), Math.sin(TURN)];
  const game = ([x, y, h]) => { const a = x - HOOP[0], b = y - HOOP[1]; return [(a * right[0] + b * right[1]) * SCALE, h * SCALE, RIM_Z - (a * ahead[0] + b * ahead[1]) * SCALE]; };
  const TILES = 7, MOODS = 4, SIDE = 512, REPEAT = 24, PAD = 4, SHARP = 1.4; // SHARP: how much finer than the points to a metre in paint.js
  let city;

  async function start() { city = city || await (await fetch('city.json')).json(); return city; }

  // The big sheet: the largest pieces first, on shelves.
  function pack(pieces, wide) {
    pieces.sort((a, b) => b.c.height - a.c.height); let x = 0, y = 0, tall = 0;
    for (const p of pieces) { const w = p.c.width + PAD * 2, h = p.c.height + PAD * 2; if (x + w > wide) { x = 0; y += tall; tall = 0; } p.x = x + PAD; p.y = y + PAD; x += w; tall = Math.max(tall, h); }
    return y + tall;
  }
  function make({ wide = 4096, only } = {}) {
    City.SCREENS.length = 0; const pieces = [];
    for (const w of city.walls) { const how = City.WALLS[w.k]; if (!how || (only && !only.includes(w.k))) continue; City.use(1000 + w.k * 7); const low = Math.max(0, Math.floor(w.h[0] - .5)); pieces.push({ key: 'w' + w.k, low, high: Math.ceil(w.h[1]), ppm: how[0] * SHARP, c: City.surface(w.L, low, Math.ceil(w.h[1]), how[0] * SHARP, how[1]) }); }
    for (const e of only ? [] : City.EXTRA) { City.use(5000 + e.seed); pieces.push({ key: e.key, low: e.low, high: e.high, ppm: e.ppm * SHARP, extra: e, c: City.surface(e.wide, e.low, e.high, e.ppm * SHARP, e.paint, e.see) }); }
    const high = Math.ceil(pack(pieces, wide) / 4) * 4, sheet = City.canvasOf(wide, high), q = sheet.getContext('2d');
    for (const p of pieces) { if (!(p.extra && p.extra.see)) { q.imageSmoothingEnabled = false; q.drawImage(p.c, p.x - PAD, p.y - PAD, p.c.width + PAD * 2, p.c.height + PAD * 2); } q.drawImage(p.c, p.x, p.y); }
    return { sheet, pieces };
  }
  // The repeating walls, and Kengo's four faces for the screens, one under the other.
  function stack() {
    const c = City.canvasOf(SIDE, SIDE * (TILES + MOODS)), q = c.getContext('2d');
    for (let i = 0; i < TILES; i++) q.drawImage(City.plain(i), 0, SIDE * i, SIDE, SIDE);
    for (let m = 0; m < MOODS; m++) { const k = City.canvasOf(SIDE, SIDE), p = k.getContext('2d'); p.scale(1, .8); City.use(400); City.kengo(p, SIDE, SIDE / .8, m); q.drawImage(k, 0, SIDE * (TILES + m)); }
    return c;
  }

  // ---- The shapes. Every corner is seven whole numbers: where it is (thousandths), where on its picture, which
  // picture (-1 the sheet, -2 none: a dark roof, 0 and up the repeating ones), and how light it is (hundredths).
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
  function shapes(pieces) {
    const points = [], index = [], seen = new Map(), by = Object.fromEntries(pieces.map((p) => [p.key, p]));
    const point = (p, u, v, layer, light) => { const g = game(p), k = [g[0] * 1000, g[1] * 1000, g[2] * 1000, u, v, layer, light * 100].map(Math.round), key = k.join(); if (!seen.has(key)) { seen.set(key, seen.size); points.push(...k); } return seen.get(key); };
    const foot = {}; for (const w of city.walls) for (const p of w.polys) for (const c of p.slice(0, -1)) foot[w.b] = Math.min(foot[w.b] ?? 99, c[2]);
    const ground = (h, b) => (h < 3.4 && h - (foot[b] ?? 0) < .4 ? 0 : h); // walls go right down to the road, which is flat here
    const kindOf = (b) => [0, 1, 2, 3, 5, 0, 1][hash(b) % 7];
    const round = City.ROUND(city);
    for (const w of city.walls) {
      const p = by['w' + w.k], light = p ? 1 : .80 + .20 * Math.max(0, w.n[0] * .3 - w.n[1] * .95), kind = kindOf(w.b), off = hash(w.b) % 24;
      for (const poly of w.polys) { const t = poly[poly.length - 1], ids = poly.slice(0, -1).map((c) => {
        const h = ground(c[2], w.b);
        const r = round && round.of(w, c); if (r) { const e = by[round.key]; return point([c[0], c[1], h], e.x + r * e.ppm, e.y + (e.high - c[2]) * e.ppm, -1, 1); }
        return p ? point([c[0], c[1], h], p.x + c[3] * p.ppm, p.y + (p.high - c[2]) * p.ppm, -1, light) : point([c[0], c[1], h], (c[3] + off) * 100, h * 100, kind, light); });
        for (const f of t) index.push(...f.map((i) => ids[i])); }
    }
    for (const [ring, t, b, n] of city.rest) {
      const roof = Math.abs(n[2]) > .5, l = Math.hypot(n[0], n[1]) || 1, tx = -n[1] / l, ty = n[0] / l;
      const ids = ring.map((c) => point([c[0], c[1], ground(c[2], b)], roof ? 0 : (c[0] * tx + c[1] * ty + 2400) * 100, roof ? 0 : c[2] * 100, roof ? -2 : kindOf(b), roof ? .8 : .85)); for (const f of t) index.push(...f.map((i) => ids[i]));
    }
    // A flat piece on a wall, a little in front of it.
    const on = (w, u, v, wide, high, corner, off = .12) => { const a = w.polys[0][0], o = [w.n[0] * off, w.n[1] * off], t = [-w.n[1], w.n[0]], at = (uu, vv) => [a[0] + t[0] * (uu - a[3]) + o[0], a[1] + t[1] * (uu - a[3]) + o[1], vv]; const ids = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => corner(at(u + wide * i, v + high * j), i, j)); index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); };
    for (const [key, u, v, wide, high] of City.SCREENS) on(city.walls[+key.slice(1)], u, v, wide, high, (p, i, j) => point(p, i * 100, j * 100, TILES, 1));
    for (const p of pieces) if (p.extra && p.extra.line) for (const [a, b] of p.extra.line) { const at = (i, j) => [a[0] + (b[0] - a[0]) * i, a[1] + (b[1] - a[1]) * i, p.low + (p.high - p.low) * j]; const ids = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => point(at(i, j), p.x + p.c.width * i, p.y + p.c.height * (1 - j), -1, 1)); index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); }
    // Thin things turn their flat side to where the thrower usually stands.
    const eye = [4.6, -6.4, 1.6];
    for (const [a, b, thick] of City.STICKS) { const d = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => eye[i] - a[i]), n = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], l = Math.hypot(...n), s = n.map((x) => x / l * thick / 2); const ids = [[a, 1], [a, -1], [b, -1], [b, 1]].map(([p, k]) => point(p.map((x, i) => x + s[i] * k), 0, 0, -2, .62)); index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); }
    const lights = City.BEACONS.flatMap(([p, r, far, c]) => [...game(p), r * SCALE, far * SCALE, ...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)].map((x) => +x.toFixed(3)));
    // Every sign that is big enough to see: its box on the sheet, where its middle is in the game, and how big it is there.
    const place = (p, u, v) => {
      if (p.extra && p.extra.line) { const [a, b] = p.extra.line[0], i = u / p.extra.wide; return [a[0] + (b[0] - a[0]) * i, a[1] + (b[1] - a[1]) * i, v]; }
      if (p.key === 'tower') { const a = (14 - u) / round.R; return [round.cx + Math.cos(a) * round.R, round.cy - Math.sin(a) * round.R, v]; }
      const w = city.walls[+p.key.slice(1)], a = w && w.polys[0][0]; return a ? [a[0] - w.n[1] * (u - a[3]), a[1] + w.n[0] * (u - a[3]), v] : null;
    };
    const tired = pieces.flatMap((p) => (p.c.signs || []).map(([x, y, w, h]) => { const at = place(p, (x + w / 2) / p.ppm, p.high - (y + h / 2) / p.ppm); return at && [...[p.x + x, p.y + y, w, h].map(Math.round), ...[...game(at), Math.sqrt(w * h) / p.ppm * SCALE].map((n) => +n.toFixed(2))]; }).filter(Boolean));
    return { points, index, tired, lights };
  }
  const save = async (name, c, quality) => { const b = c instanceof HTMLCanvasElement ? await new Promise((r) => c.toBlob(r, 'image/webp', quality)) : new Blob([typeof c === 'string' ? c : JSON.stringify(c)]); const r = await fetch('http://127.0.0.1:8793/' + name, { method: 'POST', body: b }); if (!r.ok) throw new Error(name); return [name, Math.round(b.size / 1024)]; };
  async function all() {
    await start(); const { sheet, pieces } = make(), s = shapes(pieces), sizes = [];
    const M = City.MAP;
    sizes.push(await save('scene/walls.webp', sheet, .8), await save('scene/tiles.webp', stack(), .78), await save('scene/road.webp', City.road(city), 1), await save('scene/marks.webp', City.marks(), 1), await save('scene/strokes.webp', City.strokes(), .92), await save('scene/pole.webp', City.pole(), .86));
    sizes.push(await save('scene/city.json', { sheet: [sheet.width, sheet.height], tiles: TILES, side: SIDE, repeat: REPEAT, hoop: HOOP, turn: +TURN.toFixed(5), scale: SCALE, map: [M.x, M.y, M.size], ...s }));
    return { sizes, sheet: [sheet.width, sheet.height], corners: s.points.length / 7, triangles: s.index.length / 3 };
  }
  return { start, make, stack, shapes, save, all, game };
})();
