// The measures of the brick arches of Raja Bazaar, plain numbers only: walk.js draws the arches, town/real-raja.js puts a shop behind each of them.
// s: metres along the street from its south end (Fowara Chowk) to its north end (Dingi Khoi Chowk). A: s 0 in the middle of the street, T: the way north, N: the way east.
export const A = [-892.2, -1445], T = [.0685, -.99765], N = [.99765, .0685], HALF = 10, DEEP = .9, FROM = 8, TO = 361;
export const GAPS = { west: [[144, 153], [223, 231.5]], east: [[156, 164.5], [264, 270], [305, 313], [328, 334]] }; // the side lanes
const BAY = 3.7, KEYS = ['dawa', 'madina', 'cloth', 'bartan', 'perfume', 'shoes', 'cap', 'dari', 'jewel', 'toys', 'dress', 'store', 'khayyam', 'attar'];
/** the bays of one side: [middle, width, height, number, first, last of its row], in metres along the street */
export function bays(side) { const out = []; let a = FROM; for (const [g, h] of [...GAPS[side], [TO, TO]]) { const n = Math.max(1, Math.round((g - a) / BAY)), w = (g - a) / n; for (let i = 0; i < n; i++) { const k = out.length; out.push([a + (i + .5) * w, w, 5.1 + (Math.floor(k / 5) % 3) * .16, k, i === 0, i === n - 1]); } a = h; } return out; }
/** the board over an arch, or nothing: some arches have none */
export const boardOf = (side, k) => { const n = side === 'east' ? k + 4 : k; return n % 7 === 6 ? undefined : KEYS[(n * 5 + 3) % KEYS.length]; };
/** At the south end the bank leaves no ground for a house behind the east row: there the arches have shutters of their own */
export const bare = (side, s) => side === 'east' && s < 25.4;
