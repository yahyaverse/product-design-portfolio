// Runs on your computer, not in the browser: node black-cat/borrow.mjs
// Kengo's own page (cat-toy/) has newer moves than the homepage. This copies the ones the homepage uses into cat-play.js.
import { readFile, writeFile } from 'node:fs/promises';

const MOVES = {      // the name here: the name on Kengo's page
  bow: 'stretch', keen: 'keen0', push: 'pat0', swat: 'bat0',                       // stretching, and knocking the letter off
  turn: 'turn', turn2: 'turn2', setoff: 'setoff', sitdown: 'sitdown',              // every foot stays put until it steps
};
const FAR_SIDE = { sleep: 'sleep', stir: 'stir', sit: 'sit', look: 'look', read: 'sit' };      // only the legs behind the body, so one move can melt into the next

const window = {};
new Function('window', await readFile(new URL('../cat-toy/cat-clips.js', import.meta.url), 'utf8'))(window);
const from = window.CAT_CLIPS.clips;
const moves = Object.fromEntries(Object.entries(MOVES).map(([here, there]) => {
  const { frames, near, far, eyes } = from[there];
  return [here, { frames, near, far, eyes }];
}));
const farSide = Object.fromEntries(Object.entries(FAR_SIDE).map(([here, there]) => [here, from[there].far]));
await writeFile(new URL('cat-play.js', import.meta.url), `// More of the cat's motion, copied from Kengo's page by black-cat/borrow.mjs. Don't edit by hand.
Object.assign(window.CAT_CLIPS.clips, ${JSON.stringify(moves)});
for (const [name, far] of Object.entries(${JSON.stringify(farSide)})) window.CAT_CLIPS.clips[name].far = far;
`);
