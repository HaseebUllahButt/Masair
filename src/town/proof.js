// Street evidence for Rawalpindi. Keys are map ways, never street positions.
// Metres follow the way. A picture of a corner cannot open a whole road.
// Wires means a visible crossing. No row grants a cart or a stall.
const views = {
  23013908: [
    // from 455 m on every house stands in real-banni.js, one by one: no row says shops there
    [0, 455, 'circ_market_01..02', 'shops bikes cars crowd goods wires'],
    [455, 563, 'circ_banni_01..02, k10 of September 2026', 'bikes cars crowd wires']
  ],
  23013762: [
    [0, 351, 'saidpur2_01 02:00..03:48', 'shops cars bikes'],
    [351, 630, 'banni_saidpur_01..03', 'shops bikes cars crowd goods'],
    [630, 715, '2014039769..849 of July 2024', 'bikes crowd wires'] // houses: real-banni.js
  ],
  233822657: [[0, 1686, 'saidpur2_01 00:00..01:48', 'shops cars bikes']],
  233822658: [[0, 1685, 'saidpur2_01 00:00..01:48', 'shops cars bikes']],
  229815097: [[40, 330, '2000080329..0601', 'shops bikes cars crowd']],
  233822661: [
    [290, 595, '2000080329..0601', 'shops bikes cars crowd'],
    [116, 136, 'comm3_03 at Al Janat', 'shops bikes crowd']
  ],
  '-125848951': [[0, 140, 'comm3_02..03', 'shops goods crowd']],
  203058393: [[120, 140, '1999537625', 'bikes']],
  688983175: [[0, 10, '2000065145', 'shops cars']],
  // Raja Bazaar: pictures of both ends only (n1..n4 and gt3 of August 2026, fa1 and fw1 of July 2026). Its houses stand in real-raja.js one by one, both ends after the pictures, the middle estimated in the same style. So no row says shops: nothing else may be built there
  236165574: [[0, 60, 'fa1 fw1', 'crowd'], [300, 378, 'n1..n4 gt3', 'crowd']],
  318321582: [[0, 79, 'n1..n4 gt3', 'crowd'], [319, 379, 'fa1 fw1', 'crowd']],
  836341712: [[0, 118, 'estimated like the photos that follow', 'bikes crowd wires'], [118, 690, 'KartaView 9179897, 54 photos of 19 July 2024', 'bikes cars crowd wires'], [690, 791, 'j21 j50 j80 of August and September 2026', 'bikes cars crowd wires']], // Jamia Masjid Road, houses: real-jamia.js, the last 100 m real-banni.js
  1020614430: [[0, 75, 'gt3 of August 2026', 'bikes crowd wires'], [75, 130, 'estimated between gt3 and 2014038521 of July 2024', 'bikes crowd wires']], // Hamilton Road up to Tyre Bazaar, houses: real-hamilton.js
  23526315: [[0, 168.6, '21 photos of 19 July 2024, 2014038201 to 2014038521', 'bikes cars crowd wires']], // Tyre Bazaar, all of it, houses: real-tyre.js
  233822659: [[0, 729, 'KartaView 9103993 and 9179753, 180 photos of June and July 2024', 'bikes cars crowd wires trees']], // Asghar Mall Road from Murree Road (the way of the map ends there) to Saidpur Road, houses: real-asghar.js, -2, -3
  // Asghar Mall Road. The first 14 m are the Bagh Sardaran crossing.
  23013759: [
    [0, 14, 'KartaView 1999477609 to 1999477657, June 2024', 'bikes cars'],
    [14, 1026, 'KartaView 9103993 and 9179753, 236 photos of June and July 2024', 'bikes cars crowd wires trees']
  ],
  26269176: [[290, 346, '2014039801 of July 2024, its mouth', 'wires']], // Charpai Bazaar, houses: real-banni.js
  263939308: [
    [0, 104, 'k10 k38 k49 k80 of August and September 2026', 'bikes cars crowd wires'], // houses: real-banni.js
    [104, 405, 'banni_kohati_01..02', 'shops bikes crowd goods cars wires'],
    [405, 423, 'f063..066', 'bikes crowd']
  ],
  203048384: [[180, 200, '2000069065', 'shops cars'], [311, 331, '2000069209', 'crowd']],
  203058397: [[0, 20, '2000069305', 'cars bikes'], [188, 208, '2000069449', 'shops cars'], [304, 324, '2000069705', 'shops cars bikes']],
  203048381: [[0, 144, '2000069705 opposite carriageway', '']],
  230805727: [[0, 206, '2000069369, 2000069449 opposite carriageway', 'shops cars'], [206, 736, '2000069113, 2000069145 opposite carriageway', '']],
  10316238: [
    [130, 150, '1999535673', 'shops'], [228, 248, '1999535785', 'shops cars'],
    [416, 436, '1999535977', 'shops cars'], [519, 539, '1999536073', 'shops'],
    [640, 660, '1999536473', 'shops cars'], [781, 801, '1999536601', 'shops bikes'],
    [874, 894, '1999536681', 'cars']
  ],
  230172022: [[12, 32, '1999536841', 'cars'], [174, 194, '1999536681', 'shops cars'], [353, 373, '1999536537', 'cars']],
  230172024: [[78, 98, '1999536073', 'bikes crowd'], [183, 203, '1999535977', 'shops cars']],
  230172025: [[40, 60, '1999535881', 'shops'], [245, 265, '1999535673', 'cars']]
};

export function hasProof(S) {
  return !S.pack && Object.hasOwn(views, S.edges[0][15]);
}

export function proven(S, s, word) {
  return !!word && hasProof(S) && views[S.edges[0][15]].some(([a, b, , items]) =>
    a <= s && s <= b && items.split(' ').includes(word));
}
