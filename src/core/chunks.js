import { shareMaps } from './maps.js';
import { startWorker } from './start-worker.js';
// Loads the ground round the rider and drops what is far behind. All the heavy work is in a worker.
import * as THREE from 'three';
import { still } from './still.js';
import { groundMaterials, groundMesh } from '../look/ground.js';

export async function createGround(ctx) {
  const index = await ctx.loadMap('index'), mats = await groundMaterials(ctx), S = index.chunkSize ?? 256, ids = new Set(index.chunks);
  const worker = startWorker(() => new Worker(new URL('./ground/worker.js', import.meta.url), { type: 'module' }), shareMaps);
  const live = new Map(), queue = [], group = new THREE.Group(); group.name = 'ground'; ctx.scene.add(group); still(group);
  const listeners = { add: [], drop: [] }, parts = []; let busy = 0, rest = 0;
  worker.onmessage = ({ data }) => {
    busy--; if (data.error) { console.error('ground', data.id, data.error); const c = live.get(data.id); if (c) c.done = true; return; }
    queue.push(data);
  };
  worker.onerror = e => { console.error('ground worker', e.message); globalThis.rideLoad?.fail(); }; // during the start: load again
  const wanted = [];
  let lastX, lastZ, lastView, next = 0;
  function update(pos, view = ctx.quality.view, burst = false) {
    // Keep draining the queue even at a stop. Rebuild the sorted list only
    // after eight metres or a change of draw distance.
    if (lastView !== view || (pos.x-lastX)**2 + (pos.z-lastZ)**2 >= 64) {
      lastX = pos.x; lastZ = pos.z; lastView = view; next = 0;
      const cx = Math.floor(pos.x / S), cz = Math.floor(pos.z / S), R = Math.ceil(view / S); wanted.length = 0;
      for (let i = cx - R; i <= cx + R; i++) for (let j = cz - R; j <= cz + R; j++) {
        const id = `${i}_${j}`; if (!ids.has(id) && ids.size) continue; const d = Math.hypot((i + 0.5) * S - pos.x, (j + 0.5) * S - pos.z) - S * 0.6; if (d < view) wanted.push([d, id]);
      }
      wanted.sort((a, b) => a[0] - b[0]);
      for (const [id, c] of live) { if (!c.done) continue; const [i, j] = id.split('_').map(Number), d = Math.hypot((i + 0.5) * S - pos.x, (j + 0.5) * S - pos.z) - S * 0.6; if (d > view + 220) { live.delete(id); for (const f of listeners.drop) f(c); if (c.group) { c.group.removeFromParent(); c.group.traverse(o => o.isMesh && o.geometry.dispose()); } } }
    }
    while (next < wanted.length && busy < 3) {
      const id = wanted[next++][1];
      if (live.has(id)) continue;
      live.set(id, {id, done:false}); busy++; worker.postMessage(id);
    }
    // while riding, one new mesh per frame and a rest between, so nothing stutters
    if (!burst) { if (parts.length) { parts.shift()(); return true; } if (rest-- > 0) return false; } else while (parts.length) parts.shift()();
    let n = 0; while (queue.length && (burst || n < 1)) {
      const d = queue.shift(), c = live.get(d.id); n++; if (!c) continue; const g = new THREE.Group(); g.name = 'ground ' + d.id;
      const jobs = [() => d.road && g.add(groundMesh(d.road, mats.road, true)), () => { if (!d.hard) return; const m = groundMesh(d.hard, mats.hard, false); m.castShadow = d.hasRoute; g.add(m); }]; // open land has nothing to cast
      jobs[0](); if (burst || !d.road) jobs[1](); else { parts.push(() => {}, jobs[1]); rest = 3; }
      group.add(g); Object.assign(c, { group: g, done: true, slots: d.slots, hasRoute: d.hasRoute }); for (const f of listeners.add) f(c);
    }
    return n > 0;
  }
  const ready = pos => wanted.length > 0 && wanted.every(([, id]) => live.get(id)?.done) || !ids.size;
  return { group, live, update, ready, on: (k, f) => listeners[k].push(f), mats };
}
