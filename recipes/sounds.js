// Small wooden sounds: changing how many to make, ticking off an ingredient, turning the baking timer, and taking a bite.
// The way they are built, from short tones and bursts of noise, comes from ruido by Ana Howard (ruido.ana.sh, MIT License), and
// so do many of the numbers in its "wood" theme. They are made here in the browser, so there are no recordings to load.
// To play one from another file: window.sounds?.play('count', 4). The button at the top of the page turns them off.

window.sounds = (() => {
  if (!window.AudioContext) return;
  const volume = 0.8;
  const scale = [0, 2, 4, 7, 9]; // Five notes that sound good in any order, so quick taps never clash.
  const up = (hz, steps) => hz * 2 ** (steps / 12);
  const note = (i) => up(330, scale[i % 5] + 12 * Math.floor(i / 5));

  // ---- What a sound is made of. Times are in seconds, and "after" is how long to wait before it starts ----
  // A piece of wood being hit: its note, a quieter one above it, and the tap of the spoon.
  const wood = (hz, { long = 0.09, loud = 0.12, after = 0 } = {}) => [
    { hz, long, loud, after },
    { hz: hz * 2.57, long: long / 2, loud: loud * 0.18, after },
    { noise: 'lowpass', hz: 1600, long: 0.004, loud: loud * 0.6, after },
  ];
  // A knuckle on a table: it starts high and drops at once.
  const knock = (hz, { long = 0.03, loud = 0.16, after = 0 } = {}) => [{ hz: hz * 1.6, to: hz, long, loud, after }];
  // Two small things touching.
  const click = (hz, { long = 0.006, loud = 0.12, after = 0 } = {}) => [{ noise: 'bandpass', hz, long, loud, after }];

  // Something breaking between your teeth.
  const snaps = (many, { hz, loud, low = 170 }) => {
    const some = ([from, to]) => from + Math.random() * (to - from);
    return [knock(low, { long: 0.05, loud: 0.14 }), ...Array.from({ length: many }, (_, i) => click(some(hz), { long: some([0.008, 0.028]), loud: some(loud), after: i * 0.017 + Math.random() * 0.014 }))];
  };

  const list = {
    count: (i) => [wood(note(i)), knock(240)],                                                    // One step up the scale for every step of the counter.
    end: () => [knock(150, { long: 0.05, loud: 0.2 })],                                           // No more, or no fewer. A dull knock.
    tick: () => [knock(280, { long: 0.04, loud: 0.2 }), click(1400, { long: 0.014, loud: 0.16 }), knock(420, { loud: 0.14, after: 0.035 })],
    untick: () => [knock(420, { loud: 0.1 }), click(1400, { long: 0.01, loud: 0.08 }), knock(280, { long: 0.04, loud: 0.1, after: 0.035 })], // The same, backwards and softer.
    notch: (i) => [wood(up(620, i), { long: 0.04, loud: i % 2 ? 0.09 : 0.14 }), click(1900, { loud: 0.16 })], // Whole minutes are louder than the halves.
    'bite cookie': () => snaps(7, { hz: [700, 2600], loud: [0.1, 0.24] }),                         // A crunch is a handful of tiny snaps, close together.
    'bite brownie': () => snaps(5, { hz: [500, 1500], loud: [0.12, 0.24], low: 130 }),           // Softer and lower: only the thin top cracks.
    'bite slice': () => snaps(5, { hz: [500, 1700], loud: [0.1, 0.22], low: 150 }),             // Soft bread with a baked crust.
    start: () => [wood(523, { long: 0.12 }), wood(784, { long: 0.16, after: 0.08 })],
    stop: () => [wood(523, { loud: 0.09 }), wood(392, { long: 0.12, loud: 0.09, after: 0.07 })],
  };

  // ---- Playing them ----
  let audio, hiss, resting;
  const perform = (layers) => {
    const now = audio.currentTime + 0.005, pitch = 1 + (Math.random() - 0.5) * 0.02, force = volume * (0.9 + Math.random() * 0.2); // Never exactly the same twice, like a real spoon.
    for (const { noise, hz, to, long, loud, after } of layers.flat()) {
      const at = now + after, rise = noise ? 0.0008 : 0.002, end = at + rise + long, shape = audio.createGain();
      shape.gain.setValueAtTime(0, at);
      shape.gain.linearRampToValueAtTime(loud * force, at + rise);
      shape.gain.setTargetAtTime(0, at + rise, long / 6.9); // Falls to a thousandth in "long" seconds.
      shape.connect(audio.destination);
      let source;
      if (noise) {
        source = audio.createBufferSource();
        source.buffer = hiss;
        source.loop = true;
        const filter = audio.createBiquadFilter();
        filter.type = noise;
        filter.frequency.value = hz;
        filter.Q.value = noise === 'bandpass' ? 2 : 0.5;
        source.connect(filter).connect(shape);
      } else {
        source = audio.createOscillator();
        source.frequency.setValueAtTime(hz * pitch, at);
        if (to) source.frequency.exponentialRampToValueAtTime(to * pitch, at + 0.018);
        source.connect(shape);
      }
      source.start(at);
      source.stop(end + 0.02);
    }
  };
  // Browsers only allow sound once you have tapped or pressed something. It goes back to sleep after a few seconds of quiet.
  const wake = () => {
    if (!on || navigator.userActivation?.hasBeenActive === false) return false;
    if (!audio) {
      audio = new AudioContext();
      hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    clearTimeout(resting);
    resting = setTimeout(() => audio.suspend(), 5000);
    return true;
  };
  const play = (name, i = 0) => {
    if (!wake()) return;
    if (audio.state === 'running') { perform(list[name](i)); return; }
    const asked = performance.now();
    audio.resume().then(() => { if (performance.now() - asked < 200) perform(list[name](i)); }, () => {}); // Too late is worse than not at all.
  };
  addEventListener('pointerdown', () => { if (audio && wake()) audio.resume(); }, { passive: true }); // Awake by the time the tap is finished.

  // ---- The button. If you turn the sounds off, they are still off the next time you come ----
  let on = true;
  try { on = localStorage.getItem('recipe-sounds') !== 'off'; } catch { /* Private windows may not allow it. */ }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sounds';
  button.setAttribute('aria-label', 'Sounds');
  button.setAttribute('aria-pressed', on);
  // Kengo's sound icon, from kengo.ca.
  button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="speaker" d="M4.4 10h3l4.4-3.3v10.6L7.4 14h-3z" fill="currentColor" stroke-width="2.8"/><path class="wave" d="M16.4 9.7a3.7 3.7 0 0 1 0 4.6"/><path class="wave" d="M18.9 7.2a7.4 7.4 0 0 1 0 9.6"/><path class="slash edge" pathLength="1" d="M4.4 19.6 19.6 4.4"/><path class="slash" pathLength="1" d="M4.4 19.6 19.6 4.4"/></svg>`;
  button.addEventListener('click', () => {
    on = !on;
    button.setAttribute('aria-pressed', on);
    try { localStorage.setItem('recipe-sounds', on ? 'on' : 'off'); } catch { /* Then it is only for this visit. */ }
    play('tick'); // Silent when it was just turned off.
  });
  document.querySelector('.recipe header').append(button);

  // ---- The ingredients. The counter and the timer play their own ----
  document.addEventListener('change', ({ target }) => { if (target.closest('.ingredients')) play(target.checked ? 'tick' : 'untick'); });

  return { play };
})();
