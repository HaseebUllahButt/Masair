// The goods and the clutter of a crowded bazaar street. Seen in street films of Sarafa Bazar (July 2025): big umbrellas, handcarts,
// glass cases with gold on the step, orange water coolers, plastic chairs, bundles, cartons, towers of steel pots, cloth roofs.
// Every thing stands on (0, 0) of its frame, +d looks to the street. Sizes: FOOT in sizes.js. Where they stand: town/street-plan.js
import { L, atNight } from './mesh.js';
import { dome } from './props.js';
const m = (l, c, g = 0) => ({ l, c, g }), M = (c, g = 0) => m(L.METAL, c, g), W = c => m(L.WOOD, c), C = c => m(L.CLOTH, c), GOLD = 0xe0a92e, DARK = 0x26262a;
const shadeOf = (c, k) => [16, 8, 0].reduce((o, i) => o | Math.min(255, (c >> i & 255) * k) << i, 0);
const BRIGHT = [0x8a2f4a, 0x24476b, 0xd9b04a, 0x3f7a62, 0xe6ded0, 0xc65a3a, 0x6b4a7a, 0xb03a34, 0x2f7f8f, 0xd98aa0], SHEET = [0xd9d2c2, 0xc9c0ae, 0x4f7396, 0x3f7a62, 0xa8554a, 0xd0b878, 0x8f9aa0];
/** a sheet through a grid of points, seen from both sides */
function cloth(F, P, c, sway = 0, s = 2) { const n = P.length - 1, k = P[0].length - 1; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], uv = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / n * s, b / k * s]); F.m.face(q.map(p => F.at(...p)), uv, c, 1, L.CLOTH, 0, 0, sway); F.m.face(q.map(p => F.at(p[0], p[1] - .012, p[2])).reverse(), uv.slice().reverse(), c, .62, L.CLOTH, 0, atNight(.06), sway); } }
const heap = (F, u, v, d, r, h, mt, n = 7) => { F.tube(u, d, v, v + h * .6, r, r * .72, n, mt, false, .8, 1); F.tube(u, d, v + h * .6, v + h, r * .72, r * .2, n, mt, true, 1, 1); };

export function umbrella(F, R, lo, signs, it) { // ~pale: the sun has bleached its green (Sarafa Bazar, film 02:18)
  const pale = /~pale$/.test(it?.seed ?? ''), drawn = R.of([0x2f7a5a, 0x2f7a5a, 0xc23a30, 0xc23a30, 0x2f5f96, 0xd9a02e]), a = pale ? 0xa9ccb0 : drawn, b = pale ? 0xd3dfd0 : 0xeee6d4, edge = pale ? 0x4f9a72 : 0, n = lo ? 6 : 10, r = 1.03, tip = [0, 3.46, 0], rim = i => [Math.cos(i / n * 6.2832) * r, 3.09, Math.sin(i / n * 6.2832) * r];
  for (let i = 0; i < n; i++) { const p = rim(i), q = rim(i + 1), c = i & 1 ? b : a; F.m.face([F.at(...q), F.at(...p), F.at(...tip)], [[0, 1], [1, 1], [.5, 0]], c, 1, L.CLOTH, 0, 0, 8); if (lo) continue; F.m.face([F.at(...p), F.at(...q), F.at(...tip)], [[0, 1], [1, 1], [.5, 0]], c, .6, L.CLOTH, 0, atNight(.12), 8); const lp = [p[0], p[1] - .16, p[2]], lq = [q[0], q[1] - .16, q[2]]; F.m.face([F.at(...lq), F.at(...lp), F.at(...p), F.at(...q)].reverse(), [[0, 0], [1, 0], [1, .1], [0, .1]], edge || c, .9, L.CLOTH, 0, 0, 8); F.m.face([F.at(...lq), F.at(...lp), F.at(...p), F.at(...q)], [[0, 0], [1, 0], [1, .1], [0, .1]], edge || c, .6, L.CLOTH, 0, 0, 8); }
  F.bar([0, 0, 0], tip, .025, M(0xb9bcbe)); if (lo) { F.box(-.9, .9, 0, .8, -.4, .3, W(0x9a7a54), 'u'); return; }
  F.box(-.95, .95, .62, .68, -.45, .3, W(0x9a7a54), '', 1, .8); F.box(-.95, .95, .1, .62, .27, .3, C(R.of(BRIGHT)), 'btu', .85, .55); for (const u of [-.88, .88]) F.box(u - .03, u + .03, 0, .62, -.42, -.36, W(0x6a4630), 'tb');
  const kind = R.of([0, 1, 2]), c = [R.of(BRIGHT), R.of(BRIGHT), R.of(BRIGHT)]; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const u = -.76 + i * .38, d = -.24 + j * .34; if (kind === 0) heap(F, u, .68, d, .16, .2, m(L.PLASTER, [0xd98a2a, 0xb8402a, 0x8f9a3a, 0xe0c060, 0x7a4a2a][(i + j) % 5]), 6); else if (kind === 1) F.box(u - .15, u + .15, .68, .72 + R.in(.04, .22), d - .13, d + .13, C(R.of(BRIGHT)), ''); else F.tube(u, d, .68, .9 + (j ? 0 : .08), .09, .1, 6, M(c[i % 3]), true, .8); }
}
const LONG = 0x5f8a3a, CARROT = 0xd9742a, CAULI = 0xe9e2c8, GREENS = [[0xc23a2a, 0xb8955e, LONG], [0xa04a5c, 0xb8955e, 0xc23a2a], [CAULI, LONG, CARROT], [LONG, 0xa04a5c, CAULI]]; // tomatoes, potatoes, onions, cauliflowers; cucumbers and carrots are long
/** the flat wooden handcart: empty, or with bundles, cartons, vegetables */
export function rehri(F, R, lo, fruit) {
  const w = W(R.of([0x8a6a48, 0x7a5a3e, 0x9a7a54])), load = fruit ? R.of([3, 4, 4, 5]) : R.of([0, 1, 1, 2, 3, 3]); if (fruit) for (const d of [-.53, .53]) F.box(-1.08, 1.08, .76, .9, d - .02, d + .02, M(R.of([0xb3202a, 0xb3202a, 0x1f6a4a, 0x2a5f96])), lo ? 'b' : ''); F.box(-1.05, 1.05, .74, .8, -.52, .52, w, lo ? 'b' : '', 1, .75); if (lo) F.box(-.8, .8, .1, .74, -.4, .4, M(0x3a3836), 'u');
  else { for (const d of [-.5, .5]) F.box(-1.1, 1.1, .66, .74, d - .03, d + .03, w, '', .9, .7); for (const u of [-.68, .68]) { F.bar([u, .29, -.5], [u, .29, .5], .025, M(DARK)); for (const d of [-.53, .53]) { const G = F.sub(u, .29, d), n = 14, Z = [[0, 0], [0, 0], [0, 0], [0, 0]]; for (let i = 0; i < n; i++) { const p = (k, r, e = 0) => G.at(Math.cos(k / n * 6.2832) * r, Math.sin(k / n * 6.2832) * r, e); F.m.face([p(i, .28, .025), p(i + 1, .28, .025), p(i + 1, .22, .025), p(i, .22, .025)].reverse(), Z, 0x262527, 1, L.METAL); F.m.face([p(i, .28, -.025), p(i + 1, .28, -.025), p(i + 1, .22, -.025), p(i, .22, -.025)], Z, 0x262527, 1, L.METAL); F.m.face([p(i, .28, -.025), p(i, .28, .025), p(i + 1, .28, .025), p(i + 1, .28, -.025)].reverse(), Z, 0x3a383a, 1, L.METAL); /* a tyre with a tread, or it vanishes when seen along its edge */ if (i % 2 === 0) F.m.fine(() => F.bar([u, .29, d], [u + Math.cos(i / n * 6.2832) * .24, .29 + Math.sin(i / n * 6.2832) * .24, d], .01, M(0xa9acae))); } F.bar([u, .29, d], [u, .7, d], .022, M(DARK)); } } }
  if (load === 1) for (let i = 0; i < 4; i++) tied(F, lo, -.75 + i * .5, .8, R.in(-.12, .12), R.in(.22, .27), C(R.of([0xe6ded0, 0xd9cdb4, 0x4f7396, 0xb8a888, 0xc65a3a])), R.in(.8, 1.15));
  else if (load === 2) for (let i = 0; i < (lo ? 2 : 5); i++) { const u = -.8 + (i % 3) * .55, v = .8 + (i / 3 | 0) * .36; F.box(u, u + .5, v, v + .35, -.3 + R.in(-.06, .06), .24, m(L.PLASTER, R.of([0xb8925e, 0xa8834f, 0xc4a070])), 'u', 1, .85); }
  else if (load >= 3) { // fruit and vegetables in low heaps, each piece to be seen from close by
    const veg = load === 3 && !fruit && R.of(GREENS), K = veg ? veg : load === 4 ? [0xe8c23a, 0xe8c23a, 0xd8c84a] : load === 5 ? [0xe8862a, 0xe8862a, 0xf0a03a] : [0x8aa03a, 0xc23a2a, 0xd9b04a], n = lo ? 2 : 3; for (let i = 0; i < n; i++) { const c = K[i % 3], w = lo ? .5 : .33, u0 = lo ? -.5 + i : -.7 + i * .7, G = F.sub(u0, .8, 0); G.box(-w, w, 0, .1, -.42, .42, m(L.PLASTER, shadeOf(c, .82)), lo ? 'b' : 'b', 1, .7); G.box(-w * .66, w * .66, .1, .2, -.27, .27, m(L.PLASTER, shadeOf(c, .9)), 'b', 1, .8); if (lo) continue;
      F.m.fine(() => { for (const [v, a, b, nu, nd] of [[.1, .27, .35, 4, 5], [.2, .15, .19, 3, 3]]) for (let x = 0; x < nu; x++) for (let y = 0; y < nd; y++) { if (v < .15 && x > 0 && x < nu - 1 && y > 0 && y < nd - 1) continue; const u = -a + 2 * a * x / (nu - 1) + R.in(-.02, .02), d = -b + 2 * b * y / (nd - 1) + R.in(-.02, .02), q = m(L.PLASTER, shadeOf(c, R.in(.88, 1.1))); if (load === 4) { const H = G.sub(u, v - .02, d, R.in(-.7, .7)); H.box(-.1, .1, .02, .07, -.075, .075, q, 'b', 1, .7); H.box(-.13, -.08, .05, .1, -.03, .03, m(L.PLASTER, 0x6a5a2a), 'b'); } else if (veg && (c === LONG || c === CARROT)) { const H = G.sub(u, v - .01, d, R.in(-.5, .5)); H.box(-.13, .13, .01, .06, -.028, .028, q, 'b', 1, .75); } else { dome(G, u, v + .035, d, c === CAULI ? .095 : .067, q, 7, [[-.25, .97], [.55, .83]]); } } }); } }
}
/** a glass case with gold on trays, as jewellers put it on their step. phone: telephones and covers in their boxes */
export function glassCase(F, R, phone) {
  const w = W(R.of([0x8a5a30, 0x6a4024, 0xe6ded0])); F.box(-.72, .72, 0, .5, -.27, .27, w, 'u', 1, .65); F.box(-.72, .72, .5, .54, -.27, .27, C(R.of([0x7a1f2a, 0x1f2a4a, 0xf0e8d8])), 'b', 1); const g = M(0xc9b070); for (const u of [-.71, .71]) for (const d of [-.26, .26]) F.bar([u, .5, d], [u, 1.02, d], .012, g); F.box(-.73, .73, 1.02, 1.05, -.28, .28, m(L.OFFICE, 0xb9cccc), '', 1); F.box(-.7, .7, .99, 1.01, .2, .24, M(0xfff0c8, atNight(1)), 't');
  if (phone) { F.box(-.68, .68, .545, .57, -.22, .24, M(0xdfe3e6), 'b'); F.box(-.68, .68, .57, .74, -.24, -.12, M(0xc9ced2), 'b', 1, .8);
    for (const [d, v] of [[-.18, .74], [.06, .57]]) for (let i = 0; i < 8; i++) { const u = -.6 + i * .171, h = v > .6 ? R.in(.13, .19) : .012, c = R.of([0xf2f2f0, 0xf2f2f0, 0x1d2430, 0x24476b, 0xc65a3a, 0x3f7a62]); if (v > .6) F.box(u - .055, u + .055, v, v + h, d - .03, d + .03, C(c), 'b'); else F.m.fine(() => F.box(u - .042, u + .042, v, v + h, d - .08, d + .08, M(R.of([0x15171c, 0x15171c, 0x2a3c5a, 0xd8d8dc])), 'b')); } return; }
  // a sloping velvet board with necklaces, and flat trays with rings and bangles before it
  const pic = (u0, u1, k) => { F.m.face([F.at(u0, .56, .02), F.at(u1, .56, .02), F.at(u1, .97, -.2), F.at(u0, .97, -.2)], [[k, .34], [k + (u1 - u0), .34], [k + (u1 - u0), 0], [k, 0]], 0xffffff, 1, L.GOLD, 0, 70); }; const cut = R.in(-.2, .25); pic(-.68, cut - .02, R.of([0, .5, 1])); pic(cut + .02, .68, R.of([.25, .75, 1.25]));
  for (let i = 0; i < 4; i++) { const u = -.51 + i * .34, c = C(R.of([0x7a1f2a, 0xf0e8d8, 0x1f2a4a])); F.box(u - .14, u + .14, .545, .57, .05, .22, c, 'b'); F.m.fine(() => { for (const x of [-.08, 0, .08]) F.tube(u + x, .135, .57, .592, .032, .026, 6, M(GOLD, atNight(.35)), true); }); }
}
/** the orange drinking water cooler on its steel stand */
export function water(F, R) { const c = M(R.of([0xe0642a, 0xe0642a, 0x2f6fae, 0xc23a30])); for (const [u, d] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) F.bar([u, 0, d], [u * .85, .62, d * .85], .015, M(0x8b8f92)); F.box(-.22, .22, .6, .63, -.22, .22, M(0x8b8f92), ''); F.tube(0, 0, .63, 1.04, .15, .17, 14, c, false, .8, 1); F.tube(0, 0, 1.04, 1.11, .18, .13, 14, M(0xeee6d8), true); F.box(-.025, .025, .69, .74, .15, .21, M(0xeee6d8), ''); if (R.is(.6)) F.tube(.12, .1, .63, .73, .035, .04, 6, M(0xc9ccce), true); }
/** plastic chairs and a stool before a shop */
export function chairs(F, R) { const c = M(R.of([0xb8322a, 0xb8322a, 0x2f5f96, 0xe9e2d2, 0x3f7a5a])); const one = (u, turn) => { const G = F.sub(u, 0, 0, turn); G.box(-.22, .22, .4, .44, -.21, .21, c, '', 1, .8); G.box(-.22, .22, .44, .88, -.23, -.19, c, 'b', 1, .85); for (const x of [-.2, .2]) { for (const d of [-.19, .19]) G.box(x - .02, x + .02, 0, .4, d - .02, d + .02, c, 'tb', .8); G.box(x - .02, x + .02, .6, .63, -.2, .17, c, '', .95); } }; one(-.38, R.in(-.3, .3)); if (R.is(.55)) one(.36, R.in(-.4, .3)); else { const s = M(R.of([0xd9b83a, 0xe9e2d2])); F.box(.2, .52, .42, .46, -.16, .16, s, ''); for (const u of [.22, .5]) for (const d of [-.14, .14]) F.box(u - .02, u + .02, 0, .42, d - .02, d + .02, s, 'tb', .8); } }
/** goods wrapped in cloth and plastic, one on the other */
export function bundle(F, R, lo) { const K = [0xe0dbcf, 0xd6cdb8, 0x2f5fa0, 0xc9b890, 0x6a8a5a, 0x9c4a4a, 0xb98a4a, 0x7a6a8a]; for (const [u, d, v] of lo ? [[0, 0, 0]] : [[-.28, .06, 0], [.28, -.04, 0], [0, 0, .42]]) if (v === 0 || R.is(.7)) tied(F, lo, u, v, d, lo ? .42 : .27, C(R.of(K))); }
/** one bundle: rings from the ground to the knot, with slack folds that run up to it */
function tied(F, lo, u, v, d, r, c, tall = 1) {
  const n = lo ? 8 : 14, S = lo ? [[0, .8], [.13, 1], [.36, .86], [.5, .1]] : [[0, .78], [.07, .95], [.17, 1], [.28, .95], [.38, .74], [.46, .4], [.5, .14]], at = (k, i) => { const a = i / n * 6.2832, f = 1 - (lo ? 0 : .07 * (k / S.length) * (1 + Math.sin(a * 7 + v * 9))), q = S[k][1] * r * f; return F.at(u + Math.cos(a) * q, v + S[k][0] * tall, d + Math.sin(a) * q); }, T = [[0, 0], [.2, 0], [.2, .15], [0, .15]];
  for (let k = 0; k + 1 < S.length; k++) for (let i = 0; i < n; i++) F.m.face([at(k, i + 1), at(k, i), at(k + 1, i), at(k + 1, i + 1)], T, c.c, .62 + .38 * Math.min(1, (k + 1) / 3), c.l); if (!lo) F.tube(u, d, v + .49 * tall, v + .49 * tall + .09, .04, .09, 8, c, true);
}
/** cardboard boxes in a pile that is not quite straight */
export function cartons(F, R, lo) { const h = R.of([2, 3, 4]); for (let k = 0; k < h; k++) for (const u of lo ? [-.25] : [-.52, .01]) { if (k === h - 1 && u > 0 && !lo) continue; const o = R.in(-.02, .02), v = k * .36; F.box(u + o, u + (lo ? .8 : .5) + o, v, v + .355, -.3 + o, .3 + o, m(L.PLASTER, R.of([0xb8925e, 0xa8834f, 0xc4a070, 0xd9d2c4])), 'b', 1, .85); if (!lo) F.box(u + .2 + o, u + .28 + o, v, v + .357, -.301 + o, .302 + o, M(0xd9c090), 'b'); } }
/** steel pots, one on the other, up to the hip or the chest */
export function pots(F, R) { const top = R.in(.45, .85); let v = 0, r = .3; for (let i = 0; v < top; i++) { const h = r * .5; F.tube(0, 0, v, v + h, r * .82, r, 16, M(i % 4 === 3 ? 0x9a6a38 : 0x8f9397), false, .55, 1); F.tube(0, 0, v + h, v + h + .02, r * 1.05, r, 16, M(0xb9bcbf), true); v += h + .02; r = Math.max(.17, r - .014); } }
export function cone(F) { const c = M(0xe0582a); F.box(-.19, .19, 0, .04, -.19, .19, c, 'b', .9); F.tube(0, 0, .04, .3, .13, .09, 8, c, false); F.tube(0, 0, .3, .45, .09, .065, 8, M(0xf2efe6, 20), false); F.tube(0, 0, .45, .72, .065, .025, 8, c, true); }
/** a table with a heap of clothes, rows of shoes, or books */
export function stand(F, R, lo, kind = 0) {
  const c = C(R.of(BRIGHT)), top = .78; F.box(-.9, .9, top - .05, top, -.42, .42, W(0x8a6a48), 'b', 1); F.box(-.9, .9, .12, top - .05, .39, .41, c, 'btu', .9, .55); for (const s of [-1, 1]) F.box(s * .89 - .01, s * .89 + .01, .12, top - .05, -.4, .4, c, 'btu', .8, .5); if (lo) { F.box(-.8, .8, top, top + .2, -.34, .34, C(R.of(BRIGHT)), 'b'); return; }
  if (kind === 0) for (let i = 0; i < 11; i++) { const u = R.in(-.72, .72), d = R.in(-.26, .26); heap(F, u, top, d, R.in(.13, .2), R.in(.1, .3), C(R.of(BRIGHT)), 6); }
  else if (kind === 1) for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const u = -.76 + i * .21, d = -.28 + j * .27, k = M(R.of([0x2a201c, 0x6a3a20, 0x1c1c20, 0xb03a34, 0xe6ded0, 0x24476b])); for (const o of [0, .075]) { F.box(u + o, u + o + .065, top, top + .05, d - .1, d + .12, k, 'b'); F.box(u + o, u + o + .065, top + .05, top + .1, d - .1, d, k, 'b'); } }
  else for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const u = -.74 + i * .29, d = -.2 + j * .38, n = R.of([2, 4, 6]); for (let k = 0; k < n; k++) { const o = R.in(-.015, .015); F.box(u - .1 + o, u + .1 + o, top + k * .035, top + .033 + k * .035, d - .14, d + .14, M(R.of([0x24476b, 0xb03a34, 0x3f7a62, 0xe6ded0, 0xd9b04a, 0x6b4a7a])), 'b'); } }
}
/** a cloth or plastic roof on four thin posts, with a lamp under it. w, d: half its width and depth */
export function shade(F, R, lo, w, d) {
  const c = R.of(SHEET), hi = 2.86, low = 2.34; const nu = lo ? 1 : 4, nd = lo ? 1 : 2, G = []; for (let i = 0; i <= nu; i++) { G.push([]); for (let j = 0; j <= nd; j++) { const u = -w + 2 * w * i / nu, k = j / nd, sag = lo ? 0 : .14 * Math.sin(Math.PI * i / nu) * Math.sin(Math.PI * (.2 + .6 * k)); G[i].push([u, hi + (low - hi) * k - sag, -d + 2 * d * k]); } }
  cloth(F, G, c, lo ? 0 : 6, w); if (lo) return; for (const u of [-w + .04, w - .04]) { F.bar([u, 0, d - .05], [u, low + .06, d - .05], .024, W(0xa88a5c)); F.bar([u, 0, -d + .05], [u, hi + .06, -d + .05], .024, W(0xa88a5c)); F.bar([u, low, d - .05], [u, hi, -d + .05], .016, W(0xa88a5c)); } F.bar([-w, low, d - .05], [w, low, d - .05], .018, W(0xa88a5c));
  F.bar([0, hi - .2, 0], [0, 2.22, 0], .006, M(DARK)); F.tube(0, 0, 2.13, 2.22, .035, .03, 6, M(0xfff0d0, atNight(1)), true);
}
/** cloth from house to house over the lane. s: half its length along the lane, half: half the way across */
export function tarp(F, R, lo, s, half) {
  const c = R.of(SHEET), nu = lo ? 2 : 5, nd = lo ? 2 : 6, G = [], lean = R.in(-.12, .12); for (let i = 0; i <= nu; i++) { G.push([]); for (let j = 0; j <= nd; j++) { const a = i / nu, k = j / nd; G[i].push([(-s + 2 * s * a) * (1 - .12 * Math.sin(Math.PI * k)), .6 + lean * (k * 2 - 1) - .42 * Math.sin(Math.PI * k) + .1 * Math.cos(a * 6.28), (-1 + 2 * k) * (half - .35)]); } }
  cloth(F, G, c, 5, s); if (lo) return; for (const [i, j] of [[1, 2], [3, 4], [2, 3]]) { const p = G[i][j]; F.bar(p, [p[0], p[1] - .22, p[2]], .006, M(DARK)); F.tube(p[0], p[2], p[1] - .3, p[1] - .22, .04, .03, 6, M(0xfff0d0, atNight(1)), true); } for (const i of [0, nu >> 1, nu]) for (const [j, e] of [[0, -1], [nd, 1]]) { const p = G[i][j]; F.bar(p, [p[0], .68 + lean * e, e * half], .008, M(0xc9c0a8)); }
}
/** what a porter carries on his head: a bundle or a flat basket */
export function load(F, R) { if (R.is(.5)) { const c = C(R.of([0xe6ded0, 0xd9cdb4, 0x4f7396, 0xb03a34])); F.tube(0, 0, 0, .16, .2, .27, 8, c, false, .7, .95); F.tube(0, 0, .16, .34, .27, .06, 8, c, true); } else { F.tube(0, 0, 0, .1, .2, .3, 10, W(0xa88a5c), true, .7, 1); for (let i = 0; i < 5; i++) heap(F, Math.cos(i * 1.257) * .15, .1, Math.sin(i * 1.257) * .15, .09, .11, m(L.PLASTER, R.of([0xd98a2a, 0xb8402a, 0x7aa04a])), 6); } }
/** a big cooking pan on a brick stove, with ladle and lid, as before the food shops */
export function degh(F, R, lo) { const steel = R.is(.6) ? 0xa9adb0 : 0x7a6a58; F.tube(0, 0, 0, .46, .5, .46, lo ? 6 : 12, m(L.BRICK, 0xa06a50), false, .6, .9); F.tube(0, 0, .46, .72, .4, .52, lo ? 6 : 14, M(steel), false, .7, 1); F.tube(0, 0, .72, .98, .52, .36, lo ? 6 : 14, M(steel), R.is(.45), .85, 1.05); if (lo) return; F.tube(0, 0, .96, 1.0, .4, .4, 14, M(0xc9ccce), false, 1); F.tube(0, 0, .9, .93, .35, .33, 12, m(L.PLASTER, R.of([0xb8621e, 0xd9b45a, 0x8a3a1e])), true); F.bar([.1, .92, 0], [.42, 1.25, -.12], .012, M(0xc9ccce)); F.box(-.16, .16, .06, .3, .44, .5, m(L.BRICK, 0xff7a2a, atNight(.8)), 'f'); }
/** string beds: one on its legs, or two or three on top of each other, or on edge against the wall */
export function charpai(F, R, lo) { const w = W(R.of([0x8a5a38, 0xa8743e, 0x7a2f2a, 0xc9a86a])), net = C(R.of([0xe6ded0, 0xd9cdb4, 0xc65a3a, 0x3f7a62])), n = R.of([1, 2, 3]), one = v => { F.box(-.92, .92, v + .36, v + .4, -.42, .42, net, '', 1, .7); for (const d of [-.45, .45]) F.box(-.95, .95, v + .35, v + .42, d - .03, d + .03, w, lo ? 'b' : ''); if (lo) return; for (const u of [-.95, .95]) { F.box(u - .03, u + .03, v + .35, v + .42, -.45, .45, w, ''); for (const d of [-.45, .45]) F.tube(u * .985, d, v, v + .5, .026, .034, 6, w, true); } }; for (let i = 0; i < n; i++) one(i * .5); }
/** one brick arch of the rebuilt market street: two half piers, a round arch, a black board with bright letters. sign = a cell of the group `neon` */
export function arcade(F, R, lo, r) {
  // thin pale bricks, 23 x 6 cm with their joint, more yellow than the bricks of the houses (film yHsts0tdhkU, 02:30 and 03:40)
  const wall = 0xd9cda9, U = 1.5, V = 1.05, D = .33, top = 4.72, a = 1.86, spring = 2.35, rise = 1.42, n = lo ? 5 : 12, P = i => { const t = i / n * Math.PI; return [-Math.cos(t) * a, spring + Math.sin(t) * rise]; };
  const uv = q => q.map(p => [p[0] / U, -p[1] / V]), brick = (G, u0, u1, v0, v1, d, ao = 1, low = ao) => G.m.face([G.at(u0, v0, d), G.at(u1, v0, d), G.at(u1, v1, d), G.at(u0, v1, d)], uv([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), wall, [low, low, ao, ao], L.BRICK), back = F.sub(0, 0, 0, Math.PI);
  for (const s of [-1, 1]) { const u0 = s < 0 ? -2.21 : a, u1 = s < 0 ? -a : 2.21; for (const G of [F, back]) { brick(G, u0, u1, -.35, spring, D, 1, .6); brick(G, u0, u1, spring, top, D); } // two faces of the pier, then its sides
    for (const [p, e, v] of [[u0, -1, s < 0 ? top : spring], [u1, 1, s < 0 ? spring : top]]) F.m.face([F.at(p, -.35, e * D), F.at(p, -.35, -e * D), F.at(p, v, -e * D), F.at(p, v, e * D)], uv([[0, -.35], [2 * D, -.35], [2 * D, v], [0, v]]), wall, [.6, .6, 1, 1], L.BRICK);
    if (!lo) F.box(s < 0 ? -2.21 : a - .03, s < 0 ? -a + .03 : 2.21, 0, .28, -D - .03, D + .03, m(L.STONE, 0xb5ae9e), 'bu', .9, .6); }
  for (let i = 0; i < n; i++) { const [u0, v0] = P(i), [u1, v1] = P(i + 1); for (const s of [1, -1]) { const q = [[u0, v0], [u1, v1], [u1, top], [u0, top]], f = q.map(p => F.at(p[0], p[1], D * s)); F.m.face(s > 0 ? f : f.reverse(), s > 0 ? uv(q) : uv(q).reverse(), wall, 1, L.BRICK); if (!lo) { const k = p => [p[0] * 1.09, spring + (p[1] - spring) * 1.1 + .02], w = [[u0, v0], [u1, v1], k([u1, v1]), k([u0, v0])].map(p => F.at(p[0], p[1], (D + .012) * s)); F.m.hush(() => F.m.face(s > 0 ? w : w.reverse(), [[0, 0], [.2, 0], [.2, .2], [0, .2]], 0xcbbb93, 1, L.BRICK)); } }
    F.m.face([F.at(u0, v0, D), F.at(u0, v0, -D), F.at(u1, v1, -D), F.at(u1, v1, D)], [[0, 0], [.44, 0], [.44, .28], [0, .28]], 0xc6b993, .72, L.BRICK); }
  F.box(-2.21, 2.21, top, top + .12, -D - .06, D + .06, m(L.CONCRETE, 0xb9b0a2), 'u'); for (const s of [1, -1]) { const G = s > 0 ? F : F.sub(0, 0, 0, Math.PI); G.box(-1.5, 1.5, 3.98, 4.62, D, D + .1, m(L.PANEL, 0x0c0c0e), 'b'); if (r) G.sign(-1.28, 1.28, 3.99, 4.61, D + (lo ? .13 : .112), r, 230); }
  F.m.hush(() => { for (const u of [-2.03, 2.03]) for (const s of [1, -1]) F.box(u - .06, u + .06, 2.5, 2.62, s > 0 ? D : -D - .08, s > 0 ? D + .08 : -D, M(0xffd9a0, atNight(.5)), ''); }); if (lo) { F.m.light(...F.at(0, 0, .5), 0xffd2a0, .2, 2.6); F.m.light(...F.at(0, 0, -1.6), 0xcfe6ff, .85, 5.5); /* the film: white light from the shops and from the tall masts, only the small lamps on the brick are warm */ }
}
/** a black lamp post with two glass heads */
export function lampPost(F, R, lo) { const k = M(0x1d1d20); F.tube(0, 0, 0, .5, .13, .07, lo ? 5 : 10, k, false); F.tube(0, 0, .5, 3.6, .055, .045, lo ? 4 : 8, k, false); F.box(-.32, .32, 3.55, 3.6, -.025, .025, k, ''); for (const u of [-.3, .3]) { F.tube(u, 0, 3.62, 3.95, .06, .11, lo ? 5 : 8, m(L.OFFICE, 0xfff1d6, atNight(1)), false); F.tube(u, 0, 3.95, 4.12, .13, .02, lo ? 5 : 8, k, true); } if (lo) F.m.light(...F.at(0, 0, 0), 0xfff0dc, .6, 7); }
/** a tall floodlight mast over the walking lane: one white head, or a ring of six at the open end (film yHsts0tdhkU, 01:55 to 03:35). The light is a soft spot in the ground picture (look/night.js), not a real light */
export function flood(F, R, lo, ring = false) { const H = ring ? 12.6 : 10, k = M(0xaeb3b6), n = lo ? 5 : 8; F.box(-.24, .24, 0, .16, -.24, .24, m(L.CONCRETE, 0xa9a59c), 'u'); F.tube(0, 0, .16, H, .11, .055, n, k, false); if (!lo) F.box(-.09, .09, .7, 1.15, .08, .14, M(0x8d9296), 'b');
  const head = (G, d) => { G.bar([0, H - .1, 0], [0, H + .04, d], .03, k); G.box(-.22, .22, H - .02, H + .12, d - .16, d + .2, k, 'u'); G.m.hush(() => { G.box(-.19, .19, H - .06, H - .02, d - .13, d + .17, M(0xf2f8ff, atNight(1)), 't'); }); };
  if (ring) for (let i = 0; i < 6; i++) head(F.sub(0, 0, 0, i * Math.PI / 3), .85); else head(F, .3);
  if (lo) F.m.light(...F.at(0, H - 2.9, 0), 0xbee0ff, ring ? 3.2 : 2.6, ring ? 20 : 16); }
/** a wall of hanging shoes, shoe boxes below */
export function shoeWall(F, R, lo) { F.box(-.92, .92, .62, 2.05, -.3, -.24, M(0xd9d6cc), 'u', 1); F.wall(-.9, .9, .64, 2.03, -.232, m(L.SHOES, 0xffffff, 60)); F.m.hush(() => {}); const K = [0x6a2f7a, 0x6a2f7a, 0xb03a34, 0x2f5f96, 0xe6ded0]; if (lo) { F.box(-.9, .9, 0, .58, -.28, .1, m(L.PLASTER, K[R() * 5 | 0]), 'b'); return; } for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { if (j === 3 && R.is(.4)) continue; const u = -.9 + i * .36, o = R.in(-.015, .015); F.box(u + o, u + .34 + o, j * .145, j * .145 + .14, -.26, R.in(.06, .14), m(L.PLASTER, K[(i * 2 + (j > 1 ? 1 : 0)) % 5]), 'b', 1, .85); } }
/** printed cloth on a frame: eight pieces, each another print */
export function swatch(F, R, lo) { const k = M(0xe9e6de); for (const u of [-.88, .88]) { F.bar([u, 0, 0], [u, 1.74, 0], .018, k); F.bar([u, .03, -.2], [u, .03, .2], .018, k); } F.bar([-.88, 1.74, 0], [.88, 1.74, 0], .016, k); const K = [0x8a2f4a, 0x24476b, 0xd9b04a, 0x3f7a62, 0xe6ded0, 0xb03a34, 0x2f7f8f, 0xd98aa0, 0x6b4a7a]; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const u = -.85 + i * .43, v = .22 + j * .76, a = R.of(K), b = R.of(K); for (const s of [1, -1]) { const G = s > 0 ? F : F.sub(0, 0, 0, Math.PI), u0 = s > 0 ? u : -u - .41; G.wall(u0, u0 + .41, v, v + .74, .012, C(a)); if (!lo) F.m.fine(() => { for (let x = 0; x < 3; x++) for (let y = 0; y < 5; y++) { const p = u0 + .07 + x * .13 + (y % 2) * .04, q = v + .08 + y * .14; G.wall(p, p + .055, q, q + .06, .02, C(b)); } }); } } }
/** three shop dummies in dresses */
export function dummies(F, R, lo) { for (let i = 0; i < 3; i++) { const u = -.58 + i * .58, c = C(R.of([0x8a2f4a, 0x24476b, 0x3f7a62, 0x2b2a2e, 0xb03a34, 0x6b4a7a, 0xd9b04a, 0xe6ded0])), s = M(0xe9e2d6), n = lo ? 5 : 10; F.tube(u, 0, 0, .04, .2, .2, n, M(0x8b8f92), true); F.bar([u, .04, 0], [u, .55, 0], .02, M(0x8b8f92)); F.tube(u, 0, .42, .98, .24, .13, n, c, false, .7, .95); F.tube(u, 0, .98, 1.3, .13, .185, n, c, false, .9, 1); F.tube(u, 0, 1.3, 1.42, .185, .05, n, c, false, 1, 1); if (lo) { F.box(u - .07, u + .07, 1.44, 1.68, -.08, .08, s, 'u'); continue; } F.tube(u, 0, 1.4, 1.48, .045, .045, 8, s, false); F.tube(u, 0, 1.48, 1.6, .06, .085, 9, s, false); F.tube(u, 0, 1.6, 1.71, .085, .03, 9, s, true); for (const e of [-1, 1]) F.bar([u + e * .17, 1.34, 0], [u + e * .22, .86, .05], .04, c); } }
/** goods on a cloth on the ground, before a seller on a low stool: clothes, shoes, steel and plastic ware, vegetables, or caps and bangles */
export function spread(F, R, lo) {
  const kind = R() * 5 | 0, sheet = C(R.of([0xd9d2c2, 0x4f7396, 0xa8554a, 0x3f7a62, 0xc9b890, 0x8a2f4a, 0x2f5fa0]));
  F.box(-.98, .98, .005, .03, -.42, .68, sheet, 'b', 1); if (lo) { F.box(-.8, .8, .03, .2, -.28, .52, C(R.of(BRIGHT)), 'b'); return; }
  F.m.fine(() => F.box(-.9, .9, .03, .034, -.34, .6, C(shadeOf(sheet.c, .82)), 'blrtu')); const at = (i, n, j, k) => [-.82 + (i + .5) * 1.64 / n + R.in(-.03, .03), -.3 + (j + .5) * .86 / k + R.in(-.03, .03)];
  if (kind === 0) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const [u, d] = at(i, 5, j, 2); heap(F, u, .03, d, R.in(.16, .22), R.in(.14, .34), C(R.of(BRIGHT)), 6); }
  else if (kind === 1) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const [u, d] = at(i, 7, j, 4), k = M(R.of([0x2a201c, 0x6a3a20, 0x1c1c20, 0xb03a34, 0xe6ded0, 0x24476b, 0xc98a3a])); for (const o of [-.07, .01]) { F.box(u + o, u + o + .065, .03, .07, d - .08, d + .1, k, 'b'); F.box(u + o, u + o + .065, .07, .12, d - .08, d, k, 'b'); } }
  else if (kind === 2) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const [u, d] = at(i, 5, j, 2), k = M(R.of([0xb9bcbf, 0xb9bcbf, 0xc23a30, 0x2f5f96, 0x2f8f5a, 0xe0b030])), n = R.of([1, 2, 3]); for (let q = 0; q < n; q++) { F.tube(u, d, .03 + q * .07, .12 + q * .07, .1, .16, 10, k, false, .7, 1); if (q === n - 1) F.tube(u, d, .1 + q * .07, .121 + q * .07, .16, .152, 10, M(shadeOf(k.c, .7)), true); } }
  else if (kind === 3) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const [u, d] = at(i, 4, j, 2); heap(F, u, .03, d, .2, R.in(.16, .26), m(L.PLASTER, R.of([0xb8402a, 0xd98a2a, 0x6f9a3a, 0xe0c060, 0x7a3a6a, 0x4f7a34])), 8); }
  else for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const [u, d] = at(i, 6, j, 3); if (j) F.tube(u, d, .03, .12, .1, .085, 8, C(R.of([0xf0ece0, 0xf0ece0, 0x2b2a2e, 0x8a5a38, 0x3f7a62])), true); else F.tube(u, d, .03, .17, .055, .055, 7, M(R.of([0xd9a02e, 0xc23a50, 0x3f9a7a, 0x7a4aa0])), true); }
  F.tube(0, -.72, 0, .28, .17, .15, 7, W(0x8a5a38), true, .7, 1); F.box(.8, .92, .03, .2, .5, .62, M(0xf4f8ff, atNight(1)), 'b'); // the low stool, and a lamp with a battery
}
/** full bags and sacks that a buyer or a seller has put down */
export function bags(F, R, lo) { for (let i = 0; i < (lo ? 2 : 3); i++) { const u = -.32 + i * .32, d = R.in(-.1, .1), c = R.of([0xe9e6de, 0xe9e6de, 0x2f5f96, 0xc23a30, 0x2b2a2e, 0xd9b04a, 0x5a8f4a]), h = R.in(.26, .44); if (R.is(.55)) { F.tube(u, d, 0, h * .55, .12, .17, lo ? 5 : 8, C(c), false, .65, .95); F.tube(u, d, h * .55, h, .17, .06, lo ? 5 : 8, C(c), true); } else { F.box(u - .14, u + .14, 0, h, d - .08, d + .08, C(c), 'b', 1, .75); if (!lo) for (const s of [-.07, .07]) F.bar([u + s, h, d], [u + s * .3, h + .13, d], .008, C(shadeOf(c, .7))); } } }
/** low stools round a crate with glasses of tea */
export function stools(F, R, lo) { const c = [0x9a4640, 0x2f5f96, 0x43695a, 0xe0b030]; for (const u of [-.42, .42]) F.tube(u, R.in(-.1, .1), 0, .34, .15, .13, lo ? 5 : 8, M(R.of(c)), true, .7, 1); if (lo) return; F.box(-.16, .16, 0, .3, -.13, .13, W(0xa88a5c), 'b', 1, .7); for (const [u, d] of [[-.08, -.04], [.07, .05]]) F.tube(u, d, .3, .38, .025, .032, 6, M(0xb8703a), true); }
/** painted steel trunks, one on the other, the smallest on top: Iqbal Road is the old Trunk Bazaar. Flowers and a border on the front, a hasp and a lock */
export function trunks(F, R, lo) {
  const K = [0x2f6b4a, 0x24507f, 0x8a2a2a, 0x2b2d33, 0x3a7f86, 0x9a9ea2, 0xb98a2e]; let v = .02, w = R.in(.5, .57), d = R.in(.32, .37); for (let i = 0, n = R.of([2, 3, 3, 4]); i < n; i++) { const h = w * .72, o = R.in(-.02, .02), c = R.of(K), rim = M(c === 0x9a9ea2 ? 0x5d6165 : 0xc9b26a), D = d + o;
    F.box(-w + o, w + o, v, v + h, -d, D, M(c), v < .1 ? 'b' : '', 1, .82); if (!lo) { F.box(-w + o - .008, w + o + .008, v + h * .7, v + h * .74, -d - .008, D + .008, rim, 'bt'); F.m.fine(() => { for (const u of [-.55, .55]) { F.wall(o + u * w - .1, o + u * w + .1, v + h * .16, v + h * .56, D + .006, M(R.of([0xd9b04a, 0xe6ded0, 0xc23a30]))); F.wall(o + u * w - .05, o + u * w + .05, v + h * .26, v + h * .46, D + .012, M(R.of([0xb03a34, 0x2f7f8f, 0xd98aa0]))); } F.box(o - .045, o + .045, v + h * .56, v + h * .78, D, D + .02, M(0xb9bcbf), 'b'); }); }
    v += h + .012; w *= R.in(.84, .94); d *= .95; if (v > 1.3) break; } }
/** a carpet shown on a stand, with rolled carpets beside and before it: Canning Road */
export function rugs(F, R, lo) {
  const K = [0x8a2326, 0x6a1f2a, 0x1f3557, 0x9a4a22, 0x2f4a3a, 0xb08a4a], c = R.of(K), t = R.of([0xd9c08a, 0xe6d8b8, 0xc98a4a]), W2 = .56, G = F.sub(-.3, 0, -.12, 0); for (const u of [-W2 - .03, W2 + .03]) F.bar([-.3 + u, 0, -.14], [-.3 + u, 1.84, -.14], .02, W(0x6a4a30)); F.bar([-.92, 1.84, -.14], [.32, 1.84, -.14], .02, W(0x6a4a30));
  for (const s of lo ? [1] : [1, -1]) { const H = s > 0 ? G : G.sub(0, 0, 0, Math.PI); H.wall(-W2, W2, .06, 1.8, .012, C(c)); if (s < 0) continue; H.wall(-W2 + .06, W2 - .06, .12, 1.74, .018, C(t)); H.wall(-W2 + .1, W2 - .1, .16, 1.7, .024, C(shadeOf(c, 1.18))); if (lo) continue; for (let i = 0; i < 3; i++) { const v = .43 + i * .5, r = .17, q = k => H.at(...k); F.m.face([[-r, v, .03], [0, v - r * 1.25, .03], [r, v, .03], [0, v + r * 1.25, .03]].map(q), [[0, .2], [.2, 0], [.4, .2], [.2, .4]], t, 1, L.CLOTH); F.m.fine(() => F.m.face([[-r * .55, v, .036], [0, v - r * .7, .036], [r * .55, v, .036], [0, v + r * .7, .036]].map(q), [[0, .1], [.1, 0], [.2, .1], [.1, .2]], R.of(K), 1, L.CLOTH)); } }
  const n = lo ? 2 : 4; for (let i = 0; i < n; i++) { const u = .5 + (i % 2) * .24 + R.in(-.02, .02), d = (i >> 1) * .24 - .12, h = R.in(1.05, 1.6), k = C(R.of(K)); F.tube(u, d, .01, h, .105, .1, lo ? 5 : 8, k, true, .75, 1); if (!lo) F.m.fine(() => F.tube(u, d, h * .5, h * .5 + .04, .112, .112, 8, C(0xd9cdb4), false)); } }
/** an iron fence on the strip between two roads, in green and white */
export function rail(F, R, lo) {
  const g = M(0x2f6b4c), w = M(0xe4e0d4); for (const u of [-1.7, 0, 1.7]) F.box(u - .035, u + .035, 0, 1.02, -.035, .035, w, 'b'); for (const v of [.2, .86]) F.box(-1.74, 1.74, v, v + .045, -.018, .018, g, lo ? 'blr' : 'lr'); const bars = () => { for (let i = 0; i < 14; i++) { const u = -1.58 + i * .243; if (Math.abs(u) > .06) F.box(u - .011, u + .011, .245, .98, -.011, .011, i % 2 ? g : w, 'b'); } }; if (!lo) F.m.fine(bars); }
// ---- the things on the paving of the brick street of Commercial Market (film yHsts0tdhkU, November 2026)
/** a black bench of steel bars */
export function steelBench(F, R, lo) { const k = M(0x1c1d20); if (lo) { F.box(-.75, .75, .38, .45, -.2, .22, k, ''); F.box(-.75, .75, .45, .86, -.26, -.2, k, 'b'); return; } for (const u of [-.72, .66]) { F.box(u, u + .06, 0, .62, -.24, .24, k, ''); } F.m.fine(() => { for (let i = 0; i < 5; i++) F.box(-.7, .7, .41, .44, -.18 + i * .085, -.13 + i * .085, k, ''); for (let i = 0; i < 4; i++) F.box(-.7, .7, .52 + i * .095, .57 + i * .095, -.24, -.21, k, ''); }); }
/** a green bin on two wheels, as tall as a child */
export function wheelBin(F, R, lo) { const c = M(0x1b4f18), d = M(0x123a10); F.box(-.26, .26, .08, .92, -.28, .28, c, 'u', 1, .75); F.box(-.29, .29, .92, 1.0, -.32, .32, d, ''); if (lo) return; F.box(-.24, .24, 1.0, 1.05, -.28, .2, d, 'b'); for (const u of [-.25, .19]) F.box(u, u + .06, 0, .16, -.32, -.18, M(DARK), ''); F.box(-.2, .2, .93, .97, -.4, -.36, d, ''); }
/** a square grey planter with ribs, a slim tree or bushes in it */
export function planter(F, R, lo) { const g = m(L.CONCRETE, R.of([0x9aa0a4, 0x8d9398, 0xa6a8a6])), kind = R(), tall = kind < .28, young = kind > .7; F.box(-.5, .5, 0, .62, -.5, .5, g, 'u', 1, .7); F.box(-.54, .54, .62, .7, -.54, .54, g, ''); F.box(-.46, .46, .7, .72, -.46, .46, m(L.PLASTER, 0x5a4532), 'b');
  if (!lo) F.m.fine(() => { for (const a of [0, 1, 2, 3]) { const G = F.sub(0, 0, 0, a * Math.PI / 2); for (let i = 0; i < 5; i++) G.box(-.42 + i * .19, -.34 + i * .19, .05, .58, .5, .525, g, 'b', .9, .7); } });
  const leaf = [0x3f6f35, 0x4f7f3a, 0x35602f]; if (young) { F.bar([0, .7, 0], [.03, 2.1, .02], .022, W(0x7a6448)); for (const [u, v, d, r] of lo ? [[.02, 1.75, 0, .42]] : [[.2, 1.72, .08, .24], [-.2, 1.84, -.06, .25], [.04, 2.0, .16, .24], [.02, 1.66, -.2, .2], [-.04, 2.1, -.04, .2]]) heap(F, u, v, d, r, .3, m(L.LEAF, 0x7fa656), lo ? 5 : 6); heap(F, .1, .7, -.05, lo ? .34 : .28, .3, m(L.LEAF, leaf[1]), lo ? 5 : 7); } /* a thin young tree (03:35, 03:40) */ else if (tall) { F.bar([0, .7, 0], [0, 1.4, 0], .03, W(0x6a5038)); for (let i = 0; i < (lo ? 2 : 4); i++) heap(F, 0, 1.0 + i * .34, 0, .3 - i * .05, .5, m(L.LEAF, leaf[i % 3]), lo ? 5 : 7); } else for (const [u, d] of lo ? [[0, 0]] : [[-.2, -.18], [.22, -.1], [0, .22]]) heap(F, u, .7, d, lo ? .4 : .26, R.in(.35, .6), m(L.LEAF, R.of(leaf)), lo ? 5 : 7); }
/** the brown boxes of wooden slats that hide the cables and meters under the lamps */
export function slatBox(F, R, lo) { const c = W(0xa06a36), k = W(0x7a4c26), n = lo ? 5 : 15; F.box(-1.6, 1.6, 0, 2.05, -.6, .6, k, 'u', .8, .6); F.box(-1.66, 1.66, 2.05, 2.12, -.66, .66, c, ''); for (const u of [-1.62, -.03, 1.56]) for (const d of [-.62, .56]) F.box(u, u + .07, 0, 2.05, d, d + .06, c, 'tu'); const all = () => { for (let i = 0; i < n; i++) { const v = .08 + i * 1.95 / n, h = 1.95 / n * .62; F.box(-1.58, 1.58, v, v + h, .6, .63, c, 'blr'); F.box(-1.58, 1.58, v, v + h, -.63, -.6, c, 'flr'); for (const s of [-1, 1]) F.box(s < 0 ? -1.63 : 1.6, s < 0 ? -1.6 : 1.63, v, v + h, -.58, .58, c, s < 0 ? 'rfb' : 'lfb'); } }; if (lo) all(); else F.m.fine(all); }

// The narrow box at Moti Masjid limits the spread across the road.
function palm(F, R, lo, y, w, d) {
  F.tube(0, 0, y - 1, y, .084, .054, lo ? 4 : 6, W(0x755438), false, .64, .92);
  const n = lo ? 5 : 10, start = R() * 6.28;
  for (let i = 0; i < n; i++) {
    const a = start + i * 6.283 / n, x = Math.cos(a), z = Math.sin(a);
    const lift = i % 2 ? .31 : -.19, c = R.of([0x617f37, 0x425f25, 0x75883f]);
    const point = (t, h, b) => F.at((x*t-z*b)*w, y+h, (z*t+x*b)*d);
    const q = [point(0,0,0), point(.54,.22+lift*.6,.16), point(1,lift,0), point(.54,.22+lift*.6,-.16)];
    const uv = [[0,0],[.5,1],[1,0],[.5,-1]];
    F.m.face(q, uv, c, .96, L.LEAF);
    F.m.face(q.reverse(), uv.reverse(), c, .72, L.LEAF);
  }
}
export function shortPalm(F,R,lo) {
  const y = R.in(1.7,2.4);
  F.tube(0, 0, 0, y-.98, .11, .085, 5, W(0x63482e), false, .56, .88);
  palm(F,R,lo,y,.71,.71);
}
export function palmBox(F,R,lo) {
  F.box(-1.09,1.09,0,.58,-.21,.21,m(L.CONCRETE,0x524e4c),'u',.93,.6);
  // Shallow cast diamonds on the long faces at Moti Masjid.
  if (!lo) F.m.fine(() => {
    for (const d of [-1,1]) for (let i=-2;i<=2;i++) {
      const x = .428*i;
      const diamond = [[0,.02],[.207*d,.27],[0,.524],[-.207*d,.27]];
      const base = diamond.map(([u,v]) => F.at(x+u,v,.21*d));
      const tip = F.at(x,.27,.236*d);
      for (let j=0;j<4;j++)
        F.m.face([base[j],base[(j+1)%4],tip], [[0,0],[.2,0],[.1,.18]], 0x6d6864, [.72,.72,1], L.CONCRETE);
    }
  });
  if (!lo) {
    F.box(-1.12,1.12,.54,.63,-.24,.24,m(L.CONCRETE,0x95897a),'u',1,.7);
    F.box(-1.04,1.04,.628,.64,-.18,.18,m(L.STONE,0x503622),'u');
  }
  palm(F,R,lo,1.62,.81,.23);
  if (!lo) for (const u of [-.74,.74]) heap(F,u,.61,0,.21,.39,m(L.LEAF,0x49622b),5);
}
export function kerbBlock(F,R,lo,g,it) {
  const stone = m(L.CONCRETE,R.of([0xaba497,0xb8b1a4,0x989487]));
  F.box(-.82,.82,0,.78,-.105,.105,stone,'u',1,.72);
  if (!lo) F.box(-.84,.84,0,.22,-.23,.23,stone,'u',.9,.55);
  if (/~warn$/.test(it?.seed ?? '')) { const a = R.in(-.8,-.1); for (const [u,w,c] of [[a,.55,0xc9a63c],[a + .55,.24,0x34332f]]) for (const s of [-1,1]) F.sub(0,0,s * .107,s < 0 ? Math.PI : 0).wall(s * u - (s < 0 ? w : 0),s * u + (s < 0 ? 0 : w),.02,.76,0,m(L.PLASTER,c),.85,.7); } // worn yellow and black paint
}
