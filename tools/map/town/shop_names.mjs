// Fails when two equal everyday names stand side by side or within three fronts on a town street. Reads the saved plan only: about 10 s.
//   node tools/map/town/shop_names.mjs [--show] [--some: shops of an old plan without a number are no fault]
import { readFileSync, readdirSync } from 'node:fs';
import { unpack } from '../../../src/town/street-plan-file.js';
import { shopsOf } from '../../../src/city/open.js';
import { WARES } from '../../../src/city/wares.js';
import { zoneOf } from '../../../src/city/sizes.js';
import { listOf } from '../../../src/town/shop-names.js';
const root = new URL('../../../public/map/town/life/', import.meta.url), all = [], grid = new Map(), key = (x, z) => Math.floor(x / 24) * 100003 + Math.floor(z / 24), show = process.argv.includes('--show');
for (const f of readdirSync(root)) if (!/index|sees/.test(f)) for (const [id, c] of Object.entries(JSON.parse(readFileSync(new URL(f, root))))) for (const p of unpack(c, zoneOf((+id.split('_')[1] + .5) * 64)).plots) for (const e of p.E) if (e.street && p.shopish && !e.yard) for (const u of shopsOf(p, e)) {
  const m = (u.u0 + u.u1) / 2, o = { p, e, u, x: e.a[0] + e.rx * m, z: e.a[1] + e.rz * m, name: u.real || u.shop ? null : listOf(p, u) + ' ' + u.name }; all.push(o); const k = key(o.x, o.z); (grid.get(k) ?? grid.set(k, []).get(k)).push(o); }
let made = 0, without = 0, equal = 0; const seen = new Map();
for (const o of all) { if (!o.name) continue; made++; if (!(o.u.name >= 0)) { without++; continue; } seen.set(o.name, (seen.get(o.name) ?? 0) + 1); const { e } = o, row = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(key(o.x + i * 24, o.z + j * 24)) ?? []) { if (q === o || q.e.nx * e.nx + q.e.nz * e.nz < .6) continue; const dx = q.x - o.x, dz = q.z - o.z, a = dx * e.rx + dz * e.rz; if (a > .3 && Math.abs(dx * e.nx + dz * e.nz) < 6) row.push([a, q]); }
  row.sort((a, b) => a[0] - b[0]); for (const [a, q] of row.slice(0, 3)) if (a < 24 && q.name === o.name) { equal++; if (show) { const [g, n] = o.name.split(' '); console.log(`${Object.keys(WARES[g] ?? {})[n] ?? o.name} twice within ${a.toFixed(1)} m at ${o.x.toFixed(0)}, ${o.z.toFixed(0)} (${o.p.id})`); } } }
console.log(`${all.length} shop fronts, ${made} with an everyday name, ${without} without a number, ${equal} equal names within three fronts, ${seen.size} different names`);
process.exit(equal || without && !process.argv.includes('--some') ? 1 : 0);
