# Red Line on Jinnah Avenue

The Blue Area map is off. The current ride loads no extra files for this part.

The [CDA transit map](https://cda.gov.pk/public/Assets/pdf/Transit-Map-Islamabad-V-08.pdf)
and the [October 2026 stop list](https://pakstats.com/transit/islamabad/rlrt01) give the stop order.
The existing Metro track already goes west from Faizabad past IJP and Potohar.
The Red Line turns north along 9th Avenue, then east along Jinnah Avenue.
The new road map does not follow the entire 9th Avenue section.

## The part in this map

The 26 December 2026 OpenStreetMap extract gives the bus paths and the five platform outlines.
The line starts west of PIMS, crosses Faisal Avenue, passes the Blue Area and enters the cut towards Ataturk Avenue.
The section beyond the cut to Pak Secretariat is outside this model.
PIMS is beyond the west edge of the playable streets. It lets buses approach the bridge from the correct side.

| Station | OpenStreetMap building | Model length |
| --- | --- | ---: |
| PIMS | [707559479](https://www.openstreetmap.org/way/707559479) | 124 m |
| Stock Exchange | [707559477](https://www.openstreetmap.org/way/707559477) | 117 m |
| 7th Avenue | [707559476](https://www.openstreetmap.org/way/707559476) | 219 m |
| Shaheed-e-Millat | [707559475](https://www.openstreetmap.org/way/707559475) | 117 m |
| Parade Ground | [707559471](https://www.openstreetmap.org/way/707559471) | 117 m |

The [Islamabad Scene photo](https://www.islamabadscene.com/from-mini-bus-to-metro-bus-new-face-of-islamabads-public-transport/)
and [station view from above](https://commons.wikimedia.org/wiki/File:Metrobus_Station_Islamabad.jpg) show the red wave roof, glass screens and white steel.
The model uses this common shape at all five stops. The roof height, lift positions, piers and cut are estimates.
The model shows the platform entrances only. It does not model the pedestrian tunnels.
The running surface follows the game bridge heights. The two lanes follow a smoothed centre between the OSM lines.
At stations the buses run 4.15 m from the platform centre. 7th Avenue and the two eastern platforms move slightly north to clear the carriageway.
The 15 second stops, 13 m/s top speed and five buses each way are estimates.

## Integration

Use the 510-section road map. Earlier versions include way 1596765690 through the Shaheed-e-Millat bus lane.
Before opening Blue Area, check that this way is gone and the terrain leaves the cut open.
Use the shared sign painter and lamp settings from the ride.
Load the module once with Blue Area and call update once per frame with elapsed seconds and the rider position.

```js
const { createRedLine } = await import('./models/isb-red.js')
const red = createRedLine(ctx, await ctx.loadMap('isb/red'))
red.update(dt, ride.pos)
// When leaving the region
red.dispose()
```

Run the following from the project root with the local map extracts in ../.pindi-data/isb.
The generator reads green.json and map-*.json. The output stores metres along the avenue.
Each row contains height, offset towards the south side and distance from the centre to one bus lane.

```sh
../.pindi-play/tools/pq cpu python3 -I tools/map/isb/red.py
../.pindi-play/tools/pq cpu node tools/map/isb/red-check.mjs
```

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. See [ISB.md](ISB.md) for the road heights.
