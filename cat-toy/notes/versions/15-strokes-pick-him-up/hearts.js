// Pet Kengo and little red hearts float up from behind his head.
// This file is only the hearts. When he is being petted is in cat.js ("Being petted").
window.HEARTS = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, out = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;

  // ---- The main things to tune ----
  const RED = '#ec4040';
  const HEART = { first: .3, every: [.5, .9], size: [12, 18], life: [1.7, 2.2], up: [84, 112], out: [6, 26], sway: 3 };       // seconds until the first one, and between the others, how wide each one is, how long it lasts, and how far it goes up, outwards and from side to side
  const STILL = [[-15, 44, 12], [13, 58, 16]];          // with reduced motion they don't float: two just appear, this far across from his head and above it, and this wide

  // Round corners that run into each other: two lobes, a soft dip between them, and a blunt tip. It is 20 wide.
  const SHAPE = new Path2D('M-.71 -6.61A.9 .9 0 0 0 .71 -6.61A5.2 5.2 0 0 1 9.9 -2.37A15 15 0 0 1 1.52 8.26A3.6 3.6 0 0 1 -1.52 8.26A15 15 0 0 1 -9.9 -2.37A5.2 5.2 0 0 1 -.71 -6.61Z');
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
