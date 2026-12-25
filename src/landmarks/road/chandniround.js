// Chandni Chowk, north 5085, left, north corner of 4th Road (the way to Commercial Market): the worn house with the round corner and the bay windows, a pink advert on its roof, juice and broast shops below; the low house with the big yellow Fun House board beside it.
// Sizes are measured in street pictures of August 2026. Backs, side walls and the adverts are our own.
import { L, mat, night, ribbon, shelf, sideOf, sideWall, mast, windows } from './parts.js';
const WALL = mat(L.CONCRETE, 0xa89a82), SLAB = mat(L.CONCRETE, 0x8d8371), GLASS = mat(L.OFFICE, 0x5d6a70, night(.45, 1)), FRAME = mat(L.METAL, 0x2b2b2b), PLUM = mat(L.METAL, 0x3a1c2c, 60), RED = mat(L.METAL, 0x8f2026, 60), STEEL = mat(L.METAL, 0x6a655e), PINK = mat(L.METAL, 0xd42a8a, 70), GREY = mat(L.CONCRETE, 0x9a978f), YEL = mat(L.METAL, 0xdcc72c, 60), ROOM = mat(L.PLASTER, 0xa79d8e);
const O = [[-13.9, -9], [-13.8, -5.6], [-12.9, -3.4], [-11.1, -1.9], [-8.6, -1.2], [-5, -.9], [3.1, -1]], BODY = [...O, [3.3, -9.2], [-13.6, -9.2]], out = k => O.map(([u, d], i) => [u - (i < 3 ? k : 0), d + (i > 1 ? k : 0)]);
function bay(F, u, d, w, v0, v1, turn, lod) { // a window that stands out, with slanted sides
  const G = F.sub(u, 0, d, turn), P = [[-w, 0], [-w * .72, .55], [w * .72, .55], [w, 0]]; ribbon(G, P, v0, v1, GLASS); if (lod > 1) return; shelf(G, P, -.1, v0, SLAB, true); shelf(G, P, -.1, v1, SLAB); ribbon(G, P, v0 - .22, v0, WALL); ribbon(G, P, v1, v1 + .18, WALL);
  if (!lod) G.fine(() => { for (const [x, z] of [...P, [0, .55]]) G.box(x - .04, x + .04, v0, v1, z - .02, z + .05, FRAME, 'btu'); G.box(-w * .72, w * .72, v0 + 1.35, v0 + 1.41, .55, .6, FRAME, 'b'); });
}
function corner(F, lod) {
  F.prism(BODY, 3.5, 12, WALL); F.prism(BODY.map(([u, d]) => [u < 3 && d > -6 ? u + .3 : u, d > -6 ? d - .9 : d]), 0, 3.5, ROOM, { top: null }); for (const v of lod > 1 ? [12] : [7.6, 11.9]) { const P = out(.38); ribbon(F, P, v, v + .3, SLAB); shelf(F, P, -9, v + .3, SLAB); shelf(F, P, -9, v, SLAB, true); }
  for (const [u, d, t] of [[-11.9, -2.7, -.72], [-7.3, -1.1, -.08], [-3, -1, 0], [1, -1, 0]]) for (const v of [5, 8.7]) bay(F, u, d, 1.35, v, v + 2.1, -t, lod);
  if (lod > 1) { ribbon(F, out(.25), 3.4, 4.6, PLUM); board(F, 2); return; }
  ribbon(F, out(.25), 3.35, 4.65, i => i < 3 ? RED : PLUM); shelf(F, out(.25), -4, 3.35, SLAB, true); shelf(F, out(.25), -4, 4.65, SLAB); F.board('juice', -8, 3.42, 4.5, -.7, 60); F.board('travel', -2.7, 3.42, 4.5, -.7, 60); const [K, k] = sideOf(F, [-12.9, -3.4], [-11.1, -1.9]); K.board('broast', -k - .3, 3.45, 2.8, .26, 65);
  for (let i = 0; i < 4; i++) { const a = -8.4 + i * 2.85, open = i < 2; F.box(a - .12, a + .12, 0, 3.4, -5, -1, WALL, 'btu', 1, .8); F.wall(a + .12, a + 2.73, .1, 3, open ? -4 : -1.3, mat(open ? L.KITCHEN : L.SHUTTER, open ? 0xffffff : 0x9a9c98, open ? night(.22, 4) : 0), .8); if (open && !lod) F.box(a + .5, a + 2.3, 0, 1, -2, -1.4, mat(L.PANEL, 0xb8b4a8), 'b'); } if (!lod) for (let i = 0; i < 14; i++) F.face([[-8.3 + i * .38, 2.75, 0], [-7.92 + i * .38, 2.75, 0], [-7.92 + i * .38, 3.3, -.8], [-8.3 + i * .38, 3.3, -.8]], mat(L.CLOTH, i % 2 ? 0xdedccf : 0x4d8a5c));
  const [Q, q] = sideOf(F, [-13.6, -7.5], [-13, -3.5]); Q.wall(-q, q, .1, 3, -.6, mat(L.KITCHEN, 0xffffff, night(.22, 1)), .8);
  F.box(-7.6, -4.7, 10.95, 11.8, -.9, -.4, mat(L.PANEL, 0x9aa8a4), 'b'); F.board('house', -7.5, 11.02, 2.8, -.45, 0); F.box(-7.7, -5.2, 7.55, 8.2, -.4, -.3, mat(L.METAL, 0xb99a2a, 40), 'b'); F.box(-.4, 2.6, 7.35, 8.1, -.4, -.3, mat(L.PANEL, 0xd3d3cb), 'b'); F.box(-1, 2.8, 11.9, 12.7, -1.2, -1.05, mat(L.PANEL, 0xc4cbc6), 'b'); board(F, lod);
  const [E, e] = sideOf(F, [3.2, -1], [3.3, -9.2]); sideWall(E, e, 12, 3, 0x8f8675, lod, { seed: 4 });
}
function board(F, lod) { const m = STEEL; for (const u of lod > 1 ? [-10, -1] : [-11, -7.7, -4.3, -1]) { F.box(u - .08, u + .08, 12, 17.6, -2.7, -2.54, m, 'u'); if (!lod) F.bar([u, 12.2, -5.4], [u, 16.4, -2.7], .05, m); } F.box(-11.8, -.3, 14, 17.7, -2.5, -2.35, PINK, ''); if (lod < 2) { F.board('shampoo', -11.4, 14.2, 6.4, -2.4, 70); F.box(-4.6, -.7, 14.3, 17.4, -2.35, -2.32, mat(L.METAL, 0xe58abb, 70), 'b'); } }
function fun(F, lod) { // the low house set back, with its board on top
  F.box(3.6, 13.6, 0, 5.2, -11.8, -5.2, GREY, '', 1, .85); F.box(3.4, 13.8, 5.2, 5.4, -11.8, -4.6, SLAB, ''); if (lod < 2) { F.wall(4.2, 12.6, .2, 2.9, -5.17, mat(L.SHUTTER, 0x7d7a74), .8); windows(F, 4, 13.2, 3.4, 4.8, -5.16, 4, GLASS, { gap: .2 }); }
  F.box(3.7, 13.4, 5.7, 10.6, -5, -4.75, YEL, ''); if (lod < 2) { F.box(3.7, 13.4, 5.75, 6.8, -4.75, -4.7, mat(L.METAL, 0xb5202c, 60), 'b'); F.board('fun', 3.9, 7, 6.6, -4.8, 65); F.board('down', 5.2, 5.8, 3.8, -4.76, 60); for (let i = 0; i < 4; i++) F.box(10.7 + (i % 2) * 1.35, 11.9 + (i % 2) * 1.35, 7 + (i >> 1) * 1.8, 8.6 + (i >> 1) * 1.8, -4.75, -4.72, mat(L.METAL, [0x3f6f8a, 0xc44a3a, 0x5a8a3c, 0x7a5a9a][i], 50), 'b'); for (const u of [4.6, 8.6, 12.6]) F.box(u - .07, u + .07, 5.4, 10.6, -5.3, -5.14, STEEL, 'u'); }
}
export default {
  id: 'chandniRound', at: { x: 677.3, z: -3507.9, heading: 185 }, size: [28.6, 12.2, 17.8],
  signs: { juice: { en: 'ICE CREAM & SHAKES', ur: 'فالودہ آئس کریم', bg: '#3a1c2c', fg: '#ffffff', c2: '#ffd23f', shape: 4 }, travel: { en: 'TRAVEL SERVICES', ur: '', bg: '#2a1a20', fg: '#ffffff', c2: '#e8a04a', shape: 4 }, broast: { en: 'BROAST', ur: 'بروسٹ', bg: '#8f2026', fg: '#ffd23f', c2: '#ffffff', shape: 2 }, house: { en: 'TRADING HOUSE', ur: '', bg: '#b9c6c0', fg: '#27484a', c2: '#27484a', shape: 4 }, shampoo: { en: 'SHAMPOO', ur: 'شیمپو', bg: '#d42a8a', fg: '#ffffff', c2: '#ffffff', shape: 2 }, fun: { en: 'FUN HOUSE', ur: 'فن ہاؤس', bg: '#dcc72c', fg: '#b5202c', c2: '#2a6a3a', shape: 2 }, down: { en: 'BASEMENT PLAZA', ur: '', bg: '#b5202c', fg: '#ffffff', c2: '#ffffff', shape: 4 } },
  near(F) { corner(F, 0); fun(F, 0); }, middle(F) { corner(F, 1); fun(F, 1); }, far(F) { corner(F, 2); fun(F, 2); },
  solid: [{ box: [-14.1, 3.5, -9.25, 0], y1: 17.8 }, { box: [3.4, 14.2, -12, -4.4], y1: 10.8 }],
  room: [[-14, 14, 0, 26]], things: [{ t: 'chai', u: -9.6, d: 1.3, turn: 0 }, { t: 'bike', u: -4, d: 1.1, turn: 70 }, { t: 'bike', u: -3, d: 1.1, turn: 78 }],
  people: [{ kind: 'man', pose: 'talk', u: -6.8, d: 1, look: 180 }, { kind: 'girl', pose: 'stand', u: -6, d: .9, look: 200 }],
  lights: [{ u: -5.8, v: 0, d: -.2, colour: 0xfff0d8, power: .85, radius: 9 }],
};
