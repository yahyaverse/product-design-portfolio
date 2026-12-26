# Shibuya Crossing, for the basketball toss

The street in the game stands on real map data and is painted by hand (in code). Nothing in this folder is loaded by the game.

1. `from-map/` read the data and wrote `city.json`: only the walls that can be seen from round the hoop, in metres east and north of 35.65950, 139.70055. `planes.json` and `visible.json` are steps on the way. The scripts are kept as a record; they expect the downloaded files next to them.
2. `paint.js` paints every wall, sign, the road, the lamps and the pole. The wall numbers are the places in `city.json`.
3. `build.js` puts it all in `../../scene/`: `walls.webp`, `tiles.webp`, `road.webp`, `marks.webp`, `strokes.webp`, `pole.webp` and `city.json`. Open `index.html` and run `Build.all()` in the console; saving needs a small local server that accepts the files (port 8793).

How the look works, all in `paint.js` unless it says otherwise:

- Walls are pressed into the dark (`press`) before the signs go on, so only lights stay bright.
- Signs are painted like the ball (`facets`, then `printed`): flat patches, a dark and a bright second print, dots, one or two slices knocked sideways, loose strokes.
- The light round the signs, and the sign that jumps now and then, are drawn live in `../../street.js`.

To move the hoop or turn the view, change `HOOP` and `TURN` at the top of `build.js`.

## Where the data comes from

- Buildings and pavements: PLATEAU, the 3D city model of Shibuya-ku, 2025 (Ministry of Land, Infrastructure, Transport and Tourism, Japan), mesh 53393595 and 53393596. CC BY 4.0.
- Names, yellow guide paving, traffic lights: © OpenStreetMap contributors, ODbL.
- Zebra crossings: measured from the aerial photo of the Geospatial Information Authority of Japan (GSI).
- Signs: read from the model's own pictures and from a street photo. Every brand has one letter changed (IDEA, STARDUCKS, TOWEL RECORDS), because the game is public. Place names are real.

The game shows a small credit line for these at the bottom of the feedback window. Keep it: the licences ask for it.
