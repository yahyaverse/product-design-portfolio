// The last one, at the end of a recipe. Tap it to take a bite, until only crumbs are left.
// The picture is an ordinary image in the HTML. This file draws it on a canvas, cuts the bites out of it, and lets the crumbs
// fall. Any picture works, as long as the space around the food is see-through. The crumbs take their colors from it.
// The springs are from recipe.js, the sound is from sounds.js, and the rolling number is from digits.js.
// The number under it is everything that visitors have ever eaten. It is kept by eaten-counter/worker.js, on Cloudflare.

(() => {
  // ---- Settings. Sizes are shares of the food's width, unless they say pixels ----
  // What is different for each food. The HTML says which one it is, with data-food.
  //   bite    How big a mouthful is, from its middle to its edge.
  //   dough   A square in the picture that shows only the inside. The edge of a bite is painted with it, and "tint" colors it.
  //   thick   How much of the inside shows along a bite.
  //   deep    The color of crumbs from the inside, when it is different from the top. Half of the crumbs get it.
  //   lip     The shadow where the top ends and the inside begins.
  //   turn    How a new one lies: a cookie at any angle, at least this many degrees from the one before. A brownie is square,
  //           so it gets quarter turns, and then lies a few degrees off straight ("tilt"). A slice of bread has a top, so it stays
  //           upright, and every other one is mirrored instead.
  //   size, stretch   A little bigger or smaller, and a little longer or wider.
  const food = {
    cookie: { bite: 0.2, dough: { x: 0.174, y: 0.288, size: 0.074 }, thick: 0.02, lip: 'rgb(104 44 14 / 0.42)', turn: 70, size: [0.93, 1.04], stretch: [0.95, 1.05] },
    brownie: { bite: 0.225, dough: { x: 0.845, y: 0.845, size: 0.07 }, tint: 'rgb(48 20 12 / 0.5)', thick: 0.04, deep: [92, 42, 30], lip: 'rgb(48 16 8 / 0.5)', tilt: 5, size: [0.93, 1], stretch: [0.97, 1.03] },
    slice: { bite: 0.17, dough: { x: 0.36, y: 0.8, size: 0.075 }, thick: 0.014, lip: 'rgb(120 62 20 / 0.42)', upright: true, tilt: 5, size: [0.92, 1.02], stretch: [0.94, 1.06] },
  };
  const teeth = 5;                        // How many round marks a bite leaves along its edge.
  const enough = 0.07;                    // When less than this is left, the next bite takes all of it.
  const crumbs = { each: 11, size: [1.1, 3.6], fall: 1500, floor: [6, 44], most: 220 }; // Pixels. "floor" is how far under the food they land.
  const nudge = { time: 110, calm: 0.45 }; // How it moves when it is bitten: a small push that swings back.
  // No two are the same. The first is the picture as it was painted. Every new one is turned, mirrored half of the time, and
  // clearly paler or darker. "shade" goes from pale to brown, 0 is as painted, and "apart" is the least it changes each time.
  const fresh = { shade: [-0.8, 1], apart: 0.55 };
  const pause = 450;                      // Milliseconds between the last bite and one more on the counter.

  // On this computer it has a counter of its own, so trying things out doesn't change the real number.
  const counter = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:8790' : 'https://eaten.yahyazephyr.com';

  const plate = document.querySelector('.plate');
  const picture = plate?.querySelector('img');
  if (!picture) return;
  const name = plate.dataset.food, { bite, dough, tint, thick, deep, lip, turn, tilt, upright, size: sizes, stretch: stretches } = food[name];
  const some = ([from, to]) => from + Math.random() * (to - from);

  const start = () => {
    // ---- Build it: a button to bite, and what you see once it is gone ----
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'food';
    button.setAttribute('aria-label', `Take a bite of the ${name}`);
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    canvas.setAttribute('aria-hidden', 'true');
    button.append(canvas);
    const said = document.createElement('p'); // Tells screen readers how much is left.
    said.className = 'spoken';
    said.setAttribute('role', 'status');
    const ending = document.createElement('div');
    ending.className = 'eaten';
    ending.hidden = true;
    ending.innerHTML = '<button type="button">Have another</button>';
    const another = ending.querySelector('button');
    const { offsetLeft, offsetTop, offsetWidth: size, offsetHeight: tall } = picture;
    const ground = offsetTop + tall;
    // It is cut on a square board, a little bigger than the picture, so there is room to turn it.
    // "side" and "top" are the board's corner. Across is measured from the middle of the plate, so it stays right when the window changes size.
    const board = size * 1.16, side = offsetLeft + (size - board) / 2 - plate.clientWidth / 2, top = offsetTop + (tall - board) / 2;
    plate.append(button, said, ending);
    picture.hidden = true;

    // ---- What is left of it. The drawing on "whole" is the one that loses its bites ----
    // To know where there is still something to eat, it is also kept as a coarse grid of small squares: 1 is food, 0 is gone.
    const sharp = Math.min(Math.max(devicePixelRatio, 1), 2), grid = 72;
    const whole = document.createElement('canvas'), knife = whole.getContext('2d');
    whole.width = whole.height = board * sharp;
    const small = document.createElement('canvas'), scan = small.getContext('2d', { willReadFrequently: true });
    small.width = small.height = grid;
    let colors, total; // The color of every square, and how many there were before the first bite.
    let left, amount, last; // The grid now, how many squares are left, and where the last bite was.
    const middle = (i) => ({ x: ((i % grid) + 0.5) * (board / grid), y: (Math.floor(i / grid) + 0.5) * (board / grid) });
    const squares = (test) => { const found = []; for (let i = 0; i < left.length; i++) if (left[i] && test(middle(i), i)) found.push(i); return found; };
    const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const beside = (i) => [i % grid && i - 1, (i + 1) % grid && i + 1, i - grid, i + grid]; // The squares around it. Anything off the grid is not food.

    // The inside from the picture as an endless pattern. Every other copy is mirrored, so the joins don't show.
    const tile = document.createElement('canvas'), brush = tile.getContext('2d'), piece = Math.round(dough.size * size * sharp);
    tile.width = tile.height = piece * 2;
    for (const [flipX, flipY] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      brush.setTransform(flipX, 0, 0, flipY, flipX < 0 ? piece * 2 : 0, flipY < 0 ? piece * 2 : 0);
      brush.drawImage(picture, dough.x * picture.naturalWidth, dough.y * picture.naturalHeight, dough.size * picture.naturalWidth, dough.size * picture.naturalWidth, 0, 0, piece, piece);
    }
    brush.resetTransform();
    if (tint) { brush.fillStyle = tint; brush.fillRect(0, 0, piece * 2, piece * 2); }
    const inside = knife.createPattern(tile, 'repeat');
    inside.setTransform(new DOMMatrix().scale(1 / sharp));

    let angle = 0, quarters = 0, baked = 0, flip = 1; // Of the last one.
    const bake = (first) => {
      if (!first) {
        const before = baked;
        if (tilt) { if (!upright) quarters += 1 + Math.floor(Math.random() * 3); angle = quarters * 90 + some([-tilt, tilt]); } else angle += some([turn, 360 - turn]);
        do baked = some(fresh.shade); while (Math.abs(baked - before) < fresh.apart);
      }
      flip = first ? 1 : upright ? -flip : Math.random() < 0.5 ? -1 : 1;
      const grow = first ? 1 : some(sizes), stretch = first ? 1 : some(stretches);
      const place = () => {
        knife.save();
        knife.translate(board / 2, board / 2);
        knife.rotate((angle * Math.PI) / 180);
        knife.scale(grow * flip * stretch, grow / stretch);
        knife.drawImage(picture, -size / 2, -tall / 2, size, tall);
        knife.restore();
      };
      knife.setTransform(sharp, 0, 0, sharp, 0, 0);
      knife.globalCompositeOperation = 'source-over';
      knife.clearRect(0, 0, board, board);
      place();
      // Longer in the oven makes it browner, and shorter makes it paler. That colors the whole board, so then only the food is kept.
      const by = Math.abs(baked);
      knife.globalCompositeOperation = baked > 0 ? 'multiply' : 'screen';
      knife.fillStyle = baked > 0 ? `rgb(${255 - by * 48} ${255 - by * 74} ${255 - by * 84})` : `rgb(${by * 44} ${by * 36} ${by * 20})`;
      if (baked) knife.fillRect(0, 0, board, board);
      knife.globalCompositeOperation = 'destination-in';
      if (baked) place();

      scan.clearRect(0, 0, grid, grid);
      scan.drawImage(whole, 0, 0, grid, grid);
      colors = scan.getImageData(0, 0, grid, grid).data;
      left = Uint8Array.from({ length: grid * grid }, (_, i) => (colors[i * 4 + 3] > 128 ? 1 : 0));
      total = amount = left.reduce((sum, one) => sum + one, 0);
      last = { x: board * 0.81, y: board * 0.29 };
    };

    // ---- Bite ----
    // A mouth can only start at the edge, so a bite begins at the edge closest to your finger and goes inward from there.
    const mouth = (tap) => {
      const reach = bite * size;
      const edges = squares((_, i) => beside(i).some((j) => !left[j]));
      const edge = middle(edges.reduce((best, i) => (far(middle(i), tap) < far(middle(best), tap) ? i : best)));
      const near = squares((spot) => far(spot, edge) < reach * 1.6).map(middle);
      const heart = { x: near.reduce((sum, { x }) => sum + x, 0) / near.length, y: near.reduce((sum, { y }) => sum + y, 0) / near.length };
      const way = Math.atan2(heart.y - edge.y, heart.x - edge.x);
      const at = { x: edge.x + Math.cos(way) * reach * 0.3, y: edge.y + Math.sin(way) * reach * 0.3 };
      const marks = [{ ...at, r: reach * 0.84 }];
      for (let i = 0; i < teeth; i++) {
        const turn = way + ((i - (teeth - 1) / 2) / (teeth - 1)) * 2.9 + (Math.random() - 0.5) * 0.12, out = reach * (0.7 + Math.random() * 0.06);
        marks.push({ x: at.x + Math.cos(turn) * out, y: at.y + Math.sin(turn) * out, r: reach * (0.31 + Math.random() * 0.05), soft: 0.4 + Math.random() * 1.1 });
      }
      return { at, way, marks };
    };
    const cut = (marks, grow) => {
      knife.beginPath();
      for (const { x, y, r, soft = 1 } of marks) { knife.moveTo(x + r + grow * soft, y); knife.arc(x, y, r + grow * soft, 0, Math.PI * 2); }
      knife.fill();
    };
    // Small bumps all along a mark, "out" from its edge, so it crumbles instead of looking drawn.
    const rough = (marks, out, big) => marks.flatMap(({ x, y, r }) => Array.from({ length: 34 }, () => {
      const turn = Math.random() * 6.283, far = r + size * some(out);
      return { x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far, r: size * some(big) };
    }));
    const eat = (tap) => {
      const { at, way, marks } = mouth(tap);
      const gone = squares((spot) => marks.some((mark) => far(spot, mark) < mark.r));
      // The soft middle shows along the edge first, and then the bite itself is cut out.
      knife.globalCompositeOperation = 'source-atop';
      const bumps = rough(marks, [thick * 0.6, thick + 0.004], [0.004, 0.011]);
      knife.fillStyle = lip; cut(marks, size * (thick + 0.006)); cut(bumps, size * 0.006);
      knife.fillStyle = inside; knife.globalAlpha = 0.9; cut(marks, size * thick); cut(bumps, 0); // A little see-through, so chocolate still shows.
      knife.globalAlpha = 1;
      knife.globalCompositeOperation = 'destination-out';
      knife.fillStyle = '#000'; cut(marks, 0); cut(rough(marks, [-0.004, 0.003], [0.003, 0.008]), 0); // Any solid color cuts all the way through.
      for (const i of gone) left[i] = 0;
      amount -= gone.length;
      last = at;
      gone.push(...loose());
      tidy();
      if (amount < total * enough) { gone.push(...squares(() => true)); left.fill(0); amount = 0; knife.clearRect(0, 0, board, board); }
      return { gone, way };
    };
    // A bite can cut it in two. A small piece that has come loose falls off as crumbs.
    const loose = () => {
      const seen = new Uint8Array(left.length), pieces = [];
      for (let i = 0; i < left.length; i++) {
        if (!left[i] || seen[i]) continue;
        const piece = [i];
        seen[i] = 1;
        for (const at of piece) for (const j of beside(at)) if (left[j] && !seen[j]) { seen[j] = 1; piece.push(j); } // The list grows while it is being read.
        pieces.push(piece);
      }
      const fell = pieces.sort((a, b) => b.length - a.length).slice(1).filter((piece) => piece.length < total * 0.12).flat();
      for (const i of fell) left[i] = 0;
      amount -= fell.length;
      return fell;
    };
    // Keeps only what is close to a square that is still there. That clears the loose pieces, and slivers too thin for the grid.
    const tidy = () => {
      knife.globalCompositeOperation = 'destination-in';
      cut(squares(() => true).map((i) => ({ ...middle(i), r: (board / grid) * 1.4 })), 0);
    };

    // ---- Crumbs. They stay where they land, even when you take another one ----
    let bits = [];
    const crumble = (gone, way) => {
      const many = Math.min(gone.length, crumbs.each + Math.round(Math.random() * 4));
      for (let k = 0; k < many; k++) {
        const i = gone[Math.floor(Math.random() * gone.length)], { x, y } = middle(i), big = some(crumbs.size) * (Math.random() < 0.15 ? 1.5 : 1);
        const depth = Math.random(), [r, g, b] = deep && Math.random() < 0.5 ? deep.map((c) => c * some([0.8, 1.2])) : colors.slice(i * 4, i * 4 + 3);
        const bit = {
          x: x + side, y: y + top, floor: ground + crumbs.floor[0] + depth * (crumbs.floor[1] - crumbs.floor[0]),
          dx: -Math.cos(way) * some([10, 90]) + some([-70, 70]), dy: -Math.sin(way) * 40 - some([20, 190]),
          turn: Math.random() * 6.3, spin: some([-9, 9]), color: `rgb(${r} ${g} ${b})`, dark: `rgb(${r * 0.62} ${g * 0.5} ${b * 0.42})`,
          corners: Array.from({ length: 6 }, (_, c) => { const a = (c / 6) * 6.283 + Math.random() * 0.6, out = big * (0.7 + depth * 0.4) * some([0.65, 1.15]); return [Math.cos(a) * out, Math.sin(a) * out * 0.85]; }),
        };
        if (calm.matches) { const time = Math.sqrt((2 * Math.max(bit.floor - bit.y, 0)) / crumbs.fall); bit.x = Math.min(Math.max(bit.x + bit.dx * time, 6 - width / 2), width / 2 - 6); bit.y = bit.floor; bit.still = true; }
        bits.push(bit);
      }
      bits = bits.slice(-crumbs.most);
    };
    const drop = (bit, seconds) => {
      bit.dy += crumbs.fall * seconds;
      bit.x += bit.dx * seconds;
      bit.y += bit.dy * seconds;
      bit.turn += bit.spin * seconds;
      if (Math.abs(bit.x) > width / 2 - 6 && bit.x * bit.dx > 0) bit.dx *= -0.6; // Back from the edge of the plate.
      if (bit.y < bit.floor || bit.dy < 0) return;
      bit.y = bit.floor;
      if (bit.dy < 160) { bit.still = true; return; }
      bit.dy *= -0.24; bit.dx *= 0.45; bit.spin *= 0.4; // One small bounce.
    };

    // ---- Draw ----
    const push = { x: { at: 0, speed: 0 }, y: { at: 0, speed: 0 }, turn: { at: 0, speed: 0 }, grow: { at: 1, speed: 0 } };
    let pressed = false, running = false, before = 0, width, height;
    const paint = () => {
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      pen.clearRect(0, 0, width, height);
      pen.translate(width / 2, 0);
      if (amount) {
        pen.save();
        pen.translate(side + board / 2 + push.x.at, top + board / 2 + push.y.at);
        pen.rotate(push.turn.at);
        pen.scale(push.grow.at, push.grow.at);
        pen.globalAlpha = Math.min(Math.max((push.grow.at - 0.8) / 0.15, 0), 1); // A new one fades in as it grows.
        pen.drawImage(whole, -board / 2, -board / 2, board, board);
        pen.restore();
      }
      for (const { x, y, turn, corners, color, dark } of bits) {
        pen.save();
        pen.translate(x, y);
        for (const [fill, dx, dy] of [[dark, 0.5, 0.7], [color, 0, 0]]) { // The dark side first, showing a little at the bottom right.
          pen.save();
          pen.translate(dx, dy);
          pen.rotate(turn);
          pen.fillStyle = fill;
          pen.beginPath();
          corners.forEach(([cx, cy]) => pen.lineTo(cx, cy));
          pen.fill();
          pen.restore();
        }
        pen.restore();
      }
    };
    const frame = (time) => {
      const passed = Math.min(Math.max(time - before, 1), 50);
      before = time;
      running = false;
      for (const [name, thing] of Object.entries(push)) {
        const to = name === 'grow' ? (pressed ? 0.975 : 1) : 0;
        if (calm.matches) { settle(thing, to); continue; }
        spring(thing, to, nudge, passed);
        if (Math.abs(thing.at - to) < 0.0006 && Math.abs(thing.speed) < 0.00002) settle(thing, to); else running = true;
      }
      for (const bit of bits) if (!bit.still) { drop(bit, passed / 1000); running = true; }
      paint();
      if (running) requestAnimationFrame(frame);
    };
    const go = () => { if (running) return; running = true; before = performance.now(); requestAnimationFrame(frame); };

    // ---- Eat ----
    // The number of everyone. If the counter can't be reached, it isn't there, and you can still eat.
    const everyone = document.createElement('p');
    everyone.className = 'everyone';
    plate.after(everyone);
    let eaten, roll;
    const showEaten = (number) => {
      if (eaten >= number) return; // Never backwards, when answers arrive in a different order.
      if (!roll) { everyone.innerHTML = '<b></b><span></span>'; roll = rollingNumber(everyone.firstChild); }
      eaten = number;
      roll(String(eaten), 1);
      everyone.lastChild.textContent = `${name}${eaten === 1 ? '' : 's'} eaten so far`;
    };
    const ask = (method) => fetch(`${counter}/${name}`, { method, keepalive: true }).then((answer) => (answer.ok ? answer.json() : {})).then((answer) => { if ('eaten' in answer) showEaten(answer.eaten); }, () => {});
    ask('GET');
    button.addEventListener('pointerdown', () => { if (amount) { pressed = true; go(); } });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, () => { if (pressed) { pressed = false; go(); } });
    button.addEventListener('click', (event) => {
      if (!amount) return;
      plate.parentElement.classList.add('bitten'); // The note has done its job.
      // The keyboard has no finger, so it keeps eating from the last bite.
      const box = canvas.getBoundingClientRect();
      const tap = event.detail === 0 ? last : { x: event.clientX - box.left - box.width / 2 - side, y: event.clientY - box.top - top };
      const { gone, way } = eat(tap);
      crumble(gone, way);
      push.x.speed += Math.cos(way) * 0.12;
      push.y.speed += Math.sin(way) * 0.12;
      push.turn.speed += (Math.random() - 0.5) * 0.0012;
      window.sounds?.play(`bite ${name}`);
      go();
      if (amount) { said.textContent = `About ${Math.max(Math.round((amount / total) * 10), 1) * 10}% left`; return; }

      const keyboard = event.detail === 0;
      button.disabled = true;
      setTimeout(() => {
        ending.hidden = false;
        if (keyboard) another.focus();
        if (roll) showEaten(eaten + 1); // Right away. The answer has the ones other people finished in the meantime.
        said.textContent = `All gone.${roll ? ` ${eaten} ${name}${eaten === 1 ? '' : 's'} eaten so far.` : ''}`;
        ask('POST');
      }, calm.matches ? 0 : pause);
    });
    another.addEventListener('click', (event) => {
      ending.hidden = true;
      button.disabled = false;
      if (event.detail === 0) button.focus();
      bake();
      said.textContent = `A new ${name}`;
      if (!calm.matches) { push.grow.at = 0.8; push.grow.speed = 0; }
      window.sounds?.play('start');
      go();
    });

    bake(true);
    new ResizeObserver(() => {
      width = plate.clientWidth;
      height = plate.clientHeight;
      canvas.width = width * sharp;
      canvas.height = height * sharp;
      paint();
    }).observe(plate);
  };
  if (picture.complete && picture.naturalWidth) start(); else picture.addEventListener('load', start, { once: true });
})();
