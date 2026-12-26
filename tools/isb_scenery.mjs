// Run with pq cpu. Check all packed blocks without a GPU or a second plan.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { blocks, buildBlock } from '../src/town/isb-plots.js';
import { handheld, openSheet } from '../src/city/mesh.js';
import { SPECIES } from '../src/city/sizes.js';
import { KINDS } from '../src/landmarks/isb/streets.js';
import { buildRoute } from '../src/core/route.js';
import { readTerrain } from './terrain.mjs';
import { Town } from '../src/town/net.js';

const root = new URL('..', import.meta.url).pathname;
const read = name => readFileSync(root + 'public/map/' + name);
const json = name => JSON.parse(read(name + '.json'));
const load = async name => json(name);
const bytes = async name => Uint8Array.from(read(name)).buffer;
const sheet = openSheet(JSON.parse(readFileSync(root + 'public/tex/city/sheet.json')));
// This can also run on a copy of the map without the optional pack loader.
let height = () => 0;
if (Town.prototype.add) {
  const { openPack } = await import('../src/town/packs.js');
  const town = new Town(json('town/index'), buildRoute(json('route')), n => load('town/' + n));
  const land = readTerrain(root);
  await openPack('isb', { town, land, load, bytes });
  await town.need(town.within(-2100, -11400, 2700, -6600));
  height = (x, z) => town.land(x, z, land.height(x, z));
} else console.log('Map alone. Checking model geometry on flat ground.');
const list = blocks(json('isb/scenery'));
let houses = 0, trees = 0, broad = 0, paths = 0, lamps = 0, signs = 0;
for (const b of list) {
  for (const [, , , , label] of b.posts ?? []) label ? signs++ : lamps++;
  paths += b.paths?.length ?? 0;
  for (const [, , , w, d, k] of b.houses ?? []) {
    const kind = KINDS[k];
    assert(w >= kind.w[0] * 100 && w <= kind.w[1] * 100);
    assert(d >= kind.d[0] * 100 && d <= kind.d[1] * 100);
    houses++;
  }
  for (const [, , , k] of b.trees ?? []) { trees++; if (!k) broad++; }
}
console.log(paths, 'path sections,',lamps,'lamps,', signs,'road signs');
assert(paths && lamps && signs);
console.log(list.length, 'blocks including both landmarks,', houses, 'houses,', trees, 'trees,', broad, 'broad');
assert(houses && broad / trees > .62 && broad / trees < .71);
for (const phone of [false, true]) {
  handheld.on = phone;
  const max = [0, 0, 0];
  for (const b of list) {
    for (const lod of [0, 1, 2]) {
      const { g, parked, trees, lights, garden, boards } = buildBlock(b, lod, sheet, height, true);
      assert.equal(boards.length, b.posts?.filter(p => p[4]).length ?? 0);
      assert.equal(trees.length - garden, (b.trees?.length ?? 0) * 7);
      assert(g.idx.length && g.idx.length % 3 === 0);
      assert(g.box.every(Number.isFinite));
      assert(parked.length % 7 === 0 && trees.length % 7 === 0 && lights.length % 7 === 0);
      for (const a of [parked, trees, lights]) assert(a.every(Number.isFinite));
      for (let i = 0; i < parked.length; i += 7) assert(parked[i + 5] >= 0);
      for (let i = 0; i < trees.length; i += 7) assert(trees[i] >= 0 && trees[i] < SPECIES.length);
      for (const i of g.idx) assert(i < g.pos.length / 3);
      max[lod] = Math.max(max[lod], g.idx.length / 3);
    }
  }
  console.log(phone ? 'phone' : 'PC', 'largest single block in triangles', max);
}
