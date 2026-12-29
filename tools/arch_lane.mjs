// Check the pedestrian lane and its mouth on the same ground the bike uses.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Town } from '../src/town/net.js';
import { allowed } from '../src/town/traffic-kinds.js';
import { around, route, town, world } from './drawn.mjs';

const S = town.streets[221], M = town.streets[12];
assert.equal(S.name, 'Commercial Market lane');
assert.equal(S.cls, 'walk');
assert.equal(S.lanes, 0);
assert.equal(S.b.kind, 'end');
assert.equal(S.a.ends.length, 2);
assert.ok(S.a.ends.some(e => e.S === M));
assert.equal(M.oneway, true);
for (const id of ['cd70','alto','donkey','isbFeeder']) assert.equal(allowed({id}, S, town), false);

// Undo just the split for a comparison with the old list, including rings.
const edges = town.index.edges.slice(0,469);
edges[66] = [...edges[66]];
edges[66][2] = town.index.edges[469][2];
const old = new Town({ ...town.index, nodes: town.index.nodes.slice(0,387), edges,
  cuts: town.index.cuts.filter(e => e < 469) }, route);
for (const [id] of edges) assert.equal(town.by[id].id, old.by[id].id);
const a = new Vector3(), b = new Vector3();
let count = 0, worst = 0, place;
for (const {S: street, s} of S.a.ends) {
  const lane = street === S;
  const end = lane ? street.path.length - .01 : s + 15;
  for (let m = lane ? 0 : s - 15; m <= end; m += .25) {
    const p = street.path.at(m);
    if (lane) assert.equal(p.w, 10);
    around(p.x, p.z);
    // Check the full walk under the arches once clear of the one-way street.
    const half = lane && m >= 10 ? 8.2 : p.w/2;
    for (let l = .05-half; l < half; l += .2) {
      const x = p.x+p.rx*l, z = p.z+p.rz*l, y = town.height(x,z);
      const t = world.cast(a.set(x,y+1.2,z), b.set(x,y-1.5,z), false);
      const d = Math.abs(1.2 - t*2.7);
      if (d > worst) { worst = d; place = [x,z]; }
      count++;
    }
  }
}
console.log(S.name, S.id, S.path.length, 'm, street 12 at', M.at[1], 'm.', count, 'samples, largest error', worst, 'm.');
assert.ok(worst < .035, 'Ground off by '+worst+' m at '+place);
