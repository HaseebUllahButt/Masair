// Deals the everyday names out to the shops of the town streets, so that no two equal boards stand side by side or within three fronts.
// A name is the number of its place in the list of its trade (city/wares.js, the same order as the sign sheet).
import { dice } from '../city/mesh.js';
import { shopsOf } from '../city/open.js';
import { WARES } from '../city/wares.js';
const ROW = 14, NEAR = 3; // ROW: how many names the row of auto shops has. NEAR: so many fronts to each side have other names
/** which list a shop takes its name from, and how many names that list has */
export const listOf = (p, u) => p.row && u.trade === 'auto' ? 'row' : u.trade, namesIn = g => g === 'row' ? ROW : Object.keys(WARES[g] ?? {}).length;
/** plots: all houses of the streets. nearest(x, z): the street there, { S, s, lat } */
export function nameShops(plots, nearest) {
  const sides = new Map(), grid = new Map(), key = (i, j) => i * 100003 + j, G = 20; let count = 0;
  for (const p of plots) for (const e of p.E) { if (!e.street || !p.shopish || e.yard) continue; for (const [i, u] of shopsOf(p, e).entries()) { const m = (u.u0 + u.u1) / 2, x = e.a[0] + e.rx * m, z = e.a[1] + e.rz * m, q = nearest(x + e.nx * 1.5, z + e.nz * 1.5), side = q ? q.S.id + (q.lat > 0 ? 'r' : 'l') : p.id; (sides.get(side) ?? sides.set(side, []).get(side)).push({ p, e, u, i, x, z, s: q ? q.s : m, id: p.id + ':' + i }); } }
  for (const row of [...sides.values()]) { row.sort((a, b) => a.s - b.s || (a.id < b.id ? -1 : 1));
    for (const [at, o] of row.entries()) { const { p, e, u } = o; if (u.real || u.shop) continue; const g = o.g = listOf(p, u), n = namesIn(g); if (!n) continue;
      const bad = new Float64Array(n), i0 = Math.floor(o.x / G), j0 = Math.floor(o.z / G); for (let k = 1; k <= NEAR && at >= k; k++) if (row[at - k].g === g) bad[row[at - k].name] += 1000;
      for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 2; j <= j0 + 2; j++) for (const c of grid.get(key(i, j)) ?? []) { if (c.g !== g) continue; const d = Math.hypot(c.x - o.x, c.z - o.z), same = c.e.nx * e.nx + c.e.nz * e.nz > .5; bad[c.name] += same ? d < 15 ? 1000 : d < 26 ? 40 : 8 : d < 18 ? 30 : 3; } // the other side of the street and the shops farther on count less
      const R = dice('name' + p.id + e.a[0].toFixed(1) + o.i); let best = 0, least = Infinity; for (let k = 0; k < n; k++) { const v = bad[k] + R() * 3; if (v < least) { least = v; best = k; } }
      o.name = u.name = best; count++; const k = key(i0, j0); (grid.get(k) ?? grid.set(k, []).get(k)).push(o); } }
  for (const row of sides.values()) for (const { e } of row) if (!e.names && e.units.some(u => u.name >= 0)) e.names = e.units.map(u => u.name >= 0 ? u.name.toString(36) : '-').join('');
  return count;
}
