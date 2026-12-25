// Writes the pen strokes for the three notes in ../hint.js, in Caveat, as Tegaki would write them by hand.
//
//   npm pack tegaki && tar xzf tegaki-*.tgz        somewhere outside this project
//   node hint.mjs path/to/package                  prints the lines to paste into NOTES
//
// Caveat comes with Tegaki, already turned into strokes. Only these words are kept, so the page has no library or font to load.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const NOTES = { pick: ['you can', 'pick me up'], letters: ['grab a letter', 'to play with me'], pet: ['rub my head', 'for purrs'] };
const dist = resolve(process.argv[2], 'dist'), cli = await readFile(`${dist}/cli.mjs`, 'utf8');          // its command line has everything needed, but doesn't share it
await writeFile(`${dist}/lib.mjs`, `${cli.slice(0, cli.indexOf('main().catch('))}\nexport { textToSvg, loadBundle, loadShaper };\n`);
const { textToSvg, loadBundle, loadShaper } = await import(pathToFileURL(`${dist}/lib.mjs`)), font = await loadBundle('caveat'), shaper = await loadShaper(font);

for (const [name, texts] of Object.entries(NOTES)) {
  const lines = texts.map((text) => {
    let strokes; textToSvg(text, font, { fontSize: 100, mode: 'once', smoothing: true, segmentSize: 3, pressure: 1, shaper, plugins: [{ name: 'read', timing: (c) => { strokes = c.strokes; } }] });
    return { text, strokes: strokes.map((s) => ({ word: text.slice(0, s.entry.graphemeIndex).split(' ').length - 1, char: s.entry.char, points: s.path.points })) };
  });
  // From the left edge of its line and up from the baseline, in tenths, each number as the step from the point before
  const foot = Math.max(...lines.flatMap((l) => l.strokes).filter((s) => 'oan'.includes(s.char)).flatMap((s) => s.points.map((p) => p.y)));
  console.log(`    ${name}: [`);
  lines.forEach(({ text, strokes }, row) => {
    const left = Math.min(...strokes.flatMap((s) => s.points.map((p) => p.x)));
    text.split(' ').forEach((word, w) => {
      const packed = strokes.filter((s) => s.word === w).map(({ points }) => {
        let before = [0, 0, 0], line = '';
        for (const p of points) { const now = [p.x - left, p.y - foot, p.width].map((v) => Math.round(v * 10)); now.forEach((v, i) => { const step = v - before[i]; line += (line && step >= 0 ? ' ' : '') + step; }); before = now; }
        return line;
      });
      console.log(`      [${row}, '${packed.join('/')}'],          // ${word}`);
    });
  });
  console.log('    ],');
}
