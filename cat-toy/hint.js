// The hint: "you can pick me up", and an arrow to him.
//
// The first time Kengo has nothing to do, he sits still while it is written out by hand next to him. It stays long enough to read, and then it is
// unwritten, the last stroke first, before he does anything else. Pick him up and it goes at once, and never comes back.
// This file is only the pen. When it writes is in cat.js: look for "hint".
window.HINT = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  // ---- The main things to tune. Times are in seconds ----
  const PEN = { speed: 1050, least: .045, lift: .022, space: .07, turn: .12 };       // how far it goes in a second, for letters of 100px, the least a stroke can take, and how long it is off the page between strokes, between words, and before the arrow
  const WAIT = .3, READ = 2.3, UNWRITE = .6, AFTER = .3, HURRY = .28;                // how long he sits before it starts, how long it stays, how long it takes to go, and how long until he moves. HURRY is how long it takes to go when you have cut it short
  const SIZE = [30, 42, 50], LINE = 79, TILT = -.06;                                       // the smallest letters, in px, how big they are next to the biggest phone cat, and the biggest, how far apart the two lines are, for letters of 100px, and how much they climb

  // ---- The words ----
  // Caveat, as pen strokes: which line it is on, and then x, y and the width of the pen at every point, each as the step from the one before. Made by draw/hint.mjs.
  // Caveat: copyright 2014 The Caveat Project Authors (https://github.com/googlefonts/caveat), SIL Open Font License 1.1.
  // Turned into strokes by Tegaki: copyright Gokhan Kurt (https://github.com/gkurt/tegaki), MIT License.
  const WORDS = [
    [0, '197-322 50 1 14 2 0 16 3 0 23 2-2 26 1-1 26 1 0 24 0 0 23-1 1 21-1 2 22 0 3 17-2 4 8-7 3 15 1 3 15 4 6 15-1 10 16-1 14 15-1/405-294 63-11 25 2-11 25 2-10 23 1-10 24-3-11 26-5-11 23-1-13 28-1-14 31 0-14 31 0-14 28 0-10 22 1-11 23 2-11 22 2-12 21 0-14 23-1-15 23-2-13 20-1-13 20 0-15 18 0-22 22-3-23 17-2-24 13-1-16 4-1-17 2-2-28-4-3-20-7-2-13-6-3-9-7-5/496-49 56 11 26-5 18 18 1 9 4 2 16 1-4 27-6-3 16-8-1 15-10 0 17-12 2 17-14 3 19-19 2 17-20 1 13-18 1 12-19 1 9-18 1 10-19 1 6-18 1 5-17 0 2-16 0 1-20 0-1-18 0-5-20 0-13-16-2-14-7-1-9-5 2-4-1 5-27 2-5-14 4 0-15 7 0-21 14 1-13 12 1-14 13 1-11 13 1-11 13 1-9 13 1-10 15 1-11 18 1-11 21 1-9 19-1-5 14-4-4 14-3-5 20-3-3 19-2-1 21 2/929-280 60-10 16 1-10 18 1-9 19 0-9 22-1-8 22-1-8 23-2-7 23-2-5 22-2-5 26-2-2 20-2 1 13 0 5 13 3 12 11 3 7 2 7 7 1 1 14-5-4 18-9-6 17-13-4 16-14-3 19-16-1 11-12 0 13-12 4 19-14 15 19-16 14 12-19 0 10-21-6 11-23-5 11-22-4 12-24-4 13-25-3 12-24-2/1023-116 88 6 16-33 0 0 0 0 12-1 1 25-1 1 23-1 2 19 2 4 15 1 9 16-3 7 6-4 1 2-4'],          // you
    [0, '1682-223 52 7-27 2-4-24-2-12-19-5-12-10 1-15-3 1-22 3 2-22 10 4-14 9 3-14 12 3-15 17 0-16 20 0-12 17-1-16 25 0-9 18-2-9 19-2-6 19-1-5 19-1-6 22-4-4 20-4 0 16 1 3 11 5 3 11-1 10 14 0 12 11 4 16 5-3 24 3-4 17-2 2 16-3 1 7-3 0 7-5-6 22-13 2 8-4 4 21-15 3 20-15-2 11-5-11 19-16-5 2-3-6/1810-67 49 5-18 1 6-18 0 12-25 2 16-27 2 15-24 1 18-26 2 17-23 0 15-18 0 16-16-2 13-13-1 19-13-2 16-8 3 19 1-11 20 7-1 10 12 2 11 26 2 2 16 2 1 16 3-1 21 11-9 24-1-6 15 5-7 15 4-16 16-3-19 16-6-17 15-3-18 15-3-26 20 3-21 15 1-8 3-4-24 17 3-28 8-5-18-6-3-13-17 1 0-26-3/2007-120 85 9 16-35 0 0 0 5 19 2 6 24-7 10 16-1 19 19 2 19 6 1 24 0 2 19-8 1 14-11-5 14-14-5/2325-302 52-1 7 5-6 14 3-8 17-1-11 20-3-12 23-2-11 25 0-12 29 0-10 27 0-8 22 1-6 28 0 4 26 2 8 13 25 13-2-21 21-12-1 16-14 0 21-21 0 24-24 0 24-24 0 20-21 0 16-15 0 20-15 1 18-8 3 7 1-1 6 3-8 8 7-3 9 20-2 2 21-1 0 27-1-1 26-1 0 21 0 2 19-3 9 13 1 9 6 2 9 2 8 6-1 4 12-4-1 23-13-8 13-9-9 20-16-20 14-12-20'],          // can
    [1, '173-340 60-2 18 3-3 17 2-10 22-4-8 20 1-5 24 8-6 24 6-7 15-5-8 13-7-11 23-4-9 22-3-6 16-1-5 15 1-5 17 2-5 19 2-9 26-2-9 26-2-6 21 1-4 19 0-6 19-3-4 7-7-4 12-2-4 7-2-2 13 13-4 25-2-5 25 5-4 19 0-3 16-3-4 10-8-5 18-1-3 17 3-3 17 2-4 19-4/155-236 90 20 0-34 0 0 0 18-8-1 29-10-1 15-5 0 14-2 0 18-1 1 25 8 4 15 13 3 11 22 0 4 20 0-3 24-2-5 15 0-10 20 0-4 5-4-9 12 0-11 14 2-16 15-2-16 10-1-16 9-1-19 5-6-14 7 1-10 5 6-18 6 1-24 6-1-19 4-2-14-1-1-17-7-3-15-7 24/549-422 65 11-14 0 9-15 1/505-224 62-9 25 0-9 27 0-9 26 0-9 25 0-8 23 0-6 19-1-7 26-2-5 20-3-1 20-9/853-223 52 6-27 2-4-24-2-11-19-5-13-10 1-14-3 1-23 3 2-22 10 4-14 9 3-14 12 3-15 17 0-15 20 0-13 17-1-16 25 0-9 18-2-8 19-2-7 19-1-5 19-1-6 22-4-4 20-4 1 16 1 2 11 5 3 11-1 10 14 0 12 11 4 16 5-3 24 3-4 18-2 2 15-3 1 7-3 0 7-5-6 22-13 2 9-4 4 20-15 3 20-15-2 11-5-11 19-16-5 2-3-6/1211-593 55-7 12 6-13 23 2-15 28 0-11 21 0-12 21 0-8 15-2-5 5-4-6 10 0-8 18 3-10 26 3-10 21-1-12 26-1-12 27-2-12 25-1-8 21-1-8 22 0-5 19 3-3 21 9-4 21 7-8 17-5-9 18-7-9 20-2-9 23-1-9 24-1-9 27 1-9 28 1-6 23 0-4 18-3-2 17-6/1057-233 89 19-1-36 0 0 0 24-11 0 16-11 0 18-13 0 17-11 1 19-11 1 17-9 2 23-9 0 18-1 3 10 3 2 12 19-4 1 10-5-3 15-4-5 15-1-7 16 0-13 20 1-12 11-3-11 10-2-4 6 5-10 9 0-19 21 6-14 11 1-15 12-1-18 10-5-15 10-4-9 7 1-12 10 24/1018-138 79 15 9-25 14 11-2 18 13 4 14 13 2 13 15 0 17 21-4 18 21-1 23 26 1 18 18 1 8 7-1 15 6-9'],          // pick
    [1, '1656-292 65-6 18-2-6 19-1-9 22 0-10 25 1-9 22 1-5 17-2-4 15-1-3 17-1-3 17 2 1 25 12-1 23 10-10 21-13 0 0 0 0 0 0 10-21 13 19-14-7 23-16-10 20-18-5 21-20-3 19-18-2 22-19-2 22-17 0 22-13 1 19-10 2 18-6 3 15 3 9 10 9 0 4 10-8-3 22-6-6 18-1-8 20-1-7 20 3-3 25 12-4 23 9-9 16-4-9 13-11-6 9-18 11 11-25 14 6-19-14-6 19-11-11 25 6-9 18 8-14 11 10-15 4 20-12-12 23-12-15 17-14-3 18-16 1 17-15 2 19-16 1 18-12 1 25-13 3 16-4 6 6 1 4 14 11-3 7 21-7 1 25 0 0 30 3 1 26 1 2 21-1 6 16-2 20 16-7 22 3-6 16-1-10/2185-191 65 18 7-17 15 6 6 16 18-2 18 9-2 23 1 3 17-3 1 19-11-1 21-19 1 10-12 0 9-14 0 9-18 0 7-17 0 4-19 2-2-22-3-11-24-5-9-7-3-12-5 0-25-3 5-14 3 2-16 6 2-18 12 3-19 15 1-18 19-2-16 20-2-10 15-1-9 17 0-12 24 0-11 29 1-10 28 1-6 23 0-4 21-1-2 20-1 1 21-1 3 19-2 11 24-3 8 9 0 18 12 3 25 5 3 16 0-1 16-3-1 25-10-2 13-8-2 7-3 4 16-9 2 16-10-1 20-17-9'],          // me
    [1, '2816-291 65-15 22 4-9 17 0-10 20-1-9 23-1-7 22 0-8 26 0-5 25-1-4 20-2-2 18-6 0 16-5 7 26-3 16 19 4 22 7 3 29-1 3 21-9-1 20-13 2 11-9 0 12-12-1 13-16-1 14-18-1 13-19-1 14-27-1 12-26-1 11-26 6 9-25 4 4-20-5 4-18-5/3163-304 55 6 7 0 10 15 8 3 21 1 3 26 2-5 22 4-11 22-7-9 20-3-9 24-1-8 26 0-7 28 1-8 27 1-10 26 4-9 23 2-9 24-7-5 18-1-8 21 0-11 27 2-9 24 1-4 17-1-3 15-1-5 20 2-4 17 2-2 13-5/3190-235 83 17-1-33 12-3 1 15-8-2 16-10-1 13-8 0 13-6 2 22-11 6 15-2-1 16 2-2 14 10 4 8 12 1 4 16 2-1 16-1-5 16 2-9 24-3-13 25-3-11 18 0-13 17 0-14 14 0-16 14 1-24 18-2-28 19-2-20 13-3-9 3-2-7 0-5-5-3-13-4-2-1-5-6-5-17-19-4-18-8 49'],          // up
  ].map(([row, all]) => ({ row, strokes: all.split('/').map((line) => {
    const n = line.match(/-?\d+/g).map(Number), points = []; for (let i = 0, x = 0, y = 0, w = 0; i < n.length; i += 3) points.push([(x += n[i]) / 10, (y += n[i + 1]) / 10, (w += n[i + 2]) / 10]); return points;
  }) }));
  const ENDS = [0, 1].map((row) => Math.max(...WORDS.filter((w) => w.row === row).flatMap((w) => w.strokes.flat().map((p) => p[0])))), WIDE = Math.max(...ENDS);          // how long each line is

  // ---- When every stroke is drawn ----
  const length = (points) => points.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0);
  let strokes = [], at = 0, end = 0;         // at is how much of it is on the page, as the time it took to write
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function queue(list, k, gap) {             // k is how big a letter of 100px is
    for (const points of list) { const far = length(points), time = Math.max(PEN.least, far / k / PEN.speed); strokes.push({ points, far, from: end, time }); end += time + PEN.lift; }
    end += gap - PEN.lift;
  }

  // ---- Where it goes ----
  // Next to his head, in front of him if there is room. (x, y) is the top of his head, dir is which way he faces, and low is the lowest the title comes.
  function place(x, y, dir, S, W, low) {
    strokes = []; end = 0;
    const size = clamp(SIZE[1] * S, SIZE[0], SIZE[2]), k = size / 100, reach = 1.2 * size, wide = WIDE * k, room = (d) => (d > 0 ? x - reach - wide : W - x - reach - wide), d = room(dir) >= 10 || room(dir) >= room(-dir) ? dir : -dir;
    const left = clamp(d > 0 ? x - reach - wide : x + reach, 10, W - 10 - wide), foot = Math.max(y - .3 * size, low + (LINE + 54) * k), c = Math.cos(TILT), s = Math.sin(TILT), mid = left + wide / 2;
    const put = ([u, v, w], row) => { const a = left + u * k + (row ? 0 : .2 * size) - mid, b = v * k - (row ? 0 : LINE * k); return [mid + a * c - b * s, foot + a * s + b * c, w * k]; };
    for (const { row, strokes: list } of WORDS) queue(list.map((points) => points.map((p) => put(p, row))), k, PEN.space);
    // The arrow leaves the end of "up", or the start of "pick" if he is on that side, goes up and over, and comes down on his head.
    const [ax, ay] = put([d > 0 ? ENDS[1] + 20 : -20, -22, 0], 1), bx = x - d * .02 * size, by = y - .22 * size, w = 5.4 * k, over = Math.min(ay, by) - .72 * size, arc = [];
    for (let i = 0; i <= 28; i++) { const u = i / 28, v = 1 - u, mix = (p0, p1, p2, p3) => v * v * v * p0 + 3 * v * v * u * p1 + 3 * v * u * u * p2 + u * u * u * p3; arc.push([mix(ax, lerp(ax, bx, .38), bx + d * .02 * size, bx), mix(ay, over, over, by), w * (.86 + .2 * Math.sin(Math.PI * u))]); }
    const barb = (turn, long) => [bx + Math.sin(turn) * long * size, by - Math.cos(turn) * long * size, w * .9], head = [barb(-d * .82, .27), [bx, by, w * 1.05], barb(d * .62, .3)];
    end += PEN.turn - PEN.space; queue([arc], k, PEN.lift * 2); queue([[...line(head[0], head[1]), ...line(head[1], head[2]).slice(1)]], k, 0);
  }
  const line = (a, b) => Array.from({ length: 7 }, (_, i) => a.map((v, j) => lerp(v, b[j], i / 6)));

  // ---- One moment ----
  // on: he is sitting still for it. cut: you stopped him, so it has to be quick.
  function tick(dt, on, cut) {
    if (calm.matches) { at = clamp(at + (on ? dt : -dt) / .3 * end, 0, end); return; }          // reduced motion: it fades in and out instead
    at = clamp(at + (on ? dt : -dt * end / (cut ? HURRY : UNWRITE)), 0, end);
  }
  function pen() {                           // where the tip of the pen is while it writes, for him to look at
    const s = at > 0 && at < end && strokes.findLast((s) => s.from <= at); if (!s) return null; const p = s.points[Math.round(clamp((at - s.from) / s.time, 0, 1) * (s.points.length - 1))]; return { x: p[0], y: p[1] };
  }
  function paint(ctx, ink) {
    if (!at) return; ctx.save(); ctx.strokeStyle = ink; ctx.lineCap = ctx.lineJoin = 'round'; if (calm.matches) ctx.globalAlpha = ease(at / end);
    for (const { points: p, far, from, time } of strokes) {
      const u = clamp((at - from) / time, 0, 1); let left = calm.matches ? far : far * lerp(u, ease(u), .35); if (at <= from && !calm.matches) break;
      let width = 0; for (let i = 1; i < p.length && left > 0; i++) {              // one line for as long as the pen stays about as wide
        const [x0, y0, w0] = p[i - 1], [x1, y1, w1] = p[i], long = Math.hypot(x1 - x0, y1 - y0), u = long ? Math.min(1, left / long) : 1, w = (w0 + lerp(w0, w1, u)) / 2; left -= long;
        if (Math.abs(w - width) > width * .04) { if (width) ctx.stroke(); ctx.lineWidth = width = w; ctx.beginPath(); ctx.moveTo(x0, y0); }
        ctx.lineTo(lerp(x0, x1, u), lerp(y0, y1, u));
      }
      if (width) ctx.stroke();
    }
    ctx.restore();
  }
  return { told: false, place, tick, pen, paint, get at() { return at; }, wait: WAIT, get over() { return WAIT + end + READ; }, get lasts() { return WAIT + end + READ + UNWRITE + AFTER; } };
})();
