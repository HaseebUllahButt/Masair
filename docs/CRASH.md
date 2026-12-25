# Touches and falls

Files: src/ride/crash.js (what happens and when, the camera), src/ride/rider_body.js (the moving bodies),
src/ride/solids.js (what can be hit), src/ride/crash_fx.js (sparks, dust, marks), src/audio/crash.js (sounds).

## What the Cafe Racer game does
Seen in two public play videos. The view stays in the rider's eyes, your own bike flies off in front of you,
sky and road tumble past, then a slow fade to a hospital screen and a menu.
Good: it starts at once, the bike really comes loose, there is no blood and it is a little funny.
Weak: the eye ends up looking at empty sky, goes into walls, and you lose the ride.
Ours keeps the first moment in the eyes, then shows the whole fall from outside and gives the ride back.

## What the rider sees
- Light touch: bars kick, the bike shakes, chirp and a few sparks. It calms down by itself in about a second.
  Fighting it with hard, quick steering makes it grow until the front wheel goes.
- Scrape along a wall or car: sparks and a scraping sound, the bike is pushed away.
- Fall: over the bars (front hit), thrown sideways (side hit) or sliding on the side (kerb, flat wall hit, lost wobble).
  The limits are speeds towards the thing: 3.4 m/s in front, 2.7 at a car's side, 3.2 at a wall, 3.6 at a kerb.
  Steering alone never gets the bike into a kerb or a wall: it rides on beside it. A knock from a car, or a bar thrown from side to side after a knock, still does.
- Slow motion for about 1.5 s, then normal speed. After 3 s (at most 5) or any key: fade, the bike comes up
  from its side near the kerb, the lane is free, the ride goes on.
- The struck car is pushed, rocks, brakes and blinks. Cars behind stop.
- Pause screen: "Falls: full" or "Falls: gentle bumps". The choice is remembered.

## How hits match what is drawn
- Road, kerbs, walls, bridge sides, Metro and shops: the real triangles within 13 m of a carriageway,
  copied in small steps while riding.
- Vehicles, fences, lamps and pots: a grid of distances made from the model, right to about 4 cm.
  The gap under a vehicle counts as solid, so nobody is pushed under a bumper.
- Trees and people are round posts.
- One helper that is not drawn: beside a drop of a metre, or a gap in the ground, bodies stop at the last solid ground (`rail()` in solids.js). It is found on the drawn shapes, and it also looks 2 m ahead and behind.

## Checks
- `node tools/crash_fuzz.mjs --n=50 --seed=1`: random falls on the real road, no browser needed. `--road=lake` stays on the lake road, `--at=1839` near one place (metres along the loop).
- `flock /tmp/pindi-gpu.lock node tools/crash.mjs --fast`: planned hits. `--only=against,kerb` picks some, `--times=12` repeats each, because falls have chance in them. `--strip` saves 8 pictures of each.
- `flock /tmp/pindi-gpu.lock node tools/crash.mjs --live`: frame times of falls in the running game.

## Guessed
Weights and strength of the rider's joints, friction, the first push of each fall and all sounds are set by eye and ear.

## Turning by hand
Below 20 km/h into a kerb, wall, fence or person is a bump and a stop, not a fall. The bike is then a row of balls (`FEET` in ride.js) that are pushed out of everything drawn. After a fall the rider stands at the left kerb of the nearest carriageway and looks the way the traffic goes.
