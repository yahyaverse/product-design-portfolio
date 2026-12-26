// The painted things: the backboard with its tags and stickers, the number sprayed on it, and the pen lettering.
// The board is painted once, stroke by stroke, onto an ordinary canvas. Change SEED for a different painting.

const Paint = (() => {
  const SEED = 7;

  // ---- Hand lettering. Each letter is one or more strokes in a box 1 wide and 1 high, y downwards.
  // '~' is a smooth stroke through the points, '/' one with corners.
  const LETTERS = {
    A: ['/.02,.97 .5,.02 .96,.98', '/.2,.64 .82,.6'], B: ['/.12,.03 .1,.97', '~.12,.04 .7,.08 .72,.38 .2,.48', '~.2,.48 .85,.55 .82,.9 .1,.96'],
    C: ['~.88,.2 .5,.03 .1,.45 .4,.96 .9,.8'], D: ['/.12,.03 .1,.97', '~.12,.04 .8,.2 .82,.72 .1,.96'], E: ['/.85,.05 .12,.06 .1,.95 .9,.93', '/.12,.5 .7,.47'],
    F: ['/.88,.05 .12,.06 .1,.98', '/.12,.5 .74,.47'], Z: ['/.08,.07 .90,.05 .08,.94 .94,.92'],
    H: ['/.1,.02 .08,.97', '/.9,0 .92,.98', '/.08,.5 .92,.46'], I: ['/.5,.03 .48,.97'], K: ['/.12,.02 .1,.98', '/.85,.04 .14,.55 .9,.97'], L: ['/.15,.02 .12,.95 .85,.92'],
    M: ['/.04,.97 .12,.04 .5,.62 .88,.03 .97,.97'], N: ['/.1,.97 .12,.05 .86,.95 .9,.02'], O: ['~.55,.04 .14,.3 .2,.82 .6,.95 .92,.55 .7,.1 .42,.06'], P: ['/.12,.03 .1,.98', '~.12,.05 .82,.1 .76,.46 .14,.55'],
    R: ['/.12,.03 .1,.98', '~.12,.05 .8,.1 .72,.46 .16,.52', '/.3,.52 .9,.97'], S: ['~.85,.15 .5,.02 .15,.22 .5,.48 .85,.74 .5,.98 .1,.85'], T: ['/.02,.06 .98,.04', '/.5,.05 .47,.98'],
    U: ['~.1,.02 .1,.6 .45,.97 .85,.65 .9,.02'], W: ['/0,.05 .22,.95 .5,.3 .76,.95 1,.02'], X: ['/.06,.04 .9,.97', '/.92,.02 .04,.98'], Y: ['/.06,.04 .5,.5', '/.94,.02 .3,.98'], '!': ['/.5,0 .47,.66', '/.46,.92 .47,.96'], '?': ['~.12,.24 .34,.04 .78,.10 .82,.36 .52,.50 .46,.68', '/.45,.92 .46,.96'],
    0: ['~.62,.10 .30,.12 .12,.42 .18,.80 .48,.93 .80,.74 .86,.36 .62,.10 .44,.08'], 1: ['/.24,.28 .56,.06 .52,.95'],
    2: ['~.16,.28 .42,.08 .76,.20 .70,.48 .38,.72 .14,.92', '~.14,.92 .50,.86 .88,.91'], 3: ['~.18,.14 .50,.06 .80,.22 .66,.42 .40,.47', '~.40,.47 .76,.52 .84,.76 .54,.95 .14,.84'],
    4: ['/.58,.05 .12,.62 .92,.60', '/.68,.34 .64,.96'], 5: ['/.82,.07 .26,.09 .20,.46', '~.20,.46 .54,.38 .84,.60 .68,.88 .40,.95 .12,.84'],
    6: ['~.74,.06 .38,.26 .15,.62 .34,.92 .70,.90 .84,.68 .62,.50 .32,.56 .18,.70'], 7: ['/.12,.10 .88,.08 .42,.95'],
    8: ['~.76,.22 .48,.07 .22,.24 .46,.46 .78,.70 .52,.94 .18,.76 .42,.50 .72,.32 .76,.20'], 9: ['~.80,.28 .52,.07 .20,.24 .28,.50 .60,.50 .80,.28', '/.80,.28 .62,.95'],
  };
  const NARROW = { I: .32, '!': .34, '?': .78, 1: .62, L: .8 };
  function curve(points) {
    const line = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
      for (let j = 0; j < 8; j++) {
        const t = j / 8, t2 = t * t, t3 = t2 * t;
        line.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
      }
    }
    return [...line, points[points.length - 1]];
  }
  for (const l in LETTERS) LETTERS[l] = LETTERS[l].map((s) => {
    const points = s.slice(1).split(' ').map((p) => p.split(',').map(Number));
    return s[0] === '~' ? curve(points) : points;
  });
  // The strokes of a word, starting at 0,0, with letters `high` high.
  function word(text, high, wide = high * .62, gap = high * .2) {
    const strokes = [];
    let x = 0;
    for (const l of text) {
      const w = wide * (NARROW[l] || 1);
      for (const s of LETTERS[l] || []) strokes.push(s.map(([u, v]) => [x + u * w, v * high]));
      x += (l === ' ' ? wide * .5 : w) + gap;
    }
    strokes.wide = x - gap;
    return strokes;
  }

  // ---- Brushes.
  let seed = SEED;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const between = (a, b) => a + (b - a) * random(), pick = (list) => list[Math.floor(random() * list.length)];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const blend = (a, b, t) => rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * Math.min(1, Math.max(0, t))));
  const css = (c, a = 1) => `rgba(${(typeof c === 'string' ? rgb(c) : c).join(',')},${a})`;

  // One flat stroke, ragged where the bristles lift.
  function dab(p, x, y, long, wide, angle, colour, alpha = 1, ragged = .18) {
    p.save(); p.translate(x, y); p.rotate(angle); p.fillStyle = css(colour, alpha); p.beginPath();
    const n = Math.max(3, Math.round(wide / 7));
    for (let i = 0; i <= n; i++) p.lineTo(-long / 2 + random() * long * ragged, -wide / 2 + (wide * i) / n);
    for (let i = n; i >= 0; i--) p.lineTo(long / 2 - random() * long * ragged, -wide / 2 + (wide * i) / n);
    p.fill(); p.restore();
  }
  // Lines side by side, as if with a comb.
  function rake(p, x, y, long, angle, n, gap, thick, colour, alpha = 1, bend = 0) {
    p.save(); p.translate(x, y); p.rotate(angle); p.fillStyle = css(colour, alpha);
    for (let i = 0; i < n; i++) {
      const a = -long / 2 + random() * long * .16, b = long / 2 - random() * long * .3, v = (i - n / 2) * gap;
      p.beginPath(); p.moveTo(a, v); p.quadraticCurveTo((a + b) / 2, v - bend - thick / 2, b, v); p.quadraticCurveTo((a + b) / 2, v - bend + thick / 2, a, v + thick * .6); p.fill();
    }
    p.restore();
  }
  // Rows of dots that shrink towards one end.
  function spots(p, x, y, across, down, gap, angle, colour, alpha = 1, size = .36) {
    p.save(); p.translate(x, y); p.rotate(angle); p.fillStyle = css(colour, alpha);
    for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) {
      const r = gap * size * (1 - (i / across) * .75) * between(.8, 1.1);
      p.beginPath(); p.arc((i + (j % 2) * .5) * gap, j * gap * .87, r, 0, 7); p.fill();
    }
    p.restore();
  }
  // A flat marker held at one angle, so a letter is thick one way and thin the other. Where it stops, it can run.
  function marker(p, strokes, x, y, angle, nib, held, colour, runs = 0) {
    p.save(); p.translate(x, y); p.rotate(angle); p.fillStyle = p.strokeStyle = css(colour); p.lineCap = 'round';
    const a = Math.cos(held) * nib / 2, b = Math.sin(held) * nib / 2, bottom = Math.max(...strokes.flat().map((q) => q[1]));
    for (const s of strokes) {
      for (let i = 1; i < s.length; i++) {
        const [u, v] = s[i - 1], [m, n] = s[i];
        p.lineWidth = nib * .20; p.beginPath(); p.moveTo(u - a, v - b); p.lineTo(m - a, n - b); p.lineTo(m + a, n + b); p.lineTo(u + a, v + b); p.closePath(); p.fill(); p.stroke();
      }
      if (random() < runs && s[s.length - 1][1] > bottom * .6) {
        const [u, v] = s[s.length - 1], low = nib * between(1.2, 3.2);
        p.lineWidth = nib * .15; p.beginPath(); p.moveTo(u, v); p.lineTo(u - angle * low, v + low); p.stroke();
        p.beginPath(); p.arc(u - angle * low, v + low, nib * .12, 0, 7); p.fill();
      }
    }
    p.restore();
  }
  // Letters that lean and jump about, like a tag.
  function tag(text, high, wide, lean = .22, jump = .14, gap = high * .08) {
    const strokes = [];
    let x = 0;
    for (const l of text) {
      const w = wide * (NARROW[l] || 1) * between(.9, 1.15), top = high * jump * (random() - .5), tall = high * between(.92, 1.14);
      for (const s of LETTERS[l] || []) strokes.push(s.map(([u, v]) => [x + u * w + (1 - v) * high * lean, top + v * tall]));
      x += (l === ' ' ? wide * .5 : w) + gap;
    }
    strokes.wide = x;
    return strokes;
  }
  function line(p, strokes, x, y, angle, thick, colour, alpha = 1) {
    p.save(); p.translate(x, y); p.rotate(angle); p.strokeStyle = css(colour, alpha); p.lineWidth = thick; p.lineCap = p.lineJoin = 'round';
    for (const s of strokes) { p.beginPath(); s.forEach(([u, v]) => p.lineTo(u, v)); p.stroke(); }
    p.restore();
  }
  // Spray paint: a soft middle, and specks around it. Here and there it runs.
  function spray(p, strokes, x, y, angle, thick, colour, runs = 0, part = 1) {
    p.save(); p.translate(x, y); p.rotate(angle); p.fillStyle = p.strokeStyle = css(colour); p.lineCap = p.lineJoin = 'round';
    const all = strokes.reduce((n, s) => n + s.length, 0) * part, drops = [];
    let done = 0;
    for (const s of strokes) {
      const now = s.slice(0, Math.max(0, Math.ceil(all - done)));
      done += s.length;
      if (!now.length) break;
      p.globalAlpha = .28; p.lineWidth = thick * 1.16; p.beginPath(); now.forEach(([u, v]) => p.lineTo(u, v)); p.stroke();
      p.globalAlpha = 1; p.lineWidth = thick * .84; p.beginPath(); now.forEach(([u, v]) => p.lineTo(u, v)); p.stroke();
      for (let i = 1; i < now.length; i++) {
        const [a, b] = [now[i - 1], now[i]], far = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let k = 0; k < far * 1.1; k++) {
          const t = random(), turn = random() * 6.283, out = thick * (.40 + .36 * random() ** 2.2), r = between(.5, thick * .035);
          p.globalAlpha = between(.4, 1);
          p.beginPath(); p.arc(a[0] + (b[0] - a[0]) * t + Math.cos(turn) * out, a[1] + (b[1] - a[1]) * t + Math.sin(turn) * out, r, 0, 7); p.fill();
        }
        if (random() < runs / 20) drops.push(b);
      }
    }
    p.globalAlpha = 1;
    p.rotate(-angle);
    for (const [u, v] of drops) {
      const c = Math.cos(angle), s = Math.sin(angle), dx = u * c - v * s, dy = u * s + v * c, long = thick * between(.9, 2.4), w = thick * between(.08, .14);
      p.lineWidth = w; p.beginPath(); p.moveTo(dx, dy); p.lineTo(dx, dy + long); p.stroke();
      p.beginPath(); p.arc(dx, dy + long, w * .85, 0, 7); p.fill();
    }
    p.restore();
  }
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---- The board. Sizes are in metres; there is room around it for the strokes that miss.
  const PX = 860, ROOM = .13;
  function board(halfWide, halfHigh, square, plateY) {
    seed = SEED;
    const W = Math.round((halfWide + ROOM) * 2 * PX), H = Math.round((halfHigh + ROOM) * 2 * PX), c = canvasOf(W, H), p = c.getContext('2d');
    const w = halfWide * PX, h = halfHigh * PX;
    p.translate(W / 2, H / 2);

    // Its thickness, seen from below, and the shape everything else is painted inside.
    const shape = new Path2D(), corner = 26;
    [[-w + corner, -h + 3], [w - corner - 8, -h - 3], [w - 2, -h + corner], [w + 3, h - corner], [w - corner, h - 2], [-w + corner + 6, h + 3], [-w - 2, h - corner - 4], [-w + 2, -h + corner]].forEach(([x, y]) => shape.lineTo(x, y));
    shape.closePath();
    p.save(); p.translate(9, 15); p.fillStyle = css('#1c1440'); p.fill(shape); p.restore();
    p.save(); p.clip(shape);
    p.fillStyle = css('#2b3ee0'); p.fillRect(-w - 20, -h - 20, 2 * w + 40, 2 * h + 40);

    // Blue all over, in patches: big first, then smaller. Light comes from the top left.
    const blues = ['#86b4ff', '#4f7dff', '#2f50f5', '#2a35d8', '#2823a6', '#26136e'];
    for (const [n, long, wide, alpha] of [[150, 330, 150, .9], [230, 190, 80, .8], [120, 90, 46, .75]]) for (let i = 0; i < n; i++) {
      const x = between(-w, w), y = between(-h, h);
      const dark = Math.min(.999, Math.max(0, .44 + .30 * (x / w) + .27 * (y / h) + between(-.21, .21))) * (blues.length - 1), k = Math.floor(dark);
      dab(p, x, y, long * between(.6, 1.3), wide * between(.6, 1.3), pick([0, 0, Math.PI / 2, -.5, -.62]) + between(-.07, .07), blend(blues[k], blues[k + 1], dark - k), alpha);
    }
    // Purple and cyan where the light bounces.
    for (let i = 0; i < 16; i++) dab(p, between(.15 * w, w), between(.1 * h, h), between(60, 190), between(26, 70), between(-.7, -.4), pick(['#5a2bc4', '#7a4be0', '#4a1fa0']), .6);
    for (let i = 0; i < 12; i++) dab(p, between(-w, -.1 * w), between(-h, 0), between(60, 200), between(18, 52), between(-.7, -.4), pick(['#58c8ff', '#7fb4ff', '#8fd8ff']), .55);
    // Dots, only at the turns of the light.
    spots(p, w * .30, h * .30, 24, 19, 17, .02, '#160f52', .55); spots(p, -w * .98, -h * .90, 22, 15, 16, .03, '#a9dcff', .7);
    spots(p, w * .98, -h * .15, 13, 17, 15, Math.PI, '#a58cff', .6); spots(p, -w * .5, h * .95, 26, 7, 15, -.03, '#1d1670', .5);
    rake(p, -w * .52, h * .56, 250, -.55, 7, 13, 6, '#7fb0ff', .55, 8); rake(p, w * .62, -h * .55, 230, -.55, 6, 14, 6, '#8d78ff', .6, 6);

    // A buffed-out patch, where somebody painted over the last tag.
    dab(p, 452, 262, 330, 128, -.03, '#3f59ec', .95, .10);

    // Tags, in the order they went on.
    marker(p, tag('YO', 80, 42, .2, .2, 10), -416, -56, -.12, 17, -.6, '#57e3ff', .5);
    // Sprayed once across the corner.
    spray(p, [[[0, 0], [96, -80], [214, -170]]], 420, 452, 0, 56, '#a99cf5', .8);

    // Worn cream border, chipped so the blue shows through.
    p.lineJoin = 'miter'; p.strokeStyle = css('#f6ecd8'); p.lineWidth = 34; p.strokeRect(-w + 42, -h + 42, 2 * w - 84, 2 * h - 84);
    for (let i = 0; i < 150; i++) {
      const flat = random() < .6, side = random() < .5 ? -1 : 1, x = flat ? between(-w, w) : side * (w - 42 + between(-20, 20)), y = flat ? side * (h - 42 + between(-20, 20)) : between(-h, h);
      dab(p, x, y, between(12, 74), between(3, 14), flat ? between(-.08, .08) : Math.PI / 2 + between(-.08, .08), pick(['#2f49ea', '#2a35d6', '#e4d3b8', '#d8b9a0', '#fffaf0', '#2b2aa8']), .92, .4);
    }
    // The painted square, in the orange of the rim, a second coat not quite on the first.
    const [sx, sy, sw, sh] = square.map((v) => v * PX);
    p.strokeStyle = css('#8d1f3c'); p.lineWidth = 34; p.strokeRect(sx - sw + 6, -sy - sh + 8, 2 * sw, 2 * sh);
    p.strokeStyle = css('#ff5a26'); p.lineWidth = 31; p.strokeRect(sx - sw, -sy - sh, 2 * sw, 2 * sh);
    for (let i = 0; i < 64; i++) {
      const flat = random() < .6, side = random() < .5 ? -1 : 1, x = flat ? sx + between(-sw, sw) : sx + side * sw + between(-13, 13), y = flat ? -sy + side * sh + between(-13, 13) : -sy + between(-sh, sh);
      dab(p, x, y, between(16, 90), between(4, 13), flat ? between(-.05, .05) : Math.PI / 2 + between(-.05, .05), pick(['#ff8a35', '#ffb14a', '#e53c24', '#c42a30', '#ff6d2d']), .9, .3);
    }
    // Rust in two corners.
    for (const [x, y, n] of [[w * .97, h * .96, 40], [-w * .98, -h * .97, 20]]) for (let i = 0; i < n; i++)
      dab(p, x + (random() - .5) * 190 * random(), y + (random() - .5) * 150 * random(), between(10, 60), between(6, 26), between(-3, 3), pick(['#6b2a22', '#8f3d22', '#b5562a', '#4a1c26', '#c9743a']), .9, .35);

    // The orange plate that holds the rim.
    const py = -plateY * PX;
    p.fillStyle = css('#5a1434'); p.fillRect(-88, py - 44, 190, 104); p.fillStyle = css('#ee4a22'); p.fillRect(-94, py - 50, 184, 96);
    for (let i = 0; i < 26; i++) dab(p, between(-80, 76), py + between(-40, 36), between(26, 84), between(8, 24), between(-.6, -.4), pick(['#ff7a2e', '#ff9b3d', '#d93322', '#b0252f', '#ffbd55']), .85);
    p.fillStyle = css('#2a1236'); for (const x of [-74, 70]) for (const y of [-34, 30]) { p.beginPath(); p.arc(x, py + y, 8, 0, 7); p.fill(); }
    // Light along the top edge.
    dab(p, -w * .30, -h + 7, w * 1.1, 13, 0, '#dff1ff', .95, .04); dab(p, w * .52, -h + 8, w * .5, 9, .004, '#9fc4ff', .9, .1); dab(p, -w + 7, -h * .25, h * 1.1, 11, Math.PI / 2, '#a9d4ff', .9, .06);
    p.restore();

    // Strokes that miss: raked light over the top, dots falling off the right, a green one and loose pen lines.
    rake(p, -w * .74, -h - 4, 210, -.03, 6, 11, 5, '#5f8dff', 1, 5); rake(p, w * .80, h + 3, 180, -.02, 5, 11, 5, '#3a2bb8', 1, -5);
    spots(p, w - 26, h * .40, 7, 13, 15, 0, '#4a35c8', 1); spots(p, -w + 20, h * .82, 5, 6, 15, Math.PI, '#4672ff', 1);
    dab(p, w + 44, -h * .52, h * .62, 17, Math.PI / 2 + .035, '#5ccc73', 1, .05); dab(p, w * .86, -h - 40, w * .24, 15, .05, '#5ccc73', 1, .08);
    const loose = (points, thick, colour) => line(p, [curve(points)], 0, 0, 0, thick, colour);
    loose([[-w - 16, -h * .9], [-w - 26, -h * .2], [-w - 13, h * .5], [-w - 22, h + 12]], 4.5, '#17194a');
    loose([[-w - 4, -h * .3], [-w - 36, h * .1], [-w - 9, h * .62]], 3.5, '#17194a');
    loose([[-w * .96, h + 30], [-w * .3, h + 23], [w * .4, h + 36], [w * 1.02, h + 22]], 4.5, '#17194a');
    loose([[-w * .5, h + 44], [w * .1, h + 38], [w * .55, h + 47]], 3, '#17194a');
    loose([[-w * .98, -h - 15], [-w * .2, -h - 24], [w * .5, -h - 13], [w + 20, -h - 20]], 4.5, '#17194a');
    loose([[w + 15, -h * 1.02], [w + 22, -h * .3], [w + 13, h * .4], [w + 27, h * 1.03]], 4.5, '#17194a');
    loose([[-w - 40, -h - 6], [-w + 60, -h - 32], [-w + 190, -h - 30]], 3.5, '#ff8a3c');
    return { canvas: c, half: [W / 2 / PX, H / 2 / PX] };
  }

  // ---- The side of the board, which is only seen from an angle.
  function edge() {
    const c = document.createElement('canvas'); c.width = 48; c.height = 1024; const q = c.getContext('2d');
    q.fillStyle = '#1c1f57'; q.fillRect(0, 0, 48, 1024);
    for (let i = 0; i < 46; i++) { q.fillStyle = ['#2b3596', '#141640', '#3d4fd0', '#5a2f9a', '#ff3f9f'][i % 23 === 0 ? 4 : i % 4]; q.globalAlpha = .7; q.save(); q.translate(Math.random() * 48, Math.random() * 1024); q.rotate((Math.random() - .5) * .16); q.fillRect(-6 - Math.random() * 9, -20 - Math.random() * 60, 12 + Math.random() * 16, 40 + Math.random() * 120); q.restore(); }
    return c;
  }

  // ---- The stickers. The pictures are in the stickers folder, and their full-size originals in design/stickers.
  // x and y are where the middle goes, in points from the middle of the board (which is 1376 x 929), and `wide` is how wide
  // it is. `turn` leans it. Later ones lie on top of earlier ones.
  // sprayed: it is paint on the board, not paper. worn: it came flat and clean, so it is painted over and scuffed here.
  const STICKERS = [
    { file: 'free-palestine', x: -402, y: -212, wide: 446, turn: -.10, sprayed: true },
    { file: 'cat', x: 420, y: -222, wide: 262, turn: .08, sprayed: true },
    { file: 'triangle', x: 392, y: 104, wide: 220, turn: .28 },
    { file: 'smiley', x: -470, y: 200, wide: 284, turn: -.20 },
    { file: 'tokyo', x: 474, y: 300, wide: 340, turn: -.12, worn: { light: '#10305c', dark: '#c3b4ea', dots: '#5a46b8', paper: '#fff4e2' } },
    { file: 'konnichiwa', x: -10, y: -262, wide: 366, turn: -.13, worn: { light: '#5c2c00', dark: '#c98a9c', dots: '#8a1238' } },
    // His name tag, on the cat. A real one would be about 67 wide next to a real board; this is as small as it can be and still be read on a phone.
    { file: 'kengo', x: 536, y: -100, wide: 190, turn: .13 },
  ];
  // Fetched rather than put in an <img>, because a picture from an <img> may not be copied to the 3D scene everywhere.
  // One that doesn't arrive is asked for again, and after that left out.
  async function fetched(file, read) {
    for (const wait of [0, 200, 600, 1500]) {
      try {
        if (wait) await new Promise((done) => setTimeout(done, wait));
        const r = await fetch(file);
        if (!r.ok) throw new Error(r.status);
        return await read(r);
      } catch { /* once more */ }
    }
    return null;
  }
  const picture = (file) => fetched(`${file}.webp`, async (r) => createImageBitmap(await r.blob()));
  const shapes = (file) => fetched(file, (r) => r.json());
  const pictures = () => Promise.all(STICKERS.map((s) => picture('stickers/' + s.file)));

  // The same shape in one colour, for shadows.
  function shadowOf(c, colour) {
    const s = canvasOf(c.width, c.height), q = s.getContext('2d');
    q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = css(colour); q.fillRect(0, 0, s.width, s.height);
    return s;
  }
  // Brush patches, dots and torn edges, for a sticker that came flat and clean.
  function wear(c, { light, dark, dots, paper }) {
    const w = c.width, h = c.height, q = c.getContext('2d'), clean = canvasOf(w, h);
    clean.getContext('2d').drawImage(c, 0, 0);
    q.globalCompositeOperation = 'multiply';
    if (paper) { q.fillStyle = css(paper); q.fillRect(0, 0, w, h); }
    for (let i = 0; i < 16; i++) { const x = random(); dab(q, x * w, (random() * .7 + x * .3) * h, between(.10, .26) * w, between(.10, .26) * h, between(-.35, -.15), dark, between(.25, .5) * (.35 + x * .65)); }
    spots(q, w * 1.0, h * 1.02, 14, 4, 10, Math.PI, dots, .7, .38);
    q.globalCompositeOperation = 'screen';
    for (let i = 0; i < 14; i++) { const x = random(); dab(q, x * w * .85, random() * h * .9, between(.10, .24) * w, between(.08, .20) * h, between(-.35, -.15), light, between(.5, 1) * (1 - x * .7)); }
    // All of that only where there is a sticker, and then some of it scraped off.
    q.globalCompositeOperation = 'destination-in'; q.drawImage(clean, 0, 0);
    q.globalCompositeOperation = 'source-atop';
    const rim = (n, draw) => { for (let i = 0; i < n; i++) { const flat = random() < .72, a = random(), b = random() < .5 ? 0 : 1; draw(flat ? a * w : b * w, flat ? b * h : a * h, flat); } };
    rim(26, (x, y, flat) => dab(q, x, y, between(8, 34), between(5, 13), flat ? between(-.1, .1) : Math.PI / 2, pick(['#c99a6a', '#8f5a3a', '#e6cfa8']), between(.4, .85), .4));
    q.globalCompositeOperation = 'destination-out';
    rim(30, (x, y, flat) => dab(q, x, y, between(5, 26), between(3, 10), flat ? between(-.2, .2) : Math.PI / 2, '#000000', 1, .5));
    for (let i = 0; i < 5; i++) dab(q, random() * w, random() * h, between(10, 40), between(1, 2.5), -.5, '#000000', .8, .5);
    q.globalCompositeOperation = 'source-over';
  }
  function stick(c, found) {
    const p = c.getContext('2d');
    seed = SEED + 7;
    STICKERS.forEach(({ x, y, wide, turn, sprayed, worn }, i) => {
      const picture = found[i];
      if (!picture) return;
      const high = wide * picture.height / picture.width, one = canvasOf(Math.round(wide), Math.round(high)), q = one.getContext('2d');
      q.imageSmoothingQuality = 'high'; q.drawImage(picture, 0, 0, one.width, one.height);
      if (worn) wear(one, worn);
      p.save(); p.setTransform(1, 0, 0, 1, c.width / 2 + x, c.height / 2 + y); p.rotate(turn); p.globalAlpha = sprayed ? .8 : .6;
      p.drawImage(shadowOf(one, sprayed ? '#26105e' : '#120c3a'), -wide / 2 + (sprayed ? 4 : 5), -high / 2 + (sprayed ? 5 : 7));
      p.globalAlpha = 1; p.drawImage(one, -wide / 2, -high / 2); p.restore();
    });
    return c;
  }

  // ---- The name on the ball: heavy leaning capitals, painted with a flat brush. Only its shape is used; the ball gives
  // it its colour. It is drawn four times as wide as it is high.
  function name(text) {
    seed = SEED + 3;
    const W = 1400, H = 350, c = canvasOf(W, H), p = c.getContext('2d'), high = 218, wide = 90, gap = 36, lean = .16;
    const strokes = [];
    let x = 0;
    for (const l of text) {
      const w = wide * ({ I: .16, M: 1.28, L: .88, F: .92, E: .92 }[l] || 1), top = between(-7, 7), tall = high + between(-6, 10);
      for (const s of LETTERS[l] || []) strokes.push(s.map(([u, v]) => [x + u * w + (1 - v) * high * lean, top + v * tall]));
      x += w + gap;
    }
    const all = x - gap + high * lean, fit = (W - 90) / all;
    p.translate(W / 2 - (all * fit) / 2, (H - high * fit) / 2); p.scale(fit, fit);
    line(p, strokes, 0, 0, 0, 31, '#ffffff');
    marker(p, strokes, 0, 0, 0, 41, -.62, '#ffffff');
    // Where the brush ran dry.
    p.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 46; i++) { const s = pick(strokes), [u, v] = s[s.length - 1]; dab(p, u + between(-14, 14), v + between(-22, 16), between(12, 34), between(1.5, 3.5), pick([-.62, -.62, 1.4]) + between(-.1, .1), '#ffffff', 1, .5); }
    return c;
  }

  // ---- The number of shots in a row, sprayed inside the square, up to `part` of the way through (0 to 1).
  const tally = canvasOf(560, 420);
  function number(n, part) {
    const p = tally.getContext('2d');
    p.clearRect(0, 0, 560, 420);
    seed = 1000 + n * 77; // the same number always sprays the same way, so it doesn't flicker while it is drawn
    if (n > 0 && part > 0) {
      const text = String(n), high = 256, wide = Math.min(178, 440 / text.length - 24), thick = text.length > 2 ? 34 : 52;
      const strokes = [...text].flatMap((d, i) => LETTERS[d].map((s) => s.flatMap((a, j) => {
        const b = s[j + 1] || a; // short steps, so it draws evenly
        return [0, .25, .5, .75].map((t) => [i * (wide + 24) + (a[0] + (b[0] - a[0]) * t) * wide, (a[1] + (b[1] - a[1]) * t) * high]);
      })));
      const all = text.length * (wide + 24) - 24;
      spray(p, strokes, 280 - all / 2, 66, -.04, thick, '#ffffff', .45, part);
    }
    return tally;
  }
  return { board, edge, picture, pictures, shapes, stick, number, name, word, curve };
})();
