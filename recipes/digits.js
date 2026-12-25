// A number that rolls when it changes: only the digits that are different move, up or down. The counter and the baking
// timer both use it.
// From the Number style of Calligraph by Raphael Salaja (calligraph.raphaelsalaja.com), rebuilt without React.
// The movement itself is in recipe.css. It can be interrupted, so quick changes never wait for it.

// Gives back a function: roll('14', 1) shows 14, with the new digits coming up from below. -1 brings them down from above.
const rollingNumber = (parent) => {
  const rollTime = 300; // Milliseconds. Matches .digit in recipe.css.
  const spoken = document.createElement('span'), drawn = document.createElement('span');
  spoken.className = 'spoken'; // The whole number for screen readers, which would read separate digits one by one.
  drawn.className = 'digits';
  drawn.setAttribute('aria-hidden', 'true');
  parent.append(spoken, drawn);

  let columns = []; // From the right, so the ones stay the ones when 8 becomes 10.
  const middle = (el) => { const box = el.getBoundingClientRect(); return box.left + box.width / 2; };
  const leave = (digit, way) => {
    if (!digit) return;
    digit.style.setProperty('--way', way);
    digit.classList.add('gone');
    setTimeout(() => digit.remove(), rollTime);
  };

  return (text, way, words = text) => {
    if (columns.length) parent.classList.add('rolling'); // Not the first time, so nothing moves when the page opens.
    const before = columns.map((column) => middle(column.el));
    spoken.textContent = words;

    const next = Array.from(text).reverse().map((digit, i) => {
      const column = columns[i] ?? { el: drawn.insertBefore(document.createElement('span'), drawn.firstChild) };
      if (column.digit?.textContent === digit) return column;
      leave(column.digit, way);
      column.digit = document.createElement('span');
      column.digit.className = 'digit';
      column.digit.textContent = digit;
      column.digit.style.setProperty('--way', way);
      column.el.classList.toggle('colon', digit === ':');
      column.el.append(column.digit);
      return column;
    });
    // A column that is no longer needed, like the 1 when 10 becomes 8, stays in its place while its digit leaves.
    for (const { el, digit } of columns.slice(next.length)) {
      const { left, width } = el.getBoundingClientRect();
      el.classList.add('gone');
      el.style.width = `${width}px`;
      el.style.left = `${left - drawn.getBoundingClientRect().left}px`; // Measured again, because the rest just moved.
      leave(digit, way);
      setTimeout(() => el.remove(), rollTime);
    }
    columns = next;

    // The digits that are kept slide over to their new place.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    columns.slice(0, before.length).forEach(({ el }, i) => {
      el.getAnimations().forEach((slide) => slide.cancel());
      const moved = before[i] - middle(el);
      if (Math.abs(moved) > 0.5) el.animate({ transform: [`translateX(${moved}px)`, 'none'] }, { duration: rollTime, easing: 'cubic-bezier(0.35, 0.4, 0.3, 1)' });
    });
  };
};
