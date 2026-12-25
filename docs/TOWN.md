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
