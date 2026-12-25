# Turns on Murree Road

The ride has 18 median openings plus room to turn at both ends.
The rider can steer either way through an opening. The entry column gives the traffic direction for the game.
The map does not establish present driving rules.

## Locations

North gives metres from Saddar. Width is the length of the cut along the north road.
Coordinates give the centre of the game opening. N means entry from the northbound side, S from the southbound side.
High confidence means a mapped connection plus another source for that turn. Medium means a direct mapped connection.
Low means that present access or the location is doubtful. All widths are estimates.

| Opening | North | Latitude | Longitude | Width (m) | Entry | Type | Confidence | OpenStreetMap way |
|---|---:|---:|---:|---:|---|---|---|---|
| saddar | 104 | 33.591822 | 73.0540015 | 24 | S | end | Game only |  |
| haider | 218 | 33.5925891 | 73.0548248 | 24 | NS | crossing | Medium | 230172022, 10316238 |
| bank | 329 | 33.593317 | 73.0556474 | 10 | NS | crossing | Low | 23070631 |
| saddar-service | 719 | 33.5958606 | 73.0585615 | 10 | NS | opening | Low | 760085932 |
| marrir-west | 990 | 33.597664 | 73.0605413 | 12 | NS | opening | Medium | 1124272374 |
| marrir | 1338 | 33.5999494 | 73.0631235 | 12 | S | signal | Low | 203047742 |
| railway | 1550 | 33.6013667 | 73.0646665 | 12 | NS | opening | Medium | 1151088174 |
| liaquat-east | 2473 | 33.6094792 | 73.065409 | 10 | NS | opening | Medium | 1302809162 |
| kohati | 3896 | 33.6221363 | 73.0667383 | 16 | NS | crossing | Medium | 263939308 |
| waris | 4120 | 33.623925 | 73.0678606 | 12 | NS | opening | Medium | 1596163303 |
| faizabad-n | 8062 | 33.6571482 | 73.082983 | 12 | N | slip | Medium | 264335720 |
| faizabad-s | 8080 | 33.6573016 | 73.0830448 | 12 | S | slip | Medium | 264335719 |
| club | 14726 | 33.7086381 | 73.1061273 | 12 | N | slip | Medium | 1573946727 |
| club-east | 15194 | 33.7121483 | 73.10788 | 12 | NS | opening | Medium | 1266958136 |
| lake-view | 17240 | 33.7199372 | 73.1271137 | 12 | N | slip | High | 1379425270 |
| park | 17950 | 33.7217391 | 73.134418 | 12 | NS | opening | Medium | 650995368 |
| park-east | 18286 | 33.7239667 | 73.1369028 | 12 | NS | opening | Medium | 1247763798 |
| bhara-west | 21020 | 33.7348522 | 73.1623034 | 12 | NS | opening | Medium | 318770813 |
| bhara-east | 21328 | 33.7350093 | 73.1656114 | 12 | NS | opening | Medium | 1271288252 |
| bhara | 21454 | 33.7351016 | 73.1669846 | 24 | N | end | Game only |  |

## Evidence and limits

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), 24 December 2026. See [MAP.md](MAP.md) for the database licence.
  The mapped roads connect both carriageways. A one-way link supplies its direction. An unsigned link defaults to both directions.
  The city restriction query on 25 December returned no relations. The server snapshot was 22 December.
  No restriction in the lake extracts matched a main road way. Missing restrictions do not confirm legal access.
- [Google Maps directions near Faizabad](https://www.google.com/maps/dir/33.6565,73.08262/33.6564,73.08295/data=!4m2!4m1!3e0), 25 December 2026.
  Maps gave a sharp right back along Murree Road. It chose nearby businesses for both points.
  The paired bends in the map trace set the positions.
- [Marrir and Liaquat Bagh changes](https://www.dawn.com/news/1634795), 13 July 2021.
  Police changed the Marrir layout more than once. The game keeps the mapped one-way crossing.
  The central Liaquat Bagh crossing stays closed. The two sides meet again at the mapped turn farther north.
- [Signal repairs](https://www.dawn.com/news/1977235), 2 March 2026.
  A signal at a side road does not establish a break in the median. The game keeps the barrier at Fifth Road.
- [Sixth Road closure](https://www.dawn.com/news/1879381), 18 December 2024.
  The crossing is below the flyover. Chandni Chowk also crosses below the ride. The rider can go down to it and turn there ([WAYS.md](WAYS.md)). Committee Chowk crosses above it.
  The main ride has no turn for about 3.94 km between Waris Khan and the first Faizabad turn.
- [Islamabad traffic police diversion](https://www.app.com.pk/national/rawal-dam-chowk-kashmir-chowk-road-closed-until-further-orders-itp-issues-diversion-plan/), October 2026.
  This names the Lake View U-turn. The game omits temporary construction closures.
- [Saddar ride](https://www.youtube.com/watch?v=xAq9K0RZY0I&t=272s), published 6 November 2026.
  The view shows alternating yellow and dark kerbs, long planted islands, gaps between columns, dark asphalt and sparse markings.
  The Metro and traffic obscure some turns.
- [Bank Road pedestrian zone](https://www.dawn.com/news/2021321), 8 August 2026.
  Vehicles cannot enter the shopping street. The map still shows a median link on Murree Road at that point.
  The game allows a return on Murree Road. The present turn permission is uncertain.

## Where the map and the game differ

- Slip lane entries can lie more than 100 m before the bend. The rider can turn across the bend itself.
- Haider Road has two one-way links about 10 m apart. They share one opening here.
  The diagonal Kohati link uses the middle of its two ends. The Faizabad pair leave the central pier between them.
  The cuts follow the 2 m road sections.
- Mall Road joins beyond the ride limit. The two wide end openings give room to turn before leaving the game.
- The Tipu Road return uses a tunnel and a separate bridge, ways 1302809152 to 1302809156. It has no opening through the main median.
  Rawal Chowk also separates the two heights. Riders on these sections stay on the main road.
- The curved kerb ends, arrows and blue turn boards are estimates.
  The arrows mark one-way slip approaches. Only islands with clear space get boards.

## Rebuild and check

Run these from the game folder.

1. Run `node tools/map/turns/find.mjs --detail` with the saved city and lake extracts in `../.pindi-data/`.
   It follows short connections up to 500 m and checks which way they run.
   Save the city query `[out:json];relation["type"="restriction"](33.585,73.04,33.675,73.095);out body;` in `ref/turns/kumi.json`.
2. Check new links against road levels and the Metro supports. Update the reviewed list in `tools/map/turns/build.mjs`.
3. Run `node tools/map/turns/build.mjs`. The ground worker and rider use the same `public/map/turns.json`.
   Each side has the inner edge coordinates and the centre, start and end distances in its own travel direction.
4. Run `node tools/map/turns/check.mjs` to ride two curved paths per opening over the built road.
   It checks the surface every 4 cm or less, tests steps over 3 cm and checks for obstacles.
   Run `node tools/audit/medians.mjs` to check both kerbs across map boundaries.
