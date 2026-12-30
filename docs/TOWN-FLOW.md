# Masair: real traffic of the town and Islamabad roads

Step 1 of round 19: measure only. Each value has a mark: C counted, R reported, W worked out, E estimated.
The real day counts are in `.pindi-data/real/traffic-counts.md` (Source A, whole day assumed). Murree Road is in the table of TRAFFIC.

## How the game is counted
`tools/traffic/town-flow.mjs`: the rider stands beside the road at the place farthest from a crossing. After 60 s to settle, each vehicle counts once
when it crosses a fixed line, split by direction. Density and speed are the mean of all vehicles within 50 m on both sides, standing ones too.

## Hour values (W)
Usual day hour 6 % of the day count, rush hour 7 %, late evening (22:00 to 24:00) 2.5 %. They come from counts of a whole day in Lahore in a JICA study
(`traffic-counts-2.md`, 2.3). They are a stand-in (E), because nobody published the hours of Pindi. The first version of this page used 5.5, 8 and 2.5 %.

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

- Photos of Sixth Road (KartaView, 30 June and 1 July 2024, 10 photos, no film): about 57 vehicles, 44 % motorbikes, 14 % rickshaws, 32 % cars, 11 % vans and pickups. The photo on the flyover is left out, because that is Murree Road.
- Photos of Saidpur Road (8 photos, Sunday noon, 30 June 2024, counted by SCOUT 2): 42 vehicles, 38 % motorbikes, 10 % rickshaws, 50 % cars, 2 % pickups.
- **Target for Saidpur Road: about 50 % motorbikes (E).** The sources do not agree: the photos show 38 %, our film by day 47 %, the car-size share 43 to 68 %.
- City mix near the Leh (survey for the Lai Expressway, January 2022): 47 % motorbikes, 31 % cars, 13 % rickshaws. Sixth Road and Saidpur Road are close to it.
- Saidpur Road by day, divided part (00:00 to 01:24): about 2 moving vehicles on the own half in one view of about 100 m. That is about 20 per km and direction. The day count gives 24 per km at 30 km/h.
- The films of Circular Road look sideways at the shops, and those of Commercial Market follow walkers. They give no mix. There is no street film of Jinnah, 7th or Faisal Avenue in our files.

## The four counted roads: game beside real
One direction. Game: 3 seeds of 5 minutes for each row. Real vehicles an hour: W. Real speed: E (town 30, 20 and 40 km/h as in the brief; the wide avenues 50, 35 and 60). Real per km = hour / speed, so W from an E.

| Road, to | Time | Hour: game | real | Per km: game | real | km/h: game | real | Bikes: game |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Saidpur Road, north | day | 760 | 710 | 30 | 24 | 25 | 30 | 43 % |
| Saidpur Road, north | rush | 920 | 830 | 62 | 42 | 14 | 20 | 44 % |
| Saidpur Road, north | night | 364 | 300 | 12 | 7 | 31 | 40 | 45 % |
| Saidpur Road, south | day | 696 | 670 | 27 | 22 | 25 | 30 | 49 % |
| Saidpur Road, south | rush | 772 | 790 | 52 | 39 | 15 | 20 | 50 % |
| Saidpur Road, south | night | 292 | 280 | 10 | 7 | 29 | 40 | 44 % |
| Jinnah Avenue, north-east | day | 600 | 1,980 | 17 | 40 | 36 | 50 | 43 % |
| Jinnah Avenue, north-east | rush | 884 | 2,320 | 25 | 66 | 36 | 35 | 45 % |
| Jinnah Avenue, north-east | night | 536 | 830 | 14 | 14 | 37 | 60 | 45 % |
| Jinnah Avenue, south-west | day | 660 | 2,240 | 17 | 45 | 37 | 50 | 39 % |
| Jinnah Avenue, south-west | rush | 792 | 2,610 | 22 | 75 | 36 | 35 | 46 % |
| Jinnah Avenue, south-west | night | 584 | 930 | 16 | 16 | 36 | 60 | 45 % |
| 7th Avenue, south-east | day | 1,160 | 1,160 | 31 | 23 | 37 | 50 | 47 % |
| 7th Avenue, south-east | rush | 1,428 | 1,360 | 40 | 39 | 36 | 35 | 47 % |
| 7th Avenue, south-east | night | 480 | 480 | 12 | 8 | 39 | 60 | 41 % |
| 7th Avenue, north-west | day | 1,084 | 1,070 | 27 | 21 | 39 | 50 | 49 % |
| 7th Avenue, north-west | rush | 1,368 | 1,250 | 36 | 36 | 38 | 35 | 51 % |
| 7th Avenue, north-west | night | 452 | 450 | 11 | 7 | 41 | 60 | 50 % |
| Faisal Avenue, south-east | day | 1,076 | 3,040 | 30 | 61 | 36 | 50 | 50 % |
| Faisal Avenue, south-east | rush | 1,368 | 3,540 | 40 | 101 | 34 | 35 | 49 % |
| Faisal Avenue, south-east | night | 972 | 1,270 | 26 | 21 | 37 | 60 | 48 % |
| Faisal Avenue, north-west | day | 900 | 4,370 | 24 | 87 | 38 | 50 | 60 % |
| Faisal Avenue, north-west | rush | 1,148 | 5,090 | 31 | 146 | 36 | 35 | 66 % |
| Faisal Avenue, north-west | night | 724 | 1,820 | 19 | 30 | 38 | 60 | 65 % |

## Streets without a count
The real value is E: from the nearest counted road and the width of the street. No survey stands behind it.

| Street, to | Hour in the game: day | rush | night | Real day (E) | rush (E) | night (E) | Per km, day | km/h, day | Taken from |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Islamabad Expressway, north-west | 1,256 | 1,648 | 1,108 | 4,370 | 5,090 | 1,820 | 33 | 38 | as Faisal Avenue, which it feeds |
| Islamabad Expressway, south-east | 1,060 | 1,296 | 928 | 3,040 | 3,540 | 1,270 | 24 | 43 | as Faisal Avenue |
| Asghar Mall Road, north-east | 512 | 684 | 312 | 540 | 630 | 220 | 48 | 11 | link between Murree Road and Saidpur Road |
| Asghar Mall Road, south-west | 0 | 0 | 0 | 540 | 630 | 220 | 0 | 0 | link between Murree Road and Saidpur Road |
| Circular Road, north-west | 144 | 232 | 132 | 420 | 490 | 180 | 15 | 10 | old town street, one lane each way |
| Circular Road, south-east | 256 | 272 | 204 | 420 | 490 | 180 | 16 | 16 | old town street, one lane each way |
| Commercial Market Road, north | 1,324 | 1,636 | 1,272 | 660 | 770 | 280 | 77 | 17 | as Saidpur Road, parallel to it |
| Commercial Market Road, south | 892 | 1,268 | 772 | 660 | 770 | 280 | 66 | 13 | as Saidpur Road, parallel to it |
| Sixth Road, east | 548 | 708 | 272 | 540 | 630 | 220 | 26 | 21 | link between Murree Road and Saidpur Road |
| Sixth Road, west | 548 | 752 | 252 | 540 | 630 | 220 | 42 | 13 | link between Murree Road and Saidpur Road |
| Fifth Road, north-west | 484 | 552 | 188 | 360 | 420 | 150 | 26 | 19 | smaller link |
| Fifth Road, south-east | 564 | 652 | 300 | 360 | 420 | 150 | 37 | 15 | smaller link |
| Fourth B Road, north-west | 568 | 708 | 352 | 360 | 420 | 150 | 28 | 20 | smaller link |
| Fourth B Road, south-east | 188 | 236 | 44 | 360 | 420 | 150 | 10 | 19 | smaller link |
| Iqbal Road, west | 40 | 52 | 52 | 360 | 420 | 150 | 3 | 15 | narrow, 4 m for each half |
| Iqbal Road, east | 332 | 432 | 172 | 360 | 420 | 150 | 19 | 17 | narrow, 4 m for each half |
| Liaqat Road, south-east | 700 | 968 | 808 | 660 | 770 | 280 | 60 | 11 | as Saidpur Road |
| Liaqat Road, west | 616 | 900 | 636 | 660 | 770 | 280 | 49 | 13 | as Saidpur Road |

## Mix in the game, by day (%)

| Road, to | Bikes | Rickshaws | Cars | Vans | Heavy | Other |
|---|---:|---:|---:|---:|---:|---:|
| Jinnah Avenue, south-west | 39 | 25 | 25 | 10 | 1 | 0 |
| Jinnah Avenue, north-east | 43 | 21 | 25 | 10 | 1 | 0 |
| 7th Avenue, south-east | 47 | 19 | 28 | 6 | 0 | 0 |
| 7th Avenue, north-west | 49 | 18 | 23 | 10 | 0 | 0 |
| Saidpur Road, north | 43 | 16 | 33 | 8 | 1 | 0 |
| Saidpur Road, south | 49 | 13 | 29 | 9 | 0 | 0 |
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

## What was changed
The tables above show the game after steps 1 and 2. The first counts are in commit 5c1bb08c.

**Step 1, Saidpur Road.** Before: 14 and 11 km/h by day, 8 and 10 in rush. Now 25 by day, 14 and 15 in rush. `tools/traffic/town-why.mjs` names what slows each vehicle. The causes were:
- Many people walked on the asphalt, also along the middle strip. The film `saidpur2_01` shows one person who crosses in eight pictures. Now people walk before the shops, about half as many as before (E), and few cross.
- A driver with a free road braked for the end of his own view.
- Cars could not pass a slow vehicle. Now slow ones keep left and fast ones right.
- With the higher speed, twice the real number would pass. So the road holds fewer vehicles by day.
- Handcarts: the film shows none that moves among 30 vehicles, so they are rare there.

The speeds of 20 to 25 km/h by day and 12 to 15 in rush are values for the game, chosen by the lead. No survey gives speeds. Without this rule the road runs at 29 by day, close to the estimate of 30.

**Step 2, late evening.** The game had 89 % of the day on the four roads. Now Saidpur Road, 7th Avenue and the ordinary town streets hold 40 % of the vehicles of the day.
- The bazaars stay as full as their evening films. Circular Road, Liaqat Road and Commercial Market Road are in that list, so they stay above the estimate.
- Jinnah and Faisal Avenue and the Expressway already had fewer vehicles than the real evening, so they keep theirs until step 4.
- `tools/traffic/town-view.mjs` rides at night and looks 120 m ahead. A vehicle was in view 82 to 100 % of the time on Saidpur Road and 7th Avenue, and on the other streets 77 to 100 %, except one ride on Iqbal Road with 53 %. The longest time without one was 18 s.

## What is left
1. Jinnah Avenue has 30 % of the real number by day, Faisal Avenue 21 to 35 % (step 4).
2. The Islamabad avenues have 39 to 66 % motorbikes. The car-size share points to 7 to 24 % (step 3).
3. Sixth Road has 50 to 58 % motorbikes, its photos show 44 %.
4. Asghar Mall Road: nobody drives south-west, because the street ends there at the edge of the town.

Raw counts: `.pindi-data/real/town-flow-counted.jsonl`, `town-flow-streets.jsonl` and `town-flow-steps-1-2.jsonl`.
