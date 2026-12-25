# Understanding the portfolio code

Start with the homepage, then change one visual rule and see what happens.

## 1. What the browser does

The browser reads `index.html`. Its stylesheet link loads `styles.css`, and its
image tag loads `assets/mark.svg`. The browser builds a document from the HTML,
applies the CSS rules, and paints the page. There is no database or application
server. The journal uses no JavaScript. The homepage uses it for the cat and the GitHub chart,
and the black cat case study uses it for its figures.

## 2. HTML is the content and its meaning

```html
<h1>Yahya Zephyr</h1>
<p class="role">Designer based in Tokyo, Japan</p>
```

`h1` identifies the main heading. `p` is a paragraph. The `class` names the
element so CSS can style it. We choose class names; element names belong to HTML.

- `head` holds the tab title, description, and stylesheet link.
- `main` contains the primary content.
- `header` introduces the person or article.
- `nav` groups navigation links.
- `section` groups related content under a heading.
- `ul` and `li` make the selected work a list.
- `footer` holds the closing information and update link.

These meanings help assistive technology understand the page and make the
source easier to scan.

**Try it:** change the name in both the `title` and `h1`, save, and refresh.
One changes the browser tab; the other changes the visible page.

## 3. CSS is a set of visual rules

```css
.role {
  color: var(--color-secondary);
}
```

`.role` selects elements whose class includes `role`. `color` is the property.
`var(--color-secondary)` uses a value defined at the top of the stylesheet.

The variables in `:root` are design tokens: named decisions such as text color,
content width, and spacing. They play the same role as shared variables in a
design tool.

```css
--content-width: 35.5rem;
--section-space: 3.5rem;
```

Most colors come from one token, `--ink`, used at different strengths:

```css
--ink: 28 31 24;
--color-text: rgb(var(--ink) / 0.88);
--color-surface: rgb(var(--ink) / 0.04);
```

The three numbers are red, green, and blue. The number after the slash is opacity:
`0.88` makes strong reading text and `0.04` makes a barely visible card. Open
`design-tokens/preview.html` in the local preview to see every token.

**Try it:** change `--ink` to `20 30 60`. Text, lines, and cards all turn slightly blue.

At a 16px browser font size these are 568px and 56px. `rem` follows the visitor's
browser settings, so the layout can grow with their preferred text size.

**Try it:** change section space from `3.5rem` to `4rem`. Refresh and compare.
Use `git diff` to see the exact line you changed.

## 4. How the layout works

```css
.page {
  width: min(var(--content-width), calc(100% - 3rem));
  margin-inline: auto;
}
```

The width is whichever is smaller: the preferred reading width or the available
space minus side margins. Automatic inline margins center the column.

Each project sits in a `.card`, which supplies the background, rounded corners, and
padding. A case study card holds only a title and a description, one above the other.

The short projects share one card, which uses a three-column Grid:

```css
grid-template-columns: auto minmax(0, 1fr) auto;
```

The name and year are as wide as their text. The description takes the remaining
width and may shrink.

Below `30rem`, a media query moves the description under the name. This is a
responsive rule: it changes layout based on available space.

**Try it:** narrow the browser window. Watch the description move below the name
without changing the HTML order.

## 5. Links, placeholders, and accessibility

An `a` element with an `href` is a real link. Case study titles are plain headings
because no destination exists yet. They should not pretend to be clickable.

Decorative icons use `aria-hidden="true"`. The personal mark has an empty `alt`
because it adds no information beyond the name. Section labels reference their
headings with `aria-labelledby`.

Only a card that contains a link reacts to the pointer. `.card:has(a):hover` means
"a card that has a link inside, while hovered." The link's `::after` stretches to the
card's edges, so the whole card is clickable while the HTML keeps one real link.

**Try it:** press Tab to visit the links. The focus outline should be visible.
Project placeholders should not take keyboard focus.

### The navigation

The same `nav` is at the top of every page. `aria-current="page"` marks the page
you are on. Screen readers announce it, and CSS uses it to draw the white pill:

```css
.site-nav a[aria-current]::before { background: var(--color-nav-current); }
```

`::before` draws the pill as its own shape, behind the word. `@view-transition` asks the
browser to animate between the two pages, and `view-transition-name` tells it which parts
to follow. The pill has a name, so it slides. The words have names too, so they stay put
and only change color. No JavaScript is involved, and browsers without the feature just
open the page.

The `speculationrules` block in each `head` lets the browser fetch the other page while
someone reaches for its link. The `@view-transition` rule is in each `head` too, not in
`styles.css`: Chrome sometimes showed the homepage before it had read the rule there, and
skipped the animation.

To add a page, add its link to the `nav` in every HTML file and move `aria-current`
to the matching link in each one. Then give the link its own `view-transition-name`.

**Try it:** change `--duration-slide` in `styles.css` to `2000ms` and switch pages to
watch the pill move slowly.

### The homepage review changes

The `.intro` paragraph says what I am up to. `Recently baking` holds a card for
each recipe. Moving a card in `index.html` changes the order for both visual readers and
screen readers, without a CSS positioning rule.

Each painting is on white paper, but the cards are grey. `mix-blend-mode: multiply` lets the
grey show through the white, so there is no white box around the food.

The parts that are hidden for now are in `docs/hidden-homepage-parts.html`.

```css
@media (hover: hover) {
  a:hover { text-decoration-color: currentColor; }
}
```

This media query asks whether the primary pointer can hover. It is separate
from `:focus-visible`, which gives keyboard users a focus ring, and from
`prefers-reduced-motion`, which removes the underline transition when requested.

### The homepage cat

The first card in `index.html` has a `data-ledge` attribute. A second card under another
heading can have one too, and then the cat leaps between them. The space above them is where the cat sits. It changes nothing by itself. It
is a label that `black-cat/home-cat.js` looks for to know where the cat can sit.

The script measures each card's top edge, the end of the heading above it, and where the
card's words are. It then picks a sleeping spot where the tail won't cover any text, and
measures again when the page changes size.

The cat is a decoration, so it is hidden from screen readers and lets clicks through to the
links underneath. If the script doesn't load, the page is complete without it.

**Try it:** change `STROLL` near the top of the script and watch the cat walk.

### The GitHub chart (hidden for now)

`activity/contributions.js` is a list of numbers, one for each day of the past year.
`activity/activity.js` reads it, makes a square for each day, and gives each square a shade
from 0 to 4. CSS turns the shade into a color with the same `--ink` as the rest of the page:

```css
.day { --strength: 0.06; background: rgb(var(--ink) / var(--strength)); }
.day[data-shade="4"] { --strength: 0.92; }
```

The squares are a CSS Grid with seven rows. `grid-auto-flow: column` fills it downward first,
so each column is a week. When the chart scrolls into view, every square plays the same short
animation. Each diagonal starts 12 milliseconds after the one before, which makes the wave.

`npm run activity` gets new numbers from the public GitHub profile. Without JavaScript, the
section stays hidden.

**Try it:** change `WEEKS` or `WAVE` near the top of `activity/activity.js`.

### The Tokyo clock

The footer clock is a few lines of JavaScript in `index.html`. The browser's
`Intl.DateTimeFormat` turns the current moment into Tokyo time, so it is right for every
visitor. Without JavaScript, the clock stays hidden.

## 6. The build script

`scripts/build.mjs` runs in Node.js on your computer. It is not sent to visitors.
It imports file tools supplied by Node, makes `dist/`, and copies a short list
of website files into it. Then it checks that every link on those pages leads to a file
that is also in `dist/`.

`package.json` gives commands short names. `npm run build` means "run the command
stored under scripts.build." There are no downloaded dependencies. `npm run dev`
requires Python 3 because it starts Python's simple HTTP server.

## 7. Git records decisions over time

- Working files are your current draft.
- `git diff` shows changes since the last saved version.
- `git add` selects changes for the next commit.
- `git commit` saves them locally with a message.
- `git push` sends commits to GitHub.
- A branch lets you try a change before merging it into the main version.

A useful message names the visible change: "Improve project spacing on mobile."
The build journal explains why; the commit shows how it was implemented.

## A first learning session

1. Run the preview from the README.
2. Match each introduction element in `index.html` to the page.
3. Personalize one sentence.
4. Change one spacing token in `styles.css`.
5. Check wide and narrow layouts and keyboard navigation.
6. Read `git diff`; undo anything you do not understand yet.
7. Commit the small change with a specific message.

Later sessions can turn a placeholder into a case study, replace the mark, or
introduce a small interactive feature. Each is a separate, understandable step.
