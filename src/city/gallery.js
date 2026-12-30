import { L } from './mesh.js';
const m = (l, c, g = 0) => ({ l, c, g }), dark = (c, k) => ((c >> 16 & 255) * k | 0) << 16 | ((c >> 8 & 255) * k | 0) << 8 | (c & 255) * k | 0;
/** an old timber balcony: boards on beams, turned posts, a low rail of thin bars, a rusty tin roof that leans to the road */
export function gallery(F, a, z, v0, v1, d, wood, tin, lod) {
  if (d < .3) return; const w = m(L.WOOD, wood), old = m(L.WOOD, dark(wood, .7)), t = m(L.SHEET, tin), n = Math.max(1, Math.round((z - a) / 2.1)); F.wall(a, z, v0 + .1, v1 - .2, .02, m(L.BRICK, 0x5d4636), .55, .7); F.box(a, z, v0 - .12, v0 + .06, 0, d, old, 'b', 1);
  const P = [[a - .1, v1 - .7, d + .25], [z + .1, v1 - .7, d + .25], [z + .1, v1 + .1, .02], [a - .1, v1 + .1, .02]].map(p => F.at(...p)); F.m.face(P, [[0, 0], [(z - a) / 1.2, 0], [(z - a) / 1.2, 1], [0, 1]], t.c, 1, t.l); F.m.face(P.slice().reverse(), [[0, 1], [(z - a) / 1.2, 1], [(z - a) / 1.2, 0], [0, 0]], dark(t.c, .55), .65, t.l);
  F.box(a - .1, z + .1, v1 - .84, v1 - .68, d + .2, d + .25, t, '');
  if (lod > 1) { F.m.hush(() => F.wall(a, z, v0 + .1, v0 + .95, d - .03, w, .75)); return; }
  for (let i = 0; i <= n; i++) { const u = Math.min(z - .1, a + i * (z - a) / n); F.box(u, u + .1, v0, v1 - .56, d - .12, d - .02, w, 'bt'); }
  F.m.fine(() => { for (const y of [.18, .9]) F.box(a, z, v0 + y, v0 + y + .06, d - .1, d - .04, w, ''); for (let u = a + .1; u < z; u += lod ? .5 : .16) F.box(u, u + .035, v0 + .24, v0 + .9, d - .085, d - .055, w, 'btu'); for (let i = 0; i < n; i++) { const u = a + (i + .5) * (z - a) / n; F.wall(u - .45, u + .45, v0 + .1, v0 + 2, .035, old, .8, .7); } });
}
