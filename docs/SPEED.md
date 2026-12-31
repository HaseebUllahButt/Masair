# Speed and sharpness

The aim: a clean picture and a smooth ride on the owner's phone (Android, Chrome, Adreno 618, 360x718 points at
2.75, largest texture 4096), and 60 pictures a second at 1080p on the laptop. SHARP keeps this file.

## How the picture is made
There are two ways. `pickQuality()` in src/core/quality.js chooses (`quality.short`; `?way=short` or `long` for tests).

**One pass** (`Direct` in src/look/post.js): phones, and computers on the light and medium levels.
- The world is drawn straight to the screen. Phone chips paint in small tiles. Each extra full-screen pass must
  store the whole picture in slow memory and read it back. So there is none.
- Edges are smoothed by the chip (4 samples, `antialias: true`). Wires, fences and window frames stay clean also
  when the picture is smaller than the screen.
- Every material ends with the film colours itself (src/look/film.js). It is the same code as in the other way, so
  both look alike. A new `ShaderMaterial` in the world gets it without extra work. One that fills a side picture
  must have `depthTest: false`.
- Side pictures (mirrors, lake, lamp pools) stay in plain light: `lens.w` is 0 there.
- The warm glow round the sun is part of the haze formula (`sunGlow`). It does not know what stands before the sun.
- The night shine without a second picture: the 12 nearest lamps and shops shine back from the road in the road's own
  shader (`shine` in film.js, picked in look/night.js; the last one is faded out, so none comes or goes suddenly).
  Lamps, tubes and shop lights get soft halos, all in the one draw that the lamps already had. Bright things keep
  their colour (`tame` in film.js). The moon has a warm haze in the sky shader.
- Missing here: the glow round window rows and small tubes, and reflections of moving lamps and of the moon.
- The browser enlarges the canvas smoothly to the screen. A phone gets at most 1.05 M dots.

**Many passes** (`Post`): the fine and best levels. Glow, sun shafts, reflections at night, sharpening. About 13 passes.

**Picture size and pace** (`pulse`, `Pace` and `Gauge` in quality.js). 0.77 of each side is the lowest clean size on a computer, 0.72 on a phone.
A computer goes down to 0.6 for a short time, but only when 60 is lost without it.

- `limit`: the browser's own rhythm. A power saver gives a page only 30 pictures a second, even an empty page. It is
  measured with empty frames while the game loads, and again when the pause menu opens and when its picture is dark between two views. In a ride a
  shorter gap proves a faster rhythm. Even slow frames with a card and a script that have time left prove a slower one.
- `goal`: the limit, but sharpness is never given away for more than 60 a second.
- 60 with a smaller picture comes before 30 with a sharp one: the rider feels 60 in every turn. When pictures are late: first
  the page leaves out work (`Load`: the mirrors are renewed more seldom), then the card gets a smaller size, down to 0.6, and only when that cannot hold
  60, every second picture is drawn (`beat` 2), evenly. This is never less than 30 a second. The next start begins with the
  beat of the last ride.
- Back to 60: after 4 good seconds on a computer (20 on a phone) in which page and card have room for it and the browser calls
  on time. After a try that failed the next one waits 30 s, then 60 and 90 (240 on a phone).
- **The trap at 30** (26 December): at 30 the card and the processor are half idle and lower their clocks. Laptop, the same night view:
  9.6 ms at 60 (card at 489 MHz), 15.0 ms at 30 (268 MHz). The rules took the 15.0 for the truth and stayed at 30 for kilometres. Now a time
  that was measured at 30 is multiplied by 0.65 (card) and 0.8 (page) before it is compared with 60 (`IDLE`, `brisk`). The game learns
  both numbers at each change of the beat.
- The size sinks as soon as the card needs more than 92% of a picture's time. It rises only after 30 calm seconds (8 with a
  strong card), measured by the hardest places of the last minutes, and not again after a rise that was too much. In a
  menu it rises at once when the ride before it had room. About 40% of the
  card's work does not follow the size (`STAYS`, measured), so 0.8 saves about 20%, not 36%.
- A new size needs no new canvas: that stopped the ride for 60 to 110 ms. The canvas keeps its room, a corner of it is
  painted, and the page stretches this corner over the screen (`Direct.resize`). So the size can glide, 0.2 in a second.
- Without a card time one step is tried and taken back when it does not help.
- Menus, a hidden or covered page (Chrome then draws once a second), the 2 seconds after that and single long frames never
  count. After them the last beat that was good goes on.
- Weak spot: with no card time and a card that works one picture behind, 54 a second looks like 60 with hitches.

The RIDE line of `?report=1` shows `limit`, `beat`, `scale` and `held` (what is late: script, graphics, browser).
Test: `node tools/pace.mjs`, 112 simulated rides, no browser needed. Sixteen of them play two real rides of the owner's PC
again. 25 December: it must be at 60 for 80% of the visible time. 26 December, by night, on a PC that other programs slowed down 1.6 times:
the rules before held 60 for 0 to 46% of the dark part, these hold it for 51 to 64%. `--rules=<old quality.js>` compares, `--card=0.85 --page=0.85` asks what a lighter game would do.
`tools/beat.mjs --hands --cover=22:8 --was=2:0.81` rides with real keys and covers the window for 8 s.

## When the phone takes the graphics card away
src/core/lost.js. The city frees its shapes once they are on the card, so they cannot be sent again. The page
stops the loop, saves the place, says "One moment" and loads again from the browser's cache at the same place.
A hidden page waits until somebody looks. After two losses in ten minutes it asks first. A frame error that comes
twice in a row also stops the loop and offers "Ride on". Test: `node tools/lost.mjs`.

## Numbers
Measured on 25 December 2026 on the laptop with a phone-size browser (718x360 at 2.75), at 6th Road looking north
by day, one after the other in one run (`tools/phone.mjs`). "Before" is what the owner's phone ran then: the medium
level at 0.7. The phone itself is not measured yet.

| | Before | Now |
|---|---|---|
| Dots drawn | 0.47 M (964x483) | 1.05 M (1447x726); a new phone starts at 0.85 M |
| Edge smoothing | a pass on the finished picture | 4 samples by the chip |
| Changes of the drawing target in a frame | 17 | 4 |
| Graphics memory, highest | 339 MB | 164 MB |
| Draw calls | 155 | 115 |
| Triangles, with shadows | 718,000 | 582,000 (the limit is 450,000: see CITY below) |
| Graphics time, laptop | 7.2 ms | 10.1 ms for 2.25 times the dots |
| Script with a processor 4 times slower | 13.5 ms | 12.7 ms |

Laptop, medium level, window of 1920x970, same view, one run (`tools/ways.mjs`):

| | Many passes at 0.8 | One pass at 0.9 |
|---|---|---|
| Dots | 1.19 M | 1.51 M |
| Graphics time | 14.4 ms | 15.7 ms |
| Edge smoothing | on the finished picture | 4 samples |

At night, both at 0.9 of the size: north 900 11.4 ms with many passes and 11.5 ms with one pass and the night shine; south 17175 18.3 ms and 16.4 ms.

The laptop was in its quiet power mode, which makes these times about 2 times longer. Compare only numbers of one run.

## The standard ways, and where we stand
| Practice | Do we? | Proof, and what is left |
|---|---|---|
| Few draw calls ([MDN][mdn], "Batch draw calls") | Yes | City pieces are merged per material, trees and lamps are instanced. See the numbers above: the limit is 150 on a phone. |
| Few passes, clear at the start ([Qualcomm][q]: glClear "minimizes GMEMLoad's and GMEMStore's") | Yes, up to medium | One pass to the screen, plus the shadow map. |
| Hardware edge smoothing ([Qualcomm][q]: "Prefer MSAA to other anti-aliasing techniques") | Yes, up to medium | The canvas asks for it. Chrome decides how: we cannot see from here if the samples stay in the tile. |
| Lower size, smooth enlarging ([Qualcomm][q]: "consider relying on SurfaceFlinger's efficient bilinear rescale"; [MDN][mdn]: "rendering to a smaller back buffer") | Yes | See Pace above. Qualcomm's sharper enlarging (SGSR) needs a second pass over the whole screen: not used. |
| Limit the pixel ratio ([PlayCanvas][pc]) | Yes | A limit on dots, not on the ratio: every screen shape costs the same. |
| Small parts of the shader in half precision ([Qualcomm][q]) | No | three.js writes full precision. This laptop ignores half precision, so faults would only show on the phone. Try it only with the phone at hand. |
| Compressed textures, KTX2 ([MDN][mdn], [Khronos][ktx]) | No | See "Compressed textures" below. |
| Mip levels and anisotropy ([MDN][mdn], "Use mipmaps for any texture you'll see in 3d") | Yes | All ground, wall and sign pictures. The road uses 4 on the light and medium levels, signs up to 8. |
| Small shapes ([Qualcomm][q]: "Minimize the size of vertex buffers") | Partly | Colours, normals and marks use bytes, index lists 16 bits where they fit. A city point takes 32 bytes, 20 of them full numbers. Place in 16 bits and texture place in 16 bits would make it 24: 25% less. Sent to CITY. |
| Simpler shapes far away | Yes | City, trees, models and Metro have simple forms; phones see 480 m. |
| Leave out what is not seen | Yes | Pieces have true bounds; shadow maps and mirrors test on their own. No hiding behind houses: the road is straight, little stands behind something for long. |
| Shaders ready before the ride ([MDN][mdn], KHR_parallel_shader_compile) | Yes | `compileAsync` in main.js. `bench.mjs` names each shader that appears later. |
| Heavy work in workers | Yes | Ground, city and signs. Metro and traffic shapes still run on the page: START moves them. |
| Small uploads per frame | Yes | src/city/feed.js sends at most 320 KB a frame. |
| No garbage in a frame | Partly | See the numbers above. |
| Free what is far behind ([MDN][mdn], "Delete objects eagerly") | Yes | Ground at view + 220 m, city pieces the same way. `?report=1` shows graphics memory over a ride. |
| Lost graphics card ([MDN][mdn], "Handle webglcontextlost events") | Yes, since 25 December | tools/lost.mjs |
| Hidden page ([Chrome][life]: hidden is the last state a page can count on) | Yes | The ride pauses, the place is saved, the big pictures are freed. Browsers stop the loop themselves. |
| No blocking calls ([MDN][mdn]: getError, readPixels) | Yes | The ride has none. feed.js asks for one binding per upload; that answer comes from the browser, not from the card. |
| Heat and battery | Partly | At most 60 pictures a second, also on 120 Hz screens. 15 minutes on the real phone: not tested yet. |
| Cache: a second start loads almost nothing | See START | Files in /assets never change and are kept a year. Map and texture files are asked again after an hour. A reload takes them from the cache. |
| Service worker | No | The HTTP cache already does it. A service worker adds a second cache that can serve old files. Worth it only for riding without a network. |
| No needless loading of map pieces | Yes | One shared store in src/core/maps.js for the page and its workers. |

### Compressed textures
A compressed picture stays small on the card (1 byte a dot instead of 4) and is faster to read. The price: about
200 to 300 KB more to download for the converter, larger files than WebP, and blocks in flat colours and lettering.
On the light level the pictures take 90 MB: the sign sheet 22, walls 26, ground 12, and many small ones. KTX2 would
save about 45 MB (an estimate: a quarter of the size for the three large groups). It is the next step if the
phone still loses its graphics card. For now half the memory is saved without it: the light level has a sign sheet
of 2048 dots and not 4096 (22 MB and not 89).

[mdn]: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
[q]: https://docs.qualcomm.com/doc/80-78185-2/topic/mobile_best_practices.html
[ktx]: https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md
[life]: https://developer.chrome.com/docs/web-platform/page-lifecycle-api
[pc]: https://developer.playcanvas.com/user-manual/optimization/runtime-devicepixelratio/

## Tools
- `tools/phone.mjs`: graphics time, passes, memory and a picture at phone size. `--slow=4` slows the processor.
- `tools/ways.mjs`: two ways to draw one view, in the order A, B, A, with a picture of each.
- `tools/lost.mjs`: takes the graphics card away and looks if the ride comes back.
- `?report=1`: every 5 seconds a line with numbers goes to `./report` (src/core/report.js). Off by default, no personal data.
- `tools/bench.mjs --mobile --size=844x390 --slow=4`: a ride by the test rider.

## The page's own work
FAST keeps this section. The owner's PC drew 22 to 31 pictures a second in the first trial: the script took 24 to 39 ms,
because the processor there ran at 0.84 GHz (30 W for the whole machine, shared with other programs). A clock says
little on a busy computer, so we count processor steps: `tools/cost.mjs` (instructions of the page's thread).

One picture at north 700, medium, 75 vehicles, day, in millions of steps, on the laptop, 25 December 2026:

| Part | Before (d95253c) | After (bb6b273) |
|---|---|---|
| The whole page thread | 22.2 | 15.5 |
| of this, the browser itself | about 3.8 | 3.1 |
| three.js drawing, all | 13.2 | 7.0 |
| - material checks (`setProgram`) | 5.5 | 2.5 |
| - walk through the objects, sorting | 1.8 | 0.8 |
| - new matrices | 1.3 | 0.2 |
| - shadow maps | 1.9 | 1.2 |
| Traffic: thinking, moving, lamps | 2.3 | 2.0 |
| City and people | 1.1 | 0.7 |
| The browser's drawing process | 4.7 | 4.3 |

The rows come from two sampled runs, so they are good to about 0.2. Phone level: 11.4 before the last four changes.

What was done, the largest first. Every step has a proof that the picture or the ride stays the same.

- **A short way for repeated draws** (src/core/lane.js). Objects are sorted by material, so most draws repeat the last
  material. They send only their place and draw. 36 of 236 draws go three's long way; before, all did.
- **One simple loop for fixed pieces** (src/core/pack.js). Houses, road, land and Metro concrete leave three's walk after
  their first picture. Only "is it in view" is asked, and the nearest is drawn first.
- **No new matrices for things that never move** (src/core/still.js).
- **Own materials for each kind of object** (src/core/kinds.js). One material on a plain and an instanced object makes
  three.js look for a program in each picture.
- **Traffic**: road tables for each metre, and only near neighbours are asked. All cars stand at the same places to the
  millimetre (15,000 places).
- **People** go to the card in two lists, not seven. Each list costs the same to send, long or short.
- **The collision list** looks through the waiting pieces again only after 8 m, and drops what has no road under it.
- **Fixed picture slots** (src/core/slots.js). A picture is bound once and stays. Babylon.js found the same cost: on one
  scene the binding took half the processor time and the draw itself under 1% ([forum][bab]).
- **Night**: the picture of the lamp pools is kept. Only the lamps of the traffic are painted over it.

**A shader that a ride needs later** is made softly (`softly` in src/core/shaders.js): made, left alone for 0.9 s, and asked for its
numbers when the card has nothing to do. The first question to a fresh shader waits for the driver and for all that is in
the card's line: 40 to 280 ms. Many browsers cannot say when a shader is ready (no KHR_parallel_shader_compile), so the
rest is needed. Many drivers finish a shader only at its first draw
(100 to 400 ms on a first visit). So everything that was made is also drawn once with nothing painted, while a menu is open
or the bike stands: all things and their shadows (`cold` in shaders.js, src/look/unseen.js).

**Night needs no new shader.** Until December 2026 road, paving, city, trees and people had a second shader for the night. On an Intel
laptop (Mesa) each new shader stops every picture for 150 to 400 ms, twice, so a night chosen soon after the start came after 11 s.
Now one shader knows both times and skips the lamps by day (`if ( lamps > 0.0 )`): 0 to 5 percent more work for the card.
One shader also paints both skies. `node tools/night.mjs <built folder>` holds the limits: 1.5 s in a menu, 4 s in a ride.
Things that come later in the ride give small samples of their materials (`shaders.later`: `yardSample`, lake/samples.js). On a first visit
the later things are ready after some seconds of menu. Then they wait: they are made and drawn only while a menu is open or the
bike stands or rolls slower than 1 m/s, one after the other (`more()` in shaders.js). With some drivers the picture stops while a
shader is made (OpenGL), with others at its first draw (Vulkan), so neither may happen in the middle of a ride.
Tiled walls and ramp panels are pieces of the ground of their own (`tilesApart` in core/ground/pieces.js) with a shorter shader.
It is the first one after the start: made and drawn as soon as the button is on the screen, 1.2 km before the first tiles.
`node tools/first_uses.mjs <built folder>` puts a new browser from place to place and names each first draw that takes long
(`--menu=12` with the preparation, without it as if the rider never stood still).
`tools/beat.mjs --first --menu=6` rides like a computer that never saw the game, and names each first draw (`--query=draws=1`).

**A map that opens on the ride comes in small steps.** The Islamabad map opens at Faizabad, 2.6 km before its first street. Its land, its streets and the red bus line on Jinnah Avenue
come one after the other, with 2 ms in each picture (`parts()` in core/parts.js; models/isb-red.js and models/isb-bus.js give way at every `yield`). All at once they stopped the picture for 100 to 240 ms.
At the start of a ride and after a jump nothing moves yet, so there they may take 40 ms in each picture. New models for such a map: write the builder as a `function*` in the same way, and add its pieces to the scene one by one.

Tests: `tools/beat.mjs` (a real ride under load: every late picture with its cause; `--tour=70:20-1100` rides along town streets), `tools/mini.mjs` (a small scene, seconds), `tools/same.mjs` (the real game, both ways, point for point, also
`--fade` from day to night), `tools/solids_same.mjs` and `tools/crowd.mjs` (old against new code, no browser),
`tools/parts.mjs` (graphics time of each part, in pairs).


## The card's work
FAST keeps this section. Laptop, medium, 1576x824, 25 December 2026, `tools/card.mjs`: steps of the card, not a clock, and
always old against new in turns in one job. "Leave it out" tables make a part look larger than it is.

Since the morning (d95253c): north 450 -20%, north 700 -28%, north 700 at night -26%, south 3000 -20%, south 14000 -14%.

What did it, the largest first:

- **The short light** (src/look/chunks.js, tiny.js): one sun, one sky, one lamp list, written out for this game. The rough
  surfaces take the sky from a fitted formula, the shiny ones read the sky picture. -11 to -13%. `?tiny=0` is the long way.
- **The near shadow map is repaired only where something moved** (class Wipe in src/look/sun.js). -3 to -14%.
- **The road works out painted lines only near a line.**

- **26 December, by night (north 2460):** the light is reckoned in the directions of the world, with one normal and one line of sight
  (`FACES`, `SEEN`, `SUN_AT`, `DEEP` in chunks.js; do not use `vViewPosition` in new surface code). Houses, pavements, solid things and plants keep
  so few numbers now that the Intel card paints 16 dots at a time and not 8. Road and underpass tiles are still too long for that.
  The long lamp streaks on the road take one root and two divisions for a lamp, and by night the ground leaves out the shine of a
  moon that it takes away later anyway (`SUNLESS`). -6.5% by night at north 2460 and north 1364, by day nothing that can be measured.
  (Without cars and people, `tools/card.mjs --empty`. The same build against itself is off by 2 to 3%, and by 6% where the number of triangles differs. The first numbers, with cars, were partly chance.)

- **26 December, the page:** vehicles, walkers and the small things of the traffic have every field from birth (class `Car`, `Ghost`, `Walker`, `Zone`, `Pass`,
  `Rest`, `Leg`, `Crosser`). Before, they got about 40 fields one by one, each in another order. For the browser each order is a new kind of thing. It then threw away all
  its fast code for the traffic, 1,087 functions a minute through the whole ride, and ran the slow code until the new one was ready. Now 324 to 366.
  Also `uniform1i` gets 1 or 0 and never true or false: that threw away the drawing code once a second.
  Rules: a new field goes into the constructor with a start value. The first one of a kind stays (`Car.first`, `warm()` in src/ride/drivers.js), because the browser
  forgets a kind when the last one is gone. `tools/deopt.mjs` lists the places.
  Laptop, north 1950 to 3100 by night, page 2.5 times slower, late pictures of about 3,680: before 52, 67, 65, 62, 88; after 20, 28, 25 (first part), 13, 33 (all of it).
  Heaviest traffic steps (99%) 6.3 to 4.3 ms. A step on the town streets costs about half. The traffic drives the same: `tools/traffic_same.mjs`, `town_traffic.mjs`.

`tools/compiled.mjs` asks the card's own compiler: how long is each shader, and does it fit the wide way? The numbers do not change on a busy
computer. `--vs` counts the corners. A long new piece in the surface code of houses or pavements can lose the wide way: count before and after.

Where the work of one night picture goes (north 2460, 1444x755, 5.9 million steps): dots 70%, corners of the real shapes 21%, the bare triangles 9%,
the near shadow map about 2%. Houses and streets 38%, road and land 19%, metro 11%, traffic 8%, the own bike 5%.

The floor: what one picture costs when the parts of the surface code come back one by one. Today's picture = 100.

| | North 450, golden | North 700, night |
|---|---|---|
| One plain colour everywhere, no smooth edges | 34 | 29 |
| with smooth edges | 51 | 29 |
| + own colours: pictures, stains, lane paint, tiles, signs | 81 | 63 |
| + film and haze | 78 | 75 |
| + sun, sky, lamps, shadows: all | 100 | 100 |

So about 1.5 times faster than this morning is the honest limit by day with this sharp picture.

Tried and dropped, so that nobody does it again:

| Idea | Result |
|---|---|
| Send only the triangles that can be seen (316,000 to 154,000 in houses, road and land) | -0.7% and -1.9%: the card does corners beside the painting |
| Paint at 0.77 and enlarge along the edges (Snapdragon GSR 1) | Costs as much as plain 0.84 (-16%) and is further from the sharp picture. The dial gets soft |
| Take most dots from the picture before | -19 to -26%, but wires, mirrors and the grain of the road smear |
| Depth of all things first | about 0 |
| Fewer reads of slanted pictures | -4 to -9%, the road blurs |
| Plain far surfaces beyond 150 m | -4 to -12% as an upper limit, seen at once |

A smaller picture: 0.84 of the size saves 17%, 0.77 saves 24 to 30%, half saves 42 to 50%. About 40% of the work does not follow the size.

[bab]: https://forum.babylonjs.com/t/draft-atlas-material/60370
- **26 December, lists for the card:** the places of vehicles, walkers and bones go to the card as small pictures of numbers, about 22 for each picture of the ride.
  three.js set all settings of such a picture again each time. Now `show` in many.js sends only the numbers. The places of trees, bikes and lamps also went
  a second time, as lists that our shaders never read (`instanceMatrix.direct`, vite.config.js). A shader that reads `instanceMatrix` itself still gets them.
  Page's thread, north 2050 by night: -5% instructions, -9% cycles (`tools/cost.mjs --gpu`). Laptop, page 2.5 times slower, six rides: late pictures 174 to 104 of about 10,800.
  Tried and dropped: city pieces, sorting, lamps and ground tiles wait for a picture with room, as the mirrors do. 124 late pictures became 154.
- **How to compare two ways fairly:** of two rides one after the other the second one is faster, whichever build it is (late pictures 51 and 41, 91 and 14, 78 and 10).
  So one pair proves nothing. Let one test build change between the old and the new way every 1.5 s in the same ride, and sort the pictures by way.
- **26 December, a fall:** since all ground tiles are solid, each ball of the bike and the rider was tested against far more triangles, 480 times a second. On a slow page
  that took 6 to 19 ms of each picture, and a late picture made the next step longer still: the game went to 30 pictures for some 8 s. Now `touchAll` in rider_body.js
  leaves out each triangle whose box the ball cannot reach, and each part asks only the solid things near it. 2.5 to 3.5 ms. A step is 0.04 s at most, so a late picture
  slows the fall down and not the next picture. Late pictures in four falls (Laptop, page 2.5 times slower) 30, 18, 0, 30 before; 6, 0, 0, 0 after.
  The falls end the same in every number: `tools/crash_fuzz.mjs --print` in both versions, then compare the lines that begin with "fall".
