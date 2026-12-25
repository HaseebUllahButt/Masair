// Midway Centrum on the corner of 6th Road, north 6230, left: white panels and the great half round window. Outline from OpenStreetMap, shape from pictures of 2016 and August 2021.
import { L, mat, night, lit, ribbon, shelf, arc, windows, shops, round, WHITE } from './parts.js';
const PANEL = mat(L.PANEL, 0xe9e9e5), GREY = mat(L.CONCRETE, 0xb0aea6), DARK = mat(L.METAL, 0x23282a), STEEL = mat(L.METAL, 0x9aa2a2), LOW = 4.9, TOP = 13.2, HI = 17.2;
/** the big half round window, bent round the corner: columns of panes under an arch */
function eye(F, lod) {
  const n = lod > 1 ? 6 : lod ? 9 : 14, R = 13, a0 = 128, a1 = 12, C = [18.5, -13.9], A = arc(C[0], C[1], R, a0, a1, n), sill = 7.3, crown = 15.6, at = i => { const x = Math.abs(i / n * 2 - 1); return x > .86 ? sill : sill + (crown - sill) * Math.sqrt(1 - (x / .86) ** 2); };
  for (let i = 0; i < n; i++) { const [p, q] = [A[i], A[i + 1]], y0 = at(i), y1 = at(i + 1), f = (P, m, ao = 1) => F.face(P, m, ao); f([[p[0], LOW, p[1]], [q[0], LOW, q[1]], [q[0], sill, q[1]], [p[0], sill, p[1]]], PANEL); f([[p[0], y0, p[1]], [q[0], y1, q[1]], [q[0], HI, q[1]], [p[0], HI, p[1]]], PANEL);
    const inn = ([u, d], k = .972) => [C[0] + (u - C[0]) * k, C[1] + (d - C[1]) * k], a = inn(p), b = inn(q); if (y0 > sill || y1 > sill) { f([[a[0], sill, a[1]], [b[0], sill, b[1]], [b[0], y1, b[1]], [a[0], y0, a[1]]].filter((v, k, L) => Math.hypot(v[0] - L[(k + 1) % L.length][0], v[1] - L[(k + 1) % L.length][1]) > .01), mat(L.OFFICE, 0x86aeb0, lit(i, 5, .75)));
      if (lod < 2) { f([[a[0], y0, a[1]], [b[0], y1, b[1]], [q[0], y1, q[1]], [p[0], y0, p[1]]], DARK, .7); if (!lod) { F.bar([a[0], sill, a[1]], [a[0], y0, a[1]], .06, STEEL); F.bar([p[0], y0, p[1]], [q[0], y1, q[1]], .12, DARK); F.fine(() => { for (let v = sill + 1.3; v < Math.min(y0, y1); v += 1.3) F.bar([a[0], v, a[1]], [b[0], v, b[1]], .035, STEEL); }); } } } }
  shelf(F, A, -26, HI, GREY); if (lod < 2) { ribbon(F, A.map(([u, d]) => [C[0] + (u - C[0]) * 1.02, C[1] + (d - C[1]) * 1.02]), HI - .3, HI + .15, PANEL); shelf(F, A, -22, LOW, mat(L.PANEL, 0xbdbbb2, night(.35, 4)), true); }
  return A;
}
function wing(G, w, lod, seed) { // a straight front: white, two rows of windows, big adverts in the middle
  G.box(-w, w, LOW, TOP, -4, 0, PANEL, lod > 1 ? 'bu' : 'b'); if (lod > 1) { G.wall(-w, w, 0, LOW, -4, mat(L.FARSHOP, 0xffffff, 40)); return; }
  for (const v of [5.9, 9.7]) { const k = lod ? 1 : Math.round(w / 1.4); for (let i = 0; i < k; i++) G.wall(-w + 1 + i * (2 * w - 2) / k, -w + 1 + (i + 1) * (2 * w - 2) / k - (lod ? 0 : .14), v, v + 2, .02, mat(L.OFFICE, 0x5f7378, lit(i + seed, v, .45))); }
  G.box(-w, w, TOP, TOP + .5, -.4, .15, PANEL, 'bu'); const k = Math.round(w / 2.4), b = 2 * w / k, goods = [L.CLOTHES, L.SHOES, L.ROLLS, L.PHONES, 0, L.GOLD, L.CLOTHES, L.MEDS, L.SHOES]; shops(G, -w, w, .5, 3.4, LOW, -4.4, -2.6, Array.from({ length: k }, (_, i) => goods[(i + seed) % 9]), [0x7d1c22, 0x1c4a3a, 0x23315e, 0xd6a02c], { lod, seed }); for (let i = 0; i < k; i++) G.box(-w + i * b - .3, -w + i * b + .3, 0, LOW, -.8, -.2, mat(L.TILE, 0xc6b79c), 'tu', 1, .75);
}
function build(F, lod) {
  F.box(-30, 26.3, 0, TOP - .2, -48, -8.4, mat(L.PLASTER, 0xd0cfc8), 'u', 1, .8); F.box(-30, 0, 0, TOP - .2, -96, -48, mat(L.PLASTER, 0xc9c7bf), 'fu', 1, .8); F.box(-30, 26, 0, .5, -11, -2.6, mat(L.STONE, 0xb6b0a4), 'bu', 1, .7);
  const A = eye(F, lod), w = (A[0][0] + 30) / 2; wing(F.sub(-30 + w, 0, A[0][1]), w, lod, 1); const e = A.at(-1), half = (e[1] + 48) / 2; wing(F.sub(e[0], 0, (e[1] - 48) / 2, -Math.PI / 2), half, lod, 4);
  F.box(-24, 3, TOP, TOP + 3.1, -9, -8.6, mat(L.SHEET, 0xcfcec7), 'u'); if (lod > 1) return; const G = F.sub(-30 + w, 0, A[0][1]); G.box(-9, 5, 6, 12, .02, .22, mat(L.METAL, 0x8f1f2b), 'b'); G.board('sale', -8.8, 6.6, 9.6, .22, 45); G.board('midway', 6, 9.2, 5.2, .06, 60);
  const D = arc(18.5, -13.9, 13.05, 84, 56, 1), [p, q] = D, S = F.sub((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0])); S.board('name', -3.1, 5.35, 6.4, .18, 90); const O = F.sub(18.5 + 13.05 * Math.cos(1.22) * .98, 0, -13.9 + 13.05 * Math.sin(1.22) * .98, -.35); O.board('mall', -2.6, 10.3, 5.2, .1, 80);
  for (let i = 1; i < 6; i++) { const a = (128 - i * 19.3) * Math.PI / 180; round(F, 18.5 + Math.cos(a) * 12.2, -13.9 + Math.sin(a) * 12.2, [[.34, .5], [.34, LOW]], lod ? 8 : 16, PANEL); } shops(F, 10, 26.2, .5, 3.4, LOW, -8.3, -6.7, [L.CLOTHES, L.PHONES, L.SHOES, L.GOLD], [0x23315e, 0x7d1c22, 0x1c4a3a], { lod });
  if (lod) return; for (const [u, d] of [[-18, -20], [-6, -26], [10, -34], [-20, -60], [-12, -80]]) F.box(u, u + 3.4, TOP - .2, TOP + 1.6, d - 2.6, d, mat(L.SHEET, 0xb9bcba), 'u');
}
export default {
  id: 'midwayCentrum', at: { x: 1058.7, z: -4585.1, heading: 105.4 }, size: [64.5, 98.5, 17.5],
  signs: { name: { en: 'Midway Centrum', ur: '', bg: '#e6e6e2', fg: '#a97c1f', c2: '#a97c1f', shape: 4 }, mall: { en: 'Shopping Mall', ur: '', bg: '#7f9fa2', fg: '#ffffff', c2: '#ffffff', shape: 4 }, midway: { en: 'Midway', ur: 'مڈوے سینٹرم', bg: '#1f6b3c', fg: '#ffffff', c2: '#ffd95a', shape: 2 }, sale: { en: 'Midway Bazaar', ur: 'مڈوے مینا بازار', bg: '#8f1f2b', fg: '#ffffff', c2: '#ffd95a', shape: 2 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); }, owns: ['g4tm-dn-fl'],
  solid: [{ box: [-30.4, 26, -48.4, -.4], y0: 0, y1: 17.5 }, { box: [26, 30, -48.4, -3.2], y0: 0, y1: 17.5 }, { box: [30, 32, -48.4, -4.8], y0: 0, y1: 17.5 }, { box: [-30.2, 0, -96.2, -48.4], y0: 0, y1: 17.5 }],
  lights: [-22, -10, 2, 14, 24].map(u => ({ u, v: 0, d: 0, colour: 0xfff0d8, power: .9, radius: 10 })),
};
