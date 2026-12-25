// The brick clock tower on the corner of 5th Road at Rehmanabad. Position from Google Maps, shape from pictures of 2016 and February 2023.
import { L, mat, night, taper, disc, fence, WHITE, WARM } from './parts.js';
const BRICK = mat(L.BRICK, 0xc9694c), DARK = mat(L.BRICK, 0x8e4634), STONE = mat(L.STONE, 0xd9c7a6), BLUE = mat(L.TILE, 0x2d4f8e), HOLE = mat(L.METAL, 0x1d1512), H = 16.6;
/** what each of the four sides carries */
function side(F, lod) {
  const at = v => 1.42 - (v - 2.7) * .026; // half width of the shaft at this height
  const slit = [[-.3, 3.5], [.3, 3.5], [.27, 8.6], [0, 9.5], [-.27, 8.6]].map(([u, v]) => [u, v, at(v) + .012]); F.plain(() => F.face(slit, HOLE));
  if (!lod) { for (const s of [-1, 1]) { F.plain(() => { const a = s * .98, b = s * 1.06, q = [[Math.min(a, b), 2.9], [Math.max(a, b), 2.9], [Math.max(a, b) - s * .1, 10.4], [Math.min(a, b) - s * .1, 10.4]]; F.face(q.map(([u, v]) => [u, v, at(v) + .014]), BLUE); });
    F.bar([s * .36, 3.4, at(3.4) + .03], [s * .33, 8.65, at(8.65) + .03], .06, DARK); F.bar([s * .33, 8.65, at(8.65) + .03], [0, 9.65, at(9.65) + .03], .06, DARK); }
    F.fine(() => { for (let v = 4; v < 8.6; v += .62) F.box(-.3, .3, v, v + .1, at(v) - .02, at(v) + .05, DARK, 'blr'); });
    F.box(-.75, .75, 1.05, 2.05, 1.7, 1.78, mat(L.STONE, 0xe9e4d8)); }
  disc(F, 0, 13.35, 1.235, 1.0, mat(L.METAL, 0x2a2422)); disc(F, 0, 13.35, 1.25, .88, mat(L.METAL, 0xf6f1e2, WHITE));
  if (lod < 2) { F.plain(() => { const tick = (a, r0, r1, w, d = 1.262) => { const s = Math.sin(a), c = Math.cos(a), P = (r, x) => [s * r + c * x, 13.35 + c * r - s * x, d]; F.face([P(r0, -w), P(r0, w), P(r1, w), P(r1, -w)], mat(L.METAL, 0x17120f)); }; if (!lod) for (let i = 0; i < 12; i++) tick(i * Math.PI / 6, .66, .8, i % 3 ? .025 : .045); tick(5.2, -.1, .48, .04, 1.27); tick(1.57, -.12, .68, .028, 1.274); }); }
}
function tower(F, lod) {
  taper(F, 0, 0, 0, .7, 2.15, 2.15, 2.0, 2.0, BRICK, { top: true, foot: .8 }); taper(F, 0, 0, .7, 2.3, 1.95, 1.95, 1.62, 1.62, BRICK); taper(F, 0, 0, 2.3, 2.7, 1.62, 1.62, 1.42, 1.42, STONE);
  taper(F, 0, 0, 2.7, 10.7, 1.42, 1.42, 1.212, 1.212, BRICK);
  for (const [v, h, a] of lod > 1 ? [[10.7, .9, 1.45]] : [[10.7, .22, 1.34], [10.92, .24, 1.48], [11.16, .5, 1.26], [11.66, .22, 1.5]]) F.box(-a, a, v, v + h, -a, a, h < .4 ? STONE : BRICK, '');
  F.box(-1.22, 1.22, 11.88, 14.75, -1.22, 1.22, BRICK, 'u'); F.box(-1.62, 1.62, 14.75, 15.0, -1.62, 1.62, STONE, ''); F.box(-1.85, 1.85, 15.0, 15.2, -1.85, 1.85, DARK, ''); taper(F, 0, 0, 15.2, H, 1.85, 1.85, 0, 0, mat(L.BRICK, 0xb4583f));
  for (let i = 0; i < 4; i++) side(F.sub(0, 0, 0, i * Math.PI / 2), lod);
}
export default {
  id: 'rehmanabadClock', at: { x: 945.8, z: -4205.1, heading: 109.4 }, size: [6.4, 6.4, H],
  signs: { name: { en: 'Rehmanabad Chowk', ur: 'رحمٰن آباد چوک', bg: '#1f3f7a', fg: '#fff3d2', c2: '#ffd23f', shape: 4 } },
  near(F0) { const F = F0.sub(0, 0, -3.2); F.tube(0, 0, 0, .3, 2.72, 2.72, 20, mat(L.STONE, 0xcfc5b4), false, .7, 1); F.tube(0, 0, .3, .301, 2.5, 2.5, 20, mat(L.LEAF, 0x5b7d3a)); tower(F, 0);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, G = F.sub(Math.sin(a) * 2.5, .3, Math.cos(a) * 2.5, -a); fence(G, -1.035, 1.035, 0, 1.0, mat(L.METAL, 0x20221f), { step: 1.3 }); }
    F.board('name', -1.05, 11.13, 2.1, 1.27, 60); F.fine(() => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 2.2 + i % 3 * .1, u = Math.sin(a) * r, d = Math.cos(a) * r; F.face([[u - .1, .3, d], [u + .1, .3, d], [u, .58, d + .04]], mat(L.LEAF, [0xe8b63a, 0xd8542f, 0xeeeeda][i % 3])); } }); },
  middle(F0) { const F = F0.sub(0, 0, -3.2); F.tube(0, 0, 0, .3, 2.72, 2.72, 10, mat(L.STONE, 0xb9b89a)); tower(F, 1); },
  far(F0) { tower(F0.sub(0, 0, -3.2), 2); },
  solid: [{ box: [-2.75, 2.75, -5.95, -.45], y0: 0, y1: H }], room: [[-3.3, 3.3, -6.5, .1]],
  lights: [{ u: 0, v: .3, d: -.6, colour: 0xffd9a0, power: .9, radius: 7 }, { u: 0, v: .3, d: -5.8, colour: 0xffd9a0, power: .7, radius: 6 }],
  replaces: ['clock'],
};
