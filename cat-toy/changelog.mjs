// Makes the change log page, kengo.ca/changelog, out of CHANGELOG.md. "npx wrangler deploy" runs it, so the page always says what the file says.
// To see it by itself: node changelog.mjs somewhere/changelog.html
//
// In CHANGELOG.md, an entry is a heading "## What changed — 2026-12-24" and a list under it. Everything above the first entry stays off the page.
import { readFileSync, writeFileSync } from 'node:fs';

const from = new URL('./CHANGELOG.md', import.meta.url), to = process.argv[2]; if (!to) throw new Error('Where should the page go? node changelog.mjs somewhere/changelog.html');

// ---- Read the file ----
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const words = (s) => safe(s).replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>').replace(/(\w)'(\w)/g, '$1’$2');
const days = [];
for (const line of readFileSync(from, 'utf8').split('\n')) {
  const entry = line.match(/^## (.+) — (\d{4}-\d\d-\d\d)$/), item = line.match(/^- (.+)$/);
  if (entry) { if (days.at(-1)?.date !== entry[2]) days.push({ date: entry[2], entries: [] }); days.at(-1).entries.push({ title: entry[1], items: [] }); }
  else if (item && days.length) days.at(-1).entries.at(-1).items.push(item[1]);
  else if (line.startsWith('## ')) throw new Error(`This heading needs a date, like "## Night — 2026-12-23": ${line}`);
  else if (line.trim() && days.length) throw new Error(`This line is not in a list, so it would be left out: ${line}`);
}
if (!days.length) throw new Error('There are no entries in CHANGELOG.md');
const said = (date) => new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// ---- The page ----
// The colours are the ones in night.js: if it was night on Kengo's page, it is night here too (the link says so, with #night).
writeFileSync(to, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Changelog – Kengo</title>
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#ffffff">
  <meta name="robots" content="noindex">
  <link rel="canonical" href="https://kengo.ca/changelog">
  <meta name="description" content="What’s new with Kengo, a small black cat.">
  <link rel="icon" href="favicon.ico" sizes="32x32">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="apple-touch-icon.png">
  <link rel="preload" href="allo.woff2" as="font" type="font/woff2" crossorigin>
  <script>if (location.hash === '#night') { document.documentElement.className = 'night'; document.querySelector('meta[name="theme-color"]').content = '#262629'; }</script>
  <style>
    /* Allo: copyright 2026 Josh Puckett (https://allo.joshpuckett.me), portions copyright 2016 The Inter Project Authors, SIL Open Font License 1.1. Only the letters needed here, at roundness 45. */
    @font-face { font-family: Allo; src: url(allo.woff2) format('woff2'); font-weight: 400 700; font-display: swap; }
    :root { color-scheme: light; --sky: #fff; --ground: #dbdbdb; --words: #0b0b0b; --text: #3b3b3d; --note: #6b6b6b; }
    .night { color-scheme: dark; --sky: #262629; --ground: #3f3f43; --words: #f1f1f3; --text: #d2d2d7; --note: #a9a9b0; }
    * { box-sizing: border-box; }
    html { background: var(--sky); -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
    body { min-height: 100vh; min-height: 100dvh; margin: 0; display: flex; flex-direction: column; background: var(--sky); color: var(--text); font: 400 17px/1.5 Allo, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
    main { width: 100%; max-width: 760px; margin: 0 auto; padding: calc(env(safe-area-inset-top, 0px) + 12px) max(24px, env(safe-area-inset-right, 0px)) 144px max(24px, env(safe-area-inset-left, 0px)); }
    a { color: inherit; text-decoration-color: color-mix(in srgb, currentColor 40%, transparent); text-underline-offset: .18em; transition: color .15s ease; }
    .back { display: inline-flex; align-items: center; min-height: 44px; margin-left: -8px; padding: 0 8px; border-radius: 10px; color: var(--note); font-weight: 550; font-size: 15px; text-decoration: none; }
    .back svg { width: 18px; height: 18px; margin-right: 4px; }
    a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; border-radius: 4px; }
    h1, h2 { color: var(--words); font-weight: 700; text-wrap: balance; }
    h1 { margin: 48px 0 56px; font-size: clamp(44px, 12vw, 64px); line-height: 1; letter-spacing: -.02em; }
    section { display: grid; gap: 20px; }
    section + section { margin-top: 64px; }
    time { color: var(--note); font-size: 15px; line-height: 28px; }
    article + article { margin-top: 36px; }
    h2 { margin: 0 0 8px; font-size: 21px; line-height: 28px; letter-spacing: -.01em; }
    ul { max-width: 34em; margin: 0; padding: 0 0 0 18px; }
    li { padding-left: 2px; text-wrap: pretty; }
    li + li { margin-top: 6px; }
    li::marker { color: color-mix(in srgb, var(--note) 55%, transparent); }
    @media (min-width: 720px) { h1 { margin: 72px 0 72px; } section { grid-template-columns: 168px minmax(0, 1fr); gap: 0; } time { position: sticky; top: 24px; } .day { height: 100%; } }
    @media (hover: hover) and (pointer: fine) { a:hover { color: var(--words); } }
    /* Kengo, asleep on the grey ground from his own page. His tail hangs over the edge. */
    footer { position: relative; margin-top: auto; height: calc(96px + env(safe-area-inset-bottom, 0px)); background: var(--ground); }
    footer div { position: relative; width: 100%; max-width: 760px; margin: 0 auto; padding: 0 24px; }
    footer svg { position: absolute; right: 24px; top: 0; width: 152.18px; height: 118.25px; margin-top: -64.58px; }
    @media print { footer { display: none; } }
  </style>
</head>
<body>
  <main>
    <a class="back" href="/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5.5M11 6l-6 6 6 6"/></svg>Kengo</a>
    <h1>Changelog</h1>
${days.map(({ date, entries }) => `    <section>
      <div class="day"><time datetime="${date}">${said(date)}</time></div>
      <div>
${entries.map(({ title, items }) => `        <article>
          <h2>${words(title)}</h2>
          <ul>
${items.map((item) => `            <li>${words(item)}</li>`).join('\n')}
          </ul>
        </article>`).join('\n')}
      </div>
    </section>`).join('\n')}
  </main>
  <footer aria-hidden="true"><div><svg viewBox="-102.7 -82.8 195.1 151.6"><path fill="#0b0b0b" d="M18.7-78.7C20.9-78.6 23.1-78.5 25.3-78.2C27.8-77.9 30.2-77.5 32.7-76.9C35.1-76.3 37.5-75.6 39.9-74.8C42.3-74 44.6-73 46.8-71.9C49.1-70.9 51.2-69.7 53.4-68.4C55.5-67.1 57.5-65.7 59.5-64.2C61.5-62.7 63.4-61.1 65.2-59.4C67-57.7 68.8-55.9 70.5-54.1C72.1-52.3 73.7-50.3 75.2-48.4C76.8-46.4 78.2-44.4 79.6-42.3C81-40.3 82.4-38.2 83.5-36C84.7-33.8 85.8-31.5 86.5-29.2C87.3-26.8 87.9-24.4 88.1-22C88.4-19.5 88.4-17 88.1-14.5C87.8-12 87.3-9.6 86.5-7.2C85.7-4.9 85.4-2.1 83.4-.7C81.4 .7 78.6 0 76.2 .1C73.7 .2 71.1 .1 68.6 .1C66.1 .1 63.6 .1 61.1 0C58.6 0 56.2 0 53.7 0C51.2 0 48.8 0 46.3 0C43.8 0 41.3 0 38.9 0C36.4 0 33.9 0 31.4 0C28.8 0 26.2 0 23.6 0C21.1 0 18.6 0 16.1 0C14.1 0 12.2 0 10.2 0C9.1 0 8 0 6.8 0C6.3 0 5.7 0 5.1 0C4.6 0 4.1 0 3.6 0C3 0 2.4 0 1.8 0C1.1 0 .5 0-.1 0C-.8 0-1.4 0-2 0C-2.6 0-3.2 0-3.8 0C-4.4 0-5 0-5.6 0C-6.3 0-6.9 0-7.5 0C-8.1 0-8.7 0-9.3 0C-10 0-10.6 0-11.2-.1C-11.8-.1-12.4-.2-13-.3C-13.6-.3-14.2-.4-14.8-.4C-15.4-.5-16-.5-16.7-.5C-17.3-.5-17.9-.5-18.5-.5C-19.1-.5-19.7-.5-20.3-.5C-20.9-.5-21.5-.5-22.1-.6C-22.8-.6-23.4-.6-24-.7C-24.6-.7-25.2-.8-25.8-.8C-26.5-.9-27.1-.9-27.7-1C-28.3-1-28.9-1.1-29.5-1.1C-30.1-1.2-30.7-1.2-31.3-1.3C-31.9-1.3-32.5-1.4-33.1-1.4C-33.7-1.5-34.4-1.5-35-1.6C-35.6-1.6-36.2-1.7-36.8-1.7C-37.4-1.7-38-1.7-38.6-1.8C-39.2-1.8-39.8-1.8-40.4-1.8C-41-1.8-41.7-1.9-42.3-1.9C-42.9-1.9-43.5-2-44.1-2.1C-44.8-2.1-45.4-2.2-46-2.3C-46.6-2.4-47.2-2.6-47.8-2.8C-48.4-3-48.9-3.2-49.5-3.5C-50-3.8-50.5-4.1-51-4.4C-51.5-4.8-52-5.1-52.4-5.4C-52.9-5.8-53.4-6.1-53.9-6.5C-54.5-7.1-55.2-7.7-55.8-8.3C-56.7-9.3-57.5-10.2-58.3-11.3C-59.2-12.6-60-13.9-60.7-15.3C-61.4-16.8-61.9-18.3-62.3-19.9C-62.6-21.4-62.8-23-62.8-24.5C-62.8-26.1-62.6-27.7-62.3-29.2C-61.9-30.7-61.4-32.2-60.7-33.6C-60.1-35-59.2-36.3-58.3-37.6C-57.4-38.9-56.3-40.1-55.3-41.2C-54.2-42.4-53.1-43.5-52-44.6C-50.8-45.6-49.7-46.7-48.5-47.7C-47.3-48.8-46.2-49.8-45-50.8C-43.8-51.9-42.6-52.9-41.4-53.9C-40.2-54.9-39-55.9-37.8-56.9C-36.5-57.9-35.3-58.8-34-59.8C-32.8-60.7-31.5-61.6-30.2-62.5C-28.9-63.4-27.6-64.2-26.3-65.1C-24.9-65.9-23.6-66.7-22.2-67.5C-20.8-68.2-19.4-69-18-69.7C-16.6-70.4-15.2-71-13.8-71.7C-12.3-72.3-10.9-72.9-9.5-73.5C-8-74.1-6.5-74.6-5-75.1C-3.5-75.6-2-76-.5-76.4C1-76.8 2.5-77.2 4-77.5C5.5-77.8 7-78 8.5-78.2C10.1-78.4 11.6-78.6 13.2-78.7C15-78.8 16.9-78.8 18.7-78.7ZM-97.6-64.8C-95.9-64.5-94.5-63.2-93.1-62.3C-91.6-61.3-90.3-60.1-88.9-59.1C-87.5-58-86.2-56.8-84.7-55.9C-83.2-55.1-81.6-54.5-80-54.2C-78.3-53.9-76.6-54.1-74.9-54.2C-73.1-54.3-71.3-54.6-69.5-54.8C-67.7-55-65.9-55-64.2-55.3C-62.5-55.6-60.7-55.8-59.2-56.4C-57.6-57.1-56.2-58-54.9-59.1C-53.6-60.3-52.6-61.9-51.5-63.3C-50.4-64.7-49.7-66.5-48.4-67.7C-47.2-68.7-45.7-69.6-44.2-69.5C-42.1-69.4-40.4-67.8-38.4-67.3C-36.4-66.8-34.3-66.3-32.2-66.4C-30-66.6-27.9-67.6-25.9-68.5C-23.8-69.4-21.9-70.8-19.8-71.9C-17.8-73-15.8-74.1-13.7-75C-11.6-76-9.5-76.8-7.4-77.5C-5.2-78.3-3.1-79-.9-79.5C1.3-80.1 3.6-80.6 5.8-80.9C8-81.3 10.3-81.5 12.6-81.7C14.9-81.8 17.1-81.8 19.4-81.8C21.7-81.7 24-81.5 26.3-81.2C28.5-80.9 30.8-80.5 33-80C35.2-79.5 37.4-78.8 39.6-78.1C41.7-77.4 43.8-76.6 45.9-75.7C48-74.8 50.1-73.8 52.1-72.7C54-71.6 56-70.4 57.9-69.1C59.7-67.8 61.6-66.5 63.3-65.1C65.1-63.6 66.8-62.1 68.4-60.5C70-59 71.6-57.3 73.1-55.6C74.6-53.9 76.1-52.1 77.5-50.3C78.9-48.5 80.3-46.7 81.6-44.8C82.9-43 84.2-41.1 85.4-39.1C86.5-37.1 87.6-35.1 88.5-33C89.3-30.9 90-28.8 90.5-26.6C91-24.3 91.3-22.1 91.3-19.8C91.4-17.6 91.2-15.3 90.8-13.1C90.4-10.8 89.7-8.6 89.1-6.5C88.5-4.3 87.6-2.1 87.1 0C86.5 2.2 86 4.4 85.7 6.6C85.4 8.9 85.4 11.1 85.3 13.4C85.2 15.7 85.2 18 85.1 20.2C85 22.5 84.9 24.8 84.6 27C84.3 29.3 84 31.6 83.4 33.8C82.9 36 82.3 38.2 81.5 40.4C80.7 42.5 79.8 44.6 78.7 46.6C77.6 48.6 76.4 50.5 75 52.3C73.6 54.1 72.1 55.8 70.4 57.3C68.7 58.9 66.9 60.3 65 61.5C63.1 62.8 61.1 63.9 58.9 64.8C56.8 65.7 54.6 66.6 52.4 67C50.1 67.5 47.8 67.8 45.6 67.5C43.4 67.2 41.1 66.6 39.2 65.5C37.4 64.3 36 62.5 34.7 60.7C33.6 59.2 32.9 57.4 32.4 55.6C32 54.4 31.9 53 31.9 51.7C31.9 50.8 32.2 49.9 32.5 49C32.8 48.2 33.3 47.4 33.7 46.6C34.1 45.8 34.6 45.1 35.2 44.4C35.7 43.7 36.3 43 37 42.4C37.7 41.8 38.4 41.3 39.2 40.9C40 40.4 40.8 40.1 41.7 39.8C42.5 39.5 43.4 39.2 44.3 39C45.2 38.7 46 38.5 46.9 38.2C47.7 37.8 48.5 37.5 49.3 37C50.1 36.6 50.8 36 51.5 35.5C52.2 34.9 52.9 34.2 53.5 33.5C54.1 32.9 54.7 32.2 55.3 31.4C55.8 30.7 56.3 30 56.8 29.2C57.3 28.4 57.7 27.7 58.1 26.9C58.5 26.1 58.9 25.3 59.3 24.4C59.7 23.6 60 22.7 60.3 21.9C60.6 21 60.8 20.2 61.1 19.3C61.3 18.4 61.5 17.5 61.7 16.7C61.9 15.8 62 14.9 62.1 14C62.3 13.1 62.3 12.2 62.4 11.2C62.5 10.3 62.5 9.4 62.5 8.5C62.5 7.6 62.6 6.6 62.4 5.7C62.3 4.9 62.2 4 61.8 3.2C61.5 2.4 61 1.6 60.4 1.1C59.7 .5 58.8 .3 58 .1C57.1-.1 56.1-.1 55.2-.1C54.3-.2 53.4-.1 52.4-.1C51.5 0 50.6 0 49.7 0C48.8 0 47.9 0 47 0C46.1 0 45.2 0 44.3 0C43.3 0 42.4 0 41.5 0C40.6 0 39.7 0 38.7 0C37.9 0 37 0 36.1 0C35.2 0 34.3 0 33.4 0C32.5 0 31.6 0 30.8 0C29.8 0 28.9 0 28 0C27.1 0 26.2 0 25.2 0C24.3 0 23.4 0 22.5 0C21.6 0 20.7 0 19.8 0C18.9 0 18 0 17.1 0C16.1 0 15.2 0 14.3 0C13.4 0 12.5 0 11.5 0C10.7 0 9.9 0 9 0C8.3 0 7.6 0 6.9 0C6.3 0 5.7 0 5.1 0C4.5 0 3.8 0 3.2 0C2.6 0 2 0 1.4 0C.7 0 .1 0-.5 0C-1.2 0-1.8 0-2.4 0C-3.1 0-3.7 0-4.3 0C-4.9 0-5.6 0-6.2 0C-6.8 0-7.4 0-8.1 0C-8.7 0-9.3 0-10 0C-10.6 0-11.2 0-11.9 0C-12.5 0-13.1 0-13.8 0C-14.4 0-15 0-15.7 0C-16.3 0-16.9 0-17.6 0C-18.2 0-18.8 0-19.5 0C-20.1 0-20.7 0-21.4 0C-22 0-22.6 0-23.2 0C-23.9 0-24.5 0-25.1 0C-25.7 0-26.4 0-27 0C-27.6 0-28.3 0-28.9 0C-29.5 0-30.1 0-30.8 0C-31.4 0-32 0-32.7 0C-33.3 0-33.9 0-34.5 0C-35.2 0-35.8 0-36.4 0C-37.1 0-37.7 0-38.3 0C-39 0-39.6 0-40.3 0C-40.9 0-41.5 0-42.2 0C-42.8 0-43.4 0-44 0C-44.7 0-45.3 0-45.9 0C-46.5 0-47.2 0-47.8 0C-48.4 0-49.1 0-49.7 0C-50.3 0-51 0-51.6 0C-52.2 0-52.8 0-53.4 0C-54.1 0-54.7 0-55.3 0C-55.9 0-56.6 0-57.2 0C-57.9 0-58.6 0-59.3 0C-60 0-60.8 0-61.5 0C-62.3 0-63.1 0-64 0C-64.8 0-65.6 0-66.4 0C-67.3 0-68.1 0-68.9 0C-69.8 0-70.6 0-71.4 0C-72.2 0-73 0-73.8 0C-74.6 0-75.4 .1-76.2 .1C-77.1 0-77.9 0-78.7 0C-79.5-.1-80.3-.3-81.1-.5C-81.9-.7-82.7-.9-83.5-1.2C-84.2-1.5-85-1.8-85.7-2.1C-86.4-2.4-87.2-2.8-87.9-3.1C-88.6-3.5-89.3-3.9-90-4.3C-90.7-4.7-91.5-5.1-92.1-5.6C-92.8-6.1-93.5-6.5-94.1-7.1C-94.7-7.6-95.3-8.2-95.9-8.7C-96.4-9.3-97-10-97.5-10.6C-98-11.3-98.4-12-98.9-12.7C-99.3-13.4-99.7-14.1-100-14.8C-100.4-15.5-100.7-16.3-100.9-17.1C-101.1-17.8-101.2-18.6-101.3-19.4C-101.4-20.2-101.5-21.1-101.5-21.9C-101.5-22.7-101.5-23.5-101.5-24.3C-101.5-25.1-101.5-26-101.5-26.8C-101.5-27.6-101.5-28.4-101.5-29.3C-101.5-30.1-101.5-30.9-101.5-31.7C-101.5-32.5-101.6-33.3-101.6-34.1C-101.6-34.9-101.6-35.7-101.7-36.5C-101.7-37.4-101.7-38.2-101.6-39C-101.6-39.8-101.6-40.7-101.6-41.5C-101.5-42.3-101.5-43.1-101.5-43.9C-101.5-44.7-101.5-45.5-101.4-46.3C-101.4-47.1-101.4-48-101.3-48.8C-101.3-49.6-101.2-50.4-101.2-51.2C-101.1-52-101.1-52.9-101-53.7C-100.9-54.5-100.9-55.3-100.8-56.1C-100.7-56.9-100.7-57.8-100.5-58.6C-100.4-59.4-100.3-60.2-100.1-61C-99.9-61.8-99.8-62.6-99.3-63.3C-98.9-63.9-98.4-64.9-97.6-64.8Z"/><path fill="#fff" d="M-75.6-24.5C-76.4-19.6-89.1-17.2-91.4-21.5C-88.1-10.9-75.3-13.3-75.6-24.5M-66.8-25.4C-64.8-20.8-49.7-21.3-48.1-26.1C-49.5-15-64.6-14.4-66.8-25.4"/></svg></div></footer>
  <script>
    // Back to where you left him, rather than to a new start
    document.querySelector('.back').addEventListener('click', (e) => { try { if (history.length > 1 && new URL(document.referrer).origin === location.origin && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); history.back(); } } catch {} });
  </script>
</body>
</html>
`);
