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

**Picture size and pace** (`pulse`, `Pace` and `Gauge` in quality.js). Never below 0.8 of each side on a computer, 0.72 on a phone.

- `limit`: the browser's own rhythm. A power saver gives a page only 30 pictures a second, even an empty page. It is
  measured with empty frames while the game loads, and again when the pause menu opens and when its picture is dark between two views. In a ride a
  shorter gap proves a faster rhythm. Even slow frames with a card and a script that have time left prove a slower one.
- `goal`: the limit, but sharpness is never given away for more than 60 a second.
- A step down needs a proof: the card's measured time says that a smaller size reaches the next pace. If the frames do
  not get faster, the old size comes back and stays, for longer each time. Without a card time one step down is tried.
- When no size reaches the goal, every second picture is drawn (`beat` 2), evenly, and the size may go up again.
  This is never less than 30 a second: with a browser limit of 30 every picture is drawn, late or not.
- Menus, a hidden page, the first 3 seconds after a return and single long frames never count.
- Weak spot: with no card time and a card that works one picture behind, 54 a second looks like 60 with hitches.

The RIDE line of `?report=1` shows `limit`, `beat`, `scale` and `held` (what is late: script, graphics, browser).
Test: `node tools/pace.mjs`, 72 simulated rides in 5 seconds, no browser needed.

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
