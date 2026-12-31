// Asghar Mall Road, part 3: the bend at 553 to Imam Barra Road (south) and Holy Family Road (north), about 953 m, house by house, both sides.
// SEEN: 101 photos of 30 June and 19 July 2024 (KartaView 9103993 to the west and back to the east, 9179753). The metres are good to about 4 m, near the crossing with Saidpur Road to about 6 m.
// Fixed with the open map: the crossing with Saidpur Road (727) and the two roads at 954. Qasr-e-Sultan stands on the north-west corner (its own model); in the photos that corner was still an unfinished house.
// ESTIMATED: the depth of all houses, second rows, ground floors that cars hide. No stalls, no carts, though the photos show some. Boards that nobody can read are plain.
import { B, S, f, shut } from './real-banni.js';
const open = { open: 1 }, awn = { awning: 1 }, GREY = 0x8d8c88, DARK = 0x4a4744, RUST = 0x83483f, BLUE = 0x4a5f80;
/** the middle of the road after TURNS moved it up to 5 m to the south, where the riders of the photos were: metre, x, z */
const MID = [[546, -119.91, -3143.67], [552, -125.54, -3145.3], [558, -131.45, -3144.8], [564, -137.4, -3144.01], [570, -143.34, -3143.21], [576, -149.29, -3142.41], [582, -155.23, -3141.55], [590, -162.97, -3139.6], [600, -172.56, -3136.72], [612, -183.99, -3133.02], [624, -195.38, -3129.13], [636, -206.8, -3125.23], [648, -218.23, -3121.48], [660, -229.71, -3117.92], [672, -241.26, -3114.63], [684, -252.88, -3111.65], [700, -268.4, -3107.78], [718, -285.87, -3103.42], [727, -295.76, -3100.89], [738, -305.48, -3097.98], [750, -316.98, -3094.55], [762, -328.52, -3091.25], [774, -340.13, -3088.22], [786, -351.82, -3085.39], [798, -363.54, -3082.72], [810, -375.28, -3080.1], [822, -387.01, -3077.44], [834, -398.7, -3074.65], [846, -410.33, -3071.64], [860, -423.8, -3067.82], [880, -442.96, -3062.08], [900, -462.07, -3056.19], [920, -481.14, -3050.17], [940, -500.22, -3044.16], [956, -515.5, -3039.41], [970, -528.98, -3035.65]];
const spot = m => { const i = Math.max(1, MID.findIndex(q => q[0] >= m)), [a, x0, z0] = MID[i - 1], [b, x1, z1] = MID[i], t = (m - a) / (b - a); return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; };
/** the place at metre m, l metres to the north of the middle */
export const at3 = (m, l) => { const [x, z] = spot(m), [x0, z0] = spot(m - 5), [x1, z1] = spot(m + 5), d = Math.hypot(x1 - x0, z1 - z0); return [x - (z1 - z0) / d * l, z + (x1 - x0) / d * l]; };
const E1 = 8.6, W1 = 7.4; // from the middle to the walls: four lanes before Saidpur Road, two after it
export const part3 = ({ wall, front }) => {
  const south = (m0, m1, l, list) => front(at3(m0, -l), at3(m1, -l), list), north = (m1, m0, l, list) => front(at3(m1, l), at3(m0, l), list);
  const yard = (w, h, name, face, more = {}) => [w, 0, h, name, face, [], { open: false, deep: Math.max(2, 12.6 / w), ...more }]; // a wall needs 12 square metres of ground
  const SOUTH = [
    ...south(553.2, 574, E1, [
      [9.8, 2, 6.8, 'white shop with a green cloth', f('plaster', 0xc3bfb2, 'none', 0x454a4c, 0x8d8a82, { sheets: [[.3, 9.5, 3.7, 5.6, 0x55703f]] }), [S(0, 5, 'home', null, { ...shut, bays: 1, paint: 0xc4c1b9, plain: '#d5d2c8' }), S(5, 9.8, 'home', null, { ...open, bays: 1, plain: '#cfccc1' })], { deep: 7 }],
      [5.2, 1, 5.4, 'dark shop under a yellow cloth', f('stain', 0x8d867a, 'none', 0x454a4c, 0x6a655c, { sheets: [[.2, 5, 3.4, 5.2, 0x9aa04c]] }), [S(0, 5.2, 'home', null, { ...open, ...awn, bays: 1 })], { deep: 7 }],
      [5.8, 1, 5.6, 'Honda parts', f('stain', 0x8d867a, 'none', 0x454a4c, 0x6a655c), [S(0, 5.8, 'auto', B('HONDA', null, '#a4453f', '#ece6dc'), { ...open, bays: 2 })], { deep: 7 }]]),
    ...south(574, 596.4, E1, [
      [5.2, 1, 5.6, 'red shutter shop', f('stain', 0x99928a, 'none', 0x454a4c, 0x6a655c), [S(0, 5.2, 'home', null, { ...shut, bays: 1, paint: RUST, plain: '#b3a598' })], { deep: 7 }],
      [5.6, 1, 5.6, 'brown stone shop', f('stone', 0x8f7c6e, 'none', 0x454a4c, 0x6a4a40), [S(0, 5.6, 'modern', null, { bays: 1, plain: '#8fa9b4' })], { deep: 7 }],
      [5.8, 1, 5.6, 'blue board shop', f('stain', 0x99928a, 'none', 0x454a4c, 0x6a655c), [S(0, 5.8, 'modern', null, { bays: 1, plain: '#3f78a4' })], { deep: 7 }],
      [5.8, 1, 5.6, 'motor board shop', f('stain', 0x99928a, 'none', 0x454a4c, 0x6a655c), [S(0, 5.8, 'auto', null, { ...shut, bays: 1, paint: BLUE, plain: '#33373a' })], { deep: 7 }]]),
    ...south(554.6, 573.6, 16.4, [[19, 3, 11.2, 'cream house behind the bend', f('plaster', 0xbcae8c, 'few', 0x4a4a46, 0x9a7a6c, { bays: 5, flank: 1 }), [], { open: false, deep: 9, far: 40 }]]),
    ...south(596.4, 611.4, E1, [
      [15, 1, 6, 'property office with yellow pillars', f('stain', 0xa39c8c, 'none', 0x454a4c, 0xa08a56, { bays: 3 }), [S(0, 5, 'home', null, { ...shut, bays: 1, paint: BLUE, plain: '#4a433c' }), S(5, 10, 'office', B('SHEIKH ABID', null, '#4a433c', '#e8e4da'), { ...shut, bays: 1, paint: BLUE }), S(10, 15, 'office', B('PROPERTY CONSULTANT', null, '#4a433c', '#e8e4da'), { ...shut, bays: 1, paint: BLUE })], { deep: 7 }]]),
    ...south(611.6, 617.8, E1, [[6.2, 1, 5.2, 'low cream wall of the school', f('plaster', 0xb5a88c, 'none', 0x454a4c, 0x8d836e, { gate: [1.2, 2.6, 0x55504a, 2.4] }), [], { open: false, deep: 6, boards: [B('CARE SCHOOL SYSTEM', null, '#dedcd4', '#8a3a36', { u: .3, v: 3.7, w: 5.6 })] }]]),
    ...south(590, 616, 16.6, [
      [13, 3, 11.4, 'house of bare brick', f('brick', 0xa98a70, 'few', 0x55524a, 0x7a6a5a, { bays: 4, flank: 1 }), [], { open: false, deep: 9, far: 40 }],
      [13, 4, 13.6, 'cream house with a tank', f('stain', 0xb4aa92, 'few', 0x4a4a46, 0x8d836e, { bays: 4, flank: 1 }), [], { open: false, deep: 9, far: 40 }]]),
    ...south(618.6, 632.4, E1 + .2, [yard(13.8, 1.8, 'garden of the mosque', { skin: 'stain', wall: 0x9a6a60, fence: 0xd6d5ce, hedge: 1 }, { deep: 1.5 })]),
    ...south(618, 633, 11.4, [[15, 2, 9.4, 'white mosque with red arches', f('plaster', 0xcfcdc4, 'none', 0x4a5a56, 0x8f3f3e, { clean: 1, blank: 9, arcs: [0x94444a, [2.6, 2.7, 2.2, 6.8], [6.2, 2.7, 2.2, 7.4], [9.8, 2.7, 2.2, 7.4], [13, 2.4, 2.2, 6.8]], tower: [12.6, 21] }), [], { open: false, deep: 12 }]]),
    ...south(633.2, 670, E1, [
      [9.6, 3, 10.6, 'clinic with a blue board', f('stain', 0x99907f, 'few', 0x3f4448, 0x6f6758, { bays: 3, porch: [.2, 9.4, 0x857d6e, 'bars', 1, 2] }), [S(0, 5.8, 'health', B('DENTAL CLINIC', null, '#3f86ac', '#eef0ec'), { bays: 2 }), S(5.8, 9.6, 'home', null, { ...shut, bays: 1, paint: DARK, plain: '#4a7f9e' })], { deep: 9 }],
      [7.6, 3, 10.8, 'paint shop with a dark board', f('stain', 0xaea38d, 'few', 0x55332c, 0x8d836e, { bays: 3, sheets: [[2.4, 7.4, 4, 8.6, 0x44464c]] }), [S(0, 7.6, 'home', null, { ...open, bays: 2, plain: '#3b3e44' })], { deep: 10, boards: [B('DULUX', null, '#44464c', '#dfe1e2', { u: 2.6, v: 6.7, w: 4.6 })] }],
      [8.6, 4, 14, 'cream house with a white board', f('plaster', 0xbdb196, 'few', 0x5a4a3c, 0x8d7f66, { bays: 3, sills: 1, sheets: [[1.2, 7.4, 4, 6.8, 0xd3d2cc]] }), [S(0, 4.4, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#6f7a4c' }), S(4.4, 8.6, 'home', null, { ...open, bays: 1, plain: '#9a4a44' })], { deep: 12 }],
      [11, 4, 14.2, 'beige house over a black gate', f('plaster', 0xb7aa8e, 'few', 0x4a4038, 0x8f8672, { bays: 5, crest: 0xa39a84, sills: 1 }), [S(0, 11, 'home', null, { ...shut, bays: 3, paint: 0x2b2c2e, plain: '#8d8a80' })], { deep: 12 }]]),
    ...south(670.2, 683.6, E1, [[13.4, 1, 4.4, 'low hall behind a steel lattice', f('plaster', 0xb0a088, 'none', 0x454a4c, 0x77706a, { screen: [1.35, 3.5, 0x6a6762], crest: 0x8d8578, low: null }), [], { open: false, deep: 9 }]]),
    ...south(671, 685, 19, [[14, 3, 11.4, 'plain house behind the hall', f('stain', 0xa89e8a, 'few', 0x454a4c, 0x7a7262, { bays: 4, flank: 1 }), [], { open: false, deep: 9, far: 42 }]]),
    ...south(683.8, 712, E1, [
      [9.6, 1, 5.6, 'open air eating house', f('stain', 0xa8a294, 'none', 0x454a4c, 0x6a655c), [S(0, 5.6, 'food', B(null, 'کوئٹہ کیفے', '#2f7446', '#e8d9a8'), { ...open, bays: 2 }), S(5.6, 9.6, 'food', B('HILAL MARKETING', null, '#dcdee0', '#2f3a55'), { ...open, bays: 1 })], { deep: 9, boards: [B(null, 'کیفے', '#14241c', '#d8b04a', { u: 8.8, v: 2.9, w: 1.1, form: 'block', out: 1 })] }],
      [4, 1, 4.2, 'grey wall of a workshop', f('stain', 0x8f8a7f, 'none', 0x454a4c, 0x6a655c), [], { open: false, deep: 8 }],
      [5, 1, 4.8, 'tyre shop with yellow rings', f('stain', 0x99958a, 'none', 0x454a4c, 0x4a6f9a, { rings: [[.4, 4.6]] }), [S(0, 5, 'auto', null, { ...open, bays: 1, plain: '#7a7469' })], { deep: 8 }],
      [9.8, 2, 8.2, 'brick house with a cream band', f('brick', 0x9c8168, 'few', 0x8fa3a6, 0xc4c0b4, { bays: 4, top: 0xb5a26c }), [S(0, 4.8, 'auto', null, { ...open, ...awn, bays: 2, plain: '#55504a' }), S(4.8, 9.8, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#8d8a80' })], { deep: 9 }]]),
    ...south(712, 722.6, E1, [
      [5.4, 2, 7.6, 'old house with tin sheets', f('stain', 0x958878, 'few', 0x2f2d2a, 0x5a4c40, { bays: 2, sheets: [[.2, 5.2, 4, 6.6, 0x6b5a4a]] }), [S(0, 2.7, 'auto', B('SPARCO', null, '#9b9893', '#a03f3c'), { ...shut, bays: 1, paint: 0x9b9893 }), S(2.7, 5.4, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#4f7a5c' })], { deep: 9 }],
      [5.2, 2, 8, 'corner house with a tin roof', f('stain', 0xa3937f, 'square', 0x2f2d2a, 0x5a4c40, { bays: 2, flank: 1, crest: 0x4f7c98, sheets: [[2.4, 5, 4.2, 6.8, 0xc7a83e]] }), [S(0, 5.2, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#b8953c' })], { deep: 9 }]]),
    ...south(690, 712, 23, [[22, 5, 17.8, 'white house with grey strips', f('panel', 0xc9c9c4, 'square', 0x4f5a5e, 0x85868a, { bays: 6, flank: 1, crest: 0xd3d3ce }), [], { open: false, deep: 12, far: 52 }]]),
    // ---- then Saidpur Road
    ...south(736.6, 746, W1, [yard(9.4, 3, 'old wall with posters and a brown gate', { skin: 'stain', wall: 0x9f998a, gate: 0x57412f, wood: 5.6 }, { deep: 5.4 })]),
    ...south(746, 771, W1, [[16, 0, 2.6, 'long grey wall with old paint', { skin: 'stain', wall: 0x99958b, panels: 0xc2c0ba, panel: [2.35, 2.7, .15], wood: 6.4 }, [], { open: false, deep: 5.4 }], [9, 0, 2.6, 'end of the long grey wall', { skin: 'stain', wall: 0x99958b, panels: 0xc2c0ba, panel: [2.35, 2.7, .15] }, [], { open: false, deep: 2.4 }]]),
    ...south(742.4, 760, 14.2, [[17.6, 3, 12, 'old cream house with balconies', f('stain', 0xbbad8a, 'square', 0x4a4a44, 0x857558, { bays: 5, flank: 1, porch: [3, 14.6, 0xb3a88c, 'jali', 1, 2], crest: 0xa3967a }), [], { open: false, deep: 10, far: 46 }]]),
    ...south(762.2, 770.8, 10.4, [[8.6, 3, 9.6, 'high house of bare brick', f('brick', 0xa58c70, 'none', 0x454a4c, 0x7a6a5a), [], { open: false, deep: 10, far: 36 }]]),
    ...south(771.2, 805, W1, [
      [6.2, 2, 7.2, 'spotted house with a barred window', f('stain', 0x8f887a, 'none', 0x454a4c, 0x55504a, { bays: 1 }), [S(0, 6.2, 'home', null, { ...shut, bays: 1, paint: 0x77716a, plain: '#8f887a' })], { deep: 9 }],
      [11.8, 3, 10.6, 'beige house with steel rails', f('plaster', 0xa9967e, 'few', 0x4f5a52, 0x5f4c40, { bays: 3, porch: [.2, 11.6, 0x6a5148, 'bars', 1, 2] }), [S(0, 3.4, 'home', null, { ...shut, bays: 1, paint: RUST, plain: '#6f665a' }), S(3.4, 8.4, 'auto', B(null, 'انصاف آٹو پارٹس', '#4a2f26', '#d3c3a0'), { ...open, ...awn, bays: 2 }), S(8.4, 11.8, 'auto', null, { ...open, bays: 1, plain: '#7a5a54' })], { deep: 10 }],
      [7, 3, 10.4, 'pink house with framed windows', f('plaster', 0xb59a92, 'square', 0x4a4038, 0xc3aaa2, { bays: 2, belt: null, crest: 0xc7b5ae }), [S(0, 3.6, 'modern', B('AB', null, '#232325', '#d8d6d0'), { bays: 1 }), S(3.6, 7, 'home', null, { ...shut, bays: 1, paint: 0xb0877e, plain: '#b08a80' })], { deep: 10 }],
      [8.8, 3, 10.8, 'grey house with a white board', f('stain', 0x99907f, 'few', 0x3f3c38, 0x6f6758, { bays: 3, sheets: [[4.2, 8.6, 4.1, 6.9, 0xd0cfc9]] }), [S(0, 4.4, 'home', B('MOLTY FOAM', null, '#8c3b38', '#e4d8cc'), { ...shut, bays: 1, paint: RUST }), S(4.4, 8.8, 'auto', B('HONDA', null, '#a04a44', '#ece6dc'), { ...open, ...awn, bays: 2 })], { deep: 10 }]]),
    ...south(805.2, 809.8, 15, [yard(4.6, 2.6, 'gate at the end of the side lane', { skin: 'stain', wall: 0x99907f, gate: 0x54504a }, { far: 30 })]),
    ...south(810, 843, W1, [
      [6.4, 3, 10.2, 'beige house with a green shutter', f('plaster', 0xb09f80, 'few', 0x4a4038, 0x7a6d58, { bays: 2 }), [S(0, 3.8, 'home', null, { ...shut, bays: 1, paint: 0x4a7566, plain: '#3a7892' }), S(3.8, 6.4, 'home', null, { ...open, bays: 1, plain: '#2f6a8a' })], { deep: 10 }],
      [11.4, 4, 13.2, 'cream house with a green cloth', f('plaster', 0xb8ab8c, 'band', 0x3f4a46, 0x8f9a80, { bays: 4, sheets: [[.2, 4.4, 7.4, 12.6, 0x3b7458]] }), [S(0, 3.8, 'home', null, { ...shut, bays: 1, paint: 0x34507c, plain: '#c8c4b8' }), S(3.8, 7.6, 'home', null, { ...shut, bays: 1, paint: 0x34507c, plain: '#c8c4b8' }), S(7.6, 11.4, 'modern', B(null, 'حسن ایلومینیم شیشہ سنٹر', '#2b668e', '#e4e8ea'), { ...awn, bays: 1 })], { deep: 10 }],
      [5, 2, 7.8, 'furniture shop with a glass door', f('stain', 0xa79c84, 'few', 0x3f4448, 0x7a7262, { bays: 1 }), [S(0, 2.8, 'home', null, { ...shut, bays: 1, paint: RUST, plain: '#6a6156' }), S(2.8, 5, 'modern', null, { bays: 1, plain: '#3c3d40' })], { deep: 9 }],
      [10.2, 3, 10.4, 'The Arqam School', f('plaster', 0xbfb294, 'few', 0x4a5a52, 0x8f9a80, { bays: 4, gate: [5.8, 3, 0x2b2c2e, 2.9], low: 0xb39a98, side: ['plaster', 0xb5a78a] }), [], { open: false, deep: 11, boards: [B('THE ARQAM SCHOOLS', null, '#dedcd8', '#2f3f74', { u: .4, v: 3.3, w: 5 })] }]]),
    ...south(843.2, 867.6, W1, [
      yard(4.8, 2.4, 'black gate of the garden', { skin: 'plaster', wall: 0xa89a8c, gate: 0x26282a }),
      [15, 0, 2.3, 'garden wall with thick green', { skin: 'stain', wall: 0xa3968a, hedge: 1, wood: 6 }, [], { open: false, deep: 5.4 }],
      yard(4.6, 2.4, 'black fence', { skin: 'stain', wall: 0x8c867a, fence: 0x2c2f32 })]),
    ...south(845, 861, 18.4, [[16, 2, 7.8, 'house in the garden', f('stain', 0xa89f8e, 'square', 0x454a4c, 0x7a7262, { bays: 5, flank: 1 }), [], { open: false, deep: 10, far: 44 }]]),
    ...south(867.8, 909, W1, [
      [9, 3, 10.2, 'old house with a long balcony', f('stain', 0x857f74, 'few', 0x2f3032, 0x5f5a50, { bays: 3, porch: [.2, 8.8, 0x77716a, 'jali', 1, 2] }), [S(0, 5, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#3a3836' }), S(5, 9, 'grocery', null, { ...open, bays: 1, plain: '#5a6f8a' })], { deep: 10 }],
      [11.4, 3, 9.8, 'brown plaster house', f('stain', 0x8a7a68, 'few', 0x26282a, 0x5f5348, { bays: 4, sheets: [[.3, 3.2, 2.5, 4, 0x3a7a5c]] }), [S(0, 3.6, 'grocery', null, { ...open, bays: 1, plain: '#7a7469' }), S(3.6, 7.6, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#8a7a68' }), S(7.6, 11.4, 'food', B('FAST FOOD', null, '#2e3033', '#d2cec6'), { ...open, bays: 1 })], { deep: 10 }],
      [4.4, 1, 4.8, 'Safi auto parts', f('stain', 0x8f8778, 'none', 0x454a4c, 0x6a655c), [S(0, 4.4, 'auto', B(null, 'صافی آٹو سپیئر پارٹس', '#c4aa42', '#24252a'), { ...open, bays: 1 })], { deep: 9 }],
      [16.4, 3, 10.8, 'cream house with ribs', f('ribbed', 0xb39e88, 'few', 0x4a4642, 0x9c8a78, { bays: 5, sheets: [[7.2, 11.6, 2.4, 3.7, 0x3a8456]] }), [S(0, 5.6, 'auto', null, { ...open, bays: 2, plain: '#c9c4b8' }), S(5.6, 11.6, 'home', null, { ...open, bays: 2, plain: '#c4bfb2' }), S(11.6, 16.4, 'phone', B('JAZZ CASH', null, '#2b2729', '#cf5a3c'), { ...open, ...awn, bays: 1 })], { deep: 11 }]]),
    ...south(909, 952.2, W1, [
      [11.2, 2, 8.2, 'Good Luck Bakers', f('stain', 0xa09a8e, 'few', 0x3a3c3e, 0x6f6a62, { bays: 4 }), [S(0, 7, 'food', B('GOOD LUCK BAKERS & SWEETS', null, '#ad3c3e', '#efe6de'), { ...open, ...awn, bays: 2 }), S(7, 11.2, 'food', null, { ...open, ...awn, bays: 1, plain: '#ad3c3e' })], { deep: 11, boards: [B(null, 'گڈ لک بیکرز', '#33407a', '#d8c6b8', { u: 6.6, v: 4.8, w: 4.2 })] }],
      [5, 2, 7.8, 'helmet shop', f('stain', 0x8d877b, 'few', 0x2f3032, 0x5f5a50, { bays: 1 }), [S(0, 5, 'auto', B('HONDA', null, '#26272a', '#dedad2'), { ...open, bays: 1 })], { deep: 10 }],
      [11, 2, 8.4, 'old house with tall windows', f('stain', 0x99938a, 'square', 0x3f4a50, 0x77716a, { bays: 4, sills: 1 }), [S(0, 5.4, 'print', B(null, 'اسٹام پیپرز پرنٹنگ', '#dddcd6', '#34457e'), { ...open, bays: 2 }), S(5.4, 11, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#d3d0bc' })], { deep: 10 }],
      [8, 2, 7.6, 'electric shop', f('plaster', 0xaca28c, 'few', 0x454a4c, 0x7a7262, { bays: 2 }), [S(0, 8, 'home', B(null, 'رحمٰن الیکٹرونکس', '#2f5a92', '#ece6da'), { ...open, bays: 2 })], { deep: 10 }],
      [8, 1, 5, 'pink corner shop', f('plaster', 0xa47a90, 'none', 0x454a4c, 0x86607a), [S(0, 8, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#b08a9e' })], { deep: 9 }]]),
  ];
  const NORTH = [
    ...north(605.6, 586.8, E1, [
      [8, 2, 7.6, 'olive house of a paint shop', f('plaster', 0x86866c, 'few', 0x3f4a46, 0x6a6a56, { bays: 3, flank: 1 }), [S(0, 8, 'home', B('TRIANGLE', null, '#472a2f', '#e4dfd4'), { ...open, bays: 2 })], { deep: 9 }],
      [3.6, 2, 7.6, 'olive house, white counter', f('plaster', 0x86866c, 'none', 0x3f4a46, 0x6a6a56), [S(0, 3.6, 'grocery', null, { ...open, bays: 1, plain: '#26282b' })], { deep: 9 }],
      [7.2, 2, 7.6, 'olive house, blue shutters', f('plaster', 0x86866c, 'few', 0x3f4a46, 0x6a6a56, { bays: 2 }), [S(0, 4, 'home', null, { ...shut, bays: 1, paint: 0x7f97a0, plain: '#8c8a6a' }), S(4, 7.2, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#5a564e' })], { deep: 9 }]]),
    ...north(633.6, 606, E1, [[27.6, 0, 2.7, 'cream wall with pink panels', { skin: 'plaster', wall: 0xbcab8a, panels: 0xa87a6e }, [], { open: false, deep: 2 }]]),
    ...north(644, 633.8, E1, [
      yard(5.8, 2.4, 'cream wall with notices', { skin: 'plaster', wall: 0xb8a784 }),
      yard(4.4, 2.7, 'high brown gate', { skin: 'plaster', wall: 0xbcab8a, gate: 0x4a322b })]),
    ...north(631, 598, 19.6, [
      [19, 1, 4.6, 'low house behind the panel wall', f('stain', 0xb0a48c, 'none', 0x454a4c, 0x7a7262), [], { open: false, deep: 11, far: 46 }],
      [14, 2, 8, 'old white house with arches', f('plaster', 0xbab8ae, 'arch', 0x3f4448, 0x55504a, { bays: 4, flank: 1, crest: 0xc9c7be }), [], { open: false, deep: 10, far: 46 }]]),
    ...north(651.6, 644.2, E1, [
      [7.4, 4, 13.6, 'brown brick house of a hospital', f('brick', 0x8a6c5c, 'few', 0x5a7f96, 0x74594a, { bays: 2, side: ['stain', 0xac9484], sheets: [[4.2, 7.2, 8, 10.4, 0x6fa4be]] }), [S(0, 4, 'modern', null, { bays: 1, plain: '#33497c' }), S(4, 7.4, 'health', null, { bays: 1, plain: '#4a6a52' })], { deep: 16, boards: [B(null, 'صدیق ہسپتال', '#4f9cc2', '#1f2c50', { u: 6.2, v: 3.9, w: 1.7, form: 'block', out: 1 })] }]]),
    ...north(680.4, 651.8, E1, [
      [12, 4, 14.2, 'grey house with pointed arches', f('concrete', 0x98958d, 'arch', 0x26282a, 0x8d8a82, { bays: 5, crest: 0xa3a098 }), [S(0, 4, 'office', null, { ...shut, bays: 1, paint: GREY, plain: '#4a6c9c' }), S(4, 8, 'home', null, { ...open, bays: 1, plain: '#8f8c84' }), S(8, 12, 'modern', null, { bays: 1, plain: '#3a3b3f' })], { deep: 12 }],
      [16.6, 4, 14.2, 'grey house with eight-sided openings', f('concrete', 0xa39f96, 'octa', 0x3a3a3c, 0x85827a, { bays: 7, bare: 1, crest: 0xada99f, sheets: [[11.6, 13.6, 6.4, 12.6, 0x2f5868], [3, 4.6, 7, 10.4, 0xc4c2ba]] }), [S(0, 3.6, 'home', null, { ...open, bays: 1, plain: '#cdd2c2' }), S(3.6, 7.4, 'office', B('REAL MAVENS', null, '#dedbd4', '#a83c3c'), { ...shut, bays: 1, paint: 0xa9a7a0 }), S(7.4, 10.8, 'home', B('MASTER PAINTS', null, '#d8dce2', '#3a5686'), { ...open, bays: 1 }), S(10.8, 13.8, 'home', null, { ...open, bays: 1, plain: '#bcc8cc' }), S(13.8, 16.6, 'modern', null, { bays: 1, plain: '#3a5490' })], { deep: 12 }]]),
    ...north(716, 680.6, E1, [
      [8, 4, 13.4, 'grey corner house with green windows', f('concrete', 0x8f8d86, 'few', 0x2f6048, 0x6f6d66, { bays: 3, flank: 1, crest: 0x7a7670 }), [S(0, 4, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#a4423e' }), S(4, 8, 'food', B(null, 'کراچی بریانی سنٹر', '#252325', '#d6ad3a'), { ...open, ...awn, bays: 1 })], { deep: 11, skew: [.36, 0] }],
      [9.8, 3, 11, 'white house of the Abdullah Pharmacy', f('panel', 0xb2b4b4, 'few', 0x6a8478, 0x8d9090, { bays: 3 }), [S(0, 2.8, 'food', null, { ...open, bays: 1, plain: '#2b2527' }), S(2.8, 9.8, 'health', B('ABDULLAH PHARMACY', null, '#34775a', '#e8ebe4'), { ...open, ...awn, bays: 2 })], { deep: 12 }],
      [13, 3, 12.6, 'Elishia Hotel', f('concrete', 0x9c9a94, 'full', 0x4a5054, 0x85837c, { bays: 8, pier: 0xb9b7b0, crest: 0xb3b1aa }), [S(0, 4.2, 'cloth', null, { ...open, bays: 1, plain: '#77806a' }), S(4.2, 8.2, 'cloth', null, { ...open, bays: 1, plain: '#77806a' }), S(8.2, 13, 'office', B('BLUE LINKS REAL ESTATE', null, '#dddedb', '#2b2d32'), { ...open, bays: 2 })], { deep: 13, boards: [B('ELISHIA HOTEL', 'الیشیا ہوٹل', '#34427a', '#e4e6ee', { u: 3.4, v: 8.6, w: 7.4 })] }],
      [4.6, 3, 11, 'stained house with empty board frames', f('stain', 0xa89c80, 'none', 0x454a4c, 0x7a7262, { bays: 1, sheets: [[.3, 2.2, 4.6, 9.4, 0xbdb7a8], [2.5, 4.4, 4.6, 9.4, 0xb5af9f]] }), [S(0, 4.6, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#a09478' })], { deep: 10 }]]),
    // ---- then Saidpur Road, and Qasr-e-Sultan to about 768 m
    ...north(797, 770.6, W1, [
      [7, 1, 5.4, 'drinks shop', f('stain', 0x8a8478, 'none', 0x454a4c, 0x6a655c, { sheets: [[.2, 6.8, 4.3, 5.5, 0xa98c84]] }), [S(0, 7, 'grocery', B(null, 'پان شاپ', '#222325', '#e6e4dc'), { ...open, bays: 2 })], { deep: 7 }],
      [9.4, 1, 5.4, 'clothes and bag shops', f('stain', 0x8a8478, 'none', 0x454a4c, 0x6a655c), [S(0, 4.6, 'cloth', null, { ...open, ...awn, bays: 1, plain: '#6f6a60' }), S(4.6, 9.4, 'cloth', B('AS AUTOS', null, '#4a88a8', '#d8dfe0'), { ...open, ...awn, bays: 1 })], { deep: 7 }],
      [10, 1, 5, 'clothes shops', f('stain', 0x8d877b, 'none', 0x454a4c, 0x6a655c), [S(0, 5, 'cloth', null, { ...open, ...awn, bays: 1, plain: '#77716a' }), S(5, 10, 'cloth', null, { ...shut, bays: 1, paint: GREY, plain: '#77716a' })], { deep: 6 }]]),
    ...north(836, 797, W1, [
      [10, 1, 4.6, 'chair shop', f('stain', 0x7a746a, 'none', 0x454a4c, 0x5f5a50), [S(0, 5, 'home', null, { ...open, bays: 1, plain: '#5a5046' }), S(5, 10, 'home', null, { ...open, bays: 1, plain: '#6b4a3e' })], { deep: 8 }],
      [10, 2, 7.6, 'steel pipe store', f('stain', 0x8d8880, 'few', 0x3a3d40, 0x5f5b54, { bays: 3 }), [S(0, 5.2, 'home', B(null, 'ساجد سٹیل پائپ ہارڈویئر سٹور', '#dddcd6', '#2f4078'), { ...open, bays: 1 }), S(5.2, 10, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#6b3a40' })], { deep: 9 }],
      [10, 1, 6.2, 'Rawal Pharmacy', f('stain', 0x99958a, 'none', 0x454a4c, 0x6a655c), [S(0, 7, 'health', B('RAWAL PHARMACY', null, '#34775a', '#e8ebe4'), { ...open, bays: 2 }), S(7, 10, 'home', null, { ...shut, bays: 1, paint: 0xa9a7a0, plain: '#c9ccc4' })], { deep: 8, boards: [B(null, 'ادویات پر ڈسکاؤنٹ', '#a83a3e', '#efe9e0', { u: .5, v: 2.1, w: 1.8, form: 'block', out: 1 })] }],
      [9, 1, 5.4, 'rice and gas shops', f('stain', 0x8d877b, 'none', 0x454a4c, 0x6a655c), [S(0, 3, 'home', null, { ...open, bays: 1, plain: '#8f8c84' }), S(3, 6, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#97433c' }), S(6, 9, 'food', B(null, 'دال چاول', '#a3332f', '#e6bd3e'), { ...open, ...awn, bays: 1 })], { deep: 7 }]]),
    ...north(814, 802, 17, [[12, 5, 17.4, 'clinic tower with green glass', f('panel', 0xb4b7b6, 'full', 0x41745f, 0x8d918f, { bays: 4, flank: 1 }), [], { open: false, deep: 11, far: 44, boards: [B('RAWAL', null, '#27453c', '#dfe6e0', { u: 9.4, v: 10, w: 2.4 })] }]]),
    ...north(853.6, 836.2, W1, [
      yard(5.4, 1.6, 'pierced garden wall, west', { skin: 'stain', wall: 0xa7a294, pierced: 0xb3ae9f, wood: 6.6 }, { deep: 5.4 }),
      yard(5, 2.4, 'black garden gate', { skin: 'stain', wall: 0xa7a294, gate: 0x26282a }),
      yard(7, 1.6, 'pierced garden wall, east', { skin: 'stain', wall: 0xa7a294, pierced: 0xb3ae9f, wood: 6.6 }, { deep: 5.4 })]),
    ...north(864.2, 853.8, W1, [[10.4, 0, 2.6, 'old brick wall with green paint', { skin: 'brick', wall: 0xc2d8cc, wood: 7 }, [], { open: false, deep: 5.4 }]]),
    ...north(852, 838, 19, [[14, 2, 7.8, 'old white house in the garden', f('stain', 0xaeaaa0, 'square', 0x454a4c, 0x6f3f38, { bays: 4, flank: 1 }), [], { open: false, deep: 10, far: 46 }]]),
    ...north(879.6, 864.4, 15, [[15.2, 1, 4.8, 'low workshop behind the open corner', f('stain', 0xa29e94, 'none', 0x454a4c, 0x6a655c), [S(0, 7.6, 'auto', null, { ...open, bays: 2, plain: '#2f5594' }), S(7.6, 15.2, 'home', null, { ...shut, bays: 2, paint: GREY, plain: '#a29e94' })], { deep: 9, far: 34 }]]),
    ...north(921, 880, W1, [
      [13, 3, 11.4, 'house of bare concrete', f('concrete', 0x77736b, 'hole', 0x26282a, 0x55524c, { bays: 3, porch: [.2, 12.8, 0x77736b, 'ledge', 1, 2] }), [S(0, 4.4, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#6f6b63' }), S(4.4, 8.6, 'home', null, { ...open, ...awn, bays: 1, plain: '#6f6b63' }), S(8.6, 13, 'home', null, { ...shut, bays: 1, paint: 0x7a7670, plain: '#6f6b63' })], { deep: 10, boards: [B('SUNWIN', null, '#d5dad2', '#2f5a4a', { u: 4.4, v: 4.5, w: 4.8 })] }],
      [15, 3, 10.8, 'pink house with strips', f('stain', 0xa38e7e, 'few', 0x2f3032, 0x77685c, { bays: 6, belt: 0x8f7a6a }), [S(0, 3.8, 'modern', null, { bays: 1, plain: '#5f7a5c' }), S(3.8, 7.4, 'home', null, { ...shut, bays: 1, paint: 0xb0b3b8, plain: '#8f8a80' }), S(7.4, 11, 'home', null, { ...open, bays: 1, plain: '#d5d8d4' }), S(11, 15, 'home', B('YOUSAF BROTHERS', null, '#cdc8ba', '#3a5f8c'), { ...open, ...awn, bays: 1 })], { deep: 10 }],
      [13, 3, 10.8, 'grey house with a paint board', f('concrete', 0x7f7c76, 'few', 0x2c2d2f, 0x5a5750, { bays: 4, sheets: [[8.8, 12.8, 3.9, 5.6, 0x55536a]] }), [S(0, 4.6, 'home', B('DULUX', null, '#38465c', '#dfe2e4'), { ...open, ...awn, bays: 1 }), S(4.6, 9, 'modern', null, { ...awn, bays: 1, plain: '#b3a69a' }), S(9, 13, 'auto', B('HONDA', null, '#a03a38', '#ece6dc'), { ...open, bays: 1 })], { deep: 10 }]]),
    ...north(934, 921.2, 14.6, [[12.8, 0, 2.6, 'brick wall behind the open ground', { skin: 'brick', wall: 0xcfc6b4 }, [], { open: false, deep: 2, far: 34 }]]),
    ...north(929, 921.2, 18.2, [[7.8, 3, 10.6, 'plain house behind the brick wall', f('stain', 0x99917f, 'square', 0x454a4c, 0x77705f, { bays: 2, flank: 1 }), [], { open: false, deep: 7, far: 44 }]]),
    ...north(942.6, 934.2, W1, [[8.4, 3, 11, 'brick corner house', f('brick', 0x8a7460, 'few', 0xa3adb0, 0xb5b3ac, { bays: 3, flank: 1, crest: 0x7a766c }), [S(0, 4.2, 'home', null, { ...shut, bays: 1, paint: 0x99917f, plain: '#77736b' }), S(4.2, 8.4, 'home', null, { ...shut, bays: 1, paint: 0x99917f, plain: '#77736b' })], { deep: 7, skew: [.8, 0] }]]),
  ];
  return [...SOUTH, ...NORTH];
};
/** the masts and poles of the photos as [metre from Murree Road, metres from the asphalt, 'steel' for a lattice mast, wires]: before Saidpur Road and after it */
export const POLES3 = {
  '-1': [[707.4, .7, '', 1], [680.6, .7, 'steel', 1], [643.6, .7, '', 1], [606, .7, '', 1]],
  1: [[711.6, .7, '', 1], [686.4, .7, 'steel', 1], [676, .7, 'steel', 1], [642.8, .7, 'steel', 1], [634, .7, '', 1], [609, .7, 'steel', 1], [579, .7, '', 1]],
};
export const POLES3W = {
  '-1': [[938, .7, '', 1], [921, .7, '', 1], [907, .7, '', 1], [857.4, .7, 'steel', 1], [830, .7, 'steel', 1], [806.4, .7, 'steel', 1], [775, .7, '', 1]],
  1: [[944.4, .7, 'steel', 1], [896.4, .7, 'steel', 1], [867.6, .7, 'steel', 1], [822, .7, 'steel', 1], [810.4, .7, 'steel', 1], [779, .7, 'steel', 1], [738.6, .7, 'steel', 1]],
};
