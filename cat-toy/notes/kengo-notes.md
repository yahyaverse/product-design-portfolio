# Kengo: notes for the portfolio page

What we asked, tried, kept and threw away while making [kengo.ca](https://kengo.ca). These are working notes to write the project page from, not page copy.

- **Quotes** are Yahya's own words from the conversation, with the spelling tidied.
- **"Why"** is only stated as fact where Yahya gave the reason. Claude's own reading is marked *(Claude's reading)*.
- **Numbers** are from simulated play and simulated fingers, unless it says otherwise.
- The [change log](../CHANGELOG.md) lists only what shipped. These notes also cover what didn't.

Started December 23, 2026. Last updated December 25, 2026.

## In short

A toy for friends, made from the black cat already on the portfolio. The page says "Meet Kengo", the middle of the o drops out, and it gets up as a cat you can pick up by the neck, drop, pet and play with.

What the rounds had in common:

1. **He stays simple.** Soft legs, flat colour, few jumps. More realistic legs and more jumping were both turned down.
2. **One thing should cause the next.** The opening only worked once the thing bringing in the words was Kengo himself.
3. **He should never look like a recording.** Sliding feet, identical swats and dead stops between moves were what gave him away.
4. **People need to be told, briefly.** Two handwritten notes, and they leave before he moves.

## Still open

| Question | Where it stands |
|---|---|
| Can you hear the thump on a real phone? | Settled: the softest one, with puffs, made a little louder on December 26, 2026. By measurement, small landings are now slightly louder than one typed key on a phone's speaker, and a big drop is louder than the ball. Nobody has said yet. |
| Is he mischievous enough now, or too much? | Live since December 25, 2026. Nobody has said yet. |
| Does the head-only share picture read as a cat? | Live since December 25, 2026. Not seen in a real message yet. |
| Do the sounds work well on a real phone? | Live since December 25, 2026. Checked in browser tests and by measuring, not by ear on a phone. |
| Can you stroke him on a phone without picking him up? | New rule live since December 24, 2026. It worked in simulations. Nobody has said yet how it feels on a real phone. |
| Should the change log be on the site? | Page and link built, then hidden: "hide the changelog for now". |
| Should he meow? | Built and taken out: "let's remove the meow for now". |
| Is he easy enough to see at night on a dim phone? | Not tested on a real phone. A lighter grey is ready if not. |
| Does walking off one side of a phone and in from the other feel odd? | Live. Nobody has said yet. |
| Do people leave before the first note appears? | It starts about 12 seconds after the page opens. |
| Would sharper swats suit him? | Claude's suggestion, timing only. Not answered. |
| Should the homepage cat get the new turn too? | It still turns the old way. |
| Does the portfolio link to kengo.ca? | It's "its own site, not a page on my portfolio (yet)". |

## Round by round

### 1. Holding him

**Asked:** pick him up by the neck, drop him, and he lands on his feet.

| Tried | Reaction |
|---|---|
| Drawn kicks on an almost rigid spine ([version 1](versions/01-stiff-body/index.html)) | "The body glitches and feels a bit rigid/stiff" |
| A loose skeleton: spine, head, legs and tail each swing on their own ([version 2](versions/02-floppiest-body/index.html)) | "Looking much better", but reduce "the floppiness and leg kicking just a bit" |
| Legs move about half as much, everything slightly firmer | Kept |

**Settled on:** loose, not limp. He hangs from exactly where you hold him, and his feet stay on the ground at first, so he stretches before he lifts off.

**Worth telling:** the first glitch was missed because it was tested with a perfectly smooth fake hand. Real hands move unevenly.

**Later:** he used to get drowsy if you held him still. Changed on December 24: "he should stay annoyed instead of getting sleepy".

### 2. His name

Bashō first, after the poet, then Kengo the same afternoon, after the architect Kengo Kuma. The bar over the ō briefly became a loose stick to play with ([version 3](versions/03-stick/index.html)). Once the name changed, the stick had no reason to be there: "Drop the stick". The letters of his name became his only toys.

### 3. How the words arrive

The most reworked part. The idea never changed: the o is a full black circle, and it falls and becomes the cat.

| # | Tried | Outcome |
|---|---|---|
| 1 | Words fade in and the whole o falls ([version 4](versions/04-whole-o-falls/index.html), and [the first Bashō test](pictures/basho-opening.png)) | Changed so only the middle falls and the "o" stays |
| 2 | Letters drawn stroke by stroke ([version 7](versions/07-stroke-by-stroke/index.html)) | "Doesn't feel very smooth" |
| 3 | He rolls in from off screen as a ball, and the letters tumble out ([version 8](versions/08-ball-from-off-screen/index.html)) | Yahya's idea. Then: start where the m is, and roll slower |
| 4 | Written by one pen, with Tegaki ([version 9](versions/09-one-pen-tegaki/index.html)) | Went back to the rolling ball |
| 5 | On phones, he rolls off the right and back in on the left | "Is this good behaviour or is it awkward?" |
| 6 | On phones, he swoops down and back ([version 10](versions/10-swoop/index.html)) | "I think it looks awkward. Any other ideas?" |
| 7 | [Three sketches](versions/12-phone-sketches/index.html) for phones. Picked: "meet" is already there and he rolls out only his name ([version 11](versions/11-meet-ball/index.html)) | "Let's go with 1 for now" |
| 8 | A text cursor types "Meet Keng", squashes to a dot and becomes the o | Kept |

**Settled on:** the cursor, from the start of [Josh Puckett's Allo video](https://x.com/joshpuckett/status/2122329345670988258), where the cursor becomes the full stop. Here the cursor is Kengo.

**Why it works** *(Claude's reading)*: a cursor jumping to the next line is normal, so the phone problem went away instead of being solved. The stroke version had many small pieces starting and stopping. The ball and the cursor are each one thing doing all the work.

### 4. The lettering

| Font | Weight | Roundness | |
|---|---|---|---|
| Cal Sans | Bold | – | "A heavier weight" |
| Allo | 700 | 100 | First try |
| Allo | 800 | 100 | With a capital M and K |
| Allo | 800 | 38 | "Roundness should be 35–40" |
| **Allo** | **700** | **45** | Kept |

The cursor's rounded ends were flattened too. [All the weights side by side](pictures/lettering-weights.png).

**The name always reads "Meet Kengo".** Every missing letter leaves a grey copy. It began as a leftover from dragging a letter: "maybe we can keep that so the name is always visible".

### 5. How busy he is

**Asked:** "He's jumping too much. I think he should perform more actions, maybe stretching, sleeping, etc."

- Left alone for five minutes, he jumped 16 to 109 times ([version 5](versions/05-jumpy/index.html)). Now it's 2 or 3. Part of it was a bug: he kept leaping at letters he couldn't reach.
- He got six new everyday moves. Yahya then asked for a list of everything he does and cut three: arching his back, scratching his ear and kneading ([version 6](versions/06-three-more-moves/index.html) still has them).
- Then he sat too much: "a little bit more walking could look cool (especially mobile?)". On phones he walked less than 2% of the time, because there was only room for about one step. Now it's about 15% on phones and 20% on computers.

**Settled on:** calm, but never parked. He strolls, stretches, washes and naps, and jumping is rare.

### 6. Making him move like a cat, not a recording

| Noticed | Cause | Now |
|---|---|---|
| Coming out of a stretch "he kinda slides" | All four feet moved along the ground at once | Each foot stays put until he steps with it |
| He looks "a bit low-poly" | Small flat edges in his outline | Smoothed in every move |
| Swatting at a letter you hold looks "looped" | The same half-second swing every time | Eight ways to swat, with either paw, and he gives up for a while |
| "When he's on his back, his legs glitch a bit" | The outline's points were placed as if he was always upright | The points follow his paws round. 19 sudden jumps became none |
| "The motion that's a bit off is when he turns directions" | He squeezed thin, shut his eyes, and played the same drawing backwards | One real turn: head first, then feet, tail last ([version 14](versions/14-old-turn/index.html) switches between them) |

### 7. The jointed walk we turned down

**Asked:** could [a more anatomical cat](https://cat-cursor-xi.vercel.app/#sheet) teach his skeleton anything?

**Tried:** legs whose bones keep their length and bend at the elbow, wrist, knee and hock. In the old walk his elbow bends 13°; in the reference it bends 107°. Compared live, with an old/new switch ([version 13](versions/13-jointed-walk/index.html), [bones shown](pictures/joints-old-new.png)).

**Settled on:** the old walk. "I like the old walk more, I think the new one has too many joints. The old one fits his personality."

**Worth telling:** this is the second time realistic legs lost. The first was the bear round, already on [the black cat page](../../black-cat.html). The more correct walk was the less like him.

### 8. Night

**Asked:** a small moon icon that turns the scene to night, with Kengo asleep, z's, stars and now and then a shooting star.

He's black, so a darker sky hides him. Three flat greys, compared with him asleep and held up ([picture](pictures/night-greys.png)):

| Sky | Contrast with Kengo (1 = invisible) | |
|---|---|---|
| `#424245` | 1.97 | First version, "can we make the sky darker" |
| `#323235` | 1.54 | In between |
| **`#262629`** | 1.30 | "Keep the darker grey" |

A gradient was tried between rounds: "I don't want a gradient sky".

### 9. Telling people they can play

**Asked:** "I think people don't realize you can interact with the cat."

- **"you can pick me up"** writes itself in Caveat after he first sits, with an arrow, and un-writes before his next move. The words, font and timing were Yahya's.
- **"grab a letter to play with me"** follows once you've picked him up and dropped him. The wording is Claude's.
- **"rub my head for purrs"** comes last (live since December 25, 2026). The idea and the words are Yahya's: nothing on the page said you could pet him ([version 20](versions/20-petting-note/index.html)).
  - It waits at least ten seconds after the other notes, so they don't pile up. If he's never been picked up, it doesn't wait for the letters note.
  - Pet him while it's there and it goes, and he purrs. If you've already petted him, it never comes.
  - Its top line is the longer one, so the arrow first ran into the "d" of "head". Now "for purrs" ends under "head" and the arrow has its own space.
- **Grey, not black.** The ground's light grey was too faint for thin strokes, so it's the darker grey of the icons ([picture](pictures/note-greys.png)).
- **Smaller, twice.** About a quarter smaller than they started.

### 10. Petting

**From friends:** a way to pet him, a purr, maybe a meow, and smaller z's.

- **What he does:** leans into your hand and closes his eyes. Keep going and he lies down, then rolls over. Asleep, he stays asleep and purrs.
- **Purr:** rebuilt around [measurements of four real cats](https://lup.lub.lu.se/search/files/3610898/2292764.pdf), because the first one breathed too slowly. Three versions: soft, deep and breathy. Picked: deep.
- **Meow:** built, then removed for now.
- **Haptics on iPhone:** asked for, not possible. Safari on iPhone doesn't let a web page vibrate the phone.
- **Hearts:** "maybe we could get little red hearts". They float up from his head, then were made rounder. Rounder still, they stopped looking like hearts at that size ([picture](pictures/heart-and-moon-shapes.png)). Then "can we use the heart from here", the ♥ on [Allo's page](https://allo.joshpuckett.me/). It's a character in the font, so he now uses it at the same weight and roundness as "Meet Kengo" ([ours beside Allo's](pictures/allo-hearts.png)). Then "can the heart be rounder" while still using Allo. Turning the font's own roundness up from 45 to 100 mostly softens the tip, and barely shows at 12 to 18 pixels, so the shape is also grown by a twentieth of its width all round, which rounds everything. Twice that started to fill in the dip between the lobes ([all three hearts](pictures/three-hearts.png)). The third is on kengo.ca.

### 11. Stroking or picking up?

With a mouse it's easy: moving over him pets him, pressing and dragging picks him up. On a phone, both start with a finger landing on him.

**First rule:** sideways or down is petting, up is picking up ([version 15](versions/15-strokes-pick-him-up/index.html)).

**What happened on a real phone:** "it kept sliding Kengo as I tried to pet him".

**Why:** real strokes curve. They drift up, cross his ears and run off his side, and each of those counted as picking him up.

**New rule:** any rubbing is petting. Only a clear, mostly straight pull up past the top of his head lifts him. He stretches towards your finger first, so you can tell it's about to happen.

| Simulated on phone and tablet sizes | Before | After |
|---|---|---|
| Strokes that picked him up by mistake | 41 of 105 | 12 of 420 |
| Pulls up that didn't lift him | 0 of 60 | 3 of 300 |

**Now live**, with the rounder heart ("Update kengo.ca"). Still to hear: how it feels on a real phone.

**Worth telling:** like the first glitch in round 1, this got through because the simulated finger was too tidy.

### 12. The corner icons

X, sound and moon, in the top right once the opening is over. Yahya asked for the X link and the sound button once he could purr. After [Raul Dronca's settings icons](https://www.rauldronca.com/craft/system-settings), the sound and moon got a soft grey body with one crisp detail ([picture](pictures/icons.png)).

### 13. The page around him

- **Ground:** a light grey area (`#dbdbdb`) instead of a black line.
- **iPhone Safari:** the white and the grey run behind the browser's bars, using [Josh Puckett's technique](https://joshpuckett.me/seamless-mobile-safari).
- **Its own site:** kengo.ca, for friends.

### 14. Sound for the opening

**Asked:** "can we add some sounds when the Meet Kengo types and the ball drops", with [@web-kits/audio](https://audio.raphaelsalaja.com/) or [ruido](https://ruido.ana.sh/).

**How:** both libraries make sounds from short recipes instead of recordings, as his purr does. Their recipes are written straight into `sound.js` (both are MIT licensed), so there is no library to load. The splats are our own.

**To choose from** ([version 16](versions/16-opening-sounds/index.html)):

- **Keys:** a keyboard, the typing from ruido's own page. Added after "for the typing why didn't you use type from ruido". Claude had used the typing from two of ruido's other packs, and not said there was a different one on the page. It uses ruido's own numbers, and was measured against its real package: as loud to within half a decibel. The ball and the splat are the water ones.
- **Water:** each key is a tiny drop, after ruido's "drop" pack. It goes with the ink.
- **Wood:** knuckles on a table, after ruido's "wood".
- **Soft:** fingertips, after the "soft" set in @web-kits/audio.

In each, the space (or the new line on phones) is a lower key, the dot pops up into the ball, the ball lands with a splat, and every drop it throws up makes its own small sound as it comes down. Typing is quieter than his purr, the splat a little louder.

**The landing:** "I don't like the sound of the ball hitting the ground. What other options do we have?" The splat was our own: a falling note, a splash, a bubble and five little drips. It's out. Now one short sound, from one of the two libraries, made lower and as loud as each other ([version 17](versions/17-landings/index.html)):

- **Bounce:** a soft, round thump.
- **Drum:** a low, warm tom.
- **Drop:** one clean drop of water. The ball pops up with the same sound, higher.
- **Wood:** a knock on a table.
- **Key:** the typing again, lower and heavier.
- **Note:** a soft mallet on a marimba.
- **None:** silence.

**Settled:** Drop. With it, the typing stays on Keys. The other sounds are out of the code, and still playable in versions 16 and 17.

**A tap when he hits a letter:** "can we add a tap noise when he hits a letter". It's the typing from ruido's felt pack: a keystroke through cloth, for a soft paw. It was chosen over that library's own "tap", which rings like a glass ([version 18](versions/18-paw-tap/index.html)).

- It plays when his paw really touches a letter: a swat, a leap, or a pounce that pins one. A miss is silent.
- It's as loud as one keystroke, a little lighter while you're still holding the letter, and never quite the same twice.
- In seven minutes of play in a test, he hit a letter about every second and a quarter while one was held out to him.
- On a phone, sound can only start once a finger has lifted. So if the first thing you do is pick up a letter and hold it, his taps are silent until you let go. Starting with a tap would have solved that too.

**A mistake worth telling:** a fade added at the end of every sound for safety made them all too long and dull. It only showed when they were measured next to ruido's own.

**The catch:** browsers keep a page silent until you touch it, and the opening plays before that. Tested in Chrome: a first visit makes no sound at all. So the preview has two ways to start: by itself (silent on a first visit, unless you tap while he types), or with a blinking cursor and a handwritten "tap to meet me".

**The cursor turning into the ball:** "the sound of the caret turning into the circle can we improve it". The old sound didn't fit the movement. The cursor squashes down for a fifth of a second, and that was silent. The ball then takes about 0.13 seconds to spring open, but the sound had finished rising after 0.04, and hummed on for a third of a second. New ones to choose from ([version 19](versions/19-cursor-to-ball/index.html)):

- **Drop:** the landing's own drop, higher, so the two are a pair.
- **Slide:** the pitch falls as the cursor squashes, and rises as the ball opens.
- **Double:** two quick little drops, ruido's sound for a switch.
- **Spring:** the pitch is how open the ball is, moment by moment, so it goes a little too far and settles when he does.
- **Key:** one more key, a bit louder, as if the o were the last letter he types.

**Settled:** Drop. The ball now pops up and lands with the same drop of water, high and then low. Claude had suggested Slide. The others are out of the code, and still playable in version 19.

**Live:** the opening's sounds and the paw tap went on kengo.ca on December 25, 2026.

**The start, settled:** by itself. Claude suggested waiting for a tap, so friends would hear the typing on their first visit. The page still opens the way it always has: on a first visit the opening is silent unless you touch the page while he types, and then the rest of it has sound. The tap version, with its handwritten "tap to meet me", is still playable in version 18.

**Telling ruido's maker:** Ana, who makes ruido, posted about people using it, and Yahya wants to reply so she knows Kengo does. Asked: "do you think we need to improve or change anything?" Nothing on the site has to change first. The catch is that on a first visit the browser mutes the opening, which is where most of ruido's sounds are, so a link alone could seem silent. Suggested: reply with a short clip that has sound. Her Showcase page asks for clips too. The reply is drafted, not sent.

- **The clip** ([kengo-ruido.mp4](clips/kengo-ruido.mp4), 16 seconds): the opening, then a letter is held in front of him, he bats it five times, pounces on it when it's let go, and walks off with it. It's the real page, filmed frame by frame, with its own sounds.
- Three things differ from a visit: the mouse pointer is drawn in, the first handwritten note is left out, and everything is 5 decibels louder.
- Several takes were tried. This one was chosen because it ends with him taking the letter.
- **Remade** (2026-12-26): "remake kengo-ruido but with the dust marks when he lands". Now dust puffs up when he lands his pounce, first by his front paws and then by his back ones. The rest of the clip and its sound are the same.
- **And once more, with the smaller dust:** that second version had more dust than the site, where only drops made any. Once his own jumps made dust on kengo.ca too (see section 18), the clip was filmed again from the live site, so it shows what a visitor sees.

**A video for X (2026-12-26):** Yahya asked for "another video of the website intro more like" one by Teki (@tekigg), who showed a new portfolio site. What that video does: the page sits in a rounded frame on a soft grey backdrop, the opening plays untouched, then come close-ups of one thing at a time, and between them the whole frame whips off to the left while the next one whips in. It ends by pulling back to the full page.

- **Ours** ([kengo-intro.mp4](clips/kengo-intro.mp4), 28 seconds): the opening, moving in on him as he rises; batting a letter; picked up, swung and dropped; petting; then back out to the full page, a click on the moon, and he goes to sleep.
- Only the style is borrowed. It's the real page, filmed frame by frame, with its own sounds and no music.
- What differs from a visit: the mouse pointer is drawn in, the handwritten notes are left out, the camera moves in and out, everything is 5 decibels louder, and the shots are separate takes.
- Tuned while filming: he was first held up in front of the word, which hid both, so he's now held beside it.

### 15. The share picture

**Asked:** "do we have an opengraph image? can we make one that is something like this? with his head peeking out over the ledge?" It came with a screenshot of him rising out of his puddle.

- There already was one: the words "Meet Kengo" with the ball for the o, and no cat ([old one](pictures/share-picture-old.png)).
- The new one is that same moment, 3.3 seconds into the rise, when one eye is wider than the other ([new one](pictures/share-picture-peeking.png)). No words, because the link's title already says "Meet Kengo".
- Live since December 25, 2026. He's in the middle, so apps that cut it square keep all of him.
- The site's own outline looked bumpy four times as big, so this one is drawn from his smooth original, with the neck tidied by hand.
- **Changed the same day:** seen in a real message, "it doesn't look like a cat because the arms look weird. Maybe we just do the head? On a static image the head from blob isn't clear." When he moves, the black at the sides is a puddle. In a still picture it looks like two flat arms.
- Now, and live since the same day, it's the head from the site's icon, behind the ledge ([picture](pictures/share-picture-head.png)). Tried and dropped: showing his chin (a head on a table), and hiding him up to the eyes (the ledge cut them off).

### 16. Counting who plays

**Asked:** "do we have that counter of people that have played with kengo?" There was only Cloudflare's count of visits. Choices: hidden, or a line on the page. **Settled:** "Yes, but hidden".

- Live since December 25, 2026. One is added the first time someone picks him up, pets him or takes a letter, once in each browser. It starts from 0.
- **"so it didn't count all the visits from my friends?"** No. It started on December 25, 2026, after most of them had been, and it counts playing, not visits. They count the next time they play. Cloudflare's own count has the earlier visits.
- It keeps one number. Not who it was, and not when. The browser remembers it has been counted.
- To read it, open kengo.ca/played. Nothing links there, but anyone who knows the address can read it.
- **A funny bug:** Kengo has his own "fetch", for going to get a letter, and it had replaced the browser's. So asking for one more sent him after a letter, and nothing was counted.

### 17. A bit more mischief

**Asked:** "his personality seems to be sleepier. Maybe we can make him a bit more mischievous when a user isn't interacting with him? Just a bit more."

- **Measured first**, 40 minutes left alone: asleep 27% of the time and lying down 13%. He stole two letters and then never again.
- **Less sleep:** naps are shorter, rarer, and wait 50 seconds instead of 25. Now he's asleep about 11% of the time.
- **New habit:** he goes up to a letter he already knocked down, bats it across the floor, watches it go, and then washes as if nothing happened.
- **Running off with it:** a letter up against the side can't slide, so he picks it up, turns round and carries it off. Before, he put it down in the same spot.
- **Stealing:** up to three letters lying around instead of two, a little more often.
- **Not more jumping:** that was turned down earlier. It's still about 2 jumps in five minutes.
- **Live** since December 25, 2026.

### 18. A thump when he lands

**Asked:** "can we add a thump when you drop him on the ground with little friction dust marks?"

**The thump, to choose from** ([version 21](versions/21-thumps-and-dust/index.html)). All three are our own, and equally loud:

- **Soft:** one low, padded thump. Claude's pick, because it's the closest to what was asked.
- **Paws:** two light pats, front paws and then back, the way a cat really lands.
- **Floor:** a thump with a hollow wooden floor under it.

**The dust, to choose from** ([picture](pictures/thump-dust.png)):

- **Puffs:** small round clouds that swell and shrink away. Claude's pick: they're round and flat like he is.
- **Lines:** three short strokes on each side, like in a comic.

**Settled:** "use soft and puffs, but can we make it even a bit softer? Cats are quiet when they land."

- Two quieter ones were made to compare with it ([version 22](versions/22-softer-thumps/index.html)): **Softer**, about 5 decibels down, and **Softest**, about 9 down, or half as loud. Claude suggested Softer. **Settled:** "Use Softest".
- Both swell up for a moment instead of starting with a knock, and the brightest part of the sound is gone.
- The first try was quieter but hissed more, so it didn't sound softer. The hiss is out.
- The first Soft, Paws, Floor and Lines are still playable in version 21.

**How it works:**

- The further he falls, the louder and lower the thump, and the bigger the dust.
- Thrown sideways, he slides a little. More dust goes the way he's going, and he leaves a small puff behind him.
- At first it was only for when you drop him, and he landed his own jumps silently, "as a cat should". That was Claude's choice, and it changed (below). Put down gently, with his feet already on the ground, he makes no sound.
- With reduced motion he fades down instead of falling, so there's no thump and no dust.
- A phone's speaker can't play a note that low, so the first thumps would have been quieter than a key there. More of the sound is now higher up.
- **Asked later:** "does this use ruido?" The thump doesn't: its numbers are our own. It is played the way ruido plays its sounds, with the same small room around it. The keys, the ball and his paw on a letter are ruido's own sounds, and the purr is ours too.
- **Tried and dropped:** puffs and lines together (too busy), and smaller puffs (they looked like crumbs, and his head hid the front ones).
- **Live** since December 25, 2026.

**His own jumps too:** "also when he jumps himself and lands, we should hear the thump".

- It's the same thump, and only how hard he comes down makes it louder. A leap at a letter in the words is in the middle of the range, and a low pounce is near the quiet end.
- When he pounces and catches the letter, you hear the tap of his paw and the thump together.
- The dust was still only for when you drop him, because only the sound was asked for. That changed later (below).
- The preview got a "Make him jump" button, because left alone he only jumps about twice in five minutes.
- **Live** since December 25, 2026 ("Update kengo.ca").

**A little louder:** "can we make the thumps a little bit louder".

- Measured for a phone's speaker, his small landings were only about as loud as one typed key, so they were easy to miss.
- The preview compares three: **Now**, **A bit louder** (3 decibels up) and **Louder** (5 up). Claude suggests A bit louder. The top one is close to "Softer", which was passed over earlier for being less quiet.
- Only the loudness changes, for drops and for his own jumps alike.
- **Settled:** "A bit louder". **Live** since December 26, 2026.

**Dust for his own jumps too:** after the clip for ruido's maker was remade with dust under his pounce, Yahya wanted to see the same on kengo.ca.

- Every landing now kicks up dust, whether you dropped him or he jumped. When he pounces, his front paws land first, so their dust comes first too.
- **How much, to choose from:** "Like the clip", where it's never less than a middling amount, so that it shows, or "Smaller", where only how hard he lands counts, as when you drop him. The difference shows most when he pounces.
- **The dust now goes behind the letters** lying on the ground. Before, it was painted over them, which left grey dots on a black letter.
- **Settled:** "Smaller", so it's the same rule for every landing. **Live** since December 26, 2026.

## How we worked

- **Preview first.** Changes went to a private copy, and to kengo.ca only when Yahya said so.
- **Side by side.** The walk, the turn, the greys and the purrs were chosen by switching between versions, not from descriptions.
- **Short reactions did the steering.** "Kinda slides", "too many joints" and "looks awkward" each led to a specific cause.
- **Friends counted.** Petting, the purr and the smaller z's came from them.

## What could go on the page

| Figure | Made from |
|---|---|
| Pick him up: stiff, floppy, now | Versions 1 and 2, and the live page |
| Eight ways to say "Meet Kengo" | Versions 4, 7, 8, 9, 10, 11, 12, and the live page |
| Old walk or jointed walk? | Version 13 |
| Old turn, new turn | Version 14 |
| How dark can night get before he disappears? | [night-greys.png](pictures/night-greys.png) |
| Stroke or pick-up: draw the finger's path and show what he does | Version 15 and the new rule |

## The saved versions

Open any `index.html` in [versions](versions/) in a browser and it runs. They share the drawings in `versions/clips/`. Versions 10 to 12 are about phones, so make the window narrow, and version 15 only shows its problem with touch. Versions 16 and 17 have buttons at the bottom to switch between the sounds, 18 has the two ways to start, 19 has the cursor turning into the ball, 20 can show the petting note straight away, 21 has the thumps and the dust, and 22 the softer thumps.

More pictures: [the letters drawn stroke by stroke](pictures/stroke-by-stroke.png), [the three phone sketches](pictures/phone-sketches.png), [the walk, old and new](pictures/walk-old-new.png), [the dust when he lands](pictures/thump-dust.png), [the note sizes](pictures/note-sizes.png), [petting](pictures/petting.png) and [hearts](pictures/hearts.png).

Two that shipped are in git instead: the rolling ball in its final form (`d373433`) and the gradient sky (`68f288d`).

## Adding to these notes

For each new round, write down: what was asked, in the words used; what was tried; what was kept or dropped; and why, if a reason was given. Dropped ideas matter as much as kept ones. Save a runnable copy or a picture before replacing something, and move settled questions out of "Still open".
