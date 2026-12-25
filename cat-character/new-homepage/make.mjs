// Builds a copy of the homepage with a panel for testing the cat. The site's own files are only read, never changed.
// The cat itself lives in black-cat/home-cat.js and its styles in section 8 of styles.css.
// Run: node cat-character/new-homepage/make.mjs <output folder>        (add --share for the private preview link)
import { readFile, writeFile, cp, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), site = resolve(here, '../..'), out = resolve(process.argv[2]);
let html = await readFile(resolve(site, 'index.html'), 'utf8');
const edit = (from, to) => { if (html.split(from).length !== 2) throw new Error(`Expected exactly one: ${from}`); html = html.replace(from, () => to); };

edit('  </head>', '    <link rel="stylesheet" href="test-panel.css">\n  </head>');
edit('  </body>', (await readFile(resolve(here, 'test-panel.html'), 'utf8')) + '  </body>');
if (process.argv.includes('--share')) {        // links go to the live site, and every visit starts from the puddle
  html = html.replace(/href="([a-z-]+)(?<!index)\.html/g, 'href="https://yahyazephyr.com/$1.html').replace('href="index.html"', 'href="#"');
  edit('<title>Yahya Zephyr, Designer</title>', `<title>Homepage with cat</title>
    <meta name="claude:search" content="A trial of a minimal portfolio homepage with a small black cat living on it. The cat rises from a puddle on top of a project card, steals the last letter of a heading and puts it back, naps with its tail over the card's edge, and leaps between two cards. A small panel makes it do each move and tunes the jump.">`);
  edit('    <script src="black-cat/cat-clips.js"', "    <script>try { sessionStorage.removeItem('cat-is-here'); } catch {}</script>\n    <script src=\"black-cat/cat-clips.js\"");
}
await mkdir(out, { recursive: true });
await writeFile(resolve(out, 'index.html'), html);
for (const f of ['styles.css', 'black-cat/cat-clips.js', 'black-cat/home-cat.js', 'black-cat/stills/icon.svg', 'assets/mark.svg', 'assets/favicon.svg', 'assets/favicon.ico', 'assets/apple-touch-icon.png']) await cp(resolve(site, f), resolve(out, f));
for (const f of ['test-panel.css', 'test-panel.js']) await cp(resolve(here, f), resolve(out, f));
