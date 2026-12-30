// The houses behind the brick arches of Raja Bazaar, the walking street. Only houses that a street picture shows one by one, each with its metres along the street (bays.js), its height and its colours:
//   from the Dingi Khoi gate (n1 to n4, August 2026) the west side back to 270 m and the east side back to 313 m; from the Fowara gate (fa1, fw1, July 2026) the west side up to 133 m.
// Behind the east arches at Fowara Chowk the houses are seen from too far to the side, and between these parts no picture shows one house: there is none. Metres are good to 1 m at the gates and to about 5 m at the far ends.
// The ground floor lies behind the arches and cannot be seen: closed shutters.
import { A, T, N, HALF, DEEP } from '../landmarks/raja/bays.js';
const LINE = HALF + DEEP + .12, GROUND = 5.8;
const f = (skin, wall, win, glass, frame, more) => ({ skin, wall, win, glass, frame, ...more });
// from, to in metres, floors, height, face, depth
const WEST = [
  // from the Fowara gate: a high steel box with a red edge, a long low steel roof with old trees behind it (landmarks/raja/walk.js), then narrow houses
  [9.5, 15.3, 2, 8.4, f('panel', 0xb4b9bc, 'none', 0, 0, { crest: 0xb02a2e }), 2.6], [15.3, 36.5, 1, 5.95, f('panel', 0xb4b9bc, 'none', 0, 0, { crest: 0xb02a2e }), 5],
  [36.6, 40.1, 4, 13, f('stain', 0xcfc4a2, 'few', 0x6b6f66, 0xb3a888), 8], [40.2, 47.5, 4, 12.8, f('stain', 0xc3c7b2, 'band', 0x7fa596, 0xd8d8c8), 8],
  [47.7, 53.2, 3, 10.8, f('plaster', 0xddbfc0, 'few', 0x8f787e, 0xb98f96)], [54, 63.2, 4, 13.3, f('panel', 0x4a4f52, 'square', 0x6f8480, 0xd9d9d0, { belt: 0xd5d6cf })],
  [64.2, 71.4, 3, 11.7, f('panel', 0xb9c6d2, 'band', 0x8fa3b3, 0xd4dbe0, { top: 0xc2586a })], [74.3, 91, 3, 9.5, f('panel', 0xc9cfd6, 'band', 0x7f8da0, 0xe0e3e6)],
  [93.6, 117.1, 5, 14.7, f('panel', 0x2c3036, 'full', 0x39424c, 0x3a3f45, { pier: 0xcfd2d0 })], [117.2, 133, 4, 14.4, f('plaster', 0xc8c6c0, 'square', 0x6d7478, 0x9a968e)],
  // to the Dingi Khoi gate
  [270, 274, 5, 16, f('panel', 0x5f666c, 'none', 0, 0)], [274.1, 281, 4, 13.6, f('plaster', 0xc7ccd0, 'band', 0x9fb0b8, 0xe2e4e4)], [281.1, 286.3, 5, 17, f('concrete', 0x6f7478, 'few', 0x4a5358, 0x8b8f90)],
  [286.4, 295.3, 5, 15, f('stain', 0x8d8a86, 'band', 0x6c7a7c, 0xa6a29a, { belt: 0xd08a45 })], [295.4, 306.8, 5, 16.3, f('panel', 0x9aa5a0, 'full', 0x6fa08c, 0xd8dcd6, { sun: 1 })],
  [306.9, 314, 4, 13.9, f('panel', 0x5d666b, 'full', 0x7b98a2, 0xc8ccc9, { sun: 1 })], [314.1, 318.2, 3, 11.8, f('stain', 0xb9a98a, 'square', 0x5c5a50, 0x8f8268, { bays: 1 })],
  [318.3, 323.3, 4, 13.4, f('plaster', 0xd9d8d4, 'band', 0x79a08f, 0xc9ccc8, { belt: 0xb5546a })], [323.4, 328.4, 3, 11, f('panel', 0xe4e8ee, 'none', 0, 0)],
  [331.1, 336, 4, 14, f('plaster', 0xe2e0d8, 'hole', 0, 0xc9c6bb, { bays: 1 })], [336.1, 340.6, 4, 13.7, f('stain', 0xcfc8b4, 'band', 0x8b98a0, 0xe0ddd2)],
  [340.7, 346.4, 5, 15.8, f('stain', 0xc3b79d, 'square', 0x4f9f6a, 0xb5ab95, { bays: 2, sun: 1 })], [346.5, 349, 4, 14, f('stain', 0xb9b4a4, 'square', 0x9db0a8, 0xa8a294, { bays: 1 })],
  [349.1, 351.6, 5, 16.8, f('panel', 0xcdb04c, 'full', 0x2f7ba6, 0xcdb04c, { bays: 1 })], [351.7, 359.4, 4, 15.2, f('stain', 0xc4bfa6, 'band', 0x93aeac, 0xdcdacd, { rail: 1 })],
];
const EAST = [
  [313.4, 318.9, 3, 10.2, f('stain', 0xa08a6a, 'square', 0x5b5a50, 0x7e6c50)], [319, 327.9, 3, 10.3, f('plaster', 0xd0d2d2, 'band', 0xb9c6cc, 0xe4e6e6)], // then a side lane
  [336.6, 340.4, 3, 8.6, f('concrete', 0x55595b, 'hole', 0, 0x6c7072, { sun: 1 })], [340.5, 346.4, 2, 8.3, f('plaster', 0xb9bab6, 'few', 0x6d7274, 0x9a9a94)],
  [346.5, 349.4, 3, 9.2, f('stain', 0x9c7c5c, 'hole', 0, 0x7a6048, { bays: 1 })], [349.5, 352.3, 3, 10.5, f('concrete', 0x6b6e6a, 'full', 0x3f5f55, 0x8d948f, { bays: 1, rail: 1 })],
  [352.4, 355.3, 2, 7, f('stain', 0xcdbf95, 'few', 0x5f6158, 0xa89c78)], [355.4, 358.2, 4, 13, f('panel', 0x7d8b93, 'none', 0, 0)], [358.3, 361.2, 4, 13.6, f('stain', 0xc9c2b0, 'square', 0x3a4650, 0x4c5257, { bays: 1 })],
  // the old corner house: stained plaster, a row of pointed windows with blue glass, green boards that cannot be read (n2)
  [361.35, 365.75, 3, 8.9, f('stain', 0xa39f94, 'pointed', 0x5a93b4, 0x35564f, { flank: 1, above: 'square', bays: 3 }), 9, { ground: 3.7, over: 3.2, line: -.3, trade: 'spice', sells: 'Herbal Medicine', plain: '#3f7a64' }],
];
const row = (side, list) => list.map(([a, z, levels, h, face, deep, own = {}]) => { const s = (a + z) / 2, l = (LINE + (own.line ?? 0)) * (side === 'west' ? -1 : 1), w = +(z - a - .04).toFixed(2), sg = Math.sign(l), n = Math.max(1, Math.round(w / 3.7));
  return { street: 'Raja Bazar', side, name: `Arches ${side} ${Math.round(s)}`, x: +(A[0] + T[0] * s + N[0] * l).toFixed(2), z: +(A[1] + T[1] * s + N[1] * l).toFixed(2), w, along: T, out: [N[0] * sg, N[1] * sg], levels, h, ground: own.ground ?? (levels > 1 ? GROUND : 4.5), over: own.over ?? 5.65, ...(deep ? { deep } : {}), face,
    shops: Array.from({ length: n }, (_, i) => ({ u: [+(w * i / n).toFixed(2), +(w * (i + 1) / n).toFixed(2)], trade: own.trade ?? 'cloth', ...(own.sells ? { sells: own.sells } : {}), state: 'shut', plain: own.plain ?? '#5f5c56' })) }; });
export const RAJA = [...row('west', WEST), ...row('east', EAST)];
