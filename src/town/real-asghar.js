// Asghar Mall Road, part 1: from the fork at Murree Road (metre 0) to metre 291 (north side 301), house by house, both sides. Part 2, up to the bend: real-asghar-2.js.
// Metres: m = along the road from the fork to the west, l = beside its middle line, north is more than 0. The way of the map runs the other way: its metre is 728.3 - m.
// SEEN: 35 photos of one ride on 30 June 2024 (KartaView 9103993). Corners from two or more photos are good to about 2 m, the others to about 5 m.
// Three lanes in the south and two narrow service roads in the north are the ones of the open map. They lie up to 3 m beside the gaps of the photos: the road of the map wins, the houses beside them moved by that much.
// ESTIMATED: the depth of all houses, ground floors that cars hide, and the yards behind the walls.
// Names stand here only where they can be read. No phone numbers, no faces, no marks of makers: every board is drawn by us in plain letters.
import { B, S, f, rows, shut } from './real-banni.js'; import { part2, POLES2 } from './real-asghar-2.js'; import { part3, POLES3, POLES3W } from './real-asghar-3.js'; import { part4, POLES4 } from './real-asghar-4.js'; import { part5, POLES5 } from './real-asghar-5.js';
const place = rows('Asghar'), ROAD = 'Asghar Mall Road', open = { open: 1 }, awn = { awning: 1 }, s = m => 728.3 - m;
/** the line of the road: metre, x, z and the direction to the west where it turns */
export const LINE = [[0, 366.6, -2897.2, -.8387, -.5446], [17, 352.31, -2906.48, -.8891, -.4578], [97, 281.22, -2943.16, -.8744, -.4852], [107, 272.48, -2948.01, -.858, -.5137], [127, 255.32, -2958.28, -.8705, -.4923], [137, 246.62, -2963.2, -.8973, -.4414], [217, 174.83, -2998.5, -.8924, -.4512], [290, 109.67, -3031.4, -.8955, -.445], [378, 30.82, -3070.48, -.9243, -.3816], [456, -41.17, -3100.47, -.8594, -.5113], [525, -100.52, -3135.62, -.9245, -.3812]];
const at = (m, l) => { const [m0, x, z, c, d] = LINE.findLast(q => m >= q[0]) ?? LINE[0], t = m - m0; return [x + c * t - d * l + 275.2, z + d * t + c * l + 2392.78]; };
const south = (m0, m1, list, l = 8.7) => place(ROAD, at(m0, -l), at(m1, -l), list), north = (m1, m0, list, l = 8.8) => place(ROAD, at(m1, l), at(m0, l), list); // both from the left to the right as a buyer in the road sees them
const GREY = 0x8d8c88, DARK = 0x55524d, RUST = 0x6b4d45, BLUE = 0x55697c, GREEN = 0x55705a, wall = (name, w, h, skin, c, more, deep = 3) => [w, 0, h, name, { skin, wall: c, ...more }, [], { open: false, deep }];

// ---- the south side, from the fork to Baba Roda Road: the jewellers
const SOUTH = [
  ...south(5, 22, [
    [7, 1, 4.9, 'black board jeweller', f('stain', 0x928c82, 'none', 0x3f4448, 0x6a655a), [S(0, 7, 'jewel', B(null, 'جیولرز', '#222325', '#d8b83c'), { ...shut, bays: 2, paint: DARK })], { deep: 9 }],
    [10, 1, 5.2, 'Yousaf Jewellers', f('plaster', 0xb3aa9a, 'none', 0x3f4448, 0x7a7468), [S(0, 10, 'jewel', B('YOUSAF JEWELLERS', null, '#2b2426', '#c0454a'), { ...awn, bays: 3 })], { deep: 9 }]]),
  ...south(22, 53, [
    [7, 2, 7.6, 'grey slab house', f('stain', 0x99958d, 'few', 0x3f4448, 0x6f6b63, { bays: 2, sills: 1 }), [S(0, 7, 'jewel', null, { ...shut, bays: 2, paint: GREY, plain: '#dcd9d0' })], { deep: 9 }],
    [8.4, 3, 10.8, 'Nauman Khan Jeweller', f('concrete', 0x938f87, 'square', 0x3f4448, 0x6f6b63, { bays: 2 }), [S(0, 4.4, 'jewel', B('NAUMAN KHAN JEWELLER', null, '#d9b93c', '#2a2622'), { ...awn, bays: 1 }), S(4.4, 8.4, 'jewel', B('ABDUL SALAM JEWELLERS', null, '#e4e2dc', '#b23a3c'), { ...awn, bays: 1 })], { deep: 10, boards: [B(null, 'عبدالسلام جیولرز', '#a93b3d', '#efe9dc', { u: 5, v: 4.6, w: 2.8 })] }],
    [8.6, 4, 13.6, 'grey veranda house', f('stain', 0x8f8b83, 'hole', 0x34383a, 0x6f6b63, { bays: 2, porch: [.3, 8.3, 0x7d7a72, 'ledge', 1, 3] }), [S(0, 4.6, 'jewel', B('PAK JEWELLERS', null, '#2f7a50', '#f0eee4'), { bays: 1 }), S(4.6, 8.6, 'jewel', null, { ...shut, bays: 1, paint: DARK, plain: '#6d6a63' })], { deep: 10 }],
    [7, 2, 7.6, 'Rajput Jewellers', f('stain', 0x857f75, 'square', 0x2f3133, 0x5f5a52, { bays: 2 }), [S(0, 7, 'jewel', B('RAJPUT JEWELLERS', null, '#1f2022', '#d2a93e'), { bays: 2 })], { deep: 9 }]]),
  ...south(53, 85, [
    [5, 2, 8, 'white pierced bay house', f('plaster', 0xd3cfc5, 'square', 0x454a4c, 0xb7b0a0, { bays: 1, jali: [.5, 4.5, 0xcdbf9f] }), [S(0, 5, 'jewel', B(null, 'جیولرز', '#232323', '#d8c23e'), { bays: 1 })], { deep: 10 }],
    [9, 2, 8.4, 'Suhag Jewellers', f('plaster', 0xcfccc4, 'arch', 0x3f4448, 0x8f8d88, { bays: 3 }), [S(0, 5.2, 'jewel', B('SUHAG JEWELLERS', null, '#6e2a2e', '#ecd9a0'), { bays: 2 }), S(5.2, 9, 'jewel', null, { ...shut, bays: 1, paint: GREY, plain: '#b9b4a8' })], { deep: 10, boards: [B(null, 'زرگر گولڈ سلور مارکیٹ', '#2f5f9a', '#f0efe8', { u: 4.4, v: 4.6, w: 4.2 })] }],
    [9, 3, 10.6, 'white balcony house', f('plaster', 0xd0cec8, 'square', 0x454a4c, 0x8d8a82, { bays: 3, porch: [.3, 8.7, 0xb9b7b0, 'ledge', 1, 2] }), [S(0, 5, 'cloth', null, { ...open, ...awn, bays: 1, plain: '#5f4a72' }), S(5, 9, 'home', null, { ...shut, ...awn, bays: 1, paint: 0xb5b2a8, plain: '#c9c5ba' })], { deep: 10 }],
    [9, 3, 11, 'plain cream house', f('plaster', 0xbbb4a5, 'few', 0x454a4c, 0x968c78, { bays: 3 }), [S(0, 4.6, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#cdb74e' }), S(4.6, 9, 'phone', B('PUNJAB MOBILE SHOP', null, '#6a4a34', '#f0e6cc'), { ...open, bays: 1 })], { deep: 10 }]]),
  ...south(85, 99, [
    [7, 3, 10.4, 'dark red shop house', f('stain', 0xa39c8f, 'square', 0x3f4448, 0x77726a, { bays: 2, porch: [.4, 6.6, 0x7f7a70, 'bars', 1, 2] }), [S(0, 7, 'home', null, { ...open, bays: 2, plain: '#6e3234' })], { deep: 9 }],
    [7, 2, 7.6, 'glass shop house', f('stain', 0x9d978c, 'few', 0x3f4448, 0x77726a, { bays: 2 }), [S(0, 3, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#8d8778' }), S(3, 7, 'modern', null, { bays: 1, plain: '#4d6f5c' })], { deep: 9 }]]),
  // then a lane without a name, 5 m wide on the map
  ...south(105, 131.3, [
    [4.6, 4, 13.8, 'bare grey concrete house', f('concrete', 0x8b8882, 'hole', 0x2f3133, 0x6a675f, { bays: 2, side: ['concrete', 0x8b8882] }), [S(0, 4.6, 'home', null, { wall: 0xb3a88f, plain: '#a9b04c' })], { deep: 9 }],
    [13, 3, 10.4, 'old grey arch house', f('stain', 0x8b8880, 'arch', 0x33353a, 0x4c5158, { bays: 3 }), [S(0, 4.4, 'grocery', null, { ...shut, bays: 1, paint: GREY, plain: '#cfc6ac' }), S(4.4, 8.8, 'grocery', B(null, 'پنجاب آٹا چکی', '#e2ddcf', '#8f3634'), { ...open, ...awn, bays: 1 }), S(8.8, 13, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#5f7a62' })], { deep: 9 }],
    [7, 2, 7.2, 'cloth and fruit house', f('stain', 0x99958c, 'few', 0x3f4448, 0x6f6b63, { bays: 2 }), [S(0, 3.5, 'cloth', null, { ...open, ...awn, bays: 1, plain: '#8d8778' }), S(3.5, 7, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#7d7768' })], { deep: 9 }],
    [5, 2, 7.8, 'corner cafe', f('stone', 0xc9bea6, 'none', 0x2f2f30, 0x8d8068, { bays: 2 }), [S(0, 5, 'tea', null, { bays: 1, plain: '#b0687c' })], { deep: 8 }]]),
  // ---- then Baba Roda Road
  ...south(141, 162.5, [
    [6, 1, 4.4, 'Muslim General Store', f('stain', 0x77736b, 'none', 0x3f4448, 0x4f6a86), [S(0, 6, 'grocery', B(null, 'مسلم جنرل سٹور', '#b03a38', '#f2ead6'), { ...open, bays: 2 })], { deep: 7, skew: [.55, 0] }],
    [15.5, 2, 7.9, 'white grille house', f('plaster', 0xcbc8c0, 'square', 0x3a332e, 0x6b4a3a, { bays: 3 }), [S(0, 5, 'home', null, { ...shut, ...awn, bays: 1, paint: 0xb5b2a8, plain: '#d5d3cb' }), S(5, 10, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#e0ddd5' }), S(10, 15.5, 'home', B(null, 'سینٹری سٹور', '#2f62a0', '#f0efe8'), { ...open, bays: 1 })], { deep: 10 }]]),
  ...south(162.5, 183, [ // yards: only their walls take ground, the trees stand behind them
    [8.5, 0, 2.6, 'cream garden wall', { skin: 'plaster', wall: 0xb8b0a0, gate: 0x564439, hedge: 1 }, [], { open: false, deep: 2, trees: [[5, -2.7, 0]] }],
    [7.5, 0, 2.8, 'old brown wall', { skin: 'stain', wall: 0x857868 }, [], { open: false, deep: 2, trees: [[7.4, -6.4, 0]] }],
    [4.5, 0, 2.8, 'brown brick gate', { skin: 'brick', wall: 0x786a60, gate: 0x54433a }, [], { open: false, deep: 2.9 }]]),
  ...south(183, 216.5, [
    [13, 2, 8, 'modern brown house', f('panel', 0x8a7c6e, 'band', 0x3a3f42, 0xb8a78c, { bays: 3, belt: 0xb5a588 }), [], { open: false, deep: 10 }],
    [6.6, 2, 7.4, 'pierced cream house', f('stain', 0xbdb29b, 'few', 0x454a4c, 0x8d836e, { bays: 2, jali: [.4, 6.2, 0xc4b99f] }), [S(0, 3.4, 'auto', null, { ...open, ...awn, bays: 1, plain: '#77726a' }), S(3.4, 6.6, 'auto', null, { ...shut, bays: 1, paint: GREY, plain: '#8d8778' })], { deep: 9 }],
    [7, 1, 4.7, 'New Yaqoob Autos', f('stain', 0x9a958b, 'none', 0x454a4c, 0x77726a), [S(0, 2.8, 'auto', null, { ...open, bays: 1, plain: '#cfccc2' }), S(2.8, 7, 'auto', B(null, 'نیو یعقوب آٹوز', '#e2e0d8', '#a83c3a'), { ...open, bays: 1 })], { deep: 9 }],
    [8, 3, 11.2, 'two bay house', f('plaster', 0xaea39c, 'square', 0x454a4c, 0x857a74, { bays: 2, boxes: [1, 2], rail: 0xd8d6d0, side: ['stain', 0x98938b] }), [S(0, 8, 'home', null, { ...open, ...awn, bays: 2, plain: '#4f7a62' })], { deep: 9 }]]),
  // then a second lane
  ...south(222.9, 277.8, [
    [14.4, 4, 13.8, 'shell of a new house', f('concrete', 0xa19e97, 'hole', 0x2a2b2c, 0x7d7a73, { bays: 4, sheets: [[.3, 14.1, .3, 2.7, 0x55695c]] }), [], { open: false, deep: 10 }],
    [5.9, 2, 7.6, 'Nafees', f('stain', 0xab9f86, 'few', 0x454a4c, 0x6b5444, { bays: 1, porch: [.3, 5.6, 0x77684f, 'bars', 1, 1] }), [S(0, 5.9, 'modern', B('NAFEES', null, '#1f1f20', '#e4e0d4'), { bays: 1 })], { deep: 9 }],
    [5.1, 2, 7.2, 'old beige house', f('stain', 0xa89d86, 'few', 0x454a4c, 0x77705f, { bays: 1 }), [S(0, 5.1, 'auto', null, { ...open, bays: 1, plain: '#5f5a50' })], { deep: 9 }],
    [12, 2, 7.6, 'long white house', f('plaster', 0xcdcbc4, 'few', 0x454a4c, 0x8d8a82, { bays: 4 }), [S(0, 4, 'home', null, { ...shut, bays: 1, paint: 0x8f3f3a, plain: '#dedbd3' }), S(4, 8, 'home', null, { ...shut, bays: 1, paint: 0x8f3f3a, plain: '#dedbd3' }), S(8, 12, 'home', null, { ...shut, bays: 1, paint: 0x8f3f3a, plain: '#dedbd3' })], { deep: 10 }],
    [6.3, 1, 4.7, 'red shop', f('plaster', 0x86463f, 'none', 0x454a4c, 0x6a3a34), [S(0, 6.3, 'home', null, { ...shut, bays: 2, paint: GREY, plain: '#86463f' })], { deep: 9 }],
    [12, 3, 10.6, 'brown balcony house', f('stain', 0x85776a, 'square', 0x3a3a38, 0x5f554a, { bays: 4, porch: [.3, 11.7, 0x6d6256, 'bars', 1, 2] }), [S(0, 6, 'home', null, { ...shut, ...awn, bays: 2, paint: GREEN, plain: '#5a7560' }), S(6, 12, 'home', null, { ...shut, bays: 2, paint: GREY, plain: '#d9d6cd' })], { deep: 10 }]]),
  // then a third one
  ...south(285.3, 290.8, [
    [5.5, 2, 7, 'plain brown house', f('stain', 0x8a7a68, 'none', 0x454a4c, 0x6a5f52, { bays: 2 }), [], { open: false, deep: 9 }]]),
];

// ---- the north side, from metre 288 back to the fork
const NORTH = [
  ...north(301, 285, [[16, 0, 1.9, 'low old wall below the trees', { skin: 'stain', wall: 0x857c6e }, [], { open: false, deep: 2, trees: [[.4, -5, 2], [9.6, -6, 0]] }]], 8.8), // the trees that close the view from Murree Road
  ...north(284.6, 259.6, [
    [12.6, 1, 4, 'tyre workshop', f('brick', 0x86705f, 'none', 0x3f4448, 0x6a5f52, { rings: [[.6, 12]] }), [S(0, 5, 'home', null, { wall: 0x9a8a74 }), S(5, 12.6, 'auto', null, { ...open, bays: 2, plain: '#6b6256' })], { deep: 8 }],
    [14, 3, 10.6, 'beige workshop house', f('stain', 0xa9a090, 'few', 0x454a4c, 0x8d836e, { bays: 4 }), [S(0, 9.4, 'auto', null, { ...open, bays: 2, plain: '#8d836e' }), S(9.4, 14, 'auto', null, { ...shut, bays: 1, paint: DARK, plain: '#8d836e' })], { deep: 10 }]], 8.8),
  ...north(257.6, 250.6, [[7, 3, 12, 'beige stair tower house', f('stain', 0xa8a194, 'square', 0x454a4c, 0x8d836e, { bays: 3, strip: [2.6, 3.8, 0x4a5256] }), [], { open: false, deep: 9 }]], 21.6),
  ...north(248, 222, [[26, 0, 2.5, 'yellow yard wall', { skin: 'stain', wall: 0xaa9d78 }, [], { open: false, deep: 4, trees: [[-4.8, 2.9, 8], [6.6, 4.3, 1], [17, 3.1, 5]] }]], 16.9),
  ...north(220, 212.5, [wall('bare grey wall', 7.5, 3, 'stain', 0x8f8b84, {}, 4)], 9),
  ...north(212.3, 178, [[34.3, 3, 11.4, 'Razzaq house', f('panel', 0xb0a798, 'band', 0x4a5a64, 0x9c9282, { bays: 9, belt: 0xbfb6a6, side: ['plaster', 0xbcb8ae], clean: 1 }), [S(0, 8, 'office', B('BOOKING OFFICE', null, '#e3dfd2', '#8f3634'), { bays: 2 }), S(8, 20, 'home', null, { ...shut, bays: 3, paint: GREY, plain: '#a89a80' }), S(20, 34.3, 'home', null, { ...shut, bays: 4, paint: GREY, plain: '#a89a80' })], { deep: 11, boards: [B('RAZZAQ', null, '#b0a798', '#c79a35', { u: 14, v: 9.6, w: 6 })] }]], 11.4),
  ...north(195, 177.6, [[17.4, 0, 2.5, 'dark blue picture wall', { skin: 'plaster', wall: 0x56606f }, [], { open: false, deep: 1.8, trees: [[18.8, -4.6, 3]] }]], 9),
  ...north(177, 160.6, [[16.4, 4, 14.4, 'white and blue school house', f('ribbed', 0xcfd2d3, 'band', 0x4c5a68, 0x8b99a6, { bays: 5, belt: 0x93a3b2 }), [], { open: false, deep: 9 }]], 23),
  ...north(177.2, 158.2, [[19, 0, 2.3, 'painted school wall', { skin: 'plaster', wall: 0x939c92, gate: 0x4f5a64 }, [], { open: false, deep: 1.8, trees: [[10.8, -6, 8]] }]], 9), // the biggest tree of the road, measured in four photos: metre 165, 12 m from the middle
  ...north(158, 152.2, [[5.8, 2, 7.6, 'light green house', f('plaster', 0xa3aea0, 'square', 0x454a4c, 0x7f8a7c, { bays: 2 }), [], { open: false, deep: 9 }]], 13.2),
  ...north(158, 152.2, [wall('teal gate', 5.8, 2.5, 'plaster', 0x9aa396, { gate: 0x47686a }, 3)], 9),
  ...north(152, 134.6, [[17.4, 3, 11, 'stained concrete house', f('stain', 0x87847d, 'square', 0x34383a, 0x6d6960, { bays: 4, porch: [1, 16, 0x7d7a72, 'ledge', 1, 2] }), [], { open: false, deep: 9 }]], 12.6),
  ...north(152, 134.6, [wall('white stained wall', 17.4, 2.4, 'stain', 0xaba89f, { gate: 0x4f5a56 }, 2.4)], 9),
  // ---- then Raja Khaliqdad Road. It leaves at a flat angle, so the pink house ends in a wedge
  ...north(124.4, 85.5, [
    [11.2, 2, 7.8, 'pink house, narrow end', f('plaster', 0xada099, 'few', 0x454a4c, 0x80706a, { bays: 3, side: ['plaster', 0xbab4a7] }), [S(0, 4.4, 'home', null, { wall: 0xc4b59c }), S(4.4, 11.2, 'home', null, { ...shut, bays: 2, paint: 0x94776d, plain: '#ada099' })], { deep: 7, skew: [.5, 0] }],
    [13, 2, 7.8, 'pink veranda house', f('plaster', 0xada099, 'square', 0x454a4c, 0x80706a, { bays: 4, porch: [.2, 12.9, 0x9f918a, 'bars', 1, 1] }), [S(0, 13, 'home', null, { ...shut, bays: 4, paint: 0x94776d, plain: '#ada099' })], { deep: 9 }],
    [13, 2, 7.8, 'pink corner house', f('plaster', 0xada099, 'square', 0x454a4c, 0x80706a, { bays: 4, porch: [.1, 12.8, 0x9f918a, 'bars', 1, 1] }), [S(0, 7.4, 'home', null, { ...shut, bays: 2, paint: 0x94776d, plain: '#ada099' }), S(7.4, 13, 'home', null, { ...open, ...awn, bays: 1, plain: '#d6cdb6' })], { deep: 10 }]]),
  ...north(80.5, 74.2, [[6.3, 2, 9, 'dark hall', f('concrete', 0x76726b, 'few', 0x34383a, 0x5d5951, { bays: 2 }), [], { open: false, deep: 11, boards: [B('OZONE SCHOOL SYSTEM', null, '#e4e4e0', '#2f5f9a', { u: .4, v: 6.9, w: 5.4 }), B(null, 'پائن شادی ہال', '#3f8a55', '#f2f0e6', { u: 1.2, v: 4.6, w: 4 })] }]], 13.4),
  ...north(80.5, 74.2, [wall('low cream wall', 6.3, 2.2, 'plaster', 0xbfb49c, {}, 3)], 8.8),
  ...north(74, 52.9, [
    [21, 4, 14.8, 'cream plaza, west', f('panel', 0xb7afa0, 'few', 0x454f54, 0xa3967c, { bays: 6 }), [S(0, 5.5, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#a3967c' }), S(5.5, 11, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#a3967c' }), S(11, 16.5, 'modern', null, { bays: 1, plain: '#8f8674' }), S(16.5, 21, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#a3967c' })], { deep: 12 }]]),
  // the narrow service road of the map runs between the two blocks
  ...north(47.9, 30, [
    [17.9, 5, 17.6, 'cream plaza, east', f('panel', 0xb7afa0, 'few', 0x454f54, 0xa3967c, { bays: 5 }), [S(0, 5.5, 'modern', null, { bays: 1, plain: '#202021' }), S(5.5, 11, 'modern', null, { bays: 1, plain: '#202021' }), S(11, 17.9, 'home', null, { ...shut, bays: 2, paint: GREY, plain: '#a3967c' })], { deep: 12 }]]),
];
// a house with a veranda stands 0.9 m farther back, so that the veranda ends at the line of the walls and the wires pass before it
const front = ([x0, z0], [x1, z1], list) => place(ROAD, [x0 + 275.2, z0 + 2392.78], [x1 + 275.2, z1 + 2392.78], list), PART2 = part2({ south, north, wall, front }), PART3 = part3({ wall, front }), PART4 = part4({ front }), PART5 = part5({ front });
export const ASGHAR_HOUSES = [...SOUTH, ...NORTH, ...PART2, ...PART3, ...PART4, ...PART5].map(r => ({ ...r, calm: 1, keeps: r.face.porch ? .8 : r.face.boxes ? .5 : .2, ...(r.face.porch && r.shops.length && { x: +(r.x + r.out[0] * .9).toFixed(2), z: +(r.z + r.out[1] * .9).toFixed(2) }) }));
const far = q => [...POLES3[q], ...POLES2[q]].map(([m, ...o]) => [s(m), ...o]), west = q => [...POLES5[q], ...POLES4[q], ...POLES3W[q]].map(([m, ...o]) => [1752 - m, ...o]);
/** the masts and poles of the photos: metre of the map way, metres from the asphalt. '-1' = north, 1 = south (the way runs to the east) */
export const POLES = { along: true, over: [[25, 19]], // the photos show wires across the road only at Murree Road, at 16 to 24 m (street-plan.js)
  '-1': [...far('-1'), [s(248.6), 2, 'steel', 1], [s(218), .7, '', 1], [s(196), .7, 'steel', 1], [s(134.8), .7, '', 1], [s(105), .7, '', 1], [s(76), .7, '', 1], [s(50), .7, '', 1], [s(24), 1, 'steel', 1]],
  1: [...far(1), [s(276), .7, '', 1], [s(248), .7, 'steel', 1], [s(208), .7, 'steel', 1], [s(184), .7, 'steel', 1], [s(128), .7, '', 1], [s(106), .7, 'steel', 1], [s(98), .7, 'steel', 1], [s(80), .7, '', 1], [s(60), .7, 'steel', 1], [s(38), .7, '', 1], [s(16), 1, 'steel', 1]],
};
/** the same after Saidpur Road: the map has another way there, 1,025 m long, that runs to the east too */
export const POLES_WEST = { along: true, '-1': west('-1'), 1: west(1) };
