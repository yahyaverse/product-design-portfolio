// Kengo, a black cat you can pick up by the neck and drop. It always lands on its feet.
// It steals the letters of its own name, and plays with anything you wave at it. The letters themselves are in things.js.
// The moon button turns it into night, and then it sleeps. The sky and the z's are in night.js. The handwritten notes are in hint.js.
//
// It arrives as the last letter of "Meet Kengo": a solid o that drops, splats on the line, and gets up as a cat.
// After that it is always in one of three states:
//   free  it sits, washes, strolls and naps by itself, by playing drawn clips
//   held  the hand has it: its neck is exactly where the pointer is, and the rest of it hangs from there
//   air   it was let go, or it leapt: gravity moves it, and it is the right way up before it reaches the line
// Any state can cut into any other at any moment. The outline always has the same points in the same order, so
// whatever is on screen can melt into whatever comes next (see "carry").
{
  const DATA = window.CAT_CLIPS, INK = '#0b0b0b', EYE = '#fff', TAU = Math.PI * 2;

  // ---- The main things to tune. Lengths are in drawing units: the sitting cat is about 180 tall. ----
  const SIZE = { most: 1.15, least: .5 };    // px for each drawing unit, on the biggest and smallest screens
  const GRAVITY = 2900;                      // units per second squared: the homepage cat's gravity at this size
  const HAND = 38;                           // how closely the body follows the hand: lower is smoother and lazier, higher is sharper
  const YANK = 1.1;                           // the hardest jerk the body feels, in times gravity
  const FAIR = 4;                            // how much the outline is evened out before it is painted: 0 is off
  const NOD = { speed: 13, damp: .6, follow: .35 };       // how the head nods, and how much it tips with the body
  const JELLY = { speed: 20, damp: .42, most: .17 };      // how the body stretches when the hand moves up or down quickly
  // How each part hangs. For every joint, from the top: "aim" is the angle it would like, "hold" how strongly (0 is limp, 1 is as strong as gravity),
  // and "range" how far it can bend each way. "rub" is how soon a joint stops wobbling, "air" how much the part trails behind when it moves, and "brake" how hard a wild swing is slowed.
  const LIMP = {
    body: { mass: [1, 1, 1, 1.6], aim: [.05, .04, .06, .08], hold: [.2, .8, .75, .7], range: [[-1.05, .95], [-.22, .28], [-.25, .32], [-.28, .38]], rub: [1.1, 7, 7, 7], brake: 3, air: 1.1, thick: 34, effort: .3, kick: [0, .1, .16, .2] },
    f1: { mass: [1, .8, .8], aim: [1.6, -.05, -.8], hold: [1.6, 1.25, .5], range: [[.1, 1.7], [-.6, .4], [-1.2, .2]], rub: [7, 8, 8], air: 1, thick: 9, effort: 2, kick: [.42, .28, .2] },
    f2: { mass: [1, .8, .8], aim: [1.05, 0, -.6], hold: [1.25, 1, .45], range: [[0, 1.7], [-.6, .4], [-1.1, .2]], rub: [6.5, 8, 8], air: 1, thick: 9, effort: 2, kick: [.42, .28, .2], phase: 3.1 },
    b1: { mass: [1.2, .8, .7], aim: [1, -.4, .05], hold: [1.05, .65, .4], range: [[.15, 1.2], [-.4, .2], [-.15, .45]], rub: [7, 8, 8], air: 1, thick: 9, effort: 2, kick: [.4, .28, .2], phase: 1.9 },
    b2: { mass: [1.2, .8, .7], aim: [.5, -.35, .05], hold: [1, .65, .4], range: [[.1, 1.2], [-.3, .2], [-.15, .45]], rub: [6.5, 8, 8], air: 1, thick: 9, effort: 2, kick: [.4, .28, .2], phase: 5 },
    tail: { mass: [1, .9, .9, 1], aim: [-.45, .15, .4, .5], hold: [.6, .5, .5, .55], range: [[-1.2, .05], [-.5, .6], [-.5, .7], [-.5, .8]], rub: [4.5, 5, 5, 5], air: 1.4, thick: 13, effort: .5, kick: [.25, .25, .3, .3], phase: .8 },
  };
  const STICK = 1.1;                         // how long it stretches before its feet leave the line
  const TOUCH_GAP = 20;                      // on a phone it hangs this many px below the finger, so you can see it
  const LETTER_GAP = 28;                     // and a letter this many. It is smaller, so it needs a little more
  const NAP_AFTER = 50;                      // seconds alone before it may fall asleep
  const STROLL = .95, HURRY = 2.7;           // walking speeds, in strides a second

  // The opening. He starts as a cursor and types the words. Where the o goes he squashes down to a dot, and the dot springs up into a black circle.
  // Like the start of Josh Puckett's video for Allo, where the cursor turns into the full stop: https://x.com/joshpuckett/status/2122329345670988258
  const HELLO = { first: 'Meet', last: 'Kengo',
    appear: .2, wait: .5, key: .075, line: .16,          // how long he takes to appear, when he starts to type, how long each key takes, and a new line
    hold: .24, squash: .2, grow: .44,        // how long he stays a cursor after the last letter, how long he takes to squash down, and to spring up into the o
    bar: [2.4, -76, 4], room: 3, dot: 9,     // half of how wide the cursor is, its top and its foot, how far it stays from the letter before it, and half of how big the dot is, for letters of 100px
    read: .4, sag: .24, splat: .8,           // how long you get to read the words, how long the o sags before it lets go, and how long he lies there as a puddle
    fade: .4, still: 1.45 };                 // reduced motion: the words fade in instead, and stay this long before he does

  // Playing. Times are in seconds, lengths in drawing units.
  const THIEF = { rest: [28, 55], loot: 3 };                   // how long between thefts, and how many it leaves lying around
  const LEAP = { most: 420, side: 150, pounce: 270 };           // the highest it can jump, how far sideways while it does, and its longest pounce
  const SPRINGY = { first: [.9, 1.6], rest: [2.4, 4.5], most: 2, bored: [7, 12] };      // it would rather watch and swipe than jump: how long it watches first, how long between jumps, how many before it loses interest, and for how long
  const FUMBLE = .35, KEEP = .5;               // how often it misjudges a pounce on something in your hand, and how often you manage to hold on when it leaps and hits it
  const SWAT = { quick: [.25, .8], slow: [1.3, 2.9], most: 7, rest: [2.6, 4.6] };       // how long between swats at something lively, and at something that hardly moves; how many before it takes a break, and how long that is
  const JOIN = .3;                           // how long one move takes to melt into the next, in seconds
  const COCKED = .115;                       // where in a swat the paw is drawn back
  const KEEPS = /^(turn|about|aim|up|over|raise_|drop|pinned|take|bat\d|pat\d|keen\d|walk|slink|creep)$/;          // moves that must play right to their last frame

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
    // Most drawings hold still for a moment at both ends. "wake" is when it starts to move and "rest" when it has all but arrived, so moves can overlap there.
    const c_ = clips[name], pose = (f) => drawing(name, f).p, off = (a, b) => { let m = 0; for (let i = 0; i < PTS; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
    c_.ends = () => { if (c_.rest !== undefined) return c_; c_.wake = 0; c_.rest = c.frames; if (c.loop || KEEPS.test(name)) return c_; const first = pose(0), last = pose(c.frames); while (c_.wake < 12 && off(pose(c_.wake + 1), first) < 1.5) c_.wake++; while (c_.rest > c.frames - 14 && off(pose(c_.rest - 1), last) < 5) c_.rest--; return c_; };
    // Going onto its back, its paws come round to the other side of the outline, and its points change their order. Nothing is drawn halfway through that: each side of it just keeps moving the way it was going.
    for (const side of ['near', 'far']) clips[name][side].swap = c[side].keys.map((_, k) => !!c[side].swap?.includes(k));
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
    if (side.swap[i]) i += f - side.keys[i] < .5 ? -1 : 1;
    const a = side.shapes[i], b = side.shapes[i + 1] || a, u = b === a ? 0 : clamp((f - side.keys[i]) / (side.keys[i + 1] - side.keys[i]), -.5, 1.5);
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
  let W = 0, H = 0, S = 1, line = 0, was0 = 0, dpr = 1; const T = window.THINGS, NIGHT = window.NIGHT, HINT = window.HINT, SOUND = window.SOUND, DUST = window.DUST;
  function measure() {
    const w = innerWidth, h = innerHeight, safe = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
    if (!w || !h) return;
    const before = W, wide = w / (W || w), out = before && state === 'free' && outside();
    W = w; H = h; dpr = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    S = clamp(Math.min(W / 360, H / 620), SIZE.least, SIZE.most);
    line = Math.round(H - safe - Math.max(64 * S, H * .15));
    const was = { line: was0, size: word.size }; was0 = line; setWords(); NIGHT.place(W, line, S, word.box); Object.assign(T.world, { g: GRAVITY * S * .8, line, wide: W, calm: calm.matches });
    for (const o of T.all) { if (o.state === 'home') { o.x = o.home.x; o.y = o.home.y; } else if (before && o.state === 'loose') { o.x *= wide; o.y = line - (was.line - o.y) * word.size / was.size; } } T.wake();
    if (out) { X = clamp(X * wide, -OUT * S, W + OUT * S); begin(plan((a) => comeIn(a, { steady: true })), .2); if (HINT.at) placeHint(HINT.now); }
    else if (before) { X = state === 'word' ? word.to : clamp(X * wide, edge(), W - edge()); for (const s of [step, ...queue]) if (s) s.x = clamp(s.x * wide, edge(), W - edge()); carry(.2); if (state === 'free' && step?.pace) begin(plan((a) => a.play('sitdown')), .2); if (HINT.at && state === 'free') placeHint(HINT.now); }
  }
  const edge = () => Math.min(W / 2, 126 * S);         // how close to the sides it sits, with room for its tail
  const brink = () => Math.min(edge(), 100 * S);       // and how close it walks, before its nose gets there
  const outside = () => X < edge() - 2 || X > W - edge() + 2;

  // ---- Where the cat is ----
  let state = 'word', X = 0, dir = 1;        // X is the middle of the cat; dir is 1 facing left, as drawn, and -1 facing right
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
  // Each bit of difference turns with the limb it is on ("turns" is how far every point has been turned), so a swinging tail never tears or swells.
  const left = new Float32Array(ALL); let shown = null, aimed = null, melt = 1, meltFor = .2, pending = 0, under = false, turned = null;
  // Between two moves it makes by itself, it also keeps the speed it had ("flow"), so one runs into the next instead of stopping dead and starting again.
  const drift = new Float32Array(ALL); let earlier = null, lastDt = 0, flowing = false, flow = 0;       // flow: 0 no, 1 just joined, 2 under way
  const carry = (seconds, flows = false) => { pending = seconds; flowing = flows; };
  const tame = () => { let most = 0; for (let i = 0; i < PTS; i += 2) most = Math.max(most, Math.hypot(drift[i], drift[i + 1])); const k = Math.min(1, 95 * S / (most * meltFor + 1e-6)); if (k < 1) for (let i = 0; i < ALL; i++) drift[i] *= k; };
  function show(target, dt, turns = null, moved = null) {      // moved: how far your hand took its neck this frame, which is never part of the difference
    if (pending && shown) { for (let i = 0; i < ALL; i++) left[i] = shown[i] - target[i] + (moved && i < PTS + 2 ? moved[i % 2] : 0); under = lowest(shown) > line + 1; melt = 0; meltFor = pending; turned = turns;
      flow = flowing && !turns && earlier && lastDt > .002 && dt > 0 ? 1 : 0; if (flow) { for (let i = 0; i < ALL; i++) drift[i] = i < PTS + 3 ? (shown[i] - earlier[i]) / lastDt : 0; tame(); melt = dt / meltFor; }
    } else { if (flow === 1 && dt > .002) { for (let i = 0; i < PTS + 3; i++) drift[i] -= (target[i] - aimed[i]) / dt; tame(); flow = 2; } melt += dt / meltFor; if (melt >= 1) flow = 0; }
    pending = 0; aimed = target; const k = melt >= 1 ? 0 : (1 - melt) ** 2 * (1 + 2 * melt), out = new Float32Array(target);
    if (k) for (let i = 0; i < ALL; i += 2) {
      let x = left[i], y = left[i + 1]; if (turns && turned && i < PTS + 2) { const t = turns[i / 2] - turned[i / 2], c = Math.cos(t), s = Math.sin(t); [x, y] = [x * c - y * s, x * s + y * c]; }
      out[i] += x * k; out[i + 1] += y * k;
    }
    if (flow && melt < 1) { const h = melt * (1 - melt) ** 2 * meltFor; for (let i = 0; i < PTS + 3; i++) out[i] += drift[i] * h; for (let i = 1; i < PTS; i += 2) if (out[i] > line && target[i] <= line + .5) out[i] = line; }
    if (state !== 'free' && !under) for (let i = 1; i < PTS; i += 2) if (out[i] > line) out[i] = line;        // paws never dip below the line
    if (dt > 0) { earlier = shown; lastDt = dt; } shown = out;
  }

  // ---- What its eyes are doing, on top of the drawing ----
  const mood = { face: 'open', want: 0, is: 0, blink: 0, next: 2 };
  const feel = (face, want = 1) => { if (face !== mood.face && want) { mood.from = mood.now && [...mood.now]; mood.mix = 0; } if (want) mood.face = face; mood.want = want; };
  function setEyes(p, dt) {
    mood.is += (mood.want - mood.is) * (1 - Math.exp(-dt * 16)); mood.mix = Math.min(1, (mood.mix ?? 1) + dt / .14);
    const goal = DATA.faces[mood.face]; mood.now = goal.map((v, i) => (mood.from ? lerp(mood.from[i], v, ease(mood.mix)) : v));
    for (let i = 0; i < 7; i++) p[PTS + 6 + i] = lerp(p[PTS + 6 + i], mood.now[i], mood.is);
    if ((state === 'held' || step?.watch) && mood.face !== 'asleep') {      // held, it still blinks, slowly and with contempt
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
      face(d, speed = 1) { if (me.dir === d) return; add('turn', { speed }); me.dir = d; add('turn2', { speed }); },          // the second half is drawn the other way round, so it carries straight on
      walk(n, more) { if (n < 1) return; add('walk', { pace: wander(n, more?.chase, more?.steady), ...more }); me.x -= me.dir * n * DATA.stride * S; },
      stroll(n, d) { a.face(d); add('setoff'); a.walk(n); add('sitdown'); },
      about() { add('about'); me.dir = -me.dir; add('about2'); },          // turns round without sitting down
      room: (d, side = edge()) => Math.max(0, Math.floor((d > 0 ? me.x - side : W - side - me.x) / (DATA.stride * S) + .001)),
    };
    write(a); return steps;
  }
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  // Off to wherever there is more space
  const wanderOff = (a, far) => { const l = a.room(1), r = a.room(-1), d = l > 0 && r > 0 && Math.abs(l - r) < 2 ? pick([1, -1]) : l > r ? 1 : -1, n = Math.min(d > 0 ? l : r, far); if (n > 0) a.stroll(n, d); else pace(a); };
  // Up and down: to one side, round, and back the other way, sometimes twice. It ends where there is room to sit.
  function pace(a) {
    const l = a.room(1, brink()), r = a.room(-1, brink()), d = l && r ? (some(.6) ? a.me.dir : -a.me.dir) : l ? 1 : -1, most = d > 0 ? l : r; if (!most) return a.play('look');
    const leg = (n) => a.walk(n, { steady: true }), any = (n) => 1 + Math.floor(Math.random() * n), first = narrow() ? most : any(Math.min(most, 4)); a.face(d); a.play('setoff'); leg(first); a.about();
    const more = a.room(a.me.dir, brink()) - first; if (more > 0 && some(.5)) { leg(first + any(Math.min(more, 3))); a.about(); }
    const stops = [...Array(9).keys()].filter((n) => { const x = a.me.x - a.me.dir * n * DATA.stride * S; return n && x > edge() - 1 && x < W - edge() + 1; }); leg(pick(stops)); a.play('sitdown');
  }
  // On a phone there are only a couple of steps from side to side. So for a proper walk it goes out one side, and comes back in from the other.
  const narrow = () => W < 9 * DATA.stride * S, OUT = 121, IN = 96, GONE = .5;          // how far past the side its middle is when its tail has gone, and when its nose is about to show, and how many strides it is out of sight
  function round(a) {
    const d = a.me.dir, stride = DATA.stride * S, x = d > 0 ? a.me.x : W - a.me.x, at = (x + OUT * S) / stride, land = (n) => W + IN * S - (n - at - GONE) * stride;          // as if it goes out on the left
    const n = pick([...Array(20).keys()].filter((n) => n > at && land(n) > edge() && land(n) < W - edge())), to = d > 0 ? land(n) : W - land(n);
    a.play('setoff'); const by = to - (a.me.x - d * n * stride); a.walk(n, { steady: true, round: { at, by } }); a.me.x = to; a.play('sitdown');
  }
  // Something came up while it was on its way out: it turns round, or carries on in, until all of it can be seen
  function comeIn(a, more) {
    const d = X < W / 2 ? -1 : 1, far = d < 0 ? edge() - X : X - W + edge(); if (dir !== d) { a.play('about', { coming: true }); a.me.dir = d; a.play('about2', { coming: true }); }
    a.walk(Math.max(1, Math.ceil(far / (DATA.stride * S))), { coming: true, ...more });
  }
  // Everything it does when nobody is playing with it, and how often. In between it mostly just sits.
  const some = (chance) => Math.random() < chance, lieDown = (a, then) => { a.play('lie'); then(); a.play('lie', { back: true, speed: 1.1 }); };
  const IDEAS = {
    look: [2, (a) => a.play('look')], wash: [2, (a) => a.play('wash')], stroll: [2.5, (a) => wanderOff(a, 1 + Math.ceil(Math.random() * 4))],
    pace: [1.8, pace], round: [3, round],
    stretch: [2, (a) => a.play('stretch')],
    loaf: [1.1, (a) => lieDown(a, () => { a.play('loaf', { times: some(.5) ? 2 : 1 }); if (some(.35)) { a.play('roll'); a.play('loaf'); } })],
    roll: [1, (a) => lieDown(a, () => { a.play('roll'); if (some(.6)) a.play('loaf'); })],
    meddle: [5, meddle],
    nap: [1.2, (a) => { a.play('doze'); a.play('sleep', { times: 2 }); a.play('stir'); a.play('sleep', { times: some(.5) ? 3 : 2 }); a.play('rouse'); if (some(.7)) a.play('stretch'); }],
  };
  let lately = ['stretch'], sat = true, still = 3;      // the last few things it did, so it doesn't repeat itself, and how many since it last went for a walk. It starts with one, because most people only watch for a minute
  const WALKS = /^(stroll|pace|round)$/, RESTLESS = .8, MOST = 3, weigh = (k) => IDEAS[k][0] * (WALKS.test(k) ? 1 + RESTLESS * still : 1);          // the longer it has stayed put, the more it feels like a walk, and after three things it always goes for one
  function think() {
    if (window.TRY?.soon) { TRY.soon = null; return plan(meddle); }
    if (pet.on && !outside() && !inMouth()) return plan((a) => { if (STANDS.test(step.clip)) a.play('sitdown', { mood: 'content' }); sitForIt(a); });
    if (outside() && !calm.matches) return plan((a) => { if (!STANDS.test(step.clip)) a.play('setoff'); comeIn(a, { steady: true }); });
    if (NIGHT.on) return bedtime(); if (due() && !inMouth() && !toy()) return hint(due());
    const something = playing(); if (something) return something;
    if (!sat && some(.45)) { sat = true; return plan((a) => a.play('sit', { wait: 2 + Math.random() * 2.4 })); } sat = false;
    const ok = Object.keys(IDEAS).filter((k) => !lately.includes(k) && !(k === 'stretch' && lately.at(-1) === 'nap') && (k !== 'nap' || clock - touched > NAP_AFTER) && (k !== 'round' || narrow()) && (k !== 'meddle' || lying().length) && (still < MOST || WALKS.test(k)));
    let r = Math.random() * ok.reduce((s, k) => s + weigh(k), 0); const idea = ok.find((k) => (r -= weigh(k)) < 0) || 'look'; still = WALKS.test(idea) ? 0 : still + 1;
    lately = [...lately, idea].slice(-3); return plan(IDEAS[idea][1]);
  }
  // ---- The notes ----
  // The first time it has nothing to do, it sits still while "you can pick me up" is written next to it. Once you have picked it up and dropped it, it sits down for "grab a letter to play with me". "Rub my head for purrs" comes last, when no note has been there for a while.
  // If something comes up before you can have read a note, it tries again later. If you have already done what it says, it never comes.
  let dropped = false, noted = 0; const APART = 10, note = HINT.notes, due = () => (!note.pick.told ? 'pick' : dropped && !note.letters.told && pointAt().length ? 'letters' : !note.pet.told && clock - noted > APART ? 'pet' : null);
  const pointAt = () => LETTERS.filter((o) => o.state === 'home' && o.born && Math.abs(o.home.y - LETTERS[0].home.y) < word.size * .5).map((o) => ({ x: o.home.x, y: o.home.y + Math.min(...o.hull.map(([, v]) => v)) }));          // the letters on the top line that are in their place
  function placeHint(name) {
    if (name === 'letters') { const [left, top, right] = word.box; HINT.place(name, pointAt(), S, W, { high: top, middle: word.lines.length > 1 ? (left + LETTERS[HELLO.first.length - 1].home.x) / 2 : (left + right) / 2 }); return; }
    const { p } = drawing('sit', 0); let top = Infinity; for (let i = 1; i < NEAR; i += 2) top = Math.min(top, p[i]); HINT.place(name, [{ x: X + dir * (p[PTS] - 126) * S, y: line + (top - 200) * S }], S, W, { dir, low: word.box[3] });
  }
  function hint(name) { X = clamp(X, edge(), W - edge()); placeHint(name); return plan((a) => a.play('sit', { hint: name, gaze: .5, wait: HINT.lasts })); }
  function writeHint(dt) {
    const sitting = state === 'free' && step.hint, name = calm.matches ? state === 'free' && !NIGHT.on && !fade && due() : (pressed || (t > HINT.wait && t < HINT.over)) && sitting, on = !!name && (!HINT.at || HINT.now === name);
    if (on && !HINT.at) placeHint(name); if (sitting && t > HINT.over - 1) note[sitting].told = true; if (HINT.at && !on) noted = clock; HINT.tick(dt, on, !sitting);
  }
  // ---- Bedtime ----
  // At night it only sleeps. Letters don't wake it. Being touched does: it gets up, or lands, gives you a look, and goes back to sleep.
  const ASLEEP = /^(doze|sleep|stir)$/, brow = (p) => [p[PTS] - dir * 12 * S, p[PTS + 1] - 40 * S, -dir];           // where the z's come out: just above its head, going the way it faces
  function bedtime() {
    if (inMouth()) return plan((a) => a.play('putdown', { at: .42, act: () => letDrop() }));            // it puts the letter down first
    return plan((a) => { if (!ASLEEP.test(step.clip)) a.play('doze'); else if (step.clip === 'sleep') a.play('stir'); a.play('sleep', { times: 3 + Math.floor(Math.random() * 4) }); });
  }
  // It has just turned night or day. Whatever it was doing, it finishes or gets up from, and then it goes to sleep, or wakes up.
  function dusk(on) {
    if (calm.matches) { if (state === 'free') { fade = { p: shown, t: 0 }; melt = 1; begin(plan((a) => a.play(on ? 'sleep' : 'sit'))); } return; }
    if (state !== 'free') return; const c = step.clip, turnBack = (then) => { const now = along(step); begin(then); t = (clips[c].length - now) / step.speed; };           // halfway there, it goes back the way it came
    if (!on) {
      play.next = Math.max(play.next, clock + 7); play.prey = null; touched = clock;            // it has slept enough: no nap or theft just yet
      const bed = queue.findIndex((s) => s.clip === 'doze'); if (bed >= 0 && !ASLEEP.test(c)) queue.length = bed;            // it hadn't lain down yet, so it doesn't
      if (c === 'doze' && !step.back) turnBack(plan((a) => { a.play('doze', { back: true, speed: 1.7 }); a.play('sit', { wait: 1.2 }); }));
      else if (ASLEEP.test(c)) begin(plan((a) => { a.play('rouse'); a.play('stretch'); a.play('sit', { wait: 1.5 }); }), .3);
      return;
    }
    play.prey = null; if (inMouth()) { if (!/^(take|putdown)$/.test(c)) begin(bedtime(), .3); else queue = []; return; }
    if (c === 'doze' && step.back) return turnBack([...plan((a) => a.play('doze', { speed: 1 })), ...plan((a) => a.play('sleep', { times: 4 }))]);
    if (ASLEEP.test(c)) return void (queue = []); if (standUp((a) => a.play('doze'), 1.3)) return;
    if (BUSY.test(c)) return void (queue = halves(c, queue[0]?.clip) ? [queue[0]] : []);
    if (step.coming) return void (queue = []); if (outside()) return begin(plan((a) => comeIn(a, { steady: true })), .25);          // it comes back in to sleep
    begin(plan((a) => { if (step.up || step.pace) a.play('sitdown', { speed: 1.1 }); a.play('doze'); }), .35);
  }
  // ---- The count ----
  // The first time you play with him, one is added to a number that nothing on the page shows (counter.js). This browser remembers that it has been counted, and nothing about you is sent.
  let counted = !/^((www\.)?kengo\.ca|localhost|127\.0\.0\.1)$/.test(location.hostname); const COUNTED = 'kengo-played';
  function countMe() {
    if (counted) return; counted = true; try { if (localStorage.getItem(COUNTED)) return; } catch {}
    fetch('/played', { method: 'POST', keepalive: true }).then((r) => { if (r.ok) localStorage.setItem(COUNTED, 'yes'); }).catch(() => {});
  }
  // ---- Being petted ----
  // A mouse strokes it by moving back and forth over it, without pressing. A finger strokes it by rubbing it any way you like. Only a clear pull upwards picks it up ("pulled", below).
  // "is" is how much it is being petted right now, from 0 to 1, and "lean" is where your hand is: 0 in front of its face, 1 behind its ears. Both follow your hand a little late.
  const pet = { id: null, on: false, is: 0, lean: .5, at: 0, path: 0, last: -9, since: 0, x: 0, y: 0, long: 0, rolled: false, off: false, from: null, tug: 0 };
  const PET = { starts: 70, takes: .3, stops: .55, lingers: 1.1, lies: 6, rolls: 13, room: 34 };          // how far (in drawing units) and how long a mouse strokes before it counts, how long a pause ends it, how long it goes on purring, when it lies down and rolls over, and how far beside it a finger still counts as stroking
  const pettable = () => state === 'free' && !outside() && !step.rush && !step.on && !/^(land|pinned|take|up|over|aim|hunker|getup|rise|bat\d)$/.test(step.clip);
  function stroke(e) {
    const far = Math.hypot(e.clientX - pet.x, e.clientY - pet.y); if (clock - pet.last > PET.stops) { pet.path = 0; pet.since = clock; }
    pet.path += clock - pet.last > PET.stops ? 0 : far; pet.x = e.clientX; pet.y = e.clientY; pet.off = pet.id !== null && !near(pet.x, pet.y, PET.room * S); if (!pet.off && (far > .5 || pet.path === 0)) pet.last = clock;
    pet.at = clamp(((e.clientX - X) * dir / S + 126 - 84) / 62, 0, 1);
    if (!pet.on && pettable() && (pet.id !== null ? !pet.off && !rising() : pet.path > PET.starts * S && clock - pet.since > PET.takes)) { pet.on = true; pet.lean = pet.at; touched = clock; }
  }
  const unpet = () => { pet.on = pet.off = false; pet.id = pet.from = null; pet.last = -9; };
  function petting(dt) {
    if (pet.on && (!pettable() || ((pet.id === null || pet.off) && clock - pet.last > PET.stops))) pet.on = false;
    pet.is += ((pet.on ? 1 : 0) - pet.is) * (1 - Math.exp(-dt * (pet.on ? 7 : 4))); if (pet.is < .002) pet.is = 0; pet.lean += (pet.at - pet.lean) * (1 - Math.exp(-dt * 5));
    pet.long = pet.on ? pet.long + dt : clock - pet.last > 4 ? 0 : pet.long; if (!pet.long) pet.rolled = false;
    pet.hum = clamp((pet.hum || 0) + (pet.on ? dt / .5 : -dt / PET.lingers), 0, 1); SOUND.purr(state === 'free' ? pet.hum : 0); if (state !== 'free') pet.hum = 0;
    const tug = pet.id !== null && rising() && !calm.matches ? clamp((pet.from.y - pet.y) / (LIFT.far * S), 0, 1) : 0; pet.tug += (tug - pet.tug) * (1 - Math.exp(-dt * (tug > pet.tug ? 18 : 9))); if (pet.tug < .002) pet.tug = 0;
    if (pet.on && (pet.long > 1 || (HINT.at && HINT.now === 'pet'))) { note.pet.told = true; countMe(); }
    if (calm.matches) pet.is = 0; if (!pet.on || calm.matches) return; if (inMouth()) return;          // carrying a letter, it purrs and carries on
    touched = clock; play.cool = Math.max(play.cool || 0, .4); play.next = Math.max(play.next, clock + 5);          // no thieving while it is being nice
    if (step.hint === 'pet') return void begin(plan(sitForIt), .3);          // you did what the note says
    const c = step.clip; if (step.pet || step.hint || ASLEEP.test(c) || c === 'loaf' || c === 'roll') { if (!NIGHT.on) enjoy(c); return; }
    if (step.pace) return void begin(plan((a) => { a.play('sitdown', { speed: 1.1, mood: 'content' }); sitForIt(a); }), .3);          // it was walking: it sits down for this
    if (/^(sit|look|wash)$/.test(c) || step.watch) { const up = step.up; return void begin(plan((a) => { if (up) a.play('sitdown', { speed: 1.2, mood: 'content' }); sitForIt(a); }), .35); }
    if (!queue[0]?.pet) queue = halves(c, queue[0]?.clip) ? [queue[0]] : c === 'lie' && step.back ? plan(sitForIt) : c === 'lie' ? plan((a) => { a.play('loaf'); a.play('lie', { back: true, speed: 1.1 }); }) : [];          // it finishes what it is doing first
  }
  // Purring, it trembles: too little to see as movement, just enough to look alive. Its feet stay put.
  function shiver(q) { const by = Math.sin(clock * 23 * TAU) * .5 * S * pet.hum; for (let i = 0; i < PTS + 2; i += 2) q[i] += by * clamp((line - q[i + 1]) / (60 * S), 0, 1); }
  // Pulled up, it stretches a little towards the finger before it comes along, so you can tell that it is about to
  const TUG = .1;
  function reachFor(p, n) { const by = TUG * ease(pet.tug); for (let i = 0; i < n; i += 2) { p[i] = X + (p[i] - X) * (1 - by * .4); p[i + 1] -= Math.max(0, line - p[i + 1]) * by; } return p; }
  const sitForIt = (a) => a.play('sit', { pet: true, wait: .9, mood: 'content' });
  // It has had a while of this: it lies down, and after a while longer it rolls over
  function enjoy(c) {
    if (step.pet && c === 'sit' && pet.long > PET.lies) begin(plan((a) => { a.play('lie', { mood: 'content' }); a.play('loaf', { mood: 'content' }); a.play('lie', { back: true, speed: 1.1 }); }), .3);
    else if (c === 'loaf' && pet.long > PET.rolls && !pet.rolled) { pet.rolled = true; begin(plan((a) => { a.play('roll'); a.play('loaf', { mood: 'content' }); a.play('lie', { back: true, speed: 1.1 }); }), .3); }
  }
  // It has just landed. It would like you to know that it meant to do that.
  function react() {
    drops = clock - lastDrop < 9 ? drops + 1 : 1; lastDrop = clock;
    if (NIGHT.on) return plan((a) => { a.play('sitdown', { mood: 'cross' }); a.play('sit', { mood: 'cross', wait: 1.1 }); });
    if (due() && due() !== 'pet') return plan((a) => a.play('sitdown', { mood: drops > 1 ? 'cross' : 'calm' }));            // there is a note to write first
    if (drops > 2) { drops = 0; return plan((a) => { const l = a.room(1), r = a.room(-1), d = a.me.dir > 0 ? (l > 0 ? 1 : 0) : r > 0 ? -1 : 0; if (d) a.walk(Math.min(3, d > 0 ? l : r)); a.play('sitdown', { mood: 'cross' }); a.play('sit', { mood: 'cross' }); a.play('wash'); }); }     // that's enough: it walks off
    return plan((a) => { a.play('sitdown', { mood: drops > 1 ? 'cross' : 'calm' }); a.play(drops > 1 ? 'wash' : pick(['wash', 'wash', 'look'])); });
  }
  const begin = (steps, seconds) => { const flows = state === 'free'; state = 'free'; queue = steps; step = queue.shift(); t = 0; if (seconds) carry(seconds, flows); };

  // Walking: dawdle, stop with a paw in the air, then hurry. A little different every time.
  // Returns one row per frame: [frame, strides walked, how low it creeps, how curious its eyes are, blink, look x, look y].
  function wander(all, chase, steady) {      // chasing something, it skips the dawdling. A steady walk has no stops and no hurry
    const spots = chase || steady ? [] : [1.13, 1.63, 2.13].filter((s) => s < all - 1), stop = spots.length ? pick(spots) : Infinity, pause = .8 + Math.random() * .7;   // .13 and .63: a front paw is up
    const rows = []; let d = 0, v = 0, waited = chase ? pause : 0, low = 0, keen = 0, lx = -.4, ly = 0;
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
      keen = toward(keen, !chase && waited > .08 && d < all - .4 ? 1 : 0, dt / .2);
      lx = toward(lx, waited > .08 && waited < pause ? .6 : -.4, 6 * dt); ly = toward(ly, waited > .08 && waited < pause ? -.9 : 0, 6 * dt);
    }
    return rows;
  }
  const halves = (a, b) => /^(turn|about)$/.test(a) && b === a + '2';          // both halves of turning round
  const STANDS = /^(land|getup|take|putdown|setoff|walk|about2?)$/, SITS = /^(sit|look|wash|stretch|lie|doze|spy|hunker|turn|bat\d|setoff)$/;       // which moves end standing up, and which start sitting down
  const lasts = (s) => s.wait || s.rush || (s.pace ? s.pace.length / 60 : s.times > 1 ? clips[s.clip].length : (s.until ?? (s.back ? clips[s.clip].length - clips[s.clip].ends().wake / 60 : clips[s.clip].ends().rest / 60)) - (s.from || 0) + (s.hold || 0)) / (s.speed || 1);
  const along = (s) => { const u = t * (s.speed || 1) + (s.from || 0), h = s.hold || 0; return u < COCKED ? u : Math.max(COCKED, u - h); };        // how far into its drawing a step is. A swat can hang for a moment with the paw drawn back
  // From one step to the next: skip the standing still, and keep moving.
  function join(last, next) {
    if (last.rush || next.rush || halves(last.clip, next.clip)) return;                // turning around swaps left and right, and a leap has its own run-up
    if (next.bat === undefined && !next.wait && !next.watch && !next.pace && !next.from) next.from = (next.back ? clips[next.clip].frames - clips[next.clip].ends().rest : clips[next.clip].ends().wake) / 60;
    if (next.watch && last.bat !== undefined) Object.assign(play, { keen: last.paw === 'pat' ? .5 : 1, keenV: 0, tall: clamp(last.bat - 1, 0, 1) });
    carry(next.bat !== undefined ? .15 : JOIN, true);
  }

  function free(dt) {
    const real = dt; if (calm.matches) dt = 0;                // reduced motion: it sits still until you pick it up
    t += dt; if (step.watch && !calm.matches) { const next = decide(dt); if (next) {
      if (step.up && SITS.test(next[0].clip) && next[0].clip !== 'setoff') next.unshift({ clip: 'sitdown', x: next[0].x, dir: step.dir, speed: 1.5, gaze: .5 });
      begin(next, next[0].bat !== undefined ? .16 : .22);
    } }
    if (step.pet && pet.on) step.wait = t + .9;          // it stays for as long as you go on
    for (let end; t >= (end = lasts(step)); ) {
      t -= end; if (pet.on && step.clip === 'loaf' && step.times === undefined) continue;
      if (step.times > 1) { step.times--; continue; }
      const last = step; if (last.rush) return takeOff(last.clip, last.on); if (last.watch) t = 0;
      if (!queue.length) queue = last.clip === 'land' && !last.leapt && !toy() ? react() : think();
      if (STANDS.test(last.clip) && SITS.test(queue[0].clip) && !queue[0].watch) queue.unshift({ clip: 'sitdown', x: queue[0].x, dir: queue[0].dir, speed: 1.3, mood: queue[0].mood });          // it can only do those sitting down
      step = queue.shift(); join(last, step);
      if (step.rush && !step.theft) step.clip = above(step.on) < 170 ? 'over' : 'up';          // up or along is settled at the last moment, because you may have moved it
    }
    const s = step, f = (s.back ? clips[s.clip].length - along(s) : along(s)) * 60; let d, x = s.x;
    if (s.at && along(s) >= s.at) { s.at = 0; s.act(); if (s !== step) return free(0); }
    if (s.rush) d = drawing(s.clip, OFF * (t / s.rush) ** 2);                  // pushing off, faster and faster
    else if (s.bat !== undefined) {            // until the paw is on its way, it keeps aiming at where the thing is now
      const paw = s.paw || 'bat', most = paw === 'pat' ? 2 : 3; if (s.on && f < 10) s.bat += (clamp(armFor(above(s.on)).bat + (s.miss || 0), 0, most) - s.bat) * (1 - Math.exp(-dt * 12)); s.bat = Math.min(s.bat, most);
      const i = Math.min(most - 1, Math.floor(s.bat)); d = blend(drawing(paw + i, f), drawing(paw + (i + 1), f), s.bat - i);
    }
    else if (s.watch) { d = s.up ? drawing('setoff', 60) : ready(); }
    else if (s.pace) {                            // the loop is measured in strides, so feet stay where they land at any speed
      const [gone, low, keen, wink, lx, ly] = read(s.pace, f), F = DATA.faces, at = (gone % 1) * 60, half = low < .5;
      d = blend(drawing(half ? 'walk' : 'slink', at), drawing(half ? 'slink' : 'creep', at), low * 2 - (half ? 0 : 1));
      d.p[PTS + 4] -= .7 * lx; d.p[PTS + 5] -= 2.4 * ly; d.p[PTS + 13] = wink;
      for (let i = 0; i < 7; i++) d.p[PTS + 6 + i] = lerp(lerp(F.open[i], F.curious[i], keen), F.focus[i], low * .9);       // awake, then curious, then set on where it's going
      x -= s.dir * gone * DATA.stride * S; if (s.round && gone > s.round.at) x += s.round.by;          // out of sight, it goes round to the other side
    } else {
      d = drawing(s.clip, f); if (s.clip === 'sit' && pet.is) d = blend(d, blend(drawing('pet0', f), drawing('pet1', f), ease(pet.lean)), ease(pet.is));          // its head goes to your hand
      if (s.clip === 'land') {               // a small drop barely bends its legs; a big one flattens it
        d = blend(drawing('land', clips.land.frames), d, s.hard);
        if (s.dropped !== undefined) DUST.slide(soles()[s.vx > 0 ? 0 : 1], S, s.vx * dt, s.dropped);          // from the paws at the back of the way he is sliding
        s.x += s.vx * dt; s.vx *= Math.exp(-dt / .07); const safe = clamp(s.x, edge(), W - edge()); if (safe !== s.x) { s.x = safe; s.vx = 0; }
        for (const later of queue) later.x = s.x;
        x = s.x;
      }
    }
    X = x; dir = s.dir; look(d, s, real);
    const nice = pet.on && !pressed; feel(nice ? 'content' : s.mood || mood.face, pressed || nice || s.mood ? 1 : 0); if (pressed && clock - pressed.at > .12) feel('startled');
    if (!s.pace) d.p[PTS + 13] = pressed ? 0 : d.p[PTS + 13];
    const q = place(d, x, dir), nape = [x + dir * (d.nape[0] - 126) * S, line + (Math.min(d.nape[1], 190) - 200) * S]; if (pet.tug) { reachFor(q, PTS + 2); reachFor(nape, 2); } if (pet.hum && !calm.matches) shiver(q); if (s.clip === 'sleep' && !pressed) NIGHT.snore(...brow(q), along(s), pet.on); if (s.bat !== undefined && !s.done && along(s) >= .2) { s.done = true; if (s.on) swipe(s.on, q, false, PAWS[s.paw || 'bat']); }
    return { q, nape };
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
      const T = LIMP[name], l = line(name), cuts = limbs[name].cuts, n = cuts.length, ends = [0, ...cuts].map((c) => spot(l, c * l.long)), c = { name, T, l, n, a: new Float64Array(n), v: new Float64Array(n), aim: new Float64Array(n), tone: 0, scale: new Float64Array(n).fill(1), slip: [0, 0] };
      c.long = ends.slice(1).map((e, i) => Math.hypot(e[0] - ends[i][0], e[1] - ends[i][1])); c.rest = ends.slice(1).map((e, i) => Math.atan2(e[0] - ends[i][0], e[1] - ends[i][1]));
      c.mass = T.mass; c.beyond = c.mass.map((_, i) => c.mass.slice(i).reduce((x, y) => x + y));           // the weight each joint carries
      c.pull = c.mass.map((_, i) => { let far = 0, sum = 0; for (let k = i; k < n; k++) { far += c.long[k]; sum += c.mass[k] * far; } return sum; }); c.heft = c.mass.map((_, i) => { let far = 0, sum = 0; for (let k = i; k < n; k++) { far += c.long[k]; sum += c.mass[k] * far * far; } return sum; });
      c.mid = cuts.map((e, i) => (e + (cuts[i - 1] || 0)) / 2 * l.long); return c;
    };
    const spine = chain('body'), legs = ['f1', 'b1', 'tail', 'f2', 'b2'].map(chain), all = [spine, ...legs], joints = [0, ...limbs.body.cuts]; const rods = all.reduce((at, c) => (c.at = at) + c.n, 0);
    const level = (d) => { const r = spine.l.rest; let k = 0; while (k < r.length - 2 && r[k + 1][1] < d) k++; return clamp((k + clamp((d - r[k][1]) / (r[k + 1][1] - r[k][1]), 0, 1)) * spine.l.step, 0, spine.l.long); };
    const pin = (l, u, p) => { const q = spot(l, u); return { u, f: p[0] - q[0], d: p[1] - q[1] }; }, onSpine = (p) => pin(spine.l, level(p[1]), p);
    for (const c of legs) { const p = c.l.rest[0], i = Math.min(spine.n - 1, joints.findLastIndex((e) => e * spine.l.long <= level(p[1]) + 1)), from = spot(spine.l, joints[i] * spine.l.long); c.root = { i, f: p[0] - from[0], d: p[1] - from[1] }; c.hold = onSpine(p); }
    const hub = at(0, neck), points = skin.map((s, i) => {
      const p = at(i), on = []; let body = 1;
      for (let k = 0; k < s.length; k += 3) { const name = order[s[k]], w = s[k + 2]; body -= w; on.push(name === 'head' ? { w, head: true, f: p[0] - hub[0], d: p[1] - hub[1] } : (() => { const c = legs.find((x) => x.name === name); return { w, l: c.l, ...pin(c.l, s[k + 1], p) }; })()); }
      return { body: { w: body, l: spine.l, ...onSpine(p) }, on };
    });
    const face = new Float32Array(ALL - PTS); { const [hx, hy, size, tilt, ...rest] = eyes; face.set([nape[0] - hx - hub[0], hy - nape[1] - hub[1], tilt * Math.PI / 180, size, ...rest]); }
    const flat = Float32Array.from(shape), [mx, my] = middle(flat); return { spine, legs, all, points, hub: onSpine(hub), top: spine.l.rest[0], face, lean: Math.atan2(nape[0] - mx, my - nape[1]), head: { a: 0, v: 0, slip: [0, 0] }, rods, like: null, stretch: { y: 0, v: 0 }, root: { f: 0, d: 0, vf: 0, vd: 0 }, spare: 0 };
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
  // The angle of every rod in a drawing, at any frame
  const bonesAt = (name, f) => read(clips[name].bones, clamp(f, 0, clips[name].frames));
  // Start hanging from the pose it is in: bones are its angles, lengths and places, lean how far the whole body is tipped, spin how fast it is turning.
  function goLimp(bones, lean, spin, tilt, hub) {
    const { all, head, root, legs } = DOLL;
    for (const c of all) for (let i = 0; i < c.n; i++) { c.a[i] = bones[c.at + i] + lean; c.v[i] = spin; c.aim[i] = 0; }
    head.a = tilt + lean; head.v = 0; hang(); DOLL.like = { bones, whole: lean, at: hub, now: true };
  }
  const hang = () => { DOLL.root.at = false; DOLL.spare = 0; for (const c of DOLL.legs) c.was = null; };
  // Or the other way: steer into a drawing, each joint turning there smoothly from however fast it was going. "whole" is how far that drawing is turned.
  function steer(bones, tilt, whole, dt, hub) {
    DOLL.fresh += dt; const n = Math.ceil(dt * 240), h = dt / (n || 1), w = 7 + 19 * ease(DOLL.fresh / .13), go = (o, k, goal, x) => { let v = o.v[k]; for (let i = 0; i < n; i++) { v += (w * w * (goal - x) - 2 * w * v) * h; x += v * h; } o.v[k] = v; return x; };
    for (const c of DOLL.all) for (let i = 0; i < c.n; i++) c.a[i] = go(c, i, bones[c.at + i], c.a[i] - DOLL.whole) + whole;
    const { head, stretch } = DOLL, nod = { v: [head.v] }, pull = { v: [stretch.v] }; head.a = go(nod, 0, tilt, head.a - DOLL.whole) + whole; head.v = nod.v[0]; stretch.y = go(pull, 0, 0, stretch.y); stretch.v = pull.v[0]; DOLL.whole = whole; DOLL.like = { bones, whole, at: hub };
  }
  function takeOver(whole, rate) { DOLL.whole = whole; DOLL.fresh = 0; for (const c of DOLL.all) for (let i = 0; i < c.n; i++) c.v[i] -= rate; DOLL.head.v -= rate; }
  const hubOf = (d) => { const t = d.p[PTS + 2] - DOLL.face[2], c = Math.cos(t), s = Math.sin(t), [f, h] = DOLL.face; return [d.nape[0] - d.p[PTS] - f * c - h * s, d.p[PTS + 1] - d.nape[1] - h * c + f * s]; };        // where a drawing's head joins on
  const tiltOf = (d) => d.p[PTS + 2] - DOLL.face[2], INTO = .24, SETTLE = .32;        // seconds from skeleton to drawing: when it is let go, and when it is set down
  const settled = (t) => ease((t - .12) / (SETTLE - .12));        // it gets a head start before the drawing takes over
  const mixIn = (q, rig, u) => { for (let i = 0; i < ALL; i++) q[i] = lerp(rig[i], q[i], u); };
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
  function skin(x0, y0, dt, floor = Infinity) {
    const turns = new Float32Array(PTS / 2 + 1), { spine, legs, all, points, hub, top, face, head, stretch } = DOLL, q = new Float32Array(ALL), y = stretch.y / 172, long = 1 + (y > 0 ? JELLY.most : JELLY.most * .5) * Math.tanh(y / (y > 0 ? JELLY.most : JELLY.most * .5)), thin = 1 / Math.sqrt(long);
    // Lengths and places drift from the drawing it came from to its own, or towards the drawing it is steering into.
    const { like, rods } = DOLL, soon = like?.now ? 1 : 1 - Math.exp(-dt * (like ? (floor < 999 ? 60 : 26) : 15)), wc = Math.cos(like?.whole || 0), ws = Math.sin(like?.whole || 0);
    const place = (o, [f, d, t], at) => { let a = 0, b = 0; if (at) { const x = at[0] * wc + at[1] * ws - f, y = at[1] * wc - at[0] * ws - d, c = Math.cos(t), s = Math.sin(t); a = x * c - y * s; b = y * c + x * s; } const l = o.slip; l[0] += (a - l[0]) * soon; l[1] += (b - l[1]) * soon; const c = Math.cos(t), s = Math.sin(t); return [f + l[0] * c + l[1] * s, d + l[1] * c - l[0] * s]; };
    const ride = (p, l, k1) => { const k = Math.min(l.turn.length - 2, Math.floor(p.u / l.step)), v = p.u / l.step - k, t = lerp(l.turn[k], l.turn[k + 1], v), c = Math.cos(t), s = Math.sin(t); return [lerp(l.now[k][0], l.now[k + 1][0], v) + (p.f * c + p.d * s) * k1, lerp(l.now[k][1], l.now[k + 1][1], v) + (p.d * c - p.f * s) * k1, t]; };
    all.forEach((c, which) => {
      const l = c.l, m = c.mid, far = (i) => c.a[i] - c.rest[i], k1 = c === spine ? long : 1, size = l.size ||= new Float64Array(l.turn.length); let i = 0;
      for (let i = 0; i < c.n; i++) c.scale[i] += ((like ? like.bones[rods + c.at + i] / c.long[i] : 1) - c.scale[i]) * soon;
      for (let k = 0; k < l.turn.length; k++) { const u = k * l.step; while (i < m.length - 1 && m[i + 1] < u) i++; const j = Math.min(i + 1, m.length - 1), v = u <= m[0] || i === j ? 0 : ease((u - m[i]) / (m[j] - m[i])); l.turn[k] = lerp(far(i), far(j), v); size[k] = lerp(c.scale[i], c.scale[j], v) * k1; }
      const t0 = l.turn[0], from = c === spine ? [top[0] * Math.cos(t0) + top[1] * Math.sin(t0), top[1] * Math.cos(t0) - top[0] * Math.sin(t0), t0] : ride(c.hold, spine.l, thin); l.now[0] = place(c, from, like && [0, 1].map((k) => like.bones[2 * rods + 2 * which + k])); if (c.name === 'tail') l.now[0][1] = Math.min(l.now[0][1], floor - 11);
      for (let k = 1, before = l.turn[0], bent = false, way = 0; k < l.now.length; k++) { const t = (l.turn[k] + before) / 2; before = l.turn[k]; const co = Math.cos(t), si = Math.sin(t), f = l.rest[k][0] - l.rest[k - 1][0], d = l.rest[k][1] - l.rest[k - 1][1], k2 = (size[k] + size[k - 1]) / 2; let df = (f * co + d * si) * k2, dd = (d * co - f * si) * k2;
        if (c.name === 'tail') {             // where the tail meets the line it curves backwards and lies along it
          const far = Math.hypot(df, dd), room = (floor - 8 - l.now[k - 1][1]) / 22, down = room >= 1 ? 1 : room > 0 ? Math.sqrt(1 - (1 - room) ** 2) : Math.max(-.5, room);
          const was = Math.atan2(df, dd); let go = was;
          if (dd > down * far) { go += (-Math.acos(clamp(down, -1, 1)) - was) * ease((.55 - df / far) / .5); bent = true; }
          if (bent && k > 1) { let by = go - way; by -= TAU * Math.round(by / TAU); go = way + clamp(by, -far / 13, far / 13); }      // never sharper than a tail can bend
          l.turn[k] += go - was; df = far * Math.sin(go); dd = far * Math.cos(go); way = go;
        }
        l.now[k] = [l.now[k - 1][0] + df, l.now[k - 1][1] + dd]; }
    });
    const [hf, hd] = place(head, ride(hub, spine.l, thin), like?.at), hc = Math.cos(head.a), hs = Math.sin(head.a), onHead = (p) => [hf + p.f * hc + p.d * hs, hd + p.d * hc - p.f * hs, head.a], put = (i, f, d) => { q[i] = x0 - dir * f * S; q[i + 1] = y0 + d * S; };
    points.forEach(({ body, on }, i) => { let [f, d, t] = ride(body, spine.l, thin); f *= body.w; d *= body.w; t *= body.w; for (const p of on) { const [x, y_, t_] = p.head ? onHead(p) : ride(p, p.l, 1); f += p.w * x; d += p.w * y_; t += p.w * t_; } put(2 * i, f, d); turns[i] = dir * t; });
    q.set(face, PTS); put(PTS, ...onHead({ f: face[0], d: face[1] })); q[PTS + 2] = dir * (face[2] + head.a); turns[PTS / 2] = dir * head.a; DOLL.like = null; return { q, turns };
  }

  // ---- Meet Kengo ----
  // The o starts out filled in. Its middle is the cat: it drops out, straight down, and the o stays where it is.
  // One line if the o has room under it for the cat to get up, otherwise two lines from the left.
  const word = { t: 0, age: 0, struck: 0, round: false, bob: 0, bobv: 0, fill: [0, 0], tall: 0, hurry: false, keys: [], end: 0, u: 0, v: 0, hit: -1, x: 0, y: 0, r: 0, to: 0, size: 0, lines: [] };
  const LETTERS = [...HELLO.first + HELLO.last].map((c) => T.add(c, T.shapeOf(c))), O = LETTERS.at(-1);
  function setWords() {
    const set = (size, text) => { const { wide, at } = T.SET[text], k = size / 100; return { size, wide: wide * k, o: (wide - at.at(-1)) * k / 2 }; };          // how wide the line is, and half of its o
    const both = `${HELLO.first} ${HELLO.last}`, far = W - edge(); let m = set(Math.min(W * .125, line * .26, 104), both), x = (W - m.wide) / 2, y = line * .46;
    if (x + m.wide - m.o <= far) word.lines = [[both, x, y]];
    else { m = set(Math.min(W * .225, line * .22, 104), HELLO.last); x = Math.max(20, W * .07); y = line * .5; word.lines = [[HELLO.first, x, y - m.size], [HELLO.last, x, y]]; }
    let i = 0; const k = m.size / 100;
    for (const [text, x0, y0] of word.lines) [...text].forEach((c, n) => { if (c === ' ') return; const o = LETTERS[i++]; T.resize(o, k); o.home = { x: x0 + (T.SET[text].at[n] + o.shape.x) * k, y: y0 + o.shape.y * k }; });
    const [, left, top] = word.lines[0]; word.box = [left, top - 74 * k, left + Math.max(...word.lines.map(([text]) => T.SET[text].wide)) * k, word.lines.at(-1)[2] + 21 * k];
    const fill = O.shape.hole.map((v) => (v + 4) * k);         // a little bigger than the hollow, so no white shows round it
    Object.assign(word, { size: m.size, x: O.home.x, y: O.home.y, fill, tall: O.hull.reduce((most, [, v]) => Math.max(most, Math.abs(v)), 0), r: Math.sqrt(fill[0] * fill[1]) }); word.to = clamp(word.x, edge(), far);
    // When each key is pressed, and where the cursor is after it: [when, x, the baseline, and 'space' or 'enter' if it is one of those]. A space or a new line is a key too. The o is never typed: that's him.
    let t = HELLO.wait; const { wait, key, line: enter } = HELLO, [text0, x0, y0] = word.lines[0]; word.keys = [[0, x0, y0]]; i = 0;
    word.lines.forEach(([text, x, y], row) => {
      if (row) { t += enter - key; word.keys.push([t, x, y, 'enter']); t += key; }
      const { at, wide } = T.SET[text]; [...text].forEach((c, n) => { if (c !== ' ' && LETTERS[i] === O) return; if (c !== ' ') LETTERS[i++].key = t; word.keys.push([t, x + (at[n + 1] ?? wide) * k, y, c === ' ' ? 'space' : '']); t += key; });
    });
    word.end = t - key + HELLO.hold;
  }
  // The cursor: where its middle is, half of how wide and how tall it is, and how far it has squashed down, from 0 to 1. From then on it is an oval.
  const cursor = { x: 0, y: 0, a: 0, b: 0, down: 0 }, typed = () => word.end + HELLO.squash + HELLO.grow, written = () => calm.matches || word.t >= typed(), falls = () => (calm.matches ? HELLO.still : typed() + HELLO.read);
  function typeOn() {
    const k = word.size / 100, [, x, y] = word.keys.findLast(([t]) => t <= word.t), [half, top, foot] = HELLO.bar.map((v) => v * k), dot = HELLO.dot * k, R = word.tall, since = word.t - word.end;
    const down = clamp(since / HELLO.squash, 0, 1), thin = Math.max(half, 1), low = lerp(y + foot, O.home.y + R, ease(down)); let a = lerp(thin, dot, down ** 3), b = lerp((foot - top) / 2, dot, ease(down)), at = x + HELLO.room * k + a;
    if (down === 1) {                        // a spring: it shoots up, a little too big, and is drawn out by its own speed on the way
      const t = since - HELLO.squash, w = 21, z = .58, d = w * Math.sqrt(1 - z * z), fade = Math.exp(-z * w * t), p = 1 - fade * (Math.cos(d * t) + z * w / d * Math.sin(d * t)), v = w * w / d * fade * Math.sin(d * t), long = 1 + v * .022;
      const r = lerp(dot, R, p); a = r / long; b = r * long; at = lerp(at, O.home.x, Math.min(1, p));
    }
    Object.assign(cursor, { x: at, y: low - b, a, b, down });
  }
  // A letter is simply there once its key is pressed. If he is picked up before that, the rest spill out of him: each starts small, turns, and springs to its place.
  function letOut(dt) {
    let wait = 0;
    for (const o of LETTERS) {
      if (!o.born) {
        if (calm.matches || (state === 'word' && (o === O ? written() : word.t >= o.key))) { o.born = true; continue; }
        if (state === 'word' || (o.late = (o.late ?? .04 * wait++) - dt) > 0) continue;
        o.born = true; o.out = { p: 1, v: 0, x: cursor.x - o.home.x, y: cursor.y - o.home.y };
      }
      const out = o.out; if (!out) continue; for (let n = Math.ceil(dt * 480), i = 0; i < n; i++) { out.v += (-14 * 14 * out.p - 2 * .7 * 14 * out.v) * dt / n; out.p += out.v * dt / n; }
      if (o.state !== 'home' || (Math.abs(out.p) < .002 && Math.abs(out.v) < .05)) o.out = null;
    }
  }
  // The puddle it gets up from, and the same points spread round a circle, starting from the left and going the same way round
  const PUDDLE = drawing('rise', 45), ROUND = (() => {
    const p = PUDDLE.p, out = new Float32Array(PTS);
    for (const [from, to, size] of [[0, NEAR, 1], [NEAR, PTS, .7]]) {
      const n = (to - from) / 2, at = (i) => from + 2 * ((i + n) % n), long = [0]; let start = 0, turn = 0;
      for (let i = 1; i < n; i++) if (p[at(i)] < p[at(start)]) start = i;
      for (let i = 0; i < n; i++) { const a = at(start + i), b = at(start + i + 1); long.push(long[i] + Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1])); turn += p[a] * p[b + 1] - p[b] * p[a + 1]; }
      for (let i = 0; i < n; i++) { const a = Math.PI + Math.sign(turn) * TAU * long[i] / (long[n] || 1), k = at(start + i); out[k] = Math.cos(a) * size; out[k + 1] = Math.sin(a) * size; }
    }
    return out;
  })();
  // Ink thrown up when it lands: which side, how fast sideways and up, and how big next to the o. Each lands and runs back into the puddle.
  const SPLASH = [[-1, 200, 620, .36], [1, 270, 500, .42], [-1, 390, 380, .25], [1, 110, 780, .22], [1, 450, 300, .2]];
  const LONG = 1.22;                         // how far its own speed draws it out by the time it lands
  function arrive(dt) {
    word.t += dt * (word.hurry && !written() ? 3 : 1); if (word.hurry && written()) { word.hurry = false; word.t = Math.max(word.t, falls()); }
    if (!calm.matches) { const next = word.keys[word.struck + 1]; if (next && word.t >= next[0]) { word.struck++; SOUND.key(next[3]); } if (!word.round && word.t >= word.end + HELLO.squash) { word.round = true; SOUND.ball(); } }
    if (!written()) {                        // the same outline as the puddle, drawn as an oval. Until it's a dot, paintCaret draws it with flat ends
      typeOn(); const { x, y, a, b } = cursor, q = new Float32Array(PUDDLE.p); for (let i = 0; i < PTS; i += 2) { q[i] = x + ROUND[i] * a; q[i + 1] = y + ROUND[i + 1] * b; }
      q[PTS] = x; q[PTS + 1] = y; X = clamp(x, edge(), W - edge()); return { q, nape: [x, y] };
    }
    const { sag, splat } = HELLO, G = GRAVITY * S, r = word.r, since = word.t - falls();
    if (calm.matches && since > 0) { fade = { p: shown, t: 0 }; X = word.to; begin(plan((a) => a.play('sit'))); return free(0); }       // reduced motion: the middle simply fades into the cat
    const q = new Float32Array(PUDDLE.p), heavy = ease(since / sag) * .14, hang = word.y + r * heavy, fell = Math.max(0, since - sag), down = line - r * LONG - hang, time = Math.sqrt(2 * down / G), after = fell - time;
    let x = word.to, y = line, wide = 1, tall = 1, u = 0, [rx, ry] = [r, r]; if (!fell) word.bob = r * heavy;          // the o sinks a little under the weight
    if (after < 0) {                         // a drop: it slips out through the foot of the o, rounds off, and is drawn out by its own speed
      const go = fell / time, out = ease((hang + G * fell * fell / 2 - word.y) / (r * 2)); [rx, ry] = word.fill.map((v) => lerp(v, r, out)); tall = 1 + (LONG - 1) * go; wide = 1 / tall; x = lerp(word.x, word.to, go); y = hang + G * fell * fell / 2;
    } else {                                 // the splat: how hard it hit is how fast it spreads, a little too far and back again
      if (word.hit < 0) { SOUND.land(); word.hit = 0; word.v = Math.min(G * time / (2 * r), 30); dt = after; }
      word.hit += dt; for (let n = Math.ceil(dt * 480), i = 0; i < n; i++) { word.v += (24 * 24 * (1 - word.u) - 2 * .6 * 24 * word.v) * dt / n; word.u += word.v * dt / n; }
      tall = LONG; wide = 1 / tall; u = word.u; y = line - r * tall;
    }
    for (let i = 0; i < PTS; i += 2) {
      q[i] = lerp(x + ROUND[i] * rx * wide, x + (PUDDLE.p[i] - 126) * S, u); q[i + 1] = lerp(y + ROUND[i + 1] * ry * tall, line + (PUDDLE.p[i + 1] - 200) * S, u);
      if (after >= 0) { if (ROUND[i + 1] > 0) q[i + 1] = lerp(q[i + 1], line, clamp(u * 4, 0, 1) * Math.sqrt(Math.min(1, ROUND[i + 1]))); q[i + 1] = Math.min(q[i + 1], line); }        // its underside goes flat first
    }
    q[PTS] = x; q[PTS + 1] = y; X = word.to;
    if (after > splat) { begin(plan((a) => { a.play('rise'); a.play('stretch'); }), .12); t = 1; play.next = 0; return free(0); }        // the puddle is already there, so the rise starts just before its head comes out
    return { q, nape: [x, lerp(y, line + (PUDDLE.nape[1] - 200) * S, clamp(u, 0, 1))] };
  }
  // Picked straight out of the word, or out of the air on its way down: a small cat grows out of the drop while the drop shrinks into it.
  const bud = { t: 1, from: 0 };
  function sprout(q, [x, y], dt) {
    bud.t = Math.min(1, bud.t + dt / .26); const k = lerp(.1, 1, 1 - (1 - bud.t) ** 3); bud.x = x; bud.y = y + 60 * S * (k - .1); bud.r = bud.from * (1 - bud.t ** 3);
    for (let i = 0; i < PTS + 2; i += 2) { q[i] = x + (q[i] - x) * k; q[i + 1] = y + (q[i + 1] - y) * k; } q[PTS + 3] *= k;
  }
  const filled = () => state === 'word' && word.t < falls() + HELLO.sag;          // the middle is still in the o
  function bob(dt) {                         // rid of the weight, the o springs back up
    if (state !== 'word' || !filled()) for (let n = Math.ceil(dt * 240), i = 0; i < n; i++) { word.bobv += (-900 * word.bob - 16 * word.bobv) * dt / n; word.bob += word.bobv * dt / n; }
    if (O.state === 'home') O.y = O.home.y + word.bob;
  }
  const letter = (o, halo) => T.paint(ctx, o, NIGHT.words, halo, NIGHT.sky);
  function paintWords(dt, loose) {
    if (!loose) paintGrey(dt);
    for (const o of T.all) if (loose ? /loose|mouth/.test(o.state) : o.state === 'home' && o.born) { if (o === O && filled()) paintFull(); else letter(!loose && o.out ? tumbling(o) : o, loose ? 2.5 : 0); }
  }
  const tumbling = (o) => { const { p, x, y } = o.out, near = Math.max(0, p); return { ...o, x: o.x + x * near, y: o.y + y * near, a: -1.25 * p, size: o.size * (1 - .82 * p) }; };
  // At first it is a true circle. The letter is a little squarer, so while the weight gathers its corners fill out and its sides draw in.
  function paintFull() {
    const k = ease((word.t - falls()) / HELLO.sag), R = word.tall, disc = (a, b) => { ctx.beginPath(); ctx.ellipse(O.x, O.y, a, b, 0, 0, TAU); };
    ctx.save(); disc(R * (1 + .3 * k), R * (1 + .3 * k)); ctx.clip(); letter(O, 0); ctx.restore(); ctx.fillStyle = INK; disc(lerp(R, word.fill[0], k), lerp(R, word.fill[1], k)); ctx.fill();
  }
  // A letter that is missing leaves a grey copy in its place, so the name can always be read. The place of the letter in your hand is a little darker.
  const GREY = { gone: .15, yours: .3 };
  function paintGrey(dt) {
    const fade = (o, to) => { o.grey = (o.grey || 0) + clamp(to - (o.grey || 0), -dt, dt); ctx.globalAlpha = o.grey; return o.grey > 0; };
    for (const o of T.all) if (fade(o, o.state === 'home' ? 0 : o.state === 'hand' ? GREY.yours : GREY.gone)) letter({ ...o, ...o.home, a: 0, seen: 1, state: 'grey' }, 0);
    ctx.globalAlpha = 1;
  }
  function paintSplash(dt) {
    if (word.hit < 0 || word.hit > 1.4) return;
    if (state !== 'word') word.hit += dt; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, line); ctx.clip(); ctx.fillStyle = INK; const G = GRAVITY * S;
    for (const [side, across, up, size] of SPLASH) {
      const v = up * S, land = 2 * v / G, s = word.hit, r = size * word.r, from = word.to + side * word.r * .8, x = from + side * across * S * Math.min(s, land); ctx.beginPath();
      if (s < land) { const vy = G * s - v, long = 1 + Math.min(.5, Math.hypot(across * S, vy) / (1400 * S)); ctx.ellipse(x, line - v * s + G * s * s / 2, r * long, r / long, Math.atan2(vy, side * across * S), 0, TAU); }
      else { const k = (s - land) / .3; if (k >= 1) continue; const h = r * .8 * (1 - k * .5), w = r * 1.9; ctx.ellipse(lerp(x, word.to + side * 50 * S, ease(k)), line + .5, w, h, 0, Math.PI, TAU); }
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- Held ----
  const hand = { x: 0, y: 0, touch: false };             // where the pointer is
  const grip = { x: 0, y: 0, ox: 0, oy: 0, since: 0, takes: .22 };       // where its neck is: the pointer, plus a gap that closes just after you pick it up
  let stuck = true, fromAir = 9, wasAt = 0, drag = 0, heldFor = 0, liftedFor = 0, rattled = 0;
  const highOf = () => (line - grip.y) / S;              // how high its neck is, in drawing units

  function grab() {
    letDrop(); play.prey = null; note.pick.told = true; countMe(); const n = napeNow, caught = state === 'air', o = state === 'word' && word.hit < 0, was = caught ? fall.kind : 'drop'; state = 'held'; heldFor = liftedFor = rattled = drag = 0; DOLL.effort = 0; Object.assign(DOLL.stretch, { y: 0, v: 0 }); Object.assign(DOLL.root, { vf: 0, vd: 0 });
    grip.ox = n[0] - hand.x; grip.oy = n[1] - hand.y; grip.since = 0; grip.takes = clamp(Math.hypot(grip.ox, grip.oy - (hand.touch ? TOUCH_GAP : 0)) / 330, .22, .42); grip.x = n[0]; grip.y = n[1];          // the further it is from the hand, the longer it takes to get there
    righting = !caught && !o && step?.clip === 'roll' ? { f: rollAt(along(step) * 60), t: 0 } : null; stuck = highOf() <= HIGH * 1.02; reached.y = highOf() / (1 + TUG * ease(pet.tug)); reached.v = pet.tug = 0; touched = clock; mood.next = 1.4; canvas.style.cursor = 'grabbing';
    if (!stuck) {                            // caught in the air: it hangs from whatever pose and angle it was at, and keeps some of its speed
      const vf = caught ? -dir * fall.vx / S : 0, vd = caught ? (fall.vy + fall.g * fall.t) / S : 0;
      if (caught && was === 'drop' && fall.t < Math.min(INTO, fall.time * .8)) { const back = TAU * Math.round(DOLL.whole / TAU); for (const c of DOLL.all) for (let i = 0; i < c.n; i++) c.a[i] -= back; DOLL.head.a -= back; hang(); }
      else { let lean = dir * (fall.spun || 0); lean -= TAU * Math.round(lean / TAU); const d = drawing(was, fall.frame || 0); goLimp(bonesAt(was, fall.frame || 0), lean, 0, tiltOf(d), hubOf(d)); }
      const lean = DOLL.spine.a[1], turn = clamp((vf * Math.cos(lean) - vd * Math.sin(lean)) / 170, -4.5, 4.5); for (const c of DOLL.all) for (let i = 0; i < c.n; i++) c.v[i] += turn;
      DOLL.stretch.v = clamp(vd * .4, -300, 450);
    }
    fromAir = 9; if (o) { bud.from = written() ? word.r : Math.max(cursor.a, Math.min(cursor.b, word.r)); bud.t = calm.matches ? 1 : 0; melt = 1; pending = 0; } else carry(righting ? .06 : .2);
  }
  // Picked up while it is on its back, it first rolls the right way up, very fast: the way it came, or the way it was going.
  // "upside" is which way up its outline is drawn at that moment. A leftover from one way up means nothing on the other, so it is dropped there.
  let righting = null; const rollAt = (f) => (f > clips.roll.frames - 58 ? f : Math.min(f, 57));
  const upside = (f) => ['near', 'far'].map((n) => { const side = clips.roll[n]; return side.swap.filter((yes, i) => yes && side.keys[i] + .5 <= f).length; }).join();
  function rightItself(q, dt) {
    const u = righting.t / .2, end = righting.f > 57 ? clips.roll.frames : 0, f = lerp(righting.f, end, Math.min(1, u)), d = drawing('roll', f), p = place(d, 0, dir), k = ease((u - .5) / .8); if (k >= 1) { righting = null; return q; }
    righting.t += dt; if (upside(f) !== upside(righting.f)) melt = 1;
    const x = grip.x - dir * (d.nape[0] - 126) * S, y = Math.min(0, grip.y - line - (d.nape[1] - 200) * S); for (let i = 0; i < PTS + 2; i += 2) { p[i] += x; p[i + 1] += y; }
    for (let i = 0; i < ALL; i++) q[i] = lerp(p[i], q[i], k); return q;
  }
  function moveGrip(dt) {
    grip.since += dt; const k = 1 - ease(grip.since / grip.takes), gap = hand.touch ? TOUCH_GAP : 0;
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
    const fast = Math.hypot(grip.vx, grip.vy) / S;
    if (fast > 1000) rattled = .7; rattled = Math.max(0, rattled - dt);
    const high = highOf(); let q, turns = null;
    if (stuck && high > HIGH * STICK) {      // pop: its feet leave the line, still stretched, from exactly the pose it was in
      const f = wasAt, d = drawing('raise_', f), tall = clamp(high / (200 - d.nape[1]) - 1, 0, JELLY.most * .9); stuck = false; liftedFor = 0;
      if (settled(fromAir) < .5) hang(); else goLimp(bonesAt('raise_', f), clamp(-dir * drag / S / 190, -.5, .5), 0, tiltOf(d), hubOf(d));      // lifted again before it had settled: the body just carries on
      Object.assign(root, { vf: -dir * grip.vx / S * .7, vd: grip.vy / S * .7 }); Object.assign(stretch, { y: 172 * JELLY.most * Math.atanh(tall / JELLY.most), v: 0 }); carry(.2);
    } else if (!stuck && high < HIGH) { stuck = true; reached.y = high; reached.v = -grip.vy / S; drag = clamp(-dir * Math.sin(spine.a[1] - spine.rest[1]) * 170 * S, -.4 * high * S, .4 * high * S); takeOver(0, 0); fromAir = 0; }

    if (stuck) {                             // feet on the line: the higher you pull, the longer it gets
      drag = clamp(drag - (grip.x - grip.px), -.42 * high * S, .42 * high * S) * Math.exp(-dt * 5);
      const f = frameAt(reachUp(high, dt)), d = drawing('raise_', f), tall = high / (200 - d.nape[1]); q = place(d, 0, dir, tall); wasAt = f;
      const shift = grip.x - dir * (d.nape[0] - 126) * S, reach = Math.max(1, line - grip.y);
      for (let i = 0; i < PTS + 2; i += 2) q[i] += shift + drag * Math.max(0, (q[i + 1] - grip.y) / reach) ** 1.4;
      if (fromAir < SETTLE) {                // it has just been set down: the hanging body settles into the standing one
        fromAir += dt; const lean = clamp(-dir * drag / S / 190, -.5, .5); steer(bonesAt('raise_', f), tiltOf(d), lean, dt, hubOf(d));
        const rig = skin(grip.x, grip.y, dt, (line - grip.y) / S); turns = rig.turns; for (let i = 1; i < PTS; i += 2) rig.q[i] = Math.min(rig.q[i], line); mixIn(q, rig.q, settled(fromAir));
      }
    } else {
      const again = (liftedFor % 6) - 5.2, tries = again > 0 ? .5 : 0;          // it kicks, gives up, and now and then tries again
      wriggle(dt, calm.matches ? 0 : Math.max(liftedFor < .7 ? .85 : 0, tries, rattled ? .2 : 0), ease(1 - (high - clamp(root.vd, 0, 1100) * .16 - HIGH * 1.06) / 105));
      if (dt) swing(dt); ({ q, turns } = skin(grip.x, grip.y, dt, (line - grip.y) / S));
    }
    if (righting) q = rightItself(q, dt);
    pinch(q, ease(heldFor / .15 + (stuck ? 0 : 1)), grip.x, grip.y);
    feel(rattled || heldFor < .7 || (!stuck && liftedFor < .7) || (stuck && heldFor < 1.6) ? 'startled' : 'cross');          // surprised at first, and then annoyed for as long as you hold it
    X = grip.x; return { q, nape: [grip.x, grip.y], turns };
  }
  // The skin where the fingers hold it is pulled up into a little peak.
  function pinch(q, much, x, y) {
    const R = 26 * S, up = 9 * S * much;
    for (let i = 26; i < 90; i += 2) { const far = Math.hypot(q[i] - x, q[i + 1] - y) / R; if (far < 1) q[i + 1] -= up * (1 - far * far) ** 2; }
  }

  // ---- In the air ----
  const soles = () => [-54, 81].map((v) => X + dir * v * S).sort((a, b) => a - b);          // the left and right ends of its paws as they touch the line, in the first drawings of "land"
  const fall = { vx: 0, t: 9 };
  function drop() {
    dropped = true;
    canvas.style.cursor = ''; touched = clock;
    const high = highOf();
    if (calm.matches) { fade = { p: shown, t: 0 }; melt = 1; X = clamp(grip.x, edge(), W - edge()); begin(plan((a) => a.play(NIGHT.on ? 'sleep' : 'sit'))); return; }
    const settle = (clip, more, seconds) => { const d = drawing(clip, 0); X = clamp(grip.x - dir * (d.nape[0] - 126) * S, edge(), W - edge()); begin(plan((a) => a.play(clip, more)), seconds); };
    if (stuck && high < tallness[45]) return settle('sit', { mood: 'calm' }, .3);              // it was hardly lifted: it just sits back down
    if (stuck) return settle('land', { hard: .3, vx: 0 }, .26);
    const { spine, root } = DOLL, g = GRAVITY * S, [cx, cy] = middle(aimed); let turn = 0, tip = 0, sf = 0, sd = 0, of = 0, od = 0;
    for (let i = 0; i < spine.n; i++) { turn += spine.v[i] / spine.n; tip += (spine.a[i] - spine.rest[i]) / spine.n; of += spine.long[i] * Math.cos(spine.a[i]) * spine.v[i]; od -= spine.long[i] * Math.sin(spine.a[i]) * spine.v[i]; sf += of / spine.n; sd += od / spine.n; }
    let vx = clamp(-dir * (root.vf + sf) * S, -2600 * S, 2600 * S), vy = (root.vd + sd) * S;           // it leaves at the speed its body really has
    const thrown = vx / S;
    vy = clamp(vy, -Math.sqrt(2 * g * Math.max(0, cy - 95 * S)), 1200 * S);                 // never thrown off the top
    const floor = line - BRACE * S, time = Math.max(.05, (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (floor - cy)))) / g || 0);
    vx = (clamp(cx + vx * time, edge(), W - edge()) - cx) / time;                            // or off the sides
    const lean = dir * tip, spin = clamp(dir * turn * 1.2 + thrown / 330, -14, 14);      // a throw sets it spinning too
    Object.assign(fall, { kind: 'drop', t: 0, time, top: 0, x: cx, y: cy, vx, after: vx, vy, g, lean, spin, whole: Math.round((lean + spin * time * .55) / TAU) * TAU });        // a hard enough throw, and it turns a somersault
    state = 'air'; takeOver(dir * lean, dir * spin);
  }
  function air(dt) {
    const F = fall; F.t += dt;
    if (F.t >= F.time) return touchDown();
    const right = Math.min(.34, F.time * .62), ready = Math.min(.17, F.time * .38), turned = F.whole ? F.time * .92 : Math.min(.45, F.time * .85);
    const down = (F.t - F.top - .07) / (F.time - F.top - .07), way = F.t / F.time;
    F.frame = F.kind === 'up' ? (F.t < F.top ? OFF + (REACH - OFF) * ease(F.t / F.top / .8) : REACH + 7 * clamp((F.t - F.top) / .07, 0, 1) + 20 * ease(down / .55) + 23 * ease((down - .5) / .5))
      : F.kind === 'over' ? OFF + 15 * ease(way / .5) + 21 * ease((way - .35) / .55) : 20 + 28 * ease(F.t / right) + 24 * ease((F.t - F.time + ready) / ready);
    const d = drawing(F.kind, F.frame);
    const u = Math.min(1, F.t / turned), h1 = 2 * u ** 3 - 3 * u * u + 1, h2 = u ** 3 - 2 * u * u + u, spin = F.lean * h1 + F.spin * turned * h2 + F.whole * (1 - h1);      // turns the right way up in time, however it was let go
    const [mx, my] = middle(d.p), cx = F.x + (F.top ? F.vx * Math.min(F.t, F.top) + F.after * Math.max(0, F.t - F.top) : F.vx * F.t), cy = F.y + F.vy * F.t + F.g * F.t * F.t / 2, c = Math.cos(spin), s = Math.sin(spin), q = new Float32Array(d.p);
    const put = (i) => { const x = dir * (d.p[i] - mx) * S, y = (d.p[i + 1] - my) * S; q[i] = cx + x * c - y * s; q[i + 1] = cy + x * s + y * c; };
    for (let i = 0; i < PTS + 2; i += 2) put(i);
    for (let i = 1; i < PTS; i += 2) q[i] = Math.min(q[i], line);
    q[PTS + 2] = dir * d.p[PTS + 2] + spin; feel(F.kind === 'drop' || F.hit ? 'startled' : 'focus'); X = cx;
    if (F.kind === 'up' && !F.done && F.t >= F.top) { F.done = true; if (F.on) F.hit = swipe(F.on, q, true); }
    F.spun = spin; const nx = dir * (d.nape[0] - mx) * S, ny = (d.nape[1] - my) * S, nape = [cx + nx * c - ny * s, cy + nx * s + ny * c]; let turns = null;
    const into = F.kind === 'drop' ? Math.min(INTO, F.time * .8) : 0; if (F.t < into) {                        // the body it had in your hand steers itself into the falling pose, and only then does the drawing take over
      steer(bonesAt('drop', F.frame), tiltOf(d), dir * spin, dt, hubOf(d)); const rig = skin(0, 0, dt), u = ease(F.t / into), [ox, oy] = middle(rig.q); turns = rig.turns;
      pinch(rig.q, 1 - ease(F.t / .12), 0, 0); for (let i = 0; i < PTS + 2; i += 2) { rig.q[i] += cx - ox; rig.q[i + 1] += cy - oy; } mixIn(q, rig.q, u); nape[0] = lerp(cx - ox, nape[0], u); nape[1] = lerp(cy - oy, nape[1], u);
      for (let i = 1; i < PTS; i += 2) q[i] = Math.min(q[i], line);
    }
    return { q, nape, turns };
  }
  function touchDown() {
    const F = fall, hit = F.vy + F.g * F.time, over = F.kind === 'over', [mx] = middle(drawing(over ? 'pinned' : 'land', 0).p), x = F.x + (F.top ? F.vx * F.top + F.after * (F.time - F.top) : F.vx * F.time) - dir * (mx - 126) * S;
    X = F.kind === 'drop' ? x : clamp(x, ...reachable(dir)); if (over) return landed();
    const hard = clamp(.3 + hit / S / 1700, .35, 1); let dropped;
    if (F.kind === 'drop') { dropped = clamp((hard - .4) / .6, 0, 1); SOUND.thump(dropped); DUST.kick(...soles(), S, dropped, F.vx); }          // you dropped him. When he jumps down himself, he lands as quietly as a cat
    begin(plan((a) => a.play('land', { dropped, hard, vx: (F.top ? F.after : F.vx) * .5, leapt: F.kind === 'up', speed: F.kind === 'up' ? 1.35 : 1 })), .07);
    F.vx = 0; return free(0);
  }

  // ---- Playing ----
  // It wants two kinds of things: whatever you are waving, and whatever it is stealing. It watches, turns to face it, swipes at it if it is
  // within reach, pounces if it is low, and leaps if it is high. All of it aims at where the thing really is, so it can miss.
  const OFF = 12, REACH = 30, PAW = 2 * 136;             // in the leaps: the frame its feet leave the line, and the frame its paw is highest. PAW is the tip of its front paw in the outline
  const PAWS = { bat: PAW, pat: 2 * (DATA.near + 62) };       // the near paw and the one behind it
  const play = { keen: 0, keenV: 0, tall: 0, swats: 0, hits: 0, ways: [], prey: null, next: Infinity, cool: 0, still: 0, behind: 0, leaps: 0, tries: 0, spring: 0, bored: 0, lx: 0, ly: 0, tilt: 0 };
  const away = (list) => lerp(list[0], list[1], Math.random());
  const inMouth = () => T.all.find((o) => o.state === 'mouth'), inHand = () => [...fingers.values()].at(-1)?.o;
  const toy = () => inHand() || (play.prey && /loose|home/.test(play.prey.state) ? play.prey : null);
  const ahead = (o) => dir * (X - o.x) / S, above = (o) => (line - o.y) / S;            // where a thing is, from the cat, in drawing units
  const reachable = (d) => (d > 0 ? [Math.min(W / 2, 90 * S), W - edge()] : [edge(), W - Math.min(W / 2, 90 * S)]);      // it may put its nose closer to the side than its tail
  const ARM = [0, 1, 2, 3].map((i) => { const { p } = drawing('bat' + i, 12); return [126 - p[PAW], 200 - p[PAW + 1]]; });       // where its paw gets to, sitting down, at each height
  const armFor = (high) => { let i = 0; while (i < 2 && high > ARM[i + 1][1]) i++; const u = clamp((high - ARM[i][1]) / (ARM[i + 1][1] - ARM[i][1]), 0, 1); return { bat: i + u, far: lerp(ARM[i][0], ARM[i + 1][0], u) }; };
  const UP = (() => { const { p } = drawing('up', REACH + 1), [x, y] = middle(p); return [p[PAW] - x, p[PAW + 1] - y]; })(), PIN = 126 - drawing('pinned', 6).p[PAW];         // its paw from its balance point at the top of a leap, and how far ahead its paws land
  const HEADS = Float32Array.from({ length: NEAR / 2 }, (_, i) => DOLL.points[i].on.reduce((w, p) => w + (p.head ? p.w : 0), 0));      // how much each point belongs to the head

  // Its eyes follow the thing, and its head tips up or down after it.
  function look(d, s, dt) {
    const o = calm.matches ? inHand() : s.hint ? HINT.pen() : s.gaze && (s.on || toy()), k = 1 - Math.exp(-dt * 13), p = d.p; let lx = 0, ly = 0, tilt = 0;
    if (o) { const f = dir * (X + dir * (p[PTS] - 126) * S - o.x) / S, up = (line + (p[PTS + 1] - 200) * S - o.y) / S; lx = -clamp(f / 90, -1, 1); ly = -clamp(up / 90, -1, 1); tilt = calm.matches ? 0 : clamp(Math.atan2(up, Math.abs(f) + 60) * .5, -.34, .5) * s.gaze; }
    play.lx += (lx - play.lx) * k; play.ly += (ly - play.ly) * k; play.tilt += (tilt - play.tilt) * k; if (Math.abs(play.lx) + Math.abs(play.ly) + Math.abs(play.tilt) < .004) return;
    p[PTS + 4] = Math.min(1.3, p[PTS + 4] - .7 * play.lx); p[PTS + 5] -= 2.4 * play.ly; const [f, h] = hubOf(d), cx = d.nape[0] - f, cy = d.nape[1] + h;
    const tip = (i, w) => { const c = Math.cos(play.tilt * w), q = Math.sin(play.tilt * w), x = p[i] - cx, y = p[i + 1] - cy; p[i] = cx + x * c - y * q; p[i + 1] = cy + x * q + y * c; };
    for (let i = 0; i < NEAR; i += 2) if (HEADS[i / 2]) tip(i, HEADS[i / 2]); tip(PTS, 1); p[PTS + 2] += play.tilt;
  }
  const watch = (a, more) => a.play('sit', { watch: true, gaze: 1, wait: 9, mood: 'open', ...more });

  // Every frame: has something come up that is worth stopping for?
  const BUSY = /^(land|pinned|take|getup|turn2?|about2?|rise|rouse|up|over|bat\d|hunker|lower|aim|putdown|setoff|sitdown)$/;
  function notice(dt) {
    if (NIGHT.on) return;
    const o = inHand(); play.still = o && Math.hypot(o.vx, o.vy) < 45 * S ? play.still + dt : 0;
    if (play.prey && !/loose|home|hand/.test(play.prey.state)) play.prey = null;
    const beaten = step.theft && step.on === o;          // you took the very letter it was about to steal
    if (!o || clock < play.bored || step.watch || step.chase || step.coming || (BUSY.test(step.clip) && !beaten)) return;
    if (/sleep|stir|doze/.test(step.clip)) { if (play.still < .1 && Math.hypot(o.x - X, o.y - line) < 420 * S) begin(plan((a) => { a.play('rouse'); watch(a); }), .3); return; }        // waving something at it wakes it up
    letDrop(); play.cool = play.rest = .35; play.keen = play.keenV = 0; play.tries = 0; if (o !== play.last) { play.last = o; play.hits = play.swats = 0; } play.spring = clock + away(SPRINGY.first);
    if (standUp(watch, 2.2)) return; if (outside()) return begin(plan((a) => { comeIn(a, { chase: true }); watch(a, { up: true }); }), .25);
    begin(plan((a) => watch(a, step.pace && { up: true })), .25);
  }
  // Lying down, on its back or in the middle of a stretch, it has to get up first, and then does the next thing. False if it was doing none of those.
  function standUp(then, speed) {
    if (/^(lie|loaf|roll)$/.test(step.clip)) {                                    // from its back it rolls over
      if (step.hurry) return queue = [step.clip === 'roll' && queue[0], ...plan((a) => then(a))].filter(Boolean), true; const after = plan((a) => { a.play('lie', { back: true, speed, hurry: true }); then(a); });
      if (step.clip === 'roll') { t *= (step.speed || 1) / 2; Object.assign(step, { speed: 2, hurry: true }); queue = after; return true; }
      const down = step.clip === 'loaf' ? 1 : step.back ? 1 - along(step) / clips.lie.length : along(step) / clips.lie.length; begin(after, .2); t = clips.lie.length * (1 - clamp(down, 0, 1)) / speed; return true;
    }
    if (step.clip === 'stretch' && along(step) > .3) {          // halfway through a stretch it gets up out of it, only quicker
      if (step.hurry) return queue = plan((a) => then(a)), true; const u = along(step), up = u < 1.1 ? 2.1 + (1.1 - u) / .8 * .95 : Math.max(u, 2.1); queue = plan((a) => then(a));
      if (up !== u) carry(.25, true); Object.assign(step, { from: up, speed: 1.5, hurry: true }); t = 0; return true;
    }
    return false;
  }
  // Nothing else to do: is there something to play with, or to steal?
  function playing() {
    if (calm.matches) return null;
    if (inMouth()) return plan((a) => makeOff(a)); const up = /land|getup|setoff|putdown|walk|about/.test(step.clip);
    if (toy() && clock >= play.bored) return plan((a) => watch(a, { up }));
    if (clock < play.next || inHand()) return null; const loose = lying(), full = LETTERS.filter((o) => o.state !== 'home').length >= THIEF.loot;
    if (loose.length && (full || (stolen && some(.3)))) { play.next = clock + away(THIEF.rest); play.prey = pick(loose); play.tries = 0; return plan((a) => watch(a)); }        // plays with one it already has
    const plan_ = steal(); stolen = true; return plan_;
  }
  let stolen = false;                        // the first thing it does is always a theft, but not of the o it just came out of
  // Mischief, for when nobody is looking: it sneaks up on a letter it has knocked down, sends it skidding, and has a wash as if it was never there. No jumping.
  const lying = () => T.all.filter((o) => o.state === 'loose'), PATS = 88, SLIDE = 80;          // how far ahead of it a letter is easiest to pat, and how much room the letter needs to skid
  const roomy = (o, d) => (d > 0 ? o.x : W - o.x) > SLIDE * S;
  function meddle(a) {
    const o = pick(lying()), pace = DATA.stride * S; let spot = null, least = Infinity; play.prey = o; play.tries = 0;
    for (const d of [1, -1]) if (roomy(o, d)) for (let n = 0; n < 14; n++) { const x = X - d * n * pace, off = Math.abs(d * (x - o.x) / S - PATS), cost = off + n * 6 + (d === dir ? 0 : 30); if (off < 44 && x >= edge() - 1 && x <= W - edge() + 1 && cost < least) { least = cost; spot = { d, n }; } }
    if (!spot) return watch(a); const more = { gaze: .6, on: o };          // it's up against the side: it goes and carries it back instead
    a.face(spot.d); if (spot.n) { a.play('setoff', more); a.walk(spot.n, { chase: true, ...more }); a.play('sitdown', { speed: 1.3, ...more }); }
    combo(a, o, armFor(above(o)).bat, { hard: 1.6 }); a.play('sit', { wait: 1 + Math.random(), ...more }); a.play(pick(['wash', 'wash', 'look']), { mood: 'calm' });
  }
  // Pick a letter it can get to, stroll underneath, look up at it, wiggle, and leap.
  function steal() {
    let best = null, least = Infinity;
    for (const o of LETTERS) if (o.state === 'home' && (stolen || o !== O)) for (const d of [1, -1]) for (let n = 0; n < 9; n++) {
      const x = X - d * n * DATA.stride * S, side = d * (x - o.x) / S + UP[0], cost = n * (stolen ? .8 : 3) + (d === dir ? 0 : 1.5) + Math.random() * 3 + Math.abs(side - 20) / 60;
      if (side > -40 && side < 120 && (n ? x >= edge() - 1 && x <= W - edge() + 1 : true) && cost < least) { least = cost; best = { o, d, n }; }
    }
    play.next = clock + away(THIEF.rest); if (!best) return null; play.prey = best.o; play.tries = 0;
    return plan((a) => { a.face(best.d); if (best.n) { a.play('setoff'); a.walk(best.n); a.play('sitdown', { speed: 1.3 }); } a.play('spy'); spring(a, 'up', false, best.o); });
  }
  const spring = (a, clip, up, on) => { const theft = on.state === 'home', more = { gaze: .5, on, theft }; a.play(up ? 'lower' : 'hunker', more); a.play('aim', more); a.play(clip, { rush: clip === 'up' ? .13 : .11, ...more }); };          // once it has picked something, it doesn't change its mind halfway

  // Sitting and watching: it leans at the thing, low or tall, and lifts a paw when it is about to do something about it. "keen" is how far along that it is.
  function ready() { const k = clamp(play.keen + .03 * Math.sin(clock * 2.1) + .02 * Math.sin(clock * 3.7 + 1), 0, 1) * 60; return blend(drawing('keen0', k), drawing('keen1', k), play.tall); }
  function lean(dt, a, high, arm, near) {
    const want = !near ? (high > 150 ? .42 : .22) : play.cool < .22 || play.cool > play.rest - .5 ? .9 : .5, w = 10;
    play.keenV += ((want - play.keen) * w * w - 2 * w * play.keenV) * dt; play.keen = clamp(play.keen + play.keenV * dt, 0, 1); play.tall += (clamp(arm.bat - 1, 0, 1) - play.tall) * (1 - Math.exp(-dt * 7));
  }
  // The ways it swats. Each is one or more swings: which paw, where it cuts into the next one, how fast, and whether it hangs there first.
  const WAYS = {
    jab: [2, () => [{}]], other: [1.4, () => [{ paw: 'pat' }]], careful: [1.1, () => [{ speed: .6 }]], feint: [1.5, () => [{ hold: .28 + .4 * Math.random() }]],
    twice: [1.2, () => [{ until: .31 }, { from: .05, speed: 1.25 }]], onetwo: [1.7, () => [{ until: .29 }, { paw: 'pat', from: .04, speed: 1.1 }]], twoone: [1.1, () => [{ paw: 'pat', until: .3 }, { from: .04, speed: 1.1 }]],
    flurry: [.7, () => [{ until: .28, speed: 1.3 }, { paw: 'pat', from: .05, until: .28, speed: 1.35 }, { from: .05, speed: 1.2 }]],
  };
  function combo(p, o, bat, more) {
    const ok = Object.keys(WAYS).filter((k) => !play.ways.includes(k) && (bat < 2.1 || !WAYS[k][1]().some((w) => w.paw))); let r = Math.random() * ok.reduce((s, k) => s + WAYS[k][0], 0);
    const way = ok.find((k) => (r -= WAYS[k][0]) < 0) || 'jab'; play.ways = [way, ...play.ways].slice(0, bat < 2.1 ? 3 : 1);
    for (const w of WAYS[way][1]()) p.play('bat0', { bat, on: o, gaze: .4, miss: .35 * (Math.random() - .5), ...more, ...w, speed: (w.speed || 1) * lerp(1, 1.2, Math.random()) });
  }

  // While it watches: what would a cat do about this?
  function decide(dt) {
    const o = toy(); if (!o) return play.prey = null, think(); if (o.state === 'home') return play.prey = null, think();
    const a = ahead(o), high = above(o), speed = Math.hypot(o.vx, o.vy) / S, mine = o.state === 'loose', arm = armFor(high), top = ARM[3][1] + 25; play.cool -= dt; play.behind = a < -14 ? play.behind + dt : 0;
    feel(high > top || a > 260 ? 'curious' : 'focus'); step.mood = mood.face;
    lean(dt, a, high, arm, high < top && a > -20 && a < arm.far + 70);
    if (play.behind > .14) { play.behind = 0; return plan((p) => { p.face(-dir, 2); watch(p); }); }
    if (mine) {                              // a letter on the ground: it waits for it to stop rolling, and then mostly just walks over and picks it up
      if (speed > 70 || clock < play.spring - 1.5) return null; if (play.tries++ > 2) return shrug();
      if (a > 40 && a < 135 && roomy(o, dir) && some(.4)) return plan((p) => { combo(p, o, arm.bat); watch(p); });          // or sends it skidding, to go after it again
      if (high < 130 && a - PIN > 20 && a - PIN < LEAP.pounce && play.tries === 1 && some(.2)) { play.leaps++; return plan((p) => spring(p, 'over', step.up, o)); }
      return goAndGet(o) || shrug();
    }
    if (play.cool > 0) return null;
    const wait = () => { play.cool = play.rest = away(play.still > 1.2 || some(.35) ? SWAT.slow : SWAT.quick); }, walk = (n) => { const l = Math.floor((dir > 0 ? X - reachable(1)[0] : reachable(-1)[1] - X) / (DATA.stride * S)); return Math.min(n, l); };
    const goTo = (n) => plan((p) => { if (!step.up) p.play('setoff', { speed: 1.8, chase: true, gaze: .5 }); p.walk(n, { chase: true, gaze: .5 }); watch(p, { up: true }); });
    const swat = () => { if (++play.swats > SWAT.most) return breather(); wait(); return plan((p) => { combo(p, o, arm.bat); watch(p); }); };
    if (high < top && a < arm.far + 40 && a > 0) return swat();
    if (high >= 130 && high < top) { const n = walk(Math.max(1, Math.round((a - arm.far) / DATA.stride))); return n > 0 ? goTo(n) : swat(); }          // nearly in reach: a step closer, or a hopeful swipe if there is no room
    if (clock < play.spring) return null; if (play.leaps >= SPRINGY.most) return shrug(); play.spring = clock + away(SPRINGY.rest);          // a jump is a big thing: not too often, and then it has had enough
    if (high < 130) {
      if (a - PIN > LEAP.pounce) { const n = walk(clamp(Math.round((a - PIN - 120) / DATA.stride), 1, 3)); if (n > 0) return goTo(n); }
      play.leaps++; wait(); return plan((p) => spring(p, 'over', step.up, o));
    }
    const side = a + UP[0]; if (side > LEAP.side) { const n = walk(clamp(Math.round((side - 40) / DATA.stride), 1, 3)); if (n > 0) return goTo(n); }
    play.leaps++; wait(); return plan((p) => spring(p, 'up', step.up, o));
  }

  // It has been at this for a while and you still have it. It looks away, or has a wash, and then tries again.
  function breather() {
    play.swats = Math.floor(Math.random() * 3); play.bored = clock + away(SWAT.rest);
    return plan((a) => a.play(pick(['wash', 'look', 'sit']), { mood: some(.4) ? 'cross' : 'calm' }));
  }
  // Not interested any more. It never was.
  function shrug() {
    play.prey = null; play.leaps = 0; play.bored = clock + away(SPRINGY.bored);
    return plan((a) => { if (step.up) a.play('sitdown', { speed: 1.2 }); a.play(pick(['wash', 'look', 'sit']), { mood: some(.5) ? 'cross' : 'calm' }); });
  }
  // Stroll over to a letter on the ground, put its nose down and pick it up. Nothing if it can't get its mouth to it.
  const DIP = (() => { const p = drawing('putdown', 25).p, c = Math.cos(p[PTS + 2]), q = Math.sin(p[PTS + 2]), k = p[PTS + 3]; return 126 - (p[PTS] - 29 * k * c - 15 * k * q); })();          // how far ahead of it its mouth is then
  function goAndGet(o) {
    let best = null, least = Infinity; const pace = DATA.stride * S;
    for (const d of [1, -1]) for (let n = 0; n < 14; n++) { const x = X - d * n * pace, off = Math.abs(d * (x - o.x) / S - DIP), cost = off * 1.5 + n * 8 + (d === dir ? 0 : 45); if (off < 44 && x >= edge() - 1 && x <= W - edge() + 1 && cost < least) { least = cost; best = { d, n }; } }
    if (!best) return null; const more = { gaze: .6, on: o };
    return plan((a) => {
      const up = step.up && best.d === dir; if (step.up && !up) a.play('sitdown', { speed: 1.3 }); a.face(best.d); if (!up) a.play('setoff', more); a.walk(best.n, more);
      a.play('putdown', { at: .42, act: () => bite(o, true), ...more });
    });
  }

  // Its feet have just left the line. From here on it is only gravity, aimed at where the thing is about to be.
  function takeOff(kind, on) {
    const o = on?.state === 'mouth' ? null : on, [mx, my] = middle(drawing(kind, OFF).p), g = GRAVITY * S, cx = X + dir * (mx - 126) * S, cy = line + (my - 200) * S, lead = (v, s) => clamp(v * s, -90 * S, 90 * S), F = { kind, t: 0, x: cx, y: cy, g, lean: 0, spin: 0, whole: 0, on: o, done: false, hit: false, spun: 0, frame: OFF };
    if (kind === 'up') {
      const rise = clamp(cy - ((o ? o.y + (o.state === 'hand' ? lead(o.vy, .1) : 0) : cy) - UP[1] * S), 40 * S, LEAP.most * S), top = Math.sqrt(2 * rise / g), to = (o ? o.x + (o.state === 'hand' ? lead(o.vx, .12) : 0) : cx) - dir * UP[0] * S, vx = clamp(to - cx, -LEAP.side * S, LEAP.side * S) / top;
      const low = Math.sqrt(2 * (rise + line - BRACE * S - cy) / g), x = cx + vx * top, safe = clamp(x + vx * .3 * low, edge(), W - edge()); Object.assign(fall, F, { top, time: top + low, vx, vy: -g * top, after: (safe - x) / low });
    } else {
      const [ex, ey] = middle(drawing('pinned', 0).p), x1 = clamp((o ? o.x + (o.state === 'hand' ? lead(o.vx, .18) : 0) : X) + dir * PIN * S, ...reachable(dir)), oops = o?.state === 'hand' && Math.random() < FUMBLE ? dir * (95 + 35 * Math.random()) * S : 0, to = clamp(X + clamp(x1 - X, -LEAP.pounce * S, LEAP.pounce * S) + oops, ...reachable(dir)), end = line + (ey - 200) * S, far = Math.abs(to - X), rise = 26 * S + far * .17;
      const up = Math.sqrt(2 * rise / g), low = Math.sqrt(2 * Math.max(1, rise + end - cy) / g), time = up + low, vx = (to + dir * (ex - 126) * S - cx) / time; Object.assign(fall, F, { top: 0, time, vx, after: vx, vy: -g * up });
    }
    state = 'air'; return air(0);
  }
  // Did its paw touch the thing? Then the thing knows about it.
  function swipe(o, q, leap, paw = PAW) {
    const x = q[paw], y = q[paw + 1]; if (o.state === 'mouth' || T.gap(o, x, y).d > (leap ? 38 : 30) * S) return false;
    const f = -dir * S, r = Math.random;
    if (o.state === 'hand' && Math.random() < (leap ? KEEP : Math.max(.7, 1 - .022 * play.hits++))) { o.jvx += f * (420 + 260 * r()); o.jvy += S * (r() - .7) * 420; o.w += -dir * (7 + 6 * r()); SOUND.tap(.8); return true; }        // still in your hand, but knocked
    if (o.state !== 'loose') { for (const n of T.all) if (n !== o && n.state === 'home' && Math.hypot(n.home.x - o.home.x, n.home.y - o.home.y) < word.size * .95) n.wobv += (n.home.x < o.home.x ? -1 : 1) * 2.6; if (o.state === 'hand') lose(o); o.state = 'loose'; }
    T.wake(); o.rest = 0; o.asleep = false; o.vx = f * (leap ? 90 + 130 * r() : (300 + 240 * r()) * (step?.hard || 1)); o.vy = leap ? 40 * S : -S * (120 + 190 * r()); o.w = -dir * (2 + 4 * r()); play.prey = o; SOUND.tap(); return true;
  }
  const lose = (o) => { for (const [id, f] of fingers) if (f.o === o) { fingers.delete(id); canvas.style.cursor = ''; } };        // it is no longer in your hand

  // It has pounced. If the thing is under its paws, it takes it, even out of your hand.
  function landed() {
    const o = fall.on, x = X - dir * PIN * S, got = o && /loose|hand/.test(o.state) && T.gap(o, x, line - 8 * S).d < 46 * S;
    if (got) { if (o.state === 'hand') lose(o); if (o.state === 'hand') T.release(o, 0, 0); Object.assign(o, { vx: 0, vy: Math.max(0, o.vy), w: 0 }); play.prey = o; play.leaps = 0; SOUND.tap(); }
    begin(plan((a) => { a.play('pinned', got ? {} : { mood: 'startled' }); if (got) { a.play('take', { at: .34, act: () => bite(o) }); } else { a.play('getup', { speed: 1.3 }); watch(a, { up: true }); } }), .06); return free(0);
  }
  const noseAt = {}, headTo = (p) => { if (state !== 'free' || !/^(turn|about)2?$/.test(step.clip)) return -dir; const clip = step.clip.replace('2', ''), far = noseAt[clip] ??= 126 - drawing(clip, 0).p[PTS]; return clamp((p[PTS] - X) / (far * S), -1, 1); };          // which way its head points, -1 left and 1 right: turning round, it passes through 0
  const mouth = (p = shown) => { const c = Math.cos(p[PTS + 2]), s = Math.sin(p[PTS + 2]), k = S * p[PTS + 3], x = headTo(p) * 29 * k, y = 15 * k; return [p[PTS] + x * c - y * s, p[PTS + 1] + x * s + y * c]; };
  function bite(o, calmly) {
    const [x, y] = mouth(); if (calmly && (o.state !== 'loose' || T.gap(o, x, y).d > 70 * S)) { play.prey = null; return; }          // not there any more
    if (!calmly && (o.state !== 'loose' || T.gap(o, x, y).d > 60 * S)) { play.prey = o.state === 'loose' ? o : null; return begin(plan((a) => { a.play('getup', { speed: 1.4 }); watch(a, { up: true }); }), .2); }
    let best = null, least = Infinity; const at = T.spots(o); at.forEach(([u, v], i) => { const far = Math.hypot(u - x, (v - o.y) * 1.4 + o.far); if (far < least) { least = far; best = o.hull[i]; } });        // by its top corner, so it hangs out of the way
    T.hold(o, 'mouth', x, y, [best[0] * .88, best[1] * .88]); play.prey = null;
  }
  // Off with it, to wherever there is more space, then it puts it down and sits next to it, very pleased.
  function makeOff(a) {
    if (!a.room(a.me.dir) && a.room(-a.me.dir)) a.about();          // its nose is at the side of the page: it turns round with it
    const n = Math.min(a.room(a.me.dir), 1 + Math.floor(Math.random() * 3)); if (n > 0) a.walk(n);
    a.play('putdown', { at: .42, act: () => letDrop() }); a.play('sitdown', { mood: 'content', speed: 1.2 }); a.play('sit', { mood: 'content', wait: 2.2 }); play.next = Math.max(play.next, clock + away(THIEF.rest));
  }
  function letDrop() { const o = inMouth(); if (o) { T.release(o); o.vx *= .4; o.vy = Math.max(0, o.vy * .4); } }

  // You let go of something. Close to its place in the words, it goes back in.
  function putBack(o) {
    const off = (y) => Math.hypot(o.x - o.home.x, y - o.home.y), back = Math.min(off(o.y), off(o.y - o.lower)) < Math.max(44, word.size * .6), most = 2600 * S, v = Math.hypot(o.hvx, o.hvy), k = v > most ? most / v : 1; play.still = 0;
    if (calm.matches) { if (back) Object.assign(o, { state: 'home', ...o.home, a: 0, seen: 0 }); else { o.state = 'loose'; o.asleep = false; T.settle(o); } return; }
    if (back) { o.vx = o.hvx * .5; o.vy = o.hvy * .5; T.goHome(o); if (play.prey === o) play.prey = null; play.next = Math.min(Math.max(play.next, clock + 5), clock + 9); if (state === 'free' && (step.watch || /^(sit|look)$/.test(step.clip))) begin(plan((a) => a.play('sit', { mood: 'cross', wait: 1.5 })), .2); }        // it saw that
    else { T.release(o, o.hvx * k, o.hvy * k); if (state === 'free' && (step.watch || step.chase || step.on)) { play.prey = o; play.tries = 0; } }
  }
  function moveThings(dt) {
    for (const f of fingers.values()) T.hang(f.o, f.x, f.y, dt);
    const m = inMouth(); if (m) T.hang(m, ...mouth(), dt); T.tick(dt);
  }

  // ---- Paint ----
  // The saved points sit a hair off the true outline, and that shows as flat edges on a round tail. This evens them out along the outline without
  // shrinking it (one push in, one slightly bigger push out), and leaves real corners alone: ear tips, toes, the gaps between them.
  function fair(p, from, to) {
    const n = to - from, a = new Float32Array(n), b = new Float32Array(n), soft = new Float32Array(n / 2);
    for (let i = 0; i < n; i++) a[i] = p[from + i];
    for (let i = 0; i < n; i += 2) {
      const h = (i + n - 4) % n, j = (i + 4) % n, x = a[i] - a[h], y = a[i + 1] - a[h + 1], u = a[j] - a[i], v = a[j + 1] - a[i + 1], turn = Math.abs(Math.atan2(x * v - y * u, x * u + y * v));
      soft[i / 2] = 1 - ease((turn - .75) / .7);
    }
    for (let k = 0; k < FAIR; k++) for (const push of [.5, -.52]) {
      for (let i = 0; i < n; i++) { const w = soft[i >> 1] * push; b[i] = a[i] + w * ((a[(i + n - 2) % n] + a[(i + 2) % n]) / 2 - a[i]); }
      a.set(b);
    }
    return a;
  }
  function trace(from_, start, end) {        // a smooth closed curve through every point: each one leans along the line between its neighbours
    const p = fair(from_, start, end), from = 0, to = end - start;
    const n = to - from, at = (i) => from + (i + n) % n;
    const lean = (i) => { const a = at(i - 2), b = at(i + 2), x = p[b] - p[a], y = p[b + 1] - p[a + 1], h = (Math.hypot(x, y) || 1) * 3; return [x / h, y / h]; };
    ctx.moveTo(p[from], p[from + 1]); let L = lean(0);
    for (let i = 0; i < n; i += 2) {
      const a = at(i), b = at(i + 2), N = lean(i + 2), h = Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]);
      ctx.bezierCurveTo(p[a] + L[0] * h, p[a + 1] + L[1] * h, p[b] - N[0] * h, p[b + 1] - N[1] * h, p[b], p[b + 1]); L = N;
    }
    ctx.closePath();
  }
  // A thin edge in the colour of the sky, so it never melts into a letter behind it
  function paintEdge(p) { ctx.strokeStyle = NIGHT.sky; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath(); trace(p, NEAR, PTS); trace(p, 0, NEAR); ctx.stroke(); }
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
  // The caret: a plain bar with flat ends, set on whole pixels so its edges are crisp. Its corners only round off as it squashes down into the dot.
  function paintCaret() {
    const { x, y, a, b, down } = cursor, snap = (v) => (down ? v : Math.round(v * dpr) / dpr), l = snap(x - a), t = snap(y - b), w = snap(2 * a), h = snap(y + b) - t, c = Math.min(w, h) / 2 * down;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(l + c, t); ctx.arcTo(l + w, t, l + w, t + h, c); ctx.arcTo(l + w, t + h, l, t + h, c); ctx.arcTo(l, t + h, l, t, c); ctx.arcTo(l, t, l + w, t, c); ctx.closePath(); ctx.fill();
  }
  let fade = null;                           // reduced motion: it fades to where it lands instead of falling
  function paint(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (NIGHT.dark) { ctx.fillStyle = NIGHT.sky; ctx.fillRect(0, 0, W, H); NIGHT.paintSky(ctx); }
    letOut(dt); paintWords(dt, false); HINT.paint(ctx, NIGHT.note); paintWords(dt, true); HEARTS.paint(ctx, S, W, [shown[PTS], shown[PTS + 1], state === 'free' ? pet.hum : 0]); if (state !== 'word' && !fade && bud.t >= 1) paintEdge(shown);
    DUST.paint(ctx, line, NIGHT.dust); ctx.fillStyle = NIGHT.ground; ctx.fillRect(0, line, W, H - line);          // the ground covers whatever edges stick out below the line
    if (fade) { fade.t += dt / .2; if (fade.t >= 1) fade = null; }
    if (fade) { ctx.globalAlpha = 1 - fade.t; paintCat(fade.p); ctx.globalAlpha = fade.t; }
    if (state === 'word' && !written() && cursor.down < 1) paintCaret(); else paintCat(shown);
    ctx.globalAlpha = 1; paintSplash(dt); NIGHT.paintSnores(ctx, state === 'free' && step.clip === 'sleep' && brow(shown));
    if (bud.t < 1) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(bud.x, bud.y, bud.r, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, line); ctx.clip(); for (const o of T.all) if (/hand|back/.test(o.state)) letter(o, 2.5); ctx.restore();
    word.age += dt; const appear = calm.matches ? HELLO.fade : HELLO.appear; if (word.age < appear) { ctx.globalAlpha = 1 - ease(word.age / appear); ctx.fillStyle = NIGHT.sky; ctx.fillRect(0, 0, W, line); ctx.globalAlpha = 1; }          // everything above the line fades in as one
  }

  // ---- One moment ----
  let napeNow = [0, 0];
  function tick(dt) {
    clock += dt; petting(dt); NIGHT.tick(dt, state === 'free' && ASLEEP.test(step.clip)); if (state !== 'word') NIGHT.ready(dusk); if (!pressed && state === 'free' && !calm.matches) notice(dt);
    const { q, nape, turns } = state === 'held' ? held(dt) : state === 'air' ? air(dt) : state === 'word' ? arrive(pressed ? 0 : dt) : free(pressed ? 0 : dt);
    const moved = state === 'held' && heldFor > dt * 1.01 ? [nape[0] - napeNow[0], nape[1] - napeNow[1]] : null; setEyes(q, dt); if (bud.t < 1) sprout(q, nape, dt); napeNow = nape; show(q, dt, turns, moved); moveThings(dt); DUST.tick(dt); bob(dt); writeHint(dt); HEARTS.tick(dt, pet.on && state === 'free' && step.clip !== 'roll', shown[PTS], shown[PTS + 1] - 14 * S); paint(dt);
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
  const fingers = new Map();                 // the letters: which pointer has which one, and where it is
  const thingAt = (x, y, room) => { let best = null, least = room; for (const o of T.all) if (o.state !== 'hand' && o.born && !(o.out?.p > .3)) { const g = T.gap(o, x, y).d; if (g < least) { least = g; best = o; } } return best; };
  const pressing = (e) => {                     // what a press here would pick up: whatever is in its mouth, then the cat, then a letter
    const x = e.clientX, y = e.clientY, mouse = e.pointerType === 'mouse', m = inMouth(); if (m && T.gap(m, x, y).d < (mouse ? 2 : 10)) return m;
    const free = !pressed && holding === null, on = free && near(x, y, 0), o = thingAt(x, y, mouse ? 7 : 20); if (o === O && filled()) return free ? 'cat' : null;          // still one solid circle: that's the cat
    return on ? 'cat' : o || (free && near(x, y, mouse ? 10 : 26) ? 'cat' : null);
  };
  const catching = (e) => { const f = fingers.get(e.pointerId); f.x = e.clientX; f.y = e.clientY; };
  canvas.addEventListener('pointerdown', (e) => {
    SOUND.wake();
    const what = e.button || fingers.has(e.pointerId) ? null : pressing(e); if (!what) return;
    if (what !== 'cat') {
      try { canvas.setPointerCapture(e.pointerId); } catch {} const o = what, mine = o.state === 'mouth'; fingers.set(e.pointerId, { o }); catching(e); note.letters.told = true; countMe(); T.hold(o, 'hand', e.clientX, e.clientY, null, e.pointerType === 'mouse' ? 0 : LETTER_GAP); touched = clock; play.still = 0; play.cool = .3; play.bored = 0; canvas.style.cursor = 'grabbing';
      if (mine && state === 'free') feel('cross'); return;
    }
    point(e); try { canvas.setPointerCapture(e.pointerId); } catch {}
    unpet(); if (state === 'air') { holding = e.pointerId; grab(); } else pressed = { id: e.pointerId, x: e.clientX, y: e.clientY, at: clock };
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (fingers.has(e.pointerId)) { catching(e); touched = clock; }
    else if (holding === e.pointerId) point(e);
    else if (pet.id === e.pointerId) { if (pulled(e)) pickUp(e); else stroke(e); }
    else if (pressed?.id === e.pointerId) {
      const dx = e.clientX - pressed.x, dy = e.clientY - pressed.y, mouse = e.pointerType === 'mouse'; if (Math.hypot(dx, dy) <= (mouse ? 3 : 8)) return;
      if (mouse || state !== 'free') return pickUp(e);
      Object.assign(pet, { id: e.pointerId, x: pressed.x, y: pressed.y, last: clock, since: clock, path: 0, from: { x: pressed.x, y: pressed.y, top: pressed.y, path: 0, first: true } }); pressed = null; if (pulled(e)) pickUp(e); else stroke(e);
    } else if (e.pointerType === 'mouse' && holding === null && !pressed) { const what = e.buttons ? null : pressing(e); canvas.style.cursor = what ? 'grab' : ''; if (what === 'cat' && !fingers.size) stroke(e); }
  });
  const pickUp = (e) => { unpet(); point(e); pressed = null; holding = e.pointerId; canvas.style.cursor = 'grabbing'; grab(); };
  // Is a finger on it stroking, or lifting? Real strokes curve, wobble, go over its ears and run off its sides, so none of that lifts it. What does is a pull that goes mostly straight up:
  // as the very first thing the finger does, until it is just over the top of its head, or for a good way in a really straight line; or at any time, well out over the top of its head.
  // "from" is where the finger last began to go up. It moves along with the finger for as long as that goes sideways or down.
  const LIFT = { over: 16, steep: 3.2, far: 64, straight: 4.5, later: 42, slant: 1.2 };          // in drawing units, and how many times further up than sideways. In pairs: over its head, in a straight line, and later on
  const crown = () => { let top = Infinity; for (let i = 1; i < NEAR; i += 2) top = Math.min(top, shown[i]); top = line - (line - top) / (1 + TUG * ease(pet.tug)); return /^(walk|slink|creep|setoff|sitdown)$/.test(step?.clip) ? Math.min(top, line - 190 * S) : top; };          // walking, its head is lower, but it is about to sit down for this
  const rising = () => { const f = pet.from; return !!f?.first && f.y - pet.y > 6 && f.y - pet.y > Math.abs(pet.x - f.x) * LIFT.slant; };          // it may be about to be lifted: it doesn't start to purr just yet
  function pulled(e) {
    const x = e.clientX, y = e.clientY; let f = pet.from; const side = Math.abs(x - f.x);
    if (y >= f.y || side > Math.max(f.y - y, 10 * S) || y > f.top + 8 * S) f = pet.from = { x, y, top: y, path: pet.path, first: f.first && pet.path < 16 * S }; else f.top = Math.min(f.top, y);
    const up = f.y - y, over = crown() - y; if (f.first && ((over > LIFT.over * S && up > side * LIFT.steep) || (up > LIFT.far * S && up > side * LIFT.straight))) return true;
    return over > LIFT.later * S && up > LIFT.far * S && up > side * LIFT.slant;
  }
  const letGo = (e) => {
    SOUND.wake(); if (pet.id === e.pointerId) { pet.id = null; canvas.style.cursor = ''; return; }
    if (fingers.has(e.pointerId)) { const { o } = fingers.get(e.pointerId); fingers.delete(e.pointerId); canvas.style.cursor = ''; if (o.state === 'hand') putBack(o); }
    else if (holding === e.pointerId) { holding = null; drop(); }
    else if (pressed?.id === e.pointerId) {   // a tap: it looks up, or wakes up
      pressed = null; canvas.style.cursor = ''; touched = clock;
      if (state === 'word') { word.hurry = true; return; }        // tapped before it fell: it falls now, or as soon as it has quickly typed the rest
      if (step.hint) { t = Math.min(t, HINT.wait + HINT.at); return; }        // the hint carries on from where it is, and then stays as long again
      if (calm.matches && NIGHT.on) return;
      if (/sleep|stir|doze/.test(step.clip)) begin(plan((a) => { a.play('rouse'); a.play('look'); }), .3); else if (/^(sit|look|wash)$/.test(step.clip)) begin(plan((a) => a.play('look')), .2);
    }
  };
  for (const kind of ['pointerup', 'pointercancel']) canvas.addEventListener(kind, letGo);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- Run only while the tab is open ----
  let raf = 0, before = 0;
  const loop = (now) => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - before) / 1000); before = now; if (dt > 0) tick(dt); };
  const run = () => { SOUND.rest(document.hidden); if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { before = performance.now(); raf = requestAnimationFrame(loop); } };
  window.TRY = { again() {          // only in the preview: the opening from the start
    SOUND.wake(); if (NIGHT.on) NIGHT.toggle(false); unpet(); fingers.clear(); pressed = holding = null; fade = null; bud.t = 1; pet.hum = 0; Object.assign(play, { prey: null, next: Infinity }); melt = 1; fromAir = 9; dropped = false; canvas.style.cursor = '';
    state = 'word'; step = null; queue = []; dir = 1; HINT.tick(9, false, true); for (const n of Object.values(note)) n.told = false; mood.face = 'open'; cursor.down = 0;
    Object.assign(word, { t: 0, age: 0, struck: 0, round: false, hurry: false, bob: 0, bobv: 0, u: 0, v: 0, hit: -1 });
    for (const o of LETTERS) Object.assign(o, { state: 'home', x: o.home.x, y: o.home.y, a: 0, vx: 0, vy: 0, w: 0, wob: 0, wobv: 0, seen: 1, born: false, out: null, late: undefined }); X = word.to; clock = 0; touched = 0;
  }, note() {          // only the new note: he sits down and it is written
    if (word.t < falls() || state !== 'free' || !bud || bud.t < 1) { this.again(); note.pick.told = note.letters.told = true; noted = -99; return; }
    if (NIGHT.on) NIGHT.toggle(false); unpet(); note.pick.told = note.letters.told = true; note.pet.told = false; HINT.tick(9, false, true); begin([...plan((a) => { if (STANDS.test(step.clip)) a.play('sitdown'); }), ...hint('pet')], .3);
  }, mischief() {          // straight to the new habit. If no letter is down yet, one drops first
    if (word.t < falls() || state !== 'free' || !step || bud.t < 1) return; if (NIGHT.on) NIGHT.toggle(false); unpet(); for (const n of Object.values(note)) n.told = true; HINT.tick(9, false, true); letDrop();
    const fits = () => lying().some((o) => roomy(o, 1) && roomy(o, -1));
    if (!fits()) { const o = LETTERS.filter((o) => o.state === 'home').filter((o) => roomy(o, 1) && roomy(o, -1)).sort((a, b) => Math.abs(Math.abs(a.x - X) - 95 * S) - Math.abs(Math.abs(b.x - X) - 95 * S))[0] || lying()[0]; Object.assign(o, { state: 'loose', vx: 0, vy: 0, w: .3, rest: 0, asleep: false }); T.wake(); }
    const o = lying().find((o) => roomy(o, 1) && roomy(o, -1)); begin([...plan((a) => { if (STANDS.test(step.clip) || step.pace) a.play('sitdown'); a.play('sit', { wait: 1.3, gaze: .6, on: o }); }), { clip: 'sit', x: X, dir, wait: .02 }], .3); TRY.soon = o;
  }, drop() {          // picks him up and lets go of him, as a mouse would, so the choices can be compared from the same height
    if (this.busy || word.t < falls() || state !== 'free' || !step || bud.t < 1 || outside()) return; this.busy = true; unpet(); HINT.tick(9, false, true); note.pick.told = note.letters.told = true;
    const [x, y] = napeNow, top = Math.max(70 * S, line - 400 * S), from = performance.now(), send = (kind, py) => canvas.dispatchEvent(new PointerEvent(kind, { pointerId: 77, pointerType: 'mouse', clientX: x, clientY: py, button: kind === 'pointermove' ? -1 : 0, bubbles: true }));
    send('pointerdown', y + 6 * S); const up = () => { const s = (performance.now() - from) / 1000; if (s < 1.05) { send('pointermove', lerp(y + 6 * S, top, ease(s / .6))); return requestAnimationFrame(up); } send('pointerup', top); canvas.style.cursor = ''; this.busy = false; }; requestAnimationFrame(up);
  }, get word() { return word; } };
  measure(); X = word.to; tick(0); SOUND.wake(); run();
  addEventListener('resize', () => { measure(); tick(0); });
  document.addEventListener('visibilitychange', run);

  // For trying things in the console
  window.cat = { tick, begin, plan, stop: () => { cancelAnimationFrame(raf); raf = 0; }, run, get now() { return { state, clip: step?.clip, t, X, dir, stuck, high: highOf(), S, line, nape: napeNow, W, H, fall, face: mood.face, pet, shown, doll: DOLL, step, queue, play, things: T.all, words: LETTERS }; } };
}
