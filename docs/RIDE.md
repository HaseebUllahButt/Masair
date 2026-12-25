# Riding and traffic

Files: `src/ride/`, `src/audio/`. Falls and touches are in [CRASH.md](CRASH.md).

## Traffic
- `drivers.js` decides who drives where. It uses numbers only, 40 times a second, on the full north and south roads. It has no drawing, so it can be tested without a browser.
- A place on a road is `s` (metres along it) and `lat` (metres right of the middle).
- The living stretch is 460 m ahead of the rider and 200 m behind. The other carriageway is the same, turned round. Vehicles come and go only at its ends.
- They come in groups with gaps between them. `LEVELS` holds the group size, distances and pace for quiet, normal and rush. `mix.js` holds the vehicles, their shares by day, night, city and lake road, speeds, ages and colours ([TRAFFIC.md](TRAFFIC.md)).
- Each driver follows the one in front, looks for a freer line, shows the indicator, checks the space and moves one lane at a time. A driver who cannot get across gives up after a second.
- Vans, coaches and HiAces stop at the bus stops of the map. Rickshaws stop at the kerb for passengers. Nobody stops in the middle of the road.
- At a lay-by the road grows to the left. Traffic keeps to the three through lanes, 10.2 m wide (`lanesOf()` in drivers.js). All driver places are measured on these lanes, so `ride.lat` and `drivers.me[].lat` differ by up to 2.3 m there.
- `move()` has the last word: no step into a taken place. A row of vehicles must leave 1.9 m free (`WAY`).

## Turning and riding anywhere
- `ride.js` holds a true place, direction and speed on the ground. Two states share them:
  - With the help (`loose` false): the old calm feel along one carriageway, with the traffic (`dir` 1) or against it (`dir` -1). The numbers are the same as before; a scripted hand gives the same path to the millimetre.
  - By hand (`loose` true): steering bends the way of the bike itself. The smallest circle is 5.5 m across, at 14 km/h and 31 degrees of lean.
- The help lets go when the hand steers over 0.75 for 0.1 to 0.4 s below 29 km/h. The engine waits in that moment, so full throttle does not push the bike out of the turn.
- The help takes over again when the hand is still and the bike points along a road, either way. Crossing a road stays straight.
- By hand the bike reads its height from the drawn ground. Kerbs, walls, fences, lamps, trees, people and vehicles are solid (`crash.solid()`). Up to 20 km/h into a wall or kerb is a soft bump and a stop, faster is a fall.
- With the nose at a kerb, keep the throttle on and the feet walk the bike back and round. Holding the brake at a standstill walks it straight back.
- `ride.s` and `ride.lat` stay for the map, the menu and the tests: metres along the loop, and metres right of the middle seen along the road. `ride.here(o, d)` gives the present carriageway, `ride.flow3(v)` the speed in the world.
- The road is closed 5 m before each end of the map (`ends.js`). The bike rolls out in front of the barriers. The last opening before them is 24 m wide.
- Openings come from `src/core/ground/turns.js`.

## Riding against the traffic
Drivers see a rider who comes the wrong way from 70 m. They flash, tap the horn, slow down, move over and stop with 5 m of room. If both stand and there is just room, they creep past. The stretch that lives ahead is always 460 m long on the side the rider looks to.

## Drawing
- `fleet.js` draws all vehicles as one batch, and the near glass as a second one. The nearest 9 within 40 m have full detail, then the middle form up to 135 m, then the far form.
- A small picture holds the state of each vehicle: wheels, brake, indicator, headlamps, paint and shirt colour.
- Colours to paint are found by `meta.paint` in the models. Lamp places are read from the model too.
- `traffic.js` joins drivers, drawing, lamps, light on the road at night, close passes and falls. The menu calls `traffic.setLevel('quiet' | 'normal' | 'rush')`.

## Flow
`flow.js`: a pass closer than 0.95 m, at least 8 km/h faster than the other, gives wind on that side, a small opening of the view and a soft note. The count and the note both come from here. Each further pass within 9 s raises the note and shows one line, "3 clean passes". A touch ends the chain. Nothing else is counted.

## Riding feel
- Top speed is 130 km/h. `H.topSpeed` is 38.6 m/s, and the drag holds the bike at 36. The rest of the handling is unchanged.
- Five gears. Each change gives a dip in the sound and a small nod.
- The view opens from 68 to 82 degrees with speed. The wind is matched to the same top speed.

## Checks
- `node tools/traffic_test.mjs --level=rush --min=5 --seed=1 --from=100`: a rider weaves through; fails on overlaps, kerbs, sudden appearances, long jams, a push into the rider, or when nobody changes lane or stops. About 10 s. Run levels and seeds side by side. `--park` keeps the bike standing at the kerb. The lay-bys are at `--from=25808` and `--from=29324`.
- `node tools/traffic_test.mjs --wrong`: the rider turns round by hand every 30 s and rides against the traffic.
- `node tools/turn_test.mjs`: circles, held keys, against the traffic, every opening, wild low-speed riding, on the drawn ground without a browser. `tools/turn_live.mjs` does it with real keys and takes pictures. `tools/ride.mjs` rides all 43 km and turns by hand at both ends.
- `flock /tmp/pindi-gpu.lock node tools/traffic_live.mjs --level=rush --secs=45 [--dir=south] [--night]`: the real game with frame times, draws and pictures in `shots/traffic/`.

- `flock /tmp/pindi-gpu.lock node tools/bench.mjs --kmh=130 --clear [--night] [--dir=south --s=6800]`: true average and top speed, frame times, time of the graphics card, and for each late frame what ran in it. `--clear` keeps the lane beside the median free. Without it the rider weaves.
- `src/ride/tester.js` is the rider of all these tests. It looks 4 seconds ahead and holds the asked speed where the road allows it. It is loaded only by the tests.

## Measured at a true 80, 110 and 130 km/h (laptop, high, 1920 x 1080, clear lane)
- North 900, north 5600 and south 6800, by day and night: 18 runs, 10,800 frames, 4 late ones of 33 ms. All 4 came from the first Urdu place name on the screen; `hud.js` now prepares the names while loading. After that: 0 late in 2,644 frames.
- The graphics card needs 10 to 12 ms a frame, at worst 16 ms. The limit is 16.7.

## Measured (laptop, high, 1280 x 720, 78 km/h)
- Worst frame 16.8 ms on quiet, normal and rush, and in falls. Traffic takes 9 draws and 57,000 to 99,000 triangles, mirrors and shadows included.
- The whole frame has up to 235 draws and 1.18 to 1.28 million triangles.
- In view within 160 m: about 7 on quiet, 15 on normal, 22 on rush.
- 12 rides of 5 minutes and 9 runs of 5 minutes with the bike standing at the kerb: no overlap, no jam, always a way through.

## Guessed
The share that stops, how drivers meet a rider on the wrong side, and all sounds are set by eye and ear. For the mix and the speeds see TRAFFIC.md.
