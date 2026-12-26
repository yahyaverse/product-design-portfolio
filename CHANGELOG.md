# Changelog

## A faster homepage — 2026-12-26

- The homepage downloads less than half as much, so the pictures and the cat show up sooner, most of all on a slow phone.
- The recipe list has smaller pictures too.

## Kengo on the homepage — 2026-12-26

- Added a card for Kengo, the black cat, that opens kengo.ca.
- The cat on the homepage is awake most of the time, and does several things before he naps. He stretches more, goes for walks, and pushes the last letter of the heading off the card while looking at you.
- He gets up and stretches soon after the page opens.
- While he's awake, his eyes follow your cursor, or your finger on a phone.
- He moves the way he does on kengo.ca: his feet stay where he puts them when he turns, and one move runs into the next.

## The cookie recipe, in my own words — 2026-12-25

- Rewrote the steps the way I would explain them to a friend.
- The cookies are smaller now, 70–80g each, so the same dough makes 18. They bake for 12–15 minutes.
- Flaky sea salt is essential, not optional.

## A better timer, and cookies eaten — 2026-12-25

- The baking timer now rings when your phone is locked or you are in another app, as long as the page stays open. It rings for a minute, or until you stop it.
- While it runs, an iPhone shows the minutes left on a small painting of the food, in the Dynamic Island and on the lock screen.
- When it is time, the timer turns dark. If you have scrolled away, the time floats at the bottom of the window.
- The timer is as wide as the box under it.
- Each recipe now counts how many of its cookies, brownies, or slices everyone has eaten.
- What a step needs is now under its text on wide screens too, and a number sits closer to its word.
- The ingredient checkboxes are only an outline.

## Recently baking — 2026-12-25

- Added recipes for chocolate chunk cookies, espresso brownies, and salted caramel banana bread. Each page scales its amounts, times the bake, and ends with one you can eat.
- Added a page that lists the recipes, and a Recipes tab in place of Journal.
- The homepage now shows the recipes, under “Recently baking”.
- Rewrote the introduction.
- Added a link to my Instagram in the homepage footer.
- Hid the case studies, the journal, More projects, the GitHub chart, and my contact links for now. Their old addresses open the homepage.

## GitHub activity — 2026-12-23

- Added a chart to the homepage with a square for each day of the last 30 weeks. Busier days are darker.
- Pointing at a day rounds it into a circle and says how many contributions it had. Arrow keys work too.
- Added `npm run activity`, which gets the numbers from my public GitHub profile. Publishing the site also refreshes them.

## Projects only — 2026-12-22

- Removed the card about building this site from the homepage. The journal is still in the navigation.
- Simplified the project cards to a title and a description.
- Moved my email and X account to the footer, next to a clock that shows the time in Tokyo.
- Took the site updates link and, for now, the “Let the cat sleep” button out of the footer.
- Added a More projects section with placeholder lines to fill in later.
- Moved the cat to the first card under each heading.

## Awake eyes — 2026-12-22

- The cat's eyes are now open when it's up and about, instead of half asleep.

## Smoother navigation — 2026-12-22

- The white pill now slides between Work and Journal while the words stay sharp.
- The links respond to a press, and the other page starts loading as you reach for its link.
- Fixed the animation being skipped on some visits to the homepage.
- With reduced motion, the pages fade but nothing slides.

## A new introduction — 2026-12-22

- Rewrote the homepage introduction to say where I’m based, what I do, and what I’m working on.
- Added my full name, email, and X account. The GitHub link now lives only in the build journal.

## The cat moves in — 2026-12-22

- Put the live black cat on the homepage. It rests on two of the cards, takes the last letter of a heading and puts it back, and leaps from card to card.
- Added a “Let the cat sleep” button to the homepage footer. For visitors who prefer reduced motion, the cat starts asleep.
- Added `black-cat/home-cat.js`, the homepage's first JavaScript. The page reads the same without it.
- Updated the case study to say where the cat lives now.

## A locked case study — 2026-12-22

- Added `neocb.html`, a case study that opens with a password.
- Replaced the second case study placeholder on the homepage with a link to it.
- Added `scripts/lock.mjs`, which encrypts the readable version on my computer, so only the locked copy is in this repository.

## Cat favicon — 2026-12-22

- Replaced the placeholder tab icon with the black cat's head and curious face, on a light tile so it shows on dark tabs.
- Added an `.ico` version and a home-screen icon.
- Replaced the placeholder mark at the top of the homepage with a plain black circle.

## Snow cat set aside — 2026-12-22

- Took the snow cat animation off the homepage and the build journal while the site takes shape.
- Kept everything it needs in `snow-cat/site/`, with steps for bringing it back in `snow-cat/README.md`.

## First case study: a black cat — 2026-12-22

- Added `black-cat.html`, the story of designing the cat, with the live cat at the top and small figures to play with.
- Replaced the first case study placeholder on the homepage with a link to it.
- Added `case-study.css` for case study pages, and `black-cat/` for the cat and its figures.
- Every figure has a still picture for visitors without JavaScript, and nothing plays by itself for visitors who prefer reduced motion.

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
