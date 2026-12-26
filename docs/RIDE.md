# Riding and traffic

Files: `src/ride/`, `src/audio/`. Falls and touches are in [CRASH.md](CRASH.md).

## Traffic
- `drivers.js` decides who drives where. It uses numbers only, 40 times a second, on the full north and south roads. It has no drawing, so it can be tested without a browser.
- Below the Chandni Chowk and Sixth Road flyovers there is a second road in each direction. `branches.js` sends part of the traffic there, more rickshaws and bikes than cars ([WAYS.md](WAYS.md)).
- A place on a road is `s` (metres along it) and `lat` (metres right of the middle).
- The living stretch is 460 m ahead of the rider and 200 m behind. The other carriageway is the same, turned round. Vehicles come and go only at its ends. A rider faster than 32 km/h leaves slower ones behind for good after 100 to 200 m.
- **Company** (`company()`): the vehicles just ahead of the rider go at about the rider's own speed, those further ahead a little slower, never below 72% of their own pace. So the rider always comes up to somebody and rides through. Each level has a number to aim for (`near`: 3, 6, 9 vehicles within 40 m). Nobody is added for it. Vehicles from behind pass and go on.
- **Stops near the rider** (`stand()`): a rickshaw, Bolan, Every or HiAce 60 to 240 m ahead stops at the kerb and pulls out again about when the rider is there: at most 1, 4 or 6 at a time.
- Measured on 25 December 2026, Saddar to Faizabad and back, vehicles on the rider's side within 40 m (before, now): normal at 45 km/h 1.2 to 2.0, now 5.1 to 5.5; normal at 70 km/h 1.2 to 1.5, now 3.2 to 3.3; rush 2.2 to 2.4, now 6.5; rush at 70 km/h 1.7 to 2.0, now 3.7. The street photos in TRAFFIC.md show 16 in one view, but in a standing queue.
- Bikes often come in twos and threes (`next()`). The shares of `mix.js` stay the same over time. There is no slow cart: no model and no count exist for one.
- Two side by side: only the one at the back drops back (`decide()`), after about 2 seconds when both are slow with a free road ahead. Before, both braked and stayed a slow pair for half a minute.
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
- `ride.js` holds a true place, direction and speed on the ground. There is one steering for everything, in `handling.js`: along the road, across it and round.
- Hold the steering at low speed (up to about 30 km/h) and the pull back to the road fades within half a second, so the same steering takes the bike round. Let go, and it runs straight along the road again, in the direction that is nearest.
- While it comes round, the throttle hand holds about 17 km/h. A rider who comes faster brakes into the turn.
- The turn fits the room there is (`swing()`): with little room to the kerb or median it is smaller and slower, round one foot, and the bike swings away from the kerb by itself. From right beside the median it takes about 1.5 s, without a stop. Just before an opening it waits up to a second and then goes through it. Near the far end of an opening the circle gets smaller. When the front wheel meets something thin, the bike turns on the spot and goes on.
- Caught in a corner with the throttle on, the feet push the bike toward the road.
- Inside, `ride.loose` says how the bike meets the world: beside measured kerbs, or free on the drawn ground. The rider does not feel it: steering, engine and brakes are the same code.
- By hand the bike reads its height from the drawn ground. Kerbs, walls, fences, lamps, trees, people and vehicles are solid (`crash.solid()`). Up to 20 km/h into a wall or kerb is a soft bump and a stop, faster is a fall.
- With the nose at a kerb, keep the throttle on and the feet walk the bike back and round. Holding the brake at a standstill rolls the bike back anywhere, also on the open road: 8 km/h, and the bar steers it. After a stop with the brake still held it starts after half a second, a new press starts it at once. Something behind stops it until the next press.
- Drivers know the speed backwards (`ride.pace`, below zero): who comes from behind stops farther away, who stands behind waits and taps the horn. Against a vehicle the bike just stops. People behind it make room, as they do round a fallen rider (`room()` in crash.js).
- `ride.s` and `ride.lat` stay for the map, the menu and the tests: metres along the loop, and metres right of the middle seen along the road. `ride.here(o, d)` gives the present carriageway, `ride.flow3(v)` the speed in the world.
- The road is closed 5 m before each end of the map (`ends.js`). The bike rolls out in front of the barriers. The last opening before them is 24 m wide.
- Openings come from `src/core/ground/turns.js`.

## Streets off Murree Road
The rider can leave Murree Road at Waris Khan (north 3387, on the left) and ride Circular Road to Banni Chowk and back. Sixth Road leads from the side road at Sixth Road, past Siddeeq Public School, to a small roundabout and back on its other side.
- **Saidpur Road** joins Banni Chowk to Sixth Road and the small roundabout.
- **Commercial Market Road** starts at the side road at Chandni Chowk. With Fourth B Road and Saidpur Road it closes a loop of about 4.5 km: Murree Road, Sixth Road, Saidpur Road, Commercial Market and back.
- **Asghar Mall Road** leads from north 4374 to Saidpur Road, and back to north 4404.
- The lanes are open too. They have worn grey paving from wall to wall.

How it works:
- **Data:** `src/town/net.js` makes streets from the edges in `public/map/town`. Each street gives the same frame as a road: place, side, heading, width. `src/town/index.js` loads the cells within 440 m of the bike and drops them beyond 640 m.
- **Ground:** `src/town/ground.js`, built in a worker. One smooth sheet of height joins the streets to Murree Road. The kerb is 15 cm.
- **Steering:** `src/ride/streets.js`. At a mouth the rider holds left or right and the bike follows that street. With still hands it stays on its road. Nothing pulls it back to Murree Road. An early press, up to 3 s before, waits for the mouth: the bike moves over gently and keeps off the kerb. In a street a key held across the road means turning round.
- **Banni Chowk:** a round island of 2.6 m (`ISLANDS` in `src/town/net.js`) in a crossing of 7.5 m (`CHOWKS` in `tools/map/town/build.py`). With still hands the bike goes round it on the left, on one soft line (`plan()` in `src/ride/streets.js`), into the left lane of the street that leads on best, and slows for the bend. Who steers chooses another street. Vehicles go round it on the left too.
- **Houses:** `src/town/houses.js` puts the house kinds of the city on the plots of MAP, with parked bikes and people between asphalt and wall. It takes away the old background houses in `replaceBacks`.
- **Place:** the name on the screen, the saved place, a fall and getting up all work there. The rider gets up at the left kerb of the way he goes.
- **To start somewhere:** `?street=x,z,heading`. `?notown` gives the game without the streets.
- **Checks:** `node tools/town_test.mjs` (`--part=there,mouths,joins,island,round,wild,ground,cells,same`, `--all` for the whole town), `tools/town_live.mjs` with real keys, `tools/town_shot.mjs` for pictures. All Node ride tests include the streets; `--notown` leaves them out.
- **Traffic:** `src/town/traffic.js`, numbers only; `src/ride/traffic.js` draws these vehicles with the others.
  - Each vehicle has a line of points, one per metre: along the left side, round the corner, along the next street. It stops for whatever stands on that line: vehicles, the rider, a rider who fell.
  - Crossings that touch are one passage, a small roundabout too. A vehicle takes the whole passage or waits before it. Two may drive at once when their lines do not meet. The next one starts while the one before him clears the way. A vehicle does not enter while another one still stands in the middle. The row keeps its order: out of one street they go in one behind the other. The one who came first goes first, but one may drive through before another who is still far away. The roundabout at Commercial Market has a gap in the map; it counts as one circle, and nobody drives over the gap. The rider goes before all.
  - At Murree Road a vehicle changes from the list of `src/ride/drivers.js` to this one, or back, without a jump.
  - No car goes into a lane that is too narrow for it, or towards a dead end.
  - `LEVEL` holds the number of vehicles for each km of street, and the most at one time: quiet 11, normal 30, rush 40.
- **Traffic checks:** `node tools/town_traffic.mjs --set=1/2` and `--set=2/2` are twenty-seven scenes (a rider who rides, stands or comes the wrong way); `--more=100` gives other seeds. `--at=road4in --passes=10` rides into one crossing again and again and tells how long the rider stands behind a row. `node tools/tour.mjs --tour=loop` rides a whole tour in the real game with real keys (also `sixth`, `circular`, `saidpur`, `saidpurback`, `market`, `asghar`, `asgharback`, or a list of streets). `node tools/late.mjs` tells why a picture is late on a street.
- **Not there yet:** a map screen.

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
25 December 2026, the owner on the quick version: "too fast, this isn't real, it is sort of like jerking". So the lean now starts softly and ends softly (a heavy thing on a soft spring), the turn is close to a real one (32 degrees a second at 50 km/h, before 80), a key counts in full after 0.14 s, and the bike leans to the other side a little while it comes straight. `tools/feel.mjs` fails when a turn or a lean changes too suddenly ("no jerk").
The owner wants the touch of the old game (Masair): quick and simple, like other bike games. All numbers stand in the table `FEEL` at the top of `handling.js`, with the numbers of the old game beside them. Change one and ride.
- The ride runs at 120 fixed steps a second. The picture is drawn between two steps.
- The hand tips the bike, the tip pushes it to that side, and it runs straight again by itself. Lean and line come from one number. The bar turns with the hand; there is no counter steering.
- The bike follows a bend by itself; about 0.4 of it is left for the rider while the hand steers. A bend leans the bike a little.
- The edge of the road holds the bike: with the key held into a kerb it rides on beside it, 0.2 to 0.3 m away. A knock or a hit can still throw it there.
- The engine pulls at once and falls away toward the top speed. Each gear change is a dip of 0.13 s and then a small extra push. Brakes bite at once, with a clear dive.
- Both wheels read the road under them: patches, joints of bridges, rough edges. The springs, the bar, the view and the sound follow.
- One curve for thumbs, tilt and gamepad: a small dead zone, fine near the middle. A key counts in full after 0.14 s.
- The bar and the tank move first, the eyes follow a moment later. The head stays nearly level: a sixth of the lean, 5 degrees at most, and 6 cm to the side at most.
- `rig.glance(x, y)` turns the head: 100 degrees to each side, 15 up or down, starting softly and arriving softly: half of the way after 0.25 s, 90 percent after 0.54 s, and 90 percent of the way back after 0.66 s. A tap of 0.1 s looks about 30 degrees to the side. The one head turn seen in Cafe Racer videos (to the road, at the start of a ride) has half after 0.24 s and 90 percent after 0.70 s. The bike keeps its line. It works in the saddle view only.
- The view tips up 1.5 degrees under full throttle, nods half a degree at a gear change and dips 2.5 degrees under full brake. The neck gives way a little to joints. `pindi-motion` = `less` in the page memory, or the setting of the phone, makes it calmer.
- A bike that crosses a road at low speed brakes a little before a wall right ahead.

What other bike games do in a lane change, from 30 s of video of each:
- Cafe Racer: the bar stays fixed in the picture and the whole street tips with the lean, up to about 40 degrees in a bend.
- Traffic Rider: the horizon stays almost level, the bike slides over with a small tilt and points down the road all the time. One lane takes about a second.
- RIDE 5 (console, cockpit view; the video shows a track, so bends and not lanes): the bike leans first and the horizon tips a lot, the dash stays readable, and the sides of the picture blur.
We take the level horizon and the quick lane of Traffic Rider, and the lean of the bike under the eyes.

| | old game | simulation (till 25 December) | quick version (25 December) | now |
|---|---|---|---|---|
| key to the first movement | same picture | same picture | same picture | 0.04 s |
| two thirds of the lean, 50 km/h | 0.10 s | 0.32 s | 0.11 s | 0.29 s |
| place to the side 1 s after a key of 0.35 s, 50 km/h | 2.9 m | 0.8 m | 2.4 m | 1.4 m |
| one lane over at 40 to 60 km/h | | 2.5 to 3 s | 0.8 s | 1.25 s |
| 0 to 50 km/h | | about 10 s | 3.8 s | 3.8 s |
| stop from 50 km/h | | 19 m | 8.6 m | 8.6 m |
| top speed | 200 km/h | 76 km/h | 79 km/h |
| view in a lane change at 50 km/h: roll, eye | 14 degrees | 2.5 degrees, 4 cm | 2.6 degrees, 4 cm |

## On one wheel
`wheelie.js`, called from `ride.js`. Hold Space or Shift, a gamepad button, or the quick thumb pull (UI).
- The front comes up at any time and speed, also from a stop with the throttle: 20 degrees after 0.2 s, then 25, or 30 with the throttle open. It stays up as long as the key is held, and the engine never dies: it gets at least 0.45 of the throttle.
- Half of the steering is left. Nobody is thrown. Let go or brake: down in 0.7 s, with a chirp and a dive of the fork.
- A standing bike without throttle only bobs.
- The view takes about half of the tip, so the road stays in the picture.
- One line shows the distance and the longest one for 3 seconds, from 12 m on. `pindi-wheelie` keeps the longest.
- People on the pavement look, and a child or a young man may wave (`crash.cheer()`, city/life.js).

## Checks
- `node tools/traffic_test.mjs --level=rush --min=5 --seed=1 --from=100`: a rider weaves through; fails on overlaps, kerbs, sudden appearances, long jams, a push into the rider, or when nobody changes lane or stops. About 10 s. Run levels and seeds side by side. `--park` keeps the bike standing at the kerb. The lay-bys are at `--from=25808` and `--from=29324`.
- `node tools/near_test.mjs --level=normal,rush --kmh=45,70`: counts the vehicles within 40 m of the rider once a second, from Saddar to Faizabad and back, and finds pairs that drive slowly side by side. Fails on a pair over 12 s. `--root=/another/copy/` measures another version.
- `node tools/traffic_test.mjs --wrong`: the rider turns round by hand every 30 s and rides against the traffic.
- `node tools/back_live.mjs`: the real game with real keys; the bike rolls back toward a van, a car, a motorbike, a bus and people. Fails when it goes into one of them.
- `node tools/edge_test.mjs --dir=north --from=10 --to=7200`: finds ditches in the drawn ground beside the road.
- `node tools/traffic_test.mjs --behind`: the rider goes 40, 60 and 76 km/h, crawls, stops in the lane, brakes hard, darts from lane to lane with full key presses every two seconds, rolls back at 8 km/h with the bar straight and turned, and turns through openings. No vehicle may run into the bike. `--only=40,60` keeps to some speeds, `--only=41` is the rolling back; it prints who passed whom.
- `node tools/ends_test.mjs 0 rush`: the rider stands near a closed end. Fails when a vehicle appears or vanishes within 180 m, jumps, touches another one, or waits longer than 45 s.
- `node tools/openings_test.mjs waris rush`: vehicles turn round in the ordinary openings, with the rider at the kerb, or passing with `--ride`. Fails on overlaps, a wheel off the asphalt, a jump, a touch of the rider, a wait over 45 s, or when nobody turns.
- `node tools/wheelie_test.mjs`: up at every speed from 0 to 76 km/h, held, let go, braked, pressed again and again, and steered.
- `node tools/view_test.mjs`: how calm the view is in lane changes and a turn round, and the look to the side.
- `node tools/feel.mjs`: engine, brakes, one key, one lane over, a held key at the edge, a knock. `node tools/delay.mjs`: time from a key to the picture.
- `node tools/turn_test.mjs`: circles, held keys, 168 turns from beside the kerb or the median (no stop over 0.3 s), against the traffic, every opening, wild low-speed riding, on the drawn ground without a browser. `tools/turn_live.mjs` does it with real keys and takes pictures. `tools/ride.mjs` rides all 43 km and turns by hand at both ends.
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

## No long stop (26 December 2026)
Two faults could hold the rider for ever.
- **Kerb.** With the front wheel on the pavement and the bike on the road, the kerb held the wheel from behind. Now each wheel measures from the ground under itself. The helpers take turns: push sideways, walk back, and after 3 s the rider lifts the bike over a low kerb. Walls stay walls.
- **Nose to nose.** At a crossing a vehicle began to pull out, had no room to steer and stood for ever. Now it rolls back up to 3 m (a bike 1.8 m), looks over the whole width of the road for a gap and goes round. The row behind it makes room first. It passes the rider at 3 m/s at most, and never between the rider and the kerb.

People who step back from a rolling bike stay on their side of it until it has gone. At the end of a pavement they wait, and the bike stops before them. Within 1.15 m of the bike nobody takes a step that brings them closer, and their path takes the exact place of the bike (it was rounded to 2 m).

Tests:
- `tools/kerb_test.mjs --part=1/2`: starts at every kerb of the town, numbers only.
- `tools/kerb_live.mjs --q=high`: the same in the real game, at one street.
- `tools/town_traffic.mjs --how=legs --seed=3 --level=rush`: a polite rider goes through the crossing at Commercial Market again and again. `--legs=9:560-832,...` takes another way.
- `tools/tour.mjs "--tour=11:560-625 15:225-230 12:5-60" --laps=99 --max=190`: the same with real keys. It prints what holds the rider, second by second.
- `tools/clear_test.mjs`: nobody walks through a bike that rolls back.

## Crowded bazaars (26 December 2026)
More bikes, and people who walk on the road and cross it between the vehicles. First Sarafa Bazar and Banni, then the other busy streets.

- **How full:** `src/town/busy.js` holds two numbers for each street: `cars` (vehicles for each km on a normal day) and `folk` (people on the road for each km). They are estimated from still pictures of street films.
- **People:** `src/town/walkers.js`, numbers only. `src/city/life.js` draws them with the people of the pavement. They walk along one edge, step aside for whoever comes, look before they cross, go on between standing vehicles, and stop at the shops. They step off the road only in the free places that CITY keeps (key `g` in `public/map/town/life`).
- **New people and vehicles** appear only where the rider cannot see the place.
- **Tight lanes** (under 4.4 m): nobody rides into the other row. Under 3.4 m each row keeps to its own wall, so two bikes pass each other with a hand's width.
- **Other streets:** a bike uses the other half only when nobody comes, when there is a free place in its own row ahead, and never within 55 m of a crossing.
- **Two crossings close together:** nobody drives into the short piece between them without room for the whole vehicle.
- **The rider** always gets a way: a vehicle that stands nose to nose with him rolls back after about 4 s, the row behind it first. People who block each other step past each other or turn back. A person who keeps a driver waiting for 4 s, or the rider for 1 s, goes to the edge of the road until the way is free. A bike that waits over 25 s in a side lane is let in.

Tests: `tools/town_traffic.mjs --set=1/6` to `6/6`; `--at=circle --how=legs --legs=31:420-20 --level=rush --seed=3` rides through all of Sarafa Bazar; `--why=1` tells who waits for whom. `tools/tour.mjs "--tour=31:120-330" --level=rush --strict` does it with real keys.
