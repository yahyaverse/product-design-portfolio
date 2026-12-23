# Product design portfolio

A small, light portfolio built with HTML and CSS. It starts with an introduction,
a case study about designing a black cat, a private case study, and
a journal about building the site itself.

This is also a learning project: the code should be understandable enough to
change with confidence. There is no framework. The only browser
JavaScript is in `black-cat/`, which runs the cat on the homepage and the figures in
its case study, in `moving-letters.js`, which animates words that change, in
`page-fade.js`, which fades between pages, in the clock in `index.html`, and in
`neocb.html`, which unlocks a private case study.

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
├── building.html              Public story of building this portfolio
├── styles.css                 Shared design tokens, layout, and mobile rules
├── page-fade.js               Slides the navigation pill and fades between pages
├── moving-letters.js          Slides letters into place when a button or the clock changes
├── assets/
│   ├── favicon.svg            Browser tab icon: the black cat's curious face
│   ├── favicon.ico            The same icon for browsers that can't use SVG
│   └── apple-touch-icon.png   The same icon for phone home screens
├── black-cat.html             Case study: designing the black cat
├── case-study.css             Extra styles for case studies, built on the tokens in styles.css
├── black-cat/                 The live cat, the case study's figures, and their still pictures
├── neocb.html                 Private case study, locked with a password
├── docs/
│   ├── code-walkthrough.md    How the code works, with small exercises
│   └── design-decisions.md    Why the design and code look this way
├── CHANGELOG.md               Notable changes, written for people
├── package.json               Shortcuts for previewing and building
├── scripts/build.mjs          Copies website files into dist/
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
| Rename or describe a project | A `.card` in the `.project-list` in `index.html` |
| Fill in a placeholder project | A line in `.project-lines` in `index.html` |
| Tune the homepage cat | The settings at the top of `black-cat/home-cat.js` |
| Move the homepage cat to other cards | `data-ledge` in `index.html` |
| Animate other words that change | Add `data-moving-letters` to the element, and load `moving-letters.js` on its page |
| Edit the black cat case study | The words in `black-cat.html`, the figures in `black-cat/figures.js` |
| Edit the private case study | `neocb-draft.html` and `neocb/`, then lock it again (see below) |
| Change how pages switch | `--duration-leave`, `--duration-slide` and `--duration-arrive` in `styles.css` |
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

The build script copies only public HTML, styles, browser JavaScript, and assets to `dist/`. It does
not bundle, compile, or transform them. The preview runs on
<http://127.0.0.1:4173>. Hosting uses `dist/` as its public root.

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
3. Open the link Vercel gives you and check both pages.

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
