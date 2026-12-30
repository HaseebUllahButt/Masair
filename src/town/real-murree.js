// The real fronts of Murree Road that no model in src/landmarks holds, in their order from Saddar. Same form as real-shops.js (read its head first).
//   side   right | left of a rider who goes north. s: the middle of the front in metres along the north road (the numbers of docs/SADDAR.md). w: its width
//   off    metres from the middle of the north road to the front. deep: metres to its back. replaces: houses of the map that are this same building
//   owns   shops of public/map/shops.json that stand here, so that their board does not hang twice
// Shops and boards run from left to right as a buyer sees them: on the right side of the road that is from north to south.
//
// First stretch, 848 to 1000 m, right side: read from the ride film xAq9K0RZY0I (6 November 2026, frames t047 to t057). Order, floors, colours and widths are
// seen; places are worked out from two frames each and are about 8 m wrong. The left side to 1123 m and the right side to 846 m stand as models already.
// Names: SK MOTORS is clear. PRINCE MOTORS and CREDIT MOTORS are read from blurred letters. The others cannot be read: colours seen, names ours (estimated)
const B = (en, ur, ground, letters, o) => ({ en, ur, ground, letters, ...o });
const right = (s, w, levels, name, o) => ({ street: 'Murree Road', side: 'right', s, w, levels, name, off: 21, deep: 15, ...o });
const row = { skin: 'concrete', wall: 0x9d9b92, win: 'band', glass: 0x37424a, frame: 0xcfcec6, eave: 0x77746b }, slab = { skin: 'concrete', wall: 0x96938a, win: 'band', glass: 0x4f585c, frame: 0xb4b0a4, pier: 0x88857b };
export const MURREE = [
  // the long low row of the car dealers: two floors, a dark band of windows, one board for each dealer, cars nose in before it
  right(859, 21, 2, 'Credit Motors', { off: 25, deep: 12.5, replaces: ['i1-9513'], face: { ...row, bays: 5 }, shops: [{ u: [0, 13], trade: 'auto', bays: 3, board: B('CREDIT MOTORS', null, '#17181b', '#f0efe9') }, { u: [13, 21], trade: 'auto', bays: 2 }] }),
  right(876, 13, 2, 'SK Motors', { off: 25, deep: 12.5, replaces: ['m1907'], face: { ...row, bays: 3 }, shops: [{ u: [0, 10], trade: 'auto', bays: 2, board: B('SK MOTORS', null, '#e9e7e2', '#1a1a1c') }, { u: [10, 13], trade: 'auto', board: B('BATTERY POINT', null, '#efc51f', '#1a1a1c') }] }),
  right(887.5, 10, 2, 'Prince Motors', { off: 25, deep: 12.5, replaces: ['m1779'], owns: ['gku-ea-87'], face: { ...row, bays: 3 }, shops: [{ u: [0, 10], trade: 'auto', bays: 2, board: B('PRINCE MOTORS', null, '#2452a4', '#ffffff') }], boards: [B('KAZMI CORPORATION', null, '#07644b', '#ffffff', { u: .4, v: 6.5, w: 3 })] }), // its place comes from the map, the film does not show this board
  // a cream yard wall, very tall trees behind it (SEEN_TREES in src/city/layout.js)
  right(902.5, 19, 0, 'Yard wall', { open: false, off: 23, deep: 6, replaces: ['m1827'], face: { skin: 'plaster', wall: 0xd8cfb9 } }),
  // the long grey plaza, set back from the road: three floors of concrete, a light blue band along the roof edge, a roof of solar panels
  right(928, 30, 3, 'Blue band plaza', { off: 28, deep: 26, replaces: ['m1886', 'm2097', 'm2101'], face: { ...slab, bays: 6, top: 0x74b4d0 },
    shops: [{ u: [0, 7], trade: 'food', open: 1, bays: 2, board: B('CRISPY BUCKET', null, '#a81f28', '#ffffff') }, { u: [7, 16], trade: 'food', open: 1, bays: 2, board: B('Tikka Garden', 'تکہ گارڈن', '#8e1d22', '#f4d06a') }, { u: [16, 23], trade: 'auto', open: 1, bays: 2 }, { u: [23, 30], trade: 'office', bays: 2 }],
    boards: [B('BANQUET HALL', null, '#2b83c2', '#ffffff', { u: 20.5, v: 9.4, w: 6.4 })] }),
  right(950, 14, 3, 'Green arch house', { off: 28, deep: 20, face: { skin: 'plaster', wall: 0xd6caad, win: 'arch', glass: 0x6d7a72, frame: 0x2f7d5b, bays: 4 },
    shops: [{ u: [0, 9], trade: 'food', bays: 2, board: B('Shahi Pulao', 'شاہی پلاؤ', '#f0b71e', '#b3201f') }, { u: [9, 14], trade: 'phone', board: B('NET WORLD', null, '#cfdbe4', '#1f3f7a') }] }),
  right(969.5, 25, 3, 'Orange band house', { off: 28, deep: 20, face: { ...slab, wall: 0x7d7a71, win: 'square', bays: 7 },
    shops: [{ u: [0, 13.5], trade: 'modern', state: 'shut', bays: 3, board: B('SMART CENTER', null, '#d9452a', '#f7efe6') }, { u: [13.5, 19], trade: 'grocery', board: B('Green Mart', null, '#2f6b47', '#ffffff') }, { u: [19, 25], trade: 'office', board: B('PRINT HOUSE', null, '#e6e8ea', '#22252a') }] }),
  // three low fronts before the side road: a pink wall (the map has foodpanda here), a painted wall in yellow and blue, a low glass front under a dark blue band
  right(984.5, 5, 1, 'foodpanda', { off: 23, deep: 10, owns: ['gku-g5-68'], face: { skin: 'plaster', wall: 0xd98fae, win: 'none' }, shops: [{ u: [0, 5], trade: 'office', board: B('foodpanda', null, '#d6246e', '#ffffff') }] }),
  right(989.5, 5, 1, 'Painted wall', { off: 23, deep: 10, face: { skin: 'plaster', wall: 0xe2c437, win: 'none', edge: 0x2a56a8 }, shops: [{ u: [0, 5], trade: 'phone', state: 'shut' }] }),
  right(998.5, 13, 1, 'Dark blue band', { off: 23, deep: 10, face: { skin: 'plaster', wall: 0xcfc9ba, win: 'none' }, shops: [{ u: [0, 13], trade: 'office', bays: 3, board: B('ROYAL TRAVELS', null, '#27408f', '#f2f4fa') }] }),
];
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** the id of the house of an entry: the names of its boards on the sign sheet begin with it */
export const idOf = r => 'real:murree-road:' + slug(r.name);
/** the houses for src/city/layout.js, in the form of the houses of the map */
export function murreeHouses(route, land) { return MURREE.map(r => { const p = route.north.at(r.s, {}), sg = r.side === 'right' ? 1 : -1, h = r.w / 2;
  const poly = [[-h, r.off], [h, r.off], [h, r.off + r.deep], [-h, r.off + r.deep]].map(([u, d]) => [p.x + p.dx * u + p.rx * d * sg, p.z + p.dz * u + p.rz * d * sg]), x = p.x + p.rx * (r.off + r.deep / 2) * sg, z = p.z + p.rz * (r.off + r.deep / 2) * sg, front = poly.slice(0, 2);
  return { id: idOf(r), poly, base: Math.min(...front.map(q => land(...q))), h: r.levels ? r.levels * 3.35 + .6 : 2.4, levels: r.levels, use: 'commercial', name: '', source: 'real', front: 0, dist: r.off, shops: [], x, z, real: r }; }); }
