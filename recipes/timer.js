// A baking timer inside the Bake step. Slide the ticks to set it, press Start, and it rings when it is time to check.
// The idea comes from Raul Dronca's timer (rauldronca.com/craft/timer-widget). The ticks move like the ruler's: they rise
// into a wave, and its peak shows the time. The spring and the shape of the wave are from recipe.js, the rolling digits from digits.js.
// The HTML only has <div class="timer" data-from="13" data-to="17" data-what="cookies">, with the shortest and longest time in minutes.

(() => {
  // ---- Settings ----
  const longest = 26, reach = 3.5, rest = 0.8;     // The wave: how long a tick gets, how many ticks it touches on each side, and how high it is when nothing moves.
  const fullSpeed = 45;                            // Ticks a second for the highest wave.
  const rings = 6;                                 // How many times the bell plays, 2.2 seconds apart.

  const box = document.querySelector('.timer');
  const least = Number(box.dataset.from), most = Number(box.dataset.to), what = box.dataset.what;
  // Usually it is set in half minutes. A long bake has more minutes to fit, so it gets whole minutes and fewer ticks for each.
  const [by, ticksPerMinute] = most - least > 10 ? [1, 3] : most - least > 5 ? [0.5, 6] : [0.5, 10];
  const memory = `baking-${what}`;                 // Each recipe remembers its own timer.

  // ---- Build it. Without JavaScript there is no timer, and the step still says how long to bake. ----
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Baking timer');
  box.innerHTML = `
    <div class="timer-top">
      <div class="time" role="timer"></div>
      <div class="timer-buttons"><button type="button" hidden>+1 min</button><button type="button"></button></div>
    </div>
    <input type="range" min="${least}" max="${most}" step="${by}" value="${least}" aria-label="Baking time">
    <div class="strip" aria-hidden="true"></div>
    <p role="status"></p>`;
  const [more, main] = box.querySelectorAll('button');
  const input = box.querySelector('input'), strip = box.querySelector('.strip'), note = box.querySelector('p');
  const roll = rollingNumber(box.querySelector('.time'));
  const title = document.title;

  let state = 'set';        // Then 'running', then 'done'.
  let minutes = least;      // What it is set to.
  let end = 0, total = 0;   // When it will ring, and how long that takes, in milliseconds.

  // ---- The time ----
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  let shown = -1;
  const showTime = (seconds) => {
    if (seconds === shown) return;
    const m = Math.floor(seconds / 60), s = seconds % 60;
    roll(`${m}:${String(s).padStart(2, '0')}`, seconds > shown ? 1 : -1, `${count(m, 'minute')}${s ? ` ${count(s, 'second')}` : ''}`);
    shown = seconds;
  };

  // ---- The ticks. The peak shows what you set, and then how far along the baking is ----
  const last = (most - least) * ticksPerMinute;
  const ticks = Array.from({ length: last + 1 }, (_, i) => {
    const el = document.createElement('i'), long = i % ticksPerMinute === 0;
    if (long) el.className = 'long';
    el.style.left = `${(i / last) * 100}%`;
    return { el, length: long ? 13 : 8, shade: long ? 0.55 : 0.28, at: 0, speed: 0, wanted: 0 }; // The lengths match recipe.css.
  });
  strip.append(...ticks.map((tick) => tick.el));

  let target = 0, dragging = false;            // Where the peak is going, from 0 at the left to 1 at the right...
  const now = { at: 0, speed: 0 };             // ...and where it is.
  let moving = false, before = 0;
  const frame = (time) => {
    const passed = Math.min(Math.max(time - before, 1), 50);
    before = time;
    if (calm.matches) settle(now, target); else spring(now, target, { time: dragging ? 50 : 150 }, passed);
    if (Math.abs(target - now.at) < 0.0005 && Math.abs(now.speed) < 0.000005) settle(now, target);
    const speed = Math.sqrt(Math.min(1, (Math.abs(now.speed) * last * 1000) / fullSpeed));
    const wave = calm.matches ? rest : rest + (1 - rest) * speed;
    moving = now.at !== target;
    ticks.forEach((tick, i) => {
      const wanted = wave * Math.exp(-(Math.abs((i - now.at * last) / reach) ** point));
      if (calm.matches) settle(tick, wanted); else if (ride(tick, wanted, passed)) moving = true;
      const shade = state !== 'set' && i / last <= now.at ? 0.7 : tick.shade; // The time that has passed is darker.
      tick.el.style.transform = `scaleY(${Math.max(1 + (longest / tick.length - 1) * Math.min(tick.at, 1), 0.4)})`;
      tick.el.style.opacity = shade + (1 - shade) * Math.min(Math.max(tick.at, 0), 1) ** gather;
    });
    if (moving) requestAnimationFrame(frame);
  };
  const moveTo = (to) => {
    target = Math.min(Math.max(to, 0), 1);
    if (moving) return;
    moving = true;
    before = performance.now();
    requestAnimationFrame(frame);
  };

  // ---- Set it: slide, tap, or use the arrow keys ----
  const choose = (wanted, at) => {
    const before = minutes;
    minutes = Math.min(Math.max(Math.round(wanted / by) * by, least), most);
    input.value = minutes;
    input.setAttribute('aria-valuetext', `${minutes} minutes`);
    if (minutes !== before) window.sounds?.play('notch', (minutes - least) / by); // Clicks like a kitchen timer.
    showTime(minutes * 60);
    moveTo(at ?? (minutes - least) / (most - least));
  };
  input.addEventListener('input', () => choose(Number(input.value)));

  let from = null; // Where a finger went down. It only starts sliding once it goes sideways, so scrolling past changes nothing.
  const slide = (event, letGo) => {
    const { left, width } = strip.getBoundingClientRect(), at = (event.clientX - left) / width;
    choose(least + at * (most - least), letGo ? undefined : at);
  };
  strip.addEventListener('pointerdown', (event) => {
    if (state !== 'set' || event.button) return;
    from = event.clientX;
    strip.setPointerCapture(event.pointerId);
    if (event.pointerType === 'mouse') { dragging = true; slide(event); }
  });
  strip.addEventListener('pointermove', (event) => {
    if (from === null) return;
    if (Math.abs(event.clientX - from) > 4) dragging = true;
    if (dragging) slide(event);
  });
  strip.addEventListener('pointerup', (event) => {
    if (from === null) return;
    from = null;
    dragging = false;
    slide(event, true);
  });
  strip.addEventListener('pointercancel', () => { from = null; if (dragging) { dragging = false; choose(minutes); } });

  // ---- The bell: three soft notes. It is planned ahead, so it rings on time even when this tab is in the background ----
  let audio, bell, ringsAt;
  const ring = (seconds) => {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    audio.resume();
    bell = audio.createGain();
    bell.gain.value = 0.3;
    bell.connect(audio.destination);
    ringsAt = audio.currentTime + seconds;
    for (let i = 0; i < rings; i++) {
      [880, 1109, 1319].forEach((pitch, k) => {
        const at = ringsAt + i * 2.2 + k * 0.18, note = audio.createOscillator(), loud = audio.createGain();
        note.frequency.value = pitch;
        loud.gain.setValueAtTime(0.0001, at);
        loud.gain.exponentialRampToValueAtTime(1, at + 0.01);
        loud.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
        note.connect(loud).connect(bell);
        note.start(at);
        note.stop(at + 1.5);
      });
    }
  };
  const hush = () => { bell?.disconnect(); bell = null; };

  // ---- Keep the screen on while it runs, because a locked phone stops the timer from ringing ----
  let awake;
  const mayLock = () => { awake?.release(); awake = null; };
  const stayAwake = async () => {
    try { awake = await navigator.wakeLock?.request('screen'); } catch { /* Not allowed, for example when the battery is low. */ }
    if (state !== 'running') mayLock(); // Stopped before the answer came.
  };

  // ---- Run ----
  const remember = () => { try { if (state === 'running') localStorage.setItem(memory, JSON.stringify({ minutes, end, total })); else localStorage.removeItem(memory); } catch { /* Private windows may not allow it. */ } };
  const show = (to, text) => {
    state = to;
    box.dataset.state = state;
    main.textContent = { set: 'Start', running: 'Stop', done: 'Reset' }[state];
    more.hidden = state !== 'done';
    input.disabled = state !== 'set';
    note.textContent = text;
    remember();
  };
  let next;
  const tick = () => {
    clearTimeout(next);
    if (state !== 'running') return;
    const left = end - Date.now(), seconds = Math.max(0, Math.ceil(left / 1000));
    showTime(seconds);
    moveTo(1 - left / total);
    if (!seconds) { finish(); return; }
    document.title = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} · ${title}`;
    next = setTimeout(tick, (left % 1000) + 5); // Just after the next whole second.
  };
  const run = () => {
    const clock = new Date(end).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    show('running', `Ready at ${clock}`);
    stayAwake();
    tick();
  };
  const begin = (time) => {
    total = time;
    end = Date.now() + time;
    hush();
    ring(time / 1000);
    run();
  };
  const finish = () => {
    show('done', `Time to check the ${what}.`);
    document.title = `Check the ${what} · ${title}`;
    // If the computer slept, the bell is late. Then it rings now.
    if (bell && ringsAt - audio.currentTime > 1) { hush(); ring(0); }
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([300, 150, 300]); // Only allowed after a tap.
    mayLock();
  };
  const reset = () => {
    clearTimeout(next);
    hush();
    mayLock();
    document.title = title;
    show('set', 'Slide to change the time');
    choose(minutes);
  };
  main.addEventListener('click', () => {
    window.sounds?.play(state === 'set' ? 'start' : 'stop');
    if (state === 'set') begin(minutes * 60000); else reset();
  });
  more.addEventListener('click', () => { window.sounds?.play('start'); begin(60000); main.focus(); }); // This button goes away, so the keyboard moves to the one that stays.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state === 'running') { stayAwake(); tick(); } });

  // ---- Start, or carry on after a refresh in the middle of baking ----
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(memory)); } catch { /* Nothing saved. */ }
  reset();
  if (saved && saved.end > Date.now() - 10 * 60000) { // Up to ten minutes late, it still says that it is time.
    ({ minutes, end, total } = saved);
    run();
    // A page may only make a sound after a tap, so the bell waits for the next one.
    addEventListener('pointerup', () => { if (state === 'running' && !bell) ring((end - Date.now()) / 1000); }, { once: true });
  }
})();
