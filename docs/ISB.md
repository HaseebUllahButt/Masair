# Islamabad streets

The new streets are off. The current ride loads no Islamabad cells.
`public/map/isb/index.json` has its own street numbers and `active: false`.
Keep the old road on the Murree Road side of each opening. Replace matching side road pieces only when this map opens.
Use the [town file format](TOWN.md) and its 200 m cells.

## Distances

The 276 source ways cover 81.45 km of centre lines. Rows with both directions count each side of a divided road separately.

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

* The index adds `structures` rows with the edge number, level and type. Types are `bridge`, `underpass` and `approach`.
  The map marks the 7th Avenue bore from the road names, bridge ends and through lines.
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
  Heights use mapped storeys when present. Otherwise allow two storeys, or three for footprints above 230 square metres.
  The data misses many roofs and does not identify all uses. Keep the mosque, Centaurus, ISE, Ufone, Saudi Pak and Pakistan Monument sites clear.
* Mapped grass and parks keep their way number. Grass with number zero estimates the median between opposite carriageways.
  The builder leaves the Jinnah Avenue bus corridor out of that estimate.
* The power extract of 26 December uses `tools/map/isb/power.ql` and the OpenStreetMap Overpass service.
  The arrays `supports` and `powerLines` give the source type and node number for each pole, and the way number for each wire.
  These are overhead routes only. The extract gives no clearance or sag. Omit a support if it would stand in a road.
  An empty cell does not prove the absence of wires.

## Saved checks

The town check found zero faults in 227 cells, 513 street sections, 388 nodes, two joins and 402 plots.
The largest cell used 11,318 bytes after compression. The steepest grade was 6.6 percent.
The separate Islamabad check found zero faults. It checked the 48 crossings on separate levels, with at least 7 m between centre lines.
It also checked the 10 wire spans and six supports against their map records.
The plots include 199 OpenStreetMap outlines and 203 detected roofs. The 484 pieces of open ground include parks, pitches and medians.
These checks use the saved map only. They do not cover the future ride, traffic, load times or frame rates.

## Rebuild and check

Use the Python environment for the town tools with Shapely 2.2 and Pillow. Use the local source folders under `../.pindi-data`.
Keep the nine `isb/map-*.json` extracts, `isb/power.json`, the eastern lake tile, `osm`, `bldgs` and `dem-far`.
Run these from the project root on the laptop.

```sh
pq=../.pindi-play/tools/pq
mkdir -p shots
"$pq" cpu node tools/map/town/city.mjs --expanded > shots/isb-city.json
"$pq" cpu python3 -B tools/map/isb/make.py shots/isb-city.json
"$pq" cpu node tools/map/town/check.mjs --islamabad
"$pq" cpu python3 -B tools/map/isb/check.py
```
