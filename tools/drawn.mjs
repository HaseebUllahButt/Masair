// The drawn ground without a browser, for the tests of the ride: what the wheels, the kerbs and the falls meet.
import { mkdirSync, readFileSync as readCache, rmdirSync } from 'node:fs';
import { deserialize, serialize } from 'node:v8';
import { join } from 'node:path';
import { cache, hash, save } from './checks/blocks.mjs';
import { readInput as readFileSync } from './checks/finished.mjs';
import * as THREE from 'three';
import { readTerrain } from './terrain.mjs';
const R = new URL('..', import.meta.url).pathname, J = f => JSON.parse(readFileSync(R + 'public/map/' + f));
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }) }) };
const [{ buildRoute }, { Net }, { buildChunk }, { World }, { Ride }, { Crash }] = await Promise.all(['src/core/route.js', 'src/core/ground/net.js', 'src/core/ground/build.js', 'src/ride/solids.js', 'src/ride/ride.js', 'src/ride/crash.js'].map(f => import(R + f)));
export const terrain = readTerrain(R), route = buildRoute(J('route.json'));
const metro = J('metro.json');
let net = new Net(route, terrain, metro);
const mapped = J('index.json').chunks, ids = (await import(R + 'src/core/ground/coverage.js')).groundIds(J('index.json'), J('route.json').lines), files = new Set(mapped), chunks = new Map(), built = new Map();
// Share only the immutable collision geometry. A main-road chunk sees every
// road loaded so far, in load order. Town cells see the whole town at startup.
let common, roads;
export function shareGround(key) {
  if (!key) return;
  try { mkdirSync(join(cache, 'ground'), { recursive: true }); } catch { return; }
  common = roads = hash(JSON.stringify([key, process.platform, process.arch, isb]));
}
function load(m) {
  if (!chunks.has(m)) {
    const data = readFileSync(R + 'public/map/chunks/' + m + '.json');
    if (common) roads = hash(roads + m + hash(data));
    const c = JSON.parse(data);
    net.addChunk(m, c.roads);
    chunks.set(m, c);
  }
  return chunks.get(m);
}
const sleep = new Int32Array(new SharedArrayBuffer(4));
function geometry(id, key, build) {
  if (!key) return build();
  const file = join(cache, 'ground', hash(id + key)), lock = file + '.lock';
  const read = () => {
    try {
      const buf = readCache(file), data = buf.subarray(64);
      if (buf.toString('ascii', 0, 64) === hash(data)) return deserialize(data);
    } catch { /* missing or incomplete */ }
  };
  const old = read();
  if (old) return old;
  // Adjacent workers often start on the very same cell. A stopped worker
  // cannot block another ride: after a second compute it independently.
  let owned = false;
  try {
    try { mkdirSync(lock); owned = true; }
    catch (err) {
      if (err.code !== 'EEXIST') return build();
      for (let ms = 4; ms <= 512; ms *= 2) {
        Atomics.wait(sleep, 0, 0, ms);
        const other = read();
        if (other) return other;
      }
    }
    const result = build();
    const mesh = m => m && { pos: m.pos, idx: m.idx, at: m.at };
    try {
      const data = serialize({ road: mesh(result.road), hard: mesh(result.hard) });
      save(file, Buffer.concat([Buffer.from(hash(data)), data]));
    } catch { /* continue with the original mesh */ }
    return result;
  } finally {
    if (owned) try { rmdirSync(lock); } catch {}
  }
}
const { Town, CELL } = await import(R + 'src/town/net.js'), { buildCell } = await import(R + 'src/town/ground.js'), { Streets } = await import(R + 'src/ride/streets.js');
/** the streets of the town, all of them. --notown leaves them out: the road as it was */
export const town = process.argv.includes('--notown') ? null : new Town(J('town/index.json'), route, async n => J(`town/${n}.json`)); if (town) { await town.need(town.index.cells); net.town = town; for (const n of town.index.cells) { const [i, j] = n.split('_').map(v => v * CELL); for (const x of [i, i + CELL - 1]) for (const z of [j, j + CELL - 1]) ids.add(`${Math.floor(x / 256)}_${Math.floor(z / 256)}`); } }
/** --isb: the streets of Islamabad too, as in the game after its map has opened (src/town/packs.js) */
const isb = process.argv.findLast(a => /^--isb(=|$)/.test(a)); // --isb=all: also the roads that are still closed (src/town/isb-part.js)
if (town && isb) { const { openPack } = await import(R + 'src/town/packs.js'); await openPack(isb === '--isb=all' ? 'isb!' : 'isb', { town, land: terrain, load: async n => J(n + '.json'), bytes: async f => { const b = readFileSync(R + 'public/map/' + f, null); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } }); const all = [...town.names]; await town.need(all); for (const n of all) if (n.startsWith('isb:')) { const [i, j] = n.slice(4).split('_').map(v => v * CELL); for (const x of [i, i + CELL - 1]) for (const z of [j, j + CELL - 1]) ids.add(`${Math.floor(x / 256)}_${Math.floor(z / 256)}`); } }
// The map stays in memory. The ground mesh, loaded roads and all collision
// state must start empty so the order of pieces cannot change a ride.
function freshWorld() {
  const w = new World({ scene: new THREE.Scene(), terrain, route }, route.loop);
  if (town) for (const S of town.streets) w.extend(S.path);
  return w;
}
export let world = freshWorld();
// A surface scan needs the paving under temporary road blocks. Rides
// always use the full cell, including the blocks and their signs.
let pavementOnly = false;
export function resetGround(paving = false) {
  pavementOnly = paving;
  built.clear();
  chunks.clear();
  roads = common;
  net = new Net(route, terrain, metro);
  if (town) net.town = town;
  world = freshWorld();
}
function root(id, o) { const root = new THREE.Group(); for (const k of ['road', 'hard']) { const d = o?.[k]; if (!d) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); const e = new THREE.Mesh(g); e.userData.ground = true; e.position.set(...d.at); root.add(e); } built.set(id, root); world.add(root); }
/** draws the ground round a place and forgets what is far away */
export function around(x, z, R = 60) {
  const want = new Set(); for (const a of [-R, R]) for (const b of [-R, R]) want.add(`${Math.floor((x + a) / 256)}_${Math.floor((z + b) / 256)}`); let fresh = false;
  for (const n of town?.within(x - R, z - R, x + R, z + R) ?? []) { const id = (pavementOnly ? 'paving ' : 'town ') + n; want.add(id); if (built.has(id)) continue; const mark = n.slice(0, n.indexOf(':') + 1), [i, j] = n.slice(mark.length).split('_').map(Number), near = [town.cells.get(n)]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = (a || b) && town.cells.get(`${mark}${i + a}_${j + b}`); if (c) near.push(c); } root(id, geometry(id, common, () => buildCell(town, near, () => 1, !pavementOnly))); fresh = true; }
  for (const id of want) { if (built.has(id) || !ids.has(id)) continue; const [cx, cz] = id.split('_').map(Number), near = []; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) if (files.has(`${cx + a}_${cz + c}`)) near.push(load(`${cx + a}_${cz + c}`)); const o = geometry(id, roads, () => buildChunk(id, net, near, route)); root(id, o); fresh = true; }
  if (fresh) { for (const [id, root] of built) if (built.size > 24 && !want.has(id)) { world.drop(root); built.delete(id); } world.work(1e9); world.brinks?.clear(); } return fresh;
}
/** a bike that meets the drawn kerbs and walls as in the game; a hard hit is only noted in ride.crash.fell */
export function rider(s = 200, lat = 0, loadGround = true) {
  const ride = new Ride(route, s), none = () => {}, c = Object.create(Crash.prototype); Object.assign(c, { ride, world, falling: false, lift: 0, stand: [], crowd: [], edgeAt: { s: -99, L: null, R: null }, count: { touch: 0, fall: 0 }, full: true, scrape: 0, fx: { spark: none, puff: none }, traffic: { cars: [], bump: none, struck: none }, fell: null, begin(h) { this.fell ??= h; this.count.fall++; ride.v = 0; ride.slip = 0; ride.st.latVel = 0; } }); ride.crash = c; if (town) new Streets(ride, town); ride.lat = lat; ride.place(); if (loadGround) around(ride.pos.x, ride.pos.z); return ride;
}
