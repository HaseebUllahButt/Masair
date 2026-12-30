// Deals the everyday names out to the shops of the town streets, so that no two equal boards stand side by side or within three fronts.
// A name is the number of its place in the list of its trade (city/wares.js, the same order as the sign sheet).
import { dice } from '../city/mesh.js';
import { shopsOf } from '../city/open.js';
import { WARES } from '../city/wares.js';
const ONCE = new Set(['haider', 'kashmir', 'verge']); // kinds of street-kinds.js where a name comes only once
const ROW = 14, GOLD = 480, NAMES = 96, NEAR = 3, HARD = 1e6; // ROW: how many names the row of auto shops has. GOLD: the boards of the gold streets, 96 names with 5 trades each. NEAR: so many fronts to each side have other names
/** which list a shop takes its name from, and how many names that list has */
export const listOf = (p, u) => p.row && u.trade === 'auto' ? 'row' : p.street === 'gold' && u.trade === 'jewel' ? 'gold' : u.trade, namesIn = g => !g ? 0 : g === 'row' ? ROW : g === 'gold' ? GOLD : Object.keys(WARES[g] ?? {}).length;
/** one letter in the file for each number: 0 to 9, a to z, then the letters from U+0100 on. src/city/open.js reads it */
const letterOf = n => n < 36 ? n.toString(36) : String.fromCharCode(220 + n);
/** plots: all houses of the streets, as the file gives them back */
export function nameShops(plots) {
  const all = [], grid = new Map(), key = (i, j) => i * 100003 + j, G = 24; let count = 0;
  for (const p of [...plots].sort((a, b) => a.id < b.id ? -1 : 1)) for (const e of p.E) if (e.street && p.shopish && !e.yard) for (const [i, u] of shopsOf(p, e).entries()) { const m = (u.u0 + u.u1) / 2, g = u.real || u.shop ? null : listOf(p, u), x = e.a[0] + e.rx * m, z = e.a[1] + e.rz * m;
    const o = { p, e, u, i, x, z, g: namesIn(g) ? g : null, at: all.length, name: -1, by: new Map() }, k = key(Math.floor(x / G), Math.floor(z / G)); all.push(o); (grid.get(k) ?? grid.set(k, []).get(k)).push(o); }
  const around = (o, f) => { const i0 = Math.floor(o.x / G), j0 = Math.floor(o.z / G); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const c of grid.get(key(i, j)) ?? []) if (c !== o) f(c); };
  // how bad an equal name is: never within the next three fronts of the same side; farther along less; across the street hardly
  const pair = (a, b, w) => { if (a.g !== b.g) return; a.by.set(b.at, Math.max(w, a.by.get(b.at) ?? 0)); b.by.set(a.at, Math.max(w, b.by.get(a.at) ?? 0)); };
  for (const o of all) { if (!o.g) continue; const { e } = o, row = []; around(o, c => { const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), a = dx * e.rx + dz * e.rz, dot = c.e.nx * e.nx + c.e.nz * e.nz; if (d < 36) pair(o, c, dot > .5 ? d < 15 ? 1000 : d < 24 ? 100 : 8 : d < 18 ? 30 : 3); if (dot >= .6 && a > .3 && Math.abs(dx * e.nx + dz * e.nz) < 6) row.push([a, c]); });
    row.sort((a, b) => a[0] - b[0]); for (const [a, c] of row.slice(0, NEAR)) if (a < 24) pair(o, c, HARD); }
  const deal = (o, turn) => { const n = namesIn(o.g), bad = new Float64Array(n); for (const [at, w] of o.by) if (all[at].name >= 0) bad[all[at].name] += w; if (turn && bad[o.name] < HARD) return false;
    const R = dice('name' + o.p.id + o.e.a[0].toFixed(1) + o.i + (turn || '')), free = turn > 3 ? 4000 : 3; let least = Infinity; for (let k = 0; k < n; k++) { const v = bad[k] + R() * free; if (v < least) { least = v; o.name = k; } } return true; };
  // the gold streets: one round after the other through the whole list, so a board comes back only after all others had their turn, and the same name with another trade 96 shops later
  all.filter(o => o.g === 'gold').sort((a, b) => a.x - b.x || a.z - b.z).forEach((o, i) => { o.name = (i / NAMES | 0) % (GOLD / NAMES) * NAMES + i * 37 % NAMES; o.g = null; o.fixed = true; count++; });
  for (const o of all) if (o.g) { deal(o, 0); count++; }
  for (let turn = 1; turn < 40; turn++) { let moved = 0; for (const o of all) if (o.g && deal(o, turn)) moved++; if (!moved) break; } // the first round did not know the shops that come later
  // Saddar: the lead wants each name once in a street. The shops that get it stand evenly along the road; the others have no board
  { const rows = new Map(); for (const o of all) if (o.g && ONCE.has(o.p.street)) { const k = o.p.street + o.g; (rows.get(k) ?? rows.set(k, []).get(k)).push(o); }
    for (const [k, row] of rows) { row.sort((a, b) => a.x - b.x || a.z - b.z); const n = namesIn(row[0].g), R = dice('once' + k), order = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; } for (const o of row) o.name = -2; const m = Math.min(n, row.length); for (let i = 0; i < m; i++) row[Math.floor((i + .5) * row.length / m)].name = order[i]; } }
  for (const o of all) if (o.g || o.fixed) o.u.name = o.name;
  for (const { e, u } of all) { const { units } = e; if (!e.dealt) { e.dealt = true; if (units.some(u => u.name >= 0 || u.name === -2)) e.names = units.map(u => u.name >= 0 ? letterOf(u.name) : u.name === -2 ? '_' : '-').join(''); } }
  return count;
}
