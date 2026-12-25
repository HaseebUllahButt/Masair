# Committee Chowk underpass

Murree Road goes down between tiled walls, below Iqbal Road, and up again. The Metro runs above. Pictures and dates: `../.pindi-data/ref/underpass/sources.md`.

## What the place is like

| Thing | Value | How we know |
| --- | --- | --- |
| Open cut with walls | north 2694 to 3090, 396 m | map |
| Covered box | north 2871.5 to 2896, south 18642.5 to 18667, 24.5 m | between two Metro piers in the ride video; the time inside at about 10 m/s gives 25 m |
| Lanes | 3 each way | video |
| Clear height | 5.0 m | map levels and picture proportions, not a sign |
| Walls | base band of 45 cm plates 1.35 m high, then bays: small tiles from navy to clay to cream, and bricks with a green panel | Street View, August 2026 |
| Middle | one planted strip with the piers, black and yellow kerbs, no wall | video, Street View |
| Box | one for each way. Outer wall has plates, inner wall is bare dark concrete with torn white patches and a round end | video |
| South face, northbound | two pale concrete panels in front of the old beam | video |
| South face, southbound | grey mosaic beam with stars and flowers, steel rail on top | video |
| Lamps | small floodlights at the top of both walls. Off by day in the video | video; the 6 m spacing is read, the night colour is a guess |
| North face | the same mosaic beam and rail on both ways | guess, no picture found |
| Writing on the beam, height bar | none seen | video |

The streets on both sides of the cut can be ridden too: [WAYS.md](WAYS.md).

## Where it is

- `src/landmarks/underpass/shell.js`: the box. It is written into the ground mesh of its chunk, so it adds no draw. `covered(path)` gives its start and end.
- `src/landmarks/underpass/eyes.js`: the eyes open slowly inside, so the exit is bright and soft for a moment.
- `src/look/ground.js`: `TILES`, `box()` and `boxGlow()` draw the surfaces (codes 40 to 44) and the lamp glow.
- `src/core/ground/build.js`: the ramp walls (`sunk`) and the planted strip.

## Tests

- `node src/landmarks/underpass/dev/probe.mjs`: triangles, pieces cut away, clear height.
- `node src/landmarks/underpass/dev/glsl.mjs`: compiles the ground shaders in a second, without a browser.
- `node src/landmarks/underpass/dev/edge.mjs`: is anything over a lane between 6 cm and 4.5 m?
- `node src/landmarks/underpass/dev/sound.mjs`: does the echo start and stop where the walls stand?
- `pq cpu node src/landmarks/underpass/dev/echo.mjs`: is the echo loud enough to hear?
- `pq pic node src/landmarks/underpass/dev/shoot.mjs --at=n2820,s2900:-60 --out=shots/x`: many views from one page load.
