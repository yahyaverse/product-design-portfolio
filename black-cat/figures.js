// Runs the small figures in black-cat.html. The big one at the top is the real cat (cat.js).
// Without this file, each figure still shows a still picture.
{
  const { DATA, SCALE, FACES, clips, mix, read, cat, flight } = CatDraw;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const LINE = '#c9cac7';
  const find = (id) => document.getElementById(id);
  const ease = (u) => 1 - (1 - u) ** 3;

  // Put a drawing where the still picture was, and return a function that redraws it.
  function canvas(figure, box) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), still = figure.querySelector('.stage img');
    svg.setAttribute('viewBox', box); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', still.alt);
    still.replaceWith(svg);
    figure.querySelector('.controls').hidden = false;
    return (inner) => { svg.innerHTML = inner; };
  }
  // Call step(seconds) every frame until it returns false.
  function run(step) {
    let id = 0, last = performance.now();
    const loop = (now) => { const dt = Math.min(.05, (now - last) / 1000); last = now; id = step(dt) === false ? 0 : requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }
  const whenSeen = (el, change) => new IntersectionObserver((all) => change(all.at(-1).isIntersecting), { threshold: .5 }).observe(el);
  // Play once by itself the first time it can be seen, unless the visitor prefers less motion.
  const once = (el, play) => { let done = calm.matches; whenSeen(el, (seen) => { if (seen && !done) { done = true; play(); } }); };

  // ---- From puddle to cat: a slider through one clip ----
  {
    const figure = find('puddle'), draw = canvas(figure, '-58 -2 368 230'), slider = figure.querySelector('input');
    slider.max = clips.rise.frames;
    const show = () => draw(`<path d="M-58 200.5H310" stroke="${LINE}" stroke-width="1.6"/>${cat('rise', +slider.value)}`);
    slider.addEventListener('input', show); show();
  }

  // ---- The jump: one press, one jump, up or down ----
  {
    const LOW = 176, HIGH = 80, X = { low: 208, high: 111 };        // two lines of the page, 96px apart
    const figure = find('jump'), draw = canvas(figure, '20 -24 280 214'), slider = figure.querySelector('input'), button = figure.querySelector('button');
    let level = 'low', stop = null, again = false;
    const lines = `<path d="M20 ${LOW + .5}H300M20 ${HIGH + .5}H300" stroke="${LINE}"/>`;
    const place = (inner, x, y, dir) => `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${dir * SCALE} ${SCALE}) translate(-126 -200)">${inner}</g>`;
    const rest = () => draw(lines + place(cat('sit', 0), X[level], level === 'low' ? LOW : HIGH, 1));
    function jump() {
      stop?.();
      const up = level === 'low', dir = up ? 1 : -1, to = up ? 'high' : 'low', name = up ? 'leapup' : 'leapdown', y0 = up ? LOW : HIGH, y1 = up ? HIGH : LOW;
      const fly = flight(name, up ? LOW - HIGH : HIGH - LOW, +slider.value), from = X[level] + dir * DATA.stand, land = X[to] + dir * DATA.stand;
      const side = (p) => dir * (p - 126) * SCALE, x0 = from + side(fly.off[0]), x1 = land + side(fly.touch[0]);
      const path = (u) => [x0 + (x1 - x0) * u / fly.air, y0 - fly.h0 - fly.speed * u + fly.gravity * u * u / 2];
      let dots = '';
      const still = (clip, x, y, d, back) => ({ length: clips[clip].length, draw: (t) => place(cat(clip, (back ? clips[clip].length - t : t) * 60), x, y, d) });
      const turn = (x, y, d) => [still('turn', x, y, d), still('turn', x, y, -d, true)];
      const leap = { length: fly.length, draw(t) {
        const f = fly.clip(t) * 60, u = t - fly.real[1]; let x = from, y = y0;
        if (u > 0 && t < fly.real[2]) { const [mx, my] = read(clips[name].mass, f); [x, y] = path(u); x -= side(mx); y += (200 - my) * SCALE; }
        else if (t >= fly.real[2]) { x = land; y = y1; }
        dots = '';
        for (let k = 0; k <= Math.min(Math.max(u, 0), fly.air); k += 1 / 30) { const [a, b] = path(k); dots += `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="1.5" fill="#8b8d88"/>`; }
        return place(cat(name, f), x, y, dir);
      } };
      const steps = [...(up ? [] : turn(X.high, HIGH, 1)), still('setoff', X[level], y0, dir), leap, still('sitdown', X[to], y1, dir), ...(up ? [] : turn(X.low, LOW, -1))];
      const start = level; level = to; let t = 0;
      stop = run((dt) => {
        t += dt;
        while (steps.length && t >= steps[0].length) { t -= steps[0].length; steps.shift(); }
        if (!steps.length) { draw(lines + dots + place(cat('sit', 0), X[to], y1, 1)); button.textContent = to === 'low' ? 'Jump up' : 'Jump down'; stop = null; if (again) { again = false; jump(); } return false; }
        const picture = steps[0].draw(t); draw(lines + picture + dots);
      });
      button.textContent = start === 'low' ? 'Jump down' : 'Jump up';
    }
    // A press during a jump waits for the landing, so the cat never skips across the page.
    const ask = () => { if (stop) { again = true; return; } jump(); };
    button.addEventListener('click', ask); slider.addEventListener('change', ask);
    rest(); once(figure, () => { if (!stop && level === 'low') jump(); });
  }

  // ---- The old walk beside the new one ----
  {
    const figure = find('walk'), stages = [...figure.querySelectorAll('.stage')], button = figure.querySelector('button');
    const draws = stages.map((stage) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), still = stage.querySelector('img');
      svg.setAttribute('viewBox', '0 -10 270 226'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', still.alt); still.replaceWith(svg);
      return (inner) => { svg.innerHTML = inner; };
    });
    figure.querySelector('.controls').hidden = false;
    // Marks on the ground pass by at walking speed, so the feet stay planted.
    const ground = (d, stride) => { let marks = ''; for (let x = (d * stride) % 42 - 42; x < 290; x += 42) marks += `M${x.toFixed(1)} 207h8`; return `<path d="M0 200.6H270${marks}" stroke="${LINE}" stroke-width="2"/>`; };
    const show = (d) => {
      const [body, face] = OLD_WALK[Math.floor((d % 1) * OLD_WALK.length)];
      draws[0](`${ground(d, 84)}<g transform="translate(8 0)"><path fill="#0b0b0b" d="${body}"/>${face}</g>`);
      draws[1](`${ground(d, DATA.stride / SCALE)}<g transform="translate(8 0)">${cat('walk', (d % 1) * 60)}</g>`);
    };
    let d = .2, wants = !calm.matches, seen = false, stop = null;
    const update = () => {
      button.textContent = wants ? 'Pause' : 'Play'; button.setAttribute('aria-label', `${button.textContent} both walks`);
      if (wants && seen && !stop) stop = run((dt) => { d += dt * .95; show(d); });
      if (!(wants && seen) && stop) { stop(); stop = null; }
    };
    button.addEventListener('click', () => { wants = !wants; update(); });
    whenSeen(figure, (now) => { seen = now; update(); });
    show(d); update();
  }

  // ---- Ten moods, made only by the shape of the eyes ----
  {
    const figure = find('moods'), draw = canvas(figure, '26 10 160 104'), buttons = [...figure.querySelectorAll('[data-face]')];
    let now = FACES.curious, stop = null;
    const show = () => draw(cat('sit', 0, now));
    for (const b of buttons) b.addEventListener('click', () => {
      for (const o of buttons) o.setAttribute('aria-pressed', o === b);
      const from = now, to = FACES[b.dataset.face]; let t = 0; stop?.();
      if (calm.matches) { now = to; show(); return; }
      stop = run((dt) => { t = Math.min(1, t + dt / .24); now = mix(from, to, ease(t)); show(); return t < 1; });
    });
    show();
  }

  // ---- Falling asleep: the tail slips off the line ----
  {
    const figure = find('tail'), draw = canvas(figure, '-58 0 368 285.2'), button = figure.querySelector('button');
    const line = `<path d="M-58 200.5H310" stroke="${LINE}" stroke-width="1.6"/>`, steps = ['sit', 'doze', 'sleep'], lengths = [.8, clips.doze.length, clips.sleep.length];
    let stop = null;
    const play = () => {
      let i = 0, t = 0; stop?.();
      stop = run((dt) => {
        t += dt; while (i < 3 && t >= lengths[i]) t -= lengths[i++];
        draw(line + (i < 3 ? cat(steps[i], t * 60) : cat('sleep', 0))); return i < 3;
      });
    };
    button.addEventListener('click', play);
    draw(line + cat('sleep', 0)); once(figure, play);
  }

  // ---- Mark the section you are reading in the side list ----
  const links = new Map([...document.querySelectorAll('.contents a')].map((a) => [a.hash.slice(1), a]));
  if (links.size) {
    const parts = [...links.keys()].map(find);
    const mark = () => {
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const here = end ? parts.at(-1) : parts.findLast((p) => p.getBoundingClientRect().top < innerHeight * .4) || parts[0];
      for (const [id, a] of links) if (id === here.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    };
    let waiting = false;
    addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; mark(); }); } }, { passive: true });
    addEventListener('resize', mark); mark();
  }

  find('steal').addEventListener('click', () => window.cat?.do('thief'));
  find('hero-controls').hidden = false;
}
