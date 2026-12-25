// Only for trying the cat out. Delete this file, the <details> in index.html, and its styles before launch.
{
  const $ = (id) => document.getElementById(id), panel = $('test'), now = $('now'), cat = window.cat;
  const says = { arrive: 'Rising from the puddle', stir: 'Stirring in its sleep', look: 'Looking around', read: 'Reading the page', wash: 'Washing', stretch: 'Stretching', travel: 'Changing places', thief: 'Stealing the letter' };
  if (innerWidth < 960) panel.open = false;       // keep it off the content on small screens
  for (const b of panel.querySelectorAll('[data-do]')) b.addEventListener('click', () => cat?.do(b.dataset.do));
  $('again').addEventListener('click', () => cat?.again());
  $('pace').addEventListener('change', (e) => cat?.setPace(e.target.value));
  $('style').addEventListener('change', (e) => cat?.setStyle(e.target.value));
  const slide = (id, key, text) => { const input = $(id), show = () => { $(id + '-is').textContent = text(+input.value); }; if (cat) input.value = cat.leaps[key]; input.addEventListener('input', () => { if (cat) cat.leaps[key] = +input.value; show(); }); show(); };
  slide('gravity', 'gravity', (v) => (v < 1000 ? 'floaty, ' : v > 1700 ? 'heavy, ' : '') + v);
  slide('clear', 'clear', (v) => v + 'px');
  const show = () => {
    const s = cat?.status;
    const text = !s ? 'The cat did not load' : s.doing === 'sleep' ? (s.off ? 'Asleep until you wake it' : `Asleep, wakes in ${s.next}s`) : says[s.doing] + (s.queued ? `, then: ${says[s.queued].toLowerCase()}` : '');
    if (now.textContent !== text) now.textContent = text;
    const jump = s?.spot === 'ledge' ? 'Jump down' : 'Jump up';
    if ($('travel').textContent !== jump) $('travel').textContent = jump;
  };
  show(); setInterval(show, 250);
}
