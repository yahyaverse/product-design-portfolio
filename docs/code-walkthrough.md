# Understanding the portfolio code

Start with the homepage, then change one visual rule and see what happens.

## 1. What the browser does

The browser reads `index.html`. Its stylesheet link loads `styles.css`, and its
image tag loads `assets/mark.svg`. The browser builds a document from the HTML,
applies the CSS rules, and paints the page. There is no database or application
server. One small JavaScript file, `snow-cat.js`, plays the animation at the bottom;
everything else works without it.

## 2. HTML is the content and its meaning

```html
<h1>Yahya</h1>
<p class="role">Product designer</p>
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

Each project uses a two-column Grid:

```css
grid-template-columns: 2.75rem minmax(0, 1fr);
```

The first column holds the icon. The second takes the remaining width and may
shrink. Flexbox arranges the title and status within that second column.

Below `30rem`, a media query stacks the title and status. This is a responsive
rule: it changes layout based on available space.

**Try it:** narrow the browser window. Watch the status move below the title
without changing the HTML order.

## 5. Links, placeholders, and accessibility

An `a` element with an `href` is a real link. Case study titles are plain headings
because no destination exists yet. They should not pretend to be clickable.

Decorative icons use `aria-hidden="true"`. The personal mark has an empty `alt`
because it adds no information beyond the name. Section labels reference their
headings with `aria-labelledby`.

**Try it:** press Tab to visit the links. The focus outline should be visible.
Project placeholders should not take keyboard focus.

### The homepage review changes

The `.intro` paragraphs explain the connection between design and code. The
`Currently building` section comes before `Selected work` in `index.html`, so
both visual readers and screen readers encounter the working project first.
Moving a whole `section` changes this order without needing a CSS positioning rule.

The two case study placeholders stay as headings with a `Coming soon` label.
Only the build journal and site updates have links, because those destinations
exist. Link labels describe what visitors will find there.

```css
@media (hover: hover) {
  a:hover { text-decoration-color: currentColor; }
}
```

This media query asks whether the primary pointer can hover. It is separate
from `:focus-visible`, which gives keyboard users a focus ring, and from
`prefers-reduced-motion`, which removes the underline transition when requested.

## 6. The build script

`scripts/build.mjs` runs in Node.js on your computer. It is not sent to visitors.
It imports file tools supplied by Node, makes `dist/`, and copies a short list
of website files into it.

`package.json` gives commands short names. `npm run build` means "run the command
stored under scripts.build." There are no downloaded dependencies. `npm run dev`
requires Python 3 because it starts Python's simple HTTP server.

### The snow cat uses browser JavaScript

`snow-cat.js` does run in the visitor's browser. HTML can show a video, but it cannot
decide to play it only while it is on screen, so the script does three jobs:

- `matchMedia` checks whether the visitor prefers reduced motion.
- `IntersectionObserver` reports when the scene is near or on the screen.
- A click on the button switches between `Pause` and `Play`.

**Try it:** change `threshold: 0.3` to `0.9`. The cat now waits until almost all of
the scene is visible.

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
