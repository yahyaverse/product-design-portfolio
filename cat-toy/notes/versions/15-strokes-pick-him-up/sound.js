// Kengo's purr. It is made here from scratch, so there is no recording to load.
// Browsers only let a page make a sound once you have touched or clicked it, so until then he purrs silently.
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
  // ---- The button ----
  // If you turn the sound off, it is still off the next time you come.
  const button = document.getElementById('sound'), KEEP = 'kengo-sound'; let on = true; try { on = localStorage.getItem(KEEP) !== 'off'; } catch {}
  const set = (now) => { on = now; button?.setAttribute('aria-pressed', on); }; set(on);
  button?.addEventListener('click', () => { set(!on); if (on) sound.wake(); try { localStorage.setItem(KEEP, on ? 'on' : 'off'); } catch {} });

  const sound = {
    wake() { if (!on) return; if (!ctx) make(); if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); },
    purr(want) { if (!on) want = 0; if (!hum || Math.abs(want - level) < .004 && (want || !level)) return; level = want; hum.gain.setTargetAtTime(want * want * PURR.loud, ctx.currentTime, .05); },
    rest(hidden) { if (!ctx) return; if (hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
  };
  return sound;
})();
