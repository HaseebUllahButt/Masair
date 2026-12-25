// Gold Point, north 4050, right: silver panels, dark bands of glass, a waving roof edge. Outline from OpenStreetMap, shape from a street picture of August 2026.
import { L, mat, night, lit, ribbon, shelf, arc, round, shops, WHITE } from './parts.js';
const PANEL = mat(L.PANEL, 0xb7bcc0), GLASS = 0x2c3a5c, GREY = mat(L.CONCRETE, 0xaaaba8), DARK = mat(L.METAL, 0x1f2226), LOW = 4.6, TOP = 14.4;
const blocks = [[-56, -20], [-16.5, 17], [20.5, 44]]; // three big blocks with narrow joints; the last one turns round the north corner
function build(F, lod) {
  const back = -26, R = 5, n = lod > 1 ? 2 : lod ? 5 : 12, Cd = -R - .4, corner = arc(45, Cd, R, 90, 4, n); void 0;
  const W = mat(L.PLASTER, 0xb9b9b4); F.box(-56, 24, 0, TOP - .4, back, -4.2, W, 'u', 1, .8); F.box(24, 35, 0, TOP - .4, -18.2, -4.2, W, 'u', 1, .8); F.box(35, 45, 0, TOP - .4, -11, -4.2, W, 'u', 1, .8); F.box(45, corner.at(-1)[0], 0, TOP - .4, -7.6, Cd, W, 'u', 1, .8); // the ground behind is cut off by a lane
  for (const [i, [a, b]] of blocks.entries()) { const e = i === 2 ? 45 : b; const P = [[a, -.4], [e, -.4]];
    for (const [v0, v1, m] of [[LOW, 6.6, 0], [6.6, 8.6, 1], [8.6, 10.2, 0], [10.2, 12.6, 1], [12.6, TOP, 0]]) { if (!m) { F.box(a, e, v0, v1, -4.2, -.4, PANEL, lod > 1 ? 'bu' : 'b'); continue; } const k = lod ? 1 : Math.round((e - a - 2.4) / 2.4), w = (e - a - 2.4) / k; F.box(a, a + 1.2, v0, v1, -4.2, -.4, PANEL, 'btu'); F.box(e - 1.2, e, v0, v1, -4.2, -.4, PANEL, 'btu'); for (let j = 0; j < k; j++) { F.wall(a + 1.2 + j * w, a + 1.2 + (j + 1) * w, v0, v1, -.62, mat(L.OFFICE, GLASS, lit(j + i * 20, v0, .4))); if (!lod && j) F.box(a + 1.2 + j * w - .04, a + 1.2 + j * w + .04, v0, v1, -.62, -.52, DARK, 'btu'); } }
    if (lod < 2) { const s = lod ? 6 : 14, W = Array.from({ length: s + 1 }, (_, j) => { const u = a + (e - a) * j / s; return [u, TOP + .75 + .55 * Math.sin((u + 56) / 9 * 1.35)]; }); for (let j = 0; j < s; j++) { const [p, x] = W[j], [q, y] = W[j + 1]; F.face([[p, TOP, -.2], [q, TOP, -.2], [q, y, -.2], [p, x, -.2]], mat(L.PANEL, 0xdfe2e2)); F.face([[p, x, -.2], [q, y, -.2], [q, y, -2.6], [p, x, -2.6]], GREY); } } void P; }
  for (const [v0, v1, m] of [[LOW, 6.6, 0], [6.6, 8.6, 1], [8.6, 10.2, 0], [10.2, 12.6, 1], [12.6, TOP + .7, 0]]) ribbon(F, corner, v0, v1, m ? j => (j > 1 && j < n - 2 ? mat(L.OFFICE, GLASS, lit(j, v0 + 9, .5)) : PANEL) : PANEL); shelf(F, corner, Cd, TOP + .7, GREY);
  if (lod > 1) { F.wall(-56, 45, 0, LOW, -4.1, mat(L.FARSHOP, 0xe8e6e0, 40)); return; }
  shelf(F, [[-56, -.4], [45, -.4]], -4.2, LOW, mat(L.PANEL, 0xb4b6b6, night(.35, 4)), true); shelf(F, corner, Cd, LOW, mat(L.PANEL, 0xb4b6b6, night(.35, 4)), true);
  // the open walk below: round pillars, shops with gold and shoes and glass
  F.box(-56, 45, 0, .45, -4.2, -.3, mat(L.STONE, 0xb6b1a6), 'bu', 1, .7); shops(F, -56, 45, .45, 3.3, 4.25, -4.15, -2.5, [L.GOLD, L.CLOTHES, 0, L.SHOES, L.ROLLS, L.PHONES, L.GOLD, L.CLOTHES, L.MEDS, L.GOLD, 0, L.SHOES, L.CLOTHES, L.POSTERS, L.ROLLS, L.GOLD, L.PHONES, 0, L.CLOTHES, L.SHOES], [0x1d1b1a, 0x4a1d20, 0x232b40, 0x8a6a2a, 0x2a2623], { lod, seed: 2 }); if (!lod) for (const u of [-47.4, -14.6, 18.2, 36]) F.box(u - 2, u + 2, 0, .22, -.3, -.02, mat(L.STONE, 0xaaa498), 'bu');
  for (let i = 0; i <= 12; i++) round(F, -55.2 + i * 8.2, -.95, [[.36, .45], [.36, LOW]], lod ? 8 : 16, PANEL);
  F.board('name', -36.4, LOW + .35, 6.4, -.38, 90); F.board('name', 25, LOW + .35, 6.4, -.38, 90); F.board('ur', -2.8, LOW + .35, 6.2, -.38, 90);
  if (lod) return; F.fine(() => F.plain(() => { for (const v of [5.3, 5.95, 9.1, 9.65, 13.2, 13.8]) { F.box(-56, 45, v - .015, v + .015, -.4, -.385, mat(L.METAL, 0x8f9496), 'blr'); ribbon(F, corner.map(([u, d]) => [45 + (u - 45) * 1.002, Cd + (d - Cd) * 1.002]), v - .015, v + .015, mat(L.METAL, 0x8f9496)); } for (let u = -54; u < 45; u += 2) F.box(u - .015, u + .015, 8.6, 10.2, -.4, -.385, mat(L.METAL, 0x8f9496), 'btu'); }));
  for (const [u, d] of [[-40, -12], [-22, -16], [2, -11], [27, -11]]) { F.box(u, u + 3, TOP - .4, TOP + 1.5, d - 2.4, d, mat(L.SHEET, 0xb9bcba), 'u'); } F.box(8, 14, TOP - .4, TOP + 2.8, -22, -15, mat(L.PLASTER, 0xc3c0b6), 'u');
}
export default {
  id: 'goldPoint', at: { x: 277.7, z: -2620.8, heading: 300 }, size: [112.6, 26.2, 17.4],
  signs: { name: { en: 'Gold Point', ur: '', bg: '#c3c7c9', fg: '#1d2023', c2: '#1d2023', shape: 4 }, ur: { en: 'Gold Point Mall', ur: 'گولڈ پوائنٹ', bg: '#1d1b1a', fg: '#e6b84a', c2: '#e6b84a', shape: 4 } },
  solid: [{ box: [-56.2, 24.2, -26.1, 0], y0: 0, y1: 17.4 }, { box: [24.2, 35.2, -18.4, 0], y0: 0, y1: 16.2 }, { box: [35.2, 45.2, -11.2, 0], y0: 0, y1: 16.2 }, { box: [45.2, 50.2, -7.8, -.2], y0: 0, y1: 16.2 }],
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); }, owns: ['g3a2-ia-9e'],
  lights: [-48, -34, -20, -6, 8, 22, 36, 46].map(u => ({ u, v: 0, d: 1, colour: 0xfff0d8, power: .8, radius: 9 })),
};
