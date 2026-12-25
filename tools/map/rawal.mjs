// Rawal Chowk: gives the lanes to Park Road their width of two lanes and their height, from src/core/ground/rawal.js.
//   node tools/map/rawal.mjs      run it again after the map tiles 15_-38 and 16_-39 were made new
import { readFileSync, writeFileSync } from 'node:fs'; import { readTerrain } from '../terrain.mjs';
import { at, below, isLane, HALF, LENGTH } from '../../src/core/ground/rawal.js';
const root = new URL('../../', import.meta.url).pathname, T = readTerrain(root), all = []; for (let s = 0; s <= LENGTH; s += .5) all.push(at(s));
for (const id of ['15_-38', '16_-39']) { const file = root + `public/map/chunks/${id}.json`, text = readFileSync(file, 'utf8'), d = JSON.parse(text);
  for (const r of d.roads) if (isLane(r)) { r.width = HALF * 2 - (r.id.includes('1529347148') ? .1 : 0); r.lanes = 2; const ends = [r.pts[0], r.pts.at(-1)].map(p => near(p).s), [a, b] = [Math.min(...ends), Math.max(...ends)], rest = r.pts.filter(p => near(p).d > 1), pts = [];
    const S = []; for (let s = a; s < b - 3; s += 8) S.push(s); S.push(b); for (const s of S) { const o = at(s); pts.push([+o.x.toFixed(2), +(T.height(o.x, o.z) + .12 * Math.max(0, Math.min(1, (90 - s) / 40)) - below(s)).toFixed(4), +o.z.toFixed(2)]); }
    r.pts = ends[0] > ends[1] ? [...pts.reverse()] : [...pts, ...rest]; console.log(id, r.id, pts.length, 'points', rest.length, 'kept'); }
  writeFileSync(file, JSON.stringify(d) + (text.endsWith('\n') ? '\n' : '')); }
function near(p) { let b = { d: 1e9 }; for (const o of all) { const d = Math.hypot(o.x - p[0], o.z - p[2]); if (d < b.d) b = { d, s: o.s }; } return b; }
