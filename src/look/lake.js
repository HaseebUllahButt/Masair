// Rawal Lake: the water, the land and woods round it, the two stops on its bank and the way there and back.
import * as THREE from 'three';
import { lakeLand } from '../core/maps.js';
import { parts } from '../core/parts.js';
import { painted } from '../core/pictures.js';
import { placeStops, inGlimpse, BOXES, LEVEL } from './lake/plan.js';
import { createWater, MIRROR } from './lake/water.js';
import { shoreGauge, createFarLand, createWoods } from './lake/shore.js';
import { Plants, shapes, bankPlants, shorePlants } from './lake/plants.js';
import { createStop, createSign } from './lake/stops.js';
import { createLife, BOATS } from './lake/life.js';
import { createVisit } from './lake/visit.js';
export { samples } from './lake/samples.js';

/** what the woods and plants keep away from: points [x, z, half width] in squares of so many metres. No gap may be larger than a square */
class Points {
  constructor(size) { this.size = size; this.grid = new Map(); }
  key(x, z) { return Math.floor(x / this.size) * 100003 + Math.floor(z / this.size); }
  put(x, z, w) { const k = this.key(x, z); (this.grid.get(k) ?? this.grid.set(k, []).get(k)).push(x, z, w); }
  /** the lanes and house walls of a map piece */
  *add(c) {
    for (const r of c.roads) { yield; for (let k = 0; k + 1 < r.pts.length; k++) { const a = r.pts[k], b = r.pts[k + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 3); for (let q = 0; q <= n; q++) this.put(a[0] + (b[0] - a[0]) * q / n, a[2] + (b[2] - a[2]) * q / n, r.width / 2); } }
    for (const b of c.buildings) { yield; for (let k = 0; k < b.poly.length; k++) { const p = b.poly[k], q = b.poly[(k + 1) % b.poly.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4); for (let i = 0; i < n; i++) this.put(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, 1); } }
  }
  /** is (x, z) at least gap metres away from all of them? */
  clear(x, z, gap) { const n = this.size; for (let i = -n; i <= n; i += n) for (let j = -n; j <= n; j += n) { const l = this.grid.get(this.key(x + i, z + j)); if (l) for (let k = 0; k < l.length; k += 3) if ((l[k] - x) ** 2 + (l[k + 1] - z) ** 2 < (l[k + 2] + gap) ** 2) return false; } return true; }
}

const SHOW = -8450; // the lake is drawn from here on (z of the bike)
/** background: the rider rides on while the lake is made, in parts of 3 ms after each picture. Longer parts only when the bike is close to it already */
export async function createLake(ctx, { ride, route, rig, ground, background = false }) {
  const { run, rest } = parts(background && (() => { const way = ride.pos.z - SHOW; return way > 1500 ? 3 : way > 500 ? 6 : 24; }));
  const stops = placeStops(await ctx.loadMap('stops')), group = new THREE.Group(), T = ctx.terrain, height = (x, z) => T.height(x, z); group.visible = false; group.name = 'lake'; ctx.scene.getObjectByName('lake')?.removeFromParent(); /* a build that a lost connection stopped */ ctx.scene.add(group);
  const water = await createWater(ctx, run), gauge = shoreGauge(water.uniforms.tShore.value.image); group.add(water.sheet);
  await lakeLand(T, run); ctx.sky.dome.layers.enable(MIRROR); await run(createFarLand(ctx, group, gauge));
  // the street's own trees reach some 95 m from the road: the woods begin behind them
  const roads = new Points(98); await run((function* () { for (const dir of ['north', 'south']) { const P = route[dir]; for (let s = 0; s < P.length; s += 12) { if (s % 768 === 0) yield; const p = P.at(s); if (p.z < -9000) roads.put(p.x, p.z, 0); } } })());
  const lanes = new Points(24), ids = (await ctx.loadMap('index')).chunks.filter(id => { const [i, j] = id.split('_').map(Number); return i >= 14 && i <= 29 && j <= -39 && j >= -53; });
  for (let n = 0; n < ids.length; n += 8) for (const c of await Promise.all(ids.slice(n, n + 8).map(id => ctx.loadMap('chunks/' + id)))) await run(lanes.add(c));
  const offLanes = (x, z, gap) => lanes.clear(x, z, gap);
  const inBox = (s, x, z, gap) => { const [u, v] = s.to(x, z), w = s.wall; if (u > w.from - gap && u < w.to + gap && v > -w.deep - gap && v < gap) return true; return BOXES[s.id].some(b => u > b[1] - gap && u < b[2] + gap && v > b[3] - gap && v < b[4] + gap) || BOATS.some(b => b[0] === s.id && Math.hypot(b[1] - u, b[2] - v) < 2.9 + gap); };
  const woods = await run(createWoods(ctx, group, gauge, (x, z) => offLanes(x, z, 4.6) && !stops.some(s => { const d = Math.hypot(s.ex - x, s.ez - z); return d < 285 && !(s.id === 'west' && x > 4270 && z < -10990 && x < 4345); }) && !inGlimpse(route, x, z) && roads.clear(x, z, 98)));
  const plants = new Plants(ctx, group, await run(shapes())), glow = [], built = [];
  for (const [i, s] of stops.entries()) {
    const o = await run(createStop(ctx, s, group, ctx.city?.trees.mat ?? ctx.materials.city)); glow.push(...o.glow); built.push(o);
    plants.set('bank ' + s.id, await run(bankPlants(s, gauge, height, (x, z) => !inBox(s, x, z, .35) && offLanes(x, z, .5), 41 + i * 7)));
  }
  await run(shorePlants((n, a) => plants.set(n, a), [4125, -11300, 4470, -10540], gauge, height, (x, z) => !stops.some(s => inBox(s, x, z, .4) || Math.hypot(s.ex - x, s.ez - z) < 44) && offLanes(x, z, 1)));
  const signs = []; for (const s of stops) signs.push(await run(createSign(ctx, s, route, group, height)));
  await painted(); const life = await run(createLife(ctx, group, stops, gauge, glow, height));
  const later = []; if (background) { // its shaders and pictures are ready before the rider sees it, and its parts come one in a picture
    for (const t of [water.uniforms.tShore.value, water.uniforms.tWave.value, ...signs.map(o => o.map)]) { await rest(); ctx.renderer.initTexture(t); }
    await ctx.shaders.have(group); if (ride.pos.z > SHOW) { later.push(...group.children); group.clear(); }
  }
  let lent = false; const lend = () => { const t = ctx.city?.trees; if (lent || !t) return; lent = true; for (const o of built) t.beds.add(o.crown); plants.lend(t); t.mirror(MIRROR); t.dirty = true; };
  const surface = (x, z, y) => y + .055, visit = createVisit(ctx, { ride, route, rig, stops, surface }), look = new THREE.Vector3(); void ground;
  const api = { group, water, woods, stops, gauge, visit, plants, life, built, later,
    update(dt, playing) {
      lend(); const { x, z } = ride.pos, cam = ctx.camera; api.drew = ctx.sunRig.wet = false; group.visible = z < SHOW && x < 8720; if (group.visible && later.length) group.add(later.shift()); visit.look(dt, playing && !window.__game?.menu?.open); if (ctx.city) ctx.city.look = null; if (!group.visible) return;
      visit.camera(cam, dt, ctx.uniforms.time.value); if (visit.resting && !api.was) life.arrive(ctx.uniforms.time.value); api.was = visit.resting; look.set(0, 0, -1).applyQuaternion(cam.quaternion); look.y = 0; look.normalize(); const s = visit.at, near = stops.find(o => Math.hypot(o.ex - x, o.ez - z) < 420);
      if (s && ctx.city) ctx.city.look = look; for (const o of signs) { o.root.visible = o.root.position.distanceToSquared(ride.pos) < 250 ** 2; o.glow(ctx.time.lamps); } built.forEach((o, i) => { o.root.visible = Math.hypot(stops[i].ex - x, stops[i].ez - z) < 900; });
      plants.update(s ? cam.position : ride.pos, look); if (api.near !== !!s) { api.near = !!s; for (const m of plants.mesh) if (s) m.layers.enable(MIRROR); else m.layers.disable(MIRROR); } // reeds stand in the reflection only where the rider is close to it
      woods.update(cam.position, look); life.update(ctx.uniforms.time.value, near, ctx.post.h * .5 * cam.projectionMatrix.elements[5]);
      const d = gauge(x, z) < 31 || s ? 1 : 3; // one extra picture a frame: the far shadows, the bike's mirrors and the lake take turns
      if (!(ctx.sunRig.frame % 2 ? ctx.sunRig.waits : ctx.rearWaits)) api.drew = ctx.sunRig.wet = water.reflect(cam, 1, d) === true; } };
  for (const [name, list] of ctx.verges ?? []) plants.set(name, list);
  ctx.lake = api; void LEVEL; return api;
}
