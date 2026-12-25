// Makes ../pen-strokes.js: how a hand writes each letter of Caveat, worked out by Tegaki (tegaki.ink).
// tips.js uses it to write the tips. Run this again only to add more characters.
//
//   npm pack tegaki@1.1.0 && tar xzf tegaki-*.tgz          somewhere outside this project
//   node recipes/draw/strokes.mjs path/to/package          writes ../pen-strokes.js
//
// The font next to it, caveat.woff2, is the same Caveat cut down to the same characters, with fonttools:
//   pyftsubset path/to/package/fonts/caveat/caveat.ttf --unicodes=20-7E,B0,BC-BE,E9,F1,2013,2019,201C,201D --layout-features=kern
//     --flavor=woff2 --output-file=recipes/caveat.woff2
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Every plain character. Tegaki has no strokes for a few of them, such as brackets, and tips.js copes with that.
const letters = Array.from({ length: 0x7e - 0x20 }, (_, i) => String.fromCharCode(0x21 + i));

// Tegaki's command line has everything needed, but doesn't share it.
const dist = resolve(process.argv[2], 'dist'), cli = await readFile(`${dist}/cli.mjs`, 'utf8');
await writeFile(`${dist}/lib.mjs`, `${cli.slice(0, cli.indexOf('main().catch('))}\nexport { textToSvg, loadBundle, loadShaper };\n`);
const { textToSvg, loadBundle, loadShaper } = await import(pathToFileURL(`${dist}/lib.mjs`));
const font = await loadBundle('caveat'), shaper = await loadShaper(font);

const lines = [], missing = [];
for (const letter of letters) {
  let strokes = [];
  textToSvg(letter, font, { fontSize: 100, mode: 'once', smoothing: true, segmentSize: 7, pressure: 1, shaper, plugins: [{ name: 'read', timing: (c) => { strokes = c.strokes; } }] });
  if (!strokes.length) { missing.push(letter); continue; }
  // Every point is x, y and the width of the pen, in thousandths of the letter size, as the step from the point before.
  // x starts at the left of the letter, and y at the line it stands on.
  const packed = strokes.map(({ path, place }) => {
    let before = [0, 0, 0], line = '';
    for (const p of path.points) {
      const now = [p.x - place.x, p.y - place.y - place.ascender * place.scale, p.width].map((v) => Math.round(v * 10));
      now.forEach((v, i) => { const step = v - before[i]; line += (line && step >= 0 ? ' ' : '') + step; });
      before = now;
    }
    return line;
  });
  lines.push(`  ${JSON.stringify(letter)}: '${packed.join('/')}',`);
}
await writeFile(new URL('../pen-strokes.js', import.meta.url), `// How a hand writes each letter of Caveat: the strokes in order, split by a slash. Made by draw/strokes.mjs, so don't edit it here.
// Caveat: copyright 2014 The Caveat Project Authors (https://github.com/googlefonts/caveat), SIL Open Font License 1.1.
// Turned into strokes by Tegaki: copyright Gokhan Kurt (https://github.com/gkurt/tegaki), MIT License.
window.PEN_STROKES = {
${lines.join('\n')}
};
`);
console.log(`${lines.length} letters`, missing.length ? `missing: ${missing.join(' ')}` : '');
