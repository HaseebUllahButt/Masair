// Asghar Mall Road, part 5: from the side road at 1,383 m to the crossing with Bagh Sardaran Road, both sides.
// SEEN: 73 photos of 30 June and 19 July 2024 (KartaView 9103993 and 9179753, both to the west). The metres are good to about 4 m.
// The red brick buildings behind the north wall are the Mother and Child Hospital, a model of its own (LANDMARKS). Here stand only its road wall, gates and boards.
// ESTIMATED: the depth of all houses and grounds, second rows, what cars and the rider hide. The opening at 1,608 m (south) is not on the map and no photo looks into it: a plain wall closes it.
// The fruit carts and cloth roofs on the north side are not built. Phone numbers, names of people and brand marks stay off the boards.
import { B, S, f, shut } from './real-banni.js';
// The middle of the road, every 6 m as [metre, x, z]: taken from the line of the street with the map way 23013759, its metre is 1752 - m
const MID = [[1368,-898.43,-2902.04],[1374,-903.01,-2898.17],[1380,-907.6,-2894.3],[1386,-912.31,-2890.59],[1392,-917.13,-2887.01],[1398,-921.95,-2883.45],[1404,-926.77,-2879.87],[1410,-931.59,-2876.3],[1416,-936.42,-2872.73],[1422,-941.24,-2869.16],[1428,-946.06,-2865.59],[1434,-950.88,-2862.02],[1440,-955.71,-2858.46],[1446,-960.53,-2854.89],[1452,-965.35,-2851.31],[1458,-970.18,-2847.75],[1464,-975,-2844.17],[1470,-979.82,-2840.61],[1476,-984.64,-2837.04],[1482,-989.46,-2833.47],[1488,-994.29,-2829.9],[1494,-999.11,-2826.33],[1500,-1003.93,-2822.76],[1506,-1008.75,-2819.19],[1512,-1013.58,-2815.62],[1518,-1018.4,-2812.05],[1524,-1023.22,-2808.48],[1530,-1028.05,-2804.91],[1536,-1032.87,-2801.34],[1542,-1037.69,-2797.77],[1548,-1042.51,-2794.2],[1554,-1047.33,-2790.63],[1560,-1052.16,-2787.06],[1566,-1056.98,-2783.49],[1572,-1061.8,-2779.92],[1578,-1066.62,-2776.35],[1584,-1071.45,-2772.78],[1590,-1076.27,-2769.21],[1596,-1081.09,-2765.64],[1602,-1085.92,-2762.07],[1608,-1090.74,-2758.5],[1614,-1095.48,-2754.84],[1620,-1099.58,-2750.5],[1626,-1103.49,-2745.94],[1632,-1107.39,-2741.39],[1638,-1111.23,-2736.8],[1644,-1113.81,-2731.5],[1650,-1115.67,-2725.8],[1656,-1117.52,-2720.09],[1662,-1119.37,-2714.38],[1668,-1121.22,-2708.67],[1674,-1123.06,-2702.96],[1680,-1124.91,-2697.26],[1686,-1126.76,-2691.55],[1692,-1128.61,-2685.84],[1698,-1130.46,-2680.13],[1704,-1132.31,-2674.42],[1710,-1134.15,-2668.72],[1716,-1136,-2663.01],[1722,-1137.85,-2657.3],[1728,-1139.7,-2651.59],[1734,-1141.55,-2645.88],[1740,-1143.4,-2640.18],[1746,-1145.25,-2634.47],[1752,-1146.84,-2629.57]];
const spot = m => { const i = Math.max(1, MID.findIndex(q => q[0] >= m)), [a, x0, z0] = MID[i - 1], [b, x1, z1] = MID[i], t = (m - a) / (b - a); return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; };
/** the place on the map at m metres from Murree Road (1,373 to 1,747) and l metres beside the middle, north is plus. The asphalt ends at 6.5 m on both sides from about 1,400 m on */
export const at5 = (m, l) => { const [x, z] = spot(m), [x0, z0] = spot(m - 5), [x1, z1] = spot(m + 5), d = Math.hypot(x1 - x0, z1 - z0); return [x - (z1 - z0) / d * l, z + (x1 - x0) / d * l]; };
const open = { open: 1 }, awn = { awning: 1 }, W5 = 8.7; // from the middle to the walls
const yard = (w, h, name, face, more = {}) => [w, 0, h, name, face, [], { open: false, deep: Math.max(2, 12.6 / w), ...more }]; // a wall needs 12 square metres of ground
const RED = 0xcdbaad, TREES = [[2.6, 2, 3.6, 5.2, 2], [6.2, 2.5, 4.4, 7]], BUSHES = [[2.2, 2.1, 2.8, 4.9, 1.9], [5.4, 2.4, 4.2, 6.4]]; // the green rows behind the wall of the hospital
const grille = { high: 2.1, spikes: 0x74382f, piers: [2.75, 3.25], rows: TREES }; // brick to 2.1 m, red iron between the piers above it
export const part5 = ({ front }) => {
  const south = (m0, m1, l, list) => front(at5(m0, -l), at5(m1, -l), list), north = (m1, m0, l, list) => front(at5(m1, l), at5(m0, l), list);
  const SOUTH = [
    ...south(1388.2, 1394.8, W5, [[6.6, 0, 2.4, 'cream wall at the side road', { skin: 'stain', wall: 0x9b978c, high: 1.9, spikes: 0x4a4844, rows: [[2.4, 2.2, 3, 6, 1.4], [6.6, 2.6, 4, 8]] }, [], { open: false, deep: 2, trees: [[2.4, -9, 0]] }]]), // the asphalt of the side road ends at 1,386 m
    ...south(1395, 1411.2, 13, [[16.2, 0, 2.1, 'white wall behind the hedge', { skin: 'plaster', wall: 0xc9c6ba, hedge: 1, wood: 4 }, [], { open: false, deep: 5.4, far: 32 }]]),
    ...south(1392, 1412, 22, [[20, 3, 10.4, 'large grey-beige house with long balconies', f('stain', 0xa8a294, 'few', 0x3b3d3d, 0x8d8778, { bays: 5, flank: 1, porch: [.4, 19.4, 0xb0aa9c, 'bars', 1, 2] }), [], { open: false, deep: 10, far: 46 }]]),
    ...south(1411.6, 1427, W5, [
      [3.4, 1, 2.9, 'small blue shed at the gate', f('sheet', 0x5f86a4, 'none', 0x2c2d2f, 0x4a6a84), [], { open: false, deep: 4 }],
      yard(6.6, 2.4, 'gate beside the blue shed', { skin: 'plaster', wall: 0xc9c6ba, high: 2.2, gate: [1.6, 3.4, 0xb9bab4] }),
      yard(5.4, 1.6, 'low wall with plants', { skin: 'plaster', wall: 0xb7b0a0, high: 1.2, hedge: 1 })]),
    ...south(1427.2, 1449.2, W5, [[11, 0, 2.6, 'cream wall with small arches, east', { skin: 'plaster', wall: 0xc4b89c, high: 1.5, spikes: 0x3a3836 }, [], { open: false, deep: 2 }], [11, 0, 2.6, 'cream wall with small arches, west', { skin: 'plaster', wall: 0xc4b89c, high: 1.5, spikes: 0x3a3836 }, [], { open: false, deep: 2, trees: [[7, -6.4, 7]] }]]),
    ...south(1424, 1436, 15, [[12, 2, 7.6, 'white checked house', f('plaster', 0xc6c6c0, 'few', 0x3b3d3d, 0x9a9a94, { bays: 3, flank: 1, crest: 0xb7b7b0 }), [], { open: false, deep: 9, far: 40 }]]),
    ...south(1437.4, 1448, 17, [[10.6, 2, 7.8, 'grey-green villa', f('stain', 0x9a9f92, 'band', 0x3a4548, 0x7f8478, { bays: 3, flank: 1 }), [], { open: false, deep: 9, far: 42 }]]),
    ...south(1449.4, 1459, W5, [yard(4.2, 2.5, 'white pillars with a dark gate', { skin: 'stone', wall: 0xc6c4bc, high: 2.4, gate: [.7, 2.8, 0x4f3a30] }), yard(5.4, 2.6, 'white steel gate of the grey villa', { skin: 'plaster', wall: 0xa5a6a4, high: 2.5, gate: [.8, 3.8, 0xc9cac6] })]),
    ...south(1450, 1462, 14, [[12, 2, 8, 'grey villa with pillars', f('plaster', 0xa3a5a3, 'few', 0x3b4346, 0xb9bab6, { bays: 3, flank: 1, porch: [.4, 11.6, 0xb3b5b2, 'bars', 1, 1] }), [], { open: false, deep: 10, far: 40 }]]),
    ...south(1459.2, 1470, W5, [[10.8, 0, 2.7, 'white wall with painted arches', { skin: 'plaster', wall: 0xd3d3ce, high: 2.6 }, [], { open: false, deep: 2 }]]),
    ...south(1464.4, 1489.6, 14.6, [[13, 3, 11.6, 'beige block with green glass, east', f('plaster', 0xa8997f, 'full', 0x3f7a66, 0x6b5a48, { bays: 3, flank: 1, pier: 0x8a7862 }), [], { open: false, deep: 11, far: 40 }], [12.2, 3, 11, 'beige block with green glass, west', f('plaster', 0xb0a288, 'few', 0x3f6a5c, 0x6b5a48, { bays: 3, flank: 1 }), [], { open: false, deep: 11, far: 40 }]]),
    ...south(1470.4, 1489.8, W5, [
      [7.4, 1, 3.4, 'low sheds with a dark lattice', f('stain', 0x6f665c, 'none', 0x2c2d2f, 0x4a4640, { gate: [1.2, 3, 0x4f4a44, 2.4] }), [], { open: false, deep: 4 }],
      [12, 0, 2.6, 'brown stone front', { skin: 'stone', wall: 0x7f5f50, high: 2.4, gate: [4, 3.4, 0x5a4a40] }, [], { open: false, deep: 2 }]]),
    ...south(1490.2, 1510, 15.2, [
      [5.8, 0, 2.8, 'steel gate with the welcome board', { skin: 'plaster', wall: 0xb9b5a8, high: 2.6, gate: [1, 3.6, 0x8d9094] }, [], { open: false, deep: 2.2, far: 34, boards: [B('WELCOME', null, '#e3e0d8', '#8a3a3a', { u: .6, v: 3, w: 3.4 })] }],
      [14, 2, 7.4, 'marriage hall', f('stain', 0xa8a08a, 'full', 0x3f6a5c, 0x4a4038, { bays: 4, flank: 1, eave: 0x3a3430 }), [], { open: false, deep: 11, far: 36, boards: [B('CITY MARRIAGE HALL', null, '#2b2628', '#d8b75a', { u: 2.6, v: 3.6, w: 6 })] }]]),
    ...south(1510.4, 1519.8, W5, [[9.4, 0, 2.2, 'dark railing wall with plants', { skin: 'stone', wall: 0x5a4a44, fence: 0x2f2c2c, hedge: 1 }, [], { open: false, deep: 2 }]]),
    ...south(1520, 1531.8, W5, [
      [7.8, 1, 3.8, 'beige shed of the marriage hall', f('stain', 0xa89c80, 'none', 0x2c2d2f, 0x7a6e58, { gate: [1.4, 4.4, 0x5f4f44, 2.8] }), [], { open: false, deep: 6 }],
      yard(4, 2.4, 'grey wall behind the masts', { skin: 'stain', wall: 0xa09c92, high: 2.2 })]),
    ...south(1532, 1569.8, W5, [
      [13.8, 0, 2.7, 'cream wall with brown panels, east', { skin: 'plaster', wall: 0xc9bd9e, high: 2.3, panels: 0x7f6d62, panel: [2.4, 3.4, .35], net: 0x4f9a98 }, [], { open: false, deep: 2 }],
      yard(2.4, 3.2, 'white gate pillar with brown stripes', { skin: 'plaster', wall: 0xcfccc2, high: 2.8, panels: 0x8a5a44, panel: [1.6, 2.4, 1.2] }),
      [11, 0, 2.7, 'cream wall with brown panels, middle', { skin: 'plaster', wall: 0xc9bd9e, high: 2.3, panels: 0x7f6d62, panel: [2.4, 3.4, .35], net: 0x4f9a98 }, [], { open: false, deep: 2 }],
      [10.6, 0, 2.7, 'cream wall with brown panels, west', { skin: 'plaster', wall: 0xc9bd9e, high: 2.3, panels: 0x7f6d62, panel: [2.4, 3.4, .35] }, [], { open: false, deep: 2, trees: [[5, -4.6, 5]] }]]),
    ...south(1536, 1566, 14.5, [[15, 1, 4.6, 'long low house behind the cream wall, east', f('stain', 0xa39a86, 'none', 0x3b3d3d, 0x8a6a5c, { crest: 0x8a5a4c }), [], { open: false, deep: 9, far: 38 }], [15, 1, 4.6, 'long low house behind the cream wall, west', f('stain', 0xa39a86, 'none', 0x3b3d3d, 0x8a6a5c, { crest: 0x8a5a4c }), [], { open: false, deep: 9, far: 38 }]]),
    ...south(1570, 1602.8, W5, [
      yard(8, 2.8, 'grey stained wall', { skin: 'stain', wall: 0x9a958a, high: 2.6 }),
      yard(6.2, 2.8, 'gate of striped sheets', { skin: 'stain', wall: 0xa39e92, high: 2.6, gate: [.6, 4.6, 0x5f7f86] }),
      yard(6.6, 2.6, 'green sheet and cage gate', { skin: 'plaster', wall: 0xb3aea0, high: 2.4, gate: [.6, 4.8, 0x4a7f66] }),
      [12, 1, 3.4, 'low white shed', f('stain', 0xa8a498, 'none', 0x3b3d3d, 0x8a867a, { eave: 0x8d8a82 }), [], { open: false, deep: 5, things: [{ t: 'ucbin', u: 16.4, d: 1.2, beside: true }] }]]),
    ...south(1603.2, 1610.8, 14.4, [[7.4, 0, 2.6, 'plain wall in the opening', { skin: 'stain', wall: 0x8f8b82, high: 2.6 }, [], { open: false, deep: 2, far: 32 }]]),
    ...south(1612.8, 1627, W5, [
      [15.6, 1, 5.6, 'corner house of the Inam Sons Pharmacy', f('concrete', 0x77757a, 'none', 0x2c2d2f, 0x5a585c, { flank: 1, corner: [0x2a6a4e, 0xa5a6a8, [.25, 4.35, 5.5, 9.5, 0x2f7a5c]] }), [S(0, 5.2, 'health', null, { ...open, bays: 1, plain: '#2a6a4e' }), S(5.2, 10.4, 'health', null, { ...open, ...awn, bays: 1, plain: '#2a6a4e' }), S(10.4, 15.6, 'home', null, { ...shut, bays: 1, paint: 0xa5a6a8, plain: '#2a6a4e' })], { deep: 7, boards: [B(null, 'انعام سنز فارمیسی', '#2a6a4e', '#e8ece4', { side: 'left', u: .5, v: 3.25, w: 5.8 }), B('INAM SONS PHARMACY', null, '#2a6a4e', '#e8ece4', { u: .7, v: 3.3, w: 5.7 }), B('JAMIL FABRICS', 'جمیل', '#2f7a5c', '#e3cf6a', { side: 'left', u: .45, v: 7.3, w: 3.7, form: 'block' })] }]]),
    ...south(1613.4, 1622.4, 16.2, [[9, 3, 11.4, 'grey house behind the pharmacy', f('stain', 0x9a968c, 'few', 0x33353a, 0x77736a, { bays: 3 }), [], { open: false, deep: 8, far: 44 }]]),
    ...south(1631.4, 1665.4, W5, [
      [14, 2, 7.4, 'Jamil Fabrics', f('plaster', 0xb9b7b0, 'none', 0x2c2d2f, 0xc9c8c2, { bays: 4 }), [S(0, 4.6, 'cloth', null, { ...shut, bays: 1, paint: 0x4a6a94, plain: '#2f7a5c' }), S(4.6, 9.4, 'cloth', B('JAMIL FABRICS', 'جمیل', '#2f7a5c', '#e3cf6a'), { bays: 1 }), S(9.4, 14, 'cloth', null, { ...shut, bays: 1, paint: 0x4a6a94, plain: '#2f7a5c' })], { deep: 7 }],
      [13, 2, 7.8, 'grey house of the colours shop', f('stain', 0x8f8b82, 'none', 0x2c2d2f, 0x9a968a, { bays: 3 }), [S(0, 8.6, 'cloth', B('colours', null, '#e6e0cc', '#c0504a'), { bays: 2 }), S(8.6, 13, 'home', null, { ...shut, bays: 1, paint: 0x4a6a94, plain: '#c9c4b4' })], { deep: 7 }],
      [7, 3, 10.6, 'shoe shop with a blue tin edge', f('stain', 0x938e84, 'few', 0x2c2d2f, 0x6b675f, { bays: 2 }), [S(0, 7, 'shoes', null, { ...open, ...awn, bays: 2, plain: '#5f7fa4' })], { deep: 7 }]]),
    ...south(1666.8, 1690, W5, [
      [5.8, 3, 10.8, 'grey house with a blue shutter', f('stain', 0x8a867d, 'few', 0x2c2d2f, 0x66625a, { bays: 2 }), [S(0, 5.8, 'landa', null, { ...shut, bays: 1, paint: 0x4f7a94, plain: '#8a867d' })], { deep: 10 }],
      [6, 3, 11, 'cream house with a green cloth board', f('stain', 0xa89f8a, 'few', 0x3b3d3d, 0x7a7262, { bays: 2, porch: [.2, 5.8, 0xa0967f, 'ledge', 1, 2] }), [S(0, 6, 'landa', null, { ...open, bays: 1, plain: '#4f7f63' })], { deep: 10 }],
      [5, 3, 10.6, 'house with a yellow board', f('stain', 0x9a9282, 'few', 0x3b3d3d, 0x6f6858, { bays: 1 }), [S(0, 5, 'cloth', B('FABRICS', null, '#d9b23c', '#2b2826'), { bays: 1 })], { deep: 10 }],
      [7, 3, 11.2, 'house of the Abdullah Cloth Depot', f('stain', 0x9f9684, 'few', 0x3b3d3d, 0x746c5c, { bays: 2, porch: [.2, 6.8, 0x978e7a, 'bars', 1, 2] }), [S(0, 7, 'cloth', B(null, 'عبداللہ کلاتھ ڈپو', '#2b2729', '#d8564a'), { ...open, ...awn, bays: 2 })], { deep: 10 }]]),
    ...south(1690.2, 1713, W5, [
      [4.4, 3, 10.8, 'narrow house of the Lahore Cloth Depot', f('stain', 0x98907f, 'few', 0x3b3d3d, 0x6b6455, { bays: 1 }), [S(0, 4.4, 'cloth', B(null, 'لاہور کلاتھ ڈپو', '#a5383a', '#ece6dc'), { ...shut, bays: 1, paint: 0xc4c4c0 })], { deep: 10 }],
      [11.6, 3, 11, 'pink front with red strips', f('plaster', 0xb59a98, 'few', 0x3b3d3d, 0xa85a5e, { bays: 4, belt: 0xb0525a }), [S(0, 5.8, 'modern', null, { bays: 1, plain: '#c08a90' }), S(5.8, 11.6, 'modern', null, { ...shut, bays: 1, paint: 0xb87f86, plain: '#c08a90' })], { deep: 10 }],
      [6.8, 3, 10.8, 'house with cream shutters', f('stain', 0x8f8678, 'few', 0x3b3d3d, 0x6b6455, { bays: 2, porch: [.2, 6.6, 0x857c6e, 'bars', 1, 2] }), [S(0, 3.4, 'home', null, { ...shut, bays: 1, paint: 0xb9b39c, plain: '#6b6455' }), S(3.4, 6.8, 'home', null, { ...shut, bays: 1, paint: 0xb9b39c, plain: '#6b6455' })], { deep: 10 }]]),
    ...south(1713.2, 1732.6, W5, [
      [10.2, 3, 11, 'cream tile house of the Al Raza Fabrics', f('stone', 0xc4b58c, 'few', 0x3b3d3d, 0x7a6e52, { bays: 3 }), [S(0, 6.4, 'cloth', B('AL RAZA FABRICS', 'الرضا فیبرکس', '#2f3f7a', '#e8e4dc'), { ...open, bays: 1 }), S(6.4, 10.2, 'home', null, { ...shut, bays: 1, paint: 0x6b5a48, plain: '#c4b58c' })], { deep: 10 }],
      [9.2, 2, 7.6, 'dark house at the crossing', f('stain', 0x7f786c, 'few', 0x2c2d2f, 0x5a554c, { bays: 3, flank: 1, sheets: [[.4, 4.6, 3.6, 5, 0x9a958a]] }), [S(0, 4.6, 'tea', null, { ...open, bays: 1, plain: '#5a554c' }), S(4.6, 9.2, 'grocery', null, { ...open, bays: 1, plain: '#5a554c' })], { deep: 9 }]]),
  ];
  const NORTH = [
    ...north(1732.6, 1700.2, W5, [
      [7.4, 1, 3.6, 'low sheds under a blue sheet', f('stain', 0x7f786c, 'none', 0x2c2d2f, 0x5a554c, { sheets: [[.3, 7, 2.9, 3.8, 0x4a78a8]] }), [S(0, 7.4, 'auto', null, { ...open, bays: 2, plain: '#5a554c' })], { deep: 7 }],
      [7.2, 1, 3.8, 'low brick shed of the rickshaw men', f('brick', 0x8a8378, 'none', 0x2c2d2f, 0x5a554c), [S(0, 7.2, 'auto', null, { ...open, bays: 1, plain: '#6b665d' })], { deep: 7 }],
      [17.8, 0, 2.6, 'grey brick wall', { skin: 'brick', wall: 0xb3ab9c, high: 2.5 }, [], { open: false, deep: 2 }]]),
    ...north(1716, 1702, 15, [[14, 2, 7, 'old brick house with white flakes', f('brick', 0x8a7468, 'few', 0x2c2d2f, 0x6b5a4c, { bays: 3, flank: 1, sheets: [[.4, 6, 3.4, 6.6, 0xc4c2b8]] }), [], { open: false, deep: 9, far: 38 }]]),
    ...north(1700, 1689.4, W5, [[10.6, 1, 3.6, 'low white wall with cloth posters', f('stain', 0xb9b7ae, 'none', 0x2c2d2f, 0x7a766c, { gate: [1, 1.8, 0x8a463c, 2.4], sheets: [[3.6, 6.4, 1, 2.8, 0x8a3a3c], [7, 10, .8, 2.8, 0x3a3436]] }), [], { open: false, deep: 5, things: [{ t: 'ucbin', u: 7, d: 1.1 }], boards: [B(null, 'لاہور کلاتھ ڈپو', '#a5383a', '#ece6dc', { u: 3.4, v: 2.9, w: 2.6 })] }]]),
    ...north(1689.2, 1666.2, W5, [
      [12, 3, 10.4, 'grey house with a green cloth', f('stain', 0x8d8a84, 'few', 0x2c2d2f, 0x66625a, { bays: 4, sheets: [[5, 11.6, 4.4, 9.4, 0x3f7a5f]] }), [S(0, 4, 'health', B(null, 'احمد آپٹیکل', '#d6dde0', '#3f7a9a'), { ...open, bays: 1 }), S(4, 8, 'home', null, { ...shut, bays: 1, paint: 0x857c70, plain: '#6b665d' }), S(8, 12, 'home', null, { ...shut, bays: 1, paint: 0x857c70, plain: '#6b665d' })], { deep: 10 }],
      [11, 3, 11, 'white split-stone house', f('stone', 0xb9bab6, 'few', 0x2c2f33, 0x4a4a4c, { bays: 3, porch: [.3, 7, 0xc4c5c0, 'jali', 1, 2] }), [S(0, 5.5, 'cloth', B('Ladies & Gents Fabrics', 'گل فیبرکس', '#2f2c2a', '#d9bf5a'), { ...shut, bays: 1, paint: 0x4a4744 }), S(5.5, 11, 'home', null, { ...shut, ...awn, bays: 1, paint: 0x4a4744, plain: '#4a7a9a' })], { deep: 10 }]]),
    ...north(1666, 1653.4, W5, [
      [10, 4, 13.6, 'dark grey house with blue glass', f('plaster', 0x5f6064, 'square', 0x3a5fa8, 0x3a3a3e, { bays: 3, flank: 1 }), [S(0, 6, 'home', B('DOLLAR 250', null, '#dfe2e4', '#33449a'), { ...open, bays: 1 }), S(6, 10, 'grocery', B('UTILITY STORES', null, '#e2e4e0', '#2b2c2e'), { ...open, bays: 1 })], { deep: 11, boards: [B('AMIRAN BEAUTY HUB', null, '#262426', '#d9c04a', { u: .2, v: 3.9, w: 1.6, form: 'block', out: 1 })] }],
      [3, 4, 13.2, 'narrow peach house', f('plaster', 0xb8998a, 'few', 0x3b3d3d, 0x7a6256, { bays: 1 }), [S(0, 3, 'home', B('Al-Zainab', null, '#4f7f63', '#dfe6da'), { ...shut, bays: 1, paint: 0x9a968c })], { deep: 11 }]]),
    ...north(1653, 1641.4, W5, [
      [11.8, 3, 9.6, 'grey house with a dark red panel', f('concrete', 0x6f6d70, 'few', 0x2c2d2f, 0x8a86a0, { bays: 3, flank: 1, porch: [.3, 7.6, 0x77757a, 'bars', 2, 2], sheets: [[.8, 1.9, 3.8, 7.4, 0xc08a4a], [2.8, 3.9, 3.8, 7.4, 0xc08a4a], [4.6, 7.4, 3.8, 6.6, 0x5f5c58], [7.7, 11.4, 3.8, 6.6, 0x7a3f3c]] }), [S(0, 3.9, 'cloth', B('SEWA GARMENTS', null, '#5a5350', '#d9d4ca'), { ...open, bays: 1 }), S(3.9, 7.8, 'shoes', null, { ...open, bays: 1, plain: '#c9c8c4' }), S(7.8, 11.8, 'cloth', null, { ...open, ...awn, bays: 1, plain: '#c9c8c4' })], { deep: 10 }]]),
    ...north(1641, 1628.2, W5 + .4, [[14.6, 0, 2.8, 'cream wall with a blue gate', { skin: 'plaster', wall: 0xc4b092, high: 2.7, gate: [1, 3.4, 0x2f5f9a] }, [], { open: false, deep: 2 }]]),
    ...north(1641, 1629, 16, [[14.4, 3, 9.8, 'bare block house behind the cream wall', f('concrete', 0x85827a, 'none', 0x2c2d2f, 0x66625a, { bays: 3, flank: 1 }), [], { open: false, deep: 11, far: 40 }]]),
    ...north(1628, 1619.4, W5, [
      [9, 0, 2.2, 'old brick wall with the green board', { skin: 'brick', wall: 0xb3a596, high: 2 }, [], { open: false, deep: 2, boards: [B(null, 'زچہ بچہ ہسپتال', '#22352f', '#e3e8e2', { u: 1.4, v: 2.2, w: 3 })] }]]),
    ...north(1619, 1612.6, W5, [
      [6.6, 1, 2.8, 'small shed with a white tin roof', f('stain', 0x8d877b, 'none', 0x2c2d2f, 0x6b665d, { eave: 0xb9bab6 }), [S(0, 6.6, 'home', null, { ...shut, bays: 1, paint: 0x6b665d, plain: '#8d877b' })], { deep: 3.2 }]]),
    ...north(1612.2, 1585.2, W5, [[13.5, 0, 2.6, 'red brick wall of the hospital 8', { skin: 'brick', wall: RED, ...grille, rows: undefined }, [], { open: false, deep: 2 }], [13.5, 0, 2.6, 'red brick wall of the hospital 7', { skin: 'brick', wall: RED, ...grille, rows: undefined }, [], { open: false, deep: 2 }]]),
    // the drive of the hospital: its brick block of five floors stands 6 to 17 m behind this line (LANDMARKS). No tree stands here in the photos
    ...north(1584.8, 1569, 11, [[15.8, 0, 1.8, 'rough low brick wall before the tower block', { skin: 'brick', wall: 0xc9b9ac, high: 1.6 }, [], { open: false, deep: 1.6, far: 30, things: [{ t: 'bricks', u: 12.4, d: 1.2 }, { t: 'bricks', u: 14.4, d: 1.7 }, { t: 'bricks', u: 16.6, d: 1.2, beside: true }, { t: 'bricks', u: 18.4, d: 1.9, beside: true }] }]]),
    ...north(1563.6, 1553.4, 12.4, [[10.2, 0, 2.9, 'steel cage gate of the hospital drive', { skin: 'brick', wall: RED, high: 2.5, gate: [1.9, 6.2, 0x878c8d] }, [], { open: false, deep: 1.6, far: 30 }]]),
    ...north(1553, 1541.8, 10.4, [[11.2, 0, 2.6, 'brick wall beside the hospital drive', { skin: 'brick', wall: RED, high: 2.3, piers: 2.75 }, [], { open: false, deep: 1.6, far: 30 }]]),
    ...north(1541.4, 1508.2, W5, [[11, 0, 2.6, 'red brick wall of the hospital 6', { skin: 'brick', wall: RED, high: 2.5, piers: 2.75, bloom: [1, 8, 5.6], rows: [[6.2, 2.5, 4.4, 7]] }, [], { open: false, deep: 3.6 }], [11, 0, 2.6, 'red brick wall of the hospital 5', { skin: 'brick', wall: RED, ...grille }, [], { open: false, deep: 2, trees: [[5.4, -3.9, 0]] }], [11.2, 0, 2.6, 'red brick wall of the hospital 4', { skin: 'brick', wall: RED, ...grille }, [], { open: false, deep: 2, trees: [[6, -3.7, 0]] }]]),
    ...north(1508, 1475.4, W5, [[11, 0, 2.6, 'red brick wall of the hospital 3', { skin: 'brick', wall: RED, ...grille }, [], { open: false, deep: 2, trees: [[5.4, -3.7, 0]] }], [10.8, 0, 2.6, 'red brick wall with the green board', { skin: 'brick', wall: RED, ...grille, posts: [6.1, 8.75] }, [], { open: false, deep: 2, trees: [[2.6, -3.7, 0]], boards: [B(null, 'زچہ بچہ ہسپتال', '#22352f', '#e3e8e2', { u: 6, v: 2, w: 3 })] }], [10.8, 0, 2.6, 'red brick wall of the hospital 2', { skin: 'brick', wall: RED, ...grille }, [], { open: false, deep: 2, trees: [[5, -3.9, 0]] }]]),
    ...north(1475, 1461.2, 12.4, [[13.8, 0, 2.6, 'red grille gate of the hospital', { skin: 'brick', wall: RED, high: 2.4, gate: [4.6, 5, 0x8a3f38] }, [], { open: false, deep: 2, far: 30 }]]),
    ...north(1461, 1407.2, W5, [1, 2, 3, 4, 5].map(k => [10.76, 0, 2.6, 'red brick wall under the bushes ' + (6 - k), { skin: 'brick', wall: RED, high: 2.2, piers: 2.7, rows: BUSHES }, [], { open: false, deep: 2, ...(k % 2 && { trees: [[5.4, -3.8, 0]] }) }])),
    ...north(1407, 1391.4, 14.4, [[15.6, 0, 2.6, 'entrance of the hospital', { skin: 'brick', wall: RED, high: 2.4, gate: [5, 5.4, 0x5a4a44] }, [], { open: false, deep: 2, far: 32 }]]),
    ...north(1391.2, 1376.4, W5, [[14.8, 0, 2.6, 'red brick wall with steel grilles, west', { skin: 'brick', wall: RED, high: 2.6, panels: 0x5f463f, panel: [2.2, 3.1, 1.2] }, [], { open: false, deep: 2 }]]),
  ];
  return [...SOUTH, ...NORTH];
};
/** the masts and poles of the photos as [metre from Murree Road, metres from the asphalt, 'steel' for a lattice mast, wires] */
export const POLES5 = {
  '-1': [[1710, .7, 'steel', 1], [1676.6, .7, '', 1], [1640.6, .7, '', 1], [1634, .7, 'steel', 1], [1597, .7, '', 1], [1575, .7, 'steel', 1], [1541.4, .7, '', 1], [1488, .7, '', 1], [1435.4, .7, '', 1], [1415, .7, '', 1]],
  1: [[1732, .7, 'steel', 1], [1698, .7, 'steel', 1], [1694, .7, 'steel', 1], [1667, .7, 'steel', 1], [1628.8, .7, 'steel', 1], [1605.6, .7, '', 1], [1561, .7, 'steel', 1], [1530, .7, 'steel', 1], [1513, .7, '', 1], [1470, .7, 'steel', 1], [1433, .7, '', 1], [1411.4, .7, 'steel', 1]],
};
