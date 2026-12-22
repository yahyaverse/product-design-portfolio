// This JavaScript runs on your computer, not in a visitor's browser.
// It locks neocb-draft.html with a password and writes the result to neocb.html.
// The repository is public, so only the locked copy is ever committed.
//
//   npm run lock -- path/to/password.txt
import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes, webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => readFile(resolve(root, file), 'utf8');

const passwordFile = process.argv[2];
if (!passwordFile) throw new Error('Say where the password is: npm run lock -- path/to/password.txt');
const password = (await readFile(passwordFile, 'utf8')).trim();
// Anyone can download the locked page and guess for as long as they like, so short passwords won't do.
if (password.length < 16) throw new Error('Use a password of at least 16 characters.');

// 1. Gather everything the page needs into one bundle, with the pictures written into the HTML.
const draft = await read('neocb-draft.html');
const between = (from, to) => {
  const start = draft.indexOf(from), end = draft.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`Could not find ${from} in the draft.`);
  return draft.slice(start, end + to.length);
};
let html = between('<nav class="contents"', '</nav>') + between('<main', '</main>');
html = html.replace(/<!--[\s\S]*?-->/g, '');
for (const [, file] of html.matchAll(/src="(neocb\/[^"]+\.webp)"/g)) {
  const picture = await readFile(resolve(root, file));
  html = html.replace(`src="${file}"`, `src="data:image/webp;base64,${picture.toString('base64')}"`);
}
if (/(src|href)="neocb\//.test(html)) throw new Error('A file in neocb/ was not added to the bundle.');
const bundle = JSON.stringify({ html, css: await read('neocb/neocb.css'), js: await read('neocb/figures.js') });

// 2. Turn the password into a key slowly, so guessing is slow too, then lock the bundle with it.
const rounds = 600000;
const salt = randomBytes(16), iv = randomBytes(12);
const secret = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await webcrypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, secret, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = Buffer.from(await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(bundle)));

// 3. Put the locked bundle in the page that asks for the password.
const locked = JSON.stringify({ rounds, salt: salt.toString('base64'), iv: iv.toString('base64'), data: data.toString('base64') });
const page = await read('scripts/locked-page.html');
await writeFile(resolve(root, 'neocb.html'), page.replace('LOCKED_BUNDLE', () => locked));
console.log(`Locked the case study in neocb.html (${Math.round(locked.length / 1024)} KB).`);
