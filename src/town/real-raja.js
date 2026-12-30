// The houses behind the brick arches of Raja Bazaar, the walking street: one closed row on both sides from gate to gate, open only at the side lanes. Behind each arch
// stands one shop. Read from street pictures of July and August 2026 at both ends (.pindi-data/ref/landmarks/raja: n1 to n4 and gt3 at Dingi Khoi, fa1 at Fowara Chowk). Seen: one closed row on both
// sides, houses of 4 and 5 floors directly behind the arches, narrow, grey, cream and dark, with bands of glass and balconies; the houses next to both ends (NORTH, SOUTH). Not seen: the
// order of the houses between (ROW), and the shops behind the arches. They sell what the board on their arch says and carry no names.
import { A, T, N, HALF, DEEP, bays, bare, boardOf } from '../landmarks/raja/bays.js';

/** the ground floor reaches over the arches (5.2 m), so that the upper floors begin above them */
const GROUND = 5.8, FLOOR = 2.75, LINE = HALF + DEEP + .12;
const SELLS = { dawa: ['spice', 'Herbal Medicine'], attar: ['spice', 'Herbal Medicine'], madina: ['cloth', 'Al-Karam Cloth House'], cloth: ['cloth', 'Lahore Lawn Centre'], dress: ['cloth', 'Bridal Collection'], cap: ['cloth', 'Kids Wear'], dari: ['landa', 'Blankets & Quilts'],
  bartan: ['home', 'Crockery Centre'], perfume: ['modern', 'Cosmetics Corner'], shoes: ['shoes', 'Pak Shoes'], jewel: ['jewel', 'Noor Jewellers'], toys: ['modern', 'Toy Shop'], store: ['grocery', 'Awan Karyana'], khayyam: ['food', 'Shan Biryani'] };
const NO_BOARD = [['home', 'Crockery Centre'], ['cloth', 'Bridal Collection'], ['shoes', 'Khussa House'], ['modern', 'Toy Shop']]; // dowry goods and the like
const glass = { skin: 'stain', wall: 0xc4bfa6, win: 'band', glass: 0x93aeac, frame: 0xdcdacd, rail: 1 }, blue = { skin: 'panel', wall: 0xcdb04c, win: 'full', glass: 0x2f7ba6, frame: 0xcdb04c, bays: 1 }, grey = { skin: 'stain', wall: 0x9d9c94, win: 'square', glass: 0x5b6a66, frame: 0x77766e },
  white = { skin: 'plaster', wall: 0xd3d1c7, win: 'band', glass: 0x6f978a, frame: 0xb9bdb6 }, dark = { skin: 'panel', wall: 0x74787a, win: 'band', glass: 0x3b464b, frame: 0x565b5e, rail: 1 }, cream = { skin: 'plaster', wall: 0xcbbd9c, win: 'square', glass: 0x66706c, frame: 0x8c8577 }, raw = { skin: 'concrete', wall: 0xa7a298, win: 'few', glass: 0x4e5654, frame: 0x6f6c65 };
const pink = { skin: 'plaster', wall: 0xc79a96, win: 'square', glass: 0x5f6a6a, frame: 0xa87874 }, tan = { skin: 'plaster', wall: 0xc9bfa2, win: 'band', glass: 0x7f9490, frame: 0xc0714a }, steel = { skin: 'panel', wall: 0xb4b9bc, win: 'none', crest: 0xb02a2e };
// [arches, floors, face, depth, height]. No face: the game draws one of its own house forms, with balconies, air coolers and washing (building.js, look raja).
// Seen: at the Dingi Khoi end the houses beside the two corner houses, at the Fowara end the low steel box with the red edge, the big trees over the arches and the first houses after them
const NORTH = { west: [[3, 4, glass], [1, 5, blue], [2, 4, grey], [2, 5, white]], east: [[1, 3, { ...cream, win: 'band', glass: 0x3a4347 }], [2, 5, dark], [2, 4, grey], [2, 4]] }; // from the corner to the south
const SOUTH = { west: [[2, 2, steel, 2.6, 9.6], [6, 1, steel, 5, 5.95], [2, 6, tan], [1, 5, pink], [2, 6, grey], [2, 4], [2, 5, dark]], east: [] }; // from the gate to the north
const ROW = [[3, 4], [2, 5], [2, 4, cream], [2, 4], [2, 5, dark], [3, 4], [2, 5], [2, 4, white], [3, 4], [2, 5, raw], [2, 4], [3, 5], [2, 4, grey], [2, 4], [2, 5], [3, 4, glass]]; // estimated

/** Bohar Bazaar and Qasai Gali run at a slant, Ganj Mandi Road passes close by: the orange corner house begins behind the last arch: so many metres the house ends before its arches do. end: 0 its south end, 1 its north end */
const trim = (side, s, end) => (side === 'west' && !end && s < 8.1 || side === 'west' && end && s > 360 ? 1.5 : side === 'east' && end && Math.abs(s - 305) < .1 ? 1.2 : side === 'east' && !end && Math.abs(s - 334) < .1 ? 1.5 : 0);

function row(side) {
  const out = [], sg = side === 'west' ? -1 : 1, runs = []; let run = null;
  for (const b of bays(side)) { if (bare(side, b[0])) continue; if (!run || b[4]) runs.push(run = []); run.push(b); }
  let turn = side === 'west' ? 0 : 7;
  for (const r of runs) {
    const parts = [], head = r === runs[0] ? SOUTH[side] : []; let left = r.length; for (const h of head) left -= h[0]; if (r === runs.at(-1)) for (const h of NORTH[side]) { parts.unshift(h); left -= h[0]; }
    const own = [...head]; while (left > 0) { const h = ROW[turn++ % ROW.length], n = left - h[0] === 1 ? h[0] + 1 : Math.min(left, h[0]); own.push([n, h[1], h[2]]); left -= n; } parts.unshift(...own);
    let i = 0; for (const [n, levels, face, deep, high] of parts) {
      const B = r.slice(i, i + n), end = B.at(-1), a = B[0][0] - B[0][1] / 2 + trim(side, B[0][0] - B[0][1] / 2, 0), z = end[0] + end[1] / 2 - trim(side, end[0] + end[1] / 2, 1), s = (a + z) / 2, w = z - a; i += n;
      const shops = B.map(b => { const k = b[3], key = boardOf(side, k), [trade, sells] = key ? SELLS[key] : NO_BOARD[k % NO_BOARD.length], p = Math.max(a, b[0] - b[1] / 2), q = Math.min(z, b[0] + b[1] / 2), u = sg < 0 ? [p - a, q - a] : [z - q, z - p]; // a buyer before the west row has the south on the left
        return { u: u.map(v => +v.toFixed(2)), trade, sells, open: 1, plain: ['#3a3d40', '#6d6a62', '#4a4238', '#7b7568'][k % 4], ...((k * 7 + (sg > 0 ? 3 : 0)) % 10 < 2 ? { state: 'shut' } : {}) }; }); if (sg > 0) shops.reverse();
      out.push({ street: 'Raja Bazar', side, name: `Arches ${side} ${B[0][3]}`, x: +(A[0] + T[0] * s + N[0] * sg * LINE).toFixed(2), z: +(A[1] + T[1] * s + N[1] * sg * LINE).toFixed(2), w: +(w - .04).toFixed(2), along: T, out: [N[0] * sg, N[1] * sg], levels, ground: levels > 1 ? GROUND : 4.5, h: high ?? (levels > 1 ? +(GROUND + (levels - 1) * FLOOR).toFixed(2) : 4.9), over: 5.65,
        ...(deep ? { deep } : {}), ...(levels > 1 ? {} : { deep: 5, trees: [[w * .12, -8.8, 2], [w * .36, -9.4, 8], [w * .62, -8.8, 2], [w * .88, -9.4, 8]] }), face: face && { ...face, bays: face.bays ?? n + 1 }, shops });
    }
  }
  return out;
}
/** the old corner house at the east side of the Dingi Khoi gate: stained plaster, a row of pointed windows with blue glass, green boards that cannot be read (n2) */
const s_ = 363.55, corner = { street: 'Raja Bazar', side: 'east', name: 'Arches east corner', x: +(A[0] + T[0] * s_ + N[0] * (LINE - .3)).toFixed(2), z: +(A[1] + T[1] * s_ + N[1] * (LINE - .3)).toFixed(2), w: 4.4, along: T, out: N, levels: 3, ground: 3.7, h: 8.9, over: 3.2, deep: 9,
  face: { flank: 1, skin: 'stain', wall: 0xc6c1b3, win: 'pointed', above: 'square', glass: 0x5a93b4, frame: 0x35564f, bays: 3 }, shops: [{ u: [0, 4.4], trade: 'spice', sells: 'Herbal Medicine', state: 'shut', plain: '#3f7a64' }] };
export const RAJA = [...row('west'), ...row('east'), corner];
