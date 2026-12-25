# Town streets

Rebuild from the project root. Use Python 3 with Shapely 2 and NumPy.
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

## Circular Road

The first section follows OpenStreetMap way 23013908 to the shared Banni Chowk point.
The line uses the same projection as the main map. The existing 6.5 m mouth sets the width.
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
