# Murree Road map

The two rides start or end in Saddar. They continue through Faizabad to the north end of the mapped road.
The north ride covers 10,336 m. The south ride covers 10,364 m. The 230 map sections and shared files total 2,914,903 bytes before compression.

## Credit and data use

Keep **© OpenStreetMap contributors** visible in the game. Link it to [OpenStreetMap copyright](https://www.openstreetmap.org/copyright).
The combined map database is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Include the map and these notices with any distribution.

- OpenStreetMap supplied 8,394 roads, 1,079 building outlines and 2,397 places through Overpass on 24 December 2026.
- [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) supplied Pakistan tile 123102313. The file list gives 23 February 2026 as its upload date. Microsoft licenses the data under [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/). The agreement appears below.
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) supplied 18 Terrarium tiles at zoom 14. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. See the [terrain source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

## What comes from the map

| Source | Saved items |
| --- | ---: |
| OpenStreetMap carriageways | 2 |
| OpenStreetMap side roads | 1,093 ways in 1,595 parts |
| OpenStreetMap Metro | 1 track and 13 stations |
| OpenStreetMap public spaces and land use | 60 areas |
| OpenStreetMap stops, signals and landmarks | 123 points |
| OpenStreetMap buildings | 264 |
| Microsoft building outlines | 3,849 |
| Estimated buildings in gaps | 193 |
| Far houses behind them (`backs.json`, Microsoft outlines) | 1,556 |
| Shop, business and stop labels | 205, including 30 with Urdu text |

The main lines follow connected one-way roads. They include the Chandni Chowk flyover and the short IJP Road link at Faizabad. The roads below that flyover, below the Sixth Road flyover and beside the Committee Chowk underpass are second ways ([WAYS.md](WAYS.md)).
Each sample follows travel order at about 4 m intervals. The map smooths turns over about 9 m.
The Metro follows the mapped busway, including its turn west at Faizabad. At split platforms one mapped branch represents the deck.
The local station names resolve conflicting English labels at Waris Khan and Faizabad.
The map uses the closest track point for each station. Heading is clockwise from north in radians.

The map keeps buildings within 250 m of either carriageway. Larger outlines of at least 700 square metres can extend to 600 m.
OpenStreetMap takes priority. Duplicate and overlapping outlines drop out. A road can trim an outline if at least 64% remains.
The generator rounds corners to decimetres and simplifies small bends. Some Microsoft outlines join several buildings.
The map fills small frontage gaps near existing buildings or shops. It excludes mapped open land, graveyards, parks and station grounds from this step.
Unmapped open plots can still look built up. Thin coverage remains near the highway.

## What is estimated

- Main road width varies from 7 to 10.2 m with the gap between the carriageways. The map assumes two lanes below 9.3 m and three above. The tagged three-lane trunk sections have three lanes. Side roads use tagged widths and lane counts when present. Defaults range from 3.5 m for service roads to 3.25 m per lane on larger roads, with a minimum of 4 m on larger roads.
- The terrain grid uses 16 m spacing and a 144 m smoothing radius to reduce roof and tree effects. Heights are relative to 500 m above sea level. Bridge and tunnel tags determine the crossings. The main road rises or falls up to 6 m with smooth approaches over 190 m. The steepest main road grade is 5.52%. Side roads share heights at mapped joins. Their steepest grade is 5.99%.
- The Metro deck top starts 9.9 m above smoothed ground and rises over flyovers. Station length is 85 m. Pier spacing is 28 m. The file keeps this raised deck even beyond the ride where some busway sections have no bridge tag.
- Eight retained outlines have mapped floor counts. The rest use building type, size and road frontage. Typical buildings have two to five floors. A plaza can reach eight. Each floor adds 3.5 m.
- Names and Urdu spellings come from the map. A nearby building within 22 m receives the label. The front usually faces Murree Road. Clear side entrances use the closer edge. Labels can share one wall. Stops also keep their mapped point. Individual entrances, current occupancy and shop widths need a field check.

## Combined road and lake map

The counts above cover the original city. The combined map has 519 pieces. See [the lake notes](LAKE.md) for the extension.
After changing the combined map, run these commands from the project root.

```sh
node tools/map/pack.mjs
node tools/map/check.mjs
```

The first command rounds the reference heights in `terrain.bin` to 5 mm and fits the edges of both fine grids to them.
It writes these heights to `height.bin` as differences along each row, with the low bytes first.
Only the land within 64 m of a piece of the map, or of a 200 m square with town streets (`town/index.json`), is right in that file.
Run it again after town streets are added, then plan the town again (`life.mjs`). If not, the houses there stand too high or too low. The far hills at the lake come in `height_lake.bin`, together with the lake.
It also copies the bus stops to `bus.json`. The page shares its map with both workers.
The check compares every decoded height with the reference. It also checks the grid edges and the list of stops.

Run `bash tools/map/low.sh` after changing the full ground or city pictures. It needs ImageMagick.
Low quality uses 512 px ground pictures, 256 px wall tiles and a 2048 px sign sheet.
To test a packed copy, set BASE to the address of that copy. Run `flock /tmp/pindi-gpu.lock node tools/start.mjs`.
The test counts response body sizes through the Ride button. It uses a fresh phone browser at 4 Mbit/s with 100 ms delay.

## Far houses

`public/map/backs.json` (18 KB, 12 KB packed) holds the real houses out to 1000 m that a rider can see over the others.
Only outlines come from the source. The number of floors is a guess. Mosques come from OpenStreetMap; two of the three water towers were placed by eye.
Make it again after a change of the map: `node tools/map/backs.mjs --data=../.pindi-data`.

## Original city build

Use Python 3 with NumPy, Pillow and Shapely 2. Run from the repository root.
Keep the Overpass files in `../.pindi-data/osm/` and the terrain PNG files in `../.pindi-data/dem/`.
Use the cached `../.pindi-data/bldgs/window.gz` or regenerate it from the Microsoft tile in that folder.
The cache uses a local cut of the tile. Some coordinates arrived rounded to six decimal places.

```sh
# Only for a new source tile
python3 -I tools/map/prepare.py tile.gz

python3 -I tools/map/build.py
python3 -I tools/map/check.py
python3 -I tools/map/check_supports.py
python3 -I tools/map/preview.py
```

The Node check reads the saved files. It checks coverage, spacing, bends, slopes, junctions, polygons, buildings, deck clearance and file size.
The Python check also checks building overlaps. The preview writes `/tmp/pindi-plan.png` and `/tmp/pindi-sixth.png`.
Blue lines show the rides. Pink shows the Metro. Gold marks estimated buildings. Red marks buildings with labels.

## Metro placement

The deck follows the mapped track with shifts of up to 3 m toward the median. Its 450 support positions use the track length, including height changes.
Each entry of `supports` gives the shift along the track followed by one or two offsets across it, in metres.
The generator searches both sides for clear foundations. It prefers one flared column in the median. Two columns span the road at crossings.
The present map has 488 columns. There are 412 single supports and 38 two-column frames. The narrow flared shaft is 1.26 m wide. The map widens narrow medians over 72 m. Each carriageway gives up at most 0.7 m at its inner kerb.
These are estimated sites, not surveyed foundations.

Each station has an `access` list of entries with a signed offset, a start along the platform and half the stair width.
The 22 stairs have estimated lengths and a landing that connects to the platform.
The west stair at Saddar starts 7 m south of the station centre to clear Bank Road and its footbridge. I treat the overlapping machine-detected roof as part of that stair.
The `zones` list gives each foundation, beam, stair and landing a plan outline and height limits for city placement.

Run the checks below with the game on port 5200. Each normal run visits a section every 100 metres.
Use `--pairs` for contact checks across layers. Use `--pictures=/tmp/views` for views in both directions every 100 metres.
A positive result needs inspection. Merged meshes share names. A tree crown or road crossing can generate several reports.
The contact test cannot tell individual parts inside one merged mesh apart. Ground offsets are estimates.

```sh
flock /tmp/pindi-gpu.lock timeout 57 node tools/audit/sweep.mjs --metro --from=0 --to=10400
flock /tmp/pindi-gpu.lock timeout 57 node tools/audit/sweep.mjs --from=0 --to=600 --pairs
```

## Microsoft data agreement

~~~text
Community Data License Agreement - Permissive - Version 2.0

This is the Community Data License Agreement - Permissive, Version 2.0 (the "agreement"). Data Provider(s) and Data Recipient(s) agree as follows:

1. Provision of the Data

1.1. A Data Recipient may use, modify, and share the Data made available by Data Provider(s) under this agreement if that Data Recipient follows the terms of this agreement.

1.2. This agreement does not impose any restriction on a Data Recipient's use, modification, or sharing of any portions of the Data that are in the public domain or that may be used, modified, or shared under any other legal exception or limitation.

2. Conditions for Sharing Data

2.1. A Data Recipient may share Data, with or without modifications, so long as the Data Recipient makes available the text of this agreement with the shared Data.

3. No Restrictions on Results

3.1. This agreement does not impose any restriction or obligations with respect to the use, modification, or sharing of Results.

4. No Warranty; Limitation of Liability

4.1. All Data Recipients receive the Data subject to the following terms:

THE DATA IS PROVIDED ON AN "AS IS" BASIS, WITHOUT REPRESENTATIONS, WARRANTIES OR CONDITIONS OF ANY KIND, EITHER EXPRESS OR IMPLIED INCLUDING, WITHOUT LIMITATION, ANY WARRANTIES OR CONDITIONS OF TITLE, NON-INFRINGEMENT, MERCHANTABILITY OR FITNESS FOR A PARTICULAR PURPOSE.

NO DATA PROVIDER SHALL HAVE ANY LIABILITY FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING WITHOUT LIMITATION LOST PROFITS), HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE DATA OR RESULTS, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.

5. Definitions

5.1. "Data" means the material received by a Data Recipient under this agreement.

5.2. "Data Provider" means any person who is the source of Data provided under this agreement and in reliance on a Data Recipient's agreement to its terms.

5.3. "Data Recipient" means any person who receives Data directly or indirectly from a Data Provider and agrees to the terms of this agreement.

5.4. "Results" means any outcome obtained by computational analysis of Data, including for example machine learning models and models' insights.
~~~
