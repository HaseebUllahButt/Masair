// Things on the pavement of Murree Road that a ride film shows at one place (frames f051 to f062 at Waris Khan, .pindi-data/real/waris-khan-life.md). Each stands on (0, 0) of its frame, +d looks to
// its front. Sizes: FOOT in sizes.js. Where they stand: SCENES in layout.js. lo: the simple form for the middle distance
import { L, bar } from './mesh.js';
const m = (l, c) => ({ l, c, g: 0 }), M = c => m(L.METAL, c), C = c => m(L.CLOTH, c), W = c => m(L.WOOD, c), DARK = 0x26262a, LIME = 0x57c81e, INK = 0xe8d22a;
/** the gas pipes of Tyre Bazaar behind wire on a steel frame (photos of July 2024) */
export function gasCage(F, R, lo) {
  const fr = M(0x4a3a30), y = M(0xc9a227), net = M(0x5a5148); for (const u of [-2.3, 0, 2.3]) for (const d of [-.7, .7]) F.box(u - .03, u + .03, 0, 2.3, d - .03, d + .03, fr, 'bu'); for (const d of [-.7, .7]) for (const v of [.06, 2.27]) F.box(-2.3, 2.3, v - .03, v + .03, d - .025, d + .025, fr, '');
  for (const u of [-2.3, 2.3]) for (const v of [.06, 2.27]) F.box(u - .025, u + .025, v - .03, v + .03, -.7, .7, fr, ''); for (const [u, h] of [[-1.1, 1.5], [1.1, 1.25]]) { F.tube(u, 0, 0, h, .09, .09, lo ? 4 : 7, y, false, 1, 1); if (!lo) F.box(u - .17, u + .17, h * .6, h * .6 + .3, -.17, .17, M(0x2a5f9a), 'u'); } F.bar([-1.1, 1.05, 0], [1.1, 1.05, 0], .075, y);
  if (!lo) for (let u = -2.2; u < 2.25; u += .2) { F.bar([u, .08, .71], [Math.min(2.3, u + .9), Math.min(2.25, .08 + (Math.min(2.3, u + .9) - u) * 2.4), .71], .006, net); F.bar([u, .08, .71], [Math.max(-2.3, u - .9), Math.min(2.25, .08 + (u - Math.max(-2.3, u - .9)) * 2.4), .71], .006, net); }
}
/** the green steel bin of the city with UC 33 in yellow (f056). plain: another one, without the number */
export function ucBin(F, R, lo, g, it) {
  const plain = /~plain$/.test(it?.seed ?? ''), side = M(plain ? 0x3f9440 : LIME), edge = M(0x3f9c14); F.box(-.62, .62, .16, 1.12, -.44, .44, side, 'u', 1, .8); F.box(-.66, .66, 1.12, 1.2, -.48, .48, edge, ''); if (lo) return;
  F.box(-.58, .58, 1.2, 1.24, -.4, .4, M(0x2f7a12), 'u'); for (const u of [-.5, .42]) for (const d of [-.36, .28]) F.box(u, u + .08, 0, .16, d, d + .08, M(DARK), 'tu');
  F.bar([-.2, .7, .47], [.2, .7, .47], .014, M(DARK)); for (const s of [-1, 1]) F.box(s * .67 - .03, s * .67 + .03, .82, .9, -.1, .1, edge, '');
  if (plain) return;
  const w = .115, h = .17, t = .026, y = .87, on = (u, k) => { const bar = { l: [0, t, 0, h], r: [w - t, w, 0, h], t: [0, w, h - t, h], b: [0, w, 0, t], m: [.02, w, h / 2 - t / 2, h / 2 + t / 2] }[k]; F.box(u + bar[0], u + bar[1], y + bar[2], y + bar[3], .44, .446, M(INK), 'btlru'); };
  F.m.fine(() => { [[-.52, 'lrb'], [-.36, 'ltb'], [.2, 'rtbm'], [.36, 'rtbm']].forEach(([u, ks]) => { for (const k of ks) on(u, k); }); });
}
/** ten red fire extinguishers close together, ready for sale (f055) */
export function extinguishers(F, R, lo) {
  const red = M(0xc01f1a), n = lo ? 5 : 10; for (let i = 0; i < n; i++) { const u = lo ? -.56 + i * .28 : -.62 + (i % 5) * .3 + R.in(-.04, .04), d = lo ? 0 : (i / 5 | 0) * .32 - .16 + R.in(-.04, .04), big = R.is(.6), r = big ? .085 : .065, h = big ? R.in(.5, .58) : R.in(.36, .44);
    F.tube(u, d, 0, h, r, r, lo ? 4 : 7, red, false, 1, .8); F.tube(u, d, h, h + .06, r, .025, lo ? 4 : 7, red, false, 1, 1); if (lo) continue; F.tube(u, d, h + .06, h + .12, .022, .02, 4, M(0xb9bcbe), true, 1, 1); F.bar([u - .02, h + .13, d], [u + .1, h + .15, d + .02], .012, M(DARK)); if (big) F.bar([u + .03, h + .08, d + .02], [u + r + .01, h * .45, d + .05], .011, M(DARK)); F.box(u - r * .6, u + r * .6, h * .4, h * .68, d + r * .8, d + r + .004, M(R.of([0xe8e2d2, 0xe8d22a])), 'btu'); }
}
/** a plant in a pot: ~palm = a palm in a large ribbed concrete pot, else thin long leaves in a white one (f056) */
export function potPlant(F, R, lo, palm) {
  const g = m(L.CONCRETE, palm ? 0x9d978a : 0xd9dbd8), r = palm ? .5 : .32, h = palm ? .78 : .5, n = lo ? 6 : 10; F.tube(0, 0, 0, h, r * .8, r, n, g, false, .75, 1); F.tube(0, 0, h - .02, h, r, r * .8, n, m(L.PLASTER, 0x5a4532), true, .7, .7);
  if (!lo) F.m.fine(() => { for (let i = 0; i < 10; i++) { const a = i * .6283, c = Math.cos(a), s = Math.sin(a); F.bar([c * r * .82, .02, s * r * .82], [c * r * 1.01, h - .03, s * r * 1.01], .02, g); } });
  if (!palm) F.bar([0, h, 0], [.02, h + .6, 0], .025, W(0x7a6a50)); const k = lo ? 9 : palm ? 26 : 22, top = palm ? h : h + .6;
  for (let i = 0; i < k; i++) { // a long thin leaf that rises and bends down at its end, in three pieces
    const a = i * 2.4 + R() * .5, x = Math.cos(a), z = Math.sin(a), l = palm ? R.in(.5, .72) : R.in(.28, .4), up = palm ? R.in(.3, 1.05) : R.in(.1, .5), w = (palm ? .05 : .026) * (lo ? 1.7 : 1), c = R.of(palm ? [0x4f7a32, 0x5f8a3a, 0x3f6528, 0x6d9440] : [0x4a7a3a, 0x5a8a44, 0x3f6a30]), at = (t, v, b) => F.at(x * t * l - z * b, top + v, z * t * l + x * b), S = [[0, 0, w * .5], [.4, up * .72, w], [.78, up, w * .8], [1, up * .8, 0]];
    for (let j = 0; j < 3; j++) { const [p, q] = [S[j], S[j + 1]], f = q[2] ? [at(p[0], p[1], p[2]), at(q[0], q[1], q[2]), at(q[0], q[1], -q[2]), at(p[0], p[1], -p[2])] : [at(p[0], p[1], p[2]), at(q[0], q[1], 0), at(p[0], p[1], -p[2])], uv = f.map((_, n) => [n / 4, n % 2]), g = .7 + j * .13; F.m.face(f, uv, c, g, L.PLASTER); F.m.face([...f].reverse(), [...uv].reverse(), c, g * .78, L.PLASTER); } }
}
/** a closed stall under a grey cloth that hangs to the ground (f059) */
export function covered(F, R, lo) {
  const c = C(0x565b58), ridge = [[-1.25, .95], [-.75, 1.5], [-.15, 1.42], [.35, 1.05], [.85, 1.0], [1.25, 1.3]].map(([u, v]) => [u, v + R.in(-.04, .04), R.in(-.06, .06)]), hem = s => ridge.map(([u], i) => [u * 1.02 + R.in(-.03, .03), .03, s * (.46 + (i % 2) * .05)]), half = s => ridge.map(([u, v], i) => [u, v * .86, s * (.3 + (i % 2) * .05)]);
  for (const s of [1, -1]) { const rows = [ridge, half(s), hem(s)]; for (let j = 0; j < 2; j++) for (let i = 0; i < ridge.length - 1; i++) { const q = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]]; if (s > 0) q.reverse(); F.m.face(q.map(p => F.at(...p)), [[0, 0], [1, 0], [1, 1], [0, 1]], [0x565b58, 0x4d524f, 0x5f6461][(i + j) % 3], j ? .82 : 1, L.CLOTH); } }
  for (const [i, s] of [[0, 1], [ridge.length - 1, -1]]) { const [u, v] = ridge[i], q = [[u, v, 0], [u * 1.02, .03, .48 * s], [u * 1.02, .03, -.48 * s]]; F.m.face(q.map(p => F.at(...p)), [[.5, 0], [1, 1], [0, 1]], c.c, .85, L.CLOTH); }
}
/** three fans on stands and a heater, before an electric shop (f062) */
export function fans(F, R, lo) {
  for (const [i, u] of [-.7, 0, .7].entries()) { const h = R.in(1.15, 1.5), d = (i % 2) * .16 - .08, c = M(R.of([0xe6e6e0, 0x2a2c30, 0x3f6f9a])); F.tube(u, d, 0, .04, .2, .19, lo ? 5 : 8, M(DARK), true, 1, 1); F.bar([u, .04, d], [u, h - .1, d], .016, M(0xc9ccce)); F.box(u - .05, u + .05, h - .08, h + .08, d - .16, d - .02, c, ''); const n = lo ? 6 : 10, r = .23, p = k => { const a = k / n * 6.2832; return [u + Math.cos(a) * r, h + Math.sin(a) * r, d + .02]; };
    for (let k = 0; k < n; k++) { if (!lo) F.bar(p(k), p(k + 1), .01, c); F.m.face([F.at(u, h, d + .03), F.at(...p(k)), F.at(...p(k + 1))], [[.5, .5], [0, 0], [1, 0]], k % 2 ? 0x8f9aa2 : 0x59636b, .9, L.METAL); F.m.face([F.at(u, h, d), F.at(...p(k + 1)), F.at(...p(k))], [[.5, .5], [0, 0], [1, 0]], 0x4a5258, .7, L.METAL); } }
}
/** an upright glass fridge (f061) */
export function fridge(F, R, lo) { const c = M(0xe2e4e2); F.box(-.36, .36, .06, 1.86, -.32, .3, c, 'u', 1, .85); if (lo) { F.box(-.31, .31, .3, 1.55, .3, .306, M(0x2b3a40), 'btlru'); return; } F.box(-.36, .36, 1.62, 1.86, .3, .33, M(R.of([0xb3202a, 0x1f4f86])), 'b'); F.box(-.31, .31, .28, 1.58, .3, .31, M(0x2b3a40), 'bu'); F.box(.24, .27, .8, 1.15, .31, .35, M(0xb9bcbe), 'b'); F.m.fine(() => { for (let v = .5; v < 1.5; v += .27) F.box(-.29, .22, v, v + .13, .309, .314, M(R.of([0xc8342c, 0xd98a2a, 0x3f8a4a, 0xe6e6e0])), 'btlru'); }); for (const u of [-.33, .27]) F.box(u, u + .06, 0, .06, -.28, .26, M(DARK), 'tu'); }
/** a parked bicycle on its stand. It stands along u (f056) */
export function cycle(F, R, lo) {
  const c = M(R.of([0x1c1c20, 0x7d1a22, 0x1e3f6e])), n = lo ? 7 : 16, r = .33; for (const x of [-.53, .53]) for (let i = 0; i < n; i++) { const p = k => { const a = k / n * 6.2832; return [x + Math.cos(a) * r, r + Math.sin(a) * r, 0]; }; F.bar(p(i), p(i + 1), .016, M(DARK)); if (!lo && i % 2) F.bar([x, r, 0], p(i), .004, M(0xb9bcbe)); }
  for (const [a, b] of [[[-.53, r, 0], [-.12, .3, 0]], [[-.53, r, 0], [-.2, .78, 0]], [[-.12, .3, 0], [-.22, .92, 0]], [[-.12, .3, 0], [.36, .8, 0]], [[-.2, .78, 0], [.36, .84, 0]], [[.53, r, 0], [.36, .98, 0]]]) F.bar(a, b, .016, c); F.bar([.34, .99, -.26], [.34, .99, .26], .013, M(0xb9bcbe)); F.box(-.33, -.08, .92, .98, -.07, .07, M(DARK), ''); if (!lo) { F.box(-.8, -.32, .7, .72, -.08, .08, M(DARK), ''); F.bar([-.3, .34, .05], [-.36, .01, .16], .01, M(DARK)); }
}
/** a rail with coloured bicycle rims that hang in a row, before the cycle corner (f060) */
export function rims(F, R, lo) {
  const steel = M(0x8f9396), n = lo ? 7 : 14, r = .27; for (const u of [-1.05, 1.05]) F.bar([u, 0, 0], [u, 1.98, 0], .02, steel); F.bar([-1.05, 1.98, 0], [1.05, 1.98, 0], .018, steel);
  for (let i = 0; i < 4; i++) { const u = -.78 + i * .52, y = 1.62 + R.in(-.05, .05), t = R.in(-.35, .35), c = M(R.of([0xe6c81f, 0xe6c81f, 0x4fae3a, 0xc9ccce, 0xd9622a])), p = k => { const a = k / n * 6.2832; return [u + Math.cos(a) * r * Math.cos(t), y + Math.sin(a) * r, Math.cos(a) * r * Math.sin(t)]; }; for (let k = 0; k < n; k++) F.bar(p(k), p(k + 1), .017, c); }
}
/** plastic toys on the pavement: nets of balls, helmets, two small slides and two cars for children (f060) */
export function toys(F, R, lo) {
  const gay = [0xe6c81f, 0x57b82e, 0xc8322a, 0x2a6fc0, 0xe07a22], n = lo ? 5 : 8, ball = (u, d, y, r, c) => { F.tube(u, d, y, y + r, r * .55, r, n, c, false, .8, 1); F.tube(u, d, y + r, y + 2 * r, r, r * .55, n, c, true, 1, 1); };
  for (const [u, c] of [[-1.12, 0xe4e8ea], [-.86, 0x3f7fc0]]) { F.box(u - .11, u + .11, 0, 1.34, -.3, -.25, M(c), 'u'); for (const e of [-.11, .08]) F.box(u + e, u + e + .03, 0, 1.34, -.25, -.19, M(c), 'ub'); }
  for (let i = 0; i < (lo ? 5 : 11); i++) { const col = i % 4, row = i / 4 | 0; ball(-.5 + col * .3 + row * .13 + R.in(-.03, .03), -.18 + R.in(-.05, .05), row * .25, .14, M(R.of(gay))); }
  for (const [u, c] of [[-.55, 0xc8322a], [.35, 0x2a6fc0]]) { F.box(u - .3, u + .3, .08, .27, .1, .42, M(c), 'u', 1, .85); F.box(u - .2, u + .08, .27, .42, .13, .39, M(0xe6c81f), 'u'); if (!lo) for (const x of [-.2, .2]) for (const d of [.07, .41]) F.box(u + x - .08, u + x + .08, 0, .16, d, d + .05, M(DARK), 'u'); }
  F.box(.72, 1.2, 0, .5, -.3, .2, M(0x9a7a52), 'u'); for (let i = 0; i < (lo ? 2 : 4); i++) ball(.84 + (i % 2) * .25, -.16 + (i / 2 | 0) * .25, .5, .11, M(R.of(gay)));
}
/** a small round street tree on a thin trunk; one can walk past below its leaves (f054, before the Suzuki house) */
export function sapling(F, R, lo) {
  const bark = W(0x6b5a48), top = R.in(1.75, 1.9), [x, y, z] = F.at(0, 0, 0), a = -Math.atan2(F.rz, F.rx); F.tube(0, 0, 0, top + .3, .065, .045, lo ? 4 : 6, bark, false, .8, 1); if (!lo) for (const s of [-1, 1]) F.bar([0, top - .1, 0], [s * .32, top + .5, s * .12], .022, bark);
  F.m.plant(0, x, y + top - .15, z, .78, 1.3, .78, a, R()); F.m.plant(0, x, y + top + .35, z, .6, 1.15, .6, a + .8, R());
}
/** a flat handcart full of bananas, with sackcloth over its sides, on four bicycle wheels (f100, before the laboratories) */
export function bananas(F, R, lo) {
  const sack = C(R.of([0xa79f8f, 0xa79f8f, 0xc9c2b2])), gold = [0xf0cf1c, 0xf0cf1c, 0xe6c41a, 0xd9c22c], Y = k => m(L.PLASTER, k), top = .84;
  F.box(-.97, .97, .76, top, -.43, .43, W(0x8a6a48), lo ? 'b' : '', 1, .75); for (const d of [-1, 1]) F.box(-.98, .98, R.in(.5, .56), top + .01, d > 0 ? .425 : -.445, d > 0 ? .445 : -.425, sack, 'u', 1, .8); F.box(.965, .985, .54, top, -.43, .43, sack, 'u', 1, .8);
  // the heap: a low hill with sloping sides
  const hill = (a, d, h, q) => { const lowr = [[-a, top, d], [a, top, d], [a, top, -d], [-a, top, -d]], up = [[-a * .82, top + h, d * .4], [a * .82, top + h, d * .4], [a * .82, top + h, -d * .4], [-a * .82, top + h, -d * .4]], Z = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; F.m.face([lowr[i], lowr[k], up[k], up[i]].map(p => F.at(...p)), Z, q.c, [.6, .6, .9, .9], q.l); } F.m.face(up.map(p => F.at(...p)), Z, q.c, 1, q.l); };
  hill(.9, .39, .17, Y(lo ? 0xe0c01f : 0xb8991c)); if (lo) { F.box(-.86, .86, .1, .56, -.38, .38, M(0x3a3836), 'u'); return; }
  for (const u of [-.6, .6]) { F.bar([u, .3, -.4], [u, .3, .4], .018, M(DARK)); for (const d of [-.4, .4]) { const n = 14, at = (k, r) => [u + Math.cos(k / n * 6.2832) * r, .3 + Math.sin(k / n * 6.2832) * r, d]; for (let k = 0; k < n; k++) { F.bar(at(k, .285), at(k + 1, .285), .017, M(DARK)); if (k % 2) F.m.fine(() => F.bar([u, .3, d], at(k, .27), .006, M(0xa9acae))); } F.bar([u, .3, d], [u, .76, d], .018, M(DARK)); } }
  // hands of bananas all over it: a few fingers that bend down from one dark stalk
  const hand = (u, v, d, turn, drop) => { const G = F.sub(u, v, d, turn), c = R.of(gold); for (let i = 0; i < 5; i++) { const x = (i - 2) * .042, q = Y(R.is(.8) ? c : R.of(gold)), b = R.in(-.008, .008); bar(F.m, G.at(x * .45, .055, -.08), G.at(x, .05 + b, .03), .027, q, 1, 0, 3); bar(F.m, G.at(x, .05 + b, .03), G.at(x * 1.35, .05 + b - drop, .13), .023, q, .92, 0, 3); } bar(F.m, G.at(0, .05, -.07), G.at(0, .1, -.11), .015, Y(0x6f6a2a), 1, 0, 3); };
  F.m.fine(() => { for (let i = 0; i < 8; i++) for (const s of [1, -1]) hand(-.8 + i * .229 + R.in(-.03, .03), .87, s * .27, (s < 0 ? 3.14 : 0) + R.in(-.4, .4), .06); for (let i = 0; i < 7; i++) hand(-.66 + i * .22, 1.0 + R.in(-.01, .02), R.in(-.03, .05), (i % 3 ? 0 : 3.14) + R.in(-.6, .6), .05); for (const s of [-1, 1]) hand(s * .82, .9, 0, s * 1.57 + R.in(-.3, .3), .06); });
}
