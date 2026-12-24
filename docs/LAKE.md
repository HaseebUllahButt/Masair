# Rawal Lake ride

The extension follows [Murree Road and N-75](https://www.openstreetmap.org/#map=13/33.707/73.127) for 11.20 km from Faizabad. The return lane runs 11.17 km. It stops at the bridge approach before Bhara Kahu. This keeps the long wooded bends and the park turn. It leaves out the town and the bypass junction. The main road carries fast traffic. The calm sections are the wooded stretches and the stops off the road.

## Ride the lake branch

Choose **Rawal Lake** on the start screen. It starts the bike in the first lay-by. Slow below 2 m/s on the far left of a widened section. The camera turns towards the water. Ride forward to return to the road. The other traffic keeps to the original lanes.

The stops are game locations. I moved them to the west side of the reservoir so the bike can reach both on the return ride.

| Original view | New southbound distance | Road centre x, z | View |
| --- | ---: | --- | --- |
| Lake View Park pier | 5,600 m | 4,603, -12,794 | Southeast from the wooded bend |
| Lake View and access | 7,660 m | 4,098, -11,197 | East from the west bank |

Each shoulder opens over 42 m and stays wide for 48 m. The stall, benches and shelter stand behind the kerb. I lowered the ground between the first stop and the nearest inlet to open the view. The rails, stalls, boats, reeds and dam details are estimates. The water uses the sky panorama and a matching low ridge profile. It does not mirror passing vehicles. The distant mountains use the existing Margalla mesh.

On branch lake the two routes and the terrain are joined. The northern turn is at 21,450 m. The Metro uses the city track. The terrain extends to x 10,112 and z -15,744. It uses the same elevation tiles for both missing corners. Run `tools/map/lake/join.py` only on the original city map after staging the lake files. It needs additional zoom 14 tiles for columns 11516 to 11523 and rows 6557 to 6567. Restart Vite after adding public map files.

## Source map join at Faizabad

Keep the current start and Metro. Use the extension from `../.pindi-data/lake/out/` only after the map owner combines the data.

1. Append the new north points after dropping their first point. Prepend the new south points after dropping their last point.
2. Keep the two separate heights. North ends at [2745.84, 16.39, -8295.73] on the road. South starts at [2772.82, 22.39, -8323.20] on the bridge. Both are 10.2 m wide with three lanes. Each new segment continues the old heading and slope at the join.
3. Keep the 16 m grid aligned. The shared 129 columns and 113 rows have identical heights. Use separate terrain tiles or fill the missing corners from elevation data before making one rectangular grid.
4. Rebuild the Faizabad side roads once from the combined set of map ways. Ten chunk names overlap. Do not overwrite those files or draw the same road twice. The new side road IDs start with `lake-` followed by the OSM way number and the segment number.
5. Keep each lookout as a point in its chunk. Read the view direction from `lookouts.json` in radians clockwise from north. This extra file does not change the game format.

The staged files total 2,203,426 bytes, or 1,505,923 bytes with gzip per file. Terrain takes 1,546,116 bytes before compression. These counts include overlapping data. There are 299 chunks, 822 side road sections and 83 mapped buildings.

## What the rider sees

Distances start at the northbound join. Photo names refer to the 14 local references in `../.pindi-data/ref/lake/`. The source links are in `sources.tsv`. Keep all photos outside the game.

- **0 to 1.9 km, Faizabad to Rawal Chowk.** Wide divided lanes leave loops of grass and concrete ramps. The road bends right, then left. Trees close in beyond the open interchange. See `faizabad0` and `faizabad2`.
- **1.9 to 4.3 km, west bank.** Pale concrete walls and a raised road cross the junction. The two Rawal Chowk photos show construction and the finished deck. Use `rawal0` for tree cover and `rawal2` for the road. The reservoir lies to the right behind trees. It has narrow inlets. Keep the water view intermittent.
- **Dam side trip from Rawal Chowk.** Park Road leads east to Rawal Dam Road. The long concrete crest has repeated gate bays and a narrow rail. The paved overlook sits above the spillway. The photos show high flow. White water depends on gate operation. See `dam0` through `dam2`. The map marks the spillway footprint. The game adds a concrete crest and gates.
- **4.3 to 7.6 km, north bank.** The road turns east through woods. The park has tall trunks, grass in shade, open lawns, metal rails and small pitched shelters. The water looks grey-blue in haze. Small boats stand out against the far bank. See `road1`, `road2` and `park0` through `park2`. The blue dusk photo is useful for the pier shape only.
- **7.6 to 11.2 km, Bhara Kahu approach.** The road climbs away from the lake. Low fields and tree belts lead to dark green ridges. Use `bhara2` for the wider setting. Use `bhara1` only for regional hill colour and haze. I could not confirm its exact location. The grid includes the nearer slopes. Distant Margalla peaks lie beyond it.

## Stops

Both are off-road viewing points. The map does not establish bike access to the water or permission to park there.

- [Lake View Park pier](https://www.openstreetmap.org/node/5360938859) at 33.711293, 73.130434 looks southwest at 210°. Use the park road and the [mapped car park](https://www.openstreetmap.org/way/238431940). The last section is a footpath.
- [Lake View and access](https://www.openstreetmap.org/node/9689868249) at 33.694359, 73.133642 looks north at 350°. Take Park Road and Jinnah Road. The point is about 36 m from the street. Parking is unconfirmed. The car park near the dam is marked private.

The directions are estimates. From eye height at 1.6 m, the terrain test finds 1,490 m and 1,200 m of visible water within 1.5 km. It excludes trees, fences and buildings. The two original stops remain reference points only.

## Sources and limits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The build uses eight map extracts. The initial route search used Overpass with a generic client. N-75 also carries the name Srinagar Highway east of the junction. The build follows the through lanes. It cuts the south way at the Rawal Chowk flyover split.

Elevation comes from [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) at zoom 14. The 16 m grid smooths small features. The lake uses a fixed median level near 527 m above sea level. The shoreline changes with season. Bridge heights and ramp lengths are estimates. North stays level with the old road at Faizabad. The south bridge eases down over 260 m. A short crossing near km 4.3 uses the same lift on both sides to keep the U-turn level.

Widths depend on lane spacing. Side road widths and missing building heights are estimates. Buildings default to two floors. Only closed mapped ways supply land cover and buildings. The map has gaps, especially on the eastern approach. The data does not include generated homes, shops, individual trees or a new Metro line.

## Rebuild and check

Run from the repository root. Use Python 3 with requests, NumPy, Pillow and Shapely 2.1 or later.

```sh
python3 -I tools/map/lake/fetch.py
python3 -I tools/map/lake/build.py
python3 -I tools/map/lake/check.py
```

The check reads the saved files. It checks road spacing, slopes, turns, both joins, shared terrain, junction heights, chunk centres, building clearance, polygon direction and both views. The largest road grade is 5.26%. The largest turn per sample is 2.44°. The CPU preview is `../.pindi-data/lake/preview.png`. North is up. Red marks the route. Yellow marks the two views.
