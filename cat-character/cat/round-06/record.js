// Plays one trip up and back on the real page with a steady clock and writes down every frame, for the canvas boards.
addEventListener('load', async () => {
  await document.fonts.ready; window.requestAnimationFrame = () => 0;
  let seed = 11; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const svg = document.querySelector('.cat'), [path, face] = svg.children, word = [...document.getElementById('shelf').children], D = CAT_CLIPS;
  const num = (s) => s.match(/-?[\d.]+/g).map(Number), until = (ok) => { let g = 0; while (!ok() && g++ < 6000) cat.tick(1 / 60); };
  const read = (rows, f) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] <= f) i++; const [a, b] = [rows[i], rows[i + 1]], u = Math.min(1, (f - a[0]) / (b[0] - a[0])); return [1, 2].map((k) => a[k] + (b[k] - a[k]) * u); };
  const out = { edge: cat.geo.edge, top: cat.geo.top, low: cat.geo.low, xs: word.map((s) => [s.textContent, s.offsetLeft, s.offsetWidth]), frames: [] };
  const film = (stop) => { for (let n = 0; n < 1500; n++) {
    cat.tick(1 / 60); const st = cat.step; if (stop(st)) break;
    const e = face.children[0], [x, y, sx] = num(svg.style.transform), one = { clip: st.clip, dir: Math.sign(sx), at: [x, y], rings: path.getAttribute('d').split('Z').filter(Boolean).map((r) => r.slice(1).split('C').map((q) => q.trim().split(' ').slice(-2).map(Number))),
      face: num(face.getAttribute('transform')), eye: [e.children[0].getAttribute('d'), e.children[0].getAttribute('fill') === 'none' ? 1 : 0, +e.children[1].getAttribute('cx'), +e.children[1].getAttribute('cy')] };
    if (/^leap/.test(st.clip)) { const fly = cat.flight(st.clip); if (st.t > fly.real[1] && st.t < fly.real[2]) { const [mx, my] = read(D.clips[st.clip].mass, fly.clip(st.t) * 60); one.balance = [x + one.dir * (mx - 126) * D.scale, y + (my - 200) * D.scale]; one.air = (st.t - fly.real[1]) / fly.air; } }
    out.frames.push(one);
  } };
  until(() => cat.step.bed); cat.setPace('rarely');
  cat.do('travel'); until(() => cat.step.clip === 'rouse' && cat.step.t > 1.3); film((s) => /look|wash/.test(s.clip) && s.t > .5);
  until(() => cat.step.bed); cat.do('travel'); until(() => cat.step.clip === 'turn'); film((s) => /look|wash/.test(s.clip) && s.t > .6);
  const p = document.createElement('script'); p.type = 'text/plain'; p.id = 'REC'; p.textContent = JSON.stringify(out); document.body.append(p);
});
