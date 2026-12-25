// A black cat you can pick up by the neck and drop. It always lands on its feet.
//
// It is always in one of three states:
//   free  it sits, washes, strolls and naps by itself, by playing drawn clips
//   held  the hand has it: its neck is exactly where the pointer is, and the rest of it hangs from there
//   air   it was let go: gravity moves it, and it turns the right way up before it reaches the line
// Any state can cut into any other at any moment. The outline always has the same points in the same order, so
// whatever is on screen can melt into whatever comes next (see "carry").
{
  const DATA = window.CAT_CLIPS, INK = '#0b0b0b', EYE = '#fff', TAU = Math.PI * 2;

  // ---- The main things to tune. Lengths are in drawing units: the sitting cat is about 180 tall. ----
  const SIZE = { most: 1.15, least: .5 };    // px for each drawing unit, on the biggest and smallest screens
  const GRAVITY = 2900;                      // units per second squared: the homepage cat's gravity at this size
  const HAND = 38;                           // how closely the body follows the hand: lower is smoother and lazier, higher is sharper
  const YANK = 1.3;                           // the hardest jerk the body feels, in times gravity
  const NOD = { speed: 13, damp: .5, follow: .4 };       // how the head nods, and how much it tips with the body
  const JELLY = { speed: 20, damp: .32, most: .2 };      // how the body stretches when the hand moves up or down quickly
  // How each part hangs. For every joint, from the top: "aim" is the angle it would like, "hold" how strongly (0 is limp, 1 is as strong as gravity),
  // and "range" how far it can bend each way. "rub" is how soon a joint stops wobbling, "air" how much the part trails behind when it moves, and "brake" how hard a wild swing is slowed.
  const LIMP = {
    body: { cuts: [.25, .5, .75, 1], mass: [1, 1, 1, 1.6], aim: [.05, .04, .06, .08], hold: [.12, .5, .45, .4], range: [[-1.05, .95], [-.22, .28], [-.25, .32], [-.28, .38]], rub: [.7, 5, 5, 5], brake: 3, air: 1.1, thick: 34, effort: .3, kick: [0, .1, .16, .2] },
    f1: { cuts: [.45, .75, 1], mass: [1, .8, .8], aim: [1.6, -.05, -.8], hold: [1.35, 1, .4], range: [[.1, 1.7], [-.6, .4], [-1.2, .2]], rub: [5, 6, 6], air: 1, thick: 9, effort: 2, kick: [.6, .4, .3] },
    f2: { cuts: [.45, .75, 1], mass: [1, .8, .8], aim: [1.05, 0, -.6], hold: [1.05, .8, .35], range: [[0, 1.7], [-.6, .4], [-1.1, .2]], rub: [4.6, 6, 6], air: 1, thick: 9, effort: 2, kick: [.6, .4, .3], phase: 3.1 },
    b1: { cuts: [.45, .75, 1], mass: [1.2, .8, .7], aim: [1, -.4, .05], hold: [.85, .5, .3], range: [[.15, 1.2], [-.4, .2], [-.15, .45]], rub: [5, 6, 6], air: 1, thick: 9, effort: 2, kick: [.55, .4, .3], phase: 1.9 },
    b2: { cuts: [.45, .75, 1], mass: [1.2, .8, .7], aim: [.5, -.35, .05], hold: [.8, .5, .3], range: [[.1, 1.2], [-.3, .2], [-.15, .45]], rub: [4.6, 6, 6], air: 1, thick: 9, effort: 2, kick: [.55, .4, .3], phase: 5 },
    tail: { cuts: [.28, .52, .76, 1], mass: [1, .9, .9, 1], aim: [-.45, .15, .4, .5], hold: [.5, .4, .4, .45], range: [[-1.2, .05], [-.5, .6], [-.5, .7], [-.5, .8]], rub: [3.5, 4, 4, 4], air: 1.4, thick: 13, effort: .5, kick: [.25, .25, .3, .3], phase: .8 },
  };
  const STANDING = { f1: [.5, .3, .2], f2: [.35, .2, .15], b1: [.22, .1, .08], b2: [.12, .05, .05], tail: [-.3, -.6, -1.1, -1.5] };     // the angles its legs and tail are at when its feet leave the line
  const STICK = 1.1;                         // how long it stretches before its feet leave the line
  const TOUCH_GAP = 20;                      // on a phone it hangs this many px below the finger, so you can see it
  const NAP_AFTER = 40;                      // seconds alone before it may fall asleep
  const STROLL = .95, HURRY = 2.7;           // walking speeds, in strides a second

  // ---- Unpack the outlines ----
  const NEAR = DATA.near * 2, FAR = DATA.far * 2, PTS = NEAR + FAR, ALL = PTS + 14;      // a drawing is every point, then the face
  const clips = {};
  for (const [name, c] of Object.entries(DATA.clips)) {
    const unpack = (side, size) => ({ keys: side.keys, shapes: side.keys.map((_, k) => {
      const p = new Float32Array(size * 2);
      let x = side.first[2 * k], y = side.first[2 * k + 1], n = k * (size - 1) * 2;
      p[0] = x * DATA.grid; p[1] = y * DATA.grid;
      for (let i = 1; i < size; i++) {
        x += side.shape.charCodeAt(n++) - 80; y += side.shape.charCodeAt(n++) - 80;
        p[2 * i] = x * DATA.grid; p[2 * i + 1] = y * DATA.grid;
      }
      return p;
    }) });
    clips[name] = { ...c, near: unpack(c.near, DATA.near), far: unpack(c.far, DATA.far), length: c.frames / 60 };
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
  const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  // Rows look like [frame, a, b, ...]; read the values at any frame, even between two rows.
  const read = (rows, f) => {
    let i = 0;
    while (i < rows.length - 2 && rows[i + 1][0] <= f) i++;
    const a = rows[i], b = rows[i + 1] || a, u = b === a ? 0 : clamp((f - a[0]) / (b[0] - a[0]), 0, 1);
    return a.slice(1).map((v, k) => v + (b[k + 1] - v) * u);
  };
  const shapeInto = (out, at, side, f) => {
    let i = 0;
    while (i < side.keys.length - 2 && side.keys[i + 1] <= f) i++;
    const a = side.shapes[i], b = side.shapes[i + 1] || a, u = b === a ? 0 : clamp((f - side.keys[i]) / (side.keys[i + 1] - side.keys[i]), 0, 1);
    for (let k = 0; k < a.length; k++) out[at + k] = a[k] + (b[k] - a[k]) * u;
  };
  // One moment of a clip, still in drawing units: every point, then the face (x, y, tilt, size, turn, lift, eye shape, blink).
  function drawing(name, f) {
    const c = clips[name], p = new Float32Array(ALL); f = clamp(f, 0, c.frames);
    shapeInto(p, 0, c.near, f); shapeInto(p, NEAR, c.far, f);
    const [hx, hy, size, tilt, ...rest] = read(c.eyes, f); p.set([hx, hy, tilt * Math.PI / 180, size, ...rest], PTS);
    return { p, nape: read(c.nape, f) };
  }
  const blend = (a, b, u) => { const p = new Float32Array(ALL); for (let i = 0; i < ALL; i++) p[i] = a.p[i] + (b.p[i] - a.p[i]) * u; return { p, nape: [lerp(a.nape[0], b.nape[0], u), lerp(a.nape[1], b.nape[1], u)] }; };
  const middle = (p) => {                    // the balance point of the outline
    let area = 0, x = 0, y = 0;
    for (let i = 0; i < NEAR; i += 2) { const j = (i + 2) % NEAR, c = p[i] * p[j + 1] - p[j] * p[i + 1]; area += c; x += (p[i] + p[j]) * c; y += (p[i + 1] + p[j + 1]) * c; }
    return [x / (3 * area), y / (3 * area)];
  };
  const lowest = (p) => { let y = -Infinity; for (let i = 1; i < PTS; i += 2) y = Math.max(y, p[i]); return y; };

  // ---- Things worth knowing about the drawings, worked out once ----
  const RAISE = clips.raise_, TALL = RAISE.frames;       // the frame where it stands at full stretch
  const tallness = Array.from({ length: TALL + 1 }, (_, f) => 200 - read(RAISE.nape, f)[1]);     // how high its neck is at each frame up to there
  for (let f = 1; f <= TALL; f++) tallness[f] = Math.max(tallness[f], tallness[f - 1] + .01);
  const LOW = tallness[0], HIGH = tallness[TALL];
  const frameAt = (high) => { let f = 1; while (f < TALL && tallness[f] < high) f++; return f - 1 + clamp((high - tallness[f - 1]) / (tallness[f] - tallness[f - 1]), 0, 1); };
  const BRACE = (() => { const d = drawing('drop', clips.drop.frames); return lowest(d.p) - middle(d.p)[1]; })();       // from its balance point down to its paws, ready to land

  // ---- The page ----
  const canvas = document.getElementById('cat'), ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, S = 1, line = 0, dpr = 1;
  function measure() {
    const w = innerWidth, h = innerHeight, safe = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
    if (!w || !h) return;
    const before = W, wide = w / (W || w);
    W = w; H = h; dpr = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    S = clamp(Math.min(W / 360, H / 620), SIZE.least, SIZE.most);
    line = Math.round(H - safe - Math.max(64 * S, H * .15));
    if (before) { X = clamp(X * wide, edge(), W - edge()); for (const s of [step, ...queue]) if (s) s.x = clamp(s.x * wide, edge(), W - edge()); carry(.2); }
  }
  const edge = () => Math.min(W / 2, 126 * S);         // how close to the sides it sits, with room for its tail

  // ---- Where the cat is ----
  let state = 'free', X = 0, dir = 1;        // X is the middle of the cat; dir is 1 facing left, as drawn, and -1 facing right
  let clock = 0, touched = 0, drops = 0, lastDrop = -99;
  let step = null, t = 0, queue = [];

  // Put a drawing on the line, or anywhere else if you pass how far it is squashed or skewed.
  function place(d, x, facing, tall = 1) {
    const p = d.p, q = new Float32Array(p);
    for (let i = 0; i < PTS + 2; i += 2) { q[i] = x + facing * (p[i] - 126) * S; q[i + 1] = line + (p[i + 1] - 200) * S * tall; }
    q[PTS + 2] = facing * p[PTS + 2]; return q;
  }

  // ---- Melting from one thing into the next ----
  // Whatever is on screen when a move is cut short is kept as a difference from the new move, and the difference fades away.
  // If it was moving, it can keep that speed too, so a swinging tail doesn't stop dead at the change. Speeds are measured against the neck,
  // which always goes exactly where it should.
  const left = new Float32Array(ALL), rush = new Float32Array(ALL), speed = new Float32Array(ALL), BODY = PTS + 3; let shown = null, melt = 1, meltFor = .2, pending = 0, flow = false, from = null, under = false, was = [0, 0];
  const carry = (seconds, flowing = false) => { pending = seconds; flow = flowing; };
  function show(target, dt, nape, twist = 0) {           // twist: how far it has spun since the change, so what is left of the old shape spins with it
    const out = new Float32Array(ALL), most = 170 * S, neck = (i, n) => (i < PTS + 2 ? n[i % 2] : 0);
    if (pending && shown) {
      for (let i = 0; i < ALL; i++) left[i] = shown[i] - target[i] + (flow && i < BODY ? neck(i, nape) - neck(i, was) + speed[i] * dt : 0);
      rush.fill(0); from = flow && dt ? target.map((v, i) => v - neck(i, nape)) : null; under = lowest(shown) > line + 1; melt = 0; meltFor = pending;
    } else {
      melt += dt / meltFor;
      if (from && dt) { for (let i = 0; i < BODY; i++) { const v = (speed[i] - (target[i] - neck(i, nape) - from[i]) / dt) * meltFor; rush[i] = v / (1 + Math.abs(v) / most); } from = null; }
    }
    pending = 0; const u = Math.min(1, melt), k = (1 - u) ** 2 * (1 + 2 * u), j = u * (1 - u) ** 2;
    for (let i = 0; i < ALL; i++) out[i] = left[i] * k + rush[i] * j;
    if (twist) { const c = Math.cos(twist), s = Math.sin(twist); for (let i = 0; i < PTS + 2; i += 2) { const x = out[i], y = out[i + 1]; out[i] = x * c - y * s; out[i + 1] = x * s + y * c; } }
    for (let i = 0; i < ALL; i++) out[i] += target[i];
    if (state !== 'free' && !under) for (let i = 1; i < PTS; i += 2) if (out[i] > line) out[i] = line;        // paws never dip below the line
    if (dt && shown) for (let i = 0; i < BODY; i++) speed[i] = (out[i] - shown[i] - neck(i, nape) + neck(i, was)) / dt;
    shown = out; was = [...nape];
  }

  // ---- What its eyes are doing, on top of the drawing ----
  const mood = { face: 'open', want: 0, is: 0, blink: 0, next: 2 };
  const feel = (face, want = 1) => { if (face !== mood.face && want) { mood.from = mood.now && [...mood.now]; mood.mix = 0; } if (want) mood.face = face; mood.want = want; };
  function setEyes(p, dt) {
    mood.is += (mood.want - mood.is) * (1 - Math.exp(-dt * 16)); mood.mix = Math.min(1, (mood.mix ?? 1) + dt / .14);
    const goal = DATA.faces[mood.face]; mood.now = goal.map((v, i) => (mood.from ? lerp(mood.from[i], v, ease(mood.mix)) : v));
    for (let i = 0; i < 7; i++) p[PTS + 6 + i] = lerp(p[PTS + 6 + i], mood.now[i], mood.is);
    if (state === 'held' && mood.face !== 'asleep') {      // held, it still blinks, slowly and with contempt
      mood.next -= dt; if (mood.next < -.22) mood.next = 1.6 + Math.random() * 2.6;
      if (mood.next < 0) p[PTS + 13] = Math.max(p[PTS + 13], Math.sin(Math.PI * -mood.next / .22));
    }
  }

  // ---- Free: what it does by itself ----
  // A plan is a list of steps. It is written as if it were already done, so each step knows where the last one leaves the cat.
  function plan(write) {
    const steps = [], me = { x: X, dir }, add = (clip, more) => steps.push({ clip, x: me.x, dir: me.dir, ...more });
    const a = {
      me, play: add,
      face(d) { if (me.dir === d) return; add('turn'); me.dir = d; add('turn', { back: true }); },
      walk(n) { if (n < 1) return; add('walk', { pace: wander(n) }); me.x -= me.dir * n * DATA.stride * S; },
      stroll(n, d) { a.face(d); add('setoff'); a.walk(n); add('sitdown'); },
      room: (d) => Math.floor((d > 0 ? me.x - edge() : W - edge() - me.x) / (DATA.stride * S)),
    };
    write(a); return steps;
  }
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  // Off to wherever there is more space
  const wanderOff = (a, far) => { const l = a.room(1), r = a.room(-1), d = l > 0 && r > 0 && Math.abs(l - r) < 2 ? pick([1, -1]) : l > r ? 1 : -1, n = Math.min(d > 0 ? l : r, far); if (n > 0) a.stroll(n, d); else a.play('look'); };
  const IDEAS = {
    sit: [4, (a) => a.play('sit')], look: [2, (a) => a.play('look')], wash: [2, (a) => a.play('wash')], stroll: [2, (a) => wanderOff(a, 1 + Math.ceil(Math.random() * 3))],
    nap: [3, (a) => { a.play('doze'); a.play('sleep', { times: 2 }); a.play('stir'); a.play('sleep', { times: 4 }); a.play('rouse'); }],
  };
  let lastIdea = '';
  function think() {
    const ok = Object.keys(IDEAS).filter((k) => (k === 'sit' || k !== lastIdea) && (k !== 'nap' || clock - touched > NAP_AFTER));
    let r = Math.random() * ok.reduce((s, k) => s + IDEAS[k][0], 0); lastIdea = ok.find((k) => (r -= IDEAS[k][0]) < 0) || 'sit';
    return plan(IDEAS[lastIdea][1]);
  }
  // It has just landed. It would like you to know that it meant to do that.
  function react() {
    drops = clock - lastDrop < 9 ? drops + 1 : 1; lastDrop = clock;
    if (drops > 2) { drops = 0; return plan((a) => { const l = a.room(1), r = a.room(-1), d = a.me.dir > 0 ? (l > 0 ? 1 : 0) : r > 0 ? -1 : 0; if (d) a.walk(Math.min(3, d > 0 ? l : r)); a.play('sitdown', { mood: 'cross' }); a.play('sit', { mood: 'cross' }); a.play('wash'); }); }     // that's enough: it walks off
    return plan((a) => { a.play('sitdown', { mood: drops > 1 ? 'cross' : 'calm' }); a.play(drops > 1 ? 'wash' : pick(['wash', 'wash', 'look'])); });
  }
  const begin = (steps, seconds) => { state = 'free'; queue = steps; step = queue.shift(); t = 0; if (seconds) carry(seconds); };

  // Walking: dawdle, stop with a paw in the air, then hurry. A little different every time.
  // Returns one row per frame: [frame, strides walked, how low it creeps, how curious its eyes are, blink, look x, look y].
  function wander(all) {
    const spots = [1.13, 1.63, 2.13].filter((s) => s < all - 1), stop = spots.length ? pick(spots) : Infinity, pause = .8 + Math.random() * .7;   // .13 and .63: a front paw is up
    const rows = []; let d = 0, v = 0, waited = 0, low = 0, keen = 0, lx = -.4, ly = 0;
    const toward = (now, goal, by) => now + clamp(goal - now, -by, by);
    for (let f = 0; d < all - .001 || low > .01; f++) {
      const wink = (waited - pause * .5) / .19;
      rows.push([f, d, ease(low), ease(keen), wink > 0 && wink < 1 ? Math.sin(Math.PI * wink) : 0, lx, ly]);
      const dt = 1 / 60, held = d >= stop - .001 && waited < pause, late = waited >= pause, goal = late ? all : Math.min(stop, all);
      if (held) { waited += dt; v = 0; } else {
        v = Math.min(toward(v, late ? HURRY : STROLL, (late ? 11 : 3) * dt), Math.sqrt(2 * (late ? 7 : 3) * Math.max(0, goal - d)));
        d = Math.min(goal, d + Math.max(v, .06) * dt);
      }
      low = toward(low, late && d < all - .8 ? 1 : 0, dt / .3);
      keen = toward(keen, waited > .08 && d < all - .4 ? 1 : 0, dt / .2);
      lx = toward(lx, waited > .08 && waited < pause ? .6 : -.4, 6 * dt); ly = toward(ly, waited > .08 && waited < pause ? -.9 : 0, 6 * dt);
    }
    return rows;
  }
  const lasts = (s) => (s.pace ? s.pace.length / 60 : clips[s.clip].length);

  function free(dt) {
    if (calm.matches) dt = 0;                // reduced motion: it sits still until you pick it up
    t += dt;
    for (let end; t >= (end = lasts(step)); ) {
      t -= end;
      if (step.times > 1) { step.times--; continue; }
      const last = step; if (!queue.length) queue = last.clip === 'land' ? react() : think();
      step = queue.shift();
    }
    const s = step, f = (s.back ? clips[s.clip].length - t : t) * 60; let d, x = s.x;
    if (s.pace) {                            // the loop is measured in strides, so feet stay where they land at any speed
      const [gone, low, keen, wink, lx, ly] = read(s.pace, f), F = DATA.faces, at = (gone % 1) * 60, half = low < .5;
      d = blend(drawing(half ? 'walk' : 'slink', at), drawing(half ? 'slink' : 'creep', at), low * 2 - (half ? 0 : 1));
      d.p[PTS + 4] -= .7 * lx; d.p[PTS + 5] -= 2.4 * ly; d.p[PTS + 13] = wink;
      for (let i = 0; i < 7; i++) d.p[PTS + 6 + i] = lerp(lerp(F.open[i], F.curious[i], keen), F.focus[i], low * .9);       // awake, then curious, then set on where it's going
      x -= s.dir * gone * DATA.stride * S;
    } else {
      d = drawing(s.clip, f);
      if (s.clip === 'land') {               // a small drop barely bends its legs; a big one flattens it
        d = blend(drawing('land', clips.land.frames), d, s.hard);
        s.x += s.vx * dt; s.vx *= Math.exp(-dt / .07); const safe = clamp(s.x, edge(), W - edge()); if (safe !== s.x) { s.x = safe; s.vx = 0; }
        for (const later of queue) later.x = s.x;
        x = s.x;
      }
    }
    X = x; dir = s.dir;
    feel(s.mood || mood.face, pressed ? 1 : s.mood ? 1 : 0); if (pressed) feel('startled');
    if (!s.pace) d.p[PTS + 13] = pressed ? 0 : d.p[PTS + 13];
    return { q: place(d, x, dir), nape: [x + dir * (d.nape[0] - 126) * S, line + (Math.min(d.nape[1], 190) - 200) * S] };
  }

  // ---- The held body: a skeleton that hangs from the hand ----
  // One spine, and a head, four legs and a tail that hang from it. Each is a short chain of rods with weights, moved by real pendulum physics,
  // so nothing is posed: legs droop, trail behind, overshoot and settle by themselves. Everything here is in drawing units, measured from the
  // neck: "f" is forwards, the way it faces, and "d" is down. Angles are 0 straight down, and more is further forwards.
  const DOLL = (() => {
    const { shape, skin, order, nape, limbs, eyes, neck } = DATA.held, at = (i, list = shape) => [nape[0] - list[2 * i], list[2 * i + 1] - nape[1]];
    const line = (name) => { const { line: l, long } = limbs[name], n = l.length / 2; return { long, step: long / (n - 1), rest: Array.from({ length: n }, (_, i) => at(i, l)), now: Array.from({ length: n }, () => [0, 0]), turn: new Float64Array(n) }; };
    const spot = (l, u) => { const k = Math.min(l.rest.length - 2, Math.floor(u / l.step)), v = u / l.step - k; return [lerp(l.rest[k][0], l.rest[k + 1][0], v), lerp(l.rest[k][1], l.rest[k + 1][1], v)]; };
    // Cut each line into rods. "cuts" are the places of its joints, from 0 to 1.
    const chain = (name) => {
      const T = LIMP[name], l = line(name), n = T.cuts.length, ends = [0, ...T.cuts].map((c) => spot(l, c * l.long)), c = { name, T, l, n, a: new Float64Array(n), v: new Float64Array(n), aim: new Float64Array(n), tone: 0 };
      c.long = ends.slice(1).map((e, i) => Math.hypot(e[0] - ends[i][0], e[1] - ends[i][1])); c.rest = ends.slice(1).map((e, i) => Math.atan2(e[0] - ends[i][0], e[1] - ends[i][1]));
      c.mass = T.mass; c.beyond = c.mass.map((_, i) => c.mass.slice(i).reduce((x, y) => x + y));           // the weight each joint carries
      c.pull = c.mass.map((_, i) => { let far = 0, sum = 0; for (let k = i; k < n; k++) { far += c.long[k]; sum += c.mass[k] * far; } return sum; }); c.heft = c.mass.map((_, i) => { let far = 0, sum = 0; for (let k = i; k < n; k++) { far += c.long[k]; sum += c.mass[k] * far * far; } return sum; });
      c.mid = T.cuts.map((e, i) => (e + (T.cuts[i - 1] || 0)) / 2 * l.long); return c;
    };
    const spine = chain('body'), legs = ['f1', 'b1', 'tail', 'f2', 'b2'].map(chain), all = [spine, ...legs];
    const level = (d) => { const r = spine.l.rest; let k = 0; while (k < r.length - 2 && r[k + 1][1] < d) k++; return clamp((k + clamp((d - r[k][1]) / (r[k + 1][1] - r[k][1]), 0, 1)) * spine.l.step, 0, spine.l.long); };
    const pin = (l, u, p) => { const q = spot(l, u); return { u, f: p[0] - q[0], d: p[1] - q[1] }; }, onSpine = (p) => pin(spine.l, level(p[1]), p);
    for (const c of legs) { const p = c.l.rest[0], i = Math.min(spine.n - 1, [0, ...LIMP.body.cuts].findLastIndex((e) => e * spine.l.long <= level(p[1]) + 1)), from = spot(spine.l, [0, ...LIMP.body.cuts][i] * spine.l.long); c.root = { i, f: p[0] - from[0], d: p[1] - from[1] }; c.hold = onSpine(p); }
    const hub = at(0, neck), points = skin.map((s, i) => {
      const p = at(i), on = []; let body = 1;
      for (let k = 0; k < s.length; k += 3) { const name = order[s[k]], w = s[k + 2]; body -= w; on.push(name === 'head' ? { w, head: true, f: p[0] - hub[0], d: p[1] - hub[1] } : (() => { const c = legs.find((x) => x.name === name); return { w, l: c.l, ...pin(c.l, s[k + 1], p) }; })()); }
      return { body: { w: body, l: spine.l, ...onSpine(p) }, on };
    });
    const face = new Float32Array(ALL - PTS); { const [hx, hy, size, tilt, ...rest] = eyes; face.set([nape[0] - hx - hub[0], hy - nape[1] - hub[1], tilt * Math.PI / 180, size, ...rest]); }
    const flat = Float32Array.from(shape), [mx, my] = middle(flat); return { spine, legs, all, points, hub: onSpine(hub), top: spine.l.rest[0], face, lean: Math.atan2(nape[0] - mx, my - nape[1]), head: { a: 0, v: 0 }, stretch: { y: 0, v: 0 }, root: { f: 0, d: 0, vf: 0, vd: 0 }, spare: 0 };
  })();

  // Move one chain on by a moment. (pf, pd) is where it hangs from, (F, D) the pull it feels there: gravity, less how hard the hand is speeding up.
  // base and spin are the angle of whatever it hangs from. Solves the exact equations for a chain of pendulums, so it can't jitter or stretch.
  const M = Array.from({ length: 5 }, () => new Float64Array(6));
  function hangChain(c, h, pf, pd, vf, vd, F, D, base, spin) {
    const { n, a, v, long, beyond, T } = c, air = T.air; F -= air * vf; D -= air * vd;
    for (let i = 0; i < n; i++) {
      let r = beyond[i] * long[i] * (F * Math.cos(a[i]) - D * Math.sin(a[i]));
      for (let j = 0; j < n; j++) { const m = beyond[Math.max(i, j)] * long[i] * long[j], turn = a[i] - a[j], cos = Math.cos(turn); M[i][j] = m * cos * (1 + h * air); r -= m * (Math.sin(turn) * v[j] * v[j] + air * cos * v[j]); }
      M[i][n] = h * r;
    }
    // The joints: each leans softly towards the angle it would like, rubs a little, and firmly refuses to bend the wrong way.
    for (let i = 0; i < n; i++) {
      const bend = a[i] - (i ? a[i - 1] : base), turn = v[i] - (i ? v[i - 1] : spin), [lo, hi] = T.range[i], over = bend < lo ? bend - lo : bend > hi ? bend - hi : 0, weight = c.pull[i] * GRAVITY;
      const k = T.hold[i] * (1 + c.tone * T.effort) * weight, stop = over ? 12 * weight * Math.min(1, Math.abs(over) * 4) : 0, rub = (T.rub[i] * (1 + Math.min(1, c.tone)) + 9 * Math.min(1, Math.abs(over) * 5) + (i ? 0 : (T.brake || 0) * Math.max(0, Math.abs(turn) - 4))) * c.heft[i], g = h * rub + h * h * (k + stop);
      const push = h * (-k * (bend - T.aim[i] - c.aim[i]) - stop * over - rub * turn) - h * h * (k + stop) * turn;
      M[i][n] += push; M[i][i] += g; if (i) { M[i - 1][n] -= push; M[i - 1][i - 1] += g; M[i][i - 1] -= g; M[i - 1][i] -= g; }
    }
    // The line and the sides of the screen push back.
    for (let i = 0, f = pf, d = pd, uf = vf, ud = vd; i < n; i++) {
      f += long[i] * Math.sin(a[i]); d += long[i] * Math.cos(a[i]); uf += long[i] * Math.cos(a[i]) * v[i]; ud -= long[i] * Math.sin(a[i]) * v[i];
      const deep = Math.max(0, d + T.thick - room.floor), out = Math.max(0, f + T.thick - room.ahead) + Math.min(0, f - T.thick - room.behind);
      if (deep || out) { const pd_ = deep ? -c.mass[i] * (1600 * Math.min(deep, 30) + 30 * Math.max(0, ud)) : 0, pf_ = (out ? -c.mass[i] * (1600 * clamp(out, -30, 30) + 30 * uf) : 0) - (deep ? c.mass[i] * 6 * uf : 0); for (let j = 0; j <= i; j++) M[j][n] += h * long[j] * (pf_ * Math.cos(a[j]) - pd_ * Math.sin(a[j])); }
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const k = M[j][i] / M[i][i]; if (k) for (let m = i; m <= n; m++) M[j][m] -= k * M[i][m]; }
    for (let i = n - 1; i >= 0; i--) { let r = M[i][n]; for (let j = i + 1; j < n; j++) r -= M[i][j] * M[j][5]; M[i][5] = r / M[i][i]; }
    for (let i = 0; i < n; i++) { v[i] = clamp(v[i] + M[i][5], -40, 40); a[i] += v[i] * h; }
  }
  const room = { floor: 0, ahead: 0, behind: 0 };
  // Where a leg is joined on, from the angles of the spine
  function joint(r) {
    const { a, rest, long } = DOLL.spine; let [f, d] = DOLL.top; const first = a[0] - rest[0], c0 = Math.cos(first), s0 = Math.sin(first); [f, d] = [f * c0 + d * s0, d * c0 - f * s0];
    for (let i = 0; i < r.i; i++) { f += long[i] * Math.sin(a[i]); d += long[i] * Math.cos(a[i]); }
    const t = a[r.i] - rest[r.i], c = Math.cos(t), s = Math.sin(t); return [f + r.f * c + r.d * s, d + r.d * c - r.f * s, t];
  }
  // Start hanging: lean is how far the whole body is tipped, spin how fast it is turning.
  function goLimp(lean, spin, like) {
    const { all, spine, head, root } = DOLL;
    for (const c of all) for (let i = 0; i < c.n; i++) { c.a[i] = like?.[c.name] ? like[c.name][i] + lean : c.rest[i] + lean; c.v[i] = spin; c.aim[i] = 0; }
    head.a = lean * .5; head.v = 0; root.at = false; DOLL.spare = 0; for (const c of DOLL.legs) c.was = null; return spine;
  }
  function swing(dt) {
    const { spine, legs, head, stretch, root } = DOLL, h = 1 / 240, still = calm.matches; DOLL.spare += dt; const n = Math.floor(DOLL.spare / h); DOLL.spare -= n * h;
    room.floor = (line - grip.y) / S; const l = grip.x / S, r = (W - grip.x) / S; room.ahead = dir > 0 ? l : r; room.behind = -(dir > 0 ? r : l);
    for (let k = 1; k <= n; k++) {
      // The body feels a slightly smoothed hand, because a mouse reports in uneven steps. The neck itself is still exactly where the pointer is.
      const f = -dir * lerp(grip.px, grip.x, k / n) / S, d = lerp(grip.py, grip.y, k / n) / S; if (!root.at) Object.assign(root, { at: true, f, d, vf: root.vf || 0, vd: root.vd || 0 });
      let af = HAND ** 2 * (f - root.f) - 2 * HAND * root.vf, ad = HAND ** 2 * (d - root.d) - 2 * HAND * root.vd; root.vf += af * h; root.vd += ad * h; root.f += root.vf * h; root.d += root.vd * h;
      const most = 1 / Math.hypot(1, Math.hypot(af, ad) / (YANK * GRAVITY)) * (still ? .15 : 1), slow = 1 / Math.hypot(1, Math.hypot(root.vf, root.vd) / 2400) * (still ? .1 : 1), lift = -ad * most / GRAVITY, F = -af * most, D = GRAVITY * (1 + (lift < 0 ? lift / (1 - .9 * lift) : lift)), vf = root.vf * slow, vd = root.vd * slow;
      const breeze = still ? 0 : 45 * Math.sin(liftedFor * 1.3) + 30 * Math.sin(liftedFor * 2.1 + 1);
      const [tf, td] = joint({ i: 0, f: 0, d: 0 }); hangChain(spine, h, tf, td, vf, vd, F + breeze, D, 0, 0);
      for (const c of legs) {                // each leg hangs from the moving body, so it feels the body's own swing too
        const [pf, pd, t] = joint(c.root), was = c.was, uf = was ? (pf - was[0]) / h : 0, ud = was ? (pd - was[1]) / h : 0, gf = was?.[2] === undefined ? 0 : (uf - was[2]) / h, gd = was?.[2] === undefined ? 0 : (ud - was[3]) / h;
        c.was = was ? [pf, pd, uf, ud] : [pf, pd]; const cap = 1 / Math.hypot(1, Math.hypot(gf, gd) / (YANK * GRAVITY)); hangChain(c, h, pf, pd, vf + uf, vd + ud, F + breeze - gf * cap, D - gd * cap, t, spine.v[c.root.i]);
      }
      const lean = spine.a[1] - spine.rest[1], along = spine.a[2], w = spine.v[1];
      head.v += (-(NOD.speed ** 2) * (head.a - lean * NOD.follow) - 2 * NOD.damp * NOD.speed * head.v - (D - GRAVITY) / 60 - F / 160) * h; head.a = clamp(head.a + head.v * h, -1.2, 1.2);
      stretch.v += (-(JELLY.speed ** 2) * stretch.y - 2 * JELLY.damp * JELLY.speed * stretch.v + F * Math.sin(along) + (D - GRAVITY) * Math.cos(along) + 60 * Math.min(w * w, 60)) * h; stretch.y += stretch.v * h;
    }
  }
  // What its muscles are doing: paddling its legs when it is annoyed, and nothing at all when it is asleep
  function wriggle(dt, want, low) {              // low: 0 up in the air, 1 with its feet just off the line, where the tail goes back out of the way
    DOLL.effort = (DOLL.effort || 0) + (want - (DOLL.effort || 0)) * (1 - Math.exp(-dt * 9)); const e = DOLL.effort, beat = TAU * 2.1 * liftedFor;
    for (const c of DOLL.all) { const { phase = 0, kick = [] } = c.T; c.tone = e; for (let i = 0; i < c.n; i++) c.aim[i] = e * (kick[i] || 0) * Math.sin(beat + phase - i * .9) - (c.name === 'tail' ? low * [.45, .5, .7, .7][i] : 0); if (c.name === 'tail') c.tone += 9 * low; }
  }

  // Bend the drawing to match the skeleton. Every point rides on its own limb, and points where a leg meets the body ride a little on both.
  function skin() {
    const { spine, legs, all, points, hub, top, face, head, stretch } = DOLL, q = new Float32Array(ALL), y = stretch.y / 172, long = 1 + (y > 0 ? JELLY.most : JELLY.most * .5) * Math.tanh(y / (y > 0 ? JELLY.most : JELLY.most * .5)), thin = 1 / Math.sqrt(long);
    const ride = (p, l, k1) => { const k = Math.min(l.turn.length - 2, Math.floor(p.u / l.step)), v = p.u / l.step - k, t = lerp(l.turn[k], l.turn[k + 1], v), c = Math.cos(t), s = Math.sin(t); return [lerp(l.now[k][0], l.now[k + 1][0], v) + (p.f * c + p.d * s) * k1, lerp(l.now[k][1], l.now[k + 1][1], v) + (p.d * c - p.f * s) * k1]; };
    for (const c of all) {
      const l = c.l, m = c.mid, far = (i) => c.a[i] - c.rest[i], k1 = c === spine ? long : 1; let i = 0;
      for (let k = 0; k < l.turn.length; k++) { const u = k * l.step; while (i < m.length - 1 && m[i + 1] < u) i++; l.turn[k] = u <= m[0] ? far(0) : i >= m.length - 1 ? far(m.length - 1) : lerp(far(i), far(i + 1), ease((u - m[i]) / (m[i + 1] - m[i]))); }
      if (c === spine) { const t = l.turn[0], co = Math.cos(t), si = Math.sin(t); l.now[0] = [top[0] * co + top[1] * si, top[1] * co - top[0] * si]; } else l.now[0] = ride(c.hold, spine.l, thin);
      for (let k = 1; k < l.now.length; k++) { const t = (l.turn[k] + l.turn[k - 1]) / 2, co = Math.cos(t), si = Math.sin(t), f = l.rest[k][0] - l.rest[k - 1][0], d = l.rest[k][1] - l.rest[k - 1][1]; l.now[k] = [l.now[k - 1][0] + (f * co + d * si) * k1, l.now[k - 1][1] + (d * co - f * si) * k1]; }
    }
    const [hf, hd] = ride(hub, spine.l, thin), hc = Math.cos(head.a), hs = Math.sin(head.a), onHead = (p) => [hf + p.f * hc + p.d * hs, hd + p.d * hc - p.f * hs], put = (i, f, d) => { q[i] = grip.x - dir * f * S; q[i + 1] = grip.y + d * S; };
    points.forEach(({ body, on }, i) => { let [f, d] = ride(body, spine.l, thin); f *= body.w; d *= body.w; for (const p of on) { const [x, y_] = p.head ? onHead(p) : ride(p, p.l, 1); f += p.w * x; d += p.w * y_; } put(2 * i, f, d); q[2 * i + 1] = Math.min(q[2 * i + 1], line); });
    q.set(face, PTS); put(PTS, ...onHead({ f: face[0], d: face[1] })); q[PTS + 2] = dir * (face[2] + head.a); return q;
  }

  // ---- Held ----
  const hand = { x: 0, y: 0, touch: false };             // where the pointer is
  const grip = { x: 0, y: 0, ox: 0, oy: 0, since: 0 };       // where its neck is: the pointer, plus a gap that closes just after you pick it up
  let stuck = true, drag = 0, heldFor = 0, liftedFor = 0, stillFor = 0, rattled = 0;
  const highOf = () => (line - grip.y) / S;              // how high its neck is, in drawing units

  function grab() {
    const n = napeNow, caught = state === 'air'; state = 'held'; heldFor = liftedFor = stillFor = rattled = drag = 0; DOLL.effort = 0; Object.assign(DOLL.stretch, { y: 0, v: 0 }); Object.assign(DOLL.root, { vf: 0, vd: 0 });
    grip.ox = n[0] - hand.x; grip.oy = n[1] - hand.y; grip.since = 0; grip.x = n[0]; grip.y = n[1];
    stuck = highOf() <= HIGH * 1.02; reached.y = highOf(); reached.v = 0; touched = clock; mood.next = 1.4; canvas.style.cursor = 'grabbing';
    if (!stuck) {                            // caught in the air: it hangs from whatever angle it was at, and keeps some of its speed
      const [mx, my] = middle(shown), lean = clamp(Math.atan2(-dir * (mx - n[0]), my - n[1]) - DOLL.lean, -1.4, 1.4), vf = caught ? -dir * fall.vx / S : 0, vd = caught ? (fall.vy + fall.g * fall.t) / S : 0;
      goLimp(lean, clamp((vf * Math.cos(lean) - vd * Math.sin(lean)) / 170, -4.5, 4.5)); DOLL.stretch.v = clamp(vd * .4, -300, 450);
    }
    carry(.2, true);
  }
  function moveGrip(dt) {
    grip.since += dt; const k = 1 - ease(grip.since / .22), gap = hand.touch ? TOUCH_GAP : 0;
    let x = hand.x + grip.ox * k, y = hand.y + lerp(gap, grip.oy, k);
    const soft = (v, a, b) => (v < a ? a - (a - v) * .15 : v > b ? b + (v - b) * .15 : v);       // near the edges it follows less and less
    x = soft(x, (dir > 0 ? 104 : 60) * S, W - (dir > 0 ? 60 : 104) * S); y = soft(y, 56 * S, line - LOW * S);
    grip.vx = dt ? (x - grip.x) / dt : 0; grip.vy = dt ? (y - grip.y) / dt : 0; grip.px = grip.x; grip.py = grip.y; grip.x = x; grip.y = y;
  }

  // The stretch follows a slightly smoothed height for the same reason the hanging body does. The neck is still exactly at the hand.
  const reached = { y: 0, v: 0 };
  function reachUp(high, dt) { const n = Math.ceil(dt * 240), h = dt / (n || 1), w = 30; for (let i = 0; i < n; i++) { reached.v += (w * w * (high - reached.y) - 2 * w * reached.v) * h; reached.y += reached.v * h; } return clamp(reached.y, high * .85, high * 1.15); }

  function held(dt) {
    moveGrip(dt); heldFor += dt; liftedFor += dt; const { spine, stretch, root } = DOLL;
    const fast = Math.hypot(grip.vx, grip.vy) / S; stillFor = fast < 60 ? stillFor + dt : fast > 300 ? 0 : stillFor;
    if (fast > 1000) rattled = .7; rattled = Math.max(0, rattled - dt);
    const high = highOf(); let q;
    if (stuck && high > HIGH * STICK) {      // pop: its feet leave the line, still stretched, with its legs straight and its tail trailing
      stuck = false; liftedFor = 0; goLimp(clamp(-dir * drag / S / 190, -.5, .5), 0, STANDING); Object.assign(root, { vf: -dir * grip.vx / S * .7, vd: grip.vy / S * .7 }); Object.assign(stretch, { y: high - HIGH, v: 0 }); carry(.2, true);
    } else if (!stuck && high < HIGH) { stuck = true; reached.y = high; reached.v = -grip.vy / S; drag = clamp(-dir * Math.sin(spine.a[1] - spine.rest[1]) * 170 * S, -.4 * high * S, .4 * high * S); carry(.22, true); }

    if (stuck) {                             // feet on the line: the higher you pull, the longer it gets
      drag = clamp(drag - (grip.x - grip.px), -.42 * high * S, .42 * high * S) * Math.exp(-dt * 5);
      const d = drawing('raise_', frameAt(reachUp(high, dt))), tall = high / (200 - d.nape[1]); q = place(d, 0, dir, tall);
      const shift = grip.x - dir * (d.nape[0] - 126) * S, reach = Math.max(1, line - grip.y);
      for (let i = 0; i < PTS + 2; i += 2) q[i] += shift + drag * Math.max(0, (q[i + 1] - grip.y) / reach) ** 1.4;
    } else {
      const again = (liftedFor % 4.3) - 3.4, tries = again > 0 && stillFor < 7 ? .6 : 0;          // it kicks, gives up, and now and then tries again
      wriggle(dt, calm.matches ? 0 : Math.max(liftedFor < .9 ? 1 : 0, tries, rattled ? .35 : 0), ease(1 - (high - HIGH * 1.06) / 105));
      if (dt) swing(dt); q = skin();
    }
    pinch(q, ease(heldFor / .15 + (stuck ? 0 : 1)));
    const sleepy = !stuck && stillFor > 8;
    feel(rattled || heldFor < .7 || (!stuck && liftedFor < .7) || (stuck && heldFor < 1.6) ? 'startled' : sleepy ? 'asleep' : stillFor > 5 ? 'drowsy' : 'cross');
    X = grip.x; return { q, nape: [grip.x, grip.y] };
  }
  // The skin where the fingers hold it is pulled up into a little peak.
  function pinch(q, much) {
    const R = 26 * S, up = 9 * S * much;
    for (let i = 26; i < 90; i += 2) { const far = Math.hypot(q[i] - grip.x, q[i + 1] - grip.y) / R; if (far < 1) q[i + 1] -= up * (1 - far * far) ** 2; }
  }

  // ---- In the air ----
  const fall = { vx: 0 };
  function drop() {
    canvas.style.cursor = ''; touched = clock;
    const high = highOf();
    if (calm.matches) { fade = { p: shown, t: 0 }; melt = 1; X = clamp(grip.x, edge(), W - edge()); begin(plan((a) => a.play('sit'))); return; }
    const settle = (clip, more, seconds) => { const d = drawing(clip, 0); X = clamp(grip.x - dir * (d.nape[0] - 126) * S, edge(), W - edge()); begin(plan((a) => a.play(clip, more)), seconds); };
    if (stuck && high < tallness[45]) return settle('sit', { mood: 'calm' }, .3);              // it was hardly lifted: it just sits back down
    if (stuck) return settle('land', { hard: .3, vx: 0 }, .26);
    const { spine, root } = DOLL, g = GRAVITY * S, [cx, cy] = middle(shown); let turn = 0, tip = 0, sf = 0, sd = 0, of = 0, od = 0;
    for (let i = 0; i < spine.n; i++) { turn += spine.v[i] / spine.n; tip += (spine.a[i] - spine.rest[i]) / spine.n; of += spine.long[i] * Math.cos(spine.a[i]) * spine.v[i]; od -= spine.long[i] * Math.sin(spine.a[i]) * spine.v[i]; sf += of / spine.n; sd += od / spine.n; }
    let vx = clamp(-dir * (root.vf + sf) * S, -2600 * S, 2600 * S), vy = (root.vd + sd) * S;           // it leaves at the speed its body really has
    const thrown = vx / S;
    vy = clamp(vy, -Math.sqrt(2 * g * Math.max(0, cy - 95 * S)), 1200 * S);                 // never thrown off the top
    const floor = line - BRACE * S, time = Math.max(.05, (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (floor - cy)))) / g || 0);
    vx = (clamp(cx + vx * time, edge(), W - edge()) - cx) / time;                            // or off the sides
    const lean = dir * tip, spin = clamp(dir * turn * 1.2 + thrown / 330, -14, 14);      // a throw sets it spinning too
    Object.assign(fall, { t: 0, time, x: cx, y: cy, vx, vy, g, lean, spin, whole: Math.round((lean + spin * time * .55) / TAU) * TAU });        // a hard enough throw, and it turns a somersault
    state = 'air'; carry(Math.min(.2, time * .6), true);
  }
  function air(dt) {
    const F = fall; F.t += dt;
    if (F.t >= F.time) return touchDown();
    const right = Math.min(.34, F.time * .62), ready = Math.min(.17, F.time * .38), turned = F.whole ? F.time * .92 : Math.min(.45, F.time * .85);
    const d = drawing('drop', 48 * ease(F.t / right) + 24 * ease((F.t - F.time + ready) / ready));
    const u = Math.min(1, F.t / turned), h1 = 2 * u ** 3 - 3 * u * u + 1, h2 = u ** 3 - 2 * u * u + u, spin = F.lean * h1 + F.spin * turned * h2 + F.whole * (1 - h1);      // turns the right way up in time, however it was let go
    const [mx, my] = middle(d.p), cx = F.x + F.vx * F.t, cy = F.y + F.vy * F.t + F.g * F.t * F.t / 2, c = Math.cos(spin), s = Math.sin(spin), q = new Float32Array(d.p);
    const put = (i) => { const x = dir * (d.p[i] - mx) * S, y = (d.p[i + 1] - my) * S; q[i] = cx + x * c - y * s; q[i + 1] = cy + x * s + y * c; };
    for (let i = 0; i < PTS + 2; i += 2) put(i);
    for (let i = 1; i < PTS; i += 2) q[i] = Math.min(q[i], line);
    q[PTS + 2] = dir * d.p[PTS + 2] + spin; feel('startled'); X = cx;
    const nx = dir * (d.nape[0] - mx) * S, ny = (d.nape[1] - my) * S;
    return { q, nape: [cx + nx * c - ny * s, cy + nx * s + ny * c], twist: spin - F.lean };
  }
  function touchDown() {
    const F = fall, hit = F.vy + F.g * F.time, [mx] = middle(drawing('land', 0).p); X = F.x + F.vx * F.time - dir * (mx - 126) * S;
    begin(plan((a) => a.play('land', { hard: clamp(.3 + hit / S / 1700, .35, 1), vx: F.vx * .5 })), .07);
    F.vx = 0; return free(0);
  }

  // ---- Paint ----
  function trace(p, from, to) {              // a smooth closed curve through every point: each one leans along the line between its neighbours
    const n = to - from, at = (i) => from + (i + n) % n;
    const lean = (i) => { const a = at(i - 2), b = at(i + 2), x = p[b] - p[a], y = p[b + 1] - p[a + 1], h = (Math.hypot(x, y) || 1) * 3; return [x / h, y / h]; };
    ctx.moveTo(p[from], p[from + 1]); let L = lean(0);
    for (let i = 0; i < n; i += 2) {
      const a = at(i), b = at(i + 2), N = lean(i + 2), h = Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]);
      ctx.bezierCurveTo(p[a] + L[0] * h, p[a + 1] + L[1] * h, p[b] - N[0] * h, p[b + 1] - N[1] * h, p[b], p[b + 1]); L = N;
    }
    ctx.closePath();
  }
  function paintCat(p) {
    ctx.fillStyle = INK; ctx.beginPath(); trace(p, NEAR, PTS); trace(p, 0, NEAR); ctx.fill();
    // Two plain white shapes. Everything it feels is in how wide, tall and tilted they are, and where they sit on the face.
    const [x, y, tilt, size, turn, lift, w, up, down, slant, round, near, raise, blink] = p.subarray(PTS);
    if (up + down < .05) return;
    const top = (up + (.4 - up) * blink) * 1.333, low = (down + (1.2 - down) * blink) * 1.333, c = w * (round < 1 ? 1 - .55 * (1 - round) : 1);
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(dir * S * size, S * size); ctx.fillStyle = EYE;
    for (const side of [-1, 1]) {            // turning its head slides both eyes across and narrows the far one
      const big = 1 + side * near, thin = (1 - .24 * Math.max(0, -side * turn)) * side * big;
      ctx.save(); ctx.translate(side * 12.6 - 6.5 * turn, 3 - lift - raise); ctx.scale(thin, big); ctx.rotate(-slant * Math.PI / 180);
      ctx.beginPath(); ctx.moveTo(-w, 0); ctx.bezierCurveTo(-c, -top, c, -top, w, 0); ctx.bezierCurveTo(c, low, -c, low, -w, 0); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }
  let fade = null;                           // reduced motion: it fades to where it lands instead of falling
  function paint(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = INK; ctx.fillRect(0, line, W, 1.5);
    if (fade) { fade.t += dt / .2; if (fade.t >= 1) fade = null; }
    if (fade) { ctx.globalAlpha = 1 - fade.t; paintCat(fade.p); ctx.globalAlpha = fade.t; }
    paintCat(shown); ctx.globalAlpha = 1;
  }

  // ---- One moment ----
  let napeNow = [0, 0];
  function tick(dt) {
    clock += dt;
    const { q, nape, twist } = state === 'held' ? held(dt) : state === 'air' ? air(dt) : free(pressed ? 0 : dt);
    setEyes(q, dt); napeNow = nape; show(q, dt, nape, twist); paint(dt);
  }

  // ---- The hand ----
  let pressed = null, holding = null;         // the pointer that is on the cat but hasn't moved yet, and the one that has it
  const near = (x, y, room) => {             // is this point on the cat, or within a little room of it?
    let inside = false, close = Infinity; const p = shown;
    for (let i = 0; i < NEAR; i += 2) {
      const j = (i + 2) % NEAR, ax = p[i], ay = p[i + 1], bx = p[j], by = p[j + 1];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
      close = Math.min(close, Math.hypot(ax - x, ay - y));
    }
    return inside || close < room;
  };
  const point = (e) => { hand.x = e.clientX; hand.y = e.clientY; hand.touch = e.pointerType !== 'mouse'; };
  canvas.addEventListener('pointerdown', (e) => {
    if (pressed || holding !== null || e.button || !near(e.clientX, e.clientY, e.pointerType === 'mouse' ? 10 : 26)) return;
    point(e); try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (state === 'air') { holding = e.pointerId; grab(); } else pressed = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (holding === e.pointerId) point(e);
    else if (pressed?.id === e.pointerId) { if (Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > (e.pointerType === 'mouse' ? 3 : 6)) { point(e); pressed = null; holding = e.pointerId; grab(); } }
    else if (e.pointerType === 'mouse' && holding === null && !pressed) canvas.style.cursor = near(e.clientX, e.clientY, 10) ? 'grab' : '';
  });
  const letGo = (e) => {
    if (holding === e.pointerId) { holding = null; drop(); }
    else if (pressed?.id === e.pointerId) {   // a tap: it looks up, or wakes up
      pressed = null; canvas.style.cursor = ''; touched = clock;
      if (/sleep|stir|doze/.test(step.clip)) begin(plan((a) => { a.play('rouse'); a.play('look'); }), .3); else if (/^(sit|look|wash)$/.test(step.clip)) begin(plan((a) => a.play('look')), .2);
    }
  };
  for (const kind of ['pointerup', 'pointercancel']) canvas.addEventListener(kind, letGo);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- Run only while the tab is open ----
  let raf = 0, before = 0;
  const loop = (now) => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - before) / 1000); before = now; if (dt > 0) tick(dt); };
  const run = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { before = performance.now(); raf = requestAnimationFrame(loop); } };
  measure(); X = W / 2;
  begin(plan((a) => { if (!calm.matches) a.play('rise'); a.play('sit'); }));
  tick(0); run();
  addEventListener('resize', () => { measure(); tick(0); });
  document.addEventListener('visibilitychange', run);

  // For trying things in the console
  window.cat = { tick, begin, plan, stop: () => { cancelAnimationFrame(raf); raf = 0; }, run, get now() { return { state, clip: step?.clip, t, X, dir, stuck, high: highOf(), S, line, nape: napeNow, W, H, fall, face: mood.face, shown, doll: DOLL }; } };
}
