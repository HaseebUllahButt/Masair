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
for (let j = -28; j >= -30; j--) {
  const near = [];
  for (let r = 0; r <= 1; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
    const id = (7 + x) + '_' + (j + z);
    if (Math.max(Math.abs(x), Math.abs(z)) !== r || !ids.has(id)) continue;
    const c = load('chunks/' + id);
    net.addChunk(id, c.roads);
    near.push(c);
  }
  await town.need(town.within(1752, j * 256 - 40, 2088, j * 256 + 296));
  const { road, hard } = buildChunk('7_' + j, net, near, route);
  for (const g of [road, hard]) if (g) {
    const point = i => Array.from(g.at, (a, k) => a + g.pos[3 * g.idx[i] + k]);
    for (let i = 0; i < g.idx.length; i += 3) {
      const tri = [point(i), point(i+1), point(i+2)];
      if (tri.some(([x,,z]) => x > 1796 && x < 1960 && z > -7500 && z < -6900))
        (g === hard && i >= g.walls ? earth : paved).push(tri);
    }
  }
}
console.log(earth.length, 'land faces and', paved.length, 'road faces');
writeFileSync('shots/ground.json', JSON.stringify({ earth, paved }));
