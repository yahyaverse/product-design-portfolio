// A sleepy black cat that lives on the page.
//
// When the page opens it rises out of a puddle. From then on it is always a cat: it sleeps, wakes,
// washes, walks, and leaps between two spots, the end of its own row and the end of the heading above.
//
// It needs three things from the HTML: a heading (#shelf) whose last letter it can steal,
// the row under it (#floor) where it sleeps, and a button (#sleep) that sends it to sleep.
// Positions are measured from those elements, so the layout can change around it.
{
  const DATA = window.CAT_CLIPS, SCALE = DATA.scale, NS = 'http://www.w3.org/2000/svg';
  const INK = '#0b0b0b', EYE = '#fff';

  // ---- The main things to tune ----
  const PACE = { rarely: [60, 120], sometimes: [20, 40], often: [5, 10] };   // seconds asleep between ideas
  const FIRST_NAP = 5;             // how long it sleeps after rising from the puddle
  const THIEF_REST = 180;          // seconds before it may steal again by itself
  const ROOM = 24;                 // facing right on the heading, it sits this much further along so its tail clears the letters
  const TAIL_ROOM = 96;            // asleep, its tail hangs over the line. This keeps it clear of what the next row has on the right
  const STROLL = .95, HURRY = 2.7;     // walking speeds, in strides a second (a stride is 38px)
  const leaps = { gravity: DATA.gravity, clear: DATA.clear };      // px per second squared, and px of air over the line
  const MOODS = {                  // relative odds in each of its two spots
    home: { stir: 3, look: 2, wash: 3, stretch: 2, read: 1, travel: 3 },
    ledge: { stir: 2, look: 2, wash: 2, stretch: 1, thief: 2, travel: 3 },
  };
  let style = 'smooth';            // or 'drawn': walk and leap as 12 held drawings a second

  // ---- Unpack the outlines ----
  const clips = {};
  for (const [name, c] of Object.entries(DATA.clips)) {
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
    clips[name] = { ...c, near: unpack(c.near, DATA.near), far: unpack(c.far, DATA.far), length: c.frames / 60 };
  }
  const mix = (a, b, u) => a.map((v, n) => v + (b[n] - v) * u);
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  // The outline of one side of the cat at any frame, even between two kept ones.
  const shapeAt = (side, f) => {
    let i = 0;
    while (i < side.keys.length - 2 && side.keys[i + 1] <= f) i++;
    return mix(side.shapes[i], side.shapes[i + 1], Math.min(1, (f - side.keys[i]) / (side.keys[i + 1] - side.keys[i])));
  };
  // Rows look like [frame, a, b, ...]; read the values at any frame, even between two rows.
  const read = (rows, f) => {
    let i = 0;
    while (i < rows.length - 2 && rows[i + 1][0] <= f) i++;
    const a = rows[i], b = rows[i + 1] || a, u = b === a ? 0 : Math.min(1, (f - a[0]) / (b[0] - a[0]));
    return a.slice(1).map((v, k) => v + (b[k + 1] - v) * u);
  };

  // ---- Set up the page ----
  const page = document.getElementById('page'), shelf = document.getElementById('shelf'), floor = document.getElementById('floor');
  const word = shelf.textContent;
  shelf.setAttribute('aria-label', word);        // screen readers get the whole heading, even mid-theft
  shelf.textContent = '';
  const letters = [...word].map((ch) => { const s = document.createElement('span'); s.textContent = ch; shelf.append(s); return s; });
  const last = letters.at(-1), beforeLast = letters.at(-2);

  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };
  const svg = el('svg', { class: 'cat', 'aria-hidden': 'true' });
  const body = el('path', { fill: INK }, svg), face = el('g', { fill: EYE }, svg), eyes = [-1, 1].map((side) => [side, el('path', {}, face)]);
  page.append(svg);

  // Its two spots, measured to the middle of the sitting cat. "reach" is how far apart they are.
  let geo = {};
  const measure = () => {
    const p = page.getBoundingClientRect(), s = shelf.getBoundingClientRect(), f = floor.getBoundingClientRect();
    const edge = last.offsetLeft + last.offsetWidth + (last.offsetParent === page ? 0 : s.left - p.left);     // offsetLeft ignores transforms, so a stolen letter still counts
    const ledge = edge + DATA.ledge;
    // No room to stay clear on a phone? Then it sleeps facing right, with its tail over the middle of the row.
    const roomy = p.width - TAIL_ROOM - ledge >= 78, home = Math.min(edge + DATA.home, p.width - (roomy ? TAIL_ROOM : 68)), reach = home - ledge;
    geo = { edge, ledge, home, reach, side: roomy ? 1 : -1, top: s.bottom - p.top - 1, low: f.bottom - p.top - 1, strides: Math.max(0, Math.min(DATA.walks, Math.floor((reach - 78) / DATA.stride))) };
  };

  // ---- Where it is and what it is up to. A step's "then" takes effect when the step ends. ----
  // dir: 1 faces left, as drawn; -1 faces right, in mirror image.
  let here = { spot: 'home', dir: 1, out: false };
  function script(write) {
    const steps = [], me = { ...here };
    const nap = () => (me.spot === 'ledge' ? DATA.nap : 0);           // up there it lies a little further from the letters
    const seat = (spot, dir) => geo[spot] + (spot === 'ledge' && dir < 0 ? ROOM : 0);
    const add = (clip, more) => {
      const { spot, dir } = me;
      steps.push({ clip, dir, level: spot === 'ledge' ? 'top' : 'low', x: () => seat(spot, dir), letter: me.out ? 'out' : '', sits: true, ...more });
    };
    const done = () => { steps.at(-1).then = { ...me }; };
    const act = {
      sit: (clip, more) => { add(clip, more); done(); },
      rouse: () => { add('rouse', { slide: [nap(), 0] }); done(); },
      lie: (clip) => { add(clip, { slide: [0, nap()], sits: false }); done(); },
      sleep: (clip, times) => { add(clip, { slide: [nap(), nap()], times, sits: false }); done(); },
      face(dir) {
        if (me.dir === dir) return;
        const half = me.spot === 'ledge' ? -dir * ROOM / 2 : 0;        // it shuffles along as it turns
        add('turn', { slide: [0, half], sits: false }); done(); me.dir = dir; add('turn', { back: true, slide: [-half, 0] }); done();
      },
      // Turn to the side it sleeps on. On the heading that is always towards the letters.
      settle: () => act.face(me.spot === 'home' ? geo.side : 1),
      // Walk, leap and walk again to the other spot. Coming down it takes one step along the line first.
      travel() {
        const up = me.spot === 'home', from = me.spot, dir = up ? 1 : -1; act.face(dir);
        const n = geo.strides, before = up ? n : Math.min(1, n), after = n - before, hop = { to: up ? 'ledge' : 'home' };
        const start = () => seat(from, dir) + dir * DATA.stand, off = () => start() - dir * before * DATA.stride, on = () => seat(hop.to, dir) + dir * DATA.stand + dir * after * DATA.stride;
        add('setoff', { sits: false });
        if (before) add('walk', { pace: wander(before), x: start, sits: false });
        add(up ? 'leapup' : 'leapdown', { x: off, land: on, level: up ? 'low' : 'top', lands: up ? 'top' : 'low', sits: false });
        me.spot = hop.to; done();
        if (after) add('walk', { pace: wander(after), x: on, sits: false });
        add('sitdown'); done();
      },
      steal: () => { act.face(1); add('steal', { letter: 'steal' }); me.out = true; done(); },
      giveBack: () => { if (!me.out) return; act.face(1); add('giveback', { letter: 'back' }); me.out = false; done(); },
    };
    write(act, me); return steps;
  }

  // ---- What each idea is made of. It always starts and ends asleep. ----
  const PLANS = {
    arrive: (a) => { a.sit('rise'); a.sit('look'); a.lie('doze'); },
    stir: (a) => a.sleep('stir'),
    look: (a) => { a.rouse(); a.sit('look'); a.sit('sit'); a.lie('doze'); },
    read: (a) => { a.rouse(); a.face(1); a.sit('read'); a.settle(); a.lie('doze'); },
    wash: (a) => { a.rouse(); a.sit('wash'); a.sit('sit'); a.lie('doze'); },
    stretch: (a) => { a.rouse(); a.sit('sit'); a.lie('stretch'); },
    travel: (a, me) => {
      a.rouse(); a.travel(); a.sit(Math.random() < .5 ? 'look' : 'wash');
      a.settle();
      a.lie('doze');
    },
    // up to the heading, take the last letter, nap beside it, put it back, go home
    thief: (a, me) => {
      a.rouse(); if (me.spot === 'home') a.travel();
      a.steal(); a.lie('doze'); a.sleep('sleep', 2); a.rouse(); a.giveBack();
      if (geo.reach >= 30) { a.travel(); a.settle(); } a.lie('doze');
    },
  };

  // ---- Walking: dawdle, stop with a paw in the air, then hurry. A little different every time. ----
  // Returns one row per frame: [frame, strides walked, how low it creeps, how curious its eyes are, blink, look x, look y].
  function wander(all) {
    const spots = [1.13, 1.63, 2.13].filter((s) => s < all - 1), stop = spots.length ? spots[Math.floor(Math.random() * spots.length)] : Infinity, pause = .8 + Math.random() * .7;   // .13 and .63: a front paw is up
    const rows = []; let d = 0, v = 0, waited = 0, low = 0, keen = 0, lx = -.4, ly = 0;
    const toward = (now, goal, by) => now + Math.max(-by, Math.min(by, goal - now));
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

  // ---- Leaping: push off, fly on a gravity arc, take up the landing ----
  // Everything is worked out for the cat's balance point, so the body turns around it in the air.
  const FLIGHT = { leapup: null, leapdown: null };
  function flight(name) {
    const c = clips[name], rise = (name === 'leapup' ? 1 : -1) * (geo.low - geo.top), key = [rise, leaps.gravity, leaps.clear].join();
    if (FLIGHT[name]?.key === key) return FLIGHT[name];
    const g = leaps.gravity, high = (p) => (200 - p[1]) * SCALE, [coil, off, touch, caught] = c.poise, [a, b, d, e] = c.marks;
    const h0 = high(off), h1 = high(touch) + rise, peak = Math.max(h0, h1) + leaps.clear;
    const speed = Math.sqrt(2 * g * (peak - h0)), hit = Math.sqrt(2 * g * (peak - h1)), air = (speed + hit) / g;
    const push = Math.min(.3, 2 * (h0 - high(coil)) / speed), land = Math.min(.16, Math.max(.07, 2 * (high(touch) + 0 - high(caught)) / hit));
    const real = [a, a + push, a + push + air, a + push + air + land];
    return FLIGHT[name] = { key, g, h0, speed, air, off, touch, real, rise, length: real[3] + c.length - e,
      clip: (t) => { const i = t < real[0] ? -1 : t < real[1] ? 0 : t < real[2] ? 1 : t < real[3] ? 2 : 3; return i < 0 ? t : i > 2 ? e + t - real[3] : c.marks[i] + (t - real[i]) / (real[i + 1] - real[i]) * (c.marks[i + 1] - c.marks[i]); } };
  }

  // ---- Draw one moment ----
  const ring = (t, amp, f, k) => (t > 0 ? amp * Math.exp(-k * t) * Math.sin(2 * Math.PI * f * t) : 0);
  const move = (span, ...v) => { const [x, y, r] = v.map((n) => Math.round(n * 100) / 100); span.style.transform = x || y || r ? `translate(${x}px, ${y}px) rotate(${r}deg)` : ''; };
  // A smooth closed curve through every point: each one leans along the line between its neighbours.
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
  const length = (s) => (s.pace ? s.pace.length / 60 : s.land ? flight(s.clip).length : clips[s.clip].length);

  function draw(step, t) {
    const c = clips[step.clip]; t = Math.min(length(step), t);
    const fly = step.land && flight(step.clip), f = (step.back ? c.length - t : fly ? fly.clip(t) : t) * 60;
    let near, far, eye, x = step.x(), y = step.level === 'top' ? geo.top : geo.low;
    if (step.pace) {        // the loop is measured in strides, so feet stay where they land at any speed
      const [d, low, keen, wink, lx, ly] = read(step.pace, f), F = DATA.faces, at = (d % 1) * 60, half = low < .5, A = half ? clips.walk : clips.slink, B = half ? clips.slink : clips.creep, u = low * 2 - (half ? 0 : 1);
      near = mix(shapeAt(A.near, at), shapeAt(B.near, at), u); far = mix(shapeAt(A.far, at), shapeAt(B.far, at), u);
      const [hx, hy, size, tilt, turn, lift] = mix(read(A.eyes, at), read(B.eyes, at), u);
      eye = [hx, hy, size, tilt, turn - .7 * lx, lift - 2.4 * ly, ...mix(mix(F.sleepy, F.curious, keen), F.focus, low * .9), wink];       // half asleep, then curious, then set on where it's going
      x -= step.dir * d * DATA.stride;
    } else {
      near = shapeAt(c.near, f); far = c.far && shapeAt(c.far, f); eye = read(c.eyes, f);
      if (step.slide) { const [a, b] = DATA.slide[step.clip] || [0, c.length]; x += step.slide[0] + (step.slide[1] - step.slide[0]) * ease((t - a) / (b - a)); }
      if (fly && t > fly.real[1]) {
        const u = t - fly.real[1], [mx, my] = read(c.mass, f), side = (p) => step.dir * (p - 126) * SCALE;
        if (t < fly.real[2]) {
          const x0 = x + side(fly.off[0]), x1 = step.land() + side(fly.touch[0]);
          x = x0 + (x1 - x0) * u / fly.air - side(mx); y -= fly.h0 + fly.speed * u - fly.g * u * u / 2 - (200 - my) * SCALE;
        } else { x = step.land(); y -= fly.rise; }
      }
    }
    body.setAttribute('d', (far ? curve(far) : '') + curve(near));

    // Two plain white shapes. Everything it feels is in how wide, tall and tilted they are, and where they sit on the face.
    const [hx, hy, size, tilt, turn, lift, w, up, down, slant, round, near_, raise, blink] = eye, n = (v) => v.toFixed(2);
    const top = (up + (.4 - up) * blink) * 1.333, low = (down + (1.2 - down) * blink) * 1.333, in_ = w * (round < 1 ? 1 - .55 * (1 - round) : 1);
    face.setAttribute('transform', `translate(${n(hx)} ${n(hy)}) rotate(${n(tilt)}) scale(${n(size)})`);
    face.setAttribute('visibility', up + down < .05 ? 'hidden' : 'visible');
    const lids = `M${n(-w)} 0C${n(-in_)} ${n(-top)} ${n(in_)} ${n(-top)} ${n(w)} 0C${n(in_)} ${n(low)} ${n(-in_)} ${n(low)} ${n(-w)} 0Z`;
    for (const [side, white] of eyes) {          // turning its head slides both eyes across and narrows the far one
      const big = 1 + side * near_, thin = (1 - .24 * Math.max(0, -side * turn)) * side * big;
      white.setAttribute('d', lids); white.setAttribute('transform', `translate(${n(side * 12.6 - 6.5 * turn)} ${n(3 - lift - raise)}) scale(${n(thin)} ${n(big)}) rotate(${n(-slant)})`);
    }
    svg.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${step.dir * SCALE}, ${SCALE}) translate(-126px, -200px)`;

    // The heading: a wobble at each tap, then the theft, and later the way back
    const L = DATA.letter, at = step.letter;
    last.classList.toggle('loose', !!at);
    if (at === 'steal') {
      const [sx, sy, sr] = read(L.steal, f), taps = (amp, more, lag) => (f < L.steal[1][0] ? L.taps.reduce((r, tap, i) => r - ring(t - tap - lag, amp + more * i, 3.4, 7.5), 0) : 0);
      move(last, sx, sy, sr + taps(15, 5, 0)); move(beforeLast, 0, 0, taps(4, 2, .03));
    } else {
      move(last, ...(at === 'out' ? L.steal.at(-1).slice(1) : at === 'back' ? read(L.hop, Math.max(0, Math.min(L.hop.at(-1)[0], (t - L.back) * 60))) : [0, 0, 0]));
      move(beforeLast, 0, 0, 0);
    }
  }

  // ---- Decide what to do next ----
  const DRAWN = new Set(['walk', 'leapup', 'leapdown']);
  const bed = () => { const [s] = script((a) => a.sleep('sleep')); s.bed = true; return s; };
  let queue = [], step = null, t = 0, until = FIRST_NAP, clock = 0, shown = -1, lastTheft = -Infinity, lastMood = '', debut = true, pace = 'sometimes', asked = null, off = false, doing = 'sleep';
  const canSee = () => shelf.getBoundingClientRect().top > 60 && floor.getBoundingClientRect().bottom < innerHeight;
  const rest = () => { const [a, b] = PACE[pace]; until = a + Math.random() * (b - a); };
  function choose() {
    const roam = canSee() && geo.reach >= 30;
    if (debut && roam) { debut = false; return 'thief'; }       // the first time it wakes, it shows what it can do
    const odds = MOODS[here.spot], ok = Object.keys(odds).filter((m) => m !== lastMood && (m !== 'travel' || roam) && (m !== 'thief' || (canSee() && clock - lastTheft > THIEF_REST)));
    let r = Math.random() * ok.reduce((s, m) => s + odds[m], 0);
    return ok.find((m) => (r -= odds[m]) < 0) || ok[0];
  }
  function start(mood) {
    if (mood === 'travel' && geo.reach < 30) mood = 'look';
    if (mood === 'thief') { lastTheft = clock; debut = false; }
    doing = lastMood = mood; asked = null; queue = script(PLANS[mood]);
  }
  function next() {
    if (step?.then) here = step.then;
    if (!queue.length && doing !== 'sleep') { doing = 'sleep'; rest(); }     // back asleep: rest before the next idea
    if (!queue.length && !off && (asked || until <= 0)) start(asked || choose());
    step = queue.shift() || bed(); t = 0;
  }
  function tick(dt) {
    clock += dt;
    if (step.bed) until -= dt;
    t += dt * (step.bed && !off && (asked || until <= 0) ? 5 : 1);     // time to get up: finish this breath quickly
    for (let end; t >= (end = length(step)); ) { t -= end; if (step.times > 1) step.times--; else { const over = t; next(); t = over; } }
    const drawing = Math.floor(clock * 12);
    if (style === 'drawn' && DRAWN.has(step.clip) && drawing === shown) return;      // hold this drawing a little longer
    shown = drawing; draw(step, t);
    if (off && step.bed) run();        // sent to bed, and now it is asleep
  }

  // ---- Run only while the cat is on screen and the tab is open ----
  let raf = 0, before = 0, inView = true;
  const loop = (now) => { raf = requestAnimationFrame(loop); tick(Math.min(.05, (now - before) / 1000)); before = now; };
  const run = () => {
    const go = !(off && step.bed) && inView && !document.hidden;
    if (go && !raf) { before = performance.now(); raf = requestAnimationFrame(loop); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const still = () => { here = { spot: here.spot, dir: here.spot === 'home' ? geo.side : 1, out: false }; queue = []; asked = null; doing = 'sleep'; step = bed(); t = 0; draw(step, 0); };

  const button = document.getElementById('sleep'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Asked to sleep: it finishes this one move, sits, puts the letter back if it has it, and lies down where it is.
  const setOff = (v) => {
    off = v; button.textContent = off ? 'Wake the cat' : 'Let the cat sleep'; asked = null;
    if (off && !step.bed) {
      const all = [step, ...queue], sit = all.findIndex((s) => s.sits), lie = all.findIndex((s) => /doze|stretch|stir|sleep/.test(s.clip));
      if (sit >= 0 && (lie < 0 || sit < lie)) { const now = here; here = all[sit].then || here; queue = [...all.slice(1, sit + 1), ...script((a) => { a.giveBack(); a.settle(); a.lie('doze'); })]; here = now; }
      else queue = all.slice(1, lie + 1);
      if (queue.length === 0 && here.out && step.letter === 'out') queue = script((a) => { a.rouse(); a.giveBack(); a.lie('doze'); });
    }
    if (!off) until = Math.min(until, 1);
    run();
  };
  let saved = null;
  try { saved = localStorage.getItem('cat-sleeps'); } catch {}
  button.addEventListener('click', () => { setOff(!off); try { localStorage.setItem('cat-sleeps', off ? 'yes' : 'no'); } catch {} });
  reduce.addEventListener('change', () => { if (reduce.matches) still(); setOff(reduce.matches); });

  const arrive = () => { here = { spot: 'home', dir: geo.side, out: false }; start('arrive'); step = queue.shift(); t = 0; until = FIRST_NAP; debut = true; };
  measure();
  if (saved ? saved === 'yes' : reduce.matches) { still(); setOff(true); } else { arrive(); draw(step, 0); run(); }
  // border-box and window size both matter: the top padding follows the window's height
  const place = () => {
    measure();
    if (step.bed && here.spot === 'home' && here.dir !== geo.side) { here = { ...here, dir: geo.side }; step = bed(); }      // the page changed width in its sleep
    draw(step, t);
  };
  new ResizeObserver(place).observe(page, { box: 'border-box' });
  addEventListener('resize', place);
  document.fonts?.ready.then(place);
  const seen = new Map(), watcher = new IntersectionObserver((all) => { for (const e of all) seen.set(e.target, e.isIntersecting); inView = [...seen.values()].some(Boolean); run(); });
  watcher.observe(shelf); watcher.observe(floor);
  document.addEventListener('visibilitychange', run);

  window.cat = {
    do(mood) { if (off) button.click(); asked = mood; },
    again() { if (off) button.click(); arrive(); },
    setStyle(s) { style = s; },
    setPace(p) { pace = p; if (doing === 'sleep') rest(); },
    leaps,
    get status() { return { off, spot: here.spot, doing: step.bed && !asked ? 'sleep' : asked && step.bed ? asked : doing, next: Math.max(0, Math.ceil(until)), queued: step.bed ? null : asked }; },
    tick, flight, get geo() { return geo; }, get here() { return here; }, get step() { return { clip: step.clip, dir: step.dir, letter: step.letter, level: step.level, bed: !!step.bed, t }; },
  };
}
