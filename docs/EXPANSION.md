# The old city and Saddar

The new streets stay off. The game still reads `public/map/town`.
The replacement map lives in `public/map/expansion/raja`. It has `active: false` and uses the [town cell format](TOWN.md).

The plan keeps the old streets and adds 71 OpenStreetMap ways. They form 144 sections over 24.05 km.
These include Raja Bazaar, Fowara Chowk, Ganj Mandi, Bohar Bazaar, Liaquat Road, Gordon College Road and Saddar.
The distance counts the two sides of divided roads and the two paths through Raja Bazaar separately.
Seven new joins meet Murree Road. The old streets meet the new ones at shared nodes.

Do not load the two maps together. Street and plot numbers can change.
Make the city plan and traffic paths before opening the streets. Check the backgrounds listed in `replaceBacks`.

## Raja Bazaar

Both paths follow the former one-way lines. They turn in by up to 0.97 m to clear the open gates. They share one 20 m paved area.
The market plan keeps a 3.4 m strip clear along each path for the rider.
The paving extends 10 m to either side of the market axis. Its edges follow the LANDMARKS survey of 26 December 2026.
That survey used street pictures from August 2026. The width, gate coordinates and arcade depths are estimates.
The two gates are about 349 m apart. The north gate sits at Hamilton Road. Hamilton Road remains open.

* `walk` marks both lines. The player can ride either way. There are zero traffic lanes.
* `walkZone.outline` and `walkZone.gates` use centimetres. The outline includes the old median.
  Use paving blocks throughout this area, including the side crossings. Keep the crossings flush.
  Exclude vehicle traffic, power poles and wires from the entire outline.
  Stop side traffic at the outline. This includes the short sections of Bohar Bazaar and Old Sabzi Mandi Road between the two paths. LANDMARKS supplies the street furniture.
* Keep cars on the surrounding streets. Ganj Mandi Road has separate directions between Fowara and the Hamilton Road end.
  Bank Road stays closed. All three of its map IDs are absent from the ride graph.
* The footprint list `reserves.json` keeps plots out of the planned landmarks and the arcade strips.
  There are no estimated fronts in the open space within 50 m of Fowara.
  The paved area at Fowara has an estimated radius of 20 m.
  Asphalt extends to radius 5.6 m so the 5.9 m pavilion base covers the edge on the slope.
  Paving stops at the bank. The concrete apron at Lal Haveli uses the bounds from LANDMARKS.
  The index gives the estimated island centre and radius in centimetres. The concrete outline also uses centimetres.
  The ground polygons split at both the walking street outline and the concrete outline, including at crossings.

## Sources and estimates

The street lines and one-way tags come from the [OpenStreetMap](https://www.openstreetmap.org/copyright) extract of 24 December 2026.
Tyre Bazaar (way 23526315) carries traffic both ways in the game. The road keeps its 7.5 m width.
The landmark walls and rooms follow LANDMARKS snapshot `8d345c1`. The game team supplied the gate positions.
Of the 144 new sections, 37 use roof gaps and seven use the game opening. Ten use the clear riding width through the market.
One uses the lane count. Three use photos and four use spacing. The other 82 use class estimates. No new section had a usable width tag.
The walking rule comes from the game brief. The widths follow the same rules as [TOWN.md](TOWN.md).
The `arcade` width is a game setting. Use `walkZone.outline` for the full paved area. For larger divided roads allow 3.25 m per mapped lane or 4 m on a single ramp.
Class defaults, untagged speeds, missing floor counts and inferred market fronts are estimates.
At a join the tool uses the position, width and height from the game after it moves ramps clear of walls.
See [MAP.md](MAP.md) for terrain credits, Microsoft roof data and licences. Keep © OpenStreetMap contributors and the Open Database License with the map.

## Bazar Talwaran

Use [version 1 of node 7816647471](https://www.openstreetmap.org/node/7816647471/history) for the entrance to alley 837509361.
On 7 December 2026 the node moved 33 m. This made [way 23493944](https://www.openstreetmap.org/way/23493944/history) double back.
The line crossed side street 625705900 three times and ran through 26 m of Microsoft roof outlines.
The old entrance at 33.6150755 N, 73.0574696 E keeps both side streets connected and clears those roofs.
This is a map correction, pending a street survey. The 3.6 m width remains an estimate.
The builder checks the nearby coordinates before it applies the correction. The builder keeps shops out of the alley.

## Width review on 26 December 2026

The review covers ten connecting streets. The game has no counts of riders on these closed streets.
Widths describe one carriageway, including space occupied by parked vehicles on the road.
A divided street has a separate width for each direction. All widths below are estimates.

* `photo` combines a street view with a second scale, such as the roof gap or the reported road width.
* `spacing` uses the distance between mapped centre lines less an allowance for the divider.
* The review sampled the lines every 2 m, starting 4 m from a junction. It used the median distance to the other line.
  Roof gaps use the nearest outline on each side within 30 m. The review ignored hits within 1 m of the centre line.
  These gaps include loading bays, shop steps and paths.
* The [open aerial photo of Fowara](https://commons.wikimedia.org/wiki/File:Fawara_Chowk_Rawalpindi.jpg) dates from July 2023.
  The island spans about 36 pixels. A diameter near 12 m gives roughly 3 pixels per metre.
  Parked vehicles obscure the outer edges. This scale helps check the approaches only.
  [KartaView](https://kartaview.org) street views date from June and July 2024 by upload date.
  See `../.pindi-data/ref/widths/sources.md` for individual views. No current aerial survey was available.

| Street | Width decision and evidence |
| --- | --- |
| Liaquat | Sections 258–260 use 7 m each. [Both lanes and the divider](https://api.kartaview.org/2.0/photo/1999553225) fit the [reported 50 ft total at Imperial Market](https://www.thenews.com.pk/print/196407-Illegal-parking-along-Liaquat-Road-irks-visitors) after allowing about 1.2 m for the divider. The lines are 8.3–9.0 m apart at the median. |
| Gordon College | Sections 269 and 270 use 5 m each. The mapped lines are 6.0–6.2 m apart. Allow about 1 m for the divider. Recheck after the [planned reconstruction](https://pid.gov.pk/site/press_detail/34664). |
| Ganj Mandi | Sections 228 and 232 use 6 m each. Median spacing is 7.4–7.8 m. It falls to 6.5–6.9 m at the 20th percentile. Keep room for the [concrete divider](https://api.kartaview.org/2.0/photo/2000075817). Keep the wider ends near the [loading bays](https://api.kartaview.org/2.0/photo/2000075465). |
| Iqbal | Section 102 uses 6 m. A [parked car and opposing bikes](https://api.kartaview.org/2.0/photo/2000076873) share the road. The typical 8.6 m gap leaves about 1.3 m on each side. The Committee Chowk joins stay fixed. |
| Bohar Bazaar | Keep 8.1 m near [Lal Haveli](https://commons.wikimedia.org/wiki/File:Lal_Haveli_view.jpg) and 3.5 m toward the walk. The median roof gap falls from 16.7 to 10 m. The kerbs narrow over 12 m west of Urdu Bazar to guide the rider through. This length is a game estimate. |
| College | Keep 7 m on section 271. The view at Iqbal shows the corner only. The 16.7 m median roof gap includes shop space. |
| Hamilton | Keep 6.3 and 7.5 m. The [warehouse view](https://commons.wikimedia.org/wiki/File:Front_View_of_Ganjmandi_Himalton_Road_and_Liaquat_Road_Chowk.jpg) shows loading space within the 19 m roof gap. |
| Circular | Keep the 6.5 m Murree opening and existing local widths. The Banni film shows a centre line and rows of parked bikes. |
| Jamia Masjid | Keep the existing widths. The 2023 street film shows opposing traffic and stands. Roof coverage has gaps. |
| Sarafa | Keep 2.6–3.6 m. The July 2025 film shows the narrow passage between shop displays. The roof gap overstates the usable width. |

## Rebuild

Use the Python environment described in [TOWN.md](TOWN.md), with Pillow. Run each job in the shared laptop queue.
```sh
pq=../.pindi-play/tools/pq
"$pq" cpu node tools/map/town/city.mjs --expanded > /tmp/nextmap-city.json
"$pq" cpu python3 -B tools/map/town/build.py --raja --city /tmp/nextmap-city.json
"$pq" cpu node tools/map/town/check.mjs --raja
"$pq" cpu python3 -B tools/map/town/verify.py --report ../.pindi-data/raja-widths.txt
"$pq" cpu python3 -B tools/map/town/preview.py --raja --city /tmp/nextmap-city.json --out shots/lead/r11/map
```

The Node check reads the saved geometry. The Python check samples each new line at intervals of 50 cm or less.
It compares Bazar Talwaran with the earlier entrance and reports the largest distance from the raw map separately.
The check follows the one-way streets round the pedestrian area in both directions. It also checks gate clearance.
The picture sheet shows the wider network, Raja Bazaar and Saddar. Dark red marks the walk.
