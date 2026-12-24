# The city

Turns each map chunk into a street. Pure number work runs in a worker; the main thread only hands
finished pieces to the graphics card, one per frame.

| File (src/city/) | Does |
| --- | --- |
| index.js | `createCity(ctx)`: decides what to load, show and drop |
| worker.js | builds one 64 m cell (near or mid detail) or one 256 m chunk of far blocks |
| building.js | the facade kit: plots, shops, floors, signs, side walls, roofs |
| props.js | people, bikes, cars, carts, chai stall, goods, awnings, tanks, wires, birds |
| roadside.js | what stands between road and shops: poles, wires, trees, parking, stalls |
| trees.js | six species as big clean facets, with loose leaves when close |
| life.js | walkers and crows, two poses blended on the graphics card |
| material.js | the one shared material: wall stack, sign sheet, baked shade, glow, light through leaves |
| kinds.js | shop kind on the map -> goods, colours and fitting made-up names |

Test page: /city.html (links jump to each section, W A S D to walk, drag to look).

## Detail by distance

- Near: 62 to 120 m by quality level (96 m on high). Room depth, rails, goods, people, thin wires.
- Mid: to the view distance (900 m on high). Same building, colours and signs, flat windows, no small parts.
- Far: rows behind the first one, 75 m or more from the road. Blocks with a window picture.

All three come from the same dice (the building id), so a building keeps its look when it changes level.

## Tools

    python3 -I src/city/dev/make_textures.py ../.pindi-data/city-tex public/tex/city
    flock /tmp/pindi-gpu.lock node src/city/dev/make_signs.mjs   # run again when MAP adds or renames shops
    node src/city/dev/smoke.mjs                                  # builds the whole city, checks every real name is shown
    flock /tmp/pindi-gpu.lock node src/city/dev/look.mjs --at=north:5690,south:6470:-65:3:1.4 --out=shots/city
    flock /tmp/pindi-gpu.lock node src/city/dev/ride.mjs --s=5400   # main thread time, memory, frame time
    flock /tmp/pindi-gpu.lock node src/city/dev/gpu.mjs --s=3850    # graphics time with and without the city

## Notes by section

P = seen in a photo I opened. G = my guess from general knowledge of the city, not checked.
Photos came from Wikimedia Commons and The Express Tribune and are kept outside the repo.
I found no usable street-level photo for Saddar, Marrir Chowk, Waris Khan, Chandni Chowk or Shamsabad.

- Saddar: G colonial and 1960s to 80s commercial blocks, 3 to 5 floors, cream and ochre, brand shops, banks.
- Marrir Chowk: G mixed blocks, workshops, clinics near the railway bridge.
- Liaquat Bagh: P (Commons, 2023) narrow 3 to 4 floor corner block almost hidden behind stacked printed hoardings,
  red-painted block on the left, small round trees on the traffic islands, Metro deck close on the right. G arched older fronts.
- Committee Chowk: P (Commons, 2021) underpass with tiled side walls. P (older Commons view of Murree Road, exact spot
  not confirmed) white 5 floor concrete hotel block with a deep window grid, roof hoardings on steel frames,
  low old shops with awnings, poles and wires, trees behind.
- Waris Khan: G oldest feel of the route: plaster and brick, arched windows, wooden or iron balconies, narrow plots.
- Chandni Chowk: G jewellers, cloth and furniture, dense signs. The mapped jewellers at z -2777 to -2839 support this.
- Rehmanabad / 6th Road: P (Commons, 2016) unfinished grey concrete frames of 3 to 4 floors, roof hoardings seen from
  behind as rusty steel, wide verge with a service lane, cars and bikes nosed in to the shops, leafy trees, Metro and
  red-roofed station to the east. P (second photo, 2016) brick clock tower at 6th Road, glass and magenta shop fronts.
  P (Commons, 2023) blue road signs, red and white roof boards on the west side.
- Shamsabad: G as 6th Road with more eateries and workshops.
- Faizabad: P (Commons, 2021) wide open road, grass banks and interchange bridges, few buildings close to the road. G hotels.

## What is measured, what is guessed

Real: footprints, building places, the 119 mapped shop names within 75 m of the road and where they stand.
Urdu for names without an Urdu spelling on the map is my own phonetic spelling and needs a native reader's check.
Guessed: every wall colour and style, floor counts that the map did not know, which shops are open, all other shop
names, all adverts, trees, poles, parked vehicles, people. Phone numbers on signs have a digit too many on purpose.
Changed from the map: fronts closer than 3.1 m to the asphalt step back to leave a pavement, and long unnamed blocks are
cut into plots of 7 to 14 m, each of which may gain or lose a floor when the map did not come from OpenStreetMap.
