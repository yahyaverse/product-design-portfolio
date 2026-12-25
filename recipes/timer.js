// A baking timer inside the Bake step. Slide the ticks to set it, press Start, and it rings when it is time to check.
// The idea comes from Raul Dronca's timer (rauldronca.com/craft/timer-widget). The ticks move like the ruler's: they rise
// into a wave, and its peak shows the time. The spring and the shape of the wave are from recipe.js, the rolling digits from digits.js.
// The HTML only has <div class="timer" data-from="12" data-to="15" data-what="cookies" data-zoom="1.38">, with the shortest and
// longest time in minutes. The zoom is for the picture on your phone: how much bigger the food has to be to fill it.

(() => {
  // ---- Settings ----
  const longest = 26, reach = 3.5, rest = 0.8;     // The wave: how long a tick gets, how many ticks it touches on each side, and how high it is when nothing moves.
  const fullSpeed = 45;                            // Ticks a second for the highest wave.
  const rounds = 27;                               // How many times the bell plays, 2.2 seconds apart. That is a minute, unless you stop it.

  const box = document.querySelector('.timer');
  const least = Number(box.dataset.from), most = Number(box.dataset.to), what = box.dataset.what, zoom = Number(box.dataset.zoom);
  // Usually it is set in half minutes. A long bake has more minutes to fit, so it gets whole minutes and fewer ticks for each.
  const [by, ticksPerMinute] = most - least > 10 ? [1, 3] : most - least > 5 ? [0.5, 6] : [0.5, 10];
  const memory = `baking-${what}`;                 // Each recipe remembers its own timer.

  // ---- Build it. Without JavaScript there is no timer, and the step still says how long to bake. ----
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Baking timer');
  box.innerHTML = `
    <div class="time" role="timer"></div>
    <input type="range" min="${least}" max="${most}" step="${by}" value="${least}" aria-label="Baking time">
    <div class="strip" aria-hidden="true"></div>
    <p role="status"></p>
    <div class="timer-buttons"><button type="button" hidden>+1 min</button><button type="button"></button></div>`;
  const [more, main] = box.querySelectorAll('button');
  const input = box.querySelector('input'), strip = box.querySelector('.strip'), note = box.querySelector('p');
  const roll = rollingNumber(box.querySelector('.time'));
  const title = document.title;

  // While it runs, the time also floats at the bottom of the window whenever the timer itself is out of sight. Tap it to go back.
  const small = document.createElement('button');
  small.type = 'button';
  small.className = 'floating';
  small.innerHTML = '<span class="spoken">Go to the timer.</span><span class="time"></span><span class="ready"></span>';
  small.querySelector('.ready').textContent = `Check the ${what}`;
  const rollSmall = rollingNumber(small.querySelector('.time'));
  document.body.append(small);
  let away = false; // Is the timer out of sight?
  const float = () => { const on = away && state !== 'set'; small.toggleAttribute('data-on', on); small.inert = !on; };
  new IntersectionObserver(([{ isIntersecting }]) => { away = !isIntersecting; float(); }, { threshold: 0.5 }).observe(box);
  small.addEventListener('click', () => { box.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); main.focus({ preventScroll: true }); });

  let state = 'set';        // Then 'running', then 'done'.
  let minutes = least;      // What it is set to.
  let end = 0, total = 0;   // When it will ring, and how long that takes, in milliseconds.

  // ---- The time ----
  const clock = () => new Date(end).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  let shown = -1;
  const showTime = (seconds) => {
    if (seconds === shown) return;
    const m = Math.floor(seconds / 60), s = seconds % 60;
    for (const number of [roll, rollSmall]) number(`${m}:${String(s).padStart(2, '0')}`, seconds > shown ? 1 : -1, `${count(m, 'minute')}${s ? ` ${count(s, 'second')}` : ''}`);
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

  // ---- The bell ----
  // A page is not allowed to do much once you lock your phone or open another app. But it may keep playing sound, like a song.
  // So the whole timer is one sound: silence for as long as the baking takes, and then the bell. The phone also shows it as if it
  // were a song, on the lock screen and in the Dynamic Island. Closing the page stops it, as it would stop a song.
  // It is an MP3 made of pieces of 72 bytes that last 36 milliseconds each. A piece with nothing in it is silent. bell.mp3 is 61 pieces.
  const piece = 0.036, silent = new Uint8Array(72);
  silent.set([0xff, 0xf3, 0x28, 0xc4]);
  const sound = new Audio();
  let bell, rings = 0; // The bell, and when it starts in the sound, in seconds. 0 means that there is no sound.
  fetch('bell.mp3').then((file) => (file.ok ? file.arrayBuffer() : undefined)).then((data) => { bell = data; }, () => {}); // Without it the timer is quiet, but still works.
  const hush = () => {
    if (!rings) return;
    rings = 0;
    sound.pause();
    URL.revokeObjectURL(sound.src);
    sound.removeAttribute('src');
    sound.load();
    if (navigator.mediaSession) navigator.mediaSession.metadata = null;
  };
  const play = () => sound.play().catch(() => {}); // Not allowed without a tap, or the page was closed.
  const ring = (seconds) => {
    hush();
    if (!bell) return;
    const pieces = Math.max(Math.round(seconds / piece), 1), quiet = new Uint8Array(pieces * silent.length);
    for (let i = 0; i < pieces; i++) quiet.set(silent, i * silent.length);
    rings = pieces * piece;
    sound.src = URL.createObjectURL(new Blob([quiet, ...Array(rounds).fill(bell)], { type: 'audio/mpeg' }));
    play();
  };
  // The Dynamic Island has no room for words, but the picture in it is ours. So the minutes that are left are drawn on the food,
  // and it is drawn again every minute. The food fills the whole picture, because an iPhone makes any background visible: a clear one
  // turns white, and a black one turns grey. When it is time, the number goes away and the food lights up.
  const canvas = document.createElement('canvas'), size = 512, food = new Image(); // An iPhone likes a picture of 512 pixels.
  canvas.width = canvas.height = size;
  let drawn = 0; // The number in the picture. 0 is no number.
  const picture = () => {
    const pen = canvas.getContext('2d'), scale = (zoom * size) / Math.max(food.naturalWidth, food.naturalHeight);
    const width = food.naturalWidth * scale, height = food.naturalHeight * scale;
    pen.fillStyle = '#000'; // Only for the very corners, which the phone cuts off.
    pen.fillRect(0, 0, size, size);
    pen.drawImage(food, (size - width) / 2, (size - height) / 2, width, height);
    if (drawn) {
      pen.fillStyle = 'rgb(0 0 0 / 0.36)'; // Darkens the food, so the number is easy to read.
      pen.fillRect(0, 0, size, size);
      pen.fillStyle = '#fff';
      pen.font = `700 ${size * 0.68}px Allo`;
      pen.textAlign = 'center';
      const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText(drawn);
      pen.fillText(drawn, size / 2, (size + up - down) / 2);
    }
    return { src: canvas.toDataURL('image/jpeg', 0.9), sizes: `${size}x${size}`, type: 'image/jpeg' };
  };
  // What the phone shows. The bar under the name runs until the bell, not until the end of the ringing.
  const label = () => {
    const { mediaSession } = navigator;
    if (!mediaSession || !rings) return;
    drawn = state === 'done' ? 0 : Math.ceil((end - Date.now()) / 60000);
    if (!food.src) { // The first time, the painting and the digits still have to load. Then it does this again.
      food.src = document.querySelector('.plate img').src;
      food.onload = () => document.fonts.load('700 1em Allo', '0').then(label, () => {}); // Not food.decode(): that waits until you look at the page again.
    }
    mediaSession.metadata = new MediaMetadata({ title: state === 'done' ? `Check the ${what}` : `${what[0].toUpperCase()}${what.slice(1)} ready at ${clock()}`, artist: document.querySelector('h1').textContent, artwork: food.naturalWidth ? [picture()] : [] });
    try { mediaSession.setPositionState(state === 'done' ? undefined : { duration: rings, position: Math.min(sound.currentTime, rings) }); } catch { /* It only makes the bar less exact. */ }
  };
  // The phone's own buttons. A baking timer can't be paused, because the oven can't, so they only stop the bell.
  for (const press of ['pause', 'stop']) {
    try { navigator.mediaSession?.setActionHandler(press, () => { if (state === 'done') reset(); }); } catch { /* This browser doesn't have that button. */ }
  }

  // ---- Keep the screen on while it runs, so you can read the next step with dough on your hands ----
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
    box.dataset.state = small.dataset.state = state;
    float();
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
    if (rings && !sound.paused && Math.abs(rings - sound.currentTime - left / 1000) > 1.5) sound.currentTime = Math.max(rings - left / 1000, 0); // Someone moved the bar on their lock screen.
    if (Math.ceil(seconds / 60) !== drawn) label(); // Another minute has passed.
    document.title = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} · ${title}`;
    next = setTimeout(tick, (left % 1000) + 5); // Just after the next whole second.
  };
  const run = () => {
    show('running', rings ? `Rings at ${clock()}. Keep this page open.` : `Ready at ${clock()}`);
    label();
    stayAwake();
    tick();
  };
  const begin = (time) => {
    total = time;
    end = Date.now() + time;
    ring(time / 1000);
    run();
  };
  const finish = () => {
    show('done', `Time to check the ${what}.`);
    document.title = `Check the ${what} · ${title}`;
    // If the computer slept, or another app stopped the sound, the bell is late. Then it rings now.
    if (rings && (sound.paused || rings - sound.currentTime > 1)) { sound.currentTime = rings; play(); }
    label();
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
    if (state === 'running') note.textContent = `Tap here so it can ring at ${clock()}`;
    addEventListener('click', () => { if (state !== 'running' || rings) return; ring((end - Date.now()) / 1000); run(); }, { once: true });
  }
})();
