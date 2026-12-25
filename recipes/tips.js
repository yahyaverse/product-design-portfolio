// Writes the notes (class="why") by hand, once each, as you reach them, and then draws an arrow to the amount each one is about.
// A note is always real text in Caveat, so it can be selected, searched and read aloud. While it is being written the text
// is see-through, and a pen draws the same letters over it. Then the pen's drawing is swapped for the text.
// Any note works: the strokes for every letter are in pen-strokes.js, made with Tegaki (tegaki.ink).

(() => {
  // ---- Settings ----
  const perLetter = 30;            // Milliseconds for each letter. People read about this fast, so you can read along.
  const shortest = 500, longest = 2600;
  const lift = 0.12;               // How long the pen is off the page between strokes, as a share of the letter size.
  const swap = 160;                // How long the drawing takes to turn into the text, in milliseconds.
  const drift = 0.055;             // How far words wander off the line, as a share of the letter size...
  const lean = 1.6;                // ...and how much each one tips over, in degrees.
  const shaft = (long) => Math.min(Math.max(long * 3, 200), 420), head = 130; // How long the arrow's line (by its length) and its head take, in milliseconds.
  const barbs = [[0.82, 6.5], [0.62, 7.5]]; // The two sides of the head: how far open, and how long. Uneven, like Kengo's arrows.

  const strokes = window.PEN_STROKES;
  const alike = { '’': "'", '‘': "'", '–': '-', '“': '"', '”': '"' }; // Written the same way
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const range = document.createRange();

  // ---- Loosen the words. Nobody writes on a perfectly straight line ----
  const loosen = (tip, note) => {
    const words = tip.textContent.trim().split(/\s+/).map((word, i) => {
      const span = document.createElement('span');
      span.textContent = word;
      // Slow waves that never line up, so it wanders like a hand. It is the same every time, not random.
      const y = Math.sin(i * 1.7 + note * 2) * drift, turn = Math.sin(i * 2.3 + note + 1) * lean;
      span.style.transform = `translateY(${y.toFixed(3)}em) rotate(${turn.toFixed(2)}deg)`;
      return { span, y, turn: (turn * Math.PI) / 180 };
    });
    tip.replaceChildren(...words.flatMap(({ span }, i) => (i ? [' ', span] : [span])));
    return words;
  };

  // ---- The arrow ----
  const drawing = (name, inside) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    if (inside) inside.append(el);
    return el;
  };
  const makeArrow = (part) => {
    const svg = drawing('svg', part);
    svg.classList.add('arrow');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.visibility = 'hidden';
    return { svg, line: drawing('path', svg), tip: drawing('path', svg) };
  };
  // Works out the curve from the note to its amount. An amount below the note: it swings out and comes back in from the right.
  // An amount in the margin: it goes across and comes in from the left. A note to the right of its amount: it goes straight back to it.
  const aim = ({ part, about, words, arrow }) => {
    const zero = part.getBoundingClientRect();
    const text = (el) => { // The first line of an element's text
      range.selectNodeContents(el);
      const inside = el.querySelector('.why');
      if (inside) range.setEndBefore(inside); // Only the amount, not the note in it.
      const boxes = [...range.getClientRects()].filter((box) => box.width), top = boxes[0].top, first = boxes.filter((box) => Math.abs(box.top - top) < 8);
      return { left: Math.min(...first.map((b) => b.left)) - zero.left, right: Math.max(...first.map((b) => b.right)) - zero.left, y: (Math.min(...first.map((b) => b.top)) + Math.max(...first.map((b) => b.bottom))) / 2 - zero.top };
    };
    // Where each line of the note starts and ends
    const edges = (side, next) => words.filter(({ span }, i) => words[i + next]?.span.offsetTop !== span.offsetTop).map(({ span }) => {
      const box = span.getBoundingClientRect();
      return { x: box[side] - zero.left + 7 * next, y: (box.top + box.bottom) / 2 - zero.top + 1 };
    });
    const ends = edges('right', 1), starts = edges('left', -1);
    const nearest = (list, y) => list.reduce((best, edge) => (Math.abs(edge.y - y) < Math.abs(best.y - y) ? edge : best));
    const picture = about.classList.contains('plate'); // The food at the end is a picture, so it has no line of text to point at.
    const row = picture ? {} : text(about), beside = row.left > zero.width, back = !beside && about.contains(words[0].span);
    let from, by, to, bend;
    if (picture) { // Over the top, and down onto its right shoulder. "data-top" says how far down that is, in pixels.
      const box = about.getBoundingClientRect();
      to = { x: (box.left + box.right) / 2 - zero.left + 66, y: box.top - zero.top + Number(about.dataset.top) };
      from = ends.at(-1);
      by = { x: from.x + (to.x - from.x) * 0.9, y: from.y - 6 };
      bend = { x: to.x + 8, y: to.y - 22 };
    } else if (beside) {
      to = { x: row.left - 7, y: row.y };
      from = nearest(ends, to.y);
      const across = to.x - from.x, up = Math.abs(from.y - to.y) < 40 ? 12 : 0; // Nearly level, so it needs a bit of an arc.
      by = { x: from.x + across * 0.55, y: from.y - up };
      bend = { x: to.x - Math.min(across * 0.5, 40), y: to.y - up };
    } else if (back) {
      to = { x: row.right + 8, y: row.y };
      from = nearest(starts, to.y);
      const across = from.x - to.x, up = Math.abs(from.y - to.y) < 20 ? across * 0.16 : 0;
      by = { x: from.x - across * 0.35, y: from.y - up - (from.y - to.y) * 0.35 }; // Lifts off early, to miss the amount next to it.
      bend = { x: to.x + across * 0.45, y: to.y - up };
    } else {
      to = { x: row.right + 8, y: row.y };
      from = ends.at(-1);
      // Clear of any longer amounts it passes on the way down
      const passed = [...about.parentNode.children].filter((li) => li.offsetTop < about.offsetTop && li.offsetLeft === about.offsetLeft).map((li) => text(li).right);
      const out = Math.min(Math.max(to.x + 30, from.x + 22, ...passed.map((x) => x + 14)), zero.width - 4);
      by = { x: from.x + (out - from.x) * 1.25, y: from.y - 3 };
      bend = { x: to.x + (out - to.x) * 1.45, y: to.y + 2 };
    }
    const n = (v) => v.toFixed(1), angle = Math.atan2(bend.y - to.y, bend.x - to.x); // Pointing back along the arrow
    const [a, b] = barbs.map(([open, long], i) => { const turn = angle + (i ? open : -open); return `${n(to.x + Math.cos(turn) * long)} ${n(to.y + Math.sin(turn) * long)}`; });
    arrow.line.setAttribute('d', `M${n(from.x)} ${n(from.y)}C${n(by.x)} ${n(by.y)} ${n(bend.x)} ${n(bend.y)} ${n(to.x)} ${n(to.y)}`);
    arrow.tip.setAttribute('d', `M${a}L${n(to.x)} ${n(to.y)}L${b}`);
  };
  const drawArrow = ({ arrow }) => {
    arrow.svg.style.visibility = 'visible';
    const pull = (path, long, duration, delay) => {
      path.style.strokeDasharray = `${long} ${long + 4}`; // The gap is longer, so the round end of the line doesn't show early.
      return path.animate({ strokeDashoffset: [long + 2, 0] }, { duration, delay, fill: 'backwards', easing: 'cubic-bezier(0.4, 0, 0.3, 1)' }).finished.finally(() => { path.style.strokeDasharray = ''; });
    };
    const long = arrow.line.getTotalLength();
    pull(arrow.line, long, shaft(long), 0);
    return pull(arrow.tip, arrow.tip.getTotalLength(), head, shaft(long));
  };

  // ---- The writing ----
  // Where the pen goes for one note: every stroke, placed on the letter the browser has already laid out.
  const plan = ({ tip, words }) => {
    tip.classList.add('flat'); // Measure it straight, and tip the strokes over the same way the words are.
    const size = parseFloat(getComputedStyle(tip).fontSize);
    const box = tip.getBoundingClientRect();
    // An empty inline block stands on the line, so it shows how far below the top of a letter the line is.
    const foot = document.createElement('span');
    words[0].span.append(foot);
    range.setStart(words[0].span.firstChild, 0); range.setEnd(words[0].span.firstChild, 1);
    const down = foot.getBoundingClientRect().bottom - range.getBoundingClientRect().top;
    foot.remove();

    const lines = [];
    let far = 0;
    for (const { span, y: shift, turn } of words) {
      const word = span.getBoundingClientRect(), cos = Math.cos(turn), sin = Math.sin(turn);
      const pin = { x: word.left - box.left, y: word.top - box.top + word.height * 0.7 }; // The transform-origin in recipe.css
      [...span.textContent].forEach((letter, i) => {
        const drawn = strokes[alike[letter] ?? letter];
        if (!drawn) return;
        range.setStart(span.firstChild, i); range.setEnd(span.firstChild, i + 1);
        const at = range.getBoundingClientRect();
        for (const stroke of drawn.split('/')) {
          const n = stroke.match(/-?\d+/g).map(Number), points = [];
          let x = 0, y = 0, width = 0, long = 0;
          for (let k = 0; k < n.length; k += 3) {
            x += n[k]; y += n[k + 1]; width += n[k + 2];
            const dx = at.left - box.left + (x * size) / 1000 - pin.x, dy = at.top - box.top + down + (y * size) / 1000 - pin.y;
            const point = { x: pin.x + dx * cos - dy * sin, y: pin.y + dx * sin + dy * cos + shift * size, width: (width * size) / 1000 };
            if (points.length) long += Math.hypot(point.x - points.at(-1).x, point.y - points.at(-1).y);
            points.push({ ...point, long });
          }
          lines.push({ points, from: far, long: Math.max(long, 0.5) });
          far += Math.max(long, 0.5) + size * lift;
        }
      });
    }
    tip.classList.remove('flat');
    return { lines, far, size, box, time: Math.min(Math.max(tip.textContent.length * perLetter, shortest), longest) };
  };

  const write = (note) => new Promise((finished) => {
    const { tip } = note, { lines, far, size, box, time } = plan(note);
    const wide = tip.offsetWidth, tall = tip.offsetHeight;
    const room = Math.ceil(size * 0.6); // Tails and loops reach outside the text's box.
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), sharp = Math.max(devicePixelRatio, 2);
    canvas.width = (box.width + room * 2) * sharp;
    canvas.height = (box.height + room * 2) * sharp;
    canvas.style.cssText = `position: absolute; left: ${-room}px; top: ${-room}px; width: ${box.width + room * 2}px; height: ${box.height + room * 2}px; pointer-events: none;`;
    canvas.setAttribute('aria-hidden', 'true');
    tip.append(canvas);
    pen.scale(sharp, sharp);
    pen.translate(room, room);
    // Drawn solid, with the see-through part of the color on the whole canvas, so crossing strokes don't get darker.
    const [r, g, b, ink = 1] = getComputedStyle(tip).color.match(/[\d.]+/g).map(Number);
    pen.strokeStyle = `rgb(${r} ${g} ${b})`;
    canvas.style.opacity = ink;
    pen.lineCap = pen.lineJoin = 'round';

    let done = 0, began; // How many strokes are finished. They stay on the canvas, so only the newest one is drawn again.
    const trace = ({ points, long }, upTo) => {
      if (points.length === 1 || long < 1) { points = [points[0], { ...points.at(-1), x: points.at(-1).x + 0.01 }]; upTo = Infinity; }
      for (let i = 1; i < points.length && points[i - 1].long < upTo; i++) {
        const a = points[i - 1], b = points[i], share = b.long > upTo ? (upTo - a.long) / (b.long - a.long) : 1;
        pen.lineWidth = (a.width + b.width) / 2;
        pen.beginPath();
        pen.moveTo(a.x, a.y);
        pen.lineTo(a.x + (b.x - a.x) * share, a.y + (b.y - a.y) * share);
        pen.stroke();
      }
    };
    const step = (now) => {
      began ??= now;
      const reached = Math.min((now - began) / time, 1) * far;
      while (done < lines.length && lines[done].from + lines[done].long <= reached) trace(lines[done++], Infinity);
      if (done < lines.length && reached > lines[done].from) trace(lines[done], reached - lines[done].from);
      if (now - began < time && tip.offsetWidth === wide && tip.offsetHeight === tall) { requestAnimationFrame(step); return; }
      // Finished, or the window changed size and the words moved: the real text takes over.
      tip.classList.remove('unwritten');
      // One fades out as the other fades in, so the ink stays about as dark.
      tip.animate({ webkitTextFillColor: ['transparent', getComputedStyle(tip).color] }, { duration: swap });
      canvas.animate({ opacity: [ink, 0] }, { duration: swap }).finished.finally(() => canvas.remove());
      drawArrow(note).finally(finished);
    };
    requestAnimationFrame(step);
  });

  // ---- Start, once Caveat is here to measure ----
  const begin = (found) => {
    const notes = [...document.querySelectorAll('.why')].map((tip, i) => {
      const part = tip.closest('.part, .treat');
      return { tip, part, about: document.getElementById(tip.dataset.about) ?? tip.closest('li'), words: loosen(tip, i), arrow: makeArrow(part) };
    });
    const aimAll = () => notes.forEach(aim);
    const watch = new ResizeObserver(aimAll);
    notes.forEach(({ part }) => watch.observe(part));
    addEventListener('amounts', aimAll);
    aimAll();

    // With reduced motion, or if the font or the strokes didn't load, the notes and arrows are simply there.
    if (calm || !strokes || !found.length) { notes.forEach(({ arrow }) => { arrow.svg.style.visibility = 'visible'; }); return; }
    notes.forEach(({ tip }) => tip.classList.add('unwritten'));
    const seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      seen.unobserve(target);
      // There is only one pen, so notes that share a part are written one after another.
      const i = notes.findIndex(({ tip }) => tip === target), note = notes[i], before = notes[i - 1];
      note.written = (before?.part === note.part ? Promise.resolve(before.written) : Promise.resolve()).then(() => write(note));
    }), { threshold: 0.6 }); // Once most of it is in the window. Asking for more would leave out a note at the very end of a page.
    notes.forEach(({ tip }) => seen.observe(tip));
  };
  document.fonts.load('1em Caveat').then(begin, () => begin([]));
})();
