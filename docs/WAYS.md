# Second ways: the road below a flyover or above an underpass

A second way is a real road that leaves the main one on the left, runs beside or below it, and joins it again. There are three places, each in both directions: Chandni Chowk, the Sixth Road and Committee Chowk. The rider chooses by riding. At the two flyovers, keep left before the ramp to go below, or stay right to go over. At Committee Chowk, keep left to stay on the street, or stay right to go through the underpass. There is no menu and no switch.

## Where the parts are
| Part | File |
|---|---|
| Real line, widths, heights | `tools/map/ways.mjs` writes `ways` and `links` into `public/map/route.json` |
| Path of each way | `src/core/route.js`: `route.ways`, `route.links`, and `route['chandni-n']` |
| Asphalt, kerbs, the painted island | `src/core/ground/net.js` and `build.js` |
| Beams, piers, ramp wall, lamps | `src/landmarks/flyover/deck.js` and `src/look/ground.js` |
| Blue sign, yellow and black block, post | `src/landmarks/fork/index.js` |
| Which road the bike follows | `src/ride/ways.js` |
| Traffic that goes below | `src/ride/branches.js`, used by `drivers.js` |
| Street people, stalls, parked rickshaws | `src/city/below.js` |
| Cars on Iqbal Road that cross both streets | `src/ride/iqbal.js` |

## How the choice works
- At the fork both roads share the asphalt. A line runs between them. 0.6 m left of it the bike follows the way. 0.4 m right of it the bike follows the main road again.
- Only the road that is followed changes. The place, the heading and the height of the bike stay.
- After the nose the island parts the two roads. At the merge the same line works the other way round.
- The kerb is open where the asphalt is shared, so there is no invisible wall.

## Beside an open cut (Committee Chowk)
- `net.js` marks such a way as `deep`. The wall of the ramp starts at the yellow block, one metre above the street. A plain ledge lies behind it.
- Above the covered box both halves of the street are one plain surface (`shell.js`). A rider can turn round there. Side streets end at the street and do not hang over the wall (`addChunk`).
- Cars on Iqbal Road wait at the edge until nobody comes. After 7 seconds one of them pushes in, and the street traffic lets it over. They always wait for a rider who comes.
- The stairs of the Metro station moved 2.4 m to the west, and the outer legs of five Metro frames moved up to 1.3 m. `tools/map/ways.mjs` does this. A side street there is now 3.4 m wide, not 4.8 m.

## Add a way
1. Find the numbers of the map roads that it replaces.
2. Add a row table to `WAYS` in `tools/map/ways.mjs`: metres along the main road, gap from its left edge, width, lanes. A gap below 0 means shared asphalt.
3. Set `nose` to the two places where the island starts and ends.
4. Run `node tools/map/ways.mjs --check`. It shows the room to houses and columns, and the slope. Then run it without `--check`.
5. Add the sign text in `src/landmarks/fork/index.js` and the bridge in `deck.js`.
6. Run `node src/city/dev/known.mjs` and `node tools/feet.mjs --save`, then the checks below.

## Checks
| Check | What must be 0 |
|---|---|
| `tools/map/ways.mjs --check` | houses nearer than 0.5 m, columns nearer than 0.4 m, slopes over 6% |
| `tools/ways_check.mjs --part=ground` | bent lane dashes, holes, wrong heights, things lower than 4.4 m over the road |
| `tools/ways_check.mjs --part=ride` | jumps, wrong choices, late changes that fail, a turn below the deck that gets stuck |
| `tools/ways_people.mjs` | people, things, trees and houses on the lanes |
| `tools/ways_traffic.mjs` | overlaps and jumps of vehicles |
| `tools/crossing_test.mjs` | cars on Iqbal Road that touch others, or wait longer than a minute |

`tools/way_shot.mjs` takes pictures along a way with one page start.

## What is real and what is a guess
- Read from the map: the line of both roads and the crossing below the deck.
- Read from Google pictures of 2026: three lanes at the crossing, the turn south of it, the text of the northbound sign, stalls and parked rickshaws below the deck.
- Sixth Road, read from pictures of May 2026: three lanes right beside a ribbed grey ramp wall, parking below the deck. The turn below the deck is OpenStreetMap way 1302809174.
- Fitted: widths are cut to the room between the drawn ramp, the houses and the Metro columns. The Metro columns 158, 181 and 209 to 215 moved so that they do not stand on a lane.
- Committee Chowk, read from pictures of August 2026: two lanes, a grey ledge and the plain back of the tiled wall on the right, shops on the left. The lines are OpenStreetMap ways 230837989 and 230837988. The street has one lane at south 18700, because a house leaves 5.5 m.
- Guess at Committee Chowk: both blue signs, the yellow block, and how the cars at the crossing give way. No picture of 2026 shows the crossing on the street.
- Guess: the text of the southbound sign at Chandni Chowk and of both signs at the Sixth Road, the exact places of the stalls, the share of traffic that goes below (about 4 of 10).
