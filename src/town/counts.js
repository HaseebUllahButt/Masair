// Owner fault 17: "too many random people everywhere". People on foot only where a film or a photo was counted, and only so many.
// Counted in films and photos of 2024 to 2026 for 20 m, about plus or minus 1. A place that is not here has nobody. The game never shows more walkers than the photos do.

/** streets: [who stands, sits or works, who walks] for 20 m of the whole street by day. `way`: a way of the map with its own count, `to`: up to this metre of the street */
const STREETS = {
  'Circular Road': [{ to: 380, n: [3, 1] }, { n: [2, 2] }], // bike shops, then printers: films GrGy3WJ6Aic and 6vLalxe4Hiw
  'Sarafa Bazar': [{ n: [1, 1.5] }], // film idvK3c8V_9Q
  'Commercial Market Road': [{ n: [1.5, .3] }], // twelve photos of July 2024: men rest in the shade of the trees in the middle; .5 walk for 20 m, and .2 to .8 in the game with this number
  'Saidpur Road': [{ way: 23013762, to: 351, n: [1, .5] }, { way: 23013762, n: [1, 1] }, { n: [0, 1] }], // films _Q4QXtnsSo4 and euoOVKo0HQc: old leafy part, towards Banni Chowk, the wide part
  'Kohati Bazaar': [{ to: 273, n: [.5, .5] }, { n: [1, .5] }], // two films of 2022, 27 pictures, from Banni Chowk to Murree Road
  'Jamia Masjid Road': [{ to: 690, n: [1.2, 1.1] }, { n: [1.5, 1.1] }], // 50 photos of one ride, 19 July 2024: 2 to 6 people on foot in a view, 1.5 of them walk for 20 m; the first 100 m the same (no photo). Less walks here, because the game puts more people near the rider: measured .9 to 1.5
  'Tyre Bazaar': [{ to: 48, n: [0, 2.5] }, { to: 108, n: [0, .5] }, { n: [0, 1.5] }], // half of the numbers it had as a one-way street, which counted() halves: the game shows as many as before. 17 photos of Friday 19 July 2024: 4, 2 and 3 walk for 20 m of the whole street. Less than twice that stands here, because the game puts more people near the rider, and people walk from the ends into the middle: measured in 36 runs, every part stays at or below its photos. Who stands is named in real-life.js
  'Hamilton Road': [{ way: 1020614430, n: [0, 3] }], // picture gt3 at the gate, August 2026: 5 or 6 people walk on 45 m, so 2.5 for 20 m. counted() gives a one-way street only half, and the game puts more people near the rider: measured .9 to 2.3 with this number. Who stands is named in real-life.js
  'Asghar Mall Road': [{ way: 23013759, to: 14, n: [0, 0] }, { way: 23013759, to: 92, n: [0, 1.1] }, { way: 23013759, to: 287, n: [0, .5] }, { way: 23013759, to: 369, n: [0, .08] }, { way: 23013759, to: 452, n: [0, .15] }, { way: 23013759, to: 552, n: [0, .8] }, { way: 23013759, to: 612, n: [0, .15] }, { way: 23013759, to: 662, n: [0, .8] }, { way: 23013759, to: 722, n: [0, .45] }, { way: 23013759, to: 762, n: [0, .8] }, { way: 23013759, to: 797, n: [0, .45] }, { way: 23013759, to: 1012, n: [0, .5] }, { way: 233822659, to: 38, n: [0, 1.3] }, { way: 233822659, to: 88, n: [0, .8] }, { way: 233822659, to: 166, n: [0, .1] }, { way: 233822659, to: 207, n: [0, 1.3] }, { way: 233822659, to: 247, n: [0, .7] }, { way: 233822659, to: 297, n: [0, 0] }, { way: 233822659, to: 347, n: [0, .7] }, { way: 233822659, to: 397, n: [0, .65] }, { way: 233822659, to: 447, n: [0, 1] }, { way: 233822659, to: 542, n: [0, .6] }, { way: 233822659, to: 577, n: [0, .1] }, { way: 233822659, to: 617, n: [0, 1] }, { way: 233822659, to: 667, n: [0, .55] }, { way: 233822659, to: 707, n: [0, .1] }, { way: 233822659, n: [0, 1.5] }], // 60 photos of Sunday 30 June 2024, 0 to 560 m from Murree Road, where this way of the map ends (metre 727): 2, 1.5, .5, 1.5, 1, 1.5, 1, .5, 1.5, 1, .5 and 3 walk for 20 m from west to east. 560 to 955 m, two more rides over the crossing with Saidpur Road: .5, 1.5 and 2 before it, 1 behind it; 955 to 1,383 m, 103 photos of the same rides: 1, 1.5, 1, 1.5, .5, 1.5 and .5. Less stands here, because the game puts more people near the rider. Who stands is named in real-life.js
  'Sixth Road': [{ n: [1, .5] }], // twelve photos of 2024
  'Kashmir Road (Dalhousie Road)': [{ n: [1, 1] }], 'Haider Road (Lawrence Road)': [{ n: [1, 1] }], 'Haider Road': [{ n: [1, 1] }], // 24 photos of June and July 2024; along the walls fewer: busy.js
};
/** [standing, walking] for 20 m at metre s of this street. Each road of a pair has half of them */
export function counted(S, s) { const r = STREETS[S.name]?.find(r => (!r.way || r.way === Math.abs(S.edges[0][15])) && (r.to === undefined || s < r.to)); return r ? r.n.map(v => S.oneway ? v / 2 : v) : [0, 0]; }
/** the people who walk, for each km: the mean of the street */
export function walkers(S) { let n = 0; for (let s = 5; s < S.path.length; s += 10) n += counted(S, s)[1]; return Math.round(n / Math.max(1, Math.ceil((S.path.length - 5) / 10)) * 50); }

/** Murree Road north, left side by day, films of 6 November 2026: [from, to, who walks, who works or waits] for 20 m. The right side is hidden behind the Metro and nobody counted it */
export const MURREE = [
  [226, 298, 3, 1], [298, 347, 4, 2], [347, 387, 2, 3], [387, 440, .5, .5], [440, 590, .5, 0], [590, 700, 1, 0], [700, 820, .5, 0], [820, 840, 2, 0], [930, 990, 3, 2], [990, 1100, .5, 0],
  [2220, 2300, 1, 1], [2300, 2415, 0, 1], [2415, 2460, 1, 0], [2500, 2700, 1, 1], [3130, 3175, .5, 1], [3175, 3215, 1, 2], [3215, 3260, 1, 1], [3260, 3400, .5, .5], [3417, 3490, 1, 1],
  [3600, 3735, .5, .5], [3735, 3757, 2, 1], [3757, 3797, 1, 0], [3797, 3842, 1, 2], [3842, 3866, 0, 1], [3866, 3890, 2, 2], [3890, 3960, 1, 1], [3960, 4056, 1, 0], [4056, 4235, .5, 0],
  [4235, 4263, 2, 0], [4385, 4525, .5, .5], [4525, 4560, .5, 2], [4560, 4640, 1, 1],
];
/** how many people walk on this piece of the pavement of Murree Road */
export const strollers = (side, s0, s1) => side === 'north' ? MURREE.reduce((n, [a, b, walk]) => n + Math.max(0, Math.min(b, s1) - Math.max(a, s0)) / 20 * walk, 0) : 0;
