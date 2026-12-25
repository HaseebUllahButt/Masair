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
| trees.js | seven species: trunk and limbs, then ragged leaf sprays on uneven masses |
| material.js, mesh.js | the one shared material, and the mesh builder with three tiers (solid, soft, fine) |
| kinds.js | shop kind on the map -> goods, colours and fitting made-up names |

Test page: /city.html (links jump to each section, W A S D to walk, drag to look).

## Nothing overlaps

Each thing claims its space before it may exist. If the space is taken it moves, gets smaller or is left out.
The Metro columns, stairs, beams and landings come from `metro.zones`. Shop fronts only reach out as far as their claim.
A strip beside the kerb stays empty for walkers. They go up one line and back on the other at one pace, so they never meet.
The number of walkers follows the shop fronts beside the strip: a crowd in the bazaar, one here and there where no shop stands.

    node src/city/dev/check.mjs [--show]    # about 15 s, fails on any overlap

The check does not trust the grid. It draws every building, object and wire of every cell and tests each corner point
against everything else. It also tests roads, people, walkers and tree sizes. Not tested: traffic and the median (CORE).
Run it again after every change of the map or of the Metro.

## Detail by distance

- Near: 62 to 120 m by quality level (86 m on high). Fine parts (rails, goods, small wires) only within 22 to 60 m (34 m on high).
- Mid: to the view distance (900 m on high). Same building, colours and signs, flat windows, no small parts.
- Far: rows behind the first one, 75 m or more from the road. Blocks with a window picture.
- People: full bodies within 32 m on high, light ones to 135 m. Trees: full within 40 m on high.

All come from the same dice (the plot id), so a building keeps its look when it changes level.

## Quick start

- A real ride sets `ctx.startPos`. The worker then plans the road in round windows: 480 m round the start first, wider ones (view * 1.25 + 100 m) as the rider goes on, up to 3 km ahead. Tests (shot, bench, auto) set no startPos and get the whole road at once.
- A window plans 220 m more than it keeps (MARGIN in layout.js). What it keeps is exactly what the plan of the whole road has: `node src/city/dev/windows.mjs` compares every cell. So a dice seed must come from the thing's own place or id, never from its number in a list.
- `src/city/known.js` holds the known places and the walking strips of the whole road, so no start has to look for them. Run `node src/city/dev/known.mjs` after a change of map or placement; check.mjs fails when the file is old.
- `flock /tmp/pindi-gpu.lock node src/city/dev/quick.mjs` rides with windows and fails when a block near the rider is missing for more than a second.
- Low quality loads the small sheets from public/tex/low (tools/map/low.sh makes them).

## Night

Everything follows `ctx.time.lamps` (0 to 1). There are no real lights in the city part.

- Things that also shine by day (shop rooms, sign boxes) get stronger. Things made with `atNight(level, kind)` from mesh.js shine only with the lamps: windows of flats, coloured tubes, bulbs, strings of small lights.
- About 4 in 10 flat windows are lit. The place of the window decides it, so it stays the same at every distance.
- White and cream signs (every part of the sign's own background colour above 60 %) glow about a third as strong as the others at night, or their text drowns in the light. `Frame.picture` in mesh.js marks them with sign = 2. By day nothing changes. Yellow counts as a colour.
- Light on the pavement goes through `ctx.pools`: `mesh.light()` while a cell is built, one or two pools for each shop, stall and blade sign. src/look/night.js draws them.
- Landmarks have lamps and light at the front (landmarks.js, `LIT`).

## Wires

`cables()` draws all wires into their own meshes, about 500 m each. They always face the eye and are never thinner than a pixel; what is thinner than that turns see-through, so it does not break into dots.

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

## Before every commit of the city

    flock /tmp/pindi-gpu.lock node src/city/dev/start.mjs --time=golden
    flock /tmp/pindi-gpu.lock node src/city/dev/start.mjs --time=night

Both must say BUILDINGS STAND EVERYWHERE: the blocks near the rider are drawn within 3 seconds of a start, at 14 places.
Never try unfinished work in the live files. Write it to `name.draft.js` beside `name.js` and add `--draft=1` to any test tool:
only that test browser then loads the draft.

## Tools

    python3 -I src/city/dev/make_textures.py ../.pindi-data/city-tex public/tex/city
    flock /tmp/pindi-gpu.lock node src/city/dev/make_signs.mjs   # run again when MAP adds or renames shops
    node src/city/dev/clothes.mjs                                # legs of walkers stay inside their shirts
    node src/city/dev/clear.mjs                                  # people round a lying rider
    node src/city/dev/smoke.mjs                                  # builds the whole city, checks every real name is shown
    flock /tmp/pindi-gpu.lock node src/city/dev/look.mjs --at=north:5690,south:6470:-65:3:1.4 --out=shots/city
    flock /tmp/pindi-gpu.lock node src/city/dev/ride.mjs --s=5400   # main thread time, memory, frame time
    flock /tmp/pindi-gpu.lock node src/city/dev/pieces.mjs --at=north:900  # what each new piece costs in the frame of its first draw
    flock /tmp/pindi-gpu.lock node src/city/dev/gpu.mjs --s=3850    # graphics time with and without the city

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

Guessed (infill) blocks that would hide a landmark from the road are left out, and no tree or bus shelter stands in that view.

Faizabad lots (models by MODELS): the coach terminal and the guest house stand by the mapped bus stand and hotels (north 8626 and 8567), the workshops by the mapped alignment workshop (south 1648).
The loop garden (north 9511) and the truck stop (north 10020) are guessed. `lot()` in places.js looks for level ground at road height, one metre clear of every road. A low concrete base fills the slope.
The coach stand on the left, north 9600 to 10330 (layout.js, 'Faizabad: the coach stand'), is guessed: rows of coaches and vans on worn ground behind the service lane, stalls that face the road, seats, travellers, shade trees. It stays 1.2 m clear of every road and ends before the lake join.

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
names, all adverts, trees, poles, parked vehicles, people, the service lane and its length. Phone numbers on signs have a digit too many on purpose.
Changed from the map: fronts closer than 3.1 m to the asphalt step back to leave a pavement, and long unnamed blocks are
cut into plots of 7 to 14 m, each of which may gain or lose a floor when the map did not come from OpenStreetMap.
