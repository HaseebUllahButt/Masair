// Hamilton Road, the first 130 m: from the gate of Raja Bazaar at Dingi Khoi to the junction with Tyre Bazaar and Dalgiran Bazar, house by house.
// Metres: a = along the road from its start at Dingi Khoi to the west, l = beside its line, north is more than 0. The rest of the road stays bare: no picture shows it.
// SEEN: 0 to about 75 m in a street picture of August 2026 from the gate (good to 2 m near the gate, to 5 m at 60 m); the houses at the junction in a photo of 19 July 2024 (KartaView 2014038521, good to about 5 m).
// ESTIMATED (est): the houses from 74 to 109 m south and from 66 to 113 m north, the depth of all houses, and what the shops sell. They look like their neighbours and have no name and no board.
// Only two names can be read, both at the junction. No phone numbers, no faces, no marks of makers: every board is drawn by us in plain letters.
import { B, S, f, rows, shut } from './real-banni.js';
const place = rows('Hamilton'), open = { open: 1 }, awn = { awning: 1 }, H = 'Hamilton Road';
/** a place of the road as real-banni.js counts it: metres east and south of the old mark of the tower at Banni Chowk */
const at = (a, l) => [-606.8 - .9977 * a + .067 * l, 568.08 - .067 * a - .9977 * l];
const row = (a0, a1, l, list) => place(H, at(a0, l), at(a1, l), list);
let nr = 0;
const PAINT = [0x7f7a70, 0x6f8a86, 0x8d8270, 0x77818a, 0x93887a, 0x5f7a6c], TRADE = [['spice', 'Hardware & Tools'], ['grocery', 'Awan Karyana'], ['spice', 'Copper & Steel Pots'], ['landa', 'Used Garments']];
const est = (w, levels, h, skin, wall, win, o, shop = shut, deep = 10) => [w, levels, h, 'est ' + ++nr, f(skin, wall, win, 0x44484a, 0x7d766a, { bays: Math.max(1, Math.round(w / 3.3)), ...o }), [S(0, w, shop.open ? TRADE[nr % 4][0] : 'home', null, { ...shop, ...(shop.open && { sells: TRADE[nr % 4][1] }), bays: Math.max(1, Math.round(w / 3.3)), paint: PAINT[nr % 6], plain: '#857f72' })], { deep }];

// ---- the south side, from the orange corner house of the gate to the west. About 10 m of bare concrete lie before it
const SOUTH = row(9.3, 125.8, -13.6, [
  [3, 3, 9.6, 'dark gap house', f('stain', 0x6b655b, 'none', 0x3a3d3e, 0x46403a, { bays: 1, porch: [.05, 2.95, 0x35312d, 'bars', 1, 2] }), [S(0, 3, 'grocery', null, { ...open, bays: 1, plain: '#3c3832' })], { deep: 6 }],
  [4.1, 4, 13, 'box window house', f('stain', 0xa9a598, 'none', 0x6f93ae, 0xd3d6d4, { bays: 2, boxes: [1, 2] }), [S(0, 4.1, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x8f8c84, plain: '#8b877c' })], { deep: 9 }],
  [6.7, 4, 15.3, 'tall box window house', f('stain', 0xb0aca0, 'none', 0x6f93ae, 0xd3d6d4, { bays: 2, boxes: [1, 3], crest: 0xc2beb2 }), [S(0, 6.7, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x7d8a90, plain: '#8b877c' })], { deep: 10 }],
  [13.8, 3, 11.5, 'cream house', f('stain', 0xd3cab4, 'square', 0x33383a, 0xb5ac98, { bays: 5, sills: 1 }), [S(0, 7.3, 'cloth', null, { ...shut, ...awn, bays: 2, paint: 0x7c7466, plain: '#b3aa96' }), S(7.3, 13.8, 'spice', null, { ...open, ...awn, bays: 2, plain: '#8f8878', sells: 'Hardware & Tools' })], { deep: 10 }],
  [15.8, 4, 16.4, 'grey glass plaza', f('panel', 0xc3c7c7, 'full', 0x6d8488, 0xa9aeae, { bays: 4, fin: 0xe3e3de, crest: 0x4a5054 }), [S(0, 8.2, 'home', null, { ...shut, bays: 2, paint: 0x9aa0a0, plain: '#b4b8b8' }), S(8.2, 15.8, 'home', null, { ...shut, bays: 3, paint: 0x8d9294, plain: '#b4b8b8' })], { deep: 10 }],
  [5.1, 4, 14.4, 'narrow grey house', f('panel', 0xb9bfc2, 'square', 0x4c5a62, 0xd9dad6, { bays: 2, pier: 0xd2d3ce }), [S(0, 5.1, 'home', null, { ...shut, bays: 2, paint: 0x7d8285, plain: '#a5a9a9' })], { deep: 10 }],
  [8.8, 4, 13.4, 'grey balcony house', f('stain', 0xaaa496, 'square', 0x44494a, 0x7d766a, { bays: 3, porch: [.3, 8.5, 0x5f5a52, 'bars', 2, 3] }), [S(0, 8.8, 'grocery', null, { ...open, ...awn, bays: 3, plain: '#6f6a5f' })], { deep: 10 }],
  [8, 3, 10.8, 'stained grey house', f('concrete', 0xa39d90, 'few', 0x3f4446, 0x7a7468, { bays: 3, flank: 1 }), [S(0, 8, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x4f7a6a, plain: '#7f796c' })], { deep: 10 }],
  est(9, 3, 10.4, 'stain', 0xbcb29c, 'square', { porch: [.3, 8.7, 0x6d5f4e, 'bars', 1, 2] }, { ...open, ...awn }),
  est(7.8, 2, 7.4, 'stain', 0x9f8f78, 'few', {}, shut),
  est(9, 4, 13.2, 'stain', 0xb3ac9e, 'square', { bays: 3, belt: 0x8f887a }, { ...shut, ...awn }),
  est(8.2, 3, 10, 'brick', 0x8f7a66, 'square', { porch: [.3, 7.9, 0x8a8478, 'ledge', 1, 2] }, open),
  [6, 4, 13.4, 'glass front house', f('panel', 0x8b9092, 'full', 0x6f8a8c, 0x4a4d50, { bays: 1, pier: 0x5e2b33 }), [S(0, 6, 'home', B(null, 'توکل', '#23407c', '#f3f3ef'), { ...shut, bays: 2, paint: 0x3b3b3b })], { deep: 10 }],
  [6.4, 4, 14, 'white tile house', f('stone', 0xd9d3c6, 'square', 0x3f4549, 0x5d5a55, { bays: 1, hoods: 0xd9c386 }), [S(0, 6.4, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x8c8e8c, plain: '#bfb79f' })], { deep: 10 }],
  [4.8, 3, 10.2, 'broken brick house', f('concrete', 0x98948a, 'few', 0x393a39, 0x6f6a60, { bays: 1, side: ['stain', 0xb9a068], sheets: [[.1, 4.7, 2.75, 3.6, 0x8f9696]] }), [S(0, 4.8, 'grocery', null, { ...shut, bays: 1, paint: 0x6f7274, plain: '#8f9696' })], { deep: 10 }],
]); // then the mouth of Dalgiran Bazar

// ---- the north side, from the junction back to the lane at Dingi Khoi. The back of the first house runs beside Tyre Bazaar
const WEST = .5632, NORTH = row(113.05, 10.2, 5.6, [
  est(7.85, 3, 10, 'stain', 0xa89c86, 'square', { porch: [.3, 7.5, 0x7a7468, 'bars', 1, 2] }, { ...shut, ...awn }),
  est(7.4, 2, 7.2, 'brick', 0x937c66, 'few', {}, open),
  est(9.4, 3, 10.6, 'stain', 0xbab09a, 'square', { porch: [.3, 9.1, 0x5c4a3a, 'bars', 1, 1] }, { ...open, ...awn }),
  est(8.2, 2, 7.6, 'stain', 0x978a76, 'square', { gallery: [.4, 7.8, 0x5c4636, 0x7d7a72] }, shut),
  est(9.2, 3, 9.8, 'concrete', 0x9d978a, 'few', {}, { ...shut, ...awn }),
  est(5, 3, 10.8, 'stain', 0xb1a48c, 'square', {}, open),
  [9, 3, 9.8, 'old brown house', f('stain', 0x94846e, 'few', 0x3f4244, 0x6a5c4a, { bays: 3, gallery: [.4, 8.6, 0x59442f, 0x76736b] }), [S(0, 9, 'grocery', null, { ...open, ...awn, bays: 3, plain: '#5f5546' })], { deep: 10 }],
  [8.6, 3, 10.4, 'old grey house', f('stain', 0xa79f90, 'square', 0x44494a, 0x6f685c, { bays: 3, porch: [.3, 8.3, 0x4f4a42, 'bars', 1, 2] }), [S(0, 8.6, 'home', null, { ...shut, ...awn, bays: 3, paint: 0x8a7a62, plain: '#6f695d' })], { deep: 10 }],
  [9.4, 3, 9.6, 'uneven roof house', f('concrete', 0x9a9385, 'few', 0x3a3c3c, 0x6d6659, { bays: 3 }), [S(0, 4.7, 'grocery', null, { ...open, bays: 1, plain: '#5a5448' }), S(4.7, 9.4, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x5f7f92, plain: '#7a7366' })], { deep: 10 }],
  [10.8, 3, 11, 'stained beige house', f('stain', 0xbbaa8c, 'square', 0x474a48, 0x857660, { bays: 3, porch: [.3, 10.5, 0x7a6a54, 'jali', 1, 2] }), [S(0, 5.4, 'spice', null, { ...open, ...awn, bays: 1, plain: '#7d735f', sells: 'Copper & Steel Pots' }), S(5.4, 10.8, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x7f8a80, plain: '#7d735f' })], { deep: 10 }],
  [5.6, 3, 11, 'house with the orange cloth', f('stain', 0x988a74, 'square', 0x42413c, 0x5f4a38, { bays: 2, porch: [.2, 5.4, 0x55402f, 'bars', 1, 2], sheets: [[2.6, 5.2, 3.9, 6.8, 0xc2502c]] }), [S(0, 5.6, 'landa', null, { ...open, ...awn, bays: 1, plain: '#5f5546', sells: 'Bags & Jackets' })], { deep: 10, things: [{ t: 'kerbBlock', kind: 'warn', u: 1.3, d: 1.2 }, { t: 'kerbBlock', kind: 'warn', u: 4.2, d: 1.2 }] }],
  [8.2, 3, 12.8, 'tall blue window house', f('stain', 0xb3a78f, 'few', 0x5f8a94, 0x7d7462, { bays: 2, strip: [4.9, 7.4, 0x5d8c98], room: 0xd2b552 }), [S(0, 8.2, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#6a6254' })], { deep: 10, things: [{ t: 'kerbBlock', kind: 'warn', u: 3.3, d: 1.2 }, { t: 'kerbBlock', kind: 'warn', u: 7.2, d: 1.2 }] }],
  [4.2, 3, 10, 'iron bar house', f('stain', 0xb0a48e, 'square', 0x3f3b36, 0x7a4a3a, { bays: 1, cage: 0x7d4d40 }), [S(0, 4.2, 'print', null, { ...open, ...awn, bays: 1, plain: '#5a5145' })], { deep: 8 }],
]);
NORTH[0].skew = [WEST, 0];
/** the same corner house from the lane at Dingi Khoi: two floors behind thin brown iron bars, garlands below */
const CORNER = place('lane', at(6, 5.6), at(6, 13.6), [[8, 3, 10, 'iron bar corner', f('stain', 0xb0a48e, 'square', 0x3f3b36, 0x7a4a3a, { bays: 3, cage: 0x7d4d40, side: ['stain', 0xaa9f8b], turn: 1 }), [S(0, 4, 'print', null, { ...open, ...awn, bays: 1, plain: '#5a5145' }), S(4, 8, 'modern', null, { ...open, ...awn, bays: 1, plain: '#cfd6d8', sells: 'Toy Shop' })], { deep: 4.15 }]]);
/** across that lane: the old house with timber balconies under sloping roofs, a long light blue cloth before its first floor. Garlands and paper flowers for weddings below */
const GARLANDS = place(H, at(-5, 5.6), at(-14, 5.6), [[9, 3, 11.6, 'garland house', f('stain', 0x8b7c68, 'none', 0x44484a, 0x57432f, { bays: 3, porch: [.1, 8.9, 0x5a4a38, 'bars', 1, 2], eave: 0x544a40, hang: 1, sheets: [[.05, 8.95, 3.35, 4.85, 0x9fbcc6], [.05, 8.95, 4.85, 5.25, 0xa32c30]] }), [S(0, 9, 'modern', null, { ...open, bays: 2, plain: '#6f6452', sells: 'Toy Shop' })], { deep: 8 }]]);
/** the corner shop at the junction. Its door looks to Tyre Bazaar, its long side with the striped tiles to Hamilton Road */
const PLASTIC = place('Tyre Bazaar', at(115, 12.4), at(117.45, 8.05), [[5, 2, 7, 'corner plastic shop', f('stain', 0xa99a84, 'few', 0x43423e, 0x6d6252, { bays: 1, tiles: [0xcbc0b2, 0x4c443c, 0xe0dbd4] }), [S(.9, 3.9, 'home', B(null, 'نیو کارنر پلاسٹک', '#7a6a55', '#e6c24a'), { ...shut, bays: 1, paint: 0xc9a48a })], { deep: 5 }]]);
export const HAMILTON = [...SOUTH, ...PLASTIC, ...NORTH, ...CORNER, ...GARLANDS].map(r => ({ ...r, calm: 1 }));

/** The poles of this part, each between two shops: [metre, metres from the asphalt, kind], north side (1) and south side (-1). SEEN, good to about 2 m: the two steel masts south near 14 and 18 m, the one north near 12 m (August 2026), the one at the mouth of
 *  Dalgiran Bazar (July 2024). ESTIMATED: the others. North there is only 1.8 m before the shops, so a mast stands between two awnings */
export const POLES = {
  1: [[14.7, .72, 'steel', 1], [48.4, .72, '', 1], [80.2, .72, 'steel', 1], [105.2, .72, '', 1]],
  '-1': [[14.7, 6.6, 'steel'], [19, 6.6, 'steel'], [48.4, 6.6], [80.2, 6.6, 'steel'], [105.2, 6.6], [125.4, 6.6, 'steel']],
  over: [[0, 0], [1, 2], [2, 3], [3, 4]], // the wires go across the road from the north masts to these south masts: beside the north shops there is no room for them
};
