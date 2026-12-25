// The two places to stand still at: paving, sea wall, jetty, stall, pavilion and the big tree whose branches frame the view.
// All is built in the frame of plan.js (x along the wall, z out over the water) with the city's own material.
import * as THREE from 'three';
import { Mesh, Frame, L, bar, dice, atNight } from '../../city/mesh.js';
import { toGeometry } from '../../city/material.js';
import { growCrown, spray } from '../../city/trees.js';
import { chaiStall } from '../../city/props.js';
import { PILLARS, TREE_AT, LEVEL, SIGN } from './plan.js';
import { MIRROR } from './water.js';

const m = (l, c, g = 0) => ({ l, c, g }), STONE = m(L.STONE, 0xb9a88f), CAP = m(L.CONCRETE, 0xd9cdb8), IRON = m(L.METAL, 0x24423f), WOOD = [0x8a6a4c, 0x7d5e42, 0x94745a, 0x846349, 0x8e6c50], WHITE = m(L.PLASTER, 0xe9e2d3), PAVE = m(L.PAVE, 0xc7b59b), RED = m(L.TILE, 0xa94432);
const plank = i => m(L.WOOD, WOOD[(i * 7 + (i * i >> 2)) % WOOD.length]);

function terrace(F, s) {
  const { from: a, to: b, deep } = s.wall;
  F.box(a, b, -3.4, 0, -deep, -.02, STONE, 'ut', 1, .45);
  F.m.face([F.at(a, 0, 0), F.at(b, 0, 0), F.at(b, 0, -deep), F.at(a, 0, -deep)], [[a / 1.6, 0], [b / 1.6, 0], [b / 1.6, deep / 1.6], [a / 1.6, deep / 1.6]], PAVE.c, 1, L.PAVE);
  for (const d of [-deep, -deep + .28]) if (d === -deep) F.box(a, b, 0, .07, d, d + .24, CAP, 'u'); // a kerb along the land side
}
function pillar(F, u, white) {
  const s = white ? WHITE : STONE, w = .27; F.box(u - w, u + w, 0, 1.12, -.59, -.05, s, 'u', 1, .7); F.box(u - w - .05, u + w + .05, 1.12, 1.2, -.64, 0, CAP, ''); F.box(u - .17, u + .17, 1.2, 1.29, -.49, -.15, CAP, 'u');
}
/** a low stone wall with two rails above it, open where the steps go down */
function rails(F, P, gap) {
  P.forEach(u => pillar(F, u)); for (let i = 0; i + 1 < P.length; i++) { const a = P[i] + .27, b = P[i + 1] - .27; if (gap && a > gap[0] - .5 && b < gap[1] + .5) continue; F.box(a, b, 0, .36, -.52, -.12, STONE, 'u', 1, .7); F.box(a, b, .36, .43, -.56, -.08, CAP, ''); F.m.hush(() => { for (const v of [.68, .95]) F.bar([a, v, -.32], [b, v, -.32], v > .8 ? .032 : .022, IRON); }); const n = Math.round((b - a) / 1.3); for (let k = 1; k < n; k++) { const u = a + (b - a) * k / n; F.bar([u, .43, -.32], [u, .98, -.32], .02, IRON); } }
}
/** white balusters between stone pillars, as at Lake View Park */
function balustrade(F, P) {
  P.forEach(u => pillar(F, u, false)); for (let i = 0; i + 1 < P.length; i++) { const a = P[i] + .27, b = P[i + 1] - .27; if (b - a < .4) continue; F.box(a, b, 0, .14, -.46, -.18, WHITE, 'u', 1, .7); F.box(a, b, .82, .94, -.48, -.16, WHITE, '', 1, .8); const n = Math.round((b - a) / .27); for (let k = 0; k < n; k++) { const u = a + (k + .5) * (b - a) / n; for (const [a0, a1, r0, r1] of [[.14, .20, .075, .075], [.20, .36, .042, .080], [.36, .52, .080, .058], [.52, .74, .058, .036], [.74, .82, .062, .062]]) F.tube(u, -.32, a0, a1, r0, r1, 8, WHITE, false, .75 + a0 * .3, .75 + a1 * .3); } }
}
function bench(F, u0, u1, d) {
  for (const u of [u0 + .18, u1 - .18]) { F.bar([u, 0, d - .24], [u, .43, d - .17], .026, IRON); F.bar([u, 0, d + .24], [u, .43, d + .17], .026, IRON); F.bar([u, .41, d - .2], [u, .41, d + .22], .024, IRON); F.bar([u, .41, d - .2], [u, .94, d - .31], .026, IRON); F.bar([u, .66, d - .25], [u, .64, d + .16], .022, IRON); F.bar([u, .64, d + .16], [u, .41, d + .2], .022, IRON); }
  for (let i = 0; i < 4; i++) F.box(u0, u1, .43, .47, d - .20 + i * .115, d - .11 + i * .115, plank(i), ''); for (let i = 0; i < 3; i++) F.box(u0, u1, .56 + i * .125, .655 + i * .125, d - .27 - i * .022, d - .235 - i * .022, plank(i + 2), '');
}
function lampPost(F, u, d) {
  F.tube(u, d, 0, .3, .12, .10, 8, IRON, true, .7); F.tube(u, d, .3, 2.85, .05, .038, 7, IRON, false); F.box(u - .13, u + .13, 2.85, 2.9, d - .13, d + .13, IRON, ''); for (let i = 0; i < 1; i++) F.box(u - .1, u + .1, 2.9, 3.2, d - .1, d + .1, m(L.PLASTER, 0xffe2b0, atNight(1, 2)), 'u'); F.box(u - .16, u + .16, 3.2, 3.26, d - .16, d + .16, IRON, '');
}
function planter(F, u, d, r = .98) { for (const [a, b, c, e] of [[-r, r, -r, -r + .2], [-r, r, r - .2, r], [-r, -r + .2, -r + .2, r - .2], [r - .2, r, -r + .2, r - .2]]) F.box(u + a, u + b, 0, .42, d + c, d + e, STONE, 'u', 1, .7); F.m.face([F.at(u - r, .34, d + r), F.at(u + r, .34, d + r), F.at(u + r, .34, d - r), F.at(u - r, .34, d - r)], [[0, 0], [1, 0], [1, 1], [0, 1]], 0x4a3626, .8, L.CLOTH); }

function jetty(F, R) {
  for (let i = 0; i < 4; i++) F.box(9.05, 10.95, -.24 * (i + 1) - .06, -.24 * (i + 1) + .0, -.02 + i * .3, .32 + i * .3, CAP, '', 1, .8);
  const y = -.96; for (let i = 0, d = 1.05; d < 14.35; d += .235, i++) F.box(9 + R() * .05, 11 - R() * .05, y - .05, y + R() * .008, d, d + .215, plank(i + (R() * 5 | 0)), '', 1, .7);
  for (const u of [9.18, 10.82]) F.box(u - .06, u + .06, y - .22, y - .05, .6, 17.5, m(L.WOOD, 0x5d4634), '', .7);
  for (let i = 0, u = 7.2; u < 12.75; u += .235, i++) F.box(u, u + .215, y - .05, y + R() * .008, 14.42 + R() * .05, 17.6 - R() * .05, plank(i + (R() * 5 | 0)), '', 1, .7);
  for (const d of [14.7, 17.3]) F.box(7.25, 12.75, y - .22, y - .05, d - .06, d + .06, m(L.WOOD, 0x5d4634), '', .7);
  const post = (u, d, h) => F.tube(u, d, -4, y + h, .095, .085, 7, m(L.WOOD, 0x6b5240), true, .5, 1); const L1 = [], L2 = []; for (let d = 2.4; d < 14; d += 2.9) { post(8.93, d, .72); post(11.07, d, .72); L1.push([8.93, y + .62, d]); L2.push([11.07, y + .62, d]); } for (const [u, d] of [[7.12, 14.5], [12.86, 14.5], [7.12, 17.6], [12.86, 17.6], [10, 17.7]]) post(u, d, .72);
  F.m.hush(() => { for (const l of [L1, L2]) for (let i = 0; i + 1 < l.length; i++) { let p = l[i]; for (let k = 1; k <= 5; k++) { const t = k / 5, q = [l[i][0], l[i][1] - .16 * 4 * t * (1 - t), l[i][2] + (l[i + 1][2] - l[i][2]) * t]; F.bar(p, q, .017, m(L.CLOTH, 0xb7a27c)); p = q; } } });
  F.tube(12.55, 17.2, y, y + 1.9, .045, .04, 6, m(L.WOOD, 0x6b5240), true); F.box(12.43, 12.67, y + 1.9, y + 2.16, 17.08, 17.32, m(L.PLASTER, 0xffdca0, atNight(1, 1)), 'u'); F.box(12.40, 12.70, y + 2.16, y + 2.21, 17.05, 17.35, IRON, '');
}
/** the wooden summer house on stilts with its red roof (photos park0, park2, road1) */
function pavilion(F, u, d, r) {
  const y = .02, x = 3.3, legs = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (i || j) legs.push([u + i * 2.9, d + j * 2.9]);
  F.box(u - x, u + x, y - .3, y, d - x, d + x, m(L.CONCRETE, 0xcfc4b0), '', 1, .7); for (const [a, b] of legs) { F.tube(a, b, -4.5, y - .3, .17, .17, 8, m(L.CONCRETE, 0xa89e8c), false, .5, .7); F.box(a - .1, a + .1, y, 2.75, b - .1, b + .1, m(L.WOOD, 0xd8bd90), 'u'); }
  F.box(u - 3.1, u + 3.1, 2.6, 2.8, d - 3.1, d - 2.9, m(L.WOOD, 0xd8bd90), ''); F.box(u - 3.1, u + 3.1, 2.6, 2.8, d + 2.9, d + 3.1, m(L.WOOD, 0xd8bd90), ''); F.box(u - 3.1, u - 2.9, 2.6, 2.8, d - 3.1, d + 3.1, m(L.WOOD, 0xd8bd90), ''); F.box(u + 2.9, u + 3.1, 2.6, 2.8, d - 3.1, d + 3.1, m(L.WOOD, 0xd8bd90), '');
  const e = 3.95, C = [[-e, -e], [e, -e], [e, e], [-e, e]].map(([a, b]) => F.at(u + a, 2.72, d + b)), k = .62, K = [[-k, -k], [k, -k], [k, k], [-k, k]].map(([a, b]) => F.at(u + a, 4.55, d + b)), top = F.at(u, 5.2, d); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, up = [C[j], C[i], K[i], K[j]]; F.m.face(up, [[7, 4], [0, 4], [3, 0], [4, 0]], RED.c, 1, L.TILE); F.m.face(up.slice().reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], 0x7a5a3e, .5, L.WOOD, 0, atNight(.12, 1)); F.m.face([K[j], K[i], top], [[1, 1], [0, 1], [.5, 0]], RED.c, 1, L.TILE); }
  const rail = (a, b) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5); F.bar([a[0], .92, a[1]], [b[0], .92, b[1]], .05, WHITE); F.bar([a[0], .16, a[1]], [b[0], .16, b[1]], .035, WHITE); for (let i = 0; i <= n; i++) { const t = i / n, p = a[0] + (b[0] - a[0]) * t, q = a[1] + (b[1] - a[1]) * t; F.bar([p, .02, q], [p, .92, q], .032, WHITE); } };
  const w = 3.1; rail([u - w, d + w], [u + w, d + w]); rail([u - w, d - w], [u - w, d + w]); rail([u + w, d - w], [u + w, d + w]); rail([u - w, d - w], [u - 1.05, d - w]); rail([u + 1.05, d - w], [u + w, d - w]);
  // the bridge to the bank
  F.box(u - 1.05, u + 1.05, y - .22, y - .01, r, d - x, m(L.CONCRETE, 0xcfc4b0), 'fb', 1, .7); rail([u - 1.05, r], [u - 1.05, d - w]); rail([u + 1.05, r], [u + 1.05, d - w]); for (const q of [r + 2.8, r + 6.2]) for (const s of [-.85, .85]) F.tube(u + s, q, -4.5, y - .22, .13, .13, 7, m(L.CONCRETE, 0xa89e8c), false, .5, .7);
  F.box(u - .16, u + .16, 2.28, 2.52, d - .16, d + .16, m(L.PLASTER, 0xffdca0, atNight(1, 1)), ''); F.bar([u, 2.52, d], [u, 4.2, d], .015, IRON);
}

/** a grown stem without joints: smooth between the points, a little uneven, flared where flare > 0 */
function stem(M, pts, radii, n, c, flare = 0) {
  const at = (a, t) => { const i = Math.min(a.length - 2, Math.floor(t)), f = t - i, g = k => a[Math.max(0, Math.min(a.length - 1, k))], h = (p0, p1, p2, p3) => .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f), q = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return Array.isArray(a[0]) ? [0, 1, 2].map(k => h(...q.map(v => v[k]))) : Math.max(.004, h(...q)); };
  const steps = (pts.length - 1) * 4; let last = null, run = 0, prev = null; for (let s = 0; s <= steps; s++) { const t = s / 4, p = at(pts, t), a = at(pts, Math.max(0, t - .1)), b = at(pts, Math.min(pts.length - 1, t + .1)), r = at(radii, t); let d = b.map((v, i) => v - a[i]); const l = Math.hypot(...d) || 1; d = d.map(v => v / l); if (prev) run += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); prev = p;
    let u = Math.abs(d[1]) > .95 ? [1, 0, 0] : [d[2], 0, -d[0]]; const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = u.map((v, i) => v - d[i] * k); const ul = Math.hypot(...u); u = u.map(v => v / ul); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const ring = []; for (let i = 0; i <= n; i++) { const g = i / n * 6.2832, lobe = 1 + .07 * Math.sin(g * 3 + run * .8) + flare * Math.exp(-p[1] * 1.9) * (.55 + .45 * Math.cos(g * 5)), N = [0, 1, 2].map(j => u[j] * Math.cos(g) + w[j] * Math.sin(g)); ring.push(M.v(p[0] + N[0] * r * lobe, p[1] + N[1] * r * lobe, p[2] + N[2] * r * lobe, ...N, i / n * Math.max(1, Math.round(r * 5.2)), -run / 1.2, c, .62 + .38 * Math.min(1, p[1] / 1.5), L.BARK)); }
    if (last) for (let i = 0; i < n; i++) { M.tri(last[i], ring[i + 1], last[i + 1]); M.tri(last[i], ring[i], ring[i + 1]); } last = ring; }
}
/** one old tree by the wall: it leans over the water and lets thin branches hang into the picture. side = which way the view goes along the wall */
function* bigTree(M, side, R) {
  const bark = 0x6f5a48, X = p => [p[0] * side, p[1], p[2]], base = X([.12, 3.3, .75]); stem(M, [[0, .05, 0], X([.16, 1.1, .06]), X([.02, 2.2, .34]), base], [.40, .34, .30, .27], 14, bark, .75);
  const tips = [[-3.6, 5.5, 2.4], [-5.6, 6.2, .6], [-1.6, 6.0, 4.6], [2.6, 5.8, 2.0], [1.6, 6.6, -2.6], [-2.4, 7.4, -1.4], [.2, 8.0, .8]].map(X); for (const l of tips) { yield; const mid = [base[0] + (l[0] - base[0]) * .42 + R.in(-.2, .2), base[1] + (l[1] - base[1]) * .62, base[2] + (l[2] - base[2]) * .42 + R.in(-.2, .2)]; stem(M, [[base[0], base[1] - .25, base[2]], mid, l], [.19, .115, .035], 8, bark); for (let i = 0; i < 4; i++) { const t = R.in(.35, .95), p = mid.map((v, k) => v + (l[k] - v) * t), a = R() * 6.283; stem(M, [p, [p[0] + Math.cos(a) * .55, p[1] + R.in(.25, .6), p[2] + Math.sin(a) * .55], [p[0] + Math.cos(a) * 1.15, p[1] + R.in(.3, .9), p[2] + Math.sin(a) * 1.15]], [.045, .028, .008], 5, bark); } }
  const masses = [[-3.7, 5.9, 2.3, 1.9, 1.15, 1.8], [-5.8, 6.5, .6, 1.6, 1.0, 1.7], [-1.6, 6.3, 4.5, 1.7, 1.0, 1.5], [2.7, 6.1, 2.0, 1.9, 1.2, 1.8], [1.6, 6.9, -2.6, 2.0, 1.3, 1.9], [-2.4, 7.7, -1.4, 2.2, 1.4, 2.1], [.2, 8.3, .8, 2.2, 1.35, 2.1], [-4.4, 6.9, -1.6, 1.6, 1.1, 1.6]].map(q => [q[0] * side, ...q.slice(1)]); yield* growCrown(M, R, masses, { col: [0x2b4f20, 0x93ab40], count: 1150, size: .56, droop: .75, wide: .80, up: .05, core: .40, flat: .55 }, true);
  // the hanging twigs
  for (let i = 0; i < 46; i++) { yield; const q = masses[[0, 0, 1, 2, 3, 0, 2, 1][i % 8]], a = R() * 6.283, r = Math.sqrt(R()) * .92, x = q[0] + Math.cos(a) * r * q[3], z = q[2] + Math.sin(a) * r * q[5], y = q[1] - q[4] * .42, len = R.in(.7, 2.1), sx = R.in(-.16, .16), sz = R.in(-.16, .16); let p = [x, y, z]; const n = Math.max(3, Math.round(len / .24));
    for (let k = 1; k <= n; k++) { const t = k / n, w = [x + sx * t * t * len, y - len * t, z + sz * t * t * len]; bar(M, p, w, .014 * (1.15 - t), { l: L.BARK, c: 0x54452f, r1: .012 * (1 - t) + .003 }, .8, 20 + 60 * t, 3); for (const e of [0, 1]) { const b = R() * 6.283; spray(M, w, [Math.cos(b) * .75, -.66, Math.sin(b) * .75], [Math.cos(b) * .5, .8, Math.sin(b) * .5], R.in(.20, .34) * (1.15 - t * .4), .62, mixed(R), .62 + .3 * R(), true, .5, R.in(-.4, .4)); } p = w; } }
}
const mixed = R => { const t = R(), f = (a, b) => a + (b - a) * t | 0; return f(0x35, 0x9c) << 16 | f(0x58, 0xb2) << 8 | f(0x1f, 0x40); };

export function* createStop(ctx, s, group, trees) {
  const R = dice('lake' + s.id), M = new Mesh(24000), F = new Frame(M, 0, 0, 0, 1, 0), west = s.id === 'west', P = PILLARS[s.id], glow = [], T = TREE_AT[s.id];
  terrace(F, s); yield; planter(F, T[0], T[1]); yield;
  if (west) { rails(F, P, [9, 11]); yield; bench(F, 4.1, 6.0, -1.98); chaiStall(F.sub(13.5, 0, -4.05, 1.72), dice('lakechai')); yield; lampPost(F, 17.8, -1.3); jetty(F, R); yield; F.tube(16.65, -6.75, 0, .9, .2, .23, 9, m(L.METAL, 0x2f6a4c), true);
    M.hush(() => { let a = [9.0, 3.5, -4.0]; for (const b of [[11.0, 2.9, -3.4], [13.0, 2.75, -2.6], [15.2, 2.9, -2.0], [17.8, 3.2, -1.3]]) { bar(M, a, b, .012, m(L.METAL, 0x2a2420), 1); for (const t of [.25, .6, .92]) { const x = a.map((v, i) => v + (b[i] - v) * t); F.box(x[0] - .045, x[0] + .045, x[1] - .14, x[1] - .03, x[2] - .045, x[2] + .045, m(L.PLASTER, 0xffd58a, atNight(1, (t * 10 | 0) % 3)), ''); glow.push([x[0], x[1] - .08, x[2], .16, 1]); } a = b; } });
    glow.push([17.8, 3.05, -1.3, .8, 1], [12.55, 1.07, 17.2, .7, 1], [13.6, 2.0, -3.9, .9, 1.3]);
  } else { balustrade(F, P); yield; bench(F, -6.0, -4.1, -1.98); bench(F, 5.0, 6.9, -1.98); lampPost(F, -11.9, -1.4); lampPost(F, 8.2, -1.4); yield; pavilion(F, -44, 9.6, -3.2); glow.push([-11.9, 3.05, -1.4, .8, 1], [8.2, 3.05, -1.4, .8, 1], [-44, 2.4, 9.6, 1.1, 1.4]); }
  const root = new THREE.Group(); root.name = 'stop ' + s.id; root.position.set(s.wall.x, s.top, s.wall.z); root.rotation.y = Math.atan2(-s.fz, s.fx); group.add(root);
  yield; const g = M.done(0, 0, 0), lights = M.lights; const body = new THREE.Mesh(toGeometry(g), ctx.materials.city); body.name = 'stop'; const { cast } = g; body.onBeforeShadow = () => body.geometry.setDrawRange(0, cast); body.onAfterShadow = () => body.geometry.setDrawRange(0, Infinity);
  yield; const N = new Mesh(24000); yield* bigTree(N, west ? 1 : -1, dice('laketree' + s.id)); yield; const tree = new THREE.Mesh(toGeometry(N.done(0, 0, 0)), trees); tree.name = 'old tree'; tree.position.set(T[0], 0, T[1]);
  for (const o of [body, tree]) { o.castShadow = o.receiveShadow = true; o.layers.enable(MIRROR); root.add(o); } root.updateMatrixWorld(true);
  const world = (u, v, h) => { const [x, z] = s.at(u, h); return [x, s.top + v, z]; };
  ctx.pools.set('lake ' + s.id, west ? [...world(13.4, 0, -3.4), 2.3, 1.15, .45, 7, ...world(17.8, 0, -1.3), 1.5, .85, .38, 8, ...world(11, 0, -3), 1.0, .55, .22, 7, ...world(12.5, 0, 16.6), 1.2, .65, .28, 6] : [...world(-11.9, 0, -1.4), 1.6, .92, .42, 8.5, ...world(8.2, 0, -1.4), 1.6, .92, .42, 8.5, ...world(-44, 0, 9.6), 2.0, 1.05, .42, 8]); void lights; void LEVEL;
  return { root, body, tree, glow: glow.map(([u, v, d, size, k]) => [...world(u, v, d), size, k]) };
}

/** a brown board by the road with the name of the place in both languages */
export function* createSign(ctx, s, route, group, height) {
  const p = route.south.at(s.bay - SIGN.before), k = p.w / 2 + SIGN.off, x = p.x - p.rx * k, z = p.z - p.rz * k, cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#5b3420'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#efe6d2'; g.lineWidth = 7; g.beginPath(); g.roundRect(12, 12, 488, 232, 22); g.stroke(); g.fillStyle = '#efe6d2'; g.textBaseline = 'middle';
  g.beginPath(); g.moveTo(44, 128); g.lineTo(84, 88); g.lineTo(84, 114); g.lineTo(122, 114); g.lineTo(122, 142); g.lineTo(84, 142); g.lineTo(84, 168); g.closePath(); g.fill(); // the arrow: to the left
  g.textAlign = 'center'; const fit = (t, y, size, fam) => { g.font = `600 ${size}px ${fam}`; const w = g.measureText(t).width; if (w > 340) g.font = `600 ${size * 340 / w}px ${fam}`; g.fillText(t, 312, y); }; fit(s.ur, 84, 74, '"Noto Nastaliq Urdu", "Noto Naskh Arabic", "Noto Sans Arabic", serif'); fit(s.name, 184, 56, '"Inter", "Segoe UI", "Noto Sans", sans-serif');
  yield; const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const M = new Mesh(512), F = new Frame(M, 0, 0, 0, 1, 0), steel = m(L.METAL, 0x8c9092); for (const u of [-.8, .8]) F.tube(u, -.06, -.4, 2.95, .04, .04, 6, steel, true); F.box(-1.12, 1.12, 1.78, 2.92, -.045, -.012, m(L.METAL, 0x4a2c1c), 'f');
  const root = new THREE.Group(), post = new THREE.Mesh(toGeometry(M.done(0, 0, 0)), ctx.materials.city), face = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 1.14), new THREE.MeshStandardMaterial({ map, roughness: .55, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 })); face.position.set(0, 2.35, 0); root.add(post, face); for (const o of [post, face]) { o.castShadow = true; o.receiveShadow = true; }
  root.position.set(x, height(x, z) + .02, z); root.rotation.y = Math.atan2(-p.dx, -p.dz) + .10; root.name = 'lake sign'; group.add(root); root.updateMatrixWorld(true); return { root, map, glow: f => { face.material.emissiveIntensity = .20 * f; } };
}
