# Islamabad streets

The 7th Avenue loop is open (`LOOP` in [isb-part.js](../src/town/isb-part.js)). The rest of Islamabad uses the existing road switches.
`public/map/isb/index.json` has its own street numbers and `active: false`.
Keep the old road on the Murree Road side of each opening. Replace matching side road pieces only when this map opens.
Use the [town file format](TOWN.md) and its 200 m cells.

## Distances

The 334 source ways cover 94.72 km of centre lines. Rows with both directions count each side of a divided road separately.

| Section | Length | What the map covers |
| --- | ---: | --- |
| Faizabad to Zero Point | 3.51 km northbound | From the end of the entry ramp to the change of name to Faisal Avenue |
| I-8 | 2.90 km on Mir Chakar Khan Road, both sides | Garden Avenue bridge and slips, Haji Abdullah Haroon, Sahabzada Abdul Qayyum, Nusrat Fateh Ali Khan and Tipu Sultan roads |
| Zero Point | 3.31 km on Srinagar Highway, both sides | Highway crossings, loops, ramps and the Khayaban-e-Suhrwardy link |
| Faisal Avenue | 4.35 km northbound | From Zero Point through the underpass to Faisal Mosque Road |
| Jinnah Avenue | 4.25 km eastbound | From the surface circle at Faisal Avenue across Blue Area and 7th Avenue to D-Chowk |
| Faisal Mosque Road | 1.63 km both sides | The approaches and turning circle by the mosque |

The two 4 m ramps meet the left kerb of the existing north route at 8734.804 m and 9277.879 m.
The first leads towards Islamabad. The second returns to Murree Road.
The return ramp tip follows the game ramp, about 5.4 cm from the original map line.
The map stops on source vertices beyond the selected turns. An end can mean that the road continues outside this map.
A mapped one-way rule describes the road layout. The map cannot confirm temporary barriers or permission to enter D-Chowk.

## 7th Avenue loop

The extension adds 13.35 km across 93 sections. The two sides of each road count separately.
The full list of ways is in [loop.py](../tools/map/isb/loop.py). The saved map lists them in `index.loopWays`.
The original 521 edges, 397 node positions, 330 cell names and street numbers keep their order.
The extension starts at edge 521. `LOOP` opens its through roads. Side streets and roads that lead out of the map stay closed.
From Jinnah Avenue eastbound there is no direct turn to 7th Avenue south. The way is D-Chowk, back to Fazlul Haq Road, and then 7th Avenue.
From 7th Avenue north the way to Jinnah Avenue goes by the U-turn on Fazlul Haq Road.
Feeder buses, tankers and loaded trucks stay off roads whose only way on is too narrow for them.
The two new highway pieces have negative way numbers so that the barriers can close each piece separately.
Keep the full road width across cell boundaries. The highway crosses corners of `4_-56` and `3_-54` even where the new centre lines miss them.
The map check follows each new lane to 10 cm inside both edges.

| Part | Length | Connection |
| --- | ---: | --- |
| Srinagar Highway east | 1,485 m | Node 226 to the east end, way `-1164110045` |
| Srinagar Highway west | 1,494 m | East end to node 227, way `-723381366` |
| 7th Avenue south | 1,604 m | Node 358 to the loop ramp, over bridge 1116368167 |
| 7th Avenue north | 1,605 m | South approach to node 353, over bridge 1116368168 |
| Highway ramps and links | 2,908 m | Four inner loops, four outer turns and the Khayaban links |
| Other streets | 4,259 m | Khayaban tunnel, sector slips, Khushal Khan Khattak bridges and short side streets |

From Zero Point use ramp 398067764 to go north. In the other direction use ramp 159360533 to go west.
The return from Jinnah Avenue uses D-Chowk, Fazlul Haq Road and slip 159355778.
The map shows no direct turn across the 11 m median between 159355771 and 159355778.
The first mapped crossing farther east is outside the selected turns.
The side streets in `loopEnds` stay closed. The switch in [isb-part.js](../src/town/isb-part.js) also closes ramps that lead out of the map.

The roads, lanes and direction tags come from the saved OpenStreetMap extracts. The eastern lake extract completes the edge of the junction.
The map uses three lanes on each 7th Avenue carriageway and four on each Srinagar carriageway where tagged.
Widths, missing lane counts, walk widths and the ends of the side streets are estimates.
The two Khushal Khan Khattak bridges carry the adjoining short approaches on the bridge level.
OpenStreetMap marks both Khayaban carriageways as tunnels. It does not give precise roof limits.
The 150 m strip adds 728 plots. Roof outlines come from OpenStreetMap and Microsoft. The new floor counts and tree types are estimates.
The land grid covers 316 pieces of 256 m each.

## Heights and separate roads

All heights use metres above the same 500 m reference as Murree Road. The files store them in centimetres.
These deck heights are estimates. Each pair leaves 7 m between driving surfaces, before allowing for the depth of the bridge.

| Crossing | Upper | Middle | Lower |
| --- | ---: | ---: | ---: |
| Garden Avenue over the Expressway | 30.5 | | 23.5 |
| Srinagar Highway over the Expressway | 46.5 | | 39.5 |
| Zero Point ramp over Khayaban-e-Suhrwardy | 47 | | 40 |
| Eastern loop crossings | 51 | | 44 |
| Jinnah Avenue, surface circle and Faisal Avenue | 64 | 57 | 50 |
| Jinnah Avenue and 7th Avenue | 73 | 66 | 59 |
| Khushal Khan Khattak Road above 7th Avenue | 62 | | 55 |
| 7th Avenue above Srinagar Highway | 49.5 | | 42.5 |
| 7th Avenue and its ramps above the Khayaban tunnel | 49.5 | | 42.5 |

* Both sides of Khayaban-e-Suhrwardy follow the same low surface under the curved Zero Point ramp.
  The median narrows to about 1.4 m. The two 0.9 m footpaths share one strip where they meet.
  The map uses 40 m above the game reference across this strip.
  The approach slopes of 5.3 and 5.8 percent are estimates from the road directions and the 7 m deck clearance.
* The index adds `structures` rows with the edge number, level and type. Types are `bridge`, `underpass` and `approach`.
  The map marks the 7th Avenue bore from the road names, bridge ends and through lines.
* At Garden Avenue, Faisal Avenue and 7th Avenue, eleven approaches keep the bridge or tunnel level beyond its mapped end.
  The two south approaches to the Faisal Avenue tunnel keep that level for about 70 m to clear the return ramp.
  Do not add a footpath inside these approaches. The outer ramp at 7th Avenue follows a lower slip for about 85 m.
  The other eight approaches use about 20 m.
  The west ramps at 7th Avenue share an estimated 5.8 percent slope along Jinnah Avenue.
  The east ramps stay flat at the end of the bridge.
  This keeps the rounded road ends clear of crossing traffic. The boundary positions are estimates.
  Sections 510 to 520 and the short link at section 382 use negative way numbers in `edge[15]`.
  These numbers let the loader keep levels separate. At 7th Avenue, both ramps after the short link stay on the bridge level.
  Use the absolute value for the source way. The split keeps all original road samples.
* Two arms of a fork share a surface until their outer edges separate.
  At the four Jinnah flyover forks, both arms stay at 64 m across the shared asphalt.
  The slip stays level for another 24 m along the road past the bridge end to clear the rounded kerb.
  East of the circle the source puts one slip only 8 m from the bridge centre line.
  Near the bridge the slip narrows on its inside edge to leave 25 cm for a wall.
  Use the saved asphalt outline for that edge. The index gives the full width beyond the wall.
  Elsewhere the map limits the height difference by comparing points at equal distances from the fork.
* A cell's optional `levels` rows give the array name, first position, number of shapes and level.
  All other shapes use level zero. Use the matching edge heights. A level number alone gives no height.
  Keep the surfaces separate where one road passes over another. Only a shared node allows a turn.
* The wider Mapzen grid extends the game terrain west towards the mosque. A 450 m blend joins the grids.
  The two Faizabad openings use the live ride heights. Other ramps use a slope limit of 6.6 percent.
  Bridges without another selected road beneath follow the local height profile.

## Sources and limits

Keep © OpenStreetMap contributors and the [Open Database License](https://www.openstreetmap.org/copyright) with this map.
[MAP.md](MAP.md) contains the credits for the game terrain and Microsoft building outlines.

* The local OpenStreetMap files cover Islamabad on 26 December 2026 and the lake and Murree Road on 24 December.
  The lines, turns, bridge tags, one-way rules and available lane counts come from these files.
  The map uses Faisal Avenue for the southbound stretch labelled Peshawar opposite the northbound Faisal Avenue.
  The [CDA project list](https://cda.gov.pk/public/cdaProjects) confirms the I-8 and Faisal Avenue projects.
  [ECIL](https://ecil.com/projects/details/Planning-Detailed-Engineering-Design-and-Construction-Supervision-of-Interchange-at-Zero-Point-Islamabad/1) describes the Zero Point loops.
* The extract gives five lanes on each side of the Expressway, four on Srinagar Highway and three on much of Faisal and Jinnah avenues.
  It gives no surveyed widths for the selected ways. Allow 3.25 m per lane and 4 m for a single lane on a ramp.
  Where counts are absent, assume three on main avenues, two on collectors and one on one-way slips.
  Smaller streets use the town gap and class rules. Untagged speeds, surfaces and walks are estimates.
* The plots follow mapped buildings and detected roofs near the roads. The town tool clips them to clear roads, open spaces and landmarks.
  Use mapped storeys first. See the floor sources below for exceptions and estimates.
  The data misses many roofs and does not identify all uses. Keep the mosque, Centaurus, ISE, Ufone, Saudi Pak and Pakistan Monument sites clear.
* Mapped grass and parks keep their way number. Grass with number zero estimates the median between opposite carriageways.
  The builder leaves the Jinnah Avenue bus corridor out of that estimate.
  The Shaheed-e-Millat station bus lane occupies the site of map way 1596765690.
  Leave 2 m around the five station outlines and 8 m across the eastern cut for Metro.
  The map reserves a strip from (1949, -13884) to (2062, -13956) in game metres.
  The final Metro line runs from (1954, -13884) to (2064, -13953). The nearest grass is 8.25 m from that line.
* The power extract of 26 December uses `tools/map/isb/power.ql` and the OpenStreetMap Overpass service.
  The arrays `supports` and `powerLines` give the source type and node number for each pole, and the way number for each wire.
  These are overhead routes only. The extract gives no clearance or sag. Omit a support if it would stand in a road.
  An empty cell does not prove the absence of wires.

## Saved checks

The town check found zero faults in 372 cells, 614 street sections, 475 nodes, two joins and 3,837 plots.
The largest compressed cell used less than 16 kB. The steepest grade was 6.6 percent.
The separate Islamabad check found zero faults. It checked the 64 crossings on separate levels, with at least 7 m between centre lines.
It also checked the 12 wire spans and seven supports against their map records.
The check compared 4,816 pairs of fork heights at 1 m intervals.
The largest difference was 0.30 m. All four Jinnah flyover forks matched within 1 cm.
The check compared 409 pairs of heights on ways 1232725834 and 307541278 where the median is at most 2.4 m wide.
Both sides matched to the centimetre.
The Red Line check found space for all 479 samples at five stations and between them.
Before the loop extension, the ground tests used the road surface helper’s working copy with the new heights.
They found zero faults across 67 changes of level, 1,749 road samples and 525,696 triangle sides.
The roadside test used ground.js version `1c7d5938`.
It found no steps on section 319 and two on the outer shoulder of section 315 near x = 64 m.
The previous map had 40 and 41 steps respectively in the same test.
The Faizabad ground stayed below the road at 7,954 points across both openings.
All 9,320 tree crowns in the first scenery file fit inside the saved green areas.
OpenStreetMap supplied 1,480 plots. Microsoft roof outlines supplied 2,357. The 2,150 pieces of open ground include 505 tree rows and 392 park sections.
The map has 3,057 house models, 398 flats models, 277 offices, 99 public buildings and six glass building plots.
Four plots have floor counts from map tags, two from photos and one from a building document. The other 3,830 counts are estimates.

The Jinnah Avenue check accounted for 246 building outlines within 150 m.
Of these, 184 have their own plots and 35 overlap existing mapped plots by at least half their area.
Another 21 are special sites or unfinished buildings. Six overlap platforms, places of worship, towers or parking.
The check counts outlines on both sides of the avenue. It cannot confirm each building on the ground.

These checks use the saved map only. They do not cover the future ride, traffic, load times or frame rates.

## Rebuild and check

Use the Python environment for the town tools with Shapely 2.2 and Pillow. Use the local source folders under `../.pindi-data`.
Keep the nine `isb/map-*.json` extracts, `isb/power.json`, both eastern lake tiles at longitude 73.085 and latitudes 33.691 and 33.717, `osm`, `bldgs` and `dem-far`.
Run the data tools from the project root on the laptop. The last step keeps the original cell order and hand cuts from aeb53f50.
Run the two Node checks on the committed map with the shared number check queue.

```sh
pq=../.pindi-play/tools/pq
mkdir -p shots/before
git archive aeb53f50 public/map/isb | tar -x -C shots/before
"$pq" cpu node tools/map/town/city.mjs --expanded > shots/isb-city.json
"$pq" cpu python3 -B tools/map/isb/make.py shots/isb-city.json
"$pq" cpu python3 -B tools/map/isb/bridge_walks.py
"$pq" cpu python3 -B tools/map/isb/roofs.py
"$pq" cpu python3 -B tools/map/isb/fill.py shots/isb-city.json
"$pq" cpu python3 -B tools/map/isb/finish.py shots/before/public/map/isb
"$pq" cpu python3 -B tools/map/isb/land.py
"$pq" cpu python3 -B tools/map/isb/check.py
WY_JOB="R16 ISBMAP merge" ../.pindi-play/tools/wy "$(git rev-parse HEAD)" bash -ec 'node tools/map/town/check.mjs --islamabad && node tools/map/isb/loop-check.mjs'
```

`bridge_walks.py` takes the footpaths of 7th Avenue off Jinnah Avenue, which crosses above them. Without it a kerb lies across the bridge road.

## Buildings and trees

Use the nearest 150 m on both sides of each street. Include a roof if any part reaches this distance.
The first pass covered I-8 and the Expressway to Zero Point in commit `2afb9e7`.
The full map adds the sector edges along Faisal and Jinnah avenues and the approach to Faisal Mosque.
It covers the edges facing these roads. It does not cover whole sectors.

Read [TOWN.md](TOWN.md) for the first nine plot fields.
Each plot adds the model kind, OpenStreetMap building number (zero for Microsoft) and floor source.
Choose `villa`, `flats`, `office`, `glass` or `government` for the model. Keep the separate land use field.
The floor source is `tag`, `photo`, `document` or `estimate`.
The index lists each `reservedSites` entry as a way number and use. Keep those sites clear for their own models.
These include places of worship, the dhaba, stations, petrol pumps, landmarks and the mausoleum near Faisal Mosque (838190456).

The CDA Facilitation Centre (1430855442) uses a government building. State Life Tower (1094064531) uses an 18-storey glass office building.
Service road 1157791810 divides ZTBL (158530805). The east tower and lower west office wing are estimates.
The source identifies a dental practice at 1596772827. The house shape and three floors are estimates.

* The [I-8 EOBI Plaza picture](https://www.zameen.com/Property/i_8_i_8_markaz_eobi_plaza_i8_markaz_islamabad-25990990-3445-4.html) shows a ground floor and three upper bands. Its map number is 558462746.
  [This I-8/2 house](https://www.zameen.com/Property/i_8_i_8_2_i_8_2__tarple_story_house_for_rent_near_shifa_hospital_near_school_near_park-27567806-3442-4.html) shows an upper balcony and gate.
  The house picture gives no address for an exact match.
* The [Beverly Centre picture](https://www.zameen.com/Property/islamabad_blue_area_blue_area_beverly_centre_720_sq_ft_lower_ground_floor_shop_is_available_for_rent-20829221-157-4.html) suggests five levels above the lower ground floor for way 23547040.
  The picture cuts off the top. None of these listings gives a confirmed picture date.
  The [OGDCL tender, page 7](https://ogdcl.com/sites/default/files/tender-file/1689820170929151955855.pdf#page=7) gives a ground floor and 16 upper floors for way 23511383.
* The map identifies the I-8 Markaz retail area, campuses and some flats.
  For missing counts, assume two or three floors on homes, four on flats and two or three on public buildings.
  Use four or six for most Blue Area offices and nine or ten for towers without counts.
  The roof size helps choose a model where use is unknown. A Microsoft outline can cover several homes.
  Give mapped buildings priority over detected roofs. Split plots at courtyards. Keep mapped parking and side roads open.
* Areas add a fourth field for `paper mulberry`, `eucalyptus`, `pine` or null. Tree kinds are estimates.
  The kind `tree_row` marks a narrow planting strip. Use grass without trees on clear lawns and keep pitches open.
  A zero map number means an estimated grass strip or tree row.
  The greenery excludes plots, roads, waterways, mapped busways and landmark sites.
  The [February 2024 aerial view](https://www.islamabadscene.com/pakistans-faisal-mosque-set-for-renovation-after-decades-with-support-from-saudi-arabia/) shows the wooded slope behind Faisal Mosque.
  Extend the view past 150 m there for the mapped woodland at the foot of the Margalla Hills.
* The December 26 Overpass query in `tools/map/isb/green.ql` supplies the extra green areas and clearance lines.
  Save its JSON result as `../.pindi-data/isb/green.json`.
  The Microsoft data comes from the two adjacent Pakistan tiles 123102313 and 123102311, listed on 23 February 2026.
  The tool keeps the local window only. The credits and licence are in [MAP.md](MAP.md).

## Red Line stops on Jinnah Avenue

The [PakBus timetable of 30 October 2026, published by PakStats](https://pakstats.com/transit/islamabad/rlrt01) lists stops 19 to 23 towards Pak Secretariat.
They are PIMS, Stock Exchange, Seventh Avenue, Shaheed e Millat and Parade Ground, in that order.
The boards use “7th Avenue” and “Shaheed-e-Millat” for the same stops. The buses to Saddar serve them in reverse order.
