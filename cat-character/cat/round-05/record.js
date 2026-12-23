// Plays one climb on the real page with a steady clock and writes down every frame, for the canvas board.
addEventListener('load', async () => {
  await document.fonts.ready; window.requestAnimationFrame = () => 0;
  let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const svg = document.querySelector('.cat'), [path, face] = svg.children, cords = [...document.querySelectorAll('.cords path')], word = [...document.getElementById('shelf').children];
  cat.setPace('rarely'); cat.do('thief'); let guard = 0; while (cat.step.clip !== 'rouse' || cat.step.t < 1.3) { cat.tick(1 / 60); if (guard++ > 900) break; }
  const out = { edge: cat.geo.edge, top: cat.geo.top, low: cat.geo.low, xs: word.map((s) => [s.textContent, s.offsetLeft, s.offsetWidth]), base: word[0].offsetTop, frames: [] };
  const num = (s) => s.match(/-?[\d.]+/g).map(Number);
  for (let n = 0; n < 60 * 20; n++) {
    cat.tick(1 / 60); const st = cat.step; if (st.clip === 'steal' && st.t > .35) break;
    out.frames.push({ clip: st.clip, rings: path.getAttribute('d').split('Z').filter(Boolean).map((r) => r.slice(1).split('C').map((q) => q.trim().split(' ').slice(-2).map(Number))), at: num(svg.style.transform).slice(0, 2),
      face: num(face.getAttribute('transform')), eye: [face.children[0].children[0].getAttribute('d'), face.children[0].children[0].getAttribute('fill') === 'none' ? 1 : 0, +face.children[0].children[1].getAttribute('cx'), +face.children[0].children[1].getAttribute('cy')],
      cords: cords.map((c) => c.getAttribute('d')), dy: word.map((s) => (s.style.transform ? num(s.style.transform)[1] : 0)) });
  }
  const p = document.createElement('script'); p.type = 'text/plain'; p.id = 'REC'; p.textContent = JSON.stringify(out); document.body.append(p);
});
