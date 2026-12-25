// Kengo's sounds: his purr, his paw on a letter, and the keys and the ball of the opening. They are all made here from scratch, so there is no recording to load.
// Browsers only let a page make a sound once you have touched or clicked it, so until then it is silent.
window.SOUND = (() => {
  const RATE = 22050;                      // how finely the purr is made
  let ctx = null, hum = null, purr = null, level = 0;
  // The purr: puffs of air, about 25 a second, in one breath after another. A breath takes a little over half a second each way, and the one going in is
  // slightly longer, softer and thinner. Those numbers are from real cats (Schötz & Eklund, "A comparative acoustic analysis of purring in four cats", 2011).
  // No two breaths are alike, and it is ten seconds before it comes round again.
  // knock: the push of each puff. air: the breath in it. hiss: the breath between puffs. wide: how much of the time a puff lasts. rooms: what his chest and nose do to it: [pitch, width, how much]
  const PURR = { loud: .52, knock: 1.5, air: .75, hiss: .05, wide: .24, rooms: [[118, 70, .7], [250, 130, 1], [500, 280, 1.05], [1050, 650, .55]] };
  function* breath(rate) {          // it stops for a rest every now and then, so making it never holds up the page
    const phases = []; let all = 0; for (let k = 0; k < 16; k++) { const goesIn = k % 2, long = (goesIn ? .67 : .6) * (.88 + Math.random() * .24); phases.push({ goesIn, from: all, long, beat: (goesIn ? 24.3 : 25.2) * (.97 + Math.random() * .06), loud: (goesIn ? .74 : 1) * (.9 + Math.random() * .2) }); all += long + .05; }
    const n = Math.round(all * rate), out = new Float32Array(n), white = () => Math.random() * 2 - 1, rooms = PURR.rooms.map(() => [0, 0]); let at = 0, u = 0, size = 1, wander = 0, bend = 1, before = 0, low = 0, slow = 0;
    for (let i = 0; i < n; i++) {
      if (i % 4096 === 4095) yield; const s = i / rate; while (at < phases.length - 1 && s >= phases[at + 1].from) at++; const p = phases[at], v = Math.min(1, (s - p.from) / p.long), swell = Math.min(1, v / .22, (1 - v) / .3), loud = p.loud * swell * swell * (3 - 2 * swell);
      u += p.beat * (1 + .05 * Math.sin(Math.PI * v)) * bend / rate; if (u >= 1) { u -= 1; wander += (Math.random() - .5) * .3 - wander * .3; size = 1 + wander + (Math.random() - .5) * .36; bend = 1 + (Math.random() - .5) * .13; }
      const w = PURR.wide, open = u < w ? (u < w * .68 ? .5 - .5 * Math.cos(Math.PI * u / (w * .68)) : Math.cos(Math.PI / 2 * (u - w * .68) / (w * .32))) : 0, second = u > .5 && u < .5 + w * .6 ? .28 * Math.sin(Math.PI * (u - .5) / (w * .6)) ** 2 : 0, puff = (open + second) * size;          // opens gently and shuts quicker, with a small echo of itself halfway
      const x = (puff - before) * rate / 700 * PURR.knock + white() * (puff * PURR.air + PURR.hiss) * .5; before = puff; let y = 0;
      PURR.rooms.forEach(([f, width, g], k) => { const f1 = f * (p.goesIn ? 1.14 : 1), r = Math.exp(-Math.PI * width / rate), z = rooms[k], c2 = Math.cos(4 * Math.PI * f1 / rate), now = x * (1 - r) * Math.sqrt(1 - 2 * r * c2 + r * r) + 2 * r * Math.cos(2 * Math.PI * f1 / rate) * z[0] - r * r * z[1]; z[1] = z[0]; z[0] = now; y += g * (k % 2 ? -1 : 1) * now; });
      low += (y - low) * .55; slow += (low - slow) * (2 * Math.PI * 70 / rate); out[i] = (low - slow) * loud;
    }
    let most = 0; for (const v of out) most = Math.max(most, Math.abs(v)); for (let i = 0; i < n; i++) out[i] *= .9 / most; return out;
  }
  setTimeout(() => { const work = breath(RATE); (function next() { const { done, value } = work.next(); if (!done) return setTimeout(next, 24); purr = value; play(); })(); }, 1500);
  function play() {          // it runs all the time, and is only turned up while he is being petted
    if (!ctx || !purr) return; const buffer = ctx.createBuffer(1, purr.length, RATE), src = ctx.createBufferSource(); buffer.getChannelData(0).set(purr);
    src.buffer = buffer; src.loop = true; src.connect(hum); src.start(0, Math.random() * buffer.duration);
  }
  function make() { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); hum = ctx.createGain(); hum.gain.value = 0; hum.connect(ctx.destination); play(); }
  // ---- The opening: the keys, and the ball ----
  // Each sound is a few short layers on top of each other: notes, most of which slide from one pitch to another, and puffs of noise around one.
  // They are from ruido (https://ruido.ana.sh, copyright 2026 ruido contributors, MIT License), and so is the way they are played: "out" and "room", below.
  const KEYS = {          // the typing on ruido's own page (its "glass" pack), number for number, and as loud. Enter has one more layer, underneath, and the space is just lower. No two are quite alike: "vary" is how much, in pitch and in strength
    loud: 2.7, vary: [.07, .2], pitch: { '': 1, space: 2 ** (-1.5 / 12), enter: 2 ** (-1 / 12) }, enter: 1.12,
    layers: [{ puff: 3900, q: 1.4, attack: .0015, fade: .005, peak: .09 }, { puff: 1550, q: 3.5, attack: .0008, fade: .014, peak: .42 }, { puff: 310, q: 2.5, attack: .0015, fade: .026, peak: .6 }, { puff: 140, q: 2, attack: .002, fade: .04, peak: .7, only: 'enter' }] };
  const DROP = {          // one drop of water ("tap", from its "drop" pack). The cursor springs up into the ball with it, and the ball lands with it, lower
    up: { loud: 1.1, pitch: 1.12 }, down: { loud: 1.6, pitch: .62 },
    layers: [{ note: 620, to: 1240, slide: .035, attack: .002, fade: .075, peak: .12 }, { note: 496, to: 310, slide: .018, attack: .001, fade: .03, peak: .14 }, { note: 310, to: 620, slide: .04, attack: .002, fade: .09, peak: .09 }] };
  const PAW = {          // his paw on a letter: the same typing, through cloth (from its "felt" pack)
    loud: 1.11, vary: [.06, .2], layers: [{ puff: 800, q: 1.2, attack: .002, fade: .022, peak: 1 }, { note: 368, to: 230, slide: .018, attack: .002, fade: .022, peak: .07 }, { note: 698.46, attack: .003, fade: .03, peak: .03 }] };
  const VARY = [.04, .08], THUMPS = {
    soft: { loud: 1, layers: [{ note: 230, to: 96, slide: .06, attack: .002, fade: .2, peak: .4 }, { puff: 330, q: .7, attack: .0015, fade: .07, peak: 2.4 }, { puff: 750, q: .8, attack: .001, fade: .03, peak: .9 }] },
    paws: { loud: .62, layers: [{ note: 300, to: 170, slide: .02, attack: .002, fade: .055, peak: .2 }, { puff: 520, q: .9, attack: .0015, fade: .035, peak: .9 }, { note: 235, to: 118, slide: .03, attack: .002, fade: .1, peak: .36, after: .062 }, { puff: 380, q: .8, attack: .0015, fade: .055, peak: 1.2, after: .062 }] },
    floor: { loud: 1.1, layers: [{ note: 250, to: 130, slide: .03, attack: .0015, fade: .14, peak: .34 }, { note: 262, attack: .002, fade: .24, peak: .2 }, { note: 451, attack: .002, fade: .15, peak: .2 }, { note: 735, attack: .002, fade: .08, peak: .1 }, { puff: 520, q: .7, attack: .001, fade: .04, peak: 1.5 }] },
  };
  let noise = null, struck = -1, room = null, out = null;
  const about = (share) => 1 + (Math.random() * 2 - 1) * share;
  function hiss() {          // a second of noise, made once
    if (noise) return noise; const n = ctx.sampleRate; noise = ctx.createBuffer(1, n, n); const data = noise.getChannelData(0); for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1; return noise;
  }
  function way() {          // everything goes out through this, as in ruido: it holds back whatever comes after the first moment of a sound, so a key is a click and not a thump
    const hold = ctx.createDynamicsCompressor(), level = ctx.createGain(); Object.entries({ threshold: -12, knee: 8, ratio: 4, attack: .002, release: .12 }).forEach(([k, v]) => { hold[k].value = v; }); level.gain.value = .8; hold.connect(level); level.connect(ctx.destination); return hold;
  }
  function echo() {          // a small room around them, as in ruido: a third of a second of noise that dies away and gets duller
    const rate = ctx.sampleRate, n = Math.ceil(.328 * rate), wait = Math.floor(.008 * rate), sound = ctx.createBuffer(2, n, rate), send = ctx.createGain(), dull = ctx.createBiquadFilter(), space = ctx.createConvolver();
    for (const side of [0, 1]) {
      const data = sound.getChannelData(side); let low = 0, all = 0;
      for (let i = wait; i < n; i++) { const t = (i - wait) / rate; low += Math.exp(-8.2 * t / .32) * (Math.random() * 2 - 1 - low); data[i] = low * Math.exp(-6.9 * t / .32); }
      for (let k = 0; k < 10; k++) data[wait + Math.floor(Math.random() * .045 * rate)] += (Math.random() * 2 - 1) * .6 * (1 - k / 10); for (const v of data) all += v * v; for (let i = 0; i < n; i++) data[i] /= Math.sqrt(all);
    }
    send.gain.value = .08; dull.type = 'lowpass'; dull.frequency.value = 3800; dull.Q.value = .5; space.normalize = false; space.buffer = sound; send.connect(dull); dull.connect(space); space.connect(out); return send;
  }
  function strike(layers, { pitch = 1, hard = 1, loud = 1 } = {}) {          // nothing is kept for later: a sound the browser won't play yet is left out, or they'd all come at once
    if (!on || !ctx || ctx.state !== 'running') return; out ||= way(); room ||= echo();
    for (const l of layers) {
      const from = ctx.currentTime + (l.after || 0), top = from + l.attack, end = top + l.fade + .05, g = ctx.createGain(), src = l.note ? ctx.createOscillator() : ctx.createBufferSource(); let last = src, bend = src.frequency;
      if (!l.note) { src.buffer = hiss(); src.loop = true; last = ctx.createBiquadFilter(); last.type = 'bandpass'; last.Q.value = l.q; bend = last.frequency; src.connect(last); }
      const lift = pitch * (l.note ? 1 : hard); bend.setValueAtTime((l.note || l.puff) * lift, from); if (l.to) bend.exponentialRampToValueAtTime(l.to * lift, from + l.slide);          // hit harder, noise is brighter too
      g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(l.peak * hard * loud, top); g.gain.setTargetAtTime(0, top, l.fade / 6.9); last.connect(g); g.connect(out); g.connect(room);
      if (l.note) src.start(from); else src.start(from, Math.random() * .8); src.stop(end);
    }
  }
  // ---- The button ----
  // If you turn the sound off, it is still off the next time you come.
  const button = document.getElementById('sound'), KEEP = 'kengo-sound'; let on = true; try { on = localStorage.getItem(KEEP) !== 'off'; } catch {}
  const set = (now) => { on = now; button?.setAttribute('aria-pressed', on); }; set(on);
  button?.addEventListener('click', () => { set(!on); if (on) sound.wake(); try { localStorage.setItem(KEEP, on ? 'on' : 'off'); } catch {} });

  const sound = {
    wake() { if (!on) return; if (!ctx) make(); if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); },
    key(which = '') {          // which: '', 'space' or 'enter'
      const now = performance.now(), [high, hard] = KEYS.vary; if (now - struck < 35) return; struck = now;
      strike(KEYS.layers.filter((l) => !l.only || l.only === which), { pitch: about(high) * KEYS.pitch[which], hard: about(hard), loud: KEYS.loud * (which === 'enter' ? KEYS.enter : 1) });
    },
    ball() { strike(DROP.layers, DROP.up); },
    tap(hard = 1) { const [high, much] = PAW.vary; strike(PAW.layers, { pitch: about(high), hard: hard * about(much), loud: PAW.loud }); },
    land() { strike(DROP.layers, DROP.down); },
    thumps: THUMPS, thump(much, kind = sound.way) { const [high, hard] = VARY; strike(THUMPS[kind].layers, { pitch: about(high) * (1.12 - .16 * much), hard: about(hard), loud: THUMPS[kind].loud * (.42 + .58 * much) }); }, way: 'soft',
    purr(want) { if (!on) want = 0; if (!hum || Math.abs(want - level) < .004 && (want || !level)) return; level = want; hum.gain.setTargetAtTime(want * want * PURR.loud, ctx.currentTime, .05); },
    rest(hidden) { if (!ctx) return; if (hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
  };
  return sound;
})();
