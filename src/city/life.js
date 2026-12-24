// Moving life: people walking along the pavements and crows over the roofs. Two poses are blended on the
// graphics card, so each crowd is one draw and costs the main thread almost nothing.
import * as THREE from 'three';
import { Mesh, Frame, dice } from './mesh.js';
import { person, flyer, KAMEEZ, DUPATTA } from './props.js';
import { buildRoute } from '../core/route.js';

const WALKERS = 5, EACH = [3, 5, 7, 9], BIRDS = [8, 14, 18, 26];
export async function createLife(ctx, group, mat, toGeometry) {
  const level = ctx.quality?.level ?? 2, route = ctx.route ?? buildRoute(await ctx.loadMap('route')), land = ctx.terrain ?? await ctx.loadMap('terrain'), layer = ctx.dynamicLayer ?? 0;
  const moving = mat.clone(); moving.name = 'city moving'; moving.onBeforeCompile = s => { mat.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('attribute vec4 tint;', 'attribute vec4 tint; attribute vec3 posB; attribute vec2 gait;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = mix( position, posB, 0.5 + 0.5 * sin( uTime * gait.x + gait.y ) );'); }; moving.customProgramCacheKey = () => 'pindi-city-moving'; moving.userData = mat.userData;
  const crowd = (draw, n) => { const g = [0, 1].map(k => { const M = new Mesh(2048); draw(new Frame(M, 0, 0, 0, 1, 0), k); return M.done(0, 0, 0); }), geo = toGeometry(g[0]); geo.setAttribute('posB', new THREE.BufferAttribute(g[1].pos, 3)); const gait = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); geo.setAttribute('gait', gait); const m = new THREE.InstancedMesh(geo, moving, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.layers.set(layer); m.count = 0; group.add(m); return { m, gait, n }; };
  // everybody in different clothes, two women among five
  const seeds = [], worn = new Set(); for (let i = 0; seeds.length < WALKERS && i < 400; i++) { const d = dice('walker' + i), w = d.is(.28), c = d.of(w ? DUPATTA : KAMEEZ); if (worn.has(c) || w !== (seeds.length % 3 === 1)) continue; worn.add(c); seeds.push('walker' + i); }
  const people = Array.from({ length: WALKERS }, (_, i) => crowd((F, k) => person(F, 0, 0, 0, dice(seeds[i]), k ? 'walk2' : 'walk'), EACH[level])), birds = crowd((F, k) => flyer(F, k === 1), BIRDS[level]);
  const R = dice('life'), walk = []; people.forEach((c, i) => { for (let j = 0; j < c.n; j++) { const rate = R.in(4.6, 5.8); walk.push({ c, j, i, s: 0, off: R.in(.75, 1.35), dir: R.is(.5) ? 1 : -1, v: rate * .235, side: R.is(.62) ? 'north' : 'south', size: R.in(.93, 1.05) }); c.gait.setXY(j, rate, R() * 6.28); } }); for (let j = 0; j < birds.n; j++) birds.gait.setXY(j, R.in(9, 13), R() * 6);
  const flock = Array.from({ length: birds.n }, (_, i) => ({ a: R() * 6.28, r: R.in(9, 34), h: R.in(13, 27), v: R.in(.16, .34) * (i % 5 ? 1 : -1), g: i % 3 })), centres = [0, 1, 2].map(() => new THREE.Vector3(1e9, 0, 0));
  const p = {}, m4 = new THREE.Matrix4(), at = { north: 0, south: 0 }, last = new THREE.Vector3(1e9, 0, 0); let t = 0;
  const locate = (P, pos, near) => { let b = 1e9, s = near ?? 0; const a = near == null ? 0 : Math.max(0, near - 60), z = near == null ? P.length : Math.min(P.length, near + 60), k = near == null ? 12 : 2; for (let i = a; i < z; i += k) { P.at(i, p); const d = (p.x - pos.x) ** 2 + (p.z - pos.z) ** 2; if (d < b) { b = d; s = i; } } return s; };
  const place = (w, i, spread) => { w.s = at[w.side] + (spread ? R.in(-140, 170) : R.is(.75) ? R.in(110, 175) * (w.side === ahead ? 1 : -1) : R.in(-60, 60)); void i; }; let ahead = 'north';
  return {
    update(pos, dt) {
      t += dt; const jump = last.distanceToSquared(pos) > 2500; for (const k of ['north', 'south']) at[k] = locate(route[k], pos, jump ? null : at[k]);
      if (!jump && last.distanceToSquared(pos) > .01) ahead = R.is(.02) ? (route.north.at(at.north, p), (pos.x - last.x) * p.dx + (pos.z - last.z) * p.dz > 0 ? 'north' : 'south') : ahead; last.copy(pos); if (jump) for (const w of walk) place(w, 0, true);
      for (const c of people) c.m.count = c.n;
      for (const w of walk) { const P = route[w.side]; w.s += w.dir * w.v * dt; if (Math.abs(w.s - at[w.side]) > 190) place(w); let hide = w.s < 3 || w.s > P.length - 3; if (!hide) { P.at(w.s, p); const ground = land.height(p.x, p.z); hide = p.kind !== 'road' || Math.abs(p.y - ground) > .9; } const k = p.w / 2 + w.off, a = p.a + (w.dir > 0 ? 0 : Math.PI), c = Math.cos(a) * w.size, s = Math.sin(a) * w.size, e = w.c.m.instanceMatrix.array, o = w.j * 16, z = hide ? 0 : 1;
        // local +z looks along the way of walking
        e[o] = s * z; e[o + 1] = 0; e[o + 2] = -c * z; e[o + 4] = 0; e[o + 5] = w.size * z; e[o + 6] = 0; e[o + 8] = c * z; e[o + 9] = 0; e[o + 10] = s * z; e[o + 12] = p.x - p.rx * k; e[o + 13] = p.y + .165; e[o + 14] = p.z - p.rz * k; e[o + 15] = 1; }
      for (const c of people) c.m.instanceMatrix.needsUpdate = true;
      centres.forEach((c, i) => { if (c.distanceTo(pos) > 230) { const q = route.north.at(Math.min(route.north.length - 1, Math.max(0, at.north + (ahead === 'north' ? 1 : -1) * (50 + i * 65))), p); c.set(q.x + R.in(-22, 22), q.y, q.z + R.in(-22, 22)); } });
      const e = birds.m.instanceMatrix; birds.m.count = birds.n; flock.forEach((b, i) => { const a = b.a + t * b.v, c = centres[b.g], h = b.h + Math.sin(t * .4 + i) * 1.6; m4.makeRotationY(-a + (b.v > 0 ? 0 : Math.PI)); m4.setPosition(c.x + Math.cos(a) * b.r, c.y + h, c.z + Math.sin(a) * b.r * .8); m4.toArray(e.array, i * 16); }); e.needsUpdate = true;
    },
    dispose() { for (const c of [...people, birds]) { c.m.removeFromParent(); c.m.geometry.dispose(); c.m.dispose(); } moving.dispose(); },
  };
}
