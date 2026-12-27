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

