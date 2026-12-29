// The town streets on the page: loads the cells round the rider by position, shows their ground, and tells the ride and the falls
// about every new street. The houses come with the city (city/worker.js, houses.js).
import * as THREE from 'three';
import { stream, fixedBounds } from '../core/stream.js';
import { shareMaps } from '../core/maps.js';
import { parts } from '../core/parts.js';
import { startWorker } from '../core/start-worker.js';
import { still } from '../core/still.js';
import { groundMesh } from '../look/ground.js';
import { Town, CELL } from './net.js';
import { openPack } from './packs.js';
import { mapBytes } from '../core/maps.js';
const REACH = 440, KEEP = 640; // metres to a cell where it is loaded and where it goes. 12 s at 77 km/h are 257 m, and one cell more

const SCENERY = import.meta.glob('./isb-scenery.js'); // houses, trees and things beside the streets of a map that opens on the ride

export async function createTown(ctx, route) {
  const index = await ctx.loadMap('town/index'), town = new Town(index, route, n => ctx.loadMap('town/' + n)), place = (id, mark = '') => { const [i, j] = id.split('_').map(Number); return { id: mark + id, x: (i + .5) * CELL, z: (j + .5) * CELL, state: 0, group: null }; }, cells = index.cells.map(id => place(id));
  let worker = null, riding = false, scenery = null, dressing = 0, busy = 0, pending = null, world = null, asked = 0, last = new THREE.Vector3(1e9, 0, 0); const group = new THREE.Group(), queue = [], fresh = [], known = new Set(), feed = stream(ctx), dir = new THREE.Vector3(); group.name = 'town'; ctx.scene.add(group); still(group);
  const far = (c, p) => Math.hypot(Math.max(0, Math.abs(c.x - p.x) - CELL / 2), Math.max(0, Math.abs(c.z - p.z) - CELL / 2));
  const start = () => { worker = startWorker(() => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), shareMaps); worker.onmessage = ({ data }) => { busy--; const c = cells.find(c => c.id === data.name); if (data.error) { console.error('town', data.name, data.error); c.state = 0; c.lost = (c.lost ?? 0) + 1; if (c.lost > 9) c.state = 9; else { c.state = 9; setTimeout(() => { c.state = 0; last.x = 1e9; }, 2000); } return; } queue.push([c, data]); }; worker.onerror = e => console.error('town worker', e.message); };
  /** new streets go to the falls and to the steering */
  const streets = () => { for (const S of town.streets) if (S.path && !known.has(S.id)) { known.add(S.id); fresh.push(S); } };
  const drop = c => { if (c.group) { world?.drop(c.group); c.group.removeFromParent(); for (const m of c.group.children) feed.drop(m.geometry); } c.group = null; c.state = 0; };
  const api = {
    net: town, group, cells,
    /** the numbers of the streets round a place, before anything is built there */
    async near(p, R = REACH) { await ctx.packs?.need(p); await town.need(cells.filter(c => far(c, p) < R).map(c => c.id)); streets(); },
    /** the falls: World in ride/solids.js */
    join(w) { world = w; scenery?.join(w); streets(); while (fresh.length) w.extend(fresh.shift().path); for (const c of cells) if (c.group) w.add(c.group); },
    /** once per picture. burst: at the start and after a jump everything may come at once */
    update(p, burst = false) {
      riding = !burst;
      if (ctx.packs?.left.length) ctx.packs.need(p);
      if (world && fresh.length) do world.extend(fresh.shift().path); while (burst && fresh.length);
      if (burst || last.distanceToSquared(p) > 100 || ++asked % 30 === 0) {
        if (last.distanceToSquared(p) > 1 && last.distanceToSquared(p) < 1e4) dir.subVectors(p, last).setY(0).normalize(); last.copy(p); const want = [];
        for (const c of cells) { const d = far(c, p); if (d > KEEP && c.state === 2) drop(c); if (d < REACH && !c.state) want.push([d * (1.25 - .35 * ((c.x - p.x) * dir.x + (c.z - p.z) * dir.z) / (Math.hypot(c.x - p.x, c.z - p.z) || 1)), c]); }
        want.sort((a, b) => a[0] - b[0]); for (const [, c] of want) { if (busy >= (burst ? 9 : 2)) break; if (!worker) start(); c.state = 1; busy++; town.need([c.id]).then(streets, () => {}); worker.postMessage(c.id); }
      }
      let added = !!scenery?.update(p, dir, burst); while (pending || queue.length) {
        if (!pending) { const [c, d] = queue.shift(), g = new THREE.Group(); g.name = 'town ' + c.id; g.matrixAutoUpdate = g.matrixWorldAutoUpdate = false; for (const k of ['road', 'hard']) if (d[k]) { const m = groundMesh(d[k], ctx.ground.mats[k], k === 'road'); if (k === 'hard') m.castShadow = false; fixedBounds(m, d[k].box); g.add(m); } pending = { c, g }; }
        const { c, g } = pending; for (const m of g.children) if (!feed.send(m.geometry, burst, true)) return added; group.add(g); c.group = g; c.state = 2; world?.add(g); pending = null; added = true; if (!burst) break;
      } return added;
    },
    ready: (p, R = 300) => !ctx.packs?.soon(p) && !dressing && (!scenery || scenery.ready(p, R)) && cells.every(c => c.state === 2 || c.state === 9 || far(c, p) > R),
  };
  /** a map beside the town (packs.js): page and worker get its streets, then its cells come by position like all others */
  if (ctx.packs) { ctx.packs.open = async name => openPack(name + ctx.packs.all, { town, land: await ctx.loadMap('terrain'), load: ctx.loadMap, bytes: mapBytes, slow: riding ? parts(() => riding ? 2 : 40) : null }); ctx.packs.on((name, { cells: more, replaceBacks }) => { ctx.desk?.worker.postMessage({ drop: replaceBacks }); if (!worker) start(); worker.postMessage({ pack: name + ctx.packs.all }); for (const id of more) cells.push(place(id, name + ':')); last.x = 1e9; }); }
  ctx.packs?.on((name, index) => {
    const make = SCENERY[`./${name}-scenery.js`]; if (!make) return; dressing++;
    make().then(m => m.createScenery(ctx, town, index)).then(o => { scenery = o; if (world) o.join(world); }).catch(e => console.error('scenery ' + name, e)).finally(() => { dressing--; }); // the streets do not wait for it
  });
  return api;
}
