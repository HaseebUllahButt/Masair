// Puts the real shops of real-shops.js at their place in the town plan: one house of the right width for each entry, in the right order,
// with its front in line with the houses of the map there. The other houses are cut round them (street-plan.js).
import { REAL } from './real-shops.js';
import { inside } from '../city/claims.js';
import { kindOf } from './street-kinds.js';

const slug = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** the id of the house of an entry. It holds the name and not the number in the list, so that a new entry leaves the others alone */
export const ids = list => { const had = new Map(); return list.map(r => { const k = `real:${slug(r.street)}:${slug(r.name ?? r.shops?.[0]?.name) || 'house'}`, n = had.get(k) ?? 0; had.set(k, n + 1); return n ? k + '~' + n : k; }); };
const BY = new Map(ids(REAL).map((id, i) => [id, REAL[i]]));
/** the entry of a house of the plan, or nothing */
export const realOf = id => (id.startsWith('real:') ? BY.get(id) : undefined);
/** the wall with the shops: the one that looks the way the entry says, or else the longest one at a street */
export const frontOf = p => { const l = p.E.filter(e => e.street).sort((a, b) => b.len - a.len), o = p.real?.out; return o && l.find(e => e.nx * o[0] + e.nz * o[1] < -.8) || l[0]; };

const MOVES = [0, 1, 2, 3, 4.5, 6, 8, 10, 12, 14, 16, 18, 20].flatMap(m => (m ? [m, -m] : [0])); // how far a house may go along the road to find room: 6 m, or `near` metres of its entry
const DEEP = 13, FRONT = [1.6, 11], USUAL = 5.2; // metres: how deep such a house is, where its front may stand beside the asphalt, and where it stands with no house near it
/** streets: those of the town. outlines: the houses of the map. Returns the houses to build and what found no place */
export function realPlaces(streets, outlines, list = REAL) {
  const id = ids(list), rows = new Map(), lost = [], out = [];
  /** a front on an exact line: it stands there or nowhere. Its road is the one of that name; 'lane' = the closest one, for lanes without a name. court: no made-up house stands in the 4 m before it */
  const exact = (r, id) => {
    let best = null; for (const S of streets) if (S.path && (S.name === r.street || r.street === 'lane')) { const q = S.path.nearest(r.x, r.z); if (!best || q.d < best.d) best = { S, s: q.s, d: q.d }; }
    if (!best || best.d > (r.far ?? 25) /* a house of the second row says how far it may stand from the road */) { lost.push(id + ' no road of that name near it'); return; }
    const [tx, tz] = r.along, [ox, oz] = r.out, [sl, sr] = r.skew ?? [0, 0] /* a house at a corner that is not square: so many metres its left and its right side come in for each metre to the back */, block = (d0, d1) => { const back = Math.max(0, d1), box = [[-r.w / 2, d0], [r.w / 2, d0], [r.w / 2 - sr * back, d1], [-r.w / 2 + sl * back, d1]].map(([u, d]) => [r.x + tx * u + ox * d, r.z + tz * u + oz * d]); return ox * -tz + oz * tx > 0 ? box : box.reverse(); }, at = (by, most = DEEP) => block(0, Math.min(most, r.deep ?? DEEP));
    out.push({ id, least: 0, court: () => block(-4, -.05), at, fits: () => true, stands() {}, moves: [0], S: best.S, s: best.s, real: r, levels: r.levels });
  };
  list.forEach((r, i) => { // the nearest road of that name, and the side
    if (r.along) { exact(r, id[i]); return; }
    let best = null; for (const S of streets) { if (!S.path || S.name !== r.street) continue; const s = S.path.nearest(r.x, r.z).s, p = S.path.at(s), u = (r.x - p.x) * p.rx + (r.z - p.z) * p.rz, e = Math.hypot(r.x - p.x, r.z - p.z) - p.w / 2; if (!best || e < best.e) best = { S, s, e, sg: u < 0 ? -1 : 1, rx: p.rx, rz: p.rz }; }
    if (!best || best.e > 25) { lost.push(id[i] + ' no road of that name near it'); return; }
    const want = { east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1] }[r.side]; if (want && (best.rx * want[0] + best.rz * want[1]) * best.sg < -.3) { lost.push(id[i] + ' lies on the other side than its entry says'); return; }
    const k = streets.indexOf(best.S) + ':' + best.sg; if (!rows.has(k)) rows.set(k, []); rows.get(k).push({ ...best, r, id: id[i], w: Math.max(3, r.w) }); });
  for (const row of rows.values()) { row.sort((a, b) => a.s - b.s);
    // places from photos are some metres wrong and may overlap; the order is right. Neighbours push each other apart by the same way
    for (let k = 0; k < 400; k++) { let moved = 0; for (let i = 1; i < row.length; i++) { const a = row[i - 1], b = row[i], d = (a.w + b.w) / 2 + .02 - (b.s - a.s); if (d > .001) { a.s -= d / 2; b.s += d / 2; moved = Math.max(moved, d); } } if (!moved) break; }
    const corner = (q, s, u, d) => { const p = q.S.path.at(Math.min(q.S.path.length, Math.max(0, s))), l = p.w / 2 + d; return [p.x + p.dx * u + p.rx * l * q.sg, p.z + p.dz * u + p.rz * l * q.sg]; }; // u metres along the road from its middle, d metres outside the asphalt
    /** where the houses of the map have their front at this place, or null */
    const line = (q, s) => { const c = corner(q, s, 0, 5), near = outlines.filter(o => Math.hypot(o[0][0] - c[0], o[0][1] - c[1]) < 120), hits = []; for (const t of [-.4, 0, .4]) for (let e = FRONT[0]; e < FRONT[1]; e += .25) if (near.some(o => inside(o, ...corner(q, s + t * q.w, 0, e)))) { hits.push(e); break; } hits.sort((a, b) => a - b); return hits.length ? hits[hits.length >> 1] : null; };
    for (const q of row) if (q.s < 0 || q.s > q.S.path.length) lost.push(q.id + ' lies behind the end of the road'); else q.e = line(q, q.s);
    const placed = []; // what stands already on this side: a house that moves along the road passes nobody, so the order stays right
    row.forEach((q, i) => { if (q.e === undefined) return; const least = q.r.least ?? (q.r.open === false ? 0 : kindOf(q.S, q.s).least ?? 0); /* the outlines of the map are some metres wrong: here the pictures say how much ground lies before the shops */ if (q.e == null) { const by = [row[i - 1], row[i + 1]].filter(o => o?.e > 0 && Math.abs(o.s - q.s) < 30); q.e = by.length ? by[0].e : USUAL; } q.e = Math.max(q.e, least);
      const front = by => (Math.abs(by) > 6 ? Math.max(least, line(q, q.s + by) ?? q.e) : q.e);
      /** its ground, moved along the road by some metres, with another depth and nearer to the asphalt */
      const at = (by, deep = DEEP, nearer = 0) => { const s = q.s + by, e = Math.max(FRONT[0], front(by) - nearer), box = [[-q.w / 2, e], [q.w / 2, e], [q.w / 2, e + deep], [-q.w / 2, e + deep]].map(([u, d]) => corner(q, s, u, d)); return q.sg > 0 ? box : box.reverse(); };
      const court = (by, nearer = 0) => { const h = q.w / 2 + 1, e = Math.max(FRONT[0], front(by) - nearer) - .05; return [[-h, 0], [h, 0], [h, e], [-h, e]].map(([u, d]) => corner(q, q.s + by, u, d)); }; // the free ground from the asphalt to its front
      const fits = by => q.s + by > 0 && q.s + by < q.S.path.length && placed.every(o => (o.i < i ? 1 : -1) * (q.s + by - o.s) > (o.w + q.w) / 2 - .3), stands = by => placed.push({ i, s: q.s + by, w: q.w });
      out.push({ id: q.id, least, court, at, fits, stands, moves: MOVES.filter(m => Math.abs(m) <= Math.max(6, q.r.near ?? 0)), S: q.S, s: q.s, real: q.r, levels: q.r.levels ?? 3 }); }); }
  return { places: out, lost };
}
