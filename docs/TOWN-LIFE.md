# Houses, shops and life beside the town streets

Owner: CITY. The streets themselves: [TOWN.md](TOWN.md) (map) and "Streets off Murree Road" in [RIDE.md](RIDE.md).

## How it works
The place of every house, bike, stall, pole, wire and person is worked out before the game is made, for the whole town at once.
The game only reads the result, so nothing is decided while somebody rides, and one check covers all of it.

| File | Work |
| --- | --- |
| src/town/street-kinds.js | what each street sells and how it looks, with parts from 0 to 1 along the street |
| src/town/street-plan.js | places everything in the space grid of the city (city/claims.js) |
| src/town/street-plan-file.js | writes and reads the plan as a small file |
| src/town/houses.js | puts the plan into the 64 m blocks of the city, in the city worker |
| tools/map/town/life.mjs | makes public/map/town/life (one file for each 200 m cell) |
| tools/map/town/check_life.mjs | fails on any overlap |
| tools/map/town/deep.mjs | gives thin houses a body behind their front, and fails when one is thinner than 5 m |

    node tools/map/town/life.mjs                          # after a change of the map, of the plan or of the city beside it
    node tools/map/town/check_life.mjs --show --part=1/4  # to 4/4

life.mjs takes about 4 minutes from nothing on the PC (it was 50), 3 minutes after a change, and under a second when nothing changed.
It keeps three things in `~/.cache/pindi-checks`: the plan of Murree Road (`city-*`), what a rider sees from each square of 128 m (`sight`)
and its own result with all claimed spaces (`plan-*`), so each part of the check starts in seconds. When a source, a map file or a saved
cell that the plan reads has changed (inputs.mjs lists them), it plans again by itself. `--all` makes everything again.
Quick answers for the plan (distance to the road, height of the land, free space) come from src/town/plan-ground.js: the same numbers as
from net.js and claims.js, to the last bit. Each run compares a sample and stops at a difference. Change a rule in net.js or claims.js: change it there too.
`TOWN=expansion/raja` before both commands works on a map that is still off.

Order of the plan: houses of the map, houses that stood behind Murree Road and now stand at a street, houses and walls in the
gaps, steps, awnings and boards, poles and wires, rows of bikes before the shops, then stalls, cars, things and people at the edge, trees last.
Asphalt stays free. Wires hang at least 5 m above it. A gap longer than 2.6 m gets a house, or a wall where a house has no room.

House forms: `LOOKS` in src/city/building.js (`bikes` = grey plaster and balconies, `lane` = old brick, `market` = modern).
Shop trades: groups in src/city/dev/sign-names.js, goods in src/city/wares.js. All names are general; no real shop.

## Parked bikes, cars and people (`src/town/street-life.js`)
Nothing stands there without a reason. The rules read `shopsOf` (src/city/open.js), so they know each door and each closed shop.
- **Doors:** a free way of about 1 m from the road to each open door. Nothing is parked in it. People may stand in it.
- **Dealers** (trade `bikes`): one or two tight rows, nose to the road, straight or at up to 40 degrees, a whole row on the main stand or on the side stand, clean (`it.sale`). A gap of 60 cm at the door.
- **The bike market of Circular Road** (`market()`, film GrGy3WJ6Aic, 00:11 to 01:50 and 04:57 to 06:14): before each open bike shop and parts shop stands a tight row at the glass, nose to the road, and a second row at the edge of the asphalt, turned by 20 to 80 degrees, as little as the ground allows. 12 to 22 bikes for 20 m. Some new ones still have plastic on the seat (`cover`). Men sit on chairs at the glass, a mechanic squats beside a bike, here and there a white Mehran stands at the edge. The filled houses and the real shops there stand 5.4 m from the asphalt (`back`, `least`), so that two rows and a way for people fit as at 06:14; the metres are an estimate. No fruit carts.
- **Restaurants** have some bikes with a yellow or black box behind the seat (photo of Commercial Market Road, July 2024).
- **The strip between two roads:** nobody strolls there. In the shade of a tree one or two men squat (same photos).
- **Visitors:** groups of 1 to 7 bikes near an open shop. A group shares one direction, each bike has its own angle and gap. A few before homes and closed shops. None before a blank wall.
- **Cars:** nose in or at a slant where there is room, else along the road. Where the concrete lies level with the road (`level` in street-kinds.js, `flatEdge` in market.js) they stand from the edge of the asphalt on, so that the doors stay free. No two of the same model and nearly the same paint stand side by side (`another()`).
- **Sarafa Bazar** (`narrow`): where there is less than 2.1 m before the shops, single bikes stand flush at closed shutters. Where there is more, one long close row stands along the road on one side, about 16 for 20 m (film idvK3c8V_9Q, 02:12 to 02:33; the number is an estimate from the stills). The noses change after two to five bikes, about one bike in four is clearly more turned than the next, one in six stands a little before the row, one in twenty has a box. It breaks only at the gaps for people, at doors, poles and lane mouths. Green and red umbrella stalls take turns in it, 42 m or more apart. The other side has a few bikes.
- **People:** buyers face the goods, the seller faces them. Others talk in twos and threes, look into a window, sit, drink tea, wait at the kerb with a bag, read the phone, or sit on their bike. A mechanic squats beside a bike.
- **How many:** `COUNT`, for each kind of street: bikes, cars and people for each 20 m of one side. A stretch of 20 m gets 0.6 to 1.4 times that number, so no two look the same.
- **By night** (`NIGHT`, `night()`): Commercial Market gets more bikes, cars and people when the lamps go on. They are a list of their own in the file of a block (key `n`: things, people) and take only ground that the day leaves free. The page adds and removes them (`lampsTurn` in src/city/index.js). A phone shows half of these people.

What is known, and what is a guess:

| Numbers | Status |
| --- | --- |
| Commercial Market Road and its arches: bikes, cars, people | counted: film of November 2026 (night, 6 to 16 bikes and 8 to 15 people for 20 m), eleven photos of July 2024 (noon, about 2 bikes and 1 to 2 people). The day takes a number between them, the night (`NIGHT`) that of the film |
| Circular Road: bikes, cars, people, share of men | counted by day in two films, their date is not read. Night not seen |
| Sixth Road | bikes, cars and people counted by day in seven photos (June and July 2024). By night only the flyover is seen, so the inner road has the numbers of the day |
| Saidpur Road | wide part (`avenue`) and leafy part (`leafy`) counted by day in one film, the part to Banni (`carts`) at dusk in another. Nights not seen. Where the leafy part ends is a guess |
| Sarafa Bazar | counted by day in one film (July 2025). Night not seen |
| Raja Bazaar | nothing counted: no picture after the rebuilding of 2026. No bikes and no cars there is read in the newspapers; how many people walk there is a guess |
| Shares of the four bike models and of the colours (`shares`, `BIKE_PAINT` in bikeshapes.js) | estimated from the films |
| Share of people with a jacket or sweater (`COATED` in people.js) | estimated from the same film |
| Share of bikes on the main stand (40 %), colours of seat covers | estimated; bikes on both stands are seen |
| All other rows of `COUNT` | estimated, until the street is counted |

`node tools/map/town/part.mjs "Circular Road" --map=0:200-250` plans only the ground of one street in 15 s, counts it and draws it from above. `--night`: with those who come by night.

`src/city/bikeshapes.js` draws four models (70 cc, 125 cc, sports 150, scooter) in four forms. `bikeLooks` gives each bike its paint, stripes, dust, handlebar angle and stand. Two bikes side by side are never the same.

## What was seen, and where
Single frames of street films, looked at on 25 December 2026. The frames are not in the game and not in git.

- **Circular Road** (film GrGy3WJ6Aic "Market View", 6vLalxe4Hiw): motorcycle market. The camera of GrGy3WJ6Aic looks to the right of the rider on both ways: out from Murree Road (to 02:56) it shows the east side, back (from 03:07) the west side. Fixed points of the map: police station 93 m west, side street 237 m west (05:19), Islamia High School 242 m east. Two to four joined floors, grey plaster, bare concrete, little
  brick, a balcony on every floor. Dark open shops, pillars painted blue below and white above, one wide board over the front and often a second one,
  awnings with a waved edge. One or two rows of motorbikes before nearly every shop. Steel lattice poles and concrete poles, thick bundles of wire.
  Towards Banni: printers, wedding cards, sports goods, a pharmacy.
- **Banni Chowk** (6vLalxe4Hiw, _Q4QXtnsSo4, 2025): round island with a tower of eight brick pillars, lattice between them, a steel mast with a green and yellow board.
- **Saidpur Road** north of Banni (_Q4QXtnsSo4, 2025): two or three floors, 10 to 12 m between the houses, bright food shops, handcarts, rubble, a long yard wall.
- **Kohati Bazaar** (uZ-BjU6WA_I, 2022): shoes and used goods, cream and brown houses of three floors, steps of tile, a red and white radio mast.
- **Jamia Masjid Road** (mVHYnd3e-dg, 2023): three and four brown floors with long wooden and iron balconies, rickshaws, umbrellas, the white mosque with minarets at the end.

- **Saidpur Road, wide part** (euoOVKo0HQc, day): plazas of 2 to 5 floors set back, cars parked at an angle, orange flower bushes and palms between the two roads. Old part: big trees, carts with vegetables.
- **Asghar Mall Road** (vGko6HkGtbk, day): brown houses of 3 floors, wooden balconies, white vans, loader rickshaws, carts with blue and red covers.
- **Commercial Market** (yHsts0tdhkU, November 2026, night; 7OATHLOfSpY, November 2025, night): glass plazas of 3 to 4 floors, long shop rows with steps, clothes, shoes, cosmetics and jewellery, racks of clothes outside, bikes side by side, parked cars, crowds of shoppers.
- **Sarafa Bazar** (idvK3c8V_9Q, July 2025, day): a lane of about 3 m, jeweller beside jeweller, glass from wall to wall with warm light, dark boards with gold letters, brown shutters, sheet roofs over the shops, thick wires, single red bikes flush at the wall. The same film from 02:12: a street of 7 to 9 m on cracked concrete, a row of bikes at an angle on one side, a few on the other, big umbrellas, orange water coolers, chairs on the steps, one flat handcart. Which part of the map it is, is not known: the plan goes by the width.
- **Urdu Bazar, Landa Bazaar, New Sarafa Bazar, Bazaar Kalan, Sootar Gali, Tal Wali Gali:** no film seen. What they sell is common knowledge (school books, used clothes, gold, spices, thread, tools). How each shop looks is a guess.
- **Sixth Road** (KartaView photos of 30 June and 1 July 2024, by day; 7OATHLOfSpY, November 2025, only the flyover by night): two roads with a planted strip, plazas of 2 to 4 floors, level worn concrete before the shops, white cars nose-in, bikes in groups at plaza steps, cafes and tea hotels, red plastic chairs, green rickshaws. No fruit cart. The inner road by night is not seen.
- **Fifth Road, Fourth B Road:** no film seen. Food, clinics, offices and stalls there are a guess.

**Read, not seen** (newspapers and Wikipedia "Saddar, Rawalpindi", looked at on 27 December 2026):
- **Iqbal Road:** the old Trunk Bazaar (dawn.com/news/1725551 and 1356734). So it has piles of painted steel trunks.
- **Kashmir Road:** ready-made clothes, car parts, tailors. **Canning Road:** carpets and handmade goods. **Adamjee Road:** spare parts and phones.
- **Haider Road:** banks, photocopy shops, handicrafts, and the parking of Saddar (dawn.com/news/1879800). Cars park at an angle beside the shops. The middle strip has clipped bushes.
- **Railway, Station and Hospital Road, the other Saddar streets, Jamia Masjid al-Hanan, Imam Barra and Purana Qilla Road:** a guess.

Guessed: which shop stands where, heights that the map does not know, the houses in the gaps, every pole, bike, stall and person.

## Good to know
- The second row of Murree Road (38 m and more behind the kerb, no real shop name) belongs to the town plan where a street passes it: its shops look to that street.
- The old map holds some town streets once more under an older number. The plan treats such a road as the street itself, not as a crossing.
- A wall that a neighbour covers in part is cut in two. A front with a neighbour directly before it is a plain wall.
- Far away (the middle form), side walls and houses in lanes are one picture each. This keeps a normal frame on medium below 1.15 M triangles.
- The game plans houses near the rider along Murree Road and in every square of the town map (src/city/index.js, `NEARBY`).
- Real places: the plan reads src/landmarks/town/waiting.js and the live list. After a change there, run life.mjs again.
- Frame times on the "why" PC: `wq <commit> node tools/with_server.mjs tools/town_live.mjs --q=medium --w=1920 --h=1080`.
- A street finds its kind in street-kinds.js by its exact name on the map. A wrong name gives the plain default kind and no error: this left 22 km almost without people until December 2026.
- The strip between two roads of one street, up to 10 m wide: only plants, lamps, poles, signs, fences and a few people who wait there to cross. No stall, cart, umbrella, bike or car, unless a photo shows it (`:real` in its seed). `betweenRoads()` and `mayStand()` in strips.js decide it, `check_life.mjs` fails when something else stands there. Bushes and fence: keys `median` and `fence` in street-kinds.js.
- `BASE=http://127.0.0.1:port node tools/critic.mjs --out=folder --part=1/12` takes a picture ahead, left and right every 60 m of all open streets, `--time=golden,night`, `--at=street/metres,...`. It skips pictures that exist.
- Hidden blocks: life.mjs also looks round from every town street (src/town/look-round.js) and saves which 64 m blocks a rider can see from each 16 m square (`life/sees.json`, 55 to 70 KB packed, Murree Road from Liaquat Bagh to Waris Khan included, loaded near the town). The city does not draw the others, but keeps all within 40 m. Close by, a block that nobody sees stays in its simple form. Jamia Masjid Road went from 1.49 to 0.87 M triangles. Test: `node tools/town_sees.mjs` takes each place with and without the hidden blocks and compares the pictures.
- Ground that sides.js claimed for houses it does not build is free for the town.
- Wide Saidpur Road: hedges on the strip between its two roads (`median` in street-kinds.js), cars at an angle before the plazas (`angled`).
- The distance of a house to the road counts from its nearest wall. A long house whose own street is more than 22 m from a wall has a front at the other street too.
- `crowd` in street-kinds.js: shoppers in twos and threes along a market street.
- Tight lanes: the kinds `gold`, `books`, `used` and `bazaar` in street-kinds.js. Webs of wire: see below.
- Everything the plan places stands 0.3 m or more off the asphalt.
- `node tools/town_lane.mjs` rides through the lanes and times each frame (on the laptop: `pq speed`). `node tools/town_cost.mjs --at=x:z:degrees` counts the triangles of a normal frame, part by part.
- Crowded bazaars (`full` in street-kinds.js, first Sarafa Bazar): goods from src/city/bazaar.js along the shops (`wares`) and nearer to the road (`edge`), cloth roofs on posts (`shade`), cloth from house to house (`tarp`), men on the steps, people in the gaps. The shop step is only 0.5 m deep there, and the house puts no goods of its own on the ground.
- Gaps for people who step off the road: about 1 m every 12 to 15 m, key `g` in the life files: x, z (cm, on the asphalt edge), angle (atan2(dz, dx) * 10000, from the road into the gap), depth (cm). Nothing of the plan stands in them.
- src/town/unseen.js leaves out of the picture what no rider can see from a square of the town: ground, streets, Metro, far houses. Sarafa Bazar needs 0.4 M triangles less with it. It uses the same list as the hidden blocks.
- The brick tower on the island at Banni Chowk: `chowk` in sizes.js, drawn by chowkTower in props.js. Its name board comes from the sign group `chowk`. Four floodlights on its mast light the crossing.
- Model street, step 2 (Sarafa Bazar, December 2026). Order beside the road: umbrellas and handcarts, long rows of bikes (`line` in street-kinds.js), then goods, then people. Steps are flat where the pavement is less than 2.15 m deep, because goods and bikes need the ground.
- Leaning boards: key `lean` of a front (from, to, depth, top), space 3.5 m to 8.6 m up. They may hang over the road. `leaning()` in building.js draws them with the sign groups `dark` and `faded`. The names are invented (`DARK` in src/city/dev/sign-names.js).
- Free height over the road of Sarafa Bazar: umbrellas 2.9 m, boards 3.4 m, wires 3.6 m. check_life.mjs tests it. RIDE needs 2.9 m.
- In the tight lanes full houses, goods and people begin nearer to the rider (the `hides` lines in src/city/index.js, `tight` in life.js). A new thing in src/city/bazaar.js needs a simple form (`SIMPLE` or `rough()` in roadside.js), or it vanishes at a distance.
- Crowded streets so far: Sarafa Bazar, New Sarafa Bazar, Banni Chowk (kind `chowk`, the ends of four streets), Saidpur Road up to the wide part (`carts`), Kohati Bazaar, Jamia Masjid Road, Circular Road (`bikes`, `print`), Kartarpura Road (`kartar`, food) and Charpai Bazaar (`beds`). No film seen of the last two: what stands there is a guess.
- Wide crowded streets: `spots` and `every` put umbrellas and fruit carts at the road edge before the bikes come. Leaning boards carry the signs of the trade of the house. Wires hang 5.2 m or more above the road, because vans pass.
- A corner house within 6 m of a crowded street has shops on that side too.
- The old map holds some town streets a second time, a little to the side. `outside()` in street-plan.js leaves such a copy out, so its pavement can fill up.
- Light on the street at night always comes from the simple form of a house (lod 1). A new form of house must give its lights there (`far` in building.js does not). One night picture holds 4,000 lights (`MAX` in src/look/night.js); above that whole blocks stay dark. The most counted is about 3,100.
- A house belongs to the 64 m block of its front on the busiest street. A long house with fronts more than 20 m apart is saved in parts (`part`): each far front lies in its own block, the roof and the walls only in the first. Else a shop next to the rider would stay in its simple form.
- `plain` bikes (the simple form) only where another thing stands between them and the road.
- Parked bikes near the rider: src/city/bikes.js. Each bike has the form that fits its own distance: near, middle or light. One draw for each model and form. Plain boxes stand for them in the touch test (`walls` in parked.js). Test: `node tools/bikes_live.mjs`. Commercial Market went from 1.29 to 0.92 M triangles with this and the next line.
- People in full: at most 26, 48, 80 or 130 (low to ultra), the nearest first (`MOST` in life.js). The others have the far form.
- From 18, 55, 66 or 90 m on (low to ultra) people have the simplest body, about 110 triangles (`TINY` in life.js).
- Every third frame also draws one bike mirror, a picture of 192 x 192 points. It shows near people in the plain form and parked bikes up to 55 m (`REAR` in bikes.js). `most` in town_cost.mjs is such a frame.
- Beyond 170 m on a PC the smallest parts of a house are left out (`FAR_FINE` in mesh.js): shopkeepers and air conditioners.
- Commercial Market (kind `market`): clothes racks, walls of shoes (`shoewall`), printed cloth on frames (`swatch`), shop dummies (`dummies`), more women and children (`folk`), dark glass above. Seen in the film of November 2026.
- White verandas of Commercial Market (`veranda` in fronts.js, `verandaOf` and `floorOf` in open.js, `veranda()` in building.js): the wall line carries round white pillars, a floor of tiles 0.16 to 0.62 m high runs up to 1.7 m inwards, the glass shops lie behind. Four steps where 1.2 m of ground are free. Facts: .pindi-data/real/commercial-market.md. How much of the road has verandas is an estimate (58 of 100 fronts). They stand only north of z -3950: the photos of 2024 show none south of it. Their exact place is a guess.
- Goods (`GOODS` in fronts.js) stand only before an open shop that sells them (`soldAt` in open.js). A folding board carries the trade of its shop in its seed, after `~`.
- Yard walls: a wall right before a row of shops goes away, a house behind another wall is a home without boards (`yards` in open.js). No wall and no house stands on the strip between the two roads of one street (`onStrip` in street-plan.js).
- The street before the busiest front decides the trade and the look of a house, also when the house belongs to a lane behind.
- The brick arches, black lamp posts and circles of stones of the film of November 2026 stand nowhere now: no picture proves their place, and OpenStreetMap puts Commercial Market about 600 m north of streets 13 and 14. The pieces (`arcade`, `lamppost`, `steelbench`, `slatbox`) are still in `src/city/bazaar.js`. The kind `arches` is only the short quiet part east of the round crossing.
- The other old lanes are crowded too: Urdu Bazar (`books`: paper, wedding cards, wedding cloth), Landa Bazaar (`used`: racks, heaps, shoes), Bazaar Kalan (`kalan`: wedding dresses, jewellery, electronics), Sootar Gali and Tal Wali Gali (`bazaar`: spices, pots, sacks). No film seen. What they sell was read in newspapers of 2018 to 2026 (Dawn, Express Tribune); for the last two nothing was found, so they are a guess. `back` moves the guessed houses there 1.3 to 1.5 m from the asphalt, else nothing fits outside. Unnamed lanes have more bikes, wires and goods, but no full rows.
- Shops of the new market (`look: 'mall'`) have white light at night, three of four.

## Raja Bazaar, Liaquat Road and the streets round them

The houses stand on MAP's streets ([EXPANSION.md](EXPANSION.md)), the named places are LANDMARKS' (`src/landmarks/raja`).
What each street sells comes from lists and newspapers. How it looks close by is a guess after the films of Banni and Sarafa Bazar.

| Streets | Kind | Sells | From |
| --- | --- | --- | --- |
| Raja Bazar, Fowara Chowk to Dingi Khoi Chowk | `walk` | cloth, shoes, jewellery, food behind the arcade | walking street since November 2026: Dawn 8 June 2026, Express Tribune 26 June 2026, Daily Pakistan 24 November 2026 |
| Ganj Mandi Road, Dalgiran, Namak Mandi, Naswari | `grain` | grain, pulses, salt, spices | directory of the chamber of commerce, newspapers |
| Narankari Bazaar | `sweets` | dry fruit, sweets, cosmetics, cartons | Wikipedia |
| Bohar Bazaar | `medicine` | medicine | Express Tribune, March 2026 |
| Old Sabzi Mandi Road, Qasai Gali | `greens` | vegetables, food | the names only |
| Liaqat Road | `electric` | phones, electronics, hotels | trade lists round Imperial Market |
| Gawalmandi Road, Tyre Bazaar | `parts` | car parts, tyres, paint | trade lists |
| Hamilton Road, City Saddar Road, Kashmiri Bazaar, Gordon College Road, College Road, Bazar Talwaran | `mixed`, `bazaar` | mixed trade | a guess, no source found |

- The walking street is open paving without carts and sellers (pictures of August 2026, .pindi-data/ref/landmarks/raja n1, n3, n4, gt3). About four people walk on each 20 m (`WALK` in busy.js), and some sit on the benches of the landmark.
- `kerb`: a loaded cart at the kerb. Commercial Market Road and Circular Road have no carts and no stalls, because the photos and the film by day show none. A cart, generator or cooler that a picture shows belongs to its real front (`things` in real-shops.js).
- Standing people more than 20 m away are left out in blocks that the houses hide (`hide` in src/city/life.js).
- `parks` in street-kinds.js: loaded pickups, trucks, Qingqis, donkey carts, handcarts and loaded bikes (`src/models/kerb.js`). They get their place at the kerb first, because they need the longest one. The water tanker is too wide for all of these pavements.
- Webs of wire from house to house hang only where a film shows them (`WEBS` in street-kinds.js), and no cable in them is thicker than 4 cm:
  Sarafa Bazar (idvK3c8V_9Q 00:33, 00:36, 01:15 to 01:30, 02:18), Kohati Bazaar (uZ-BjU6WA_I, tangled cables), Circular Road (GrGy3WJ6Aic 00:55, 01:17, 02:01: cables cross the road, the thick bundles hang along the first floor), and the net from the tower of Banni Chowk.
  They hang from 3.6 m up in Sarafa Bazar and from 4.95 m elsewhere.
- No wire crosses any other street: no picture shows it. Jamia Masjid Road (film mVHYnd3e-dg) has wires only along its poles.
- Side roads that are not open: the plan closes the view with rows of real houses 10 to 26 m deep (`endst…`). Where no house fits, a painted closing wall stands (`wallst…`, drawn by `streetWall()` in src/city/sides.js).
- Far houses inside the town (`amid()` in src/city/sides.js) have all four walls, because a rider sees them from the town streets too, not only from Murree Road.

## Side roads, hidden houses and wire ends (round 16)
- Old side roads that a rider looks into but cannot ride have rows of houses on both sides for up to 85 m (`LANE`) and one house at the end. Their ids start with `row`. All places and trades there are guesses.
- `show` in `public/map/town/life/index.json`: old houses that Murree Road cannot see but a town street can (up to 150 m, `SIGHT`). `src/town/houses.js` draws them again.
- `TURNS` in `src/town/street-plan.js`: free ground to turn round at the closed end of a street. Today only the end of Holy Family Road.
- The trades of Holy Family Road (kind `clinics`) are a guess from the hospital near it.
- `node tools/map/town/wire_ends.mjs` finds wires over the lanes with no drawn wall at their end.

## Real shops and the strip of Commercial Market Road (round 18)
- `src/town/real-shops.js` holds the real shops (FRONTS and SCOUT fill it). `src/town/real-place.js` finds the road and the side, keeps the order, pushes overlapping places apart, and sets the front in line with the houses of the map. The other houses are cut round them. A house that finds no room moves up to 6 m along the street, or as far as `near` of its entry says (Circular Road: 20 m), but never past its neighbour. After that it tries smaller depths (13, 10, 7, then 5 and 3.5 m), the shallow ones also up to 2.4 m nearer to the road.
- An entry with `face` is drawn by `src/city/plaza.js`: skin, windows, strips, and all boards of the entry. An entry without `face` keeps the look of its street and only its board and trade are real. `open: false` has no shop; `levels: 0` is a yard wall. Numbers of floors, colours, names and order come from the source named at the head of the list. Never write a phone number.
- Ground floors after the pictures: plazas stand on dark polished stone with glass from the floor to 3.3 m and no goods outside (`open: 1` for halls without glass). Real fronts and the bike market have deep rooms that are dark by day, with a few bright lamps. The bike market has blue lower walls up to 1 m, white above, thick wires along the first floor (`bundle`), old striped cloth over some doors, coolers and meters. `bays`: more doors under one board. `wall: 1`: a white wall with painted words.
- `node tools/map/town/real.mjs` draws every real front alone and finds bad numbers and boards without a drawing. `node tools/pairs.mjs --list=places.json --out=folder` takes a game picture at the place and in the direction of a real photo.
- After a change of a name or board: run `src/city/dev/make_signs.mjs` (it draws the letters, then the start signs), then a new town plan. A name that is not on the sheet falls back to a made-up one. The sheet has about 370 of 5120 rows left; the colour table (`inks` in material.js) has 4096 places.
- Roads without paving stones and without a painted kerb: `edgeOf` in surfaces.js (Circular Road, both ways of Commercial Market Road, and the brick street with a plain kerb).
- The id of such a house is `real:<street>:<name>`, so the plan file holds no copy of the entry. The drawing gets the entry as `p.real`. After a change of place, width or name in the list the plan must be made again. `life.mjs` prints `REAL SHOP LEFT OUT` for an entry with no room.
- Between a real front and the asphalt, over its width plus 1 m on each side, no made-up house and no yard wall may stand (`court` in real-place.js). Bikes, cars and people may. A real front that shows less than 85 % of its width is printed as `REAL SHOP LEFT OUT`.
- `shady` in street-kinds.js: the strip between the two roads has shade trees (their crowns begin 3.3 m above the ground), clipped bushes (`shrub`), lamps with two arms (`polelamp`) and nothing else. Seen: photos of 1 July 2024. The distances (about 16 m between trees, 33 m between lamps) are estimated.
- `OPENINGS` in street-plan.js: where vehicles turn through that strip.

### Seven divided roads, second town plan

The two directions already use separate one-way streets. Use the space
between the two inside kerbs. Keep the asphalt at every mapped crossing
and U-turn. Street numbers below refer to the Pindi pack.

| Street | Daylight evidence, seen | Extent in game metres, estimated |
| --- | --- | --- |
| Sixth 6/7 | KartaView 1999471049 on 30 June and 2000081801, 2000081849 and 2000081881 on 1 July 2024, west of the flyover. Paving, black and yellow kerb, shade trees, palms, bushes and lamps with two arms. | x 280 to 1083 |
| Haider 100 to 103 | KartaView 1999535785, 1999536073, 1999536089, 1999536601 and 1999536681 on 30 June 2024. Yellow line, black and yellow kerb, round clipped shrubs and lamps with two arms. | Full divided length of Haider Road and Haider Road (Lawrence Road). Photos 1999535977 and 1999536473 show the high kerb and separate bushes. The 25 cm height, dry soil and paint between photos are estimates. Keep the mapped width and openings. |
| Kashmir 93/96 | KartaView 2000069113, 2000069145 on 1 July 2024, west from 33.60021, 73.06093. Narrow dusty concrete strip. | x -618 to -352 |
| Kashmir 94 at 94 to 198 m | KartaView 2000069369 and 2000069449, 1 July 2024. Plain grey stone and dusty ground. The map has too little space for the bushes in the photos. | Keep the road edges. |
| Kashmir 94 at 250 to 400 m | KartaView 2000069705, 1 July 2024. Worn black and yellow kerb, grey-brown paving, separate round bushes and a young tree. | Seen near 314 m. The rest of the stretch and plant heights are estimates. |
| Kashmir 98/99 | KartaView 1999533993 on 30 June 2024 at 33.594737, 73.050441. Yellow line, bare black and yellow kerb, lamp posts. The short palms stand on the outside pavement. | x -1356 to -1278 south of Haider. |
| Liaqat 69/70 | July 2026 street views l1 near Fowara and mo2, m1 near Moti Masjid. Plain kerb near Fowara. KartaView 1999553225 and 1999501177 on 30 June 2024 show dark concrete boxes with raised diamonds, palms, shrubs and twin lamps near the mosque. | x -882 to -497. The boxes start near x -735. |
| Bakery 84/85/86 | KartaView 2000069753, 2000069785, 2000069833 on 1 July 2024. Brick paving, grey kerb and trees, then low concrete barriers. | z -36 to 151. Blocks near z 42 to 78. |
| Iqbal 28/29 | KartaView 2000077289, 2000077305 on 1 July 2024, east from 33.61328, 73.06325. Bare low kerb up to the opening. | x -394 to -15 |
| Fourth B 8/9 | KartaView 2014034313, 2014034361 on 19 July 2024 near 33.63318, 73.06739. Grass, plain kerb, short palms, clipped shrubs, a steel lattice post and a twin lamp. | x 163 to 548. Repeating the lattice on each lamp is an estimate. |

The photos prove only the visible part. Between a photo and the next
crossing the finish, plant spacing and lamp spacing are estimates.
The night appearance is an estimate. The black and yellow paint on Sixth
Road agrees with the flyover pictures in sixth-road.md. The pink brick
and small trees in saddar.md (2000049913 and 2000049721) belong to a
section beyond the mapped road ends at nodes 269 and 270. Fifth Road was not seen.

## Houses have a body

The owner saw buildings that were only thin fronts (30 December 2026). A house is at least 9 m deep behind its front where the ground is free. Where less fits, it takes what fits. Under 5 m it is taken out, but not when its back stands against another house or place: then the two are one body. The front, the shop and the board stay as they are. The new walls are plain and closed.

After a new town plan run in this order: cut.mjs, bare.mjs, `deep.mjs --main --write` (twice; it writes src/city/deep.js for the houses beside Murree Road), `deep.mjs --write`, then bare.mjs and `bare.mjs --main`, all with --write. Then `deep.mjs` alone is the check. The depth is measured with eleven lines from the front through the house; at least four must be so long. A real road or a modelled place that waits for its ground goes into tools/map/town/coming.js. `clear.mjs --write` takes away the estimated houses, things and people that stand there.

check_life.mjs now tests the saved files, not the claims of a full plan. With --plan it tests against a new full plan, as before.
