// This JavaScript runs on your computer, not in a visitor's browser.
// It copies the finished website into dist/ for the hosting service.
import { cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const outputDirectory = resolve(projectRoot, 'dist');
const websiteFiles = ['index.html', 'building.html', 'black-cat.html', 'neocb.html', 'styles.css', 'case-study.css', 'moving-letters.js', 'page-fade.js', 'black-cat', 'assets'];

await mkdir(outputDirectory, { recursive: true });
for (const file of websiteFiles) {
  await cp(resolve(projectRoot, file), resolve(outputDirectory, file), {
    recursive: true,
  });
}
console.log('Built the website in dist/.');
