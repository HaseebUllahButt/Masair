// Four corner houses of Banni Chowk that have more than one face. Each model is drawn on the grid of the map: u = metres to the east, d = metres to the south of its middle.
// Kausar Medicos, Rahat Pharmacy, Al Karim Pharmacy: looks and floors from street pictures of August and September 2026, a photo of July 2024 and a film of the round place; the corners are read from a view from above, good to 1 m.
// The house with the hip roof stands alone on the open corner; only its roof and its dark walls are seen. Rooms and backs are a guess. No marks, faces or phone numbers.
import { L, mat, night, ribbon, shelf, arc, sideOf, disc, roll } from '../road/parts.js'; import { letters, part } from './letters.js'; import { gallery } from '../../city/gallery.js';
const BRICK = mat(L.BRICK, 0x9aa49f), OLD = mat(L.BRICK, 0x7d827a), BLACK = mat(L.PANEL, 0x24282a), GREEN = mat(L.METAL, 0x1c6b4a, 40), ROOM = mat(L.PLASTER, 0x4a423a), WOOD = mat(L.WOOD, 0x5a4636), GREY = mat(L.CONCRETE, 0x8f8a80), WHITE = mat(L.STAIN, 0xd6d3ca), PLAST = mat(L.PLASTER, 0xe2e1dc);
const GLASS = mat(L.OFFICE, 0x2f3638, 1), STEEL = mat(L.METAL, 0xc4c8c8), SHUT = c => mat(L.SHUTTER, c), MEDS = mat(L.MEDS, 0xffffff, night(.7, 4)), FOOD = mat(L.GROCERY, 0xffffff, night(.6, 1));

/** the underside of a slab or roof */
const under = (F, P, v, m) => F.face(P.map(([u, d]) => [u, v, d]).reverse(), m, .7);

/** the pale blue cloth in the wide opening of Kausar Medicos (August 2026): it hangs straight down from the beam, from pillar to pillar, in soft folds, its lower edge a little higher on the right */
function cloth(S, a, z, lod) {
  const n = lod ? 7 : 26, k = lod ? 1 : 4, W = z - a, at = (i, j) => { const x = i / n, t = j / k, fold = Math.sin(x * 21 + Math.sin(x * 5) * 1.6) * .035 + Math.sin(x * 47 + 1) * .012, top = 2.96 - Math.sin(x * Math.PI) * .07, low = 1.4 + x * .24 - Math.sin(x * Math.PI) * .1; return [a + x * W, top + (low - top) * t, -.02 + fold * (.35 + t) + t * .05]; };
  S.plain(() => { for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = at(i, j + 1), q = at(i + 1, j + 1), slope = (q[2] - p[2]) / (W / n); S.face([p, q, at(i + 1, j), at(i, j)], mat(L.PLASTER, 0x9db0c0), Math.max(.8, Math.min(1, .92 + slope * .4))); } });
}
// ---- Kausar Medicos
const KA = [[-6, 1.6], [5.8, -1], [3.7, -15.5], [-6.9, -13.6]];
function kausar(F, lod) {
  const [sw, se, ne, nw] = KA, far = lod > 1, [S, s] = sideOf(F, sw, se), [E, e] = sideOf(F, se, ne), [N, n] = sideOf(F, ne, nw), [W, w] = sideOf(F, nw, sw);
  // the wall of old brick above, with pierced crosses in the roof wall
  for (const [G, g, gh] of [[S, s, 6.75], [E, e, 6.75], [N, n, 0], [W, w, 0]]) { G.wall(-g, g, gh, 10.4, 0, BRICK, 1, .9); if (gh) { G.box(-g, g, 6.6, 6.76, -.3, .06, OLD, 'b', 1, .8); G.box(-g, g, 8.75, 8.9, 0, .07, OLD, 'b'); G.box(-g, g, 9.02, 9.08, 0, .04, OLD, 'b'); } G.box(-g, g, 10.38, 10.52, -.28, .05, OLD, 'b'); }
  F.face([sw, se, ne, nw].map(([u, d]) => [u, 9.5, d]), GREY); for (const [G, g] of [[S, s], [E, e]]) { const k = Math.round(g * 2 / 3); for (let i = 0; i < k; i++) { const u = -g + (i + .5) * g * 2 / k; G.wall(u - .42, u + .42, 7.35, 8.25, .02, GLASS, .7, .6); if (far) continue; G.box(u - .55, u + .55, 8.28, 8.4, 0, .22, OLD, 'b'); G.box(u - .5, u + .5, 7.25, 7.35, 0, .1, OLD, 'b');
    if (!lod) G.fine(() => { G.box(u - .03, u + .03, 7.35, 8.25, .02, .05, WOOD, 'btu'); const c = u + g / k; if (c < g - .4) for (const [x, y] of [[0, 0], [-.16, .16], [.16, .16], [-.16, -.16], [.16, -.16], [0, .3], [0, -.3], [.3, 0], [-.3, 0]]) G.wall(c + x - .06, c + x + .06, 9.7 + y - .06, 9.7 + y + .06, .012, mat(L.PLASTER, 0x2c241e), .8); }); } }
  // the first floor lies back, with doors; thin posts on the square, the timber balcony with its tin roof on Saidpur Road and round the corner
  for (const [G, g] of [[S, s], [E, e]]) { G.wall(-g, g, 3.6, 6.7, -1.1, OLD, .5, .75); G.box(-g, g, 3.62, 3.74, -1.1, .02, GREY, 'b'); if (far) continue; const k = Math.round(g * 2 / 2.9); for (let i = 0; i < k; i++) { const u = -g + (i + .5) * g * 2 / k; G.wall(u - .5, u + .5, 3.75, 5.9, -1.07, WOOD, .7, .8); } }
  if (!far) for (let i = 0; i <= 5; i++) { const u = Math.max(-s + .05, Math.min(s - .17, -s + i * s * 2 / 5)); S.box(u, u + .12, 3.7, 6.62, -.2, -.08, mat(L.METAL, 0x9a938a), 'bt'); }
  gallery(E, -e - .9, e - 1.2, 3.75, 6.75, 1.05, 0x5a4636, 0x6d5446, lod); gallery(S, s - 2.1, s + .9, 3.75, 6.75, 1.05, 0x5a4636, 0x6d5446, lod);
  // the ground floor: black tiles, the great green board, glass with blue posters, a cloth against the sun
  S.box(-s, s, 3, 3.72, -.3, .1, BLACK, 'b'); S.box(-s, s - 2.2, 3.72, 5.02, .02, .2, GREEN, 'b'); if (!far) { part(S, 'km', -s + .3, 3.8, 1.7, .1, 60, [.25, .05, .5, .9]); part(S, 'kausar', -s + 2.1, 3.83, 7.2, .1, 60, [0, .2, 1, .6]); } S.wall(-s, s, 0, 3, -1.6, MEDS, .75, 1);
  S.wall(-s, s, 3, 3.02, -.8, ROOM); for (const u of [-s, -s + 3.9, .3, s - .7]) S.box(u, u + .7, 0, 3, -1.6, .04, BLACK, 'btu', 1, .85); if (!far) { S.box(.95, s - .65, .1, 1.25, -.35, -.25, mat(L.METAL, 0x24407c, 30), 'b'); S.box((.95 + s - .65) / 2 - .04, (.95 + s - .65) / 2 + .04, .1, 1.3, -.25, -.2, STEEL, 'b'); S.box(-s + .75, -s + 3.8, .1, 1.9, -1.2, -.7, mat(L.METAL, 0x2c4a80, 35), 'b'); S.box(-s + 4.7, -s + 5.5, .1, 1.95, -.9, -.3, STEEL, 'b'); S.wall(-s + 4.75, -s + 5.45, .5, 1.85, -.29, GLASS);
    cloth(S, 1, s - .7, lod); S.box(-s, s, 0, .14, -1.6, .12, mat(L.TILE, 0xb9b2a4), 'b'); }
  const k = 4, bw = e * 2 / k; for (let i = 0; i < k; i++) { const a = -e + i * bw, z = a + bw; E.wall(a, z, 0, 3.3, -1.9, i % 2 ? FOOD : mat(L.KITCHEN, 0xffffff, night(.6, 1)), .7, .95); E.box(a, a + .3, 0, 3.6, i ? -1.9 : -.68, .02, OLD, 'btu', 1, .8); /* the first pillar is only as deep as the corner */ E.box(a, z, 3.25, 3.6, -.1, .05, ROOM, ''); if (far) continue; E.wall(a + .3, z, .02, 3.25, -1.88, i % 2 ? FOOD : mat(L.KITCHEN, 0xffffff, night(.6, 1)), .7, .95);
    E.box(a + .4, z - .1, 0, .85, -.9, -.35, mat(L.WOOD, [0x7a5a40, 0x5f6a6a, 0x8a6a48, 0x6a5040][i]), 'b', 1, .8); E.plain(() => E.face([[a + .2, 2.55, 1.3], [z - .1, 2.6 - (i % 2) * .1, 1.3], [z - .1, 3.25, .05], [a + .2, 3.25, .05]], mat(L.PLASTER, [0x8d8474, 0x4a5a56, 0x9a8a70, 0x5d6a72][i]))); }
  if (!far) { E.board('nahari', -e + 1.1, 2.72, 2.6, 1.08, 20); E.board('shop', -e + 8.3, 2.7, 2.2, 1.08, 15); }
  // the white room on the roof at the north end, with its two thin roofs
  const R = [[-.6, -9.6], [3.5, -9.9], [3.65, -15.3], [-.3, -14.9]], out = (a, b, c) => R.map(([u, d]) => [u + (u > 1 ? a : -b), d + (d > -12 ? c : -.2)]); F.prism(R, 10.4, 12.6, BRICK); under(F, out(.9, .9, 1), 11.15, WHITE); under(F, out(.5, .4, .8), 12.6, GREY); F.prism(R.map(([u, d]) => [u + (u > 1 ? .9 : -.9), d + (d > -12 ? 1 : -.2)]), 11.15, 11.3, WHITE); F.prism(R.map(([u, d]) => [u + (u > 1 ? .5 : -.4), d + (d > -12 ? .8 : -.2)]), 12.6, 12.75, GREY); F.prism(R.map(([u, d]) => [u + (u > 1 ? .85 : -.85), d + (d > -12 ? .95 : -.2)]), 11.3, 12.05, PLAST, { top: null });
}
// ---- Rahat Pharmacy with Printing Home
const RA = [[-3.2, 4.5], [5.45, 2.85], [3.2, -9], [-5.5, -8.4]], SLAT = mat(L.WOOD, 0x4a3a34), RED = mat(L.METAL, 0xb52a34, 20), PANEL = mat(L.PANEL, 0xdfe2e3), JOINT = mat(L.PANEL, 0xa9aeb0);
function rahat(F, lod) {
  const [sw, se, ne, nw] = RA, far = lod > 1, T = 12, [W, w] = sideOf(F, nw, sw), [S, s] = sideOf(F, sw, se), [N, n] = sideOf(F, ne, nw), [E, e] = sideOf(F, se, ne);
  F.face([sw, se, ne, nw].map(([u, d]) => [u, T, d]), GREY); for (const [G, g] of [[N, n], [E, e]]) { G.wall(-g, g, 0, T, 0, WHITE, .9, .8); G.box(-g, g, T, T + .5, -.2, 0, WHITE, 'b'); }
  // Saidpur Road: dark slats with two slanted white panels, the long green board, glass, a red shutter at the corner
  W.wall(-w, w, 4.7, T, 0, SLAT, 1, .9); W.box(-w, w, T, T + .15, -.2, .1, SLAT, ''); if (!lod) W.fine(() => { for (let v = 4.85; v < T; v += .24) W.box(-w, w, v, v + .1, 0, .06, mat(L.WOOD, 0x5c4a42), 'lr'); }); else if (!far) W.plain(() => { for (let v = 5; v < T; v += .72) W.box(-w, w, v, v + .3, 0, .05, mat(L.WOOD, 0x5c4a42), 'lr'); });
  for (const [a, k] of [[-w + 2.2, 1.5], [-w + 5.4, 2]]) { const Q = [[a, 4.72, .09], [a + k, 4.72, .09], [a + k + 1.7, T, .09], [a + 1.7, T, .09]]; W.face(Q, PANEL); if (!lod) W.fine(() => { for (let i = 1; i < 5; i++) { const t = i / 5, v = 4.72 + (T - 4.72) * t; W.box(a + 1.7 * t, a + k + 1.7 * t, v, v + .04, .09, .1, JOINT, 'btlr'); } }); }
  W.box(-w, w + .05, 3.5, 4.7, 0, .4, GREEN, 'b'); if (!far) { part(W, 'rahat', -w + 1.4, 3.53, 7.6, .3, 70, [0, .2, 1, .6]); disc(W, w - 1.2, 4.1, .42, .42, mat(L.METAL, 0xdfe8e2, 60), 16); disc(W, w - 1.2, 4.1, .425, .33, GREEN, 16); }
  W.wall(-w, w, 0, 3.5, -1.8, MEDS, .75, 1); W.wall(-w, w, 3.48, 3.5, -.9, ROOM); W.wall(w - 5.1, w - .35, .1, 3.45, -.05, SHUT(0x8c2a2c), .8, .9); for (const u of [-w, -w + 3.2, w - 5.5, w - .35]) W.box(u, u + .35, 0, 3.5, -1.8, .06, BLACK, 'btu', 1, .85); W.box(w - 5.1, w, 0, 3.5, -1.8, -.1, BLACK, 'fbtu');
  if (!far) { for (const [a, c] of [[-w + .5, 0x2458a8], [-w + 1.35, 0x2458a8], [-w + 2.2, 0xb8242c]]) { W.box(a, a + .75, .1, 1.95, -.7, -.05, mat(L.METAL, c, 25), 'b', 1, .85); W.wall(a + .08, a + .67, .5, 1.8, -.04, mat(L.GROCERY, 0xffffff, night(.8, 4))); } W.wall(-w + 3.6, w - 5.6, .1, 3.4, -.5, GLASS, .9, .9); W.box(-w + 3.9, -w + 5.2, 1, 2.9, -.48, -.42, mat(L.POSTERS, 0xd8c4b4, 30), 'b'); W.box(-w, w, 0, .16, -1.8, .15, mat(L.CONCRETE, 0x9a948a), 'b'); }
  // Kohati Bazaar: white panels, black diagonal bars, red frames, the lit letters, the long colourful board that goes on over the stair house of Haq Bahoo
  S.wall(-s, s, 3.4, T, 0, PANEL); S.box(-s, -s + .4, 4.9, T + .1, 0, .3, SLAT, 'b'); S.box(-s + .4, -s + .95, 4.9, T, 0, .14, RED, 'b'); S.box(-s + .4, s, T - .5, T + .15, 0, .35, RED, 'b');
  for (const [v, z] of [[5.2, 6.9], [8.3, 10.1]]) { S.box(-.1, 2.6, v - .2, z + .25, 0, .12, RED, 'b'); S.wall(.15, 2.35, v, z, .13, GLASS, .9, .95); if (far) continue; if (!lod) S.fine(() => { for (let i = 1; i < 5; i++) S.box(.15 + i * .44, .18 + i * .44, v, z, .13, .16, STEEL, 'btu'); for (let i = 1; i < 4; i++) S.box(.15, 2.35, v + (z - v) * i / 4, v + (z - v) * i / 4 + .03, .13, .16, STEEL, 'blr'); }); }
  S.box(s - .7, s, 3.4, T, 0, .16, BLACK, 'b'); if (!far) { S.plain(() => { for (const [a, b] of [[-s + 1.1, -s + 3], [-s + 2, -s + 3.9]]) for (const [v, z] of [[4.9, 7], [8.2, 11.4]]) { S.bar([a, v, .06], [b, z, .06], .06, BLACK); } }); if (!lod) S.fine(() => { for (let v = 5.4; v < T - .5; v += 1.05) S.box(-s + .95, s - .7, v, v + .025, 0, .015, JOINT, 'btlr'); for (const u of [-s + 2.4, -.4, 3]) S.box(u, u + .025, 4.9, T - .5, 0, .015, JOINT, 'btu'); }); }
  S.box(-s + .4, s - .6, 6.95, 8.1, .16, .3, mat(L.METAL, 0x24262a), 'b'); S.box(-s, s, 3.6, 4.9, .05, .5, mat(L.METAL, 0xd8a82a, 25), 'b'); if (!far) { letters(S, 'graphics', -s + 1.5, 6.95, 4.6, .19, 80); disc(S, -s + .95, 7.5, .34, .5, mat(L.METAL, 0x2a2c30, 30), 16); S.box(-s, -s + 1.7, 3.6, 4.9, .5, .515, mat(L.METAL, 0x5f9a34, 30), ''); disc(S, -s + .85, 4.25, .53, .5, BLACK, 16); part(S, 'home', -s + 1.7, 3.64, s * 2 - 1.75, .41, 45, [0, .16, 1, .7]); }
  S.wall(-s, s, 0, 3.4, -1.7, mat(L.POSTERS, 0xe6e6e0, night(.7, 4)), .8, 1); S.wall(-s, s, 3.38, 3.4, -.8, ROOM); S.box(-s, -s + 1.9, 0, 3.4, -1.7, .05, mat(L.METAL, 0xd87a24, 15), 'tu'); S.box(s - .55, s, 0, 3.4, -1.7, .05, mat(L.TILE, 0x9a948a), 'btu'); S.wall(-s + 1.9, s - .55, .3, 3, -.12, GLASS, .95, 1); S.box(-s + 1.9, s - .55, 3, 3.4, -.3, .02, BLACK, 'b'); S.box(-s + 1.9, s - .5, 0, .3, -1.7, .25, mat(L.TILE, 0xbab4a8), 'b');
  if (!far) { S.board('flexA', -s + .15, 1.75, 1.6, -.05, 30); S.box(-s + .3, -s + 1.5, 2.72, 3.36, .05, .45, STEEL, ''); disc(S, -s + .75, 3.04, .46, .24, BLACK, 12); S.board('flexB', -s + 3.4, .45, 1.6, -.2, 30); S.board('cards', -s + 5.2, .45, 2.3, -.2, 30); for (const u of [-s + 1.9, -s + 3.2, 1, s - .62]) S.box(u, u + .07, .3, 3, -.12, -.04, STEEL, 'btu'); S.plain(() => S.face([[-s + 1.8, 2.75, 1.25], [s - .3, 2.75, 1.25], [s - .3, 3.35, .06], [-s + 1.8, 3.35, .06]], mat(L.PLASTER, 0x7f8a58)));
    const C = F.sub(sw[0], 0, sw[1], Math.atan2(se[1] - sw[1], se[0] - sw[0]) - .75); C.box(-1.5, -.1, 5.9, 9.4, -.12, .12, mat(L.METAL, 0xe0c62c, 30), ''); C.board('blade', -1.45, 7.6, 1.3, .03, 40); C.board('blade', -1.45, 6.2, 1.3, .03, 40); }
  if (lod < 2) for (let i = 0; i < 3; i++) { const v = T + 1.1, Q = [[-4.6 + i * 2.5, v, -7.6], [-2.9 + i * 2.45, v + .85, 3.4], [-.6 + i * 2.45, v + .85, 2.9], [-2.25 + i * 2.5, v, -8.1]]; F.face(Q, mat(L.OFFICE, 0x1c2636)); F.face(Q.slice().reverse(), mat(L.METAL, 0x9a9a98)); for (const [u, d, z] of [[-2.8 + i * 2.4, 2.6, .8], [-4.2 + i * 2.4, -7, .05]]) F.bar([u, T, d], [u, v + z, d], .05, STEEL); }
}
// ---- Al Karim Pharmacy with its round corner
const KW = [[-5.6, -4.4], [-4.3, 3.1]], ROUND = arc(-2.2, 2.75, 2.15, 180, 72, 6), AK = [KW[0], ...ROUND, [4, 2.7], [2.7, -5.2]], SLAB = mat(L.CONCRETE, 0xa8a294), DIRT = mat(L.STAIN, 0xc9c5ba);
const grow = (P, k) => P.map(([u, d]) => { const l = Math.hypot(u, d + 1); return [u + u / l * k, d + (d + 1) / l * k]; });
function karim(F, lod) {
  const far = lod > 1, P = [KW[0], ...(far ? [ROUND[0], ROUND[3], ROUND[6]] : ROUND), [4, 2.7]], B = [...P, [2.7, -5.2]], [S, s] = sideOf(F, ROUND[6], [4, 2.7]), [W, w] = sideOf(F, KW[0], ROUND[0]);
  ribbon(F, P, 3.4, 9.9, WHITE); { const [N, n] = sideOf(F, [2.7, -5.2], KW[0]); N.wall(-n, n, 0, 11.9, 0, DIRT, .9, .8); } { const [E, e] = sideOf(F, [4, 2.7], [2.7, -5.2]); E.wall(-e, e, 0, 11.9, 0, DIRT, .9, .8);
    // its lane side: a closed shop, a door and a few windows with bars
    E.wall(-e + .8, -e + 3.4, .1, 2.7, .03, SHUT(0xcfcabb), .85, .9); E.wall(e - 2.6, e - 1.6, .1, 2.2, .03, mat(L.WOOD, 0x6a5444), .8, .7); for (const [u, v, k] of [[-e + 1.6, 4.6, 1.3], [e - 2.6, 4.6, 1.1], [-e + 1.8, 7.6, 1.1], [e - 2.7, 7.6, 1.3]]) { E.wall(u, u + k, v, v + 1.25, .03, mat(L.GRILLE, 0x8d8a80), .9); if (!far) E.box(u - .1, u + k + .1, v + 1.3, v + 1.4, 0, .3, SLAB, 'b'); } }
  for (const [v, k, t] of [[3.4, .75, .22], [6.6, .7, .22], [9.8, .85, .3]]) { F.prism(grow(B, k), v, v + t, SLAB); under(F, grow(B, k), v, SLAB); } F.prism(grow(B, .7), 10.1, 11.9, DIRT, { top: GREY }); if (!far) { ribbon(F, grow(P, .73), 10.5, 11.3, mat(L.JALI, 0xb5afa0)); if (!lod) F.fine(() => { for (const v of [4, 4.6, 5.2, 7.3, 7.9, 8.5, 9.1]) ribbon(F, grow(P, .015), v, v + .05, mat(L.PLASTER, 0xb9b6ac)); }); }
  S.wall(-2.6, .6, 3.65, 5.9, .03, mat(L.METAL, 0x6a4438), .85); S.wall(1.1, 2.6, 5, 6.1, .03, mat(L.GRILLE, 0x9a9a90)); S.wall(-1.9, 1.2, 7.3, 9, .03, mat(L.GRILLE, 0x6d5a4c)); S.wall(1.9, 3, 7.4, 8.9, .03, mat(L.PANEL, 0xb8484a)); W.wall(-w + 1, w - 1.2, 7.4, 8.9, .03, GLASS); W.wall(-w, w, 3.6, 6.6, .02, mat(L.STONE, 0x8f8a80));
  // the shops below: two shutters between brick piers on the main road, one round the corner
  F.prism(B.map(([u, d]) => [u * .82, d * .82 - .3]), 0, 3.4, ROOM, { top: null }); S.wall(-s, s, .1, 2.75, -.1, SHUT(0xb4b2a8), .85, 1); S.box(-s, s, 2.75, 3.4, -.3, .02, BLACK, 'b'); for (const u of [-s, .1, s - .55]) S.box(u, u + (u ? .5 : .2), 0, 2.8, -.5, .1, mat(L.TILE, 0x96483c), 'btu', 1, .85); W.wall(-w, w, .1, 2.75, -.1, SHUT(0x8d8a82), .8, .95); W.box(-w, w, 2.75, 3.4, -.3, .02, BLACK, 'b'); ribbon(F, far ? [ROUND[0], ROUND[3], ROUND[6]] : ROUND, 0, 3.4, mat(L.TILE, 0x96483c), 1, .85);
  if (far) { S.box(-3, 3, 4.1, 5.5, .75, .85, mat(L.METAL, 0xdfe2dc, 20), 'b'); return; } S.board('karim', -s - 1.4, 4, 5.9, .82, 30); S.board('small', -s + .1, 2.82, 2.3, -.06, 20); W.board('shafiq', -w + .5, 3.9, 5.4, .8, 25); S.box(-.2, .75, 6.95, 7.6, .06, .45, STEEL, ''); disc(S, .15, 7.28, .46, .25, BLACK, 12);
}
// ---- the old house with the hip roof
const HP = [[-3.4, -.7], [.4, -3.3], [3, .5], [-.8, 3.3]], TILES = mat(L.TILE, 0x6d5143), DARK = mat(L.STAIN, 0x5c5a58);
function hip(F, lod) {
  const m = HP.map(([u, d]) => [u * 1.17, d * 1.17]), top = [[-.55, -.35], [.35, .25]], v0 = 2.75, v1 = 4.7; F.prism(HP, 0, v0, DARK, { top: null }); F.prism(m, v0 - .16, v0, mat(L.WOOD, 0x3f362f), { top: null });
  const [a, b, c, d] = m.map(([u, k]) => [u, v0, k]), [p, q] = top.map(([u, k]) => [u, v1, k]); F.face([d, a, p, q].reverse(), TILES); F.face([a, b, p].reverse(), TILES); F.face([b, c, q, p].reverse(), TILES); F.face([c, d, q].reverse(), TILES); if (lod > 1) return;
  for (const [x, y] of [[HP[0], HP[3]], [HP[3], HP[2]].map(k => k)].map(k => [k[0], k[1]])) { const [G, g] = sideOf(F, x, y); for (let i = 0; i < 2; i++) { const u = -g + (i + .5) * g; G.wall(u - .7, u + .7, .1, 2.2, .03, i ? mat(L.WOOD, 0x4a5a66) : mat(L.WOOD, 0x3a322c), .8, .8); } for (const u of [-g, -.08, g - .16]) G.box(u, u + .16, 0, v0 - .1, .2, .36, mat(L.WOOD, 0x463c34), 'bt'); }
}
const sign = (en, ur, bg, fg, c2 = fg, shape = 4) => ({ en, ur, bg, fg, c2, shape }), W2 = v => +v.toFixed(2);
/** the solid boxes of a house with slanted walls: strips along d, each as wide as the house is in its middle */
const strips = (P, y1, n) => { const D = P.map(p => p[1]), lo = Math.min(...D), hi = Math.max(...D), span = d => { const X = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] - d) * (b[1] - d) <= 0 && a[1] !== b[1]) X.push(a[0] + (b[0] - a[0]) * (d - a[1]) / (b[1] - a[1])); }); return [Math.min(...X), Math.max(...X)]; };
  return Array.from({ length: n }, (_, i) => { const h = (hi - lo) / n, a = lo + h * i, [u0, u1] = span(a + h / 2); return { box: [W2(u0), W2(u1), W2(a), W2(a + h)], y1 }; }); };
/** e, s = the middle of the drawing on the map; turn = the angle of its front wall there; [cu, k] = the middle and the front line of all that is drawn, on the axes of that wall.
 *  solid: [outline, height, strips], boxes: more solids [u0, u1, d0, d1, y0, y1] on the same axes, for balconies, boards and roofs that stand out */
const place = (id, e, s, turn, [cu, k], f, size, [P, y1, n], boxes, { signs, lights = [] }) => {
  const a = turn * Math.PI / 180, c = Math.cos(a), t = Math.sin(a), rot = ([u, d]) => [u * c + d * t - cu, -u * t + d * c - k], F_ = F => F.sub(-cu, 0, -k, -a);
  return { id, at: { x: W2(-275.2 + e + cu * c - k * t), z: W2(-2392.78 + s + cu * t + k * c), heading: W2(180 + turn) }, size, signs,
    solid: [...strips(P.map(rot), y1, n), ...boxes.map(([u0, u1, d0, d1, y0, y2]) => ({ box: [W2(u0 - cu), W2(u1 - cu), W2(d0 - k), W2(d1 - k)], y0, y1: y2 }))],
    lights: lights.map(([u, d, colour, power, radius = 9]) => { const [x, y] = rot([u, d]); return { u: W2(x), v: 0, d: W2(y), colour, power, radius }; }),
    near(F) { f(F_(F), 0); }, middle(F) { f(F_(F), 1); }, far(F) { f(F_(F), 2); } };
};
/** a thin stand with n yellow rings, one above the other, on an old tyre: three of them stand before the bank and the card shops (k10_180, September 2026) */
const stand = (n, top) => (F, lod) => {
  const YELLOW = mat(L.METAL, 0xd8b81e), k = lod ? 6 : 10; F.tube(0, 0, 0, top, .022, .022, lod ? 3 : 5, BLACK, false); F.box(-.24, .24, 0, .14, -.24, .24, BLACK, 'b'); if (lod > 1) return;
  for (let i = 0; i < n; i++) { const v = top - .34 - i * .62, P = Array.from({ length: k }, (_, j) => { const a = j / k * 6.2832; return [Math.cos(a) * .26, v + Math.sin(a) * .26, .06]; }); P.forEach((q, j) => F.bar(q, P[(j + 1) % k], .05, YELLOW)); }
};
const rings = (id, e, s, n, top) => place(id, e, s, 0, [0, .36], stand(n, top), [.72, .72, top + .1], [[], 0, 0], [[-.32, .32, -.3, .3, 0, top]], {});
export default [
  rings('banniRingsA', 13.5, 24.1, 3, 2.3), rings('banniRingsB', 7.3, 21, 5, 3.8), rings('banniRingsC', 2.5, 18.4, 3, 2.4),
  place('banniKausar', -15, -6, -12.43, [1.03, 1.62], kausar, [14.8, 16.8, 12.9], [KA, 12.8, 6], [[-6.3, 6, 0, .7, 0, 10.6], [5.8, 8.3, -14.9, 1.6, 2.4, 8.5], [3, 8.3, .1, 1.6, 2.4, 7.2], [1, 8.3, -15.1, -8, 10.3, 12.9]], {
    signs: { km: sign('KM', '', '#1c6b4a', '#f2f4f0'), kausar: sign('KAUSAR MEDICOS', '', '#1c6b4a', '#f2f4f0'), nahari: sign('', 'موسیٰ نہاری سنٹر', '#e6cf2a', '#a3261f'), shop: sign('', 'مشروبات', '#b0323c', '#f4ead8') },
    lights: [[0, 2.2, 0xf2f8ff, 1.1, 10], [5.6, -8, 0xffe6c0, .8]] }),
  place('banniRahat', 6.5, -12, -10.8, [.09, 5.12], rahat, [10.8, 14.5, 14.1], [[[-3.2, 4.5], [4.9, 2.95], [3, -8.9], [-5.5, -8.4]], 12.2, 1], [[-4.22, 4.6, -9.35, 4.1, 0, 12.2], [-5.3, -3.5, 1.5, 5.1, 3, 9.8], [-4.4, 4.6, 2, 5.1, 2.6, 5], [-5, 4.6, -9.3, 5.1, 12, 14.1]], {
    signs: { rahat: sign('RAHAT PHARMACY', '', '#1c6b4a', '#f2f4f0'), graphics: sign('GRAPHICS', '', '#24262a', '#f0c02a'), home: sign('PRINTING HOME', '', '#c23a2c', '#f4f2ee'), flexA: sign('', 'فلیکس', '#e08a28', '#a3201f'), flexB: sign('', 'فلیکس', '#cfe02a', '#1f6a3c'), cards: sign('', 'شادی کارڈ', '#cfe02a', '#b0202c'), blade: sign('', 'فلیکس', '#e0c62c', '#a3201f') },
    lights: [[-5.4, -1.5, 0xf2f8ff, 1.1, 10], [1, 5, 0xfff0d8, .9]] }),
  place('banniKarim', -43, 0, -18.6, [-.5, 5.1], karim, [11, 11.9, 12.1], [[KW[0], KW[1], ROUND[3], [4, 2.7], [2.7, -5.2]], 12, 6], [[-4.6, 3.2, 0, 4.4, 0, 3.3], [-5.1, -3, 0, 3, 0, 3.3], [-5.9, 4.9, -6.7, 5.1, 3.2, 12.1]], {
    signs: { karim: sign('AL KARIM PHARMACY', '', '#dfe2dc', '#2a6a5c'), small: sign('Al Karim', '', '#3a4a4e', '#cfe0dc'), shafiq: sign('SHAFIQ PHARMACY', '', '#6f9a94', '#f2f4f0') } }),
  place('banniHip', 27, 9.3, -34.4, [-.19, 2.7], hip, [5.7, 5.8, 4.8], [HP, 4.6, 1], [[-2.75, 2.4, -2.75, 2.5, 0, 2.6], [-3, 2.6, -3, 2.7, 2.5, 4.8]], {}),
];
