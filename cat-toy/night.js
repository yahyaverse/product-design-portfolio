// Night: the small moon in the top right corner turns it on and off.
//
// The page goes dark, a moon comes up, stars come out one by one, and now and then one of them falls. Kengo goes to sleep, and z's float up from him.
// This file is only the sky and the z's. What Kengo does about it is in cat.js ("Bedtime").
window.NIGHT = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, out = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;

  // ---- The main things to tune ----
  const COLOR = { sky: ['#ffffff', '#1b1b1e'], low: ['#ffffff', '#4b4b50'], ground: ['#dbdbdb', '#3c3c40'], words: ['#0b0b0b', '#f1f1f3'] };       // by day, and by night. "sky" is right at the top, and "low" is just above the ground: Kengo is black, so it has to be lighter there
  const DEEP = 1.7;                          // how far down the dark reaches: 1 is even, higher is darker for longer
  const DUSK = .9, DAWN = .6;                // seconds for it to get dark, and to get light again
  const MOON = { size: 30, wait: .25, rise: 1.3, from: 44 };          // how big it is, when it starts to come up, how long it takes, and from how far below. In px, on a big screen
  const STARS = { room: 8200, most: 120, wait: .5, spread: 1.8 };     // one star for every so many square px, the most there can be, when the first comes out, and how long until the last has
  const FALL = { first: [2.5, 4], rest: [8, 18], time: .85, tail: .34 };                    // seconds until the first shooting star, between the others, how long one takes, and how far behind it the end of its tail is
  const SNORE = { at: [.25, 1.1, 1.95], size: [20, 26, 33], life: 3.3, up: 142, out: 50, sway: 4 };       // when in each breath a z leaves him, how big each one is, how long it lasts, and how far it goes up, outwards and from side to side

  // The z is from Allo, like the letters in things.js. The moon is a circle with a smaller one bitten out of it, the same as on the button.
  const Z = new Path2D('M8.81 0Q6.3 0 5.27 -1.02Q4.24 -2.04 4.24 -4.6V-6.27Q4.24 -7.83 4.43 -8.81Q4.61 -9.79 5.14 -10.63Q5.68 -11.47 6.73 -12.61L29.11 -39.22L7.52 -39.25Q5.62 -39.25 4.79 -40.08Q3.96 -40.9 3.96 -42.75V-46.99Q3.96 -48.84 4.79 -49.69Q5.62 -50.54 7.52 -50.54H41.05Q43.61 -50.54 44.64 -49.51Q45.67 -48.49 45.67 -45.89V-43.87Q45.67 -42.29 45.48 -41.3Q45.3 -40.32 44.75 -39.47Q44.2 -38.62 43.14 -37.5L20.91 -11.25L42.29 -11.22Q44.15 -11.22 44.98 -10.39Q45.81 -9.56 45.81 -7.75V-3.52Q45.81 -1.65 44.98 -.83Q44.15 0 42.29 0Z');
  const CRESCENT = new Path2D('M.0078 -1A1 1 0 1 0 .9583 .2859A.8 .8 0 0 1 .0078 -1Z');

  const night = { on: false, dark: 0, sky: COLOR.sky[0], ground: COLOR.ground[0], words: COLOR.words[0], at, edge: COLOR.sky[0], toggle, ready, place, tick, paintSky, paintSnores, snore };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), button = document.getElementById('night'), bar = document.querySelector('meta[name="theme-color"]'), root = document.documentElement.style;
  let u = 0, since = 0, heard = null, W = 0, line = 0, S = 1;           // u goes from day to night, and "since" is how long it has been dark

  // ---- The button ----
  function toggle(on = !night.on) { night.on = on; if (on && since > 0 && u === 0) since = 0; if (on) falling.wait = away(FALL.first); button?.setAttribute('aria-pressed', on); heard?.(on); }
  function ready(then) { if (heard) return; heard = then; if (button) button.hidden = false; }        // it isn't there until Kengo is
  button?.addEventListener('click', () => toggle());

  // ---- The colours ----
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), pairs = Object.entries(COLOR).map(([name, two]) => [name, ...two.map(parts)]);
  const now = {}, rgb = (c) => `rgb(${c.map(Math.round).join()})`;
  function at(y) { const k = clamp(y / line, 0, 1) ** DEEP; return u ? rgb(now.sky.map((v, i) => lerp(v, now.low[i], k))) : night.sky; }          // the colour of the sky at this height
  function dye() {
    night.dark = ease(u); for (const [name, a, b] of pairs) night[name] = rgb(now[name] = a.map((v, i) => lerp(v, b[i], night.dark))); if (!u) night.edge = night.sky;
    root.setProperty('--sky', night.sky); root.setProperty('--ground', night.ground); bar?.setAttribute('content', night.sky);         // the page behind the canvas, and the bars around it
  }

  // ---- Where everything is ----
  // The stars are always the same ones: each has its place as a share of the page. Those that would be behind the words, the moon or the button stay away.
  const away = ([a, b]) => lerp(a, b, Math.random()); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) rnd();
  const all = Array.from({ length: 220 }, () => ({ u: rnd(), v: rnd(), big: rnd(), late: rnd(), slow: lerp(2.2, 5.5, rnd()), at: rnd() * TAU })), moon = { x: 0, y: 0, r: 0 }; let stars = [];
  function place(w, floor, scale, box) {      // box is what the words take up: [left, top, right, bottom]
    W = w; line = floor; S = scale; const k = clamp(scale, .72, 1); moon.r = MOON.size * k; moon.x = W * (box[2] < W * .72 ? .8 : .86); moon.y = Math.max(box[1] * .62, 62 + moon.r);
    if (moon.x - moon.r < box[2] + 12 && moon.y + moon.r > box[1] - 12) moon.y = Math.max(moon.r + 12, box[1] - moon.r - 14);       // on a low, wide screen it stays above them
    const many = Math.min(STARS.most, W * line / STARS.room), clear = (x, y) => !(x > box[0] - 12 && x < box[2] + 12 && y > box[1] - 12 && y < box[3] + 12) && Math.hypot(x - moon.x, y - moon.y) > moon.r + 18 && !(x > W - 64 && y < 64);
    stars = []; for (const s of all) { if (stars.length >= many) break; const x = 8 + s.u * (W - 16), y = 10 + s.v ** 1.25 * (line - 34); if (clear(x, y)) stars.push({ ...s, x, y }); }
  }

  // ---- A star that falls ----
  const falling = { wait: 0, t: 9 };
  function shoot() { const side = Math.random() < .5 ? 1 : -1, far = clamp(W * .42, 170, 460), down = lerp(.28, .5, Math.random()), x = side > 0 ? lerp(.04, .5, Math.random()) * W : lerp(.5, .96, Math.random()) * W; Object.assign(falling, { t: 0, x, y: lerp(.04, .3, Math.random()) * line, dx: side * far, dy: down * far }); }

  // ---- The z's ----
  let snores = [], breath = -1;
  // Called on every frame that he is asleep: (x, y) is just above his head, out is which way he faces, and t how far he is into this breath.
  function snore(x, y, out, t) {
    if (!night.on || calm.matches) return; if (t < breath) breath = -1;
    SNORE.at.forEach((at, i) => { if (breath < at && t >= at) snores.push({ x, y, out, t: 0, here: 1, size: SNORE.size[i], turn: Math.random() * TAU }); }); breath = t;
  }

  // ---- One moment ----
  function tick(dt, asleep) {
    const to = night.on ? 1 : 0; if (u !== to) { u = clamp(u + (to - u > 0 ? dt / DUSK : -dt / DAWN), 0, 1); dye(); }
    if (night.on) since += dt; if (!u) since = 0;
    for (const z of snores) { z.t += dt; z.here = clamp(z.here - (asleep ? 0 : dt / .2), 0, 1); } snores = snores.filter((z) => z.t < SNORE.life && z.here);          // they are gone as soon as he wakes up
    if (calm.matches) return; if (falling.t < FALL.time) falling.t += dt; else if (night.on && (falling.wait -= dt) < 0) { shoot(); falling.wait = away(FALL.rest); }
  }

  // ---- Paint ----
  function paintSky(ctx) {
    if (!u) return; const still = calm.matches, n = night.dark, g = ctx.createLinearGradient(0, 0, 0, line); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, at(line * i / 8));
    night.edge = ctx.fillStyle = g; ctx.fillRect(0, 0, W, line); ctx.save(); ctx.fillStyle = '#fff';          // "edge" is what goes around him: the same sky
    for (const s of stars) {
      const come = still ? 1 : ease((since - STARS.wait - s.late * STARS.spread) / .5), shine = still ? .8 : .56 + .44 * Math.sin(s.at + since * TAU / s.slow), a = come * n * shine * lerp(.6, 1, s.big); if (a < .01) continue;
      ctx.globalAlpha = a; ctx.beginPath();
      if (s.big > .9) { const r = lerp(4, 6, (s.big - .9) * 10) * (.8 + .2 * shine), q = r * .16; ctx.moveTo(s.x, s.y - r); ctx.quadraticCurveTo(s.x + q, s.y - q, s.x + r, s.y); ctx.quadraticCurveTo(s.x + q, s.y + q, s.x, s.y + r); ctx.quadraticCurveTo(s.x - q, s.y + q, s.x - r, s.y); ctx.quadraticCurveTo(s.x - q, s.y - q, s.x, s.y - r); }       // a few have points
      else ctx.arc(s.x, s.y, lerp(.8, 1.75, s.big), 0, TAU);
      ctx.fill();
    }
    if (falling.t < FALL.time) {
      const p = falling.t / FALL.time, head = out(p / .8), tail = out((p - FALL.tail) / (1 - FALL.tail)), at = (v) => [falling.x + falling.dx * v, falling.y + falling.dy * v], [x, y] = at(head), [x0, y0] = at(tail);
      if (Math.hypot(x - x0, y - y0) > 1) { const g = ctx.createLinearGradient(x0, y0, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#fff'); ctx.globalAlpha = n * Math.min(1, p / .1); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); }
    }
    const up = still ? 1 : out((since - MOON.wait) / MOON.rise); ctx.globalAlpha = n * Math.min(1, up * 1.4); ctx.translate(moon.x, moon.y + (still ? 0 : (1 - up) * MOON.from + (night.on ? 0 : (1 - n) * MOON.from * .4))); ctx.scale(moon.r, moon.r); ctx.fill(CRESCENT); ctx.restore();
  }
  function paintSnores(ctx, asleep) {        // asleep is only for reduced motion, where the z's hang still: where his head is and which way he faces, or nothing
    const draw = (x, y, size, a, turn) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size / 50, size / 50); ctx.translate(-24.9, 25.3); ctx.fill(Z); ctx.restore(); }; ctx.fillStyle = '#fff';
    if (calm.matches) { if (asleep && u) SNORE.size.forEach((size, i) => { const k = .16 + i * .27; draw(asleep[0] + asleep[2] * SNORE.out * k * S, asleep[1] - SNORE.up * k * S, size * .8 * S, night.dark, 0); }); return; }
    for (const z of snores) {
      const p = z.t / SNORE.life, sway = Math.sin(z.turn + z.t * 1.9), rise = 1 - (1 - p) ** 1.12;
      draw(z.x + (z.out * SNORE.out * rise + sway * SNORE.sway * Math.min(1, p * 3)) * S, z.y - SNORE.up * rise * S, z.size * lerp(.45, 1, out(p / .45)) * S, night.dark * z.here * Math.min(1, p / .1) * (1 - ease((p - .55) / .45)), sway * .13);
    }
  }
  return night;
})();
