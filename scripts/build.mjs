// This JavaScript runs on your computer, not in a visitor's browser.
// It copies the finished website into dist/ for the hosting service.
import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve } from 'node:path';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const outputDirectory = resolve(projectRoot, 'dist');

// Only what is listed here goes online. For now that is the homepage and the recipes.
// Hidden: building.html, black-cat.html and neocb.html. docs/hidden-homepage-parts.html explains how to bring them back.
const websiteFiles = [
  'index.html', 'styles.css', 'assets',
  'black-cat/cat-first.js', 'black-cat/cat-more.js', 'black-cat/home-cat.js', // The cat on the homepage.
  'recipes', 'case-study.css',                       // The recipes are built on the case study styles.
];
const notNeeded = ['recipes/draw', 'recipes/drawings/cookie-section.svg', 'recipes/drawings/dough-flat.svg', 'recipes/drawings/dough-rough.svg', 'recipes/drawings/dough-smooth.svg'];

// Start with an empty folder, so a page that was hidden doesn't stay behind.
await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });
for (const file of websiteFiles) {
  await cp(resolve(projectRoot, file), resolve(outputDirectory, file), {
    recursive: true,
    filter: (source) => !notNeeded.includes(relative(projectRoot, source)) && !source.endsWith('.DS_Store'),
  });
}

// Check it: every link and file on these pages has to be in the folder. If one isn't, the site is not published.
const online = new Set((await readdir(outputDirectory, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => relative(outputDirectory, join(entry.parentPath ?? entry.path, entry.name))));
for (const page of [...online].filter((file) => file.endsWith('.html'))) {
  const html = (await readFile(resolve(outputDirectory, page), 'utf8')).replace(/<!--[\s\S]*?-->/g, '');
  const links = [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map(([, link]) => link);
  for (const [, set] of html.matchAll(/srcset="([^"]+)"/g)) links.push(...set.split(',').map((one) => one.trim().split(' ')[0]));
  for (const link of links) {
    if (/^(https?|mailto):/.test(link)) continue;
    const file = join(dirname(page), link.endsWith('/') ? `${link}index.html` : link);
    if (!online.has(file)) throw new Error(`${page} links to ${link}, which is not published.`);
  }
}
console.log(`Built the website in dist/: ${online.size} files.`);
