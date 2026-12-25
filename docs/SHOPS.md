# Shop signs on Murree Road

The list covers both sides from Saddar to north 10,336 m. I checked the map in 500 m steps on 25 December 2026.
It has 198 names. Two sources support 35 names at their locations. The other 163 are likely.
The list leaves out shops on cross streets and inside malls unless the road has a sign or a frontage for them.
Some older pins can still be out of date. I did not visit these businesses.

## Count by distance

Left and right face Faizabad. Each row starts at its first distance and ends before the next row.
The count includes signs on whole buildings. CITY chooses which signs fit on the available walls.

| North metres | Left | Right | Total | Sure | Main feature or gap |
| --- | ---: | ---: | ---: | ---: | --- |
| 0 to 1,000 | 7 | 3 | 10 | 4 | Saddar Metro hides part of Zarkon Plaza. The hotel and church have separate models. |
| 1,000 to 2,000 | 6 | 8 | 14 | 2 | Rail crossing, Moti Mahal and park wall. Tipu Road shops excluded. |
| 2,000 to 3,000 | 20 | 12 | 32 | 2 | Green auto shop signs by Liaquat Bagh and Committee Chowk. |
| 3,000 to 4,000 | 17 | 8 | 25 | 5 | Furniture, sweets and cycle shops. Metro stairs block some views. |
| 4,000 to 5,000 | 22 | 15 | 37 | 9 | Jewellers and electronics. The hospital occupies the right side farther north. |
| 5,000 to 6,000 | 15 | 7 | 22 | 4 | Banks, clinics, offices and malls. Fifth Road shops excluded. |
| 6,000 to 7,000 | 10 | 6 | 16 | 5 | Dubai Plaza opposite Midway, then the hospital and park. |
| 7,000 to 8,000 | 10 | 13 | 23 | 4 | University grounds, then furniture, banks and fuel. |
| 8,000 to 9,000 | 10 | 9 | 19 | 0 | Furniture and hotels near Faizabad. Hotel entrances need another check. |
| 9,000 to 10,000 | 0 | 0 | 0 | 0 | Interchange and open land. The guest house pin is on Exhibition Road. |
| 10,000 to 10,336 | 0 | 0 | 0 | 0 | Ramps. No verified shop on this frontage. |
| Total | 117 | 81 | 198 | 35 | |

Three busy kilometres have at least 25 names each. None has 25 with two sources.
Unlabelled or hidden fronts still need better views. Empty rows indicate a gap in the list.

## Sources and decisions

- I started with the 24 December map export. One [Overpass](https://overpass-api.de/) request on 25 December covered 33.589 to 33.674 north and 73.049 to 73.090 east.
  It returned named businesses and buildings. Its map time was 05:36 UTC. The last ramps extend beyond this box.
  The records link to individual features from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the Open Database License.
- I read [Google Maps](https://www.google.com/maps/@33.625354,73.069006,18z) by eye in 21 sections.
  I kept businesses along the main road or its parallel service lane. I excluded pins on Tipu, Fifth and Sixth roads away from the corners.
  I kept one Moonlight Bakers pin. The [silver Gold Point building](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.623368,73.067611&heading=119) faces the road on the right.
  The August 2026 view agrees with [the building outline](https://www.openstreetmap.org/way/263743852). I used the opposite Google pin only for its Urdu spelling.
- I read signs in July 2026 Street View images. The views include [Waris Khan](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.618106,73.065614&heading=296)
  and [Japan Electronics](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.625437,73.068943&heading=103).
  The second view shows the red upper name on white and the black jewellers' boards below it.
- [Safdar Explorer's ride](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=312s), published 6 November 2026, shows Little People before KFC.
  The [next block](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=338s) shows Health Ways, The Monal and HBL in order.
  The [jewellers](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=1000s) include Patiala, Usman and Madras.
  Some links begin up to 12 seconds before the sign.
- [Zarkon Group](https://zarkongroup.com/portfolio/zarkon-plaza-1/), [Health Ways](https://healthwayslaboratories.com/contact/) and [The Monal](https://themonal.com/) identify the businesses.
  I excluded plaza tenants whose signs I could not place on this road.
- Reference images and dates stay in ../.pindi-data/ref/shops/ with sources.md. No reference image goes in the game.

## What the numbers mean

The full records are in tools/map/shops/shops.json. Each record has links, the date checked and the source of its Urdu spelling.
The last map edit and the image date are separate. The edit date does not establish when somebody visited a shop.
The image date is the date on Street View or the publication date for a video.

- 75 positions use OpenStreetMap coordinates. Another 90 are visual map estimates. I estimated 33 from the order and spacing in street images.
  A pin can mark a building centre. Decimals allow the checks to reproduce the road distance. They do not imply survey accuracy.
- I projected each position onto the northbound path at one metre intervals. Side follows the road as it turns.
  The compass direction estimates the front of the block. An individual door can face another way.
  The check compares this direction to the nearer carriageway. It excludes pins inside the road or 65 m or more beyond its outer edge.
- 41 records cite a street image. The sign colours and front types are estimates. Where a sign is clear I matched its main colours by eye.
  I used common brand and trade colours elsewhere. I picked 30 large signs for prominent buildings, familiar chains and visible boards.
  This choice has no popularity survey behind it.
- I could place 34 signs on the ground floor. The other floors are unknown and default to ground in the game. No measured widths were available.
- 11 Urdu spellings come from OpenStreetMap, 16 from Google Maps and 11 from signs. I wrote the other 160. They need a local spelling check.
- A sure record has two sources for the business and its location. A likely record has one source or less certain placement.
  The rating does not cover colour, lettering, floor or exact position.

## Checks

Run these commands from the game folder.

1. Edit tools/map/shops/shops.json. Keep each id stable. Sort first by side, then by north distance.
2. Run `node tools/map/shops/check.mjs --write` to make public/map/shops.json. It only contains the fields CITY uses.
3. Run `node tools/map/shops/check.mjs` to compare both files and check the names, positions, duplicates, sides and order.
4. Run `../.pindi-play/tools/pq pic node tools/map/shops/sheet.mjs` to draw shots/lead/r4/shops/sheet.png.
   The sheet uses Noto Nastaliq Urdu and Noto Sans. Each caption includes the source of the Urdu.
5. Rebuild the city signs after changing a name or colour. See [CITY.md](CITY.md).
