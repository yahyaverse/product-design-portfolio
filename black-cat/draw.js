// Turns the cat's baked motion (cat-clips.js) into pictures. Used by figures.js and by the script that makes the stills.
// Drawing units: the ground is y = 200, the middle of the sitting cat is x = 126, and it faces left.
globalThis.CatDraw = (() => {
  const DATA = globalThis.CAT_CLIPS, SCALE = DATA.scale, INK = '#0b0b0b';

  // ---- Unpack the outlines (the same format cat.js reads) ----
  const unpack = (side, size) => side && { keys: side.keys, shapes: side.keys.map((_, k) => {
    const p = new Float32Array(size * 2);
    let x = side.first[2 * k], y = side.first[2 * k + 1], n = k * (size - 1) * 2;
    p[0] = x * DATA.grid; p[1] = y * DATA.grid;
    for (let i = 1; i < size; i++) {
      x += side.shape.charCodeAt(n++) - 80; y += side.shape.charCodeAt(n++) - 80;
      p[2 * i] = x * DATA.grid; p[2 * i + 1] = y * DATA.grid;
    }
    return p;
  }) };
  const clips = {};
  for (const [name, c] of Object.entries(DATA.clips)) clips[name] = { ...c, near: unpack(c.near, DATA.near), far: unpack(c.far, DATA.far), length: c.frames / 60 };

  // ---- Read any frame, even between two kept ones ----
  const mix = (a, b, u) => a.map((v, n) => v + (b[n] - v) * u);
  const shapeAt = (side, f) => {
    let i = 0;
    while (i < side.keys.length - 2 && side.keys[i + 1] <= f) i++;
    return mix(side.shapes[i], side.shapes[i + 1], Math.min(1, (f - side.keys[i]) / (side.keys[i + 1] - side.keys[i])));
  };
  const read = (rows, f) => {
    let i = 0;
    while (i < rows.length - 2 && rows[i + 1][0] <= f) i++;
    const a = rows[i], b = rows[i + 1] || a, u = b === a ? 0 : Math.max(0, Math.min(1, (f - a[0]) / (b[0] - a[0])));
    return a.slice(1).map((v, k) => v + (b[k + 1] - v) * u);
  };
  // A smooth closed curve through every point.
  function curve(p) {
    const n = p.length, lean = new Float32Array(n), long = new Float32Array(n / 2), s = (v) => v.toFixed(1);
    for (let i = 0; i < n; i += 2) {
      const a = (i + n - 2) % n, b = (i + 2) % n, x = p[b] - p[a], y = p[b + 1] - p[a + 1], h = Math.hypot(x, y) || 1;
      lean[i] = x / h / 3; lean[i + 1] = y / h / 3; long[i / 2] = Math.hypot(p[b] - p[i], p[b + 1] - p[i + 1]);
    }
    let d = `M${s(p[0])} ${s(p[1])}`;
    for (let i = 0; i < n; i += 2) {
      const b = (i + 2) % n, h = long[i / 2];
      d += `C${s(p[i] + lean[i] * h)} ${s(p[i + 1] + lean[i + 1] * h)} ${s(p[b] - lean[b] * h)} ${s(p[b + 1] - lean[b + 1] * h)} ${s(p[b])} ${s(p[b + 1])}`;
    }
    return d + 'Z';
  }

  // ---- The eyes: two plain white shapes. A face is [width, up, down, slant, roundness, how much bigger the near eye is, how far both are raised] ----
  const FACES = {
    awake: [6, 9.4, 9.4, 6, 1, 0, 0], sleepy: [7.6, 2.5, 9.4, -13, 1, 0, -.5], drowsy: [8, -1.6, 6.7, -13, .9, 0, -1.5], asleep: [9, -3.4, 8, -4, .65, 0, -2], content: [9, 8.3, -3.4, 0, .65, 0, 0],
    curious: [7.4, 12.6, 11.6, 5, 1, .16, 3], startled: [10, 10.6, 10.6, 0, 1, 0, 1], focused: [9.2, 3.6, 6.3, 26, .35, 0, 0], calm: [8.7, 5.6, 5.8, 14, .3, 0, 0], unamused: [8.3, -.4, 7.4, 20, .8, 0, 0],
  };
  function eyes([hx, hy, size, tilt, turn, lift, w, up, down, slant, round, near, raise, blink]) {
    if (up + down < .05) return '';
    const n = (v) => v.toFixed(2), top = (up + (.4 - up) * blink) * 1.333, low = (down + (1.2 - down) * blink) * 1.333, c = w * (round < 1 ? 1 - .55 * (1 - round) : 1);
    const lids = `M${n(-w)} 0C${n(-c)} ${n(-top)} ${n(c)} ${n(-top)} ${n(w)} 0C${n(c)} ${n(low)} ${n(-c)} ${n(low)} ${n(-w)} 0Z`;
    const one = (side) => {
      const big = 1 + side * near, thin = (1 - .24 * Math.max(0, -side * turn)) * side * big;
      return `<path d="${lids}" transform="translate(${n(side * 12.6 - 6.5 * turn)} ${n(3 - lift - raise)}) scale(${n(thin)} ${n(big)}) rotate(${n(-slant)})"/>`;
    };
    return `<g fill="#fff" transform="translate(${n(hx)} ${n(hy)}) rotate(${n(tilt)}) scale(${n(size)})">${one(-1)}${one(1)}</g>`;
  }

  // One moment of a clip, as SVG. Pass a face to swap the expression.
  function cat(name, f, face) {
    const c = clips[name], eye = read(c.eyes, f);
    if (face) eye.splice(6, 8, ...face, 0);
    return `<path fill="${INK}" d="${c.far ? curve(shapeAt(c.far, f)) : ''}${curve(shapeAt(c.near, f))}"/>${eyes(eye)}`;
  }

  // ---- Jumping: push off, follow gravity, take up the landing. The same sums as cat.js. ----
  function flight(name, rise, gravity) {
    const c = clips[name], high = (p) => (200 - p[1]) * SCALE, [coil, off, touch, caught] = c.poise, [a, b, d, e] = c.marks;
    const h0 = high(off), h1 = high(touch) + rise, peak = Math.max(h0, h1) + DATA.clear;
    const speed = Math.sqrt(2 * gravity * (peak - h0)), hit = Math.sqrt(2 * gravity * (peak - h1)), air = (speed + hit) / gravity;
    const push = Math.min(.3, 2 * (h0 - high(coil)) / speed), land = Math.min(.16, Math.max(.07, 2 * (high(touch) - high(caught)) / hit));
    const real = [a, a + push, a + push + air, a + push + air + land];
    return { gravity, h0, speed, air, off, touch, real, rise, length: real[3] + c.length - e,
      clip: (t) => { const i = t < real[0] ? -1 : t < real[1] ? 0 : t < real[2] ? 1 : t < real[3] ? 2 : 3; return i < 0 ? t : i > 2 ? e + t - real[3] : c.marks[i] + (t - real[i]) / (real[i + 1] - real[i]) * (c.marks[i + 1] - c.marks[i]); } };
  }
  return { DATA, SCALE, INK, FACES, clips, mix, read, cat, flight };
})();
