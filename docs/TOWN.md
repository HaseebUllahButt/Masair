# Town streets

Rebuild from the project root. Use Python 3 with Shapely 2 and NumPy.
After a rebuild also run `node tools/map/town/life.mjs`.
The asphalt follows the mapped line and also the rounder line that the game rides (`ridden()`), so no kerb stands inside a lane at a bend.
`CHOWKS` lists round crossings with an island.
The local source files live beside this checkout in `../.pindi-data`.
The first command takes the current house and road positions from the game.
Keep that copy only while the city and base map stay the same.

```sh
node tools/map/town/city.mjs > /tmp/pindi-town-existing.json
python3 tools/map/town/build.py --city /tmp/pindi-town-existing.json
node tools/map/town/check.mjs
```

## Map files

Read `public/map/town/index.json`. Each cell name gives the floor of x and z in 200 m steps.
Load `<name>.json` for nearby cells. Positive x points east. Positive z points south.
All point coordinates are absolute integer centimetres, in the order x, z, then height y when present.
Widths and distances along a road use metres.

* Each node gives `[id,x,z,y,kind,join]`. A join gives `[route id,metre on that path,old chunk road id,width]`.
  The node sits on the left edge of the ride. Its height matches the ride there.
* Each edge gives `[id,start,end,English,Urdu,class,width,lanes,oneWay,km/h,surface,leftWalk,rightWalk,cells,widthSource,OSM way]`.
  IDs are array positions for this build only. Follow the OSM way number across builds.
* Cell edges give `[edge,firstSample,points]`. Place the points at that starting index.
  Consecutive parts share one point. The centre line goes from start to end.
* Each asphalt or walks entry has an outer ring followed by any holes. Each ring lists x,z points without repeating the first one.
  Each junction gives `[node,rings]`. Asphalt excludes junctions. Draw each area once.
  Use the same heights on shared boundaries. Replace the existing side road pieces for these OSM ways where the town covers them.
  Keep the existing road on the Murree Road side of each join.

## Commercial Market lane

The film `yHsts0tdhkU` shows rings of pale stone at 01:55 and the mall veranda beside the arches at 03:35.
SCOUT placed the market between Al Jannat Mall and T2 Plaza.
The exact line, width, height and end are estimates. OpenStreetMap way 125848951 outlines the market building.
The negative number -125848951 identifies the estimated path in the game.

Street 221 starts on street 12 between Al Janat Mall and Rasheed Sweets at (510.64, -4063.31).
It passes (523, -4065.6) and (546, -4079.8) and ends at (614, -4153.5).
The rider and walkers share all 10 m. Drivers stay on the road.
The walks fit between the two existing buildings. They widen from 0.7 m to 3.2 m
after 25 m on the mall side and 20 m on the Rasheed side.
Only the middle of the lane has the rings seen in the film.
Edges 66 and 469 keep the same one-way street. Edge 470 adds the lane after all old streets.
The cell field `arcade` gives the asphalt polygon that takes the stone rings.
The first three points cut the mall side of the apron. The other cut ends
two points before the end of the ring. Those two points follow the road bend.

Run `python3 tools/map/phones.py` after a rebuild: no name may hold a phone number. The map tools cut them.
Run `python3 tools/map/town/arch.py` once on the saved map after the market divider.
Run `node tools/arch_lane.mjs` to check the street numbers, road join, paving and driver rule.

## Holy Family Road

The first 200 m run north from the signal on Asghar Mall Road, opposite Imam Barra Road.
The line follows OpenStreetMap way 23872300 in reverse. The extract calls it Govt. Colleg Road.
It has no width tag. The 6 m width comes from a satellite estimate at the college.
The walks and the 5 m radius turn space at 191 m are game estimates.
At 200 m the road continues for another 884 m to the crossing near Fifth Road.
The west side stays clear for the college wall, gate and garden.

In the town index, `cuts` puts the new street after the old rings.
Each edge in `stops` ends at a temporary row of solid blocks.
Run `node tools/holy.mjs` to check the junction, lanes, open connection and both U-turns.

## Circular Road

The first section follows OpenStreetMap way 23013908 to the shared Banni Chowk point.
The line uses the same projection as the main map. The existing 6.5 m mouth sets the first section’s width.
The 0.9 m pavements, speed, lane count, surface and smooth ground heights are estimates.
The join uses the ground worker's road and the route's two metre kerb sections.
The tool saves data only. It does not change what the game draws.

Credit © OpenStreetMap contributors. The road data comes from the 24 December 2026 Overpass extract.
The terrain uses the game's smoothed Mapzen grid.
See [MAP.md](MAP.md) for sources, credits and licence terms, including the Open Database License.

## Loop and lanes

The ID list in `tools/map/town/streets.py` selects both sides of divided streets.
It includes the market link and Fifth and Sixth Roads, Iqbal Road to Fowara Chowk, Kartarpura and Asghar Mall.
The first set of lanes follows connected mapped streets up to 300 m long around Banni, Waris Khan and the old markets.
It excludes private drives and paths. A dead end means this extract stops there.
The tool keeps mapped bends and cuts each street at shared coordinates.
It uses measured joins to the street-level paths at Committee, Sixth and Chandni Chowks.
It checks each original span against its centimetre copy. The maximum permitted change there is 2 cm.
The upstream locations themselves have no survey guarantee.

Width sources in order of use

* `mouth` keeps the width of the crossing already in the game.
* `tag` uses a mapped width.
* `gap` estimates a centred width between opposite outlines. Samples are about 6 m apart.
  The narrower side limits each sample. The lower 35th percentile leaves space for the walk.
  Class limits keep an open yard from becoming a wide road. A fixed house can further limit an estimate.
* `lanes` uses a mapped count times 3.25 m when a gap is unavailable.
* `class` estimates 2.3 m for service streets and 2.6 m for living streets, up to 7 m for two-way secondary roads.

Speed, lanes, surface and walks are estimates where the map gives no usable value.
The tool ignores the 200 km/h entry on Sixth Road. A walk width is a target. The outline stops at existing houses.
The height comes from the smoothed terrain with a blend over 55 m near joins.
Shared nodes have one height. Each rise has a 7.5% limit before export.
The tool cuts all ground surfaces together to keep common edges identical.

The current city puts background houses and walls at the former ends of some roads.
When loading town surfaces, omit only the background items whose `own` appears in `index.replaceBacks`.
Keep the main city plots. The builder checks those plots against the new roads.

## Real places on the town streets

`src/landmarks/town/waiting.js` lists the modelled places whose street is not open yet.
`city.mjs` adds their walls and free ground to the claims, so the builder cuts or leaves out every guessed house there.
Build again after a place is added or moved. A place goes to `src/landmarks/town/done.js` when its street opens.

## Fronts and places

Each cell holds each plot once, in the cell of its centre.
A plot gives `[outline,edge,side,from,to,storeys,use,source,confidence]`.
The outline is a ring in cm. The frontage interval also uses cm along that edge.
Side -1 means left looking towards the end of the edge. Side 1 means right.
The builder uses the closest street to the centre of each retained outline.
Frontage distances use the local road direction at the house. They describe a span, not a door location.

* `osm` uses OpenStreetMap building outlines. `ms` uses Microsoft Global ML Building Footprints from the same tile as the main city.
  See [MAP.md](MAP.md) for the Microsoft licence and source date.
  A detected roof can cover several buildings. The tool trims to the walks, roads and city reservations.
  It drops thin fragments. Existing houses, landmarks and background houses have first claim.
* On the markets listed by OSM way number in `index.markets`, the tool splits long shop rows into fronts of 3 to 8 m.
  It keeps schools and places of worship together.
  `estimate` marks a new front in a clear market gap near at least two mapped roofs.
  The tool leaves other streets sparse where no house outlines are available.
* Storeys without mapped counts, shop use, divisions and side assignments are estimates.
  Confidence ranks the source of an outline. It starts at 0.90 for OSM and 0.68 for Microsoft.
  Trimming more than 2% costs 0.10. An estimated shop gets 0.25. These values are not probabilities.
* Places give `[x,z,English,Urdu,type,OSM id]`. Areas give `[type,rings,OSM id]`.
  A campus boundary can include classrooms. The name or pin does not confirm a current tenant.
  The Siddeeq Public School pin in this extract names Asghar Mall Road. It cannot confirm a Sixth Road entrance.
  The local extract has no mapped power poles or power lines on these sections. The corresponding arrays stay empty.

The builder checks the ground polygons for invalid rings and shared area after rounding.
The Node check reads the exported cells, checks the route joins against the original chunks and checks plot intersections across cell boundaries.
Run these checks again after changing the street list or existing city plan.

## Top views

Use Pillow and the Liberation Sans fonts.
Run the command below after the build with the same city file.

```sh
python3 tools/map/town/preview.py --city /tmp/pindi-town-existing.json
```

Open `shots/lead/r10/town/maps.html` beside `town.png`, `banni.png` and `commercial.png`.
Tap a map for full size. The full plan labels named streets. The close views also label widths on unnamed lanes.
The background comes from the existing city claims. Empty space can mean missing outlines.
The city reserves open approaches to landmarks as well as the walls themselves.
The builder keeps new houses out of both. It allows an existing street to cross the open approach.

## Maps beside the town

`src/town/packs.js` opens the Islamabad map (`public/map/isb`, [ISB.md](ISB.md)) during the ride. There is one world and one network.

* The switch is `ON` in that file. It is on since 27 December 2026: Faizabad to Zero Point and I-8. `?isb=0` keeps the map shut; then the game asks for none of these files.
* The files load when the rider is within 2.6 km of the box round the streets. That is before the city plans its houses at Faizabad.
  Within 1.4 km no land is built until the map is there.
* `Town.add(index, name, load)` puts the nodes, edges and streets at the end of the lists. No Pindi number changes.
  Cells are called `isb:3_-12`. Numbers inside a cell stay as in the file. `town.streetOf(cell, edge)` gives the street.
  Never write an Islamabad edge number into the code, because a rebuild can change it.
* A street follows one OSM way on one level. Where the way climbs onto a bridge, a new street begins.
* `height` and `near` take a level. `follow(x, z, y)` picks the road for somebody who was at height y a moment ago.
  The rider uses the level of his street. Vehicles and people keep to the road at their own height and do not see those on another level.
* `isb/land.json` and `isb/land.bin` hold the terrain under these streets, because `height.bin` has real heights only near Murree Road and the lake.
  Run `python3 -B tools/map/isb/land.py` after a change of the cells.
* Each worker with a `Town` gets the map by a message. The city worker only learns which plain houses to leave out (`replaceBacks`).
* `src/town/isb-scenery.js` loads after the map, if it exists. It draws what stands beside the streets.
* A ride that begins near Faizabad or inside Islamabad opens the map first (`packs.near(p)`). The city worker then leaves out the false houses from its first plan on.
  Its kept blocks have the prefix `isb `, so houses with and without the map do not mix.
* Leaves do not stop a bike in Islamabad: `firm()` in `isb-worker.js` puts them last, and `solids.js` uses only the first part (`userData.firm`).

The open part (`src/town/isb-part.js`): Faizabad to Zero Point with I-8 and Garden Avenue, Blue Area behind it, and Faisal Avenue to Faisal Mosque.
Blue Area is Faisal Avenue to Jinnah Avenue, then Jinnah Avenue to D-Chowk, both ways. `BLUE = false` closes it again.
The mosque road is Faisal Avenue from the Jinnah ring to its end, a part of Faisal Mosque Road, and the link to the small ring before the mosque. `MOSQUE = false` closes it again. The other roads are drawn, but closed.
* A closed street has `S.shut = true`. It belongs to no crossing, so no rider, vehicle or walker finds the way into it.
* Red and white barriers stand across its open end. They are part of the ground, so wheels and falls meet them in the game and in the tests.
  A row follows the edge of the slip road beside it and keeps 1 m from open asphalt.
* A red board, "Road Closed" in English and Urdu, stands behind each row (`signAt`, drawn by `closed()` in `isb-faizabad.js`).
* The rider turns back on the ring under the Jinnah bridge, on the ring at D-Chowk and on the small ring before the mosque. A ring street goes on at its seam (`goesOn` in `streets.js`).
* The slip roads of Zero Point lead back to Faizabad. Before the barriers the bike slows down, and with still hands it moves over to the open side (`barred`, `over`).
* Who gets behind a row over the grass can only go at walking speed, and no further than 12 m from an open road.
* `?isb=all` in the page and `--isb=all` in the tools open everything. The workers get the name `isb!` for that.
* To open more, change `LINE`, `OPEN` and `SHUT` in that file. First clean the falls there: `town_test.mjs --isb=all --all --part=edges`.

Slip roads (`src/ride/streets.js`): the rider holds the key and the slip road takes him, also when he is fast. The road just left cannot take him back.
A ramp that gets narrow at once moves the bike over at 2.5 m/s (`narrow` in `ride.js`), not in one jump.

Traffic on Islamabad streets only (`S.pack` in `src/town/traffic.js`); Pindi traffic stays the same, number for number:
* A driver looks up to 60 m ahead on a wide one-way road. Nobody in sight means no braking. The end of his view is not a standing vehicle.
  That mistake kept the Expressway near 30 km/h. The top speed on open wide roads is 16 m/s.
* On a wide one-way road he may change lanes to pass. He looks behind first, and goes back in line before a ramp.
* The main stream never waits for a ramp. A ramp driver goes first into the lane beside him, and takes a smaller gap after 3 s and after 8 s.
* At the join to Murree Road the vehicles go in by turns. A rider on the ramp stops nobody.

```sh
node tools/pack_test.mjs                                   # numbers, joins, rider heights, land
node tools/town_test.mjs --isb --all --part=joins,ground   # rides over every crossing; --box=x0,z0,x1,z1 --share=1/3
node tools/town_test.mjs --isb --all --part=closed,edges   # the barriers; a rider close to each edge of the wide roads
node tools/town_traffic.mjs --isb --at=way/8891351/200     # vehicles; also "off its level"
BASE=... node tools/isb_shot.mjs --at=way/432454513/8      # pictures, one page start
BASE=... node tools/isb_rides.mjs --time=night             # whole ways with real keys, over a bridge and back to Murree Road
BASE=... node tools/isb_start.mjs                          # rides that begin beside or inside Islamabad
```

## Commercial Market Road

OpenStreetMap ways 229815097 and 233822661 run in opposite directions.
They already have separate lanes. The old map gave each a narrow pavement.
It left the centre to the land and the shop planner. The old secondary road
paint also put a white dash down the middle of each carriageway.

KartaView frames 2000080329 through 2000080569, 1 July 2024 at 07:10,
show a grey kerb, dusty blocks, exposed earth and an unmarked road.
Frame 2000080441 shows hexagons. Frame 2000080569 shows the opening
at way 304777481. Frame 2000080601 faces the side street, so it does
not establish the next stretch. No matching night view of the strip was seen.

`tools/map/town/market.py` uses the space enclosed by the existing roads.
It leaves the roundabout and the north turn clear. It also leaves two
openings at the shared map points on ways 304777481 and 23985575.
These are rideable gaps. They add no traffic route. The 10 m openings,
33 cm margin, 88 cm edging, 15 cm kerb, extent of the hexagons and
continuation north of the photos are estimates. Each `divider` entry
gives a walk index and either `edge` or `soil`. Plant inside the soil only.

Run `node tools/town_divider.mjs` for both lanes, the bed and the openings.

## Old city links

Run `python3 tools/map/town/old_city.py` once after `arch.py` with the December 2026 map.
This adds five bare streets. It keeps the existing Rawalpindi street numbers.
It splits two roads at three mapped junctions. Both halves keep the same way number.
No new house, shop, tree, stall or cable comes with a road.

* Bagh Sardaran Road starts at node 133. Way 25514978 runs 471 m to the fork.
  Follow ways 744781856 and 491118043 to Asghar Mall Road at node 72, 751 m from the start.
  The [Punjab list, page 31, point 8](https://pitb.gov.pk/system/files?file=PQ-SC-RWP-03OCT23.pdf#page=31) puts Chungi No. 4 within 1 m of that crossing.
  The return uses way 491118045 from node 391 to the fork. The map separates these two turns by 6 m.
* Pir Choa Chowk has four arms at two turns. On Imam Barra Road the signal is at OpenStreetMap node 287734092.
  Way 26269170 starts there and runs 471 m to Asghar Mall Road.
  Charpai Bazaar joins Imam Barra Road 20 m south at node 152. The signal is node 389 in the game.
  The name of the north-west road is absent from the map.

### Junction survey

Bearings are clockwise from north, looking out of the crossing. The road width excludes the walks.
The source is the OpenStreetMap survey of 24 December 2026. These roads have no width tags.
All widths are estimates from the road class or the space between mapped buildings.
The positions agree within 1 cm and the bearings within 0.2 degrees.

| Crossing | Arm | Way | Map degrees | Game degrees | Width m |
|---|---|---:|---:|---:|---:|
| Dingi Khoi | Raja Bazar | 23130966 | 102.5 | 102.4 | 7 |
| Dingi Khoi | Hamilton | 1020614430 | 273.8 | 273.9 | 7.5 |
| Dingi Khoi | North | 23013695 | 0.4 | 0.4 | 7 |
| Jamia start | Jamia Masjid | 836341712 | 58.3 | 58.3 | 6.5 |
| Jamia start | South | 23013695 | 180.4 | 180.5 | 7 |
| Jamia start | Tyre Bazaar | 23526315 | 239.8 | 239.8 | 7.5 |
| Jamia start | Bagh Sardaran | 25514978 | 342.8 | 342.8 | 7 |
| Banni | Circular | 23013908 | 145.6 | 145.6 | 7.5 |
| Banni | Saidpur | 23013762 | 348.4 | 348.4 | 7.9 |
| Banni | Jamia Masjid | 836341712 | 260.1 | 260.1 | 9 |
| Banni | Kohati | 263939308 | 82.6 | 82.7 | 8.5 |
| Pir Choa | North-west | 26269170 | 287.5 | 287.6 | 6.5 |
| Pir Choa | Charpai Bazaar | 26269176 | 130.4 | 130.4 | 2.6 |

At the north gate of Raja Bazaar the rider follows the short turn west to node 199.
The entrance to way 23013695 lies west of the walking street. The map has no straight road on the gate axis.
See [other named ways in the town area](TOWN-GAPS.md).

### Old city road groups

After `old_city.py`, apply each group once in order. Use the same local map source.
Group 1 connects Shah Allah Ditta Road, Lunda Bazar, the lane from Sarafa to Committee,
both parts of Kumhar Road and the two directions beyond Chungi No. 4.
The Committee crossing uses the existing road width. Other widths are estimates by road class.
Only shared map points make junctions. The index keeps the original street numbers.
The game loads the detailed curves and road surfaces with their cells.

```sh
node tools/map/town/city.mjs --expanded > "$CITY_SPACES"
python3 tools/map/town/new_roads.py 1 --city "$CITY_SPACES"
node tools/map/pack.mjs
node tools/map/check.mjs
node tools/map/town/check.mjs
node tools/map/town/old_city.mjs 227 23526301 263937153 254853652 256127044 256127045 491118043 491118047 491118045
node tools/closed_ways.mjs
```

For each later group use the current road heights from the city export.
Run the same checks. Give `old_city.mjs` the first new street and the way numbers in group order.
The numbers and ranges refer to the 24 December map.

| Group | First street | Extent |
|---|---:|---|
| 2 | 235 | Stephenson Road east of Railway Road, Holy Family to Fifth Road, Taimur Road |
| 3 | 241 | Fourth Road west of Commercial Market, Ratta Road, D.A.V. College Road and connecting lanes |
| 4 | 260 | Hilal Masjid, Baba Roda, Astabal, Street 1 and the links in Saddar, Chungi and Saidpur |
| 5 | 282 | The rest of way 23131119 from Holy Family Road across Saidpur Road, and Malik Asif Road |
| 6 | 284 | Road 6 west, Deputy Feroze Lane, 6th Rd St, Shafi St, Akalgarh Road, Jangalat Road and their links |
| 7 | 302 | Road 7, Road 6 east, Mahfooz from Haider Road and the west end of Kashmir Road |
| 8 | 314 | Safe Road, Lansdowne Road, Mandir Gali, Streets 1 to 4 and Gali 1 and 2 |
| 9 | 329 | Mall Road at Kashmir, Canning Road, Hilal Road, Uniacke Road and the turn at Sher Khan Road |
| 10 | 349 | Street 7, Street 1, Hikmat Khan, Peshawari, Paris, Baloch, Graveyard, Fourth B and Street 39 with their links |

Run `node tools/town_test.mjs --part=ends --all` to check the ground and the turn at each end.
Use the mapped direction for a one-way street. Ride both ways on a two-way street.
The short walks beside Taimur, Raja Khaliqdad and Baba Roda roads are estimates from the available space.


### Road cells in a build

The game loads one `.steps2.bin` file per town cell when the rider gets near it.
Each line starts with the distance from the previous end. The file stores changes in centimetres. The road and pavement share kerb points.
The source JSON stays available to the planner and as a fallback.
The game gets the road shapes, building outlines, edge numbers and floor counts.
Shop names and street furniture come from the saved town plan.
