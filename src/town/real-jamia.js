// Jamia Masjid Road from Dingi Khoi to the houses of Banni Chowk (real-banni.js), house by house. Places in metres east and south of the old mark of the tower at Banni Chowk.
// From 165 (south: 125) to 690 m of the road: order, floors, colours and boards after 49 photos of one ride on 19 July 2024 (KartaView 9179897, one about every 10 m). A front line is good to about 4 m along the road.
// ESTIMATED: the depth of all houses, the width of the walks, and every house called est: no picture shows those between 0 and 105 m (north), 0 and 118 m (south) and a few gaps. They look like their neighbours and have no name.
// The two mosques are models (src/landmarks/raja). A board that cannot be read says what the shop sells, or stays plain. No phone numbers, no faces, no marks of makers: every board is drawn by us in plain letters.
import { B, S, f, low, oil, pale, rows, shut } from './real-banni.js';
const place = rows('Jamia'), two = (q, k) => q && [+(q[0] * k).toFixed(2), +(q[1] * k - .05).toFixed(2), ...q.slice(2)];
/** a row whose balconies, screens, sheets and extra boards shrink or grow with their house */
const row = (street, a, b, list) => {
  const k = Math.hypot(b[0] - a[0], b[1] - a[1]) / list.reduce((n, q) => n + q[0], 0);
  return place(street, a, b, list.map(([w, levels, h, name, { porch, gallery, jali, sheets, ...face }, shops, { boards, ...more } = {}]) => [w, levels, h, name,
    { ...face, ...(porch && { porch: two(porch, k) }), ...(gallery && { gallery: two(gallery, k) }), ...(jali && { jali: two(jali, k) }), ...(sheets && { sheets: sheets.map(q => two(q, k)) }) }, shops,
    { ...more, ...(boards && { boards: boards.map(q => ({ ...q, u: +(q.u * k).toFixed(2), w: +(q.w * k).toFixed(2) })) }) }]));
};
const J = 'Jamia Masjid Road', home = (w, o) => [S(0, w, 'home', null, { ...shut, bays: Math.max(1, Math.round(w / 3.3)), plain: '#857e72', ...o })];
/** a house that no picture shows */
let nr = 0;
const est = (w, levels, h, skin, wall, win, o, shop = 'home', deep = 9) => [w, levels, h, 'est ' + ++nr, f(skin, wall, win, 0x44484a, 0x857e72, o), [S(0, w, shop, null, { ...shut, bays: Math.max(1, Math.round(w / 3.3)), plain: '#857e72' })], { deep }];
const awn = { awning: 1 }, open = { open: 1 };

// ---- north side, from the west to the east
const NORTH = [
  ...row(J, [-601.5, 446.1], [-559.8, 420.4], [
    est(8, 2, 7.4, 'brick', 0xa58a72, 'few'), est(7, 3, 10.2, 'stain', 0xc2b7a2, 'square'), est(9, 2, 7.6, 'stain', 0xb0a694, 'few', { porch: [.3, 8.6, 0x5a4a3c, 'bars'] }), est(6.5, 3, 10.6, 'plaster', 0xc9c4b2, 'square'), est(9.5, 2, 7.2, 'brick', 0x9c806a, 'square'), est(8, 3, 10.4, 'stain', 0xbfb49e, 'few')]),
  ...row(J, [-558.8, 419.8], [-525.2, 392.2], [
    est(8.5, 3, 10.4, 'stain', 0xbdb29e, 'few', { porch: [.3, 8.2, 0x6a5a48, 'bars', 1, 1] }), est(7.5, 2, 7.4, 'stain', 0xcabfa8, 'square'), est(9, 3, 10.2, 'concrete', 0xa19c92, 'few'), est(6.5, 2, 7.8, 'brick', 0xa88c74, 'arch'), est(8, 3, 10.8, 'stain', 0xb8a88c, 'square'), est(7, 2, 7.2, 'stain', 0xb3aa9a, 'few')]), // then the shops and the gate of the Markazi Jamia Masjid
  ...row(J, [-501.5, 335.2], [-489.9, 315.4], [
    [6.6, 1, 4, 'V.K Garments', low('stain', 0x8c7a62), [S(0, 6.6, 'cloth', B('V.K SECOND HAND GARMENTS', null, '#6e5234', '#e8dcc0'), { ...shut, bays: 2, paint: 0x7d5a34 })], { deep: 6 }],
    [6.4, 1, 4, 'bag shop', low('stain', 0x9a8c78), [S(0, 6.4, 'cloth', null, { ...open, ...awn, bays: 2, plain: '#8a3a2c' })], { deep: 6 }],
    [8, 4, 13.4, 'beige house', f('plaster', 0xb9ae98, 'few', 0x4a4d4e, 0x8d8372, { bays: 2, flank: 1 }), [S(0, 8, 'cloth', null, { ...open, ...awn, bays: 2, plain: '#2d3a34' })], { deep: 9 }]]),
  ...row(J, [-489.9, 315.4], [-456.1, 270.8], [
    [12, 5, 15.8, 'brown pier house', f('brick', 0x7d5c48, 'band', 0x3a3a3c, 0x5c4436, { bays: 4, pier: 0x6d4e3d }), [S(0, 6, 'shoes', null, { ...open, ...awn, bays: 2, plain: '#54483c' }), S(6, 12, 'cloth', B(null, 'گارمنٹس', '#2d5fa8', '#f2f2ee'), { ...open, ...awn, bays: 2 })], { deep: 10 }],
    [12, 4, 13.2, 'white rail house', f('stain', 0xb8ad9a, 'square', 0x3f4446, 0x8d8372, { bays: 3, porch: [.4, 11.6, 0xe2e0da, 'jali', 1, 3] }), [S(0, 12, 'cloth', null, { ...open, ...awn, bays: 3, plain: '#6b6254' })], { deep: 10 }],
    [7, 5, 15.2, 'white and blue house', f('plaster', 0xdfe3e6, 'square', 0x3f5a78, 0x6a88a8, { bays: 2, pier: 0x5f84ac }), [S(0, 7, 'shoes', null, { ...open, ...awn, bays: 2, plain: '#d9dde0' })], { deep: 10 }],
    [12.5, 2, 7.2, 'wood shed row', f('timber', 0x7a5f49, 'hole', 0, 0x5a4636, { bays: 3 }), [S(0, 12.5, 'shoes', null, { ...open, ...awn, bays: 4, plain: '#3b3631' })], { deep: 9 }],
    [12.5, 2, 7, 'green cloth row', f('stain', 0x9a8d78, 'few', 0x3f4446, 0x6d6252, { bays: 3, sheets: [[1, 8, 3.8, 5.6, 0x2f6a55]] }), [S(0, 12.5, 'shoes', null, { ...open, ...awn, bays: 4, plain: '#4a443a' })], { deep: 9 }]]), // then a lane and the second mosque
  ...row(J, [-438.5, 232.1], [-424.9, 212.3], [
    [24, 4, 13.6, 'cream shutter market', f('plaster', 0xd9c7a4, 'band', 0x5c5f60, 0x4a4644, { bays: 6, porch: [.4, 23.6, 0x4a4240, 'bars', 1, 3] }), [S(0, 24, 'cloth', null, { ...shut, bays: 6, paint: 0x4c4f52, plain: '#cbb894' })], { deep: 10 }]]),
  ...row(J, [-423.2, 206.2], [-410.9, 188.2], [est(10.5, 3, 10.2, 'stain', 0xb9ad96, 'square', { porch: [.3, 10.2, 0xa89c86, 'jali', 1, 2] }), est(10.5, 3, 10.8, 'stain', 0xada08a, 'few')]), // behind the open ground where cars park; then Shah Allah Ditta Road
  ...row(J, [-396.3, 188.3], [-363, 155.8], [
    [11, 3, 10.4, 'old stone house', f('stain', 0xb5a78e, 'square', 0x3a3a38, 0x7d705c, { bays: 3, porch: [.3, 10.7, 0xa89a80, 'jali', 1, 1], flank: 1 }), [S(0, 11, 'home', null, { ...shut, bays: 3, paint: 0x4a3a2c, plain: '#8d8068' })], { deep: 10 }],
    [15, 4, 13.8, 'round bay house', f('stain', 0xbdaa8c, 'square', 0x3f403e, 0x8a7a62, { bays: 4, porch: [.4, 14.6, 0xb09f82, 'jali', 1, 3], belt: 0xa8977a }), [S(0, 15, 'home', null, { ...shut, bays: 4, paint: 0x5a4838, plain: '#9a8b72' })], { deep: 10 }],
    [6, 4, 12.8, 'blue banner house', f('stain', 0xc2ad90, 'few', 0x3f4446, 0x8a7a62, { bays: 1, sheets: [[.6, 5.2, 4.6, 12, 0x3f86b8]] }), [S(0, 6, 'food', null, { ...open, ...awn, bays: 2, plain: '#8a5a4c' })], { deep: 10 }],
    [13.5, 3, 11, 'wood rail house', f('stain', 0xc4b290, 'few', 0x44484a, 0x8d6a4a, { bays: 3, porch: [.3, 13.2, 0x9a7048, 'bars', 1, 2] }), [S(0, 13.5, 'grocery', null, { ...shut, bays: 4, paint: 0xa38a62, plain: '#8d7d64' })], { deep: 10 }]]),
  ...row(J, [-363, 155.8], [-320.9, 114.7], [
    [5, 4, 13.6, 'plain beige house', f('stain', 0xbdb09a, 'few', 0x4a4d4e, 0x8d8372, { bays: 1 }), home(5, { paint: 0xa8a49a }), { deep: 10 }],
    [13, 5, 15, 'white balcony house', f('stain', 0xcfcbc2, 'square', 0x50585c, 0x9a968c, { bays: 3, porch: [.3, 12.7, 0xc9c6be, 'jali', 1, 4] }), [S(0, 13, 'cloth', null, { ...open, bays: 4, paint: 0xdcdcd6, plain: '#c9c5ba' })], { deep: 10 }],
    [6, 3, 11, 'dark narrow house', f('concrete', 0x857d72, 'hole', 0, 0x5c564c, { bays: 1 }), [S(0, 6, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#5f584c' })], { deep: 10 }],
    [4.6, 3, 10, 'green house', f('plaster', 0x6a9279, 'square', 0x2f3a36, 0x2f5a44, { bays: 1 }), [S(0, 4.6, 'phone', null, { ...open, plain: '#2f6a50' })], { deep: 10 }],
    [6, 3, 10.4, 'grey house', f('concrete', 0x98938a, 'few', 0x3f4446, 0x6d685e, { bays: 2 }), [S(0, 6, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#4c4a44' })], { deep: 10 }],
    [9.5, 4, 13, 'dark balcony house', f('stain', 0xb3a48a, 'square', 0x33322f, 0x5a4a38, { bays: 2, porch: [.3, 9.2, 0x4a3c30, 'bars', 1, 3] }), [S(0, 9.5, 'grocery', B(null, 'جنرل سٹور', '#4c7a3a', '#f0e8a0'), { ...open, ...awn, bays: 3 })], { deep: 10 }],
    est(13.5, 2, 7.4, 'stain', 0xaa9f8c, 'few', { porch: [.3, 13.2, 0x6a5e4c, 'bars', 1, 1] }, 'grocery')]), // then a lane
  ...row(J, [-319.2, 110.8], [-314, 106], [
    [7.2, 1, 5.8, 'Allied Bank', low('panel', 0xd9dad8), [S(0, 7.2, 'bank', null, { bays: 2, plain: '#d9dad8' })], { deep: 9, boards: [B('Allied Bank', 'الائیڈ بینک', '#d9dad8', '#2a4a9c', { u: .3, v: 4.1, w: 6.4 })] }]]),
  ...row(J, [-312.9, 107.1], [-308.2, 102.8], [
    [6.5, 4, 13, 'house in green nets', f('stain', 0x9a968c, 'few', 0x3f4446, 0x6d685e, { bays: 2, flank: 1, sheets: [[.2, 6.3, 4.6, 7.2, 0x2f6b56], [.2, 6.3, 8.4, 11.6, 0x2f6b56]] }), [S(0, 6.5, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#5a5448' })], { deep: 10 }]]), // then Imam Barra Road
  ...row(J, [-301.3, 98.2], [-283, 90.3], [
    [9, 3, 11.6, 'pale green house', f('stain', 0xb9bda4, 'arch', 0x4a6a8c, 0x6f8ba2, { bays: 3, flank: 1 }), [S(0, 9, 'grocery', null, { ...open, ...awn, bays: 3, plain: '#6d6a58' })], { deep: 10 }],
    [8, 4, 13.8, 'white tile house', f('panel', 0xd5d8da, 'square', 0x2f3f55, 0x9c6664, { bays: 2, belt: 0x9c5a5c }), [S(0, 8, 'cloth', null, { ...open, ...awn, bays: 2, plain: '#c9ccce' })], { deep: 10 }]]),
  ...row(J, [-283, 90.3], [-254.5, 78.6], [
    [8.8, 3, 10.8, 'long cream house A', f('stain', 0xcdc1a0, 'arch', 0x4a463c, 0x6d5c42, { bays: 4, porch: [.2, 8.7, 0xcfd0cc, 'bars', 1, 1] }), [S(0, 8.8, 'food', B(null, 'عمیر فوڈز', '#1c1c1c', '#d8b04a'), { ...open, ...awn, bays: 3 })], { deep: 10 }],
    [8.8, 3, 10.8, 'long cream house B', f('stain', 0xcdc1a0, 'arch', 0x4a463c, 0x6d5c42, { bays: 4, porch: [.1, 8.7, 0xcfd0cc, 'bars', 1, 1] }), [S(0, 8.8, 'grocery', null, { ...shut, ...awn, bays: 3, paint: 0x8f8a7e, plain: '#8d8268' })], { deep: 10 }],
    [8.8, 3, 10.8, 'long cream house C', f('stain', 0xc7bb9a, 'arch', 0x4a463c, 0x6d5c42, { bays: 4, porch: [.1, 8.6, 0xcfd0cc, 'bars', 1, 1] }), [S(0, 8.8, 'grocery', null, { ...shut, bays: 3, paint: 0x9a9486, plain: '#8d8268' })], { deep: 10 }]]),
  ...row(J, [-254.5, 78.6], [-226, 69.2], [
    [9, 3, 10.4, 'dark glass window house', f('stain', 0xbfae86, 'band', 0x33505a, 0x6d5c42, { bays: 4 }), [S(0, 4.5, 'cloth', B(null, 'کلاتھ ہاؤس', '#3f86b0', '#f2f2ea'), { ...open }), S(4.5, 9, 'office', B('MUMTAZ SERVICES', null, '#2b2e31', '#e6e6e2'), { ...shut, paint: 0x6d6a62 })], { deep: 10 }],
    [6, 3, 9.6, 'ledge house', f('stain', 0xc4b58c, 'square', 0x3c3a34, 0xa8966c, { bays: 2 }), [S(0, 6, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#b9b09a' })], { deep: 10 }],
    [6.6, 4, 13.4, 'Munawar Karyana', f('stain', 0xcf9f7c, 'square', 0x4a3f3a, 0x7a2f2f, { bays: 2, porch: [.2, 6.4, 0x7a3a36, 'bars', 1, 3] }), [S(0, 6.6, 'grocery', B(null, 'منور کریانہ سٹور', '#d8a98a', '#2f4f9c'), { ...open, ...awn, bays: 2 })], { deep: 10, boards: [B(null, 'منور کریانہ سٹور', '#e8df3a', '#4a2a2a', { u: 2.1, v: 6.6, w: 4.3 })] }],
    [4.8, 4, 12.6, 'pale green tall house', f('plaster', 0xb8c4a0, 'square', 0x33505a, 0x7f8f68, { bays: 2 }), [S(0, 4.8, 'cloth', null, { ...shut, bays: 1, paint: 0x9a9a90, plain: '#7a8a5c' })], { deep: 10 }]]), // then a lane
  ...row(J, [-218.9, 67], [-193.7, 59], [
    [5, 4, 13, 'bare brick house', f('brick', 0x93765f, 'none', 0x4a4d4e, 0x6d5c4c, { bays: 1, top: 0xb0332c, flank: 1 }), [S(0, 5, 'grocery', null, { ...open, ...awn, plain: '#5f564a' })], { deep: 5.2 }],
    [10.5, 3, 10.2, 'orange plaster house', f('plaster', 0xc99f72, 'none', 0x4a4d4e, 0x8d6a4c, { bays: 2 }), [S(0, 5, 'grocery', null, { ...shut, bays: 2, paint: 0xa87a4a, plain: '#6d6252' }), S(5, 10.5, 'auto', B(null, 'برادر آٹو سپیئر پارٹس', '#eceeea', '#b8242e'), { ...open, bays: 2 })], { deep: 10, boards: [B(null, 'ایلومینیم ورکس', '#58a8c8', '#ffffff', { u: 3.6, v: 5.6, w: 6.4 })] }],
    [11, 4, 13.8, 'curved balcony house', f('stain', 0xb9b2a0, 'square', 0x4c5c5a, 0x7a7466, { bays: 3, porch: [.2, 10.8, 0x8d8a80, 'bars', 1, 3] }), [S(0, 6, 'modern', null, { ...open, ...awn, bays: 2, plain: '#a8a488' }), S(6, 11, 'office', B(null, 'پراپرٹی ڈیلر', '#d8c82a', '#2a3a7c'), { ...shut, bays: 2, paint: 0x8f8a80 })], { deep: 10 }],
    [9, 1, 4.5, 'low tea and soda shops', low('stain', 0xa39c8f), [S(0, 4.6, 'tea', null, { ...open, ...awn, bays: 2, plain: '#8d5a78' }), S(4.6, 9, 'food', B(null, 'دودھ سوڈا', '#2f7a4a', '#f4e84a'), { ...open, ...awn, bays: 1 })], { deep: 8 }]]), // then a lane
  ...row(J, [-189.4, 57.3], [-160.1, 44.6], [
    [10, 3, 11.4, 'five window house', f('stain', 0xc7a982, 'square', 0x3a3632, 0x8d6f4e, { bays: 5, side: ['brick', 0xc0a180], flank: 1 }), [S(0, 10, 'grocery', null, { ...open, ...awn, bays: 3, plain: '#3f7aa8' })], { deep: 10 }],
    [10.6, 2, 8, 'white rail shop', f('stain', 0xd0cdc4, 'none', 0x4c5254, 0x8d8a80, { bays: 3, porch: [.2, 10.4, 0x5c5a54, 'bars', 1, 1] }), [S(0, 5.3, 'modern', B(null, 'کشمیر', '#8a8a5c', '#f0ece0'), { ...open, ...awn, bays: 2 }), S(5.3, 10.6, 'modern', null, { ...open, ...awn, bays: 2, plain: '#4a5a34' })], { deep: 10 }],
    [13.8, 5, 15.6, 'olive house', f('plaster', 0xa6a47c, 'square', 0x3f423a, 0x6d6b3a, { bays: 4, jali: [.4, 3.2, 0x5a5f50], side: ['plaster', 0xaaa884] }), [S(0, 13.8, 'cloth', null, { ...open, ...awn, bays: 4, plain: '#5f6a48' })], { deep: 10 }]]),
  ...row(J, [-160.1, 44.6], [-131.6, 32.2], [
    [12, 3, 10.4, 'brown shutter house', f('brick', 0xa07e62, 'square', 0x4a3424, 0x5c3f2a, { bays: 3 }), [S(0, 12, 'home', null, { ...open, ...awn, bays: 4, plain: '#5a4a3c' })], { deep: 10 }],
    [8, 3, 10.6, 'white and brown house', f('stain', 0xcfc6b8, 'square', 0x4a3a30, 0x7a5a44, { bays: 2, porch: [.2, 7.8, 0x8a6a52, 'bars', 2, 2] }), [S(0, 8, 'grocery', B('AHMAD TRADERS', 'احمد ٹریڈرز', '#dfe8ea', '#2a4f8c'), { ...open, ...awn, bays: 2 })], { deep: 10 }],
    [9.6, 2, 7.4, 'Perfume World', f('stain', 0xb9b0a0, 'none', 0x4c5254, 0x8d867a, { bays: 2 }), [S(0, 9.6, 'modern', B('PERFUME WORLD', 'پرفیوم ورلڈ', '#b3262e', '#ffffff'), { bays: 3 })], { deep: 9, boards: [B('PERFUME WORLD', null, '#2a3a8c', '#ffffff', { u: 4.6, v: 4.6, w: 4.6, form: 'block' })] }]]), // then a lane
  ...row(J, [-124.8, 30], [-98, 21.6], [
    [12.4, 3, 12.2, 'Roshan Bakers', f('stain', 0xc6b48e, 'square', 0x4a4640, 0x7a6a3c, { bays: 3, side: ['brick', 0xb39c7c], flank: 1 }), [S(0, 12.4, 'food', B('ROSHAN BAKERS', null, '#b3202a', '#ffffff'), { bays: 3, open: 1 })], { deep: 10, boards: [B('ROSHAN BAKERS', null, '#b3202a', '#ffffff', { u: .3, v: 3.9, w: 9.6 })] }],
    [11, 4, 13.6, 'Ali Baba Bakers', f('panel', 0x77828a, 'band', 0x3f4a52, 0x5a6268, { bays: 3, porch: [.2, 10.8, 0x5c7a9c, 'bars', 2, 3] }), [S(0, 11, 'food', B('ALI BABA BAKERS', null, '#b3202a', '#ffffff'), { bays: 3, open: 1 })], { deep: 10 }],
    [7.8, 3, 11.2, 'white lattice house', f('plaster', 0xdcdad2, 'square', 0x4c6a7c, 0x9a968c, { bays: 2, jali: [4.2, 7.6, 0xe2e0d8] }), [S(0, 7.8, 'food', B(null, 'اسلم فروٹ شاپ', '#3f7a4a', '#f4e84a'), { ...open, ...awn, bays: 2 })], { deep: 10 }]]), // then Qasim Dawakhana, real-banni.js
];

// ---- south side, from the east to the west
const SOUTH = [
  ...row(J, [-100.6, 37.4], [-125.8, 46.5], [
    [9.2, 3, 11, 'wood balcony house', f('stain', 0xbfa67c, 'arch', 0x3f3a32, 0x6d5636, { bays: 3, gallery: [.4, 8.8, 0x8a7350, 0x5c4c3a] }), [S(0, 4.4, 'home', B('SONY TRADERS', null, '#3f8fc4', '#ffffff'), open), S(4.4, 9.2, 'home', null, { ...open, ...awn, plain: '#c9bf4a' })], { deep: 10, ground: 4.1 }],
    [7, 3, 12, 'Madina Bakery', f('brick', 0xb59672, 'square', 0x3f3a34, 0x8a6f4c, { bays: 2, crest: 0xc4ab84 }), [S(0, 7, 'food', B('MADINA BAKERY', 'مدینہ بیکری', '#b3202a', '#ffffff'), { bays: 2, open: 1 })], { deep: 10 }],
    [7.8, 3, 11, 'grey balcony house', f('concrete', 0xaaa69d, 'square', 0x4c5254, 0x8a867c, { bays: 2, porch: [.2, 7.6, 0xb9b6ae, 'bars', 1, 2] }), [S(0, 7.8, 'grocery', null, { ...shut, ...awn, bays: 2, paint: 0x8a867c, plain: '#8f8a80' })], { deep: 10 }]]), // then a lane
  ...row(J, [-132.6, 49.8], [-155.1, 59.6], [
    [10.6, 3, 11.6, 'tan panel house', f('stain', 0xc79e76, 'few', 0x4a3a2e, 0x9a7650, { bays: 2, side: ['brick', 0x8f7f6c], flank: 1 }), [S(0, 10.6, 'food', B(null, 'ہوٹل اینڈ ریسٹورنٹ', '#2f6fae', '#ffffff'), { ...open, ...awn, bays: 3 })], { deep: 5.5 }],
    [18.3, 3, 11.8, 'open concrete house', f('concrete', 0xa5a29a, 'hole', 0, 0x827f77, { bays: 4, porch: [.3, 18, 0xb5b2aa, 'jali', 1, 2] }), [S(0, 9, 'cloth', null, { ...shut, bays: 3, paint: 0x2f6a4c, plain: '#8d8a82' }), S(9, 18.3, 'cloth', null, { ...open, ...awn, bays: 3, plain: '#1c1c1c' })], { deep: 9 }]]), // then a lane
  ...row(J, [-161.3, 62.3], [-187.3, 73.5], [
    [17.6, 2, 7.8, 'white eye house', f('stain', 0xd8d6cf, 'square', 0x4c5254, 0x8d8a82, { bays: 4, flank: 1 }), [S(0, 6, 'food', B(null, 'مٹن شاپ', '#4f8a3a', '#ffffff'), { ...open, ...awn, bays: 2 }), S(6, 12, 'food', null, { ...open, ...awn, bays: 2, plain: '#b3302c' }), S(12, 17.6, 'health', B('NOOR EYE CARE', 'نور آئی سنٹر', '#e6ecf2', '#2a3f8c'), { ...shut, bays: 2, paint: 0x9a9890 })], { deep: 7 }],
    [14, 2, 7, 'Yousuf Meat Shop', f('brick', 0x9a8570, 'none', 0x4c5254, 0x7a6a58, { bays: 3 }), [S(0, 7.4, 'food', B(null, 'یوسف میٹ شاپ', '#a8323a', '#f2f2ee'), { ...open, ...awn, bays: 2 }), S(7.4, 14, 'food', B(null, 'بیف اینڈ مٹن شاپ', '#33424a', '#f2f2ee'), { ...open, ...awn, bays: 2 })], { deep: 9 }]]), // then a lane
  ...row(J, [-192.4, 75.2], [-226.6, 86], [
    [14.4, 2, 8.2, 'glass front house', f('panel', 0xdfe4e4, 'full', 0x86b0b6, 0xc4c8c8, { bays: 4 }), [S(0, 5, 'food', B(null, 'مٹن شاپ', '#2f4a8c', '#ffffff'), { ...open, ...awn, bays: 1 }), S(5, 10, 'food', B(null, 'بیف شاپ', '#d8962a', '#8a1f1c'), { ...open, ...awn, bays: 1 }), S(10, 14.4, 'modern', B('RUBA FLOWER TRADERS', null, '#1f2f38', '#e8583a'), { ...open, bays: 1 })], { deep: 7 }],
    [6, 2, 8.8, 'cream balcony house', f('stain', 0xd6c8a8, 'none', 0x4c5254, 0x9a8c6c, { bays: 1, porch: [.2, 5.8, 0x6d6252, 'bars', 1, 1] }), [S(0, 6, 'office', null, { ...shut, bays: 2, paint: 0x9a968c, plain: '#c4b898' })], { deep: 10 }],
    [16.4, 3, 11.4, 'grey gable house', f('concrete', 0xa19d94, 'square', 0x3f6a7c, 0x7f7b72, { bays: 5, rail: 0x5c5a56, flank: 1 }), [S(0, 8.2, 'office', null, { ...shut, ...awn, bays: 3, paint: 0x6d6a62, plain: '#8d8a82' }), S(8.2, 16.4, 'office', null, { ...open, ...awn, bays: 3, plain: '#5f5c55' })], { deep: 10 }]]), // then a lane
  ...row(J, [-233.9, 88.4], [-259.8, 97.5], [
    [9.8, 4, 12.8, 'Pindi Meat house', f('stone', 0xa9a59c, 'square', 0x4a7a8c, 0x7f7b72, { bays: 3, flank: 1 }), [S(0, 4.9, 'grocery', null, { ...open, ...awn, bays: 1, plain: '#3f7ab0' }), S(4.9, 9.8, 'food', B('PINDI MEAT SHOP', null, '#e4e6e2', '#33424a'), { ...open, ...awn, bays: 1 })], { deep: 7, boards: [B(null, 'پنڈی ٹینٹ سروس', '#8a7470', '#5cb0d8', { u: 5, v: 6.6, w: 4.5, form: 'block' })], }],
    [9, 4, 13.6, 'ribbed house', f('ribbed', 0xb9ac90, 'square', 0x5a3f34, 0x7a6248, { bays: 3 }), [S(0, 9, 'phone', B('NEW SAEED SOUND CENTRE', null, '#33383c', '#f2f2ee'), { ...shut, bays: 2, paint: 0x4a4640 })], { deep: 10 }],
    [12, 4, 14, 'grey school house', f('concrete', 0xa8a398, 'square', 0x33322f, 0x6d685e, { bays: 4, flank: 1 }), [S(0, 6, 'food', B(null, 'مٹن شاپ', '#d8a03a', '#8a2420'), { ...open, bays: 2 }), S(6, 12, 'grocery', null, { ...shut, ...awn, bays: 2, paint: 0x7a3a30, plain: '#5a5348' })], { deep: 10 }]]),
  ...row(J, [-260.5, 97.8], [-294.4, 112.4], [
    [8, 2, 7.8, 'white tile shop', f('stone', 0xd9d6cc, 'square', 0x50585c, 0x9a968c, { bays: 2, sheets: [[.2, 7.8, 5.6, 6.4, 0xb9a23a]] }), [S(0, 8, 'food', B(null, 'چنے والے', '#2f7fc0', '#ffffff'), { ...open, bays: 2 })], { deep: 9 }],
    [6, 3, 11.6, 'blue balcony house', f('stain', 0xc9cbc6, 'square', 0x3f5a78, 0x8d9aa0, { bays: 2, porch: [.2, 5.8, 0xd0d4d4, 'jali', 1, 2] }), [S(0, 6, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#4a86b8' })], { deep: 10 }],
    [7, 4, 13.4, 'stone face house', f('stone', 0xa59e92, 'square', 0x33322f, 0x6d685e, { bays: 2 }), [S(0, 7, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#4a453c' })], { deep: 10 }],
    [10, 3, 11, 'green sheet house', f('brick', 0xa39080, 'few', 0x3f4446, 0x6d6252, { bays: 3, sheets: [[.4, 4.6, 4.4, 9.6, 0x2f7060]] }), [S(0, 10, 'grocery', null, { ...open, ...awn, bays: 3, plain: '#3f3b34' })], { deep: 10 }],
    [9.4, 3, 10.4, 'est brick house', f('brick', 0x9f8a76, 'few', 0x44484a, 0x857e72, { bays: 3, flank: 1 }), home(9.4, { ...awn }), { deep: 10 }]]), // then the lane Dakhi
  ...row(J, [-299.2, 116.5], [-328, 143.7], [
    [12.6, 3, 10.8, 'yellow corner house', f('stain', 0xcbb88e, 'square', 0x4a4236, 0x8a7848, { bays: 4, belt: 0x8f7a66, flank: 1 }), [S(0, 12.6, 'food', null, { ...open, ...awn, bays: 4, plain: '#8d8a84' })], { deep: 7 }],
    [11, 3, 10.2, 'beige slab house', f('stain', 0xb5a68e, 'few', 0x5c5a54, 0xe2e0d8, { bays: 3, belt: 0x8f7c66 }), [S(0, 5.4, 'food', null, { ...open, ...awn, bays: 2, plain: '#a83238' }), S(5.4, 11, 'office', null, { ...shut, bays: 2, paint: 0x2f3438, plain: '#2f3438' })], { deep: 10 }],
    [19.7, 3, 10.6, 'timber house C', f('timber', 0x6d5341, 'pointed', 0x2f6f66, 0x4a382c, { bays: 6, gallery: [.4, 19.3, 0x5c4636, 0x4a4038] }), [S(0, 6.6, 'food', null, { ...open, ...awn, bays: 2, plain: '#2f6a5a' }), S(6.6, 13.1, 'food', B('BBQ & ROLL PARATHA', null, '#d8c22a', '#a82420'), { ...open, ...awn, bays: 2 }), S(13.1, 19.7, 'office', B('AMAR PAK DRY CLEANERS', null, '#3f8fc0', '#ffffff'), { bays: 2 })], { deep: 10, ground: 4 }]]),
  ...row(J, [-328, 143.7], [-353.4, 168.6], [
    [18.5, 3, 10.4, 'timber house B', f('timber', 0x64503f, 'square', 0x3a5a4c, 0x463629, { bays: 6, gallery: [.3, 18.2, 0x55422f, 0x463c34] }), [S(0, 6.2, 'home', null, { ...open, ...awn, bays: 2, plain: '#3f86b8' }), S(6.2, 12.4, 'food', B(null, 'ہوٹل', '#5f9a5c', '#f4eed0'), { ...open, ...awn, bays: 2 }), S(12.4, 18.5, 'food', null, { ...open, ...awn, bays: 2, plain: '#4a9ac8' })], { deep: 10, ground: 4 }],
    [18.5, 3, 10.2, 'timber house A', f('timber', 0x705846, 'square', 0x33423c, 0x4a392c, { bays: 6, gallery: [.3, 18.2, 0x5f4a38, 0x4a4038] }), [S(0, 9.2, 'food', B('MEHAR ALI PAYE SHOP', null, '#c9d6d6', '#2f6a7c'), { ...open, ...awn, bays: 3 }), S(9.2, 18.5, 'food', null, { ...open, ...awn, bays: 3, plain: '#7ab4c4' })], { deep: 10, ground: 4 }]]),
  ...row(J, [-353.4, 168.6], [-386, 201], [
    [19, 3, 9.8, 'pale parapet house', f('stain', 0xbdb5a4, 'square', 0x4a4d4e, 0x9a927f, { bays: 5, porch: [.4, 18.6, 0xb0a894, 'jali', 1, 1], crest: 0xa89f8c }), [S(0, 9.4, 'grocery', null, { ...shut, ...awn, bays: 3, paint: 0x8d887c, plain: '#3f7a4c' }), S(9.4, 19, 'grocery', null, { ...open, ...awn, bays: 3, plain: '#a8322c' })], { deep: 10 }],
    [10.6, 3, 10.2, 'old cream house', f('stain', 0xcfc7b4, 'square', 0x4a4640, 0x8a806c, { bays: 3, porch: [.3, 10.3, 0xbcb4a2, 'jali', 1, 2] }), [S(0, 10.6, 'grocery', null, { ...open, ...awn, bays: 3, plain: '#6d6656' })], { deep: 10 }],
    [16, 3, 10.8, 'brick house with green glass', f('brick', 0x8f7866, 'full', 0x3f7a6c, 0x5c4c40, { bays: 3, flank: 1 }), [S(0, 8, 'grocery', B(null, 'کریانہ سٹور', '#2f6a68', '#f2f2ea'), { ...open, ...awn, bays: 2 }), S(8, 16, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#5a5046' })], { deep: 10 }]]), // then the lane Dakhi
  ...row(J, [-389.5, 205.8], [-408.6, 234.4], [
    [14, 2, 6.8, 'Sargodha Tasty Hotel', f('stain', 0xa39c8c, 'hole', 0, 0x6d6656, { bays: 4 }), [S(0, 14, 'tea', B(null, 'سرگودھا ٹیسٹی ہوٹل', '#2f3f8c', '#ffffff'), { ...open, ...awn, bays: 4 })], { deep: 10, boards: [B(null, 'سرگودھا ٹیسٹی ہوٹل', '#2f3f8c', '#ffffff', { u: 1.5, v: 3.9, w: 10.4 })] }],
    [9.2, 4, 13.2, 'teal veranda house', f('stain', 0xa39e92, 'none', 0x3f4446, 0x2f5f66, { bays: 3, porch: [.2, 9, 0x2f6068, 'bars', 1, 3] }), [S(0, 9.2, 'cloth', null, { ...shut, ...awn, bays: 3, paint: 0x9a8f7c, plain: '#8a3a30' })], { deep: 10 }],
    [4, 4, 13.2, 'narrow white house', f('stain', 0xc9c7c0, 'square', 0x50585c, 0x8d8a82, { bays: 1, porch: [.1, 3.9, 0xb0aea6, 'bars', 1, 3] }), [S(0, 4, 'modern', B('WALEED PARTY FACTORY', null, '#26282b', '#e6e6e2'), { ...shut, bays: 1, paint: 0x33363a })], { deep: 10 }],
    [11, 4, 13.2, 'brown rail house', f('stain', 0xbdb29a, 'square', 0x4a4640, 0x6d4a34, { bays: 3, porch: [.2, 10.8, 0x7a5038, 'bars', 1, 3] }), [S(0, 5.5, 'cloth', B(null, 'ڈیکوریشن ہاؤس', '#e4e8e6', '#2f5f8c'), { ...open, ...awn, bays: 2 }), S(5.5, 11, 'cloth', null, { ...open, ...awn, bays: 2, plain: '#d8c23a' })], { deep: 10 }]]),
  ...row(J, [-408.6, 234.4], [-428.1, 263], [
    [14, 4, 12.4, 'bare frame house', f('concrete', 0x9d998f, 'hole', 0, 0x77736a, { bays: 4 }), [S(0, 14, 'cloth', null, { ...shut, bays: 4, paint: 0x1f5a44, plain: '#8d887c' })], { deep: 10 }],
    [8, 3, 10.4, 'white lattice clinic', f('plaster', 0xd9d8d0, 'none', 0x4c5254, 0x9a978c, { bays: 2, jali: [.4, 7.6, 0xe2e0d6] }), [S(0, 8, 'health', B('CLINIC', 'کلینک', '#e6e6e0', '#a8322c'), { ...shut, ...awn, bays: 2, paint: 0xd9d8d0 })], { deep: 10 }],
    [12.6, 2, 7.6, 'old house with green windows', f('stain', 0xa39478, 'square', 0x2f4f4a, 0x3f5f56, { bays: 3 }), [S(0, 4.2, 'home', null, { ...shut, bays: 1, paint: 0x8d8778, plain: '#4a4238' }), S(4.2, 12.6, 'home', null, { ...shut, bays: 2, paint: 0x2f4a3a, plain: '#3a342c' })], { deep: 10 }]]),
  ...row(J, [-428.1, 263], [-448, 291.4], [
    [6.2, 2, 7.2, 'Sameer sewing shop', f('brick', 0x93806c, 'few', 0x44484a, 0x6d6252, { bays: 1 }), [S(0, 6.2, 'home', null, { ...open, ...awn, bays: 2, plain: '#6d4a3c' })], { deep: 10, boards: [B('SAMEER', 'عباس سلائی مشین', '#dfe8ee', '#2a5a9c', { u: .3, v: 3.9, w: 5.4, form: 'block' })] }],
    [12, 3, 9.8, 'blue grille house', f('stain', 0xada392, 'few', 0x2f4a8c, 0x8d867a, { bays: 3, porch: [.3, 7.6, 0xb9bcbe, 'bars', 1, 1] }), [S(0, 6, 'home', null, { ...shut, bays: 2, paint: 0x857f72, plain: '#d8d6ce' }), S(6, 12, 'home', B(null, 'املی آلو بخارا شربت', '#a8242c', '#ffffff'), { ...open, ...awn, bays: 2 })], { deep: 10 }],
    [16.4, 3, 10.6, 'bare concrete house', f('concrete', 0xaaa79f, 'none', 0x4c5254, 0x85827a, { bays: 3, flank: 1 }), [S(0, 5.4, 'cloth', B(null, 'ٹیلرز', '#a8324a', '#f2f2ee'), { ...shut, ...awn, bays: 1, paint: 0x6d6a62 }), S(5.4, 10.8, 'cloth', B(null, 'فیشن سنٹر', '#2f5fa8', '#f4e84a'), { ...shut, bays: 1, paint: 0x3f86a8 }), S(10.8, 16.4, 'cloth', null, { ...shut, bays: 1, paint: 0x4f7a4c, plain: '#8d8a82' })], { deep: 10 }]]),
  ...row(J, [-448, 291.4], [-458, 305.7], [
    [20.2, 2, 7.6, 'long shoe market', f('stain', 0xaab0a2, 'square', 0x3a4440, 0x6d7468, { bays: 5, crest: 0x6fa39a }), [S(0, 6.8, 'shoes', null, { ...open, ...awn, bays: 2, plain: '#dfe2de' }), S(6.8, 13.5, 'shoes', B(null, 'بیگ ہاؤس', '#dfe4e6', '#3f6a9c'), { ...open, ...awn, bays: 2 }), S(13.5, 20.2, 'shoes', null, { ...open, ...awn, bays: 2, plain: '#3f6f9c' })], { deep: 7 }]]), // then a lane
  ...row(J, [-460.9, 309.8], [-470.4, 323.2], [
    [5.6, 2, 7.8, 'sewing machine shop', f('stone', 0xb9b2a4, 'few', 0x4c5254, 0x2f5f9c, { bays: 2 }), [S(0, 5.6, 'home', B(null, 'سلائی مشین فروش', '#eceae4', '#b02a2c'), { ...shut, ...awn, bays: 2, paint: 0x77736a })], { deep: 10, boards: [B(null, 'سلائی مشین فروش', '#eceae4', '#b02a2c', { u: .2, v: 4, w: 5.1 })] }],
    [9, 3, 11.6, 'house with curved slabs', f('stain', 0xb5b0a4, 'square', 0x4a3626, 0x5c4632, { bays: 3, porch: [.6, 8.4, 0xa8a397, 'jali', 2, 2] }), [S(0, 9, 'home', B(null, 'مشینری سٹور', '#e2e6e8', '#2f5f9c'), { ...shut, bays: 3, paint: 0x807b70 })], { deep: 10 }],
    [5.3, 3, 11, 'ochre house', f('stain', 0x9d8558, 'few', 0x3f3a32, 0x7a643e, { bays: 1 }), home(5.3, { paint: 0x8d8778, ...awn }), { deep: 5.2 }]]), // then a very narrow lane
  ...row(J, [-473.6, 327.8], [-477.8, 333.8], [
    [4.9, 2, 8.4, 'Jalandhar Electronics', f('stone', 0xc9c0ae, 'square', 0x4a3a2e, 0x8a7c64, { bays: 1, flank: 1 }), [S(0, 4.9, 'phone', B(null, 'جالندھر الیکٹرونکس', '#2f4fa8', '#f0e04a'), { ...shut, ...awn, bays: 1, paint: 0x6d6a66 })], { deep: 9, boards: [B(null, 'جالندھر الیکٹرونکس', '#2f4fa8', '#f0e04a', { u: .3, v: 3.9, w: 4.3 })] }]]), // then Purana Qilla Road
  ...row(J, [-482.6, 343.2], [-492.1, 363.3], [
    [9.6, 2, 8.2, 'electronics corner', f('stone', 0xc4bdac, 'square', 0x4a3a2e, 0x8a7c64, { bays: 2, flank: 1 }), [S(0, 9.6, 'phone', B(null, 'الیکٹرونکس سنٹر', '#4a9ab8', '#f2f2ee'), { ...open, ...awn, bays: 3 })], { deep: 5.2 }],
    [8.6, 2, 7.8, 'blue awning shop', f('stain', 0xb3ab9a, 'few', 0x4c5254, 0x857e6e, { bays: 2, sheets: [[.2, 8.4, 5, 7.2, 0x4f9ac0]] }), [S(0, 8.6, 'grocery', null, { ...open, ...awn, bays: 2, plain: '#d9d6cc' })], { deep: 9 }],
    [7.4, 2, 7.4, 'BNS shop', f('stain', 0xbdb4a2, 'few', 0x4c5254, 0x857e6e, { bays: 2 }), [S(0, 7.4, 'health', B('BNS BROTHERS', null, '#e6e4de', '#b02a2c'), { ...shut, bays: 2, paint: 0x8d887c })], { deep: 9 }]]),
  ...row(J, [-492.1, 363.3], [-502, 383.2], [
    [7.4, 2, 7.8, 'iron grille shop', f('stain', 0xb7ab94, 'square', 0x4a3626, 0x6d5236, { bays: 3 }), [S(0, 7.4, 'health', null, { ...shut, bays: 2, paint: 0x6d6a64, plain: '#a39a86' })], { deep: 9 }],
    [6.6, 2, 7.6, 'wood window house', f('stain', 0xaea28a, 'square', 0x4a3626, 0x5c4630, { bays: 3, porch: [.3, 6.3, 0x4a4640, 'bars', 1, 1] }), [S(0, 6.6, 'home', null, { ...shut, ...awn, bays: 2, paint: 0x857f72, plain: '#5f8a70' })], { deep: 9 }],
    [8.6, 2, 7.8, 'white sewing board house', f('stain', 0xb9ae98, 'square', 0x4a3626, 0x6d5236, { bays: 3 }), [S(0, 8.6, 'home', B(null, 'سلائی مشین ہاؤس', '#e8e9e6', '#3a3f4a'), { ...shut, ...awn, bays: 2, paint: 0x8d8a82 })], { deep: 7, boards: [B(null, 'سلائی مشین ہاؤس', '#e8e9e6', '#3a3f4a', { u: 1, v: 3.95, w: 6.6 })] }],
    [5, 2, 7.2, 'bag shop at the lane', f('stain', 0xa89c86, 'few', 0x44484a, 0x857e6e, { bays: 1, flank: 1 }), [S(0, 5, 'cloth', null, { ...open, ...awn, bays: 1, plain: '#2f7a5c' })], { deep: 5.5 }]]), // then Tal Wali Gali
  ...row(J, [-505.2, 389.6], [-514.2, 403], [est(6.8, 3, 10.2, 'stain', 0xbbae96, 'square'), est(6.8, 2, 7.4, 'brick', 0x9e8068, 'arch')]),
  ...row(J, [-517.9, 406.5], [-527.7, 415.6], [est(7, 2, 7.6, 'stain', 0xc2b8a4, 'few'), est(7, 3, 10.6, 'stain', 0xb2a78f, 'square', { porch: [.2, 6.8, 0x8a7a64, 'jali', 1, 2] })]),
  ...row(J, [-527.8, 415.7], [-538.6, 425], [est(7, 3, 10.4, 'brick', 0xa88c74, 'square'), est(6.1, 2, 7.2, 'stain', 0xb9b0a0, 'few')]), // then Sootar Gali
  ...row(J, [-549.4, 432.1], [-563.6, 440.8], [est(5.6, 3, 10.6, 'stain', 0xc7bca6, 'square', { porch: [.2, 5.4, 0x5c4c3e, 'bars', 1, 2] }, undefined, 5.1), est(6.6, 2, 7.6, 'plaster', 0xbfb9a8, 'few', undefined, undefined, 7), est(7.4, 3, 10.2, 'stain', 0xada28c, 'square')]),
  ...row(J, [-563.6, 440.8], [-593.4, 459.2], [est(7, 2, 7.4, 'stain', 0xbcb19b, 'square'), est(7.6, 3, 10.4, 'concrete', 0xa49f94, 'few'), est(6.4, 2, 7.2, 'brick', 0x9f8470, 'few'), est(7.6, 3, 10.8, 'stain', 0xc3b69c, 'square'), est(6.4, 2, 7.6, 'stain', 0xb2a894, 'few')]),
];
export const JAMIA = [...NORTH, ...SOUTH];

/** The poles of Jamia Masjid Road: [metre, metres from the asphalt, kind], north side and south side. No rule sets one here.
 *  SEEN in the photos of July 2024, good to about 5 m: the two transformers behind the parked cars of the yard (031), the pair of steel masts with a transformer beside Sargodha Tasty Hotel (030, 031), 255 and 281 south (026, 028), 218 north (023), 462 north and 466 south (043), 530 to 603 south (048, 052, 055).
 *  ESTIMATED: the others, one for about 31 m, close to the shops as the seen ones. None stands on the open ground of the yard from 283 to 345 m */
export const POLES = {
  '-1': [[7], [38, 0, 'steel'], [69], [100], [170], [193, 0, 'steel'], [218, 0, 'steel'], [246], [268], [322, 7.6, 'transformer'], [350, 0, 'steel'], [379], [410], [436, 0, 'steel'], [462, 0, 'steel'], [503], [534], [565, 0, 'steel'], [604, 0, 'steel'], [662], [693]],
  1: [[255], [281], [336.5, 0, 'transformer'], [369, 0, 'steel'], [466], [530, 0, 'steel'], [585, 0, 'steel'], [603]],
};
