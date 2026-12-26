# Product design portfolio

A small, light website built with HTML and CSS. Right now it has an introduction and
three recipes. The case studies and the journal about building the site are still in this
repository, but they are not published for now.

This is also a learning project: the code should be understandable enough to
change with confidence. There is no framework. Browser JavaScript is in `recipes/`, which
runs the counter, the timer, and the bites, in `black-cat/`, which runs the cat on the
homepage and the figures in its case study, in `activity/`,
which draws the hidden GitHub chart, and in `neocb.html`, which unlocks a
private case study.

## Start here

1. Read [the code walkthrough](docs/code-walkthrough.md).
2. Open `index.html` to see the content and `styles.css` to see the visual rules.
3. Run a local preview, make one small change, then refresh your browser.
4. Review the change with `git diff` before committing it.

## Preview on your computer

You need Python 3. From this repository's directory:

```sh
python3 -m http.server 5173 --bind 127.0.0.1
```

Open <http://127.0.0.1:5173>. Save edits and refresh to see them. Press `Ctrl+C`
in the terminal to stop the server. You can also open `index.html` directly in a
browser for a quick look.

With Node.js 20 or later, `npm run dev` is a shortcut for that same Python
command. There are no packages to install.

## File map

```text
product-design-portfolio/
├── index.html                 Homepage content and structure
├── recipes/                   The list of recipes, a page for each one, and their paintings
├── eaten-counter/             Counts how many of each everyone has eaten. Runs on Cloudflare (not published by Vercel)
├── building.html              Story of building this portfolio (hidden)
├── styles.css                 Shared design tokens, layout, and mobile rules
├── assets/
│   ├── favicon.svg            Browser tab icon: the black cat's curious face
│   ├── favicon.ico            The same icon for browsers that can't use SVG
│   ├── apple-touch-icon.png   The same icon for phone home screens
│   └── mark.svg               Homepage mark: a black circle
├── black-cat.html             Case study: designing the black cat (hidden)
├── case-study.css             Extra styles for case studies and recipes, built on the tokens in styles.css
├── black-cat/                 The live cat, the case study's figures, and their still pictures
├── activity/                  The GitHub chart, and the numbers it shows (hidden)
├── neocb.html                 Private case study, locked with a password (hidden)
├── docs/
│   ├── hidden-homepage-parts.html  What was taken off the homepage, and how to bring it back
│   ├── code-walkthrough.md    How the code works, with small exercises
│   └── design-decisions.md    Why the design and code look this way
├── CHANGELOG.md               Notable changes, written for people
├── package.json               Shortcuts for previewing and building
├── scripts/build.mjs          Copies website files into dist/
├── scripts/activity.mjs       Gets the GitHub numbers for the homepage chart
├── scripts/lock.mjs           Locks the private case study into neocb.html
├── scripts/locked-page.html   The page that asks for the password
├── snow-cat/                  A saved footer animation, not on the site for now (not published)
├── design-tokens/preview.html Every design token on one page (not published)
├── vercel.json                Tells Vercel how to build the site and what to publish
├── .openai/hosting.json       ChatGPT Sites hosting configuration
└── .gitignore                Files Git should leave out
```

`dist/` is generated. Edit the root HTML and CSS, never the copies in `dist/`.
All paths are relative, so the site can also live under a subdirectory.

## Common edits

| I want to… | Edit |
| --- | --- |
| Change my name, introduction, or links | `index.html` |
| Change width, spacing, or colors | The `:root` variables in `styles.css` |
| Add a page to the navigation | The `.site-nav` links in every HTML file |
| Change Kengo's card on the homepage | The "Recently making" section in `index.html`, and his face in `assets/kengo.svg` |
| Rename or describe a recipe on the homepage | A `.card` in the `.project-list` in `index.html` |
| Add a recipe | Copy a page in `recipes/`, then add it to `recipes/index.html` and `index.html`. Its painting needs a small copy for each: `-medium.webp`, 480px wide, and `-tiny.webp`, 288px wide |
| Change the baking timer | The settings at the top of `recipes/timer.js`, and section 5 of `recipes/recipe.css` |
| Change the bell | `recipes/draw/bell.py`, then run it |
| Bring back a hidden part or page | Follow the notes in `docs/hidden-homepage-parts.html` |
| Tune the homepage cat | The settings at the top of `black-cat/home-cat.js` |
| Give the homepage cat a move from kengo.ca | The lists at the top of `black-cat/borrow.mjs`, then run `node black-cat/borrow.mjs` |
| Move the homepage cat to other cards | `data-ledge` in `index.html`. To leap between two cards, he also needs the two moves named in `black-cat/borrow.mjs` |
| Tune the GitHub chart | The settings at the top of `activity/activity.js`, and section 9 of `styles.css` |
| Update the GitHub numbers | Run `npm run activity` |
| Edit the black cat case study | The words in `black-cat.html`, the figures in `black-cat/figures.js` |
| Edit the private case study | `neocb-draft.html` and `neocb/`, then lock it again (see below) |
| Change the homepage mark | `assets/mark.svg` |
| Change the tab icon | `assets/favicon.svg`, then re-export the `.ico` and `.png` beside it |
| Bring back the snow cat | Follow the steps in `snow-cat/README.md` |
| Describe a site update | Updates in `building.html` and `CHANGELOG.md` |
| Explain an implementation decision | `docs/design-decisions.md` |

The biography is starter copy, not final professional claims. GitHub is the
only supplied contact profile; add email and LinkedIn when their real URLs are
available.

## Build a deployable copy

With Node.js 20 or later:

```sh
npm run build
npm run preview
```

The build script copies only the files in its `websiteFiles` list to `dist/`. It does not bundle,
compile, or transform them. It stops with an error if a page links to something that isn't in
the list, so a hidden page can't be linked by accident. The preview runs on
<http://127.0.0.1:4173>. Hosting uses `dist/` as its public root.

## The eaten counter

The number under the last cookie is the same for every visitor, so it can't be kept in the
browser. `eaten-counter/` is a small program on Cloudflare that keeps it, at
`eaten.yahyazephyr.com`. On your own computer the page uses a separate counter, so trying
things out never changes the real number. Start it in a second terminal:

```sh
cd eaten-counter
npx wrangler dev --port 8790
```

Without it, everything else on the page still works, and there is no number. To update the
real one, run `npx wrangler deploy` in the same folder.

## The locked case study

This repository is public, so the readable version of the NeoCB case study is never
committed. `neocb-draft.html` and `neocb/` exist only on my computer, and Git ignores
them. After editing them, lock the page again:

```sh
npm run lock -- path/to/password.txt
```

That encrypts the words, pictures, and code into `neocb.html`, which is safe to commit.
Use a long random password, because anyone can download the locked page and try to
guess. Changing the password doesn't lock older copies in the Git history again.

## Publish with Vercel

`vercel.json` tells Vercel to run `npm run build` and publish `dist/`. To connect
the site the first time:

1. Sign in to [Vercel](https://vercel.com) with GitHub and import this repository.
2. Keep the settings it reads from `vercel.json`, then deploy.
3. Open the link Vercel gives you and check the pages.

After that, pushing to `main` publishes the site. Pushing another branch creates
a separate preview link. ChatGPT Sites is still deployed separately and does not
update from GitHub.

## Make an update you can explain

```sh
git switch -c codex/update-introduction
# Edit, preview, and check phone-sized layouts.
git diff
git add index.html CHANGELOG.md
git commit -m "Personalize the homepage introduction"
git push -u origin codex/update-introduction
```

Open a draft pull request on GitHub to review the change before merging. A
commit records a saved set of changes. A pull request gives those changes a
place for discussion. The changelog explains notable changes to a reader.
Once Vercel is connected, merging a pull request into `main` publishes the website.

## Design and AI collaboration

The owner selected Gavin Nelson and Bobby Giangeruso as references, chose a
light direction, reviewed the homepage mockup, and requested a readable
implementation. Codex assisted with reference review, mockup, implementation,
and documentation. The [build journal](building.html) records this process.

## Adding a real case study later

Create a new HTML page, reuse the stylesheet, and replace that project's
placeholder title with a link. Include context, your contribution, key decisions,
relevant visuals, and evidence of the outcome. Add the new HTML file to
`websiteFiles` in `scripts/build.mjs` so deployment includes it.
