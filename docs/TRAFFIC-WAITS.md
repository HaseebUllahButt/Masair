# Waits on the town tours

The first run used traffic from `3d310d7`. The first two seeds ran on the laptop while the PC was unavailable. The other four ran on the PC. Each run covers eight tours in daylight on medium. Each level has 42 sections and six seeds, or 252 rides. Some sections share the same streets. Each ride counts separately.

Run `node tools/rides.mjs all --level=normal --seeds=6 --waits --jobs=2 --out=DIR`. Use a different folder for rush. Read each folder with `node tools/ride_waits.mjs DIR`. Add `--level=rush` for rush.

A stop starts below 0.4 m/s. The list includes every continuous stop over ten seconds. The usual tour allows a short moving queue or a wait for a gap at a main road. Both still count here. A crawl means more than a minute below 10 km/h with space in front of the first vehicle.

## Before, normal

26 waits, 2 falls, 2 crawls and 57 contacts. Mean street vehicles at the last step 43.6.

| Place in metres | Tour / section / seed | Event |
|---|---|---|
| Asghar Mall Road 243 | asghar/2/5 | Long stop 42.62 s |
| Asghar Mall Road 711 | asgharback/3/2 | Long stop 46.25 s |
| Asghar Mall Road 714 | asgharback/3/6 | Long stop 29.33 s |
| Circular Road 534 | saidpur/1/6 | Allowed in queue 13.27 s |
| Commercial Market Road 114 | market/1/6 | Long stop 10.05 s |
| Commercial Market Road 119 | market/1/1 | Long stop 11.87 s |
| Commercial Market Road 126 | loop/12/3 | Allowed at main road 11.23 s |
| Commercial Market Road 126 | market/4/3 | Allowed at main road 11.23 s |
| Commercial Market Road 596 | loop/12/5 | Long stop 17.55 s |
| Commercial Market Road 596 | market/4/5 | Long stop 17.55 s |
| Commercial Market Road 603 | loop/12/6 | Long stop 28.50 s |
| Commercial Market Road 603 | market/4/6 | Long stop 28.50 s |
| Commercial Market Road 619 | loop/11/6 | Allowed in queue 14.07 s |
| Commercial Market Road 619 | market/3/6 | Allowed in queue 14.07 s |
| Fourth B Road 820 | loop/8/5 | Long stop 12.02 s |
| Saidpur Road 1014 | loop/6/2 | Allowed in queue 14.58 s |
| Saidpur Road 1276 | saidpur/6/2 | Crawl from second 14 behind donkey 348 |
| Saidpur Road 1437 | saidpur/6/5 | Allowed in queue 14.72 s |
| Saidpur Road 217 at -135, -4565 | loop/4/2 | Fall, car cd70 |
| Saidpur Road 217 at -135, -4565 | saidpurback/2/2 | Fall, car cd70 |
| Saidpur Road 382 | saidpurback/3/2 | Crawl from second 11 behind cultus 273 |
| Saidpur Road 977 | loop/6/5 | Long stop 13.75 s |
| Sixth Road 367 | loop/3/2 | Long stop 32.85 s |
| Sixth Road 793 | sixth/5/2 | Allowed at main road 16.05 s |
| Sixth Road 794 | sixth/5/1 | Allowed at main road 19.45 s |
| Sixth Road 799 | sixth/5/1 | Allowed at main road 17.90 s |
| Sixth Road 801 | sixth/5/2 | Allowed at main road 18.77 s |
| Sixth Road 804 | sixth/5/2 | Allowed at main road 19.35 s |
| Sixth Road 807 | sixth/5/4 | Allowed at main road 18.00 s |
| Sixth Road 809 | sixth/5/5 | Allowed at main road 14.97 s |

## Before, rush

51 waits, 3 falls, 1 crawl and 88 contacts. Mean street vehicles at the last step 57.0.

| Place in metres | Tour / section / seed | Event |
|---|---|---|
| Asghar Mall Road 10 | asgharback/2/1 | Long stop 23.07 s |
| Asghar Mall Road 27 | asgharback/2/1 | Long stop 42.62 s |
| Asghar Mall Road 28 | asgharback/2/1 | Long stop 17.98 s |
| Asghar Mall Road 347 at 30, -3073 | asgharback/2/2 | Fall, car cd70 |
| Asghar Mall Road 349 at 31, -3072 | asgharback/3/6 | Fall, car family |
| Asghar Mall Road 38 | asgharback/2/1 | Long stop 350.23 s (time limit) |
| Asghar Mall Road 38 | asgharback/2/1 | Long stop 84.30 s |
| Asghar Mall Road 696 | asgharback/3/3 | Long stop 53.05 s |
| Asghar Mall Road 700 | asgharback/3/3 | Long stop 89.53 s |
| Circular Road 237 at -34, -2178 | circular/1/1 | Fall, car cd70 |
| Commercial Market Road 107 | loop/12/6 | Allowed at main road 10.58 s |
| Commercial Market Road 107 | market/4/6 | Allowed at main road 10.58 s |
| Commercial Market Road 110 | market/1/6 | Long stop 12.12 s |
| Commercial Market Road 113 | market/1/3 | Long stop 15.02 s |
| Commercial Market Road 119 | market/1/6 | Long stop 11.87 s |
| Commercial Market Road 124 | market/1/4 | Long stop 10.68 s |
| Commercial Market Road 125 | market/1/3 | Long stop 10.88 s |
| Commercial Market Road 598 | loop/12/3 | Long stop 14.95 s |
| Commercial Market Road 598 | market/4/3 | Long stop 14.95 s |
| Commercial Market Road 609 | loop/12/5 | Long stop 15.08 s |
| Commercial Market Road 609 | market/4/5 | Long stop 15.08 s |
| Commercial Market Road 610 | loop/12/6 | Long stop 12.83 s |
| Commercial Market Road 610 | market/4/6 | Long stop 12.83 s |
| Commercial Market Road 611 | loop/12/3 | Long stop 10.67 s |
| Commercial Market Road 611 | market/4/3 | Long stop 10.67 s |
| Commercial Market Road 613 | loop/10/3 | Long stop 15.47 s |
| Commercial Market Road 613 | market/2/3 | Long stop 15.47 s |
| Fourth B Road 387 | loop/7/5 | Long stop 16.05 s |
| Saidpur Road 1001 | loop/6/1 | Allowed in queue 10.67 s |
| Saidpur Road 1004 | loop/6/6 | Allowed in queue 11.62 s |
| Saidpur Road 1009 | loop/6/4 | Long stop 16.35 s |
| Saidpur Road 1011 | loop/7/1 | Long stop 15.93 s |
| Saidpur Road 1011 | saidpurback/4/1 | Allowed in queue 12.02 s |
| Saidpur Road 1011 | saidpurback/4/5 | Long stop 13.90 s |
| Saidpur Road 1013 | loop/7/4 | Allowed in queue 14.90 s |
| Saidpur Road 1014 | loop/6/6 | Long stop 16.85 s |
| Saidpur Road 1016 | loop/7/1 | Allowed in queue 12.92 s |
| Saidpur Road 1016 | loop/7/3 | Long stop 18.20 s |
| Saidpur Road 1018 | loop/6/3 | Long stop 15.75 s |
| Saidpur Road 1419 | saidpur/6/5 | Long stop 20.67 s |
| Saidpur Road 1420 | saidpur/6/2 | Allowed in queue 11.20 s |
| Saidpur Road 1641 | saidpurback/5/3 | Allowed in queue 10.28 s |
| Saidpur Road 1656 | saidpurback/5/5 | Allowed in queue 12.88 s |
| Saidpur Road 1666 | saidpurback/6/5 | Long stop 21.30 s |
| Saidpur Road 382 | saidpurback/3/2 | Crawl from second 11 behind cultus 452 |
| Saidpur Road 637 | saidpur/4/4 | Allowed in queue 10.97 s |
| Saidpur Road 997 | loop/6/4 | Allowed in queue 11.45 s |
| Sixth Road 358 | loop/3/2 | Long stop 21.00 s |
| Sixth Road 366 | saidpurback/1/6 | Allowed in queue 14.65 s |
| Sixth Road 793 | sixth/5/6 | Allowed at main road 18.83 s |
| Sixth Road 797 | sixth/5/6 | Allowed at main road 17.32 s |
| Sixth Road 799 | sixth/5/1 | Long stop 35.20 s |
| Sixth Road 801 | sixth/5/4 | Allowed at main road 17.97 s |
| Sixth Road 802 | sixth/5/1 | Long stop 29.50 s |
| Sixth Road 802 | sixth/5/6 | Allowed at main road 18.30 s |


## Checks after the town changes

These are 32 selected daylight sections on `c647b06` and one separate ride through the end of Liaqat Road.
They include all 12 runs of `asgharback` section 3, seeds 1 to 6, normal and rush.
The first table above remains the full survey. The road numbers changed when Raja Bazaar opened.
The small ring at Sixth Road is now street 217.

All 33 rides finished. There were no falls, crawls or waits over 30 seconds.
The two contacts were the same clip of a rickshaw at Saidpur Road 204 in two tours.
Both also occurred on the earlier road rules. These changes keep the vehicle counts set by the game.

| Place | Check | Before | After |
|---|---|---|---|
| Asghar Mall Road 38 | asgharback 2, seed 1, rush | 350.23 s on the first run | The ring and cart changes in ride-next cleared it before the gap change. No long wait in 107.7 s. |
| Asghar Mall Road 696 | asgharback 3, seed 3, rush | 52.53 s on ride-next | 13.52 s near 690 m |
| Asghar Mall Road 349 | asgharback 3, seed 6, rush | Fell after 7.2 s on ride-next | Finished in 102.4 s |
| Sixth Road 359 | sixth 3, seed 2 | 11.93 s behind a cart | No long wait in 87 s |
| Bohar Bazaar | 57:8-510, seeds 1 and 2 | 12 and 1 contacts in the first report | No contacts in 79.0 and 79.5 s |
| Liaqat Road 114 | 69:20-1100, section 1, seed 1 | 386 s behind vehicles | Finished in 68.3 s |
| Liaqat Road 554 | 70:20-1100, section 2, seed 1 | 12.02 s | No long wait in 83 s |
| Liaqat Road to Gordon College Road | 69:980-1115 219:35-39 73:0-120, seed 1 | 1,626 points with a jump back to the start | 175 points, finished in 36.1 s without contact |

Four rush waits still exceeded 20 s at Asghar Mall Road crossing 77.
Seeds 1, 2, 5 and 6 waited 23.53, 21.48, 20.43 and 23.80 s.
Seed 4 waited 12.95 s at 414 m. On Sixth Road the longest wait was 19.35 s at the exit.
The 10.93 s wait at Saidpur Road 1436 was in a moving queue.

The walker change ran through six scene sets (29 scenes) and the standing pair at crossing 59.
The control and the change both recorded five contacts with the stationary rider in Sarafa Bazar.
Both also reported the same 27 overlaps on Circular Road, one abrupt turn and a wait behind the stationary rider.
Use `node tools/gap_test.mjs`, `node tools/tour_pass.mjs` and `node tools/tour_ends.mjs` for the short checks.

## Asghar Mall Road in rush traffic

Run `node tools/rides.mjs asgharback --level=rush --q=medium --part=3 --seeds=6 --waits --strict`.
The six runs cover street 20 from 284 m, street 22 and the turn onto Murree Road.

| Seed | Longest stop on 5b2f5ce (s) | Longest stop after the change (s) |
|---|---:|---:|
| 1 | 23.5 | 2.8 |
| 2 | 21.5 | 0.1 |
| 3 | 13.5 | 2.3 |
| 4 | 12.9 | 6.7 |
| 5 | 20.4 | 5.0 |
| 6 | 23.8 | 3.3 |

At crossing 77, drivers waited for an empty kerb lane before they started the long approach.
They now allow time for a passing vehicle to clear the turn. A driver farther back must have room to brake.
At 414 m, an oncoming bike can steer left while it rolls back to let another vehicle pass.
All six rides finished without a touch, fall, jam or crawl. The traffic settings and vehicle limits stayed the same.
The number of street vehicles at the finish varied from 11 to 14, compared with 13 to 14 before.

## Bikes on narrow two-way streets

Run `node tools/rides.mjs 57:8-510 --whole --first=3 --seeds=1 --q=medium --waits --strict`.
Repeat with `--night`. The table uses the same seed on both builds.

| Bohar Bazaar | 4307bd5e | 5a97aa98 |
|---|---|---|
| Day | Blocked at 437 m, 11 contacts | Finished in 81.3 s, longest stop 2.6 s, no contacts |
| Night | Stopped 10.2 s at 406 m, one contact | Finished in 68.7 s, longest stop 0.1 s, no contacts |

Bikes keep near the left kerb in the 3.5 m lane. The test rider also keeps left on bends.
Use `node tools/gap_test.mjs` to check the space between bikes and the usual line on 3.6 m streets.
The six Asghar Mall Road runs above gave the same longest stops on 4307bd5e and 5a97aa98 as the before and after columns.

## Other reported waits to check

These are reports from 4307bd5e. Test each direction separately with seeds 1 to 5.

| Street | Route | Place | Report |
|---|---|---|---|
| Kohati Bazaar | `40:240-20` | 193 to 199 m | 12 to 19 s in three rides |
| Imam Barra Road | `39:280-80` | 145 to 146 m | 10 and 23 s in two rides |

## Sarafa Bazar and roundabouts, 28 December

At Sarafa Bazar crossing 111, a bike that moved towards the kerb used that angle to cross a side road.
It went up to 1.13 m off the asphalt. Bikes now follow the street heading through the crossing.
For a sharp turn into a narrow street they pass through the junction first.

Both two-minute scenes passed on `7c1d9d20`, merged in `c924458d`.
The ride had 32 vehicles and 53 walkers on average. The stationary test had 35.4 vehicles and 70 walkers.
When this test moves the rider to another site, it first checks for a walker under the bike.
If necessary, it moves along the same kerb in steps of 0.5 m. Contact checks still run after the move.

```sh
node tools/town_traffic.mjs --at=sarafa --how=ride --level=normal --seed=2 --min=2 --all
node tools/town_traffic.mjs --at=sarafa --how=stand --level=rush --seed=3 --min=2 --all --why=1
```

The roundabout check on `d1ff7ca9` watched traffic from beside an approach for two minutes per seed.
Run `node tools/town_traffic.mjs --rings`. The check samples the drivers every quarter second.
It reports a lock if a driver in the roundabout waits in a closed chain for more than ten seconds.
It also fails if no vehicle gets through.

| Roundabout | Street ID | Vehicles through, seed 1 | Vehicles through, seed 2 | Longest closed wait |
|---|---|---|---|---|
| Commercial Market | 10 | 55 | 55 | 0 s |
| Sixth Road | 217 | 28 | 30 | 0 s |
| Fowara Chowk | 219 | 28 | 24 | 0 s |

## Open streets, 28 December

The day check on `d1ff7ca9` used normal traffic and medium detail. Each ride followed the street in map order.
Seed 1 ran first. A stop over eight seconds triggered seed 2. The table includes all stops over ten seconds.
RIDE checked street 1 separately after the Saidpur Road repair in `b973a586`. RIDE reported no lock in 12 rides across both directions.

Run `node tools/town_sweep.mjs --set=1/5 --jobs=2 --skip=1` for groups 1 to 5.
Use `--list` to see the routes. Reproduce a stop with `node tools/rides.mjs 98:8-353 --whole --waits --stand=10 --first=1`, using the route and seed for that stop.

The location is where the stop began. MAIN means near a main road entrance. BIG means near two wide roads.
A queue or a wait to join traffic can end without a lock. The driver report records the crossing and the reason at 7.5 seconds.

The 234 rides on 219 streets had 15 stops over ten seconds, 20 contacts and no falls.
The two queue stops at crossing 17 were under the 20-second allowance for a moving queue.
The rider passed all three roundabouts without a contact or a stop over eight seconds.

Two rides ended early. On Railway Road (`87:8-1149`, seed 1) the ride reached the 620-second limit without a continuous stop over eight seconds.
On Kashmir Road (`98:8-353`, seed 1) the bike stood still for 60 seconds. The table includes that stop.
Neither result covers the rest of that route.

| Street ID | Seed | Place and metre | Seconds | Type | Near | x,z | Driver report |
|---|---|---|---|---|---|---|---|
| 3 | 1 | Saidpur Road 1669 | 11.22 | queue | BIG | -294,-3121 | 17 crosses 3202 |
| 6 | 1 | Sixth Road 797 | 25.68 | stop | MAIN | 1064,-4640 | 49 no room behind 263 |
| 6 | 1 | Sixth Road 807 | 11.30 | mouth | MAIN | 1073,-4637 | 49 no room behind 270 |
| 6 | 2 | Sixth Road 802 | 26.55 | stop | MAIN | 1068,-4640 | 49 crosses 292 |
| 6 | 2 | Sixth Road 805 | 17.15 | mouth | MAIN | 1072,-4639 | 49 no gap |
| 16 | 1 | Fifth Road 339 | 17.28 | stop | BIG | -195,-4569 | 35 crosses 309 |
| 16 | 1 | Fifth Road 355 | 27.90 | stop | BIG | -179,-4568 | 35 crosses 475 |
| 16 | 1 | Fifth Road 369 | 16.00 | stop | BIG | -165,-4567 | 35 crosses 442 |
| 16 | 2 | Fifth Road 369 | 18.88 | stop | BIG | -165,-4565 | 35 crosses 552 |
| 19 | 1 | Asghar Mall Road 1002 | 13.13 | queue | BIG | -319,-3101 | 17 crosses 131332 |
| 19 | 2 | Asghar Mall Road 627 | 13.83 | stop | small | -678,-2996 | None |
| 81 | 1 | City Saddar Road 313 | 19.07 | stop | BIG | -777,-255 | 233 no room behind 272 |
| 98 | 1 | Kashmir Road (Dalhousie Road) 190 | 60.00 | stop | small | -1250,492 | 267 crosses 82 |
| 99 | 1 | Kashmir Road (Dalhousie Road) 140 | 15.77 | stop | small | -1294,524 | 271 crosses 139 |
| 108 | 1 | Police Station Road 136 | 10.52 | stop | small | -1638,227 | None |

## Stops on other routes before the crowd change

These reports use other start points or seeds. They are separate from the street total above.

| Report | Route | Seed | Place and time |
|---|---|---|---|
| CITY on `9955c830` | `8:20-816` part 2 | 1 | Fourth B Road 423 m, 11 s |
| CITY on `9955c830` | `16:20-1557` part 1 | 1 | Fifth Road 348 m, 45 s and 355 m, 27 s |
| CITY on `9955c830` | `16:20-1557` part 1 | 3 | Fifth Road 354 m, 17 s |
| CITY on `9955c830` | `98:20-331` | 3 | Kashmir Road 200 m, 12 s |
| CITY on `9955c830` | `31:20-500` | 6 | Sarafa Bazar 292 m, 19 s |
| LANDMARKS on `aeb53f50` | `98:120-340` | 5 | Kashmir Road 197 m, 16 s by day and 200 m, 60 s at night |

## Walkers and bikes outside the shops

On 23 streets we kept the target of 52 vehicles per kilometre and increased the share of bikes.
We estimated 80 walkers per kilometre outside the markets and 110 in the markets.
The first check outside the post office on `be65ac61` used `98:120-340` with seed 5.
Both rides finished without contact. The rider waited 11.20 s by day and had no long stop at night.

On `4af47725`, all 16 day rides finished. One rider clipped a vehicle on Railway Road.
There were no falls or crawls. The table includes queues and waits to join a main road.

```sh
node tools/rides.mjs 16:8-1580,9:8-829,26:8-1205,87:8-1149,6:8-812,101:8-442,98:8-353,108:8-273 --whole --waits --stand=10 --seeds=2 --jobs=2 --q=medium
```

| Street | Seed | Metre | Seconds | Reason |
|---|---|---|---|---|
| Fifth Road | 1 | 368 | 13.65 | Queue at crossing 35 |
| Fifth Road | 2 | 362 | 17.13 | Traffic at crossing 35 |
| Fifth Road | 2 | 368 | 11.48 | Queue at crossing 35 |
| Jamia Masjid al-Hanan Road | 1 | 762 | 11.85 | Small crossing |
| Police Station Road | 2 | 135 | 11.22 | Small crossing |
| Sixth Road | 1 | 805 | 14.70 | No gap at crossing 49 |
| Railway Road | 2 | 242 | 14.23 | Queue |

The six roundabout checks on `4af47725` had 184 vehicles through and no closed waits.
Fowara Chowk seed 2 failed the contact checks. The same check on `dcf97f3c` before the crowd change gave the same result.
A Shehzore touched an old Corolla in 11 samples near (-89, -793). Two walkers overlapped in two samples.

```sh
node tools/town_traffic.mjs --ring=219 --how=stand --hold=1 --off=-2 --seed=2 --level=normal --min=2 --all
```

### Which of the seven stops blocked the road?

I used `--see=0,360,1,42` on the six rides above that had long stops. Each trace shows nearby traffic once a second.
I checked the first five waits below on `e9d404c9`. I also used the original `4af47725` for the last two.
A new street plan had changed the last two rides.

| Road, metre and seed | Time | Result from the trace |
|---|---|---|
| Fifth 368, seed 1 | 13.65 s | Moving queue. Cars 273 and 295 let 430 in, then waited for 458 before entering crossing 35. |
| Fifth 362, seed 2 | 17.13 s | Moving queue. Bikes 260 and 340 waited for 398. Bike 260 then moved across in front of 340. |
| Fifth 368, seed 2 | 11.48 s | Moving queue. Bike 284 drove out before the rickshaw and car behind it. |
| Police Station 135, seed 2 | 11.22 s | Moving queue. Rickshaw 69 waited for 62 and 98 in turn at crossing 281. |
| Sixth 805, seed 1 | 14.70 s | Moving queue. Bike 411 waited for a gap, then turned onto the main road. |
| Jamia Masjid al-Hanan 762, seed 1 | 11.85 s | Blocked. Loaded bike 275 waited at the kerb with the rider stopped about 2 m behind it. |
| Railway 242, seed 2 | 14.23 s | Blocked. Car 88 stood behind loaded bike 121. The bike waited for the car to pass. |

The five moving queues need no change to the crossing rules.
The loads waited up to 18 seconds even when the first follower could not pass.
Now a load checks after four seconds at the kerb. It moves on if the first follower has stopped behind it and nobody is passing.
The normal steering check still stops it from pulling across another vehicle.

Both blocked rides finished without a long stop or a fall on `8cbc6f88` with the original map and on `91fdb4a9` with the newer map.
Railway Road still had one contact. Jamia Masjid al-Hanan Road had none.

### Fowara Chowk contact checks

The original seed 2 faults on `dcf97f3c` also occurred with the extra trace on `fe9f8523`.
The Shehzore steered out while the Corolla passed its rear corner. The truck now checks the corner along the other car's heading.
The two walkers used opposite carriageways of Liaqat Road, streets 69 and 70. Their footpaths share a divider.
They now check the distance on the ground across both paths. The old map passed with the two repairs on `676e61c3`.
The average counts stayed at 47 vehicles and 111 walkers.

In day seed 5 an Alto edged up beside a Civic just before the Civic turned into the ring.
The following driver now leaves space for the rear corner before the turn.
All 12 two-minute checks on `bfd307ed` passed without a contact or a closed wait. The table counts vehicles through the ring.

| Light | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Day | 30 | 25 | 29 | 20 | 31 | 30 |
| Night | 31 | 23 | 26 | 20 | 27 | 29 |

Run the following with seeds 1 to 6. Add `--night=1` for night traffic.

```sh
node tools/town_traffic.mjs --ring=219 --how=stand --hold=1 --off=-2 --seed=5 --level=normal --min=2 --all --why=1
```
