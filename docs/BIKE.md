# The rider's bike: Honda CD 70

Files: `src/models/hero.js` passes on `src/models/cd70hero.js` (bike and rider), `src/models/cd70art.js` (stickers, meter, plate; all drawn by us), `src/audio/engine.js` and the horn in `src/audio/mix.js` (sound), `src/models/dev/bike.*` (studio for pictures).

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
Numbers only, no recordings in the game. Share of the sound in each band, in percent:

| Hz | 30-100 | 100-200 | 200-400 | 400-800 | 800-1600 | 1600-3200 | 3200-8000 |
|---|---|---|---|---|---|---|---|
| Real, 74 km/h | 6 | 24 | 35 | 9 | 15 | 9 | 1 |
| Game, 8000 a minute | 9 | 27 | 46 | 6 | 9 | 2 | 1 |
| Old game bike | 91 | 5 | 1 | 2 | 0 | 0 | 0 |
| Real, idle (two bikes) | 30 to 45 | 29 to 60 | 8 to 12 | 4 to 18 | 5 to 8 | 2 to 7 | 1 to 2 |
| Game, idle | 22 | 67 | 8 | 1 | 1 | 0 | 0 |

The real numbers hold the wind and the microphone of the video too. The horn's pitch (418 Hz) is a guess.

## Cost
Bike and rider: 9 draws and 38,000 triangles, and one more small draw for the N lamp at a stop (the old bike: 10 draws and 33,900). One picture of 1024 x 1024.

## View from the saddle
Eye 1.42 m high and 0.50 m behind the middle of the bike, looking 12 degrees down, 64 degrees wide. It copies the ride video: the bar is wide, the tank fills about a seventh of the picture, the road is free. The eye is further back than a real head, so that the whole bar shows.

## Checks
- `node src/models/dev/bike.mjs --views=photo::bare,front,cockpit`: studio pictures. Colours: `photo:black`, `photo:blue`.
- `node src/models/dev/ingame.mjs --live --at=north:900,north:900:side`: the bike in the game. `--bare` leaves the city out.
- `node tools/crash_fuzz.mjs`: 40 falls with the new contact points, no faults.
