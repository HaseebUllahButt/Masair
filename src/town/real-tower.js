// The row across the junction of Hamilton Road, Tyre Bazaar and Dalgiran Bazar, with Abdullah Tower in it. It closes the view at the end of Tyre Bazaar. The road behind it stays bare.
// SEEN: four photos of 19 July 2024 from Tyre Bazaar (KartaView 2014038441 to 2014038505), all from the front: widths, heights and colours, measured with the length of a parked lorry, good to about 1.5 m.
// The photos put the row about 14 m farther east, over the mouth of Dalgiran Bazar as the open map has it. The road of the map stays, so the row begins at the west corner of that mouth, in the true order.
// ESTIMATED: the depth of all houses, the ground floors behind the lorry, and what the shops sell.
// Boards only where the name can be read. No phone numbers, no marks of makers: every board is drawn by us in plain letters.
import { B, S, f, rows, shut } from './real-banni.js';
const at = (x, z) => [x + 275.2, z + 2392.78], place = rows('Junction'), awn = { awning: 1 }, dead = { ...shut, bays: 1, paint: 0x4a463f }, RED = '#c23a3f', red = (text, u, v, w) => B(text, null, '#e6e7e8', RED, { u, v, w }), post = (text, v) => B(text, null, '#33363e', RED, { form: 'stack', u: 4.9, v, w: .8 });

// ---- the south side of Hamilton Road, from the mouth of Dalgiran Bazar to the west
const SOUTH = place('Hamilton Road', at(-1014.4, -1824), at(-1050.4, -1824.7), [
  [5.7, 3, 8.8, 'brick floor corner', f('stain', 0xa39b8d, 'square', 0x35332f, 0x5f5a52, { bays: 2, bricked: 0x7b7068, rail: 0x5f564c, side: ['stain', 0xa29a8c] }), [S(0, 1.3, 'home', null, { wall: 0x8f867a }), S(1.3, 5.7, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x3f3d3b, plain: '#2f63a3' })], { deep: 7.6 }],
  [10.7, 5, 17.6, 'abdullah tower', f('panel', 0xe4e6e8, 'none', 0x39434c, 0xd9dcdf, { bays: 3, markaz: 0x343841, rail: 0x3f5f8c, side: ['plaster', 0xe2e4e4], clean: 1 }), [S(0, 2.3, 'home', null, { ...dead, plain: '#3a3d45' }), S(2.3, 10.7, 'home', null, { ...shut, bays: 3, paint: 0x2f3136, plain: '#3a3d45' })], { deep: 14, boards: [red('ABDULLAH', 2.75, 4.98, 3.85), red('TRADERS', 6.75, 4.98, 3.75), post('TOWER', 6.5), post('LLAH', 9), post('ABDU', 11.4), B('V-5 MARKAZ', null, '#33363e', RED, { u: 4.35, v: 15.6, w: 6.3 })] }],
  [3.3, 3, 10.9, 'pink parapet house', f('plaster', 0xbdb1ab, 'square', 0x4a4d50, 0x6b5f5a, { bays: 1, belt: 0xc4b6af }), [S(0, 3.3, 'home', null, { ...dead, plain: '#ddd8cc' })], { deep: 9 }],
  [3, 3, 10.2, 'grey recess house', f('stain', 0x969189, 'square', 0x4a4d50, 0x8f887c, { bays: 1, porch: [.1, 2.9, 0xb9bcbd, 'bars', 1, 2] }), [S(0, 3, 'home', null, { ...dead, plain: '#8a8276' })], { deep: 9 }],
  [4.1, 3, 10.1, 'blue window house', f('stain', 0xaca598, 'square', 0x5b7d94, 0x6a6058, { bays: 1, sills: 1, rail: 0x8a8276 }), [S(0, 4.1, 'home', null, { ...dead, paint: 0x6d675e, plain: '#8f8674' })], { deep: 9 }],
  [3.7, 3, 9.5, 'low brown house', f('brick', 0x776c64, 'square', 0x33302c, 0x5d5045, { bays: 2 }), [S(0, 3.7, 'home', null, { ...dead, ...awn, plain: '#5f564a' })], { deep: 9 }],
  [5.5, 6, 17, 'farhan manzil', f('panel', 0xe3e5e6, 'square', 0x3d444a, 0x4a5058, { bays: 2, gold: 0xc79a2e, side: ['plaster', 0xe0e2dc], clean: 1 }), [S(0, 5.5, 'home', null, { ...shut, bays: 2, paint: 0x5b5d60, plain: '#c9cbcb' })], { deep: 15, boards: [B('FARHAN MANZIL', null, '#2f2c26', '#e3b23a', { u: .5, v: 15.6, w: 4.6 })] }],
]);
// ---- the west side of Dalgiran Bazar, behind the corner house: two old houses, seen from the side
const LANE = place('Dalgiran Bazar', at(-1014.4, -1806), at(-1014.4, -1816.2), [
  [5.2, 3, 9.6, 'red panel house', f('brick', 0x7d736b, 'few', 0x3a3833, 0x6a5f52, { bays: 2, strip: [.5, 1.5, 0x9a5550] }), [S(0, 5.2, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x6d675e, plain: '#6f675a' })], { deep: 8 }],
  [5, 3, 9.2, 'grey bay house', f('stain', 0xa59d8f, 'few', 0x3a3a38, 0x7a7468, { bays: 2, porch: [.3, 4.7, 0x7f8f9a, 'bars', 1, 2] }), [S(0, 5, 'home', null, { ...shut, bays: 2, paint: 0x4f4a43, plain: '#7a7265' })], { deep: 8 }],
]);
export const TOWER = [...SOUTH, ...LANE].map(r => ({ ...r, calm: 1 }));
