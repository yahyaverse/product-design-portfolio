// A little dust, kicked up on both sides when Kengo lands: when you drop him, and from his own jumps too.
// This file is only the dust. When he lands, and how hard, is in cat.js ("In the air").
window.DUST = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, out = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;

  // ---- The main things to tune ----
  // The puffs on each side of him: how far out each one goes, how high, how big it gets, when it starts and how long it lasts. Lengths are in drawing units, like his, and all of it is for the
  // hardest landing. A softer one makes less of it, smaller, and not as far.
  const PUFFS = [[50, 3, 13, 0, .62], [36, 17, 9, .02, .54], [76, 1, 8, .035, .5], [24, 2, 11, 0, .44]];
  const SKID = { every: 26, size: 5, life: .38 };          // thrown sideways, he slides a little, and leaves one small puff behind each time he has gone this far
  let puffs = [], slid = 0;

  // He lands: from and to are the left and right ends of his paws, much is how hard it was, from 0 to 1, push how fast he is still going sideways, and late how long the dust waits on each side.
  function kick(from, to, S, much, push, late = [0, 0]) {
    slid = 0; const big = lerp(.55, 1, much), far = lerp(.5, 1, much) * S, vary = () => lerp(.88, 1.12, Math.random());
    for (const side of [-1, 1]) {
      const x = (side < 0 ? from : to) - side * 6 * S, ahead = clamp(1 + side * push / S / 900, .55, 1.45);          // thrown sideways, more of it goes the way he is going
      for (const [across, up, size, wait, life] of PUFFS) puffs.push({ t: -wait - late[side < 0 ? 0 : 1], life: life * lerp(.8, 1, much), x, across: side * across * far * ahead * vary(), up: up * far * vary(), r: size * big * S * vary() });
    }
  }
  function slide(x, S, by, much) {
    slid += Math.abs(by) / S; if (slid < SKID.every) return; slid = 0;
    puffs.push({ t: 0, life: SKID.life, x, across: -6 * Math.sign(by) * S, up: 3 * S, r: SKID.size * lerp(.7, 1, much) * S });
  }
  function tick(dt) { if (!puffs.length) return; for (const p of puffs) p.t += dt; puffs = puffs.filter((p) => p.t < p.life); }
  function paint(ctx, line, color) {          // flat, and never see-through: each one swells up quickly and then shrinks away. Whatever is below the line is hidden when the ground is painted over it
    if (!puffs.length) return; ctx.fillStyle = color;
    for (const p of puffs) { if (p.t < 0) continue; const u = p.t / p.life, go = out(u / .85), r = p.r * lerp(.4, 1, out(u / .35)) * (1 - clamp((u - .4) / .6, 0, 1) ** 2); ctx.beginPath(); ctx.arc(p.x + p.across * go, line - r * .55 - p.up * go, r, 0, TAU); ctx.fill(); }
  }
  return { kick, slide, tick, paint, get any() { return puffs.length > 0; } };
})();
