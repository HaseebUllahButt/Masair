// Tyre Bazaar, all of it: from Hamilton Road (metre 0) to Bansoon Wala Chowk (metre 168), house by house.
// Metres: s = along the road from Hamilton Road to the north-east, l = beside its line, south-east is more than 0.
// SEEN: 21 photos of one ride on 19 July 2024 (KartaView 2014038201 to 2014038521). Each edge was measured in two or three of them, good to about 3 m, near the crossing to about 5 m.
// ESTIMATED (est): the two houses from 18 to 40 m south-east, seen only from the side, the depth of all houses, and the upper floors that awnings hide.
// Names stand here only where they can be read. No phone numbers, no faces, no marks of makers: every board is drawn by us in plain letters.
import { B, S, f, rows, shut } from './real-banni.js';
const place = rows('Tyre'), T = 'Tyre Bazaar', open = { open: 1 }, awn = { awning: 1 }, tyres = { ...open, sells: 'Tyre House' };
/** the line of the road: its metre, x, z and direction where it turns */
const LINE = [[0, -1010.99, -1833.32, .5362, -.8440], [35.07, -992.16, -1862.9, .8058, -.5924], [78.84, -956.9, -1888.83, .8097, -.5870], [97.38, -941.89, -1899.71, .8643, -.5030]];
const at = (s, l) => { const [s0, x, z, c, d] = LINE.findLast(q => s >= q[0]), t = s - s0; return xz(x + c * t - d * l, z + d * t + c * l); }, xz = (x, z) => [x + 275.2, z + 2392.78];
const row = (s0, l0, s1, l1, list) => place(T, at(s0, l0), at(s1, l1), list), RUST = 0x7a2f28, BLUE = 0x2f5f8f, GREEN = 0x2f7a3c, GREY = 0x8d8c88, WOOD = 0x3d2f25;
const GHAURI = o => B('GHAURI TYRES', null, '#26282b', '#f1efe6', o);

// ---- the corner house between Tyre Bazaar and the lane to Dingi Khoi: white, with pointed windows, its narrow front looks at the chowk
const CORNER = place(T, xz(-885.6, -1918), xz(-889.6, -1921.5), [[5.3, 3, 11.4, 'pointed window corner', f('plaster', 0xdedbd2, 'pointed', 0x2f3436, 0xe9e7e1, { bays: 3, porch: [0, 5.3, 0x2f2f30, 'bars', 1, 2] }), [S(0, 5.3, 'phone', null, { ...shut, bays: 2, paint: 0xb5502e, plain: '#cfc9bd' })], { deep: 4 }]]);
CORNER[0].skew = [-.88, -.334];

// ---- the south-east side, from the chowk to Hamilton Road
const EAST = [
  ...row(149.1, 7.7, 136.7, 7.7, [
    [8.5, 3, 11, 'charcoal house', f('panel', 0x45484c, 'few', 0xd6d4ce, 0xa8262c, { bays: 4, belt: 0xa3252b, porch: [0, 8.5, 0xc4c4c0, 'bars', 2, 2], rings: [[.2, 2.4]] }), [S(0, 2.4, 'auto', null, { ...tyres, ...awn, bays: 1, plain: '#6b6a66' }), S(2.4, 8.5, 'auto', null, { ...shut, ...awn, bays: 2, paint: 0x6e2622, plain: '#6b6a66' })], { deep: 10, boards: [B(null, 'الحاج سنٹر', '#45484c', '#d9d7d0', { u: 6.1, v: 6.3, w: 1.9 })] }],
    [4, 3, 10.4, 'narrow grey corner', f('stain', 0xb9b7b0, 'few', 0x4a5054, 0xd9d8d2, { bays: 1, jali: [.5, 3.5, 0xd2d0c9] }), [S(0, 4, 'home', null, { ...shut, bays: 1, paint: BLUE, plain: '#9b9890' })], { deep: 10 }]]),
  ...row(136.7, 7.7, 109, 7.6, [ // behind an old wall: the yellow house with its iron balcony. No sign says what it is
    [5.2, 0, 3.1, 'old gate wall', { skin: 'brick', wall: 0xa9926c, gate: 0x1e2022 }, [], { open: false, deep: 4 }],
    [20.4, 2, 9.2, 'yellow balcony house', f('stain', 0xcfa95a, 'few', 0x2f5a94, 0x7a5a34, { bays: 5, blank: 1, porch: [.4, 20, 0x5e3a2a, 'bars', 1, 1] }), [], { open: false, deep: 12, things: [{ t: 'gasCage', u: 3.6, d: 1.15 }] }],
    [2.1, 0, 2.6, 'old white wall', { skin: 'brick', wall: 0xc9c2b2 }, [], { open: false, deep: 4 }]]),
  // then a lane without a name, about 5 m of rough ground
  ...row(103.6, 7.6, 77, 7.5, [
    [8.2, 2, 7.4, 'timber house with blue shutter', f('timber', WOOD, 'few', 0x23211f, 0x57432f, { bays: 3, gallery: [.2, 8, 0x4a3729, 0x5d574f] }), [S(0, 3.9, 'auto', B(null, 'سروس ٹائر', '#7a2f28', '#d8b9a8'), { ...shut, bays: 1, paint: RUST }), S(3.9, 8.2, 'auto', B('S.G.T', 'شاہ جی ٹریڈرز', '#b3282c', '#f0c93a'), { ...shut, ...awn, bays: 1, paint: BLUE })], { deep: 10 }],
    [8.2, 2, 7.6, 'long timber balcony', f('timber', WOOD, 'few', 0x23211f, 0x57432f, { bays: 3, gallery: [.1, 8.1, 0x46341f, 0x5d574f] }), [S(0, 5.4, 'auto', null, { ...shut, ...awn, bays: 2, paint: GREY, plain: '#6f675a' }), S(5.4, 8.2, 'auto', B(null, 'کراچی', '#e2dcae', '#b03028'), { ...shut, bays: 1, paint: RUST })], { deep: 10 }],
    [10.2, 2, 7.5, 'brick pier house', f('timber', 0x463628, 'few', 0x23211f, 0x57432f, { bays: 4, gallery: [.1, 10.1, 0x4a3729, 0x5d574f], rings: [[7.2, 10]] }), [S(0, 1.2, 'home', null, { wall: 0x9a7a62 }), S(1.2, 4.4, 'auto', B(null, 'نعمان', '#d9d2c2', '#3b3a38'), { ...shut, bays: 1, paint: BLUE }), S(4.4, 5.4, 'home', null, { wall: 0xcac2b2 }), S(5.4, 10.2, 'auto', null, { ...shut, bays: 2, paint: GREY, plain: '#4a4238' })], { deep: 10 }]]),
  ...row(77, 7.5, 62, 6.5, [
    [15, 2, 7.6, 'row of hanging rims', f('timber', 0x3a2d23, 'few', 0x1f1d1b, 0x57432f, { bays: 5, gallery: [.1, 14.9, 0x46341f, 0x5d574f], rings: [[.4, 3], [6.4, 14.4]], sheets: [[11.9, 14.3, 5, 6.7, 0x7fb6d6]] }), [S(0, 3.2, 'auto', B(null, 'ملک یعقوب', '#e6e6e0', '#27489a'), { ...shut, bays: 1, paint: GREY }), S(3.2, 5.4, 'home', null, { wall: 0x94705a }), S(5.4, 9.8, 'auto', B(null, 'ہزارہ', '#e3b72e', '#b3282c'), { ...shut, bays: 1, paint: GREY }), S(9.8, 15, 'auto', null, { ...shut, bays: 2, paint: GREY, plain: '#3f3a33' })], { deep: 10, boards: [GHAURI({ u: 8.2, v: 5, w: 3.4 })] }]]),
  ...row(62, 6.5, 40, 6.2, [
    [12, 3, 10.2, 'green shutter house', f('brick', 0x957a66, 'few', 0x33302c, 0x6a5a4c, { bays: 3 }), [S(0, 6, 'auto', B(null, 'ندیم ٹائر سنٹر', '#ded9c8', '#1f3f34'), { ...shut, ...awn, bays: 1, paint: GREEN }), S(6, 10.6, 'auto', null, { ...shut, ...awn, bays: 1, paint: GREEN, plain: '#3f8a4a' }), S(10.6, 12, 'home', null, { ...shut, bays: 1, paint: 0x3f8a5a, plain: '#8d8778' })], { deep: 10 }],
    [10, 4, 14.2, 'bare plaster tower', f('stain', 0x98948a, 'few', 0x3f4244, 0x7d786c, { bays: 3, rings: [[4.4, 9.6]] }), [S(0, 3.2, 'auto', null, { ...shut, bays: 1, paint: 0xa04038, plain: '#6d675c' }), S(3.2, 4.4, 'home', null, { wall: 0xb0a898 }), S(4.4, 7.4, 'auto', null, { ...shut, bays: 1, paint: RUST, plain: '#5d574d' }), S(7.4, 10, 'auto', null, { ...shut, bays: 1, paint: BLUE, plain: '#5d574d' })], { deep: 10 }]]),
  ...row(40, 6.2, 18, 6.6, [
    [11.4, 3, 10.6, 'est awning house', f('stain', 0xa39b8a, 'square', 0x3f4448, 0x7a7466, { bays: 3 }), [S(0, 5.7, 'auto', null, { ...tyres, ...awn, bays: 1, plain: '#5d574d' }), S(5.7, 11.4, 'home', null, { ...shut, ...awn, bays: 2, paint: GREY, plain: '#6d675c' })], { deep: 9 }],
    [10.6, 3, 9.8, 'est cloth roof house', f('concrete', 0x98938a, 'few', 0x3f4448, 0x7a7466, { bays: 3 }), [S(0, 10.6, 'home', null, { ...shut, ...awn, bays: 3, paint: 0x7f786c, plain: '#6d675c' })], { deep: 9 }]]),
];
EAST.find(r => /bare plaster/.test(r.name)).skew = [0, .19]; EAST.find(r => /est awning/.test(r.name)).skew = [.19, 0]; EAST.find(r => /est cloth/.test(r.name)).skew = [0, .2]; // the road turns here: the houses of the inner side are narrower at the back

// ---- the north-west side, from Hamilton Road to the chowk
const WEST = [
  ...row(8.6, -5.4, 35.2, -5.5, [
    [7, 4, 14, 'grey balcony corner', f('concrete', 0x8f8b82, 'square', 0x3f4448, 0x6a655a, { bays: 2, porch: [.3, 6.7, 0x7a756a, 'ledge', 1, 3] }), [S(0, 7, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#5f5a4f' })], { deep: 9 }],
    [7.4, 4, 13.6, 'orange balcony house', f('stain', 0xb0785a, 'few', 0x3f4448, 0x8a5a44, { bays: 2, porch: [.4, 7, 0xb87a5c, 'jali', 1, 3], side: ['stain', 0x9a8f7e] }), [S(0, 7.4, 'grocery', null, { ...shut, ...awn, bays: 2, paint: GREY, plain: '#6d6458' })], { deep: 9 }],
    [5.4, 2, 7.2, 'broken brick floor', f('brick', 0x9a7660, 'none', 0x3a3430, 0x6d5a4a, { bays: 1 }), [S(0, 5.4, 'grocery', null, { ...shut, bays: 1, paint: 0x6d6a64, plain: '#c9c5b8' })], { deep: 9 }],
    [6.8, 2, 8.2, 'white arched house', f('stain', 0xd6d1c4, 'arch', 0x35322e, 0xb7ab98, { bays: 3 }), [S(0, 3.2, 'grocery', null, { ...shut, ...awn, bays: 1, paint: 0xb5b0a2, plain: '#c4523f' }), S(3.2, 6.8, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#3f6a55' })], { deep: 9 }]]),
  ...row(35.4, -5.5, 55.6, -5.6, [
    [9.8, 3, 10.6, 'bare wall house', f('stain', 0xa8a193, 'none', 0x4a4a46, 0x7d786c, { bays: 3 }), [S(0, 6.8, 'home', null, { ...shut, bays: 2, paint: 0xa09a8c, plain: '#8d8778' }), S(6.8, 9.8, 'grocery', null, { ...open, bays: 1, plain: '#8d8778' })], { deep: 9, boards: [B('GAULZAR KARYANA STORE', null, '#d6d3c6', '#5f645c', { u: 1.4, v: 3.9, w: 3.8 })] }],
    [10.4, 2, 7.2, 'low brick shops', f('brick', 0x977562, 'few', 0x3a3430, 0x6d5a4a, { bays: 3, rings: [[6.6, 10]] }), [S(0, 5.2, 'auto', B(null, 'جاپان ٹائر سنٹر', '#a02a30', '#f3efe6'), { ...shut, ...awn, bays: 1, paint: 0x9a948a }), S(5.2, 10.4, 'auto', null, { ...tyres, ...awn, bays: 1, plain: '#5d574d' })], { deep: 9 }]]),
  ...row(55.6, -5.6, 76, -5.8, [
    [4.6, 4, 13.4, 'sky blue house', f('plaster', 0x6f9bd0, 'square', 0x2b3038, 0x3a4660, { bays: 1, belt: 0xa9c4e2 }), [S(0, 4.6, 'auto', null, { ...shut, bays: 1, paint: 0x8d96a0, plain: '#5f86b8' })], { deep: 10 }],
    [3.2, 4, 13, 'chequered tile house', f('stone', 0xd3cabf, 'none', 0x4a4a46, 0xa99c92, { bays: 1, chequer: [0x9a857a, 0xe4ded4] }), [S(0, 3.2, 'auto', null, { ...shut, bays: 1, paint: 0x9aa0a4, plain: '#8d8072' })], { deep: 10, boards: [B('ZAWAR KHAN TYRE CENTER', null, '#e8c437', '#22405c', { u: .15, v: 5.4, w: 2.9 })] }],
    [8, 4, 13.6, 'pierced balcony house', f('stain', 0xa29c8f, 'square', 0x4a5258, 0x77726a, { bays: 2, porch: [.3, 7.7, 0x8f8a7e, 'jali', 1, 3] }), [S(0, 8, 'home', null, { ...shut, bays: 2, paint: GREY, plain: '#77726a' })], { deep: 10 }],
    [4.6, 5, 16.2, 'tall cream house', f('plaster', 0xd8bb92, 'few', 0x4a4a46, 0xb09470, { bays: 1, side: ['plaster', 0xd8bb92] }), [S(0, 4.6, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#8d8072' })], { deep: 10 }]]),
  ...row(76, -5.8, 96.8, -5.7, [
    [10.2, 2, 8, 'dark timber house', f('timber', 0x44362b, 'few', 0x24211e, 0x57432f, { bays: 4, gallery: [.2, 10, 0x4a3a2c, 0x4b4640] }), [S(0, 3.4, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#e2e0d8' }), S(3.4, 6.8, 'home', null, { ...shut, bays: 1, paint: 0x44607c, plain: '#c9c5b8' }), S(6.8, 10.2, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x6a5f54, plain: '#4f7a68' })], { deep: 10 }],
    [10.6, 4, 13.2, 'pierced wall house', f('brick', 0x9a8272, 'few', 0x3f4244, 0x6d6055, { bays: 3, jali: [.2, 10.4, 0x9c9484] }), [S(0, 2.8, 'home', null, { ...shut, bays: 1, paint: 0x6d3a32, plain: '#77716a' }), S(2.8, 5.4, 'shoes', B(null, 'نزیر شوز', '#c02c34', '#f6f2ea'), { ...shut, bays: 1, paint: 0x35485e }), S(5.4, 8.6, 'shoes', B(null, 'عماد اینڈ لاثانی شوز', '#eeeae0', '#c02c34'), { ...shut, bays: 1, paint: RUST }), S(8.6, 10.6, 'home', null, { ...shut, bays: 1, paint: 0x2a2a2c, plain: '#5d574d' })], { deep: 10, things: [{ t: 'cooler', u: 6.4, d: .6 }] }]]),
  ...row(96.8, -5.7, 114.5, -5.3, [
    [5, 4, 13.2, 'brown rail house', f('plaster', 0xd9d6cc, 'square', 0x53636c, 0x8a8a84, { bays: 1, porch: [.2, 4.8, 0x6d3a30, 'bars', 1, 3] }), [S(0, 5, 'home', null, { ...shut, ...awn, bays: 1, paint: GREY, plain: '#8d8778' })], { deep: 10 }],
    [3, 4, 12, 'narrow brick house', f('brick', 0x9a7a66, 'square', 0x3f4244, 0x6d6055, { bays: 1 }), [S(0, 3, 'auto', null, { ...shut, ...awn, bays: 1, paint: RUST, plain: '#5d574d' })], { deep: 10 }],
    [6, 4, 13.6, 'white grille house', f('plaster', 0xd8d3c4, 'square', 0x3c4246, 0xe9e6dc, { bays: 2, porch: [.2, 5.8, 0xcfc9ba, 'ledge', 1, 3] }), [S(0, 6, 'auto', null, { ...shut, ...awn, bays: 2, paint: 0x8a7d70, plain: '#77716a' })], { deep: 10, boards: [GHAURI({ u: .5, v: 4.6, w: 5 })] }],
    [3.6, 4, 14, 'blue frame house', f('plaster', 0xb9b5ab, 'square', 0x4f6a8c, 0x4a6ad0, { bays: 1, pier: 0x4a68cc, side: ['stain', 0xa39d92] }), [S(0, 3.6, 'auto', null, { ...shut, bays: 1, paint: 0x8a7d70, plain: '#77716a' })], { deep: 10, boards: [B('AL-FAZAL TRADERS', null, '#dcd8c6', '#2c2f33', { u: .3, v: 6.6, w: 3 })] }]]),
  ...row(114.5, -5.3, 147, -4.9, [
    [5.6, 1, 4.4, 'low tyre shop', f('brick', 0x92796a, 'none', 0, 0x5d574d, { rings: [[.4, 2.2]] }), [S(0, 5.6, 'auto', null, { ...shut, bays: 2, paint: 0x7d776c, plain: '#2f3a34' })], { deep: 8 }],
    [10.2, 2, 8.4, 'shoe market', f('stain', 0xcdbf9c, 'square', 0x8f8262, 0xd8cba6, { bays: 5 }), [S(0, 3.2, 'shoes', null, { ...open, bays: 1, plain: '#6d675c' }), S(3.2, 10.2, 'shoes', null, { ...shut, bays: 3, paint: 0x3a3c3e, plain: '#6d5a4a' })], { deep: 10, boards: [B(null, 'نوبہار شوز مارکیٹ', '#efece4', '#a3262c', { u: 2.2, v: 4.4, w: 4.4 })] }],
    [11, 3, 10.6, 'glass band house', f('panel', 0x8f979c, 'full', 0x6f8c84, 0x5d666c, { bays: 4, above: 'few', rings: [[.4, 5]] }), [S(0, 5.4, 'auto', null, { ...tyres, bays: 2, plain: '#4a5258' }), S(5.4, 11, 'auto', null, { ...shut, bays: 2, paint: 0x8a7468, plain: '#4a5258' })], { deep: 10 }],
    [5.7, 3, 10.4, 'plastic shop house', f('stain', 0xa8a498, 'few', 0x4a5258, 0x77726a, { bays: 2 }), [S(0, 5.7, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x857a6e, plain: '#77716a' })], { deep: 10, boards: [B(null, 'میاں پلاسٹک', '#6d2328', '#e8c65a', { u: .6, v: 4.6, w: 4.6 })] }]]),
];
export const TYRE = [...CORNER, ...EAST, ...WEST].map(r => ({ ...r, calm: 1 }));

/** The poles, each before a pier: [metre, metres from the asphalt, kind], north-west side (-1) and south-east side (1). SEEN, good to about 3 m: the steel masts with a transformer at 40, 78, 98 and 125 m north-west,
 *  the pair at 45 m and the round pole at 131 m south-east. ESTIMATED: the others */
export const POLES = {
  '-1': [[23, .72, 'steel'], [40.5, .72, 'transformer'], [55.6, .72, 'steel'], [76, .72, 'transformer'], [96.8, .72, 'transformer'], [114.5, .72, 'steel'], [125, .72, 'transformer'], [141, .72, '']],
  1: [[29, .72, ''], [45, .72, 'steel'], [62, .72, ''], [87.2, .72, ''], [105.5, .72, 'steel'], [131.5, .72, '']],
};
