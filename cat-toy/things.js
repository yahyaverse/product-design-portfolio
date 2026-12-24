// The loose things on the page: the letters of "Meet Kengo".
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
  // The seven letters of the words, drawn from Allo at 100px (weight 700, roundness 45), so they look the same everywhere and there is no font to load.
  // Allo: copyright 2026 Josh Puckett (https://allo.joshpuckett.me), portions copyright 2016 The Inter Project Authors (https://github.com/rsms/inter), SIL Open Font License 1.1.
  const GLYPHS = {
    M: 'M9.22 .44Q6.82 .44 5.73 -.63Q4.63 -1.7 4.63 -4.15V-68.61Q4.63 -70.31 5.08 -71.32Q5.52 -72.32 6.54 -72.78Q7.56 -73.24 9.26 -73.24Q10.34 -73.24 11.46 -73.24Q12.58 -73.24 13.73 -73.24Q14.87 -73.24 16 -73.24Q17.12 -73.24 18.22 -73.24Q19.31 -73.24 20.35 -73.24Q21.39 -73.24 22.31 -73.24Q24.51 -73.24 25.48 -72.52Q26.45 -71.8 27.13 -69.69L38.01 -38.7Q38.66 -36.61 39.58 -33.97Q40.5 -31.33 41.51 -28.52Q42.51 -25.72 43.36 -23.17Q44.22 -25.75 45.22 -28.56Q46.21 -31.36 47.11 -34Q48 -36.64 48.65 -38.7L59.41 -69.69Q59.81 -71.08 60.36 -71.85Q60.91 -72.62 61.81 -72.93Q62.7 -73.24 64.18 -73.24Q65.11 -73.24 66.15 -73.24Q67.18 -73.24 68.28 -73.24Q69.38 -73.24 70.51 -73.24Q71.64 -73.24 72.78 -73.24Q73.93 -73.24 75.05 -73.24Q76.17 -73.24 77.25 -73.24Q79 -73.24 79.99 -72.78Q80.99 -72.32 81.44 -71.32Q81.88 -70.31 81.88 -68.61V-4.11Q81.88 -1.7 80.8 -.63Q79.72 .44 77.32 .44Q76.8 .44 76.25 .44Q75.7 .44 75.17 .44Q74.65 .44 74.1 .44Q73.56 .44 73.02 .44Q72.49 .44 71.93 .44Q69.53 .44 68.46 -.63Q67.38 -1.7 67.38 -4.11V-34.69Q67.38 -36.96 67.44 -40.19Q67.5 -43.42 67.62 -47.16Q67.73 -50.9 67.83 -54.7Q66.53 -50.54 65.34 -46.69Q64.15 -42.83 63.18 -39.72Q62.2 -36.6 61.57 -34.69L50.42 -3.12Q49.7 -.83 48.8 -.19Q47.89 .44 45.51 .44Q45.11 .44 44.66 .44Q44.21 .44 43.74 .44Q43.28 .44 42.82 .44Q42.37 .44 41.93 .44Q41.5 .44 41.09 .44Q38.67 .44 37.79 -.19Q36.9 -.83 36.14 -3.11L24.92 -34.69Q24.16 -36.93 23.17 -39.97Q22.18 -43 21.07 -46.51Q19.95 -50.02 18.8 -53.66Q18.9 -49.97 19.01 -46.43Q19.11 -42.89 19.17 -39.86Q19.24 -36.83 19.24 -34.69V-4.15Q19.24 -1.7 18.14 -.63Q17.05 .44 14.65 .44Q14.09 .44 13.56 .44Q13.03 .44 12.48 .44Q11.94 .44 11.39 .44Q10.84 .44 10.31 .44Q9.78 .44 9.22 .44Z',
    e: 'M49 -6.95Q46.2 -4.19 42.67 -2.39Q39.15 -.59 35.19 .3Q31.24 1.19 27.13 1.19Q19.85 1.19 14.16 -2.34Q8.48 -5.86 5.24 -11.87Q2 -17.87 2 -25.31Q2 -32.88 5.26 -38.88Q8.53 -44.89 14.13 -48.4Q19.73 -51.9 26.76 -51.9Q34.02 -51.9 39.56 -48.57Q45.1 -45.24 48.31 -39.55Q51.53 -33.85 51.8 -26.83V-26.48Q51.92 -23.91 50.86 -22.88Q49.79 -21.86 47.21 -21.86H15.7Q15.87 -18.37 17.49 -15.57Q19.11 -12.77 21.95 -11.14Q24.79 -9.5 28.6 -9.5Q31.25 -9.5 33.66 -10.1Q36.08 -10.7 38.29 -11.83Q40.49 -12.96 42.46 -14.56Q43.15 -15.11 43.92 -15.29Q44.69 -15.48 45.45 -15.23Q46.22 -14.98 46.92 -14.15Q47.2 -13.81 47.5 -13.47Q47.8 -13.12 48.11 -12.77Q48.41 -12.42 48.71 -12.08Q49.01 -11.74 49.25 -11.42Q49.93 -10.63 50.09 -9.84Q50.26 -9.05 49.97 -8.32Q49.68 -7.59 49 -6.95ZM27.11 -41.93Q24.08 -41.93 21.66 -40.47Q19.24 -39 17.71 -36.43Q16.18 -33.86 15.82 -30.55H38.92Q38.56 -33.83 36.96 -36.4Q35.37 -38.97 32.82 -40.45Q30.28 -41.93 27.11 -41.93Z',
    t: 'M33.01 -50.54Q34.91 -50.54 35.76 -49.7Q36.61 -48.86 36.61 -46.94Q36.61 -46.56 36.61 -46.13Q36.61 -45.71 36.61 -45.28Q36.61 -44.85 36.61 -44.45Q36.61 -44.05 36.61 -43.62Q36.61 -43.19 36.61 -42.76Q36.61 -40.89 35.76 -40.05Q34.91 -39.22 33.01 -39.22H24.59V-14.78Q24.59 -12.6 25.76 -11.51Q26.93 -10.42 29.4 -10.31Q29.75 -10.31 30.58 -10.32Q31.41 -10.34 32.12 -10.35Q33.23 -10.4 34.02 -10.05Q34.81 -9.7 35.25 -8.94Q35.7 -8.18 35.74 -6.99Q35.74 -6.63 35.76 -6.22Q35.78 -5.82 35.79 -5.4Q35.81 -4.99 35.81 -4.59Q35.82 -4.2 35.84 -3.79Q35.86 -3.38 35.86 -2.99Q35.9 -1.85 35.64 -1.1Q35.39 -.35 34.7 .06Q34.01 .47 32.73 .57Q31.34 .74 29.87 .8Q28.41 .85 26.91 .85Q19.2 .85 14.81 -2.45Q10.42 -5.76 10.42 -12.19V-39.22H3.23Q1.33 -39.22 .49 -40.05Q-.35 -40.89 -.35 -42.79Q-.35 -43.19 -.35 -43.62Q-.35 -44.05 -.35 -44.47Q-.35 -44.9 -.35 -45.3Q-.35 -45.71 -.35 -46.13Q-.35 -46.56 -.35 -46.96Q-.35 -48.86 .49 -49.7Q1.33 -50.54 3.23 -50.54H10.42V-62.97Q10.42 -65.32 11.47 -66.38Q12.53 -67.43 14.88 -67.43Q15.4 -67.43 15.91 -67.43Q16.43 -67.43 16.97 -67.43Q17.51 -67.43 18.05 -67.43Q18.58 -67.43 19.1 -67.43Q19.61 -67.43 20.12 -67.43Q22.48 -67.43 23.54 -66.38Q24.59 -65.32 24.59 -62.97V-50.54Z',
    K: 'M9.09 .44Q6.59 .44 5.48 -.65Q4.38 -1.74 4.38 -4.23V-68.53Q4.38 -70.99 5.48 -72.12Q6.58 -73.24 9.09 -73.24Q9.6 -73.24 10.16 -73.24Q10.72 -73.24 11.28 -73.24Q11.84 -73.24 12.39 -73.24Q12.94 -73.24 13.5 -73.24Q14.06 -73.24 14.55 -73.24Q17.07 -73.24 18.18 -72.12Q19.28 -70.99 19.28 -68.54V-38.49L45.56 -70.31Q47.77 -73.24 51.51 -73.24Q51.71 -73.24 52.12 -73.24Q52.52 -73.24 53.08 -73.24Q53.64 -73.24 54.26 -73.24Q54.88 -73.24 55.43 -73.24Q55.99 -73.24 56.38 -73.24Q58.86 -73.24 60.14 -72.26Q61.42 -71.28 61.4 -69.67Q61.37 -68.06 59.9 -66.06L36.97 -38.24L60.95 -6.82Q62.42 -4.82 62.43 -3.16Q62.44 -1.5 61.11 -.53Q59.79 .44 57.33 .44Q56.75 .44 56.16 .44Q55.57 .44 54.97 .44Q54.38 .44 53.85 .44Q53.33 .44 52.9 .44Q52.47 .44 52.23 .44Q50.48 .44 48.92 -.33Q47.35 -1.1 46.34 -2.51L27.01 -27.7L19.28 -18.21V-4.23Q19.28 -1.74 18.18 -.65Q17.07 .44 14.55 .44Q14.06 .44 13.5 .44Q12.94 .44 12.38 .44Q11.82 .44 11.27 .44Q10.72 .44 10.16 .44Q9.6 .44 9.09 .44Z',
    n: 'M28.45 -39.28Q25.57 -39.28 23.31 -37.87Q21.06 -36.47 19.75 -33.81Q18.44 -31.16 18.44 -27.37V-4Q18.44 -1.66 17.39 -.61Q16.33 .44 13.97 .44Q13.46 .44 12.95 .44Q12.44 .44 11.9 .44Q11.36 .44 10.83 .44Q10.3 .44 9.79 .44Q9.28 .44 8.76 .44Q6.42 .44 5.36 -.61Q4.3 -1.66 4.3 -4V-46.64Q4.3 -48.94 5.34 -50Q6.39 -51.06 8.71 -51.06Q9.24 -51.06 9.76 -51.06Q10.28 -51.06 10.81 -51.06Q11.34 -51.06 11.86 -51.06Q12.38 -51.06 12.91 -51.06Q13.44 -51.06 13.97 -51.06Q16.3 -51.06 17.34 -50.01Q18.37 -48.96 18.37 -46.59L18.37 -42.93Q21.14 -47.04 25.23 -49.4Q29.32 -51.76 34.21 -51.76Q39.41 -51.76 43.43 -49.26Q47.45 -46.76 49.72 -42.21Q52 -37.66 52 -31.51V-3.98Q52 -1.66 50.95 -.61Q49.89 .44 47.53 .44Q47.04 .44 46.52 .44Q45.99 .44 45.46 .44Q44.93 .44 44.41 .44Q43.88 .44 43.35 .44Q42.82 .44 42.33 .44Q39.97 .44 38.92 -.61Q37.87 -1.66 37.87 -3.98V-28.84Q37.87 -32.04 36.69 -34.4Q35.51 -36.76 33.4 -38.02Q31.28 -39.28 28.45 -39.28Z',
    g: 'M53.64 -2.49Q53.64 2.88 51.66 7.03Q49.69 11.18 46.24 14.03Q42.79 16.87 38.29 18.33Q33.8 19.79 28.73 19.79Q23.47 19.79 19.45 18.5Q15.44 17.21 12.67 15.02Q9.9 12.82 8.32 10.12Q7.65 9.08 7.65 8.12Q7.65 7.17 8.17 6.45Q8.7 5.72 9.59 5.3Q9.99 5.14 10.52 4.91Q11.06 4.67 11.65 4.41Q12.25 4.14 12.76 3.92Q13.28 3.7 13.63 3.59Q14.96 3.07 16.05 3.39Q17.14 3.71 18.03 4.73Q19.14 6.23 21 6.95Q22.86 7.67 24.87 7.91Q26.87 8.14 28.43 8.14Q31.84 8.14 34.35 7.01Q36.85 5.87 38.22 3.77Q39.6 1.67 39.6 -1.24V-8.47Q37.97 -5.67 35.52 -3.72Q33.07 -1.77 30.16 -.75Q27.26 .28 24.31 .28Q17.96 .28 12.91 -3.2Q7.86 -6.67 4.92 -12.58Q1.99 -18.5 1.99 -25.73Q1.99 -31.1 3.65 -35.8Q5.31 -40.51 8.29 -44.12Q11.28 -47.72 15.33 -49.76Q19.38 -51.79 24.17 -51.79Q27.06 -51.79 29.98 -50.92Q32.89 -50.04 35.39 -48.29Q37.89 -46.55 39.58 -43.93V-46.86Q39.58 -49.07 40.58 -50.07Q41.57 -51.06 43.78 -51.06Q44.28 -51.06 44.84 -51.06Q45.41 -51.06 46.01 -51.06Q46.6 -51.06 47.21 -51.06Q47.81 -51.06 48.38 -51.06Q48.95 -51.06 49.44 -51.06Q51.65 -51.06 52.64 -50.07Q53.64 -49.07 53.64 -46.85ZM15.72 -26.01Q15.72 -21.83 17.36 -18.62Q18.99 -15.41 21.74 -13.62Q24.48 -11.83 27.84 -11.83Q31.41 -11.83 34.23 -13.69Q37.05 -15.55 38.69 -18.78Q40.33 -22.01 40.33 -26.01Q40.33 -29.99 38.69 -33.13Q37.05 -36.27 34.23 -38.11Q31.41 -39.94 27.84 -39.94Q24.48 -39.94 21.74 -38.18Q18.99 -36.41 17.36 -33.29Q15.72 -30.17 15.72 -26.01Z',
    o: 'M54.16 -25.31Q54.16 -19.71 52.18 -14.88Q50.2 -10.05 46.66 -6.45Q43.12 -2.85 38.36 -.83Q33.6 1.19 28.06 1.19Q22.52 1.19 17.78 -.83Q13.05 -2.85 9.49 -6.45Q5.93 -10.05 3.95 -14.88Q1.97 -19.71 1.97 -25.31Q1.97 -30.89 3.95 -35.75Q5.93 -40.6 9.49 -44.22Q13.05 -47.84 17.78 -49.87Q22.52 -51.9 28.06 -51.9Q33.6 -51.9 38.36 -49.87Q43.12 -47.84 46.66 -44.22Q50.2 -40.6 52.18 -35.75Q54.16 -30.89 54.16 -25.31ZM15.78 -25.26Q15.78 -21.11 17.38 -17.87Q18.99 -14.64 21.77 -12.79Q24.55 -10.94 28.06 -10.94Q31.58 -10.94 34.34 -12.81Q37.1 -14.67 38.72 -17.91Q40.34 -21.15 40.34 -25.26Q40.34 -29.45 38.72 -32.72Q37.1 -36 34.34 -37.86Q31.58 -39.73 28.06 -39.73Q24.58 -39.73 21.8 -37.86Q19.02 -36 17.4 -32.72Q15.78 -29.45 15.78 -25.26Z'
  };
  const SET = { 'Meet Kengo': { wide: 540.56, at: [0, 86.46, 141.02, 194.92, 232.77, 251.95, 313.43, 367.32, 423.58, 484.44] }, 'Meet': { wide: 232.77, at: [0, 86.46, 141.02, 194.92] }, 'Kengo': { wide: 288.62, at: [0, 61.48, 115.38, 171.63, 232.49] } };          // how wide each line is, and where each of its letters starts. The o is 3 further right than in the font, so the black circle doesn't crowd the g
  const outline = {}; for (const c in GLYPHS) outline[c] = new Path2D(GLYPHS[c]);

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

  function paint(ctx, o, ink, halo, paper) {           // halo is how wide an edge it has, in the colour of the paper
    ctx.save(); if (o.seen < 1) ctx.globalAlpha *= o.seen; ctx.translate(o.x, o.y); ctx.rotate(o.a);
    if (o.state === 'home' && o.wob) { const y = o.hull.reduce((m, [, v]) => Math.max(m, v), 0); ctx.translate(0, y); ctx.rotate(o.wob); ctx.translate(0, -y); }       // a letter at home rocks on its foot
    const k = o.size, path = outline[o.text]; ctx.translate(-o.shape.x * k, -o.shape.y * k); ctx.scale(k, k);
    if (halo) { ctx.strokeStyle = paper; ctx.lineWidth = halo * 2 / k; ctx.lineJoin = 'round'; ctx.stroke(path); } ctx.fillStyle = ink; ctx.fill(path); ctx.restore();
  }
  return { SET, all, world, add, resize, shapeOf, gap, spots, outside, hold, hang, release, goHome, tick, settle, wake, paint };
})();
