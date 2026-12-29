// Puts the real shops of real-shops.js at their place in the town plan: one house of the right width for each entry, in the right order,
// with its front in line with the houses of the map there. The other houses are cut round them (street-plan.js).
import { REAL } from './real-shops.js';
import { inside } from '../city/claims.js';

const slug = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** the id of the house of an entry. It holds the name and not the number in the list, so that a new entry leaves the others alone */
export const ids = list => { const had = new Map(); return list.map(r => { const k = `real:${slug(r.street)}:${slug(r.name ?? r.shops?.[0]?.name) || 'house'}`, n = had.get(k) ?? 0; had.set(k, n + 1); return n ? k + '~' + n : k; }); };
const BY = new Map(ids(REAL).map((id, i) => [id, REAL[i]]));
/** the entry of a house of the plan, or nothing */
export const realOf = id => (id.startsWith('real:') ? BY.get(id) : undefined);

const DEEP = 13, FRONT = [1.6, 11], USUAL = 5.2; // metres: how deep such a house is, where its front may stand beside the asphalt, and where it stands with no house near it
/** streets: those of the town. outlines: the houses of the map. Returns the houses to build and what found no place */
export function realPlaces(streets, outlines, list = REAL) {
  const id = ids(list), rows = new Map(), lost = [], out = [];
  list.forEach((r, i) => { // the nearest road of that name, and the side
    let best = null; for (const S of streets) { if (!S.path || S.name !== r.street) continue; const s = S.path.nearest(r.x, r.z).s, p = S.path.at(s), u = (r.x - p.x) * p.rx + (r.z - p.z) * p.rz, e = Math.hypot(r.x - p.x, r.z - p.z) - p.w / 2; if (!best || e < best.e) best = { S, s, e, sg: u < 0 ? -1 : 1, rx: p.rx, rz: p.rz }; }
    if (!best || best.e > 25) { lost.push(id[i] + ' no road of that name near it'); return; }
    const want = { east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1] }[r.side]; if (want && (best.rx * want[0] + best.rz * want[1]) * best.sg < -.3) { lost.push(id[i] + ' lies on the other side than its entry says'); return; }
    const k = streets.indexOf(best.S) + ':' + best.sg; if (!rows.has(k)) rows.set(k, []); rows.get(k).push({ ...best, r, id: id[i], w: Math.max(3, r.w) }); });
  for (const row of rows.values()) { row.sort((a, b) => a.s - b.s);
    // places from photos are some metres wrong and may overlap; the order is right. Neighbours push each other apart by the same way
    for (let k = 0; k < 400; k++) { let moved = 0; for (let i = 1; i < row.length; i++) { const a = row[i - 1], b = row[i], d = (a.w + b.w) / 2 + .02 - (b.s - a.s); if (d > .001) { a.s -= d / 2; b.s += d / 2; moved = Math.max(moved, d); } } if (!moved) break; }
    for (const q of row) { const P = q.S.path, at = (s, e) => { const p = P.at(Math.min(P.length, Math.max(0, s))), l = (p.w / 2 + e) * q.sg; return [p.x + p.rx * l, p.z + p.rz * l]; };
      if (q.s < 0 || q.s > P.length) { lost.push(q.id + ' lies behind the end of the road'); continue; }
      const near = outlines.filter(o => Math.hypot(o[0][0] - q.r.x, o[0][1] - q.r.z) < 120), hits = []; for (const t of [-.4, 0, .4]) for (let e = FRONT[0]; e < FRONT[1]; e += .25) if (near.some(o => inside(o, ...at(q.s + t * q.w, e)))) { hits.push(e); break; }
      hits.sort((a, b) => a - b); q.e = hits.length ? hits[hits.length >> 1] : null; }
    row.forEach((q, i) => { if (q.e === undefined) return; if (q.e == null) { const by = [row[i - 1], row[i + 1]].filter(o => o?.e > 0 && Math.abs(o.s - q.s) < 30); q.e = by.length ? by[0].e : USUAL; }
      const poly = by => { const p = q.S.path.at(Math.min(q.S.path.length, Math.max(0, q.s + by))), l = p.w / 2 + q.e, box = [[-q.w / 2, 0], [q.w / 2, 0], [q.w / 2, DEEP], [-q.w / 2, DEEP]].map(([u, d]) => [p.x + p.dx * u + p.rx * (l + d) * q.sg, p.z + p.dz * u + p.rz * (l + d) * q.sg]); return q.sg > 0 ? box : box.reverse(); };
      const court = by => { const p = q.S.path.at(Math.min(q.S.path.length, Math.max(0, q.s + by))), h = q.w / 2 + 1, l = p.w / 2; return [[-h, l], [h, l], [h, l + q.e - .05], [-h, l + q.e - .05]].map(([u, d]) => [p.x + p.dx * u + p.rx * d * q.sg, p.z + p.dz * u + p.rz * d * q.sg]); }; // the free ground from the asphalt to its front
      out.push({ id: q.id, court, at: poly, S: q.S, s: q.s, real: q.r, levels: q.r.levels ?? 3 }); }); }
  return { places: out, lost };
}
