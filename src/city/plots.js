// From map outlines to building plots that may really be built: long blocks cut into narrow owners, fronts
// behind the pavement, nothing under the Metro, in a road, in a landmark or in a neighbour.
import { dice } from './mesh.js';
import { ROUTE, SIDE } from './roads.js';
import { area, centre, cut, carve, rect, whole } from './claims.js';

/** the part of a footprint between two lines across the front */
const strip = (poly, o, r, u0, u1) => cut(cut(poly, o[0] + r[0] * u0, o[1] + r[1] * u0, r[0], r[1]), o[0] + r[0] * u1, o[1] + r[1] * u1, -r[0], -r[1]);
/** floors of the shop rows, where the map only guesses them. Read from pictures of 2026: two or three, seldom more */
const FLOORS = { saddar: [2, 3, 3, 3, 4, 4], old: [1, 2, 2, 2, 2, 2, 3], mid: [1, 2, 2, 3, 3, 4], north: [2, 2, 3, 3, 4, 5] };
export const rowHeight = (b, zone) => { const R = dice(b.id + 'floors'), lv = R.of(FLOORS[zone]); return { levels: lv, h: lv === 1 ? R.in(3.5, 5.2) : lv * 3.1 + R.in(-.3, 2.1) }; };
export const CIVIC = /school|college|hospital|government|mosque|stadium|train|station/;

/** A long front in Pindi is a row of narrow plots, each with its own owner and colours, so long unnamed blocks are cut. */
export function split(b, c) {
  if (b.real) return [b]; // a real front keeps the size and the floors of its entry
  const P = b.poly, n = P.length, R = dice(b.id + 'plots');
  const guess = b.source !== 'osm' && b.dist < 75 && c.zone && !CIVIC.test(b.use) && !/warehouse/.test(b.use); // no height in the map
  if (guess) b = { ...b, ...rowHeight(b, c.zone) };
  if (b.name || b.dist >= 160 || CIVIC.test(b.use) || /warehouse/.test(b.use)) return [b];
  const m0 = centre(P), to = c.toRoad(m0[0], m0[1]); let best = null; // the long axis that faces the road
  for (let i = 0; i < n; i++) { const a = P[i], q = P[(i + 1) % n], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l < 3) continue; const face = Math.abs(-(q[1] - a[1]) / l * to.x + (q[0] - a[0]) / l * to.z), k = l * (to.d < 90 ? .2 + face : 1) * (i === b.front ? 1.3 : 1); if (!best || k > best.k) best = { k, a, r: [(q[0] - a[0]) / l, (q[1] - a[1]) / l] }; }
  if (!best) return [b]; let u0 = 1e9, u1 = -1e9; for (const p of P) { const u = (p[0] - best.a[0]) * best.r[0] + (p[1] - best.a[1]) * best.r[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
  const big = b.dist < 75 ? 15 : 26; if (u1 - u0 <= big) return [b]; const cuts = [u0]; let u = u0; while (u1 - u > big * .95) { u += b.dist < 75 ? R.of([6.6, 7.5, 9.5, 11, 14, 17]) : R.in(12, 22); cuts.push(u); } if (u1 - u < 4 && cuts.length > 1) cuts.pop(); cuts.push(u1);
  const parts = cuts.slice(1).map((e, i) => ({ poly: whole(strip(P, best.a, best.r, cuts[i], e)) })).filter(p => p.poly.length > 2);
  const free = b.source !== 'osm'; return parts.map((p, i) => { const lv = Math.max(1, b.levels + (free && b.levels > 1 ? R.of([-2, -1, 0, 0, 0, 1]) : 0)); const id = b.id + '/' + i; return { ...b, id, poly: p.poly, front: -1, levels: lv, h: b.h * lv / Math.max(1, b.levels) + R.in(-.25, .25), ...(guess ? rowHeight({ id }, c.zone) : {}) }; });
}

export const GAP = 3.1; // the map cuts outlines right at the asphalt; a street needs a pavement, so fronts step back
/** guessed lots are 12 m wide in steps of 14 m: closes the slits between them */
export function widen(b) { const P = b.poly; if (b.source !== 'infill' || P.length !== 4) return b; const len = i => Math.hypot(P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1]), i = Math.abs(len(0) - 12) < Math.abs(len(1) - 12) ? 0 : 1, l = len(i), k = 1.05 / l; if (Math.abs(l - 12) > .6) return b; const dx = (P[(i + 1) % 4][0] - P[i][0]) * k, dz = (P[(i + 1) % 4][1] - P[i][1]) * k;
  return { ...b, poly: P.map(([x, z], j) => j === i || j === (i + 3) % 4 ? [x - dx, z - dz] : [x + dx, z + dz]) }; }
/** Closes the holes in the shop rows of Murree Road: where two neighbours stand at most 64 m apart and nothing is known between them, the row goes on in their line. Guessed.
 *  Side roads, parks and all other open ground of the map, modelled places and the Metro stay free */
export function fillRows({ net, route, claims, areas, views, here }) {
  const out = [], D = 2, box = areas.map(a => { const X = a.poly.map(p => p[0]), Z = a.poly.map(p => p[1]); return [a.poly, Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; }), inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  for (const [side, Q] of [route.north, route.south].entries()) { const at = (s, o) => { const p = Q.at(s, {}), k = p.w / 2 + o; return [p.x - p.rx * k, p.z - p.rz * k]; }, F = [];
    for (let i = 0; i * D < Q.length; i++) { const p = Q.at(i * D, {}); if (p.z > 150 || p.z < -7000 || !here(p.x, p.z, 90)) { F.push(undefined); continue; } let f = null; for (let o = 3; o < 30 && !f; o += .5) { const c = claims.at(...at(i * D, o), c => /^(plot|landmark)$/.test(c.tag)); if (c) f = { o, plot: c.tag === 'plot' }; } F.push(f); }
    for (let i = 1; i < F.length; i++) { if (F[i] !== null || !F[i - 1]?.plot) continue; let j = i; while (F[j] === null) j++; if (!F[j]?.plot || (j - i) * D > 64) { i = j; continue; }
      const f = Math.max(F[i - 1].o, F[j].o), free = k => [.6, 4, 8, 11].every(d => { const [x, z] = at(k * D, f + d), r = net.near(x, z, SIDE); return !(r && r.e < 1) && !claims.at(x, z, c => c.tag !== 'walk') && !box.some(([p, a, b, c, e]) => x > a && x < b && z > c && z < e && inside(p, x, z)); });
      for (let k = i; k < j; k++) { if (!free(k)) continue; let e = k; while (e + 1 < j && free(e + 1)) e++; let s = k * D - .9; const end = e * D + .9, R = dice('row' + side + '-' + k * D);
        while (end - s > 3.6) { let w = R.in(5, 9.4); if (end - s - w < 3.8) w = end - s; const poly = [at(s, f), at(s + w, f), at(s + w, f + 11), at(s, f + 11)], [x, z] = centre(poly); if (!views.some(v => v && v.some && inside(v, x, z))) out.push({ id: `r${side}-${Math.round(s)}`, poly, x, z, h: 7, levels: 2, use: 'retail', name: '', source: 'infill', front: -1, dist: f + 6, shops: [] }); s += w; }
        k = e; }
      i = j; } }
  return out;
}
/** steps an outline back from every road it touches */
export function offRoads(poly, net, base) {
  for (let k = 0; k < 5; k++) { let w = null; for (let i = 0; i < poly.length; i++) { const a = poly[i], q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]), N = Math.max(1, Math.ceil(l / 3)); for (let j = 0; j < N; j++) { const x = a[0] + (q[0] - a[0]) * j / N, z = a[1] + (q[1] - a[1]) * j / N; for (const main of [true, false]) { const e = net.near(x, z, main ? ROUTE : SIDE); if (!e || !main && Math.abs(e.y - base) > 4) continue; const need = main ? GAP : .7, miss = need - e.e; if (miss > .05 && (!w || miss > w.miss)) { const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz) || 1; w = { miss, need, e, dx: dx / d, dz: dz / d }; } } } }
    if (!w) return poly; const m = centre(poly); let nx = w.dx, nz = w.dz; if ((m[0] - w.e.x) * nx + (m[1] - w.e.z) * nz < 0) { nx = -nx; nz = -nz; } // keep the side its middle is on
    const at = w.e.hw + w.need; poly = cut(poly, w.e.x + nx * at, w.e.z + nz * at, nx, nz); if (poly.length < 3 || Math.abs(area(poly)) < 14) return []; } return poly;
}
/** low = the true underside, which a measured landmark may use; everything else keeps the margin below it.
 *  The Metro as spaces: columns and stairs from the map, station halls and the track itself */
export function metroSpaces(metro) {
  const out = (metro.zones ?? []).map(z => ({ poly: z.poly, y0: z.y0, y1: z.y1, tag: 'metro ' + z.kind, gap: .5 }));
  for (const s of metro.stations) { const rx = Math.sin(s.heading), rz = -Math.cos(s.heading); out.push({ poly: rect(s.x, s.z, rx, rz, -s.length / 2 - .5, s.length / 2 + .5, -8.6, 8.6), y0: s.y - 3.2, low: s.y - 1.45, y1: s.y + 12, tag: 'metro station', gap: .4 }); }
  const T = metro.track; for (let i = 0; i + 1 < T.length; i += 3) { const a = T[i], b = T[Math.min(T.length - 1, i + 3)], l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l < .1) continue; out.push({ poly: rect(a[0], a[2], (b[0] - a[0]) / l, (b[2] - a[2]) / l, -.4, l + .4, -5.5, 5.5), y0: Math.min(a[1], b[1]) - 3.4, low: Math.min(a[1], b[1]) - 1.65, y1: Math.max(a[1], b[1]) + 9, tag: 'metro track', gap: .6 }); } return out;
}
// These deep map plots reach well past the level shop apron. Take the
// step from the closest shop face, 40 cm in front of the door.
function entranceLevel(poly, net, fallback) {
  let best = 20, level = fallback;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    const q = net.nearMain(x, z);
    if (!q || q.d >= best || q.d < .4 || Math.hypot(a[0] - b[0], a[1] - b[1]) < 2.2) continue;
    best = q.d;
    const ground = net.land(x + .4 * (q.x - x) / q.d, z + .4 * (q.z - z) / q.d);
    const step = fallback - ground;
    level = step > .32 || step < -.20 ? ground + .08 : fallback;
  }
  return level;
}

/** fits one plot between everything already claimed; returns null when too little is left */
export function fit(p, claims, net) {
  const base = Number.isFinite(p.base) ? p.base : net.terrain.height(...centre(p.poly)), A0 = Math.abs(area(p.poly)); let poly = offRoads(p.poly, net, base), h = p.h; if (poly.length < 3) return null;
  for (let k = 0; k < 14; k++) { const c = claims.hit(poly, base - 1, base + h + (p.low ? .9 : 5.5), q => q.tag === 'walk'); if (!c) break; const q = carve(poly, c.poly, c.gap ?? (c.tag === 'plot' ? .09 : .5)), low = c.y0 - base - 2.2; // under the track a low shop may stay
    if ((Math.abs(area(q)) < A0 * .4 || q.length < 3) && low > 3.1 && c.tag.startsWith('metro')) { h = Math.min(h, low); p = { ...p, levels: Math.max(1, Math.min(p.levels || 1, Math.floor(h / 3))), low: true }; if (h < 3.1 || k === 13) return null; continue; } if (q.length < 3) return null; poly = q; if (k === 13) return null; }
  poly = whole(poly); if (poly.length < 3) return null; let w = 1e9; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 2) continue; let far = 0; for (const q of poly) far = Math.max(far, Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / l); w = Math.min(w, far); }
  if (Math.abs(area(poly)) < 16 || w < 2.6) return null; const top = w * 2.1 + 2.4; if (p.source !== 'osm' && !p.low && h > top) { const lv = Math.max(1, Math.floor(top / 3.2)); h = lv === 1 ? 4 : lv * 3.2; p = { ...p, levels: lv }; } // a narrow plot carries no tower
  // Apply only to the two deep map blocks. New measured shops supply their own floors.
  const step = !p.real && (/^m(3688|5366)\//.test(p.id));
  return { ...p, poly, h, front: poly === p.poly ? p.front : -1, base: step ? entranceLevel(poly, net, base) : base };
}
