# Masair: real traffic of the town and Islamabad roads

Step 1 of round 19: measure only. Each value has a mark: C counted, R reported, W worked out, E estimated.
The real day counts are in `.pindi-data/real/traffic-counts.md` (Source A, whole day assumed). Murree Road is in the table of TRAFFIC.

## How the game is counted
`tools/traffic/town-flow.mjs`: the rider stands beside the road at the place farthest from a crossing. After 60 s to settle, each vehicle counts once
when it crosses a fixed line, split by direction. Density and speed are the mean of all vehicles within 50 m on both sides, standing ones too.

## Hour values (W)
Usual day hour 5.5 % of the day count, rush hour 8 %, late evening 2.5 %. These shares are typical for cities (E), not counted in Pindi.

## Motorbikes from the car-size share (W)
A road where all vehicles were cars would have a share of 1.00. A motorbike counts as 0.33 to 0.5 of a car, and I leave trucks and buses out, so the true part is a little higher.

| Road | Share | Motorbikes |
|---|---:|---:|
| Saidpur Road, to IJP Road / back | 0.66 / 0.71 | 51 to 68 % / 43 to 58 % |
| Jinnah Avenue, to Secretariat / back | 0.91 / 0.88 | 13 to 18 % / 18 to 24 % |
| 7th Avenue, both ways | 0.91 / 0.92 | 12 to 18 % |
| Faisal Avenue, to Zero Point / back | 0.95 / 0.91 | 7 to 10 % / 13 to 18 % |

## Counted by eye in the films
Moving vehicles only, in stills some seconds apart. A vehicle that rides along with the camera counts once. Small samples.

| Film place | Time | Stills | Vehicles | Bikes | Rickshaws | Cars | Vans, pickups | Other |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Saidpur Road, `saidpur2_01` | day | 20 | about 30 | 47 % | 13 % | 33 % | 7 % | 0 |
| Saidpur Road near Banni, `banni_saidpur_01` | dusk | 20 | about 57 | 65 % | 12 % | 12 % | 5 % | 5 % |
| Banni Chowk, `asghar_01` | day | 20 | about 27 | 52 % | 22 % | 11 % | 7 % | 7 % |

- Saidpur Road by day, divided part (00:00 to 01:24): about 2 moving vehicles on the own half in one view of about 100 m. That is about 20 per km and direction. The day count gives 22 per km at 30 km/h.
- The films of Circular Road look sideways at the shops, and those of Commercial Market follow walkers. They give no mix. There is no street film of Jinnah, 7th or Faisal Avenue in our files.

## The four counted roads: game beside real
One direction. Game: 3 seeds of 5 minutes for each row. Real vehicles an hour: W. Real speed: E (town 30, 20 and 40 km/h as in the brief; the wide avenues 50, 35 and 60). Real per km = hour / speed, so W from an E.

| Road, to | Time | Hour: game | real | Per km: game | real | km/h: game | real | Bikes: game |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Saidpur Road, north | day | 748 | 650 | 53 | 22 | 14 | 30 | 48 % |
| Saidpur Road, north | rush | 796 | 950 | 102 | 48 | 8 | 20 | 48 % |
| Saidpur Road, north | night | 768 | 300 | 45 | 7 | 17 | 40 | 43 % |
| Saidpur Road, south | day | 764 | 620 | 68 | 21 | 11 | 30 | 54 % |
| Saidpur Road, south | rush | 932 | 900 | 95 | 45 | 10 | 20 | 51 % |
| Saidpur Road, south | night | 732 | 280 | 58 | 7 | 13 | 40 | 53 % |
| Jinnah Avenue, north-east | day | 600 | 1,820 | 17 | 36 | 36 | 50 | 43 % |
| Jinnah Avenue, north-east | rush | 884 | 2,650 | 25 | 76 | 36 | 35 | 45 % |
| Jinnah Avenue, north-east | night | 536 | 830 | 14 | 14 | 37 | 60 | 45 % |
| Jinnah Avenue, south-west | day | 660 | 2,050 | 17 | 41 | 37 | 50 | 39 % |
| Jinnah Avenue, south-west | rush | 792 | 2,990 | 22 | 85 | 36 | 35 | 46 % |
| Jinnah Avenue, south-west | night | 584 | 930 | 16 | 16 | 36 | 60 | 45 % |
| 7th Avenue, south-east | day | 1,160 | 1,070 | 31 | 21 | 37 | 50 | 47 % |
| 7th Avenue, south-east | rush | 1,428 | 1,550 | 40 | 44 | 36 | 35 | 47 % |
| 7th Avenue, south-east | night | 1,012 | 480 | 27 | 8 | 38 | 60 | 51 % |
| 7th Avenue, north-west | day | 1,084 | 990 | 27 | 20 | 39 | 50 | 49 % |
| 7th Avenue, north-west | rush | 1,368 | 1,430 | 36 | 41 | 38 | 35 | 51 % |
| 7th Avenue, north-west | night | 884 | 450 | 23 | 7 | 38 | 60 | 49 % |
| Faisal Avenue, south-east | day | 1,076 | 2,780 | 30 | 56 | 36 | 50 | 50 % |
| Faisal Avenue, south-east | rush | 1,368 | 4,050 | 40 | 116 | 34 | 35 | 49 % |
| Faisal Avenue, south-east | night | 972 | 1,270 | 26 | 21 | 37 | 60 | 48 % |
| Faisal Avenue, north-west | day | 900 | 4,000 | 24 | 80 | 38 | 50 | 60 % |
| Faisal Avenue, north-west | rush | 1,148 | 5,820 | 31 | 166 | 36 | 35 | 66 % |
| Faisal Avenue, north-west | night | 724 | 1,820 | 19 | 30 | 38 | 60 | 65 % |

## Streets without a count
The real value is E: from the nearest counted road and the width of the street. No survey stands behind it.

| Street, to | Hour in the game: day | rush | night | Real day (E) | rush (E) | night (E) | Per km, day | km/h, day | Taken from |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Islamabad Expressway, north-west | 1,256 | 1,648 | 1,108 | 4,000 | 5,820 | 1,820 | 33 | 38 | as Faisal Avenue, which it feeds |
| Islamabad Expressway, south-east | 1,060 | 1,296 | 928 | 2,780 | 4,050 | 1,270 | 24 | 43 | as Faisal Avenue |
| Asghar Mall Road, north-east | 512 | 684 | 568 | 500 | 720 | 220 | 48 | 11 | link between Murree Road and Saidpur Road |
| Asghar Mall Road, south-west | 0 | 0 | 0 | 500 | 720 | 220 | 0 | 0 | link between Murree Road and Saidpur Road |
| Circular Road, north-west | 144 | 232 | 192 | 380 | 560 | 180 | 15 | 10 | old town street, one lane each way |
| Circular Road, south-east | 256 | 272 | 204 | 380 | 560 | 180 | 16 | 16 | old town street, one lane each way |
| Commercial Market Road, north | 1,324 | 1,636 | 1,272 | 600 | 880 | 280 | 77 | 17 | as Saidpur Road, parallel to it |
| Commercial Market Road, south | 892 | 1,268 | 772 | 600 | 880 | 280 | 66 | 13 | as Saidpur Road, parallel to it |
| Sixth Road, east | 548 | 708 | 524 | 500 | 720 | 220 | 26 | 21 | link between Murree Road and Saidpur Road |
| Sixth Road, west | 548 | 752 | 544 | 500 | 720 | 220 | 42 | 13 | link between Murree Road and Saidpur Road |
| Fifth Road, north-west | 484 | 552 | 392 | 330 | 480 | 150 | 26 | 19 | smaller link |
| Fifth Road, south-east | 564 | 652 | 488 | 330 | 480 | 150 | 37 | 15 | smaller link |
| Fourth B Road, north-west | 568 | 708 | 480 | 330 | 480 | 150 | 28 | 20 | smaller link |
| Fourth B Road, south-east | 188 | 236 | 152 | 330 | 480 | 150 | 10 | 19 | smaller link |
| Iqbal Road, west | 40 | 52 | 76 | 330 | 480 | 150 | 3 | 15 | narrow, 4 m for each half |
| Iqbal Road, east | 332 | 432 | 328 | 330 | 480 | 150 | 19 | 17 | narrow, 4 m for each half |
| Liaqat Road, south-east | 700 | 968 | 808 | 600 | 880 | 280 | 60 | 11 | as Saidpur Road |
| Liaqat Road, west | 616 | 900 | 636 | 600 | 880 | 280 | 49 | 13 | as Saidpur Road |

## Mix in the game, by day (%)

| Road, to | Bikes | Rickshaws | Cars | Vans | Heavy | Other |
|---|---:|---:|---:|---:|---:|---:|
| Jinnah Avenue, south-west | 39 | 25 | 25 | 10 | 1 | 0 |
| Jinnah Avenue, north-east | 43 | 21 | 25 | 10 | 1 | 0 |
| 7th Avenue, south-east | 47 | 19 | 28 | 6 | 0 | 0 |
| 7th Avenue, north-west | 49 | 18 | 23 | 10 | 0 | 0 |
| Saidpur Road, north | 48 | 17 | 26 | 9 | 1 | 1 |
| Saidpur Road, south | 54 | 17 | 20 | 8 | 0 | 2 |
| Islamabad Expressway, north-west | 47 | 19 | 24 | 9 | 1 | 0 |
| Islamabad Expressway, south-east | 51 | 14 | 28 | 8 | 0 | 0 |
| Faisal Avenue, south-east | 50 | 15 | 25 | 7 | 3 | 0 |
| Faisal Avenue, north-west | 60 | 17 | 20 | 4 | 0 | 0 |
| Asghar Mall Road, north-east | 57 | 18 | 15 | 9 | 1 | 1 |
| Asghar Mall Road, south-west | 0 | 0 | 0 | 0 | 0 | 0 |
| Circular Road, north-west | 44 | 19 | 28 | 6 | 0 | 3 |
| Circular Road, south-east | 75 | 8 | 16 | 2 | 0 | 0 |
| Commercial Market Road, north | 56 | 30 | 11 | 3 | 0 | 0 |
| Commercial Market Road, south | 66 | 22 | 8 | 4 | 0 | 0 |
| Sixth Road, east | 50 | 14 | 28 | 8 | 0 | 0 |
| Sixth Road, west | 58 | 12 | 21 | 7 | 1 | 1 |
| Fifth Road, north-west | 59 | 15 | 20 | 7 | 0 | 0 |
| Fifth Road, south-east | 55 | 10 | 22 | 13 | 0 | 1 |
| Fourth B Road, north-west | 65 | 21 | 12 | 2 | 0 | 0 |
| Fourth B Road, south-east | 49 | 19 | 26 | 6 | 0 | 0 |
| Iqbal Road, west | 70 | 20 | 10 | 0 | 0 | 0 |
| Iqbal Road, east | 76 | 11 | 8 | 5 | 0 | 0 |
| Liaqat Road, south-east | 53 | 18 | 21 | 6 | 1 | 1 |
| Liaqat Road, west | 58 | 12 | 21 | 7 | 0 | 1 |

## What it says
1. Saidpur Road: the number by day is close to the real one, but the traffic is about half as fast. So the road holds 2.4 to 3.3 times too many vehicles per km.
2. 7th Avenue: the number by day is right.
3. Jinnah Avenue has a third of the real number, Faisal Avenue 22 to 39 %.
4. Night is far too busy in town and on 7th Avenue: the game takes 85 % of the day, the real share is about 45 %.
5. Rush is too weak: 1.0 to 1.5 times the day. The real factor is about 1.45.
6. The Islamabad avenues have 39 to 66 % motorbikes. The car-size share points to 7 to 24 %. Saidpur Road fits (48 to 54 %).
7. Asghar Mall Road: nobody drives south-west, because the street ends there at the edge of the town.

Raw counts: `.pindi-data/real/town-flow-counted.jsonl` and `town-flow-streets.jsonl`.
