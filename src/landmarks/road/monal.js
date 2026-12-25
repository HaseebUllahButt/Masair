// The Monal, north 607, left, between Health Ways and HBL: what a rider sees of it. A white pole with thick black cables, on it the dark board with orange letters and an arrow into the drive, a pale panel, flower beds, a drive with cars and big trees.
// From the ride film of November 2026 (two frames). The house stands out of view behind; the lit gate at the end of the drive and the number of plants are a guess. The board is a quarter larger than in the film.
import { L, mat, night, round, disc, roll } from './parts.js';
const POLE = mat(L.CONCRETE, 0xdedace), DARK = mat(L.METAL, 0x1c1a19), BOARD = mat(L.METAL, 0x1f1613), ORANGE = mat(L.METAL, 0xf07a1e, 130), PANEL = mat(L.METAL, 0xe9ecea, 20), BLUE = mat(L.METAL, 0x9cc6d6, 25), BED = mat(L.CONCRETE, 0xaaa498), SOIL = mat(L.PLASTER, 0x5a4636), LEAF = mat(L.LEAF, 0x4f8236), LEAF2 = mat(L.LEAF, 0x7da23e), TIMBER = mat(L.WOOD, 0x6a4630), GLOW = mat(L.METAL, 0xffd08a, night(.9, 4)), PU = -3.0, PD = -2.65, BACK = -29.2;
const both = (F, P, m) => { F.face(P, m); F.face([...P].reverse(), m, .8); };
/** long hanging leaves round one foot */
function fan(F, u, v, d, r, h, n, m, seed) { for (let i = 0; i < n; i++) { const t = i / n * 6.2832 + roll(i, seed) * .5, k = r * (.75 + roll(i + 5, seed) * .3), c = Math.cos(t), s = Math.sin(t), w = .045, mid = [u + c * k * .55, v + h, d + s * k * .55], tip = [u + c * k, v + h * .55, d + s * k]; both(F, [[u, v, d], [mid[0] - s * w, mid[1], mid[2] + c * w], tip, [mid[0] + s * w, mid[1], mid[2] - c * w]], m); } }
function pole(F, lod) {
  round(F, PU, PD, [[.17, 0], [.12, 9.6]], lod ? 6 : 12, POLE); if (lod > 1) return; F.box(PU - .1, PU + .75, 4.35, 5.15, PD - .35, PD + .3, mat(L.METAL, 0x4a4744), ''); if (lod) return;
  F.fine(() => { for (let i = 0; i < 9; i++) { const a = 5.4 + i * .38, r = .3 + roll(i, 4) * .35, z = PD + (roll(i, 9) - .5) * .4; let p = [PU + .1, a, z]; for (let k = 1; k <= 5; k++) { const t = k / 5 * Math.PI, q = [PU + .1 + Math.sin(t) * r, a + (1 - Math.cos(t)) * .55, z]; F.bar(p, q, .022, DARK); p = q; } } for (const s of [.13, .19, .25]) F.bar([PU + s, 1.2, PD + .1], [PU + s, 8.8, PD + .06], .025, DARK); });
}
function board(F, lod) { // stands across the footpath: riders from both sides read it
  const w = 1.2; for (const [t, k] of [[Math.PI / 2, 1], [-Math.PI / 2, -1]]) { const G = F.sub(PU + .05, 0, PD + w + .05, t); if (k > 0) G.box(-w, w, 3.1, 4.12, -.08, .08, BOARD, ''); G.board('monal', -w + .02, 3.5, 2 * w - .04, .1, 130); if (lod > 1) continue; const s = k; // the arrow shows into the drive, away from the road
    G.plain(() => { G.wall(-.45, .6, 3.27, 3.35, .1, ORANGE); G.face(s > 0 ? [[-.75, 3.31, .1], [-.42, 3.18, .1], [-.42, 3.44, .1]] : [[.75, 3.31, .1], [.42, 3.44, .1], [.42, 3.18, .1]], ORANGE); if (s < 0) G.wall(-.6, .45, 3.27, 3.35, .1, ORANGE); }); }
  for (const v of [3.25, 3.95]) F.bar([PU, v, PD], [PU + .05, v, PD + .2], .04, DARK);
}
function garden(F, lod) {
  for (const [a, b, c, d, n] of [[-4.3, -2.1, -3.6, -.1, 5], [3.3, 4.3, -5, -.1, 3]]) { F.box(a, b, 0, .42, c, d, BED, 'u', 1, .85); F.wall(a + .05, b - .05, 0, .1, c, SOIL); F.face([[a + .08, .43, d - .08], [b - .08, .43, d - .08], [b - .08, .43, c + .08], [a + .08, .43, c + .08]], SOIL); if (lod > 1) { F.box(a + .1, b - .1, .43, 1.2, c + .1, d - .1, LEAF, 'u'); continue; }
    for (let i = 0; i < n; i++) { const u = a + .5 + roll(i, 3) * (b - a - 1), z = c + .5 + i / Math.max(1, n - 1) * (d - c - 1), r = .34 + roll(i, 8) * .16; round(F, u, z, [[r * .5, .4], [r, .62], [r * .95, .9], [r * .5, 1.12], [.02, 1.18]], lod ? 6 : 11, i % 2 ? LEAF : LEAF2); } if (!lod) F.fine(() => { for (let i = 0; i < n; i++) fan(F, a + .4 + roll(i, 12) * (b - a - .8), .5, c + .4 + roll(i, 15) * (d - c - .8), Math.min(.72, (b - a) * .4), .7 + roll(i, 6) * .35, 9, i % 2 ? LEAF2 : LEAF, i); }); }
  F.box(-4.3, -2.35, .45, 5.0, -4.2, -4.05, PANEL, 'u'); if (lod < 2) { F.plain(() => { disc(F, -3.3, 2.1, -4.03, .42, BLUE, 16); F.wall(-4.2, -2.45, 3.3, 3.75, -4.03, BLUE); F.wall(-4.2, -2.45, .9, 1.25, -4.03, BLUE); }); const G = F.sub(-4.25, 0, -3.2, Math.PI / 2); G.box(-.8, .8, .45, 5.0, -.02, .06, PANEL, 'u'); G.plain(() => { disc(G, 0, 2.1, .08, .42, BLUE, 16); G.wall(-.7, .7, 3.3, 3.75, .08, BLUE); }); }
}
function gate(F, lod) { // the end of the drive
  F.box(-4.3, 4.3, 0, 3.1, BACK, BACK + .4, TIMBER, 'u'); F.box(-4.3, 4.3, 3.1, 3.25, BACK - .05, BACK + .5, DARK, ''); if (lod > 1) return; F.wall(-1.5, 1.5, .05, 2.6, BACK + .42, mat(L.WOOD, 0x3f2a1e)); for (const u of [-1.62, 1.62]) F.box(u - .14, u + .14, 0, 3.6, BACK + .4, BACK + .7, POLE, 'u'); F.box(-1.8, 1.8, 3.45, 3.75, BACK + .3, BACK + .75, TIMBER, ''); for (const u of [-3.4, -2.3, 2.3, 3.4]) F.plain(() => F.box(u - .1, u + .1, 1.9, 2.3, BACK + .4, BACK + .55, GLOW, 'b')); if (lod) return;
  F.fine(() => { for (let i = 0; i < 11; i++) F.box(-4.2 + i * .8, -4.16 + i * .8, .1, 3.1, BACK + .4, BACK + .43, DARK, 'btu'); });
}
function build(F, lod) { pole(F, lod); board(F, lod); garden(F, lod); gate(F, lod); if (!lod) { F.paving(-2.1, 3.3, -28.7, 3.5, mat(L.PAVE, 0xb5aa9a), .04, 4); F.paving(-4.3, -2.1, -28.7, -3.6, mat(L.PAVE, 0xb5aa9a), .04, 4); F.paving(3.3, 4.3, -28.7, -5.1, mat(L.PAVE, 0xb5aa9a), .04, 4); } }
export default {
  id: 'monal', at: { x: -686.6, z: 526.8, heading: 135 }, size: [8.8, 29.4, 9.7], owns: ['p618'],
  signs: { monal: { en: 'MONAL', ur: '', bg: '#1f1613', fg: '#ff8a24', c2: '#ff8a24', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-4.35, -2.05, -4.3, 0], y0: 0, y1: 5.1 }, { box: [-3.6, -2, -3.2, 0], y0: 3, y1: 9.7 }, { box: [3.25, 4.35, -5.1, 0], y0: 0, y1: 2.1 }, { box: [-4.35, 4.35, BACK - .1, BACK + .9], y0: 0, y1: 3.8 }],
  room: [[-4.35, 4.35, -28.3, 3.6]], things: [{ t: 'car', u: 1, d: -10, turn: 90 }, { t: 'car', u: -1.7, d: -16.5, turn: 90 }],
  people: [{ kind: 'man', pose: 'stand', u: -1.5, d: -4.6, look: 20 }],
  trees: [{ kind: 'neem', u: 2.6, d: -6.6, size: .72 }, { kind: 'neem', u: .2, d: -22, size: .62 }],
  lights: [{ u: -2.4, v: 0, d: .6, colour: 0xffb060, power: .6, radius: 6 }, { u: 0, v: 0, d: -26, colour: 0xffc888, power: .9, radius: 9 }],
};
