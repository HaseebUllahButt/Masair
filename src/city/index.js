// The city round the rider: near cells in full detail, further cells without the small parts, far blocks behind.
import { retryImport } from '../core/retry-import.js';
import { CELL as TOWN } from '../town/net.js';
import { ROAD, hidden, keyOf, KEEP } from '../town/sees.js';
import { Unseen } from '../town/unseen.js';
import { Desk, FIRST_R, SECOND, NEAR as NEARS, NEXT } from './desk.js';
import * as THREE from 'three';
import { cityMaterial, wireMaterial, depthFirst, toGeometry } from './material.js';
export { wallPictures } from './material.js';
import { Feed } from './feed.js';
import { Trees } from './trees.js';
import { leafCards } from './leaf.js';
import { Parked } from './parked.js';
import { Bikes } from './bikes.js';
import { CELL } from './sizes.js';
import { FAR_SMALL, FAR_FINE, SLIM } from './mesh.js';
import { createLandmarks } from './landmarks.js';
import { createSpots } from './spots.js';
import { Steam } from './steam.js';
import { still } from '../core/still.js';

/** three.js asks this before each draw, for the eye, the mirrors and the shadow maps. The box is tighter than the ball it tests by itself, and a block that is outside costs nothing more */
function boxed(m, g, at, more = 0) { const b = g.boundingBox.clone().translate(at).expandByScalar(more); m.intersectsFrustum = f => f.intersectsBox(b); }

export async function createCity(ctx) {
  const Q = ctx.quality ?? {}, view = Q.view ?? 900, level = Q.level ?? 2, NEAR = NEARS[level], TREE = [24, 32, 40, 60][level], FINE = [15, 28, 34, 60][level], WALLS = [0, 1, 34, 60][level];
  const group = new THREE.Group(); group.name = 'city'; ctx.scene.add(group); still(group);
  const desk = ctx.desk ?? new Desk(), { worker } = desk; let busy = 0, gone = false; if (!desk.first) desk.low(level === 0);
  let begun = false; ctx.started?.then(() => setTimeout(() => { begun = true; }, 4000)); // blocks asked for until then belong to the start
  const ask = q => { q.keep = !begun && ctx.keepFirst; return desk.ask(q); };
  // A ride plans the road in round windows: a small one at the start, wider ones on the way. A test with ?whole (no startPos) gets the whole road at once
  const P0 = ctx.startPos, NEXT_R = view * 1.25 + 100, windows = P0 && [desk.window ?? { x: P0.x, z: P0.z, r: FIRST_R }];
  const [mat, { shapes }, plan, index] = await Promise.all([cityMaterial(ctx), desk.trees, desk.first ?? ask(P0 ? { kind: 'window', ...windows[0] } : { kind: 'plan' }), ctx.loadMap('index')]); (ctx.materials ??= {}).city = mat; const { sheets } = mat.userData; const S = index.chunkSize ?? 256;
  const leaves = leafCards(ctx, mat, TREE); ctx.shaders?.soon(leaves, 'many'); await leaves.userData.ready;
  const trees = new Trees(group, mat, toGeometry, TREE, shapes, leaves, level === 0), parked = new Parked(ctx, group, level), bikes = new Bikes(group, mat, toGeometry, level), done = [], stats = { build: 0, upload: 0, worst: 0, cells: 0 };
  // what may be shown, and what is
  const cells = [], chunks = [], unplanned = new Map(windows ? index.chunks.map(id => { const [i, j] = id.split('_').map(Number); return [id, { x: (i + .5) * S, z: (j + .5) * S }]; }) : []), known = p => { for (const id of p.cells) { const [i, j] = id.split('_').map(Number); cells.push({ id, x: (i + .5) * CELL, z: (j + .5) * CELL, lod: [null, null], busy: [0, 0], show: -1 }); } for (const id of p.chunks) { const [i, j] = id.split('_').map(Number); unplanned.delete(id); chunks.push({ id, x: (i + .5) * S, z: (j + .5) * S, mesh: null, busy: 0 }); } }; known(plan);
  const box = (c, half, p) => { let x = Math.abs(p.x - c.x) - half, z = Math.abs(p.z - c.z) - half; if (x < 0) x = 0; if (z < 0) z = 0; return Math.sqrt(x * x + z * z); };
  const feed = new Feed(ctx.renderer), MOVING = 320e3, STANDING = 3e6; // bytes for the card in one frame
  const make = d => {
    if (!d.g) return new THREE.Object3D(); const m = new THREE.Mesh(feed.geometry(d.g), mat), u = m.userData, { cast, mid, plants, all = Infinity, slim } = d.g; m.position.set(...d.at); m.castShadow = m.receiveShadow = true; if (plants) { u.plants = plants; trees.beds.add(m); } u.fine = true; let far = null; // far: one of the short lists [from, solid, all], see SLIM
    const range = (a, n) => m.geometry.setDrawRange(a, n), show = () => { if (far) range(far[0], far[2]); else range(0, u.fine ? all : mid); }; boxed(m, m.geometry, m.position); show(); m.onBeforeShadow = () => { if (far) range(far[0], far[1]); else range(0, cast); }; m.onAfterShadow = show;
    let sent = false; m.onBeforeRender = (r, s, camera) => { if (!sent) { sent = true; feed.free(m.geometry); } if (camera.name === 'rear' && !far) range(0, mid); }; m.onAfterRender = show; // the bike's small mirrors need no small parts
    u.detail = (on, d = 0) => { const i = slim ? SLIM.findLastIndex(q => d >= q[0]) : -1, f = i < 0 ? null : slim[i] ?? null; if (u.fine !== on || f !== far) { u.fine = on; far = f; show(); } }; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); m.visible = false; return m; };
  // near cells: the solid parts once more, before everything else, depth only
  const first = depthFirst(mat), FIRST = 6; ctx.camera.layers.enable(FIRST);
  const early = (m, n) => { const g = feed.share(m.geometry, ['position', 'aux']); g.setDrawRange(0, n); const e = new THREE.Mesh(g, first); e.name = 'depth first'; e.renderOrder = -10; e.layers.set(FIRST); e.matrixAutoUpdate = false; boxed(e, g, m.position); m.add(e); m.updateMatrixWorld(true); };
  const drop = m => { if (!m) return; trees.beds.delete(m); m.removeFromParent(); for (const c of m.children) c.geometry?.dispose(); if (m.geometry) feed.drop(m.geometry); };
  const verges = ctx.verges = new Map(), verge = (id, list) => { list ? verges.set('verge ' + id, list) : verges.delete('verge ' + id); ctx.lake?.plants.set('verge ' + id, list); }; // the lake draws them, also those that were here before it
  // pieces with a sign that is not on the small sheets of the first start. Ride waits for the whole sheets when one stands near
  const odd = [], strange = (q, [x, , z]) => { const half = q.kind === 'cell' ? CELL / 2 : q.kind === 'far' ? S / 2 : 30, c = q.kind === 'place' ? 0 : half; odd.push({ x: x + c, z: z + c, half }); }, blank = (p, r) => { if (sheets.full || !odd.some(c => box(c, c.half, p) <= r)) return false; sheets.load(); return true; };
  const lost = new Map(), send = (q, then, again) => { busy++; ask(q).then(d => { busy--; if (!gone) done.push([d, then]); if (!sheets.has(d.signs)) strange(q, d.at); }, e => { busy--; console.error(e); const k = q.kind + q.id + q.lod, n = (lost.get(k) ?? 0) + 1; lost.set(k, n); if (n < 20) setTimeout(() => { again?.(); full.x = 1e9; }, 2000); }); }; // a lost download: again in 2 s
  const spots = plan.spots?.length ? createSpots(ctx, group, plan.spots, view, level, { make, send, drop }) : null, steam = new Steam(ctx, group, (plan.spots ?? []).flatMap(l => l.steam ?? []));
  let last = new THREE.Vector3(1e9, 0, 0), tick = 0, changed = true; const ahead = new THREE.Vector3(), dir = new THREE.Vector3(0, 0, -1), prev = new THREE.Vector3(1e9, 0, 0);

  const full = new THREE.Vector3(1e9, 0, 0); // nothing was missing when the rider was here. Forgotten when a piece goes, or a return to the very same spot would find no houses
  // some blocks are fuller by night: `late` has the bikes, cars and people that come when the lamps are on. whole, close: the lists of such a block, kept for the change
  let dark = (ctx.time?.lamps ?? 0) > .5; const both = (a, b) => { if (!dark || !b?.length) return a; const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  const stand = (c, d) => { c.whole = d.late ? { people: d.people, parked: d.parked, late: d.late } : null; life?.set(c.id, both(d.people, d.late?.people)); parked.set(c.id, both(d.parked, d.late?.parked)); };
  const park = (c, d) => { c.close = d.late ? { parked: d.parked, bikes: d.bikes, late: d.late } : null; const cars = d.parked && both(d.parked, d.late?.parked); c.bikes = d.bikes && both(d.bikes, d.late?.bikes); drop(c.walls); c.walls = null; if (cars?.length || c.bikes?.length) group.add(c.walls = parked.walls(cars, c.bikes)); };
  const lampsTurn = () => { if ((ctx.time?.lamps ?? 0) > .5 === dark) return false; dark = !dark; let n = 0; for (const c of cells) { if (c.whole) { stand(c, c.whole); n++; } if (c.close) { park(c, c.close); n++; } } bikes.dirty = true; return n > 0; };
  function wants(p, most = 1) { // the most useful missing piece first. most: so many questions may be open besides
    if (busy > most || done.length > most + 2 || full.distanceToSquared(p) < 9) return; let best = null, bs = 1e9; const fwd = (c) => { const dx = c.x - p.x, dz = c.z - p.z, l = Math.sqrt(dx * dx + dz * dz) || 1; return 1.25 - .35 * (dx * dir.x + dz * dir.z) / l; };
    for (const c of cells) { const d = box(c, CELL / 2, p); if (d >= view) continue; const fine = d < NEAR + NEXT && !c.lod[0] && !c.busy[0], plain = !c.lod[1] && !c.busy[1]; if (!fine && !plain) continue; const k = d * fwd(c); if (fine && k < bs) { bs = k; best = [c, 0]; } if (plain && k + 40 < bs) { bs = k + 40; best = [c, 1]; } }
    for (const c of chunks) { if (c.mesh || c.busy) continue; const d = box(c, S / 2, p); if (d >= view * 1.25) continue; const k = d * fwd(c) * 1.1 + 90; if (k < bs) { bs = k; best = [c, 2]; } }
    const s = spots?.want(p, fwd, started || !plan.given ? 1e9 : ctx.startReach + ctx.startAhead); if (s && s.k < bs) return s.go(); /* places farther than Ride waits for come with the code that plans, after the start */ if (!best) { if (!busy) full.copy(p); return; } const [c, l] = best;
    if (l === 2) { c.busy = 1; send({ kind: 'far', id: c.id }, d => { c.busy = 0; c.mesh = make(d); c.mesh.visible = true; c.mesh.userData.kind = 'far'; group.add(c.mesh); }, () => { c.busy = 0; }); }
    else { c.busy[l] = 1; send({ kind: 'cell', id: c.id, lod: l }, d => { c.busy[l] = 0; c.lod[l] = make(d); c.lod[l].userData.kind = l ? 'mid' : 'near'; if (!l && d.g && WALLS) early(c.lod[l], d.g.cast); if (d.verge?.length) verge(c.id, d.verge); if (l) ctx.pools?.set('city ' + c.id, d.lights); group.add(c.lod[l]); if (l === 1 || !c.trees) { c.trees = d.trees; trees.set(c.id, d.trees); stand(c, d); } if (!l) park(c, d); stats.build = Math.max(stats.build, d.ms); }, () => { c.busy[l] = 0; }); }
  }
  // blocks that no one can see from this place in the town (town/sees.js) are not drawn. In a lane the full form also ends earlier
  let sees = null, asked = false, square = '', hides = null; const [low, up] = ctx.route?.north ? ROAD.map(s => ctx.route.north.at(s)).sort((a, b) => a.z - b.z) : [], soon = p => !!low && p.z > low.z - 400 && p.z < up.z + 400 && p.x > Math.min(low.x, up.x) - 400 && p.x < Math.max(low.x, up.x) + 400; /* the list comes before the rider needs it */
  const lookAt = p => { if (!sees) { if (!asked && (ctx.town?.net?.near(p.x, p.z).length || soon(p))) { asked = true; ctx.loadMap('town/life/sees').then(o => { sees = o; square = ''; }, () => { setTimeout(() => { asked = false; }, 5000); }); } return; } const k = keyOf(p.x, p.z); if (k !== square) { square = k; hides = hidden(sees, p.x, p.z); } };
  const unseen = new Unseen(ctx.scene, group);
  function sort(p) {
    bikes.dirty = true; spots?.sort(p); lookAt(p); const lane = !!hides?.lane; api.life?.tight?.(lane); api.life?.hide?.(api.hide && hides?.flat || null); unseen.mark(api.hide ? hides : null);
    for (const c of cells) { const d = box(c, CELL / 2, p), near = d < NEAR * (lane ? .56 : 1) + (c.show === 0 ? 8 : 0); const out = !!hides && api.hide && d > 0 && hides(c.x, c.z), s = near && c.lod[0] && !(out && c.lod[1]) ? 0 : c.lod[1] ? 1 : c.lod[0] ? 0 : -1; c.show = s; c.hid = out && d > KEEP; /* close by, a block that nobody sees stays in its simple form and only throws its shadow */ for (const l of [0, 1]) if (c.lod[l]) { const m = c.lod[l]; m.visible = s === l && !c.hid; if (m.unseen !== out) { m.unseen = out; for (const e of m.children) e.unseen = out; } } if (s === 0) { c.lod[0].userData.detail?.(d < FINE * (lane ? .62 : 1)); for (const e of c.lod[0].children) e.visible = d < WALLS; } else if (s === 1) c.lod[1].userData.detail?.(d < (level ? FAR_FINE : FAR_SMALL), d);
      if (c.lod[0] && d > NEAR + 34 && /* also in a lane: wants() asks for all within NEAR + NEXT, and what goes earlier would be asked for again and again */ (c.lod[1] || d > view)) { drop(c.lod[0]); drop(c.walls); c.lod[0] = c.walls = c.bikes = c.close = null; } if (c.lod[1] && d > view + 180) { full.x = 1e9; drop(c.lod[1]); c.lod[1] = null; c.trees = c.whole = null; ctx.pools?.set('city ' + c.id, null); trees.set(c.id, null); life?.set(c.id, null); parked.set(c.id, null); verge(c.id, null); } }
    for (const c of chunks) if (c.mesh && box(c, S / 2, p) > view * 1.25 + 260) { drop(c.mesh); c.mesh = null; }
  }
  const cable = wireMaterial(ctx), hang = d => { const m = new THREE.Mesh(toGeometry(d.g), cable); m.position.set(...d.at); m.name = 'wires'; m.userData.kind = 'wires'; m.renderOrder = 2; boxed(m, m.geometry, m.position, 2); m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m); return m; }, lines = (plan.wires ?? (await ask({ kind: 'wires' })).list).map(hang), size = new THREE.Vector2();
  // the windows still to come: places of the road that no window holds yet. Only what lies within AHEAD of the rider is planned
  const AHEAD = 3000, NEARBY = view + 300, FAST = .03, open = []; /* FAST: metres in a millisecond, 108 km/h */ let planning = false, failed = 0, short = false, started = !ctx.started, cost = (plan.cost ?? 0) * 2.5; /* ms for one more plan on this computer: a later window is wider than the first */ ctx.started?.then(() => { started = true; full.x = 1e9; });
  const cover = w => { for (let i = open.length - 1; i >= 0; i--) if (Math.hypot(open[i][0] - w.x, open[i][1] - w.z) < w.r * .9) open.splice(i, 1); };
  if (windows) { const q = {}; for (const Q of [ctx.route.north, ctx.route.south]) for (let s = 0; s < Q.length; s += 60) { Q.at(s, q); open.push([q.x, q.z]); } for (const n of ctx.town?.net.index.cells ?? []) { const [i, j] = n.split('_'); open.push([(+i + .5) * TOWN, (+j + .5) * TOWN, NEARBY]); } cover(windows[0]); } // the squares of the town streets, planned only when the rider comes near
  const gap = p => { let b = 1e9; for (const o of open) b = Math.min(b, Math.hypot(o[0] - p.x, o[1] - p.z)); return b; }; // metres to the nearest place without a plan
  // the plan after the first one comes with the game too, when the ride begins where every new ride begins
  const from = ctx.route?.loop && ctx.route.toLoop('north', 160), at2 = windows && from != null ? ctx.route.loop.at(from + SECOND.on, {}) : null, second = at2 && { x: at2.x, z: at2.z, r: SECOND.r, first: 2 }, there = second && Math.hypot(ctx.route.loop.at(from, {}).x - P0.x, ctx.route.loop.at(from, {}).z - P0.z) < 20;
  // Finish the same plan before adding another window. No cell is placed twice.
  let sides = !!plan.split, sidesNow = null; // sidesNow: fetches them before Ride
  if (sides) {
    const finish = () => ask({ kind:'sides' }).then(d => {
      if (gone) return;
      known(d); lines.push(...d.wires.map(hang)); full.x = 1e9;
      sides = false; changed = true;
    }, e => { console.warn(e); if (!gone) setTimeout(finish, 2000); });
    if (ctx.startScreen && ctx.started) { sidesNow = () => { sidesNow = null; finish(); }; ctx.started.then(() => sidesNow?.()); } else finish();
  }
  // Before Ride only the plans that Ride waits for: round the bike, and round the place in front of it. Only the first two plans come
  // with the game. One more takes a slow computer a minute, and all houses of the start would wait behind it
  let loads = !!ctx.startReach; const spot = () => ctx.startSpot, awaited = (o, d) => !loads || d < ctx.startReach || !!spot() && Math.hypot(o[0] - spot().x, o[1] - spot().z) < ctx.startReach;
  function more(p, now = false) {
    if (sides) { if (sidesNow && loads && spot() && gap(spot()) < ctx.startReach) sidesNow(); return; } // or Ride waits for this plan, the plan for the sides, and the sides for Ride
    if (planning || !open.length) return; let best = null, bs = 1e9, bd = 1e9; for (const o of open) { const dx = o[0] - p.x, dz = o[1] - p.z, d = Math.hypot(dx, dz) || 1, k = d * (1.25 - .35 * (dx * dir.x + dz * dir.z) / d); if (d < Math.min(o[2] ?? AHEAD, started || now ? AHEAD : 300 + ctx.startAhead) && (started || now || awaited(o, d)) && k < bs) { bs = k; bd = d; best = o; } }
    const safe = Math.min(view - 20, 300 + cost * FAST); if (best && bd > safe && !now) for (const c of cells) if (!c.lod[0] && !c.lod[1] && box(c, CELL / 2, p) < safe) return; // while the worker plans, it builds no houses: those the rider reaches in that time come first
    if (!best || bd > view + 250 && !now && (busy || done.length)) return; // blocks for the view come first, unless the plan itself is close to its end
    planning = true; const w = second && !windows.includes(second) && Math.hypot(best[0] - second.x, best[1] - second.z) < second.r * .9 ? second : { x: best[0], z: best[1], r: NEXT_R }; ask({ kind: 'window', ...w }).then(d => { planning = short = false; if (gone) return; cost = w.cost = d.cost; windows.push(w); cover(w); known(d); full.x = 1e9; lines.push(...d.wires.map(hang)); changed = true; }, e => { console.error(e); setTimeout(() => { planning = false; if (++failed > 20) cover(w); }, 2000); }); // a lost download: the same plan again in 2 s
  }
  const wait = there && plan.given ? cost / 5 : cost; // a ready plan takes a fifth of the time and less
  ctx.startAhead = Math.max(40, Math.min(view - 310, 10 + 2.5 * (wait / 1000) ** 2, 10 + 24 * wait / 1000)); // metres that a rider at full throttle covers before the next plan is there. So far in front of the bike all must stand too before Ride
  const marks = await createLandmarks(ctx, group, plan.landmarks, view, feed, trees.beds);
  const api = {
    windows, hide: true, // hide: a test may show the hidden blocks
    /** the start gets no further: nothing waits for Ride any more */
    unstick() { if (busy || planning || done.length) return false; sidesNow?.(); started = short = true; full.x = 1e9; return true; }, // false: the worker is only slow
    /** the first place stands. While the last shaders are made the worker has time: it plans the next stretch, before Ride is there.
     *  When the first plan came with the game, the code that plans is not here yet: it comes when Ride is shown */
    goOn(p, shown = false) { if (shown) loads = false; if (windows && (shown || !plan.given)) more(p, true); },
    /** Ride is shown: the rest of the signs may come */
    allSigns() { return sheets.load(); },
    landmarks: plan.landmarks, spots,
    group, stats, material: mat, trees,
    /** ms: at the start, pieces are taken up for so long at once */
    update(pos, dt = .016, fwd, ms = 0) {
      sheets.step(); if (lampsTurn()) changed = true; const t0 = performance.now(), moving = prev.distanceToSquared(pos) > 1e-5; if (fwd) { ahead.set(fwd.x, 0, fwd.z).normalize(); if (prev.distanceToSquared(pos) > 100) dir.copy(ahead); else dir.lerp(ahead, .2).normalize(); } else if (prev.x < 1e8) { ahead.subVectors(pos, prev); ahead.y = 0; if (ahead.lengthSq() > 1e-4 && ahead.lengthSq() < 100) dir.lerp(ahead.normalize(), .1).normalize(); } prev.copy(pos); if (!ctx.uniforms?.time) mat.userData.uniforms.uTime.value += dt;
      const next = done[0], there = next && (!next[0].g || feed.step(next[0].g, moving ? ctx.room?.fits(3) === false ? MOVING / 4 : MOVING : STANDING)); if (there) { done.shift(); next[1](next[0]); changed = true; for (let d; ms && (d = done[0]) && performance.now() - t0 < ms && (!d[0].g || feed.step(d[0].g, STANDING)); ) { done.shift(); d[1](d[0]); } sort(pos); } // in the ride at most one new piece per frame
      else if (last.distanceToSquared(pos) > 4 || ++tick % 60 === 0) { last.copy(pos); sort(pos); if (windows) more(pos, short); } else if (windows && tick % 6 === 0) more(pos, short); if (ms) for (let i = busy; i < 8; i++) wants(pos, 7); else wants(pos); if (parked.update(pos)) changed = true; steam.update(pos, dt); bikes.update(pos, api.look ?? dir, cells); trees.update(pos, view, api.look ?? dir, api.look ? null : ctx.sunRig); life?.update(pos, dt, api.look ?? dir); marks.update(pos, next ? 0 : moving ? MOVING : STANDING); cable.userData.uniforms.uPx.value = 2 / (ctx.camera.projectionMatrix.elements[5] * (ctx.post?.h ?? ctx.renderer.getDrawingBufferSize(size).y)); if (api.wired !== lines.length || tick % 6 === 1) { api.wired = lines.length; for (const m of lines) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x + m.position.x - pos.x, s.center.z + m.position.z - pos.z) < s.radius + Math.min(view, level ? 620 : 170); } }
      const t = performance.now() - t0; stats.upload = t; stats.worst = Math.max(stats.worst, t); const c = changed; changed = false; return c;
    },
    /** while a mirror of the bike is drawn: all blocks but the one the rider is in, in their simpler form */
    rear(on) { for (const c of cells) if (c.show === 0 && !c.hid && c.lod[0] && c.lod[1] && (!on || box(c, CELL / 2, prev) > 0)) { c.lod[0].visible = !on; c.lod[1].visible = on; } },
    /** for scenery that another worker builds (docs/CITY.md, "Blocks from another worker"). It chooses the forms and shows them; sending, drawing, trees, people and parked vehicles are shared */
    guest: {
      take(d, then) { done.push([d, () => { const m = make(d); m.userData.kind = 'guest'; m.userData.lod = d.lod ?? 0; m.userData.firm = d.g?.firm; /* triangles that stop a bike; the leaves come after them */ group.add(m); then(m); }]); if (!sheets.has(d.signs ?? [])) strange({ kind: 'cell' }, d.at); }, drop,
      fill(id, d) { id = 'guest ' + id; trees.set(id, d?.trees ?? null); life?.set(id, d?.people ?? null); parked.set(id, d?.parked ?? null); ctx.pools?.set('city ' + id, d?.lights ?? null); },
      walls: d => { const w = parked.walls(d.parked ?? [], d.bikes); group.add(w); return w; },
    },
    /** kinds of vehicles that stand parked within r metres and have no shape yet */
    missing: (pos, r) => parked.missing(pos, r),
    /** is there a plan, and every house in some form, everywhere within r metres? */
    lacks(pos, r) { // the first thing that is missing within r metres, by name
      if (windows && gap(pos) < r) return `plan at ${gap(pos) | 0} m`; if (!loads) /* a far block beside the road that no plan holds yet: Ride does not wait for it */ for (const c of unplanned.values()) if (box(c, S / 2, pos) <= r) { short = true; return `a block without a plan at ${box(c, S / 2, pos) | 0} m`; } const c = cells.find(c => !c.lod[0] && !c.lod[1] && box(c, CELL / 2, pos) <= r) ?? chunks.find(c => !c.mesh && box(c, S / 2, pos) <= r);
      return c ? `${c.lod ? 'houses' : 'far houses'} at ${box(c, (c.lod ? CELL : S) / 2, pos) | 0} m` : !marks.ready(pos, r) ? 'landmark ' + marks.lacks(pos, r) : spots && !spots.whole(pos, r) ? 'a place' : ''; },
    whole(pos, r) { return !api.lacks(pos, r); },
    /** true when everything near and the view in front is there */
    /** is the plan of this place still to come? A test that jumps far waits for it */
    planned: pos => !windows || gap(pos) >= Math.min(view, 420),
    ready(pos, reach = 0) { // reach: only this many metres count (the start). Without it: all that a picture of this place needs
      const R = reach || Math.min(view, 420); return (!sides || !!reach && ctx.startScreen) && !(windows && gap(pos) < R) && (reach || !done.length) && marks.ready(pos, reach || view) && (spots?.ready(pos, R) ?? true) && !blank(pos, Math.min(R, 300)) && cells.every(c => { const d = box(c, CELL / 2, pos); return (d > NEAR || c.lod[0]) && (d > R || c.lod[1]); }) && chunks.every(c => box(c, S / 2, pos) > (reach || 380) || c.mesh); },
    dispose() { gone = true; worker.terminate(); feed.dispose(); for (const c of cells) c.lod.forEach(drop); for (const c of chunks) drop(c.mesh); trees.dispose(); parked.dispose(); bikes.dispose(); steam.dispose(); for (const m of lines) drop(m); cable.dispose(); first.dispose(); for (const c of cells) ctx.pools?.set('city ' + c.id, null); life?.dispose(); marks.dispose(); spots?.dispose(); group.removeFromParent(); const u = mat.userData.uniforms; for (const k of ['uWalls', 'uBumps', 'uSigns']) u[k].value.dispose(); mat.dispose(); },
  };
  let life = null; try { const { createLife } = await retryImport(() => import('./life.js')); if (!ctx.route) { const { buildRoute } = await retryImport(() => import('../core/route.js')); ctx.route = buildRoute(await ctx.loadMap('route')); } life = await createLife(ctx, group, mat, toGeometry, plan.strips); api.life = life; group.userData.peopleNear = life.near; } catch (e) { console.error('city life', e); if (/import/.test(e?.message)) globalThis.rideLoad?.fail(); }
  return api;
}
