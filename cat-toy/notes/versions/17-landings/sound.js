// Kengo's sounds: his purr, and the keys, the ball and the splat of the opening. They are all made here from scratch, so there is no recording to load.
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
  // ---- The opening: the keys, the ball, and the splat ----
  // Each sound is a few short layers on top of each other: notes, most of which slide from one pitch to another, and puffs of noise. "after" is how much later a layer comes in.
  // keys, drop and wood are after ruido (https://ruido.ana.sh, copyright 2026 ruido contributors, MIT License), and soft is after @web-kits/audio (https://audio.raphaelsalaja.com, copyright 2026 Raphael Salaja, MIT License).
  // The keys, the note of the ball and the drips are close to theirs. The splats are Kengo's own.
  const SETS = {
    keys: {          // a keyboard: the typing on ruido's own page (its "glass" set), number for number, and as loud. Its Enter has one more layer, underneath
      vary: [.07, .2], loud: 2.7, space: [2 ** (-1.5 / 12), 1], enter: [2 ** (-1 / 12), 1.12], key: [{ puff: 'white', at: 3900, q: 1.4, attack: .0015, fade: .005, peak: .09 }, { puff: 'white', at: 1550, q: 3.5, attack: .0008, fade: .014, peak: .42 }, { puff: 'white', at: 310, q: 2.5, attack: .0015, fade: .026, peak: .6 }, { puff: 'white', at: 140, q: 2, attack: .002, fade: .04, peak: .7, only: 'enter' }] },
    drop: {          // little drops of water
      key: [{ note: 1100, to: 1800, slide: .012, attack: .001, fade: .025, peak: .15 }, { puff: 'pink', at: 2600, q: 1.2, attack: .001, fade: .006, peak: .24 }],
      ball: [{ note: 310, to: 620, slide: .04, attack: .002, fade: .385, peak: .072 }, { note: 620, to: 1240, slide: .035, attack: .002, fade: .28, peak: .0495 }],
      splat: [{ note: 230, to: 82, slide: .07, attack: .002, fade: .7, peak: .17 }, { puff: 'pink', at: 1100, to: 420, slide: .09, q: .6, attack: .002, fade: .35, peak: .357 }, { note: 300, to: 820, slide: .05, attack: .004, fade: .385, peak: .111, after: .05 }],
      drip: [{ note: 900, to: 1500, slide: .02, attack: .001, fade: .175, peak: .0425 }] },
    wood: {          // knuckles on a table
      key: [{ puff: 'white', at: 2400, q: 1.2, attack: .001, fade: .006, peak: .135 }, { puff: 'pink', at: 700, q: 3, attack: .0012, fade: .022, peak: .675 }, { note: 304, to: 190, slide: .018, attack: .001, fade: .025, peak: .15 }],
      ball: [{ note: 392, attack: .0025, fade: .42, peak: .081 }, { note: 1007, attack: .0025, fade: .21, peak: .0225 }, { note: 384, to: 240, slide: .018, attack: .001, fade: .105, peak: .054 }],
      splat: [{ note: 196, to: 131, slide: .02, attack: .002, fade: .77, peak: .162 }, { note: 337, attack: .0025, fade: .49, peak: .085 }, { note: 550, attack: .0025, fade: .315, peak: .0595 }, { puff: 'pink', at: 800, q: .6, attack: .001, fade: .175, peak: .425 }],
      drip: [{ note: 1070, to: 670, slide: .018, attack: .001, fade: .105, peak: .0438 }] },
    soft: {          // fingertips
      key: [{ note: 900, shape: 'triangle', attack: .005, fade: .06, peak: .105 }],
      ball: [{ note: 300, to: 560, slide: .09, shape: 'triangle', attack: .005, fade: .49, peak: .0765 }],
      splat: [{ note: 350, to: 110, slide: .1, shape: 'triangle', attack: .005, fade: .84, peak: .17 }, { note: 700, to: 260, slide: .09, shape: 'triangle', attack: .005, fade: .525, peak: .068 }, { puff: 'pink', at: 600, q: .6, attack: .006, fade: .315, peak: .187 }],
      drip: [{ note: 900, to: 660, slide: .04, shape: 'triangle', attack: .004, fade: .175, peak: .03 }] },
  };
  // How the ball lands: one of these. Each is a sound from one of the two libraries, made lower, because the ball is heavier than a button. (web-kits' decay is 2.3 times as long as ruido's fade, for the same number.)
  const LANDINGS = {
    bounce: { loud: .76, layers: [{ note: 350, to: 180, slide: .16, attack: .001, fade: .276, peak: .22 }] },          // web-kits core "bounce", as it is
    drum: { loud: .26, pitch: 1.5, layers: [{ note: 200, to: 80, slide: .28, attack: .001, fade: .46, peak: .6 }] },          // web-kits drums "tom", a little higher so a phone can play it
    drop: { loud: 1.6, pitch: .62, layers: [{ note: 620, to: 1240, slide: .035, attack: .002, fade: .075, peak: .12 }, { note: 496, to: 310, slide: .018, attack: .001, fade: .03, peak: .14 }, { note: 310, to: 620, slide: .04, attack: .002, fade: .09, peak: .09 }] },          // ruido drop "tap": the ball pops up with the same one, higher
    wood: { loud: 1.35, pitch: .8, layers: [{ note: 523.25, attack: .0025, fade: .09, peak: .12 }, { note: 1344.8, attack: .0025, fade: .044, peak: .022 }, { note: 2197.7, attack: .0025, fade: .031, peak: .006 }, { note: 261.63, attack: .0025, fade: .14, peak: .1 }, { note: 672.4, attack: .0025, fade: .069, peak: .018 }, { note: 384, to: 240, slide: .018, attack: .001, fade: .03, peak: .16 }, { puff: 'white', low: true, at: 1600, q: .5, attack: .0008, fade: .004, peak: .07 }] },          // ruido wood "tap"
    key: { loud: 6, pitch: .75, layers: SETS.keys.key },          // ruido glass "type" with Enter's layer: one more key, the heaviest
    note: { loud: 1.5, pitch: .6, layers: [{ note: 698.46, attack: .006, fade: .16, peak: .1 }, { note: 2786.9, attack: .006, fade: .057, peak: .022 }, { note: 349.23, attack: .008, fade: .12, peak: .05 }, { note: 280, to: 175, slide: .018, attack: .004, fade: .05, peak: .12 }, { puff: 'white', low: true, at: 700, q: .5, attack: .0008, fade: .004, peak: .03 }] },          // ruido felt "tap": a soft mallet on a marimba
    none: { layers: [] },
  };
  let landing = LANDINGS.bounce;
  for (const part of ['ball', 'splat', 'drip']) SETS.keys[part] = SETS.drop[part];          // the ball is still ink
  let kit = SETS.keys, noises = null, struck = -1, room = null, out = null;
  const about = (share) => 1 + (Math.random() * 2 - 1) * share;
  function noise(kind) {          // a second of it, made once
    noises ||= {}; if (noises[kind]) return noises[kind]; const n = ctx.sampleRate, buffer = ctx.createBuffer(1, n, n), out = buffer.getChannelData(0), b = [0, 0, 0];
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'white') { out[i] = w; continue; } b[0] = .99765 * b[0] + w * .099; b[1] = .963 * b[1] + w * .2965; b[2] = .57 * b[2] + w * 1.0527; out[i] = (b[0] + b[1] + b[2] + w * .1848) * .2; }
    return noises[kind] = buffer;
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
  function strike(layers, { pitch = 1, hard = 1, loud = 1, later = 0 } = {}) {          // nothing is kept for later: a sound the browser won't play yet is left out, or they'd all come at once
    if (!on || !ctx || ctx.state !== 'running') return;
    out ||= way(); room ||= echo(); for (const l of layers) {
      const from = ctx.currentTime + later + (l.after || 0), top = from + l.attack, end = top + l.fade + .05, g = ctx.createGain(), src = l.note ? ctx.createOscillator() : ctx.createBufferSource(); let last = src, bend = src.frequency;
      if (l.note) src.type = l.shape || 'sine'; else { src.buffer = noise(l.puff); src.loop = true; last = ctx.createBiquadFilter(); last.type = l.low ? 'lowpass' : 'bandpass'; last.Q.value = l.q; bend = last.frequency; src.connect(last); }
      const lift = pitch * (l.note ? 1 : hard); bend.setValueAtTime((l.note || l.at) * lift, from); if (l.to) bend.exponentialRampToValueAtTime(l.to * lift, from + l.slide);          // hit harder, noise is brighter too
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
      const now = performance.now(); if (now - struck < 35) return; struck = now;
      const [high, hard] = kit.vary || [.08, .18], [pitch, loud] = which ? kit[which] || [.72, 1.15] : [1, 1]; strike(kit.key.filter((l) => !l.only || l.only === which), { pitch: about(high) * pitch, hard: about(hard), loud: loud * (kit.loud || 1) });
    },
    ball() { strike(kit.ball); },
    land() { const { layers, pitch = 1, loud = 1 } = landing; strike(layers, { pitch, loud }); },
    sets: SETS, use(name) { kit = SETS[name]; }, landings: LANDINGS, lands(name) { landing = LANDINGS[name]; },
    purr(want) { if (!on) want = 0; if (!hum || Math.abs(want - level) < .004 && (want || !level)) return; level = want; hum.gain.setTargetAtTime(want * want * PURR.loud, ctx.currentTime, .05); },
    rest(hidden) { if (!ctx) return; if (hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
  };
  return sound;
})();
