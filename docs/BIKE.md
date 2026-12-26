# The rider's bike: Honda CD 70

Files: `src/models/hero.js` passes on `src/models/cd70hero.js` (bike and rider), `src/models/cd70art.js` (stickers, meter, plate; all drawn by us), `src/audio/strokes.js` and the horn in `src/audio/mix.js` (sound), `src/models/dev/bike.*` (studio for pictures).

## Facts
| Thing | Value | From |
|---|---|---|
| Length, width, height | 1897, 751, 1014 mm | Atlas Honda data sheet |
| Wheelbase | 1206 mm | data sheet |
| Weight | 82 kg dry | data sheet |
| Tyres | 2.25-17 front, 2.50-17 rear (radius 274 and 281 mm) | data sheet, radius worked out |
| Engine | 72 cc, one cylinder, 9.3:1, 4 gears, kick start | data sheet |
| Idle | 1500 a minute, plus or minus 100 | data sheet |
| Sprockets | 14 and 41 teeth | data sheet |
| Power | 6.4 hp in one source, 5.1 hp in another | Wikipedia, a price list: not settled |
| True top speed | 74 to 75 km/h | GPS clock in a ride video, stock bike, 2020 |
| 0 to 60 km/h | about 17 s by the same GPS; 13 s in a PakWheels test | video, PakWheels |
| Top speed on the bike's own clock | 80 to 85 km/h | PakWheels, price lists |

## Worked out
- The engine sound of that video has 66.8 strokes a second at 74 km/h. That is 8000 turns a minute. It fits a primary gear of 4.058 and a top gear of 0.96, which are the numbers of related Honda 70 engines.
- Turns a minute = speed in m/s x 1098, 743, 531 or 392 for gears 1 to 4. The gears 1 to 3 (2.69, 1.82, 1.30) are from the SL70, a sister engine. The CD 70's own list was not found.
- Shapes are measured from the side photo at 1.23 mm to a dot. The photo's wheelbase agrees with the data sheet.

## What makes a local person say "that is a seventy"
1. The black square meter box with a half round clock, the small badge and the key in it.
2. The chrome bar with a straight brace across it, and a red light switch on the left.
3. The slim tank with a big chrome cap, and loud stickers.
4. The square lamp, chrome mudguards and thin spoke wheels.
5. The long flat black seat with a chrome rail behind, and the flat engine that lies forward.

## Changed from the first plan
- The plan asked for a round clock in the lamp shell and round chrome mirrors. The bikes sold in Pakistan have the square box and black drop-shaped mirrors, so the game has those.
- No front leg guard: none of the photos shows one.

## Guesses
- Widths of tank, seat and engine (no photo from straight above). Height of the rider, clothes, and the small red tassel.
- The meter box leans 5 to 10 degrees more towards the rider than the real one, so the clock is easy to read.
- The mirrors stand above the ends of the grips, about 5 cm lower than on a new bike, so that they stay out of the road.
- The number plate says PINDI 70. It is not a real number.

## Sound
The engine is played stroke by stroke from real recordings (`src/audio/strokes.js`). There is one bang for each two turns, and each one is another real stroke. At the speed of the recording this gives the recording back. At other speeds only the gap between the bangs changes, and the pitch moves by 15 percent at most.

- `public/audio/strokes.bin` (244 KB): 212 strokes in five groups: idle, slow, light, pull, high. `tools/audio/strokes.py` cuts them from two CC0 recordings: a Honda 125 followed closely, and an idling Honda. No free recording of a CD 70 was found.
- `public/audio/street.mp3` (208 KB): a street in Islamabad, CC0, made by `tools/audio/street.py`.
- `src/audio/place.js`: where the Metro deck, the shops and the underpass at Committee Chowk are, for the echo and the voices.
- Both files load after the start. If they do not load, the wind and the simple city sound stay.

Real videos of CD 70s were studied by numbers only. Share of the sound in each band, in percent:

| Hz | 30-100 | 100-200 | 200-400 | 400-800 | 800-1600 | 1600-3200 | 3200-8000 |
|---|---|---|---|---|---|---|---|
| Real, idle | 25 | 60 | 9 | 2 | 2 | 1 | 1 |
| Game, idle | 27 | 52 | 7 | 5 | 7 | 2 | 0 |
| Real, 74 km/h | 5 | 24 | 34 | 9 | 15 | 11 | 1 |
| Game, end of the pull | 7 | 31 | 31 | 15 | 9 | 6 | 1 |
| Real, about 45 km/h | 4 | 6 | 64 | 23 | 2 | 1 | 0 |
| Game, 45 km/h | 6 | 38 | 41 | 9 | 4 | 2 | 0 |

The real numbers hold the wind and the microphone of the video too. The horn's pitch (418 Hz) is a guess.

## Hands

- The palm lies on the rubber, four fingers close round it with the tips below, and the thumb goes under and closes over the tip of the index finger. From the saddle only its base shows. The wrist runs almost straight into the arm.
- Hand, wrist and bare forearm are one skin. The sleeve is one piece from the cuff to the shoulder.
- The right hand turns with the throttle. Two fingers pull the lever: left with `s.clutch`, right with `s.brake`. The levers are a part of the bar shape; only their points move. All this follows the ride without a delay.
- All measures are in `src/models/hands.js`. After a change there, run `node tools/models/hands.mjs` (makes `src/models/hands.data.js`, thinned to 3,600 triangles for one hand by `tools/models/thin.mjs`) and then `node tools/models/hands_check.mjs` (no gap, no finger through the grip or the lever).

## Cost
Bike and rider: 9 draws and about 41,600 triangles, and one more small draw for the N lamp at a stop (the old bike: 10 draws and 33,900). One picture of 1024 x 1024. The new hands, sleeves and levers cost 3,000 triangles and 29 KB to load, and no draw.

The shadow has two simple closed shapes of its own (`src/models/cd70shade.js`): 2,036 triangles for the bike and 956 for the rider, in 2 draws. Before, the full shapes were drawn a second time for it: 41,456 triangles in 6 draws. One point of the shadow map is 3 to 4 cm wide, so no more can be seen. The shapes hang on the same joints: wheels, bars, arms, legs and the parts of a fall.

## View from the saddle
Eye 1.42 m high and 0.50 m behind the middle of the bike, looking 12 degrees down, 64 degrees wide. It copies the ride video: the bar is wide, the tank fills about a seventh of the picture, the road is free. The eye is further back than a real head, so that the whole bar shows.

## Checks
- `node tools/models/shade_check.mjs [--pictures=folder]`: lays the simple shadow over the real one, for sun and moon, in curves, a wheelie and a fall. Run it after each change of the shape.
- `node src/models/dev/bike.mjs --views=photo::bare,front,cockpit`: studio pictures. Colours: `photo:black`, `photo:blue`.
- `node src/models/dev/ingame.mjs --live --at=north:900,north:900:side`: the bike in the game. `--bare` leaves the city out.
- `node tools/crash_fuzz.mjs`: 40 falls with the new contact points, no faults.
- `node src/audio/dev/render.mjs`: the sound of the game as 20 s files. `node src/audio/dev/start.mjs` (and `--blocked`): one real start with pause, hidden tab and a fall.
