// Masha Allah Mall, the carpet house at the corner of Saidpur Road and 4th Road: three floors of white panels with wide shop windows, a red end wall with white fins and a dark red name board over the open entrance.
// The front to 4th Road is read from a street photo of June 2024 (day) and a photo of August 2025 (night). Place and outline from the view from above; it stands 5 m further west and north, like the roads there.
// Guessed: the windows of the side to Saidpur Road, the back, heights to about 10 percent. The plate with holy words on the top floor is left out.
import { L, mat, night, lit } from '../road/parts.js'; import { part } from './letters.js';
const WHITE = mat(L.PANEL, 0xe6e4de), PALE = mat(L.PLASTER, 0xeceae4), GREY = mat(L.PANEL, 0xb8b6b0), RED = mat(L.PANEL, 0xb0282c), DARK = mat(L.OFFICE, 0x3a3c40, night(.45, 4)), STEEL = mat(L.METAL, 0xb8bcbc), FRAME = mat(L.METAL, 0x8c8a84), GOLD = mat(L.METAL, 0xa88444), MAROON = mat(L.METAL, 0x7a2024), SPOT = mat(L.METAL, 0xfffaf0, night(1, 4)), BLACK = mat(L.STONE, 0x34322f), STEP = mat(L.STONE, 0xc8c4bc), PAVE = mat(L.PAVE, 0xb4a89a), ROLL = mat(L.CLOTH, 0x6c5240, night(.6, 4)), OCHRE = mat(L.PLASTER, 0xc8963c);
const W = 6, D = -1.7, DEEP = 12.2, BACK = D - DEEP, H = 12.2, CARPETS = [0x9c2c34, 0x3a3f66, 0xa8484c, 0x6c5a4a];
/** a wide shop window with carpets that hang behind the glass */
function pane(F, a, b, v0, v1, lod, seed, frame = FRAME) {
  F.wall(a, b, v0, v1, .02, DARK); if (lod > 1) return; F.box(a - .08, a, v0 - .08, v1 + .08, 0, .1, frame, 'btu'); F.box(b, b + .08, v0 - .08, v1 + .08, 0, .1, frame, 'btu'); F.box(a, b, v1, v1 + .08, 0, .1, frame, ''); F.box(a, b, v0 - .08, v0, 0, .1, frame, ''); if (lod) return;
  F.fine(() => { const n = Math.max(1, Math.round((b - a) / 1.15)), w = (b - a) / n; for (let i = 0; i < n; i++) { const u = a + w * i; if (i) F.box(u - .03, u + .03, v0, v1, .02, .08, frame, 'btu'); if (seed < 0 || (i + seed) % 3 === 2) continue; const c = CARPETS[(i + seed) % 4]; F.wall(u + .14, u + w - .14, v0 + .12, v1 - .22, .035, mat(L.CLOTH, c, night(.5, 4))); F.wall(u + .3, u + w - .3, v0 + .34, v1 - .44, .045, mat(L.JALI, 0xd8c8a8)); F.wall(u + .42, u + w - .42, v0 + .55, v1 - .65, .055, mat(L.CLOTH, c, night(.5, 4))); } });
}
const TONES = [0xb08a4c, 0x4a3428, 0x8c2c34, 0xc8a468, 0x3c5a78, 0xd8c8a0, 0x6c7c3c, 0xa04c3c, 0x54303c, 0xc87c3c, 0x7c8c94, 0xe0b45c];
/** carpets that stand rolled up side by side behind the glass, each with its own pattern */
function rolls(F, a, b, v0, v1, d, lod, seed) { F.wall(a, b, v0, v1, d, ROLL); if (lod > 1) return; const n = Math.round((b - a) / (lod ? .55 : .3)), w = (b - a) / n; F.plain(() => { for (let i = 0; i < n; i++) { const c = TONES[(i * 5 + seed) % 12], u = a + i * w, top = v1 - .12 - (i * 7 + seed) % 4 * .07, g = night(.75, 4); F.wall(u + .02, u + w - .02, v0, top, d + .012, mat(L.CLOTH, c, g)); if (!lod && i % 3 !== 1) F.wall(u + .07, u + w - .07, v0 + .05, top - .06, d + .02, mat(L.JALI, TONES[(i * 5 + seed + 5) % 12], g)); } }); }
/** the white bands that go round the house, with the row of small lamps under the upper two */
function bands(F, a, b, lod) { F.wall(a, b, 0, H, 0, PALE, .9, 1); for (const [v0, v1, o, m] of [[4.4, 5.35, .35, WHITE], [7.55, 8.75, .35, WHITE], [10.9, H, .45, WHITE]]) { F.box(a, b, v0, v1, 0, o, m, ''); if (lod < 2) { F.box(a, b, v0, v0 + .06, o, o + .02, FRAME, 'b'); if (!lod && v0 > 5) F.fine(() => { for (let u = a + .4; u < b - .2; u += .62) F.box(u, u + .1, v0 - .05, v0, o - .2, o - .1, SPOT, 'u'); }); } } }
/** a red end wall with white fins; s = 1: the fins point to the right */
function red(F, a, b, lod, s) { F.box(a, b, 4.4, H + .1, 0, .5, RED, ''); if (lod > 1) return; const x = s > 0 ? b - .45 : a + .45; for (const v of [5.7, 6.15, 6.6, 7.05, 7.5, 9, 9.45, 9.9, 10.35]) F.box(Math.min(x, x + s * 1.75), Math.max(x, x + s * 1.75), v, v + .13, .4, .68, STEEL, ''); }
function front(F, lod) {
  bands(F, -W, W, lod); red(F, -W, -4.4, lod, 1); pane(F, -3.6, -2.85, 5.55, 7.4, lod, 2); pane(F, -2.2, 1.35, 5.55, 7.4, lod, 0); pane(F, 2.1, 4.8, 5.55, 7.4, lod, 0); for (const [a, b, s] of [[-3.5, -2.9, 2], [-2.4, -.9, 1], [-.5, 1.4, 0], [1.9, 3, 1], [3.4, 4.8, 3]]) pane(F, a, b, 8.95, 10.6, lod, s);
  // the ground floor: two tall windows, the open entrance with its stairs between white piers, the name over it
  pane(F, -5.7, -3.95, .7, 3.9, lod, -1, GOLD); pane(F, 1.95, 4.8, .7, 3.9, lod, -1, GOLD); if (lod < 2) for (const [a, b] of [[-5.65, -4], [2, 4.75]]) rolls(F, a, b, .75, 3.7, .06, lod, a > 0 ? 3 : 8); F.box(-6, 6, 0, .55, 0, .12, BLACK, 'b');
  rolls(F, -3.2, 1.2, .75, 3.3, .03, lod, 0); for (const u of [-3.45, 1.45]) F.box(u - .25, u + .25, 0, 3.7, 0, 1, WHITE, 'b'); F.box(-3.7, 1.7, 3.3, 3.72, 0, 1.05, PALE, ''); F.box(-3.75, 1.75, 3.72, 4.62, 0, .9, MAROON, ''); part(F, 'name', -3.6, 3.86, 5.2, .82, 120, [.03, .16, .94, .68], 1.45); if (lod > 1) return;
  for (let i = 0; i < 4; i++) F.box(-3.2, 1.2, i * .18, i * .18 + .18, .03, 1.55 - i * .36, STEP, 'b', 1, .9); if (lod) return;
  F.fine(() => { for (const u of [-2.4, -1, .4]) F.box(u - .1, u + .1, 3.26, 3.3, .5, .7, SPOT, 'u'); for (const u of [-1.55, -.45]) { F.bar([u, 1.05, 1.5], [u, 1.75, .3], .025, STEEL); for (let i = 0; i < 4; i++) F.box(u - .02, u + .02, i * .18, 1.05 + i * .2, 1.46 - i * .36, 1.5 - i * .36, STEEL, 'bu'); } for (const u of [2.3, 3.3, 4.4, -5.2, -4.5]) F.box(u - .08, u + .08, 4.34, 4.4, .12, .28, SPOT, 'u'); });
}
/** the side to Saidpur Road: the same bands, a wide window, the red end at the far corner */
function side(F, lod) { const h = DEEP / 2; bands(F, -h, h, lod); red(F, h - 1.7, h, lod, -1); pane(F, -h + 1, 1.6, 5.55, 7.4, lod, 1); pane(F, -h + 1, 1.6, 8.95, 10.6, lod, 2); F.box(-h, h, 0, .55, 0, .1, BLACK, 'b'); pane(F, -h + 1, -1.6, .7, 3.9, lod, 3, GOLD); F.box(-.7, h - .2, 0, 4.4, 0, .06, OCHRE, 'b'); F.wall(.2, 2.6, .1, 3.2, .08, mat(L.SHUTTER, 0xc8c4bc)); if (lod < 2) F.wall(3.4, 4.6, .1, 2.6, .08, mat(L.WOOD, 0x5a3c2a)); }
function build(F, lod) {
  const m = D - DEEP / 2; front(F.sub(0, 0, D), lod); side(F.sub(W, 0, m, -Math.PI / 2), lod); const E = F.sub(-W, 0, m, Math.PI / 2), B = F.sub(0, 0, BACK, Math.PI); E.wall(-DEEP / 2, DEEP / 2, 0, H, 0, PALE, .85, 1); B.wall(-W, W, 0, H, 0, PALE, .85, 1); if (lod < 2) for (const u of [-3, 0, 3]) for (const v of [1.6, 5.6, 9]) B.wall(u - .6, u + .6, v, v + 1.4, .02, DARK);
  F.box(-W, W, H - .5, H - .44, BACK, D, mat(L.CONCRETE, 0xb8b4aa), 'fblru'); F.box(-W + 1.4, -W + 4.6, H - .44, H + 2, BACK + 1, BACK + 4.6, PALE, 'u'); if (lod < 2) F.paving(-W, W, D, -.02, PAVE, .05);
}
export default {
  id: 'mashaMall', at: { x: -210.53, z: -3730.24, heading: 5.5 }, size: [13.5, 14.2, 14.4],
  signs: { name: { en: 'MASHA ALLAH MALL', ur: '', bg: '#7a2024', fg: '#fff8f0', c2: '#fff8f0', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-1.7, -.35, -1.1, -.15], y1: 1.85 }, { box: [-6.05, 6.5, -14.1, -1.05], y1: 12.4 }, { box: [-3.8, 1.8, -1.7, -.6], y1: 4.7 }, { box: [-4.7, -1.3, -13, -9.2], y0: 11, y1: 14.3 }], room: [[-6.05, 6.05, -1.1, 0]],
  lights: [{ u: -1, v: 4, d: -.3, colour: 0xf4f6ff, power: 1.8, radius: 14 }],
};
