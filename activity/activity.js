// The GitHub activity chart on the homepage: a square for each day, a column for each week.
//
// The numbers come from contributions.js, which scripts/activity.mjs makes. How it looks and moves
// is in section 9 of styles.css. This file draws the squares and says which day you are pointing at.
{
  const DATA = window.GITHUB_ACTIVITY;

  // ---- The main things to tune ----
  const WEEKS = 30;                // how many weeks to show, ending with this one
  const SHADES = [1, 3, 6, 12];    // the fewest contributions a day needs for each darker shade
  const WAVE = 12;                 // milliseconds between one diagonal and the next as the chart appears

  const section = document.getElementById('activity');
  const chart = section.querySelector('.activity'), grid = section.querySelector('.activity-days'), tip = section.querySelector('.activity-tip');

  // ---- Work out the days ----
  const skipped = Math.max(0, Math.ceil(DATA.counts.length / 7) - WEEKS) * 7;
  const start = new Date(DATA.start);      // midnight UTC, so the dates are the same for every visitor
  const format = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const days = DATA.counts.slice(skipped).map((count, i) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + skipped + i);
    return { count, date: format.format(date) };
  });
  const say = (count) => `${count === 0 ? 'No' : count.toLocaleString('en-US')} contribution${count === 1 ? '' : 's'}`;

  // ---- Draw them ----
  const squares = days.map(({ count }, i) => {
    const square = document.createElement('span');
    square.className = 'day';
    square.dataset.shade = SHADES.filter((least) => count >= least).length;
    square.style.animationDelay = `${(Math.floor(i / 7) + i % 7) * WAVE}ms`;      // the same for every square on a diagonal
    return square;
  });
  grid.append(...squares);
  section.querySelector('.activity-summary').textContent = `${say(days.reduce((sum, day) => sum + day.count, 0))} since ${days[0].date}`;
  section.hidden = false;

  // Eight dots around the day you are pointing at. There is one ring, and it moves from day to day.
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('class', 'activity-ring');
  ring.setAttribute('viewBox', '-11 -11 22 22');
  ring.innerHTML = Array.from({ length: 8 }, (_, i) => `<circle cx="9.5" r="1.1" transform="rotate(${i * 45})"/>`).join('');

  // ---- Point at a day ----
  let current = null;
  const point = (index) => {
    if (index === current) return;
    squares[current]?.classList.remove('is-current');
    ring.remove();
    current = index;
    const square = squares[index], day = days[index];
    tip.classList.toggle('is-shown', !!square);
    if (!square) return;
    square.classList.add('is-current');
    if (day.count) square.append(ring);
    tip.textContent = `${say(day.count)} on ${day.date}`;
    // Centered over the day, but never past the edges of the chart.
    const middle = square.offsetLeft + square.offsetWidth / 2 - tip.offsetWidth / 2;
    const x = Math.max(0, Math.min(chart.clientWidth - tip.offsetWidth, middle));
    tip.style.translate = `${Math.round(x)}px ${Math.round(square.offsetTop - tip.offsetHeight - 10)}px`;
  };

  // The nearest day, so the small gaps between squares count too.
  const under = (event) => {
    const box = grid.getBoundingClientRect(), gap = parseFloat(getComputedStyle(grid).columnGap);
    const place = (from, size, count) => Math.max(0, Math.min(count - 1, Math.floor((from + gap / 2) / ((size + gap) / count))));
    const index = place(event.clientX - box.left, box.width, Math.ceil(days.length / 7)) * 7 + place(event.clientY - box.top, box.height, 7);
    return index < days.length ? index : null;      // the rest of this week hasn't happened yet
  };
  const follow = (event) => { grid.classList.remove('by-keyboard'); point(under(event)); };
  grid.addEventListener('pointermove', follow);
  grid.addEventListener('pointerdown', follow);
  grid.addEventListener('pointerleave', (event) => { if (event.pointerType !== 'touch') point(null); });      // after a tap, the day stays
  document.addEventListener('pointerdown', (event) => { if (!grid.contains(event.target)) point(null); });

  // Up and down move a day, left and right move a week.
  const STEPS = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7, Home: -Infinity, End: Infinity };
  const last = days.length - 1;
  grid.addEventListener('focus', () => {
    if (!grid.matches(':focus-visible')) return;      // a click also focuses the chart, but the pointer already chose a day
    grid.classList.add('by-keyboard');
    point(current ?? last);
  });
  grid.addEventListener('blur', () => point(null));
  grid.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') return point(null);
    if (!(event.key in STEPS) || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    grid.classList.add('by-keyboard');
    const next = (current ?? last) + STEPS[event.key];
    if (Number.isFinite(next) && (next < 0 || next > last)) return;      // a week further would be off the chart
    point(Math.max(0, Math.min(last, next)));
  });

  // ---- Appear once, when the chart is scrolled into view ----
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    grid.classList.add('is-waiting');
    new IntersectionObserver(([entry], watcher) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      grid.classList.replace('is-waiting', 'is-arriving');
    }, { threshold: 0.4 }).observe(grid);
  }
}
