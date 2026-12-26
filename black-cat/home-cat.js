// A sleepy black cat that lives on the homepage.
//
// The tops of two cards are its ledges. It rises from a puddle on the first one, sleeps with its tail
// hanging over the edge, stretches, and wanders over to the small heading. There it steals the last letter
// and puts it back, or pushes it off the end of the card while looking at you. With a second card, it leaps between the two.
//
// The HTML marks each ledge with data-ledge. The cat uses the heading just above that card, and it works out
// where the card's text is, so its tail never hangs over the words. Change the words and it finds a new place.
{
  const MORE = new URL('cat-more.js', document.currentScript.src).href;
  const DATA = window.CAT_CLIPS, SCALE = DATA.scale, STRIDE = DATA.stride, NS = 'http://www.w3.org/2000/svg';
  const INK = '#0b0b0b', EYE = '#fff';

  // ---- The main things to tune ----
  const AWAKE = [3, 6];            // how many things it does before it lies down again, from and to
  const PACE = { rarely: [60, 120], sometimes: [10, 20], often: [5, 10] };   // and then how many seconds it sleeps
  const WAKE = .8;                 // how long it is still asleep when you come back to the page, before it gets up and stretches
  const RISE = 1.3;                // how fast it gets up from its puddle on your first visit (1 is as drawn)
  const THIEF_REST = 50;           // seconds before it may go for the letter again by itself
  const BOWS = .4;                 // how often it has a good stretch when it wakes up
  const APART = 168;               // how far apart its two beds are, so there is room to leap
  const JOIN = .3;                 // how long one move takes to melt into the next, in seconds
  const TAIL = { from: 13, to: 45, swing: 71, deep: 34, air: 8 };       // where the hanging tail is, in px from the cat's middle, how far it swings, and the air to leave around it
  const STROLL = .95, HURRY = 2.7;     // walking speeds, in strides a second (a stride is 35px)
  const leaps = { gravity: DATA.gravity, clear: DATA.clear };      // px per second squared, and px of air over the edge
  const MOODS = { stir: .5, look: 1, wash: 2, stretch: 3, read: 1, stroll: 2, knock: 4, thief: 1.5, hop: 3 };      // relative odds
  // How closely its eyes follow your cursor in each move, from 0 to 1. Asleep, or busy with the letter, they don't.
  const WATCH = { sit: 1, look: 1, read: 1, rise: .6, walk: .7, setoff: .7, sitdown: .7, turn: .4, turn2: .4, bow: .5, wash: .5 };
  const BORED = 4;                 // seconds a cursor can stay still before it looks away again
  let style = 'smooth';            // or 'drawn': walk and leap as 12 held drawings a second

  // ---- Unpack the outlines ----
  // cat-first.js has what it needs to get up and stretch. The rest comes later, from cat-more.js (see "Fetch the rest").
  const clips = {}, unpackAll = (some) => { for (const [name, c] of Object.entries(some)) {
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
    // Where his tail passes in front of him, the points of the outline change their order. Halfway between those two drawings makes no sense, so it goes straight from one to the other.
    const reorders = (side) => { if (side) side.cut = side.shapes.map((a, k) => { const b = side.shapes[k + 1]; return !!b && side.keys[k + 1] - side.keys[k] < 3 && a.some((v, i) => Math.abs(v - b[i]) > 80); }); return side; };
    clips[name] = { ...c, near: reorders(unpack(c.near, DATA.near)), far: reorders(unpack(c.far, DATA.far)), length: c.frames / 60 };
  } };
  unpackAll(DATA.clips);
  // Most drawings hold still for a moment at both ends. "wake" is when it starts to move and "rest" when it has all but arrived, so moves can overlap there.
  const WHOLE = /^(turn2?|leapup|leapdown|walk|steal)$/;      // these play from their first frame to their last
  const ends = (name) => {
    const c = clips[name]; if (c.rest !== undefined) return c;
    c.wake = 0; c.rest = c.frames; if (c.loop || WHOLE.test(name)) return c;
    const off = (f, to) => { const a = shapeAt(c.near, f), b = shapeAt(c.near, to); return a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0); };
    while (c.wake < 12 && off(c.wake + 1, 0) < 1.5) c.wake++;
    while (c.rest > c.frames - 14 && off(c.rest - 1, c.frames) < 5) c.rest--;
    return c;
  };
  const mix = (a, b, u) => a.map((v, n) => v + (b[n] - v) * u);
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  // The outline of one side of the cat at any frame, even between two kept ones.
  const shapeAt = (side, f) => {
    let i = 0;
    while (i < side.keys.length - 2 && side.keys[i + 1] <= f) i++;
    const u = Math.min(1, (f - side.keys[i]) / (side.keys[i + 1] - side.keys[i]));
    return mix(side.shapes[i], side.shapes[i + 1], side.cut[i] ? Math.round(u) : u);
  };
  // Rows look like [frame, a, b, ...]; read the values at any frame, even between two rows.
  const read = (rows, f) => {
    let i = 0;
    while (i < rows.length - 2 && rows[i + 1][0] <= f) i++;
    const a = rows[i], b = rows[i + 1] || a, u = b === a ? 0 : Math.min(1, (f - a[0]) / (b[0] - a[0]));
    return a.slice(1).map((v, k) => v + (b[k + 1] - v) * u);
  };

  // ---- Set up the page ----
  const page = document.querySelector('.page');
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };
  const ledges = [...document.querySelectorAll('[data-ledge]')].slice(0, 2).map((card) => {
    const heading = card.closest('section').querySelector('h2'), word = heading.textContent;
    heading.setAttribute('aria-label', word);      // screen readers get the whole heading, even mid-theft
    heading.textContent = '';
    const letters = [...word].map((ch) => { const s = document.createElement('span'); s.className = 'letter'; s.textContent = ch; heading.append(s); return s; });
    return { card, heading, last: letters.at(-1), beforeLast: letters.at(-2) };
  });
  const svg = el('svg', { class: 'cat', 'aria-hidden': 'true' });
  const body = el('path', { fill: INK }, svg), face = el('g', { fill: EYE }, svg), eyes = [-1, 1].map((side) => [side, el('path', {}, face)]);
  page.append(svg);

  // ---- Watching your cursor, or your finger ----
  const origin = { x: 0, y: 0 };                                     // where the page's column starts
  const cursor = { cx: 0, cy: 0, x: 0, y: 0, still: Infinity };      // where it is in the window and in the column, and how long it hasn't moved
  const gaze = { x: 0, y: 0, on: 0 };                                // which way it looks, from -1 to 1, and how much it cares
  const aim = () => { cursor.x = cursor.cx + scrollX - origin.x; cursor.y = cursor.cy + scrollY - origin.y; };
  const notice = (e) => { cursor.cx = e.clientX; cursor.cy = e.clientY; cursor.still = 0; aim(); };
  addEventListener('pointermove', notice, { passive: true });
  addEventListener('pointerdown', notice, { passive: true });
  addEventListener('scroll', aim, { passive: true });
  document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') cursor.still = Infinity; });       // it left the window
  // Its eyes slide across its face towards the cursor. x and y are the middle of its face on the page.
  function watch(eye, clip, x, y, dir, dt) {
    cursor.still += dt; const cares = cursor.still < BORED ? WATCH[clip] || 0 : 0;
    const dx = cursor.x - x, dy = cursor.y - y, far = Math.hypot(dx, dy) || 1, much = Math.min(1, far / 70) / far, k = 1 - Math.exp(-dt * 12);
    if (cares) { gaze.x += (dx * much - gaze.x) * k; gaze.y += (dy * much - gaze.y) * k; }
    gaze.on += (cares - gaze.on) * (1 - Math.exp(-dt * 7));
    eye[4] += (-dir * gaze.x * 1.3 - eye[4]) * gaze.on; eye[5] += (-gaze.y * 7 - eye[5]) * gaze.on;
  }

  // ---- Measure each ledge ----
  // line: the card's top edge. word: where it sits to reach the heading's last letter. bed: where it sleeps.
  // sit: where it sits before lying down, a whole number of strides from the word so its feet never slide.
  const textBoxes = (card) => {
    const boxes = [], walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (walk.nextNode()) if (walk.currentNode.data.trim()) { range.selectNodeContents(walk.currentNode); boxes.push(...range.getClientRects()); }
    return boxes;
  };
  const measure = () => {
    const p = page.getBoundingClientRect(); origin.x = p.left + scrollX; origin.y = p.top + scrollY;
    ledges.forEach((l, i) => {
      const c = l.card.getBoundingClientRect();
      l.line = c.top - p.top; l.left = c.left - p.left; l.right = c.right - p.left; l.round = parseFloat(getComputedStyle(l.card).borderTopLeftRadius) || 0;
      const edge = l.last.offsetLeft + l.last.offsetWidth;                                  // offsetLeft ignores transforms, so a stolen letter still counts
      l.word = edge + DATA.ledge;
      l.fall = l.line - (l.last.offsetTop + l.last.offsetHeight * .56) - l.last.offsetWidth * .42;       // how far the letter drops to lie on the card
      l.floor = document.documentElement.scrollHeight - scrollY - p.top - l.last.offsetTop - l.last.offsetHeight;      // how far it can drop before the page ends
      // The clear space beside the card's first lines, furthest right. The tail hangs there.
      const words = textBoxes(l.card).filter((b) => b.top < c.top + TAIL.deep + TAIL.air).map((b) => [b.left - p.left, b.right - p.left]).sort((a, b) => a[0] - b[0]);
      let from = c.left - p.left, gap = null;
      for (const [a, b] of [...words, [l.right + TAIL.air, Infinity]]) { if (a - from >= TAIL.to - TAIL.from + 2 * TAIL.air) gap = [from, a]; from = Math.max(from, b); }
      l.fits = !!gap; gap ||= [l.right - 60, l.right];
      const lo = gap[0] + TAIL.air - TAIL.from, hang = Math.min(gap[1] - TAIL.air - TAIL.to, l.right - 53), swing = gap[1] - 3 - TAIL.swing;
      const hi = Math.max(lo, Math.min(hang, gap[1] < l.right ? Math.max(swing, lo) : hang));      // beside words, leave room for the whole swing if there is any
      l.bed = i ? Math.max(lo, l.word + 24, Math.min(hi, ledges[0].bed - APART)) : hi;
      const whole = l.word + Math.floor((l.bed - l.word) / STRIDE) * STRIDE; if (whole >= lo && whole > l.word) l.bed = whole;      // if it can, it sleeps right where its steps end, so it never slides as it lies down
      l.strides = Math.max(0, Math.round((l.bed - l.word) / STRIDE));
      l.sit = l.word + l.strides * STRIDE;
    });
  };
  const inside = (l) => { const y = l.card.getBoundingClientRect().top; return y > 100 && y < innerHeight - 24; };        // is the whole cat on screen here?

  // ---- Where it is and what it is up to. A step's "then" takes effect when the step ends. ----
  // dir: 1 faces left, as drawn; -1 faces right, in mirror image. up: it is awake.
  let here = { row: 0, at: 'bed', dir: 1, out: false, up: false };
  const seat = ({ row, at }) => ledges[row][at === 'word' ? 'word' : 'sit'];
  function script(write) {
    const steps = [], me = { ...here };
    const nap = () => ledges[me.row].bed - ledges[me.row].sit;
    const add = (clip, more) => { const now = { ...me }; steps.push({ clip, dir: me.dir, row: me.row, x: () => seat(now), letter: me.out === true ? 'out' : me.out || '', sits: true, ...more }); };
    const done = () => { steps.at(-1).then = { ...me }; };
    const walk = (n, from) => { if (n > 0) add('walk', { pace: wander(n), x: from, sits: false }); };
    const act = {
      sit: (clip, more) => { add(clip, more); me.up = true; done(); },
      rouse: () => { add('rouse', { slide: [nap(), 0] }); me.up = true; done(); },
      lie: (clip) => { add(clip, { slide: [0, nap()], sits: false }); me.up = false; done(); },
      sleep: (clip, times) => { add(clip, { slide: [nap(), nap()], times, sits: false }); done(); },
      face(dir) {
        if (me.dir === dir) return;
        add('turn', { sits: false }); done(); me.dir = dir;
        if (me.out === 'gone') me.out = false;                         // behind its back, the letter returns
        add('turn2'); done();                                          // the second half is drawn the other way round, so it carries straight on
      },
      // Along the card to the heading, or back to bed
      toWord() {
        if (me.at === 'word') return; act.face(1);
        const from = { ...me }; add('setoff', { sits: false }); walk(ledges[me.row].strides, () => seat(from) + DATA.stand);
        me.at = 'word'; add('sitdown'); done();
      },
      toBed() {
        if (me.at === 'word') {
          act.face(-1); const from = { ...me }; add('setoff', { sits: false }); walk(ledges[me.row].strides, () => seat(from) - DATA.stand);
          me.at = 'bed'; add('sitdown'); done();
        }
        act.face(1);
      },
      // Walk a little, leap to the other card, walk a little more
      hop() {
        const a = { ...me }, b = { ...me, row: 1 - me.row }, down = me.row === 0, dir = ledges[a.row].sit > ledges[b.row].sit ? 1 : -1;
        act.face(dir); a.dir = b.dir = dir;
        const n = Math.max(0, Math.floor((Math.abs(seat(a) - seat(b)) - 78) / STRIDE)), before = down ? Math.min(1, n) : n, after = n - before;
        const start = () => seat(a) + dir * DATA.stand, off = () => start() - dir * before * STRIDE, on = () => seat(b) + dir * DATA.stand + dir * after * STRIDE;
        add('setoff', { sits: false }); walk(before, start);
        add(down ? 'leapdown' : 'leapup', { x: off, land: on, sits: false });
        me.row = b.row; done(); walk(after, on);
        add('sitdown'); done();
      },
      steal: () => { act.face(1); add('steal', { letter: 'steal' }); me.out = true; done(); },
      // Tip the letter onto the card, and then push it off the end of it
      knock: () => { act.face(1); add('steal', { letter: 'steal', until: 3.4 }); me.out = true; done(); add('knock', { acts: KNOCK.acts, letter: 'knock' }); me.out = 'gone'; done(); },
      giveBack: () => { if (me.out === 'gone') me.out = false; if (!me.out) return; act.face(1); add('giveback', { letter: 'back' }); me.out = false; done(); },
    };
    write(act, me); return steps;
  }

  // ---- What each idea is made of. It starts out sitting, by the heading or by its bed, and ends sitting too. ----
  const either = (a, b) => (Math.random() < .5 ? a : b);
  const PLANS = {
    arrive: (a) => { a.sit('rise', { speed: RISE }); a.sit('bow'); },
    stir: (a) => a.sleep('stir'),              // the only one it does asleep
    look: (a) => a.sit('look'),
    read: (a) => a.sit('read'),
    wash: (a) => a.sit('wash'),
    stretch: (a) => { a.toBed(); a.sit('bow'); },
    stroll: (a, me) => { if (me.at === 'word') a.toBed(); else { a.toWord(); a.sit(either('look', 'read')); } },
    hop: (a) => { a.toBed(); a.hop(); a.sit(either('look', 'wash')); a.face(1); },
    thief: (a) => { a.toWord(); a.steal(); a.sit(either('look', 'wash')); a.giveBack(); },
    knock: (a) => { a.toWord(); a.knock(); a.toBed(); },
  };
  const toSleep = (a) => { a.giveBack(); a.toBed(); a.lie('doze'); };

  // ---- Knocking the letter off, like a glass off a table ----
  // It pushes the letter a little, looks at you, pushes some more while it keeps looking at you, and then swats it.
  let KNOCK = null;
  const workOutKnock = () => {
    // Each row: how many seconds, which drawings, and from which frame to which. For "push" it is how far the paw reaches, 0 to 1.
    const acts = [
      [.45, 'keen', 60, 60], [.35, 'keen', 60, 22],
      [.45, 'push', 0, .45], [.75, 'push', .45, .45], [.6, 'push', .45, .8], [.45, 'push', .8, .8], [.2, 'push', .8, 0],
      [.25, 'keen', 22, 60], [.12, 'keen', 60, 60], [.53, 'swat', 0, 31],
      [.8, 'keen', 60, 60], [.75, 'look', 24, 69], [2.28, 'look', 69, 206],
    ];
    const starts = acts.map((_, i) => acts.slice(0, i).reduce((s, [d]) => s + d, 0)), end = (i) => starts[i] + acts[i][0];
    const STARE = [end(2) + .1, end(5) - .1], BLINK = end(4) + .1;      // when it looks at you, and one slow blink
    // Its face when it looks at you: 3 tilt, 4 which way, 6 to 8 how wide and tall, 9 slant.
    const YOU = { 3: -5, 4: -.35, 6: 6, 7: 6.2, 8: 9, 9: 0 };
    const HIT = starts[9] + 11 / 60;                                    // when the paw meets the letter
    const SLIDE = .52, TEETER = .5;                                     // seconds: along the card, and on the brink
    const DROP = HIT + SLIDE + TEETER * .8;

    // The paw slides out along the card, so this goes straight from the drawing with it close by to the one with it stretched out.
    const pushing = (side, u) => mix(shapeAt(clips.push[side], 30), shapeAt(clips.push[side], 17), u);
    const at = (i, u) => {
      const [, name, a, b] = acts[i], c = clips[name], f = a + (b - a) * (a === b || name === 'swat' || name === 'look' ? u : ease(u));
      if (name === 'push') return { near: pushing('near', f), far: pushing('far', f), eye: mix(read(c.eyes, 30), read(c.eyes, 17), f) };
      return { near: shapeAt(c.near, f), far: shapeAt(c.far, f), eye: read(c.eyes, f) };
    };
    const during = (t) => { let i = acts.length - 1; while (i && t < starts[i]) i--; return i; };
    const pose = (t) => {
      const i = during(t), now = at(i, Math.min(1, (t - starts[i]) / acts[i][0]));
      // Its head stays where it is. Only its eyes come round to you, level, with the lids a little lower. Later they follow the letter down.
      const e = now.eye, you = ease((t - STARE[0]) / .16) - ease((t - STARE[1]) / .16), wink = (t - BLINK) / .3;
      for (const k in YOU) e[k] += (YOU[k] - e[k]) * you;
      e[5] -= 5 * (ease((t - DROP) / .25) - ease((t - DROP - .9) / .3));
      if (wink > 0 && wink < 1) e[13] = Math.sin(Math.PI * wink);
      return now;
    };

    // Where the letter is: moved by x and y from its place in the heading, and turned by r degrees.
    const paw = (u) => { const p = pushing('far', u); let x = 126; for (let i = 0; i < p.length; i += 2) if (p[i + 1] > 105) x = Math.min(x, p[i]); return (x - 126) * SCALE; };
    const reach = [.45, .8].map(paw);
    const letter = (l, t) => {
      const half = l.last.offsetWidth / 2, home = l.last.offsetLeft + half, touch = (x) => Math.min(16, x - 4 + DATA.ledge + half);
      const i = during(t);
      if (t < HIT) return { x: i < 2 ? 16 : i === 2 || i === 4 ? touch(paw(acts[i][2] + (acts[i][3] - acts[i][2]) * ease((t - starts[i]) / acts[i][0]))) : touch(reach[i > 4 ? 1 : 0]), y: l.fall, r: 90 };
      // The card's corner is round, so near the end the letter sinks and tilts
      const from = touch(reach[1]), to = l.left + 3.5 - home, slid = (s) => { const u = Math.min(1, s / SLIDE); return from + (to - from) * (1 - (1 - u) ** 2); };
      const drop = (x) => { const d = Math.max(0, l.round - (home + x - l.left)); return l.round - Math.sqrt(Math.max(0, l.round ** 2 - d * d)); };
      const tilt = (x) => 16 * ease((l.round - (home + x - l.left)) / Math.max(1, l.round - 3.5));
      const s = t - HIT, x = slid(s), hop = s < .16 ? 3.5 * Math.sin(Math.PI * s / .16) : s < .26 ? 1.2 * Math.sin(Math.PI * (s - .16) / .1) : 0;
      const y = l.fall + drop(x) - hop, r = 90 - tilt(x) + 12 * Math.exp(-7 * s) * Math.sin(2 * Math.PI * 4.5 * s), b = s - SLIDE;
      if (b <= 0) return { x, y, r };
      // On the brink it rocks, leans further and further, and goes. "lean" grows by itself, like a pencil falling over
      const g = Math.min(b, TEETER), lean = .9 * (Math.exp(8 * g) - 1), rock = 6 * Math.sin(2 * Math.PI * 2 * g) * (1 - g / TEETER) ** 2, tip = lean / 12, a = Math.max(0, b - TEETER), v = 8 * (lean + .9) / 12;
      const fallen = y + tip + v * a + leaps.gravity * a * a / 2;
      return { x: x - tip - v * (1 - Math.exp(-3 * a)) / 3, y: Math.min(fallen, l.floor), r: r - lean + rock - 96 * v / 8 * a, gone: fallen >= l.floor };
    };
    return { acts, during, pose, letter, length: end(acts.length - 1) };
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
    const c = clips[name], rise = (name === 'leapup' ? 1 : -1) * (ledges[1].line - ledges[0].line), key = [rise, leaps.gravity, leaps.clear].join();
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
  const length = (s) => (s.until ? s.until : s.acts ? KNOCK.length : s.pace ? s.pace.length / 60 : s.land ? flight(s.clip).length : ends(s.clip).rest / 60) - (s.from || 0);

  // ---- Melting one move into the next ----
  // What is on screen when a move ends is kept as a difference from the next one, together with the speed it had. Both fade away,
  // so it never stops dead and starts again. Everything here is in drawing units, seen from where the cat is now.
  const LEGS = 2 * (DATA.near + DATA.far), ALL = LEGS + 14;      // every point of the outline, then the 14 numbers of its face
  const gap = new Float32Array(ALL), drift = new Float32Array(ALL);
  let pending = 0, last = null, earlier = null, aimed = null, lastDt = 0, melting = 1, meltFor = JOIN, flow = 0;      // flow: 0 no, 1 just joined, 2 under way
  const carry = (seconds) => { pending = seconds; };
  const forget = () => { last = earlier = aimed = null; pending = flow = 0; melting = 1; };
  const tame = () => { let most = 0; for (let i = 0; i < LEGS; i += 2) most = Math.max(most, Math.hypot(drift[i], drift[i + 1])); const k = Math.min(1, 95 / (most * meltFor + 1e-6)); for (let i = 0; i < ALL; i++) drift[i] *= k; };
  function melt(p, x, y, dir, dt) {
    const seen = (o) => { const q = Float32Array.from(o.p), dx = (o.x - x) / (dir * SCALE), dy = (o.y - y) / SCALE; for (let i = 0; i < LEGS + 2; i += 2) { q[i] += dx; q[i + 1] += dy; } return q; };
    if (last && last.dir !== dir) forget();                       // half way round a turn, left and right swap
    if (pending && last) {
      const a = seen(last), b = earlier && lastDt > .002 && dt > 0 ? seen(earlier) : null;
      for (let i = 0; i < ALL; i++) { gap[i] = a[i] - p[i]; drift[i] = b && i < LEGS + 2 ? (a[i] - b[i]) / lastDt : 0; }
      meltFor = pending; flow = b ? 1 : 0; tame(); melting = dt / meltFor;
    } else {
      if (flow === 1 && dt > .002) { const a = seen(aimed); for (let i = 0; i < LEGS + 2; i++) drift[i] -= (p[i] - a[i]) / dt; tame(); flow = 2; }
      melting += dt / meltFor; if (melting >= 1) flow = 0;
    }
    pending = 0;
    const out = Float32Array.from(p);
    if (melting < 1) {
      const k = (1 - melting) ** 2 * (1 + 2 * melting), h = flow ? melting * (1 - melting) ** 2 * meltFor : 0;
      for (let i = 0; i < ALL; i++) out[i] += gap[i] * k + drift[i] * h;
      for (let i = 1; i < LEGS; i += 2) if (out[i] > 200 && p[i] <= 200.5) out[i] = 200;      // paws never dip into the card
    }
    if (dt > 0) { earlier = last; lastDt = dt; }
    aimed = { p, x, y, dir }; last = { p: out, x, y, dir };
    return out;
  }
  // From one step to the next: skip the standing still, and keep moving.
  function join(was, now) {
    if (was.land || now.land || now.clip === 'turn2' || (was.clip === now.clip && clips[was.clip]?.loop)) return;      // a leap has its own run-up
    if (!now.acts && !now.pace && !now.back) now.from = ends(now.clip).wake / 60;
    carry(JOIN);
  }

  let act = 0;
  function draw(step, t, dt = 0) {
    const c = clips[step.clip]; t = Math.min(length(step), t) + (step.from || 0);
    const fly = step.land && flight(step.clip), f = (step.back ? c.length - t : fly ? fly.clip(t) : t) * 60;
    let near, far, eye, x = step.x(), y = ledges[step.row].line;
    if (step.acts) { const i = KNOCK.during(t); if (i !== act && i) carry(.14); act = i; ({ near, far, eye } = KNOCK.pose(t)); }
    else if (step.pace) {        // the loop is measured in strides, so feet stay where they land at any speed
      const [d, low, keen, wink, lx, ly] = read(step.pace, f), F = DATA.faces, at = (d % 1) * 60, half = low < .5, A = half ? clips.walk : clips.slink, B = half ? clips.slink : clips.creep, u = low * 2 - (half ? 0 : 1);
      near = mix(shapeAt(A.near, at), shapeAt(B.near, at), u); far = mix(shapeAt(A.far, at), shapeAt(B.far, at), u);
      const [hx, hy, size, tilt, turn, lift] = mix(read(A.eyes, at), read(B.eyes, at), u);
      eye = [hx, hy, size, tilt, turn - .7 * lx, lift - 2.4 * ly, ...mix(mix(F.open, F.curious, keen), F.focus, low * .9), wink];       // awake, then curious, then set on where it's going
      x -= step.dir * d * STRIDE;
    } else {
      near = shapeAt(c.near, f); far = shapeAt(c.far, f); eye = read(c.eyes, f);
      if (step.slide) { const [a, b] = DATA.slide[step.clip] || [0, c.length]; x += step.slide[0] + (step.slide[1] - step.slide[0]) * ease((t - a) / (b - a)); }
      if (fly && t > fly.real[1]) {
        const u = t - fly.real[1], [mx, my] = read(c.mass, f), side = (p) => step.dir * (p - 126) * SCALE;
        if (t < fly.real[2]) {
          const x0 = x + side(fly.off[0]), x1 = step.land() + side(fly.touch[0]);
          x = x0 + (x1 - x0) * u / fly.air - side(mx); y -= fly.h0 + fly.speed * u - fly.g * u * u / 2 - (200 - my) * SCALE;
        } else { x = step.land(); y -= fly.rise; }
      }
    }
    const all = new Float32Array(ALL); all.set(near); all.set(far, 2 * DATA.near); all.set(eye, LEGS);
    const now = melt(all, x, y, step.dir, dt); eye = now.slice(LEGS);       // a copy, so what its eyes do now isn't carried into the next move
    watch(eye, step.clip, x + step.dir * (eye[0] - 126) * SCALE, y + (eye[1] - 200) * SCALE, step.dir, dt);
    body.setAttribute('d', curve(now.subarray(2 * DATA.near, LEGS)) + curve(now.subarray(0, 2 * DATA.near)));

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
    const L = DATA.letter;
    ledges.forEach((l, i) => {
      const at = i === step.row ? step.letter : '', { last, beforeLast } = l;
      const k = at === 'knock' ? KNOCK.letter(l, t) : null;
      last.classList.toggle('loose', !!at); last.classList.toggle('gone', at === 'gone' || !!k?.gone);
      if (k) { move(last, k.x, k.y, k.r); move(beforeLast, 0, 0, 0); }
      else if (at === 'steal') {
        const [sx, sy, sr] = read(L.steal, f), taps = (amp, more, lag) => (f < L.steal[1][0] ? L.taps.reduce((r, tap, k) => r - ring(t - tap - lag, amp + more * k, 3.4, 7.5), 0) : 0);
        move(last, sx, f < 147 ? sy : f < 162 ? -5 + (sy + 5) * (l.fall + 5) / 13.5 : sy - 8.5 + l.fall, sr + taps(15, 5, 0)); move(beforeLast, 0, 0, taps(4, 2, .03));
      } else {
        const lie = L.steal.at(-1), [bx, by, br] = read(L.hop, Math.max(0, Math.min(L.hop.at(-1)[0], (t - L.back) * 60)));
        if (at === 'out') move(last, lie[1], l.fall, lie[3]);
        else if (at === 'back') move(last, bx, (t - L.back) * 60 < 14 ? -14 + (by + 14) * (l.fall + 14) / 22.5 : by, br);
        else move(last, 0, 0, 0);
        move(beforeLast, 0, 0, 0);
      }
    });
  }

  // ---- Decide what to do next ----
  const DRAWN = new Set(['walk', 'leapup', 'leapdown']);
  const bed = () => { const [s] = script((a) => a.sleep('sleep')); s.bed = true; return s; };
  let queue = [], step = null, t = 0, until = WAKE, clock = 0, ideas = 0, spell = 0, ready = false, firstVisit = false, leaped = false, shown = -1, lastTheft = -Infinity, lastMood = '', pace = 'sometimes', asked = null, off = false, doing = 'sleep';
  const canSteal = () => ledges[here.row].strides > 1 && inside(ledges[here.row]);
  const canHop = () => ledges.length > 1 && !!clips.leapup && ledges.every(inside) && Math.abs(ledges[0].sit - ledges[1].sit) >= 40;
  const allowed = (m) => (m === 'hop' ? canHop() : m === 'stir' ? !here.up : /thief|knock|stroll/.test(m) ? canSteal() : true);
  const rest = () => { const [a, b] = PACE[pace]; until = a + Math.random() * (b - a); };
  function choose() {
    if (!ideas) return 'stretch';                // you just came back: it gets up and stretches
    if (ideas === 1 && firstVisit && allowed('knock')) return 'knock';       // on your first visit, it shows what it can do straight away
    if (!leaped && canHop()) return 'hop';       // the first time it wakes by itself, it leaps
    const can = Object.keys(MOODS).filter((m) => m !== lastMood && allowed(m) && (!/thief|knock/.test(m) || clock - lastTheft > THIEF_REST));
    const lively = can.filter((m) => /thief|knock|stroll/.test(m)), ok = ideas === 1 && lively.length ? lively : can;      // and then it goes and does something
    let r = Math.random() * ok.reduce((s, m) => s + MOODS[m], 0);
    return ok.find((m) => (r -= MOODS[m]) < 0) || ok[0];
  }
  function start(mood) {
    if (!allowed(mood)) mood = 'look';
    if (/thief|knock/.test(mood)) lastTheft = clock;
    if (mood === 'hop') leaped = true;
    const up = here.up, pause = up && ideas > 1 && !/^(sit|look)$/.test(step.clip);
    if (!up) spell = AWAKE[0] + Math.floor(Math.random() * (AWAKE[1] - AWAKE[0] + 1));
    queue = script((a, me) => {
      if (pause) a.sit(either('sit', 'look'));             // a moment's rest between two ideas
      if (!up && !/stir|arrive/.test(mood)) { a.rouse(); if (mood !== 'stretch' && Math.random() < BOWS) a.sit('bow'); }
      PLANS[mood](a, me);
    });
    doing = lastMood = mood; asked = null; ideas++; spell--;
  }
  function next() {
    if (step?.then) here = step.then;
    if (!queue.length) {
      if (here.up && !ready) queue = script((a) => a.sit('sit'));       // the rest of its drawings aren't here yet, so it sits and looks at you
      else if (here.up) { if (!off && (asked || spell > 0)) start(asked || choose()); else queue = script(toSleep); }      // awake: something else, or back to bed
      else {
        if (doing !== 'sleep') { rest(); if (doing === 'stir') until = 2; doing = 'sleep'; }        // once it has stirred, it soon gets up
        if (!off && (asked || until <= 0) && (ready || !ideas)) start((ready && asked) || choose());
      }
    }
    const was = step; step = queue.shift() || bed(); t = 0; if (was) join(was, step);
  }
  function tick(dt) {
    clock += dt;
    if (step.bed) until -= dt;
    t += dt * (step.bed && !off && (asked || until <= 0) ? 5 : step.speed || 1);     // time to get up: finish this breath quickly
    for (let end; t >= (end = length(step)); ) { t -= end; if (step.times > 1) step.times--; else { const over = t; next(); t = over; } }
    const drawing = Math.floor(clock * 12);
    if (style === 'drawn' && DRAWN.has(step.clip) && drawing === shown) return;      // hold this drawing a little longer
    shown = drawing; draw(step, t, dt);
    if (off && step.bed) run();        // sent to bed, and now it is asleep
  }

  // ---- Fetch the rest of its drawings, once the page itself has loaded ----
  let fetching = false;
  function fetchMore() {
    if (fetching) return; fetching = true;
    const go = () => {
      const file = document.createElement('script'); file.src = MORE;
      file.onload = () => { unpackAll(DATA.more); KNOCK = workOutKnock(); ready = true; };
      file.onerror = () => { fetching = false; file.remove(); setTimeout(fetchMore, 5000); };      // the connection dropped: try again in a bit
      document.head.append(file);
    };
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  }

  // ---- Run only while the cat is on screen and the tab is open ----
  let raf = 0, before = 0, inView = true;
  const loop = (now) => { raf = requestAnimationFrame(loop); tick(Math.min(.05, (now - before) / 1000)); before = now; };
  const run = () => {
    const go = !(off && step.bed) && inView && !document.hidden;
    if (go && !raf) { before = performance.now(); raf = requestAnimationFrame(loop); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const still = () => { here = { row: here.row, at: 'bed', dir: 1, out: false, up: false }; queue = []; asked = null; doing = 'sleep'; step = bed(); t = 0; forget(); draw(step, 0); };
  const keep = (store, key, value) => { try { if (value === undefined) return store().getItem(key); store().setItem(key, value); } catch {} };
  const local = () => localStorage, session = () => sessionStorage;

  // The sleep button is optional, and off the page for now. To bring it back, add this to the footer in index.html:
  // <button type="button" id="sleep" hidden>Let the cat sleep</button>
  const button = document.getElementById('sleep'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Asked to sleep: it finishes this one move, puts the letter back if it has it, goes to bed and lies down.
  const setOff = (v) => {
    off = v; asked = null; if (!off) fetchMore(); else if (!ready) still();
    if (button) button.textContent = off ? 'Wake the cat' : 'Let the cat sleep';
    if (off && !step.bed) {
      const all = [step, ...queue], sit = all.findIndex((s) => s.sits), lie = all.findIndex((s) => /doze|stretch|stir|sleep/.test(s.clip));
      if (sit >= 0 && (lie < 0 || sit < lie)) { const now = here; here = all[sit].then || here; queue = [...all.slice(1, sit + 1), ...script(toSleep)]; here = now; }
      else queue = all.slice(1, lie + 1);
    }
    if (!off) until = Math.min(until, 1);
    run();
  };
  const toggle = () => { setOff(!off); if (button) keep(local, 'cat-sleeps', off ? 'yes' : 'no'); };
  if (button) { button.hidden = false; button.addEventListener('click', toggle); }
  reduce.addEventListener('change', () => { if (reduce.matches) still(); setOff(reduce.matches); });

  const arrive = () => { here = { row: 0, at: 'bed', dir: 1, out: false, up: false }; leaped = false; firstVisit = true; ideas = 0; start('arrive'); step = queue.shift(); t = 0; forget(); keep(session, 'cat-is-here', 'yes'); };
  measure();
  const saved = button && keep(local, 'cat-sleeps');       // without the button there is no way to wake it, so ignore an old choice
  if (saved ? saved === 'yes' : reduce.matches) { still(); setOff(true); }          // it only sleeps, so it doesn't need the rest
  else if (keep(session, 'cat-is-here')) { still(); fetchMore(); run(); }          // back from another page: it is already here, asleep
  else { arrive(); draw(step, 0); fetchMore(); run(); }

  const place = () => { measure(); draw(step, t); };
  new ResizeObserver(place).observe(page, { box: 'border-box' });
  addEventListener('resize', place);
  document.fonts?.ready.then(place);
  const seen = new Map(), watcher = new IntersectionObserver((all) => { for (const e of all) seen.set(e.target, e.isIntersecting); inView = [...seen.values()].some(Boolean); run(); }, { rootMargin: '90px 0px' });
  for (const l of ledges) watcher.observe(l.card);
  document.addEventListener('visibilitychange', run);

  // For the test panel and for trying things in the console
  window.cat = {
    do(mood) { if (off) toggle(); asked = mood; },
    again() { if (off) toggle(); arrive(); },
    setStyle(s) { style = s; },
    setPace(p) { pace = p; if (doing === 'sleep') rest(); },
    leaps, tick, flight, ledges,
    get status() { return { off, row: here.row, doing: step.bed && !asked ? 'sleep' : asked && step.bed ? asked : doing, next: Math.max(0, Math.ceil(until)), queued: step.bed ? null : asked }; },
    get here() { return here; }, get step() { return { clip: step.clip, dir: step.dir, letter: step.letter, row: step.row, bed: !!step.bed, t }; },
  };
}
