// Things that the great old buildings share: grass, hedges, round arches in a row, a lying pipe, flags, tall lamps. Metres; u right, v up, d towards the viewer.
import { L, mat, night, round, roll } from '../road/parts.js';
export const GRASS = mat(L.LEAF, 0x74833b), HEDGE = mat(L.LEAF, 0x4f6a30), IRON = mat(L.METAL, 0x4a4c4a), YELLOW = mat(L.PLASTER, 0xd9a92c), BLACK = mat(L.PLASTER, 0x26262a), LAMP = mat(L.METAL, 0xf4ead0, night(1, 1));
/** a lawn that follows the ground */
export const grass = (F, u0, u1, d0, d1, v = .06) => F.paving(u0, u1, d0, d1, GRASS, v, 6);
export const hedge = (F, u0, u1, d0, d1, h = .7) => F.box(u0, u1, F.land ? Math.min(0, F.ground(u0, d0), F.ground(u1, d1)) : 0, h, d0, d1, HEDGE, 'u', 1, .6);
/** kerb stones, black and yellow in turn */
export function kerb(F, u0, u1, d, lod, step = 1) { if (lod) { F.box(u0, u1, 0, .2, d - .12, d + .12, YELLOW, 'bu'); return; } const n = Math.round((u1 - u0) / step); F.plain(() => { for (let i = 0; i < n; i++) F.box(u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, 0, .2, d - .12, d + .12, i & 1 ? BLACK : YELLOW, 'lru'); }); }
/** a row of n arches in a wall with a hollow behind it */
export function arches(F, u0, u1, n, v1, d0, d1, { open = .68, spring, top, pointed = false, lod = 0 }, m, inner = m) { const w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + i * w, g = w * (1 - open) / 2; F.arch(a, a + w, 0, v1, d0, d1, { a0: a + g, a1: a + w - g, spring, top, pointed, seg: lod ? 4 : 8 }, m, inner); } }
/** a round body that lies along d */
export function pipe(F, u, v, d0, d1, r, n, m, cap = m) { const p = (i, d) => { const a = i / n * 6.2832; return [u + Math.cos(a) * r, v + Math.sin(a) * r, d]; }; for (let i = 0; i < n; i++) F.face([p(i + 1, d0), p(i, d0), p(i, d1), p(i + 1, d1)].reverse(), m); if (cap) F.face(Array.from({ length: n }, (_, i) => p(i, d1)), cap); }
/** green and white flag on a pole */
export function flag(F, u, d, v0, v1, s = 1) { F.tube(u, d, v0, v1, .05, .035, 5, mat(L.METAL, 0xd8d8d4)); F.face([[u, v1 - 1.2 * s, d], [u + .45 * s, v1 - 1.24 * s, d], [u + .45 * s, v1 - .06, d], [u, v1 - .04, d]], mat(L.CLOTH, 0xf0f0ea)); F.face([[u + .45 * s, v1 - 1.24 * s, d], [u + 1.8 * s, v1 - 1.34 * s, d + .12], [u + 1.8 * s, v1 - .2 * s, d + .12], [u + .45 * s, v1 - .06, d]], mat(L.CLOTH, 0x0f5a36)); F.face([[u + 1.8 * s, v1 - 1.34 * s, d + .11], [u, v1 - 1.2 * s, d - .01], [u, v1 - .04, d - .01], [u + 1.8 * s, v1 - .2 * s, d + .11]], mat(L.CLOTH, 0x0f5a36)); }
/** lamp post with three heads */
export function lamps(F, u, d, h, lod = 0) { F.tube(u, d, 0, h, .09, .06, lod ? 4 : 6, IRON); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .5, x = u + Math.cos(a) * .7, z = d + Math.sin(a) * .7; if (!lod) F.bar([u, h - .1, d], [x, h + .15, z], .03, IRON); F.box(x - .16, x + .16, h + .12, h + .3, z - .16, z + .16, LAMP, 't'); } }
/** white stone bowl with a cycad */
export function bowl(F, u, d, v, lod) { F.box(u - .55, u + .55, 0, v, d - .55, d + .55, mat(L.STONE, 0xc09a80), 'u'); round(F, u, d, [[.3, v], [.95, v + .25], [1.25, v + .6]], lod ? 6 : 12, mat(L.PLASTER, 0xe8e6de)); if (lod) { round(F, u, d, [[1, v + .6], [1.4, v + 1.4], [.1, v + 1.9]], 6, HEDGE); return; } for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 1.5 + roll(i, 3) * .6, h = .6 + roll(i, 7) * .9, c = Math.cos(a), s = Math.sin(a), m = v + .7 + h; F.face([[u - s * .06, v + .6, d + c * .06], [u + s * .06, v + .6, d - c * .06], [u + c * r * .6 + s * .16, m, d + s * r * .6 - c * .16], [u + c * r * .6 - s * .16, m, d + s * r * .6 + c * .16]], HEDGE); F.face([[u + c * r * .6 - s * .16, m, d + s * r * .6 + c * .16], [u + c * r * .6 + s * .16, m, d + s * r * .6 - c * .16], [u + c * r, m - .35, d + s * r]], HEDGE); } }
/** The model with its zero line k metres before the house, so that its yard lies inside its size. Everything else keeps the numbers of the house */
export function ahead(m, k) {
  const h = m.at.heading * Math.PI / 180, back = o => ({ ...o, d: o.d - k }), box = ([a, b, c, d]) => [a, b, c - k, d - k], [w, d, t] = m.size, lay = f => F => { const G = F.sub(0, 0, -k); G.land = F.land; f(G); };
  return { ...m, at: { ...m.at, x: m.at.x + Math.sin(h) * k, z: m.at.z - Math.cos(h) * k }, size: [w, d + k, t], near: lay(m.near), middle: lay(m.middle), far: lay(m.far), solid: m.solid.map(s => ({ ...s, box: box(s.box) })), room: m.room.map(box), ...Object.fromEntries(['things', 'people', 'trees', 'lights'].filter(n => m[n]).map(n => [n, m[n].map(back)])) };
}
