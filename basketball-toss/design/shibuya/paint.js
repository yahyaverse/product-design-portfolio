// Paints Shibuya Crossing at night on the real shapes of its buildings. This is not part of the game. Open index.html
// next to this file to see and save the pictures; the game loads the saved ones, from the scene folder.
//
// city.json holds the walls that can be seen from where the thrower stands, cut out of the city model PLATEAU (2025).
// Every wall is painted in metres: u to the right along the wall, v up from the street. The numbers in WALLS were read
// from the model's own aerial pictures and from a street photo, so the permanent signs hang where they really hang.
// Screens and advertising boards change all the time in real life; those show our own pictures.

const City = (() => {
  const JP = '"Hiragino Kaku Gothic StdN", "Hiragino Sans", sans-serif', FAT = '"Arial Black", sans-serif', HELV = '"Helvetica Neue", Helvetica, sans-serif', BRUSH = '"Hiragino Kaku Gothic StdN", sans-serif';
  const PINK = '#ff3f9f', CYAN = '#36dcff', YELLOW = '#ffd23f', RED = '#ee2436', GREEN = '#3fe08a', VIOLET = '#8c5cff', WARM = '#ffc873', CREAM = '#fff3dc', WHITE = '#ffffff', INK = '#15103a';
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const between = (a, b) => a + (b - a) * random(), pick = (l) => l[Math.floor(random() * l.length)];
  const rgb = (c) => (typeof c === 'string' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c);
  const css = (c, a = 1) => `rgba(${rgb(c).map(Math.round).join(',')},${a})`;
  const blend = (a, b, t) => rgb(a).map((v, i) => v + (rgb(b)[i] - v) * Math.min(1, Math.max(0, t)));
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  // ---- Brushes, in pixels, the same as on the board.
  function dab(p, x, y, long, wide, angle, colour, alpha = 1, ragged = .12) {
    p.save(); p.translate(x, y); p.rotate(angle); p.fillStyle = css(colour, alpha); p.beginPath();
    const n = Math.max(3, Math.round(wide / 5));
    for (let i = 0; i <= n; i++) p.lineTo(-long / 2 + random() * long * ragged, -wide / 2 + (wide * i) / n);
    for (let i = n; i >= 0; i--) p.lineTo(long / 2 - random() * long * ragged, -wide / 2 + (wide * i) / n);
    p.fill(); p.restore();
  }
  function spots(p, x, y, across, down, gap, angle, colour, alpha = 1, size = .36) {
    p.save(); p.translate(x, y); p.rotate(angle); p.fillStyle = css(colour, alpha);
    for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) { const r = gap * size * (1 - (i / across) * .8) * between(.85, 1.1); p.beginPath(); p.arc((i + (j % 2) * .5) * gap, j * gap * .87, r, 0, 7); p.fill(); }
    p.restore();
  }
  function stroke(p, points, thick, colour, alpha = 1) { p.strokeStyle = css(colour, alpha); p.lineWidth = thick; p.lineCap = p.lineJoin = 'round'; p.beginPath(); points.forEach(([x, y]) => p.lineTo(x, y)); p.stroke(); }
  function cat(q, x, y, k, mood, colour = WHITE) { // Kengo. 0 looking, 1 blinking, 2 pleased, 3 sorry
    q.save(); q.translate(x, y); q.scale(k, k); q.translate(-620, -600); q.strokeStyle = q.fillStyle = css(colour); q.lineWidth = 58; q.lineCap = q.lineJoin = 'round';
    q.beginPath(); q.moveTo(262, 262); q.quadraticCurveTo(312, 168, 372, 250); q.quadraticCurveTo(425, 395, 490, 405); q.lineTo(750, 405); q.quadraticCurveTo(815, 395, 868, 250); q.quadraticCurveTo(928, 168, 978, 262); q.lineTo(1052, 830); q.quadraticCurveTo(1050, 1070, 880, 1075); q.lineTo(350, 1075); q.quadraticCurveTo(186, 1070, 186, 830); q.closePath(); q.stroke();
    q.lineWidth = 40; q.beginPath(); q.ellipse(620, 140, 225, 58, -.06, 0, 7); q.stroke(); q.lineWidth = 46;
    if (mood === 0) { q.beginPath(); q.ellipse(427, 690, 54, 118, 0, 0, 7); q.fill(); q.beginPath(); q.ellipse(725, 690, 96, 168, 0, 0, 7); q.fill(); }
    if (mood === 1) { q.beginPath(); q.moveTo(376, 720); q.lineTo(480, 720); q.moveTo(630, 720); q.lineTo(818, 720); q.stroke(); }
    if (mood === 2) { q.beginPath(); q.arc(427, 740, 70, Math.PI * 1.08, Math.PI * 1.92); q.stroke(); q.beginPath(); q.arc(725, 750, 98, Math.PI * 1.08, Math.PI * 1.92); q.stroke(); }
    if (mood === 3) { q.beginPath(); q.moveTo(372, 630); q.lineTo(478, 700); q.lineTo(372, 770); q.moveTo(824, 610); q.lineTo(660, 700); q.lineTo(824, 790); q.stroke(); }
    q.restore();
  }

  // ---- One wall, or one sign on its own. Everything below is in metres until it reaches the brush.
  let q, S, top, glow, g, hung = [];
  const X = (u) => u * S, Y = (v) => (top - v) * S, G = 6;
  function surface(wide, low, high, ppm, paint, see, lit = Math.min(1, (high - low) / 16)) {
    const c = canvasOf(wide * ppm, (high - low) * ppm); q = c.getContext('2d'); S = ppm; top = high; hung = []; glow = canvasOf(c.width / G, c.height / G); g = glow.getContext('2d');
    paint(wide, low, high);
    if (!see && wide > 5) { const l = Math.max(1.5, .10 * S); for (const x of [0, c.width - l]) for (let y = 0; y < c.height;) { const n = between(2, 9) * S; q.fillStyle = css('#a99cff', between(.08, .38)); q.fillRect(x, y, l * between(.7, 1.6), n); y += n; } }
    // Paint that has gone over the edges, thin, on all of it but the signs.
    if (!see) for (let i = 0, n = c.width * c.height / S / S * .05; i < n; i++) dab(q, random() * c.width, random() * c.height, between(1.5, 6) * S, between(.3, 1.3) * S, pick([0, 0, UP]) + between(-.04, .04), pick(['#2a1d66', '#6a4cc0', '#c86ad0', '#1a1450', '#1f7a86']), .17, .16);

    // Press it into the dark: what is dark gets much darker and purer, what is lit stays lit.
    if (!see) press(q, c);
    // The light of the signs on the wall around them, less on a low kiosk or it would bleach.
    if (!see) { q.save(); q.imageSmoothingQuality = 'high'; for (const [blur, a] of [[1.2, .55], [4, .60]]) { const b = canvasOf(glow.width, glow.height), t = b.getContext('2d'); t.filter = `blur(${blur * ppm / 18}px)`; t.drawImage(glow, 0, 0); q.globalCompositeOperation = 'screen'; q.globalAlpha = a * lit; q.drawImage(b, 0, 0, c.width, c.height); } q.restore(); for (const h of hung) q.drawImage(...h); } // the signs themselves keep their own colours
    c.signs = hung.filter((h) => !h.small).map((h) => h.box);
    return c;
  }
  function press(p, c, much = .86) { p.save(); p.globalCompositeOperation = 'multiply'; p.globalAlpha = much; p.setTransform(1, 0, 0, 1, 0, 0); p.drawImage(c, 0, 0); p.restore(); }
  const shine = (u, v, w, h, c, a = 1) => { g.fillStyle = css(c, a); g.fillRect(X(u) / G, Y(v + h) / G, w * S / G, h * S / G); };
  const fill = (u, v, w, h, c, a = 1) => { q.fillStyle = css(c, a); q.fillRect(X(u), Y(v + h), w * S, h * S); };
  function dabs(u, v, w, h, n, long, wide, angles, colours, a = .5) { q.save(); q.beginPath(); q.rect(X(u), Y(v + h), w * S, h * S); q.clip(); for (let i = 0; i < n; i++) dab(q, X(u + random() * w), Y(v + random() * h), between(...long) * S, between(...wide) * S, pick(angles) + between(-.03, .03), pick(colours), a); q.restore(); }
  const UP = Math.PI / 2;
  // A wall in the dark, lighter near the street where the lights are.
  function wall(u, v, w, h, [dark, mid, light]) {
    fill(u, v, w, h, mid); dabs(u, v, w, h, w * h * .10, [3, 10], [.5, 2.4], [0, UP, UP], [dark, mid, light, blend(mid, light, .5)], .6);
    const f = q.createLinearGradient(0, Y(0), 0, Y(14)); f.addColorStop(0, css('#c8407a', .22)); f.addColorStop(.5, css('#7a4cc0', .12)); f.addColorStop(1, css('#a05cff', 0)); q.fillStyle = f; q.fillRect(X(u), Y(v + h), w * S, h * S);
    dabs(u, v, w, Math.min(h, 16), w * .55, [2, 7], [.4, 1.6], [0, UP], ['#17434f', '#1c5a64', '#123244', '#3a1c4e'], .5); // teal in the shade, next to the warm windows
  }
  const DARK = ['#120f2e', '#1b1642', '#2b2362'], PALE = ['#4a3f86', '#6a5cb0', '#8f80d0'], BLUE = ['#10143a', '#182055', '#26327a'], PLUM = ['#2a1238', '#3c1a4c', '#582a66'];
  const LIGHTS = [WARM, '#ffe9b8', '#ffd89a', '#8fe6ff', '#c9a4ff'];
  // ---- A window with somebody home: deep orange, never pale, with one hot corner, darker things in the same orange low
  // down, and a thin bright edge. What stands next to it is dark teal, and that is what makes it glow.
  const warmOf = (c) => { const [a, , b] = rgb(c); return a > b * 1.12; };
  function amber(u, v, w, h, heat = random()) {
    const f = q.createLinearGradient(X(u), Y(v + h), X(u + w * .4), Y(v)), hot = heat > .66 ? ['#ffb640', '#f57c1a', '#d24a12'] : heat > .3 ? ['#f58a22', '#e0620f', '#a83c18'] : ['#d0601a', '#ac4416', '#74281e'];
    hot.forEach((c, i) => f.addColorStop(i / 2, c)); q.fillStyle = f; q.fillRect(X(u), Y(v + h), w * S, h * S); shine(u, v, w, h, heat > .3 ? '#ff8420' : '#c8501c', .35 + .4 * heat);
    if (w * S < 9) return;
    q.save(); q.beginPath(); q.rect(X(u), Y(v + h), w * S, h * S); q.clip();
    const a = random() * w * .5, b = a + w * between(.25, .6); q.fillStyle = css(heat > .66 ? '#ffd066' : heat > .3 ? '#ffa838' : '#e88030', .50); q.beginPath(); q.moveTo(X(u + a), Y(v + h)); q.lineTo(X(u + b), Y(v + h)); q.lineTo(X(u + b - w * .35), Y(v)); q.lineTo(X(u + a - w * .35), Y(v)); q.fill();
    for (let i = 0; i < 3; i++) fill(u + random() * w * .8, v, w * between(.12, .4), h * between(.10, .34), pick(['#a8401c', '#8a3020', '#c25a1e']), .6);
    q.restore(); fill(u, v + h * .955, w, h * .045, '#ffdf98', .8); fill(u, v, Math.min(.07, w * .05), h, '#ffc870', .5);
  }
  function teal(u, v, w, h) { fill(u, v, w, h, pick(['#1f8f95', '#2aa7a6', '#2a7fa8'])); if (w * S > 8) { fill(u, v + h * .5, w, h * .5, '#7fe0d8', .35); fill(u, v, w, h * .2, '#124a5a', .6); } shine(u, v, w, h, '#2ab8c0', .35); }
  function windows(u, v, w, h, { cw = 2, ch = 3.4, gw = .66, gh = .52, lit = .35, colours = LIGHTS, rows = 0, frame } = {}) {
    const n = Math.max(1, Math.round(w / cw)), m = Math.max(1, Math.round(h / ch)), dx = w / n, dy = h / m;
    for (let j = 0; j < m; j++) { const whole = random() < rows, tone = pick(colours), warmth = random(); for (let i = 0; i < n; i++) {
      const on = whole ? random() < .85 : random() < lit * .66, x = u + i * dx + dx * (1 - gw) / 2 + between(-.05, .05) * dx, y = v + j * dy + dy * (1 - gh) / 2 + between(-.04, .04) * dy, a = dx * gw * between(.84, 1.02), b = dy * gh * between(.88, 1.04), c = whole ? tone : pick(colours);
      if (frame) fill(x - .14, y - .14, dx * gw + .28, dy * gh + .28, frame, .9); else if (on) fill(x - .12, y - .12, a + .24, b + .24, '#0f2c3a', .8);
      if (on && warmOf(c)) amber(x, y, a, b, whole ? warmth * .7 + random() * .3 : random()); else if (on) teal(x, y, a, b);
      else { fill(x, y, a, b, pick(['#1c2350', '#17354e', '#2a1f52', '#141036', '#141036']), .9); if (random() < .4) fill(x, y, a, b * .10, pick(['#4aa6b8', '#7a6cd0', '#3a7aa8']), .45); if (a * S > 14 && random() < .5) fill(x + a * .1, y + b * .4, a * between(.2, .5), b * .6, '#5a6ac0', .16); }
      if (a * S > 16 && random() < .6) { fill(x + a * between(.42, .58) - .04, y, .08, b, '#12283a', .55); }
    } }
  }
  function glass(u, v, w, h, { colours = ['#15153f', '#1f2160', '#0e0d2c', '#2d2a78', '#0b0a24'], bar = 1.25, floor = 3.6, line = '#6d66cc' } = {}) {
    fill(u, v, w, h, colours[0]); dabs(u, v, w, h, w * h * .14, [3, 10], [.6, 2.4], [UP], colours, .5);
    for (let x = u; x <= u + w; x += bar) fill(x - .035, v, .07, h, line, .5); for (let y = v; y <= v + h; y += floor) fill(u, y - .06, w, .12, line, .42);
  }
  // A floor of shops: warm light with things in it, under awnings, over a dark teal foot.
  function shop(u, v, w, h) {
    let x = u, n = Math.floor(random() * 8); const foot = h * .15, head = h * .76;
    while (x < u + w - .2) {
      const s = Math.min(between(2.2, 5), u + w - x), kind = [0, 0, .85, 0, 1, 0, 1, .85][n++ % 8]; // mostly orange, with pink and teal in between
      fill(x, v, s, h, '#102a36'); if (kind < .82) amber(x + .1, v + foot, s - .3, head - foot, between(.25, 1)); else if (kind < .91) { fill(x + .1, v + foot, s - .3, head - foot, '#c2286e'); fill(x + .1, v + foot + (head - foot) * .5, s - .3, (head - foot) * .5, '#ff5a9a', .7); fill(x + s * .3, v + foot, s * .2, (head - foot) * .4, '#7a1a5a', .7); shine(x, v + foot, s, head - foot, '#ff3f8f', .6); } else teal(x + .1, v + foot, s - .3, head - foot);
      if (s > 2.8) fill(x + s * between(.36, .62), v + foot, .08, head - foot, '#12283a', .8);
      fill(x, v, s, foot, pick(['#16414c', '#12323e', '#1f5a62'])); fill(x + s * between(.1, .4), v + foot * .35, s * between(.2, .4), foot * .35, '#4ab0b0', .4);
      const cloth = pick(['#1f5f5e', '#256e5c', '#1b4c62', '#1f5f5e', '#5c1c42']); fill(x, v + head, s - .06, h - head, cloth); fill(x, v + head + (h - head) * .55, s - .06, (h - head) * .45, blend(cloth, '#0c1a30', .4), .8); fill(x, v + head, s - .06, Math.max(.06, h * .02), blend(cloth, '#c8ff9a', .55), .9);
      if (h * S > 40) for (let i = 0; i < 2; i++) { const lx = x + s * (.28 + .44 * i), f = q.createLinearGradient(0, Y(v + head), 0, Y(v + head * .5)); f.addColorStop(0, css('#ffcf6a', .55)); f.addColorStop(1, css('#ff8a2a', 0)); q.fillStyle = f; q.beginPath(); q.moveTo(X(lx - .15), Y(v + head)); q.lineTo(X(lx + .15), Y(v + head)); q.lineTo(X(lx + .7), Y(v + head * .5)); q.lineTo(X(lx - .7), Y(v + head * .5)); q.fill(); fill(lx - .22, v + head - .10, .44, .10, '#fff0c0'); }
      x += s;
    }
  }
  // ---- Signs are painted like the ball: flat patches from a hot light corner to plum in the shade.
  const light = (c) => { const [a, b, d] = rgb(c); return (a * .3 + b * .59 + d * .11) / 255; };
  function facets(p, W, H, bg) {
    const pale = light(bg) > .8, ramp = pale ? ['#ffffff', '#eef4ff', bg, '#b9b4f4', '#7f74dc'] : [blend(bg, '#fff0b0', .50), blend(bg, '#ffd070', .20), bg, blend(bg, '#5a0668', .34), blend(bg, '#2a0448', .62)];
    p.fillStyle = css(bg); p.fillRect(0, 0, W, H); const k = Math.min(W, H), n = Math.round(16 + 10 * Math.max(W, H) / k);
    for (let i = 0; i < n; i++) { const x = random(), y = random(), at = Math.floor((x * .45 + y * .75) / 1.2 * 5 + between(-1.1, .9)); dab(p, x * W, y * H, k * between(.35, .95), k * between(.12, .34), pick([-.5, -.5, -.62, 1.02]), ramp[Math.max(0, Math.min(4, at))], .92, .2); }
  }
  // Then they are printed badly, on purpose: red, green and blue out of line, dots on the shadow side, a few slices knocked
  // sideways, and loose strokes that miss the edge. over is how far all that reaches past the sign.
  function printed(c, W, H, K, whole) {
    const k = Math.min(W, H), over = Math.ceil(k * .16), out = canvasOf((W + over * 2) * K, (H + over * 2) * K), p = out.getContext('2d'), s = c.getContext('2d');
    s.save(); s.setTransform(K, 0, 0, K, 0, 0); s.globalCompositeOperation = 'source-atop';
    if (whole) { const gap = Math.max(2.2, k * .055); spots(s, W * 1.01, H * 1.01, Math.round(W * .30 / gap), Math.round(H * .50 / gap), gap, Math.PI + .1, '#4a0a6a', .5, .38); }
    s.restore();
    const split = Math.max(.9, k * (whole ? .014 : .018)) * K, one = (colour) => { const l = canvasOf(c.width, c.height), a = l.getContext('2d'); a.drawImage(c, 0, 0); a.globalCompositeOperation = 'multiply'; a.fillStyle = colour; a.fillRect(0, 0, l.width, l.height); a.globalCompositeOperation = 'destination-in'; a.drawImage(c, 0, 0); return l; };
    const three = [[one('#ff0000'), -1], [one('#00ff00'), 0], [one('#0000ff'), 1]], lay = (y, h, dx, wide) => { p.save(); p.beginPath(); p.rect(0, over * K + y, out.width, h); p.clip(); p.globalCompositeOperation = 'lighter'; for (const [l, way] of three) p.drawImage(l, over * K + dx + way * split * wide, over * K - way * split * .3); p.restore(); };
    // One slice through the letters, moved only a little so they can still be read, and one near an edge that moves more.
    const cuts = [...(whole ? [[between(.30, .62), between(.03, .06), between(.012, .030)]] : []), [pick([between(.02, .12), between(.86, .95)]), between(.03, .07), between(.05, .12)]].sort((a, b) => a[0] - b[0]); let y = -split;
    for (const [from, high, far] of cuts) { const a = c.height * from, h = c.height * high; lay(y, a - y, 0, 1); lay(a, h, pick([-1, 1]) * k * K * far, 2.2); y = a + h; } lay(y, c.height + split - y, 0, 1);
    if (whole && k > 22) { p.setTransform(K, 0, 0, K, over * K, over * K); const l = Math.max(1, k * .028);
      stroke(p, [[W * between(.62, .74), -over * .55], [W + over * .35, -over * .42]], l, '#4fe08a', .95); stroke(p, [[W + over * .55, -over * .1], [W + over * .48, H * between(.16, .30)]], l, '#4fe08a', .95); stroke(p, [[-over * .5, H * between(.66, .8)], [-over * .42, H + over * .4], [W * between(.18, .34), H + over * .5]], l, '#ff3388', .95); }
    return [out, over];
  }
  function sign(u, v, w, h, { bg, fg = WHITE, words = '', font = JP, weight = 900, down = false, size, edge, slant = 0, second, secondFont = JP, draw, glow: strength = .8, shadow = true, fit = .9, line, mid = .53 }) {
    const W = w * S, H = h * S, K = 2, c = canvasOf(W * K, H * K), p = c.getContext('2d'); p.scale(K, K);
    if (bg) facets(p, W, H, bg);
    if (draw) draw(p, W, H, S);
    if (edge) { p.strokeStyle = css(edge); p.lineWidth = Math.max(1.2, Math.min(W, H) * .05); p.strokeRect(p.lineWidth, p.lineWidth, W - p.lineWidth * 2, H - p.lineWidth * 2); }
    p.textAlign = 'center'; p.textBaseline = 'middle';
    const letters = [...words], step = down ? H * .94 / Math.max(1, letters.length) : 0, high = size ? size * S : down ? Math.min(W * .84, step) : H * (second ? .5 : .66);
    p.font = `${weight} ${high}px ${font}`;
    const write = (colour, dx, dy) => {
      p.fillStyle = css(colour);
      if (down) letters.forEach((l, i) => { p.save(); p.translate(W / 2 + dx, H * .03 + step * (i + .5) + dy); if (l === 'ー') { p.rotate(UP); p.scale(1, -1); } p.fillText(l, 0, high * .05); p.restore(); });
      else { const k = Math.min(1, W * fit / p.measureText(words).width); p.save(); p.translate(W / 2 + dx, H * (second ? .36 : mid) + dy); p.transform(k, 0, -slant, 1, 0, 0); p.fillText(words, 0, 0); if (line) { p.strokeStyle = css(line); p.lineWidth = high * .05; p.strokeText(words, 0, 0); } p.restore(); }
    };
    // The letters the way the ball has its name: a dark print and a bright one behind them, each a little off.
    if (words) { const pale = light(fg) > .55, off = Math.max(.9, high * .035); write(pale ? '#3a0436' : '#36dcff', off * 1.3, off * 1.2); write(pale ? '#22d8ff' : '#ff3f8f', -off, -off * .5); write(fg, 0, 0); }
    if (second) { p.font = `800 ${H * .24}px ${secondFont}`; p.fillStyle = css(fg); const k = Math.min(1, W * fit / p.measureText(second).width); p.save(); p.translate(W / 2, H * .76); p.scale(k, 1); p.fillText(second, 0, 0); p.restore(); }
    if (bg) { q.fillStyle = css('#080617', .7); q.fillRect(X(u) + S * .12, Y(v + h) + S * .16, W, H); }
    const [done, over] = printed(c, W, H, K, !!(bg || draw)), box = [done, X(u) - over, Y(v + h) - over, W + over * 2, H + over * 2];
    box.box = [X(u), Y(v + h), W, H]; box.small = W * H < 900; q.imageSmoothingQuality = 'high'; q.drawImage(...box); hung.push(box); shine(u, v, w, h, bg || fg, strength * (bg ? 1 : .7));
  }
  const lamps = (u0, v0, u1, v1, n, r = .28) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t; q.fillStyle = css('#fff1c4'); q.beginPath(); q.arc(X(u), Y(v), r * S, 0, 7); q.fill(); shine(u - r * 2, v - r * 2, r * 4, r * 4, '#ffb648', .9); } };

  // ---- Our own pictures, for the screens and the boards that change.
  function night(p, W, H, words = ['GAME', 'NIGHT'], colours = ['#18c5ff', '#5a7bff', '#ff4fb8']) {
    const f = p.createLinearGradient(0, 0, W, H); colours.forEach((c, i) => f.addColorStop(i / (colours.length - 1), c)); p.fillStyle = f; p.fillRect(0, 0, W, H); const k = Math.min(W, H);
    for (let i = 0; i < 50; i++) dab(p, random() * W, random() * H, k * between(.2, .6), k * between(.05, .16), -.5, pick([0, 0, 1, 2, 3].map((s) => blend(pick(colours), ['#ffe27a', '#ff2f7a', '#3a0a6a', '#1a0a5a'][s], [.22, .3, .45, .6][s]))), .55);
    spots(p, W, H, 18, 14, k * .035, Math.PI + .1, '#2a0a6a', .5);
    const bx = W > H ? W * .72 : W * .5, by = W > H ? H * .48 : H * .36, r = k * (W > H ? .33 : .36);
    p.save(); p.beginPath(); p.arc(bx, by, r, 0, 7); p.clip(); p.fillStyle = '#ff7a12'; p.fillRect(bx - r, by - r, r * 2, r * 2); for (let i = 0; i < 60; i++) { const x = random(), y = random(); dab(p, bx - r + x * r * 2, by - r + y * r * 2, r * between(.3, .8), r * between(.14, .34), -.4, blend('#ffc21a', '#c8143a', (x + y) / 2 + between(-.2, .2)), .8); }
    p.strokeStyle = '#3a0436'; p.lineWidth = r * .07; for (const [a, b, c2, d, e, f2] of [[-1.1, .5, 0, -.4, 1.1, -.35], [-.3, -1.1, .3, 0, .12, 1.1], [-1, -.4, -.24, 0, -.5, 1], [.55, -1, .5, -.1, 1.1, .3]]) { p.beginPath(); p.moveTo(bx + a * r, by + b * r); p.quadraticCurveTo(bx + c2 * r, by + d * r, bx + e * r, by + f2 * r); p.stroke(); } p.restore();
    p.fillStyle = '#fff'; p.textAlign = W > H ? 'left' : 'center'; p.textBaseline = 'alphabetic'; const z = W > H ? H * .24 : W * .19; words.forEach((w, i) => { p.save(); p.translate(W > H ? W * .06 : W * .5, (W > H ? H * .36 : H * .68) + i * z * 1.05); p.transform(1, 0, -.16, 1, 0, 0); p.font = `900 ${z}px ${FAT}`; const m = p.measureText(w).width, lim = W > H ? W * .40 : W * .84; p.scale(Math.min(1, lim / m), 1); p.fillStyle = '#3a0436'; p.fillText(w, z * .06, z * .06); p.fillStyle = '#22d8ff'; p.fillText(w, -z * .04, -z * .02); p.fillStyle = '#fff'; p.fillText(w, 0, 0); p.restore(); });
  }
  function kengo(p, W, H, mood) {
    const ground = [['#6a2bff', '#ff3f9f'], ['#6a2bff', '#ff3f9f'], ['#ff8a1f', '#ff3f7a'], ['#1f2c9e', '#5a2bd0']][mood], f = p.createLinearGradient(0, 0, W, H), k = Math.min(W, H); f.addColorStop(0, ground[0]); f.addColorStop(1, ground[1]); p.fillStyle = f; p.fillRect(0, 0, W, H);
    const was = seed; seed = 99; for (let i = 0; i < 18; i++) dab(p, random() * W, random() * H, k * between(.24, .6), k * between(.06, .17), -.5, pick([ground[0], ground[1], CYAN]), .35); seed = was;
    spots(p, W * 1.02, H * 1.02, 14, 10, k * .043, Math.PI + .1, '#2a0f6a', .5); cat(p, W * .5, H * .53, k * .00074, mood);
    p.fillStyle = css('#0f0a30', .18); for (let y = 0; y < H; y += k * .02) p.fillRect(0, y, W, k * .006);
  }
  function script(p, words, x, y, size, colour) { p.save(); p.translate(x, y); p.fillStyle = css(colour); p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = `900 ${size}px "Snell Roundhand", "Savoye LET", cursive`; p.lineWidth = size * .035; p.strokeStyle = css(colour); p.lineJoin = 'round'; p.fillText(words, 0, 0); p.strokeText(words, 0, 0); p.restore(); }

  // The signs that hang there for good.
  const HISAMITSU = (u, v, w) => { sign(u, v + 5.2, w, 5.6, { bg: '#1747d1', draw: (p, W, H) => { p.fillStyle = '#fff'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = `italic 900 ${W * .165}px ${HELV}`; p.fillText('Hisanitsu', W * .54, H * .5); p.beginPath(); p.ellipse(W * .085, H * .5, W * .035, W * .028, 0, 0, 7); p.fill(); p.fillRect(W * .02, H * .485, W * .13, H * .035); }, glow: 1 }); sign(u, v, w, 5.2, { bg: '#53c51f', words: 'サロンバス', size: w * .19, glow: 1 }); };
  const UC = (u, v, r) => sign(u - r, v - r, r * 2, r * 2, { draw: (p, W) => { p.fillStyle = '#17308f'; p.beginPath(); p.arc(W / 2, W / 2, W * .49, 0, 7); p.fill(); p.strokeStyle = '#fff'; p.lineWidth = W * .022; p.beginPath(); p.arc(W / 2, W / 2, W * .445, 0, 7); p.stroke(); for (let i = 0; i < 10; i++) dab(p, W * between(.2, .8), W * between(.2, .8), W * .3, W * .08, -.5, pick(['#2446c0', '#122574']), .5); p.fillStyle = '#fff'; p.font = `900 ${W * .46}px ${FAT}`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.save(); p.translate(W * .49, W * .53); p.scale(.88, 1); p.fillText('UX', 0, 0); p.restore(); p.fillStyle = '#ff4a5e'; p.beginPath(); p.arc(W * .79, W * .36, W * .06, 0, 7); p.fill(); }, glow: .7 });
  const CARDS = (u, v, w) => sign(u, v, w, w * .24, { draw: (p, W, H) => { const r = H * .40; p.fillStyle = '#ff3f9f'; p.beginPath(); p.arc(W * .22, H * .5, r, 0, 7); p.fill(); p.fillStyle = '#14b8f0'; p.beginPath(); p.arc(W * .22 + r * 1.15, H * .5, r, 0, 7); p.fill(); p.fillStyle = '#1a2a82'; p.font = `italic 900 ${H * .72}px ${HELV}`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('VIZA', W * .76, H * .54); }, glow: .2 });
  const IKEA = (u, v, w, h) => sign(u, v, w, h, { bg: '#0f5bb5', draw: (p, W, H) => { for (let i = 0; i < 12; i++) dab(p, random() * W, random() * H, W * .3, H * .1, -.2, pick(['#1a6fd0', '#0b479a']), .5); p.fillStyle = '#ffdb1a'; p.beginPath(); p.ellipse(W / 2, H / 2, W * .485, H * .455, 0, 0, 7); p.fill(); p.save(); p.clip(); for (let i = 0; i < 12; i++) dab(p, random() * W, random() * H, W * .3, H * .1, -.2, pick(['#ffe85a', '#ffc60a']), .5); p.restore(); p.fillStyle = '#0f4ea6'; p.textBaseline = 'middle'; p.textAlign = 'center'; p.font = `900 ${H * .52}px ${FAT}`; const m = p.measureText('IDEA').width, k = W * .70 / m; p.save(); p.translate(W / 2, H * .525); p.scale(k, 1.05); p.fillStyle = '#0a3f96'; p.fillText('IDEA', 0, 0); p.restore(); }, glow: 1 });
  const TAISEIDO = (u, v, w, h, words) => sign(u, v, w, h, { bg: '#f4f8ff', fg: '#1a39d8', words, size: h * .84, shadow: false, fit: .96, glow: 1 });

  // ---- The walls. The number is the wall's place in city.json; then how many points to a metre.
  const WALLS = {
    // The corner with the round front: 大盛堂書店, DMM, and Hisamitsu on the roof.
    4: [22, (w) => {
      wall(0, 0, w, 32, DARK);
      fill(0, 4.6, 5, 12, '#4a3a20'); sign(.3, 5.4, 4.2, 10.8, { bg: '#ffc61a', fg: '#e02a20', words: '薬', size: 3, edge: '#fff3c0', glow: .8 }); shop(0, 0, 5, 3); sign(0, 3, 5, 1.4, { bg: '#ffd23f', fg: '#7a1a20', words: '三千円薬品', glow: .8 });
      windows(5.4, 4.4, 14.4, 14, { cw: 3.6, ch: 3.3, gw: .9, gh: .74, lit: .9, colours: ['#ffd27a', '#ffe9b8', '#ffb95a', '#fff3d6'], frame: '#241d58' });
      fill(5.2, 4, 1.1, 20, '#3c3478'); sign(5.35, 5, .9, 12, { bg: '#12b4e8', words: 'フルーツパーラー', down: true, glow: .7 });
      sign(5.2, 24.2, 14.6, 7.2, { draw: (p, W, H) => night(p, W, H, ['FILM', 'ZEPHYR'], ['#0b2a6a', '#1a6ab8', '#7a3cff']), glow: .8 }); lamps(6.5, 23.9, 18.8, 23.9, 6, .16);
      fill(5.4, 18.6, 14.2, 5, '#0a1a1c'); for (let i = 0; i < 26; i++) stroke(q, [[X(5.4 + i * .56), Y(18.7)], [X(5.4 + ((i * 7) % 26) * .56), Y(23.5)]], .05 * S, '#1f7a4a', .7);
      sign(5.6, 19, 14, 4.2, { fg: '#6dff7a', words: '東村', size: 3.4, fit: .5, glow: .9, draw: (p, W, H) => { p.fillStyle = '#4fe06a'; p.beginPath(); p.arc(W * .12, H * .55, H * .30, 0, 7); p.fill(); p.fillStyle = '#ff5f7a'; p.beginPath(); p.arc(W * .19, H * .62, H * .24, 0, 7); p.fill(); p.strokeStyle = '#b8ff9a'; p.lineWidth = H * .05; p.beginPath(); p.moveTo(W * .12, H * .26); p.quadraticCurveTo(W * .14, H * .1, W * .18, H * .08); p.stroke(); p.fillStyle = '#ff7ad0'; p.font = `900 ${H * .3}px ${JP}`; p.textBaseline = 'middle'; p.textAlign = 'left'; p.save(); p.translate(W * .70, H * .36); p.scale(.72, 1); p.fillText('フルーツ', 0, 0); p.fillText('パーラー', 0, H * .36); p.restore(); } });
      shop(5.2, 0, 14.6, 3.9, ['#fff0c9', WARM, '#ffb0d8', '#8fe6ff']);
      fill(19.8, 0, .6, 32, '#0d0a26'); sign(20.35, 17.8, 2.9, 10, { bg: '#fffaf0', fg: '#0d0a1c', words: 'もんじゃ', down: true, size: 2.5, shadow: false, glow: 1 }); sign(20.7, 5, 1.6, 12, { bg: '#e8202c', words: 'お好み焼き', down: true, glow: .9 }); shop(20.3, 0, 3, 4.4);
      sign(23.4, 17.4, 2.8, 6.8, { bg: '#2456ff', words: 'カラオケ', down: true, edge: '#ff4f7a', glow: .9 });
      wall(23.2, 0, 3.8, 16.6, ['#5a1420', '#8a1f2a', '#b8323a']); sign(23.3, 5, 3.6, 10, { fg: '#fff6ee', words: 'クスリ', down: true, size: 2.9, slant: .1, glow: .6 }); shop(23.2, 0, 3.8, 3.4, ['#ffe0a8', '#ffd0d0']); sign(23.2, 3.4, 3.8, 1.2, { bg: RED, words: '三千円薬品', glow: .8 });
      drum(27, w - 27, true);
    }],
    10: [26, (w) => { wall(0, 0, w, 40, DARK); drum(0, w, false); fill(0, 28.1, w, 12, '#0d0a26'); HISAMITSU(0, 28.5, 4.3); fill(4.3, 28.1, 1.6, 11.5, '#1a1546'); }],
    28: [26, (w) => HISAMITSU(0, 28.5, w)],
    41: [9, (w) => { wall(0, 0, w, 31, DARK); windows(1, 5, w - 2, 22, { lit: .5 }); shop(0, 0, w, 4); for (let i = 0; i < 6; i++) sign(3 + i * 5.4, between(6, 12), 1.6, between(6, 10), { bg: pick([RED, '#14c7ff', PINK, '#fff3dc', '#2456ff']), fg: WHITE, words: pick(['カラオケ', '居酒屋', '焼肉', 'ラーメン']), down: true }); }],
    // The UC building behind it, with Village Vanguard, くら寿司 and 龍角散 on the roof.
    13: [18, (w) => {
      wall(0, 0, w, 53, DARK); wall(0, 5, 5.7, 48, PALE); sign(0, 40.6, 5.7, 11.7, { bg: '#dce8ff', glow: .7 }); UC(2.7, 48.6, 2.6); CARDS(.2, 41.6, 5.3);
      sign(1.1, 25.6, 3.1, 11.6, { bg: '#f6f2ff', fg: '#0d0a1c', words: 'くも寿司', down: true, size: 2.7, shadow: false, glow: .8 }); sign(1.2, 21, 2.8, 2.4, { bg: '#1a1a3a', words: '7F', font: FAT, glow: .3 }); sign(.6, 8, 4.4, 9, { draw: (p, W, H) => { p.fillStyle = '#0f7a5a'; p.fillRect(0, 0, W, H); for (let i = 0; i < 24; i++) dab(p, random() * W, random() * H, W * .5, H * .1, -.5, pick(['#14a87a', '#0a5a4a', '#5fe0a8']), .5); cat(p, W / 2, H * .5, W * .00072, 0); }, glow: .7 });
      for (let v = 6.5; v < 31; v += 3.1) { fill(6.2, v, w - 6.4, 1.5, '#3c3a7a'); dabs(6.2, v, w - 6.4, 1.5, 9, [2, 6], [.3, .8], [0], ['#524fa0', '#2c2a60'], .6); windows(6.3, v + 1.5, w - 6.6, 1.5, { cw: 1.9, ch: 1.5, gw: .9, gh: .8, lit: .45 }); }
      shop(0, 0, w, 4.4); sign(6.5, 4.4, 9, 1.6, { bg: '#1d3fd8', words: 'みずな銀行', glow: .9 });
    }],
    19: [18, (w) => { fill(0, 31, w, 22, '#5a52b8'); sign(0, 40.4, w, 12.4, { bg: '#dce8ff', glow: .8 }); const f = q.createLinearGradient(0, Y(41), 0, Y(31)); f.addColorStop(0, css('#3a2f80', 0)); f.addColorStop(1, css('#2a2160', .85)); q.fillStyle = f; q.fillRect(0, Y(41), w * S, 10 * S); UC(5.2, 48.3, 3.6); CARDS(1, 41.2, 8.6); shine(0, 41, w, 11, '#e9e6ff', .9); }],
    12: [12, (w) => { wall(0, 0, w, 32, DARK); windows(7, 11, 18, 19, { cw: 2.9, ch: 3.6, gw: .8, gh: .7, lit: .25, colours: ['#7f74d0', '#a99be0', WARM] }); sign(3, 20.4, 3, 11, { bg: '#c21f3a', words: 'ヴィレヴォン', down: true, glow: .8 }); windows(0, 4, 3, 26, { cw: 1.5, lit: .5 }); }],
    30: [18, (w) => { fill(0, 30, w, 21, '#0d0a26'); for (let i = 0; i < 12; i++) stroke(q, [[X(i * 1.4), Y(31)], [X(i * 1.4 + 2), Y(43)]], .12 * S, '#3a3278', .9); const half = (u, bg) => sign(u, 43, w / 2 - .1, 7.1, { bg, fg: '#f3fbff', words: '龍角山', size: 2.3, second: 'ダイレクト', glow: .9 }); half(0, '#159aa8'); half(w / 2 + .1, '#d8384c'); }],
    // IKEA, a little way up Center-gai.
    18: [22, (w) => { fill(0, 37, w, 16, '#141036'); sign(0, 40.5, w, 11.6, { bg: '#dce8ff', glow: .8 }); IKEA(.25, 43.2, w - .5, 6.8); shine(0, 40.5, w, 11.6, '#eef0ff', 1); windows(0, 37.4, w, 2.4, { cw: 2, ch: 2.4, lit: .2 }); }],
    34: [10, (w) => { wall(0, 0, w, 40, DARK); windows(0, 5, w, 33, { lit: .35 }); shop(0, 0, w, 4.5, ['#ffd84a', '#ffe98a']); IKEA(1, 5.4, 6.4, 2.6); }],
    53: [10, (w) => { wall(0, 0, w, 40, DARK); windows(0, 8, w, 28, { lit: .3 }); shop(0, 0, w, 4.5, ['#ffd84a', '#ffe98a']); IKEA(2.6, 5, 7, 2.9); }],
    31: [20, (w) => { fill(0, 19, w, 16, '#141036'); sign(.2, 24.6, w - .4, 9.8, { draw: (p, W, H) => { p.fillStyle = '#eaf6ff'; p.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) dab(p, random() * W, random() * H, W * .5, H * .1, -.4, pick(['#cfe6ff', '#ffffff', '#b9d4ff']), .7); cat(p, W * .5, H * .60, W * .00068, 0, '#2a5bff'); p.fillStyle = '#2a5bff'; p.textAlign = 'center'; p.font = `900 ${W * .19}px ${FAT}`; p.fillText('KENGO', W / 2, H * .22); }, glow: .9 }); windows(0, 20, w, 4, { lit: .4 }); }],
    22: [16, (w) => { wall(0, 0, w, 22, DARK); shop(0, 0, w, 3.6); sign(.8, 11.6, 3.2, 3.2, { bg: '#f4f8ff', fg: '#1a5ad8', words: 'クリニック', glow: .7 }); sign(.8, 8.2, 3.2, 2.8, { bg: '#e8202c', words: '居酒屋' }); sign(.8, 4.4, 3.2, 3, { bg: '#fff3dc', fg: '#7a1a50', words: 'ネイル', glow: .7 }); windows(4.6, 4.4, w - 5, 16, { cw: 2.4, lit: .55 }); }],
    38: [16, (w) => { wall(0, 0, w, 22, DARK); shop(0, 0, w, 4); [['#f4f8ff', '#1a5ad8', '歯科'], [RED, WHITE, '焼鳥'], ['#14c7ff', INK, 'まんが喫茶'], [YELLOW, '#7a1a20', '金券']].forEach(([bg, fg, words], i) => sign(.2, 4.4 + i * 4.1, w - .4, 3.4, { bg, fg, words })); }],
    39: [14, (w) => { wall(0, 0, w, 22, DARK); shop(0, 0, w, 4); windows(.4, 4.6, w - .8, 16, { cw: 2, lit: .5 }); sign(w - 1.8, 6, 1.5, 11, { bg: PINK, words: 'プリクラ', down: true }); }],
    54: [16, (w) => { wall(0, 0, w, 16, PLUM); shop(0, 0, w, 3.8, ['#ffd27a', '#fff0c9']); sign(.3, 3.9, w - .6, 1.5, { bg: '#fff3dc', fg: '#c21f1f', words: '横浜家系ラーメン', glow: .9 }); windows(.4, 6, w - .8, 9, { cw: 2.2, lit: .7 }); sign(w - 1.7, 6, 1.4, 8.6, { bg: RED, words: 'カラオケ', down: true, glow: 1 }); }],
    46: [14, (w) => { wall(0, 0, w, 16, DARK); shop(0, 0, w, 4); sign(.4, 4.2, 7, 2, { bg: '#1d3fe0', words: 'PIG ECHO', font: FAT }); sign(8, 4.2, 7.4, 2, { bg: '#ff7a1f', words: 'mimeo', font: FAT }); windows(.4, 7, w - .8, 8, { cw: 2.2, lit: .6 }); }],
    50: [10, (w) => { wall(0, 0, w, 14, DARK); windows(.4, 4, w - .8, 9, { lit: .5 }); shop(0, 0, w, 3.8); }],
    // Q-FRONT: the curved glass, Coca-Cola on top, the big screen, Starbucks and TSUTAYA.
    1: [21, (w) => {
      glass(0, 0, w, 52, { bar: 1.21, floor: 3.75 }); const f = q.createLinearGradient(0, 0, w * S, 0); [[0, css('#6a5cff', .32)], [.3, css('#3a2f9a', .12)], [.75, css('#05040f', .1)], [1, css('#05040f', .5)]].forEach(([k, c]) => f.addColorStop(k, c)); q.fillStyle = f; q.fillRect(0, 0, w * S, 53 * S);
      for (const v of [41.2, 41.9, 42.4]) fill(0, v, w, .3, '#8f80d0', .8); lamps(.6, 40.7, w - .6, 40.7, 15, .13);
      sign(0, 42.8, 12.6, 8.8, { draw: (p, W, H) => { p.fillStyle = '#e3182d'; p.beginPath(); p.moveTo(0, H * .05); p.lineTo(W * .80, 0); p.quadraticCurveTo(W * 1.02, H * .34, W * .96, H); p.quadraticCurveTo(W * .5, H * .96, 0, H * .72); p.fill(); p.save(); p.clip(); for (let i = 0; i < 20; i++) dab(p, random() * W, random() * H, W * .4, H * .1, -.1, pick(['#ff3a4c', '#b80f22', '#f02438']), .5); p.restore(); p.save(); p.translate(W * .47, H * .46); p.rotate(-.03); script(p, 'Cola-Cola', 0, 0, W * .245, WHITE); p.restore(); }, glow: .9 });
      sign(12.9, 47.6, 3.9, 1.5, { fg: WHITE, words: 'QFROST', font: HELV, glow: .8 });
      SCREENS.push(['w1', 2.6, 21, 13, 15.4]); fill(2.3, 20.7, 13.6, 16, '#0a0820'); shine(2.6, 21, 13, 15.4, '#b04be0', 1);
      for (const [v, h] of [[12.6, 2.6], [8.0, 2.3], [16.2, 2.6]]) for (let i = 0; i < 14; i++) { const u = i * w / 14; const near = 1 - Math.abs(i / 13 - .3) * 1.3; fill(u, v, w / 14, h, '#102a36'); if (v > 16 ? random() < .22 : random() < .28 + near * .55) amber(u + .06, v, w / 14 - .12, h, v > 16 ? .2 : between(.1, .5) + near * .5); else fill(u + .06, v, w / 14 - .12, h, pick(['#17354e', '#1c2350', '#1d4a5a']), .95); }
      fill(0, 10.4, w, 1.9, '#141038'); sign(1.0, 10.55, 13.6, 1.6, { fg: '#fff8e4', words: 'STARDUCKS COFFEE', font: '"Gill Sans", "Helvetica Neue"', weight: 700, size: 1.75, glow: 1 }); fill(0, 5.5, w, 2.2, '#1d1850'); for (let i = 0; i < 30; i++) fill(i * w / 30, 5.6, .3, .5, '#a99be0', .7); sign(8.2, 5.9, 8.6, 1.7, { fg: WHITE, words: 'TSUTAYO', font: FAT, size: 1.6, glow: 1 });
      shop(0, 0, w, 5.2, ['#fff0c9', WARM, '#ffb648', '#ffe0a8']); for (let i = 0; i <= 6; i++) fill(i * w / 6 - .15, 0, .3, 5.4, '#2a2262'); sign(1, 3.4, 3.2, 1.2, { bg: '#0d7a4a', words: 'STARDUCKS', font: HELV, glow: .6 });
      spots(q, w * S, 52 * S, 12, 60, .55 * S, Math.PI, '#0a0820', .16);
    }],
    8: [17, (w) => {
      glass(0, 0, w, 52, { colours: ['#232058', '#332e7a', '#1a1746', '#413a92', '#151238'], bar: .95, floor: 3.75, line: '#7f76dc' }); for (const v of [41.2, 41.9]) fill(0, v, w, .3, '#a99be0', .8); lamps(1, 40, 15, 40, 12, .3);
      for (const [v, h] of [[12.6, 2.6], [8.0, 2.3]]) for (let i = 0; i < 16; i++) { fill(i * w / 16, v, w / 16, h, '#102a36'); if (random() < .5) amber(i * w / 16 + .06, v, w / 16 - .12, h, between(.1, .8)); else fill(i * w / 16 + .06, v, w / 16 - .12, h, pick(['#17354e', '#1c2350', '#1d4a5a']), .95); }
      fill(0, 5.6, w, 2.2, '#1d1850'); sign(8.5, 5.9, 8, 1.6, { fg: WHITE, words: 'TSUTAYO', font: FAT, glow: 1 }); shop(0, 0, w, 5.2, ['#fff0c9', WARM, '#ffb648', '#ffe0a8']); sign(1.2, 15.8, 4.6, 5.6, { draw: (p, W, H) => night(p, W, H, ['YO!'], ['#ff3f7a', '#ff8a1f', '#ffd23f']), glow: .8 });
      lamps(w - .5, 24, w - .5, 39, 14, .26);
    }],
    5: [14, (w) => { glass(0, 0, w, 52, { bar: 1.2 }); fill(13.6, 0, w - 13.6, 44, '#2a2468'); sign(13.8, 7.5, 4.2, 27, { draw: (p, W, H) => { p.save(); p.translate(W / 2, H / 2); p.rotate(UP); p.fillStyle = '#fff'; p.font = `900 ${W * .92}px ${FAT}`; p.textAlign = 'center'; p.textBaseline = 'middle'; const m = p.measureText('TSUTAYO').width; p.scale(H * .98 / m, 1); p.fillText('TSUTAYO', 0, W * .05); p.restore(); }, glow: .8 }); shop(0, 0, w, 5); windows(0, 8, 13, 7, { cw: 1.3, lit: .6 }); }],
    // The building by the station, left of the square.
    0: [15, (w) => {
      wall(0, 0, w, 32, DARK); fill(0, 31.2, w, 20, '#0a0820'); sign(.6, 32.2, 23.2, 17.6, { draw: (p, W, H) => night(p, W, H, ['FILM', 'ZEPHYR'], ['#ff2f6a', '#ff7a2a', '#ffc23a']), glow: 1 }); sign(25, 32.2, 9, 16.6, { draw: (p, W, H) => night(p, W, H, ['ONE', 'MORE'], ['#5a2bff', '#c13bd8', '#ff4fb8']), glow: 1 });
      windows(0, 6.8, 17.4, 24, { cw: 2.85, ch: 3.35, gw: .6, gh: .56, lit: .4, frame: '#c23a4a' }); sign(0, 25.4, 9, 5.6, { bg: '#ff5f8f', words: '品田美容外科', size: 1.35, second: '品田スキンクリニック', glow: .8 }); lamps(1, 31.4, 8.6, 31.4, 4, .16);
      sign(17.8, 24.2, 4.3, 6.8, { bg: '#f4fbff', draw: (p, W, H) => { p.strokeStyle = '#1aa6e8'; p.lineWidth = W * .12; p.beginPath(); p.arc(W / 2, H * .5, W * .24, .4, 6); p.stroke(); }, glow: .8 }); sign(17.8, 12.4, 4.3, 11.8, { bg: '#12a4ea', draw: (p, W, H) => { p.fillStyle = '#fff'; p.font = `900 ${H * .125}px ${JP}`; p.textAlign = 'center'; p.textBaseline = 'middle'; ['コンタクトの', 'アイスティ'].forEach((t, k) => [...t].forEach((l, i) => p.fillText(l, W * (k ? .30 : .74), H * (.10 + (k ? .07 : 0) + i * .148)))); }, glow: 1 }); sign(17.8, 5.6, 4.3, 6.4, { bg: '#f4fbff', fg: '#1a6ac8', words: '取引眼科', glow: .7 });
      stack(24.5, w - 24.5); shop(0, 0, w, 3.4); sign(3, 3.7, 11.4, 2.6, { bg: '#123a2c', fg: '#ffe26a', words: 'サンドバッグ', glow: .8 }); fill(22.2, 0, 1.6, 31, '#241d58');
    }],
    2: [18, (w) => { wall(0, 0, w, 32, DARK); fill(0, 31.4, w, 18, '#0a0820'); sign(.5, 32.2, w - 1.2, 16.4, { draw: (p, W, H) => night(p, W, H, ['ONE', 'MORE'], ['#5a2bff', '#c13bd8', '#ff4fb8']), glow: 1 }); stack(0, 8.5); sign(8.8, 5.4, 4.1, 26, { draw: (p, W, H) => night(p, W, H, ['SWISH'], ['#ff8a1a', '#ee2474', '#4a20d0']), glow: 1 }); shop(0, 0, w, 4, ['#ffd98a', '#fff0c9']); lamps(9.2, 31.8, 12.6, 31.8, 5, .16); }],
    52: [12, (w) => { wall(0, 0, w, 32, DARK); for (let v = 7; v < 30; v += 3.1) { fill(0, v, w, 1.1, '#8a2a3a'); windows(0, v + 1.1, w, 1.9, { cw: 1.6, ch: 1.9, gw: .88, gh: .85, lit: .55 }); } sign(2, 21.8, 11, 1.8, { bg: '#d81f2a', words: 'ゲスト' }); sign(9, 7.6, 5, 3, { bg: '#d81f3a', words: 'アコヤ' }); shop(0, 0, w, 3.6); sign(0, 3.6, 8, 1.6, { bg: '#123a2c', fg: '#ffe26a', words: 'サンドバッグ' }); }],
    // MAGNET, on the other side of the road.
    3: [13, (w) => { wall(0, 0, w, 35, PALE); q.fillStyle = css('#120c34', .50); q.fillRect(0, 0, w * S, 36 * S); for (const v of [27, 23, 19, 15]) { windows(1, v, w - 3, 1.7, { cw: 3.2, ch: 1.7, gw: .94, gh: .8, lit: .3, colours: ['#8fe6ff', WARM, '#c9a4ff'] }); } sign(33, 25.2, 17, 6.6, { bg: '#1a0f3a', words: 'MAGNUT', font: FAT, second: 'by SHIBUYA108', secondFont: FAT, edge: PINK, glow: .9 }); sign(9, 6.4, 9, 7.4, { draw: (p, W, H) => night(p, W, H, ['NICE'], ['#0fc48a', '#1d9fe0', '#5a2bff']), glow: .9 }); sign(19, 6.4, 9, 7.4, { draw: (p, W, H) => night(p, W, H, ['BONK'], ['#ff2f6a', '#ff7a2a', '#ffc23a']), glow: .9 }); sign(30, 6, 13, 8, { draw: (p, W, H) => night(p, W, H, ['ALLEY', 'OOP'], ['#ffd23f', '#ff5fa0', '#7a3cff']), glow: .9 }); shop(0, 0, w, 4.6, ['#fff0c9', '#8fe6ff', '#ffb0d8', WARM]); }],
    6: [18, (w) => { column(0, 4.5); glass(4.5, 9.6, w - 4.5, 24.5, { bar: 1.1 }); [['108', PINK], ['MAGNUT', WHITE]].forEach(([t, c], i) => sign(5 + i * 2.9, 12, 2.4, 18, { bg: i ? '#2a1a6a' : '#fff', fg: i ? WHITE : '#e8207a', words: t, font: FAT, down: true, glow: .9 })); fill(0, 0, w, 9.8, '#7a1424'); sign(.8, 4.4, 7.4, 4.6, { draw: (p, W, H) => night(p, W, H, ['SHOT!'], ['#18c5ff', '#1d3fe0', '#5a2bff']), glow: 1 }); sign(0, 1.6, w * .72, 2.4, { bg: RED, words: '天津甘栗', edge: '#ffd7a0', glow: .9 }); shop(0, 0, w, 1.6); }],
    11: [16, (w) => { column(0, w); }], 15: [16, (w) => { column(0, w); }],
    // The empty Seibu store. It closed in September 2026, so its sign is dark.
    9: [11, (w) => { wall(0, 0, w, 33, ['#1a1740', '#2a2560', '#3c3580']); for (let v = 9.6; v < 31; v += 3.45) for (let u = 1; u < w - 1; u += 1.05) { fill(u, v, .82, 2.9, '#4a4390', .8); fill(u + .12, v + .2, .58, 2.1, random() < .06 ? '#ffd89a' : '#14102e', .9); } shop(0, 0, w, 4.4, ['#8fe6ff', '#fff0c9', '#c9a4ff']); }],
    66: [12, (w) => { wall(0, 31, w, 16, PALE); q.fillStyle = css('#120c34', .55); q.fillRect(0, 0, w * S, 17 * S); }],
    // The buildings along the avenue to the north, and up the hill to 109.
    29: [16, (w) => { fill(0, 31, w, 21, '#141036'); sign(.2, 42.4, w - .4, 9, { bg: '#f4f8ff', fg: '#1a56c8', words: 'GNO', font: FAT, size: 3.2, second: 'すべての猫にインターネット', shadow: false, glow: 1 }); for (let i = 0; i < 9; i++) stroke(q, [[X(i * 1.5), Y(32)], [X(i * 1.5 + 1.4), Y(42)]], .12 * S, '#3a3278', .9); }],
    23: [11, (w) => { wall(0, 0, w, 37, DARK); windows(.4, 5, w - .8, 30, { cw: 2.2, lit: .4 }); shop(0, 0, w, 4.4); sign(.6, 4.6, 8, 2, { bg: '#d8202c', words: "MOM'S COUCH", font: FAT }); }],
    24: [9, (w) => { wall(0, 0, w, 33, DARK); windows(.5, 5, w - 1, 26, { cw: 2.4, lit: .35, rows: .2 }); shop(0, 0, w, 4.4); sign(1, 4.6, 9, 1.8, { bg: '#1d2a5a', words: '太和証券' }); }],
    25: [12, (w) => { fill(0, 0, w, 33, '#0c0a1c'); dabs(0, 0, w, 33, 60, [2, 6], [.8, 2], [UP], ['#151130', '#07060f', '#1f1a40'], .6); sign(1, 27.6, w - 2, 3.6, { fg: WHITE, words: 'ZARU', font: '"Didot", "Bodoni 72", serif', weight: 700, size: 4.2, glow: .9 }); shop(0, 0, w, 6, ['#fff8ec', '#ffe9c8']); windows(1, 8, w - 2, 17, { cw: 3, ch: 5.6, gw: .84, gh: .8, lit: .7, colours: ['#fff0d8', '#ffe2b8'] }); }],
    14: [9, (w) => { wall(0, 0, w, 48, DARK); glass(0, 20, w, 18, { bar: 2.4, floor: 6 }); sign(3, 21, 15, 12, { draw: (p, W, H) => night(p, W, H, ['3 IN A', 'ROW'], ['#0fc48a', '#18c5ff', '#5a2bff']), glow: .9 }); sign(20, 40.4, 12, 4.6, { bg: '#0c0a1c', words: 'MOJI', font: FAT, glow: .8 }); shop(0, 0, w, 6); }],
    55: [10, (w) => { wall(0, 0, w, 37, DARK); fill(0, 20, w, 16, '#ffd400'); dabs(0, 20, w, 16, 40, [2, 8], [.8, 2], [0, -.2], ['#ffe34a', '#ffbe00', '#ffd400'], .6); sign(1, 25, w - 2, 8, { fg: '#e0182a', words: 'TOWEL', font: FAT, second: 'RECORDS', secondFont: FAT, shadow: false, glow: .6 }); shine(0, 20, w, 16, '#ffd400', 1); windows(.5, 5, w - 1, 14, { lit: .5 }); shop(0, 0, w, 4.6); }],
    44: [9, (w) => { wall(0, 0, w, 33, DARK); fill(0, 25, w, 7, '#d8182a'); sign(1, 25.4, w - 2, 6, { bg: '#d8182a', words: 'LABO', font: FAT, second: 'ヤマダゲンキ', glow: 1 }); windows(.5, 6, w - 1, 18, { lit: .55, rows: .3 }); shop(0, 0, w, 5); }],
    20: [12, (w) => { wall(0, 0, w, 31, DARK); windows(.5, 9, w - 1, 20, { lit: .45 }); shop(0, 0, w, 5, ['#fff3a8', '#fff0c9']); sign(0, 5, w, 3, { bg: '#ffdf1a', fg: '#1a2a8a', words: 'マツモトキヨミ', glow: 1 }); }],
    32: [10, (w) => { wall(0, 0, w, 32, DARK); windows(.5, 5, w - 1, 25, { cw: 2.2, lit: .4, rows: .2 }); shop(0, 0, w, 4.6); }],
    51: [12, (w) => { fill(0, 30, w, 14, '#141036'); sign(.2, 31.4, w - .4, 11.6, { draw: (p, W, H) => night(p, W, H, ['3 PTS'], ['#ff8a1f', '#ff3f7a', '#5a2bd0']), glow: .9 }); }],
    37: [12, (w) => { fill(0, 30, w, 18, '#141036'); sign(.3, 31.4, w - .6, 15.4, { draw: (p, W, H) => night(p, W, H, ['HOLY', 'AIRBALL'], ['#1f2c9e', '#5a2bd0', '#ff4fb8']), glow: .9 }); }],
    68: [12, (w) => { wall(0, 0, w, 57, DARK); windows(.5, 6, w - 1, 32, { cw: 2.4, lit: .4 }); sign(9.6, 48.4, 7.6, 7.6, { bg: '#e8141c', words: 'UMI', font: HELV, size: 2.6, second: 'QLO', shadow: false, glow: 1, draw: (p, W, H) => { p.fillStyle = '#fff'; p.fillRect(0, 0, W, H); p.fillStyle = '#e8141c'; p.fillRect(W * .08, H * .08, W * .84, H * .84); } }); sign(8, 38.4, 9, 4, { bg: '#2456b8', words: 'PRIMO', font: FAT }); shop(0, 0, w, 6); }],
    16: [7, (w) => { wall(0, 0, w, 35, ['#4a4486', '#6a62ac', '#8a80cc']); q.fillStyle = css('#120c34', .35); q.fillRect(0, 0, w * S, 36 * S); for (const v of [29.4, 25.6]) fill(3, v, 19, .7, '#ffe9b8', .8); windows(27, 6, 13, 20, { lit: .6 }); shop(0, 0, w, 6); }],
  };
  const SCREENS = [];
  // The round front, as it goes round the corner: the screen on top, DMM, 大盛堂書店.
  function drum(u, w, left) {
    wall(u, 24.4, w, 4, PALE); fill(u, 14, w, 10.6, '#0a0820'); fill(u, 22.9, w, 1.7, '#bf0a2a'); if (!left) sign(u + .6, 23, 4, 1.4, { fg: WHITE, words: 'Rakuton', font: HELV, glow: .6 }); else shine(u, 22.9, w, 1.7, '#ff2a4a', .8);
    if (left) sign(u + .2, 14.7, w - .2, 8, { draw: (p, W, H) => { const f = p.createLinearGradient(0, 0, W, H); f.addColorStop(0, '#6a2bff'); f.addColorStop(1, '#ff3f9f'); p.fillStyle = f; p.fillRect(0, 0, W, H); for (let i = 0; i < 18; i++) dab(p, random() * W, random() * H, W * .5, H * .1, -.5, pick(['#8a4bff', '#ff6ab8', CYAN]), .4); }, glow: .9 }); else SCREENS.push(['w10', u + .05, 14.7, w - .3, 8]);
    shine(u, 14.7, w, 8, '#b04be0', 1); fill(u, 13.2, w, 1, '#5b4ca0'); fill(u, 5.6, w, 7.6, '#141036');
    if (left) sign(u + .4, 6, w - .5, 6.8, { bg: '#12102c', draw: (p, W, H) => { for (let i = 0; i < 12; i++) dab(p, random() * W, random() * H, W * .5, H * .1, UP, pick(['#1d1a48', '#0a0820']), .7); }, glow: 0 });
    else sign(u + .2, 5.9, w - .7, 7, { draw: (p, W, H) => { p.fillStyle = '#ffd31a'; p.fillRect(0, 0, W, H); for (let i = 0; i < 20; i++) dab(p, random() * W, random() * H, W * .5, H * .1, -.5, pick(['#ffb800', '#ffe55a', '#ff7a1f', '#ff3f5a']), .6); cat(p, W * .5, H * .38, W * .00060, 2, '#2a0f3a'); p.fillStyle = '#fff'; p.strokeStyle = '#16102c'; p.lineJoin = 'round'; p.lineWidth = W * .05; p.textAlign = 'center'; p.font = `900 ${W * .30}px ${FAT}`; p.strokeText('DOM', W / 2, H * .93); p.fillText('DOM', W / 2, H * .93); }, glow: 1 });
    TAISEIDO(u, 3.4, w, 2.1, left ? '犬盛' : '堂書店'); sign(u, 1.9, w, 1.4, { bg: '#1f6fe0', words: left ? '' : 'BOOKS', font: FAT, glow: .7 }); shop(u, 0, w, 1.9);
  }
  // The restaurants on every floor of the building by the station.
  function stack(u, w) {
    const f = (v, h, bg, fg, words, more = {}) => sign(u, v, w, h, { bg, fg, words, glow: .8, ...more });
    f(28, 2.9, '#fff6ea', '#7a1a20', 'しゃぶ茶'); f(24.4, 2.6, '#ff5a1f', WHITE, 'コンタクト'); f(20.9, 2.9, '#d81f2a', WHITE, 'ゲスト', { font: JP }); f(18.9, 1.5, '#1d6fe0', WHITE, '英会話イーヨン');
    fill(u, 5, w, 13.6, '#141036'); windows(u, 5.4, w, 12.6, { cw: 2.1, ch: 3.1, gw: .92, gh: .72, lit: .85, colours: ['#ffd27a', '#ffb95a', '#fff0c9'] }); sign(u + .4, 11.4, Math.min(5, w * .6), 2.6, { fg: WHITE, words: 'Café', font: '"Snell Roundhand", cursive', glow: .4 });
  }
  function column(u, w) { const f = q.createLinearGradient(X(u), 0, X(u + w), 0); [[0, '#6a5cb0'], [.35, '#c5b8ee'], [.6, '#8f80d0'], [1, '#2b2362']].forEach(([k, c]) => f.addColorStop(k, c)); q.fillStyle = f; q.fillRect(X(u), 0, w * S, Y(9.6)); dabs(u, 9.6, w, 25, 40, [1, 5], [.4, 1.2], [UP], ['#a99be0', '#d8d0fa', '#5b4ca0'], .4); for (let v = 13; v < 33; v += 3.9) fill(u, v, w, 1, '#1b1642', .9); }

  // ---- Six kinds of ordinary wall and a row of shops, for everything else. Each repeats every 24 metres.
  function plain(kind) {
    seed = 300 + kind * 17; return surface(24, 0, 24, 512 / 24, () => {
      const around = (n, long, wide, angles, colours, a) => { for (let i = 0; i < n; i++) { const x = random() * 24, y = random() * 24, l = between(...long) * S, w = between(...wide) * S, t = pick(angles), c = pick(colours), s = seed; for (const dx of [-24, 0, 24]) for (const dy of [-24, 0, 24]) { if (Math.abs(x + dx - 12) > 20 || Math.abs(y + dy - 12) > 20) continue; seed = s; dab(q, X(x + dx), Y(y + dy), l, w, t, c, a); } } };
      const base = [DARK, ['#1a1a48', '#23235e', '#343480'], PLUM, BLUE, ['#1f1838', '#2c2250', '#45367a'], ['#241f50', '#332c6c', '#4a4292'], DARK][kind]; fill(0, 0, 24, 24, base[1]); around(80, [3, 9], [.6, 2.4], [0, UP, UP], base, .55);
      if (kind === 0) windows(0, 0, 24, 24, { cw: 2, ch: 3, lit: .34 });
      if (kind === 1) for (let v = 0; v < 24; v += 3) windows(0, v + .6, 24, 1.9, { cw: 1.5, ch: 1.9, gw: .9, gh: .9, lit: .4, rows: .35 });
      if (kind === 2) { windows(0, 0, 24, 24, { cw: 3, ch: 3, gw: .5, gh: .5, lit: .5, colours: [WARM, '#ffd89a', '#ffe9b8'] }); for (let v = 0; v < 24; v += 3) fill(0, v, 24, .5, '#6a3a78', .8); }
      if (kind === 3) { for (let u = 0; u < 24; u += 1.2) fill(u, 0, .07, 24, '#6d66cc', .5); for (let v = 0; v < 24; v += 4) fill(0, v, 24, .14, '#6d66cc', .5); windows(0, 0, 24, 24, { cw: 1.2, ch: 4, gw: .86, gh: .5, lit: .14, colours: ['#8fe6ff', '#c9a4ff', WARM] }); }
      if (kind === 4) { const T = [['居酒屋', RED], ['歯科', '#f4f8ff'], ['麻雀', GREEN], ['焼肉', '#ff7a1f'], ['英会話', '#1d6fe0'], ['美容室', PINK], ['占い', VIOLET], ['中華', RED], ['整体', '#0fc48a'], ['酒場', YELLOW], ['喫茶', '#fff3dc'], ['寿司', '#1d3fe0']]; windows(0, 0, 24, 24, { cw: 2, ch: 3, gw: .8, gh: .6, lit: .6 }); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) if (random() < .72) { const [t, bg] = pick(T), light = ['#f4f8ff', '#fff3dc', YELLOW].includes(bg); sign(i * 6 + between(.3, 1.6), j * 3 + .2, between(3, 4), 1.35, { bg, fg: light ? '#7a1a30' : WHITE, words: t, glow: .7 }); } }
      if (kind === 5) windows(0, 0, 24, 24, { cw: 4, ch: 4, gw: .4, gh: .34, lit: .25 });
      if (kind === 6) { fill(0, 0, 24, 24, '#0d0a26'); const names = ['ABDマート', '古着', 'たこ焼き', 'BASKET', 'くすり', '眼鏡', '文房具', 'CAFÉ']; let u = 0, n = 0; while (u < 23.9) { const w = [3, 4, 5][Math.floor(random() * 3)], s = Math.min(w, 24 - u); q.save(); q.scale(1, 1); fill(u, 0, s, 24, '#102a36'); if (n % 6 === 2) { fill(u + .15, 2.8, s - .3, 12.4, '#b81f62'); fill(u + .15, 9, s - .3, 6.2, '#ff4a92', .7); } else if (n % 6 === 4) teal(u + .15, 2.8, s - .3, 12.4); else amber(u + .15, 2.8, s - .3, 12.4, between(.1, .9)); fill(u + s * .5, 2.8, .10, 12.4, '#12283a', .8); fill(u, .4, s, 1.8, pick(['#16414c', '#1f5a62'])); fill(u + .05, 15.2, s - .1, 2.6, pick(['#1f5f5e', '#256e5c', '#1b4c62', '#5c1c42'])); fill(u + .05, 15.2, s - .1, .4, '#8fd0a0', .7); const bg = pick(['#157a80', '#1d3fe0', '#1f6f62', '#b81f4a', '#157a80', '#5a2fb0']); fill(u + .1, 18.2, s - .2, 5.4, bg); q.save(); q.translate(X(u + s / 2), Y(20.8)); q.scale(.62, 3.2); q.fillStyle = '#fff'; q.font = `900 ${1.35 * S}px ${JP}`; q.textAlign = 'center'; q.textBaseline = 'middle'; const t = names[Math.floor(u) % names.length], m = q.measureText(t).width; q.scale(Math.min(1, (s - .5) * S / .62 / m), 1); q.fillText(t, 0, 0); q.restore(); q.restore(); u += w; n++; } }
    }, false, kind === 6 ? .3 : 1);
  }

  // ---- The road, from above: how far each place is from the edge of the white paint, the pavement and the yellow lines.
  // 2048 points for 128 metres. Red: paint. Green: pavement. Blue: the yellow lines for people who can't see.
  const MAP = { x: -84, y: -54, size: 128, points: 2048 };
  // Read from the aerial photo of the Geospatial Information Authority of Japan. The corners of each crossing, and which way its bars run.
  const CROSSINGS = [
    { corners: [[-12.8, 10.4], [-3.2, 13.4], [13.6, -10.8], [4.0, -15.2]], way: 10 },   // the long one through the middle
    { corners: [[-32.2, 11.6], [-25.0, 11.2], [-28.2, -6.6], [-35.0, -5.6]], way: -9 }, // to the west, over Dogenzaka
    { corners: [[-.8, 15.2], [2.2, 23.4], [16.6, 21.4], [14.6, 11.6]], way: 79 },       // to the north, in front of Q-FRONT
    { corners: [[15.6, 6.6], [23.6, 4.4], [22.6, -12.0], [14.6, -11.6]], way: -9 },     // to the east
    { corners: [[-19.6, -12.8], [-18.0, -20.4], [5.6, -25.2], [6.2, -17.4]], way: 79 }, // to the south, by the station
  ];
  const LINES = [[[-38, 4.4], [-60, 2.2], [-84, 1.2]], [[-37.4, 9.6], [-60, 8.4], [-84, 8.2]], [[-38.6, -1.2], [-60, -4], [-84, -5.6]], [[-36.6, 12], [-38.4, -5.4]], [[8.6, 25.6], [15.6, 60], [18, 74]], [[3, 25.8], [17.6, 23.6]]];
  const CRACKS = [[3.4, -9.6, 22], [-2.2, -1.2, 26], [6.6, -7.4, 20], [-7, 6, 18], [-29, 3, 18], [6, 17, 18]];
  function road(city) {
    const N = MAP.points, k = N / MAP.size, paint = new Float32Array(N * N).fill(-9), px = (x) => (x - MAP.x) * k, py = (y) => (MAP.y + MAP.size - y) * k;
    const stamp = (corners) => { // a flat piece of paint with straight sides
      let area = 0; corners.forEach((a, i) => { const b = corners[(i + 1) % corners.length]; area += a[0] * b[1] - b[0] * a[1]; }); if (Math.abs(area) < .02) return; const P = area < 0 ? corners.slice().reverse() : corners;
      const sides = P.map((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 1e-4 ? null : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, a]; }).filter(Boolean);
      const xs = P.map((a) => a[0]), ys = P.map((a) => a[1]), m = .6;
      for (let j = Math.max(0, Math.floor(py(Math.max(...ys) + m))); j <= Math.min(N - 1, py(Math.min(...ys) - m)); j++) for (let i = Math.max(0, Math.floor(px(Math.min(...xs) - m))); i <= Math.min(N - 1, px(Math.max(...xs) + m)); i++) {
        const x = MAP.x + (i + .5) / k, y = MAP.y + MAP.size - (j + .5) / k; let d = 9; for (const [nx, ny, a] of sides) d = Math.min(d, (x - a[0]) * nx + (y - a[1]) * ny); if (d > paint[j * N + i]) paint[j * N + i] = d; }
    };
    const cut = (P, nx, ny, c) => { const out = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], da = a[0] * nx + a[1] * ny - c, db = b[0] * nx + b[1] * ny - c; if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return out; };
    for (const { corners, way } of CROSSINGS) { const t = way * Math.PI / 180, nx = -Math.sin(t), ny = Math.cos(t), ds = corners.map((c) => c[0] * nx + c[1] * ny); for (let c = Math.min(...ds); c < Math.max(...ds); c += .9) { let P = cut(corners, nx, ny, c); P = P.length ? cut(P, -nx, -ny, -(c + .47)) : P; if (P.length > 2) stamp(P); } }
    for (const l of LINES) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d * .09, ny = (b[0] - a[0]) / d * .09; stamp([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); }
    seed = 55; const near = (list, reach, use) => { for (let s = 1; s < list.length; s++) { const [a, b] = [list[s - 1], list[s]], l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-6; for (let j = Math.max(0, Math.floor(py(Math.max(a[1], b[1]) + reach))); j <= Math.min(N - 1, py(Math.min(a[1], b[1]) - reach)); j++) for (let i = Math.max(0, Math.floor(px(Math.min(a[0], b[0]) - reach))); i <= Math.min(N - 1, px(Math.max(a[0], b[0]) + reach)); i++) { const x = MAP.x + (i + .5) / k, y = MAP.y + MAP.size - (j + .5) / k, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l2)); use(j * N + i, Math.hypot(x - a[0] - (b[0] - a[0]) * t, y - a[1] - (b[1] - a[1]) * t)); } } };
    for (let [x, y, n] of CRACKS) { let a = random() * 6.3; const l = [[x, y]]; for (let i = 0; i < n; i++) { a += between(-.9, .9); x += Math.cos(a) * between(.1, .34); y += Math.sin(a) * between(.1, .34); l.push([x, y]); } near(l, .5, (i, d) => { paint[i] = Math.min(paint[i], d - .035); }); }
    // Pavement, by its edge.
    const c = canvasOf(N, N), p = c.getContext('2d', { willReadFrequently: true }); p.fillStyle = '#000'; p.fillRect(0, 0, N, N); p.fillStyle = p.strokeStyle = '#fff'; p.lineWidth = 1; for (const t of city.pavement) { p.beginPath(); t.forEach(([x, y]) => p.lineTo(px(x), py(y))); p.closePath(); p.fill(); p.stroke(); }
    const d = p.getImageData(0, 0, N, N).data, side = new Float32Array(N * N), far = (inside) => { const INF = 1e9, f = new Float32Array(N * N); for (let i = 0; i < N * N; i++) f[i] = (d[i * 4] > 127) === inside ? 0 : INF; const one = (get, set) => { const v = new Int32Array(N), z = new Float32Array(N + 1), h = new Float32Array(N); for (let i = 0; i < N; i++) h[i] = get(i); let kk = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let i = 1; i < N; i++) { let s; for (;;) { const r = v[kk]; s = ((h[i] + i * i) - (h[r] + r * r)) / (2 * i - 2 * r); if (s <= z[kk] && kk > 0) kk--; else break; } if (s <= z[kk]) { v[kk] = i; } else { kk++; v[kk] = i; z[kk] = s; } z[kk + 1] = INF; } kk = 0; for (let i = 0; i < N; i++) { while (z[kk + 1] < i) kk++; set(i, (i - v[kk]) ** 2 + h[v[kk]]); } }; for (let x = 0; x < N; x++) one((y) => f[y * N + x], (y, a) => { f[y * N + x] = a; }); for (let y = 0; y < N; y++) one((x) => f[y * N + x], (x, a) => { f[y * N + x] = a; }); return f; };
    const outside = far(true), inside = far(false); for (let i = 0; i < N * N; i++) side[i] = (Math.sqrt(inside[i]) - Math.sqrt(outside[i])) / k;
    const yellow = new Float32Array(N * N).fill(9); for (const l of city.tactile) near(l, .6, (i, e) => { yellow[i] = Math.min(yellow[i], e); });
    const out = p.createImageData(N, N), o = out.data, byte = (v) => Math.max(0, Math.min(255, Math.round(v))); for (let i = 0; i < N * N; i++) { o[i * 4] = byte(128 + paint[i] * 254); o[i * 4 + 1] = byte(128 + side[i] * 64); o[i * 4 + 2] = byte(128 + (.16 - yellow[i]) * 254); o[i * 4 + 3] = 255; } p.putImageData(out, 0, 0); return c;
  }

  // ---- Marks of a wide brush on the road, 6 metres that repeat: lighter ones (red), darker ones (green) and short dashes
  // (blue). A little soft here; the game cuts them off halfway, which gives a clean edge at any distance.
  function marks() {
    seed = 21; const N = 1024, M = N / 6, out = canvasOf(N, N), o = out.getContext('2d'); o.fillStyle = '#000'; o.fillRect(0, 0, N, N); o.globalCompositeOperation = 'lighter';
    for (const [colour, n, long, wide, ends] of [['#ff0000', 34, [.5, 1.7], [.10, .26], .16], ['#00ff00', 20, [.3, 1.3], [.08, .24], .16], ['#0000ff', 60, [.10, .5], [.018, .05], .3]]) {
      const c = canvasOf(N, N), p = c.getContext('2d'); p.fillStyle = colour;
      for (let i = 0; i < n; i++) {
        const x = random() * N, y = random() * N, l = between(...long) * M, w = between(...wide) * M, lean = between(-.03, .03), k = Math.max(2, Math.round(w / 9)), a = [], b = [];
        for (let j = 0; j <= k; j++) { a.push([-l / 2 + (j % 2 ? 1 : 0) * l * ends * random() + random() * 6, -w / 2 + w * j / k]); b.push([l / 2 - (j % 2 ? 0 : 1) * l * ends * random() - random() * 6, -w / 2 + w * j / k]); }
        for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { p.save(); p.translate(x + dx, y + dy); p.rotate(lean); p.beginPath(); a.forEach((v) => p.lineTo(...v)); b.reverse().forEach((v) => p.lineTo(...v)); b.reverse(); p.fill(); p.restore(); }
      }
      o.filter = 'blur(1.6px)'; o.drawImage(c, 0, 0);
    }
    return out;
  }

  // ---- Strokes that repeat: how each one pushes what is under it aside (red, green), and how light it is (blue).
  function strokes() { seed = 21; const N = 512, c = canvasOf(N, N), p = c.getContext('2d'); p.fillStyle = 'rgb(128,128,128)'; p.fillRect(0, 0, N, N); for (const [n, long, wide] of [[230, [60, 150], [18, 44]], [150, [34, 90], [9, 22]], [46, [18, 44], [4, 9]]]) for (let i = 0; i < n; i++) { const x = random() * N, y = random() * N, l = between(...long), w = between(...wide), a = pick([-.10, 0, .06, 0, UP, -.5]) + between(-.06, .06), col = [random() * 255, random() * 255, 128 + between(-110, 110)], s = seed; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (Math.abs(x + dx - N / 2) > N * .72 || Math.abs(y + dy - N / 2) > N * .72) continue; seed = s; dab(p, x + dx, y + dy, l, w, a, col, 1, .10); } } return c; }

  // ---- The pole, 1.0 m wide and 2.0 m high in the game, with its foot at the bottom. 520 points to a metre.
  function pole() {
    seed = 31; const K = 520, c = canvasOf(1.0 * K, 2.0 * K), p = c.getContext('2d'); p.translate(c.width / 2, c.height - .06 * K);
    p.fillStyle = css('#0b0820', .72); p.beginPath(); p.ellipse(26, 4, 200, 20, 0, 0, 7); p.fill(); p.fillStyle = css(PINK, .5); p.beginPath(); p.ellipse(-20, 14, 170, 10, .02, .3, 2.7); p.fill(); p.fillStyle = css('#0b0820', .9); p.beginPath(); p.ellipse(6, 4, 150, 15, 0, 0, 7); p.fill();
    const beam = (list, base, colours, n, angle) => { const s = new Path2D(); list.forEach(([x, y]) => s.lineTo(x, y)); s.closePath(); p.save(); p.clip(s); p.fillStyle = css(base); p.fillRect(-300, -1000, 600, 1100); const xs = list.map((v) => v[0]), ys = list.map((v) => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); for (let i = 0; i < n; i++) { const x = random(); dab(p, x0 + (x1 - x0) * x, between(y0, y1), between(40, 150), between(8, 22), angle + between(-.05, .05), colours[Math.min(colours.length - 1, Math.floor(x * colours.length + between(-.4, .4)))] || colours[0], .85); } };
    beam([[-39, -985], [39, -985], [41, -10], [-41, -10]], '#54479a', ['#a89ae0', '#7f70c2', '#6455a8', '#4a3d8c', '#362b70', '#251d54'], 190, UP);
    const dim = p.createLinearGradient(0, -985, 0, -480); dim.addColorStop(0, css('#120c30', .82)); dim.addColorStop(.6, css('#120c30', .66)); dim.addColorStop(1, css('#120c30', 0)); p.fillStyle = dim; p.fillRect(-60, -985, 120, 520);
    p.fillStyle = css('#ff5fb0', .9); p.fillRect(-41, -985, 6, 975); p.fillStyle = css('#46e0ff', .9); p.fillRect(35, -985, 6, 975);
    p.save(); p.beginPath(); p.translate(0, -96); p.rect(-44, -300, 88, 132); p.clip(); p.fillStyle = '#ffc81f'; p.fillRect(-44, -300, 88, 132); p.fillStyle = '#1b1440'; for (let i = -4; i < 8; i++) { p.beginPath(); p.moveTo(-44, -300 + i * 44); p.lineTo(44, -350 + i * 44); p.lineTo(44, -328 + i * 44); p.lineTo(-44, -278 + i * 44); p.fill(); } for (let i = 0; i < 16; i++) dab(p, between(-40, 40), between(-300, -168), between(20, 50), between(4, 12), -.5, pick(['#ff9c1f', '#ffe27a', '#8375c6']), .6, .4); p.restore();
    for (const [x, y, w, h, a, col] of [[-6, -492, 70, 46, -.12, '#fff3dc'], [-6, -492, 48, 16, -.12, '#e8202c'], [12, -444, 46, 40, .16, '#45e08c'], [12, -444, 22, 18, .16, '#12305a'], [-10, -222, 46, 58, .08, '#36dcff'], [-10, -228, 28, 22, .08, '#ffffff']]) dab(p, x, y, w, h, a, col, 1, .1);
    for (let i = 0; i < 18; i++) dab(p, between(-38, 38), between(-90, -12), between(10, 44), between(5, 14), UP, pick(['#8f3d22', '#b5562a', '#5a1f2a']), .85, .4); spots(p, 40, -160, 6, 40, 11, Math.PI, '#1b1440', .45); p.restore();
    beam([[-120, -34], [112, -36], [128, 0], [-132, 2]], '#54479a', ['#b9adea', '#7f70c2', '#5a4ca0', '#362b70'], 46, 0); p.restore(); p.fillStyle = '#1d1546'; p.fillRect(-132, 0, 260, 12);
    for (const x of [-92, -62, 58, 88]) { p.fillStyle = '#1b1440'; p.beginPath(); p.ellipse(x, -17, 11, 8, 0, 0, 7); p.fill(); p.fillStyle = '#fff3dc'; p.beginPath(); p.ellipse(x - 2, -21, 6, 4, 0, 0, 7); p.fill(); }
    return c;
  }
  // ---- The round tower of 109, unrolled. Its flat strips are taken together, so the sign runs on over them.
  let tower;
  const ROUND = (city) => {
    if (tower) return tower;
    const strips = city.walls.filter((w) => w.b === '7682d8' && w.L > 2.3 && w.L < 2.5 && w.h[1] > 46), R = 2.42 / 2 / Math.tan(Math.PI / 15);
    let cx = 0, cy = 0; for (const w of strips) { const a = w.polys[0].slice(0, -1), x = a.reduce((s, c) => s + c[0], 0) / a.length, y = a.reduce((s, c) => s + c[1], 0) / a.length; cx += (x - w.n[0] * R) / strips.length; cy += (y - w.n[1] * R) / strips.length; }
    tower = { key: 'tower', cx, cy, R, of(w, c) { if (w.b !== '7682d8') return 0; const x = c[0] - cx, y = c[1] - cy, d = Math.hypot(x, y); return d < R * 1.08 && d > R * .9 && (x * w.n[0] + y * w.n[1]) > R * .85 ? 14 - Math.atan2(-y, x) * R : 0; } };
    return tower;
  };
  // ---- Things the city model leaves out.
  const EXTRA = [
    // The gate of Center-gai, whose main street has been called Basketball Street since 2011.
    { key: 'gate', seed: 2, wide: 11.6, low: 0, high: 9, ppm: 24, see: true, line: [[[-38.8, 31.2], [-28.6, 36.6]]], paint: (w) => {
      for (const u of [.2, w - .9]) { fill(u, 0, .7, 6.4, '#3a2f86'); fill(u + .08, 0, .2, 6.4, '#ff5fb0'); for (let v = .6; v < 6; v += .9) fill(u - .1, v, .9, .22, '#ffd23f'); }
      const arc = (v, thick, c) => { q.strokeStyle = css(c); q.lineWidth = thick * S; q.beginPath(); q.moveTo(X(.3), Y(v)); q.quadraticCurveTo(X(w / 2), Y(v + 3.4), X(w - .3), Y(v)); q.stroke(); };
      arc(5.6, 2.1, '#1a1450'); arc(6.5, .28, '#ff3f9f'); arc(4.7, .28, '#36dcff');
      const letters = [...'バスケットボールストリート'], n = letters.length; q.fillStyle = '#fff6d8'; q.font = `900 ${.98 * S}px ${JP}`; q.textAlign = 'center'; q.textBaseline = 'middle';
      letters.forEach((l, i) => { const t = .07 + .86 * i / (n - 1), u = .3 + (w - .6) * t, v = 5.6 + 6.8 * t * (1 - t), a = -Math.atan2(6.8 * (1 - 2 * t), w - .6); q.save(); q.translate(X(u), Y(v)); q.rotate(a); q.scale(.8, 1.15); q.fillText(l, 0, 0); q.restore(); });
      sign(w / 2 - 2.6, 4.4, 5.2, 1.5, { bg: '#ff3f7a', words: 'センター街', edge: '#ffe26a' });
    } },
    { key: 'tower', seed: 1, wide: 28, low: 0, high: 51, ppm: 9, paint: (w) => {
      wall(0, 0, w, 51, ['#5b4f9c', '#8377c4', '#aca2e2']); const f = q.createLinearGradient(0, 0, w * S, 0); f.addColorStop(0, css('#120c34', .7)); f.addColorStop(.45, css('#120c34', .1)); f.addColorStop(1, css('#120c34', .7)); q.fillStyle = f; q.fillRect(0, 0, w * S, 51 * S);
      for (let v = 6; v < 44; v += 1.9) fill(0, v, w, .16, '#4a3f86', .6);
      sign(8.4, 44.2, 11.2, 5.8, { fg: '#ff2f7a', words: '108', font: FAT, size: 5.8, glow: 1 }); sign(8.6, 40.6, 10.8, 2.4, { fg: WHITE, words: 'SHIBUYA', font: FAT, size: 2.2, glow: .8 });
      sign(9, 21, 10, 13, { draw: (p, W, H) => night(p, W, H, ['SLAM', 'DUCK'], ['#ff4fb8', '#7a3cff', '#18c5ff']), glow: .9 }); shop(0, 0, w, 6);
    } },
  ];
  // Traffic lights and street lamps: thin dark pieces ([from, to, how thick]) and round lights ([where, how big, how far it glows, colour]).
  const STICKS = [], BEACONS = [];
  { const [cx, cy] = [4.6, -6.4]; // seen from about here
    const post = (x, y, h) => STICKS.push([[x, y, 0], [x, y, h], .2]);
    const signals = (x, y, tx, ty, go) => { // a post with an arm reaching over the road, three lights across, and the walking sign below
      const d = Math.hypot(tx, ty), ax = tx / d, ay = ty / d, e = Math.hypot(cx - x, cy - y), sx = (cy - y) / e * -1, sy = (cx - x) / e; post(x, y, 6); STICKS.push([[x, y, 5.8], [x + ax * 2.6, y + ay * 2.6, 5.9], .14]);
      const mx = x + ax * 3.3, my = y + ay * 3.3; STICKS.push([[mx - sx * .85, my - sy * .85, 5.75], [mx + sx * .85, my + sy * .85, 5.75], .62]); [['#2bd98a', -1], ['#ffc02a', 0], ['#ff3346', 1]].forEach(([c, i]) => { const on = go ? i === -1 : i === 1; BEACONS.push([[mx + sx * .52 * i, my + sy * .52 * i, 5.75], .2, on ? 1.7 : 0, on ? c : '#2a2350']); });
      STICKS.push([[x, y, 2.5], [x, y, 3.5], .5]); BEACONS.push([[x, y, go ? 3.22 : 2.76], .19, .9, go ? '#ff3346' : '#2bd98a']); };
    signals(-27, 12.2, 1, -1, 0); signals(-13.4, 13, -1, -.6, 0); signals(4.6, 21, 1, -.6, 0); signals(17, 9.4, -1, -.3, 0); signals(-23.4, -10.6, .4, 1, 0); signals(15, -15, -1, .2, 0);
    for (const [x, y, tx, ty] of [[-31, 13.6, 1, 0], [-9, 17.8, 0, -1], [18.6, 13, -1, 0], [-26, -8.6, 1, .4], [-42.5, 15, .2, -1], [-58, 13.4, .1, -1], [8, 34, 1, 0], [11.6, 52, 1, 0], [-1, 40, 1, 0], [-28, -17, .8, .3]]) { STICKS.push([[x, y, 0], [x, y, 9], .22], [[x, y, 9], [x + tx * 2, y + ty * 2, 9.6], .16]); BEACONS.push([[x + tx * 2.2, y + ty * 2.2, 9.5], .34, 2.6, '#ffe6b0']); }
    for (let i = 0; i < 5; i++) BEACONS.push([[-41.5 - i * 6.4, 35.5 + i * 8.6, 5.4], .24, 1.2, i % 2 ? '#ff7ac8' : '#ffe6b0']); // the lamps up Center-gai
  }
  const use = (n) => { seed = n; };
  return { STICKS, BEACONS, WALLS, SCREENS, EXTRA, ROUND, MAP, surface, sign, fill, wall, windows, shop, lamps, shine, dabs, kengo, night, plain, road, marks, strokes, pole, use, canvasOf, css, blend, stroke, spots, dab, cat, X, Y, colours: { PINK, CYAN, YELLOW, RED, GREEN, VIOLET, WARM, CREAM, WHITE, INK, DARK, PALE }, fonts: { JP, FAT, HELV }, ctx: () => [q, S] };
})();
