// Use the same placement and second ways as the live game.
import {readFileSync} from 'node:fs';
import {Net} from '../../../src/core/ground/net.js';

globalThis.fetch = async path => {
  const b = readFileSync('public/' + String(path).replace(/^.*?(?=(map|tex)\/)/, ''));
  return {ok: true, headers: {get: () => 'application/json'}, json: async () => JSON.parse(b),
    arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)};
};
globalThis.postMessage = d => { if (d.error) throw Error(d.error); };
const worker = await import('../../../src/city/worker.js');
globalThis.onmessage({data: {base: ''}});
const {claims, route} = await worker.inspect();
const here = ([x,,z]) => x > -1700 && x < 1700 && z < -1000 && z > -5300;
const load = name => JSON.parse(readFileSync('public/map/' + name + '.json'));
const dem = load('terrain'), data = readFileSync('public/map/terrain.bin');
const height = (x,z) => {
  const u = (x-dem.x0)/dem.step, v = (z-dem.z0)/dem.step;
  const get = (i,j) => data.readFloatLE(4*(i+j*dem.nx));
  const row = j => get(u|0,j)*(1-u+(u|0)) + get((u|0)+1,j)*(u-(u|0));
  return row(v|0)*(1-v+(v|0)) + row((v|0)+1)*(v-(v|0));
};
const net = new Net(route, {height}, load('metro'));
for (const id of load('index').chunks) net.addChunk(id, load('chunks/'+id).roads.filter(r => r.pts.some(here)));
const routes = {}, roads = {};
for (const r of net.ribs) {
  if (r.route) {
    routes[r.id] = [];
    for (let s=0;s<=r.P.length;s+=2) {
      const {x,y,z,rx,rz,w} = r.P.at(s);
      if (here([x,y,z])) routes[r.id].push([s,x-rx*w/2,z-rz*w/2,y,x+rx*w/2,z+rz*w/2]);
    }
  } else if (r.chunk) roads[r.id] = [r.w, r.pts.map(([x,y,z]) => [x,z])];
}
// Modelled places whose street is not open yet are not in the game's own claims. Keep their ground free too.
const {default: waiting} = await import('../../../src/landmarks/town/waiting.js'), {solidsOf} = await import('../../../src/city/spots.js'), {facing} = await import('../../../src/city/spots.js');
for (const m of waiting) {
  if (claims.all.some(c => c.own === m.id)) continue;
  const {rx,rz,nx,nz} = facing(m.at.heading);
  const add = ([u0,u1,d0,d1],tag) => claims.all.push({tag, own: m.id,
    poly: [[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d]) => [m.at.x+rx*u+nx*d, m.at.z+rz*u+nz*d])});
  for (const s of solidsOf(m)) add(s.box, 'landmark');
  for (const b of m.room ?? []) add(b, 'landmark room');
}
const claimsHere = claims.all.filter(c => /^(plot|landmark|back|front|wall|metro|stairs|pier|lane)/.test(c.tag)
  && c.poly.some(([x,z]) => here([x,0,z]))).map(c => [c.tag, c.own, c.poly]);
process.stdout.write(JSON.stringify({spaces: claimsHere.map(c=>c[2]), owners: claimsHere.map(c=>c.slice(0,2)), routes, roads}));
