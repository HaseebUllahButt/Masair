# Pindi Ride: shared plan

A calm first-person motorcycle ride through a digital twin of Murree Road,
Rawalpindi, as it looks today. Inspiration: Cafe Racer (first person, weaving
through light traffic, no score pressure). Runs in the browser on laptop and phone.
Phase 1 route: Saddar (Flashman's / Mall Road junction) -> Marrir Chowk ->
Liaquat Bagh -> Committee Chowk -> Waris Khan -> Chandni Chowk -> Rehmanabad ->
6th Road -> Shamsabad -> Faizabad. Both carriageways. Later: Rawal Lake, Islamabad.

## Rules
1. Realistic and beautiful. The owner rejected two earlier versions as "old
   looking": flat colours, dark purple shade, toy buildings. Judge by eye, on real
   screenshots, next to real photos of the street.
2. True to the map. Positions, widths, curves, flyovers, underpasses, junctions,
   the elevated Metro track and the named shops come from map data. Do not invent
   a street layout. Record in docs/ what is measured and what is guessed.
3. Zen. Early morning, soft gold light, thin haze, little traffic, birds, chai
   stalls opening. Shade stays readable, never black or purple. Other times later.
4. 60 fps at 1080p on Intel Iris Xe; 30+ fps on a mid-range phone.
   Whole frame: under 300 draw calls, under 1.2 M triangles, under 350 MB of GPU memory.
5. First person is the default view. Pakistan drives on the LEFT.

## Look target (owner, 2026-12-24: "the graphic language of the Godot one was nice")
docs/look/godot-target.png is the Godot game. It is the bar to beat. Keep its language:
- Big clean shapes with strong outlines against the sky. Crisp facets are welcome.
- A dramatic glowing sky with warm clouds, and layered blue hills behind.
- Low golden sun that draws long bright streaks on dark, smooth asphalt.
- Rich, few colours: deep green, warm cream lines, one strong red. Strong contrast.
- A clean, simple view of the bike at the bottom, open road in the middle.
Add what it lacks: the real Murree Road, more detail in things near the rider, finer
materials, readable shade, softer haze, real signs and life. So this is rich stylised
realism, not a photo copy and not plain flat boxes on grey. Where this section and
"realistic" or "pale" elsewhere in this file or your task disagree, this section wins.
The Metro runs beside the road in places, not always over the median: follow metro.json.
First goal for everyone: ONE finished view, looking north from 6th Road / Rehmanabad with the
Metro on the side, that is better than the Godot picture. Then spread that quality.

## Technique
three.js, WebGL2, plain JavaScript modules, Vite. PBR materials with real
textures (CC0 only: ambientCG, Poly Haven; log each in CREDITS.md). Static city, so
ambient shade is baked into vertices. One sun, shadow map follows the bike.
Never put Google imagery or anyone's photos into the game. Photos are for looking at
only and stay outside the repo in ../.pindi-data/ref/.

## Coordinates
Metres. x = east, y = up, z = south. Origin: lat 33.6000, lon 73.0650.
x = (lon-73.0650)*cos(33.6 deg)*111320, z = -(lat-33.6000)*110574 (use these exactly).
y = 0 is 500 m above sea level.

## Map files (public/map/, written by tools/map/, owner: MAP)
- index.json: { version, chunkSize: 256, chunks: ["cx_cz", ...], bounds, start:{x,y,z,heading} }
  A chunk "cx_cz" covers x in [cx*256, (cx+1)*256), z likewise.
- route.json: { lines: [ { id, name, dir: "north"|"south", pts: [[x,y,z,width,lanes,kind], ...] } ] }
  Points are about 4 m apart, smoothed, in travel order. kind = "road"|"bridge"|"underpass".
  y is the final driving height, with ramps. The two lines are the ridable carriageways.
- metro.json: { track: [[x,y,z], ...], pierSpacing, stations: [{ name, x, y, z, heading, length }] }
- chunks/<id>.json: { roads: [{ id, class, name, width, lanes, oneway, kind, pts:[[x,y,z],...] }],
  buildings: [{ id, poly:[[x,z],...], base, h, levels, use, name, source, front: edgeIndex|-1,
    dist: metres to Murree Road, shops: [{ name, nameUr, kind, edge, t }] }],
  areas: [{ kind, name, poly }], points: [{ kind, name, x, y, z }] }
  An item belongs to the one chunk that holds its centre. poly is counter-clockwise seen
  from above (north up). source = "osm"|"ml"|"infill".
- terrain.json + terrain.bin: grid heights, Float32, row-major from north-west.
Change this format only after telling the other owners.

## Code contracts
- src/city/index.js exports `createCity(ctx)` -> `{ update(pos, dt), ready(pos), dispose() }`.
- src/models/index.js exports `MODELS`, id -> `{ meta, build() -> THREE.Group, lod?() }`.
  Origin at ground, centre of footprint; front faces +Z; metres; at most 8 draw calls.
- ctx (made in src/core/ctx.js) = `{ scene, camera, renderer, quality, sun, materials, loadMap(name) }`.

## File owners (edit only your own; ask the owner of a file for a change)
- MAP: tools/map/, public/map/, docs/MAP.md
- CORE: index.html, vite.config.js, src/main.js, src/core/, src/look/, src/ride/,
  src/audio/, tools/shot.mjs, tools/bench.mjs, package.json
- CITY: src/city/, public/tex/city/, city.html, docs/CITY.md
- MODELS: src/models/, public/tex/models/, models.html, docs/MODELS.md

## Round 2 (2026-12-24): owner rules
The owner gave full creative freedom. The one hard rule: nothing overlaps and nothing stands
where it does not belong. Light must be right everywhere. Collisions need a proper animation.
- src/ride/crash.js, src/ride/rider_body.js: CRASH (hooks in ride.js, camera.js, traffic.js by CRASH too)
- tools/audit/: PLACEMENT, who may also fix faults in tools/map/, public/map/, src/models/metro.js
- src/look/, src/core/, src/main.js, index.html: CORE. src/city/: CITY.
- A fault in a file you do not own: tell its owner with place (direction, s, lat) and a picture.
- Fault pictures of round 1: shots/lead/r1n/*.png and shots/lead/r1s/*.png (name = direction_s).
- Keep the frame limits. Pictures for approval: `node tools/shot.mjs`, eye height, both directions.

## Round 3 (goal: a clean build the owner can play)
- PLACEMENT (chat 6a8fba9d8f4a) owns every overlap fault in any file, and the Metro. Others: small, separate commits, and tell it before you edit src/core/ground/ or placement code in src/city/.
- RIDE (chat e70abbb9bbe1): src/ride/, src/audio/. LOOK (the CORE helper): src/look/, src/main.js, quality, time of day.
- CITY (chat 5e36d550a21c): src/city/. MODELS (chat 56f784f3f822): vehicles, hero, street furniture shapes.
- Time of day: ctx.time = { id: "golden" | "night", lamps: 0..1 }, set by LOOK. Everything that glows reads lamps.
  In shaders: ctx.uniforms.lamps and ctx.uniforms.night. Soft pools of light cost nothing per light:
  ctx.pools.set("shops 3_4", [x, y, z, r, g, b, radius, ...]), null removes (see src/look/time.js). Try with ?time=night.
- Nobody leaves the main branch broken, even for a minute: others test on the same files.

## Working together
One folder, one branch (main). Commit often with `git add <your paths>` and
`git commit -- <your paths>`; never `git add -A`, stash, reset or switch branch.
This laptop has little free memory: wrap every headless browser run in
`flock /tmp/pindi-gpu.lock <command>`, keep a run under a minute, and close the browser.
Use /usr/bin/chromium with the real GPU (see ../MurreeRoad/tools/shot.mjs).
Do not start a second dev server if port 5200 answers.
Commit messages: plain words, no em dashes.
