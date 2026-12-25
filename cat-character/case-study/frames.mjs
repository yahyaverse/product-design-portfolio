// Still pictures of today's cat for the case study: the letter theft, and what each live figure shows before its script runs.
// Run after stills.py, and again whenever the cat's motion is re-baked:  node cat-character/case-study/frames.mjs
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const at = (p) => new URL(p, new URL('../../black-cat/', import.meta.url));
for (const f of ['cat.js', 'cat-clips.js']) copyFileSync(new URL(`../homepage/${f}`, import.meta.url), at(f));
globalThis.window = globalThis;
for (const f of ['cat-clips.js', 'old-walk.js', 'draw.js']) vm.runInThisContext(readFileSync(at(f), 'utf8'));
const { DATA, SCALE, FACES, cat, read } = CatDraw, LINE = '#c9cac7', U = 1 / SCALE;
const save = (name, box, inner) => writeFileSync(at(`stills/${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${inner}</svg>`);
const line = (x0, x1, y = 200.5, w = 1.4) => `<path d="M${x0} ${y}H${x1}" stroke="${LINE}" stroke-width="${w}"/>`;

save('puddle', '-58 -2 368 230', line(-58, 310, 200.5, 1.6) + cat('rise', 186));
save('moods', '26 10 160 104', cat('sit', 0, FACES.curious));
save('icon', '66 24 180 180', cat('sit', 0));
save('asleep', '0 102 240 160', cat('sleep', 0));
save('tail', '-58 0 368 285.2', line(-58, 310, 200.5, 1.6) + cat('sleep', 0));
save('walk-old', '0 -10 270 226', line(0, 270, 200.6, 2) + `<g transform="translate(8 0)"><path fill="#0b0b0b" d="${OLD_WALK[6][0]}"/>${OLD_WALK[6][1]}</g>`);
save('walk-new', '0 -10 270 226', line(0, 270, 200.6, 2) + `<g transform="translate(8 0)">${cat('walk', 12)}</g>`);
save('jump', '20 -24 280 214', line(20, 300, 176.5, 1) + line(20, 300, 80.5, 1) + `<g transform="translate(208 176) scale(${SCALE}) translate(-126 -200)">${cat('sit', 0)}</g>`);

// The end of the word sits on the line to the left of the cat, as it does on the page.
const font = `font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif" font-weight="500" font-size="${(22 * U).toFixed(1)}" fill="#0b0b0b"`;
const edge = 126 - DATA.ledge * U, base = 200 - 8 * U, wide = 11.4 * U;
[.6, 1.02, 2.34, 2.56, 3.62, 4.2].forEach((t, i) => {
  const [x, y, r] = read(DATA.letter.steal, t * 60), cx = edge - wide / 2, cy = base - 6 * U;
  const s = `<g transform="translate(${(cx + x * U).toFixed(1)} ${(cy + y * U).toFixed(1)}) rotate(${r.toFixed(1)})"><text ${font} text-anchor="middle" y="${(6 * U).toFixed(1)}" stroke="#f6f6f6" stroke-width="${x ? 5 : 0}" paint-order="stroke">s</text></g>`;
  save(`theft-${i + 1}`, '-24 -10 300 226', line(-24, 276, 200.6, 2) + `<text ${font} text-anchor="end" x="${(edge - wide).toFixed(1)}" y="${base.toFixed(1)}">ct</text>` + cat('steal', t * 60) + s);
});
console.log('Updated the case study stills.');
