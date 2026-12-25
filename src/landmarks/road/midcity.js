// Mid City Mall at Rehmanabad, north 5490, left. Place from OpenStreetMap, shape from pictures of February and April 2022.
import { L, mat, night, lit, ribbon, shelf, arc, windows, WHITE } from './parts.js';
const PANEL = mat(L.PANEL, 0xe6e7e4), TEAL = 0x74bdb8, RED = mat(L.METAL, 0xb52a35, 40), GREY = mat(L.CONCRETE, 0xb3b2ac), DARK = mat(L.METAL, 0x26292b), GOLD = mat(L.METAL, 0xd8a22c), GREEN = mat(L.METAL, 0x2f9a3c, 60);
const LOW = 5.2, TOP = 18.4, R = 7;
function build(F, lod) {
  const n = lod > 1 ? 3 : lod ? 5 : 12, C = [10, -R - .5], P = arc(C[0], C[1], R, 90, 2, n), back = -30, end = P[P.length - 1][0];
  F.box(-17, 10, 0, TOP, back, -4.4, mat(L.PLASTER, 0xd2d2cb), lod > 1 ? 'u' : 'u', 1, .8); F.box(10, end, 0, TOP, back, C[1], mat(L.PLASTER, 0xd2d2cb), 'u', 1, .8);
  // left half: tall teal glass; right: white panels that turn round the corner
  const fl = lod > 1 ? 1 : 4, h = (TOP - 1.2 - LOW) / fl, bays = lod ? 1 : 9; for (let k = 0; k < fl; k++) for (let i = 0; i < bays; i++) F.wall(-16.6 + i * 15.6 / bays, -16.6 + (i + 1) * 15.6 / bays, LOW + k * h, LOW + (k + 1) * h, -.55, mat(L.OFFICE, TEAL, lit(i, k + 11, .5)));
  F.box(-17, -16.6, LOW, TOP, -4.4, -.45, PANEL, 'bu'); F.box(-17, 10, TOP - 1.2, TOP, -4.4, -.45, PANEL, 'bu'); F.box(-1, 10, LOW, TOP - 1.2, -4.4, -.5, PANEL, 'bu'); if (lod < 2) shelf(F, [[-17, -.5], [10, -.5]], -4.4, LOW, mat(L.PANEL, 0xb9b8b0, night(.3, 4)), true);
  ribbon(F, P, LOW, TOP, PANEL); shelf(F, P, C[1], TOP, GREY); if (lod < 2) { shelf(F, P, C[1], LOW, mat(L.PANEL, 0xb9b8b0, night(.3, 4)), true); ribbon(F, P.map(([u, d]) => [C[0] + (u - C[0]) * 1.02, C[1] + (d - C[1]) * 1.02]), TOP - .1, TOP + .5, RED); } F.box(-17.1, 10, TOP, TOP + .5, -4.4, -.35, RED, 'bu');
  if (lod > 1) { F.wall(-17, 10, 0, LOW, -4.3, mat(L.FARSHOP, 0xffffff, 40)); return; }
  const w = 27 / 6; for (let i = 0; i < 6; i++) { F.wall(-17 + i * w + .2, -17 + (i + 1) * w - .2, .9, 3.9, -4.35, mat([L.CLOTHES, L.SHOES, L.PHONES, L.CLOTHES, L.POSTERS, L.SHUTTER][i], 0xffffff, i < 5 ? 95 : 0)); F.wall(-17 + i * w, -17 + (i + 1) * w, 3.9, LOW, -4.34, mat(L.METAL, [0x1f8fb0, 0x23315e, 0xb52a35, 0x2f9a3c][i % 4], 60)); }
  F.box(-17, 10, 0, .9, -4.4, -.6, mat(L.STONE, 0xb4aea2), 'bu', 1, .7); for (const u of [-16.2, -9, -1.6, 5.5]) F.tube(u, -1.2, .9, LOW, .42, .42, lod ? 6 : 12, u === -1.6 ? GOLD : PANEL, false);
  F.box(1.5, 9.5, 3.7, LOW + .5, -1.6, -.35, GREEN, 'b'); F.wall(2, 9.2, .9, 3.7, -1.55, mat(L.SHUTTER, 0x3aa045)); F.board('green', 2.9, 3.95, 5, -.34, 80); F.board('mall', 1.2, TOP - 2.5, 7.6, -.42, 90); if (!lod) F.board('left', -14.5, TOP - 1.17, 4.4, -.44, 60); F.box(3.4, 6.4, 9.6, 12.6, -.55, -.44, mat(L.OFFICE, 0x5a7f86), 'b');
  if (lod) return; for (let i = 0; i < 4; i++) F.box(-16, -2.4, 0, .9 - i * .22, -.6 + i * .16, -.44 + i * .16, mat(L.STONE, i % 2 ? 0xa7a195 : 0xb4aea2), 'bu');
  F.fine(() => F.plain(() => { for (let k = 1; k < 12; k++) { const v = LOW + k * (TOP - LOW) / 12; ribbon(F, P.map(([u, d]) => [u, d + .012]), v - .02, v + .02, mat(L.METAL, 0xa9aba7)); F.box(-1, 10, v - .02, v + .02, -.5, -.48, mat(L.METAL, 0xa9aba7), 'blr'); } for (let i = 1; i < 9; i++) F.box(-16.6 + i * 15.6 / 9 - .05, -16.6 + i * 15.6 / 9 + .05, LOW, TOP - 1.2, -.55, -.47, mat(L.METAL, 0xdfe4e2), 'btu'); F.box(-15.8, 9.5, 1.85, 1.92, -.66, -.6, mat(L.METAL, 0xc4c8c8), ''); }));
  const G = F.sub(end, 0, (back + C[1]) / 2, -Math.PI / 2); windows(G, -10, 10, 6.4, 8.2, .02, 5, mat(L.WINDOW, 0xffffff), { sill: GREY }); windows(G, -10, 10, 11, 12.8, .02, 5, mat(L.WINDOW, 0xffffff), { sill: GREY });
  F.box(-10, -4, TOP, TOP + 2.8, -22, -14, mat(L.PLASTER, 0xcfccc0), 'u'); void DARK;
}
export default {
  id: 'midCity', at: { x: 826.6, z: -3882.5, heading: 108.4 }, size: [34.6, 30.2, 21.3],
  signs: { mall: { en: 'Mid City Mall', ur: '', bg: '#e4e5e2', fg: '#a8781c', c2: '#a8781c', shape: 4 }, green: { en: 'Mid City', ur: 'مڈ سٹی مال', bg: '#2f9a3c', fg: '#ffffff', c2: '#ffffff', shape: 4 }, left: { en: 'Rehmanabad', ur: 'رحمٰن آباد', bg: '#e4e5e2', fg: '#1f6b8f', c2: '#1f6b8f', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); }, owns: ['n1ycxdad'],
  lights: [-12, -3, 6].map(u => ({ u, v: 0, d: 1.5, colour: 0xfff0d8, power: 1, radius: 10 })),
};
