// Run from the project root under pq cpu. Use the actual triangles of the
// bank. The raw elevation samples miss the cut at the side of the ramp.
import { readFileSync, writeFileSync } from 'node:fs';
import { buildRoute } from '../../../src/core/route.js';
import { Net } from '../../../src/core/ground/net.js';
import { buildChunk } from '../../../src/core/ground/build.js';
import { readTerrain } from '../../terrain.mjs';
import { Town } from '../../../src/town/net.js';
import { openPack } from '../../../src/town/packs.js';

const read = name => readFileSync('public/map/' + name);
const load = name => JSON.parse(read(name + '.json'));
const bytes = async name => Uint8Array.from(read(name)).buffer;
const route = buildRoute(load('route')), land = readTerrain('./');
const net = new Net(route, land, load('metro'));
const town = net.town = new Town(load('town/index'), route, async n => load('town/' + n));
await openPack('isb', { town, land, load: async n => load(n), bytes });
const ids = new Set(load('index').chunks), earth = [], paved = [];
let cover = 0, area = 0;
for (const cx of [7,8]) for (let j = -28; j >= -30; j--) {
  if (cx === 8 && j === -28) continue;
  const near = [];
  for (let r = 0; r <= 1; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
    const id = (cx + x) + '_' + (j + z);
    if (Math.max(Math.abs(x), Math.abs(z)) !== r || !ids.has(id)) continue;
    const c = load('chunks/' + id);
    net.addChunk(id, c.roads);
    near.push(c);
  }
  await town.need(town.within(cx*256-40, j * 256 - 40, cx*256+296, j * 256 + 296));
  const { road, hard } = buildChunk(cx + '_' + j, net, near, route);
  for (const g of [road, hard]) if (g) {
    const point = i => Array.from(g.at, (a, k) => a + g.pos[3 * g.idx[i] + k]);
    for (let i = 0; i < g.idx.length; i += 3) {
      const tri = [point(i), point(i+1), point(i+2)];
      // Measure the grass blend, weighted by plan area, on the open
      // verge up to 25 metres each side. Exclude the bridge and asphalt.
      if (g === hard && i >= g.walls) {
        const [[x,,z],[a,,b],[c,,d]] = tri;
        const centre = 1902 + .063*(z+7050) + .34*Math.min(0,z+7330);
        if (z < -7080 && z > -7460 && Math.abs(x-centre) < 27 && town.outside(x,z) > 0) {
          const size = Math.abs((a-x)*(d-z)-(b-z)*(c-x))/2;
          const blend = k => g.lay[4*k+1] === 3 ? g.lay[4*k+2]/255 : 0;
          cover += size*(blend(g.idx[i])+blend(g.idx[i+1])+blend(g.idx[i+2]))/3;
          area += size;
        }
      }
      if (tri.some(([x,,z]) => x > 1796 && x < 2240 && z > -7530 && z < -6900))
        (g === hard && i >= g.walls ? earth : paved).push(tri);
    }
  }
}
console.log('Grass blend over', Math.round(area), 'square metres:', Math.round(100*cover/area), '%');
console.log(earth.length, 'land faces and', paved.length, 'road faces');
writeFileSync('shots/ground.json', JSON.stringify({ earth, paved }));
