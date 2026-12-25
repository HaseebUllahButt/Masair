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
- The speeds in `mix.js` are averages in traffic. `pace()` turns them into free speeds: cars 1.65 times in the city and 1.2 on the lake road, fast motorbikes 1.2. So cars go past a rider at 40 to 50 km/h. In a full city street a rider at 60 still passes some of them. Slow vehicles keep left and leave the lane beside the median open.
- Drivers from behind keep clear of a rider who crawls, brakes hard, stands in a lane, or crosses the road: the strip the bike will cover in the next 1.4 s counts as taken (`m.lo`, `m.hi`), also while it still comes out of an opening.
- At the two closed ends, vehicles turn round through the last opening while the rider is within 200 m of it (`arc()`, `canTurn()`, `around()`). Before a driver starts, the whole way round is played forward against everybody near. Farther away they come and go at the end of the road, out of sight.
- In ordinary openings of the median one vehicle at a time turns round now and then (`openings()`, `choose()`), no buses or trucks. It goes to the lane beside the median, indicates, waits for a gap and turns. After 14 s without a gap it drives on. It never starts when the rider comes along the other road within 7 seconds. Both roads see the whole body of a vehicle that lies across them (`across()`). Slip roads are left out, and openings where the two roads differ by more than 25 cm in height; that leaves ten: nine in the city and Bhara Kahu west.
- `move()` has the last word: no step into a taken place. A row of vehicles must leave 1.9 m free (`WAY`).

## Turning and riding anywhere
- `ride.js` holds a true place, direction and speed on the ground. Two states share them:
  - With the help (`loose` false): calm riding along one carriageway, with the traffic (`dir` 1) or against it (`dir` -1).
  - By hand (`loose` true): steering bends the way of the bike itself. A full circle is 3.6 m across at 10 km/h and 5 m at 15 km/h.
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
The bike is a Honda CD 70: 72 cc, four gears, about 90 kg with fuel. `handling.js` holds its numbers and the maths, `ride.js` puts it on the road, `hand.js` shapes the hand, `road.js` gives the bumps, `camera.js` moves the view.
- The ride runs at 120 fixed steps a second. The picture is drawn between two steps.
- The hand asks for a lean. The lean follows like a mass on a damped spring, slower at speed. The turn comes from the lean: yaw rate = g x tan(lean) / speed. Below 16 km/h the bar steers instead: speed x tan(bar) / 1.206 m. So line, lean and view always agree.
- The bar first turns a little the other way, then into the turn. A bike with a still hand stands up by itself.
- Braking and turning share one circle of grip (0.75 dry). With this grip the lean stops at 37 degrees; the footrest scrapes from 34.
- Speed comes from engine, gears, air, slope and weak drum brakes. Each gear change is a short dip. Full throttle gives 76 km/h on the flat; 60 is an easy cruise.
- Both wheels read the road under them: patches, joints of bridges, rough edges. The springs, the bar, the view and the sound follow. Nothing shakes at random.
- One curve for thumbs, tilt, keys and gamepad: a small dead zone, fine near the middle, quick to let go. Keys grow over a quarter of a second.
- The head stays nearly level and the bike leans under it: a sixth of the lean, 5 degrees at most. The eye moves 6 cm to the side at most, and looks at most 5 degrees into the turn, all without overshoot. From the saddle the bike is drawn tipping round a line just below the bars, so the hands stay under the eye.
- `rig.glance(x, y)` turns the head: 100 degrees to each side, 15 up or down, starting softly and arriving softly: half of the way after 0.25 s, 90 percent after 0.54 s, and 90 percent of the way back after 0.66 s. A tap of 0.1 s looks about 30 degrees to the side. The one head turn seen in Cafe Racer videos (to the road, at the start of a ride) has half after 0.24 s and 90 percent after 0.70 s. The bike keeps its line. It works in the saddle view only.
- The neck gives way a little to pull, brake and joints. `pindi-motion` = `less` in the page memory, or the setting of the phone, makes it calmer. `pindi-buzz` = `off` stops the vibration of a phone.
- Hidden help: a soft pull along the road only with a still hand, a little brake before a hard hit at low speed, a little room at the kerb. It never works against the hand.
- Cars go past the bike. Motorbikes and rickshaws keep it company.

### Numbers (`node tools/feel.mjs`)
| | before | now | real |
|---|---|---|---|
| lean, quick hand at 50 km/h | 210 degrees/s, no counter turn of the bar | 48 degrees/s, two thirds of the lean after 0.32 s, bar first 3.8 degrees the other way | 0.3 to 0.5 s, bar the other way first |
| 0 to 60 km/h | 2.2 s | 14.4 s | 13 to 17 s |
| top speed | 130 km/h | 76 km/h | 74 by GPS, 85 on the clock |
| stop from 40 km/h | 3 m | 12 m | 12 to 15 m |
| stop from 50 km/h | 5 m | 19 m | 19 to 23 m, drums |
| stop from 60 km/h | 7 m | 27 m | 26 to 32 m, drums |
| circle radius at 10, 20 km/h | 2.8 m, 2.6 m | 1.8 m, 4.3 m | 1.9 m, 4 to 5 m |
| circle radius at 40, 60 km/h | 7 m, 16 m | 18 m, 49 m | 17 to 22 m, 45 to 60 m |
| lean in these circles | 15, 30, 33, 33 degrees | 25, 36, 35, 30 degrees | 24, 36, 34, 29 for the new circles |
| view in a lane change at 30, 50, 70 km/h: roll | 3.7, 3.6, 3.6 degrees | 2.4, 2.5, 3.4 degrees | |
| the same: how fast the view turns | 106, 76, 59 degrees/s | 26, 16, 17 degrees/s | |
| the same: eye to the side | 42 cm | 4 to 5 cm | |
| view in a turn round: roll, eye | 12.8 degrees, 57 cm | 4.1 degrees, 6 cm | |
| one lane over at 30, 50, 70 km/h | 4.9 s at each | 3.6, 2.6, 2.4 s | 2 to 4 s |

Before, a circle at 60 km/h pulled 1.7 g with a lean that holds only 0.65 g. The line and the lean did not belong together.

Real values: GPS runs and clock pictures of a CD 70 (docs/BIKE.md), the lean from tan(lean) = speed x yaw rate / g, stopping distances and circles calculated for drum brakes, 1.206 m between the axles and a grip of 0.75. No measured stopping distance or turning circle of a CD 70 was found.

## On one wheel
`wheelie.js`, called from `ride.js`. Input: hold Space or Shift, a gamepad button, or the quick thumb pull (UI).
- Keyboard (`input.keys`): the bike keeps the balance itself. Space alone lifts the wheel at 12 to 50 km/h and it floats at 25 degrees; with the up arrow it floats at 34. It never throws the rider. Letting go or the down arrow brings it down softly. Space held too early lifts as soon as the speed is there; after a landing it needs a new press.
- The wheel lifts from 12 to 50 km/h: the rider drops to the gear that pulls, kicks the clutch and the note jumps. A true 72 cc bike does this only in first or second gear, to about 36; riders press the key at 45, so the game allows it. The gear stays in while the wheel is up.
- Slower or faster, every press still gives one short pull: the front comes up 2 to 3 degrees below 12 km/h, 4.5 above 50, and drops with a small nod. Below 12 a held key lifts the wheel as soon as the speed is there; above 50 it needs a new press.
- The bike is a slow pendulum over its rear wheel. More throttle lifts, the brake and a closed throttle lower. Round 25 degrees everything is slower, so it floats. Full throttle all the time goes past it and falls backwards after about 2.5 s.
- The bike wants to tip to one side a little; a light touch holds it.
- The view takes about half of the tip, so the road stays in the picture. The fork hangs out and the engine note rises.
- Landing: a chirp, a dive of the fork, a small shake. Landing crooked shakes the bars. Falls set to gentle: too far back comes down hard, without a fall.
- One line shows the distance and the longest one for 3 seconds, from 12 m on. A fall does not count. `pindi-wheelie` keeps the longest.
- People on the pavement look, and a child or a young man may wave (`crash.cheer()`, city/life.js).

## Checks
- `node tools/traffic_test.mjs --level=rush --min=5 --seed=1 --from=100`: a rider weaves through; fails on overlaps, kerbs, sudden appearances, long jams, a push into the rider, or when nobody changes lane or stops. About 10 s. Run levels and seeds side by side. `--park` keeps the bike standing at the kerb. The lay-bys are at `--from=25808` and `--from=29324`.
- `node tools/traffic_test.mjs --wrong`: the rider turns round by hand every 30 s and rides against the traffic.
- `node tools/traffic_test.mjs --behind`: the rider goes 40, 60 and 76 km/h, crawls, stops in the lane, brakes hard and turns through openings. No vehicle may run into the bike. `--only=40,60` keeps to some speeds; it prints who passed whom.
- `node tools/ends_test.mjs 0 rush`: the rider stands near a closed end. Fails when a vehicle appears or vanishes within 180 m, jumps, touches another one, or waits longer than 45 s.
- `node tools/openings_test.mjs waris rush`: vehicles turn round in the ordinary openings, with the rider at the kerb, or passing with `--ride`. Fails on overlaps, a wheel off the asphalt, a jump, a touch of the rider, a wait over 45 s, or when nobody turns.
- `node tools/wheelie_test.mjs`: a good hand, keys only, full throttle, three ways down, a crooked landing, gentle mode.
- `node tools/view_test.mjs`: how calm the view is in lane changes and a turn round, and the look to the side.
- `node tools/feel.mjs`: the numbers of the table above against the real bike. `node tools/delay.mjs`: time from a key to the picture.
- `node tools/turn_test.mjs`: circles, held keys, against the traffic, every opening, wild low-speed riding, on the drawn ground without a browser. `tools/turn_live.mjs` does it with real keys and takes pictures. `tools/ride.mjs` rides all 43 km and turns by hand at both ends.
- `flock /tmp/pindi-gpu.lock node tools/traffic_live.mjs --level=rush --secs=45 [--dir=south] [--night]`: the real game with frame times, draws and pictures in `shots/traffic/`.

- `flock /tmp/pindi-gpu.lock node tools/bench.mjs --kmh=130 --clear [--night] [--dir=south --s=6800]`: true average and top speed, frame times, time of the graphics card, and for each late frame what ran in it. `--clear` keeps the lane beside the median free. Without it the rider weaves.
- `src/ride/tester.js` is the rider of all these tests. It looks 4 seconds ahead and holds the asked speed where the road allows it. It is loaded only by the tests.

## Measured with the older, faster bike at a true 80, 110 and 130 km/h (laptop, high, 1920 x 1080, clear lane)
- North 900, north 5600 and south 6800, by day and night: 18 runs, 10,800 frames, 4 late ones of 33 ms. All 4 came from the first Urdu place name on the screen; `hud.js` now prepares the names while loading. After that: 0 late in 2,644 frames.
- The graphics card needs 10 to 12 ms a frame, at worst 16 ms. The limit is 16.7.

## Measured (laptop, high, 1280 x 720, 78 km/h)
- Worst frame 16.8 ms on quiet, normal and rush, and in falls. Traffic takes 9 draws and 57,000 to 99,000 triangles, mirrors and shadows included.
- The whole frame has up to 235 draws and 1.18 to 1.28 million triangles.
- In view within 160 m: about 7 on quiet, 15 on normal, 22 on rush.
- 12 rides of 5 minutes and 9 runs of 5 minutes with the bike standing at the kerb: no overlap, no jam, always a way through.

## Guessed
The share that stops, how drivers meet a rider on the wrong side, and all sounds are set by eye and ear. For the mix and the speeds see TRAFFIC.md.
