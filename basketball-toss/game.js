// The game: swipe the ball into the net.
// Sizes are in metres and seconds. x is right, y is up, and further away is a smaller z.

(() => {
  // ---- Things to tune.
  const BALL = .13;                                         // radius
  const RIM = { y: 1.80, z: -3.72, r: .27, tube: .017 };
  const BOARD = { y: 2.19, z: -4.09, wide: .80, high: .54, deep: .05 }; // half sizes, except deep
  const SQUARE = [0, .02, .31, .235];                       // the painted square: middle and half sizes, from the board's middle
  const SPOT = [0, BALL, -1.72];                            // where the ball waits
  const ZOOM = 1.5;
  // You stand 3.72 m from the hoop and can walk a little way round it, and get lower or higher.
  const LOOK = { pan: .62, low: .35, high: 1.5, usual: .8, quick: 1.2 }; // pan: how far round, in radians; quick: how fast the street follows a finger
  // After every ball that goes in you walk to a new spot: always a step further back, until you have taken them all, and
  // further round the hoop as you go. A miss takes you back to the start.
  const WALK = {
    step: .50, steps: 10, loose: .15, // in metres; loose is how much a spot can be off, so they are never quite the same
    round: [.40, .62],                // at the first spots and the last, as LOOK.pan
    wait: .5, sorry: .8, // time to see the ball go in, or miss, before you leave
    dribble: 1.9,
  };
  const GRAVITY = 11;
  const SWIPE = {
    good: 2.2,       // the best speed, in screen heights a second
    least: .5,       // slower than this is not a throw
    far: [.05, .36], // how much a speed that is off moves the landing spot: a little at first, then quickly more
    side: [.09, .20], // the same for each 10 degrees off to the side
    high: 2.28,      // how high a good throw goes
    higher: .30,     // and how much higher for each metre you stand further back
    // The game helps your aim. How much being off counts: at first, and more after each shot in a row, up to this many.
    strict: 1.2, stricter: .5, until: 20,
  };
  const POLE_Z = Street.POLE.z;
  const DRAWINGS = 12; // new drawings a second. The ball flies smoothly, but it is only redrawn this often, as in the films.

  const canvas = document.getElementById('court'), said = document.getElementById('said');
  const look = Look.start(canvas);
  if (!look) { document.getElementById('sorry').hidden = false; canvas.hidden = document.getElementById('sound').hidden = true; return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), street = Street.start(look);

  // ---- Small sums.
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const long = (a) => Math.hypot(a[0], a[1], a[2]);
  const unit = (a) => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // Turning is kept as a quaternion.
  function turned(q, w, dt) {
    const a = long(w) * dt;
    if (a < 1e-6) return q;
    const n = unit(w), s = Math.sin(a / 2), [x, y, z, k] = [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)], [X, Y, Z, K] = q;
    const r = [k * X + x * K + y * Z - z * Y, k * Y - x * Z + y * K + z * X, k * Z + x * Y - y * X + z * K, k * K - x * X - y * Y - z * Z], l = Math.hypot(...r);
    return r.map((v) => v / l);
  }
  // As a grid of numbers that takes a direction in the world to a place on the ball.
  const grid = ([x, y, z, w]) => [
    1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
    2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
    2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];

  // ---- The screen.
  let width = 1, height = 1, dpr = 1, lens = [1, ZOOM], stale = true;
  function fit() {
    width = canvas.clientWidth || 1; height = canvas.clientHeight || 1; dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    look.size(canvas.width, canvas.height);
    street.size(canvas.width, canvas.height);
    lens = [ZOOM * height / width, ZOOM]; stale = true;
  }

  // ---- Where you stand. pan is how far round the hoop you are, to the right; lift is how high your eyes are; back is how
  // much further from the hoop you are than at the first spot.
  // Things near you, like the ball in your hand and the notes, are kept as if you stood straight in front of the hoop.
  // away turns a direction from there to where you really are, world does the same with a place at the hoop, and beside with
  // a place near you.
  let pan = 0, lift = LOOK.usual, back = 0, eye, right, upward, ahead, turning, sin = 0, cos = 1;
  const away = (v) => [v[0] * cos + v[2] * sin, v[1], v[2] * cos - v[0] * sin];
  const world = (p) => { const r = away([p[0], p[1], p[2] - RIM.z]); return [r[0], r[1], r[2] + RIM.z]; };
  const beside = (p) => world([p[0], p[1], p[2] + back]);
  // How far to look up or down, so that the hoop and the ball both stay on the screen.
  const middle = (h) => (Math.atan2(RIM.y - h, back - RIM.z) + Math.atan2(BALL - h, -SPOT[2])) / 2, level = middle(LOOK.usual);
  function stand() {
    sin = Math.sin(pan); cos = Math.cos(pan); eye = beside([0, lift, 0]);
    const p = middle(lift) - level, c = Math.cos(p), s = Math.sin(p);
    right = away([1, 0, 0]); upward = away([0, c, s]); ahead = away([0, s, -c]);
    turning = [0, 1, 2].flatMap((i) => [right[i], upward[i], -ahead[i]]);
  }
  stand();
  // Where a point in the world is on the screen, and how big a metre is there.
  function onScreen(p) {
    const v = less(p, eye), m = ZOOM * height / 2 / Math.max(.05, dot(v, ahead));
    return { x: width / 2 + dot(v, right) * m, y: height / 2 - dot(v, upward) * m, metre: m };
  }

  // ---- The net: knots joined by cords, hanging from the rim.
  const AROUND = 12, ROWS = [[0, .27], [.085, .232], [.165, .192], [.24, .158], [.31, .134], [.375, .124]];
  const knots = [], strings = [];
  ROWS.forEach(([down, r], row) => {
    for (let i = 0; i < AROUND; i++) {
      const a = (i + (row % 2) * .5) / AROUND * Math.PI * 2, p = [Math.cos(a) * r, RIM.y - .012 - down, RIM.z + Math.sin(a) * r];
      knots.push({ row, p, was: p.slice(), home: p.slice() });
    }
  });
  for (let row = 0; row < ROWS.length - 1; row++) for (let i = 0; i < AROUND; i++) for (const j of row % 2 ? [i, i + 1] : [i, i + AROUND - 1]) {
    const a = knots[row * AROUND + i], b = knots[(row + 1) * AROUND + j % AROUND];
    strings.push({ a, b, rest: long(less(a.home, b.home)) * 1.02, chance: Math.random() });
  }
  let netMoves = 1;
  // This runs very often, so it changes the numbers in place instead of making new ones.
  function moveNet(dt, balls) {
    if (!balls.length && netMoves < 1e-5 && Math.abs(bend) < 1e-4) return;
    netMoves = 0;
    for (const k of knots) {
      const p = k.p, w = k.was, h = k.home;
      if (!k.row) { p[1] = h[1] + bend * (.5 + (h[2] - RIM.z) / RIM.r * .5); continue; }
      let moved = 0;
      for (let i = 0; i < 3; i++) {
        const v = (p[i] - w[i]) * .966;
        w[i] = p[i]; p[i] += v; p[i] += (h[i] - p[i]) * .020; // the cord is a little stiff, so it keeps its shape
        moved += Math.abs(v);
      }
      p[1] -= GRAVITY * .35 * dt * dt;
      for (const b of balls) {
        const x = p[0] - b.p[0], y = p[1] - b.p[1], z = p[2] - b.p[2], l = Math.sqrt(x * x + y * y + z * z) || 1, r = BALL + .010;
        if (l < r) { p[0] = b.p[0] + x / l * r; p[1] = b.p[1] + y / l * r + b.v[1] * dt * .35; p[2] = b.p[2] + z / l * r; }
      }
      if (moved > netMoves) netMoves = moved;
    }
    for (let n = 0; n < 5; n++) for (const s of strings) {
      const a = s.a.p, b = s.b.p, x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.sqrt(x * x + y * y + z * z) || 1;
      let off = (l - s.rest) / l * (l > s.rest ? 1 : .25);
      if (s.a.row) { off *= .5; a[0] += x * off; a[1] += y * off; a[2] += z * off; }
      b[0] -= x * off; b[1] -= y * off; b[2] -= z * off;
    }
  }
  // The end of the net whips up as the ball leaves it.
  function flick(speed) { for (const k of knots) if (k.row > 1) { const a = k.row / 5; k.was[1] -= .015 * a * speed; k.was[0] += (Math.random() - .5) * .012 * a; k.was[2] += (Math.random() - .5) * .012 * a; } }

  // ---- The rim gives a little when it is hit.
  let bend = 0, bending = 0, shock = 0;

  // ---- Pen marks: words and lines that write themselves, stay a moment and go again. They turn with you, except the
  // fixed ones, which belong to the hoop.
  let marks = [];
  function scribble(strokes, { at, tilt = 0, colour = 2, thick = .0062, write = .28, stay = .8, wait = 0, flat = 1, wobble = 1.7, fixed = false, near = false, name = '' }) {
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const lines = strokes.map((l) => l.map(([x, y]) => [at[0] + (x * c + y * s), at[1] + (x * s - y * c) * flat, at[2]]));
    marks.push({ lines, all: lines.reduce((n, l) => n + l.length - 1, 0), age: -wait, write, stay, colour, thick, wobble, fixed, near, name });
  }
  // Words at the hoop are written bigger when you stand further back, so they stay easy to read.
  const bigger = () => { const k = (back - RIM.z) / -RIM.z; return k > 1 ? k ** .7 : k; };
  function say(text, side) {
    marks = marks.filter((m) => m.name !== 'word' + side);
    // A long word comes closer to the net and gets narrower letters, so all of it fits on a phone.
    const k = bigger(), room = width / 2 / onScreen([0, 1.5, RIM.z]).metre - .10, usual = Paint.word(text, .150 * k, .094 * k, .029 * k);
    const from = Math.max(.34, Math.min(.47, room - usual.wide)), s = k * Math.min(1, (room - from) / usual.wide), letters = Paint.word(text, .150 * k, .094 * s, .029 * s);
    scribble(letters, { at: [side > 0 ? from : -from - letters.wide, side > 0 ? 1.44 : 1.54, RIM.z], tilt: side > 0 ? .14 : -.12, thick: .0100 * k, name: 'word' + side, wait: .05 });
  }
  // The long ones go on two lines, under the net, where a phone has room for them. They are printed twice, pink and then
  // white or yellow, and the two don't quite line up.
  function shout(first, second, ink, indent) {
    marks = marks.filter((m) => m.name !== 'shout');
    const k = bigger(), left = -Math.max(first.wide, indent * k + second.wide) / 2;
    for (const [colour, x, y, z] of [[4, .014, -.012, -.02], [ink, 0, 0, 0]]) {
      const options = { tilt: .07, colour, wobble: .22, name: 'shout' };
      scribble(first, { ...options, at: [left + .02 + x, 1.235 + y, RIM.z + z], thick: first.thick * k, write: .20, stay: 1.25 });
      scribble(second, { ...options, at: [left + indent * k + x, 1.235 - first.down * k + y, RIM.z + z], thick: second.thick * k, write: .34, stay: 1.0, wait: .16 });
    }
  }
  const line = (text, high, wide, gap, thick, down) => { const k = bigger(); return Object.assign(Paint.word(text, high * k, wide * k, gap * k), { thick, down }); };
  const sayAirball = () => shout(line('HOLY', .145, .098, .030, .0105, .205), line('AIRBALL', .225, .148, .042, .0155), 3, 0);
  const sayCurry = () => shout(line('CURRY', .195, .130, .038, .0140, .260), line('WHO?', .195, .130, .038, .0140), 2, .20);
  // Not every time, or it stops being special: at five in a row, ten in a row and so on, and for some of the clean shots
  // from far away.
  const special = (clean) => row % 5 === 0 || (clean && back > 2.2 && Math.random() < .25);
  // Short lines bursting away from a point.
  function sparks(at, from, to, n, reach, gap, options) {
    const lines = [];
    for (let i = 0; i < n; i++) {
      const a = from + (to - from) * (n > 1 ? i / (n - 1) : 0) + (Math.random() - .5) * .16, far = reach * (.65 + Math.random() * .7);
      lines.push([[Math.cos(a) * gap, -Math.sin(a) * gap], [Math.cos(a + .05) * (gap + far * .5), -Math.sin(a + .05) * (gap + far * .5)], [Math.cos(a) * (gap + far), -Math.sin(a) * (gap + far)]]);
    }
    scribble(lines, { at, write: .12, stay: .22, fixed: true, ...options });
  }
  // Until somebody throws, a note shows how.
  function hint() {
    const z = SPOT[2], letters = Paint.word('SWIPE UP', .058, .036, .012);
    scribble(letters, { at: [.055, .50, z], tilt: .10, thick: .0036, stay: 1e9, write: .7, wait: .9, near: true, name: 'hint' });
    scribble([Paint.curve([[0, 0], [-.018, -.07], [-.012, -.15], [.012, -.225]]), [[-.030, -.185], [.012, -.228], [.034, -.172]]], { at: [0, .40, z], thick: .0036, stay: 1e9, write: .35, wait: .55, near: true, name: 'hint' });
  }

  // After the first throw, another note says that you can look around, until you do.
  let looked = false, thrown = 0;
  function hintLook() {
    const z = SPOT[2], letters = Paint.word('LOOK AROUND', .058, .036, .012);
    scribble(letters, { at: [-letters.wide / 2, .53, z], tilt: .04, thick: .0036, stay: 1e9, write: .7, wait: .9, near: true, name: 'look' });
    scribble([Paint.curve([[-.20, 0], [-.07, .024], [.07, .024], [.20, 0]]), [[-.158, -.028], [-.202, -.002], [-.150, .038]], [[.158, -.028], [.202, -.002], [.150, .038]]], { at: [0, .425, z], thick: .0038, stay: 1e9, write: .4, wait: 1.5, near: true, name: 'look' });
  }
  const wipe = (name) => marks.forEach((m) => { if (m.name === name) { m.stay = 0; m.write = Math.min(m.write, .2); m.age = Math.max(m.age, m.write); } });

  // ---- The balls. One waits in front of you; the others are on their way.
  let hand, flying = [], row = 0, shown = 0, sprayed = 0, wiped = 0;
  const newBall = (from, q) => ({ p: from, v: [0, 0, 0], w: [0, 0, 0], q, coming: 0, gone: 0, landed: 0, seed: Math.random() * 99, pull: [0, 1, 0, 0] });
  // The turn that puts the name in front of you, leaning up to the right.
  function facing(lean) {
    const Z = unit(less([0, LOOK.usual, 0], SPOT)), X = unit(cross([0, 1, 0], Z)), Y = cross(Z, X), c = Math.cos(lean), s = Math.sin(lean);
    const to = [add(X.map((v) => v * c), Y, s), add(Y.map((v) => v * c), X, -s), Z];   // where on the screen: right, up, towards you
    const of = [[0, 0, -1], [-.9304, .3665, 0], [.3665, .9304, 0]];                    // the same three on the ball, as in look.js
    const m = (i, j) => to[0][i] * of[0][j] + to[1][i] * of[1][j] + to[2][i] * of[2][j];
    // The turn as a quaternion, starting from its largest part so it never divides by nearly nothing.
    const [a, b, d] = [m(0, 0), m(1, 1), m(2, 2)], parts = [1 + a - b - d, 1 - a + b - d, 1 - a - b + d, 1 + a + b + d], k = parts.indexOf(Math.max(...parts)), r = 2 * Math.sqrt(parts[k]);
    const x = m(2, 1) - m(1, 2), y = m(0, 2) - m(2, 0), z = m(1, 0) - m(0, 1), xy = m(0, 1) + m(1, 0), xz = m(0, 2) + m(2, 0), yz = m(1, 2) + m(2, 1);
    return [[r / 4, xy / r, xz / r, x / r], [xy / r, r / 4, yz / r, y / r], [xz / r, yz / r, r / 4, z / r], [x / r, y / r, z / r, r / 4]][k];
  }
  let coming = 0;
  const FAR = -.62; // where it starts rolling from
  function nextBall() {
    clearTimeout(coming);
    // It is turned back by as much as it will roll, so it stops with the name facing you.
    hand = newBall([0, BALL, FAR], turned(facing(.10 + Math.random() * .30), [1, 0, 0], (FAR - SPOT[2]) / BALL));
    hand.coming = .42;
  }

  function hit(b, n, speed, bounce, what) {
    b.v = add(b.v, n, -(1 + bounce) * dot(b.v, n));
    b.w = add(b.w.map((x) => x * .7), cross(n, b.v), 2.2);
    b.brushed = true; // however softly
    if (speed < .7) return;
    const at = add(b.p, n, -BALL);
    if (what === 'rim') {
      b.touched = true; Sound.rim(speed); bending -= speed * .55; shock = Math.max(shock, clamp(speed * .16, 0, .8));
      if (!b.clanked) { b.clanked = true; const a = Math.atan2(n[1], n[0]); sparks([at[0], at[1], RIM.z + .3], a - .9, a + .9, 5, .10, .07, {}); if (speed > 1.6) b.bonk = dot(less(at, [0, 0, RIM.z]), right) >= 0 ? 1 : -1; }
    } else if (what === 'board') {
      b.touched = true; Sound.board(speed); shock = Math.max(shock, clamp(speed * .10, 0, .5));
      if (!b.banged) { b.banged = true; sparks([at[0], at[1], BOARD.z + .02], .2, 5.6, 7, .09, .16, { colour: 3 }); }
    } else Sound.rim(speed * .6);
  }

  function moveBall(b, dt) {
    const before = b.p[1];
    b.v[1] -= GRAVITY * dt;
    b.p = add(b.p, b.v, dt);
    b.q = turned(b.q, b.w, dt);

    // The rim: the nearest point on the ring.
    const x = b.p[0], z = b.p[2] - RIM.z, out = Math.hypot(x, z) || 1e-6;
    let d = [x - x / out * RIM.r, b.p[1] - RIM.y, z - z / out * RIM.r], l = long(d);
    if (l < BALL + RIM.tube) { const n = unit(d), s = -dot(b.v, n); b.p = add(b.p, n, BALL + RIM.tube - l); if (s > 0) hit(b, n, s, .48, 'rim'); }
    // The arm that holds it.
    const arm = [clamp(b.p[0], -.06, .06), RIM.y, clamp(b.p[2], BOARD.z, RIM.z - RIM.r)];
    d = less(b.p, arm); l = long(d);
    if (l < BALL + .02) { const n = unit(d), s = -dot(b.v, n); b.p = add(b.p, n, BALL + .02 - l); if (s > 0) hit(b, n, s, .4, 'rim'); }
    // The board.
    const near = [clamp(b.p[0], -BOARD.wide, BOARD.wide), clamp(b.p[1], BOARD.y - BOARD.high, BOARD.y + BOARD.high), clamp(b.p[2], BOARD.z - BOARD.deep, BOARD.z)];
    d = less(b.p, near); l = long(d);
    if (l < BALL) { const n = l > 1e-6 ? unit(d) : [0, 0, 1], s = -dot(b.v, n); b.p = add(b.p, n, BALL - l); if (s > 0) hit(b, n, s, .60, 'board'); }

    // The pole behind it, for a ball that rolls under the board.
    if (b.p[1] < BOARD.y) { d = [b.p[0], 0, b.p[2] - POLE_Z]; l = long(d); if (l < BALL + .08) { const n = l > 1e-6 ? unit(d) : [0, 0, 1], s = -dot(b.v, n); b.p = add(b.p, n, BALL + .08 - l); if (s > 0) hit(b, n, s, .5, 'pole'); } }

    // Down through the ring: it's in.
    if (!b.scored && before >= RIM.y && b.p[1] < RIM.y && Math.hypot(b.p[0], b.p[2] - RIM.z) < RIM.r) {
      b.scored = true; row += 1; Scores.made(row); sprayed = 0; wiped = 0; shown = row;
      if (special(!b.touched)) sayCurry(); else say(b.touched ? 'AYEEE!' : 'SWISH!', -1);
      Sound.swish(!b.touched); street.watch('in');
      sparks([.23, 1.46, RIM.z], -.75, .30, 3, .08, .03, { wait: .02, fixed: false }); sparks([-.23, 1.46, RIM.z], 2.84, 3.9, 3, .08, .03, { wait: .02, fixed: false });
      said.textContent = row === 1 ? 'It’s in.' : `It’s in. ${row} in a row.`;
      if (navigator.vibrate) navigator.vibrate(12);
      if (b.here === here && !due) due = WALK.wait;
    }
    if (b.bonk && (b.scored || b.p[1] < RIM.y - .05)) { if (!b.scored) say('BRICKED!', b.bonk); b.bonk = 0; }
    // It has come down past the rim and the board and touched neither.
    if (!b.scored && !b.brushed && !b.airball && b.v[1] < 0 && b.p[1] < BOARD.y - BOARD.high - BALL) { b.airball = true; sayAirball(); street.watch('out'); }
    // The net slows it down and gathers it in.
    const end = RIM.y - .40;
    if (b.scored && !b.through) {
      const k = 1 - Math.exp(-7 * dt);
      b.v = [b.v[0] * (1 - k) - b.p[0] * 14 * dt, b.v[1], b.v[2] * (1 - k) - (b.p[2] - RIM.z) * 14 * dt];
      if (b.v[1] < -2.1) b.v[1] += (-2.1 - b.v[1]) * (1 - Math.exp(-13 * dt));
      if (b.p[1] < end) { b.through = true; flick(b.touched ? .8 : 1.25); Sound.snap(!b.touched); }
    }
    // The floor.
    if (b.p[1] < BALL) {
      b.p[1] = BALL;
      if (b.v[1] < -.7) Sound.floor(-b.v[1]);
      b.v = [b.v[0] * .82, -b.v[1] > .7 ? -b.v[1] * .60 : 0, b.v[2] * .82];
      b.w = cross([0, 1, 0], b.v).map((k) => k / BALL);
      if (!b.landed) {
        b.landed = .001;
        if (!b.scored) { if (row) { wiped = .001; row = 0; } Scores.missed(); if (made && !due) due = WALK.sorry; said.textContent = b.airball ? 'Holy airball!' : 'Missed.'; }
      }
    }
    if (b.landed) { b.landed += dt; if (b.landed > 1.15) b.gone = Math.min(1, b.gone + dt / .4); }
  }

  // ---- The finger. Low on the screen it takes the ball, which follows it and goes when you let go. Higher up it takes
  // hold of the street instead, and turns it. A sideways pull that starts beside the ball turns the street too.
  let touch = null, looking = null, drift = [0, 0];
  const spot = (e) => ({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  canvas.addEventListener('pointerdown', (e) => {
    if (touch || looking || e.button) return;
    if (!hand) nextBall();
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
    canvas.classList.add('held'); drift = [0, 0];
    if (e.clientY < height * .60) { startLooking(e); return; }
    const b = onScreen(beside(SPOT));
    touch = { id: e.pointerId, start: spot(e), path: [spot(e)], from: hand.p.slice(), unsure: Math.hypot(e.clientX - b.x, e.clientY - b.y) > BALL * b.metre * 1.7 };
    hand.coming = 0; hand.v = [0, 0, 0];
  });
  canvas.addEventListener('pointermove', (e) => {
    if (looking && e.pointerId === looking.id) { lookTo(e); return; }
    if (!touch || e.pointerId !== touch.id) return;
    const seen = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    touch.path.push(...(seen.length ? seen : [e]).map(spot));
    if (touch.path.length > 60) touch.path.splice(0, touch.path.length - 60);
    if (touch.unsure) {
      const x = Math.abs(e.clientX - touch.start.x), y = Math.abs(e.clientY - touch.start.y);
      if (Math.hypot(x, y) < 9) return;
      if (x > y * 1.4) { touch = null; startLooking(e); return; }
      touch.unsure = false;
    }
    // A long swipe lets go by itself.
    if (touch.start.y - e.clientY > height * .42 && swipe(e.timeStamp).up > SWIPE.good * .5) letGo(e.timeStamp);
  });
  const done = (e) => {
    if (looking && e.pointerId === looking.id) { stopLooking(e.timeStamp); return; }
    if (touch && e.pointerId === touch.id) letGo(e.timeStamp);
  };
  canvas.addEventListener('pointerup', done);
  canvas.addEventListener('pointercancel', done);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => { if (!e.target.closest || !e.target.closest('dialog')) e.preventDefault(); }, { passive: false });

  // ---- Looking around. The street moves with the finger. It gets heavy past the last place you can stand and comes
  // back from there, and glides on a little when you let go.
  const heavy = (v, a, b, give) => (v < a ? a - give * (1 - Math.exp((v - a) / give)) : v > b ? b + give * (1 - Math.exp((b - v) / give)) : v);
  const slope = () => (middle(LOOK.high) - middle(LOOK.low)) / (LOOK.high - LOOK.low); // how much more you look down for each metre up
  function startLooking(e) { if (walk) walk.round = false; looking = { id: e.pointerId, from: spot(e), pan, lift, path: [{ ...spot(e), pan, lift }] }; }
  function lookTo(e) {
    const k = LOOK.quick / (ZOOM * height / 2), x = e.clientX - looking.from.x, y = e.clientY - looking.from.y;
    pan = heavy(looking.pan + x * k, -LOOK.pan, LOOK.pan, .10); lift = heavy(looking.lift + y * k / slope(), LOOK.low, LOOK.high, .10);
    looking.path.push({ ...spot(e), pan, lift }); if (looking.path.length > 30) looking.path.shift();
    if (!looked && Math.hypot(x, y) > 24) { looked = true; wipe('look'); }
    stand(); stale = true;
  }
  function stopLooking(now) {
    const p = looking.path, last = p[p.length - 1]; let i = p.length - 1; while (i > 0 && last.t - p[i].t < 80) i--;
    const t = Math.max(8, last.t - p[i].t) / 1000; drift = calm.matches || now - last.t > 60 ? [0, 0] : [clamp((last.pan - p[i].pan) / t, -3, 3), clamp((last.lift - p[i].lift) / t, -4, 4)];
    looking = null; canvas.classList.remove('held');
  }
  // The arrow keys do the same.
  const keys = {}, WAYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  addEventListener('keydown', (e) => { if (!WAYS[e.key] || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return; e.preventDefault(); keys[e.key] = true; if (!looked) { looked = true; wipe('look'); } });
  addEventListener('keyup', (e) => { delete keys[e.key]; });
  addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
  function moveEye(dt) {
    if (looking) return;
    let x = 0, y = 0; for (const k in keys) { x += WAYS[k][0]; y += WAYS[k][1]; }
    if (walk && x) walk.round = false;
    const ease = 1 - Math.exp(-(x || y ? 9 : 5) * dt); drift = [drift[0] + (x * .85 - drift[0]) * ease, drift[1] + (y * 1.3 - drift[1]) * ease];
    const was = [pan, lift]; pan += drift[0] * dt; lift += drift[1] * dt;
    const inPan = clamp(pan, -LOOK.pan, LOOK.pan), inLift = clamp(lift, LOOK.low, LOOK.high), back = 1 - Math.exp(-12 * dt);
    if (inPan !== pan) { drift[0] *= 1 - back; pan += (inPan - pan) * back; if (Math.abs(inPan - pan) < 2e-4) pan = inPan; }
    if (inLift !== lift) { drift[1] *= 1 - back; lift += (inLift - lift) * back; if (Math.abs(inLift - lift) < 2e-4) lift = inLift; }
    if (!x && !y && Math.hypot(...drift) < .004) drift = [0, 0];
    if (was[0] !== pan || was[1] !== lift) { stand(); stale = true; }
  }

  // ---- A new spot after every ball that goes in: some way round the hoop from here, and a step further back.
  // After a miss the row starts again, so you go back to the start; if you are still there you stay, and try again.
  // made is how many you had scored when you came to this spot. here counts the spots, so two balls thrown from the same one
  // only send you on once. You keep facing the hoop on the way, and dribble. If you take hold of the street meanwhile, you
  // stop going round it.
  let walk = null, due = 0, here = 0, made = 0;
  function newSpot() {
    made = row;
    const n = Math.min(row, WALK.steps), round = WALK.round[0] + (WALK.round[1] - WALK.round[0]) * n / WALK.steps;
    const to = [0, n * WALK.step + (Math.random() * 2 - 1) * WALK.loose]; let tries = 0;
    do to[0] = (Math.random() * 2 - 1) * round; while (Math.abs(to[0] - pan) < round * .65 && ++tries < 99);
    const way = Math.hypot((to[0] - pan) * (back - RIM.z), to[1] - back);
    walk = { from: [pan, back], to, gone: 0, time: calm.matches ? 0 : clamp(.55 + way * .17, .8, 1.3), round: true };
    here++; drift = [0, 0];
    if (hand && !hand.coming && !calm.matches) hand.v[1] = WALK.dribble;
    said.textContent += ` New spot: ${to[0] < pan ? 'to the left' : 'to the right'}, ${to[1] < back ? 'closer' : 'further back'}.`;
  }
  function moveYou(dt) {
    if (due) { due = Math.max(1e-6, due - dt); if (due === 1e-6 && !touch && !looking && !walk) { due = 0; newSpot(); } }
    if (!walk) return;
    const t = walk.gone = walk.time ? Math.min(1, walk.gone + dt / walk.time) : 1, k = t * t * (3 - 2 * t), { from, to } = walk;
    back = from[1] + (to[1] - from[1]) * k; if (walk.round) pan = from[0] + (to[0] - from[0]) * k;
    if (t === 1) walk = null;
    stand(); stale = true;
  }

  // How fast and which way the finger was going, over its last moments.
  function swipe(now) {
    const path = touch.path, last = path[path.length - 1];
    const since = (ms) => { let i = path.length - 1; while (i > 0 && last.t - path[i].t < ms) i--; return path[i]; };
    if (now - last.t > 90) return { speed: 0, up: 0, across: [0, 0] }; // it had stopped
    const a = since(80), b = since(150), t = Math.max(8, last.t - a.t) / 1000;
    return { speed: Math.hypot(last.x - a.x, last.y - a.y) / t / height, up: (a.y - last.y) / t / height, across: [last.x - b.x, last.y - b.y] };
  }
  function letGo(now) {
    const s = swipe(now);
    touch = null; canvas.classList.remove('held');
    if (s.up > SWIPE.least) toss(s.speed, s.across);
  }
  // across is how far the finger went on the screen. Aiming is judged from where the flick began, so a long one and a
  // short one in the same direction land in the same place.
  // From further back a good throw is a little quicker and higher. The more you have made, the less the game helps; but it
  // never puts the ball further to the side than you really threw it.
  function toss(speed, across) {
    const b = hand, now = onScreen(beside(b.p)), start = { x: now.x - across[0], y: now.y - across[1] }, there = onScreen([0, RIM.y, RIM.z]);
    const hoop = RIM.z - back, longer = (SPOT[2] - hoop) / (SPOT[2] - RIM.z), strict = SWIPE.strict + SWIPE.stricter * Math.min(made, SWIPE.until);
    const off = clamp(Math.log2(speed / (SWIPE.good * longer ** .25)), -2, 1.5), wrong = clamp((Math.atan2(across[0], -across[1]) - Math.atan2(there.x - start.x, start.y - there.y)) * 18 / Math.PI, -6, 6);
    const aside = (SWIPE.side[0] * wrong + SWIPE.side[1] * wrong ** 3) * strict, most = (b.p[2] - hoop) * Math.tan(Math.min(1.2, Math.abs(wrong) * Math.PI / 18));
    const to = [clamp(aside, -most, most), RIM.y, hoop - (SWIPE.far[0] * off + SWIPE.far[1] * off ** 3) * strict];
    to[0] = clamp(to[0], -5, 5); to[2] = clamp(to[2], hoop - 3, b.p[2] - .3);
    const top = Math.max(b.p[1] + .35, SWIPE.high + SWIPE.higher * back + .25 * off);
    const up = Math.sqrt(2 * GRAVITY * (top - b.p[1])), time = up / GRAVITY + Math.sqrt(2 * Math.max(0, top - RIM.y) / GRAVITY);
    b.v = [(to[0] - b.p[0]) / time, up, (to[2] - b.p[2]) / time];
    b.w = [8 + off * 2, -wrong, -b.v[0] * 2.5];
    // All of that was as if you stood straight in front.
    b.p = beside(b.p); b.here = here; b.v = away(b.v); b.w = away(b.w); b.q = turned(b.q, [0, pan, 0], 1); b.drawn = null;
    flying.push(b);
    wipe('hint'); thrown++; Scores.thrown(); if (!looked && thrown === 1) hintLook(); if (thrown === 6) wipe('look');
    hand = null; coming = setTimeout(nextBall, 420);
  }

  // The ball that is waiting: it rolls in, follows a finger, or settles back into place.
  function moveHand(dt) {
    if (!hand) return;
    const was = hand.p;
    if (touch) {
      const last = touch.path[touch.path.length - 1], metre = onScreen(beside(SPOT)).metre;
      const x = touch.from[0] + (last.x - touch.start.x) / metre, y = touch.from[1] - (last.y - touch.start.y) / metre;
      hand.p = [clamp(x, -.55, .55), clamp(y, BALL, 1.15), was[2] + (SPOT[2] - was[2]) * (1 - Math.exp(-16 * dt))];
    } else if (hand.coming > 0) {
      const t = 1 - (hand.coming = Math.max(0, hand.coming - dt)) / .42;
      hand.p = [0, BALL, FAR + (SPOT[2] - FAR) * (1 - (1 - t) ** 3)];
    } else {
      const pull = 1 - Math.exp(-11 * dt);
      hand.v[1] -= GRAVITY * dt;
      hand.p = [hand.p[0] + (SPOT[0] - hand.p[0]) * pull, hand.p[1] + hand.v[1] * dt, hand.p[2] + (SPOT[2] - hand.p[2]) * pull];
      if (hand.p[1] < BALL) { hand.p[1] = BALL; if (hand.v[1] < -.8) Sound.floor(-hand.v[1]); hand.v[1] = hand.v[1] < -.8 ? (walk && walk.gone < .7 ? WALK.dribble : -hand.v[1] * .5) : 0; }
    }
    // It rolls as it moves along.
    const moved = less(hand.p, was);
    hand.q = turned(hand.q, cross([0, 1, 0], [moved[0], 0, moved[2] - moved[1] * .5]).map((k) => k / BALL), 1);
    hand.moving = long(moved) > 2e-4;
  }

  // ---- What stays the same.
  const wall = Paint.board(BOARD.wide, BOARD.high, SQUARE, RIM.y - BOARD.y), wallPicture = look.load(wall.canvas);
  // The stickers have to be fetched. If that fails the board is just emptier.
  const stuck = Paint.pictures().then((found) => { look.load(Paint.stick(wall.canvas, found), wallPicture); stale = true; }).catch(() => {});
  const namePicture = look.load(Paint.name('FILMZEPHYR'));
  const tally = look.load(Paint.number(0, 0));
  let painted = '';
  function paintNumber() {
    const part = Math.ceil(Math.min(1, sprayed / .42) * 5) / 5, key = shown + ' ' + part;
    if (key !== painted) { painted = key; look.load(Paint.number(shown, part), tally); }
  }
  const pieces = 44, ring = Array.from({ length: pieces }, () => Math.random());

  // The board has a side, seen when you stand to one side of it: a few strokes of dark paint.
  const edge = look.load(Paint.edge()), DEEP = BOARD.deep / 2;

  const glass = Glass.start(look, [...document.querySelectorAll('.dab')], [...document.querySelectorAll('dialog')]);
  const edges = Edges.start(look);

  function draw(seed) {
    const view = { eye, lens, turning, dpr };
    street.prepare(view);
    look.begin(view);
    street.draw(view); street.drawPole(right);
    // What holds the board: two arms and a plate on the pole.
    for (const s of [-1, 1]) for (const y of [2.42, 1.98]) look.addCord([0, y - .03, POLE_Z], .026, [s * .30, y, BOARD.z - BOARD.deep], .022, 5, .005, .5);
    look.drawCords({ rimZ: RIM.z });
    for (const s of [-1, 1]) if (s * eye[0] > BOARD.wide) look.drawPicture(edge, { place: [s * BOARD.wide, BOARD.y, BOARD.z - DEEP], half_: [DEEP, BOARD.high], across: [0, 0, -s] });
    look.drawPicture(wallPicture, { place: [0, BOARD.y, BOARD.z], half_: wall.half });
    if (shown) look.drawPicture(tally, { place: [SQUARE[0], BOARD.y + SQUARE[1], BOARD.z + .004], half_: [.30, .225], strength: wiped ? Math.max(0, 1 - Math.ceil(wiped / .3 * 4) / 4) : 1 });

    const at = (i) => { const a = i / pieces * Math.PI * 2, s = Math.sin(a); return [Math.cos(a) * RIM.r, RIM.y + bend * (.5 + s * .5), RIM.z + s * RIM.r]; };
    for (let i = 0; i < pieces; i++) look.addCord(at(i), RIM.tube, at(i + 1), RIM.tube, 0, .0045, ring[i]);
    for (const s of [-1, 1]) look.addCord([s * .06, RIM.y - .005, BOARD.z + .02], .016, [s * .075, RIM.y + bend * .1, RIM.z - RIM.r * .95], .014, 0, .004, .5 + s * .3);
    look.addCord([0, RIM.y - .07, BOARD.z + .02], .012, [0, RIM.y - .01, RIM.z - RIM.r], .010, 0, .004, .2);
    for (const s of strings) look.addCord(s.a.p, .0060, s.b.p, .0060, 1, .0034, s.chance);
    for (const m of marks) {
      // Written from the start, and unwritten from the start too.
      const k = Math.ceil(m.age * 24) / 24, to = m.all * clamp(k / m.write, 0, 1), from = m.all * clamp((k - m.write - m.stay) / (m.write * .6), 0, 1);
      const press = (i) => m.thick * (.8 + .4 * Math.sin(i * m.wobble) ** 2); // how hard the pen is pressed
      const put = m.fixed ? (p) => p : m.near ? beside : world;
      let i = 0;
      for (const l of m.lines) for (let j = 1; j < l.length; j++, i++) if (i >= from && i < to) look.addCord(put(l[j - 1]), press(i), put(l[j]), press(i + 1), m.colour, m.colour === 4 ? 0 : m.thick * .85);
    }
    look.drawCords({ rimZ: RIM.z });

    // The ball in your hand turns with you.
    const held = hand && { ...hand, p: beside(hand.p), drawn: turned(hand.drawn || hand.q, [0, pan, 0], 1) };
    const all = [...flying, ...(held ? [held] : [])].sort((a, b) => dot(less(b.p, a.p), ahead));
    for (const b of all) {
      const up = b.p[1] - BALL, strength = clamp(1 - up * .95, 0, 1) * (1 - b.gone);
      if (strength <= .02) continue;
      const place = [b.p[0] + .055 + up * .22, 0, b.p[2] + .012], m = onScreen(place);
      look.drawShade({ place, radius: BALL * (1.02 + up * .25), strength, seed: b.seed, middle: [m.x * dpr, (height - m.y) * dpr] });
    }
    for (const b of all) {
      const m = onScreen(b.p), Z = unit(less(eye, b.p)), X = unit(cross([0, 1, 0], Z));
      look.drawBall(namePicture, { place: b.p, X, Y: cross(Z, X), Z, radius: BALL, spin: grid(b.drawn || b.q), px: BALL * m.metre * dpr, seed: b.seed, gone: b.gone, middle: [m.x * dpr, (height - m.y) * dpr], pull: b.pull });
    }
    look.take(); glass.soak(dpr); edges.measure(dpr); print(seed);
  }
  function print(seed) { const edge = edges.show(); look.print({ slip: .4, seed, shock: calm.matches ? 0 : shock, dim: glass.dim, ...edge }); glass.draw(dpr, edge.melt); }

  // ---- Every frame.
  const STEP = 1 / 240;
  let last = 0, left = 0, tick = 0, drawing = -1, odd = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const real = (now - last) / 1000 || 0, dt = Math.min(.05, real); last = now; left += dt; tick += dt;
    for (; left >= STEP; left -= STEP) {
      flying.forEach((b) => moveBall(b, STEP));
      bending += (-bend * 900 - bending * 14) * STEP; bend += bending * STEP;
      if (odd = !odd) moveNet(STEP * 2, flying);
    }
    flying = flying.filter((b) => b.gone < 1 && long(b.p) < 30);
    moveYou(dt); moveEye(dt); moveHand(dt);
    marks.forEach((m) => { m.age += dt; }); marks = marks.filter((m) => m.age < m.write * 1.6 + m.stay);
    shock = shock < .02 ? 0 : shock * Math.exp(-13 * dt);
    if (shown) { sprayed += dt; if (wiped) { wiped += dt; if (wiped > .3) { shown = 0; wiped = 0; } } paintNumber(); }

    // A new drawing, twelve times a second.
    const fresh = Math.floor(tick * DRAWINGS) !== drawing;
    if (fresh) {
      drawing = Math.floor(tick * DRAWINGS); street.step(calm.matches);
      for (const b of [...flying, ...(hand ? [hand] : [])]) {
        const moving = b !== hand || hand.moving || hand.coming > 0;
        if (moving || !b.drawn || (!calm.matches && drawing % 5 === 0)) { b.drawn = b.q; if (!calm.matches || !b.settled) b.seed = Math.random() * 99; b.settled = true; }
        const x = dot(b.v, right), y = dot(b.v, upward), s = b === hand ? 0 : Math.hypot(x, y);
        b.pull = s > .1 ? [x / s, y / s, calm.matches ? 0 : clamp((s - 2) * .032, 0, .17), 0] : [0, 1, 0, 0];
      }
    }
    // Rest when nothing moves, to save the battery.
    const busy = flying.length || touch || walk || due || looking || drift[0] || drift[1] || !hand || hand.moving || hand.coming > 0 || shock || netMoves > 2e-5 || Math.abs(bending) > .001 || wiped || (shown && sprayed < .6) || marks.some((m) => m.age < m.write || m.age > m.write + m.stay);
    // The glass moves smoothly, over the same drawing.
    const glassy = glass.move(Math.min(.25, real));
    if (busy || fresh || stale) { draw(drawing); stale = false; } else if (glassy) print(drawing);
  }

  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  new ResizeObserver(fit).observe(canvas);
  fit(); nextBall(); hint();
  // Everything appears at once, street, stickers and all, unless they take too long.
  Promise.race([Promise.all([stuck, street.there]), new Promise((done) => setTimeout(done, 1800))]).then(() => requestAnimationFrame((now) => { last = now; frame(now); street.begin(); Scores.begin(); }));
})();
