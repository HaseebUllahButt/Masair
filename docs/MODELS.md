# Road models

Open /models.html?m=metrobus on the development server. Drag to orbit. Use the menu for other models.
Add &mid for middle distance or &low for distant vehicles. Run this from the project root to check all four views per model.

    node src/models/dev/check.mjs
    flock /tmp/pindi-gpu.lock node src/models/dev/sheet.mjs /tmp/models.png
    flock /tmp/pindi-gpu.lock node src/models/dev/sheet.mjs /tmp/middle.png --mid
    flock /tmp/pindi-gpu.lock node src/models/dev/sheet.mjs /tmp/distant.png --low

Append space-separated model IDs for smaller sheets. Distant sheets omit shadows. Counts cover the model colour pass. Shadows cost extra.
MODELS entries have meta.width, height and length in metres, build(), and mid() and lod() for vehicles.
Sizes are estimates. The origin is on the ground. The front points along +Z.
Reuse geometry and materials when placing copies. Use the lamp controls below when changing one vehicle.

## Metro

Add the group returned by buildMetro(metroJson, ctx) in src/models/metro.js to the scene once.
Track points and station positions give the deck height. Station headings run clockwise from north.
The deck uses one mesh per roughly 256 m of track. The map gives the target pier spacing. The builder adjusts it evenly so both ends have support.
The 9.44 m deck, 9 m sample rise, pier feet, station access and roof profile are estimates.
Supports follow the track centre. By default they use the map rise of 15 m. Set metroJson.rise or supply ctx.terrain.height(x,z) for other heights. They do not check the roads below.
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
The viewer combines clear glass with headlights and turn lights with taillights. All wheels share the body material.
Use setVehicleLights(group, {head, brake, indicator, hazard}) from vehicle.js for a standalone model.
Use ctx.time.lamps for head. Use 0 to 1 for brake and hazard. Set indicator to -1 for right or 1 for left.
For direct control, lampMaterials(group) exposes the same four named controls through emissiveIntensity.
The ride uses fleet() to separate glass, headlights, taillights, indicator_left and indicator_right before batching.
The fleet matches the base paint number in meta.paint. Both simpler versions use one draw.
The bikes have fixed riders. Seats, windscreens and trim suggest the inside. The buses have dark window backing.
Use lamp, fence, kerb and planter for the median. Both fence and kerb repeat every 4 m along Z.
I used the Murree Road street photograph in the city references for the shape of the pier, lamp and fence.
The double arm lamp stands about 11 m tall. I estimated the sizes of these objects.

## Landmarks and furniture

The map owner controls positions. These are reusable models. The viewer does not place anything on the route.
I estimated dimensions and used simple side and rear walls where only the front was visible.

| ID | What the photos support | What I estimated |
| --- | --- | --- |
| flashmans | Ochre hotel front, triangular detail and green awnings in [Dawn](https://i.dawn.com/primary/2018/06/5b1c36bbaf1a2.jpg) | Door spacing and sign lettering |
| stpauls | Red roof, grey tower, pointed windows in [this view](https://farm6.static.flickr.com/5090/5365189778_2c0e92e285_b.jpg) | Side chapel and entrance details |
| liaquat | Park entrance, iron fence and planted edge | I found no reliable exterior photo of Liaquat Hall. Its plain block and position are illustrative. |
| committee | [Tiled wall](https://i.dawn.com/large/2017/02/5894f1387b50a.jpg) and divided approach | I could not verify the portal face or opening size. Place it at the bottom of the ramp. |
| hospital | Blue bilingual entrance board, globe lamps and fence | This shows the public entrance only. The ward buildings are outside this model. |
| mall | Curved teal glazing in [two](https://media.zameen.com/thumbnails/18015269-800x600.jpeg) [property listings](https://media.zameen.com/thumbnails/32135270-800x600.jpeg) | I could not confirm the current signage or full footprint. |
| chandni | Pink flowers along the flyover edge | Use this repeating 8 m section on the mapped structure. |
| arid | [Gate photo](https://2.bp.blogspot.com/-YjqncA5TT2E/Usjhu5ahj3I/AAAAAAAABzI/0nlGlDUfFTQ/s1600/Arid%2BUnivercity%2Bpindi.jpg) shows two masonry piers and a red roof. | Bilingual board and wall widths |
| faizabad, gantry | Regional green direction signs | I found no clear recent view of the exact panels. The arrows and wording are examples. |
| signal, transformer, shelter | Photos of local road equipment and bus stops | Fixed green phase, wire paths and seat layout |

Use buildGantry([English, Urdu], [English, Urdu]) from street.js to change both destinations.
Labels use the browser's Arabic font. The viewer uses a low warm sun and a plain sky to check silhouettes.

## Viewer counts

I checked four views in Chromium on Intel Iris Xe. The viewer counts exclude shadows and the ground plane.
The map check also tests the origin, tyres, lights and mesh data.
It checks that some concrete reaches the terrain in each section. It does not test every stair or road crossing.

| Model | Draws | Near triangles | Middle | Far |
| --- | ---: | ---: | ---: | ---: |
| faizabad | 4 | 2732 |  |  |
| gantry | 4 | 2732 |  |  |
| signal | 3 | 3832 |  |  |
| shelter | 3 | 2522 |  |  |
| transformer | 2 | 5684 |  |  |
| flashmans | 4 | 5812 |  |  |
| stpauls | 2 | 4974 |  |  |
| liaquat | 4 | 6176 |  |  |
| committee | 2 | 1668 |  |  |
| hospital | 3 | 3110 |  |  |
| mall | 3 | 4994 |  |  |
| chandni | 2 | 2776 |  |  |
| arid | 3 | 2930 |  |  |
| bedford | 7 | 5620 | 856 | 148 |
| coach | 5 | 4252 | 436 | 148 |
| lamp | 2 | 1792 |  |  |
| kerb | 1 | 864 |  |  |
| fence | 2 | 2404 |  |  |
| planter | 1 | 2122 |  |  |
| mehran | 7 | 4056 | 480 | 148 |
| alto | 7 | 4144 | 480 | 148 |
| corolla | 7 | 4216 | 480 | 148 |
| city | 7 | 4216 | 480 | 148 |
| bolan | 7 | 4348 | 484 | 148 |
| ravi | 7 | 4000 | 524 | 148 |
| hiace | 7 | 4372 | 484 | 148 |
| cd70 | 5 | 5212 | 836 | 112 |
| cg125 | 5 | 5272 | 836 | 112 |
| qingqi | 6 | 5822 | 888 | 148 |
| auto | 6 | 4436 | 772 | 148 |
| pier | 1 | 640 |  |  |
| viaduct | 1 | 2912 |  |  |
| station | 6 | 11328 |  |  |
| metrobus | 6 | 5172 | 588 | 148 |

## Player bike and rider

Use buildHeroBike() and buildHeroRider() from src/models/hero.js.
These two groups face -Z to match the ride camera. Put both at the same ground point.
The tyres have a 0.305 m radius. Spin wheel_front and wheel_rear around local X.
Steer fork around Y. It carries the front wheel, lamp, both clocks, mirror_left and mirror_right.
The lamp has its own movable joint. Each mirror face can take a rear view material.
Turn needle_speed and needle_rev around local Z from +135 to -135 degrees.
The scales end at 140 km/h and 10,000 rpm.

JOINTS lists the 15 rigid parts. RIDING_POSE indexes them by name.
Each part has a parent, start and end coordinates, length, radius and estimated mass in kg.
The joint positions use metres in bike space. The rotations start at identity.
Each joint is a direct child of the rider. Move its start with the parent before applying its own rotation.
Hide suit for the saddle camera. Keep gloves visible for the forearms and fingers.
Build a fresh pair for each independent pose so the joint references stay separate.

I checked the side, front, rear and saddle views in warm light and bent the limbs in a separate pose.
The bike uses 8 draws and 18,984 triangles. The rider uses 2 draws and 14,904 triangles.
These counts exclude shadows. The test used the camera at [0, 1.55, 0.44] with a 68 degree view and 6 degrees down.
