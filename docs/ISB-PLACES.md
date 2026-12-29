# Islamabad landmarks

The [preview list](../src/landmarks/isb/places.js) contains seven models for five places.
They use the city material and the three distances in [CITY.md](CITY.md#new-landmarks-round-4).
The ride loads the two southern places only when the Islamabad pack opens.
The default ride leaves the pack off. The other five models stay in the viewer.

## Map and pictures

All coordinates below give the middle of the front in game metres, then the direction it faces, clockwise from north.
The outlines come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
For the mosque, the front includes the open court. The towers on Jinnah Avenue each have their own plot.

| Model | Front x, z, degrees | Width, depth, height in metres | Map records |
| --- | --- | --- | --- |
| Faisal Mosque | -2391.2, -14387.1, 76 | 136, 260, 90 | [Mosque and forecourt](https://www.openstreetmap.org/relation/12715128), minarets 248650054, 248650056, 248650061, 248650067 |
| Centaurus | -1383.3, -11898.3, 148.2 | 178, 75.5, 110 | [Mall](https://www.openstreetmap.org/way/472380415), towers 472380420, 472383522, 472383521 |
| Zero Point | 41.79, -10368, 148.55 | 104, 34, 16 | [North deck](https://www.openstreetmap.org/way/25497666) and [south deck](https://www.openstreetmap.org/way/129195493) |
| Ufone Tower | -700.5, -12312.5, 148 | 33.9, 63.1, 113.3 | [Tower](https://www.openstreetmap.org/way/556429377) |
| ISE Tower | -655.4, -12340.8, 147.4 | 39.7, 65.2, 76.2 | [Stock exchange](https://www.openstreetmap.org/way/556429376) |
| Saudi Pak Tower | -122.9, -12668.8, 147.1 | 31, 73.8, 72 | [Tower](https://www.openstreetmap.org/way/23520214) |
| Shaheed-e-Millat Secretariat | 1501.4, -13670.5, 148.2 | 46.7, 47.4, 69 | [Outline](https://www.openstreetmap.org/way/23511360) |
| State Life Tower | -33.7, -12704, 148.2 | 42, 46, 75 | [Plot](https://www.openstreetmap.org/way/1094064531) |
| OGDCL House | 1374.05, -13592.4, 148.8 | 50.2, 46.2, 68 | [Outline](https://www.openstreetmap.org/way/23511383) |
| Fortune Plaza with Savour Foods | -152.4, -12525.5, 328.1 | 39.4, 21.2, 23.2 | [Building](https://www.openstreetmap.org/way/564698830), [restaurant](https://www.openstreetmap.org/node/1732632465) |
| Pakistan Monument | 332.85, -10311.15, 128 | 58, 58, 18.1 | [Petal](https://www.openstreetmap.org/way/472047468), 472047469, 472047471, 721098565 and entrance walk 472047455 |

### Faisal Mosque

The [April 2026 view](https://dunyanews.tv/en/DiscoverPakistan/945531-faisal-mosque%3A-a-timeless-masterpiece-of-islamic-architecture-in-islamabad) shows the white folded roof, four needles, square basin, stairs and covered walks.
The minarets stand about 93 m apart on the map. Their map height is 90 m.
The model uses the middle of the four towers for the hall and the mapped fountain for the pool.
The court ends inside the outer grounds. The roof folds, screen spacing, stairs, lamps and water jets are estimates.

### Centaurus and Blue Area

The [July 2025 views](https://chakorventures.com/towers-in-islamabad/) show the three striped towers, round glass ends, silver caps, wave roof and warm stone panels.
The mall follows the mapped site. Tower spacing and the slope of each cap are visual estimates.
The hotel end follows a [view from the east](https://www.mapquest.com/pk/islamabad-capital-territory/movenpick-centaurus-islamabad-776339913).
The same July article shows the blue stock exchange front and red entrance beside Ufone Tower.
The [orange panels](https://towers.pk/islamabad/ufone-tower/) come from a 2023 picture. The advertising changes.
[Saudi Pak Tower](https://ittehad.com.pk/project/pak-saudi-tower/) has pale stone corners, dark slits, blue lines, pointed arches and a stepped roof.
The model uses published [tower heights](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Islamabad) and the July article as estimates.
The map gives outlines and some floor counts. The roof curves, exact floor heights, rear walls and lit offices are estimates.

Whole office floors light up in cool white. The hotel and flats use groups of warm windows.

### Four more addresses on Jinnah Avenue

[avenue.js](../src/landmarks/isb/avenue.js) lists them. Each stands where the map has a plain block; `clears` gives the width and depth in which `blocks()` leaves that block out.
`node tools/isb_place.mjs` checks their weight and size, and that one plain block makes way for each. The head of each file says what the photos show and what is estimated.
Visitors' photos on Google Maps (looked at in December 2026) show the Secretariat (August 2020), all sides but the back of State Life Tower, the north west of OGDCL House, and the fronts of Fortune Plaza.
A [view along the avenue](https://commons.wikimedia.org/wiki/File:City_Boulevard_(Islamabad,_Pakistan).jpg) of 2005 shows OGDCL House from the east. Tender papers of the two owners give 18 and 16 floors above the ground floor.
A [photo of May 2016](https://commons.wikimedia.org/wiki/File:Blue_Area,_Islamabad.png) and the one of 2005 show chir pines on the strip before OGDCL House. The satellite view of December 2026 still shows the trees, thickest on its east side. `trees` in ogdcl.js lists 58 pines and 16 broad trees among them; number, spots and sizes are estimates.
The flags on the lamp posts in 2005 belong to an event. The posts are bare in 2016 and [May 2021](https://commons.wikimedia.org/wiki/File:Blue_Area_Skyline.jpg), so the game has none.
The names are block letters ([letters.js](../src/landmarks/isb/letters.js)), so they need no room on the sign sheet. Emblems, adverts and a second brand are left out.

### Zero Point and Shakarparian

The [monument at Zero Point](https://www.thenews.com.pk/tns/detail/982059-a-hopeful-future) is the Pakistan Monument on the hill.
It appears once. The flyover model covers the two central spans. The street map supplies the approaches, loops and road surfaces.
Use base y 39.5 and deck y 46.5 from the Islamabad map. Leave both ends open.
The yellow rails, concrete edges and chevrons follow a [September 2024 picture](https://www.app.com.pk/photos-section/workers-busy-paint-the-bridge-at-zero-point-in-the-federal-capital/).
The coloured lamps follow a [December 2025 picture](https://www.app.com.pk/photos-section/an-attractive-view-of-lights-under-bridge-at-zero-point-in-federal-capital/).
Pier spacing, girder depth and the position of each light are estimates.

The monument opens to the southeast. It has four high shells, three short points, warm inner faces, a silver crescent and a dark basin.
The [height](https://trek.pk/places/pakistan-monument) is an estimate. The model simplifies the [interior relief](https://www.booked.ai/attractions/exploring-pakistan-monument-and-museum) for the distant view.
The curves, smaller petals and light colours are estimates.

## Street models

[streets.js](../src/landmarks/isb/streets.js) draws into one city block. It reuses the city textures and sign sheet.
The models share the existing city material. They do not place themselves.

1. Choose the model from `plot[9]`. Use `green` only in a clear part of a park or grass strip.
   For `tree`, pass `area[3]` as `paper mulberry`, `pine`, `eucalyptus` or null for a mix.
   Reserve separate sites for `petrol` and `metro`. Do not place a second platform at a mapped Red Line station.
2. Fit a rectangle inside the actual plot. Set the frame at the centre of its street edge.
   Width runs left to right. Depth runs back from zero. Use metres.
   `KINDS` gives the size and floor limits. A smaller plot stays empty. A larger plot uses the maximum size.
3. Call `drawPlot(F, { kind, width, depth, floors, seed, sides, tree, sheet }, lod)`.
   Pass the existing `openSheet` result in `sheet` or `F.signs` for shop text. Use the same sheet for the whole block.
   Only the generic groups supply boards. The choice of shop is an estimate.
   Use the same seed at distances 0, 1 and 2 for near, middle and far.
   Set `sides.l` and `sides.r` for neighbours that touch. Those walls have no windows.
4. Pass the same options to `solids(options)` for collision boxes.
   Each `box` gives left, right, back and front. Heights `y0` and `y1` start at ground level.
   The boxes cover the main obstacles. They leave the space under a canopy and between columns open.
5. Call `extras(options)` once per plot. Feed its `things`, `people`, `trees` and `lights` to the shared city lists.
   The format matches [landmarks](CITY.md#new-landmarks-round-4). Include the vehicle and tree footprints from `sizes.js` in the space check.
   The plot mesh has the hedge and wall. The city owns the parked car, tree trunks and crowns.

### Street details

The shop walk uses one board over each shop and more on two or three upper floors.
Shops share the city wall pictures. Offices have different blinds, curtains and unlit floors.
Air coolers, drips and hanging wires only appear close up. The glass office accepts up to 18 floors.

The house fronts have a stone frame, tile bands, brick arches, a wood sunshade or a projecting window.
A car needs a driveway over 3.4 m wide and at least 5.52 m deep. Its gate stands open.
The wall hides the lower hedge. The roof uses the same water tank as the other city houses.

The green strip uses lake road shrubs and rows of street trees.
On the narrow tree strips the bushes stand between the trunks.
The woods use the same trunks and leaf sprays as the city trees. Two thirds have broad crowns.
The tall trees mix eucalyptus and pine shapes. Ashoka trees stand inside garden walls.
The petrol station has a dark canopy with white lights. Its two price rows are examples.
Two cars and two attendants fit beside the outer pumps.

### Picture sources and estimates

Building depths, floor heights, colours, rear walls and tree sizes are estimates.
The models represent local building types. They do not identify individual businesses or give verified floor counts.

- [AA Plaza](https://www.zameen.com/Property/islamabad_jinnah_avenue_office_for_rent_in_blue_area_aa_plaza_islamabad-8619151-1709-4.html) shows the upper offices and shops. The model has a covered walk and several rows of signs.
- [Jinnah Avenue](https://chakorventures.com/projects/citadel-7-corporate-tower-in-islamabad/) shows modern glass fronts. The model varies the glass tint and the side of the service shaft.
- The [Secretariat](https://tribune.com.pk/story/2134041/panel-proposes-100-pay-rise-secretariat-employees) gives the pale walls and rows of openings. The fence, gate and arches use estimated sizes.
- An [I-8/2 house](https://www.zameen.com/Property/i_8_i_8_2_i_8_2__tarple_story_house_for_rent_near_shifa_hospital_near_school_near_park-27567806-3442-4.html) gives the gate, wall and balcony. The flats use [I-16 apartments](https://www.zameen.com/Property/islamabad_i-16_3_bed_b_type_pha_apartment_on_ground_floor_for_sale-52755471-449-1.html) as an example for I-8.
- The [petrol station](https://www.thenews.com.pk/print/1307079-petrol-diesel-prices-cut-by-rs2-per-litre-each) gives the canopy and pump colours. The number and spacing of pumps depend on the site.
- The [Metro entrance](https://tribune.com.pk/story/871209/metro-bus-service-centre-will-pay-more-in-subsidy-get-less-from-revenue) gives the red and white trim. Roof shape and door spacing are estimates.
- The [tree strips](https://www.zameen.com/area-guides/islamabad/jinnah-avenue-1709/) guide the spacing. Species on each site are estimates.

## Checks

The private photo list is in `../.pindi-data/ref/isb-places/sources.md`. Dates refer to publication or upload unless a photo has its own date.
The first comparison sheet is in `shots/lead/isb/islamabad.jpg` in the main checkout.
Use `shots/lead/isb/streets.jpg` for the revised towers and the first street models.
Use `shots/lead/isb/street-detail.jpg` for the latest shop fronts, houses, green strip and petrol station.
See `../.pindi-data/ref/isb-streets/sources.md` for picture dates. Several house and office pictures have no date.

All 21 pairs of site outlines are separate. Both spans follow the deck ends in the new map.
The closest pier leaves at least 0.33 m to the mapped traffic lanes. The deck surface is 7 m above the lower road.
The flyover model leaves room below for those lanes. The preview adds flat asphalt on top to stand in for the two road surfaces.

Each form fits its site and has night lighting. Triangle counts include the smallest details.

| Place | Near | Middle | Far |
| --- | ---: | ---: | ---: |
| Faisal Mosque | 9,016 | 2,186 | 328 |
| Centaurus | 18,424 | 2,266 | 266 |
| Zero Point | 5,800 | 2,576 | 312 |
| Ufone Tower | 4,456 | 864 | 244 |
| ISE Tower | 6,996 | 1,488 | 118 |
| Saudi Pak Tower | 1,998 | 1,998 | 210 |
| Pakistan Monument | 8,076 | 1,348 | 398 |

The first viewer test drew all seven models in daylight and at night.
It also checked rear and far views with the standard viewer light.

The first street test used the game sky, shadows, night light and final colour pass in `models.html`.
It drew Centaurus, Ufone, ISE and the eight street types on sample sites in one page.
The detailed street preview used one daylight start and one night start for nine views.
It checked the shop walk, five house fronts, the planted strip and the petrol station.
The large wood view used 676,353 triangles including shadows. The other views used at most 52 draws and 87,900 triangles.
Those preview tests did not measure a ride, phone downloads or frame times.

The table gives the largest triangle counts from 30 layouts per type and the map samples.
It includes bushes and the smallest details. The city draws cars, trees and people separately.
On map `ee79fef`, all 3,109 building plots had a supported kind and floor count.
The test tried a centred rectangle, a square inside the largest circle, then the minimum size at several points.
It found room on 2,544 building plots and 404 of the 405 tree strips. It skipped the rest.
The two parts of ZTBL fit on opposite sides of the service road.
These were tests of the earlier map. The city still has to check the street edge, ground and nearby objects.

The checks covered small and large plots, collision boxes, repeat draws and all corner positions.
The space checks used the full car size and tree crown width.

| Street model | Near | Middle | Far |
| --- | ---: | ---: | ---: |
| Villa | 1,819 | 304 | 24 |
| Flats | 1,380 | 278 | 24 |
| Office and shops | 2,154 | 276 | 14 |
| Glass office | 398 | 198 | 24 |
| Government | 1,480 | 172 | 14 |
| Petrol station | 892 | 278 | 40 |
| Metro | 878 | 118 | 32 |
| Green strip | 2,442 | 312 | 2 |


## Faizabad to Zero Point

Use `?isb=1` to test the first section, including I-8. The town opens it within 2 km.
The two Zero Point spans face the mapped roads and stand at deck level 46.5 m.
The street supplies the asphalt. The Pakistan Monument stands on the hill to the east.

Run `python3 tools/map/isb/scenery.py` after the map cells change. Use Shapely 2.1 or later.
It reads cell rows from -56 southwards. It writes `public/map/isb/scenery.json`.
Each line gives a 64 m block as `[column, row, houses, trees, posts, paths, beds, life]`. Empty lists at the end can be absent.

* A house gives `[frontX, frontZ, angle, width, depth, kind, floors, sector]`. Distances use cm.
  The optional sector number selects the details for I-8 (1), Markaz shops (2) or Zero Point (3).
  The right vector is `[cos(angle), sin(angle)]` in the x,z plane. The angle uses radians.
  The nearest road sets the front. Each rectangle fits entirely inside its mapped outline.
  The first section fits 1,543 buildings on Islamabad plots and 16 on four Pindi sites.
  The search found no fit for 281 narrow or clipped plots.
* A tree gives `[x, z, radius, shape]` in cm. Shapes 0, 1 and 2 mean broad, eucalyptus and pine.
  The estimated positions keep each crown inside the planted area and clear of holes.
  The 9,557 trees include 6,494 broad crowns, 2,368 eucalyptus and 695 pines. Tree rows and species are estimates.
  The central strips have low shrubs where the road edges leave room. The planting stops at turns.
* A post gives `[x, z, angle, height, sign]`. The base uses cm and the height uses metres.
  The arm points along `[cos(angle), sin(angle)]`. Zero means a white lamp. Numbers 1 to 4 select bilingual road signs.
  The 1,150 lamp sites and five sign sites are estimates. The arrows and words follow the roads in the map.
  Service roads use the city mast or the Saddar post. The Expressway uses a taller pole with a longer arm.
  The game draws their light pools with the same night pass as Pindi.
* Each of the 1,173 path sections gives the left and right edge points at the start, then at the end, in cm.
  These estimated sections follow the outer verge of the Expressway. The town supplies the existing sector footpaths.
* Each bed gives `[x, z, radius]` in cm for one low shrub. The radius includes the leaves.
  The generator checks paving, walks, lamps, plots, wires and other plants before it adds a shrub.
* Each entry in `life` gives `[type, x, z, angle]` in cm and radians.
  The types are person, path, bike, car, fruit, markaz and flowers. The first two use different surface heights.
  The generator uses the same local OpenStreetMap extracts as `tools/map/isb/fill.py`. Run from the project root with NumPy and Shapely 2.1.

The worker reads this file and samples the same street and land heights as the ground.
It sends up to two blocks at a time to the city. Only one form of a block shows at once.
A previous form stays visible until the new one is ready. Only the close form stops a fall.
The city also draws the parked cars, garden trees and light pools.
Within 128 m of a planted block the city draws the trees with the same leaf material as Saddar.
The two close forms use the same tree list. The far form replaces it with low detail sprays.
The closest form adds grass blades below the bushes. Pine is number 7 in the city tree list.
Until the city registers pine, the tree list uses eucalyptus in those slots.
Run `../.pindi-play/tools/pq cpu node tools/isb_scenery.mjs` to check each form on both settings.

### First ride check

The sheet `shots/lead/isb/isb-ride.jpg` shows Faizabad, the Expressway slip, two I-8 streets and Zero Point.
The test used the game with loader `8e3fc3b` and the city group from `b4ad1dd`.
The shared group receives the blocks through `city.guest`. Both changes must be present to see the models.

One page at 1920 by 1080 on medium showed the five views at night and in evening sunlight.
The start near Saddar made no Islamabad map requests. At Faizabad the test also hid the Pindi buildings for one frame.
The largest sample used 582,703 triangles. On the slip, 120 moving frames averaged 60 frames per second.
The slowest took 17.9 ms. The sample covered about 65 m. It did not test the full road or a phone.

### Tree and lighting check

The sheet `shots/lead/isb/isb-light.jpg` shows the same five sites from the correct carriageways.
The old ramp and Mir Chakar Khan Road views faced against the traffic. The new camera follows the direction of each mapped way.
The test used loader `78049c9`, the city guest calls and the pine registration in `8e1f8be`.
It also checked one more Expressway view. One page showed all six sites by day and at night at 1920 by 1080 on medium.

The test found no intersections among 13,192 house outlines, crown circles, post bases and path sections.
All three forms of 1,164 blocks passed on PC and phone settings. These are geometry checks.
The sampled ride used at most 702,278 triangles. Shared city trees used up to 131,516 triangles in the main view.
On the I-8 slip, 120 moving frames averaged 60 frames per second. The slowest took 24.1 ms.
This sample covers about 65 m on a laptop. It does not measure the full road or a phone.

### Outbound Faizabad ramp

The Islamabad pack replaces the large clumps beside way 5191348. The base map keeps the old crowns. Both maps leave the two false house sites clear.
The reference for the gaps and mixed tree cover is the 6 September 2025 overhead view in
`../.pindi-data/ref/sides/r8_faiz.jpg`. The Expressway view in
`../.pindi-data/ref/city/wm_Faizabad_interchange_from_Islamabad_expressway.jpg`
shows olive grass and bare, dusty ground. Its date is unknown.
The tree species, individual roots, litter, chevrons and wording and positions of the direction signs are estimates.

Regenerate after changes to the bank, roads or plots. Run these from the project root with Shapely 2.

```sh
mkdir -p shots
../.pindi-play/tools/pq cpu node tools/map/town/city.mjs --expanded > shots/city.json
../.pindi-play/tools/pq cpu python3 tools/map/isb/scenery.py
../.pindi-play/tools/pq cpu node tools/map/isb/ramp.mjs
../.pindi-play/tools/pq cpu python3 tools/map/isb/ramp.py
../.pindi-play/tools/pq cpu node tools/isb_scenery.mjs
```

The generator reads the same ground triangles as the ride. It checks each footprint against both road meshes,
the mapped roads and walks, existing plots, crowns, posts and the other new objects.
Each row in `public/map/isb/ramp.json` has x and z in cm, elevation in mm and a type number.
Types 0 to 2 and 10 add the crown radius in cm. Type 10 is kachnar. Types 3 and 4 add heading in radians and the sign number.
Types 5 to 9 add the slope in mm per metre for x and z.

The first geometry check covered 1,500 ramp objects and all three forms of 1,164 blocks on PC and phone settings.
Both city overlap checks passed. With the map off, the old crowns stay in the plan.
Opening the pack before or after planning gave the same result in the test.
The six pairs in `shots/lead/isb/ramp.jpg` show 46, 128, 224, 326, 402 and 480 m along the ramp.
One medium PC page showed the six views in evening sun and at night. The largest sample used 642,224 triangles.

### Ramp banks and pole clearance

Esri World Imagery shows tree cover on both sides of the bend at (1863.66, -7369.53) and (1883.90, -7391.46).
The saved OpenStreetMap extracts show no building there. The two houses were Pindi background models.
The reference and its address are in `shots/lead/isb/ramp-ref/`. The image date is unknown.
The rider now passes a forked kachnar, paper mulberry, shisham, eucalyptus and chir pine along the ramp.
The species, flowers, worn patches and individual bushes are estimates.
The ground uses a mix of dry olive and greener grass. The shoulders and gaps show the dust below.
The two concrete power poles and their wire ends move together when the pack opens.
The 7.1 m lamps on the ramp have a separate reserve for the whole arm.

The return ramp follows way 23012258. The reference in `shots/lead/isb/ramp-ref/merge.jpg`
shows thicker cover north of the road and short grass on the side of the loop.
The pack leaves out the generated houses, shops and brick walls beside this ramp.
Buildings on streets beyond the cleared strip still show in the distance.

The six pairs in `shots/lead/isb/ramp2.jpg` use the same points as the first sheet.
Four pairs in `shots/lead/isb/return.jpg` show 100, 200, 237 and 260 m on the return ramp.
One medium PC page gave 20 views. The highest count was 697,009 triangles.
The average grass mix was 73 percent on the sampled 18,720 square metres of outbound verge.
This measures the blend on the terrain triangles. The light and texture also affect the visible colour.
The lowest point on either moved wire was 5.45 m above the local ramp height.
The chir pine fits the existing reserve. Its near and far forms use 2,264 and 134 triangles.
All 1,897 ramp objects passed the clearance check. The 26 pole bases stand at least 2.32 m from a road or walk.

### Faizabad, the Expressway and I-8

The survey covers both directions from Faizabad to Zero Point and the I-8 streets.
The 60 stops include 400 m intervals on the long roads and extra views of ramps, turns and bridge ends.
The day and night pictures use the same road positions. Traffic changes between runs.
The lists and logs are in `shots/lead/isb/route/`. The ten comparisons are in `shots/lead/isb/verges.jpg`.

* At Faizabad, the kachnar has six branches with separate leaf groups.
  Darker road shoulders reduce the yellow reflection in the headlights.
* The Expressway and I-8 have 236 more broad trees. The centre strips have 893 shrubs.
  Another 1,344 shrubs follow the walks. The Garden Avenue ramps have more space between lamp bases and paving.
* The rider sees shops around the corners at I-8 Markaz and windows on the ends of the flats.
  The verge on Tipu Sultan Road continues the park grass. Road heights and paths stay the same.
* The overhead view shows rows of separate roofs on Haji Abdullah Haroon Road.
  With Islamabad open, 16 homes use the local land height inside four old background plots.
  The base game keeps the four original blocks.

The references and their dates are in `../.pindi-data/ref/isb-verges/sources.md`.
They show the road sections and local types of building. They do not cover every camera position.
The house divisions, floors, shop fronts and individual plants are estimates.

The first survey saved 120 pictures. One job stopped after it saved and logged its last picture.
The second survey checked 20 sites again by day and at night. All 40 views completed on one page.
The largest of those views used 767,437 triangles. The highest draw count was 136.
These samples used the medium PC setting at 1120 by 630. They do not measure frame times.
The geometry check covered 1,165 blocks at three distances on PC and phone settings.
It checked all 2,237 new shrubs, 1,897 ramp objects and both orders of loading the two maps.

### I-8 homes, Markaz and the first 600 m around Zero Point

The I-8/2 gate photo and the Kachnar Park house show steel gates, covered parking, roof tanks and narrow gardens.
The overhead view on Haroon Road shows dark rows of solar panels. The plaza and Markaz pictures show signs on several floors.
See `../.pindi-data/ref/isb-streets/sources.md` and `../.pindi-data/ref/isb-verges/sources.md`.
The local map put all 16 shop and food points inside office plots in the first section. None fell inside a flat block.
The ground floor shops therefore stay on the commercial plots. The flats have balconies and washing.
The models estimate the house finishes, equipment, signs, flowers, parked vehicles and people.

The I-8 pass covers Haji Abdullah Haroon Road, Mir Chakar Khan Road and Tipu Sultan Road.
It adds 338 people on the walks, four fruit carts with sellers, 134 parked bikes, 63 parked cars and six Markaz signs.
At Zero Point the open paths have 21 people. The approaches have 367 groups of flowering bushes.
The interchange and the closed roads have no parked vehicles or stalls from this pass.
The house details cover 292 villas and 46 blocks of flats across both areas. Small plots omit the side garden or porch.

The 933 new sites cleared the Pindi plan and the mapped asphalt.
The closest edge of a parked vehicle site or cart site was 11 m from a junction.
All three model distances passed the block check on PC and phone settings.
The sheet in `shots/lead/isb/life.jpg` compares ten places. Traffic changes between pictures.
The final 40 medium PC views at 1120 by 630 used at most 858,055 triangles and 125 draws.
The check covered both light settings at each of 20 positions. It did not measure phone frame times.

## Blue Area and the road to Faisal Mosque

The first ride keeps its own plan. `BLUE` and `MOSQUE` in `src/town/isb-part.js` open the next sections.
Use `?isb=all` only to inspect the complete map without road closures.
The second plan covers Faisal Avenue from Zero Point to the flyover and Jinnah Avenue to D-Chowk.
It uses the existing Margalla Hills, terrain and city lighting. The towers keep their floor bands out to 710 m on PC.
The mall and three named towers stand on the four sites in `make.reserves()`.
The [Red Line](RED.md) supplies five stations, glass screens, barriers and moving buses. PIMS is west of the turn.

Run these checks from the project root. Use the Python environment for the Islamabad map.

1. Run `../.pindi-play/tools/pq cpu python3 -B tools/map/isb/blue.py` after the first scenery plan.
2. Run `../.pindi-play/tools/pq cpu node tools/isb_scenery.mjs` to check all plans and all three model distances.
3. Run `../.pindi-play/tools/pq cpu node tools/map/isb/red-check.mjs` for the platforms and bus clearance.

The two files `map/isb/blue.json` and `map/isb/mosque.json` use the same 64 m blocks as the first section.
Sector 4 extends the signs and lit offices around the end walls. Shared city models supply cars, people and trees.
The mosque has a raised marble court with small groups of visitors. The road ends at the turn before the grounds.

The planner checks each footprint against the asphalt, footpaths, mapped roofs and service lanes.
It keeps a strip of 8.2 m clear on each side of the busway centre. Only parking bays can use the mapped car parks.
It checks the base of a lamp or sign against the road edge. It also checks the arm against nearby objects.
The planner leaves 1 m beside the asphalt, 12 m at barriers and 11 m between junctions and parked vehicles.
Run the planner again after changes to the open streets. `avenue-gates.mjs` reads the same barriers as the game.

### Picture references

- The [November 2026 D-Chowk picture](https://www.app.com.pk/photos-section/a-digital-billboard-displays-the-national-flags-of-pakistan-saudi-arabia-and-turkiye-along-the-road-at-d-chowk-in-the-federal-capital-as-the-city-prepares-to-host-high-level-trilateral-talks-on-nove/) shows the screen, yellow flowers, clay planters, trees and lamps. The display changes. The game uses a drawing of the Pakistan flag.
- The [April 2026 Blue Area picture](https://www.thenews.pk/print/1408207-visitors-paying-rs100-car-parking-fee-at-blue-area) shows rows of cars facing the shops. A [shop view posted in November 2025](https://www.flickr.com/photos/awvdm2013/54917567064/) shows signs between floors. Its file carries a 2024 date.
- The [January 2026 view of Faisal Avenue](https://i.brecorder.com/primary/2026/01/28005312eb164fd.webp) shows rows of lamps and trimmed shrubs. See the mosque and tower pictures above for the buildings.

The map gives road edges, plots and some floor counts. See [ISB.md](ISB.md).
The pictures do not cover every camera position. The sign locations, lights, parking, people, shops and planted rows are estimates.

### Earlier checks

The first picture check sampled both directions every 300 m, with 43 views by day and 43 at night.
See `shots/lead/isb/blue.jpg` for 15 comparisons before the new planting. Traffic changes between pictures.
The road team corrected the six places where terrain covered the busway in 28aaa4d.

## Rider views every 100 m, 28 December 2026

Run `../.pindi-play/tools/pq pic node tools/isb_eyes.mjs` from the project root with the test server in BASE.
It opens one medium PC page and takes a golden and night pair at each stop without riding.
It checks both directions on two-way streets, one on each one-way road, and skips closed roads.
Each street has a stop within 50 m of both ends. Short links have one stop in the middle.
The 153 open street sections gave 686 pairs. The file `shots/eyes/points.json` lists the camera positions in metres.
Use `--only=555,563` for selected rows or `--resume` after an interrupted check of the same copy.

These ten places had long empty edges or no activity in front of the buildings.
The comparison sheet is in `shots/lead/isb/eyes/ten.jpg`. Traffic and the shared tree shapes also changed between checks.

| Place | Camera x, z | What the rider sees |
|---|---|---|
| Street 1 | 926, -7032 | Lamps, hedges and bikes by the flats |
| Street 11 | 169, -7119 | People on the walk, parked cars and low planting |
| Street 45 | 209, -7787 | Hedges between the road and the gardens |
| Street 58 | 67, -7418 | Trees, parked cars and bikes along the wide verge |
| Street 65 | 1022, -7712 | Garden fronts and shade at the park edge |
| Street 104 | 752, -7074 | Small groups of trees and parking near the flats |
| I-8 Markaz | 937, -7561 | Shoppers, bikes, bins and tea kiosks along the shop rows |
| Service Road South H8 | 584, -8487 | People, trees and guard posts between the entrances |
| Jaffar Khan Jamali Road | 674, -9010 | Broken hedge rows and trees along the open lawn |
| East turn at Faisal Mosque | -2108, -14149 | Trees on both sides of the view beyond the barrier |

The map gives the buildings and walks. The planting, people, guards, lighting and parking positions are estimates.
The first plan now also reads `../.pindi-data/ride-city.json` for Pindi roads and building space.
Keep this file with the map sources when you run `scenery.py`.

## Gardens and school lawns, 28 December 2026

The I-8 pass tries both sides of the small streets. It leaves gaps at plots, junctions, lamps and barrier rows.
A tree row with a sixth value of 1 has a high crown and a bare trunk above the walk edge.
Its fifth value is null so that the trunk uses the current land height.
The tree needs a clear metre from the walk to the centre of its trunk.
Only the crown can extend over the walk. The scenery check allows at least two metres below its branches.
The shorter trees and their bushes stand farther back.

The map gives the plot edges, school grounds, car park and side roads.
The school railings follow the outlines of the educational sites. The pale wall sections follow parts of the car park and housing edges.
The photographs do not give exact wall lengths, heights, gate locations, foot tracks or planting positions.
The foot of the hills keeps the map heights. Groups of trees and low shrubs fill the open ground behind the east gate.
The new garden details use the existing textures and tree models.

I used the I-8/2 and Kachnar Park house photos for the gates, railings and planted strips. Both photos lack dates.
The January 2026 Faisal Avenue photo and April 2026 mosque photo show the lawns and wooded slopes.
The private references are i83, kachnar, hills and ff5 in the isb-streets, isb-verges and isb-places folders under ../.pindi-data/ref.

The second survey covers 686 positions on 153 open street sections in golden light and at night.
View 62 on Islamabad Expressway had the highest count, 995,052 triangles on medium PC settings.
The first ten rows of `shots/lead/isb/eyes/gardens.jpg` repeat the stops above. The next ten show the most open views.
I ranked them by eye. The ranking includes clear sight lines that must stay open at crossings.

| View | Street or map way | Camera x, z | What still looks bare |
|---|---|---|---|
| 386 | Expressway ramp 534752595 | 1231, -8663 | The lawn on the outside of the curve extends to the horizon. |
| 322 | Mir Chakar Khan Road | 1556, -7600 | A single building stands across the field beyond the junction. |
| 252 | H-8 interchange 534717749 | 910, -8601 | Both edges between the junction and distant buildings look thin. |
| 490 | Street 58 | 320, -7578 | There is a long open strip beyond the right corner. |
| 382 | Expressway ramp 534722425 | 1144, -8627 | The path ends beside a wide field. |
| 397 | Jaffar Khan Jamali Road | 886, -8684 | A few trees stand far apart on the inside of the bend. |
| 682 | I-8 Markaz 556437811 | 918, -7465 | The shophouses stop short of the left corner. |
| 410 | Service Road South H8 | 859, -8659 | There is little cover behind the junction. |
| 607 | Zero Point ramp 129195492 | -222, -10455 | There is open land beyond the right shoulder. |
| 72 | Islamabad Expressway | 1440, -8125 | The left edge has a hedge with little behind it. |

### The backs of the verges, views 11 to 20

`tools/map/isb/belts.py` tries three staggered rows along the high roads and slip roads.
It measures from each road edge. It rejects crowns within 6.5 m of any carriageway or 11 m of a junction.
Existing plots, side lanes, walking paths, wires, signs and bus stops keep their space.
The first row gets the city's low shrubs and grass. The other rows use the shared tree list alone.
The city reduces the leaves at about 32 m and again at 135 m. This keeps the trees cheap beyond 60 m.

The map gives the buildings and open spaces at Street 58 and the west corner of I-8 Markaz.
The tree lines, hedge lengths, short garden paths and bench positions are estimates.
The two gardens add six benches and 66 hedge sections. The woods and gardens together add 1,297 trees.
The plan keeps the previous scenery northeast of block (8, -163) for the separate 7th Avenue pass.

The third survey repeats the 686 stops at 100 m intervals in both directions where legal.
View 396 on Jaffar Khan Jamali Road had the highest count, 1,021,034 triangles at medium on PC.
See `shots/lead/isb/eyes/belts.jpg` for the same ten pairs before and after.

### 7th Avenue and Srinagar Highway

`tools/map/isb/loop-side.py` reads the plots, tree rows, green spaces, campus outlines and street edges.
Run it after the south and north plans. It keeps their houses, lamps and plants in place.
The gate tool needs the version with LOOP on. For a staged opening pass the path to that copy
of `tools/map/isb/avenue-gates.mjs` as the first argument. Both copies must use the same map.
The worker reads `isb/loop-side.json` only with LOOP or `?isb=all`. The file stays outside the cell list.

The planner reserves the two merges, the divider at the turn to Fazlul Haq Road and the ends of bridges and tunnels.
Lamp arms can extend above the walk. The first pass keeps bases and trees at least 3 m beyond it.
The plants, 317 buildings, 225 lamps and 11 wall sections use the existing city models.
The [avenue view](https://ittehad.com.pk/project/7th-avenue-islamabad/) and
[view from above](https://commons.wikimedia.org/wiki/File:7th_Avenue_Islamabad.JPG)
show high lamps and mixed planting along broad grass strips. These are older views.
The lamp spacing, exact wall runs, tree sizes and plant positions are estimates.

I checked 135 stops on 36 streets with the loop barriers from 46277382.
The strip behind the lamps on Fazlul Huq Road had no mapped tree rows.
A second pass placed 78 trees on free ground there, outside the mapped driveways and plots.

### Walks and shelters on the loop

Run `tools/isb_eyes.mjs --loop` with the loop open. It includes both sides of Jinnah Avenue at the junction.
The second pass adds shade and low planting closer to the walks on 7th Avenue and Fazlul Haq Road.
It keeps the U-turn at (503, -12828) clear. It leaves room for traffic at the merges.
The benches and pedestrians use small paved bays beside the walks. Five people stand beyond the last steps of the footbridges.
The side gates, benches, passengers and planting are estimates.

Two white roofs on [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)
match OpenStreetMap ways 1305947424 and 1305947425.
They are the [CDA Green Line stops](https://pakbus.app/cities/rawalpindi/stations/cda-near-abpara) near Aabpara.
The planner fits each shelter inside its roof outline. The photo has no date.
The frame, lights and seats are estimates. The game loads no photos.

### 7th Avenue footbridges and two Jinnah Avenue landmarks

The Islamabad worker loads these four places only when LOOP opens or with `?isb=all`.
The switch replaces the generic building on the hospital site and a tree on the monument.
It leaves the closed map and the city sign sheet alone.

| OpenStreetMap feature | What the rider sees | Map centre in game metres |
| --- | --- | --- |
| Way 1527977505 | South footbridge towards Aabpara | 1365.46, -11840.85 |
| Way 1527977500 | North footbridge near Fazlul Haq Road | 883.46, -12615.45 |
| Way 1596772682 | Kulsum International Hospital | 717, -13054 |
| Node 6511668888 | Pakistan–Romania Friendship Monument | 664.52, -13044.86 |

The [March 2025 photograph](https://www.app.com.pk/photos-section/an-attractive-view-of-pedestrian-bridge-over-7th-avenue-beautifully-decorated-with-lights-in-the-holy-fasting-month-of-ramadan/)
shows an arch on 7th Avenue. It does not identify the crossing. Both models use straight girders.
The mapped footways give the line and the ends. The stairs, rail spacing and lights are estimates.
Each stair runs away from the kerb to its own paved walk. No pier stands in the median.

The [hospital exterior](https://kih.com.pk/overview) shows the blue glass, dark mullions and red band.
The picture has no date. The number of floors and the glazed roof rooms are estimates.
Use the mapped return in the rear wall to keep the walk clear. The lettering uses plain strokes.

The [January 2026 photograph](https://islamabadpost.com.pk/floral-tribute-at-pakistan-romania-friendship-monument-in-capital/)
shows the two pale arms and the gold column. The model uses the [reported 20 foot height](https://www.dawn.com/news/379941/commemorative-stamps-on-iqbal-eminescu).
The width, orientation and night lights are estimates. Both bronze panels are blank.

Run `node tools/isb_spans.mjs` through wy. It checks the road below each span every 10 cm,
the piers, barriers, signs, lamps, tree crowns and the hospital outline at all three distances.
