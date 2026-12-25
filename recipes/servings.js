// The counter: pick how many to make, and every amount on the page follows.
// The HTML has the recipe as it was written. Each amount that changes has a data-amount, with its unit in data-unit.
// Words that change, like the size of the pan, have a data-each: one version for every number you can pick, split by a |.
// The number is kept in the address, so a refresh in the middle of baking doesn't change the amounts back.

(() => {
  const counter = document.querySelector('[data-makes]');
  const written = Number(counter.dataset.makes); // How many the recipe was written for.
  const what = counter.dataset.what;             // "cookies" or "brownies", for the buttons and the address.
  const [least, most, by] = ['least', 'most', 'by'].map((name) => Number(counter.dataset[name]));

  const eighths = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
  const sixths = ['', '⅙', '⅓', '½', '⅔', '⅚'];
  const mixed = (parts, names) => `${Math.floor(parts / names.length) || ''}${names[parts % names.length]}`;

  const units = {
    g: (amount) => `${Math.round(amount)}g`,
    ml: (amount) => `${Math.round(amount)}ml`,
    // Eighths of a teaspoon where that is exact, otherwise the nearest quarter.
    tsp: (amount) => `${mixed(Number.isInteger(amount * 8) ? amount * 8 : Math.round(amount * 4) * 2, eighths)} tsp`,
    egg: (amount) => mixed(Math.round(amount * 6), sixths),
    count: (amount) => `${Math.round(amount)}`,
  };

  const amounts = [...document.querySelectorAll('[data-amount]')];
  const eggNames = [...document.querySelectorAll('[data-egg-name]')];
  const writtenEggs = Number(document.querySelector('[data-unit="egg"]').dataset.amount);
  const words = [...document.querySelectorAll('[data-each]')].map((el) => ({ el, each: el.dataset.each.split('|') }));

  const number = document.createElement('output');
  const roll = rollingNumber(number); // The digits that change roll, from digits.js.

  let makes = written, shown = 0;
  const show = () => {
    if (makes !== shown) roll(String(makes), makes > shown ? 1 : -1);
    shown = makes;
    fewer.setAttribute('aria-disabled', makes === least);
    more.setAttribute('aria-disabled', makes === most);
    for (const el of amounts) el.textContent = units[el.dataset.unit]((el.dataset.amount * makes) / written);
    // Part of an egg can only be measured once it is beaten.
    const eggs = (writtenEggs * makes) / written;
    for (const el of eggNames) el.textContent = `large egg${eggs > 1 ? 's' : ''}${Number.isInteger(eggs) ? '' : ', beaten'}`;
    for (const { el, each } of words) el.textContent = each[(makes - least) / by];
    dispatchEvent(new Event('amounts')); // The arrows point at the amounts, so they move along.
  };
  const set = (wanted) => {
    makes = Math.min(Math.max(Math.round(wanted / by) * by, least), most);
    show();
  };

  // ---- Build the counter. Without JavaScript the page just says how many it makes. ----
  const button = (label, icon, change) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', label);
    el.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${icon}"/></svg>`;
    el.addEventListener('click', () => {
      const before = makes;
      set(makes + change);
      if (makes === before) window.sounds?.play('end'); else window.sounds?.play('count', (makes - least) / by);
      const url = new URL(location);
      if (makes === written) url.searchParams.delete(what); else url.searchParams.set(what, makes);
      history.replaceState(history.state, '', url);
    });
    return el;
  };
  const fewer = button(`Fewer ${what}`, 'M1.5 6h9', -by);
  const more = button(`More ${what}`, 'M1.5 6h9M6 1.5v9', by);
  counter.replaceChildren(fewer, number, more);
  counter.classList.add('counter');

  set(Number(new URLSearchParams(location.search).get(what)) || written);
})();
