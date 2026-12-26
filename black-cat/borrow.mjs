// Runs on your computer, not in the browser: node black-cat/borrow.mjs
// It gathers the drawings the homepage cat needs into two files, so the page doesn't wait for all of them:
//   cat-first.js  what he needs to get up and stretch. The page loads this one straight away.
//   cat-more.js   everything else. home-cat.js fetches it once the page has loaded and he is already up.
// Most drawings come from cat-clips.js, which the case study uses too. The newer ones come from Kengo's own page (cat-toy/).
import { readFile, writeFile } from 'node:fs/promises';

const FIRST = ['sleep', 'rouse', 'rise', 'bow', 'sit'];
const MORE = ['stir', 'doze', 'look', 'read', 'wash', 'steal', 'giveback', 'walk', 'slink', 'creep', 'turn', 'turn2', 'setoff', 'sitdown', 'keen', 'push', 'swat'];
// Leaping between two cards isn't used now. If he gets a second card again, add 'leapup' and 'leapdown' to MORE.

const FROM_KENGO = {      // the name here: the name on Kengo's page
  bow: 'stretch', keen: 'keen0', push: 'pat0', swat: 'bat0',                       // stretching, and knocking the letter off
  turn: 'turn', turn2: 'turn2', setoff: 'setoff', sitdown: 'sitdown',              // every foot stays put until it steps
};
const FAR_SIDE = { sleep: 'sleep', stir: 'stir', sit: 'sit', look: 'look', read: 'sit' };      // only the legs behind the body, so one move can melt into the next

const open = async (path) => { const window = {}; new Function('window', await readFile(new URL(path, import.meta.url), 'utf8'))(window); return window.CAT_CLIPS; };
const [{ clips, ...settings }, { clips: kengo }] = await Promise.all([open('cat-clips.js'), open('../cat-toy/cat-clips.js')]);
const gather = (names) => Object.fromEntries(names.map((name) => {
  if (FROM_KENGO[name]) { const { frames, near, far, eyes } = kengo[FROM_KENGO[name]]; return [name, { frames, near, far, eyes }]; }
  return [name, FAR_SIDE[name] ? { ...clips[name], far: kengo[FAR_SIDE[name]].far } : clips[name]];
}));
const note = "// The homepage cat's drawings, gathered by black-cat/borrow.mjs. Don't edit by hand.\n";
await writeFile(new URL('cat-first.js', import.meta.url), `${note}window.CAT_CLIPS = ${JSON.stringify({ ...settings, clips: gather(FIRST) })};\n`);
await writeFile(new URL('cat-more.js', import.meta.url), `${note}window.CAT_CLIPS.more = ${JSON.stringify(gather(MORE))};\n`);
