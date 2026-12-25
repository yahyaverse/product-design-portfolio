// A little dust, kicked up on both sides when you drop Kengo and he lands.
// This file is only the dust. When he lands, and how hard, is in cat.js ("In the air").
window.DUST = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, out = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;

  // ---- The main things to tune ----
  // Everything is in drawing units, like the cat, and for the hardest landing. A softer one makes less of it, smaller, and not as far.
  // Each puff, on each side: how far out it goes, how high, how big it gets, when it starts, and how long it lasts
  const PUFFS = [[50, 3, 13, 0, .62], [36, 17, 9, .02, .54], [76, 1, 8, .035, .5], [24, 2, 11, 0, .44]];
  // Each line, on each side: its slope in degrees, where it starts and ends, when it starts, and how long it lasts
  const LINES = [[7, 30, 84, 0, .42], [27, 30, 72, .03, .38], [50, 28, 56, .06, .34]], THICK = 5.5;
  const SKID = { every: 26, size: 5, life: .38 };          // thrown sideways, he slides, and leaves a small puff behind each time he has gone this far
  let bits = [], slid = 0, was = 0; const dust = { style: 'puffs', kick, slide, tick, paint, get busy() { return bits.length; } };

  // Called when he lands: from and to are the outsides of his paws, much is how hard it was, from 0 to 1, and push how fast he is still going sideways.
  function kick(from, to, S, much, push) {
    slid = 0; const big = lerp(.55, 1, much), far = lerp(.5, 1, much), vary = () => lerp(.88, 1.12, Math.random());
    for (const side of [-1, 1]) {
      const x = side < 0 ? from : to, ahead = clamp(1 + side * push / S / 900, .55, 1.45);          // thrown sideways, more of it goes the way he is going
      if (dust.style !== 'lines') PUFFS.forEach(([across, up, size, late, life], i) => { if (i === 2 && much < .35) return; bits.push({ t: -late, life: life * lerp(.8, 1, much), x: x - side * 6 * S, across: side * across * far * ahead * S * vary(), up: up * far * S * vary(), r: size * big * S * vary() }); });
      if (dust.style !== 'puffs') LINES.forEach(([slope, a, b, late, life], i) => { if (i === 2 && much < .35) return; const turn = slope * Math.PI / 180, l = a + (b - a) * big * ahead * vary(); bits.push({ line: true, t: -late, life, x: x - side * 4 * S, cos: side * Math.cos(turn), sin: Math.sin(turn), a: a * S, b: l * S, wide: THICK * lerp(.75, 1, much) * S }); });
    }
  }
  function slide(x, S, by, much) { slid += Math.abs(by) / S; if (slid < SKID.every) return; slid = 0; bits.push({ t: 0, life: SKID.life, x, across: Math.sign(by) * -6 * S, up: 3 * S, r: SKID.size * lerp(.7, 1, much) * S }); }
  function tick(dt) { if (!bits.length) return; for (const b of bits) b.t += dt; bits = bits.filter((b) => b.t < b.life); }
  function paint(ctx, line, color) {          // flat, and solid to the end: a puff shrinks away, and a line is used up from its inner end. The ground is painted over whatever hangs below it
    if (!bits.length) return; ctx.save(); ctx.fillStyle = ctx.strokeStyle = color; ctx.lineCap = 'round';
    for (const b of bits) {
      if (b.t < 0) continue; const u = b.t / b.life; ctx.beginPath();
      if (b.line) { const head = lerp(b.a, b.b, out(u / .7)), tail = lerp(b.a, b.b, ease((u - .25) / .75)), w = b.wide * (1 - ease((u - .5) / .5)); if (head - tail < .3 || w < .2) continue; ctx.lineWidth = w; ctx.moveTo(b.x + b.cos * tail, line - 3 - b.sin * tail); ctx.lineTo(b.x + b.cos * head, line - 3 - b.sin * head); ctx.stroke(); }
      else { const go = out(u / .85), r = b.r * lerp(.4, 1, out(u / .35)) * (1 - clamp((u - .4) / .6, 0, 1) ** 2); ctx.arc(b.x + b.across * go, line - r * .55 - b.up * go, r, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  return dust;
})();
