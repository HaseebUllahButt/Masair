# The old city and Saddar

The new streets stay off. The game still reads `public/map/town`.
The replacement map lives in `public/map/expansion/raja`. It has `active: false` and uses the [town cell format](TOWN.md).

The plan keeps the old streets and adds 71 OpenStreetMap ways. They form 144 sections over 24.08 km.
These include Raja Bazaar, Fowara Chowk, Ganj Mandi, Bohar Bazaar, Liaquat Road, Gordon College Road and Saddar.
The distance counts the two sides of divided roads and the two paths through Raja Bazaar separately.
Seven new joins meet Murree Road. The old streets meet the new ones at shared nodes.

Do not load the two maps together. Street and plot numbers can change.
Make the city plan and traffic paths before opening the streets. Check the backgrounds listed in `replaceBacks`.

## Raja Bazaar

Both paths follow the former one-way lines. They turn in by up to 0.97 m to clear the open gates. They share one 20 m paved area.
The two 10 m widths are parts of that area. Its edges follow the gate and arcade survey supplied by LANDMARKS on 26 December 2026.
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
The landmark walls and rooms follow LANDMARKS commit `943c09e`. The game team supplied the gate positions.
Of the 144 new sections, 38 use roof gaps and seven use the game opening. Ten use half the arcade width.
One uses the lane count. The remaining 88 use class estimates. No new section had a usable width tag.
The walking rule comes from the game brief. The widths follow the same rules as [TOWN.md](TOWN.md).
The `arcade` source means half the estimated paved width. For larger divided roads allow 3.25 m per mapped lane or 4 m on a single ramp.
Class defaults, untagged speeds, missing floor counts and inferred market fronts are estimates.
At a join the tool uses the position, width and height from the game after it moves ramps clear of walls.
See [MAP.md](MAP.md) for terrain credits, Microsoft roof data and licences. Keep © OpenStreetMap contributors and the Open Database License with the map.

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

The Node check reads the saved geometry. The Python check also compares each new line to the original at intervals of 50 cm or less.
The check follows the one-way streets round the pedestrian area in both directions. It also checks gate clearance.
The picture sheet shows the wider network, Raja Bazaar and Saddar. Dark red marks the walk.
