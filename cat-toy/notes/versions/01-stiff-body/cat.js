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
  const SWING = { damp: 1.7, stiff: .03, bend: .38, most: 1.4 };     // how soon it stops swinging, how much the body wants to be straight, the most it folds at each joint, and the furthest it swings (in radians: 1.57 is flat out)
  const JELLY = { speed: 21, damp: .3, most: .22 };      // how the body stretches when the hand moves up or down quickly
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
  const RAISE = clips.raise_, TALL = 78, HANG = RAISE.frames;                      // the frames where it stands at full stretch, and where it hangs
  const tallness = Array.from({ length: TALL + 1 }, (_, f) => 200 - read(RAISE.nape, f)[1]);     // how high its neck is at each frame up to there
  for (let f = 1; f <= TALL; f++) tallness[f] = Math.max(tallness[f], tallness[f - 1] + .01);
  const LOW = tallness[0], HIGH = tallness[TALL];
  const frameAt = (high) => { let f = 1; while (f < TALL && tallness[f] < high) f++; return f - 1 + clamp((high - tallness[f - 1]) / (tallness[f] - tallness[f - 1]), 0, 1); };
  const BRACE = (() => { const d = drawing('drop', clips.drop.frames); return lowest(d.p) - middle(d.p)[1]; })();       // from its balance point down to its paws, ready to land
  const JOINTS = [0, 42, 84, 126, 172];       // the body hangs from the hand like a short rope: joints this far below the neck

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
  const left = new Float32Array(ALL); let shown = null, melt = 1, meltFor = .2, pending = 0;
  const carry = (seconds) => { pending = seconds; };
  function show(target, dt) {
    if (pending && shown) { for (let i = 0; i < ALL; i++) left[i] = shown[i] - target[i]; melt = 0; meltFor = pending; } else melt += dt / meltFor;
    pending = 0;
    const k = melt >= 1 ? 0 : (1 - melt) ** 2 * (1 + 2 * melt), out = new Float32Array(ALL);
    for (let i = 0; i < ALL; i++) out[i] = target[i] + left[i] * k;
    shown = out;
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

  // ---- Held ----
  const hand = { x: 0, y: 0, touch: false };             // where the pointer is
  const grip = { x: 0, y: 0, ox: 0, oy: 0, since: 0 };       // where its neck is: the pointer, plus a gap that closes just after you pick it up
  let stuck = true, drag = 0, heldFor = 0, liftedFor = 0, stillFor = 0, rattled = 0, tucked = 0, spare = 0;
  const jelly = { y: 0, v: 0 }, rope = JOINTS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const highOf = () => (line - grip.y) / S;              // how high its neck is, in drawing units

  function grab() {
    const n = napeNow; state = 'held'; heldFor = liftedFor = stillFor = rattled = tucked = drag = spare = 0; jelly.y = jelly.v = 0;
    grip.ox = n[0] - hand.x; grip.oy = n[1] - hand.y; grip.since = 0; grip.x = n[0]; grip.y = n[1];
    stuck = highOf() <= HIGH * 1.02; touched = clock; mood.next = 1.4; canvas.style.cursor = 'grabbing';
    rope.forEach((j, i) => { j.x = grip.x; j.y = grip.y + JOINTS[i] * S; j.vx = fall.vx || 0; j.vy = 0; });
    carry(.2);
  }
  function moveGrip(dt) {
    grip.since += dt; const k = 1 - ease(grip.since / .22), gap = hand.touch ? TOUCH_GAP : 0;
    let x = hand.x + grip.ox * k, y = hand.y + lerp(gap, grip.oy, k);
    const soft = (v, a, b) => (v < a ? a - (a - v) * .15 : v > b ? b + (v - b) * .15 : v);       // near the edges it follows less and less
    x = soft(x, (dir > 0 ? 104 : 60) * S, W - (dir > 0 ? 60 : 104) * S); y = soft(y, 56 * S, line - LOW * S);
    grip.vx = dt ? (x - grip.x) / dt : 0; grip.vy = dt ? (y - grip.y) / dt : 0; grip.px = grip.x; grip.py = grip.y; grip.x = x; grip.y = y;
  }
  // The body follows the hand like a rope with some spine in it.
  function swing(dt) {
    const damp = calm.matches ? 12 : SWING.damp, reach = (calm.matches ? .2 : SWING.most) * clamp((highOf() - HIGH) / 70, .2, 1);       // close to the line its feet would touch, so it swings less
    spare += dt; const h = 1 / 240, n = Math.floor(spare / h); spare -= n * h;
    for (let k = 1; k <= n; k++) {
      const gx = lerp(grip.px, grip.x, k / n), gy = lerp(grip.py, grip.y, k / n), old = rope.map((j) => [j.x, j.y]), drain = Math.exp(-damp * h);
      rope[0].x = gx; rope[0].y = gy;
      for (let i = 1; i < rope.length; i++) { const j = rope[i]; j.vx *= drain; j.vy = j.vy * drain + GRAVITY * S * h; j.x += j.vx * h; j.y += j.vy * h; }
      for (let pass = 0; pass < 6; pass++) for (let i = 1; i < rope.length; i++) {
        const a = rope[i - 1], b = rope[i], long = (JOINTS[i] - JOINTS[i - 1]) * S;
        if (i > 1) {                         // the spine: lean towards straight, and never fold too far
          const o = rope[i - 2], along = Math.atan2(a.x - o.x, a.y - o.y); let bend = Math.atan2(b.x - a.x, b.y - a.y) - along;
          bend -= TAU * Math.round(bend / TAU); const now = clamp(bend * (1 - SWING.stiff), -SWING.bend, SWING.bend), r = Math.hypot(b.x - a.x, b.y - a.y);
          b.x = a.x + Math.sin(along + now) * r; b.y = a.y + Math.cos(along + now) * r;
        }
        const swung = Math.atan2(b.x - a.x, b.y - a.y), limit = reach + (i - 1) * .06;
        if (Math.abs(swung) > limit) { const r = Math.hypot(b.x - a.x, b.y - a.y), to = Math.sign(swung) * lerp(limit, Math.abs(swung), .7); b.x = a.x + Math.sin(to) * r; b.y = a.y + Math.cos(to) * r; }
        const dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy) || 1, fix = (far - long) / far, share = i === 1 ? 1 : .5;
        b.x -= dx * fix * share; b.y -= dy * fix * share; if (i > 1) { a.x += dx * fix * .5; a.y += dy * fix * .5; }
        b.x = clamp(b.x, 44 * S, W - 44 * S);        // the sides of the screen are walls
      }
      rope.forEach((j, i) => { j.vx = (j.x - old[i][0]) / h; j.vy = (j.y - old[i][1]) / h; });
      jelly.v -= (JELLY.speed ** 2 * jelly.y + 2 * JELLY.damp * JELLY.speed * jelly.v) * h; jelly.y += jelly.v * h;       // stretch: a weight on a spring below the hand
    }
    jelly.v -= grip.vy - (jelly.last ?? grip.vy); jelly.last = grip.vy;       // the hand speeding up leaves the weight behind
  }
  const angles = () => rope.slice(1).map((j, i) => Math.atan2(j.x - rope[i].x, j.y - rope[i].y));

  // Bend a hanging drawing along the rope. Each point keeps its distance from the spine.
  function hangFrom(d, long) {
    const a = angles(); for (let i = 1; i < a.length; i++) a[i] -= TAU * Math.round((a[i] - a[i - 1]) / TAU);
    const spots = [-20, 85, ...a.slice(2).map((_, i) => (JOINTS[i + 2] + JOINTS[i + 3]) / 2)], lean = [a[0] * .72, a[1] * .5 + a[0] * .5, ...a.slice(2)];     // its head stays more level than its body
    const at = (s) => { if (s <= spots[0]) return lean[0]; for (let i = 1; i < spots.length; i++) if (s < spots[i]) return lerp(lean[i - 1], lean[i], ease((s - spots[i - 1]) / (spots[i] - spots[i - 1]))); return lean.at(-1); };
    const STEP = 4, down = [[0, 0]]; for (let s = 0; s < 320; s += STEP) { const q = at(s + STEP / 2), [x, y] = down.at(-1); down.push([x + Math.sin(q) * STEP, y + Math.cos(q) * STEP]); }
    const p = d.p, q = new Float32Array(p), [nx, ny] = d.nape, thin = 1 / Math.sqrt(long);
    const put = (i) => {
      const s = (p[i + 1] - ny) * long, across = dir * (p[i] - nx) * thin, ang = at(s); let cx, cy;
      if (s < 0) { cx = Math.sin(lean[0]) * s; cy = Math.cos(lean[0]) * s; } else { const k = Math.min(down.length - 2, Math.floor(s / STEP)), u = s / STEP - k; cx = lerp(down[k][0], down[k + 1][0], u); cy = lerp(down[k][1], down[k + 1][1], u); }
      q[i] = grip.x + (cx + across * Math.cos(ang)) * S; q[i + 1] = grip.y + (cy - across * Math.sin(ang)) * S; return ang;
    };
    for (let i = 0; i < PTS; i += 2) { put(i); q[i + 1] = Math.min(q[i + 1], line); }
    const ang = put(PTS); q[PTS + 2] = dir * p[PTS + 2] - ang; return q;
  }

  function held(dt) {
    moveGrip(dt); heldFor += dt; liftedFor += dt;
    const fast = Math.hypot(grip.vx, grip.vy) / S; stillFor = fast < 60 ? stillFor + dt : fast > 300 ? 0 : stillFor;
    if (fast > 1000) rattled = .7; rattled = Math.max(0, rattled - dt);
    const high = highOf(); let q;
    if (stuck && high > HIGH * STICK) { stuck = false; jelly.y = (high - HIGH) * S; jelly.v = 0; jelly.last = undefined; liftedFor = 0; }       // pop: its feet leave the line
    else if (!stuck && high < HIGH) { stuck = true; drag = clamp(rope.at(-1).x - grip.x, -.4 * high * S, .4 * high * S); carry(.14); }

    if (stuck) {                             // feet on the line: the higher you pull, the longer it gets
      drag = clamp(drag - (grip.x - grip.px), -.42 * high * S, .42 * high * S) * Math.exp(-dt * 5);
      const d = drawing('raise_', frameAt(high)), tall = high > HIGH ? high / HIGH : high < LOW ? high / LOW : 1; q = place(d, 0, dir, tall);
      const shift = grip.x - dir * (d.nape[0] - 126) * S, reach = Math.max(1, line - grip.y);
      for (let i = 0; i < PTS + 2; i += 2) q[i] += shift + drag * Math.max(0, (q[i + 1] - grip.y) / reach) ** 1.4;
      rope.forEach((j, i) => { const s = JOINTS[i] / 180; j.x = grip.x + drag * s ** 1.4; j.y = grip.y + JOINTS[i] * S; j.vx = grip.vx * (1 - s * .8); j.vy = grip.vy; });
    } else {
      if (dt) swing(dt);
      const wake = Math.max(0, 1 - liftedFor / 1.15), again = (liftedFor % 4.3) - 3.4, wriggle = again > 0 && stillFor < 7 ? Math.sin(Math.PI * again / .9) * .55 : 0;       // it kicks, gives up, and now and then tries again
      const run = Math.sin(TAU * 2.5 * liftedFor) * Math.max(wake ** .7, wriggle, rattled) * (calm.matches ? 0 : 1);
      tucked += ((stillFor > 8 ? .8 : 0) - tucked) * (1 - Math.exp(-dt * 2.2));
      const limp = drawing('raise_', lerp(TALL, HANG, ease((high - HIGH) / 55))), base = drawing('raise_', HANG), kick = drawing('kick', Math.max(0, run) * 24), tuck = drawing('tuck', clamp(Math.max(-run * .8, tucked), 0, 1) * 24);
      const [bx, by] = base.nape; for (let i = 0; i < PTS; i += 2) for (const [k, n] of [[i, 0], [i + 1, 1]]) limp.p[k] += -limp.nape[n] + [bx, by][n] + kick.p[k] - base.p[k] + tuck.p[k] - base.p[k];
      limp.p[PTS] += bx - limp.nape[0]; limp.p[PTS + 1] += by - limp.nape[1]; limp.nape = base.nape;
      q = hangFrom(limp, 1 + clamp(jelly.y / (170 * S), -JELLY.most * .5, JELLY.most));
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
    const hangs = rope.reduce((s, j) => [s[0] + j.vx / rope.length, s[1] + j.vy / rope.length], [0, 0]), a = angles(), [cx, cy] = middle(shown), g = GRAVITY * S;
    let vx = clamp((hangs[0] + grip.vx) / 2, -2600 * S, 2600 * S), vy = (hangs[1] + grip.vy) / 2;
    vy = clamp(vy, -Math.sqrt(2 * g * Math.max(0, cy - 95 * S)), 1200 * S);                 // never thrown off the top
    const floor = line - BRACE * S, time = Math.max(.05, (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (floor - cy)))) / g || 0);
    vx = (clamp(cx + vx * time, edge(), W - edge()) - cx) / time;                            // or off the sides
    const lean = -a.reduce((s, v) => s + v, 0) / a.length, last = rope.at(-1), spin = clamp(-((last.vx - rope[0].vx) * Math.cos(lean) + (last.vy - rope[0].vy) * Math.sin(lean)) / (JOINTS.at(-1) * S), -14, 14);
    Object.assign(fall, { t: 0, time, x: cx, y: cy, vx, vy, g, lean, spin, whole: Math.round((lean + spin * time * .55) / TAU) * TAU });        // a hard enough throw, and it turns a somersault
    state = 'air'; carry(Math.min(.16, time * .6));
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
    return { q, nape: [cx + nx * c - ny * s, cy + nx * s + ny * c] };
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
    const { q, nape } = state === 'held' ? held(dt) : state === 'air' ? air(dt) : free(pressed ? 0 : dt);
    setEyes(q, dt); napeNow = nape; show(q, dt); paint(dt);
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
  window.cat = { tick, begin, plan, stop: () => { cancelAnimationFrame(raf); raf = 0; }, run, get now() { return { state, clip: step?.clip, t, X, dir, stuck, high: highOf(), S, line, nape: napeNow, W, H, fall, face: mood.face, shown }; } };
}
