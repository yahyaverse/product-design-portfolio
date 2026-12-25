// Runs the side list: marks the step you are on, and draws a ruler beside it.
// There is no line or dot to show where you are. The ticks do it themselves: they rise into a wave, and its peak is your place.
// It moves as you scroll, like water around a boat: the ticks swell as it comes near, then swing back a little too far and
// settle, which leaves a wake behind it.
// On a phone the names are hidden and only the ruler shows, in the right margin.
// The idea comes from Rauno's Minimap (rauno.me/craft/minimap) and devouringdetails.com.

// ---- Settings ----
const readingLine = 96;   // How far down the window a step's heading lands. Matches scroll-padding in styles.css.
const leastScroll = 80;   // The last steps can't reach the reading line, so each gets at least this much scrolling.
const glideTime = (distance) => Math.min(400 + distance * 0.15, 800); // How long a click takes to scroll there, in milliseconds.
// The ruler beside the names, and on a phone. Lengths are in pixels, times in milliseconds.
//   perStep: ticks from one name to the next. The first one is a long tick.
//   longest: how long a tick gets at the peak.
//   reach: how many ticks on each side the wave touches.
//   rest: how high the wave is when nothing moves, from 0 to 1. Scrolling faster raises it, up to 1 at fullSpeed (pixels a second).
//   follow: how far the peak trails behind you. Higher is lazier.
const wide = { perStep: 8, longest: 30, reach: 3.5, rest: 0.8, fullSpeed: 1400, follow: 90 };
const phone = { perStep: 12, gap: 4, longest: 15, reach: 3.5, rest: 0.8, fullSpeed: 1100, follow: 110 };
const point = 1.2;      // The shape of the wave. 2 is a round hill, 1 is a sharp point.
const gather = 1.5;     // Above 1, the dark ink gathers at the peak.
const underMouse = 0.4; // How high the ticks rise under the mouse. Lower than the peak, so it never looks like your place.
// How each tick moves. A lower "calm" swings more: 1 never swings past, 0 never stops.
const rise = { time: 90, calm: 0.9 };   // Quickly up as the peak arrives...
const fall = { time: 130, calm: 0.35 }; // ...and back once it has passed. This is the wake. Slower, and the peak turns into a block.

const list = document.querySelector('.contents');
const links = [...list.querySelectorAll('a')];
const parts = links.map((a) => document.getElementById(a.hash.slice(1)));
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- Draw the ruler. It is decoration, so it only exists with JavaScript and screen readers skip it. ----
const ruler = document.createElement('div');
ruler.className = 'ruler';
ruler.setAttribute('aria-hidden', 'true');
list.prepend(ruler);
let ticks = [];
const drawTicks = () => {
  ticks = Array.from({ length: (links.length - 1) * feel.perStep + 1 }, (_, i) => {
    const line = document.createElement('i');
    if (i % feel.perStep === 0) line.className = 'long';
    return { line, y: 0, at: 0, speed: 0, wanted: 0 }; // at: how far out it is. 0 is its own length, 1 is the longest.
  });
  ruler.replaceChildren(...ticks.map((tick) => tick.line));
  for (const tick of ticks) { tick.length = tick.line.offsetWidth; tick.shade = Number(getComputedStyle(tick.line).opacity); }
};

// ---- Measure once, and again only when the page changes size ----
let rows = [];     // The middle of each name in the list.
let starts = [];   // How far you scroll before each step begins.
let gap = 8;       // The space between ticks.
let feel;
const rowAt = (step) => {
  const i = Math.min(Math.max(Math.floor(step), 0), rows.length - 2);
  return rows[i] + (rows[i + 1] - rows[i]) * (step - i);
};
const measure = () => {
  if (!list.getClientRects().length) { rows = []; return; }
  // Beside its names, or evenly spaced when a phone hides them. With no names there is nothing there to read aloud.
  const named = links[0].getClientRects().length > 0;
  list.toggleAttribute('inert', !named);
  if (feel !== (named ? wide : phone)) { feel = named ? wide : phone; drawTicks(); }
  rows = links.map((a, i) => (named ? a.offsetTop + a.offsetHeight / 2 : i * feel.perStep * feel.gap));
  gap = (rows.at(-1) - rows[0]) / (ticks.length - 1);
  ticks.forEach((tick, i) => { tick.y = Math.round(rowAt(i / feel.perStep)); tick.line.style.top = `${tick.y}px`; });

  const end = document.documentElement.scrollHeight - innerHeight;
  const least = Math.min(leastScroll, end / parts.length);
  starts = parts.map((part, i) => Math.min(part.getBoundingClientRect().top + scrollY - readingLine, end - (parts.length - 1 - i) * least));
  starts[0] = 0; // The peak moves from the first bit of scrolling.
};

// ---- Where you are, counted in steps: 3.5 is halfway from the fourth name to the fifth ----
let jump = null;  // The step someone picked, kept until they scroll away from it.
let glide = null; // The scroll that is taking them there.
const place = () => {
  if (jump?.y === scrollY) return jump.step;
  jump = null;
  const i = Math.max(0, starts.findLastIndex((start) => scrollY >= start - 1));
  const step = i === starts.length - 1 ? i : i + Math.max(0, scrollY - starts[i]) / (starts[i + 1] - starts[i]);
  if (!glide) return step;
  // On the way to a picked step, the peak never runs past it.
  return Math.min(Math.max(step, Math.min(glide.from, glide.step)), Math.max(glide.from, glide.step));
};

// ---- Move ----
let target = 0;                        // Where the peak is going...
const now = { at: 0, speed: 0 };       // ...and where it is.
const page = { at: scrollY, speed: 0 }; // The scroll position, smoothed the same way. Its speed sets the stretch.
const pointer = { y: 0, on: false };   // The ticks also spring out under the mouse.
let running = false, last = 0;
// A spring. It has weight, so it picks up speed and slows down instead of starting and stopping at once.
const spring = (thing, to, { time, calm = 1 }, passed) => {
  const pull = 2 / time, steps = Math.ceil(passed / 4), short = passed / steps; // In short steps, so it stays exact when a frame is late.
  for (let i = 0; i < steps; i++) {
    thing.speed += (pull * pull * (to - thing.at) - 2 * pull * calm * thing.speed) * short;
    thing.at += thing.speed * short;
  }
};
const settle = (thing, to) => { thing.at = to; thing.speed = 0; };

// Rising while the peak comes closer, falling once it has passed. Returns true while there is still movement.
const ride = (thing, wanted, passed) => {
  spring(thing, wanted, wanted > thing.wanted ? rise : fall, passed);
  thing.wanted = wanted;
  if (Math.abs(wanted - thing.at) > 0.004 || Math.abs(thing.speed) > 0.00004) return true;
  settle(thing, wanted);
  return false;
};

const frame = (time) => {
  if (!rows.length) { running = false; return; }
  const passed = Math.min(Math.max(time - last, 1), 50);
  last = time;

  // The peak follows you. With reduced motion it is simply there, and no tick swings.
  if (calm.matches) settle(now, target); else spring(now, target, { time: feel.follow }, passed);
  if (Math.abs(target - now.at) < 0.002 && Math.abs(now.speed) < 0.00002) settle(now, target);

  // Each tick moves on its own, toward the bigger of two pulls: the peak passing by, and the mouse.
  spring(page, scrollY, { time: feel.follow }, passed);
  if (Math.abs(scrollY - page.at) < 0.5 && Math.abs(page.speed) < 0.005) settle(page, scrollY);
  const speed = Math.sqrt(Math.min(1, (Math.abs(page.speed) * 1000) / feel.fullSpeed)); // The square root makes slow scrolling count for more.
  const wave = calm.matches ? feel.rest : feel.rest + (1 - feel.rest) * speed;
  const mouse = pointer.on && !calm.matches ? underMouse : 0;
  const y = rowAt(now.at);
  const near = (tick, center) => Math.exp(-(Math.abs((tick.y - center) / (gap * feel.reach)) ** point));
  let moving = now.at !== target || page.at !== scrollY;
  for (const tick of ticks) {
    const wanted = Math.max(wave * near(tick, y), mouse * near(tick, pointer.y));
    if (calm.matches) settle(tick, wanted); else if (ride(tick, wanted, passed)) moving = true;
    // Longer and darker at the top of the wave, and a little shorter than usual when it swings back.
    const length = Math.max(tick.length + (feel.longest - tick.length) * Math.min(tick.at, 1), tick.length * 0.4);
    tick.line.style.transform = `scaleX(${length / tick.length})`;
    tick.line.style.opacity = tick.shade + (1 - tick.shade) * Math.min(Math.max(tick.at, 0), 1) ** gather;
  }

  // Stop when nothing is moving, so a page that is being read costs nothing.
  running = moving;
  if (running) requestAnimationFrame(frame);
};
const start = () => {
  if (running || !rows.length) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
};

const update = () => {
  if (!rows.length) return;
  target = place();
  // A name becomes the current one just before the peak reaches its tick.
  const current = Math.min(Math.floor(target + 0.1), links.length - 1);
  links.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
  start();
};

// ---- Listen ----
addEventListener('scroll', update, { passive: true });

// ---- Glide to a picked step ----
// Slow, fast, slow: the same curve as --ease-move in styles.css.
const curve = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

const arrive = (step) => {
  glide = null;
  // Now that the page is there, let the browser follow the link too. That updates the address and where Tab goes next.
  location.hash = parts[step].id;
  // The picked step is marked even if the page is too short to bring it to the top.
  jump = { step, y: scrollY };
  update();
};
const glideTo = (step) => {
  const space = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + parseFloat(getComputedStyle(parts[step]).scrollMarginTop);
  const end = document.documentElement.scrollHeight - innerHeight;
  const from = scrollY;
  const to = Math.min(Math.max(parts[step].getBoundingClientRect().top + from - space, 0), end);
  const distance = Math.abs(to - from);
  if (distance < 2) { arrive(step); return; }

  const trip = { step, from: rows.length ? place() : 0 };
  const time = glideTime(distance);
  let began;
  glide = trip;
  const move = (at) => {
    if (glide !== trip) return; // Someone scrolled or picked another step.
    began ??= at;
    const t = Math.min((at - began) / time, 1);
    scrollTo(0, from + (to - from) * curve(t));
    if (t < 1) requestAnimationFrame(move); else arrive(step);
  };
  requestAnimationFrame(move);
};
// The page belongs to the person scrolling: any scroll, touch or key of theirs stops the glide where it is.
const stop = () => { if (glide) { glide = null; update(); } };
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, stop, { passive: true });

addEventListener('click', (event) => {
  const id = event.target.closest('a[href^="#"]')?.hash.slice(1);
  const step = parts.findIndex((part) => part.id === id);
  if (step < 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  // With the keyboard or with reduced motion, the browser jumps straight there.
  if (event.detail === 0 || calm.matches) {
    requestAnimationFrame(() => { jump = { step, y: scrollY }; update(); });
    return;
  }
  event.preventDefault();
  glideTo(step);
});

// ---- The mouse over the ruler ----
list.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  pointer.y = event.clientY - list.getBoundingClientRect().top;
  pointer.on = true;
  start();
});
list.addEventListener('pointerleave', () => { pointer.on = false; start(); });

// Starts in place: opening the page partway down doesn't send the peak running.
new ResizeObserver(() => { measure(); update(); if (rows.length) { settle(now, target); settle(page, scrollY); } }).observe(document.body);
addEventListener('resize', () => { measure(); update(); });
