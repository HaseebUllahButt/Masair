// The real shops and buildings of the open streets, one entry for each front. FRONTS and SCOUT fill the list, real-place.js puts them at their place.
// Commercial Market Road from 33.6326 N to 33.6354 N: read from 18 street photos of 1 July 2024 (KartaView 2000080329 to 2000080601, .pindi-data/real/
// commercial). Names, order, floors and colours are seen. Places are worked out from two or more photos: about 4 m wrong on the west side, 8 m on the
// east side. A name that no photo shows clearly is left out: the game then gives a made-up one. Phone numbers are never written down.
//   x, z      middle of the front on the map. w: its width in metres. levels: floors with the ground floor (0: a yard wall, no house)
//   face      skin panel | plaster | stain | ribbed | timber | stone, wall colour, win square | band | full | arch | few | none, glass, frame,
//             pier (upright strips between the windows), belt (a strip on each floor), edge (one coloured edge), rail (on the roof)
//   shops     the ground floor from left to right as a buyer sees it, u: metres from the left end. No name: made up. trade: kinds.js
//   boards    more boards on the front: at u, v metres (left end, height above the ground), w wide. form wide | big (the first word over the others) | bike (the same with a motorbike beside it, as on a printed sheet) | flash (Urdu over a corner and a strip in the colour mark) | two | urdu | stack | tall | block | disc.
//             side: left | right, the board hangs on the side wall on that hand of a buyer, u metres from the front. free: letters without a box. out: stands out from the wall across the pavement
//   shops also plain: the colour of a worn board without a name, where the pictures show a board that cannot be read
//   shops also bays: so many openings under one board. open: no glass before it. awning: old cloth over it. wall: a white wall with painted words, no shop
//   things    what the photo or the film shows before this front: t (src/city/sizes.js), u metres from the left end, d metres before the front, turn: 1 along the road, 2 across it
//   tree      a tall tree before it: u, d. trees: more of them, [u, d] each, d below 0: behind the wall. face.flank: windows on its side walls too
//   along, out  the exact line of the front: the way along it and the way out of the street to the house. Such a front never moves. ground, h, over: height of its ground floor, of the house, and of
//             what stands right before it (the arches of Raja Bazaar), so that its balconies hang above that. shops also sells: the goods of a shop without a name (wares.js)
//   face.gate [u, width, colour, height] a steel gate. face.foot: colour of the ground floor
import { RAJA } from './real-raja.js';
import { BANNI } from './real-banni.js';
import { JAMIA } from './real-jamia.js';
import { HAMILTON } from './real-hamilton.js';
import { TYRE } from './real-tyre.js';
import { TOWER } from './real-tower.js';
import { ASGHAR_HOUSES } from './real-asghar.js';
const road = 'Commercial Market Road', west = (z, w, levels, o) => ({ street: road, side: 'west', x: 499, z, w, levels, ...o }), east = (z, w, levels, o) => ({ street: road, side: 'east', x: 531, z, w, levels, ...o });
const B = (en, ur, ground, letters, o) => ({ en, ur, ground, letters, ...o });
// Circular Road from Murree Road (Waris Khan) to Banni Chowk: read from the film GrGy3WJ6Aic (YouTube, by day, date not known), one ride out and back. The camera
// looks to the RIGHT of the rider on both ways: out it shows the east side, back the west side. In a picture of the east side the shop on the left is the one nearer to
// Banni Chowk, on the west side it is the one nearer to Murree Road. The order and the names are seen. The places come from the time in the film between points that
// the map proves: Govt Islamia High School (east, 242 m, just behind Allahdaad Road), the side street at 237 m west (film 5:19) and the police station (93 m west). They
// are about 8 m wrong. Boards of makers (Union Star, Vespa) are plain letters. The house itself is drawn like its neighbours (no face), only schools, mosque and
// police yard have their own form.
const circ = (side, x, z, w, levels, o) => ({ street: 'Circular Road', near: 20, side, x, z, w, levels, ...o });
const gold = (side, x, z, w, levels, o) => ({ street: 'Sarafa Bazar', near: 14, side, x, z, w, levels, ...o });
/** a long yard wall in pieces of some 13 m from one point of the road edge to another. trees: how many tall trees stand behind it on 24 m; from 2 on a dark wood fills the yard too (plaza.js) */
const yard = (street, side, name, [x0, z0], [x1, z1], face, trees) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 13)), w = L / n, upTo = i => Math.floor(i * w * trees / 24 + .5); return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, k = i * 7 % 5;
  return { street, side, x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, w: +(w - .05).toFixed(2), levels: 0, open: false, name: `${name} ${i + 1}`, face: { ...face, gate: i === n >> 1 ? face.gate : undefined, wood: trees > 1 ? 3.4 + trees : undefined }, trees: trees > 1 ? [[w * .2, -4.6, 0], [w * .72, -5.4, k % 2 ? 0 : 5], [w * .46, -10.8, 2], [w * .98, -11.6, 2], ...(trees > 2 ? [[w * .12, -13, 8]] : [])] : [[w * .5, -4.6, k % 2 ? 0 : 5]].slice(0, upTo(i + 1) - upTo(i)) }; }); }; // behind the first row stands a second one, taller (the photos show a dark wood over the wall)
export const REAL = [
  // Commercial Market Road, the west side, from the south
  { ...west(-3612, 14, 4, { name: 'Building shell', open: false, face: { skin: 'concrete', wall: 0xb9b2a4, win: 'hole', fill: 0xa8694c } }), x: 519 },
  { ...west(-3633, 24, 0, { name: 'Fenced plot', open: false, tree: [9, 1.5], things: [{ t: 'bricks', u: 14, d: 1.6 }], face: { skin: 'sheet', wall: 0x9aa0a2 } }), x: 510 },
  { ...west(-3655.5, 15, 4, { name: 'Ndure', face: { skin: 'panel', wall: 0x3f454b, win: 'band', glass: 0x6f8088, frame: 0x565c62 },
    shops: [{ u: [0, 10], trade: 'shoes', board: B('NDURE', null, '#a01c26', '#f6f3ee') }, { u: [10, 15], trade: 'modern' }], things: [{ t: 'rack', u: 1.2, d: 2 }],
    boards: [B('Aptech Learning', null, '#3a3f45', '#f2edd0', { u: 0, v: 10, w: 7.2 }), B('Computer Education', null, '#a9575c', '#ffffff', { u: 7.3, v: 10.1, w: 3.6, form: 'block' }), B('BELL', null, '#f4f4f0', '#1d7a4c', { u: 0, v: 5.6, w: 3.6, form: 'block' }), B('MIMI SALON', null, '#1c1d22', '#f4f4f4', { u: .2, v: 13.6, w: 4.4 })] }), x: 503 },
  west(-3673, 16, 2, { name: 'Just Speed', face: { skin: 'stain', wall: 0xc4b49c, win: 'square', glass: 0x59665f, frame: 0xa79a86, edge: 0xa5553f }, shops: [{ u: [0, 7], trade: 'home', state: 'shut' }, { u: [7, 16], trade: 'auto', open: 1, bays: 2, board: B('JUST SPEED', null, '#6e6b67', '#f1efe9') }] }),
  west(-3691.5, 17, 5, { name: 'Broadway Pizza', face: { skin: 'panel', wall: 0x4c4141, win: 'square', glass: 0x8b979b, frame: 0xf0efea, pier: 0xe4e2dc, rail: 0x55585c, bays: 4 },
    shops: [{ u: [0, 12], trade: 'food', bays: 3, board: B('BROADWAY PIZZA', null, '#12765a', '#ffffff') }, { u: [12, 17], trade: 'modern' }], boards: [B('BROADWAY PIZZA', null, '#1f7d52', '#ffffff', { u: 11.6, v: 3.5, w: 2.5, form: 'disc', out: 1.1 })] }),
  west(-3710.5, 20, 5, { name: 'Mughal Arcade', face: { skin: 'plaster', wall: 0xdcc79c, win: 'arch', glass: 0x6d6f70, frame: 0x8a7a68, bays: 6 },
    shops: [{ u: [0, 5], trade: 'modern' }, { u: [5, 11.4], trade: 'grocery', open: 1, board: B('BALOCHISTAN', 'بلوچستان', '#20160f', '#d8372c') }, { u: [11.4, 14], trade: 'food', open: 1, board: B('ICE 88', null, '#15171a', '#f4efe4') }, { u: [14, 20], trade: 'food', open: 1, awning: 1, board: B('Muhammadi Nehari House', 'محمدی نہاری ہاؤس', '#17544a', '#ffffff') }],
    boards: [B('MUGHAL ARCADE', null, '#dcc79c', '#7c7163', { u: 3, v: 8, w: 6, free: 1 }), B('SPORTS', null, '#3f5560', '#eef0ee', { u: 14.4, v: 4.6, w: 1.5, form: 'tall' })] }),
  west(-3726, 11, 5, { face: { skin: 'plaster', wall: 0xe8e0c8, win: 'square', glass: 0x7b878c, frame: 0xd8d2c2, bays: 2, box: [0xdfe3e8, 0xc22c34] }, shops: [{ u: [0, 11], trade: 'food' }], name: undefined }),
  west(-3739, 14, 3, { name: 'Ranchers', face: { skin: 'timber', wall: 0x8a5f40, win: 'few', glass: 0x33393c, frame: 0xe0a92e, eave: 0x6a2f2c, bays: 3 },
    shops: [{ u: [0, 14], trade: 'food', open: 1, bays: 3, board: B('RIDE INTO THE RANCH', null, '#7a5236', '#f0b429') }], boards: [B('RANCHERS', null, '#a8242e', '#f5bd2c', { u: 4.6, v: 4.5, w: 5, form: 'block' })] }),
  west(-3752.5, 13, 4, { name: 'BankIslami', things: [{ t: 'genset', u: 4.5, d: 3.4, turn: 1 }], face: { skin: 'plaster', wall: 0xe2d8c4, win: 'few', glass: 0x9fb3b4, frame: 0xcfc6b2, bays: 4, top: 0xa4484c },
    shops: [{ u: [0, 6.4], trade: 'bank', board: B('BankIslami', null, '#137a6f', '#f6e27a') }, { u: [6.4, 13], trade: 'cloth', board: B('JADE', null, '#4b5056', '#ffffff') }] }),
  west(-3762.5, 7, 5, { name: 'Crimson', things: [{ t: 'genset', u: 1.8, d: 3.6, turn: 1, kind: 'blue' }], face: { foot: 0xe4e2dc, skin: 'panel', wall: 0x8c4b55, win: 'few', glass: 0x5f6a72, frame: 0x6d3942, edge: 0xeab32c, bays: 2 },
    shops: [{ u: [0, 7], trade: 'cloth', board: B('CRIMSON', null, '#f3f2ee', '#a71d2a') }], boards: [B('CRIMSON', null, '#f6f5f2', '#a71d2a', { u: .5, v: 4.7, w: 1.25, form: 'stack', out: .7 }), B('FREEDOM NETWORKS', null, '#2e4654', '#ffffff', { u: 2.4, v: 11.2, w: 4 })] }),
  west(-3768.5, 5, 5, { name: 'Maryum & Maria', face: { skin: 'panel', wall: 0xdad6cc, win: 'full', glass: 0xa9b8b8, frame: 0xf0f0ee, bays: 1 },
    shops: [{ u: [0, 5], trade: 'cloth', board: B('MARYUM & MARIA', null, '#17181d', '#ffffff') }], boards: [B('MARYUM & MARIA', null, '#17181d', '#ffffff', { u: .2, v: 7.6, w: 4.6, form: 'block' })] }),
  west(-3774.5, 7, 4, { name: 'Cheezious', face: { skin: 'panel', wall: 0x59636c, win: 'none', belt: 0xe08d22 }, shops: [{ u: [0, 7], trade: 'food', board: B('CHEEZIOUS', null, '#23282d', '#f1d53a') }], boards: [B('Cheezious', null, '#59636c', '#f5de45', { u: .8, v: 6.1, w: 5.4, free: 1 })] }),
  west(-3789.5, 21, 2, { name: 'Fatima', open: false, face: { skin: 'stain', wall: 0xcdbfa4, win: 'hole', fill: 0x8d8778, bays: 4 }, boards: [B('FATIMA', null, '#4a4239', '#1d1a17', { u: 2.5, v: 2.9, w: 3 })] }),
  west(-3809, 15, 0, { name: 'Garden wall', open: false, face: { skin: 'plaster', wall: 0xd8d2c4, hedge: 1, gate: 0xe8e6e0 } }),
  west(-3825.5, 15, 4, { name: 'Zac BPO', face: { flank: 1, skin: 'panel', wall: 0xb4b8bb, win: 'band', glass: 0x5f9df0, frame: 0xe6e8ea, bays: 4 },
    shops: [{ u: [0, 5], trade: 'modern' }, { u: [5, 15], trade: 'food', board: B('JUICITO', null, '#1a1a1c', '#f2c53a') }], boards: [B('ZAC BPO', null, '#2a2f36', '#ffffff', { u: 6, v: 10.2, w: 6.6 })] }),
  west(-3838, 9, 4, { name: 'Soneri Bank', things: [{ t: 'genset', u: 5, d: 3.4, turn: 1 }], face: { skin: 'panel', wall: 0xc9bb98, win: 'square', glass: 0x8fa0a6, frame: 0xf2f1ea, bays: 2 }, shops: [{ u: [0, 9], trade: 'bank', board: B('Soneri Bank', 'مستقیم', '#eaa022', '#1c2350') }], boards: [B('JUICITO', null, '#1a1a1c', '#f2c53a', { u: .2, v: 4.8, w: 2.6, form: 'block', out: 1 })] }),
  west(-3853.5, 21, 4, { name: 'American TeleClinic', face: { skin: 'panel', wall: 0x8d949b, win: 'band', glass: 0x3c4850, frame: 0xc3c8cc, bays: 5 },
    shops: [{ u: [0, 6], trade: 'health', board: B('ADVANCE DIAGNOSTICS', null, '#7d2a4c', '#ffffff') }, { u: [6, 13.5], trade: 'health', board: B('AMERICAN TELECLINIC', null, '#e6e0c8', '#3a3a36') }, { u: [13.5, 21], trade: 'food' }] }),
  west(-3869.5, 11, 5, { name: 'Lasani Chemist', face: { skin: 'panel', wall: 0xe9ebe6, win: 'band', glass: 0x46545e, frame: 0xcdd2d0, bays: 3 }, shops: [{ u: [0, 11], trade: 'health', board: B('LASANI CHEMIST', 'لاثانی کیمسٹ', '#2a2620', '#f3e9cf') }], boards: [B('LASANI CHEMIST', null, '#1c4a3a', '#ffffff', { u: 1, v: 2.1, w: 1.9, form: 'block', out: .5 })] }),
  west(-3882, 14, 5, { name: 'Almas Arcade', face: { skin: 'stone', wall: 0xcdbfa6, win: 'band', glass: 0x4a545a, frame: 0x7d7566, bays: 4, louvre: [.12, .3] }, shops: [{ u: [0, 7], trade: 'modern' }, { u: [7, 14], trade: 'cloth' }], boards: [B('ALMAS ARCADE', null, '#cdbfa6', '#23418f', { u: 6.6, v: 14.2, w: 7, free: 1 })] }),
  west(-3895, 11, 3, { name: 'Yellow house', face: { skin: 'plaster', wall: 0xd9b25a, win: 'few', glass: 0x55616a, frame: 0xb99343, bays: 3 }, shops: [{ u: [0, 6], trade: 'office' }, { u: [6, 11], trade: 'food' }] }),
  west(-3907, 12, 2, { name: 'ECS', face: { skin: 'stain', wall: 0xc9bca6, win: 'square', glass: 0x5a666a, frame: 0xb5a98f }, shops: [{ u: [0, 6], trade: 'shoes', board: B('ECS', null, '#d01f2c', '#ffffff') }, { u: [6, 12], trade: 'cloth', board: B('Kids Land Garments', null, '#f4f1ec', '#c3202b') }] }),
  // the east side, from the south
  { ...east(-3639.5, 14, 4, { name: 'Bassi Fitness Gym', face: { skin: 'plaster', wall: 0xcfd6c4, win: 'square', glass: 0x3f6fb8, frame: 0x2f5aa8, bays: 4 }, shops: [{ u: [0, 14], trade: 'modern', board: B('BASSI FITNESS GYM', null, '#f0d02a', '#c0251f') }] }), x: 538 },
  { ...east(-3658, 20, 5, { name: 'Sapphire', face: { skin: 'ribbed', wall: 0x878c91, win: 'none' }, shops: [{ u: [0, 20], trade: 'cloth', bays: 4, board: B('SAPPHIRE', null, '#26282b', '#f4f4f2') }], boards: [B('SAPPHIRE', null, '#878c91', '#f7f7f5', { u: 1.5, v: 9.4, w: 17, free: 1 })] }), x: 533 },
  east(-3673.5, 11, 4, { name: 'KFC', face: { skin: 'plaster', wall: 0xdfe3e4, win: 'square', glass: 0x5d6d78, frame: 0xb9c1c6, bays: 3, slats: 0xd9812c }, shops: [{ u: [0, 7], trade: 'food' }, { u: [7, 11], trade: 'food', board: B('KFC', null, '#b3202a', '#ffffff') }] }),
  east(-3687, 14, 4, { name: 'Saya', face: { skin: 'plaster', wall: 0xe6e4dc, win: 'square', glass: 0x5f6f78, frame: 0x8f979a, rail: 0x9aa0a2, bays: 4 }, shops: [{ u: [0, 11], trade: 'cloth', board: B('SAYA', null, '#33373c', '#ffffff') }, { u: [11, 14], trade: 'food' }] }),
  east(-3707, 20, 5, { name: 'Musa', face: { skin: 'panel', wall: 0xaeb4b8, win: 'square', glass: 0x4f6272, frame: 0x8e9599, bays: 5, louvre: [.78, .9] }, shops: [{ u: [0, 5], trade: 'food' }, { u: [5, 17], trade: 'modern', board: B('Jugnu Wasim Salon & Studio', null, '#17171a', '#f1d02e') }, { u: [17, 20], trade: 'phone' }], boards: [B('MUSA', null, '#aeb4b8', '#d0392c', { u: 13.2, v: 6.5, w: 2.6, form: 'stack', free: 1 })] }),
  east(-3723, 11, 5, { face: { skin: 'panel', wall: 0x2f3338, win: 'none', poster: 0x9a78b4 }, shops: [{ u: [0, 11], trade: 'cloth' }] }),
  east(-3738.5, 19, 4, { name: 'The Fabric Store', face: { skin: 'panel', wall: 0xdfe4e3, win: 'band', glass: 0x46c795, frame: 0xcdd6d4, edge: 0xc23a40, bays: 5 },
    shops: [{ u: [0, 6], trade: 'grocery', board: B('SABROSO', null, '#2b62a6', '#ffffff') }, { u: [6, 11], trade: 'phone', board: B('ZONG FRANCHISE', null, '#2f9a55', '#ffffff') }, { u: [11, 19], trade: 'cloth', board: B('The Fabric Store', null, '#3b4044', '#ffffff') }] }),
  east(-3754.5, 12.5, 4, { name: 'Diners', face: { skin: 'panel', wall: 0xe6e8e8, win: 'few', glass: 0x6c7a82, frame: 0xcfd4d5, bays: 4 }, shops: [{ u: [0, 12.5], trade: 'cloth', bays: 3, board: B('DINERS SQUARE', null, '#4b5157', '#f0ece2') }], boards: [B('DINERS SQUARE', null, '#4b5157', '#f0ece2', { u: 2.2, v: 4.6, w: 8, form: 'block' })] }),
  east(-3766, 10, 4, { face: { skin: 'panel', wall: 0x2b49ad, win: 'full', glass: 0x2b343c, frame: 0x2b49ad, bays: 3 }, shops: [{ u: [0, 10], trade: 'cloth' }] }),
  east(-3775, 8, 0, { name: 'Ever Pure', open: false, face: { skin: 'plaster', wall: 0xeef2f4 }, boards: [B('Ever Pure Drinking Water', null, '#eef2f4', '#1d63ad', { u: .6, v: .35, w: 6.8, free: 1 })] }),
  east(-3784, 9, 0, { name: 'Old brick wall', open: false, face: { skin: 'brick', wall: 0xb0785c, gate: 0x9a6a50, hedge: 1 } }),
  east(-3793.5, 9.5, 1, { name: 'Ufone', face: { skin: 'plaster', wall: 0xe9a01f }, shops: [{ u: [0, 4.7], trade: 'food' }, { u: [4.7, 9.5], trade: 'phone', board: B('Ufone', 'یوفون', '#e9a01f', '#ffffff') }] }),
  east(-3809.5, 21, 4, { name: 'Beechtree', face: { skin: 'panel', wall: 0xb9bec2, win: 'band', glass: 0x5c92d0, frame: 0xc9ced1, fin: 0xb8304a, bays: 6 }, shops: [{ u: [0, 9], trade: 'cloth', board: B('BEECHTREE', null, '#1b1c1f', '#ffffff') }, { u: [9, 15], trade: 'modern' }, { u: [15, 21], trade: 'cloth' }] }),
  east(-3830.5, 19, 4, { name: 'Pizza Hut', face: { skin: 'panel', wall: 0xd6d9da, win: 'band', glass: 0x4f8fe0, frame: 0xc4cacd, fin: 0xc0343c, top: 0xc0343c, bays: 5 }, shops: [{ u: [0, 12], trade: 'food', board: B('Pizza Hut', null, '#2a2526', '#ffffff') }, { u: [12, 19], trade: 'cloth' }], boards: [B('SHERBAZ', null, '#d8cfb4', '#5a4c38', { u: 12.5, v: 13.7, w: 5.6 })] }),
  east(-3852, 20, 4, { name: 'Ahmed Arcade', face: { skin: 'panel', wall: 0xc3c7c8, win: 'band', glass: 0x64a6e0, frame: 0xc7a77c, wave: 1, bays: 5 }, shops: [{ u: [0, 11], trade: 'modern', board: B('depilex', null, '#eceae4', '#26262a') }, { u: [11, 20], trade: 'shoes', board: B('Bata', null, '#efece6', '#cf2130') }], boards: [B('AHMED ARCADE', null, '#c7a77c', '#f5f2ea', { u: 9.6, v: 10.6, w: 4.4, free: 1 })] }),
  east(-3897, 15, 1, { name: 'Tyre shop', face: { skin: 'brick', wall: 0xc98f4a }, shops: [{ u: [0, 10], trade: 'auto', state: 'shut' }, { u: [10, 15], trade: 'auto' }], boards: [B('Ufone 4G', null, '#d8983c', '#f4efe6', { u: 1, v: .9, w: 6, free: 1 })] }),
  east(-3915, 17, 2, { name: 'Mansha Tikka', face: { skin: 'plaster', wall: 0x2a2224, win: 'none' }, shops: [{ u: [0, 17], trade: 'food', open: 1, bays: 3, board: B('MANSHA TIKKA', 'منشاء تکہ', '#1d1719', '#e23a2c') }], boards: [B(null, 'منشاء تکہ', '#2b3f66', '#e23a2c', { u: 9, v: 6.9, w: 5, form: 'urdu' })] }),
  east(-3936, 22, 4, { name: 'Pale house', face: { skin: 'stain', wall: 0xe0d8c6, win: 'none' }, shops: [{ u: [0, 11], trade: 'office' }, { u: [11, 22], trade: 'home' }] }),
  // Circular Road, the right side of the ride out from Murree Road: the east side
  circ('east', 38, -2023, 8, 2, { name: 'Haji Sons Autos', shops: [{ u: [0, 2.6], trade: 'bikes', wall: 1, board: B(null, 'ہمیشہ کا ساتھ', '#e4e0d4', '#2a78a8') }, { u: [2.6, 5.4], trade: 'bikes', board: B(null, 'حاجی سنز آٹوز', '#eef0ee', '#2a78b0') }, { u: [5.4, 8], trade: 'bikes', wall: 1, board: B(null, 'یونیک موٹر سائیکل', '#e4e0d4', '#2a78a8') }] }), // 0:11, the first shop of the east side. The time says about 33 m; the ground between both roads is too narrow there, 62 m is the first place with room
  circ('east', 25, -2056, 5, 2, { name: 'Al Majeed Autos', shops: [{ u: [0, 5], trade: 'bikes', open: 1, awning: 1, board: B(null, 'المجید آٹوز', '#5ab9c6', '#17343e') }] }), // 0:33
  circ('east', 16, -2088, 6, 2, { name: 'Azeem Autos', shops: [{ u: [0, 6], trade: 'bikes', bays: 2, awning: 1, board: B('Azeem Autos', 'عظیم آٹوز', '#e3dcd8', '#3a3f58') }] }), // 0:44
  circ('east', -40, -2196, 26, 2, { name: 'Islamia High School', open: false, face: { skin: 'brick', wall: 0xbd7a54, win: 'arch', frame: 0x5e2f20, bays: 8, gate: [19.6, 3.4, 0xd9a02c, 3.2] }, boards: [B(null, 'گورنمنٹ اسلامیہ ہائی سکول', '#2c6a4a', '#eef2dc', { u: 5.4, v: 3.9, w: 6 }), B(null, 'اسلامیہ ہائی سکول', '#2c6a4a', '#eef2dc', { u: 18.6, v: 4.25, w: 5.4 })], things: [{ t: 'transformer', u: 14.6, d: 2.5, turn: 2 }] }), // 1:17
  circ('east', -52, -2210, 8, 3, { name: 'Ahmed Autos', shops: [{ u: [0, 8], trade: 'bikes', bays: 2, awning: 1, board: B('Ahmed Autos', null, '#d2c9a4', '#46607e') }] }), // 1:28
  circ('east', -105, -2267, 10, 2, { name: 'Saleem Autos', shops: [{ u: [0, 10], trade: 'bikes', open: 1, bays: 3, awning: 1, board: B('UNION STAR', 'سلیم آٹوز', '#e6dcb8', '#2b5c94') }] }), // 1:50
  circ('east', -181, -2336, 6, 3, { name: 'Ali Card', shops: [{ u: [0, 6], trade: 'print', bays: 2, awning: 1, board: B('ali card', null, '#4a4d48', '#bcd63a') }] }), // 2:23
  // the left side, seen on the ride back: the west side
  circ('west', 13, -2052, 16, 0, { name: 'Waris Khan Police Station', open: false, tree: [3, 1.2], face: { skin: 'brick', wall: 0xb09078, gate: [9, 3.4, 0x6f7f8f, 2.6] } }), // 6:25, its place comes from the map; its board is not seen
  circ('west', 10, -2062, 5, 2, { name: 'Union Star', shops: [{ u: [0, 5], trade: 'bikes', board: B('UNION STAR', null, '#bfd8e6', '#2a5c9c') }] }), // 6:16
  circ('west', 8, -2067, 5, 2, { name: 'Al Iman Autos', shops: [{ u: [0, 5], trade: 'bikes', board: B(null, 'الایمان آٹوز', '#efe6e2', '#bf2a30') }], boards: [B(null, 'نصر آٹوز', '#f0f0ec', '#23252b', { u: .4, v: 4.5, w: 4 })] }), // 6:14
  circ('west', 7, -2072, 5, 2, { name: 'Samar Autos', shops: [{ u: [0, 5], trade: 'bikes', board: B('SAMAR AUTOS', null, '#f1dad6', '#bf2a30') }] }), // 6:13
  circ('west', -3, -2104, 5, 2, { name: 'Al Muslim Traders', shops: [{ u: [0, 5], trade: 'bikes', board: B(null, 'المسلم ٹریڈرز', '#e4e8ec', '#3a3d45', { form: 'flash', mark: '#2b4f96' }) }] }), // 5:52 and 6:03
  circ('west', -6, -2110, 7, 2, { name: 'Butt Bargain Center', edge: 'mehran', shops: [{ u: [0, 7], trade: 'bikes', bays: 2, board: B('BUTT BARGAIN CENTER', null, '#e9e0cd', '#dd7d34', { form: 'bike', mark: '#46443f' }) }] }), // 5:53
  circ('west', -8, -2115, 5, 2, { name: 'Adeel Autos', shops: [{ u: [0, 5], trade: 'bikes', board: B(null, 'عدیل آٹوز', '#e4e8ec', '#b5333c', { form: 'flash', mark: '#2b4f96' }) }] }), // 5:50
  circ('west', -57, -2196, 5, 2, { name: 'Vespa', shops: [{ u: [0, 5], trade: 'bikes', awning: 1, board: B('Vespa', null, '#d3dcd8', '#568a86') }] }), // 5:08
  circ('west', -89, -2231, 22, 1, { name: 'Old school front', open: false, face: { skin: 'stain', wall: 0xcf8648, win: 'arch', frame: 0x6f5238, bays: 9 } }), // 4:46
  circ('west', -143, -2285, 14, 2, { name: 'White mosque front', open: false, face: { skin: 'plaster', wall: 0xf0eee6, win: 'arch', frame: 0x8f979a, bays: 5 } }), // 4:13
  circ('west', -178, -2316, 8, 3, { name: 'Pakistan Printers', shops: [{ u: [0, 8], trade: 'print', bays: 2, board: B(null, 'پاکستان پرنٹرز', '#2b3d7e', '#ffffff') }] }), // 3:51
  // Sarafa Bazar (street 31): jewellers read from the film idvK3c8V_9Q of July 2025. First the narrow lane, walking east (00:00 to 01:24): north is on the left. Then the wide part
  // (02:12 to 02:33): the row of Saleem Gold is on the right with the long row of bikes, Nawab on the left. Which way he walks there is not proven: here it is east. Names, colours and order are seen; the metres are estimated, the film shows no point that the map knows
  gold('north', -429.5, -1936.4, 4, 3, { name: 'Najmi', shops: [{ u: [0, 4], trade: 'jewel', board: B('NAJMI JEWELLERS', null, '#1a1512', '#e8c877') }] }),
  gold('north', -422.5, -1936.2, 5, 3, { name: 'New Islamabad', shops: [{ u: [0, 5], trade: 'jewel', board: B(null, 'نیو اسلام آباد جیولرز', '#5a1f1f', '#f1ead6') }] }), // 00:21
  gold('north', -416.5, -1936.0, 5, 3, { name: 'Al-Ghousia', shops: [{ u: [0, 5], trade: 'jewel', board: B('AL-GHOUSIA JEWELLERS', null, '#17130f', '#f0d48a') }] }), // 00:24
  gold('south', -420.8, -1926.6, 4, 3, { name: 'Asad', shops: [{ u: [0, 4], trade: 'jewel', board: B(null, 'اسد جیولرز', '#23233a', '#e9c832') }] }), // 00:12 and 00:18, a second board of it hangs across the lane
  gold('south', -400.9, -1926.5, 4, 3, { name: 'Naeem Silver', shops: [{ u: [0, 4], trade: 'jewel', board: B(null, 'نعیم سلور ہاؤس', '#111010', '#f2d42e') }] }), // 00:45, the first letters are read in part
  gold('north', -385.1, -1932.4, 4, 3, { name: 'Al-Hafeez', shops: [{ u: [0, 4], trade: 'jewel', board: B(null, 'الحفیظ جیولرز', '#2a211a', '#d8472e') }] }), // 01:03, red letters on the glass
  gold('north', -378.2, -1931.0, 4, 3, { name: 'Waseem', shops: [{ u: [0, 4], trade: 'jewel', board: B(null, 'وسیم جیولرز اینڈ گولڈ لیب', '#17130f', '#e8b877') }] }), // 01:12
  gold('north', -366.4, -1928.6, 5, 3, { name: 'Fareed', shops: [{ u: [0, 5], trade: 'jewel', board: B(null, 'فرید جیولرز', '#14523c', '#f1ead6') }] }), // 01:24, read in part
  gold('south', -363.1, -1919.2, 5, 3, { name: 'Sohail', shops: [{ u: [0, 5], trade: 'jewel', board: B(null, 'سہیل جیولرز', '#b3a588', '#b8342a') }] }), // 01:24, the corner house
  gold('north', -247.1, -1905.2, 6, 3, { name: 'Nawab', shops: [{ u: [0, 6], trade: 'jewel', bays: 2, board: B('NAWAB JEWELLERS', null, '#7d7f80', '#efe6cf') }] }), // 02:12, NAW is read, the rest is ours
  gold('south', -211.8, -1889.8, 6, 3, { name: 'Patiala', shops: [{ u: [0, 6], trade: 'jewel', bays: 2, board: B('Patiala Jewellers', null, '#17130f', '#f4efe2') }] }), // 02:18
  gold('south', -204.9, -1889.1, 7, 3, { name: 'Saleem Gold', face: { skin: 'panel', wall: 0x8f949a, win: 'square', glass: 0x5f7f92, frame: 0xe2c21e, edge: 0xe2c21e, bays: 2 }, shops: [{ u: [0, 7], trade: 'jewel', bays: 2, board: B('SALEEM GOLD', null, '#121110', '#f4f2ea', { mark: '#f2c22e' }) }], boards: [B(null, 'سلیم گولڈ', '#121110', '#f2c22e', { u: .4, v: 5.2, w: 4.6 }), B('SALEEM GOLD', null, '#c9c7c2', '#22201e', { u: 5.2, v: 5, w: 1.5, form: 'disc', out: 1.2 })] }), // 02:18 to 02:30, black board between yellow strips, its round sign; the phone number is left out
  gold('south', -198.0, -1888.3, 5, 3, { name: 'Shad', shops: [{ u: [0, 5], trade: 'jewel', board: B('SHAD JEWELLERS', null, '#8f7a5a', '#2e2018') }] }), // 02:30, SHAD is read
  gold('south', -192.0, -1887.6, 4, 3, { name: 'Taxila', shops: [{ u: [0, 4], trade: 'jewel', board: B('TAXILA JEWELLERS', null, '#121110', '#e6cf6a') }] }), // 02:33, TAXI is read
  // (the picture of the bricks is orange: a tint with less red makes the faded brown of the photos)
  // Saddar. Haider Road and Kashmir Road: 25 street photos of 30 June and 1 July 2024 (KartaView, .pindi-data/real/saddar-places.md). Walls, trees and the names that can be read are seen; between two photos the ends of a wall are estimated,
  // places are about 20 m exact. The south-west side of Haider Road: long old walls with tall dark trees behind them
  ...yard('Haider Road (Lawrence Road)', 'south', 'Haider long wall', [-1530.4, 300.9], [-1627.8, 211.9], { skin: 'stain', wall: 0xbdb8ac }, 3),
  ...yard('Haider Road (Lawrence Road)', 'south', 'Haider tree wall', [-1630.8, 209.2], [-1694.7, 151.6], { skin: 'stain', wall: 0x8f8b80, gate: 0x4f5a50 }, 3),
  { street: 'Haider Road (Lawrence Road)', side: 'south', x: -1705.1, z: 142.3, w: 16, levels: 1, name: 'Shell shops', near: 10, face: { skin: 'plaster', wall: 0xc9c5ba, win: 'none' }, shops: [{ u: [0, 5.4], trade: 'grocery', open: 1, board: B('SHELL', null, '#e9c420', '#c3202b') }, { u: [5.4, 10.8], trade: 'phone', open: 1, plain: '#7d8583' }, { u: [10.8, 16], trade: 'food', open: 1, plain: '#9a8f7c' }] },
  ...yard('Haider Road (Lawrence Road)', 'south', 'Haider stone wall', [-1715.5, 132.9], [-1746.9, 105.0], { skin: 'stain', wall: 0x86827a }, 2),
  ...yard('Haider Road', 'south', 'Haider white wall', [-963.1, 822.4], [-1003.2, 784.2], { skin: 'plaster', wall: 0xdcdad2 }, 1),
  ...yard('Haider Road', 'south', 'Haider brick wall', [-1006.1, 781.4], [-1088.7, 702.8], { skin: 'brick', wall: 0x7c8c8a }, 2),
  { street: 'Haider Road', side: 'south', x: -1094.5, z: 697.3, w: 9, levels: 1, name: 'Prince Dry Cleaners', near: 10, face: { skin: 'stain', wall: 0x97988c, win: 'none' }, shops: [{ u: [0, 5], trade: 'office', open: 1, board: B('PRINCE DRY CLEANERS', null, '#3f7fc4', '#ffffff') }, { u: [5, 9], trade: 'home', state: 'shut', paint: 0x2f8a5c, plain: '#8f8b80' }] },
  ...yard('Haider Road', 'south', 'Haider dark brick wall', [-1101.7, 690.4], [-1180.6, 616.8], { skin: 'brick', wall: 0x687674 }, 3),
  ...yard('Haider Road', 'south', 'Haider garden wall', [-1183.6, 614.1], [-1281.9, 523.1], { skin: 'stain', wall: 0xa39d8f }, 2),
  // the north-east side: Mahfooz Road (map), then a wall with bushes from photo 1999535593 on, an old house, the bank with the blue board (read in part), the office house of Daewoo Battery, a grey bank before the mosque (its name is ours), trees, a pink wall
  ...yard('Haider Road (Lawrence Road)', 'north', 'Haider hedge wall', [-1714.3, 88.8], [-1656.1, 142.1], { skin: 'stain', wall: 0x9b9284, hedge: 1 }, 1),
  { street: 'Haider Road (Lawrence Road)', side: 'north', x: -1637.0, z: 159.7, w: 18, levels: 1, name: 'Haider old house', near: 10, open: false, face: { flank: 1, skin: 'plaster', wall: 0xcbbda8, win: 'square', glass: 0x4a4640, frame: 0x8a6a5a, bays: 4 } },
  ...yard('Haider Road (Lawrence Road)', 'north', 'Haider stall wall', [-1616.4, 178.7], [-1575.1, 216.4], { skin: 'stain', wall: 0xa8a296 }, 2),
  { street: 'Haider Road (Lawrence Road)', side: 'north', x: -1549.9, z: 239.3, w: 13, levels: 4, name: 'UBL', near: 10, face: { skin: 'panel', wall: 0x9aa3a6, win: 'full', glass: 0x5f7f8c, frame: 0xb9c0c2, bays: 3 }, shops: [{ u: [0, 13], trade: 'bank', bays: 3, board: B('UBL', null, '#1f63b5', '#ffffff') }] },
  { street: 'Haider Road (Lawrence Road)', side: 'north', x: -1533.6, z: 254.1, w: 17, levels: 3, name: 'Daewoo Battery', near: 10, face: { flank: 1, skin: 'plaster', wall: 0xd6cbb2, win: 'square', glass: 0x3f4548, frame: 0x8a4a3c, belt: 0xa4705c, bays: 5 }, shops: [{ u: [0, 7], trade: 'office', bays: 2, plain: '#7d8583' }, { u: [7, 17], trade: 'auto', bays: 3, board: B('DAEWOO BATTERY', null, '#23456e', '#ffffff') }] },
  { street: 'Haider Road (Lawrence Road)', side: 'north', x: -1142.2, z: 611.4, w: 20, levels: 2, name: 'Grey bank', near: 10, face: { skin: 'panel', wall: 0x9c9a94, win: 'few', glass: 0x4f575c, frame: 0xc9c7c0, bays: 5 }, shops: [{ u: [0, 20], trade: 'bank', state: 'shut', bays: 4, board: B('SADDAR BANK', null, '#1f2f5c', '#ffffff') }] },
  ...yard('Haider Road (Lawrence Road)', 'north', 'Haider park wall', [-1105.8, 645.9], [-991.0, 754.3], { skin: 'stain', wall: 0xb5ab98 }, 3),
  ...yard('Haider Road (Lawrence Road)', 'north', 'Haider pink wall', [-988.1, 757.0], [-945.9, 796.8], { skin: 'plaster', wall: 0xd5b3a4 }, 1),
  // Kashmir Road, the east end near the Metro: a white tank wall, brick walls, a ruin, a pink house wall on the south side; concrete and brick walls with trees all along the north side
  ...yard('Kashmir Road (Dalhousie Road)', 'south', 'Kashmir tank wall', [-202.6, 3.3], [-256.2, -18.7], { skin: 'plaster', wall: 0xdfddd5 }, 1),
  ...yard('Kashmir Road (Dalhousie Road)', 'south', 'Kashmir brick wall', [-259.9, -20.2], [-317.6, -25.4], { skin: 'brick', wall: 0x80908c }, 2),
  ...yard('Kashmir Road (Dalhousie Road)', 'south', 'Kashmir low wall', [-400.5, -7.1], [-464.7, -9.4], { skin: 'stain', wall: 0xa39d8f }, 2),
  ...yard('Kashmir Road (Dalhousie Road)', 'south', 'Kashmir ruin wall', [-468.7, -9.6], [-520.3, -10.9], { skin: 'brick', wall: 0x948f88 }, 0),
  ...yard('Kashmir Road (Dalhousie Road)', 'south', 'Kashmir tree wall', [-524.3, -10.9], [-604.3, -2.2], { skin: 'stain', wall: 0x9f9888 }, 2),
  ...yard('Kashmir Road (Dalhousie Road)', 'south', 'Kashmir pink wall', [-613.1, 1.5], [-651.4, 24.0], { skin: 'plaster', wall: 0x957668, gate: 0x8a6a3a }, 1),
  ...yard('Kashmir Road (Dalhousie Road)', 'south', 'Kashmir white wall', [-656.3, 27.4], [-733.8, 80.5], { skin: 'stain', wall: 0xcac6ba }, 3),
  ...yard('Kashmir Road (Dalhousie Road)', 'north', 'Kashmir red brick wall a', [-659.0, -6.9], [-561.7, -40.7], { skin: 'brick', wall: 0x737c78 }, 3),
  ...yard('Kashmir Road (Dalhousie Road)', 'north', 'Kashmir red brick wall b', [-561.7, -40.7], [-461.4, -39.0], { skin: 'brick', wall: 0x737c78 }, 3),
  ...yard('Kashmir Road (Dalhousie Road)', 'north', 'Kashmir low brick wall a', [-457.4, -38.9], [-363.1, -37.6], { skin: 'brick', wall: 0x84908a }, 2),
  ...yard('Kashmir Road (Dalhousie Road)', 'north', 'Kashmir low brick wall b', [-363.1, -37.6], [-270.8, -55.3], { skin: 'brick', wall: 0x84908a }, 2),
  ...yard('Kashmir Road (Dalhousie Road)', 'north', 'Kashmir concrete wall', [-266.3, -53.6], [-173.5, -20.3], { skin: 'stain', wall: 0xa39b8c, hedge: 1 }, 2),
  // Kashmir Road at its west end, west side: the shoe shops in one row, from the photo 1999537625
  { street: 'Kashmir Road (Dalhousie Road)', side: 'west', x: -1238.7, z: 442.0, w: 10, levels: 4, name: 'English Shoes', near: 10, face: { skin: 'stain', wall: 0xc6bca4, win: 'arch', glass: 0x3a3c3a, frame: 0xa89c84, bays: 4 }, shops: [{ u: [0, 10], trade: 'shoes', bays: 3, board: B('English Shoes', null, '#17181a', '#e6cf2a') }] },
  { street: 'Kashmir Road (Dalhousie Road)', side: 'west', x: -1245.4, z: 449.4, w: 9, levels: 3, name: 'Tyme & Co', near: 10, face: { skin: 'stain', wall: 0xb8b0a0, win: 'full', glass: 0x4f5a5e, frame: 0xc9c4b8, bays: 3 }, shops: [{ u: [0, 4.5], trade: 'modern', board: B('TYME & CO', null, '#ddd9ce', '#2a2622') }, { u: [4.5, 9], trade: 'food', board: B('CHURN STATION', null, '#2b5a8a', '#ffffff') }] },
  { street: 'Kashmir Road (Dalhousie Road)', side: 'west', x: -1252.1, z: 457.1, w: 9, levels: 4, name: 'Servis', near: 10, face: { skin: 'panel', wall: 0xb3262e, win: 'none' }, shops: [{ u: [0, 9], trade: 'shoes', bays: 2, board: B('Servis', null, '#c4242c', '#ffffff') }], boards: [B('Servis', null, '#b3262e', '#ffffff', { u: 1.4, v: 5.6, w: 6, free: 1 })] },
  { street: 'Kashmir Road (Dalhousie Road)', side: 'west', x: -1258.6, z: 464.7, w: 8, levels: 4, name: 'Stylo', near: 10, face: { skin: 'panel', wall: 0xd9d2cc, win: 'few', glass: 0x8d949a, frame: 0xf0eeea, bays: 2 }, shops: [{ u: [0, 8], trade: 'shoes', bays: 2, board: B('STYLO', null, '#e9e4e0', '#a8324a') }] },
  { street: 'Kashmir Road (Dalhousie Road)', side: 'west', x: -1270.3, z: 478.4, w: 8, levels: 3, name: 'Ajanat', near: 10, face: { skin: 'panel', wall: 0x9b9a96, win: 'band', glass: 0x3f4a50, frame: 0xc9c7c0, bays: 2 }, shops: [{ u: [0, 8], trade: 'cloth', bays: 2, board: B('Ajanat', null, '#e6e2dc', '#c2303a') }] },
  ...RAJA,
  ...BANNI,
  ...JAMIA,
  ...HAMILTON,
  ...TYRE,
  ...TOWER,
  ...ASGHAR_HOUSES,
];
/** all boards of an entry with their numbers: [key, board]. Those of the ground floor first */
export const boardsOf = r => [...(r.shops ?? []).flatMap((s, i) => s.board ? [[`s${i}`, s.board]] : []), ...(r.boards ?? []).map((b, i) => [`b${i}`, b])];
