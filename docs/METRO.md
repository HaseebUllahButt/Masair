# Rawalpindi Metro

## What the rider sees

1. Two separate girders leave a deep shadow slot under the deck. A pale slab projects past the beams.
2. The shaft has a recessed panel. Two spreading arms leave a hole below the crosshead.
3. The parapet has a dark seam, thin rails, regular joints and rain streaks. The median has dark bars, gold tips, low shrubs and painted kerbs.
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

The route file sets all support locations. It lists 412 single supports and 38 portal frames. The 12.56 km game track continues beyond Faizabad. [Dawn, December 2023](https://www.dawn.com/news/1795974) covers the actual elevated corridor and its repairs. The game keeps the existing deck line and entry points.

## Picture notes

Publication and capture dates differ. The reference folder is `../.pindi-data/ref/metro/`. Its `sources.md` lists each local file. No reference image goes into the game.

- [Dawn, March 2015](https://www.dawn.com/news/1169503) shows paired columns carrying a transverse beam at a curved crossing.
- [Dawn, September 2019](https://www.dawn.com/news/1504678) shows dark vertical runoff at the joints, pale concrete and the broad crossing beam.
- [Sixth Road, August 2023](https://www.dawn.com/news/1768784) and [September 2023](https://www.dawn.com/news/1777851) show the exposed roof structure during repairs. I used the framing and rebuilt the glazing. [December 2024](https://www.dawn.com/news/1876307) shows the upper end of the roof.
- [Shamsabad, 12 March 2025](https://www.dawn.com/news/1897295) shows a worker painting the railing. [The Express Tribune, August 2025](https://tribune.com.pk/story/2564349/beautification-of-metro-pillars-underway) shows scaffolding, the two arms and a narrow pipe. I used abstract poster blocks without faces or lettering.
- [Google Maps, Saddar Metro Bus Station](https://www.google.com/maps/search/Saddar+Metro+Bus+Station+Rawalpindi), March 2020 capture, shows the station side. [Northbound motorcycle video](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=272s), uploaded 6 November 2026, shows the underside, access bridge, piers and median. The station approach follows the supplied curve. The Saddar model supplies the separate building and lower crossing. The station includes the upper access bridges.
- [Bank Road walk, 29 January 2026, 5:00 to 5:33](https://www.youtube.com/watch?v=QSgg4j80in4&t=300s) shows the coloured letters on the deck. I estimated the height at 1.29 m. The letters face Bank Road. The grey paint and empty panels on the first supports follow the November ride.

The west stairs at Saddar start north of the Bank Road entrance. The map sets the landing at local z = -7 m. The flight ends at z = 19 m.

The map keeps the original centre line and support positions. The model does not add a separate return ramp at Saddar. The number of supports across the road and the width of the terminal differ from the film.

## Rendering and checks

The worker selects 256 m sections with `ctx.include`. It receives three levels of detail. The head repeats as instances within each span. Variable height shafts stay in the deck batch so the crash system can read them. The model viewer and the full clearance test use full detail without the worker. The concrete uses the shared Poly Haven material from the model kit. Existing light tubes remain 2.3 m from the centre line. The lifts and escalators are static.

The new poster colours, joint locations, cladding, roof curves, lift boxes and planting are estimates. Keep the source photos and the comparison pairs in `shots/lead/r4/metro/` out of git.
