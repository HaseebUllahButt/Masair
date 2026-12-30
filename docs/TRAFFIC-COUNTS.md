# Masair traffic on Murree Road

## What passed the line before the trial

Near Faizabad the game sends almost the same number each way.
The survey counted about 16% more northbound vehicles than southbound vehicles.
In the normal setting, the game approaches the northbound estimate but exceeds the southbound estimate by about 21%.
At night the game still sends more than twice the estimated evening flow.
At rush hour the northbound flow is close to the estimate. Higher speeds leave more space between vehicles.

The table compares one direction at a time. Each pair gives **game / survey scenario**.
A dash means no comparable estimate. The survey gives neither speeds nor a mix by vehicle type.
The game column for line speed counts only vehicles that pass.
The road speed includes vehicles that stand still.

| Site | Direction | Setting | Count | Vehicles/h | Vehicles/km | Road km/h | Line km/h | Game mix % |
|---|---|---|---:|---:|---:|---:|---:|---|
| Faizabad | north | quiet | 828 | 1656 / – | 30.5 / – | 54.4 / – | 58.6 | 35.9 · 8.3 · 38.9 · 16.2 · 0.7 |
| Faizabad | north | normal | 1341 | 2682 / 2567 | 60.7 / 85.6 | 44.2 / 30 | 47.8 | 48.9 · 16.7 · 21.9 · 11.5 · 1.0 |
| Faizabad | north | rush | 1903 | 3806 / 3733 | 87.8 / 186.7 | 43.3 / 20 | 46.0 | 36.7 · 8.2 · 40.3 · 13.9 · 0.9 |
| Faizabad | north | night | 1339 | 2678 / 1167 | 53.6 / 29.2 | 50.0 / 40 | 53.4 | 31.7 · 6.6 · 49.4 · 10.0 · 2.3 |
| Faizabad | south | quiet | 825 | 1650 / – | 30.7 / – | 53.6 / – | 58.1 | 39.2 · 9.1 · 39.8 · 11.0 · 1.0 |
| Faizabad | south | normal | 1336 | 2672 / 2216 | 61.4 / 73.9 | 43.5 / 30 | 47.6 | 47.8 · 18.4 · 22.2 · 10.5 · 1.2 |
| Faizabad | south | rush | 1875 | 3750 / 3223 | 91.2 / 161.2 | 41.2 / 20 | 44.5 | 35.7 · 9.0 · 40.2 · 13.8 · 1.3 |
| Faizabad | south | night | 1314 | 2628 / 1007 | 54.1 / 25.2 | 48.7 / 40 | 52.2 | 31.9 · 6.2 · 47.5 · 11.7 · 2.7 |
| Saddar | north | quiet | 360 | 720 / – | 13.3 / – | 54.0 / – | 58.7 | 39.2 · 9.2 · 39.4 · 11.7 · 0.6 |
| Saddar | north | normal | 111 | 222 / – | 4.9 / – | 44.7 / – | 45.9 | 82.9 · 9.9 · 4.5 · 2.7 · 0.0 |
| Saddar | north | rush | 734 | 1468 / – | 30.6 / – | 48.0 / – | 50.9 | 40.9 · 7.9 · 38.0 · 12.9 · 0.3 |
| Saddar | north | night | 75 | 150 / – | 3.0 / – | 50.3 / – | 53.7 | 45.3 · 8.0 · 37.3 · 9.3 · 0.0 |
| Saddar | south | quiet | 798 | 1596 / – | 30.0 / – | 53.1 / – | 56.8 | 36.1 · 9.4 · 39.3 · 13.7 · 1.5 |
| Saddar | south | normal | 1390 | 2780 / – | 63.5 / – | 43.7 / – | 47.0 | 48.3 · 17.6 · 22.0 · 11.5 · 0.6 |
| Saddar | south | rush | 1872 | 3744 / – | 92.0 / – | 40.7 / – | 44.0 | 36.4 · 8.9 · 39.6 · 13.7 · 1.3 |
| Saddar | south | night | 1368 | 2736 / – | 56.2 / – | 48.7 / – | 51.6 | 30.3 · 7.2 · 50.6 · 10.2 · 1.8 |

Mix order is bikes, rickshaws, cars, vans including pickups, then heavy vehicles including buses.
No other vehicles passed. Rounding can change the sum by 0.1 point.

## Evidence and limits

* **Reported.** [Haque and Anwar, Table 5, page 334](https://file.pide.org.pk/pdfpdr/2024/325-352.pdf) gives 46,666 vehicles towards Faizabad and 40,289 towards Chandni Chowk. The MTSSRI survey hours and year are unknown. A conversion to passenger car units cannot recover counts for five classes.
* **Estimated.** The round 19 example treats those totals as one day. It assigns 5.5% to a normal hour, 8% to rush and 2.5% to late evening. It assumes mean speeds of 30, 20 and 40 km/h. None is a measured free speed. Quiet has no survey equivalent.
* **Worked out.** Multiply each directional count by the hour share. Divide by mean speed for vehicles per km. For example, 46,666 × 0.08 gives 3,733 per hour. At 20 km/h this gives 186.7 per km. These densities assume steady flow.
* **Counted by eye.** The [Saddar film](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=272s) shows about 5.02 moving vehicles within 40 m in 65 northbound views. That suggests about 125 per km in view. The frames show roughly 62% bikes, 13% rickshaws, 17% cars and 8% vans. The same green rickshaw appears many times. Hidden vehicles, camera speed and the distance estimate all affect this sample. It gives no hourly rate. The count near Faizabad does not apply to Saddar.
* **Measured in Masair.** HomePC ran the game traffic from main `e0918019` with counter `28b2d1d6` on branch `traffic-counts`. The reference data has no game imports. The 48 runs counted 17,469 crossings. Each row pools three ten-minute samples after a minute to settle. Multiply its count by two for an hourly rate. The seeds measure variation in the game only.

## Repeat the count

Use the medium setting. Night means normal traffic with night lighting selected.
Repeat for each site and setting. Use seeds 1 to 3.

```sh
node tools/traffic/flow.mjs faizabad normal 1 600 3
node tools/traffic/flow.mjs saddar rush 1 600 3
```

The northbound marks are 7,850 m before the Faizabad ramps and 600 m in Saddar.
The matching southbound marks are 13,694 m and 20,952 m.
These are game locations. The paper gives no exact line.
Each run places the observer 3 m beyond the edge of the measured carriageway.
The counter records a vehicle once when its centre crosses the line.
Every 25 ms it also records all vehicles within 50 m along the road on either side.
It includes stationary vehicles and skips vehicles in U-turns.
Mean occupancy times ten gives vehicles per km. Road speed weights every vehicle by its time in the strip.
Line speed weights each crossing once. Mix uses crossing counts.
The fixed observer does not trigger the extra groups that a moving rider sees.

## First trial near Faizabad

The shared file `src/traffic-data.js` keeps evidence, driving habits and game settings separate.
The branch applies the clock from north 7,000 to 9,000 m and on the opposite carriageway.
The first step keeps the old vehicle choices and speeds. Saddar still uses the old entry rule.

| Faizabad arrivals per hour | North | South | Basis |
|---|---:|---:|---|
| Quiet | 1,540 | 1,330 | Game choice. Keep 60% of normal, close to the current quiet ratio. |
| Normal | 2,567 | 2,216 | Estimated day hour |
| Rush | 3,733 | 3,223 | Start at 100% of the estimated peak and check queues before changing this share. |
| Night | 1,167 | 1,007 | Estimated late evening |

1. Start near Faizabad. Give each direction its own list of arrival times. Keep the current seed and vehicle mix for this trial.
2. Send groups of vehicles. Use the existing uneven group sizes. A group of six at 2,567 per hour uses about 8.4 seconds of demand. Vary the gaps inside and between groups. Keep the total time budget.
3. Let a driver enter outside sight when there is room for that vehicle. Check the actual lane and any turning traffic. If blocked, keep the driver first in line. Release the queue at safe intervals. Record unmet demand separately. A blocked entrance must never release the whole backlog at once.
4. Account for the moving road window. Prepare each unseen section from the same arrival times and expected travel times. Count vehicles already present. Do not send a second group when the rider slows or reverses.
5. Count actual joins and exits at each junction. Carry through traffic forward, subtract exits and add joins once. Do not use Faizabad totals at every junction. Unknown turn shares stay empty until the films give a split.
6. Compare both speeds again before changing free speeds. A high speed can give a sparse road even when the hourly count is right. Avoid adding vehicles to correct a speed error.
7. Keep the current moving groups in Saddar during the first trial. Check the 200 to 900 m film section for about five moving vehicles within 40 m. Use 0.4 rickshaws per view as a game target because the camera follows the same one. Check the other carriageway too.

Keep the existing 1.9 m path check. Flag any normal stop over eight seconds outside a real junction wait.
Check for contacts, falls and closed queues. Compare the same seeds on both roads before and after each change.
Check the moving view and frame time on the test PC before any merge. The fixed counter cannot prove 60 frames per second.

## Step 1 results at Faizabad

The clock brought all eight fixed counts within 0.6% of the chosen rates.
The hourly rates are estimates from three ten-minute counts in each direction.
The trial used the same line, settings, warm-up and seeds as the first count.
The test on HomePC used commit `5a485684`. No game rule changed between `3a4b1d21` and this test.

| Setting | Direction | Before/h | Target/h | Entered/h | Passed/h | Vehicles/km | Road km/h | Line km/h | Bikes % | Rickshaws % |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Quiet | North | 1656 | 1540 | 1540 | 1532 | 28.7 | 53.6 | 58.2 | 35.5 | 10.4 |
| Quiet | South | 1650 | 1330 | 1332 | 1324 | 24.6 | 53.9 | 59.1 | 33.7 | 9.5 |
| Normal | North | 2682 | 2567 | 2568 | 2574 | 58.3 | 44.0 | 47.6 | 51.4 | 15.6 |
| Normal | South | 2672 | 2216 | 2214 | 2220 | 48.9 | 45.3 | 48.8 | 50.6 | 15.6 |
| Rush | North | 3806 | 3733 | 3740 | 3724 | 89.9 | 41.4 | 44.5 | 37.1 | 9.7 |
| Rush | South | 3750 | 3223 | 3236 | 3234 | 71.0 | 45.5 | 48.6 | 37.6 | 8.5 |
| Night | North | 2678 | 1167 | 1160 | 1162 | 21.8 | 53.3 | 58.7 | 31.5 | 7.1 |
| Night | South | 2628 | 1007 | 1008 | 1008 | 18.6 | 54.2 | 58.8 | 31.7 | 7.9 |

Entry and crossing times differ. Some groups crossed the line after the count ended.
No entrance carried a backlog at the end. The counter saw no transfers to or from town streets here.
The trial changed no free speeds. With fewer vehicles at night, drivers went faster.

The paired rides used medium, seeds 1 to 3, all four settings, north 7450 to 8250 and south 13294 to 14094.
The comparison disabled the clock for 24 rides. Both sets finished with no closed queue, crawl or fall.
Before the trial, the rider stopped for 11.15 seconds at north 7662 at night with seed 3.
The rider also clipped a coach once going south at night with seed 2.
The clock gave no contacts and a longest stop of 2.63 seconds in 24 rides.
One minute each of normal and rush at north 7450 with seed 1 showed no overlap or blocked path.
The independent clock test covered all eight rates, a blocked entrance and a moving observer.

### Why the Saddar count changes with the position of the line

At north 600 the old rule places the entrance at 400. One stopped vehicle on the left can hold back all lanes.
With normal traffic and seed 1, CD70 214 stayed between 437.9 and 438.7 m from sample second 10 through 130.
The rule needed a gap of 79.4 m to the nearest vehicle in any lane.
A rickshaw at 436.8 later held the same entrance with a required gap of 50.4 m.
At 550 the two normal counts averaged 2,196 per hour. At 650 they averaged 636.
At 650, nearby town traffic blocked 12,719 of 12,799 requests in seed 1.
These short checks used 450 seconds per seed. They show how the entrance affects the count.
They give no real hourly rate for Saddar.
