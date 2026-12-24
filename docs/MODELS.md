# Road models

Open /models.html?m=metrobus on the development server. Drag to orbit. Use the menu for other models.
Add &low for distant vehicles. Run this from the project root to check all four views per model.

    flock /tmp/pindi-gpu.lock node src/models/dev/sheet.mjs /tmp/models.png

Append space-separated model IDs for smaller sheets. Counts cover the model colour pass. Shadows cost extra.
MODELS entries have meta.width, height and length in metres, build(), and lod() for vehicles.
Sizes are estimates. The origin is on the ground. The front points along +Z.
Reuse geometry and materials when placing copies. Clone a light material before changing one vehicle.

## Metro

Add the group returned by buildMetro(metroJson, ctx) in src/models/metro.js to the scene once.
Track points and station positions give the deck height. Station headings run clockwise from north.
The deck uses one mesh per roughly 256 m of track. Pier spacing comes from the map.
The 9.44 m deck, 9 m rise, pier feet, station access and roof profile are estimates.
Supports follow the track centre. They do not check the ground or roads below.
Stations include stairs and a fixed escalator. The bus joint is fixed.
The viewer uses a sample bend for the viaduct. The station contains a parked bus.

I used [Dawn's bus photographs](https://www.dawn.com/news/1189458) and
[a station view](https://i.dawn.com/large/2023/09/6511fc272f1e7.jpg) for shape and colour.
The shared concrete uses [Poly Haven Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004)
under CC0. I reduced the colour, OpenGL normal and roughness maps to 512 px WebP.
Reference photos stay outside the game in ../.pindi-data/ref/models/.
## Traffic and the median

Use mehran, alto, corolla, city, bolan, ravi, hiace, cd70, cg125, qingqi, auto, bedford, coach or metrobus.
The cars share construction details. Wheelbase, size and trim approximate common versions.
These are original shapes. The truck paint and plates are invented. No vehicle has a maker logo.
Near versions have wheel_* parts. Turn each around local X. Bus wheels turn in axle pairs.
Light materials are headlights and taillights. Far versions combine everything in one draw.
The bikes have fixed riders. Seats, windscreens and trim suggest the inside. The buses have dark window backing.
Use lamp, fence, kerb and planter for the median. Both fence and kerb repeat every 4 m along Z.
I used the Murree Road street photograph in the city references for the shape of the pier, lamp and fence.
The double arm lamp stands about 11 m tall. I estimated the sizes of these objects.
