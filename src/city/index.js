// The city round the rider: near cells in full detail, further cells without the small parts, far blocks behind.
import * as THREE from 'three';
import { cityMaterial, wireMaterial, depthFirst, toGeometry } from './material.js';
import { Feed } from './feed.js';
import { Trees } from './trees.js';
import { CELL } from './layout.js';
import { createLandmarks } from './landmarks.js';

/** is a block wholly outside what this camera sees? Tighter than the ball three.js tests: every corner beyond the same side. Works for shadow maps too */
const M4 = new THREE.Matrix4(); function outside(b, at, camera) {
  const e = M4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements; let all = 63;
  for (let i = 0; i < 8 && all; i++) { const x = (i & 1 ? b.max : b.min).x + at.x, y = (i & 2 ? b.max : b.min).y + at.y, z = (i & 4 ? b.max : b.min).z + at.z, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], W = e[3] * x + e[7] * y + e[11] * z + e[15];
    all &= (X < -W ? 1 : 0) | (X > W ? 2 : 0) | (Y < -W ? 4 : 0) | (Y > W ? 8 : 0) | (Z < -W ? 16 : 0) | (Z > W ? 32 : 0); }
  return all !== 0;
}

export async function createCity(ctx) {
  const Q = ctx.quality ?? {}, view = Q.view ?? 900, level = Q.level ?? 2, NEAR = [62, 62, 86, 120][level], TREE = [24, 32, 40, 60][level], FINE = [22, 28, 34, 60][level], WALLS = [1, 1, 34, 60][level];
  const group = new THREE.Group(); group.name = 'city'; ctx.scene.add(group);
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), wait = new Map(); let serial = 0, busy = 0, gone = false;
  const ask = q => new Promise((ok, no) => { q.key = ++serial; wait.set(q.key, [ok, no]); worker.postMessage(q); }); worker.postMessage({ base: document.baseURI }); worker.onmessage = ({ data }) => { const w = wait.get(data.key); wait.delete(data.key); if (w) data.error ? w[1](new Error(data.error)) : w[0](data); }; worker.onerror = e => console.error('city worker', e.message);
  const [mat, plan, index] = await Promise.all([cityMaterial(ctx), ask({ kind: 'plan' }), ctx.loadMap('index')]); (ctx.materials ??= {}).city = mat; const S = index.chunkSize ?? 256;
  const trees = new Trees(group, mat, toGeometry, TREE), done = [], stats = { build: 0, upload: 0, worst: 0, cells: 0 };
  // what may be shown, and what is
  const cells = plan.cells.map(id => { const [i, j] = id.split('_').map(Number); return { id, x: (i + .5) * CELL, z: (j + .5) * CELL, lod: [null, null], busy: [0, 0], show: -1 }; }), chunks = plan.chunks.map(id => { const [i, j] = id.split('_').map(Number); return { id, x: (i + .5) * S, z: (j + .5) * S, mesh: null, busy: 0 }; });
  const box = (c, half, p) => Math.hypot(Math.max(0, Math.abs(p.x - c.x) - half), Math.max(0, Math.abs(p.z - c.z) - half));
  const feed = new Feed(ctx.renderer), MOVING = 320e3, STANDING = 3e6; // bytes for the card in one frame
  const make = d => { if (!d.g) return new THREE.Object3D(); const m = new THREE.Mesh(feed.geometry(d.g), mat);  m.position.set(...d.at); m.castShadow = m.receiveShadow = true; const { cast, mid } = d.g; m.userData.fine = true; m.onBeforeShadow = (r, o, c, light) => { m.geometry.setDrawRange(0, outside(m.geometry.boundingBox, m.position, light) ? 0 : cast); }; m.onAfterShadow = () => { m.geometry.setDrawRange(0, m.userData.fine ? Infinity : mid); };
    let sent = false; m.onBeforeRender = (r, s, camera) => { if (!sent) { sent = true; feed.free(m.geometry); } if (outside(m.geometry.boundingBox, m.position, camera)) m.geometry.setDrawRange(0, 0); else if (camera.name === 'rear') m.geometry.setDrawRange(0, mid); }; m.onAfterRender = m.onAfterShadow; // the bike's small mirrors need no small parts
    m.userData.detail = on => { if (m.userData.fine !== on) { m.userData.fine = on; m.geometry.setDrawRange(0, on ? Infinity : mid); } }; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); m.visible = false; return m; };
  // near cells: the solid parts once more, before everything else, depth only
  const first = depthFirst(mat), FIRST = 6; ctx.camera.layers.enable(FIRST);
  const early = (m, n) => { const g = feed.share(m.geometry, ['position', 'aux']); g.setDrawRange(0, n); const e = new THREE.Mesh(g, first); e.name = 'depth first'; e.renderOrder = -10; e.layers.set(FIRST); e.matrixAutoUpdate = false; e.onBeforeRender = (r, s, camera) => { g.setDrawRange(0, outside(g.boundingBox, m.position, camera) ? 0 : n); }; m.add(e); m.updateMatrixWorld(true); };
  const drop = m => { if (!m) return; m.removeFromParent(); for (const c of m.children) c.geometry?.dispose(); if (m.geometry) feed.drop(m.geometry); };
  const send = (q, then) => { busy++; ask(q).then(d => { busy--; if (!gone) done.push([d, then]); }, e => { busy--; console.error(e); }); };
  let last = new THREE.Vector3(1e9, 0, 0), tick = 0, changed = true; const ahead = new THREE.Vector3(), dir = new THREE.Vector3(0, 0, -1), prev = new THREE.Vector3(1e9, 0, 0);

  function wants(p) { // the most useful missing piece first
    if (busy > 1 || done.length > 3) return; let best = null, bs = 1e9; const fwd = (c) => { const dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz) || 1; return 1.25 - .35 * (dx * dir.x + dz * dir.z) / l; };
    for (const c of cells) { const d = box(c, CELL / 2, p), k = d * fwd(c); if (d < NEAR + 22 && !c.lod[0] && !c.busy[0] && k < bs) { bs = k; best = [c, 0]; } if (d < view && !c.lod[1] && !c.busy[1] && k + 40 < bs) { bs = k + 40; best = [c, 1]; } }
    for (const c of chunks) { const d = box(c, S / 2, p), k = d * fwd(c) * 1.1 + 90; if (d < view * 1.25 && !c.mesh && !c.busy && k < bs) { bs = k; best = [c, 2]; } }
    if (!best) return; const [c, l] = best;
    if (l === 2) { c.busy = 1; send({ kind: 'far', id: c.id }, d => { c.busy = 0; c.mesh = make(d); c.mesh.visible = true; c.mesh.userData.kind = 'far'; group.add(c.mesh); }); }
    else { c.busy[l] = 1; send({ kind: 'cell', id: c.id, lod: l }, d => { c.busy[l] = 0; c.lod[l] = make(d); c.lod[l].userData.kind = l ? 'mid' : 'near'; if (!l && d.g) early(c.lod[l], d.g.cast); if (d.verge?.length) ctx.lake?.plants.set('verge ' + c.id, d.verge); if (l) ctx.pools?.set('city ' + c.id, d.lights); group.add(c.lod[l]); if (l === 1 || !c.trees) { c.trees = d.trees; trees.set(c.id, d.trees); life?.set(c.id, d.people); } stats.build = Math.max(stats.build, d.ms); }); }
  }
  function sort(p) {
    for (const c of cells) { const d = box(c, CELL / 2, p), near = d < NEAR + (c.show === 0 ? 10 : 0); const s = near && c.lod[0] ? 0 : c.lod[1] ? 1 : c.lod[0] ? 0 : -1; c.show = s; for (const l of [0, 1]) if (c.lod[l]) c.lod[l].visible = s === l; if (s === 0) { c.lod[0].userData.detail?.(d < FINE); for (const e of c.lod[0].children) e.visible = d < WALLS; }
      if (c.lod[0] && d > NEAR + 34) { drop(c.lod[0]); c.lod[0] = null; } if (c.lod[1] && d > view + 180) { drop(c.lod[1]); c.lod[1] = null; c.trees = null; ctx.pools?.set('city ' + c.id, null); trees.set(c.id, null); life?.set(c.id, null); ctx.lake?.plants.set('verge ' + c.id, null); } }
    for (const c of chunks) if (c.mesh && box(c, S / 2, p) > view * 1.25 + 260) { drop(c.mesh); c.mesh = null; }
  }
  const cable = wireMaterial(ctx), lines = (await ask({ kind: 'wires' })).list.map(d => { const m = new THREE.Mesh(toGeometry(d.g), cable); m.position.set(...d.at); m.name = 'wires'; m.userData.kind = 'wires'; m.renderOrder = 2; m.geometry.boundingSphere.radius += 2; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m); return m; }), size = new THREE.Vector2();
  const marks = await createLandmarks(ctx, group, plan.landmarks, view, feed);
  const api = {
    landmarks: plan.landmarks,
    group, stats, material: mat, trees,
    update(pos, dt = .016, fwd) {
      const t0 = performance.now(), moving = prev.distanceToSquared(pos) > 1e-5; if (fwd) { ahead.set(fwd.x, 0, fwd.z).normalize(); if (prev.distanceToSquared(pos) > 100) dir.copy(ahead); else dir.lerp(ahead, .2).normalize(); } else if (prev.x < 1e8) { ahead.subVectors(pos, prev); ahead.y = 0; if (ahead.lengthSq() > 1e-4 && ahead.lengthSq() < 100) dir.lerp(ahead.normalize(), .1).normalize(); } prev.copy(pos); if (!ctx.uniforms?.time) mat.userData.uniforms.uTime.value += dt;
      const next = done[0], there = next && (!next[0].g || feed.step(next[0].g, moving ? MOVING : STANDING)); if (there) { done.shift(); next[1](next[0]); changed = true; sort(pos); } // at most one new piece per frame
      else if (++tick % 6 === 0 || last.distanceToSquared(pos) > 64) { last.copy(pos); sort(pos); } wants(pos); trees.update(pos, view, api.look ?? dir, api.look ? null : ctx.sunRig); life?.update(pos, dt, api.look ?? dir); marks.update(pos, next ? 0 : moving ? MOVING : STANDING); cable.userData.uniforms.uPx.value = 2 / (ctx.camera.projectionMatrix.elements[5] * (ctx.post?.h ?? ctx.renderer.getDrawingBufferSize(size).y)); for (const m of lines) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x + m.position.x - pos.x, s.center.z + m.position.z - pos.z) < s.radius + Math.min(view, 620); }
      const t = performance.now() - t0; stats.upload = t; stats.worst = Math.max(stats.worst, t); const c = changed; changed = false; return c;
    },
    /** while a mirror of the bike is drawn: all blocks but the one the rider is in, in their simpler form */
    rear(on) { for (const c of cells) if (c.show === 0 && c.lod[0] && c.lod[1] && (!on || box(c, CELL / 2, prev) > 0)) { c.lod[0].visible = !on; c.lod[1].visible = on; } },
    /** true when everything near and the view in front is there */
    ready(pos) { return !done.length && marks.ready(pos) && cells.every(c => { const d = box(c, CELL / 2, pos); return (d > NEAR || c.lod[0]) && (d > Math.min(view, 420) || c.lod[1]); }) && chunks.every(c => box(c, S / 2, pos) > 380 || c.mesh); },
    dispose() { gone = true; worker.terminate(); feed.dispose(); for (const c of cells) c.lod.forEach(drop); for (const c of chunks) drop(c.mesh); trees.dispose(); for (const m of lines) drop(m); cable.dispose(); first.dispose(); for (const c of cells) ctx.pools?.set('city ' + c.id, null); life?.dispose(); marks.dispose(); group.removeFromParent(); const u = mat.userData.uniforms; for (const k of ['uWalls', 'uBumps', 'uSigns']) u[k].value.dispose(); mat.dispose(); },
  };
  let life = null; try { const { createLife } = await import('./life.js'); if (!ctx.route) { const { buildRoute } = await import('../core/route.js'); ctx.route = buildRoute(await ctx.loadMap('route')); } life = await createLife(ctx, group, mat, toGeometry, plan.strips); api.life = life; group.userData.peopleNear = life.near; } catch (e) { console.error('city life', e); }
  return api;
}
