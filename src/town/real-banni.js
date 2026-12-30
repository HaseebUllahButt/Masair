// Banni Chowk, house by house, about 90 m into each of its five roads. All places in metres east (e) and south (s) of the old mark of the tower, read from a view from above (good to 1 or 2 m).
// Order, floors, colours, boards: street pictures of August and September 2026 (Kohati Bazaar, Jamia Masjid Road, the square), photos of July 2024 (Saidpur Road), two films (Circular Road, date not known). The newest picture wins.
// The corner houses Kausar Medicos, Rahat Pharmacy, Al Karim Pharmacy and the old post office have two faces: they are models (src/landmarks/town/banni*.js). The tower and the Haq Bahoo row too.
// ESTIMATED (est): houses that no picture shows, in the lanes and between seen ones. They look like their neighbours and have no name. A board that cannot be read says what the shop sells.
// No phone numbers, no faces, no marks of makers: every board is drawn by us in plain letters.
const O = [-275.2, -2392.78], r2 = n => +n.toFixed(2);
export const B = (en, ur, ground, letters, o) => ({ en, ur, ground, letters, ...o });
// the picture of the bricks is orange: with this tint a brick wall gets the colour that is written here (measured beside the street pictures)
const brick = c => c & 0xff0000 | Math.min(255, (c >> 8 & 255) * 1.25) << 8 | Math.min(255, (c & 255) * 1.47);
export const f = (skin, wall, win, glass, frame, { side, ...more } = {}) => ({ skin, wall: skin === 'brick' ? brick(wall) : wall, win, glass, frame, ...more, ...(side && { side: side[0] === 'brick' ? ['brick', brick(side[1])] : side }) });
/** a row of fronts from the left to the right end as a buyer in the road sees it. Each: [width, floors, height, name, face, shops, more]. The widths are stretched a little to fill the row */
export const rows = mark => (street, [e0, s0], [e1, s1], list) => {
  const L = Math.hypot(e1 - e0, s1 - s0), t = [(e1 - e0) / L, (s1 - s0) / L], out = [t[1], -t[0]], k = L / list.reduce((n, q) => n + q[0], 0), side = Math.abs(out[0]) > Math.abs(out[1]) ? out[0] > 0 ? 'east' : 'west' : out[1] > 0 ? 'south' : 'north'; let a = 0;
  return list.map(([w_, levels, h, name, face, shops, more = {}]) => { const w = w_ * k, c = a + w / 2, W = w - .04; a += w;
    return { street, side, name: `${mark} ${name}`, x: r2(O[0] + e0 + t[0] * c), z: r2(O[1] + s0 + t[1] * c), w: r2(W), along: t, out, levels, h, ground: levels > 1 ? 3.7 : Math.min(3.7, h - .3), ...(shops ? {} : { open: false }), face, shops: (shops ?? []).map(({ u, ...s }) => ({ ...s, u: u.map(x => r2(x * k > W - .3 ? W : x * k)) })), ...more }; });
};
const row = rows('Banni');
export const S = (a, z, trade, board, o) => ({ u: [a, z], trade, ...(board ? { board } : {}), ...o }), shut = { state: 'shut' };
export const oil = '#2b7a4c', pale = '#e8ebe4', low = (skin, wall, o) => f(skin, wall, 'none', 0, 0, o);

// ---- the south side of the square and of Circular Road, from the lane beside the tall concrete house to the west
const SOUTH = [
  ...row('Circular Road', [80.6, 63], [74.6, 58.4], [[7.6, 2, 7.2, 'garland shop', f('stain', 0xb9b2a2, 'few', 0x4c5254, 0x8d867a), [S(0, 3.8, 'modern', B(null, 'دلدار ہار سنٹر', '#e6ebe4', oil), { awning: 1 }), S(3.8, 7.6, 'print', null, { plain: '#9a968c' })]]]),
  ...row('Circular Road', [74.5, 58.3], [61, 48.3], [
    [5, 2, 7.6, 'Rida Printers', f('stain', 0xb3ab9c, 'few', 0x474d50, 0x857e72), [S(0, 5, 'print', B('RIDA PRINTERS', null, '#da4a28', '#ffffff'), { awning: 1 })], { things: [{ t: 'water', u: .8, d: 1.6 }] }],
    [5.4, 2, 7.8, 'Javed Sports', f('stain', 0xc4bdae, 'few', 0x474d50, 0x8d867a), [S(0, 5.4, 'print', B('JAVED SPORTS', 'جاوید سپورٹس', '#e2e9e6', '#38708a'))]],
    [6.4, 2, 7.4, 'Sufi Sharbat House', f('concrete', 0x8f8a80, 'few', 0x3f4547, 0x77726a), [S(0, 6.4, 'tea', B(null, 'صوفی شربت ہاؤس', '#2f7a44', '#f1e9d6'), { awning: 1, open: 1 })]]]), // then the lane
  ...row('Circular Road', [55.8, 46.6], [39.5, 38.3], [
    [12.4, 5, 15, 'tall concrete house', f('concrete', 0x8c867b, 'square', 0x4a5054, 0xc9c0a8, { bays: 5, belt: 0x9c968a }), [S(0, 6, 'print', B('Fine Printers', 'فائن پرنٹرز', '#7b2a22', '#f1d9a0')), S(6, 12.4, 'print', B('IDRAK DIGITAL PRINTING', null, '#1e2734', '#ffffff'))], { deep: 12 }],
    [5.8, 4, 12.8, 'open concrete house', f('concrete', 0x9a948a, 'hole', 0, 0x8a8479, { bays: 1, porch: [.3, 5.5, 0x4c4a46, 'bars', 2, 3] }), [S(0, 5.8, 'print', B('MANA PRINTERS', null, '#ebe6dc', '#2c6c9c'))], { deep: 12, boards: [B(null, 'شادی کارڈ', '#f0d81e', '#8c2318', { u: .5, v: 4.1, w: 4.6 })] }]]),
  ...row('Circular Road', [39.4, 38.2], [28.5, 33.6], [
    [6, 3, 11, 'dark blue house', f('panel', 0x505a68, 'few', 0x3a444c, 0xe4e6e4, { bays: 2 }), [S(0, 3, 'home', null, { ...shut, paint: 0xd9d9d6, awning: 1, plain: '#b8402f' }), S(3, 6, 'print', null, { plain: '#55524e' })]],
    [5.9, 3, 10.4, 'blue cloth house', f('concrete', 0x6f6a62, 'hole', 0, 0x5f5a53, { bays: 2, porch: [.2, 5.7, 0x4c4a46, 'bars'], sheets: [[.3, 5.4, 7.2, 8.2, 0x2f4f92]] }), [S(0, 2.9, 'print', B('MUSA PRINTERS', null, '#5a3526', '#e6d6b8'), shut), S(2.9, 5.9, 'home', null, { ...shut, paint: 0xd2b63a, plain: '#2c2a28' })]]]),
  ...row('Circular Road', [28.4, 33.5], [14.6, 29], [
    [14.5, 3, 10.3, 'Pana Flex house', f('stone', 0xa9abb0, 'square', 0x4a4f52, 0x8d8f92, { bays: 3, sun: 1, side: ['brick', 0x86604a], belt: 0xc9c9c4 }), [S(0, 6.6, 'print', B(null, 'قیصر پینا فلیکس', '#c2242c', '#ffffff'), { bays: 2, awning: 1 }), S(6.6, 8.2, 'print', null, { ...shut, plain: '#d8cf6a' }), S(8.2, 14.5, 'auto', B('ALI AUTOS', 'علی آٹوز', '#17181b', '#e8c33a'), { bays: 2, open: 1 })],
      { deep: 11, boards: [B('PANA FLEX', 'پینا فلیکس', '#1b1c22', '#f4f2f0', { u: 8.1, v: 9.1, w: 5.8 }), B(null, 'فلیکس پرنٹنگ', '#dfe8d4', '#3a7a3c', { u: 12.2, v: 7, w: 2.1, form: 'block' }), B('SHADI CARD', null, '#e4e4e6', '#c23a2c', { u: .4, v: 7.2, w: 1.9, form: 'block' }), B('PANAFLEX', 'پینا فلیکس', '#cfd2d2', '#2a2c33', { u: 8.3, v: 4.05, w: 5.4 }), B(null, 'شادی کارڈ سنٹر', '#d8402c', '#f6e23a', { u: .8, v: 4.05, w: 5 })] }]]),
  ...row('Circular Road', [14.5, 28.9], [8.7, 26.2], [
    [6.4, 1, 5.4, 'bank', low('plaster', 0xb9b4a8), [S(0, 6.4, 'bank', null, { plain: '#34383a' })], { deep: 9, boards: [B('HBL', 'اسلامک بینکنگ', '#0d8a86', '#ffffff', { u: .2, v: 3.75, w: 6 })] }]]), // the wide blue-green board stands above the dark front
  ...row('Circular Road', [8.7, 26.1], [1.4, 23.4], [
    [7.9, 2, 6.2, 'Satrangi', low('stain', 0x9c968c), [S(0, 5.3, 'cloth', B('SATRANGI', null, '#5c1f22', '#e0b04a'), { ...shut, paint: 0x5a2a24 }), S(5.3, 7.9, 'print', B('RA Printers', 'شادی کارڈ', '#eddc1f', '#2a2a2a'))],
      { deep: 9, ground: 3.6, boards: [B('Satrangi WEDDING HALL', null, '#7f9a9c', '#e4eae6', { u: .2, v: 3.85, w: 4.5, form: 'block' }), B('RA PRINTERS', null, '#d2d3cf', '#8d8f93', { u: 5.5, v: 4.2, w: 2.2, form: 'block' })] }]]),
  ...row('Jamia Masjid Road', [1.3, 23.3], [-5.2, 21.4], [
    [6.8, 2, 6.7, 'Haji Ayaz', f('stain', 0xd6d3cb, 'few', 0x2b2a28, 0x9a958b, { bays: 3 }), [S(0, 6.8, 'food', B(null, 'حاجی ایاز خان بکرا سپلائرز', pale, oil), { bays: 3, open: 1 })], { deep: 8 }]]),
  ...row('Jamia Masjid Road', [-5.2, 21.4], [-8, 20.6], [[2.9, 3, 8.2, 'stair house', f('concrete', 0x77726a, 'hole', 0, 0x6a655e, { bays: 1 }), [S(0, 2.9, 'home', null, { ...shut, paint: 0x3f4a46, plain: '#6a655e' })], { deep: 7, boards: [B(null, 'حمزہ ذیشان بکرا شاپ', pale, oil, { u: .05, v: 3.75, w: 2.75 })] }]]),
  ...row('Jamia Masjid Road', [-8, 20.6], [-14.3, 18.7], [[6.6, 2, 7, 'M Ismail', f('plaster', 0xe0e3e5, 'few', 0x2f3134, 0xb9bcbd, { bays: 2 }), [S(0, 6.6, 'food', B(null, 'ایم اسماعیل اینڈ سنز', '#2468b8', '#f6f4ee'), { bays: 2, open: 1, awning: 1 })], { deep: 7, boards: [B(null, 'ایم اسماعیل اینڈ سنز', pale, oil, { u: .1, v: 5.3, w: 6.3 })] }]]),
  ...row('Jamia Masjid Road', [-7.6, 28.7], [-17, 26], [[9.8, 4, 13, 'tall grey house behind', f('concrete', 0x8b897f, 'none', 0, 0), null, { deep: 10 }]]),
  ...row('Jamia Masjid Road', [-14.4, 18.7], [-17.6, 17.9], [[3.4, 2, 5.9, 'Tariq Medicos', f('brick', 0x927a68, 'square', 0x5d4d40, 0xc98a2c, { bays: 1 }), [S(0, 3.4, 'health', B('TARIQ MEDICOS', 'طارق میڈیکوز', '#7483a0', '#f2f2ee'), { ...shut, paint: 0x8f8d88 })], { deep: 7 }]]),
  ...row('Jamia Masjid Road', [-17.7, 17.9], [-21.5, 17], [[4, 2, 6.2, 'Nasrullah', low('stain', 0xcdb98c), [S(0, 4, 'food', B(null, 'نصراللہ بکرا فروش', pale, oil), { open: 1, awning: 1 })], { deep: 7 }]]),
  ...row('Jamia Masjid Road', [-21.6, 17], [-31.6, 14.9], [
    [10.3, 3, 11, 'long cream house', f('stain', 0xc7ab7c, 'none', 0x4a5650, 0x8a7a5c, { porch: [.7, 8, 0x9c978c, 'jali'], top: 0x8b8d8e, bill: [.3, 3, 4], side: ['stain', 0x9d9a92] }), [S(0, 3.2, 'grocery', B(null, 'سرسوں آئل', '#efd21c', '#a82a20'), { open: 1, awning: 1 }), S(3.2, 6, 'phone', B(null, 'بسم اللہ موبائل شاپ', '#e6e9e4', '#2c6b4a'), { ...shut, paint: 0xb9bcbc }), S(6, 10.3, 'food', B('AL-AZIZ KRISPO', null, '#1c1a1c', '#d0324a'), { state: 'half' })],
      { deep: 9.5, boards: [B(null, 'عمیر آئل اینڈ پرفیومری', '#dfe7e0', '#2a7a50', { u: 3, v: 3.95, w: 2.4, form: 'block' })] }]]),
  ...row('Jamia Masjid Road', [-31.7, 15], [-45.1, 18.4], [
    [5.3, 2, 6.8, 'Al-Aziz Bakers', low('plaster', 0xd9d6cc, { crest: 0x77787a }), [S(0, 5.3, 'food', B('AL-AZIZ Bakers', null, '#16301f', '#ecd05c'), { ware: 'sweets' })], { deep: 7, boards: [B(null, 'العزیز بیکرز', '#1b1a1d', '#e0303f', { u: .1, v: 4.15, w: 5 })] }],
    [3.6, 1, 4.6, 'small shutter house', low('concrete', 0x8f8b84), [S(0, 3.6, 'home', null, { ...shut, paint: 0x9a9890, plain: '#8c2c3a' })], { deep: 6 }],
    [5, 1, 4.2, 'Falsa Sharbat', low('stain', 0x8d8270), [S(0, 5, 'tea', B(null, 'فالسہ شربت', '#b8201f', '#f3d63a'), { open: 1, awning: 1 })], { deep: 5.2 }]]), // then the south lane
];
// ---- Jamia Masjid Road, west of the two lanes
const JAMIA = [
  ...row('Jamia Masjid Road', [-51.5, 22.3], [-100, 36.6], [
    [7, 3, 10.8, 'Mehar Sweets', f('brick', 0xd6a896, 'square', 0x4a3f3c, 0x9c2f2a, { bays: 2, crest: 0xb5523f, flank: 1 }), [S(0, 7, 'food', B('MEHAR SWEETS', 'مہر سویٹس', '#c4162c', '#ffffff'), { bays: 2, open: 1, awning: 1 })], { deep: 8, boards: [B('MEHAR SWEETS', null, '#c4162c', '#ffffff', { side: 'left', u: .4, v: 3.7, w: 6 })] }],
    [5.2, 2, 7.4, 'dark window house', f('stain', 0x676058, 'band', 0x23262a, 0x4a4640), [S(0, 5.2, 'grocery', B(null, 'کریانہ مصالحہ جات', pale, oil), { bays: 2 })]],
    [5.6, 4, 13.4, 'grey tall house', f('panel', 0x96989b, 'band', 0x2c3034, 0x5c5f62, { rail: 0xd8d4cc, side: ['brick', 0xc9bfb2] }), [S(0, 5.6, 'cloth', B(null, 'کلاتھ ہاؤس', '#e4e6e2', '#2a4a6c'))]],
    [6.4, 3, 9.8, 'pierced wall house', f('concrete', 0x787167, 'none', 0x3a3d3e, 0x5f5a52, { jali: [.6, 5.8, 0xa9a294] }), [S(0, 6.4, 'spice', B(null, 'دھنی دواخانہ اینڈ جنرل سٹور', pale, oil), { bays: 2, sells: 'Herbal Medicine' })]],
    [9.4, 3, 11, 'Sufi Masala', f('panel', 0xacafb1, 'few', 0x4c5254, 0x85888a, { bays: 3 }), [S(0, 9.4, 'spice', B(null, 'صوفی مصالحہ جات و کریانہ', '#eceeea', '#256a4c'), { bays: 3, open: 1, sells: 'Spice Merchants' })], { boards: [B(null, 'صوفی مصالحہ جات', '#eceeea', '#256a4c', { u: 1, v: 4.1, w: 7.4 })] }],
    [5.4, 3, 10.4, 'Care 4 U Pharmacy', f('stain', 0xcdb9bc, 'few', 0x44464a, 0x9a8c8e, { bays: 1 }), [S(0, 5.4, 'health', B('Care 4 U PHARMACY', null, '#14533b', '#ffffff'))]],
    [11.7, 2, 10.4, 'old cream house', f('stain', 0xcbb083, 'arch', 0x35332f, 0x6b5c45, { bays: 5, towers: [[0, 2.8, 2.3], [9.4, 11.6, 1.7]], gallery: [3, 9.2, 0xa8926a, 0x6d5c48] }), [S(0, 6.5, 'spice', B(null, 'سوات پنسار اینڈ ڈرائی فروٹ', pale, oil), { bays: 2, ...shut, paint: 0x2f3f7a }), S(6.5, 9.6, 'food', B(null, 'سلیم مٹن اینڈ بیف شاپ', pale, oil), { open: 1, awning: 1 }), S(9.6, 11.7, 'home', null, { ...shut, plain: '#7a6a4c' })], { ground: 4.4 }]]),
  ...row('Jamia Masjid Road', [-97.5, 21.3], [-83.6, 17], [
    [7.6, 2, 7, 'Qasim Dawakhana', low('brick', 0x9c7e68), [S(0, 6.1, 'spice', B(null, 'مطب قاسم دواخانہ', '#eceeea', '#1f6a3c'), { ...shut, bays: 2, sells: 'Herbal Medicine' }), S(6.1, 7.6, 'home', null, { ...shut, paint: 0x3c342c, plain: '#d8b030' })], { boards: [B('QASIM Herbal Medicine', null, '#1a1a1a', '#e8b51c', { u: 2.4, v: 5.2, w: 2.4, form: 'block' })] }],
    [7, 3, 9.8, 'Manzoor Pansari', f('plaster', 0xdcdcd6, 'none', 0x4c5254, 0xb9bab4, { porch: [.4, 6.6, 0x4f9a52, 'bars', 2, 2], rail: 0x4f9a52 }), [S(0, 7, 'spice', B(null, 'منظور احمد پنساری', '#eceeea', '#2f7d63'), { open: 1, bays: 1, sells: 'Herbal Medicine' })], { ground: 4.2, boards: [B(null, 'منظور احمد پنساری', '#eceeea', '#2f7d63', { u: .1, v: 4.3, w: 6.8 })] }]]),
  ...row('Jamia Masjid Road', [-83.5, 17], [-70, 13.4], [
    [14, 4, 13.6, 'Kashmir Masala', f('plaster', 0xd8d2bc, 'none', 0x4a5054, 0xa9b93a, { porch: [.3, 13.7, 0x5c5a54, 'bars', 2, 3], belt: 0xa9b93a, crest: 0x9cc4a6 }), [S(0, 14, 'grocery', B(null, 'کشمیر مصالحہ جات اینڈ جنرل سٹور', pale, '#2c7a58'), { bays: 4, awning: 1, open: 1 })], { boards: [B(null, 'کشمیر مصالحہ جات اینڈ جنرل سٹور', pale, '#2c7a58', { u: 1.5, v: 4, w: 11 })] }]]),
  ...row('Jamia Masjid Road', [-70, 13.4], [-52.8, 9.6], [
    [10.3, 3, 9.4, 'Shimla Masala', f('brick', 0xa58e74, 'few', 0x3a3530, 0x6d5c4a, { bays: 3, sheets: [[.4, 9.6, 5.6, 7.9, 0xe2e4e6]] }), [S(0, 10.3, 'spice', B(null, 'شملہ مصالحہ جات اینڈ جنرل سٹور', pale, oil), { bays: 3, sells: 'Spice Merchants' })]],
    [7.3, 2, 7.8, 'Nadeem Brothers', f('brick', 0x94705a, 'hole', 0, 0x7a5c48, { bays: 2 }), [S(0, 5.2, 'grocery', B(null, 'ندیم برادرز مصالحہ جات', pale, oil), { bays: 2, open: 1, awning: 1 }), S(5.2, 7.3, 'home', null, { ...shut, paint: 0x3f7a58, plain: '#2f6ea6' })], { deep: 7 }]]), // then the north lane, then Al Karim (model)
  ...row('Jamia Masjid Road', [-36.3, -.7], [-22.3, -4.1], [
    [13.8, 3, 9.2, 'Al Shifa house', f('brick', 0x95775f, 'few', 0x2c2824, 0x54432f, { bays: 4, gallery: [.2, 11.2, 0x6a5038, 0x7d5a48] }), [S(0, 3, 'grocery', null, { open: 1, plain: '#a83a4a' }), S(3, 6.8, 'grocery', B(null, 'سرسوں اچاری آئل', '#f0e01e', '#b02a5c'), { ...shut, paint: 0x8d8a82 }), S(6.8, 10.2, 'grocery', B('JIBRAN PAN SHOP', null, '#2f5fa8', '#f4e23a'), { awning: 1 }), S(10.2, 13.8, 'health', null, { open: 1, plain: '#cfe0dc' })],
      { deep: 13, ground: 3.5, boards: [B('AL SHIFA PHARMACY', null, '#1f8a48', '#ffffff', { u: 9.4, v: 3.6, w: 4.2 })] }]]), // then Kausar Medicos (model)
];
// ---- Saidpur Road. West side from the south to the north, east side from the north to the south
const SAIDPUR = [
  ...row('Saidpur Road', [-11.4, -21.8], [-13.4, -33.3], [
    [4.6, 2, 7, 'perfume shop', f('stain', 0x77716a, 'hole', 0, 0x665f57, { bays: 1, sheets: [[.3, 4.2, 4.1, 5.4, 0x8a7a66]] }), [S(0, 4.6, 'cloth', B(null, 'عطر اینڈ آئل شاپ', '#e2e0d6', '#7a3a2c'), { open: 1, awning: 1 })]],
    [7, 1, 4, 'garland shed', low('timber', 0x5f5145, { crest: 0x7d6a5a }), [S(0, 7, 'modern', B(null, 'ہار پھول سنٹر', '#c8283c', '#f6e8d8'), { bays: 2, open: 1, awning: 1 })], { deep: 7 }]]), // then Charpai Bazaar
  ...row('Saidpur Road', [-14.3, -39.2], [-16.6, -57.6], [
    [8.4, 1, 4.6, 'old brick market front', low('brick', 0x8f7763, { crest: 0x3f7a86 }), [S(0, 4.2, 'grocery', null, { open: 1, awning: 1, plain: '#5f7a5a' }), S(4.2, 8.4, 'home', null, { ...shut, plain: '#77706a' })], { deep: 7.5 }],
    [10.2, 1, 4.9, 'open concrete frame', low('concrete', 0x9a948a), [S(0, 10.2, 'auto', null, { bays: 3, open: 1, plain: '#8d877c' })], { deep: 6.5 }]]), // then the open yard of the market
  ...row('Saidpur Road', [-28.8, -46.5], [-29.2, -81], [
    [11.5, 2, 7.4, 'market house A', f('stain', 0xa39c90, 'square', 0x4c5254, 0x857e72), null, { deep: 9 }], [11.5, 2, 7.8, 'market house B', f('stain', 0xb3ab9c, 'square', 0x4c5254, 0x8d867a), null, { deep: 9 }], [11.5, 2, 7.2, 'market house C', f('stain', 0x99938a, 'square', 0x4c5254, 0x7e786d), null, { deep: 9 }]]),
  ...row('Saidpur Road', [-17.4, -61], [-18.4, -81.5], [
    [7.2, 1, 4.2, 'kebab shop', low('stain', 0xb9b2a4), [S(0, 7.2, 'food', B(null, 'پشاوری چپل کباب', '#9cc4d8', '#a82a20'), { bays: 2, open: 1, awning: 1 })], { deep: 6 }],
    [6.4, 2, 6.6, 'fruit and milk shop', f('concrete', 0xa8a297, 'few', 0x44484a, 0x8c867b), [S(0, 6.4, 'food', B(null, 'فریش جوس ملک شیک', '#c8202c', '#f4ecd8'), { bays: 2, open: 1, sells: 'Fresh Juice Corner' })], { deep: 6 }],
    [6.8, 1, 4.4, 'dry fruit shop', low('stain', 0xaea698), [S(0, 6.8, 'grocery', B(null, 'خوش آمدید ڈرائی فروٹ', '#3a7a4c', '#f2e24a'), { bays: 2, open: 1, awning: 1 })], { deep: 6 }]]),
  // the east side, from the corner of Kartarpura Road
  ...row('Saidpur Road', [-6.2, -78.8], [-4.8, -71.6], [[7.3, 3, 11.6, 'Al Ansar Medicos', f('stain', 0xd8cc9c, 'none', 0x4a4f50, 0x9a9070, { porch: [.3, 7, 0x6c6a60, 'bars'], flank: 1 }), [S(0, 7.3, 'health', B('AL ANSAR MEDICOS', null, '#2c7a4c', '#ffffff'), { bays: 2 })], { deep: 10 }]]),
  ...row('Saidpur Road', [-4.8, -71.5], [-3.7, -63.6], [[8, 3, 11, 'Karachi Suiting', f('brick', 0x97806c, 'band', 0x8a9896, 0x6d5c4c, { belt: 0x8a7460 }), [S(0, 8, 'cloth', B('KARACHI SUITING CENTER', null, '#f0cf2a', '#b3201f'), { bays: 2, open: 1, awning: 1 })], { deep: 10 }]]),
  ...row('Saidpur Road', [-3.7, -63.5], [-3.2, -57], [[6.6, 3, 10.4, 'green cloth house', f('brick', 0x9c7e66, 'hole', 0, 0x86694f, { bays: 2, sheets: [[2.2, 6.3, 7.2, 10.2, 0x2f8a68], [.5, 3, 4.2, 7, 0xd8765a]] }), [S(0, 3.4, 'cloth', B(null, 'عوامی ٹینٹ سروس', '#2f5a94', '#f2efe6'), { ...shut, paint: 0xd6d6d2 }), S(3.4, 6.6, 'home', null, { ...shut, paint: 0x8a7a62, plain: '#77706a' })], { deep: 10 }]]),
  ...row('Saidpur Road', [-3.2, -56.9], [-3, -50.4], [[7.6, 3, 10.8, 'mint house', f('plaster', 0xa9cdbb, 'square', 0x3f4a4a, 0x7a8f86, { bays: 2, porch: [.2, 7.4, 0xe2e4de, 'bars', 2, 2], top: 0xcf8f8a }), [S(0, 3.8, 'bank', B(null, 'کیش پرائز بانڈ ڈیلر', '#2f6fb4', '#ffffff'), shut), S(3.8, 7.6, 'cloth', B(null, 'میاں جی پرفیومری', '#2a86b0', '#f4e23a'), { awning: 1 })], { deep: 3.6 }]]), // then the narrow lane
  ...row('Saidpur Road', [-3, -45.6], [-1.8, -35.3], [
    [5.1, 3, 10, 'Hussan Dried Fruit', f('brick', 0x8f8271, 'square', 0x3c4042, 0x6a5f50, { bays: 2 }), [S(0, 5.1, 'grocery', B(null, 'حسن ڈرائی فروٹ', '#e7d23a', '#a3261f'), { open: 1, awning: 1 })], { deep: 11, boards: [B(null, 'مہندی اینڈ پھول', '#efd63a', '#a3261f', { u: 2.6, v: 5, w: 2.2, form: 'block' })] }],
    [5.2, 3, 9.6, 'orange hood house', f('stain', 0x928d83, 'few', 0x33373a, 0x6d675d, { bays: 2, sheets: [[1.2, 3.4, 6.9, 7.8, 0xd8682c]] }), [S(0, 5.2, 'cloth', B(null, 'تیار شدہ کفن', '#eceae4', '#c22a20'), { open: 1, bays: 2 })], { deep: 11, boards: [B(null, 'فلورا شاپ', '#e6e8e6', '#4a7a9c', { u: .3, v: 4, w: 4.4 })] }]]),
  ...row('Saidpur Road', [-1.8, -35.2], [-.6, -30.6], [[4.8, 4, 12.6, 'tall olive house', f('plaster', 0x97995f, 'square', 0x4a5054, 0xb58a9c, { bays: 1, pier: 0xb58a9c }), [S(0, 4.8, 'cloth', B(null, 'کفن سنٹر', '#eceae4', '#c22a20'), { open: 1 })], { deep: 11 }]]),
  ...row('Saidpur Road', [-.6, -30.5], [1.1, -20.7], [
    [4.4, 2, 7.6, 'plastic flower shop', f('concrete', 0x908b82, 'band', 0x8fa3a8, 0x5c4a3c, { rail: 0x4a4844 }), [S(0, 4.4, 'modern', B(null, 'پنجاب پلاسٹک پھول سنٹر', '#e9e6e0', '#c22a2a'), { open: 1, awning: 1 })], { deep: 11 }],
    [5.6, 2, 7.2, 'Arshad Flowers', f('stain', 0x9d968a, 'square', 0x3a3f40, 0x8c3a2a, { bays: 1 }), [S(0, 5.6, 'tea', B('ARSHAD FRESH FLOWERS', 'ارشد فلاور شاپ', '#2c7a4c', '#f2e64a'), { open: 1, awning: 1, bays: 2 })], { deep: 11 }]]), // then Rahat Pharmacy (model)
];
// ---- Kohati Bazaar. North side after the Haq Bahoo row, south side from the east to the square
const KOHATI = [
  ...row('Kohati Bazaar', [38.1, -14.5], [72.2, -18], [
    [4.1, 2, 7.4, 'small white house', f('plaster', 0xdedbd2, 'square', 0x3c4a40, 0xb9b6ac, { bays: 1, sheets: [[.1, 3.9, 3.7, 5, 0xa09789]] }), [S(0, 4.1, 'grocery', null, { open: 1, awning: 1, plain: '#8f887c' })], { deep: 8, ground: 3.5 }],
    [2.9, 2, 7.2, 'black door house', f('plaster', 0xe0ded6, 'none', 0x2a2c30, 0x2f2f33, { porch: [.1, 2.8, 0x2a2a2c, 'bars'] }), [S(0, 2.9, 'home', null, { ...shut, paint: 0x3a3532, plain: '#e0ded6' })], { deep: 8 }],
    [3.7, 3, 10.2, 'Tanveer Paint', f('stain', 0xb9b2a4, 'few', 0x2f2f30, 0x8d867a, { bays: 1, sheets: [[.1, 3.6, 7.3, 9.6, 0x5f3a32]] }), [S(0, 3.7, 'home', B(null, 'تنویر پینٹ اینڈ ہارڈویئر', '#4a4f50', '#d9d9d2'), { ...shut, bays: 2, paint: 0x8a7a60 })], { deep: 9, boards: [B('Tanveer Paint & Hardware Store', null, '#d3e2bd', '#3c5a3a', { u: .1, v: 4.1, w: 3.4 })] }],
    [11.3, 2, 8.2, 'Meezan Bank', f('panel', 0xb6b1a6, 'band', 0xa6cec8, 0xd9d9d0, { bays: 3, rail: 0xe2e2de }), [S(0, 11.3, 'bank', B('Meezan Bank', 'میزان بینک', '#3b2261', '#ffffff'), { bays: 3 })], { deep: 9, things: [{ t: 'pole', u: 4.3, d: 2.1, steel: 1, dark: 1 }] /* a steel mast with a small transformer before the bank */ }],
    [3.6, 2, 7.8, 'Fayaz Hardware', f('stain', 0xbab3a5, 'few', 0x44484a, 0x8d867a, { bays: 1 }), [S(0, 3.6, 'home', B(null, 'فیاض ہارڈویئر', '#e6e6e0', '#b0242c'), { open: 1 })], { deep: 9, boards: [B('MOBI PAINTS', null, '#e8862a', '#fbf0a0', { u: .2, v: 4.3, w: 3.1, form: 'block' })] }],
    [3.5, 2, 8, 'Zahid Gul', f('stain', 0xc6bfb0, 'few', 0x44484a, 0x8d867a, { bays: 1 }), [S(0, 3.5, 'home', B(null, 'زاہد گل پینٹ', '#eceeea', '#2a5a8c'), { ...shut, paint: 0xb0282c })], { deep: 9, boards: [B('SPARCO PAINTS', null, '#dfe4e0', '#2a4a7c', { u: .1, v: 6, w: 3.3 })] }],
    [5.2, 3, 10.6, 'white rail corner', f('stain', 0xcbbfa8, 'none', 0x4c5254, 0x8a7f6c, { porch: [.2, 5, 0xe2e2de, 'bars'], belt: 0x5c4050, flank: 1 }), [S(0, 5.2, 'home', B(null, 'موبی پینٹس', '#d8d5ca', '#6a4a2c'), { ...shut, bays: 2, paint: 0xcfcabb })], { deep: 10 }]]), // then the lane
  ...row('Kohati Bazaar', [76.5, -18.5], [102.9, -22.25], [
    [7.7, 3, 11, 'Dua Interior', f('brick', 0xbd9080, 'square', 0x4a5054, 0xe4e2dc, { bays: 3, porch: [.1, 7.6, 0xe8e6e0, 'ledge', 1, 1], flank: 1 }), [S(0, 3.9, 'home', B('ARHAM INTERIOR', null, '#e6c832', '#b0242c'), { ...shut, paint: 0x2f57a4, awning: 1 }), S(3.9, 7.7, 'home', B(null, 'ارسلان پینٹ', '#d9d4c6', '#b0342c'), { ...shut, bays: 2, paint: 0xcac4b4 })],
      { deep: 10, boards: [B('Arham Interior', null, '#5c5b58', '#e4e2dc', { u: .3, v: 3.95, w: 3.3 }), B('DUA INTERIOR & WOOD WORK', null, '#3a3b3e', '#eae7dd', { u: 4.1, v: 3.95, w: 3.4 })] }],
    [4.3, 1, 4.4, 'low brick shop', low('brick', 0xa3644f), [S(0, 4.3, 'home', null, { ...shut, bays: 2, paint: 0xb9ae98, plain: '#2f5a94' })], { deep: 8 }],
    [5.3, 2, 8.4, 'Azan Milk Shop', f('stone', 0xb9b4a8, 'square', 0x3f5a54, 0x6d8f86, { bays: 1, rail: 0xd9dbd8 }), [S(0, 5.3, 'tea', B(null, 'آزان ملک شاپ', '#e9ece6', '#2a7a48'), { open: 1, sells: 'Milk & Dahi Shop' })], { deep: 9 }],
    [5.4, 2, 8, 'iron grille house', f('stain', 0xb0a892, 'none', 0x3c4042, 0x5c564a, { porch: [.2, 5.2, 0x5f4c40, 'bars'] }), [S(0, 5.4, 'home', null, { ...shut, bays: 2, paint: 0x8d8a82, plain: '#8a8476' })], { deep: 9 }],
    [4.6, 2, 9, 'white tile house', f('stone', 0xdedcd5, 'few', 0x44566a, 0x4a5a6c, { bays: 2 }), [S(0, 4.6, 'tea', null, { bays: 2, plain: '#b9b2a4', awning: 1 })], { deep: 9 }]]),
  ...row('Kohati Bazaar', [104, -10.3], [90.1, -8.3], [
    [7, 3, 10.6, 'est A', f('stain', 0xbfb7a6, 'square', 0x4c5254, 0x8d867a), [S(0, 7, 'cloth', null, { bays: 2, plain: '#8f887c' })], { deep: 6 }], [7, 4, 12.8, 'green house B', f('plaster', 0xbcc9a4, 'none', 0x4c5254, 0x7e8a5c, { porch: [.2, 6.8, 0x3c3a38, 'bars'] }), [S(0, 7, 'phone', B(null, 'موبائل سنٹر', '#dfe6e2', '#2a7a6c'), { bays: 2 })], { deep: 6 }]]),
  ...row('Kohati Bazaar', [90, -8.3], [73.8, -5.9], [
    [16.4, 5, 15.8, 'green house', f('plaster', 0x9cb565, 'none', 0x4c5254, 0x7e8a5c, { porch: [.3, 16.1, 0x34322f, 'bars'], pier: 0xdabcc4, bays: 5, side: ['plaster', 0x8aa552] }), [S(0, 3.9, 'shoes', B(null, 'پنڈی عوامی چپل', '#e8c81e', '#9c1f1f'), { ...shut, paint: 0xa9a69c }), S(3.9, 7.5, 'phone', B(null, 'عدیل ریحان موبائل', '#c9a9a0', '#8c1f24'), { ...shut, paint: 0xc4c2be }), S(7.5, 11.2, 'shoes', B(null, 'نیو بھٹی فٹ ویئر', '#27406e', '#e2a63a'), { ...shut, paint: 0xc9b48a }), S(11.2, 14, 'shoes', B(null, 'چارسدہ چپل سٹور', '#8a5a56', '#e6e0d2'), { ...shut, paint: 0xc99a6a }), S(14, 16.4, 'phone', B('786 Mobile', null, '#f08a24', '#1c2233'), { open: 1 })],
      { deep: 5.6, boards: [B(null, 'عدیل ریحان موبائل', '#dfe8ea', '#2a7f8c', { u: 3.6, v: 3.9, w: 4 })] }]]),
  ...row('Kohati Bazaar', [73.6, -5.5], [57, -2.3], [
    [7, 1, 4.3, 'low shutters', low('concrete', 0x8c877d), [S(0, 3.5, 'home', null, { ...shut, paint: 0x9a968c, awning: 1, plain: '#c9c23a' }), S(3.5, 7, 'home', null, { ...shut, paint: 0xa8a49a, plain: '#7a746a' })], { deep: 3.2 }],
    [9.9, 1, 4.3, 'hardware row', low('stain', 0xa39c8f), [S(0, 3.3, 'home', null, { ...shut, paint: 0xb0aca2, plain: '#8d867a' }), S(3.3, 9.9, 'home', B(null, 'سینیٹری اینڈ ہارڈویئر', '#ded9d2', '#a83a5a'), { ...shut, bays: 2, paint: 0xb4b2ac })], { deep: 6 }]]),
  ...row('Kohati Bazaar', [73.4, -2], [67, -.9], [[6.5, 4, 13, 'bare concrete house', f('concrete', 0xa39f96, 'few', 0x44484a, 0x827d73, { bays: 2 }), null, { deep: 7 }]]),
  ...row('Kohati Bazaar', [57, -2.3], [34.8, 1.5], [
    [5, 1, 4.4, 'Juice Center', low('concrete', 0x8c877d), [S(0, 5, 'food', B(null, 'ابراہیم جوس', '#8c1c22', '#e8c23a'), { open: 1, sells: 'Fresh Juice Corner', awning: 1 })], { deep: 7, boards: [B(null, 'جوس سنٹر', '#c81e28', '#f6e23a', { u: .1, v: 4.5, w: 4.7, form: 'block' })] }],
    [4.6, 1, 4.4, 'Sheikh Medical Store', low('concrete', 0xb0aca2), [S(0, 4.6, 'health', null, { ...shut, paint: 0xb9b9b4, plain: '#a39f96' })], { deep: 7, boards: [B(null, 'شیخ میڈیکل سٹور', '#eceeec', '#2a4a42', { u: .1, v: 4.4, w: 4.3 })] }],
    [3.1, 1, 4.3, 'Umar Sanitary', low('stain', 0x9d968a), [S(0, 3.1, 'home', null, { open: 1, awning: 1, sells: 'Sanitary Store', plain: '#8f8a80' })], { deep: 7, boards: [B(null, 'عمر سینیٹری سٹور', '#2a2f66', '#e2485a', { u: .1, v: 4.4, w: 2.9, form: 'block' })] }],
    [5.1, 1, 4.4, 'Maryam Nawaz Clinic', low('plaster', 0xd9d6cc, { crest: 0xb8506a }), [S(0, 3.3, 'health', null, { open: 1, plain: '#d2b03a' }), S(3.3, 5.1, 'home', null, { ...shut, paint: 0xcfc089, plain: '#d9d6cc' })], { deep: 7, boards: [B(null, 'مریم نواز ہیلتھ کلینک', '#f0eeea', '#c4202c', { u: .2, v: 4.5, w: 4, form: 'block' })] }],
    [4.8, 1, 4.4, 'Shahid Hardware', low('stain', 0xa39c8f), [S(0, 4.8, 'home', null, { open: 1, awning: 1, sells: 'Paint House', plain: '#77726a' })], { deep: 7, boards: [B(null, 'شاہد ہارڈویئر پینٹ سٹور', '#5a9cc0', '#ffffff', { u: .2, v: 4.4, w: 4.2, form: 'block' })] }]]),
  ...row('Kohati Bazaar', [34.8, 1.5], [28.2, 2.9], [
    [4, 1, 4.3, 'Bila Anda Tikki', low('stain', 0x9a9388), [S(0, 4, 'food', null, { open: 1, awning: 1, plain: '#8f3a30' })], { deep: 5, boards: [B(null, 'بلا انڈا ٹکی', '#b8241f', '#f6e23a', { u: .1, v: 4.4, w: 3.8 })] }],
    [2.8, 1, 4.2, 'nan shop', low('concrete', 0x8c877d), [S(0, 2.8, 'food', null, { open: 1, plain: '#a82a24' })], { deep: 4.5, things: [{ t: 'pole', u: 3.9, d: 1.7, steel: 1, beside: 1 }] /* the steel mast at the open corner */, boards: [B(null, 'ماشاءاللہ نان شاپ', '#a3201f', '#f3d63a', { u: .05, v: 4.3, w: 2.65, form: 'block' })] }]]), // then the open corner with the parked vans and the old post office (model)
];
// ---- Circular Road, the north-east side
const CIRCULAR = [
  ...row('Circular Road', [28.3, 13.5], [33, 15.9], [[5.3, 1, 4.1, 'Corner Hotel', low('stain', 0x8f8778), [S(0, 5.3, 'tea', B('Corner Hotel', 'کارنر ہوٹل', '#858b93', '#f4f4f0'), { open: 1, awning: 1 })], { deep: 3.6 }]]), // then Kababish (landmark)
  ...row('Circular Road', [45.3, 22.6], [60.8, 31.2], [
    [5.9, 3, 10.2, 'Janjua Printers', f('stain', 0xcfc6b0, 'square', 0x4c5254, 0x9a917c, { bays: 2 }), [S(0, 5.9, 'print', B('JANJUA PRINTERS', 'جنجوعہ پرنٹرز', '#e6d23a', '#7a2a20'), { bays: 2 })], { deep: 9 }],
    [5.9, 3, 10.6, 'est cream house', f('stain', 0xc2b9a6, 'few', 0x44484a, 0x8d867a, { bays: 2, porch: [.3, 5.6, 0x55504a, 'bars', 1, 1] }), [S(0, 5.9, 'print', null, { bays: 2, plain: '#6f7f4c' })], { deep: 9 }],
    [5.9, 2, 7.8, 'AI Institute', f('concrete', 0xaaa59b, 'square', 0x4c5254, 0x8a857b, { bays: 2 }), [S(0, 5.9, 'office', B('AI INSTITUTE', null, '#25406e', '#f2f2ee'))], { deep: 9 }]]), // then a very narrow gap
  ...row('Circular Road', [62, 32], [71.3, 40.8], [
    [7.3, 2, 8, 'Alif Printers', f('stain', 0xbdb6a6, 'few', 0x44484a, 0x8d867a, { bays: 2 }), [S(0, 4, 'print', B('ALIF PRINTERS & SHADI CARD', null, '#2b3f7c', '#ffffff')), S(4, 7.3, 'print', null, { open: 1, plain: '#c9b98c' })], { deep: 10 }],
    [7.3, 2, 8.6, 'Al Jannat Printers', f('stain', 0xc9c1af, 'square', 0x4c5254, 0x9a917c, { bays: 2 }), [S(0, 7.3, 'print', B('AL JANNAT PRINTERS', 'الجنت پرنٹرز', '#e4e6e0', '#2a6a44'), { bays: 2, awning: 1 })], { deep: 10 }]]), // then the lane
  ...row('Circular Road', [77.2, 45.8], [82.9, 50.4], [
    [7.4, 2, 8.2, 'Stylish Wedding Cards', f('stain', 0xc4bcaa, 'square', 0x4c5254, 0x8d867a, { bays: 2 }), [S(0, 7.4, 'print', B('STYLISH WEDDING CARDS', null, '#7a2438', '#f0d8a0'), { bays: 2 })], { deep: 9 }]]),
];
// ---- the first metres of the lanes, so that no lane ends in open land. Only the south lane is seen (from its mouth)
const est = (w, levels, h, name, wall, shops, o) => [w, levels, h, 'est ' + name, f('stain', wall, 'few', 0x44484a, 0x857e72, o), shops ?? [S(0, w, 'home', null, { ...shut, bays: Math.max(1, Math.round(w / 3.4)), plain: '#857e72' })], { deep: 7 }];
const LANES = [
  ...row('lane', [-44.8, 23.8], [-43.6, 50], [ // the south lane, east side: the green-grey house with sheet balconies
    [4, 2, 7, 'Shafiq Medicos', f('stain', 0xb3ada0, 'few', 0x44484a, 0x857e72, { bays: 1 }), [S(0, 4, 'health', B('SHAFIQ MEDICOS', null, '#2f7a5c', '#f2f2ee'))], { deep: 7 }],
    [9.5, 3, 10.6, 'sheet balcony house', f('stain', 0x99a07c, 'none', 0x44484a, 0x7a7f62, { porch: [.2, 9.3, 0x8d8f7c, 'bars'] }), [S(0, 5, 'food', B(null, 'فروزن فوڈز', '#ded6c4', '#8c2a20'), { open: 1 }), S(5, 9.5, 'grocery', null, { open: 1, plain: '#6d685c' })], { deep: 8 }],
    est(6.4, 3, 10, 'lane A', 0xc4a49c), est(6.3, 2, 7.6, 'lane B', 0xb9b2a4)]),
  ...row('lane', [-51.2, 50], [-52.3, 31], [est(6, 3, 10.4, 'lane C', 0xb0aa9c), [6.5, 4, 13.2, 'tall plain house', f('stain', 0xbdb8aa, 'few', 0x44484a, 0x857e72, { bays: 2 }), [S(0, 6.5, 'home', null, { ...shut, bays: 2, plain: '#857e72' })], { deep: 8 }], [6.5, 2, 6.4, 'orange brick house', f('brick', 0xb8795a, 'hole', 0, 0x9c644a, { bays: 2, crest: 0x7d5a48 }), [S(0, 6.5, 'grocery', null, { open: 1, bays: 2, awning: 1, plain: '#8a7a66' })], { deep: 8 }]]),
  ...row('lane', [-54.4, 2.2], [-59, -26], [ // the north lane, west side: the long cream market house
    [7, 2, 7.6, 'Haji Masala Store', f('stain', 0xd6ceb8, 'square', 0x4c5254, 0x9a917c, { bays: 2 }), [S(0, 7, 'spice', B('HAJI MASALA STORE', 'حاجی مصالحہ سٹور', '#e6e4d8', '#7a3a20'), { bays: 2, open: 1 })], { deep: 9 }],
    [7, 2, 7.6, 'est cream market', f('stain', 0xd6ceb8, 'square', 0x4c5254, 0x9a917c, { bays: 2 }), [S(0, 7, 'grocery', null, { ...shut, bays: 2, plain: '#a39a84' })], { deep: 9 }], est(7.2, 2, 7.2, 'lane D', 0xb9b2a4), est(7.3, 3, 10, 'lane E', 0xc2b9a6)]),
  ...row('lane', [-52, -26.6], [-48.4, -5.2], [ // its east side: low sheds with flower and spice shops
    [7, 1, 4, 'Chaudhary Flowers', low('stain', 0xa39c8f, { crest: 0xd87a72 }), [S(0, 7, 'modern', B('CHAUDHARY FLOWERS', 'چوہدری فلاورز', '#c8405c', '#f8f0e4'), { bays: 2, open: 1 })], { deep: 6 }],
    [7, 1, 4.2, 'Shah Gee Masala', low('stain', 0xb0a999), [S(0, 7, 'spice', B(null, 'شاہ جی مصالحہ جات', '#e6e4d8', '#2a6a44'), { bays: 2, open: 1 })], { deep: 6 }], est(7.7, 2, 6.8, 'lane F', 0xa8a195)]),
  ...row('Charpai Bazaar', [-21.9, -31.5], [-46.1, -27.7], [ // Charpai Bazaar, only its mouth is seen
    [6.8, 1, 4.2, 'King Flowers', low('stain', 0xa39c8f), [S(0, 6.8, 'modern', B('KING FLOWERS', 'کنگ فلاورز', '#2f7a4c', '#f6e8d8'), { bays: 2, open: 1 })], { deep: 5 }], est(6.8, 2, 7, 'lane G', 0xb3ab9c), est(6.8, 2, 7.4, 'lane H', 0xc4bcaa), est(3.8, 1, 4.4, 'lane I', 0xa8a195)].map(q => [...q.slice(0, 6), { deep: 5 }])),
  ...row('Charpai Bazaar', [-50, -33.8], [-24, -38.1], [est(6.6, 2, 7.2, 'lane J', 0xb9b2a4), est(6.6, 3, 10, 'lane K', 0xc6bfb0), est(6.6, 2, 7.6, 'lane L', 0xa8a195), est(6.6, 1, 4.2, 'lane M', 0xb0a999)]),
  // the narrow lane between the white rail corner and Dua Interior: no picture looks into it, so its houses are estimated
  ...row('lane', [71.7, -28.5], [71.8, -35.4], [est(6.9, 2, 7.6, 'lane P', 0xbdb4a2)]), ...row('lane', [60.6, -52], [75.8, -38], [est(6.6, 2, 7.4, 'lane Q', 0xb3aa9a), est(7, 3, 10.4, 'lane R', 0xc3b99f), est(7, 3, 10.8, 'lane S', 0xb0a999)]), ...row('lane', [76.1, -37], [76.2, -30], [est(7, 3, 10.2, 'lane T', 0xc0b49c)]),
];
export const BANNI = [...SOUTH, ...JAMIA, ...SAIDPUR, ...KOHATI, ...CIRCULAR, ...LANES];
