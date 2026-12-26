# Islamabad landmarks

The [preview list](../src/landmarks/isb/places.js) contains seven models for five places.
They use the city material and the three distances in [CITY.md](CITY.md#new-landmarks-round-4).
The live list does not import them. They add no files to the first phone download.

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
| Pakistan Monument | 332.85, -10311.15, 128 | 58, 58, 18.1 | [Petal](https://www.openstreetmap.org/way/472047468), 472047469, 472047471, 721098565 and entrance walk 472047455 |

### Faisal Mosque

The [April 2026 view](https://dunyanews.tv/en/DiscoverPakistan/945531-faisal-mosque%3A-a-timeless-masterpiece-of-islamic-architecture-in-islamabad) shows the white folded roof, four needles, square basin, stairs and covered walks.
The minarets stand about 93 m apart on the map. Their map height is 90 m.
The model uses the middle of the four towers for the hall and the mapped fountain for the pool.
The court ends inside the outer grounds. The roof folds, screen spacing, stairs, lamps and water jets are estimates.

### Centaurus and Blue Area

The [July 2025 views](https://chakorventures.com/towers-in-islamabad/) show the three striped towers, round glass ends, silver caps, wave roof and warm stone panels.
The hotel end follows a [view from the east](https://www.mapquest.com/pk/islamabad-capital-territory/movenpick-centaurus-islamabad-776339913).
The same July article shows the blue stock exchange front and red entrance beside Ufone Tower.
The [orange panels](https://towers.pk/islamabad/ufone-tower/) come from a 2023 picture. The advertising changes.
[Saudi Pak Tower](https://ittehad.com.pk/project/pak-saudi-tower/) has pale stone corners, dark slits, blue lines, pointed arches and a stepped roof.
The model uses published [tower heights](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Islamabad) and the July article as estimates.
The map gives outlines and some floor counts. The roof curves, exact floor heights, rear walls and lit offices are estimates.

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

## Checks

The private photo list is in `../.pindi-data/ref/isb-places/sources.md`. Dates refer to publication or upload unless a photo has its own date.
The comparison sheet is in `shots/lead/isb/islamabad.jpg` in the main checkout.

All 21 pairs of site outlines are separate. Both spans follow the deck ends in the new map.
The closest pier leaves at least 0.33 m to the mapped traffic lanes. The deck surface is 7 m above the lower road.
The flyover model leaves room below for those lanes. The preview adds flat asphalt on top to stand in for the two road surfaces.

Each form fits its site and has night lighting. Triangle counts include the smallest details.

| Place | Near | Middle | Far |
| --- | ---: | ---: | ---: |
| Faisal Mosque | 9,016 | 2,186 | 328 |
| Centaurus | 14,784 | 3,164 | 316 |
| Zero Point | 5,800 | 2,576 | 312 |
| Ufone Tower | 2,024 | 864 | 244 |
| ISE Tower | 3,584 | 1,488 | 118 |
| Saudi Pak Tower | 1,998 | 1,998 | 210 |
| Pakistan Monument | 8,076 | 1,348 | 398 |

The model viewer used the city material with the standard lighting option (`tiny=0`).
The first attempt used the ride's sky reflections. The viewer has no sky texture for them.
The working page drew all seven models by day and night, from behind and at the far setting.
Each landmark took one draw. No ride, phone download or frame time test was run.
