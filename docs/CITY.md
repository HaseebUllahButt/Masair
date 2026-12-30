# The city

Turns each map chunk into a street. Pure number work runs in a worker; the main thread only hands
finished pieces to the graphics card, one per frame.

| File (src/city/) | Does |
| --- | --- |
| index.js | `createCity(ctx)`: decides what to load, show and drop |
| worker.js | places the whole city once, then builds one 64 m cell (near or mid detail) or one 256 m chunk of far blocks |
| feed.js | sends each new piece to the graphics card in small parts over several frames, before it is shown |
| strips.js | cuts the walking strips where the street changes, and says how many shops stand beside each |
| claims.js | the shared placement grid: footprint and height range of everything |
| layout.js | puts things in the grid in this order: Metro, landmarks, buildings, shop fronts, walking strip, poles and wires, bus stops, service lane, trees, parked vehicles and stalls, people |
| roads.js | the road lookup from src/core/ground/net.js with a cache; the check fails if the two ever differ |
| plots.js | map outlines to building plots that keep clear of roads, Metro and neighbours |
| places.js, landmarks.js | the known places: where they stand, and the models from src/models |
| building.js | the facade kit: ten front styles, shops, side walls, roofs |
| props.js, roadside.js | street objects, and the drawing of one cell |
| clear.js | people keep clear of a lying rider |
| people.js, life.js | eight kinds of people, joints bent on the graphics card, walkers and crows |
| parked.js | parked cars, vans, coaches and rickshaws, with the models of the traffic |
| trees.js | seven species: trunk and limbs, then ragged leaf sprays on uneven masses |
| sides.js | back houses, boundary walls, open plots, side streets and far roofs (owner: SIDES) |
| steam.js | steam above the pans of the kitchens (owner: LANDMARKS) |
| material.js, mesh.js | the one shared material, and the mesh builder with three tiers (solid, soft, fine) |
| wares.js | what stands inside a shop and on its step: by the name on the board, real shops by their kind or name |
| kinds.js | shop kind on the map -> goods, colours and fitting made-up names |

Test page: /city.html (links jump to each section, W A S D to walk, drag to look).

## Nothing overlaps

Each thing claims its space before it may exist. If the space is taken it moves, gets smaller or is left out.
The Metro columns, stairs, beams and landings come from `metro.zones`. Shop fronts only reach out as far as their claim.
A strip beside the kerb stays empty for walkers. They go up one line and back on the other at one pace, so they never meet.
The number of walkers follows the shop fronts beside the strip: a crowd in the bazaar, one here and there where no shop stands.
Beside each line of walkers lies `walk room`: nothing placed later (pole, crate, board, parked bike) comes nearer than half a metre.
Fruit crates stand by stalls and shops, never at the kerb, and 0.9 m from any vehicle.
The arm of a street lamp claims its space too. A pole without room for the arm has no lamp (`it.dark`).

    pq cpu node src/city/dev/check.mjs [--show]    # about a minute, fails on any overlap

The check does not trust the grid. It draws every building, object and wire of every cell and tests each corner point
against everything else. It also tests roads, people, walkers and tree sizes. Not tested: traffic and the median (CORE).
Run it again after every change of the map or of the Metro.

## Detail by distance

- Near: 38 to 120 m by quality level (38 m on low, 86 m on high). Fine parts (rails, goods, small wires) only within 22 to 60 m (34 m on high).
- Mid: to the view distance (900 m on high). Same building, colours and signs, flat windows, no small parts.
- Far: rows behind the first one, 75 m or more from the road. Blocks with a window picture.
- People: full bodies within 32 m on high, light ones to 135 m. Trees: full within 40 m on high.
- Low (phones) also leaves out the back walls of far houses and the depth-first drawing.
- Parked bikes keep a simple form of a few boxes far away, in their own colour.

All come from the same dice (the plot id), so a building keeps its look when it changes level.

## Quick start

- A real ride sets `ctx.startPos`. The worker then plans the road in round windows: 480 m round the start first, wider ones (view * 1.25 + 100 m) as the rider goes on, up to 3 km ahead. Tests (shot, bench, auto) set no startPos and get the whole road at once.
- A window plans 220 m more than it keeps (MARGIN in layout.js). What it keeps is exactly what the plan of the whole road has: `node src/city/dev/windows.mjs` compares every cell. So a dice seed must come from the thing's own place or id, never from its number in a list.
- `src/city/known.js` holds the known places and the walking strips of the whole road, so no start has to look for them. Run `node src/city/dev/known.mjs` after a change of map or placement; check.mjs fails when the file is old.
- `src/city/heights.js` holds how far the drawn ground lies over or under the plan at each wheel and foot beside Murree Road (`src/city/settle.js` puts it in after the plan is made; bikes and cars also tilt). Run `node tools/feet.mjs --save` after `known.mjs`, each time houses, things or the ground beside Murree Road changed. `node tools/feet.mjs` fails when the file is old, or when a wheel or foot is more than 3 cm off the drawn ground without a reason. A block that moved without a new file keeps the old smooth heights.
- `pq pic node src/city/dev/quick.mjs` rides with windows and fails when a block near the rider is missing for more than a second.
- Low quality loads the small sheets from public/tex/low (tools/map/low.sh makes them).

## Night

Everything follows `ctx.time.lamps` (0 to 1). There are no real lights in the city part.

- Things that also shine by day (shop rooms, sign boxes) get stronger. Things made with `atNight(level, kind)` from mesh.js shine only with the lamps: windows of flats, coloured tubes, bulbs, strings of small lights.
- About 4 in 10 flat windows are lit. The place of the window decides it, so it stays the same at every distance.
- White and cream signs (every part of the sign's own background colour above 60 %) glow about a third as strong as the others at night, or their text drowns in the light. `Frame.picture` in mesh.js marks them with sign = 2. By day nothing changes. Yellow counts as a colour.
- Light on the pavement goes through `ctx.pools`: `mesh.light()` while a cell is built, one or two pools for each shop, stall and blade sign. src/look/night.js draws them.
- Landmarks have lamps and light at the front (landmarks.js, `LIT`).

## Wires
`lines.js` decides which poles are joined. A line hangs slack, tight (over a side street), or with only its upper strands (over signs and low roofs). Then every loose pole looks for the next one within 56 m, not across Murree Road, and the last pole of a line feeds a house. A pole that finds no line becomes a plain street lamp. `src/city/dev/wires.mjs` fails when a power pole stands without a line.


`cables()` draws all wires into their own meshes, about 500 m each. They always face the eye and are never thinner than a pixel; what is thinner than that turns see-through, so it does not break into dots.

## Behind the front row

`sides.js` belongs to SIDES. CITY owns all other files in `src/city/`. All three functions run in the city worker, and
what they draw goes into the pieces that are there already. So nothing here costs another draw.

| Function | When | What to do |
| --- | --- | --- |
| `planSides(w)` | once for each plan, after the street has claimed all its places | look for free ground, claim it, note what stands there |
| `drawSides(mesh, c, lod, e)` | for each 64 m cell that has `c.back`; lod 0 = near, 1 = middle | draw every entry of `c.back` |
| `drawFar(mesh, list, e)` | for each 256 m far chunk that has a list | draw plain boxes |

`w` holds: `net` (`near(x, z)` gives the nearest road: `e` = metres to its edge, minus = on it), `route`, `sides` (for
each direction: `Q` the road, `spot(s, o)` a point o metres outside the edge, `tag`, `on(s)`), `claims`, `cell(x, z)`,
`buildings` (from the map; `dist` = metres to the road), `plots`, `areas`, `views` (keep these outlines free),
`land(x, z)`, `here(x, z)`, `toRoad`, `zoneOf`, `offRoad(poly, metres)`, `put(type, x, z, rx, rz, seed, { y })` for a
thing of `FOOT` (car, van, cart, bench, bricks, drum ...) and `tree(...)`.

1. Take the ground first: `if (!w.claims.take(poly, y0, y1, 'back', own)) return;`. `own` is a name that nobody else has.
2. Then note it in its cell: `(w.cell(x, z).back ??= []).push({ own, ... })`. Numbers and short words only.
3. Answer far things as `{ 'i_j': [...] }`. The name of a chunk is `Math.floor(x / 256) + '_' + Math.floor(z / 256)`. Only chunks of
   the map (`public/map/index.json`) are ever drawn. A far thing must also claim its ground.

Rules that keep a quick start right:
- Skip what is not `w.here(x, z)`.
- All dice come from the place: `dice('back' + own)`. Never count, never use the order of a list.
- So the plan of a small window is the same as the plan of the whole road. `windows.mjs` checks it.

Drawing: `new Frame(mesh, x, y, z, rx, rz)` with `box`, `wall`, `bar` (mesh.js); surfaces are `{ l: L.BRICK, c: 0xb0523f }`.
Small parts go in `mesh.fine(() => ...)`. `e.low` is true on a phone. `farBuilding` in building.js shows a plain far house.
Buildings of the map from 75 to 260 m stand already as far blocks. A second row that needs doors and windows can be a
plot: ask CITY.

What stands there: real far houses, small walls and houses along the side roads, plain houses on free ground, parked
vans, dust, rubble and drains. `BARE` in `sides.js` lists the ground that is open in the pictures from above; no house is planned
there. `DONE` lists the finished stretches in metres of the north line; nothing is planned outside them.
A thing that the rider can never see keeps its ground but is not drawn.

Some `BARE` zones say more. `wood` = the part of the places, 7 m apart, that get a simple tree (`big`: 10 m apart, for
woods far from the road; `small`: bushes; `high`: on a trunk, so that one can look below). `grass` lays soft patches of grass and
earth. `off` keeps so many metres free beside the ramps and allows no garden walls. A simple tree has about 30 triangles far away and
220 beside the road; a street tree has many more. `LEH`, `PATHS`, `GRAVES` and `CRICKET` hold the river at Moti Mahal, the
footpaths, the graveyard at north 2568 and the men on the lawn of Liaquat Bagh. A roof that the rider sees from a bridge
gets a stair head, a tank, washing or sun panels (`topping`). All places were read by eye from pictures taken from above; heights are guesses.

Before a commit: `check.mjs` (part 3b tests each entry alone: in its own space, in nobody else's, not in a road),
`windows.mjs --part=1/4`, `known.mjs` when a place of `known.js` can move, then `start.mjs`.

## Parked cars, vans, coaches and rickshaws

`parked.js` draws them with the models of the traffic. The traffic has put these shapes on the graphics card already
(`ctx.fleet`, set in `src/ride/fleet.js`), so parked ones add no new shapes: one draw for the bodies, one for the glass and one for the dark patches under them.
`layout.js` still says what stands where. The worker sends place, sort and a number for each; that number always gives
the same model and paint.

| Quality | Full form within | Most in full form | Middle form within | Far form within |
| --- | ---: | ---: | ---: | ---: |
| low | 13 m | 2 | 40 m | 240 m |
| medium | 25 m | 4 | 62 m | 330 m |
| high | 25 m | 7 | 85 m | 450 m |
| ultra | 32 m | 9 | 130 m | 600 m |

- The mix is a guess from `docs/TRAFFIC.md`: many Mehran, Cultus, Corolla and Bolan. Half of them are dusty.
- Each body fits the footprint in `layout.js` (`dev/parked.mjs`). Mirrors stand out by up to 14 cm.
- The Haval and the moving HiAce are too large for the places, so they are never parked. The coach is drawn at 94 %, the loaded Ravi in a van place at 97 %.
- The names that start with `park-` (`src/models/kerb.js`) only stand, without a driver: empty rickshaws, loaded pickups and bikes, trucks, carts. Those with a place of their own in `sizes.js` stand in the streets of the town (`parks` in `street-kinds.js`).
- For touches and falls each one is two plain boxes that are never drawn.
- Their lamps stay dark at night.

Parked rickshaws have their own list of body and roof colours (`AUTOS`): several greens, blue, some yellow roofs. Below the bridge
at Chandni Chowk they stand at different angles and gaps.

## A rider on one wheel

The ride sets `city.userData.cheer = { x, z }` while its front wheel is up, and null after. People within 25 m turn head and body to it. At most two boys, girls or young men who stand there wave, each with a chance of 4 in 10 (life.js, pose 7 in people.js).

## A lying rider

RIDE sets `group.userData.keepClear = { x, z, r }`. Walkers stop before the circle, people inside step out along the pavement (clear.js).

## Graphics cost

Near walls are drawn into the depth buffer first, so rooms and walls behind them are never painted (saves 1 to 2 ms).
`gpu.mjs` measures each part right beside the full picture with the card's own clock. `fixedLoad` in its answer says how fast the card ran just then: about 7.5 is normal on this laptop, more means a slower card and higher numbers for everything.

## What is left out of a frame

The limit is 1.2 million triangles. The heaviest frame of the joined road has about 1.09 million (medium, both ways).

- A block draws only when its box touches the picture, the mirror or the shadow map. The ball that three.js tests is far too wide for a 64 m block.
- Trees are listed in this order: behind the rider, near enough to throw a shadow, the rest. Mirrors draw the first part, shadow maps the first two.
- The two mirrors of the bike take turns, and use the simpler form of every block but the one the rider is in.
- The simpler form must be the same building. `nearOnly()` in building.js makes the choices of the small parts without drawing them. Put every random choice for a near part inside it. check.mjs compares the signs of both forms for every building.

## New pieces while riding

A piece can hold 73,000 points (3 MB). feed.js sends at most 320 KB in a frame while the rider moves, and 3 MB while the rider stands.
The landmark models go the same way, from 250 m before they come into view. While the game loads, one triangle without size in each of their materials
goes through the first real pictures, so no shader or sign picture is new during the ride (landmarks.js, `warm`). life.js does the same with each kind of person.
A piece shows only when all of it has arrived. Its numbers stay readable until its first draw, because src/ride/solids.js takes them from there.
The index list must go to the card through its own slot (ELEMENT_ARRAY_BUFFER) from the start, or the browser refuses to draw it.

## Blocks from another worker

Scenery that is not part of the plan (Islamabad) comes from its own worker. `city.guest` in `index.js` puts it on the card.

- The whole sign sheets come after Ride is shown (`sheets.js`): up to 4 strips in one picture at the start screen, 1 while riding and on a phone, fewer where a strip is slow or the pictures get longer than 50 ms by it. After a fault they go on at the failed strip. Test: `node src/city/dev/signs.mjs <built folder> [--time=night] [--slow=6] [--fault=1] [--phone=1]`.
- `take(d, then)`: d = `{ g: mesh.done(x0, 0, z0), at: [x0, 0, z0], signs: [...mesh.ids], lod }` from the worker (lod 0 near, 1 middle, 2 far: the rider can touch only what is 0). It is sent in small steps, at most one new piece in a frame, then `then(mesh)` gets the mesh. It is in the scene but not visible: show it with `mesh.visible = true`.
- `mesh.userData.detail(false)` leaves out the parts drawn inside `F.fine`.
- `mesh.userData.detail(on, metres)`: a block in its middle form loses its thin parts far away. `SLIM` (mesh.js) holds the steps: from 170 m on, parts thinner than about 15 cm; from 280 m, 25 cm; from 440 m, 40 cm. There they are smaller than one dot of the screen. Upright things taller than 5 m stay. `node src/city/dev/drawn.mjs --at=n2070` counts what the card draws, by kind and distance.
- `fill(id, { trees, people, parked, lights })`: Float32Arrays of a block, as `cell()` in `worker.js` makes them. `fill(id)` takes them away.
- `walls({ parked })`: boxes for touches and falls. Take them away with `drop`, like each mesh.
- The worker builds with `mesh.js` and `placekit.js` only. One mesh for each 64 m block and form, not one for each house.

## Before every commit of the city

    pq pic node src/city/dev/start.mjs --time=golden
    pq pic node src/city/dev/start.mjs --time=night

Both must say BUILDINGS STAND EVERYWHERE: the blocks near the rider are drawn within 3 seconds of a start, at 14 places.
Never try unfinished work in the live files. Write it to `name.draft.js` beside `name.js` and add `--draft=1` to any test tool:
only that test browser then loads the draft.

## Tools

pq = the one queue for all test jobs: /home/haseeb/dev/me/hehe/misc/.pindi-play/tools/pq

    python3 -I src/city/dev/make_textures.py ../.pindi-data/city-tex public/tex/city
    pq cpu node src/city/dev/make_signs.mjs                      # run again when shops.json or the signs of a landmark change
    node src/city/dev/clothes.mjs                                # legs of walkers stay inside their shirts
    node src/city/dev/parked.mjs                                 # parked models fit their footprint
    node src/city/dev/clear.mjs                                  # people round a lying rider
    node src/city/dev/smoke.mjs                                  # builds the whole city, checks every real name is shown
    pq pic node src/city/dev/look.mjs --at=north:5690,south:6470:-65:3:1.4 --out=shots/city
    pq pic node src/city/dev/ride.mjs --s=5400   # main thread time, memory, frame time
    pq pic node src/city/dev/pieces.mjs --at=north:900  # what each new piece costs in the frame of its first draw
    pq pic node src/city/dev/gpu.mjs --s=3850    # graphics time with and without the city

## Landmarks

| Place | Where it stands | Sure? |
| --- | --- | --- |
| St Paul's Church | on its mapped outline, long side to the road | place yes, which end holds the tower no |
| Flashman's Hotel | road side of the mapped hotel grounds, near the mapped hotel point | block yes, exact spot no |
| Liaquat Bagh gate | road side of the mapped park | side yes, exact gate spot no |
| Benazir Bhutto Hospital gate | road side of the mapped hospital grounds | side yes, exact gate spot no |
| Rawalpindi Shopping Mall | front of the mapped outline | yes |
| Arid Agriculture University gate | road side of the mapped campus | side yes, exact gate spot no |
| 6th Road clock tower | west corner of 6th Road, from one 2016 photo with the Metro behind it | which island is a guess, height is a guess |

**Trees:** the city has almost none, like the real road. Trees stand only at the places of `SEEN_TREES` in layout.js (seen in pictures), where a landmark lists them, and along the lake road south of the city. Elsewhere bikes, carts, bricks, boards and people fill the ground.
**Old places:** a modelled landmark lists the older ones it takes over in `replaces`. Those are no longer drawn.
Guessed (infill) blocks that would hide a landmark from the road are left out, and no tree or bus shelter stands in that view.

Faizabad lots (models by MODELS): the coach terminal and the guest house stand by the mapped bus stand and hotels (north 8626 and 8567), the workshops by the mapped alignment workshop (south 1648).
The loop garden (north 9511) is guessed. `lot()` in places.js looks for level ground at road height, one metre clear of every road. A low concrete base fills the slope.

## Islamabad: from Faizabad to Rawal Lake

`src/city/isb.js` plants everything beside the road from north 9450 (`GREEN_Z`). All its tables use north metres, also for the lanes to Pindi.

| Table | What |
| --- | --- |
| `BELTS`, `ROWS` | trees with a trunk: shisham, mulberry and neem crowns. Young trees stand in rows |
| `WOODS` | simple crowns behind them, which close the view |
| `STRIP`, `WIDE`, `BEDS` | middle strip: round dark trees, bushes, the tall narrow trees and low wall before Club Road, marigolds |
| `FENCES`, `GRAVE_ROWS` | hedges, wire fence, green cloth, walls, agaves, the graveyard |
| `TOWERS` | the steel power towers of two lines. The places come from OpenStreetMap, the height of 34 m is a guess |

- There are no street poles with many wires, no mast ashoka and no eucalyptus here. The middle strip has grass and lamps every 20 m, no iron fence and no pots (`green` in `src/models/median-placement.js`).
- Read from street pictures of February to September 2026, north 9600 to 14650. The lengths of belts and fences are good to about 20 m. Single trees are not copied.
- North of 14750 there are no street pictures. The old trees stay there, without ashoka and eucalyptus.
- Rawal Chowk (north 12190 to 12800) is `src/core/ground/rawal.js`: the lanes to Park Road go down between a light and a dark wall and pass under the crossing, the grass is cut open along them, and the ramp of the lanes to Pindi has a tall dark wall. Read from street pictures; the depth and the two ends of the trench are guesses. `node tools/map/rawal.mjs` writes the width and the height of these lanes into the map tiles 15_-38 and 16_-39.
- `tools/audit/surface.mjs --wide` names two "eye" places at north 12497 and 12500. They are not gaps: the test looks 72 m far and the wall behind them stands at 74 m.

North 15330 to 16330 is wood up to the road on both sides (`GROVES`, `WOODS`), and slim dark trees with bushes stand on the narrow strip (`SLIM`). Read from a picture from above; no street picture exists north of 14750. Trees of one group of `GROVES` may touch each other: their name starts with `grove`, see `tree` in layout.js.

## New landmarks (round 4)

A new landmark is one file in `src/landmarks/saddar/` or `src/landmarks/road/`. The city builds it in its worker with the
one city material, so it costs one draw, needs no texture, and gets shade, night light and slow sending for free.
City places it, clears the plots under it and chooses the form by distance.

```js
import { L, mat, night } from '../../city/placekit.js';
export default {
  id: 'liaquatBagh',
  at: { x: 55.7, z: -661.2, heading: 90 },  // middle of the front line, game metres. heading = the way the front looks: 0 north, 90 east, 180 south, 270 west
  size: [30, 28, 9.3],                      // width along the front, depth behind it, height, in metres. All that you draw stays inside
  signs: { gate: { en: 'Liaquat Bagh', ur: 'لیاقت باغ', bg: '#0e5a3c', fg: '#fff3d2', c2: '#ffd23f', shape: 4 } },
  near(F) {                                 // at most 25,000 triangles, drawn to about 90 m
    F.box(-15, 15, 0, .6, -28, 0, mat(L.STONE, 0xb9b2a6));
    F.arch(-6, 6, 0, 8, -1.2, 0, { a0: -3, a1: 3, spring: 4, top: 6, pointed: true }, mat(L.PLASTER, 0xe8dcc4));
    F.board('gate', -3, 6.4, 6, 0, 90);
    F.box(-3, 3, 5.9, 5.95, -.6, -.5, mat(L.METAL, 0xffd090, night(.9)));   // shines only after dark
  },
  middle(F) {},                             // at most 4,000, to about 300 m
  far(F) {},                                // at most 400, beyond that. The outline against the sky counts
  // all below may be left out
  solid: [{ box: [-6, -3, -1.2, 0], y0: 0, y1: 8 }],   // the parts that fill space, [u0, u1, d0, d1]. Default: the whole size. An arch over a road needs this
  room: [[-15, 15, 0, 6]],                  // free ground round it: no building, tree, stall, parked car, pole or wire of the city. Walkers may cross it
  lights: [{ u: 0, v: 0, d: 2, colour: 0xffc890, power: .8, radius: 9 }],   // light on the ground after dark. No real lamps
  things: [{ t: 'bench', u: 4, d: 2, turn: 0 }],        // from FOOT in layout.js: bench, chai, fruit, car, bike, coach, rickshaw ...
  people: [{ kind: 'man', pose: 'sit', u: 4.4, d: 2.1, look: 0, seat: .46 }],  // look in degrees, 0 = to the viewer
  trees: [{ kind: 'shisham', u: 4, d: -6, size: 1.2 }],  // our street trees: names or numbers of SPECIES in layout.js, size about .7 to 1.6
  up: 1.5,                                  // how far the floor may rise above the ground at the front when the land behind is higher. Default .4
  replaces: ['liaquat'],                    // old place that goes away: ids in src/city/known.js
};
```

- **Directions:** stand before the front and look at it. u goes right, v goes up, d comes towards you. The body lies at d 0 to -depth. F has `box(u0,u1,v0,v1,d0,d1,mat,skip)`
  (skip = letters of hidden faces: f b l r t u, default b), `wall`, `tube(u,d,v0,v1,r0,r1,sides,mat)`, `bar(a,b,r,mat)`, `face(points,mat)`, `prism(outline,v0,v1,mat)`, `lathe`, `dome`, `arch`, `board(key,u,v,width,d,glow)`,
  `sub(u,v,d,turn)`, `fine(fn)` for parts that matter only within 35 m, `plain(fn)` for parts without shadow. Skip faces that nobody sees.
- **Surfaces:** `L` in src/city/mesh.js. Windows (`L.WINDOW`, `L.OFFICE`, `L.GRILLE`) light up at night by themselves when drawn with `wall`.
- **Signs:** City draws all `signs` on the one sign sheet with our lettering. Before that, `board` shows the plain colour. shape = width / height: 4, 2 or .33.
- **Paving:** `F.paving(u0, u1, d0, d1, mat, lift)` follows the ground, also on a slope. It may lie outside `size`, inside a `room`, and over the end of a side lane. `F.ground(u, d)` gives the height of the ground there.
- **Ground:** v 0 is the ground at the front. If the land falls away, City adds a plain base below. Keep 2.2 m from the kerb free for walkers, or ask.
- **Unfinished work:** list it in `index.draft.js` of your folder, not in `index.js`. Tests with `--draft=1` see it, the live game does not.
- **Position:** `node src/city/dev/place.mjs --lat=33.6 --lon=73.06` or `--dir=north --s=2080 --off=8` prints x, z, heading and the kerb distance.
- **Check:** `node src/city/dev/place.mjs <id> [--draft=1]` counts triangles, tests size, roads, Metro and other landmarks, and lists the plots that make way. No graphics card.
- **Look:** `pq pic node src/city/dev/look.mjs --draft=1 --at=north:2040,north:2060:-60 --out=shots/lead/r4/<part>`.
- **Deliver:** move it to `index.js` when place.mjs and `node src/city/dev/check.mjs --draft=1` pass, commit your folder, and tell City the id.

## Real shops

`public/map/shops.json` = `{ done: [[s0, s1], ...], shops: [{ id, name, ur, kind, x, z, s, side, floor, w, bg, fg, c2, front, sure }] }`, made by SHOPS (docs/SHOPS.md).
The city uses only these names. `hangNames` in layout.js gives each shop the nearest front with room, up to 62 m away, in true order along the front.
check.mjs prints the shops that found no front. A shop with `sure: false` and no front in reach is left out (now only Turkish Interior, left 1687). A shop inside a modelled landmark is not drawn again: the landmark has a sign with the same English name within 90 m, or lists the id in `owns: ['id']`.
- **front:** glass = glazed and always open, stall = open with goods, shutter and arcade = the usual bay, plaza = the name on top of the whole building, which gets a modern front.
- **big:** the shop takes two bays.
- **Trade:** shops within 70 m of a real one mostly sell the same (car parts, jewellers, furniture, phones, cloth, food). Round car part shops the everyday signs are the green Urdu boards of the auto market (pictures of August 2026).
- **Fuel:** the six stations are in src/landmarks/fuel.js, made like any other landmark.

## The truer street

Read from pictures of 2026 between north 2040 and 6240, then used on the whole city road.
- **Heights:** where the map only guesses a height, a shop row has one to three floors (more in the north), each house its own (`FLOORS`, `rowHeight` in plots.js). About a third of the roofs carry nothing; many parapets are broken.
- **Closed rows:** `fillRows` puts guessed houses into holes of at most 64 m between two neighbours. Side roads, parks and other open ground of the map, landmarks and the Metro stay free.
- **Boards:** one shop, one board over its whole front. The ends of the drawing run on to the ends of the board. A second board hangs over it only as often as the pictures of that street type show: `src/city/fronts.js` holds the shares, with the source or the word estimate. A board is never wider than its shop, and none hangs on a home or over a yard wall.
- **Shops:** `shopsOf(plot, edge)` in `src/city/open.js` says for each shop of a front: where it is, its trade, open, half or shut, the door, the number of boards. The drawing and the town plan both ask it. Count the result with `node tools/map/town/boards.mjs --street="Circular Road"`.
- Every sign is bleached a little, by its place.
- **Colour:** walls are dust, cream and grey. Street things are sun-bleached; only motorbikes keep clear colours. Goods in shops are toned down in material.js.
- **Motorbikes:** before nearly every shop with 2.6 m of free ground, two rows deep before car part shops with 4.9 m. Each has its own model, colours, angle and gap (`bikeshapes.js`). On narrow pavements they stand along the wall.
- **People alone** wait at the kerb with a bag, read the phone or look into a shop (`ALONE` in layout.js). All others stand in twos and threes.

Later corrections, from the list of rough edges:

- The place on the road picks the name on a guessed sign (`pickSign`). A name comes back only after the others of its list,
  so two neighbours never have the same one. Pictures and tall boards change every 8 m, the others every 2.6 m.
- Large adverts: layout.js gives at most one house in each 22 m of road a number (`ADS`, `p.ad`), so one advert comes again only after about 1.56 km.
  ADS.n must be the number of adverts (boards, murals and ads in sheet.json). All other board places carry the shop's own name, a narrow upright board, a painted name or torn paper.
- A narrow plot carries no tower: at most 2.1 times its width plus 2.4 m, when the map gives no height.
- No washing line and no banner in front of another board.
- A folding board on the pavement has a leaf on each side. With one leaf the rider saw only legs from behind.
- The colour of a wall is laid over the brick picture, so its mortar must be lighter than its bricks.
- Scarves, shawls and straps follow the shape of the shirt (`drape` in people.js).
- Clothes are white, cream, grey, brown, navy and soft green. Women wear at most one printed piece; the rest is quiet (`QUIET`).

- The goods fit the name on the board (`wares.js`). A new name in sign-names.js needs a line there too, at the same place in the list; check.mjs compares both.
- Kinds without a picture of goods get real shapes in the room (`stock`): plates, sofas, tins, wash basins, desks, screens, tyres and more.
- Rooms with plain or white walls (ATM, bank, clinic, pharmacy, phones, shoes) get less light at night (`bare`, `PALE`), or they burn out to white.
- At a house corner the rooms of two fronts would cross. `shopDepth` makes the second one less deep.

## Steam

A landmark gives only the places: `steam: [{ u, v, d, size }]`, in its own frame like `lights`, `v` = metres above its ground.
`spots.js` turns them into map points, and `index.js` makes one `Steam` for the whole road from them.

- One draw for all kitchens, and `visible = false` when none is within 60 m: an empty draw also costs time.
- It never moves its matrices: the city group is fixed. Movement comes from `ctx.uniforms.time` in the shader.
- One triangle without size goes through the first pictures, so that the first kitchen of a ride brings no late frame.
- `userData.lod = 1`, so that a falling bike does not hit it. No shadow. On low: one card for each pan.
- It is grey in shade and at night: no own light, and never white against the sky.

## The sign sheets

`make_signs.mjs` draws every sign once and saves public/tex/city (and low/): letters.webp, marks.webp, boards.webp, sheet.json.
- letters = the writing, marks = the second colour (bands, borders, corners). Each point holds its distance to the nearest edge, not a colour, so letters stay sharp from close by, also on phones, at half the memory of the old coloured sheet.
- sheet.json holds `rects: [x, y, w, h, ground, writing, second]`. The colours are not in the pictures: the same drawing can hang in many colours. The number of a sign travels in `aux` of each corner (Frame.stamp in mesh.js).
- Every drawing gets its place at the end (`pack`), the tall ones first, so nearly no room is lost. A new sign may move the others on the sheet: always commit all sign files of one run together.
- boards = painted adverts and murals in full colour. No sign carries a phone number.

## Notes by section

P = seen in a photo I opened. G = my guess from general knowledge of the city, not checked.
Photos came from Wikimedia Commons and The Express Tribune and are kept outside the repo.
I found no usable street-level photo for Saddar, Marrir Chowk, Waris Khan, Chandni Chowk or Shamsabad.

- Saddar: G colonial and 1960s to 80s commercial blocks, 3 to 5 floors, cream and ochre, brand shops, banks.
- Marrir Chowk: G mixed blocks, workshops, clinics near the railway bridge.
- Liaquat Bagh: P (Commons, 2023) narrow 3 to 4 floor corner block almost hidden behind stacked printed hoardings,
  red-painted block on the left, small round trees on the traffic islands, Metro deck close on the right. G arched older fronts.
- Committee Chowk: P (Commons, 2021) underpass with tiled side walls. P (older Commons view of Murree Road, exact spot
  not confirmed) white 5 floor concrete hotel block with a deep window grid, roof hoardings on steel frames,
  low old shops with awnings, poles and wires, trees behind.
- Waris Khan: G oldest feel of the route: plaster and brick, arched windows, wooden or iron balconies, narrow plots.
- Chandni Chowk: G jewellers, cloth and furniture, dense signs. The mapped jewellers at z -2777 to -2839 support this.
- Rehmanabad / 6th Road: P (Commons, 2016) unfinished grey concrete frames of 3 to 4 floors, roof hoardings seen from
  behind as rusty steel, wide verge with a service lane, cars and bikes nosed in to the shops, leafy trees, Metro and
  red-roofed station to the east. P (second photo, 2016) brick clock tower at 6th Road, glass and magenta shop fronts.
  P (Commons, 2023) blue road signs, red and white roof boards on the west side.
- Shamsabad: G as 6th Road with more eateries and workshops.
- Faizabad: P (Commons, 2021) wide open road, grass banks and interchange bridges, few buildings close to the road. G hotels.

## What is measured, what is guessed

Real: footprints, building places, the 119 mapped shop names within 75 m of the road and where they stand.
A few names moved to the next front, because their own wall is hidden, or their building had to go for a road, the Metro or a landmark.
Urdu for names without an Urdu spelling on the map is my own phonetic spelling and needs a native reader's check.
Guessed: every wall colour and style, floor counts that the map did not know, which shops are open, all other shop
names, all adverts, trees, poles, parked vehicles, people, the service lane and its length. No sign carries a phone number.
Changed from the map: fronts closer than 3.1 m to the asphalt step back to leave a pavement, and long unnamed blocks are
cut into plots of 7 to 14 m, each of which may gain or lose a floor when the map did not come from OpenStreetMap.

## Lighter forms for phones (round 12)
Only at quality low. The picture of a PC does not change, and all dice fall the same, so it is the same street.
- `handheld.on` (src/city/mesh.js), set by the worker: round things get fewer sides, wires fewer bends, shopkeepers and far bikes their simplest shape, upper windows no frames.
- In the middle form, roof tanks, parked bikes and small goods end `FAR_SMALL` = 90 m away. Poles, umbrellas, cloth roofs and boards stay.
- People (life.js): full up to 18 m for the nearest 26, then the simplest body `tiny` (about 110 triangles). Nobody is drawn outside the view: a phone has no mirrors. The same for parked bikes (bikes.js, a few boxes from 26 m on).
- Wires come in pieces of 128 m and end at about 170 m. Full houses begin at 22 m, their smallest parts at 15 m.
- src/town/sees.js has a second list for the ground (`hides.flat`): behind the first row a roof still shows, the ground does not. It works on a PC too. Blocks with a road on a bridge count as ground wherever they are seen.
- Count: `node tools/town_cost.mjs --q=low --at=31/118,n3400`. The city part went from 270 to 510 k down to 160 to 275 k triangles.

## The busiest parts of Murree Road (round 12)
`BAZAAR` in layout.js: Liaquat Bagh (north 1880 to 2290), Committee Chowk (2900 to 3200), Waris Khan (3290 to 3830), both sides.
- After everything else has its place, the room that is left fills up as in the bazaars of the town: umbrellas and carts at the road edge, bike rows, goods at the wall, groups of people. The walking strip stays free, and 1.1 m stays open every 13 m.
- Many of these pavements are only 2.4 to 4 m deep. There bikes stand along the road and goods against the wall.
- Boards that lean over the pavement (`e.lean`, drawn by `leaning()` in building.js), not on a house with a real shop name. Bundles of wire hang in front of awnings and boards.
- Every choice depends on the place alone, never on where the plan begins. Else a quick start would place other things (windows.mjs).
- No street picture shows these pavements up close: what stands there is a guess after the town streets.
- **Waris Khan is not a guess.** `SCENES` in layout.js puts there what the ride film shows (f051 to f066, counted in `.pindi-data/real/waris-khan-life.md`). A scene starts at the footbridge or at the south edge of a shop by its name, so a shop that moves takes its goods along. The shops of a scene put out no goods or bikes of their own (`SHOWN`), and near the stair and the toy corner nothing else is added (`staged()`).
- Room there: the walkers have the first 2.1 m from the asphalt, the wall stands at about 4.6 m. A thing must fit between them.
- Saddar (north 232 to 1240) is in the list too, with its own numbers for each side: docs/SADDAR.md, "The crowd".
- Hidden blocks: from north 1850 to 5400 (`ROAD` in src/town/sees.js), both ways and on the side roads at Committee Chowk and Chandni Chowk, the city leaves out blocks that no rider can see, as in the town (docs/TOWN-LIFE.md). Unlike in a lane, all that is seen keeps its full form as far as ever. The list loads 400 m ahead. Run life.mjs after a change of the houses here. Test: `node tools/town_sees.mjs --road` and `--ways`.
- Normal frames on medium, 1080p: 0.72 to 1.11 M triangles at 30 places; south 17850 went from 1.24 to 0.92 M.
