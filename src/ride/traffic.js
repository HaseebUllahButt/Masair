// The traffic of the ride. drivers.js decides who drives where, fleet.js draws them; this file joins the two
// with the rider: where every vehicle is between two steps, its lamps and shadow, close passes (flow.js) and
// touches and falls (crash.js). Drivers think 40 times a second, the bike moves 120 times.
import * as THREE from 'three';
import { clamp } from './handling.js';
import { patch } from '../core/pictures.js';
import { simple } from '../look/simple.js';
import { Crash } from './crash.js';
import { POSTS, Shape, Solid } from './solids.js';
import { Drivers, KINDS, LEVELS, busStops, lanesOf } from './drivers.js';
import { Fleet, fleetModels, prepareKind, unpackCars, unpackGrid } from './fleet.js';
import { crossingCount, Crossing } from './iqbal.js';
import { Locals } from '../town/traffic.js';
import { Flow } from './flow.js';
import { buildEnds } from './ends.js';

const H = 1 / 40, NONE = [], KEY = 'pindi-traffic';
/** the name of a level as it stands in our own lists. A name from the address or the store is another text for the browser: with that one it works out LEVELS[name] slowly each time */
const levelOf = l => Object.keys(LEVELS).find(k => k === l);

export async function createTraffic(ctx, { ride, route }) {
  const M = ctx.models ?? {}, group = new THREE.Group(); group.name = 'traffic'; ctx.scene.add(group);
  const roads = lanesOf(route), all = Object.keys(KINDS).filter(id => M[id]);
  const sourceCars=await ctx.cars, later = sourceCars && ctx.carsLater; ctx.later = !!later;
  if(sourceCars)ctx.prepared=unpackCars(sourceCars);
  const ids = later ? all.filter(id => ctx.prepared.has(id)) : all; // the others follow: more()
  // The city supplies the walls for parked vehicles. Only their graphics join the fleet.
  const parked = Object.keys(M).filter(id => M[id]?.parked);
  // At Chandni Chowk the two branches share the batch with both carriageways.
  const fleet = new Fleet(ctx, later ? ids : ids.concat(parked), 240 + crossingCount + (ctx.town ? 96 : 0)); group.add(fleet.group); const sizes = Object.fromEntries([...fleet.kinds].filter(([id]) => !M[id]?.parked).map(([id, k]) => [id, k.size]));
  const D = new Drivers(roads, { sizes, seed: 9 + (Date.now() % 9973), thin: clamp((ctx.quality.traffic ?? 14) / 13, 0.6, 1) }), saved = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY), asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('traffic'); D.use(ids, ctx.time?.id === 'night'); D.level = levelOf(asked) ?? levelOf(saved) ?? 'normal';
  const crash = new Crash(ctx, ride, null), flow = new Flow(ride);
  const solid = ({id,key,model,sameShape}, prepared) => {
    if (model.parked) return;
    const name = 'car ' + key;
    if (prepared?.shape) crash.world.shapes.set(name, Object.setPrototypeOf(prepared.shape, Shape.prototype));
    const kind = fleet.kinds.get(key);
    kind.shape = sameShape ? fleet.kinds.get(id).shape : crash.world.shapeOf(name, model.build, { floor:true });
  };
  const movingModels = fleetModels(all,M);
  const models = movingModels.concat(fleetModels(parked,M)), late = [];
  let movingCount = movingModels.filter(m => fleet.kinds.has(m.key)).length;
  for (const m of models) if (fleet.kinds.has(m.key) && !later) solid(m, ctx.prepared?.get(m.key));
  delete ctx.prepared; delete ctx.cars; delete ctx.carsLater; delete ctx.later;
  // The others come one by one, and the grids of the first kinds: nobody can touch a vehicle before the ride begins
  later?.each(what => {
    if (!what) { for (const m of models) if (!fleet.kinds.has(m.key)) { if (!late.some(l => l[0] === m)) late.push([m]); } else if (!m.model.parked && fleet.kinds.get(m.key).shape === undefined) late.push([m, null, true]); return; }
    const got = unpackCars(what.rest ?? []); for (const m of models) if (got.has(m.key)) late.push([m, got.get(m.key)]);
    for (const g of what.grids ?? []) if (POSTS.includes(g.key)) crash.world.shapes.set(g.key, Object.setPrototypeOf(unpackGrid(g.shape), Shape.prototype)); else late.push([models.find(m => m.key === g.key), { shape: unpackGrid(g.shape) }, true]);
  });
  /** one more kind in each picture, then all of them may come. sizes is the list that drivers.js reads */
  function more() {
    const [m, got, grid] = late.shift(); if (!grid && fleet.kinds.has(m.key)) return;
    if (grid) { solid(m, got); const { shape } = fleet.kinds.get(m.key); if (shape) for (const c of [...cars, ...side.cars, ...local?.cars ?? []]) if (c.fleet?.shape === shape && c.slot != null && !c.solid) c.solid = new Solid(shape, null, c); return; }
    const kind = got?.kind ?? prepareKind(m.model, m.id); fleet.more(Object.assign(kind, { key: m.key })); if (m.model.parked) return;
    sizes[m.key] = kind.size; solid(m, got);
    if (++movingCount === movingModels.length) { D.use(all, D.night); if (started && !D.staged && !globalThis.__game?.ui?.playing) { D.refill(110); D.flow(); for (const c of cars) if (!c.m) dress(c); } }
  }
  // the bus stops come with the map of each place
  ctx.loadMap?.('bus').then(all => { D.stops = busStops(route, all); }).catch(e => console.warn('no bus stops', e.message));

  // ---- soft dark pools under everything that moves, and the glow of lamps ----
  const blobT = patch();
  const N = 96, NG = 460, blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), simple('picture', { map: blobT, color: 0x05060a, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N); blobs.frustumCulled = false; blobs.renderOrder = 2; group.add(blobs);
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), simple('glow', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), NG); glow.frustumCulled = false; glow.setColorAt(0, new THREE.Color()); group.add(glow); for (const o of [blobs, glow]) o.layers.set(ctx.dynamicLayer);

  const p = {}, m4 = new THREE.Matrix4(), s3 = new THREE.Vector3(), cars = D.cars, pool = [], bodies = [], side = D.crossing = new Crossing(D, sizes), local = ctx.town ? D.locals = new Locals(D, ctx.town.net, sizes, 9 + (Date.now() % 9973)) : null; // local: on the town streets. side: the vehicles on Iqbal Road, which cross the streets at Committee Chowk. bodies: they and the others
  /** all that is drawn and can be hit */
  function gather() {
    const town = local?.cars ?? []; if (!side.seen && side.shown) { side.shown = false; for (const c of side.cars) D.gone(c); } if (!side.seen && !town.length) return cars; bodies.length = 0; for (const c of cars) bodies.push(c);
    if (side.seen) { for (const c of side.cars) { if (c.slot == null) { fleet.take(c, c.paint); if (c.slot == null) continue; c.m ??= new THREE.Matrix4(); if (c.fleet?.shape) c.solid = new Solid(c.fleet.shape, null, c); side.pose(c, 1, ctx.terrain, c.m); } bodies.push(c); } side.shown = true; }
    for (const c of town) { if (c.slot == null) { c.m ??= new THREE.Matrix4(); c.spin = rnd() * 6; c.grow = c.age > 5 ? 1 : 0; if (!fleet.take(c, rnd)) continue; if (c.fleet?.shape) c.solid = new Solid(c.fleet.shape, null, c); local.pose(c, 1, c.m); } bodies.push(c); } return bodies;
  }
  let started = false, acc = 0, lastD = H, seed = 5, at = { x: 1e9, z: 0 }; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  /** what a new vehicle needs beside its driver */
  function dress(c) { c.spin = rnd() * 6; c.m = new THREE.Matrix4(); c.grow = c.age > 5 ? 1 : 0; fleet.take(c, rnd); if (c.fleet?.shape) c.solid = new Solid(c.fleet.shape, null, c); pose(c, 1); }
  D.gone = c => { fleet.drop(c); c.solid = null; };
  /** a matrix from three turns (first yaw, then pitch, then roll) and a place; the same as Euler 'YXZ' */
  function turned(e, pitch, yaw, roll, x, y, z) {
    const a = Math.cos(pitch), b = Math.sin(pitch), c = Math.cos(yaw), d = Math.sin(yaw), g = roll ? Math.cos(roll) : 1, f = roll ? Math.sin(roll) : 0;
    e[0] = c * g + d * f * b; e[1] = a * f; e[2] = c * f * b - d * g; e[3] = 0; e[4] = d * g * b - c * f; e[5] = a * g; e[6] = d * f + c * g * b; e[7] = 0; e[8] = a * d; e[9] = -b; e[10] = a * c; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
  }
  /** only the first n entries go to the graphics card */
  const part = (a, n) => { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };
  /** where a vehicle stands and how it leans, f = how far between its last two steps. The sines stay with it, for its shade and its lamps: ch, sh of its direction, cp, sp of the slope */
  function pose(c, f) {
    const s = c.ps + (c.s - c.ps) * f, l = c.plat + (c.lat - c.plat) * f, o = roads[c.road].at(s, p), t = l / (o.w / 2), h = o.a + c.yaw + (c.flip ? Math.PI : 0), x = c.x = o.x + o.rx * l, z = c.z = o.z + o.rz * l, y = c.y = o.y + 0.05 * (1 - Math.min(1, t * t)); c.h = h;
    const g = c.flip ? -o.grade : o.grade, cp = c.cp = 1 / Math.sqrt(1 + g * g), sp = c.sp = -g * cp, ch = c.ch = Math.cos(h), sh = c.sh = Math.sin(h), roll = (c.bike ? clamp(c.latV * 0.12 + o.k * c.v * c.v / 9.8, -0.4, 0.4) : 0) + c.rz; let a = cp, b = sp; if (c.rx !== 0) { const u = Math.cos(c.rx), v = Math.sin(c.rx); a = cp * u - sp * v; b = sp * u + cp * v; }
    const u = roll ? Math.cos(roll) : 1, v = roll ? Math.sin(roll) : 0, e = c.m.elements; // as turned(), with the yaw 90 degrees minus h
    e[0] = sh * u + ch * v * b; e[1] = a * v; e[2] = sh * v * b - ch * u; e[3] = 0; e[4] = ch * u * b - sh * v; e[5] = a * u; e[6] = ch * v + sh * u * b; e[7] = 0; e[8] = a * ch; e[9] = -b; e[10] = a * sh; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
  }
  /** the shade under vehicle c goes to place n of the list a */
  function under(c, a, n) {
    const o = n * 16, w = c.size[0] * 1.22, l = c.size[2] * 1.12, { ch, sh, cp, sp } = c;
    a[o] = sh * w; a[o + 1] = 0; a[o + 2] = -ch * w; a[o + 3] = 0; a[o + 4] = ch * sp; a[o + 5] = cp; a[o + 6] = sh * sp; a[o + 7] = 0; a[o + 8] = cp * ch * l; a[o + 9] = -sp * l; a[o + 10] = cp * sh * l; a[o + 11] = 0; a[o + 12] = c.x; a[o + 13] = c.y + 0.02; a[o + 14] = c.z; a[o + 15] = 1;
  }
  /** one lamp: its place, how wide it shines, its colour */
  function lampAt(n, w, x, y, z, r, g, b) { const a = glow.instanceMatrix.array, o = n * 16, k = glow.instanceColor.array, q = n * 3; a[o] = w; a[o + 1] = a[o + 2] = a[o + 3] = a[o + 4] = 0; a[o + 5] = 1; a[o + 6] = a[o + 7] = a[o + 8] = a[o + 9] = 0; a[o + 10] = 1; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; k[q] = r; k[q + 1] = g; k[q + 2] = b; }
  function rock(c, dt) { if (!(c.rx || c.rxV || c.rz || c.rzV)) return; c.rxV += (-c.rx * 95 - c.rxV * 4.2) * dt; c.rzV += (-c.rz * 80 - c.rzV * 3.8) * dt; c.rx = clamp(c.rx + c.rxV * dt, -0.12, 0.12); c.rz = clamp(c.rz + c.rzV * dt, -0.12, 0.12); if (Math.abs(c.rx) + Math.abs(c.rz) + Math.abs(c.rxV) * 0.1 + Math.abs(c.rzV) * 0.1 < 2e-4) c.rx = c.rz = c.rxV = c.rzV = 0; }
  function think() {
    const night = ctx.time?.id === 'night'; if (night !== D.night) D.use(D.ids, night); // other vehicles at night
    const far = Math.hypot(ride.pos.x - at.x, ride.pos.z - at.z) > 30; at.x = ride.pos.x; at.z = ride.pos.z; D.locate(at.x, at.z, ride.pace, ride.heading, far, ride.pos.y); D.blocks.length = 0;
    if (crash.falling) { for (const m of D.me) m.on = false; for (const b of crash.blocks) for (let i = 0; i < D.roads.length; i++) { const w = D.where(i, b.x, b.z, D.me[i].s); if (Math.abs(w.lat) < w.w / 2 + 1) D.blocks.push({ road: i, s: w.s, lat: w.lat }); } } if (ctx.terrain) side.step(H); D.step(H); for (const c of cars) if (!c.m) dress(c);
    if (local) { local.blocks = crash.falling ? crash.blocks : NONE; local.step(H, ride); }
  }
  D.onTap = (c, warn) => { const d = Math.sqrt(c.d2 ?? 1e9), a = Math.atan2(c.z - ride.pos.z, c.x - ride.pos.x) - ride.heading; if (!(d <= 90 && Number.isFinite(a))) return; /* also when a number is missing: a horn must never stop the traffic */ ride.audio?.tap?.(Math.sin(a), clamp(1 - d / 95, 0.05, 1), c.bike ? 'bike' : c.kind.big ? 'big' : 'car'); };

  const T = {
    /** all kinds that have come so far, at once: before Ride */
    all() { while (late.length) more(); },
    cars, drivers: D, fleet, flow, crash, get bodies() { return side.shown || local?.cars.length ? bodies : cars; }, get locals() { return local; }, onPass: null, onBump: null, get staged() { return D.staged; }, set staged(v) { D.staged = v; }, get level() { return D.level; },
    /** quiet, normal or rush (ui/menu.js asks); what is close stays, the rest is laid out anew */
    setLevel(l) { l = levelOf(l); if (!l || l === D.level) return; D.level = l; if (started && !D.staged) { D.refill(110); D.flow(); for (const c of cars) if (!c.m) dress(c); } },
    /** pictures and tests: put a chosen vehicle d metres ahead */
    put(id, d, lane = 0) { if (!D.staged) { T.reset(); D.staged = true; } started = true; D.locate(ride.pos.x, ride.pos.z, ride.v, ride.heading, true, ride.pos.y); at.x = ride.pos.x; at.z = ride.pos.z; const k = D.kinds.find(k => k.id === id), r = D.main, s = D.me[r].s + d; if (!k) return null; const c = D.add(r, s, k, Drivers.lane(roads[r].at(s, {}), lane), k.v * 0.85); if (c) { c.off = 0; dress(c); } return c; },
    reset() { crash.cancel(); crash.lift = ride.lift = 0; flow.bump(); D.reset(); local?.reset(); started = false; acc = 0; at.x = 1e9; },
    /** a hit car: pushed a little, rocks on its springs; after a fall it brakes and puts on its hazard lights */
    struck(c, n, power, stop) { const fx = Math.cos(c.h), fz = Math.sin(c.h), f = -(n.x * fx + n.z * fz), l = -(n.x * -fz + n.z * fx), k = Math.min(1, 1100 / (300 * c.size[2] * c.size[1])); c.rxV += -f * 1.1 * power * k; c.rzV += l * 1.5 * power * k; c.v = Math.max(0, c.v + f * power * 1.6 * k); c.latV += l * power * 0.7 * k; c.hit = 0.8; c.passed = true; if (stop) { c.halt = true; c.hazard = 14; } },
    /** after a fall: a free lane for the rider */
    clear(r) { D.locate(r.pos.x, r.pos.z, 0, r.heading, true, r.pos.y); at.x = r.pos.x; at.z = r.pos.z; for (const c of cars.slice()) { c.halt = false; if (c.hazard > 0) c.hazard = 5; const m = D.me[c.road], d = c.s - m.s; if (m.on && d > -40 - c.size[2] && d < 45 + c.size[2] / 2 && Math.abs(c.lat - m.lat) < c.size[0] / 2 + 2.1) D.remove(c); } local?.clear(r.pos.x, r.pos.z); },
    warp(sec) { for (let i = 0; i < sec * 40; i++) think(); started = true; if (local) for (const c of local.cars) c.age = 9; for (const c of cars) { c.grow = 1; c.ps = c.s; c.plat = c.lat; pose(c, 1); } },
    step(dt, _ride, frozen) {
      if (!started) { started = true; think(); for (const c of cars) c.grow = 1; if (local) for (const c of local.cars) c.age = 9; } acc += dt; lastD = dt; while (acc >= H - 1e-6) { acc -= H; think(); }
      const f = acc / H, still = frozen || crash.falling; flow.tick(dt);
      for (const c of cars) {
        rock(c, dt); c.spin += (c.flip ? -c.v : c.v) * dt / 0.29; c.grow = Math.min(1, c.grow + dt / 1.2); const dx = c.x - ride.pos.x, dz = c.z - ride.pos.z; c.d2 = dx * dx + dz * dz; if (c.d2 > 3600) continue;
        pose(c, f); c.vx = c.ch * c.v; c.vz = c.sh * c.v; if (c.solid) { c.solid.set(c.m); c.solid.vx = c.vx; c.solid.vz = c.vz; }
        const m = D.me[c.road]; if (still || !m.on) continue; const ds = m.s - (c.ps + (c.s - c.ps) * f);
        if (!c.passed && m.face > 0 && ds > 0 && ds < 4 && ride.v > c.v + 2.2) { c.passed = true; const g = c.lat - m.lat, air = Math.abs(g) - c.size[0] / 2 - 0.36; if (air < 0.95 && ride.v > 8 && !(ride.touching > 0)) { const k = clamp(1 - air / 0.95, 0, 1); flow.pass(k, Math.sign(g)); T.onPass?.(k, c); } } else if (ds < -14) c.passed = false;
      }
      if (side.seen || side.shown) { gather(); for (const c of side.cars) if (c.slot != null) { rock(c, dt); c.spin += c.v * dt / .29; side.pose(c, f, ctx.terrain, c.m); const dx = c.x - ride.pos.x, dz = c.z - ride.pos.z; c.d2 = dx * dx + dz * dz; if (c.solid) { c.solid.set(c.m); c.solid.vx = c.vx; c.solid.vz = c.vz; } } }
      if (local?.cars.length) { gather(); for (const c of local.cars) if (c.slot != null) { rock(c, dt); c.spin += c.v * dt / .29; c.grow = Math.min(1, c.grow + dt / 1.2); local.pose(c, f, c.m); const dx = c.x - ride.pos.x, dz = c.z - ride.pos.z; c.d2 = dx * dx + dz * dz; if (c.solid) { c.solid.set(c.m); c.solid.vx = c.vx; c.solid.vz = c.vz; } } }
      if (!frozen) crash.meet(dt);
    },
    /** place everything between the last two steps */
    update(dt, moving, s) {
      if (late.length) more(); if (!started) T.step(0, ride, true); const a = moving ? window.__game?.rig.alpha ?? 1 : 1, f = (acc - lastD * (1 - a)) / H, lamps = ctx.time?.lamps ?? 0, eye = ctx.camera?.position ?? ride.pos; let n = 0, g = 0, w = 0;
      const lay = (x, y, z, pitch, yaw, wd, l) => { if (n < N) { const e = m4.elements; turned(e, pitch, yaw, 0, x, y + 0.02, z); e[0] *= wd; e[1] *= wd; e[2] *= wd; e[8] *= l; e[9] *= l; e[10] *= l; blobs.setMatrixAt(n++, m4); } };
      if (crash.falling) crash.shade(lay); else if (s) lay(s.px, s.py, s.pz, s.pitch, -s.yaw - Math.PI / 2, 0.62, 2.0);
      for (const c of cars) { pose(c, f); const dx = c.x - eye.x, dz = c.z - eye.z; c.d2 = dx * dx + dz * dz; }
      if (local && local.seen !== ctx.town.net.version) { local.seen = ctx.town.net.version; local.walkers.read(n => (ctx.started ?? Promise.resolve()).then(() => ctx.loadMap(n)) /* the gaps between the goods: nothing before Ride needs them */, [...ctx.town.net.cells.keys()]); }
      if (local) { const u = (T.city ??= ctx.scene.getObjectByName('city'))?.userData; if (u) u.walkers = local.walkers.list.length ? local.walkers.shown(acc) : null; if (ride.audio) { let n = 0; for (const w of local.walkers.list) if (Math.abs(w.x - ride.pos.x) < 24 && Math.abs(w.z - ride.pos.z) < 24) n++; ride.audio.crowd = Math.min(1, n / 9); } }
      const seen = gather(); if (local) for (const c of local.cars) if (c.slot != null) { local.pose(c, f, c.m); const dx = c.x - eye.x, dz = c.z - eye.z; c.d2 = dx * dx + dz * dz; } if (side.shown) for (const c of side.cars) if (c.slot != null) { side.pose(c, f, ctx.terrain, c.m); const dx = c.x - eye.x, dz = c.z - eye.z; c.d2 = dx * dx + dz * dz; } fleet.choose(seen);
      const shades = blobs.instanceMatrix.array;
      for (const c of seen) {
        const { x, y, z } = c, turn = c.hazard > 0 ? 2 : -c.ind, on = turn && (D.t + c.id * 0.13) % 0.76 < 0.4 ? turn : 0, brake = c.braking || c.halt || c.hit > 0 ? 1 : 0, flash = c.flash > 0 && c.flash % 0.42 < 0.22; c.glow += clamp(brake - c.glow, -dt * 7, dt * 14); if (c.grow < 1) c.m.scale(s3.setScalar(Math.max(0.01, c.grow))); fleet.set(c, c.m, c.spin % 6.2832, c.glow, on, 0.25 + 0.75 * lamps + (flash ? 2.2 : 0));
        if (c.d2 < 8100 && n < N) under(c, shades, n++); if (c.d2 > 420 * 420) continue; const fx = c.ch, fz = c.sh, to = (eye.x - x) * fx + (eye.z - z) * fz;
        for (let end = 1; end > -2; end -= 2) {
          if (to * end < 1) continue; const lamp = c.fleet?.lamps[end > 0 ? 0 : 1]; if (!lamp) continue; const el = lamp[2] + 0.03 * end, two = lamp[0] ? 1 : 0;
          for (let sd = -two; sd <= two; sd += 2) { if (g >= NG) break; const lit = on === 2 || (on && (!sd || sd === -on)), ew = lit && !sd ? 0.12 * -on : lamp[0] * sd, w = lit ? 0.6 : end > 0 ? 0.5 + 0.35 * lamps : 0.36 + 0.14 * c.glow, X = x + fx * el - fz * ew, Y = y + lamp[1], Z = z + fz * el + fx * ew;
            if (lit) lampAt(g++, w, X, Y, Z, 3.4, 1.25, 0.12); else if (end > 0 && flash) lampAt(g++, w, X, Y, Z, 7, 6.4, 5.2); else if (end > 0) lampAt(g++, w, X, Y, Z, 2.2 + 1.6 * lamps, 1.6 + 1.3 * lamps, 0.88 + 0.9 * lamps); else lampAt(g++, w, X, Y, Z, 0.75 + 0.5 * lamps + 2 * c.glow, 0.06 + 0.16 * c.glow, 0.02 + 0.05 * c.glow); }
        }
        // at night the lamps light the road
        if (lamps > 0.02 && c.d2 < 26000) { const r = c.bike ? 0.6 : 1; pool[w++] = x + fx * (c.size[2] / 2 + 6.5); pool[w++] = y; pool[w++] = z + fz * (c.size[2] / 2 + 6.5); pool[w++] = 0.62 * lamps * r; pool[w++] = 0.5 * lamps * r; pool[w++] = 0.31 * lamps * r; pool[w++] = 6.5; pool[w++] = x - fx * (c.size[2] / 2 + 0.9); pool[w++] = y; pool[w++] = z - fz * (c.size[2] / 2 + 0.9); pool[w++] = (0.16 + 0.5 * c.glow) * lamps; pool[w++] = 0.012 * lamps; pool[w++] = 0.006 * lamps; pool[w++] = 2.6; }
      }
      pool.length = w; if (w) ctx.pools?.set('traffic', pool); else if (T.pooled) ctx.pools?.set('traffic', null); T.pooled = w > 0;
      fleet.done(); blobs.count = n; part(blobs.instanceMatrix, n); glow.count = g; part(glow.instanceMatrix, g); part(glow.instanceColor, g); flow.draw(); crash.update(moving ? dt : 0); crash.cheer(ride.wheelUp);
    },
  };
  ctx.solids = crash.world; const ends = buildEnds(route); ctx.scene.add(ends); crash.world.add(ends); crash.traffic = T; T.bump = () => flow.bump(); return T;
}
