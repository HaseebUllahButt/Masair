// Rawal Lake: the water, the land and woods round it, the two stops on its bank and the way there and back.
import * as THREE from 'three';
import { lakeLand } from '../core/maps.js';
import { placeStops, inGlimpse, BOXES, LEVEL } from './lake/plan.js';
import { createWater, MIRROR } from './lake/water.js';
import { shoreGauge, createFarLand, createWoods } from './lake/shore.js';
import { Plants, bankPlants, shorePlants } from './lake/plants.js';
import { createStop, createSign } from './lake/stops.js';
import { createLife, BOATS } from './lake/life.js';
import { createVisit } from './lake/visit.js';

export async function createLake(ctx, { ride, route, rig, ground, background = false }) {
  const pause = () => background ? new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0))) : null;
  const stops = placeStops(await ctx.loadMap('stops')), group = new THREE.Group(), T = ctx.terrain; group.visible = false; group.name = 'lake'; ctx.scene.add(group);
  const water = await createWater(ctx), gauge = shoreGauge(water.uniforms.tShore.value.image); group.add(water.sheet);
  await Promise.all([pause(), lakeLand(T)]);
  ctx.sky.dome.layers.enable(MIRROR); createFarLand(ctx, group, gauge);
  // the street's own trees reach some 95 m from the road: the woods begin behind them
  const roads = []; for (const dir of ['north', 'south']) { const P = route[dir]; for (let s = 0; s < P.length; s += 12) { const p = P.at(s); if (p.z < -9000) roads.push([p.x, p.z]); } }
  const near = []; const ix = await ctx.loadMap('index');
  const ids = ix.chunks.filter(id => {
    const [i,j] = id.split('_').map(Number);
    return i>=14 && i<=29 && j<=-39 && j>=-53;
  });
  for (let start=0;start<ids.length;start+=8) {
    await pause();
    for (const c of await Promise.all(ids.slice(start,start+8).map(id => ctx.loadMap('chunks/'+id)))) { for (const r of c.roads) for (let k = 0; k + 1 < r.pts.length; k++) { const a = r.pts[k], b = r.pts[k + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 3); for (let q = 0; q <= n; q++) near.push([a[0] + (b[0] - a[0]) * q / n, a[2] + (b[2] - a[2]) * q / n, r.width / 2]); } for (const b of c.buildings) for (let k = 0; k < b.poly.length; k++) { const p = b.poly[k], q = b.poly[(k + 1) % b.poly.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4); for (let i = 0; i < n; i++) near.push([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, 1]); } }
  }
  const grid = new Map(), key = (x, z) => Math.floor(x / 24) * 100003 + Math.floor(z / 24); for (const l of near) { const k = key(l[0], l[1]); (grid.get(k) ?? grid.set(k, []).get(k)).push(l); }
  const offLanes = (x, z, gap) => { for (const i of [-24, 0, 24]) for (const j of [-24, 0, 24]) for (const l of grid.get(key(x + i, z + j)) ?? []) if ((l[0] - x) ** 2 + (l[1] - z) ** 2 < (l[2] + gap) ** 2) return false; return true; };
  const wild = (x, z) => { for (const [a, b] of roads) if ((a - x) ** 2 + (b - z) ** 2 < 98 ** 2) return false; return true; };
  const inBox = (s, x, z, gap) => { const [u, v] = s.to(x, z), w = s.wall; if (u > w.from - gap && u < w.to + gap && v > -w.deep - gap && v < gap) return true; return BOXES[s.id].some(b => u > b[1] - gap && u < b[2] + gap && v > b[3] - gap && v < b[4] + gap) || BOATS.some(b => b[0] === s.id && Math.hypot(b[1] - u, b[2] - v) < 2.9 + gap); };
  await pause();
  const woods = await createWoods(ctx, group, gauge, background ? pause : null, (x, z) => offLanes(x, z, 4.6) && !stops.some(s => { const d = Math.hypot(s.ex - x, s.ez - z); return d < 285 && !(s.id === 'west' && x > 4270 && z < -10990 && x < 4345); }) && !inGlimpse(route, x, z) && wild(x, z));
  await pause();
  const plants = new Plants(ctx, group), glow = [], built = stops.map((s, i) => { const o = createStop(ctx, s, group, ctx.city?.trees.mat ?? ctx.materials.city); glow.push(...o.glow); plants.set('bank ' + s.id, bankPlants(s, gauge, (x, z) => T.height(x, z), (x, z) => !inBox(s, x, z, .35) && offLanes(x, z, .5), 41 + i * 7)); return o; });
  await pause();
  shorePlants((n, a) => plants.set(n, a), [4125, -11300, 4470, -10540], gauge, (x, z) => T.height(x, z), (x, z) => !stops.some(s => inBox(s, x, z, .4) || Math.hypot(s.ex - x, s.ez - z) < 44) && offLanes(x, z, 1));
  await pause();
  const signs = stops.map(s => createSign(ctx, s, route, group, (x, z) => T.height(x, z)));
  const life = createLife(ctx, group, stops, gauge, glow, (x, z) => T.height(x, z));
  const surface = (x, z, y) => y + .055, visit = createVisit(ctx, { ride, route, rig, stops, surface }), look = new THREE.Vector3(); void ground;
  const api = { group, water, woods, stops, gauge, visit, plants, life, built,
    update(dt, playing) {
      const { x, z } = ride.pos, cam = ctx.camera; api.drew = ctx.sunRig.wet = false; group.visible = z < -8550 && x < 8620; visit.look(dt, playing && !window.__game?.menu?.open); if (ctx.city) ctx.city.look = null; if (!group.visible) return;
      visit.camera(cam, dt, ctx.uniforms.time.value); if (visit.resting && !api.was) life.arrive(ctx.uniforms.time.value); api.was = visit.resting; look.set(0, 0, -1).applyQuaternion(cam.quaternion); look.y = 0; look.normalize(); const s = visit.at, near = stops.find(o => Math.hypot(o.ex - x, o.ez - z) < 420);
      if (s && ctx.city) ctx.city.look = look; for (const o of signs) { o.root.visible = o.root.position.distanceToSquared(ride.pos) < 250 ** 2; o.glow(ctx.time.lamps); } built.forEach((o, i) => { o.root.visible = Math.hypot(stops[i].ex - x, stops[i].ez - z) < 900; });
      plants.update(s ? cam.position : ride.pos, look); if (api.near !== !!s) { api.near = !!s; for (const m of plants.mesh) if (s) m.layers.enable(MIRROR); else m.layers.disable(MIRROR); } // reeds stand in the reflection only where the rider is close to it
      woods.update(cam.position, look); life.update(ctx.uniforms.time.value, near, ctx.post.h * .5 * cam.projectionMatrix.elements[5]);
      const d = gauge(x, z) < 31 || s ? 1 : 3; // one extra picture a frame: the far shadows, the bike's mirrors and the lake take turns
      if (!(ctx.sunRig.frame % 2 ? ctx.sunRig.waits : ctx.rearWaits)) api.drew = ctx.sunRig.wet = water.reflect(cam, 1, d) === true; } };
  ctx.lake = api; void LEVEL; return api;
}
