// The facade kit. Turns one footprint into a Pindi building. lod 0 = near the rider, 1 = same building
// without the small parts, 2 = far block. Every choice comes from the building id, so all three agree.
import { L, Frame, dice, clip } from './mesh.js';
import { groupOf, signKey } from './kinds.js';
import * as P from './props.js';

export const m = (l, c, g = 0) => ({ l, c, g });
const WALL = { // wall colours per part of the road
  saddar: [0xd9b27a, 0xe6d5b0, 0xb9a58a, 0xc98f5e, 0xd8d2c4, 0xa9b3ad], old: [0xd59a58, 0xb5533a, 0xe2c793, 0xa8c0a4, 0xd9866a, 0xcaa77c, 0x8fb0b0], mid: [0xe3cfa2, 0xc9bfae, 0xd8a86a, 0x9fb4a4, 0xb86a4c, 0xddd6c6, 0xa9a49b],
  north: [0xd8d3c8, 0xc2bbb0, 0xe2cda4, 0xb0643f, 0xa7b0ac, 0xcfa66e, 0xb5aea2],
};
const ACCENT = [0xb3202a, 0x0e5a3c, 0x1e4f86, 0xd98a24, 0x6d1a2a, 0x157a78], SHUT = [0x9aa4a6, 0x3f7a5c, 0x3d6a8c, 0x8c3a34, 0xb0a890, 0x6f8f8a, 0x7d8287], GLASSY = [0x9fd0d8, 0x7fb8c8, 0x8fc4a8, 0xa8b8c8];
const INSIDE = { food: L.KITCHEN, tea: L.KITCHEN, grocery: L.GROCERY, cloth: L.CLOTHES, shoes: L.GROCERY, jewel: L.GOLD, health: L.MEDS, phone: L.PHONES, auto: L.GROCERY, home: L.GROCERY, office: L.POSTERS, bank: L.STONE, hotel: L.STONE };
const MIX = { saddar: ['cloth', 'phone', 'office', 'shoes', 'food', 'bank', 'health'], old: ['cloth', 'jewel', 'food', 'tea', 'grocery', 'auto', 'home', 'health'], mid: ['jewel', 'cloth', 'home', 'health', 'food', 'phone', 'shoes', 'grocery'], north: ['auto', 'phone', 'home', 'health', 'food', 'office', 'tea', 'grocery', 'bank'] };
const DARK = 0x2c2a2c, FRAME = 0xd9d4c8, CONC = 0xb4aca0, WOOD = 0x7a4f30, STEEL = 0x8b8f92;
const shade = (c, k) => { const f = i => Math.min(255, Math.max(0, (c >> i & 255) * k)) | 0; return f(16) << 16 | f(8) << 8 | f(0); };

const centre = p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
/** the part of a footprint between two lines across the front */
function strip(poly, o, r, u0, u1) {
  const cut = (P, lim, sgn) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ua = ((a[0] - o[0]) * r[0] + (a[1] - o[1]) * r[1] - lim) * sgn, ub = ((b[0] - o[0]) * r[0] + (b[1] - o[1]) * r[1] - lim) * sgn; if (ua >= 0) out.push(a); if ((ua >= 0) !== (ub >= 0)) { const t = ua / (ua - ub); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
  const q = cut(cut(poly, u0, 1), u1, -1), o2 = []; for (const p of q) { const l = o2[o2.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > .08) o2.push(p); } if (o2.length > 2 && Math.hypot(o2[0][0] - o2[o2.length - 1][0], o2[0][1] - o2[o2.length - 1][1]) < .08) o2.pop(); return o2;
}
/** c = { signs, land(x, z), toRoad(x, z) -> {x, z, d}, zone }
 *  A long front in Pindi is a row of narrow plots, each with its own owner and colours, so long unnamed blocks are cut. */
export function building(mesh, b, c, lod) {
  const P = b.poly, n = P.length, R = dice(b.id + 'plots'); for (const s of b.shops) if (!s.at && s.edge >= 0 && s.edge < n) { const a = P[s.edge], q = P[(s.edge + 1) % n]; s.at = [a[0] + (q[0] - a[0]) * s.t, a[1] + (q[1] - a[1]) * s.t]; }
  if (!b.name && b.dist < 160 && !/school|college|hospital|government|mosque|stadium|train|station|warehouse/.test(b.use)) {
    // the long axis that faces the road
    const m0 = centre(P), to = c.toRoad(m0[0], m0[1]); let best = null; for (let i = 0; i < n; i++) { const a = P[i], q = P[(i + 1) % n], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l < 3) continue; const face = Math.abs(-(q[1] - a[1]) / l * to.x + (q[0] - a[0]) / l * to.z), k = l * (to.d < 90 ? .2 + face : 1) * (i === b.front ? 1.3 : 1); if (!best || k > best.k) best = { k, a, r: [(q[0] - a[0]) / l, (q[1] - a[1]) / l] }; }
    if (best) { let u0 = 1e9, u1 = -1e9; for (const p of P) { const u = (p[0] - best.a[0]) * best.r[0] + (p[1] - best.a[1]) * best.r[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
      const big = b.dist < 75 ? 15 : 26; if (u1 - u0 > big) { const cuts = [u0]; let u = u0; while (u1 - u > big * .95) { u += b.dist < 75 ? R.of([7, 7.5, 10.5, 11, 14]) : R.in(12, 22); cuts.push(u); } if (u1 - u < 4 && cuts.length > 1) cuts.pop(); cuts.push(u1);
        const parts = cuts.slice(1).map((e, i) => ({ poly: strip(P, best.a, best.r, cuts[i], e), shops: [] })).filter(p => p.poly.length > 2);
        for (const s of b.shops) { let w = 0, bd = 1e9; parts.forEach((p, i) => { const q = centre(p.poly), d = Math.abs((q[0] - (s.at?.[0] ?? q[0])) * best.r[0] + (q[1] - (s.at?.[1] ?? q[1])) * best.r[1]); if (d < bd) { bd = d; w = i; } }); parts[w]?.shops.push(s); }
        const free = b.source !== 'osm'; parts.forEach((p, i) => { const lv = Math.max(1, b.levels + (free && b.levels > 1 ? R.of([-1, 0, 0, 0, 1]) : 0)); one(mesh, { ...b, id: b.id + '/' + i, poly: p.poly, shops: p.shops, front: -1, levels: lv, h: b.h * lv / Math.max(1, b.levels) + R.in(-.25, .25) }, c, lod); }); return; } }
  }
  one(mesh, b, c, lod);
}
const GAP = 3.1; // the map cuts footprints right at the asphalt; a street needs a pavement, so fronts step back
function setBack(poly, c) {
  let w = null; for (let i = 0; i < poly.length; i++) { const a = poly[i], q = poly[(i + 1) % poly.length]; for (const t of [0, .5]) { const x = a[0] + (q[0] - a[0]) * t, z = a[1] + (q[1] - a[1]) * t, e = c.edge(x, z); if (e && (!w || e.e < w.e)) w = { ...e, px: x, pz: z }; } }
  if (!w || w.e >= GAP - .05 || w.e < -6) return poly; const n = [-w.x, -w.z], at = GAP - w.e, out = []; // keep what is further than GAP from the asphalt
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], ka = (a[0] - w.px) * n[0] + (a[1] - w.pz) * n[1] - at, kb = (b[0] - w.px) * n[0] + (b[1] - w.pz) * n[1] - at; if (ka >= 0) out.push(a); if ((ka >= 0) !== (kb >= 0)) { const t = ka / (ka - kb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return out;
}
function one(mesh, b, c, lod) {
  if (b.dist < 40) { const p = setBack(b.poly, c); if (p !== b.poly) { b = { ...b, poly: p, front: -1 }; if (p.length < 3) return; } }
  let poly = b.poly, A = 0, f0 = b.front; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; A += p[0] * q[1] - q[0] * p[1]; }
  if (poly.length < 3 || Math.abs(A) < 8) return;
  const flip = A > 0, n = poly.length; if (flip) { poly = poly.slice().reverse(); f0 = f0 < 0 ? f0 : (n - 2 - f0 + n) % n; } // counter-clockwise seen from above
  const R = dice(b.id), zone = c.zone, civic = /school|college|hospital|government|mosque|stadium|train|station/.test(b.use), shopish = !civic && b.dist < 75 && (b.use !== 'residential' && b.use !== 'house' && b.use !== 'apartments' || b.dist < 42 || b.shops.length > 0);
  const lv = Math.max(1, b.levels || Math.round(b.h / 3.4)), H = b.h, S = { b, R, zone, lod, lv, H, shopish, civic, c, wall: R.of(WALL[zone]), accent: R.of(ACCENT) };
  const r = R(); S.style = civic ? 'house' : zone === 'old' ? (r < .34 ? 'old' : r < .58 ? 'gallery' : r < .85 ? 'house' : 'frame') : zone === 'saddar' ? (r < .25 ? 'old' : r < .5 ? 'gallery' : r < .75 ? 'glass' : 'house') : lv >= 4 ? (r < .3 ? 'gallery' : r < .55 ? 'glass' : r < .8 ? 'frame' : 'house') : (r < .35 ? 'gallery' : r < .5 ? 'frame' : r < .9 ? 'house' : 'glass');
  if (!shopish && !civic) S.style = r < .85 ? 'house' : 'frame';
  if (S.style === 'frame') S.wall = R.of([0xb4aca0, 0xa9a298, 0xbdb3a2]); S.skin = m(S.style === 'old' && R.is(.4) ? L.BRICK : R.is(.22) && S.style !== 'frame' ? L.TILE : S.style === 'frame' ? L.CONCRETE : L.PLASTER, S.wall);
  if (S.skin.l === L.BRICK) { S.wall = R.of([0xb35a3c, 0xa84f36, 0xb96a48]); S.skin.c = S.wall; } S.trim = R.is(.55) ? 0xf0e6d0 : shade(S.wall, .72);
  let low = 1e9; const E = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i], q = poly[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz); if (len < .05) continue;
    const rx = dx / len, rz = dz / len, nx = -rz, nz = rx, mx = (a[0] + q[0]) / 2, mz = (a[1] + q[1]) / 2, to = c.toRoad(mx, mz), k = nx * to.x + nz * to.z, shops = [];
    const g = lod < 2 ? c.land(mx + nx * 1.5, mz + nz * 1.5) : b.base; low = Math.min(low, g);
    E.push({ a, len, rx, rz, nx, nz, g, k, shops, street: b.dist < 80 && (i === f0 || (k > .5 && to.d < 80)) && len > 2.2, d: to.d });
  }
  if (!E.length) return; if (!Number.isFinite(b.base)) b.base = low; const top = Math.max(b.base, low) + H;
  // each real shop goes to the street edge nearest to its place on the map
  let main = E.filter(e => e.street).sort((x, y) => y.len - x.len)[0];
  if (!main && b.shops.some(s => s.kind !== 'bus_stop')) { main = E.slice().sort((x, y) => y.len * (1 + y.k) - x.len * (1 + x.k))[0]; main.street = true; }
  if (main) for (const s of b.shops) { if (s.kind === 'bus_stop') continue; let w = main, t = .5, bd = 1e9; if (s.at) for (const e of E) { if (!e.street || e.len < 3) continue; const x = s.at[0] - e.a[0], z = s.at[1] - e.a[1], u = Math.min(e.len, Math.max(0, x * e.rx + z * e.rz)), d = Math.hypot(x - e.rx * u, z - e.rz * u); if (d < bd) { bd = d; w = e; t = u / e.len; } } w.shops.push({ ...s, t }); }
  S.top = top; S.name = b.name && c.signs.names[signKey(b.name)];
  for (const e of E) {
    const F = new Frame(mesh, e.a[0], e.g, e.a[1], e.rx, e.rz), h = top - e.g; S.h = h;
    if (lod === 2) { far(F, e, h, S); continue; }
    if (e.street) front(F, e, h, S, e === main); else side(F, e, h, S);
  }
  roof(mesh, poly, E, main, S);
}

function far(F, e, h, S) {
  const nb = Math.max(1, Math.round(e.len / 3.6)), nf = Math.max(1, S.lv), w = m(L.FARWALL, S.wall), gh = S.shopish && e.street ? Math.min(4, h / nf * 1.15) : 0;
  if (e.len < 2.5) { F.wall(0, e.len, -1, h + .9, 0, m(L.PLASTER, S.wall), .7, 1); return; }
  if (gh) F.wall(0, e.len, 0, gh, 0, m(L.FARSHOP, 0xffffff), .7, .9, [nb, 1]);
  F.wall(0, e.len, gh, h, 0, w, gh ? .9 : .62, 1, [nb, Math.max(1, nf - (gh ? 1 : 0))]); F.wall(0, e.len, h, h + .9, 0, m(L.PLASTER, shade(S.wall, .94))); F.wall(0, e.len, -2, 0, 0, m(L.CONCRETE, CONC), .6);
}

/** walls that do not face the road: stained plaster, a few windows, pipes, sometimes a painted advert */
function side(F, e, h, S) {
  const { R, lod, lv } = S, W = e.len, fh = h / lv, raw = m(S.skin.l === L.BRICK ? L.BRICK : L.PLASTER, S.skin.l === L.BRICK ? S.wall : R.is(.4) ? 0xb9b0a2 : S.wall);
  F.wall(0, W, -1.5, .5, 0, m(L.CONCRETE, 0x9a9186), .45, .62); const st = m(raw.l === L.BRICK ? L.BRICK : L.STAIN, raw.c);
  F.wall(0, W, .5, h - fh, 0, raw, .68, .98); F.wall(0, W, h - fh, h, 0, st, .98, 1, st.l === L.STAIN ? [W / 4, 1] : undefined); if (W < 3) return;
  if (S.shopish && W > 6 && S.b.dist < 55 && e.k > -.5 && lv > 2 && R.is(S.zone === 'north' ? .22 : .38)) { // corner walls stacked with hoardings, as at Liaquat Bagh Chowk
    let v = 3.3, last = -1; while (v < h - 1.5) { let id = R.of(S.c.signs.boards); if (id === last) id = S.c.signs.boards[(S.c.signs.boards.indexOf(id) + 3) % 8]; last = id; const w = Math.min(W - .5, (h - v - .2) * 2, R.of([5, 6.4, 8])), u = (W - w) * R.of([0, .5, 1]) * .9 + .2; board(F, u, u + w, v, v + w / 2, .02, .2, id, S, R.of([0, 45, 60])); v += w / 2 + .25; } return; }
  if (W > 7 && S.b.dist < 50 && e.k > -.6 && e.k < .55 && R.is(.45)) { const r = S.c.signs.rects[R.of(S.c.signs.boards)], w = Math.min(W * .8, 9), v = Math.max(3.2, h - w / 2 - 1.4); F.sign((W - w) / 2, (W + w) / 2, v, v + w / 2, .03, r, S.c.signs.size, 0); return; }
  const n = Math.max(1, Math.round(W / 5)), bw = W / n;
  if (S.b.dist < 75 && R.is(.42)) { // bare brick between a concrete frame, as many side walls are left
    F.wall(0, W, fh * (R.is(.5) ? 1 : 0) + .5, h - .1, .015, m(L.BRICK, R.of([0xa56048, 0x9c5c46, 0xac6c50])), .8, .95); const k = m(L.CONCRETE, 0xaaa195);
    for (let f = 1; f <= lv; f++) F.box(0, W, f * fh - .28, f * fh, 0, .05, k, lod ? 'bltu' : 'b', 1); const q = Math.max(1, Math.round(W / 4)); for (let i = 0; i <= q; i++) { const u = Math.min(W - .3, i * W / q); F.box(u, u + .3, 0, h, 0, .05, k, 'btu', .95, .6); }
  }
  const col = Array.from({ length: n }, () => R.of([0, 1, 1, 2])); if (n > 1 && !col.some(Boolean)) col[0] = 1;
  if (S.b.dist < 75) { for (let i = 0; i < n; i++) if (col[i]) for (let f = 0; f < lv; f++) { const w = col[i] === 1 ? 1.15 : .6, hh = col[i] === 1 ? 1.15 : .55, u = (i + .5) * bw - w / 2, v = f * fh + (col[i] === 1 ? 1.1 : 1.75); if (R.is(.12)) continue; opening(F, u, u + w, v, v + hh, S, 1); if (R.is(.22)) ac(F, u + w + .3, v, S); } }
  else for (let f = 0; f < lv; f++) for (let i = 0; i < n; i++) if (R.is(.55)) { const w = R.of([.9, 1.2, .6]), hh = w < .8 ? .6 : 1.2, u = (i + .5) * bw - w / 2, v = f * fh + 1.2; opening(F, u, u + w, v, v + hh, S, 1); if (lod === 0 && R.is(.25)) ac(F, u + w + .3, v, S); }
  if (lod === 0) { const u = R.in(.4, W - .4); F.bar([u, 0, .1], [u, h, .1], .05, m(L.METAL, R.of([0x8b8f92, 0xb9b0a0, 0x7a4a36]))); }
}

/** a window or door set into the wall. kind 0 plain glass, 1 steel grille, 2 arched wood */
function opening(F, ...a) { F.m.hush(() => pane(F, ...a)); }
function pane(F, u0, u1, v0, v1, S, kind = 0, hood = true) {
  const d = S.lod ? .05 : .03, tr = m(L.PLASTER, S.trim);
  if (kind === 2) { F.wall(u0, u1, v0, v1, d, m(L.ARCH, S.skin.l === L.BRICK ? 0xe6cfa4 : shade(S.wall, 1.12)), .9, .8, [1, 1]); if (!S.lod) F.box(u0 - .08, u1 + .08, v0 - .1, v0, 0, .16, tr); return; }
  const nn = Math.max(1, Math.round((u1 - u0) / 1.5));
  if (S.lod) { F.wall(u0, u1, v0, v1, d, m(kind ? L.GRILLE : L.WINDOW, 0xffffff), .85, .6, [nn, 1]); if (hood) F.box(u0 - .15, u1 + .15, v1 + .02, v1 + .12, 0, .45, tr, 'blr'); return; }
  // frame stands proud, glass sits back inside it
  F.wall(u0, u1, v0, v1, .02, m(kind ? L.GRILLE : L.WINDOW, 0xffffff), .85, .5, [nn, 1]); const fr = m(L.METAL, kind ? S.trim : FRAME), t = .07;
  F.box(u0 - t, u0, v0, v1, 0, .12, fr, 'btu', .95); F.box(u1, u1 + t, v0, v1, 0, .12, fr, 'btu', .95); F.box(u0 - t, u1 + t, v1, v1 + t, 0, .12, fr, 'b', .8); F.box(u0 - .14, u1 + .14, v0 - .1, v0, 0, .2, tr, 'b', 1);
  if (!kind) for (let i = 1; i < nn * 2; i++) { const u = u0 + (u1 - u0) * i / (nn * 2); F.box(u - .025, u + .025, v0, v1, .02, .08, fr, 'btu', .9); }
  if (hood) { F.box(u0 - .22, u1 + .22, v1 + .1, v1 + .2, 0, .55, tr, 'b', 1); }
}
function ac(F, u, v, S) { F.m.hush(() => acUnit(F, u, v, S)); }
function acUnit(F, u, v, S) {
  const w = .82, h = .56; if (S.lod) { F.box(u, u + w, v, v + h, .05, .4, m(L.METAL, 0xe4e0d4), 'blu'); return; }
  F.box(u, u + w, v, v + h, .1, .42, m(L.METAL, 0xe9e5da), '', .95); F.tube(u + .3, .425, v + h / 2 - .001, v + h / 2, .01, .01, 3, m(L.METAL, DARK), false);
  const c = F.sub(u + .32, v + h / 2, .43), k = 8, pts = [], t = []; for (let i = 0; i < k; i++) { const a = i / k * 6.283; pts.push(c.at(Math.cos(a) * .22, Math.sin(a) * .22, 0)); t.push([0, 0]); } F.m.face(pts, t, 0x34383a, .8, L.METAL); F.box(u + .6, u + .78, v + .08, v + h - .08, .42, .43, m(L.SHUTTER, 0xb8b4aa), 'b');
  for (const x of [u + .1, u + w - .1]) F.bar([x, v - .02, 0], [x, v - .02, .42], .02, m(L.METAL, 0x5a4a40)); F.bar([u + .7, v, .06], [u + .7, v - 1.1, .04], .018, m(L.METAL, 0xd8d2c4));
  F.m.face([F.at(u + .62, v - 1.7, .012), F.at(u + .74, v - 1.7, .012), F.at(u + .86, v - .05, .012), F.at(u + .5, v - .05, .012)], [[0, 0], [0, 0], [0, 0], [0, 0]], shade(S.wall, .74), 1, L.PLASTER); // drip stain
}
function railing(F, u0, u1, v, d, S, kind, h) { if (kind === 'solid') rail(F, u0, u1, v, d, S, kind, h); else F.m.hush(() => rail(F, u0, u1, v, d, S, kind, h)); }
function rail(F, u0, u1, v, d, S, kind, h = .95) {
  const col = m(L.METAL, S.rail ??= S.R.of([0x2f3a38, 0xe9e2cf, 0x6d1a2a, 0x1e4f86, 0x3d3a3c])), lo = S.lod;
  if (kind === 'solid') { F.box(u0, u1, v, v + h, d - .12, d, S.par ??= m(S.R.is(.5) ? L.TILE : L.PLASTER, S.R.of([S.trim, S.accent, S.wall, 0xd9cdb4])), lo ? 'bu' : 'u', 1); return; }
  if (lo) { F.box(u0, u1, v + h - .1, v + h, d - .04, d, col, 'bu'); F.box(u0, u1, v + h * .4, v + h * .5, d - .04, d, col, 'bu'); return; }
  F.box(u0, u1, v + h - .05, v + h, d - .05, d, col, 'b'); F.box(u0, u1, v + .08, v + .12, d - .04, d, col, 'b'); const n = Math.max(2, Math.round((u1 - u0) / .16));
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; F.box(u - .011, u + .011, v + .1, v + h - .04, d - .034, d - .012, col, 'btu'); }
  if (kind === 'curl') for (let i = 0; i < n; i += 4) { const u = u0 + (u1 - u0) * (i + 2) / n; F.box(u - .2, u + .2, v + .42, v + .56, d - .03, d + .004, m(L.METAL, S.accent), 'b'); }
}

/** The road face. */
function front(F, e, h, S, main) {
  { const p = F.at(e.len / 2, 0, 0), q = S.c.edge(p[0], p[2]); S.space = q ? q.e : 99; }
  const { R, lod, lv, c, zone } = S, W = e.len, n = Math.max(1, Math.round(W / (S.style === 'glass' ? 4 : 3.5))), bw = W / n, gh = S.shopish ? Math.min(4.2, lv > 1 ? Math.max(3.3, h / lv * 1.12) : h - .3) : h / lv, fh = lv > 1 ? (h - gh) / (lv - 1) : 0;
  F.wall(0, W, -1.5, .02, 0, m(L.CONCRETE, 0x8d857b), .5);
  if (S.shopish) shops(F, e, W, n, bw, gh, S); else houseBase(F, W, n, bw, gh, S);
  const G = c.signs, spare = e.spare ?? []; let hang = 0;
  const pilaster = S.style === 'old' || S.style === 'frame';
  for (let f = 1; f < lv; f++) {
    const v = gh + (f - 1) * fh, vt = v + fh, last = f === lv - 1, bare = S.style === 'frame' && last && R.is(.55); // unfinished top floor
    const bandL = S.style === 'glass' ? L.PANEL : S.skin.l === L.BRICK ? L.PLASTER : S.skin.l;
    if (S.style === 'gallery') {
      const D = 1.35, slab = m(L.PLASTER, S.trim); F.wall(0, W, v, vt, 0, m(L.PLASTER, S.wall), .62, .42);
      F.box(0, W, v - .16, v + .06, 0, D, slab, 'b', 1); const kind = (S.gk ??= R.of(['solid', 'solid', 'bars', 'curl'])); railing(F, 0, W, v + .06, D, S, kind, 1.0);
      for (let i = 0; i <= n; i++) { const u = Math.min(W - .3, Math.max(0, i * bw - .15)); if (!lod || i % 2 === 0) F.box(u, u + .3, v + .06, vt - .16, D - .34, D - .04, m(L.PLASTER, S.trim), 'tu', 1); }
      for (let i = 0; i < n; i++) { const u = i * bw + bw * .18; if (R.is(.5)) { F.wall(u, u + .95, v + .06, v + 2.2, .03, m(L.WOOD, R.of([0x6a4630, 0x8a5a38, 0x3f6a5c])), .6, .5); opening(F, u + 1.25, Math.min(i * bw + bw - .25, u + 2.4), v + 1, v + 2.2, S, 0, false); } else { const on = R.is(.35); F.wall(u, i * bw + bw * .85, v + .1, v + 2.45, .03, m(on ? L.OFFICE : L.WINDOW, 0xffffff, on ? 26 : 0), .8, .6, [1, 1]); } if (!lod && R.is(.3)) F.box(i * bw + .5, i * bw + 1.6, v + .06, v + .7, .3, .75, m(L.WOOD, WOOD), 'b', .6); }
    } else if (S.style === 'glass') {
      const gl = S.gl ??= R.of(GLASSY), sp = .75; F.wall(0, W, v, v + sp, .06, S.pan ??= m(L.PANEL, R.of([0xb3202a, 0xe8e2d4, 0x9aa1a4, 0x2f3438, 0x1e4f86, 0xd9d3c4])), 1); F.box(0, W, v + sp, vt, -.02, .0, m(L.OFFICE, gl), 'bltru', 1, .9);
      for (let i = 0; i <= n * 2; i++) { const u = Math.min(W - .05, i * bw / 2); if (!lod) F.box(u, u + .06, v + sp, vt, 0, .1, m(L.METAL, 0xc9ccca), 'btu'); } if (!lod) F.box(0, W, v + sp + (fh - sp) * .62, v + sp + (fh - sp) * .62 + .05, 0, .09, m(L.METAL, 0xc9ccca), 'b'); F.box(0, W, v - .02, v + .1, 0, .16, m(L.PANEL, S.trim), 'bu');
      if (!lod) for (let i = 0; i < n * 2; i++) if (R.is(.12)) F.wall(i * bw / 2 + .06, (i + 1) * bw / 2, v + sp, vt, .012, m(L.OFFICE, 0xffe2b0, 60), 1);
    } else {
      F.wall(0, W, v, vt, 0, bare ? m(L.BRICK, 0xa86048) : last && S.skin.l === L.PLASTER ? m(L.STAIN, S.wall) : S.skin, .96, .78, last && !bare && S.skin.l === L.PLASTER ? [W / 4, 1] : undefined);
      F.box(0, W, v - .14, v + .1, 0, S.style === 'house' ? .14 : .32, m(bandL === L.TILE ? L.PLASTER : bandL, S.style === 'frame' ? 0xa79f94 : S.trim), 'b', 1);
      if (S.style === 'old' && !lod) { F.box(0, W, v - .26, v - .14, 0, .18, m(L.PLASTER, shade(S.trim, .92)), 'b', .9); const k = Math.round(W / .4); for (let i = 0; i < k; i++) F.box((i + .3) * W / k, (i + .6) * W / k, v - .38, v - .26, 0, .15, m(L.PLASTER, S.trim), 'bt', .9); }
      const bal = S.style !== 'frame' && R.is(S.style === 'old' ? .6 : .55), from = R.of([0, 0, 1]), to = Math.min(n, from + R.of([1, 2, n]));
      for (let i = 0; i < n; i++) {
        const u0 = i * bw, w = Math.min(bw * .62, 2.5), a = u0 + (bw - w) / 2, z = a + w; if (bare) { if (!lod && R.is(.6)) F.wall(a, z, v + .9, v + 2.3, .02, m(L.METAL, 0x3a3230), .6); continue; }
        const onB = bal && i >= from && i < to;
        if (S.style === 'old') { const aw = Math.min(1.5, bw * .44); for (const q of bw > 3 ? [.28, .72] : [.5]) opening(F, u0 + bw * q - aw / 2, u0 + bw * q + aw / 2, v + (onB ? .1 : .75), v + fh * .84, S, 2); }
        else if (S.style === 'frame') opening(F, u0 + .4, u0 + bw - .4, v + .95, vt - .55, S, R.is(.3) ? 1 : 0, false); else opening(F, a, z, v + (onB ? .12 : .95), v + Math.min(fh - .55, 2.35), S, S.b.use === 'residential' || R.is(.45) ? 1 : 0, !onB);
        if (!onB && R.is(.32)) ac(F, a + w * .25, v + .22, S);
      }
      if (bal && to > from) { // one balcony across some bays
        const a = from * bw + .12, z = to * bw - .12, D = S.style === 'old' ? .95 : 1.15; F.box(a, z, v - .1, v + .08, 0, D, m(L.PLASTER, S.trim), 'b', 1); railing(F, a, z, v + .08, D, S, S.style === 'old' ? 'bars' : R.of(['bars', 'curl', 'solid']));
        if (!lod) { const r = m(L.METAL, S.rail ?? DARK); for (const x of [a, z - .04]) { F.box(x, x + .04, v + .98, v + 1.03, 0, D, r, 'b'); F.box(x, x + .04, v + .1, v + .16, 0, D, r, 'b'); for (let q = 1; q < 6; q++) F.box(x + .01, x + .03, v + .1, v + 1, D * q / 6 - .01, D * q / 6 + .01, r, 'btu'); } if (R.is(.5)) P.laundry(F, a + .2, z - .2, v + 1.9, D - .1, R); if (R.is(.5)) for (let q = 0; q < 3; q++) P.pot(F, a + .3 + q * .45, v + .08, D - .28, R); }
        if (last && S.style === 'old') F.box(a, z, vt - .3, vt - .2, 0, D + .1, m(L.SHEET, 0x9a6a48), 'b', 1);
      }
      if (pilaster) for (let i = 0; i <= n; i++) { const u = Math.min(W - .36, Math.max(0, i * bw - .18)); F.box(u, u + .36, v - .1, vt, 0, .24, S.style === 'frame' ? m(L.CONCRETE, 0xa79f94) : m(L.PLASTER, S.trim), 'btu', .95); }
    }
    // office signs over the first floors: the dense part of Pindi
    if (S.shopish && S.style !== 'old' || S.shopish && f === 1) for (let i = 0; i < n; i++) {
      const real = spare.shift(), p = (f === 1 ? .8 : f === 2 ? .46 : .2) * (zone === 'north' ? .85 : 1); if (!real && !R.is(p)) continue;
      const g = real ? groupOf(real.kind) : R.of(['office', 'office', 'health', 'phone', 'cloth', 'home']), id = real ? G.names[signKey(real.name)] ?? R.of(G.group[g]) : R.of(G.group[g]), w = Math.min(bw - .25, R.of([2.4, 3, 3.3])), sh = w / 4, D = S.style === 'gallery' ? 1.38 : S.style === 'glass' ? .12 : .34, u = i * bw + (bw - w) / 2, y = S.style === 'gallery' ? v + .1 : v + .12;
      board(F, u, u + w, y, y + sh, D, D + .12, id, S, R.is(.4) ? 70 : 0); hang++;
    }
  }
  // real shops that found no room below get a board on the parapet: no real name is dropped
  for (let i = 0; spare.length; i++) { const r = spare.shift(), id = G.names[signKey(r.name)]; if (id == null) continue; const w = Math.min(3.4, W - .3), a = Math.max(1, Math.floor(W / 3.7)), u = .15 + (i % a) * 3.7, v = h + .12 + Math.floor(i / a) * .95; board(F, u, u + w, v, v + w / 4, .1, .3, id, S, 60); }
  // a big printed banner across an upper floor
  if (S.shopish && lv > 2 && W > 6 && R.is(.34)) { const w = Math.min(W - 1.2, R.of([4.4, 5.6, 7])), f = lv > 3 ? R.of([1, 2]) : 1, v = gh + f * fh + .25, u = R.in(.5, W - w - .5), sh = Math.min(w / 2, fh * 1.25); board(F, u, u + sh * 2, v, v + sh, S.style === 'gallery' ? 1.42 : .36, S.style === 'gallery' ? 1.5 : .44, R.of(G.boards), S, 40); }
  // the cornice, then one big thing on it
  F.box(-.02, W + .02, h - .14, h + .06, 0, S.style === 'old' ? .5 : S.style === 'gallery' ? 1.5 : .3, m(S.style === 'glass' ? L.PANEL : L.PLASTER, S.trim), 'b', 1);
  if (S.shopish && lv > 1 && R.is(zone === 'old' ? .7 : .5)) { // blade sign seen by riders along the road
    const t = G.rects[R.of(G.tall)], hh = Math.min((lv - 1) * fh - .4, R.of([2.6, 3.3, 4.2])), w = hh / 3, u = R.is(.5) ? .12 : W - .28, v = gh + .5, d0 = S.style === 'gallery' ? 1.5 : .4, B = F.sub(u, v, d0, Math.PI / 2); // turned so that its face looks along the road
    B.box(0, w, 0, hh, 0, .16, m(L.METAL, 0x4a3b34), lod ? 'fb' : 'fb', .9); B.sign(0, w, 0, hh, .162, t, G.size, 95); B.sign(0, w, 0, hh, -.002, t, G.size, 95, true); if (!lod) for (const y of [.3, hh - .3]) F.bar([u, v + y, 0], [u, v + y, d0 + .1], .03, m(L.METAL, 0x4a3b34));
  }
  if (Number.isInteger(S.name) && main) { const w = Math.min(W * .8, 9), sh = w / 4; board(F, (W - w) / 2, (W + w) / 2, h - sh * .2, h + sh * .8, .34, .5, S.name, S, 60); }
  if (!lod) { for (const u of [.18, W - .18]) if (R.is(.7)) F.bar([u, .2, .3], [u, h, .12], .045, m(L.METAL, R.of([0x9a938a, 0x7a4a36]))); if (R.is(.7) && lv > 1) P.cableSwag(F, 0, W, gh - .1, S.style === 'gallery' ? 1.4 : .4, R); }
}
/** one sign on a box, with edges in the sign's own colour */
function board(F, u0, u1, v0, v1, d0, d1, id, S, glow) {
  const r = S.c.signs.rects[id], c = parseInt((r[4] ?? '#888888').slice(1), 16); F.box(u0 - .04, u1 + .04, v0 - .04, v1 + .04, d0, d1, m(L.METAL, shade(c, .7)), S.lod ? 'fblu' : 'fb', 1); F.wall(u0 - .04, u1 + .04, v0 - .04, v1 + .04, d1, m(L.METAL, shade(c, .7))); F.sign(u0, u1, v0, v1, d1 + (S.lod ? .03 : .012), r, S.c.signs.size, glow);
}

/** ground floor: a row of shops under one long band of signs */
function shops(F, e, W, n, bw, gh, S) {
  const { R, lod, c, zone, accent } = S, G = c.signs, head = Math.min(2.85, gh - .85), col = m(R.is(.4) ? L.STONE : L.PLASTER, R.of([S.trim, 0x6f6a66, S.wall])); const slot = Array(n).fill(null);
  for (const s of e.shops.slice().sort((a, b) => a.t - b.t)) { let i = Math.min(n - 1, Math.max(0, Math.floor(s.t * n))), k = 0; while (slot[i] && k++ < n) i = (i + 1) % n; if (slot[i]) (e.spare ??= []).push(s); else slot[i] = s; }
  // wall over the openings
  F.wall(0, W, head, gh, 0, m(L.PLASTER, shade(S.wall, .9)), .75, .6); const ledge = R.is(.5) ? 1.3 : .75, step = .24;
  F.box(0, W, 0, step, 0, .95, m(L.STONE, 0xa59c8e), 'bu', .85, .5); if (!lod && S.space > 2.6) F.box(0, W, 0, step * .5, .95, 1.25, m(L.CONCRETE, 0x9b9286), 'bu', .85, .5);
  F.box(0, W, gh - .12, gh + .06, 0, ledge, m(L.PLASTER, S.trim), 'b', 1);
  for (let i = 0; i <= n; i++) { const u = Math.min(W - .34, Math.max(0, i * bw - .17)); F.box(u, u + .34, step, head, -.3, .1, col, 'btu', .8, .55); }
  for (let i = 0; i < n; i++) {
    const real = slot[i], q = dice(S.b.id + ':' + e.a[0] + i), grp = real ? groupOf(real.kind) : q.of(MIX[zone]), id = real ? G.names[signKey(real.name)] ?? q.of(G.group[grp]) : q.of(G.group[grp]), a = i * bw + .17, z = (i + 1) * bw - .17, bank = grp === 'bank' || grp === 'hotel';
    const open = real || /food|tea|grocery|health/.test(grp) ? q.is(.72) : q.is(.4), w = z - a, sh = Math.min(gh - head - .16, w / 4), sw = sh * 4, D = q.of([.16, .24, .34]);
    // sign band: the board's own colour fills the whole bay
    const bg = parseInt(G.rects[id][4].slice(1), 16); F.box(a - .1, z + .1, head + .02, gh - .13, .02, D, m(L.PANEL, shade(bg, .92)), lod ? 'blu' : 'b', 1); F.sign((a + z - sw) / 2, (a + z + sw) / 2, head + .06, head + .06 + sh, D + (lod ? .03 : .012), G.rects[id], G.size, q.is(.62) ? 120 : 20);
    if (!lod && q.is(.5)) for (let k = 0; k < 3; k++) { const x = a + w * (k + .5) / 3; F.bar([x, gh - .1, D], [x, gh + .02, D + .4], .014, m(L.METAL, DARK)); F.box(x - .07, x + .07, gh - .02, gh + .05, D + .34, D + .46, m(L.METAL, 0xffe0a8, 200), 'b'); }
    F.m.quiet++; if (!open) { const sc = q.of(SHUT), half = q.is(.16) ? 1.0 : 0; F.wall(a, z, step + half, head, -.2, m(L.SHUTTER, sc), .72, .6); if (half) F.wall(a, z, step, step + half, -.6, m(INSIDE[grp], 0xffffff, 40), .5, .4, [w / 2.4, .4]); if (!lod) { F.box(a, z, step + half, step + half + .09, -.2, -.12, m(L.METAL, shade(sc, .6)), 'b'); F.box(a, z, head - .28, head, -.2, .02, m(L.METAL, shade(sc, .8)), 'bt', .8); for (const x of [a + .3, z - .4]) F.box(x, x + .1, step + .12, step + .2, -.16, -.1, m(L.METAL, 0xd8b24a), 'b'); if (q.is(.3)) F.wall(a + w * .1, a + w * .1 + 1, step + .7, step + 1.7, -.17, m(L.POSTERS, 0xffffff), .8, .8, [.4, .4]); } F.m.quiet--; continue; }
    const il = INSIDE[grp], glow = q.of([60, 80, 100]), dep = lod ? .5 : q.in(1.8, 2.6), warm = grp === 'health' || grp === 'phone' || bank ? 0xf4f8ff : 0xffe6bd;
    F.wall(a, z, step, head, -dep, m(il, bank ? 0xe8dcc4 : warm, glow), .8, 1, [Math.max(1, Math.round(w / 2.4)), 1]);
    if (!lod) { // room: floor, ceiling, sides, a lamp, a counter
      const I = F, rm = m(L.PLASTER, warm, glow * .35 | 0), Q = (p, l) => F.m.face(p.map(k => I.at(...k)), [[0, 0], [1, 0], [1, 1], [0, 1]], l.c, .8, l.l, 0, l.g);
      Q([[a, step, 0], [z, step, 0], [z, step, -dep], [a, step, -dep]], m(L.STONE, 0xcbbfa8, 16)); Q([[a, head, -dep], [z, head, -dep], [z, head, 0], [a, head, 0]], rm); Q([[a, step, 0], [a, step, -dep], [a, head, -dep], [a, head, 0]], grp === 'office' || bank ? rm : m(il, warm, glow * .6 | 0)); Q([[z, step, -dep], [z, step, 0], [z, head, 0], [z, head, -dep]], grp === 'office' || bank ? rm : m(il, warm, glow * .6 | 0));
      F.box(a + w * .2, z - w * .2, head - .1, head - .05, -dep * .55, -dep * .45, m(L.METAL, warm, 255), 'bt');
      if (!/food|tea|grocery/.test(grp) && q.is(.75)) { const g = m(L.METAL, bank ? 0xd9dcdc : q.of([0x2f3438, 0xd9dcdc, 0xb08a4a])), dr = a + w * q.of([.12, .55]); for (const x of [a, z - .06, dr, dr + .95]) F.box(x, x + .06, step, head, -.16, -.08, g, 'tu', .9); for (const y of [step, step + 2.15, head - .06]) F.box(a, z, y, y + .06, -.15, -.09, g, 'b', .9); F.bar([dr + .82, step + .8, -.04], [dr + .82, step + 1.4, -.04], .02, m(L.METAL, 0xe8d9a8)); }
      else { F.box(a + .15, z - 1, step, step + .95, -.95, -.35, m(q.is(.5) ? L.TILE : L.WOOD, q.of([0xd9cdb4, WOOD, accent])), 'b', .9, .6); F.box(a + .1, z - .95, step + .95, step + 1, -1, -.3, m(L.STONE, 0x8d8a86), 'b', 1); }
      if (q.is(.34)) P.person(F, a + w * q.in(.3, .7), step, -dep * .6, q, 'stand', 0);
    } else F.wall(a, z, head - .5, head, -.2, m(L.PLASTER, 0x3a342e), .6);
    F.m.quiet--; if (q.is(/food|tea|grocery|cloth/.test(grp) ? .55 : .22)) P.awning(F, a, z, head + .02, D, q, lod, Math.min(2.1, S.space - .7));
    if (!lod && S.space > 2.4) F.m.hush(() => P.goods(F, a, z, .95, grp, q));
  }
}

function houseBase(F, W, n, bw, gh, S) {
  const { R, lod } = S; F.wall(0, W, 0, gh, 0, S.skin, .55, .9); F.box(0, W, 0, .6, 0, .06, m(L.STONE, 0x8f857a), 'bu', .8, .5); const door = R() * n | 0;
  for (let i = 0; i < n; i++) { const u = i * bw, w = Math.min(1.6, bw * .5); if (i === door) { F.wall(u + bw / 2 - .8, u + bw / 2 + .8, 0, 2.4, .03, m(L.PANEL, R.of([0x2f4a3f, 0x5a2a22, 0x33404a])), .7, .9); F.box(u + bw / 2 - 1.1, u + bw / 2 + 1.1, 2.5, 2.65, 0, .9, m(L.PLASTER, S.trim), 'b'); } else opening(F, u + (bw - w) / 2, u + (bw + w) / 2, 1, 2.3, S, 1); }
  if (S.space > 6 && W > 7) { // boundary wall, painted gate and flowers over the top
    const D = 1.6, t = m(L.PLASTER, S.R.of([S.wall, 0xe6d5b0, S.trim])), g0 = W * R.in(.25, .6), g1 = g0 + 3.2, g = m(L.PANEL, R.of([0x1f4a3c, 0x5a1f22, 0x24405c, 0x3a3a3e])), cap = m(L.STONE, 0xb0a695);
    for (const [a, z] of [[0, g0], [g1, W]]) if (z - a > .3) { F.box(a, z, -1, 1.75, D - .14, D + .06, t, '', 1, .6); F.box(a - .03, z + .03, 1.75, 1.86, D - .2, D + .12, cap, 'u', 1); if (!lod && R.is(.6)) for (let i = 0; i < (z - a) * 2.2; i++) P.leafy(F, R.in(a + .2, z - .2), R.in(1.45, 1.8), D + R.in(-.05, .12), .34, R, R.is(.6) ? 0xc8326e : 0x3f7a35); }
    for (const u of [g0 - .4, g1]) { F.box(u, u + .4, -1, 2.3, D - .22, D + .16, t, '', 1, .6); F.box(u - .06, u + .46, 2.3, 2.42, D - .28, D + .22, cap, '', 1); if (!lod) P.ball(F, u + .2, 2.56, D - .03, .13, m(L.METAL, 0xfff0cc, 110)); }
    F.box(g0, g1, .08, 2.0, D - .06, D, g, '', 1, .7); if (!lod) { F.box(g0 + 1.58, g0 + 1.62, .08, 2, D, D + .03, m(L.METAL, 0x1c1c1e), 'b'); for (let i = 0; i < 12; i++) F.bar([g0 + .14 + i * .265, 2.0, D - .03], [g0 + .14 + i * .265, 2.18, D - .03], .014, g); }
  }
}

function roof(mesh, poly, E, main, S) {
  const { R, lod, top, b } = S, y = top, T = clip(poly), base = mesh.n; for (const p of poly) mesh.v(p[0], y, p[1], 0, 1, 0, p[0] / 3, p[1] / 3, 0xa39a8e, .8, L.CONCRETE); for (let i = 0; i < T.length; i += 3) mesh.tri(base + T[i], base + T[i + 1], base + T[i + 2]);
  const ph = lod === 2 ? .9 : R.of([.75, .95, 1.1]), pm = m(S.style === 'glass' ? L.PANEL : L.PLASTER, S.style === 'glass' ? S.trim : shade(S.wall, .96));
  if (lod < 2) for (const e of E) { const F = new Frame(mesh, e.a[0], y, e.a[1], e.rx, e.rz); F.wall(0, e.len, 0, ph, 0, pm, .9, 1); if (e.len < 1) continue; F.box(0, e.len, ph, ph + .08, -.2, .07, m(L.PLASTER, S.trim), 'u', 1); if (lod === 0) F.m.face([F.at(e.len, 0, -.14), F.at(0, 0, -.14), F.at(0, ph, -.14), F.at(e.len, ph, -.14)], [[0, 0], [1, 0], [1, -.3], [0, -.3]], pm.c, .8, L.PLASTER); }
  if (!main && b.dist > 160 && R.is(.5)) return;
  // a frame along the longest side so that roof things stand square to the building
  const e = main ?? E.slice().sort((x, z) => z.len - x.len)[0], cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length, F = new Frame(mesh, cx, y, cz, e.rx, e.rz), small = Math.min(e.len, Math.abs(area(poly)) / e.len);
  if (small < 3) return;
  const at = () => { for (let k = 0; k < 8; k++) { const u = R.in(-.36, .36) * e.len, d = R.in(-.36, .3) * small, p = F.at(u, 0, d); if (inside(poly, p[0], p[2])) return [u, d]; } return null; };
  let q; const lo = lod > 0;
  if (R.is(.62) && small > 6 && (q = at())) { const w = R.in(2.2, 3.2), g = F.sub(q[0], 0, q[1]), h = 2.5; g.box(-w / 2, w / 2, 0, h, -1.5, 1.5, m(L.PLASTER, shade(S.wall, .93)), 'u', 1, .75); g.box(-w / 2 - .2, w / 2 + .2, h, h + .14, -1.7, 1.7, m(L.CONCRETE, 0xa39a8e), '', 1); if (!lo) g.wall(-.4, .5, 0, 2, 1.52, m(L.WOOD, 0x5f7a6c)); if (R.is(.6)) P.tank(g.sub(R.in(-.5, .5), h + .14, 0), R, lo); }
  const tanks = R.of([1, 1, 2, 3]); for (let i = 0; i < tanks; i++) if (q = at()) P.tank(F.sub(q[0], 0, q[1]), R, lo);
  if (lod === 2) return;
  if (S.style === 'frame' && main) for (let i = 0; i <= Math.round(e.len / 3.5); i++) { const g = new Frame(mesh, e.a[0], y, e.a[1], e.rx, e.rz), u = Math.min(e.len - .2, i * 3.5 + .2); g.box(u - .16, u + .16, 0, ph + .7, -.36, -.04, m(L.CONCRETE, 0xa79f94), 'u'); if (!lo) for (const [a, d] of [[-.1, -.3], [.1, -.3], [-.1, -.1], [.1, -.1]]) g.bar([u + a, ph + .7, d], [u + a * 1.5 + R.in(-.06, .06), ph + .7 + R.in(.7, 1.3), d], .014, m(L.METAL, 0x7a3f28)); }
  if (main && S.shopish && S.lv > 1 && main.len > 6.5 && R.is(zone(S))) { const w = Math.min(main.len * .85, R.of([6, 8, 10])), g = new Frame(mesh, main.a[0], y, main.a[1], main.rx, main.rz); P.billboard(g.sub((main.len - w) / 2, ph, -1.2, R.in(-.32, .32)), w, w / 2, S.c.signs.rects[R.of(S.c.signs.boards)], S.c.signs.size, lo); }
  if (!lo) { if (R.is(.4) && (q = at())) P.dish(F.sub(q[0], 0, q[1], R() * 6), R); if (R.is(.22) && small > 8 && (q = at())) P.solar(F.sub(q[0], 0, q[1]), R); if (R.is(.3) && main) P.flags(new Frame(mesh, main.a[0], y, main.a[1], main.rx, main.rz), main.len, ph, R); }
}
const zone = S => ({ saddar: .4, old: .5, mid: .5, north: .5 })[S.zone];
const area = p => { let A = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; };
export function inside(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
