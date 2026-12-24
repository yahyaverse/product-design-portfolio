// Letters that move when words change. Add data-moving-letters to an element, and when any
// script gives it new text, the letters both words share slide to their new places while the
// rest fade. Use data-moving-letters="roll" for a clock or a count: each new digit rolls up.
//
// Without this file, or for visitors who prefer reduced motion, the text simply changes.
// The idea comes from Calligraph by Raphael Salaja (MIT), a component for React sites:
// https://calligraph.raphaelsalaja.com
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // Use the site's own motion values from the top of styles.css.
  const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const SLIDE = parseFloat(token('--duration-slide')) || 240, FADE = parseFloat(token('--duration-fast')) || 150;
  const MOVE = token('--ease-move') || 'ease-in-out', SETTLE = token('--ease-out') || 'ease-out';

  // Which letters stay? Each pair is [place in the old word, place in the new word].
  function shared(a, b, roll) {
    const pairs = [];
    if (roll) {                                  // Line numbers up from the right: 9:59 becomes 10:00.
      for (let i = a.length - 1, j = b.length - 1; i >= 0 && j >= 0; i--, j--) if (a[i] === b[j]) pairs.push([i, j]);
      return pairs;
    }
    // Otherwise find the longest run of letters that appears in both, in the same order.
    const best = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
      best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
      if (a[i] === b[j]) pairs.push([i++, j++]);
      else if (best[i + 1][j] >= best[i][j + 1]) i++; else j++;
    }
    return pairs;
  }

  function watch(el) {
    const roll = el.dataset.movingLetters === 'roll';
    let word = el.textContent, moving = null;    // moving: the change on screen right now, if any

    // Where things are, measured from the element's corner. A pressed button is slightly
    // smaller for a moment, so undo that before comparing.
    function ruler() {
      const box = el.getBoundingClientRect(), size = new DOMMatrixReadOnly(getComputedStyle(el).transform).a || 1;
      return { width: box.width / size, read: (r) => ({ x: (r.left - box.left) / size - el.clientLeft, y: (r.top - box.top) / size - el.clientTop, h: r.height / size }) };
    }
    function measure() {
      const { width, read } = ruler(), range = document.createRange(), text = el.firstChild, letters = [];
      let at = 0;
      for (const ch of text.data) { range.setStart(text, at); range.setEnd(text, at += ch.length); letters.push({ ch, ...read(range.getBoundingClientRect()), see: 1 }); }
      return { width, letters };
    }
    function finish() {
      moving?.layer.remove(); moving?.size?.cancel(); moving = null;
      el.style.removeProperty('-webkit-text-fill-color'); el.style.removeProperty('white-space'); el.style.removeProperty('position');
    }

    function change(next) {
      // Start from what is on screen, even if the last change hasn't finished.
      let before;
      if (moving) {
        el.append(moving.layer);
        const { width, read } = ruler();
        before = { width, letters: moving.staying.map(({ ch, span }) => ({ ch, ...read(span.getBoundingClientRect()), see: +getComputedStyle(span).opacity })) };
        finish();
      } else { el.textContent = word; before = measure(); }
      el.textContent = next;
      const after = measure();
      if (!after.letters.length || !before.width) return;

      // The real words stay in the page for screen readers and copying, but unseen while
      // stand-in letters move above them.
      const layer = document.createElement('span'), staying = [], pairs = new Map(shared(before.letters.map((l) => l.ch), after.letters.map((l) => l.ch), roll).map(([i, j]) => [j, i]));
      layer.className = 'moving-letters'; layer.setAttribute('aria-hidden', 'true');
      const add = ({ ch, x, y, h }) => {
        const span = document.createElement('span');
        span.dataset.letter = ch; span.style.cssText = `left:${x}px;top:${y}px;line-height:${h}px`;
        layer.append(span); return span;
      };
      const from = (x, y) => `translate(${x}px, ${y}px)`;
      const plays = [], play = (span, frames, options) => plays.push(() => span.animate(frames, { fill: 'both', ...options }));

      after.letters.forEach((to, j) => {
        const span = add(to), old = before.letters[pairs.get(j)];
        staying.push({ ch: to.ch, span });
        if (old) play(span, { transform: [from(old.x - to.x, old.y - to.y), 'none'], opacity: [old.see, 1] }, { duration: SLIDE, easing: MOVE });
        else if (roll) play(span, { transform: [from(0, to.h * .5), 'none'], opacity: [0, 1] }, { duration: SLIDE, easing: SETTLE });
        else play(span, { opacity: [0, 1] }, { duration: FADE, delay: SLIDE - FADE, easing: 'ease' });
      });
      const stay = new Set(pairs.values());
      before.letters.forEach((old, i) => {
        if (stay.has(i)) return;
        play(add(old), { transform: ['none', roll ? from(0, -old.h * .5) : 'none'], opacity: [old.see, 0] }, { duration: FADE, easing: roll ? SETTLE : 'ease' });
      });

      const style = getComputedStyle(el);
      if (style.position === 'static') el.style.position = 'relative';
      el.style.whiteSpace = 'nowrap'; el.style.setProperty('-webkit-text-fill-color', 'transparent');
      el.append(layer);
      const playing = plays.map((start) => start());
      // A button grows or shrinks to fit its new words.
      const size = style.display === 'inline' ? null : el.animate({ width: [`${before.width}px`, `${after.width}px`] }, { duration: SLIDE, easing: MOVE });
      const now = moving = { layer, staying, size };
      Promise.all(playing.map((p) => p.finished)).then(() => { if (moving === now) { finish(); eye.takeRecords(); } }, () => {});
    }

    const eye = new MutationObserver(() => {
      const next = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.data).join('');
      if (next === word && moving?.layer.isConnected) return;
      const seen = el.getClientRects().length && !document.hidden && !calm.matches;
      if (next === word || !next || !word || !seen) finish(); else change(next);
      word = next;
      eye.takeRecords();                         // Ignore the changes made here.
    });
    eye.observe(el, { childList: true });
  }

  document.querySelectorAll('[data-moving-letters]').forEach(watch);
}
