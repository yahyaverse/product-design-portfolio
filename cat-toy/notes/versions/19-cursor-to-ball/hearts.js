// Pet Kengo and little red hearts float up from behind his head.
// This file is only the hearts. When he is being petted is in cat.js ("Being petted").
window.HEARTS = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, out = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;

  // ---- The main things to tune ----
  const RED = '#ec4040';
  const HEART = { first: .3, every: [.5, .9], size: [12, 18], life: [1.7, 2.2], up: [84, 112], out: [6, 26], sway: 3 };       // seconds until the first one, and between the others, how wide each one is, how long it lasts, and how far it goes up, outwards and from side to side
  const STILL = [[-15, 44, 12], [13, 58, 16]];          // with reduced motion they don't float: two just appear, this far across from his head and above it, and this wide

  // The heart in Allo, the font of "Meet Kengo", at its roundest (roundness 100), and then grown by a twentieth of its width all round, which rounds it a little more. It is 20 wide, around its middle.
  // Allo is by Josh Puckett, under the SIL Open Font License 1.1: https://allo.joshpuckett.me
  const SHAPE = new Path2D('M0 -7.57L0.48 -7.89Q0.96 -8.22 1.49 -8.45Q2.02 -8.68 2.59 -8.8Q3.15 -8.92 3.73 -8.93Q4.31 -8.94 4.88 -8.82Q5.45 -8.71 5.98 -8.48Q6.52 -8.26 7 -7.94Q7.49 -7.62 7.9 -7.22Q8.32 -6.82 8.66 -6.35Q9 -5.88 9.25 -5.35Q9.5 -4.83 9.67 -4.28Q9.83 -3.72 9.91 -3.15Q9.99 -2.57 9.97 -1.99Q9.96 -1.41 9.85 -0.84Q9.74 -0.27 9.55 0.28Q9.36 0.82 9.08 1.33Q8.8 1.84 8.44 2.29Q8.07 2.74 7.67 3.16Q7.27 3.58 6.86 3.99Q6.46 4.41 6.06 4.83Q5.65 5.25 5.25 5.66Q4.85 6.08 4.44 6.5Q4.04 6.91 3.6 7.29Q3.17 7.68 2.69 8Q2.21 8.33 1.68 8.56Q1.14 8.79 0.57 8.88Q0 8.96 -0.57 8.88Q-1.14 8.79 -1.68 8.56Q-2.21 8.33 -2.69 8Q-3.17 7.68 -3.6 7.29Q-4.04 6.91 -4.44 6.5Q-4.85 6.08 -5.25 5.66Q-5.65 5.25 -6.06 4.83Q-6.46 4.41 -6.86 3.99Q-7.27 3.58 -7.67 3.16Q-8.07 2.74 -8.44 2.29Q-8.8 1.84 -9.08 1.33Q-9.36 0.82 -9.55 0.28Q-9.74 -0.27 -9.85 -0.84Q-9.96 -1.41 -9.97 -1.99Q-9.99 -2.57 -9.91 -3.15Q-9.83 -3.72 -9.67 -4.28Q-9.5 -4.83 -9.25 -5.35Q-9 -5.88 -8.66 -6.35Q-8.32 -6.82 -7.9 -7.22Q-7.49 -7.62 -7 -7.94Q-6.52 -8.26 -5.98 -8.48Q-5.45 -8.71 -4.88 -8.82Q-4.31 -8.94 -3.73 -8.93Q-3.15 -8.92 -2.59 -8.8Q-2.02 -8.68 -1.49 -8.45Q-0.96 -8.22 -0.48 -7.89Z');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), some = ([a, b]) => lerp(a, b, Math.random()); let all = [], wait = HEART.first, side = 1;

  // On every frame: is he being petted, and where is the middle of his head? Those already in the air float on when you stop.
  function tick(dt, petted, x, y) {
    for (const h of all) h.t += dt; all = all.filter((h) => h.t < h.life); wait = petted ? wait - dt : Math.max(wait - dt, HEART.first); if (!petted || wait > 0 || calm.matches) return;
    side = -side; wait = some(HEART.every); all.push({ x, y, t: 0, from: side * Math.random() * 9, out: side * some(HEART.out), up: some(HEART.up), size: some(HEART.size), life: some(HEART.life), turn: Math.random() * TAU });          // they take turns, one to the left and one to the right
  }
  function paint(ctx, S, W, still) {          // still is only for reduced motion: where his head is, and how much he is being petted, from 0 to 1
    const draw = (x, y, size, a, turn) => { const half = size * S / 2; ctx.save(); ctx.globalAlpha = a; ctx.translate(clamp(x, half + 4, W - half - 4), y); ctx.rotate(turn); ctx.scale(size * S / 20, size * S / 20); ctx.fill(SHAPE); ctx.restore(); }; ctx.fillStyle = RED;
    if (calm.matches) { if (still[2]) for (const [x, up, size] of STILL) draw(still[0] + x * S, still[1] - up * S, size, ease(still[2]), x * .008); return; }
    for (const h of all) { const p = h.t / h.life, rise = 1 - (1 - p) ** 1.35, sway = Math.sin(h.turn + h.t * 2.4); draw(h.x + (h.from + h.out * rise + sway * HEART.sway * rise) * S, h.y - h.up * rise * S, h.size * lerp(.6, 1, out(p / .4)), 1 - ease((p - .58) / .42), sway * .14); }
  }
  return { tick, paint, get all() { return all; } };
})();
