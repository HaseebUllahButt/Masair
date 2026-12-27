import { groundIds } from './ground/coverage.js';
import { stream, fixedBounds } from './stream.js';
import { shareMaps } from './maps.js';
import { startWorker } from './start-worker.js';
// Loads the ground round the rider and drops what is far behind. All the heavy work is in a worker.
import * as THREE from 'three';
import { still } from './still.js';
import { groundMaterials, groundMesh } from '../look/ground.js';

export async function createGround(ctx) {
  const worker = startWorker(() => new Worker(new URL('./ground/worker.js', import.meta.url), { type: 'module' }), shareMaps); // it begins at once and does not wait for the page
  const [mats, index] = await Promise.all([groundMaterials(ctx), ctx.loadMap('index')]), S = index.chunkSize ?? 256, ids = groundIds(index,(await ctx.loadMap('route')).lines);
  const live = new Map(), queue = [], group = new THREE.Group(); group.name = 'ground'; ctx.scene.add(group); still(group);
  const listeners = { add: [], drop: [] }, feed = stream(ctx); let busy = 0, pending = null;
  worker.onmessage = ({ data }) => {
    busy--; if (data.error) { console.error('ground', data.id, data.error); const c = live.get(data.id); if (c) { c.done = true; if ((c.tile.lost = (c.tile.lost ?? 0) + 1) < 20) setTimeout(() => { if (live.get(c.id) === c) { live.delete(c.id); lastView = null; } }, 2000); } return; } // a lost download: again in 2 s
    queue.push(data);
  };
  worker.onerror = e => { console.error('ground worker', e.message); globalThis.rideLoad?.fail(); }; // during the start: load again
  // Build the grid once. Sort references to cells, never split ids or
  // allocate candidate pairs in the ride. The map has signed grid indices.
  const grid = new Map(), wanted = []; let begun = false; ctx.started?.then(() => setTimeout(() => { begun = true; }, 4000)); // what is asked for until then belongs to the start
  function cell(id) {
    const [i,j] = id.split('_').map(Number);
    const tile = { id, x: (i + .5) * S, z: (j + .5) * S, d: 0 };
    grid.set(i * 65536 + j, tile);
    return tile;
  }
  await ctx.loadMap('town/index').then(({ cells }) => { for (const c of cells) { const [i, j] = c.split('_').map(v => v * 200); for (const x of [i, i + 199]) for (const z of [j, j + 199]) ids.add(Math.floor(x / S) + '_' + Math.floor(z / S)); } }, () => {}); // the land under the town streets, also where the map has no piece
  for (const id of ids) cell(id);
  // a map that opens on the way (src/town/packs.js): its streets need land too, and the worker builds with them from now on
  ctx.packs?.on((name,{ cells }) => {
    worker.postMessage([null,0,0,name + ctx.packs.all]);
    for (const c of cells) { const [i,j] = c.split('_').map(v => v * 200); for (const x of [i,i+199]) for (const z of [j,j+199]) { const id = Math.floor(x / S) + '_' + Math.floor(z / S); if (!ids.has(id)) { ids.add(id); cell(id); } } }
    lastView = null;
  });
  let lastX, lastZ, lastView, next = 0, aheadX = 0, aheadZ = 0;
  // Keep the full look ahead in the worker for turns and mirrors. At street
  // level in central Rawalpindi, draw up to the end of the town view.
  // Keep distant ground from bridges and on the open road to Islamabad.
  const low = ctx.quality.level === 0;
  let reach2 = Infinity;
  function showGround(g) {
    for (const m of g.children) {
      const { min, max } = m.userData.extent;
      const x = Math.max(min[0]-lastX, lastX-max[0], 0);
      const z = Math.max(min[2]-lastZ, lastZ-max[2], 0);
      m.visible = x*x + z*z <= reach2;
    }
  }
  /** early: only asks the worker for the pieces; they are taken up later */
  function update(pos, view = ctx.quality.view, burst = false, early = false) {
    if (ctx.packs?.soon(pos)) { ctx.packs.need(pos); return false; } // land without the streets of that map would be wrong
    if (lastView !== view || (pos.x-lastX)**2 + (pos.z-lastZ)**2 >= 64) {
      // Read the next two rows in the direction of travel. Keep the
      // normal radius all round the bike for mirrors, reversals and turns.
      const dx = pos.x-lastX, dz = pos.z-lastZ, step = Math.hypot(dx,dz);
      if (burst || !(step < 64)) aheadX = aheadZ = 0;
      else if (step >= 8) {
        const extra = Math.max(0, 980-view);
        aheadX = dx*extra/step; aheadZ = dz*extra/step;
      }
      lastX = pos.x; lastZ = pos.z; lastView = view; next = 0;
      if (low) reach2 = pos.z > -5500 && ctx.terrain && pos.y < ctx.terrain.height(pos.x, pos.z) + 2
        ? (ctx.quality.view + 8) ** 2 : Infinity;
      const cx = Math.floor(pos.x / S), cz = Math.floor(pos.z / S), R = Math.ceil((view + Math.max(Math.abs(aheadX), Math.abs(aheadZ))) / S + .1);
      const limit = (view + .6 * S)**2, keep = (view + .6 * S + 220)**2;
      const ahead = (t,r) => (t.x-pos.x-aheadX)**2 + (t.z-pos.z-aheadZ)**2 < r;
      let n = 0;
      for (let i = cx - R; i <= cx + R; i++) for (let j = cz - R; j <= cz + R; j++) {
        const t = grid.get(i * 65536 + j) ?? (!ids.size && cell(i + '_' + j));
        if (!t) continue;
        t.d = (t.x - pos.x)**2 + (t.z - pos.z)**2;
        if (t.d >= limit && !ahead(t,limit)) continue;
        let k = n++;
        while (k && wanted[k-1].d > t.d) { wanted[k] = wanted[k-1]; k--; }
        wanted[k] = t;
      }
      wanted.length = n;
      for (const c of live.values()) {
        if (low && c.group) showGround(c.group);
        if (!c.done || (c.tile.x-pos.x)**2 + (c.tile.z-pos.z)**2 <= keep || ahead(c.tile,keep)) continue;
        live.delete(c.id);
        for (const f of listeners.drop) f(c);
        if (c.group) { c.group.removeFromParent(); for (const m of c.group.children) feed.drop(m.geometry); }
      }
    }
    while (next < wanted.length && (busy < 3 || early)) {
      const tile = wanted[next++], id = tile.id;
      if (live.has(id)) continue;
      live.set(id, {id, tile, done:false}); busy++; worker.postMessage([id, !begun && ctx.keepFirst, low]);
    }
    if (early) return false; let added = false;
    // Upload nearby pieces first. If a piece is about to enter the
    // 250 m view, finish its upload in this frame, including the walls.
    const distance = d => live.get(d.id)?.tile.d ?? Infinity;
    const urgent = d => distance(d) < (300 + S * .71) ** 2;
    if (queue.length > 1) queue.sort((a,b) => distance(a) - distance(b));
    while (pending || queue.length) {
      if (!pending) {
        const d = queue.shift(), c = live.get(d.id);
        if (!c) continue;
        const g = new THREE.Group();
        g.name = 'ground ' + d.id;
        g.matrixAutoUpdate = g.matrixWorldAutoUpdate = false;
        for (const part of d.parts ?? [d.road, d.hard]) {
          if (!part) continue;
          const road = !part.lay;
          const m = groundMesh(part, road ? mats.road : mats.hard, road);
          m.castShadow = !road && d.hasRoute && part.walls > 0;
          fixedBounds(m, part.box);
          if (low) m.userData.extent = part.box;
          g.add(m);
        }
        pending = { c, g, d, upload: !burst && globalThis.__ready };
      }
      const { c, g, d, upload } = pending;
      // Publish road, walls and collision geometry together. During a
      // start or teleport, let the normal renderer send the initial view.
      for (const m of g.children) if (!feed.send(m.geometry, burst || !upload || urgent(d) || queue.length && urgent(queue[0]), true)) return true;
      if (low) showGround(g);
      group.add(g);
      Object.assign(c, { group: g, done: true, slots: d.slots, hasRoute: d.hasRoute });
      for (const f of listeners.add) f(c);
      pending = null;
      added = true;
      if (!burst && !(queue.length && urgent(queue[0]))) break;
    }
    return added;
  }
  /** is the ground there? reach: only within so many metres of the last place (the start) */
  const ready = (reach = Infinity) => wanted.length > 0 && wanted.every(t => live.get(t.id)?.done || Math.sqrt(t.d) - S * .71 > reach) || !ids.size;
  return { group, live, update, ready, on: (k, f) => listeners[k].push(f), mats, whole: mats.ready };
}
