# Snow cat

A looping pixel-art scene: a black cat riding a cardboard box through the snow. It used
to sit at the bottom of the homepage and the build journal. It is saved here for later
and is not published.

- `site/` holds the finished version, ready to go back on the site.
- Everything else is the scripts and drafts used to make it.

## Bring it back

1. Copy `site/snow-cat.js` to the main folder, and `site/snow-cat.mp4` and
   `site/snow-cat.png` to `assets/`.
2. Paste `site/snow-cat.css` into `styles.css`, before the responsive rules.
3. On each page that should show it, paste `site/snow-cat.html` just before `</body>`
   and add this line inside `<head>`:

   ```html
   <script src="snow-cat.js" defer></script>
   ```

4. Add `'snow-cat.js'` to `websiteFiles` in `scripts/build.mjs`.

Add the script only to pages that have the scene, because it expects to find it. The
video's background is white, so it blends in only while the page is white too.

## How the script works

`snow-cat.js` does run in the visitor's browser. HTML can show a video, but it cannot
decide to play it only while it is on screen, so the script does three jobs:

- `matchMedia` checks whether the visitor prefers reduced motion.
- `IntersectionObserver` reports when the scene is near or on the screen.
- A click on the button switches between `Pause` and `Play`.

**Try it:** change `threshold: 0.3` to `0.9`. The cat now waits until almost all of
the scene is visible.
