// Check the bare links against the drawn ground and the reserved landmarks.
// Run tools/map/town/check.mjs too for plots, road joints and access to Murree Road.
// Pass the first new street and its map ways to check another group.
import { pack, unpack } from '../../../src/core/small.js';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { town, world, around } from '../../drawn.mjs';
import { bare } from '../../../src/town/busy.js';
import { inside } from '../../../src/city/claims.js';

// Raja Walk stores a centre line. Use its mapped outline and both gate wings.
const reserves = JSON.parse(readFileSync(new URL('reserves.json', import.meta.url))).flatMap(r => {
  if (r.id !== 'rajaWalk') return [r];
  const poly = town.index.walkZone.outline.map(([x,z]) => [x/100,z/100]);
  return [{id:r.id, poly, margin:r.arcade}, ...r.wings.map(poly => ({id:r.id, poly}))];
});
reserves.push({ id: 'Ahl-e-Hadees', poly: [
  [-724.4,-2124.4], [-708,-2148.5], [-723.2,-2153.7], [-734.5,-2131.7]
] });
// Check saved houses as well as map plots. A nearby road can own a shop at a corner.
const life = name => JSON.parse(readFileSync(new URL('../../../public/map/town/life/'+name+'.json', import.meta.url)));
const [first = 222, ...ids] = process.argv.slice(2).map(Number);
const ways = ids.length ? ids : [25514978,744781856,491118043,491118045,26269170];
const index = JSON.parse(readFileSync('public/map/town/index.json'));
const bytes = pack(index);
assert.deepEqual(unpack(bytes.buffer), index);
console.log('Town index', bytes.length, 'gzip', gzipSync(bytes).length, 'brotli', brotliCompressSync(bytes).length);
const junctions = new Set();

const near = new Set();
for (const S of town.streets) if (ways.includes(S.edges[0][15])) {
  const [x0,x1,z0,z1] = S.box;
  for (const key of town.within(x0-100,z0-100,x1+100,z1+100)) near.add(key);
}
let houses = 0;
const plan = life('index');
for (const name of plan.cells) if (near.has(name)) {
  for (const block of Object.values(life(name))) for (const [id,xz] of block.p) {
    const poly = [];
    for (let i = 0; i < xz.length; i += 2) poly.push([xz[i]/100,xz[i+1]/100]);
    reserves.push({id, poly, house:true});
    houses++;
  }
}
console.log('Nearby saved houses', houses);
const gaps = new Map();
const reserveFile = process.env.CITY_SPACES;
if (reserveFile) {
  const { spaces, owners } = JSON.parse(readFileSync(reserveFile));
  // The city reserves the original footprints before addHouses applies the saved plan.
  // Check replacements in the saved plots above. Keep every landmark reserve.
  const removed = new Set(plan.drop), hidden = new Set(plan.far);
  spaces.forEach((poly, i) => {
    const [kind, id] = owners[i];
    if (kind === 'back' && removed.has(id)) return;
    if (kind === 'plot' && (removed.has(id) || hidden.has(id))) return;
    if (/^(plot|landmark|back|front|wall|stairs|pier)/.test(kind))
      reserves.push({ id: kind + ' ' + id, poly, house: true });
  });
}
for (const r of reserves) {
  const x = r.poly.map(p => p[0]), z = r.poly.map(p => p[1]);
  r.bounds = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
}
function clearance({ x, z, w }, walk, halfStep) {
  for (const { id, poly, house, margin = 0, bounds } of reserves) {
    const pad = w/2 + walk + halfStep + margin;
    if (house && (x < bounds[0]-pad || x > bounds[1]+pad || z < bounds[2]-pad || z > bounds[3]+pad)) continue;
    let gap = Infinity;
    assert(!inside(poly, x, z), id);
    for (let i = 0; i < poly.length; i++) {
      const [a,b] = poly[i], [u,v] = poly[(i+1) % poly.length];
      const dx = u-a, dz = v-b;
      const t = Math.max(0, Math.min(1, ((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1)));
      gap = Math.min(gap, Math.hypot(x-a-t*dx, z-b-t*dz));
    }
    // Allow the whole pavement and half the distance between samples.
    gap -= pad;
    assert(gap > 0, id + ' at ' + [x,z]);
    if (!house) gaps.set(id, Math.min(gaps.get(id) ?? Infinity, gap));
  }
}
for (const [i,way] of ways.entries()) {
  const S = town.streets[first+i];
  assert.equal(S.edges[0][15], way);
  assert(!S.shut && bare(S));
  if (!ids.length) assert.equal(S.oneway, i > 0 && i < 4);
  for (const e of S.edges) { junctions.add(e[1]); junctions.add(e[2]); }
  const P = S.path, n = Math.ceil(P.length*10);
  const walk = Math.max(...S.edges.flatMap(e => [e[11], e[12]]));
  for (let k = 0; k <= n; k++) clearance(P.at(P.length*k/n), walk, P.length/(2*n));
}
console.log('Minimum clearance in metres', Object.fromEntries([...gaps].map(([k,v]) => [k, Math.floor(v*10)/10])));
assert(Math.abs(town.length(171)-20) < 1);
assert.equal(town.nodes[133].ends.length, 4);

// Sample the actual wheel contact on every arm, including both Chungi turns.
let samples = 0, peak = 0, holes = 0, steps = 0;
if (!ids.length) junctions.add(152);
for (const id of junctions) {
  const node = town.nodes[id];
  around(node.x,node.z);
  for (const {S,s} of node.ends) {
    for (let k = -6; k <= 6; k++) {
      let prev;
      for (let j = -300; j <= 300; j++) {
        const at = s+j*.04;
        if (at < 0 || at > S.path.length) continue;
        const p = S.path.at(at), lat = (p.w/2-.3)*k/6;
        const x = p.x+lat*p.rx, z = p.z+lat*p.rz;
        const hit = world.cast({x,y:p.y+.4,z}, {x,y:p.y-.4,z}, false);
        samples++;
        if (!(hit < 1)) {
          if (++holes <= 3) console.error('No ground', id, S.id, at, lat, x, z);
          prev = undefined;
          continue;
        }
        const y = p.y+.4-hit*.8;
        if (prev != null) {
          const rise = Math.abs(y-prev);
          peak = Math.max(peak, rise);
          if (rise > .01 && ++steps <= 3) console.error('Step', id, S.id, at, lat, x, z, rise);
        }
        prev = y;
      }
    }
  }
}
console.log({samples, holes, steps, peakMillimetres: peak*1000});
assert.equal(holes+steps, 0);
