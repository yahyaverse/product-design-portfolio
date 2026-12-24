# Design decisions

## December 22, 2026 — White between pages

**Problem:** Yahya found the switch between Work and Journal instant and janky, and later only
smooth some of the time. Two things caused it. The old page faded out while the new one faded
in, so their text overlapped. And the browser's own page animation (`@view-transition`) was
sometimes skipped, most often in the Claude app's preview, which made the pill jump.

**Reference:** Brandon Wan's portfolio covers the page in white, swaps it, then uncovers it.

**Choice:** the page you are on does the first half. The pill slides and the page clears before
the next one opens, so there is nothing to skip. The next page starts with the pill already in
place and fades in. The page clears in 200ms, the pill takes 240ms, and the next page fades in
over 450ms. Yahya tried 150ms and 300ms fades first and asked for slower ones.

**Tradeoff:** this replaces a feature built into the browser with a small script, and every
switch waits a quarter of a second before the next page opens. Without the script, links
simply open.

## December 22, 2026 — Letters that move

**Purpose:** when a button changes from “Let the cat sleep” to “Wake the cat”, show that it is
the same button in a new state, instead of swapping the words in a blink.

**Reference:** Yahya chose Calligraph by Raphael Salaja. It is a component for React, which this
site doesn't use, so Claude rebuilt the idea in one small file with no packages to install.

**Where it is used:** only where words already change, on three buttons in the black cat case
study and the Tokyo clock. Headings and reading text stay still, and so do the navigation words.

**Motion:** the timing and curves are the site's own, not Calligraph's, so there is still one
motion guide. With reduced motion the words simply change.

**Tradeoff:** one more script for the homepage and the case study to load, about 7 KB.

## December 22, 2026 — The cat on the homepage

**Purpose:** give the homepage some life without asking anything of the visitor. The cat
doesn't speak, guide, or react to the mouse.

**Placement:** the cards already have a clear top edge and empty space on the right, so they
became its ledges. Nothing in the layout moved to make room, except that one title wraps
onto two lines on phones.

**Behavior:** it rises from a puddle and takes a letter within the first half minute, because
many visits are short. After that it mostly sleeps. Coming back from another page finds it
already there, since the puddle should only happen once.

**Tradeoff:** the homepage now loads about 180 KB of compressed JavaScript. It loads after the
content, and the case study reuses most of it.

**AI contribution:** Yahya directed the character and approved the placement after trying a
working version. Claude suggested the placement and wrote the code.

## December 22, 2026 — A locked case study

**Choice:** encrypt the private case study before it is committed, and unlock it in the
visitor's browser.

**Why:** this repository is public. A password screen in front of a readable page would
hide nothing, because the page could be read on GitHub.

**Tradeoff:** the locked page needs JavaScript, and a password can't be taken back for a
version that is already in the Git history.

## December 22, 2026 — The black cat case study

**Purpose:** show how a character develops, using the actual rounds and the reasons each one changed.

**References:** Yahya chose [Stageshow](https://benji.org/stageshow) by Benji Taylor and
[Veritas](https://www.brandonwan.ca/veritas) by Brandon Wan. From the first: the result comes
first, then one problem per section with one small figure. From the second: a side list of
sections, a short block of facts, and a closing takeaway.

**Figures:** the early cats are drawn again by each round's own scripts, so the comparisons are
real. Anything that loops can be paused, and everything has a still picture.

**Tradeoff:** the live cat adds about 200 KB of compressed JavaScript to this page only.

**AI contribution:** Yahya directed the character and made the choices the page describes.
Claude drew and animated the cat, built the page, and drafted the text from their conversations.

## December 22, 2026 — Navigation motion

**Purpose:** make switching between Work and Journal feel quick and clear.

**Reference:** Yahya chose Emil Kowalski's [animations.dev](https://animations.dev/) course
as the one guide for motion on this site.

**Pill and words:** the pill slides on its own while the words stay still. Before, the
two moved as one picture and the words blurred together halfway.

**Speed:** hover and press take 150ms, and the pill takes 240ms. The pages' own timing is
under “White between pages” above. The pill is already on screen, so it speeds up and then slows
down.

**Reduced motion:** nothing slides or shrinks, but the pages still fade.

**AI contribution:** Yahya chose the reference and the goal. Claude found the causes,
wrote the code, and tested it in Chrome.

## December 22, 2026 — Tokens, cards, and navigation

**Purpose:** give the site a consistent visual system before real case studies arrive.

**Reference:** Yahya chose [Brandon Wan's portfolio](https://www.brandonwan.ca/) for its
restrained color and navigation. The ideas borrowed are ink at different strengths,
flat tinted cards, and a frosted bar with a white pill.

**What differs:** the ink leans toward the site's existing moss green. Secondary text
stays above the 4.5:1 contrast minimum, where the reference goes lighter. The system
font and type sizes are unchanged.

**Cards:** only a card with a link reacts to the pointer, so placeholders do not look
clickable.

**Navigation:** two real links, repeated in both HTML files. The browser animates the
pill between pages, which avoids adding JavaScript.

**AI contribution:** Yahya chose the reference and the scope. Claude analyzed the
reference, proposed the tokens, and wrote the code.

## Snow cat footer

**Status:** set aside on December 22, 2026, while the rest of the site takes shape. It
is saved in `snow-cat/`. The notes below describe how it worked on the site.

**Purpose:** end each page with something personal, without competing with the work above it.

**Look:** the scene uses the page's white background and quiet gray dots, so the cat
is the only strong color. It sits below the footer text and fades out at the sides on
very wide screens.

**Motion:** the video loads shortly before it comes into view and plays only while it
is visible. It has a pause button because it loops, and starts as a still picture for
visitors who prefer reduced motion.

**Tradeoff:** this adds the first browser JavaScript and a video of about 450 KB, which
downloads only when a visitor gets near the bottom of the page.

**AI contribution:** Yahya chose the character and references. Claude created the
animation and the code.

## December 22, 2026 — Homepage review

**Priority:** show something visitors can explore before the upcoming case studies.
The portfolio build now leads the project sections; the HTML order matches the
visual reading order.

**Copy:** the introduction focuses on design and code. Numbered case study
placeholders and visitor-facing descriptions replace editing instructions,
without implying that case studies are ready. Journal links name their destination.

**Interaction:** retain the quiet underline transition, visible keyboard focus,
and reduced-motion support. Gate hover styling behind `(hover: hover)` so touch
devices do not inherit hover feedback.

**Process:** Yahya approved the recommendations from a review using the installed
interface and design engineering skills. Codex implemented the changes and
documented how they map to the HTML and CSS.

## December 15, 2026 — V1 foundation

**Purpose:** establish a home for product design work before case studies are
consolidated, and make the site itself a documented design project.

**Direction:** a light background and a narrow reading column, inspired by the
personal introductions and restrained structure of Gavin Nelson and Bobby
Giangeruso. The owner selected this direction after reviewing a mockup.

**Structure:** introduction, selected work, currently building, and a small footer.
Two placeholders remain. A separate page documents the portfolio build.

**Implementation:** plain HTML and one shared stylesheet keep content, layout,
and responsive behavior visible while the owner learns the code. Evaluate a
framework if repeated content or interactive behavior grows.

**Tradeoff:** shared page structure is edited in two HTML files. At this size,
that is manageable and easier to understand than a template system.

**Content:** the name and introduction are starter copy. Contact links are added
only when supplied. Empty project entries do not have misleading links.

**AI contribution:** Codex assisted with research, mockup, code, and documentation.
The owner supplied references, selected the direction, reviewed the mockup, and
set the goal of learning and showing the implementation.

**Updates:** use Git commits for exact changes, this document for reasons, and
the public build journal for progress a visitor would find useful.
