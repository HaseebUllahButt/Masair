// Brings a saved plan of the town streets up to the rules of src/city/open.js without a new plan: the street type of each house, and the yard
// walls before shop fronts. A new plan (life.mjs) does the same by itself.   node tools/map/town/fronts.mjs [--try]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { Town } from '../../../src/town/net.js';
import { kindOf } from '../../../src/town/street-kinds.js';
import { unpack } from '../../../src/town/street-plan-file.js';
import { yards } from '../../../src/city/open.js';
import { buildRoute } from '../../../src/core/route.js';
const root = new URL('../../../public/map/', import.meta.url), J = f => JSON.parse(readFileSync(new URL(f, root))), dry = process.argv.includes('--try');
const town = new Town(J('town/index.json'), buildRoute(J('route.json')), async n => J(`town/${n}.json`)); await town.need(town.index.cells);
const near = (x, z) => { let b = null; for (const q of town.near(x, z)) if (!b || q.e < b.e) b = q; return b; }, files = new Map(), plots = [], walls = [], rows = new Map(), home = new Map();
for (const f of readdirSync(new URL('town/life/', root)).filter(f => !/index|sees/.test(f))) { const data = J('town/life/' + f); files.set(f, data);
  for (const c of Object.values(data)) { const q = unpack(c, 'old'); q.plots.forEach((p, i) => { plots.push(p); rows.set(p, c.p[i]); }); for (const o of c.b) { walls.push(o); home.set(o, c); } } }
const gone = yards(plots, walls); let homes = 0;
for (const p of plots) { const r = rows.get(p), e = p.main ?? p.E[0], n = near(e.a[0] + e.rx * e.len / 2 + e.nx * 2, e.a[1] + e.rz * e.len / 2 + e.nz * 2); r[13] = r[13] ? 1 : 0; r[14] = n ? kindOf(n.S, n.s).name : 0; p.E.forEach((e, i) => { r[10][i].length = 10; if (e.yard) { r[10][i][10] = 1; homes++; } }); }
for (const o of gone) { const c = home.get(o); c.b.splice(c.b.indexOf(o), 1); }
console.log(`${plots.length} houses, ${walls.filter(o => o.k === 'w').length} walls: ${gone.size} walls before shops go, ${homes} fronts behind a wall become homes`);
if (!dry) for (const [f, d] of files) writeFileSync(new URL('town/life/' + f, root), JSON.stringify(d));
