// Asghar Mall Road, part 2: metre 291 to the bend at 552 (north side to 585, the long peach house that closes the view), house by house, both sides.
// SEEN: 44 photos of the same ride on 30 June 2024 (KartaView 9103993). The south side is good to about 3 m, the north side to about 4 m, from 406 to 467 m to about 5 m.
// Fixed with the open map: Kartarpura Road (380.9 to 385.2 south), Jamia Masjid al-Hanan Road (373.4 to 379.5 north), the gap at 412 to 420 and the yard at 440 to 454 in the south.
// ESTIMATED: the depth of all houses, ground floors that cars hide, what lies behind the walls. No carts, though the photos show some.
import { B, S, f, shut } from './real-banni.js';
const open = { open: 1 }, awn = { awning: 1 }, GREY = 0x8d8c88, DARK = 0x4a4744, BROWN = 0x6f5443;
export const part2 = ({ south, north, wall, front }) => {
  const SOUTH = [
    ...south(290.9, 379.8, [
      [6.4, 2, 7.2, 'Antique Foods', f('stain', 0xa89f90, 'few', 0x454a4c, 0x8d836e, { bays: 2 }), [S(0, 6.4, 'food', B('ANTIQUE FOODS', null, '#1f2022', '#eceae2'), { bays: 1 })], { deep: 9 }],
      [7.4, 2, 7.6, 'pink baluster house', f('plaster', 0xb3a095, 'square', 0x454a4c, 0x6a4640, { bays: 2, porch: [.3, 7.1, 0xcfcbc0, 'bars', 1, 1] }), [S(0, 3.4, 'health', null, { ...shut, bays: 1, paint: 0xc4c1b9, plain: '#a99488' }), S(3.4, 7.4, 'home', null, { ...shut, bays: 1, paint: 0x2b2d30, plain: '#a99488' })], { deep: 9 }],
      [3, 2, 7, 'beige shutter house', f('stain', 0xaca08a, 'few', 0x454a4c, 0x8d836e, { bays: 1 }), [S(0, 3, 'home', null, { ...shut, paint: 0xaf9c7c, plain: '#a89a84' })], { deep: 9 }],
      [9.5, 2, 7.8, 'red drinks shop', f('stain', 0x8f8a82, 'few', 0x454a4c, 0x6f6b63, { bays: 3 }), [S(0, 3.6, 'grocery', null, { ...open, bays: 1, plain: '#a04a46' }), S(3.6, 9.5, 'home', null, { ...shut, bays: 2, paint: 0x9a5450, plain: '#a04a46' })], { deep: 9 }],
      [6.5, 3, 10.4, 'dark pillar house', f('panel', 0x95a0a9, 'square', 0x3f484f, 0xb9bcbd, { bays: 3 }), [S(0, 6.5, 'home', null, { ...shut, bays: 2, paint: 0x3d3d3e, plain: '#5a5856' })], { deep: 9 }],
      [18, 3, 10.8, 'pink brick house', f('brick', 0xa88678, 'few', 0x2c2d2e, 0x7a6358, { bays: 6, belt: 0xb3a596, side: ['brick', 0x96745e] }), [S(0, 6, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#46688a' }), S(6, 10, 'grocery', null, { ...open, bays: 1, plain: '#8d8778' }), S(10, 14, 'home', null, { ...shut, bays: 1, paint: BROWN, plain: '#c2ab48' }), S(14, 18, 'home', null, { ...shut, bays: 1, paint: BROWN, plain: '#7d4a40' })], { deep: 10 }],
      [22.5, 5, 17.4, 'yellow laboratory house', f('plaster', 0xbdb498, 'few', 0x454f54, 0xa3967c, { bays: 7, side: ['plaster', 0xbdb498] }), [S(0, 7.5, 'health', B(null, 'لیبارٹری', '#e3e6ea', '#2f4384'), { bays: 2 }), S(7.5, 15, 'health', B(null, 'میڈیکل لیبارٹری', '#e3e6ea', '#2f4384'), { bays: 2 }), S(15, 22.5, 'health', B('HAYAT WALI PHARMACY', null, '#34594a', '#e8ebe4'), { bays: 2 })], { deep: 12 }],
      [5.6, 1, 4.7, 'National Chemist', f('stain', 0x99958c, 'none', 0x454a4c, 0x77726a), [S(0, 5.6, 'health', B('NATIONAL CHEMIST', null, '#2f6a72', '#e8ebe4'), { ...shut, bays: 2, paint: 0xa9abab })], { deep: 9 }],
      [6, 1, 4.3, 'open grocery', f('stain', 0x7d786e, 'none', 0x454a4c, 0x6a655c), [S(0, 6, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#6f6a60' })], { deep: 9 }],
      [4.3, 1, 4.5, 'barbecue shop', f('stain', 0x8d8778, 'none', 0x454a4c, 0x6a655c), [S(0, 4.3, 'food', B(null, 'باربی کیو', '#dcd6c4', '#a63c36'), { ...open, bays: 1 })], { deep: 8 }]]),
    // ---- then Kartarpura Road
    ...south(386.3, 412, [
      [15, 2, 7.2, 'low white house', f('plaster', 0xb9b4a7, 'none', 0x3f4448, 0x9a9488, { jali: [.6, 14.4, 0xc9c5b9], rings: [[6.6, 9.4]] }), [S(0, 6.4, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#6a655c' }), S(6.4, 10.6, 'auto', null, { ...open, ...awn, bays: 1, plain: '#6a655c' }), S(10.6, 15, 'home', null, { ...shut, bays: 1, paint: BROWN, plain: '#b3ab9c' })], { deep: 9 }],
      [5.7, 1, 5, 'Noshe Pets', f('plaster', 0xc2beb3, 'none', 0x454a4c, 0x9a9488), [S(0, 5.7, 'health', B('NOSHE PETS & VET', null, '#34689c', '#e6d24e'), { ...shut, bays: 1, paint: 0xb9b19c })], { deep: 8 }],
      [5, 2, 7, 'white painted brick house', f('brick', 0xc0ae94, 'none', 0x454a4c, 0x8d8a82, { side: ['stain', 0xaca698] }), [], { open: false, deep: 7 }]]),
    ...south(412.1, 420, [wall('wall with green cloth', 7.9, 2.4, 'stain', 0x99948a, { gate: 0x48695a }, 2.4)]),
    ...south(420, 440.4, [
      [4.4, 2, 7.4, 'beige block house', f('stain', 0xb0a48a, 'few', 0x454a4c, 0x8d836e, { bays: 1, low: 0x94866a }), [], { open: false, deep: 9 }],
      [16, 3, 10.8, 'balcony house with a green cloth', f('plaster', 0xaca799, 'few', 0x454a4c, 0x8d8a82, { bays: 5, porch: [.3, 15.7, 0x99958a, 'bars', 1, 2], sheets: [[3.4, 7.4, 4.6, 10, 0x3a5f4c]] }), [S(0, 4.6, 'home', null, { ...shut, bays: 2, paint: 0x84504a, plain: '#8f8d88' }), S(4.6, 10, 'auto', null, { ...open, ...awn, bays: 2, plain: '#2a2a2c' }), S(10, 16, 'home', null, { ...open, ...awn, bays: 2, plain: '#b9a24c' })], { deep: 10 }]]),
    ...south(440.5, 454.6, [[14.1, 0, 2.8, 'old brick yard wall', { skin: 'brick', wall: 0xe4fafa }, [], { open: false, deep: 2, trees: [[7.4, -7, 8]] }]]),
    ...south(454.8, 476.2, [
      [4.4, 1, 5, 'Mughal shop', f('stain', 0x8d8980, 'none', 0x454a4c, 0x6a655c), [S(0, 4.4, 'auto', B(null, 'مغل', '#34689c', '#e8ebe4'), { ...open, bays: 1 })], { deep: 7 }],
      [4.6, 1, 5, 'shop with rings', f('stain', 0x8d8980, 'none', 0x454a4c, 0x6a655c, { rings: [[.4, 4.2]] }), [S(0, 4.6, 'auto', null, { ...open, bays: 1, plain: '#cdc9bc' })], { deep: 7 }],
      [6, 5, 17, 'tall pierced house', f('stain', 0x857a68, 'none', 0x3f4448, 0x6a604f, { jali: [.3, 5.7, 0x776c5a], side: ['brick', 0xb8966e] }), [S(0, 6, 'auto', B('LALA G HONDA CENTER', null, '#9e3f3c', '#eeeae0'), { ...open, ...awn, bays: 2 })], { deep: 14 }],
      [6.6, 1, 5, 'Yasir Autos', f('stain', 0x99958c, 'none', 0x454a4c, 0x6a655c), [S(0, 6.6, 'auto', B('YASIR AUTOS', null, '#a83f3b', '#f0ece2'), { ...open, bays: 2 })], { deep: 7 }]]),
    ...south(476.4, 500.2, [
      [7.6, 0, 2.6, 'cream wall with a green gate', { skin: 'plaster', wall: 0xb3aa98, gate: 0x86a08e }, [], { open: false, deep: 2, trees: [[4.6, -4.8, 0]] }],
      [6, 0, 2.6, 'brown gate', { skin: 'plaster', wall: 0xaea08a, gate: 0x54393a }, [], { open: false, deep: 2.6 }],
      [10.2, 0, 2.8, 'pink stained wall', { skin: 'stain', wall: 0xac988e, gate: 0x5f4a42 }, [], { open: false, deep: 2.6 }]]),
    ...south(485, 499.8, [[14.8, 1, 4.4, 'low house with a green edge', f('stain', 0x8f8a80, 'few', 0x454a4c, 0x77726a, { bays: 4, crest: 0x4f6a54 }), [], { open: false, deep: 8 }]], 13.4),
    ...south(500.4, 521, [
      [14.6, 4, 15, 'grey column house', f('plaster', 0x6c6e72, 'square', 0x2f3336, 0xc6c6c1, { bays: 4, pier: 0xb9b9b5, crest: 0xb9b9b5, porch: [3.8, 10.8, 0xc6c6c1, 'bars', 2, 2], side: ['brick', 0x82766a] }), [S(0, 4.2, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x7d5f4c, plain: '#5f6a60' }), S(4.2, 8.6, 'home', null, { ...shut, bays: 1, paint: 0xc4c4c0, plain: '#6c6e72' }), S(8.6, 14.6, 'phone', null, { ...open, ...awn, bays: 2, plain: '#2a2a2c' })], { deep: 11 }],
      [6, 3, 9.8, 'old concrete house', f('stain', 0x7f7a72, 'few', 0x3f4448, 0x5f5a52, { bays: 2 }), [S(0, 6, 'home', null, { ...open, bays: 2, plain: '#44648c' })], { deep: 9 }]]),
    ...south(521, 528.6, [
      [7.6, 2, 8, 'dark eating house', f('stain', 0x6a655e, 'hole', 0x2a2b2c, 0x4a4642, { bays: 2 }), [S(0, 7.6, 'tea', null, { ...open, bays: 2, plain: '#3a3634' })], { deep: 9 }]]),
    ...south(528.6, 549.6, [
      [11, 2, 8, 'house with a band of shutters', f('stain', 0x8f8a80, 'band', 0x3f3c39, 0x5f5a52, { bays: 4, edge: 0x8a413c }), [S(0, 5.4, 'home', null, { ...shut, ...awn, bays: 2, paint: DARK, plain: '#8f8a80' }), S(5.4, 11, 'office', B(null, 'حج و عمرہ سروسز', '#dfe2e4', '#2f4384'), { ...awn, bays: 2 })], { deep: 9 }],
      [10, 2, 8.4, 'corner house at the bend', f('plaster', 0xb3b0a8, 'few', 0x454a4c, 0x8d8a82, { bays: 3, flank: 1 }), [S(0, 5.2, 'food', null, { ...open, bays: 2, plain: '#b3764c' }), S(5.2, 10, 'home', null, { ...open, bays: 1, plain: '#c9ccca' })], { deep: 9, boards: [B(null, 'منار پبلک سکول', '#2c4f8a', '#eceae2', { u: 5.6, v: 4.6, w: 3.8, form: 'block' }), B(null, 'اشرف برادرز وثیقہ نویس', '#27503c', '#eef0ea', { side: 'right', u: .5, v: 3.4, w: 3.6 })] }]]),
  ];
  const NORTH = [
    ...front([-160.1, -3151.4], [-121.3, -3154.9], [ // the long peach house on the outer side of the bend
      [26.4, 4, 14.4, 'peach veranda house', f('plaster', 0xc4b1a3, 'veranda', 0x59666b, 0xd2cec4, { bays: 6, pier: 0xac8c7c, sheets: [[.4, 8.5, 3.3, 4.7, 0xd6d4ce], [8.9, 13, 3.3, 4.7, 0xcfccc4]] }), [S(0, 8.8, 'modern', null, { bays: 2, plain: '#d3d1c9' }), S(8.8, 13.2, 'modern', null, { bays: 1, plain: '#d3d1c9' }), S(13.2, 20, 'grocery', B('SHAKEEL BIRD ZONE', null, '#46705f', '#e4dccb'), { ...open, bays: 2 }), S(20, 26.4, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x54382b, plain: '#b9ad92' })], { deep: 12 }],
      [6, 4, 14.4, 'peach brick bay', f('brick', 0xc4a08a, 'octa', 0x7f9aa2, 0xb9b2a4, { bays: 1 }), [S(0, 6, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x54382b, plain: '#b9ad92' })], { deep: 12 }],
      [6.4, 4, 14.4, 'peach end house', f('plaster', 0xc4b1a3, 'square', 0x3c4144, 0x5f554c, { bays: 1, pier: 0xac8c7c, side: ['brick', 0x92745c] }), [S(0, 6.4, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x54382b, plain: '#b9ad92' })], { deep: 12 }]]),
    ...north(547, 526, [
      [15, 3, 10.4, 'old beige corner house', f('stain', 0xa89d8a, 'few', 0x34373a, 0x6a5f50, { bays: 5 }), [S(0, 5, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x77695a, plain: '#a89d8a' }), S(5, 10, 'office', B('PROPERTY ZONE', 'پراپرٹی زون', '#6a4636', '#e8e2d2'), { bays: 2 }), S(10, 15, 'phone', B('MAKKAH ELECTRIC', null, '#cfbb48', '#2a2a2c'), { ...open, ...awn, bays: 2 })], { deep: 10 }],
      [6, 4, 13.2, 'bare brick house', f('brick', 0x8c6c54, 'hole', 0x2c2e30, 0x6a5f55, { bays: 2, sheets: [[3.2, 5.8, 8.6, 12.8, 0x3a5f4c]] }), [S(0, 6, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#46705f' })], { deep: 9 }]]),
    ...north(526, 507.2, [
      [11.5, 4, 13.6, 'long balcony house', f('plaster', 0xbdbab2, 'square', 0x454a4c, 0x8d8a82, { bays: 4, porch: [.2, 11.3, 0x959b9f, 'bars', 1, 3] }), [S(0, 5.7, 'home', null, { ...open, ...awn, bays: 2, plain: '#7fa3a6' }), S(5.7, 11.5, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#4f6a58' })], { deep: 10 }],
      [7.4, 5, 17.4, 'red and white tower', f('panel', 0xbfbcb6, 'square', 0x3a3f42, 0x91504a, { bays: 2, pier: 0x9c5850, side: ['concrete', 0xb4b0a4], flank: 1 }), [S(0, 7.4, 'home', B('LOFTY HAIR SALOON', null, '#222325', '#e6e6e2'), { bays: 2 })], { deep: 14 }]]),
    ...north(507, 478.2, [ // the walk is about 4.5 m wide here
      [7, 0, 2.7, 'yellow wall', { skin: 'plaster', wall: 0xb9ac86 }, [], { open: false, deep: 2, trees: [[6.4, -4.8, 5]] }],
      [10.4, 0, 2.6, 'cream wall with flowers', { skin: 'stain', wall: 0xada592, hedge: 1 }, [], { open: false, deep: 2 }],
      [5, 0, 2.6, 'black gate', { skin: 'stain', wall: 0xada592, gate: 0x303336 }, [], { open: false, deep: 4, trees: [[4.8, 2.35, 4]] }],
      [6.4, 0, 2.6, 'brown lattice gate', { skin: 'stain', wall: 0xa39c8c, gate: 0x54463a }, [], { open: false, deep: 2 }]], 11.6),
    ...north(478, 467, [
      [11, 1, 3.6, 'closed low row', f('stain', 0x998e7c, 'none', 0x454a4c, 0x7a6f60), [S(0, 3.6, 'home', null, { wall: 0x87705f }), S(3.6, 7.2, 'home', null, { wall: 0x87705f }), S(7.2, 11, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#998e7c' })], { deep: 6, trees: [[4, -8.4, 3], [7.4, -8.8, 3]] }]]),
    ...north(467, 451, [
      [16, 3, 11, 'brown optical house', f('stain', 0x8a8177, 'few', 0x34373a, 0x5f574d, { bays: 5, side: ['brick', 0xb0906c] }), [S(0, 4, 'home', null, { ...shut, bays: 1, paint: GREY, plain: '#cfd2d6' }), S(4, 8, 'home', null, { ...shut, bays: 1, paint: 0x5a463a, plain: '#cfd2d6' }), S(8, 12, 'office', B(null, 'شاہ جی پراپرٹی', '#345f98', '#eceae2'), { bays: 1 }), S(12, 16, 'health', B(null, 'دہلی آپٹیکل', '#ddd8ca', '#8a443c'), { ...awn, bays: 1 })], { deep: 10 }]]),
    ...north(450.6, 406.2, [
      [9, 3, 10, 'beige tailor house', f('stain', 0xa69c8a, 'square', 0x3f4448, 0x7a7060, { bays: 3, porch: [.3, 8.7, 0x857d70, 'bars', 1, 2] }), [S(0, 4, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x7d604c, plain: '#a69c8a' }), S(4, 9, 'modern', B('TAILOR SHOP', null, '#e0ded6', '#2b2c2e'), { bays: 1 })], { deep: 9 }],
      [8, 3, 10.4, 'grey arch house', f('stain', 0x96918a, 'arch', 0x33353a, 0x54585c, { bays: 3, porch: [.3, 7.7, 0x8d8a82, 'bars', 1, 1] }), [S(0, 2.4, 'home', null, { bays: 1, plain: '#77726a' }), S(2.4, 8, 'home', null, { ...shut, bays: 2, paint: 0xb9b7b0, plain: '#96918a' })], { deep: 9 }],
      [11, 2, 8, 'brown lattice house', f('stain', 0x725c52, 'few', 0x454a4c, 0x5f4a44, { bays: 3, jali: [.5, 10.5, 0xb3afa6], rings: [[7.4, 10.8]] }), [S(0, 3.6, 'home', B(null, 'ہاشمی', '#347a8c', '#eceae2'), { ...awn, ...shut, bays: 1, paint: BROWN }), S(3.6, 7.2, 'modern', null, { bays: 1, plain: '#8f4642' }), S(7.2, 11, 'auto', null, { ...open, bays: 1, plain: '#4a7d9c' })], { deep: 9 }],
      [10, 2, 7.6, 'plain house of the mosque', f('stain', 0xafa38c, 'few', 0x454a4c, 0x8d836e, { bays: 3, minarets: [6.4, 8.8] }), [S(0, 4, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x5f443e, plain: '#afa38c' }), S(4, 10, 'home', null, { wall: 0xb0ada4 })], { deep: 9 }],
      [6.8, 2, 7.2, 'beige slab house', f('stain', 0xa69c88, 'few', 0x454a4c, 0x8d836e, { bays: 2, sills: 1, side: ['plaster', 0x9ea0a1] }), [S(0, 6.8, 'home', null, { wall: 0xa9a69e, plain: '#b9a84a' })], { deep: 9 }]]),
    ...north(406, 396, [[10, 3, 11, 'green glass house', f('panel', 0x6f8a7c, 'full', 0x466a5c, 0xb0b8aa, { bays: 4 }), [], { open: false, deep: 9 }]], 17),
    ...north(395.6, 381.4, [[14.2, 3, 11.6, 'Saad Public School', f('plaster', 0xbdb3a1, 'square', 0x46705c, 0xc6bfae, { bays: 4, flank: 1 }), [], { open: false, deep: 11, boards: [B('SAAD PUBLIC SCHOOL', null, '#dde4e0', '#346a80', { side: 'right', u: .8, v: 3.45, w: 5.2 })] }]], 17.4),
    ...north(406, 380.8, [[25.2, 0, 2.4, 'hedge before the school', { skin: 'plaster', wall: 0x868c7c, hedge: 1 }, [], { open: false, deep: 1.8, trees: [[20.6, -3.8, 0], [12.4, -3.8, 0], [2.4, -3.7, 1]] }]], 9.2),
    // ---- then Jamia Masjid al-Hanan Road
    ...north(372.2, 336.6, [
      [5.8, 0, 2, 'black fence, corner', { skin: 'stain', wall: 0x8f8b82, fence: 0x2c2f32, hedge: 1 }, [], { open: false, deep: 2.4, trees: [[2.2, -4.4, 3]] }],
      [12, 0, 2, 'black fence, west', { skin: 'stain', wall: 0x8f8b82, fence: 0x2c2f32, hedge: 1 }, [], { open: false, deep: 2.4, trees: [[5.4, -4.6, 0]] }],
      [17.8, 0, 2, 'black fence, east', { skin: 'stain', wall: 0x8f8b82, fence: 0x2c2f32, hedge: 1 }, [], { open: false, deep: 2.4, trees: [[3.6, -4.6, 0], [13.8, -4.6, 0], [-1.5, -18.8, 6], [12.4, -16.6, 6]] }]], 9),
    ...north(335.6, 330.2, [[5.4, 0, 2.2, 'steel boxes', { skin: 'sheet', wall: 0x4f7884 }, [], { open: false, deep: 3, trees: [[3, -5, 3]] }]], 9.2),
    ...north(330, 301.4, [[28.6, 0, 2.6, 'white stained wall behind the open ground', { skin: 'stain', wall: 0xaeaaa1, gate: 0x6a453c }, [], { open: false, deep: 2, trees: [[9.5, .7, 8], [21, 1.4, 0]] }]], 15),
    // no picture looks behind the trees and the open ground: ordinary houses, so that no empty land shows there
    ...north(329, 301.6, [
      [12.4, 3, 10.6, 'plain house behind the open ground', f('stain', 0xa59a88, 'square', 0x454a4c, 0x8d836e, { bays: 4, flank: 1 }), [], { open: false, deep: 9, far: 45 }],
      [15, 2, 7.4, 'low house behind the open ground', f('plaster', 0xb0a898, 'square', 0x454a4c, 0x8d8a82, { bays: 5, flank: 1 }), [], { open: false, deep: 9, far: 45 }]], 25),
    ...north(365, 337, [
      [13, 2, 7.6, 'low house behind the garden', f('plaster', 0xaca392, 'square', 0x454a4c, 0x8d8a82, { bays: 4, flank: 1 }), [], { open: false, deep: 9, far: 48 }],
      [15, 3, 10.8, 'plain house behind the garden', f('stain', 0xb2a998, 'square', 0x454a4c, 0x8d836e, { bays: 5, flank: 1 }), [], { open: false, deep: 9, far: 48 }]], 35.6),
  ];
  return [...SOUTH, ...NORTH];
};
/** the masts and poles of the photos as [metre from the fork, metres from the asphalt, 'steel' for a lattice mast, wires] */
export const POLES2 = {
  '-1': [[549, .7, '', 1], [511.6, .7, '', 1], [492, .7, '', 1], [466, .7, '', 1], [423.4, .7, '', 1], [381.4, .7, 'steel', 1], [336, .7, '', 1], [291, .7, '', 1]],
  1: [[547, .7, 'steel', 1], [519.6, .7, 'steel', 1], [483, .7, 'steel', 1], [454.8, .7, 'steel', 1], [418, .7, 'steel', 1], [374.6, .7, 'steel', 1], [350, .7, 'steel', 1], [312, .7, 'steel', 1]],
};
