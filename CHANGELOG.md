# Changelog

## Snow cat set aside — 2026-12-22

- Took the snow cat animation off the homepage and the build journal while the site takes shape.
- Kept everything it needs in `snow-cat/site/`, with steps for bringing it back in `snow-cat/README.md`.

## Design tokens, cards, and navigation — 2026-12-22

- Rebuilt the colors from one ink at different strengths, with moss green for focus and link hover.
- Named the type sizes, spacing, corners, and motion as tokens in `styles.css`.
- Moved the portfolio build and both case study placeholders into cards.
- Added a navigation bar to both pages. It replaces the journal's “Back to home” link.
- Added `design-tokens/preview.html` as a reference for the tokens.

## Vercel hosting setup

- Added `vercel.json` so Vercel can build the site and publish `dist/`.
- Added publishing steps to the README.

## Snow cat footer

- Added a looping pixel-art animation at the bottom of both pages: a black cat riding a cardboard box through the snow.
- Added `snow-cat.js`, the site's first browser JavaScript, to play it only while it is visible and to provide a pause button.
- Visitors who prefer reduced motion, or have JavaScript turned off, see a still picture.

## Homepage review — 2026-12-22

- Rewrote the introduction around design, code, and building in public.
- Featured the portfolio build before the two upcoming case studies.
- Replaced editing instructions with visitor-facing placeholder copy.
- Clarified the build journal and site update link labels.
- Limited hover feedback to hover-capable devices; retained keyboard focus and reduced-motion support.
- Updated the public journal and code walkthrough to explain these changes.

## Name personalization

- Replaced “Your name” with “Yahya” in the homepage heading and browser-tab title.
- Kept the existing heading styles and project placeholders.

## 0.1.0 — 2026-12-15

- Turned the approved light mockup into a responsive HTML/CSS site.
- Kept two clearly labeled project placeholders.
- Added a GitHub profile link and a page about building the portfolio.
- Separated content, shared styles, and assets into readable files.
- Added a code walkthrough, design notes, and local preview commands.
- Added a build script that copies public website files into `dist/`.
