// The sounds: the net, the rim, the board and the floor. They are all made here, so there is no recording to load.
// Browsers only let a page make a sound once you have touched it, so it wakes up with your first throw.

const Sound = (() => {
  // Each sound is a few short layers on top of each other. A `note` has a pitch and can slide `to` another. A `puff` is noise
  // around a pitch; a high `q` keeps it narrow. `attack` is how long it takes to swell, `fade` how long to die away (both in
  // seconds), `peak` how loud it gets, and `wait` starts it a little later.
  // They are balanced for a phone, whose speaker plays almost nothing below about 350.
  const FLOOR = [ // rubber on the ground
    { note: 172, to: 84, slide: .05, attack: .002, fade: .34, peak: .70 },                  // the thump
    { note: 395, to: 236, slide: .045, attack: .001, fade: .20, peak: .74, shape: 'triangle' }, // the same an octave up, which is what a phone can play
    { puff: 780, q: .9, attack: .001, fade: .065, peak: 1.9 },                              // the slap of the skin
    { note: 946, attack: .001, fade: .24, peak: .095 },                                     // the air inside: a ball this size rings at about this pitch
    { note: 1660, attack: .001, fade: .12, peak: .030 },
  ];
  const RIM = [ // a steel ring. Its tones don't line up like those of a string, which is what makes it a clang
    { note: 236, to: 218, slide: .06, attack: .001, fade: .34, peak: .24, shape: 'triangle' },
    { note: 411, attack: .001, fade: .85, peak: .19 }, { note: 418, attack: .001, fade: .70, peak: .10 }, // nearly the same: they beat against each other
    { note: 687, attack: .001, fade: .60, peak: .115 }, { note: 1093, attack: .001, fade: .40, peak: .070 },
    { note: 1578, attack: .001, fade: .26, peak: .040 }, { note: 2391, attack: .001, fade: .15, peak: .020 },
    { puff: 1500, q: .9, attack: .001, fade: .030, peak: .40 },
  ];
  const BOARD = [ // a hollow panel
    { note: 158, to: 118, slide: .05, attack: .002, fade: .32, peak: .55 }, { note: 372, to: 318, slide: .05, attack: .001, fade: .24, peak: .55, shape: 'triangle' },
    { note: 603, attack: .001, fade: .16, peak: .13 }, { puff: 560, q: 1.2, attack: .001, fade: .075, peak: 1.7 },
  ];
  const SWISH = [ // cords brushing past the ball, faster and then slower
    { puff: 1150, to: 2500, slide: .11, q: 1.3, attack: .050, fade: .36, peak: 1.05, cords: true },
    { puff: 620, to: 1000, slide: .11, q: 1.1, attack: .040, fade: .24, peak: .70, cords: true },
  ];
  const SNAP = [ // the end of the net whipping up behind it
    { puff: 1900, to: 1000, slide: .05, q: 1.1, attack: .004, fade: .16, peak: 1.0, cords: true }, { puff: 540, q: 1.2, attack: .003, fade: .08, peak: .9 },
  ];
  const LOUD = .85; // everything together

  let ctx = null, out = null, noise = null, cords = null, on = true;
  const about = (share) => 1 + (Math.random() * 2 - 1) * share; // no two hits are quite alike

  function make() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ctx = new A();
    // Several balls can land at once, so it is held back before it can crackle.
    const hold = ctx.createDynamicsCompressor(), level = ctx.createGain();
    for (const [k, v] of Object.entries({ threshold: -10, knee: 8, ratio: 6, attack: .002, release: .12 })) hold[k].value = v;
    level.gain.value = LOUD; out = hold; hold.connect(level); level.connect(ctx.destination);
    const n = ctx.sampleRate;
    noise = ctx.createBuffer(1, n, n); cords = ctx.createBuffer(1, n, n);
    const a = noise.getChannelData(0), b = cords.getChannelData(0);
    // The net is not a smooth hiss: it is many small brushes, one after another.
    let brush = 0, next = 0;
    for (let i = 0; i < n; i++) {
      if (--next < 0) { next = n * (.003 + Math.random() * .010); brush = .5 + Math.random() * .8; }
      brush *= 1 - 1 / (n * .007);
      a[i] = Math.random() * 2 - 1; b[i] = a[i] * (.30 + brush);
    }
  }

  function strike(layers, { loud = 1, pitch = 1, bright = 1 } = {}) {
    // A sound the browser won't play yet is left out, or they would all come at once later.
    if (!on || !ctx || ctx.state !== 'running') return;
    for (const l of layers) {
      const from = ctx.currentTime + (l.wait || 0), top = from + l.attack, gain = ctx.createGain();
      const source = l.note ? ctx.createOscillator() : ctx.createBufferSource();
      let last = source, tone = source.frequency;
      if (l.note) source.type = l.shape || 'sine';
      else {
        source.buffer = l.cords ? cords : noise; source.loop = true;
        last = ctx.createBiquadFilter(); last.type = 'bandpass'; last.Q.value = l.q; tone = last.frequency; source.connect(last);
      }
      const up = pitch * (l.note ? 1 : bright);
      tone.setValueAtTime((l.note || l.puff) * up, from);
      if (l.to) tone.exponentialRampToValueAtTime(l.to * up, from + l.slide);
      gain.gain.setValueAtTime(0, from); gain.gain.linearRampToValueAtTime(l.peak * loud, top); gain.gain.setTargetAtTime(0, top, l.fade / 6.9);
      last.connect(gain); gain.connect(out);
      if (l.note) source.start(from); else source.start(from, Math.random() * .9);
      source.stop(top + l.fade + .06);
    }
  }
  // Harder hits are louder and a little brighter. The speeds are metres a second; `most` is about as hard as it gets.
  const hard = (speed, most) => Math.min(1, speed / most);
  const recent = {};
  function hit(name, layers, speed, most, vary) {
    const now = performance.now(), h = hard(speed, most);
    if (now - (recent[name] || -99) < 28) return; // a rattle, not a buzz
    recent[name] = now;
    strike(layers, { loud: .10 + .90 * h ** 1.4, pitch: about(vary), bright: .75 + .35 * h });
  }

  // ---- The button. If you turn the sound off, it is still off the next time you come.
  const button = document.getElementById('sound'), KEEP = 'toss-sound';
  try { on = localStorage.getItem(KEEP) !== 'off'; } catch { /* it just isn't remembered */ }
  const show = () => button.setAttribute('aria-pressed', on);
  show();
  function wake() {
    if (!on || document.hidden) return;
    if (!ctx) make();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  button.addEventListener('click', () => {
    on = !on; show();
    try { localStorage.setItem(KEEP, on ? 'on' : 'off'); } catch { /* the same */ }
    if (on) wake(); else if (ctx) ctx.suspend().catch(() => {}); // off is off at once, also for a sound that is still ringing
  });
  // A mouse counts as a touch when it is pressed, a finger when it is lifted.
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) document.addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && ctx) ctx.suspend().catch(() => {}); else if (ctx) wake(); });

  return {
    floor: (speed) => hit('floor', FLOOR, speed, 6, .025),
    rim: (speed) => hit('rim', RIM, speed, 4, .045),
    board: (speed) => hit('board', BOARD, speed, 4, .03),
    // clean: it went in without touching anything
    swish: (clean) => strike(SWISH, { loud: clean ? 1 : .62, pitch: about(.05) }),
    snap: (clean) => strike(SNAP, { loud: clean ? 1 : .55, pitch: about(.06) }),
  };
})();
