// Run with wy on the committed map. Check all packed blocks without a GPU or a second plan.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import centaurus from '../src/landmarks/isb/centaurus.js';
import mosque from '../src/landmarks/isb/faisal.js';
import blueArea from '../src/landmarks/isb/blueArea.js';
import avenue from '../src/landmarks/isb/avenue.js';
import { blocks, buildBlock } from '../src/town/isb-plots.js';
import { handheld, openSheet } from '../src/city/mesh.js';
import { SPECIES, TREE } from '../src/city/sizes.js';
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
let height = () => 0, pavement = height;
if (Town.prototype.add) {
  const { openPack } = await import('../src/town/packs.js');
  const town = new Town(json('town/index'), buildRoute(json('route')), n => load('town/' + n));
  const land = readTerrain(root);
  await openPack('isb!', { town, land, load, bytes });
  await town.need(town.within(-2700, -14900, 2900, -6600));
  pavement = (x, z) => town.height(x, z, 0);
  height = (x, z) => town.land(x, z, land.height(x, z));
} else console.log('Map alone. Checking model geometry on flat ground.');
const first = json('isb/scenery'), north = json('isb/blue'), approach = json('isb/mosque');
const loop = json('isb/loop-side');
for (const part of [2, 3, 4, 7]) assert(loop.some(b => b[part].length));
const details = loop.flatMap(b => b[7]);
assert.equal(details.filter(p => p[0] === 'cda').length,2);
for (const tag of ['gardenGate','walkBay','path']) assert(details.some(p => p[0] === tag));
const list = blocks(first.concat(north, approach, loop), json('isb/ramp'), [centaurus, ...blueArea, ...avenue, mosque]);
assert.equal(list.filter(b => b.place).length, 7 + avenue.length);
for (const kind of ['office', 'glass', 'government']) assert(north.some(b => b[2].some(p => p[5] === kind)));
for (const kind of ['screen','visitor','guard','kiosk','queue','bin','hedge','car','bike']) assert(north.some(b => b[7].some(p => p[0] === kind)));
assert.equal(approach.flatMap(b=>b[7]).filter(p=>p[0]==='shade').length,1);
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
console.log(list.length, 'blocks including seven landmarks,', houses, 'houses,', trees, 'trees,', broad, 'broad');
assert(houses && broad / trees > .62 && broad / trees < .71);
for (const phone of [false, true]) {
  handheld.on = phone;
  const max = [0, 0, 0];
  for (const b of list) {
    for (const lod of [0, 1, 2]) {
      const { g, parked, trees, lights, garden, boards, people } = buildBlock(b, lod, sheet, height, true, pavement);
      const count = (...kinds) => b.life?.filter(p => kinds.includes(p[0])).length ?? 0;
      assert.equal(people.length, 9*(count('person','path','fruit','visitor','guard','kiosk') + 3*count('queue','cda') + 2*count('walkBay') + (b.place === mosque ? 15 : 0)));
      assert(people.every(Number.isFinite));
      assert.equal(boards.length, count('markaz') + (b.posts?.filter(p => p[4]).length ?? 0) +
        (b.ramp?.filter(p => p[3] === 3).length ?? 0));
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

// A pack that opens late must remove the same old crowns as an early one.
const { addHouses, dropToo } = await import('../src/town/houses.js');
const testPlan = async () => {
  const tree = { x: 1868, z: -7210, k: 'c', own: 'wood' };
  const back = [tree, { ...tree, k:'h' }, { ...tree, x:1940 }];
  back.push({ k:'h', x:1863.66, z:-7369.53 },{ k:'h', x:1883.9, z:-7391.46 });
  const a = { t:'pole', x:1892.22, z:-6979.91 }, b = { t:'pole', x:1897.03, z:-7007.28 };
  for (const k of ['h','p','w']) back.push({ k,x:2010,z:-7382 });
  for (const [x,z] of [[1405.5,-7773],[1418,-7752],[1440,-7719],[1453,-7699],[1483.5,-7680]])
    back.push({ k:'f', x,z, own:`f${x}_${z}` });
  const cell = { plots:[], back, items:[a,b], wires:[{ a, b:{ ...b } }] }, behind = { far:back };
  await addHouses({ cells:new Map([['29_-110',cell]]), behind }, { x:1868,z:-7210,r:1 },
    async () => ({ cells:[], drop:[], far:[] }));
  return [cell.back, behind.far, cell.items, cell.wires];
};
const before = await testPlan();
assert.deepEqual(before.map(a => a.length), [11,11,2,1]);
assert.equal(before[2][0].x,1892.22);
dropToo(json('isb/index').replaceBacks);
assert.deepEqual(before.map(a => a.length), [3,3,2,1]);
assert.equal(before[1].at(-1).own, 'f1483.5_-7680');
assert.deepEqual(before[2].map(p=>p.x),[1889.9,1894.8]);
assert.deepEqual(before[3][0].b,before[2][1]);
assert.deepEqual(await testPlan(), before);

// Check the full visible extent of each object against the circle reserved
// on the bank. Include the city trees, which live outside the block mesh.
const { allTrees } = await import('../src/city/tree-shapes.js');
const { Mesh } = await import('../src/city/mesh.js');
const { PlaceFrame } = await import('../src/city/placekit.js');
const { woodland } = await import('../src/landmarks/isb/green.js');
const { drawRamp } = await import('../src/town/isb-faizabad.js');
const radius = (pos,x,z) => {
  let r = 0;
  for (let i = 0; i < pos.length; i+=3) r = Math.max(r, Math.hypot(pos[i]-x,pos[i+2]-z));
  return r;
};
const shapes = allTrees();
const crowns = shapes.map(forms => Math.max(...forms.flat().map(g => radius(g.pos,0,0))));
// A canopy may shade the footpath. Leave two metres below the branches
// and keep the whole trunk inside the metre reserved beside the walk.
const rows = first.flatMap(b => b[3]);
const canopy = rows.filter(t => t[5] === 1);
const belts = rows.filter(t => t[5] === 2);
assert(belts.length && first.some(b => b[7]?.some(p => p[0] === 'seat')));
assert(canopy.length);
for (const [x,z,r,k,,mode] of canopy.concat(belts)) {
  const tree = [], m = new Mesh();
  woodland(new PlaceFrame(m,x/100,0,z/100,1,0),r/100,k,0,null,tree);
  const species = tree[0], size = tree[4];
  assert(!m.n);
  if (mode===1) assert(TREE[species][0]*size < 1 && TREE[species][2]*size >= 2);
  assert(crowns[species]*size <= r/100);
}
console.log('Checked',canopy.length,'trees over walks and',belts.length,'back row trees');
assert(first.some(b => b[7]?.some(p=>p[0]==='rail')));
assert(approach.some(b => b[7].some(p=>p[0]==='wall')));
for (const g of shapes[SPECIES.indexOf("pine")].flat()) {
  let top = 0, trunk = 0;
  for (let i = 0; i < g.pos.length; i += 3) {
    top = Math.max(top,g.pos[i+1]);
    if (g.pos[i+1] < 1.8) trunk = Math.max(trunk,Math.hypot(g.pos[i],g.pos[i+2]));
  }
  const r = radius(g.pos,0,0);
  assert(top <= 10 && r <= 2.65 && trunk <= .38);
  console.log('Chir pine',g.idx.length/3,'triangles, height',top.toFixed(2),'radius',r.toFixed(2));
}
// Measure leaves as well as roots. The saved circle includes the outer
// sprays, so testing only the centre would miss a bush above a kerb.
const { bed } = await import('../src/town/isb-verge.js');
(await import('../src/city/isb.js')).outline.on = true; // small plants have no corner points of their own
const beds = list.flatMap(b => b.beds ?? []);
assert(beds.length);
console.log(beds.length, 'verge bushes');
const bank = json('isb/ramp');
for (const phone of [false,true]) {
  handheld.on = phone;
  const m = new Mesh();
  for (const row of beds) for (const lod of [0,1,2]) {
    const [u,v,r] = row, start = m.n;
    bed(m,row,height,lod);
    assert(radius(m.pos.subarray(3*start,3*m.n),u/100,v/100) <= r/100, 'Bush exceeds reserve ' + row);
  }
  for (const row of bank) for (const lod of [0,1,2]) {
    const [u,v,h,k,r] = row, x = u/100, z = v/100, start = m.n;
    const limit = k < 3 || k === 10 ? r/100+.2 : [,,,2.05,.7,1.14,.63,.63,.39,.21][k];
    if (k < 3) {
      const trees = [];
      woodland(new PlaceFrame(m,x,h/1000,z,1,0),r/100,k,lod,null,trees);
      assert(crowns[trees[0]]*trees[4] <= limit);
    } else drawRamp(m,[row],lod,[]);
    assert(radius(m.pos.subarray(3*start,3*m.n),x,z) <= limit, 'Outside reserved circle at ' + row);
  }
}
console.log('Checked',bank.length,'ramp objects and both pack orders');

// The planner uses half sizes in centimetres. Check the meshes, with signs
// and leaves, and leave room for the shoulders of each waiting passenger.
const { streetLife } = await import('../src/town/isb-life.js');
handheld.on = false;
const space = { gardenGate:[490,28], walkBay:[452,132], path:[47,47], cda:[390,248],
  trail:[518,128], brush:[194,88], reed:[137,58], seat:[452,132], rail:[490,28], wall:[490,28], car:[262,114], bike:[117,57], kiosk:[216,162], guard:[164,108],
  bin:[42,42], visitor:[47,47], queue:[247,106], hedge:[226,64], flowers:[151,76], screen:[433,172], shade:[940,455] };
for (const [kind,[w,d]] of Object.entries(space)) {
  for (const lod of [0,1,2]) for (const seed of [0,1,2,3]) {
    const m = new Mesh(), people = [];
    streetLife(m, [[kind,seed*100,0,0]], lod, () => 0, () => 0, [], people, [], sheet);
    const inside = (x,z,r) => Math.abs(x-seed)*100+r <= w && Math.abs(z)*100+r <= d;
    for (let i=0; i<m.n; i++) assert(inside(m.pos[3*i],m.pos[3*i+2],0),kind);
    for (let i=0; i<people.length; i+=9) assert(inside(people[i+1],people[i+3],39),kind);
  }
}
console.log('Checked the avenue models against their spaces');
