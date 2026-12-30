# Rawalpindi Metro

## What the rider sees

1. Two separate girders leave a deep shadow slot under the deck. A pale slab projects past the beams.
2. The shaft has a recessed panel. Two spreading arms leave a hole below the crosshead.
3. The parapet has a dark seam, thin rails, regular joints and rain streaks. The city median has painted kerbs, short rows of low shrubs and many bare sections.
4. The glass stations have a red roof edge and white frames that rise above it. A red articulated bus stands behind the glass.
5. Saddar has a flatter arch, a lined underside, red lift housings and white cross braces below the red access roof.

## Dimensions and evidence

The [Auditor General project report, section 1.1](https://agp.gov.pk/SiteImage/Policy/6-PAR_MTBS_Pindi.pdf#page=12) gives a **9.2 m** elevated corridor in Rawalpindi. The project began in 2013–14. The [NESPAK review, January to March 2015](https://nespak.com.pk/pdf/NR-Jan-Mar2015.pdf#page=7) describes curved box girders and gives project totals. Those totals cover a different area from the playable route. I found no dimensioned pier or station drawings in the public material I checked.

| Part | Model dimensions in metres | Basis |
| --- | --- | --- |
| Deck | 9.2 wide, slab 0.41 deep, girders reach 1.45 below the surface | Published width. Other dimensions estimated from underside pictures and existing light heights. |
| Outer wall | 0.99 above deck, rail to 1.59 | Estimate. The railing changes between locations. |
| Single support | Shaft 1.26 by 2.19, foot 1.36 by 2.32, head 6.57 by 2.42 | Existing map clearance envelope. Shape from photos. |
| Portal | 1.72 by 1.95 legs, crosshead 1.98 high | Existing offsets. Depth estimated. |
| Spacing | About 28 between supports, about 9.9 from ground to deck | Map values. Individual heights use the terrain and deck profile. |
| Station | 85 long, 16 across roof, platform 0.6 above deck | Map length. Width and height estimated. |
| Stairs | 15.5 or 24.5 horizontal run, about 0.2 per step | Existing landing locations and approximate tread profile. |

The route file sets all support locations. It lists 419 single supports and 31 portal frames. The 12.56 km game track continues beyond Faizabad. [Dawn, December 2023](https://www.dawn.com/news/1795974) covers the actual elevated corridor and its repairs. The game keeps the existing deck line and entry points.

## Picture notes

Publication and capture dates differ. The reference folder is `../.pindi-data/ref/metro/`. Its `sources.md` lists each local file. No reference image goes into the game.

- [Dawn, March 2015](https://www.dawn.com/news/1169503) shows paired columns carrying a transverse beam at a curved crossing.
- [Dawn, September 2019](https://www.dawn.com/news/1504678) shows dark vertical runoff at the joints, pale concrete and the broad crossing beam.
- [Sixth Road, August 2023](https://www.dawn.com/news/1768784) and [September 2023](https://www.dawn.com/news/1777851) show the exposed roof structure during repairs. I used the framing and rebuilt the glazing. [December 2024](https://www.dawn.com/news/1876307) shows the upper end of the roof.
- [Shamsabad, 12 March 2025](https://www.dawn.com/news/1897295) shows a worker painting the railing. [The Express Tribune, August 2025](https://tribune.com.pk/story/2564349/beautification-of-metro-pillars-underway) shows scaffolding, the two arms and a narrow pipe. I used abstract poster blocks without faces or lettering.
- [Google Maps, Saddar Metro Bus Station](https://www.google.com/maps/search/Saddar+Metro+Bus+Station+Rawalpindi), March 2020 capture, shows the station side. [Northbound motorcycle video](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=272s), uploaded 6 November 2026, shows the underside, access bridge, piers and median. The station approach follows the supplied curve. The Saddar model supplies the separate building and lower crossing. The station includes the upper access bridges.
- [Bank Road walk, 29 January 2026, 5:00 to 5:33](https://www.youtube.com/watch?v=QSgg4j80in4&t=300s) shows the coloured letters on the deck. I estimated the height at 1.29 m. The letters face Bank Road. The grey paint and empty panels on the first supports follow the November ride.

The west stairs at Saddar start north of the Bank Road entrance. The map sets the landing at local z = -7 m. The flight ends at z = 19 m.

The map keeps the original centre line and support positions. The model does not add a separate return ramp at Saddar. The width of the terminal remains an estimate.

## Saddar measurements

I used frame t022 from the [6 November ride at 5:14](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=314s). Little People on the left puts the camera near north 393. I measured a 960 by 540 copy.

- The white SUV extends from row 245 to row 310. I used 1.9 m for its height. Road edges and rib lines meet near row 257. The estimated lens height is 1.9 × (310 − 257) / 65 = 1.55 m.
- The next column foot is partly hidden near row 290. The lower slab seam runs near row 120 there. The estimated clearance is 1.55 × (290 − 120) / (290 − 257) = 8.0 m. Moving the foot by four pixels gives about 7.3 to 8.9 m. The mirrors in the foreground lack a visible tyre contact point, so I did not use them as a second scale.
- The near edge of the slab is about 125 pixels left of the column centre at the seam. At about 21 pixels per metre, that is roughly 6 m towards the rider. The cantilever now ends at 11.2 m west of the track centre. The shaft at north 389 is 5.5 m west. The previous slab ended at 4.6 m.
- The map places the running surface about 10.1 m above the road. The slab bottom is about 8.6 m high and the cross beam bottom about 7.5 m. I kept the measured map line. I used 14 rib bays and dark transverse joints.

| Support index | North metres | West offset in metres | Film evidence |
| --- | --- | --- | --- |
| 2 | 281 | 5 | Approach, t012 to t014 |
| 3 | 309 | 5 | Approach, t014 to t016 |
| 4 | 337 | 4.5 | Near the red crossing, t016 to t018 |
| 5 | 376 | 5.5 | Round shaft in t020, simplified in game |
| 6 | 389 | 5.5 | Shop side, t020 to t022 |
| 7 | 421 | 5.5 | Ribbed deck, t022 to t024 |
| 8 | 449 | 5 | Stairs, t024 to t026 |
| 9 | 477 | 4.5 | Stairs, t026 to t030 |

These frame ranges identify sections. Traffic hides some feet. I found no clear paired frame in this stretch. START changed supports 2 to 7 to one leg in 63d5c9f. Supports 8 and 9 already had one leg. The first narrow span resumes near north 505.

## Station evidence

The two Sixth Road repair photos show a crest, a lower central roof with white frames above it, and a high end. I used that profile on the common station model. The roof rises about 4.5 to 11 m above the running surface. The lift cap reaches about 8.7 m above it. The heights are estimates. The Saddar side view supports its own flatter profile. The November film shows other stations mainly from below. I could not verify the full side profile of each one.

The March 2025 Shamsabad photo shows closely spaced bars, a diagonal rail pattern and painted supports. The later street views below set the pier colours. The railing still follows the March photo.

## City median

The [November 2026 ride](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=400s) shows separate areas of trimmed shrubs. The camera often looks across an empty kerb. The views do not support a continuous ornamental fence. The model uses no fence or trees in the median from north 0 to 10336 m. Lake Road keeps its existing rules.

- Saddar frames t022 and t037 show large pots, then low planting. The model allows pots at 382 to 456 m. Pot shape and flowers are estimates.
- I checked the 75 full views in `../.pindi-data/ref/shops/north/q*.jpg`. The samples start at 6:40 and cover 12 seconds each. The station roofs, underpass and shops give approximate positions. Frames 1, 8, 9, 15, 18 to 22, 28, 29, 33 and 53 show clipped planting.
- I checked the dated street views in `../.pindi-data/ref/landmarks/vm/` against that ride. Examples include [Committee Chowk, August 2026](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.613512,73.064981&heading=359), [Sixth Road in May 2026](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.643772,73.077602&heading=18) and the approaches to [Shamsabad](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.650051,73.080086&heading=319) and [Faizabad](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.661430,73.084641&heading=320) in September 2026. The local index records each view and date.

The 16 short ranges in `src/models/median-placement.js` are estimates. They allow planting only where the road has space. Openings, piers and narrow sections still take priority. Each hedge covers up to 4 m. The short dusty shrubs and sword leaves share a model. Their heights are estimates. The Saddar pots have fluted sides and long leaves. The model places a pot every 6 m where the piers, signs, lamps and openings allow it. Nine fit between north 383 and 455. Grey paving covers the median from north 250 to 560. Elsewhere along the city route the median has grey dust with small earth patches.

## Rendering and checks

The worker selects 256 m sections with `ctx.include`. It receives three levels of detail. The head repeats as instances within each span. Variable height shafts stay in the deck batch so the crash system can read them. The model viewer and the full clearance test use full detail without the worker. The concrete uses the shared Poly Haven material from the model kit. Existing light tubes remain 2.3 m from the centre line. The lifts and escalators are static.

The new poster colours, joint locations, cladding, roof curves, lift boxes and planting are estimates. Keep the source photos and the comparison pairs in `shots/lead/r4/metro/` out of git.

## Second comparison pass

The local files in `shots/lead/r4/metro/` use the prefixes `second-` for pairs and `overlay-` for half-opacity comparisons. I matched the road side, vanishing point and visible edges by eye. I did not find lens metadata. These camera settings are estimates. The screenshots use the low preset and nearby Metro sections. I cropped the wide game frame to the aspect ratio of each press photo.

| Subject | North m | Right of lane group centre m | Eye height m | Vertical angle of view |
| --- | ---: | ---: | ---: | ---: |
| Bank Road bridge | 312 | 2.3 | 1.53 | 60° |
| Pots | 389 | 4.44 | 1.55 | 51° |
| Deck, frame t022 | 395.5 | 4.1 | 1.55 | 56° |
| Open head | 542 | 1.4 | 1.56 | 56° |
| Sixth Road | 6435 | -5 | 1.8 | 24° |
| Shamsabad | 7010 | 1 | 1.6 | 37° |

At the top of the 960-pixel deck view, the left edge lies about 35 pixels to the right of the film edge. The beam seam and first column align more closely. The kerb angle and pot spacing differ. The press views show the same structures from the same side, with larger differences in perspective. The Sixth Road reference shows the station during repairs. The game shows complete glass and a lift.

## Station entrances

The [November 2026 ride](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=310s) shows the red stair roof and white posts at Saddar. The [Faizabad walk](https://www.youtube.com/watch?v=2_R-uyLN4Lc) shows the upper landing and entrance frame. I could not confirm its date. The Sixth Road repair pictures show the hall structure. The stair details behind the glass are estimates.

The map sets the sides, offsets and lengths. The 15.5 m and 24.5 m stair runs include a 1.35 m entrance and a 1.32 m middle landing. The roof follows each flight. The wide stairs have a separate escalator. The narrow ones have steps only. The lift and stair share a landing. The doors, signs, lights, colours, paving and handrail returns use the same design at each entrance. The lifts stand upright. Wide views make the vertical edges converge.

The local comparisons in `shots/lead/r5/metro/` include separate station views without the city, traffic or foreground buildings. The road views use both route lines. The last view in each direction looks back with the image reversed. The film positions are estimates. Each comparison shows the station or its approach. Some views show only the underside.

At Sixth Road the high road passes in front of the stair in a low side view. I sampled the full 2.2 m reservation at metre intervals. The nearest lane edges are 7.39 m away southbound and 20.09 m northbound. The road surface is about 3 to 4 m above the entrance ground. The clearance sweep checks the actual triangles.

The warm hall glass, tube lights and entrance signs follow the shop lamp fade. Each station uses one sign surface for the boards and tubes. The near tubes also feed the shared ground lighting. The three levels use up to six, four and one draw respectively. The largest near model has 15,384 triangles. Each side has 18 warm tubes behind the glass. The near and middle views use the same spacing so the line of light stays in place.

The extra rider pictures at Sixth Road use the game camera on the raised road. The other detail sheets isolate the geometry and use fixed light. The light in the sheets differs from the full game.

## Saddar median access and pier profiles, 29 December 2026

The [northbound film of 6 November 2026](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=322s)
shows the stair in frames t025 to t029. The open treads descend north. White posts
and crossed braces support short landings. There is no red stair roof here.
[OpenStreetMap way 707559496](https://www.openstreetmap.org/way/707559496)
marks the station building. Its north end is near 458 m. The map does not give
the stair dimensions. The revised film positions in SADDAR.md put the rider
near 464 m at t027 and 475 m at t028. I rejected the old 515–625 m label
for these frames because it puts the stair beyond the wide deck.

I fitted the stair between the existing piers at north 458–475 m. Allow about
8 m of uncertainty along the road. The three flights, tread count, top service
door and white paint are estimates from the film. The door closes the upper
end below the slab. The model does not include a passage inside the deck.
TREES reserves north 458–477 for this stair. It has no separate map entrance.

The wide terminal slab in t024 and t029 has thin longitudinal joints and
a narrow cross beam. In t030 and t037 the road has a narrower deck, sloping
wings and a clear opening between the arms. The film shows the dark wash,
sign cases and arched panel on the Saddar approach. The exact wash height
and the panel depth are estimates. The same film near Liaquat Bagh (q08,
q10, q12) shows both forked supports and solid station columns. The August
2026 view at 1960 m shows bare concrete. I found no clear evidence for
repeating the Shamsabad artwork there. I kept the separate painted treatment
near Shamsabad. The night references from the [8 November 2025 walk](https://www.youtube.com/watch?v=7OATHLOfSpY)
show the Sixth Road area from the street edge. They establish light and colour.
They do not establish the exact rider position or the night finish of the Saddar stair.

## Pier paint on Murree Road

Distances are approximate northbound metres. I used the newest clear view of each face.
I estimated the joins between views. The shafts have vertical bevels and a continuous face. I compared the lit sides in
t030, q19, q47, q73 and KartaView 1999430297. The colours are estimates because
the film and evening game light differ. Saddar uses cool grey with dark feet.
Plain supports use light cream. The vines sit on white up to the deck.

| North m | Finish | Evidence |
|---|---|---|
| 0–1,200 | Dark grey feet and sign cases from the start of the viaduct | [6 Nov 2026 ride](https://www.youtube.com/watch?v=xAq9K0RZY0I), t012–065 |
| 1,200–2,040 | Plain | Same ride q01–12 and August 2026 street view at 1,960 |
| 2,040–2,620 | Faint buff diagonal lines inside the arch | q13–20, clearest at q19 |
| 2,620–3,820 | Plain | q21–39, August 2026 views around Committee Chowk |
| 3,820–4,125 | Faded green trim along the fork | q41–47, especially q47 |
| 4,125–7,140 | Plain where visible | q48–75 and street views at 4,380 and 4,450. The flyovers hide some faces. The November ride supersedes the June 2024 PHA RWP and S-UK paint near 7,010. |
| 7,140–7,490 and 7,690–7,790 | Cream with a faint panel pattern | [September 2026 at 7,230](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.650051,73.080086&heading=319) and [7,730](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.654340,73.081790&heading=319) |
| 7,490–7,690 and 7,790–8,210 | Painted leaves and a green AGENCY21 plate | KartaView 1999429865, 1999429961, 1999430057, 1999430297, 1999421913 and 1999421833, 30 June 2024. The newer 7,730 view takes precedence on its visible piers. |
| 8,210–9,000 | Plain by default | KartaView 1999421673–1999421433 and the September views near Faizabad do not resolve the paint. |

The older vine and green arch descriptions cover much longer runs than the film proves.
The leaves and lettering are drawn by hand. No private portraits or sponsor artwork are used.
I rejected KartaView 1999422233 because the rider obscures the pier. The 2015 construction photos do not establish present paint.

### Marir Chowk and Liaquat Bagh stairs

The 6 November 2026 [ride film](https://www.youtube.com/watch?v=xAq9K0RZY0I)
shows two different structures. Frames q02 and q10 show open white steel
landing towers on the median. Frames l03, q03, l11 and q11 show red roofs
and white frames on the public stairs and bridges across the road.
KartaView 1999531945 and 1999531913 show the Marir frames from the southbound
lane on 30 June 2024. In 1999500265 that day the red Liaquat Bagh walkway
is visible, but the median stair is unclear. We used the later film there.

The tower feet fit between the mapped piers at north 1263–1283 m and
2065–2081 m. The exact positions, number of steps, door under the deck and
height of each landing are estimates. The street entrances keep their mapped
footprints. The median stairs have no roof.

### Station columns

Run `node tools/map/station-piers.mjs` after the Marir Metro map step.
It keeps the middle feet and replaces 20 outer legs with arms under the deck.
The numbers below start at zero in the support list.

| Station | Supports | Evidence |
| --- | --- | --- |
| Liaquat Bagh | 64–68 | Ride film q10 and q12, 6 November 2026. KartaView 1452826441 looks back at the approach in 2022. |
| Committee Chowk | 91–101 | Same film, f019–024. Single columns show on both sides of the covered road. The cover hides the middle. |
| Waris Khan | 123–128 | Same film, f052–060. The footbridge has short paired posts. The visible deck columns flare from the middle strip. |
| Shamsabad | 252–256 | Street View at 7,230 m, September 2026. KartaView 1999429625, 30 June 2024. |

The pictures do not prove each hidden support or the length of its arms.
Chandni Chowk, Rehmanabad, Sixth Road and Faizabad already have single
columns at the platforms. The flyovers hide some feet in the first three
views. The Faizabad approach does not show the station feet clearly.

### Footbridge positions before the Committee Chowk move

I compared the 24 December 2026 OpenStreetMap road extract with the game.
Each offset is in metres along the station from its centre. Positive goes
towards Faizabad on Murree Road. The two map numbers are the ends of a
crossing, including its skew. Game numbers give the links to each entrance.
A missing map way does not prove the absence of a bridge.

| Station | Game offsets | Mapped offsets | OpenStreetMap way |
| --- | --- | --- | --- |
| Saddar | 0, −7 | No crossing tagged | The Bank Road footbridge is separate. |
| Marir | −12, −39 | No crossing tagged | |
| Liaquat Bagh | −39, −33 | +19, +17 | 1302809161 |
| Committee Chowk | +6 | −56, −54 | 1302809165 |
| Waris Khan | −39 | +37, +36 | 1302809172 |
| Chandni Chowk | −39 | No crossing tagged | |
| Rehmanabad | −6, −9 | −4, −12 | 1331498822 |
| Sixth Road | −21 | No crossing tagged | |
| Shamsabad | −39, −39 | −17, −18 | 1220364381 |
| Faizabad | +6, −36 | +50, +18 | 1232510677 stays outside the hall. It may be a separate crossing. |

The 6 November 2026 film shows the approach and covered road in f020–021.
The walls hide the west stair. Frames f022–023 show no crossing ahead
after the tunnel. KartaView 1999554825 shows the red crossing ahead at
2,842 m. Views 2000077497 and 1999556601 at 2,919 m put it behind the rider.
The pictures bound the crossing. Way 1302809165 locates it at about
2,905 m and steps 1302809164 lead north along the west side to 2,925 m.

### Roadside stairs at the ten Murree Road stations

Counts are roadside flights, one per side. A paired escalator counts with its stair.
The separate steel flights on the middle strip do not count here.
The photo column gives the minimum visible. A hidden side is unknown.
The map column gives stair ways from the 24 December 2026 OpenStreetMap extract.
The game column compares city plan 4 with the Waris Khan change.

| Station | Photo evidence | Map stairs | Game before → after |
| --- | --- | --- | --- |
| Saddar | ≥1, November ride t019–020 | Unknown | 2 → 2 |
| Marir Chowk | ≥1, l03 and KartaView 1999531913 | Unknown | 2 → 2 |
| Liaquat Bagh | ≥1, q10–12 | 2, 1302809159–60 | 2 → 2 |
| Committee Chowk | East flight in November 2021 street view v15. West approach in KartaView 1999554825. | 2, 1302809164 and 1302809167 | 1 → 2 |
| Waris Khan | 2, November ride f054–057 | 2, 1302809170–71 | 1 → 2 |
| Chandni Chowk | Unknown. The raised road hides the feet in q056–058. | Unknown | 1 → 1 |
| Rehmanabad | q64 does not establish both feet | 2, 1331498820 and 1331498823 | 2 → 2 |
| Sixth Road | Unknown. The raised road hides the feet in q068–070. | Unknown | 1 → 1 |
| Shamsabad | ≥1, September 2026 north view at 7,230 m | Unknown | 2 → 2 |
| Faizabad | ≥1, station walk linked above | Unknown | 2 → 2 |

The [6 November 2026 ride](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=821s)
shows the two red roofs and white crossed frames at Waris Khan. The rider
passes under the bridge before reaching the lower steps. The crossing
[1302809172](https://www.openstreetmap.org/way/1302809172) is at north
3,776 m. The station centre is at 3,737 m. Both flights descend north.
The frame in f053 has exposed stair treads under the deck. Its foot is
hidden by traffic. The model uses a service stair between the two piers
at 3,693–3,709 m. The square platform column spacing is an estimate from f056.
Run `python3 -I tools/map/waris.py` after the map and station pier passes.

The November 2021 street view at Committee Chowk (v15) shows the red roof
descending towards the east pavement. [Way 1302809167](https://www.openstreetmap.org/way/1302809167)
gives the angle and the two endpoints. The turn beside the hall is an estimate.
Run `python3 -I tools/map/committee-east.py` after the west entrance pass.

The second row at Shamsabad has four round columns, based on KartaView
1999429625 from 30 June 2024. The film shows square columns in f022 at
Committee Chowk and f056 at Waris Khan. Their exact spacing is estimated.
The three rows share the middle strip with the flared busway piers.

### Liaquat Bagh

The November ride q10–11 shows the white truss beyond the service stair
when travelling north. KartaView 1452826297 looks back at the red roof.
[Way 1302809161](https://www.openstreetmap.org/way/1302809161) joins the upper
ends of steps 1302809159 and 1302809160. Both descend south. The east
landing is 16.7 m north of the hall centre and the west one is 18.6 m north.
Run `python3 -I tools/map/metro-steps.py` after the base map passes.

### Shamsabad

The September 2026 north view at 7,230 m shows the red band and white
crosses to the left. KartaView 1999429625 shows the support row beside
the station. [Bridge 1220364381](https://www.openstreetmap.org/way/1220364381)
meets paths 1220364380 and 1220364382. I used the long straight parts
as the stairs and the short bends as footpaths. The east landing sits
1 m nearer the station to clear the next roof. The stair lengths are estimates.

### Faizabad

[Way 1232510677](https://www.openstreetmap.org/way/1232510677) spans the
Expressway. Both ends are north of the hall. The offsets +50 and +18
are projections along the station, not door locations on opposite sides.
[Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/210029/368578)
shows the red roof turning from the hall towards this bridge. Its image
date is unknown. The [walk](https://www.youtube.com/watch?v=2_R-uyLN4Lc)
shows the white crossed truss and a roof over the stairs and escalator.
The model follows the two roof runs alongside paths 1232510678 and
1232510679. I moved the far landing about 3 m towards the hall to clear
the service road. The door, support positions and flight lengths are estimates.

The Saddar ride of 6 November 2026 (frames t019 and t020) shows open
rails, white posts and a red canopy. The September 2026 view at Shamsabad
shows the roof and the crossed bridge. Trees hide part of the flight.
I used the Saddar post spacing there as an estimate.

Liaquat Bagh frame q10 shows crossed steel at the upper landing of
the middle stair. The lower flights use plain posts. Saddar t020 shows
a dark underside between the white edge beams. The Faizabad station
walk shows the black and yellow board above the roof edge. Its arrows
and symbols are drawn by hand. The board size is an estimate.
