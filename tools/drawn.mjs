// The drawn ground without a browser, for the tests of the ride: what the wheels, the kerbs and the falls meet.
import { readFileSync } from 'fs';
import * as THREE from 'three';
import { readTerrain } from './terrain.mjs';
const R = new URL('..', import.meta.url).pathname, J = f => JSON.parse(readFileSync(R + 'public/map/' + f));
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }) }) };
const [{ buildRoute }, { Net }, { buildChunk }, { World }, { Ride }, { Crash }] = await Promise.all(['src/core/route.js', 'src/core/ground/net.js', 'src/core/ground/build.js', 'src/ride/solids.js', 'src/ride/ride.js', 'src/ride/crash.js'].map(f => import(R + f)));
export const terrain = readTerrain(R), route = buildRoute(J('route.json'));
const net = new Net(route, terrain, J('metro.json')), ids = new Set(J('index.json').chunks), chunks = new Map(), built = new Map(), load = m => { if (!chunks.has(m)) { const c = J(`chunks/${m}.json`); net.addChunk(m, c.roads); chunks.set(m, c); } return chunks.get(m); };
export const world = new World({ scene: new THREE.Scene(), terrain, route }, route.loop);
/** draws the ground round a place and forgets what is far away */
export function around(x, z, R = 60) {
  const want = new Set(); for (const a of [-R, R]) for (const b of [-R, R]) want.add(`${Math.floor((x + a) / 256)}_${Math.floor((z + b) / 256)}`); let fresh = false;
  for (const id of want) { if (built.has(id) || !ids.has(id)) continue; const [cx, cz] = id.split('_').map(Number), near = []; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) if (ids.has(`${cx + a}_${cz + c}`)) near.push(load(`${cx + a}_${cz + c}`)); const o = buildChunk(id, net, near, route), root = new THREE.Group(); for (const k of ['road', 'hard']) { const d = o?.[k]; if (!d) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); const e = new THREE.Mesh(g); e.position.set(...d.at); root.add(e); } built.set(id, root); world.add(root); fresh = true; }
  if (fresh) { for (const [id, root] of built) if (built.size > 9 && !want.has(id)) { world.drop(root); built.delete(id); } world.work(1e9); world.brinks?.clear(); } return fresh;
}
/** a bike that meets the drawn kerbs and walls as in the game; a hard hit is only noted in ride.crash.fell */
export function rider(s = 200, lat = 0) {
  const ride = new Ride(route, s), none = () => {}, c = Object.create(Crash.prototype); Object.assign(c, { ride, world, falling: false, lift: 0, stand: [], crowd: [], edgeAt: { s: -99, L: null, R: null }, count: { touch: 0, fall: 0 }, full: true, scrape: 0, fx: { spark: none, puff: none }, traffic: { cars: [], bump: none, struck: none }, fell: null, begin(h) { this.fell ??= h; this.count.fall++; ride.v = 0; ride.slip = 0; ride.st.latVel = 0; } }); ride.crash = c; ride.lat = lat; ride.place(); around(ride.pos.x, ride.pos.z); return ride;
}
