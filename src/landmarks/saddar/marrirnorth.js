// Murree Road, north 1440 to 2010, from the railway bridge to Liaquat Bagh. Right: the sand plaza and Moti Plaza (outline from the open map), the white
// mosque. Left: a motorbike showroom, the open place with urns, poem boards, the patterned wall under trees, the wall of the Development Authority.
// Look: street photos of March 2022 and June 2024 (KartaView) and the ride film of November 2026 (l05 to l10). docs/SADDAR.md says what is estimated.
import { L, mat, night } from '../../city/placekit.js';
import { shops, fence, hoarding, sideWall } from '../road/parts.js';
const P = (l, c, g) => mat(l, c, g), sg = (en, bg, fg = '#ffffff', c2 = fg, ur = '', shape = 4) => ({ en, ur, bg, fg, c2, shape }), T = (kind, u, d, size) => ({ kind, u, d, size }), lamp = (u, d, power = .9, colour = 0xffe6bc) => ({ u, d, colour, power, radius: 9 });
const forms = fn => ({ near: F => fn(F, 0), middle: F => fn(F, 1), far: F => fn(F, 2) }), at = (x, z, heading) => ({ x, z, heading });
const CONC = P(L.CONCRETE, 0xb2ada2), SLAB = P(L.CONCRETE, 0x8f897d), DARK = P(L.PLASTER, 0x3a3631), STEEL = P(L.METAL, 0x8d9296), INK = P(L.METAL, 0x1b1d20), WHITE = P(L.PLASTER, 0xeeebe2), SAND = P(L.STAIN, 0xd8bd8b), STONE = P(L.STONE, 0xa9a498), GRASS = P(L.LEAF, 0x7c9a4c), GLASS = c => P(L.WINDOW, c);

/** the sand plaza: a row of shops, above it four long bands that lean out, one over the other, dark floors between them */
function sand(F, lod) {
  const W = 28.6, D = 8, S = 21, h = 3.35, v0 = 4.7, top = v0 + 4 * h; F.box(-W, S, v0, top, -D, -3, DARK, ''); F.box(-W, S, 0, v0, -D, -3.4, SLAB, 'b');
  for (let f = 0; f < 4; f++) { const v = v0 + f * h; F.face([[-W, v, -.75], [S, v, -.75], [S, v + 1.75, 0], [-W, v + 1.75, 0]], SAND); F.face([[-W, v + 1.75, 0], [S, v + 1.75, 0], [S, v + 1.75, -.25], [-W, v + 1.75, -.25]], CONC); F.face([[-W, v, -3.2], [S, v, -3.2], [S, v, -.75], [-W, v, -.75]], SLAB, .6);
    F.face([[-W, v, -3.2], [-W, v, -.75], [-W, v + 1.75, 0], [-W, v + 1.75, -3.2]], SAND, .85); if (lod > 1) continue; F.plain(() => F.face([[-W, v + .84, -.385], [S, v + .84, -.385], [S, v + .92, -.35], [-W, v + .92, -.35]], P(L.PLASTER, 0xb2976a)));
    for (let i = 0; i <= 8; i++) { const u = -W + (S + W) * i / 8; F.box(Math.max(-W, u - .2), Math.min(S, u + .2), v, v + h, -3.1, -2.5, SLAB, 'tu'); if (i < 8 && !lod) F.wall(u + .5, u + 2.6, v + 1.2, v + 2.7, -2.96, GLASS([0x5a6468, 0x4c5356, 0x6a7276][(i + f) % 3]), 1, 1, [2, 1]); } }
  F.box(-W - .02, S, top, top + .5, -D, -.1, CONC, ''); F.box(S, W, 0, top + 1.9, -D, -.9, P(L.STAIN, 0xe3d9bd), 'u'); if (lod < 2) { for (const u of [S + 1.2, W - 2]) { F.box(u, u + 1.5, top + 1.9, top + 2.9, -5, -3.5, P(L.PANEL, 0x5c8f4c), 'u'); } F.box(-14, -8, top + .5, top + 2.8, -7.5, -4, SLAB, 'u'); sideWall(F.sub(-W, 0, -D / 2 - 1.5, -Math.PI / 2), D / 2 - 1.6, top, 5, 0xcdb78c, lod, { seed: 3 }); }
  shops(F, -W + .2, S, .12, 3.05, 4.25, -3.38, -.3, [L.ROLLS, L.CLOTH, L.ROLLS, 0, L.PANEL, L.ROLLS, L.POSTERS, L.ROLLS, 0, L.CLOTH], [0x1f2a44, 0x7c2028, 0x20443a, 0xc6a03a, 0x30343a], { lod, seed: 4 }); if (lod) return;
  ['mansoor', 'curtain', 'floor', 'paper', 'blind', 'carpet'].forEach((k, i) => F.board(k, -W + .6 + i * 8.25, 3.12, 7.4 * (k === 'mansoor' ? 1 : .62), -.18, 70)); F.box(-W, S, 0, .12, -3.4, 0, CONC, 'b');
}
/** Moti Plaza: seven floors, thin tall fins, small windows between them */
function moti(F, lod) {
  const W = 16.6, D = 9.4, H = 24.6, G = P(L.CONCRETE, 0xb9b7ad), n = 22, w = 2 * W / n, v0 = 5; F.box(-W, W, 0, H, -D, -.6, G, 'u', .95, .8); F.box(-W, W, H, H + .6, -D, -.2, CONC, '');
  if (lod > 1) { F.wall(-W, W, v0 + .6, H - .6, -.58, P(L.FARWALL, 0xb9b7ad), .9, 1); return; }
  for (let i = 0; i < n; i++) { const a = -W + i * w; F.box(a, a + .34, v0 - .4, H + .5, -.6, 0, G, 'u'); for (let f = 0; f < 6; f++) { const v = v0 + .35 + f * 3.25; F.wall(a + .46, a + w - .14, v + .6, v + 2.1, -.58, GLASS((i * 7 + f * 5) % 4 ? 0x55606a : 0x7a858c), .85, 1, [1, 1]); if (!lod && (i * 5 + f * 11) % 13 === 0) F.box(a + .5, a + 1.2, v + .1, v + .55, -.6, -.28, P(L.PANEL, 0xd6d5ce), ''); } }
  F.box(W - .34, W, v0 - .4, H + .5, -.6, 0, G, 'u'); shops(F, -W + .2, W - .2, .12, 3.1, 4.55, -3.2, -.25, [L.TOOLS, L.TOOLS, L.CLOTH, L.CLOTH, L.OFFICE, L.OFFICE], [0xeceae4, 0xeceae4, 0x1d5aa6, 0x1d5aa6, 0x2b7fc4, 0xe9e7e0], { lod, seed: 2 }); if (lod) return;
  F.board('yam', 5.2, 3.2, 10.8, -.13, 80); F.board('raja', -5, 3.2, 8.8, -.13, 70); F.board('abd', -15.6, 3.2, 8, -.13, 70); for (const E of [F.sub(-W, 0, -D / 2, -Math.PI / 2), F.sub(W, 0, -D / 2, Math.PI / 2)]) sideWall(E, D / 2 - .7, H, 7, 0xb4b0a4, lod, { seed: 8 });
}
/** the white mosque: ribbed domes behind a white wall with red brick piers */
function masjid(F, lod) {
  const W = 8, D = 19, M = P(L.PLASTER, 0xf4f3ee), B = P(L.BRICK, 0xb56a50), GOLD = P(L.METAL, 0xc9a13a); F.box(-W, W, 0, 2.5, -.3, -.05, M, 'u', 1, .8); F.box(-W + .4, W - .4, 0, 6.9, -D, -4.2, M, 'u', 1, .85); F.box(-W + .2, W - .2, 6.9, 7.7, -D, -4, M, '');
  for (const [u, r] of [[-4.9, 2], [0, 2.9], [4.9, 2]]) { const v = 8.2 + (r > 2.5 ? .7 : 0), d = -8.4; F.tube(u, d, 7.6, v, r * .96, r * .96, lod ? 10 : 18, M, false); F.dome(u, d, v, r, r * 1.12, M, { n: lod > 1 ? 7 : lod ? 12 : 20, rings: lod > 1 ? 2 : lod ? 4 : 7, bulge: .16 }); F.tube(u, d, v + r * 1.1, v + r * 1.1 + 1.1, .05, .02, 5, GOLD);
    if (!lod) F.plain(() => { for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832; let p = null; for (let i = 0; i <= 5; i++) { const t = i / 6, e = t * Math.PI / 2, q = [r * 1.012 * (Math.cos(e) + .16 * Math.sin(t * Math.PI) * (1 - t)), v + r * 1.12 * Math.sin(e) + .02]; if (p) F.bar([u + Math.cos(a) * p[0], p[1], d + Math.sin(a) * p[0]], [u + Math.cos(a) * q[0], q[1], d + Math.sin(a) * q[0]], .035, P(L.PLASTER, 0xd9d8d2)); p = q; } } }); }
  if (lod > 1) { for (const u of [-W + .9, W - .9]) F.box(u - .45, u + .45, 0, 13, -5.35, -4.45, M, ''); return; }
  for (const u of [-W + .9, W - .9]) { F.tube(u, -4.9, 0, 12.4, .55, .45, lod ? 6 : 10, M, false); F.tube(u, -4.9, 10, 10.3, .85, .85, lod ? 6 : 10, M); F.dome(u, -4.9, 12.4, .6, .8, M, { n: 8, rings: 3 }); }
  for (let i = 0; i <= 5; i++) { const u = -W + (2 * W - .45) * i / 5; F.box(u, u + .45, 0, 2.85, -.4, 0, B, 'u'); } if (lod) return; for (const u of [-5.4, -2.7, 1.3, 4]) F.wall(u, u + 1.5, 1.2, 4.6, -4.18, P(L.ARCH, 0x7da08f, night(.4, 1)), 1, 1, [1, 1]); F.box(-.8, .8, 0, 2.4, -.06, -.02, P(L.GRILLE, 0x2d6a4c), 'b'); F.board('name', -2.1, 5.1, 4.2, -4.16, 60);
}

// ---- the left side
/** a low white showroom for motorbikes behind a wide apron, then the wall of its yard */
function bikes(F, lod) {
  const W = 20, D = 13, X = 8; F.box(-W, X, 0, 4.6, -D, -.8, WHITE, 'u', 1, .85); F.box(-W - .1, X + .1, 3.3, 4.75, -D, -.35, P(L.PANEL, 0xf2f1ec), ''); F.box(X, W, 0, 2.3, -1, -.75, P(L.STAIN, 0xdedad0), 'u'); if (lod > 1) return;
  shops(F, -W + .2, X - .2, .1, 3.1, 3.3, -3.6, -.8, [L.PANEL, L.PANEL, L.TOOLS, L.PANEL, 0], [0xf2f1ec], { lod, seed: 1 }); F.box(-W, X, 3.36, 3.5, -.34, -.3, P(L.PANEL, 0xf07a1c), ''); if (lod) return; F.board('yadea', -W + 1, 3.6, 4.6, -.33, 90); F.board('legacy', X - 6.4, 3.6, 4.6, -.33, 60);
}
/** the open place with large urns and small palms on pale stone */
function urns(F, lod) {
  const W = 30.6, C = P(L.STONE, 0xd4cbb6); if (lod < 2) { F.paving(-W, W, -11, 0, P(L.PAVE, 0xcfc4ac), .04, 4); F.paving(-W, W, -17, -11, GRASS, .04, 4); } F.box(-W, W, 0, .55, -11.4, -11, C, 'u'); if (lod > 1) return;
  for (let i = 0; i < 6; i++) { const u = -25.5 + i * 10.2, d = -2.4, n = lod ? 8 : 14; F.box(u - .75, u + .75, 0, .5, d - .75, d + .75, C, 'u'); F.lathe(u, d, [[.36, .5], [.3, .68], [.78, 1.25], [.92, 1.75], [.8, 2.1], [.98, 2.3], [.98, 2.4], [.7, 2.4]], n, C); F.tube(u, d, 2.3, 2.95, .7, .42, n, P(L.LEAF, i % 2 ? 0x6f8f3e : 0x7f9a4a)); }
  for (let i = 0; i < 5; i++) { const u = -20.4 + i * 10.2, d = -7.6; F.tube(u, d, 0, 2.6, .2, .15, 7, P(L.BARK, 0x8a7355), false); for (let k = 0; k < (lod ? 5 : 11); k++) { const a = k * 2.4, l = 1.5 + (k % 3) * .22, x = Math.cos(a), z = Math.sin(a), y = 2.55, m = P(L.LEAF, [0x55752f, 0x66863a, 0x4a6a2c][k % 3]); for (const s of [1, -1]) { const q = [[u, y, d], [u + x * l * .55 - z * .16 * s, y + .62, d + z * l * .55 + x * .16 * s], [u + x * l, y + .1, d + z * l]]; F.face(s > 0 ? q : q.slice().reverse(), m); } } }
}
/** stone flower beds, an iron fence, and black boards with our own lines about the town */
function poems(F, lod) {
  const W = 14; F.box(-W, W, 0, .6, -1.7, -.5, STONE, 'u', 1, .8); if (lod < 2) F.box(-W, W, .6, 1.05, -1.6, -.75, P(L.LEAF, 0x5f7d3c), ''); if (lod > 1) return; if (!lod) F.paving(-W, W, -8, -1.7, GRASS, .04, 4); fence(F, -W, W, -2, 2, INK, { bars: lod ? 1 : .2 });
  for (let i = 0; i < 5; i++) { const u = -11.4 + i * 5.7; F.box(u - 1.35, u + 1.35, 1.1, 3.05, -1.86, -1.76, INK, ''); if (!lod) F.board('poem' + i % 3, u - 1.2, 1.2, 2.4, -1.76, 0); for (const s of [-1.3, 1.22]) F.box(u + s, u + s + .08, 0, 1.1, -1.85, -1.77, INK, 'tu'); }
}
/** the pale blue-grey wall with a stencil in every field */
const pattern = W => (F, lod) => {
  const C = P(L.STAIN, 0xbfcdda), I = P(L.PLASTER, 0x8fa6bb), K = P(L.PLASTER, 0xe8edf0); F.box(-W, W, 0, 2.1, -.3, -.05, C, 'u', 1, .75); if (lod > 1) return; F.box(-W, W, 2.1, 2.24, -.36, 0, K, ''); if (lod) return;
  F.plain(() => { for (let n = Math.round(2 * W / 2.4), i = 0; i < n; i++) { const u = -W + (i + .5) * 2 * W / n, r = (a, b, m, d) => F.face([[u - a, 1.1, d], [u, 1.1 - b, d], [u + a, 1.1, d], [u, 1.1 + b, d]], m); F.wall(u - 1.12, u - 1.02, 0, 2.1, -.04, K); r(.78, .82, I, -.04); r(.56, .6, C, -.035); r(.3, .34, i % 2 ? I : K, -.03); } });
};
/** the red-brown wall of the Rawalpindi Development Authority */
function rda(F, lod) {
  const W = 19.4, R = P(L.STAIN, 0x74302c), R2 = P(L.PLASTER, 0x5d2523); F.box(-W, W, 0, 1.5, -.4, -.12, R, 'u', 1, .8); if (lod > 1) { F.box(-W, W, 1.5, 2.6, -.3, -.2, R2, ''); return; } const n = 13; for (let i = 0; i <= n; i++) { const u = -W + (2 * W - .5) * i / n; F.box(u, u + .5, 0, 2.9, -.5, 0, R, 'u'); F.box(u - .04 * (i > 0), u + .5 + .04 * (i < n), 2.9, 3, -.54, 0, R2, ''); }
  F.box(-W, W, 1.5, 1.6, -.44, -.08, R2, ''); fence(F, -W + .5, W - .5, -.26, 2.7, INK, { foot: 1.6, bars: lod ? 1 : .16 }); F.box(-15.4, -4.4, 1.62, 3.72, -.2, -.14, P(L.PANEL, 0x17443a), ''); if (!lod) F.board('rda', -15.3, 1.72, 10.8, -.13, 40);
}
/** the white and blue monument on the island at the corner of Liaquat Road, with a caged transformer beside it */
function monument(F, lod) {
  const B = P(L.PANEL, 0x2a6fb4), n = lod ? 8 : 16; F.tube(0, -2.6, 0, .35, 2.5, 2.5, n, CONC); F.tube(0, -2.6, .35, 1, 1.9, 1.6, n, WHITE); for (const s of [-1, 1]) F.box(Math.min(s * .45, s * 1.15), Math.max(s * .45, s * 1.15), 1, 6.4, -3, -2.2, WHITE, 'u');
  F.box(-.45, .45, 1, 5.6, -2.85, -2.35, B, 'u'); F.box(-1.3, 1.3, 6.4, 6.75, -3.1, -2.1, WHITE, ''); if (lod) return; for (const v of [2, 3.2, 4.4]) F.box(-1.17, 1.17, v, v + .16, -3.02, -2.18, B, '');
}

export default [
  { id: 'sandPlaza', at: at(-28.6, -110.8, 308.8), size: [57.3, 8.1, 21.2], signs: { mansoor: sg('Al Mansoor Interior', '#20304f', '#ffffff', '#f2c230', 'المنصور انٹیریئر', 6.4), curtain: sg('Curtain Palace', '#7a1f28', '#ffe39a', '#ffe39a', 'کرٹن پیلس'), floor: sg('Vinyl Floors', '#1f4a3c'), paper: sg('Wallpaper House', '#c99f33', '#221a10'), blind: sg('Decent Blinds', '#2c3138', '#f3e9c8'), carpet: sg('City Carpets', '#8a3a1c', '#fff0cf') }, ...forms(sand), solid: [{ box: [-28.6, 28.6, -8, -3.2], y0: 0, y1: 21.1 }, { box: [-28.6, 28.6, -3.3, 0], y0: 0, y1: 20.1 }], room: [[-28.6, 28.6, -8, 4]], lights: [-22, -8, 6, 17].map(u => lamp(u, 1.6)) },
  { id: 'motiPlaza', at: at(1.3, -146.5, 308), size: [33.3, 9.5, 25.4], signs: { yam: sg('YAMAHA', '#f3f1ec', '#c3142a', '#c3142a', '', 8.4), raja: sg('RAJA VELVET', '#1c5fae', '#ffffff', '#ffffff', 'راجہ ویلوٹ', 7), abd: sg('Abdullah Cloth', '#2b83c8', '#ffffff', '#ffffff', 'عبداللہ کلاتھ', 6.4) }, ...forms(moti), room: [[-16.6, 16.6, -9.4, 4]], lights: [-11, 0, 11].map(u => lamp(u, 1.6, 1, 0xe8f0ff)) },
  { id: 'marirMosque', at: at(106, -463.6, 273.4), size: [16.1, 19.1, 14.6], signs: { name: sg('Jamia Masjid', '#1f6b4a', '#ffffff', '#ffe8a0', 'جامع مسجد') }, ...forms(masjid), solid: [{ box: [-8, 8, -.5, 0], y0: 0, y1: 2.9 }, { box: [-8, 8, -19, -4], y0: 0, y1: 14.5 }], room: [[-8, 8, -4, 1]], lights: [lamp(0, -2, 1, 0xfff0d0)] },
  { id: 'whiteShowroom', at: at(-103.5, -103.6, 133), size: [40.2, 13.1, 5.2], signs: { yadea: sg('YADEA', '#f07a1c', '#ffffff', '#ffffff', '', 5), legacy: sg('Legacy 83', '#22252a', '#f2f0ea', '#f07a1c', '', 5) }, ...forms(bikes), solid: [{ box: [-20.1, 8.1, -13, -.3], y0: 0, y1: 5 }, { box: [8, 20, -1.1, -.7], y0: 0, y1: 2.4 }], room: [[-20, 20, -13, 8]], lights: [lamp(-13, 1.4, 1, 0xeaf2ff), lamp(0, 1.4, 1, 0xeaf2ff)], trees: [T(0, 13, -5, 1)] },
  { id: 'urnPlace', at: at(-44.5, -164.3, 128.1), size: [61.4, 11.6, 3.6], signs: {}, ...forms(urns), solid: [...[0, 1, 2, 3, 4, 5].map(i => ({ box: [-26.5 + i * 10.2, -24.5 + i * 10.2, -3.4, -1.4], y0: 0, y1: 3 })), ...[0, 1, 2, 3, 4].map(i => ({ box: [-20.6 + i * 10.2, -20.2 + i * 10.2, -7.8, -7.4], y0: 0, y1: 2.3 })), ...[0, 1, 2, 3, 4].map(i => ({ box: [-22.5 + i * 10.2, -18.3 + i * 10.2, -9.6, -5.6], y0: 2.2, y1: 3.5 })), { box: [-30.7, 30.7, -11.5, -10.9], y0: 0, y1: .6 }], room: [[-30.6, 30.6, -17, 0]], trees: [T(5, -24, -13.4, .85), T(0, -8, -13.4, .8), T(5, 9, -14.5, 1.05), T(0, 24, -14.5, 1)] },
  { id: 'poemWall', at: at(14.5, -253.7, 123), size: [28.1, 2.2, 3.2], signs: { poem0: sg('Rawalpindi', '#17191c', '#f3efe2', '#d9b45a', 'پنڈی ہمارا شہر', 1.33), poem1: sg('Old streets', '#17191c', '#f3efe2', '#d9b45a', 'پرانی گلیاں', 1.33), poem2: sg('City of friends', '#17191c', '#f3efe2', '#d9b45a', 'دوستوں کا شہر', 1.33) }, ...forms(poems), solid: [{ box: [-14, 14, -2.1, -.5], y0: 0, y1: 3.1 }], room: [[-14, 14, -8, .5]], trees: [T(0, -9, -6.2, 1), T(5, 1, -6.2, 1.05), T(1, 10.8, -5.6, .9)] },
  ...[['patternWallA', at(42.8, -325, 107.8), 16.6, 1.3], ['patternWallB', at(50.7, -355.3, 100.7), 13.4, 1], ['patternWallC', at(55.4, -385.5, 97.1), 15.8, 1.25]].map(([id, a, W, big]) => ({ id, at: a, size: [2 * W + .1, .5, 2.4], signs: {}, ...forms(pattern(W)), room: [[-W, W, -9, 1]], trees: [-.69, 0, .69].map((k, i) => T(i % 2 ? 5 : 0, k * W, -4, big)) })),
  { id: 'rdaWall', at: at(67.9, -545.4, 85.4), size: [38.9, .7, 3.9], signs: { rda: sg('RAWALPINDI DEVELOPMENT AUTHORITY', '#17443a', '#f2f4ee', '#f2f4ee', '', 5.6) }, ...forms(rda), room: [[-19.4, 19.4, -9, .6]], trees: [T(0, -9, -4, 1), T(5, 2, -4, 1), T(0, 13, -4, 1)] },
  { id: 'marirMonument', at: at(64.4, -582.7, 85.4), size: [5.1, 5.2, 6.9], signs: {}, ...forms(monument), solid: [{ box: [-2.5, 2.5, -5.1, -.1], y0: 0, y1: 1 }, { box: [-1.4, 1.4, -3.2, -2], y0: .9, y1: 6.8 }] },
];
