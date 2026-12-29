// Check street numbers and turn directions without starting a renderer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Town } from '../../../src/town/net.js';
import { CUTS, shut } from '../../../src/town/isb-part.js';

const load = name => JSON.parse(readFileSync('public/map/' + name + '/index.json'));
const town = load('town'), index = load('isb');
const old = { ...index, edges: index.edges.slice(0,521), nodes: index.nodes.slice(0,397),
  structures: index.structures.filter(([i]) => i < 521), cells: index.cells.slice(0,330), loopWays: [], loopEnds: [] };

function network(map, loop) {
  const t = new Town(town, {});
  t.add(map, 'isb', null, (s,e) => shut(s,map,e,loop));
  return t.by.slice(town.edges.length);
}

const before = network(old,false), closed = network(index,false), open = network({...index,cuts:CUTS},true);
for (const [i,s] of before.entries()) {
  assert.equal(closed[i].id,s.id);
  assert.equal(closed[i].shut,s.shut);
  if (s.edges[0][0] === town.edges.length + i) assert.equal(open[i].id,s.id);
}
for (const i of [442,443,444,445]) {
  assert.equal(open[i],open[442]);
  assert(open[i].shut);
}
for (const s of closed.slice(521)) assert(s.shut);
for (const s of open.slice(521)) if (index.loopEnds.includes(s.edges[0][15])) assert(s.shut);
function ride(start, edges, end) {
  let node = start;
  for (const i of edges) {
    const [,a,b,,,,,,one] = index.edges[i];
    assert(one && !open[i].shut && a === node, 'one-way connection at edge ' + i);
    node = b;
  }
  assert.equal(node,end);
}
ride(226,[521,522,523,561,549,550,551,552,553,554,555],353);
ride(358,[534,535,536,537,538,539,540,541,542,543,544,557,531,532,533],227);
console.log('Both routes connect. All',new Set(before).size,'existing street numbers match.',closed.length-before.length,'new sections closed.');
