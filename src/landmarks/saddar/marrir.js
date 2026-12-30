// Murree Road, north 1008 to 1322: garden walls, old trees and a wide tiled walk, hardly a shop. From street photos of June 2024 with their
// own positions (KartaView, looking south) and the ride film of November 2026 (l01 to l03). East = the right side for a rider from Saddar.
// The places are about 5 m exact. Two old railway tracks cross the road at 1227 and 1262: nothing may stand on their lines.
import { L, mat, night } from '../../city/placekit.js';
import { weeds, green } from './bushes.js';
const P = (l, c, g) => mat(l, c, g), sg = (en, bg, fg = '#ffffff', c2 = fg, ur = '', shape = 4) => ({ en, ur, bg, fg, c2, shape });
const forms = fn => ({ near: F => fn(F, 0), middle: F => fn(F, 1), far: F => fn(F, 2) }), T = (kind, u, d, size) => ({ kind, u, d, size }), TURN = Math.PI / 2;
const CONC = P(L.CONCRETE, 0xb0aba0), EARTH = P(L.CONCRETE, 0xb9a98c), WALK = P(L.PAVE, 0xc9b59b), RED = P(L.PANEL, 0xb3202a), WHITE = P(L.PLASTER, 0xe9e6dc), STEEL = P(L.METAL, 0x8d9296), DARK = P(L.METAL, 0x24262a);
/** a garden wall from a to z with a coping. post: a pier each so many metres */
function wall(F, lod, a, z, h, m, { cap = CONC, post = 0, pier = m, d = 0 } = {}) {
  F.box(a, z, 0, h, d - .26, d, m, 'u', 1, .7); if (lod > 1) return; F.box(a, z, h, h + .1, d - .32, d + .06, cap, '');
  if (post && !lod) for (let n = Math.max(1, Math.round((z - a) / post)), i = 0; i <= n; i++) { const u = Math.min(z - .4, Math.max(a, a + i * (z - a) / n - .2)); F.box(u, u + .4, 0, h + .02, d - .02, d + .1, pier, 'bu', 1, .7); }
}
/** the wide walk before the walls: worn pinkish tiles, a strip of earth at the wall */
const walk = (F, lod, W, to = 4.7, start = -W) => { if (lod) return; F.paving(start, W, .9, to, WALK, .04, 4); F.paving(start, W, 0, .9, EARTH, .03, 4); };
const coil = (F, a, z, h) => F.fine(() => { for (let u = a; u < z - .3; u += .55) for (let k = 0; k < 5; k++) { const p = k / 5 * 6.283, q = p + 1.257; F.bar([u + k * .11, h + .32 + Math.sin(p) * .22, -.13 + Math.cos(p) * .2], [u + (k + 1) * .11, h + .32 + Math.sin(q) * .22, -.13 + Math.cos(q) * .2], .012, STEEL); } });
/** weeds and small bushes at the foot of a wall */
const low = (F, lod, a, z, h, d, m, glass = 0x6a7478) => { F.box(a, z, 0, h, d - 8, d, m, 'u', 1, .85); F.box(a - .2, z + .2, h, h + .25, d - 8.2, d + .3, CONC, ''); if (!lod) for (let u = a + 1.2; u < z - 1.8; u += 3.4) F.wall(u, u + 1.3, 1, 2.3, d + .02, P(L.WINDOW, glass), 1, 1, [1, 1]); };

function grey(F, lod) { const W = 25.4; wall(F, lod, -W, W, 2.2, P(L.CONCRETE, 0xa9a69c)); low(F, lod, -19, -7, 3.6, -9, WHITE); low(F, lod, 3, 14, 3.2, -10, P(L.STAIN, 0xc9c4b6)); if (lod < 2) F.tube(-15, -13, 3.8, 5.2, .75, .75, 8, P(L.PANEL, 0xe6e7e4)); weeds(F, lod, [[-17, .7], [-6.5, .5], [2, .8], [11, .5], [21, .6]]); walk(F, lod, W);
  if (lod > 1) return; const G = F.sub(-6, 0, 1.75, TURN); for (const u of [-1.3, 1.2]) G.box(u, u + .1, 0, 3.9, -.12, -.02, STEEL, 'tu'); G.box(-1.65, 1.65, 2.3, 3.9, -.02, .02, P(L.PANEL, 0x1f6a4a), ''); if (!lod) G.board('way', -1.6, 2.7, 3.2, .02); }
function white(F, lod) { const W = 24.5; wall(F, lod, -W, W, 2.3, P(L.PLASTER, 0xc9c6bb)); green(F, lod, -W, W, 2.3, 1.7); weeds(F, lod, [[-20, .8], [-9, .6], [-1, .9], [8, .6], [18, .8]]); walk(F, lod, W); if (lod < 2) { F.box(-15.9, -14.3, 0, .35, 1.1, 2, CONC, 'u'); F.box(-15.7, -14.5, .35, 1.6, 1.2, 1.9, P(L.SHEET, 0x31443a), 'u'); } } // a green switch box on a block (1108)
/** the brown-cream garden wall with piers and sunk fields. At its south end a garden restaurant: striped awning, red letters, a red board on a pole */
const SAND = P(L.PLASTER, 0xc2ad88), SAND2 = P(L.PLASTER, 0xb99f78);
function cream(F, lod) {
  const W = 19.5; wall(F, lod, -W, 4.2, 2.5, SAND, { post: 3.6, pier: SAND2 }); green(F, lod, -W, 2.4, 2.5, 1); wall(F, lod, 14, W, 2.5, SAND, { post: 3.6, pier: SAND2 }); low(F, lod, 3, 15, 3.6, -5.4, P(L.STAIN, 0xd6c8a8)); walk(F, lod, W); weeds(F, lod, [[-12, .6], [-3, .5], [17, .7]]); if (lod > 1) return;
  for (let i = 0; i < 7; i++) { const a = 4.4 + i * 1.35, m = P(L.CLOTH, i % 2 ? 0xe9e4d6 : 0xa8242c); F.face([[a, 2.55, 1.5], [a + 1.35, 2.55, 1.5], [a + 1.35, 3.35, -2.4], [a, 3.35, -2.4]], m); F.face([[a, 3.34, -2.4], [a + 1.35, 3.34, -2.4], [a + 1.35, 2.54, 1.5], [a, 2.54, 1.5]], m, .6); if (!lod) F.box(a, a + 1.35, 2.3, 2.56, 1.47, 1.5, m, 'u'); }
  for (const u of [4.5, 9.1, 13.7]) F.box(u, u + .1, 0, 2.55, 1.3, 1.4, STEEL, 'tu'); F.box(6, 12.2, 3.7, 5, -5.3, -5.1, SAND2, 'b'); if (lod) return; F.board('food', 6.5, 3.75, 5, -5.08, 90); F.wall(7.6, 10.6, 0, 2.5, -5.36, P(L.OFFICE, 0xffffff, night(.9, 4))); F.box(16.1, 16.3, 0, 5.6, -1.3, -1.1, STEEL, 'tu'); F.box(14.7, 17.7, 5.6, 7, -1.32, -1.08, P(L.PANEL, 0xb0432f), 'u');
}
/** the stone gate house of an old garden: two roofs of stone, one above the other */
function gate(F, lod) {
  const W = 10.5, S = P(L.STONE, 0xb99d78), R = P(L.CONCRETE, 0xa38d6c); wall(F, lod, -W, -2, 2.6, SAND, { post: 3.4, pier: SAND2 }); wall(F, lod, 4.4, W, 2.6, SAND, { post: 3.4, pier: SAND2 }); F.box(-2, 4.4, 0, 3.5, -3.4, .25, S, 'u', 1, .8); F.box(-2.5, 4.9, 3.5, 3.8, -3.9, .8, R, ''); F.box(-1.2, 3.6, 3.8, 4.9, -2.8, -.3, S, 'u'); F.box(-1.7, 4.1, 4.9, 5.2, -3.3, .2, R, ''); walk(F, lod, W); weeds(F, lod, [[-6, .8], [7, .7]]); if (lod) return;
  F.wall(-.2, 2.6, 0, 2.7, .27, P(L.WOOD, 0x4e3626)); F.box(-.5, -.2, 0, 3, .25, .38, SAND2, 'bu'); F.box(2.6, 2.9, 0, 3, .25, .38, SAND2, 'bu'); F.box(-.5, 2.9, 2.7, 3, .25, .4, SAND2, 'b');
}
/** open ground under trees, a no parking sign that faces the riders who go south */
function grove(F, lod) {
  const W = 9.2; if (lod > 1) return; if (!lod) { F.paving(-W, W, -6, .9, EARTH, .03, 4); F.paving(-W, W, .9, 4.7, WALK, .04, 4); } weeds(F, lod, [[-7, .6], [-1, .7], [2.5, .5], [7.5, .8]]); const G = F.sub(-4.2, 0, 2.7, TURN); G.box(-.04, .04, 0, 2.9, -.04, .04, STEEL, 'tu'); if (lod) return;
  G.plain(() => { const ring = (r, d, m) => G.face(Array.from({ length: 14 }, (_, i) => [Math.cos(i / 14 * 6.283) * r, 2.9 + Math.sin(i / 14 * 6.283) * r, d]), m); ring(.42, .05, RED); ring(.33, .06, WHITE); G.wall(-.13, -.05, 2.68, 3.12, .07, DARK); G.wall(-.05, .12, 3.05, 3.12, .07, DARK); G.wall(-.05, .12, 2.88, 2.95, .07, DARK); G.wall(.07, .14, 2.9, 3.1, .07, DARK); G.face([[-.27, 3.1, .075], [-.22, 3.15, .075], [.27, 2.7, .075], [.22, 2.65, .075]].reverse(), RED); });
}
/** the brick corner: a dark sheet gate set back behind white and red road blocks, a red brick wall with piers, a white house with wire behind, a red snack stand */
function brick(F, lod) {
  const W = 6.2, B = P(L.BRICK, 0xa8866f); F.box(-1.2, W, 0, 2.9, -.3, 0, B, 'u', 1, .75); F.box(-1.4, -.6, 0, 3.4, -.6, .15, B, 'u', 1, .75); F.box(W - .8, W, 0, 3.4, -.6, .15, B, 'u', 1, .75); F.box(-W, -1.3, 0, 2.7, -1.4, -1.3, P(L.SHEET, 0x26282a), 'u', 1, .8); F.box(-1.6, W, 0, 6.4, -13, -5, WHITE, 'u', 1, .85); if (lod > 1) return; F.box(-1.8, W, 6.4, 6.7, -13.2, -4.8, CONC, ''); walk(F, lod, W);
  for (let i = 0; i < 4; i++) { const a = -5.8 + i * 1.3, m = i % 2 ? RED : WHITE; F.box(a, a + 1.2, 0, .32, .9, 1.5, m, 'u'); F.box(a, a + 1.2, .32, .85, 1.08, 1.32, m, 'u'); }
  F.box(3, 4.5, .35, 2, 1.8, 2.5, RED, 'b'); F.box(2.8, 4.7, 2, 2.12, 1.5, 2.8, RED, ''); if (lod) return; F.wall(3.1, 4.4, .95, 1.9, 2.51, P(L.GROCERY, 0xffffff, night(.5, 4))); for (const u of [3.2, 4.1]) F.box(u, u + .2, 0, .35, 2, 2.2, DARK, 'tu'); coil(F.sub(0, 0, 0), -.4, W - .9, 2.9); for (const v of [1, 3.6]) for (const u of [0, 3]) F.wall(u, u + 1.4, v + .4, v + 1.7, -4.98, P(L.WINDOW, 0x7d868c), 1, 1, [1, 1]);
}
/** the corner beside the old track: a low rubble wall, a rusty rail, a blue-green tin shed under a very large tree */
function corner(F, lod) { const W = 8, R = P(L.METAL, 0x7a5a44); F.box(-W, W, 0, .7, -.45, 0, P(L.STONE, 0xa89c88), 'u', 1, .75); F.box(-6, 4, 0, 3.8, -16, -11, P(L.SHEET, 0x3d8f92), 'u', 1, .85); if (lod) return; for (const v of [1, 1.5]) F.box(-W, W, v, v + .05, -.26, -.21, R, ''); for (let u = -W; u < W; u += 1.6) F.box(u, u + .06, .7, 1.6, -.27, -.2, R, 'tu'); walk(F, lod, W); }
/** the long wall of the railway land: grey brick, a coping, wire on top, dark trees behind */
const RAIL = P(L.BRICK, 0x9a978e), rail = (W, to = 4.7, start = -W) => (F, lod) => { wall(F, lod, -W, W, 2.2, RAIL, { post: 4.6, pier: P(L.CONCRETE, 0x96918a) }); if (to) green(F, lod, -W, W, 2.2, 1.9); if (!lod) coil(F, -W, W - .3, 2.3); if (to) walk(F, lod, W, to, start); };

// ---- the left side
/** the wall of the Al Ihsan Hospital: peeled cream plaster, a green roof for cars at the south end */
function ahsan(F, lod) {
  const W = 16.7, G = P(L.SHEET, 0x4f8f3c); wall(F, lod, -W, W, 2.4, P(L.PLASTER, 0xc6b998), { d: -6.6 }); if (!lod) F.paving(-W, W, -6.5, 4.6, P(L.CONCRETE, 0xada595), .03, 4); F.box(-16.4, -4.6, 2.75, 2.9, -6.4, -.6, G, ''); if (lod > 1) return; F.box(-16.4, -4.6, 2.45, 2.9, -.66, -.6, G, 'u'); for (const u of [-16.2, -10.6, -4.9]) F.box(u, u + .12, 0, 2.75, -.9, -.78, STEEL, 'tu'); if (!lod) weeds(F, lod, [[-1, .8], [5, .6], [12, .9]], -6.5);
}
/** the dusty yard before the station: a skip, old boards, a broken wall, one very large tree (l03) */
function yard(F, lod) {
  const W = 12.9, M = P(L.CONCRETE, 0x9b988e); F.box(-W, -3, 0, 1.6, -9.3, -9, P(L.STAIN, 0xbfae90), 'u', 1, .7); F.box(1, W, 0, 1.1, -9.3, -9, P(L.STAIN, 0xbfae90), 'u', 1, .7); if (lod > 1) return; if (!lod) F.paving(-W, W, -9, 4.8, EARTH, .03, 4);
  F.box(-1.2, 1.2, .25, 1.6, -2.6, -.9, M, 'u'); F.box(-1.35, 1.35, 1.6, 1.72, -2.75, -.75, M, ''); if (lod) return; for (const u of [-1, .7]) F.box(u, u + .3, 0, .25, -2.4, -1.1, DARK, 'tu'); F.board('rcb', -.75, .7, 1.5, -.89); for (let i = 0; i < 7; i++) F.box(-9 + i * .12, -6.6 + i * .2, i * .09, i * .09 + .08, -6.4 + (i % 3) * .15, -5.2 + (i % 2) * .2, P(L.WOOD, [0x8a6a4a, 0xa08058, 0x6f573f][i % 3]), 'u');
}
/** a low brick wall with trees behind and loose stones before it (1283, 1307) */
function lowBrick(F, lod) { const W = 12.5; wall(F, lod, -W, W, 1.5, P(L.BRICK, 0xa8765c), { d: -2.6 }); if (lod) return; F.paving(-W, W, -2.6, 4.6, EARTH, .03, 4); for (const [u, d, r] of [[-9, -1.6, .5], [-8, -1.1, .35], [-7.1, -1.7, .45], [5.4, -1.5, .4]]) F.tube(u, d, 0, r * .9, r, r * .55, 6, P(L.STONE, 0xb4a893)); }

/** a place whose front line is the wall, though things stand up to `ahead` metres before it: the front line moves to them and all else back by the same length */
export const fore = (ahead, o) => {
  const a = o.at.heading * Math.PI / 180, box = b => [b[0], b[1], b[2] - ahead, b[3] - ahead], back = q => ({ ...q, d: q.d - ahead }), shift = F => { const f = F.sub(0, 0, -ahead); f.land = F.land; return f; };
  return { ...o, at: { x: +(o.at.x + Math.sin(a) * ahead).toFixed(2), z: +(o.at.z - Math.cos(a) * ahead).toFixed(2), heading: o.at.heading }, size: [o.size[0], o.size[1] + ahead, o.size[2]], near: F => o.near(shift(F)), middle: F => o.middle(shift(F)), far: F => o.far(shift(F)),
    solid: o.solid.map(q => ({ ...q, box: box(q.box) })), room: o.room.map(box), trees: (o.trees ?? []).map(back), things: (o.things ?? []).map(back), people: (o.people ?? []).map(back), lights: (o.lights ?? []).map(back) };
};
const BUSH = (w, v, h) => ({ box: [-w / 2, w / 2, -3.9, -.3], y0: v - .6, y1: v + h + .3 }), block = (w, h, d0 = -.45, d1 = .5) => ({ box: [-w / 2, w / 2, d0, d1], y0: 0, y1: h }), at = (x, z, heading) => ({ x, z, heading });
export default [
  fore(4.8, { id: 'eastGrey', at: at(-371.9, 237.2, 313), size: [50.8, 18.4, 5.4], signs: { way: sg('Motorway', '#1f6a4a', '#ffffff', '#ffffff', 'موٹروے') }, ...forms(grey), solid: [block(50.8, 2.4), { box: [-19.3, -6.7, -17.3, -8.6], y0: 0, y1: 5.3 }, { box: [2.7, 14.3, -18.3, -9.6], y0: 0, y1: 3.6 }, { box: [-6.2, -5.8, .4, 2.85], y0: 0, y1: 4 }, { box: [-6.2, -5.8, 0, 3.5], y0: 2.25, y1: 4 }], room: [[-25.4, 25.4, -19, 4.7]], trees: [T(0, -22, -5.4, .95), T(1, -1.5, -5.2, .95), T(0, 19.5, -5.6, 1.15)] }),
  fore(4.8, { id: 'eastWhite', at: at(-337.2, 200, 313.2), size: [49, 10, 4.4], signs: {}, ...forms(white), solid: [block(49, 2.5), BUSH(49, 2.3, 1.7), { box: [-16, -14.2, 1, 2.1], y0: 0, y1: 1.7 }], room: [[-24.5, 24.5, -14, 4.7]], trees: [T(0, -19, -3.6, 1.28), T(5, -7.2, -3.8, 1.25), T(0, 4.4, -3.6, 1.28), T(5, 16.2, -3.8, 1.25)] }), // 1062 to 1108: the crowns hang over the wall
  fore(4.8, { id: 'eastCream', at: at(-306.3, 167.2, 313.2), size: [39, 14, 7.1], signs: { food: sg('Garden Grill', '#b99f78', '#a01c22', '#a01c22', 'گارڈن گرل') }, ...forms(cream), solid: [{ box: [-19.5, 4.2, -.45, .5], y0: 0, y1: 2.7 }, { box: [14, 19.5, -.45, .5], y0: 0, y1: 2.7 }, { box: [2.7, 15.3, -13.7, -5], y0: 0, y1: 5.1 }, { box: [-19.5, 2.6, -3.7, -.4], y0: 1.8, y1: 3.8 }, { box: [4.3, 13.9, -2.4, 1.52], y0: 2.2, y1: 3.4 }, { box: [14.6, 17.8, -1.4, -1], y0: 5.4, y1: 7.1 }], room: [[-19.5, 19.5, -15, 4.7]], lights: [{ u: 9, d: -1, colour: 0xffd9a0, power: .9, radius: 8 }], trees: [T(5, -14.2, -4.6, 1.2), T(0, -3.2, -5, 1.2)] }),
  fore(4.8, { id: 'eastGate', at: at(-285.1, 144.6, 313.4), size: [21, 5, 5.3], signs: {}, ...forms(gate), solid: [block(21, 2.8), { box: [-2.5, 4.9, -3.9, .8], y0: 0, y1: 5.2 }], room: [[-10.5, 10.5, -14, 4.7]], trees: [T(5, -6.8, -6.6, .85), T(1, 8.2, -5, .7)] }),
  fore(4.8, { id: 'eastGrove', at: at(-270.9, 129.5, 313.4), size: [18.4, 7, 3.4], signs: {}, ...forms(grove), solid: [{ box: [-4.4, -4, 2.5, 2.9], y0: 0, y1: 3.4 }, { box: [-4.4, -4, 2.2, 3.2], y0: 2.3, y1: 3.4 }, ...[[-7, .6], [-1, .7], [2.5, .5], [7.5, .8]].map(([u, r]) => ({ box: [u - r - .9, u + r + .9, -.6, .7], y0: 0, y1: r * 1.6 }))], room: [[-9.2, 9.2, -13, 4.7]], trees: [T(0, -4.6, -3.4, 1.05), T(5, 4.7, -4, 1)] }),
  fore(4.8, { id: 'eastBrick', at: at(-246.9, 104, 313.6), size: [12.4, 13.2, 6.7], signs: {}, ...forms(brick), solid: [{ box: [-1.4, 6.2, -.6, .15], y0: 0, y1: 3.5 }, { box: [-6.2, -1.3, -1.5, -1.2], y0: 0, y1: 2.8 }, { box: [-1.8, 6.2, -13.2, -4.8], y0: 0, y1: 6.7 }, { box: [-5.9, -.6, .8, 1.6], y0: 0, y1: .9 }, { box: [2.8, 4.7, 1.5, 2.8], y0: 0, y1: 2.2 }], room: [[-6.2, 6.2, -13.4, 4.7]], people: [{ kind: 'man', pose: 'stand', u: 5.4, d: 2.2, look: 270 }] }),
  fore(4.8, { id: 'eastCorner', at: at(-231.5, 88, 313.9), size: [16, 16, 4], signs: {}, ...forms(corner), solid: [block(16, 1.6, -.45, 0), { box: [-6, 4, -16, -11], y0: 0, y1: 3.9 }], room: [[-8, 8, -16.2, 4.7]], trees: [T(8, -.5, -5.2, 1.22)] }),
  fore(4.8, { id: 'eastRailA', at: at(-221.8, 78.5, 313.7), size: [10, 8, 4.5], signs: {}, ...forms(rail(5)), solid: [block(10, 2.8), BUSH(10, 2.2, 1.9)], room: [[-5, 5, -12, 4.7]], trees: [T(0, 0, -6, 1.05)] }),
  // Stop the raised walk before Marir Choke (231307805). The wall continues behind the junction.
  fore(4.8, { id: 'eastRailB', at: at(-210, 65.4, 312.9), size: [24.6, 8, 4.5], signs: {}, ...forms(rail(12.3, 4.7, -4)), solid: [block(24.6, 2.8), BUSH(24.6, 2.2, 1.9)], room: [[-12.3, 12.3, -12, 4.7]], trees: [T(5, -7, -6.4, 1.2), T(0, 4.6, -6.4, 1.25)] }),
  fore(.5, { id: 'eastRailC', at: at(-177.3, 37.1, 313.5), size: [18.4, 8, 4.5], signs: {}, ...forms(rail(9.2, 0)), solid: [block(18.4, 2.8)], room: [[-9.2, 9.2, -10, .5]], trees: [T(0, -4.4, -6.2, .95)] }),
  fore(4.7, { id: 'ahsanWall', at: at(-319.5, 137.5, 133.9), size: [33.4, 7, 2.95], signs: {}, ...forms(ahsan), solid: [{ box: [-16.7, 16.7, -7, -6.1], y0: 0, y1: 2.6 }, { box: [-16.5, -4.5, -6.5, -.55], y0: 2.4, y1: 2.95 }], room: [[-16.7, 16.7, -13, 4.6]], things: [{ t: 'car', u: -13.4, d: -3.4, turn: 90 }, { t: 'car', u: -8, d: -3.4, turn: 90 }], trees: [T(5, 1.4, -11, 1.15), T(0, 11.4, -11, 1.2)] }),
  fore(4.8, { id: 'dustyYard', at: at(-249.2, 64, 133.9), size: [25.8, 9.4, 1.8], signs: { rcb: sg('RCB', '#9b988e', '#2b2d2c', '#2b2d2c', '', 2) }, ...forms(yard), solid: [{ box: [-12.9, -3, -9.4, -8.9], y0: 0, y1: 1.7 }, { box: [1, 12.9, -9.4, -8.9], y0: 0, y1: 1.2 }, { box: [-1.4, 1.4, -2.8, -.7], y0: 0, y1: 1.75 }, { box: [-9.1, -5.2, -6.6, -4.7], y0: 0, y1: .8 }], room: [[-12.9, 12.9, -13, 4.8]], trees: [T(8, 7, -5.4, 1.1), T(1, -8.6, -12, .9)] }),
  fore(4.7, { id: 'lowBrick', at: at(-205.1, 17.2, 132.6), size: [25, 12, 1.7], signs: {}, ...forms(lowBrick), solid: [{ box: [-12.5, 12.5, -3, -2.5], y0: 0, y1: 1.7 }, { box: [-9.5, -6.6, -2.2, -.7], y0: 0, y1: .5 }, { box: [5, 5.8, -1.9, -1.1], y0: 0, y1: .4 }], room: [[-12.5, 12.5, -18, 4.6]], trees: [T(0, -6.4, -7.6, 1.15), T(5, 4.4, -7.8, 1.1)] }),
];
