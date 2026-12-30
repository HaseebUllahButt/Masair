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
