// The tan block with six tall blue windows above the tiled wall of the Committee Chowk underpass, north 2973, right. Shape from street pictures of August 2026.
// Its name could not be read, so it carries none.
import { L, mat, night, lit } from './parts.js';
const TAN = mat(L.STAIN, 0xb8926a), BLUE = 0x3d8fe0, GREY = mat(L.CONCRETE, 0xa8a49a), DARK = mat(L.METAL, 0x2b2624), PINK = mat(L.METAL, 0xa8485f, 35), RAIL = mat(L.METAL, 0x9aa0a0), H = 17.6;
function build(F, lod) {
  F.box(-17.5, 17.5, 0, H, -15, -.7, TAN, 'u', 1, .85); F.box(-17.9, 17.9, H, H + .5, -15.2, -.2, GREY, 'u'); const w = 35 / 6;
  for (let i = 0; i < 6; i++) { const c = -17.5 + (i + .5) * w; if (lod > 1) { F.wall(c - 1.9, c + 1.9, 7.2, H - .4, -.6, mat(L.OFFICE, BLUE, night(.4, 4))); continue; } for (let k = 0; k < 6; k++) for (let j = 0; j < (lod ? 1 : 4); j++) { const s = lod ? 3.8 : .95; F.wall(c - 1.9 + j * s, c - 1.9 + (j + 1) * s, 7.2 + k * 1.68, 7.2 + (k + 1) * 1.68, -.28, mat(L.OFFICE, BLUE, lit(i * 5 + (lod ? 0 : j), k, .4))); }
    F.box(c - 2.02, c - 1.9, 7.1, H - .3, -.7, -.2, GREY, 'b'); F.box(c + 1.9, c + 2.02, 7.1, H - .3, -.7, -.2, GREY, 'b'); F.box(c - 1.9, c + 1.9, 7.05, 7.2, -.7, -.2, GREY, 'b'); if (lod) continue;
    F.fine(() => F.plain(() => { for (let k = 1; k < 6; k++) F.box(c - 1.9, c + 1.9, 7.2 + k * 1.68 - .04, 7.2 + k * 1.68 + .04, -.28, -.22, DARK, 'blr'); for (let j = 1; j < 4; j++) F.box(c - 1.9 + j * .95 - .03, c - 1.9 + j * .95 + .03, 7.2, H - .4, -.28, -.23, DARK, 'btu'); })); F.wall(c - 2, c - .2, 4.7, 6.4, -.68, mat(L.WINDOW, 0xffffff)); if (i % 2) F.box(c + .5, c + 1.5, 4.8, 5.5, -.7, -.25, mat(L.METAL, 0xdedcd2), 'b'); }
  F.box(-17.5, 17.5, 4.1, 4.45, -.7, 0, GREY, 'b'); if (lod > 1) return; F.box(-17.3, -5, 3.1, 4.1, -.7, -.15, PINK, 'b'); F.board('kitchen', -16.6, 3.08, 4, -.14, 60); F.board('auto', -10.6, 3.08, 4, -.14, 60); F.box(-5, 17.3, 3.1, 4.1, -.7, -.2, mat(L.METAL, 0x1c4a3a, 45), 'b');
  for (let i = 0; i < 8; i++) F.wall(-17.2 + i * 4.3, -13.3 + i * 4.3, .1, 3.0, -.68, mat([L.SHUTTER, L.TOOLS, L.KITCHEN, L.SHUTTER, L.GROCERY, L.TOOLS, L.SHUTTER, L.KITCHEN][i], i % 3 ? 0xffffff : 0x9aa7a4, i % 3 ? 85 : 0)); if (lod) return;
  F.fine(() => F.plain(() => { for (let u = -17.5; u <= 17.5; u += 2.5) F.box(u - .03, u + .03, H + .5, H + 1.5, -.4, -.34, RAIL, 'u'); F.box(-17.5, 17.5, H + 1.45, H + 1.5, -.4, -.34, RAIL, ''); F.box(-17.5, 17.5, H + 1, H + 1.03, -.4, -.36, RAIL, ''); })); F.box(8, 14, H + .5, H + 2.9, -11, -6, mat(L.PLASTER, 0xb59a7a), 'u'); F.box(7.4, 14.6, H + 2.9, H + 3.05, -11.6, -5.2, mat(L.SHEET, 0xa9aeac), ''); F.tube(-12, -8, H + .5, H + 2.1, .65, .65, 10, mat(L.METAL, 0x3c6fa8));
}
export default {
  id: 'blueWindows', at: { x: 30.5, z: -1546.2, heading: 272.5 }, size: [36, 15.4, 20.8],
  signs: { kitchen: { en: 'Kitchen & Crockery', ur: 'کچن اور برتن', bg: '#a8485f', fg: '#ffffff', c2: '#ffffff', shape: 4 }, auto: { en: 'Committee Chowk', ur: 'کمیٹی چوک', bg: '#a8485f', fg: '#ffffff', c2: '#ffe08a', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  lights: [-11, 0, 11].map(u => ({ u, v: 0, d: 1.4, colour: 0xffe2b8, power: .7, radius: 8 })),
};
