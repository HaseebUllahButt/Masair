// Supply the map planner with the actual row ends, including slip roads.
import { rows } from '../../../src/town/isb-part.js';
import { Town } from '../../../src/town/net.js';
import { openPack } from '../../../src/town/packs.js';
import { buildRoute } from '../../../src/core/route.js';
import { readFileSync } from 'node:fs';

const load = name => JSON.parse(readFileSync('public/map/' + name + '.json'));
const town = new Town(load('town/index'), buildRoute(load('route')), async n => load('town/' + n));
const index = await openPack('isb', { town, load: async n => load(n) });
await town.need(index.cells.map(id => 'isb:' + id));
const gates = [], shut = [], open = [];
for (const s of town.streets) if (s.pack) {
  if (s.shut) shut.push(Math.abs(s.edges[0][15]));
  else for (const edge of s.edges) open.push(edge[0] - town.first.isb);
  for (const row of rows(town, s)) gates.push(row.pts);
}
console.log(JSON.stringify({ gates, shut, open }));
