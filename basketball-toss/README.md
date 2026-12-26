# Basketball toss

Swipe a painted 3D ball into a hoop on Shibuya Crossing. No libraries and no build step.

- `game.js` the throw, the spots, the hoop and the net. Things to tune are at the top.
- `look.js`, `paint.js` how the ball, net and board look. `street.js` draws the street, `sound.js` makes the sounds.
- `glass.js` the glass of the buttons and windows. How clear, how curved and how dark it is, is at the top.
- `edges.js` gives Safari's bars on an iPhone the colours of the sky and the road.
- `scores.js` your name, the leaderboard and the feedback window. `worker.js` saves them on Cloudflare.
- `fonts/` Cal Sans for the windows, from https://cal.com/font, and Sedgwick Ave Display for the name on the sticker, from Google Fonts. Both are free to use, as long as the licences stay with them.
- `design/` how the street and stickers were made. It never goes online.

## Try it here

```bash
npx wrangler dev --port 8794
```

It uses a test database on this computer, with players and scores of its own. The first time, make its tables:

```bash
npx wrangler d1 migrations apply basketball-toss --local
```

## Put it online

The address is hoops.yahyazephyr.com, set in `wrangler.jsonc`. This sends the newest version there:

```bash
npx wrangler deploy
```

`preview.jpg` is the picture people see when you send them the link. Make a new one if the street changes.

## Look after it once it is online

How many people have played is at `/played` on the game's address. Nothing in the game links to it.

Read the feedback, newest first:

```bash
npx wrangler d1 execute basketball-toss --remote --command "SELECT datetime(at/1000,'unixepoch') AS sent, name, words FROM feedback ORDER BY at DESC"
```

Take a name off the leaderboard (they still count as a player):

```bash
npx wrangler d1 execute basketball-toss --remote --command "UPDATE players SET name = NULL WHERE name = 'the name'"
```

What it keeps about people: a made-up id for each browser, the name they type, their best streak, when they first played, and feedback they send.

Cloudflare also adds its own small visit counter (Web Analytics) to the page. It isn't in these files; it is a setting in the Cloudflare dashboard.
