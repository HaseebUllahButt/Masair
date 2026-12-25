// The traffic of the ride. drivers.js decides who drives where, fleet.js draws them; this file joins the two
// with the rider: where every vehicle is between two steps, its lamps and shadow, close passes (flow.js) and
// touches and falls (crash.js). Drivers think 40 times a second, the bike moves 120 times.
import * as THREE from 'three';
import { clamp } from './handling.js';
import { Crash } from './crash.js';
import { Shape, Solid } from './solids.js';
import { Drivers, KINDS, LEVELS, busStops, lanesOf } from './drivers.js';
import { Fleet, fleetModels, prepareKind, unpackCars } from './fleet.js';
import { crossingCount, iqbalTraffic } from './iqbal.js';
import { Flow } from './flow.js';
import { buildEnds } from './ends.js';

const H = 1 / 40, KEY = 'pindi-traffic';

export async function createTraffic(ctx, { ride, route }) {
  const M = ctx.models ?? {}, group = new THREE.Group(); group.name = 'traffic'; ctx.scene.add(group);
  const roads = lanesOf(route), all = Object.keys(KINDS).filter(id => M[id]);
  const sourceCars=await ctx.cars, rest = sourceCars && ctx.carsLater; ctx.later = !!rest;
  if(sourceCars)ctx.prepared=unpackCars(sourceCars);
  const ids = rest ? all.filter(id => ctx.prepared.has(id)) : all; // the others follow: more()
  const fleet = new Fleet(ctx, ids, 110 + crossingCount); group.add(fleet.group); const sizes = Object.fromEntries([...fleet.kinds].map(([id, k]) => [id, k.size]));
  const drawCrossing = ids.length ? iqbalTraffic(fleet) : null;
  const D = new Drivers(roads, { sizes, seed: 9 + (Date.now() % 9973), thin: clamp((ctx.quality.traffic ?? 14) / 13, 0.6, 1) }), saved = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY), asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('traffic'); D.use(ids, ctx.time?.id === 'night'); D.level = LEVELS[asked] ? asked : LEVELS[saved] ? saved : 'normal';
  const crash = new Crash(ctx, ride, null), flow = new Flow(ride);
  const solid = ({id,key,model,sameShape}, prepared) => {
    const name = 'car ' + key;
    if (prepared?.shape) crash.world.shapes.set(name, Object.setPrototypeOf(prepared.shape, Shape.prototype));
    const kind = fleet.kinds.get(key);
    kind.shape = sameShape ? fleet.kinds.get(id).shape : crash.world.shapeOf(name, model.build, { floor:true });
  };
  const models = fleetModels(all,M), late = []; for (const m of models) if (fleet.kinds.has(m.key)) solid(m, ctx.prepared?.get(m.key));
  delete ctx.prepared; delete ctx.cars; delete ctx.carsLater; delete ctx.later;
  rest?.then(cars => { const got = cars && unpackCars(cars); for (const m of models) if (!fleet.kinds.has(m.key)) late.push([m, got?.get(m.key)]); }).catch(e => console.error('more vehicles', e));
  /** one more kind in each picture, then all of them may come. sizes is the list that drivers.js reads */
  function more() { const [m, got] = late.shift(), kind = got?.kind ?? prepareKind(m.model, m.id); fleet.more(Object.assign(kind, { key: m.key })); sizes[m.key] = kind.size; solid(m, got); if (!late.length) { D.use(all, D.night); if (started && !D.staged && !globalThis.__game?.ui?.playing) { D.refill(110); D.flow(); for (const c of cars) if (!c.m) dress(c); } } }
  // the bus stops come with the map of each place
  ctx.loadMap?.('bus').then(all => { D.stops = busStops(route, all); }).catch(e => console.warn('no bus stops', e.message));

  // ---- soft dark pools under everything that moves, and the glow of lamps ----
  const blobT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), im = x.createImageData(64, 64); for (let i = 0; i < 4096; i++) { const u = Math.abs((i % 64) / 31.5 - 1), v = Math.abs((i >> 6) / 31.5 - 1), e = Math.max(0, 1 - Math.max(u, v)), f = Math.min(1, e / 0.34); im.data[i * 4 + 3] = 255 * f * f * (3 - 2 * f); } x.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); })();
  const N = 64, NG = 320, blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobT, color: 0x05060a, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N); blobs.frustumCulled = false; blobs.renderOrder = 2; group.add(blobs);
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, vertexShader: `varying vec2 vU; varying vec3 vC; void main() { vU = uv * 2.0 - 1.0; vC = instanceColor; vec4 p = modelViewMatrix * vec4( instanceMatrix[3].xyz, 1.0 ); float s = length( instanceMatrix[0].xyz ), d = -p.z; p.xy += position.xy * s * ( 0.7 + d * 0.010 ); p.xyz *= 1.0 - 0.3 / max( d, 0.6 ); gl_Position = projectionMatrix * p; }`, fragmentShader: `varying vec2 vU; varying vec3 vC; void main() { float r = length( vU ); float a = pow( max( 1.0 - r, 0.0 ), 3.0 ); gl_FragColor = vec4( vC * a, 1.0 ); }` }), NG); glow.frustumCulled = false; glow.setColorAt(0, new THREE.Color()); group.add(glow); for (const o of [blobs, glow]) o.layers.set(ctx.dynamicLayer);

  const p = {}, m4 = new THREE.Matrix4(), s3 = new THREE.Vector3(), col = new THREE.Color(), cars = D.cars, pool = [];
  let started = false, acc = 0, lastD = H, seed = 5, at = { x: 1e9, z: 0 }; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  /** what a new vehicle needs beside its driver */
  function dress(c) { Object.assign(c, { spin: rnd() * 6, passed: false, x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, rx: 0, rz: 0, rxV: 0, rzV: 0, m: new THREE.Matrix4(), solid: null, d2: 1e9, glow: 0, grow: c.age > 5 ? 1 : 0 }); fleet.take(c, rnd); if (c.fleet?.shape) c.solid = new Solid(c.fleet.shape, null, c); pose(c, 1); }
  D.gone = c => { fleet.drop(c); c.solid = null; };
  /** a matrix from three turns (first yaw, then pitch, then roll) and a place; the same as Euler 'YXZ' */
  function turned(e, pitch, yaw, roll, x, y, z) {
    const a = Math.cos(pitch), b = Math.sin(pitch), c = Math.cos(yaw), d = Math.sin(yaw), g = roll ? Math.cos(roll) : 1, f = roll ? Math.sin(roll) : 0;
    e[0] = c * g + d * f * b; e[1] = a * f; e[2] = c * f * b - d * g; e[3] = 0; e[4] = d * g * b - c * f; e[5] = a * g; e[6] = d * f + c * g * b; e[7] = 0; e[8] = a * d; e[9] = -b; e[10] = a * c; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
  }
  /** only the first n entries go to the graphics card */
  const part = (a, n) => { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };
  /** where a vehicle stands and how it leans, f = how far between its last two steps */
  function pose(c, f) {
    const s = c.ps + (c.s - c.ps) * f, l = c.plat + (c.lat - c.plat) * f, o = roads[c.road].at(s, p), t = l / (o.w / 2); c.x = o.x + o.rx * l; c.z = o.z + o.rz * l; c.y = o.y + 0.05 * (1 - Math.min(1, t * t)); c.h = o.a + c.yaw + (c.flip ? Math.PI : 0); c.pitch = -Math.atan(o.grade) * (c.flip ? -1 : 1);
    turned(c.m.elements, c.pitch + c.rx, Math.PI / 2 - c.h, (c.bike ? clamp(c.latV * 0.12 + o.k * c.v * c.v / 9.8, -0.4, 0.4) : 0) + c.rz, c.x, c.y, c.z);
  }
  function rock(c, dt) { if (!(c.rx || c.rxV || c.rz || c.rzV)) return; c.rxV += (-c.rx * 95 - c.rxV * 4.2) * dt; c.rzV += (-c.rz * 80 - c.rzV * 3.8) * dt; c.rx = clamp(c.rx + c.rxV * dt, -0.12, 0.12); c.rz = clamp(c.rz + c.rzV * dt, -0.12, 0.12); if (Math.abs(c.rx) + Math.abs(c.rz) + Math.abs(c.rxV) * 0.1 + Math.abs(c.rzV) * 0.1 < 2e-4) c.rx = c.rz = c.rxV = c.rzV = 0; }
  function think() {
    const night = ctx.time?.id === 'night'; if (night !== D.night) D.use(D.ids, night); // other vehicles at night
    const far = Math.hypot(ride.pos.x - at.x, ride.pos.z - at.z) > 30; at.x = ride.pos.x; at.z = ride.pos.z; D.locate(at.x, at.z, ride.v, ride.heading, far, ride.pos.y); D.blocks.length = 0;
    if (crash.falling) { for (const m of D.me) m.on = false; for (const b of crash.blocks) for (let i = 0; i < D.roads.length; i++) { const w = D.where(i, b.x, b.z, D.me[i].s); if (Math.abs(w.lat) < w.w / 2 + 1) D.blocks.push({ road: i, s: w.s, lat: w.lat }); } } D.step(H); for (const c of cars) if (!c.m) dress(c);
  }
  D.onTap = (c, warn) => { const d = Math.sqrt(c.d2 ?? 1e9); if (d > 90) return; const a = Math.atan2(c.z - ride.pos.z, c.x - ride.pos.x) - ride.heading; ride.audio?.tap?.(Math.sin(a), clamp(1 - d / 95, 0.05, 1), c.bike ? 'bike' : c.kind.big ? 'big' : 'car'); };

  const T = {
    cars, drivers: D, fleet, flow, crash, onPass: null, onBump: null, get staged() { return D.staged; }, set staged(v) { D.staged = v; }, get level() { return D.level; },
    /** quiet, normal or rush (ui/menu.js asks); what is close stays, the rest is laid out anew */
    setLevel(l) { if (!LEVELS[l] || l === D.level) return; D.level = l; if (started && !D.staged) { D.refill(110); D.flow(); for (const c of cars) if (!c.m) dress(c); } },
    /** pictures and tests: put a chosen vehicle d metres ahead */
    put(id, d, lane = 0) { if (!D.staged) { T.reset(); D.staged = true; } started = true; D.locate(ride.pos.x, ride.pos.z, ride.v, ride.heading, true, ride.pos.y); at.x = ride.pos.x; at.z = ride.pos.z; const k = D.kinds.find(k => k.id === id), r = D.main, s = D.me[r].s + d; if (!k) return null; const c = D.add(r, s, k, Drivers.lane(roads[r].at(s, {}), lane), k.v * 0.85); if (c) { c.off = 0; dress(c); } return c; },
    reset() { crash.cancel(); crash.lift = ride.lift = 0; flow.bump(); D.reset(); started = false; acc = 0; at.x = 1e9; },
    /** a hit car: pushed a little, rocks on its springs; after a fall it brakes and puts on its hazard lights */
    struck(c, n, power, stop) { const fx = Math.cos(c.h), fz = Math.sin(c.h), f = -(n.x * fx + n.z * fz), l = -(n.x * -fz + n.z * fx), k = Math.min(1, 1100 / (300 * c.size[2] * c.size[1])); c.rxV += -f * 1.1 * power * k; c.rzV += l * 1.5 * power * k; c.v = Math.max(0, c.v + f * power * 1.6 * k); c.latV += l * power * 0.7 * k; c.hit = 0.8; c.passed = true; if (stop) { c.halt = true; c.hazard = 14; } },
    /** after a fall: a free lane for the rider */
    clear(r) { D.locate(r.pos.x, r.pos.z, 0, r.heading, true, r.pos.y); at.x = r.pos.x; at.z = r.pos.z; for (const c of cars.slice()) { c.halt = false; if (c.hazard > 0) c.hazard = 5; const m = D.me[c.road], d = c.s - m.s; if (m.on && d > -40 - c.size[2] && d < 45 + c.size[2] / 2 && Math.abs(c.lat - m.lat) < c.size[0] / 2 + 2.1) D.remove(c); } },
    warp(sec) { for (let i = 0; i < sec * 40; i++) think(); started = true; for (const c of cars) { c.grow = 1; c.ps = c.s; c.plat = c.lat; pose(c, 1); } },
    step(dt, _ride, frozen) {
      if (!started) { started = true; think(); for (const c of cars) c.grow = 1; } acc += dt; lastD = dt; while (acc >= H - 1e-6) { acc -= H; think(); }
      const f = acc / H, still = frozen || crash.falling; flow.tick(dt);
      for (const c of cars) {
        rock(c, dt); c.spin += (c.flip ? -c.v : c.v) * dt / 0.29; c.grow = Math.min(1, c.grow + dt / 1.2); const dx = c.x - ride.pos.x, dz = c.z - ride.pos.z; c.d2 = dx * dx + dz * dz; if (c.d2 > 3600) continue;
        pose(c, f); c.vx = Math.cos(c.h) * c.v; c.vz = Math.sin(c.h) * c.v; if (c.solid) { c.solid.set(c.m); c.solid.vx = c.vx; c.solid.vz = c.vz; }
        const m = D.me[c.road]; if (still || !m.on) continue; const ds = m.s - (c.ps + (c.s - c.ps) * f);
        if (!c.passed && m.face > 0 && ds > 0 && ds < 4 && ride.v > c.v + 2.2) { c.passed = true; const g = c.lat - m.lat, air = Math.abs(g) - c.size[0] / 2 - 0.36; if (air < 0.95 && ride.v > 8 && !(ride.touching > 0)) { const k = clamp(1 - air / 0.95, 0, 1); flow.pass(k, Math.sign(g)); T.onPass?.(k, c); } } else if (ds < -14) c.passed = false;
      }
      if (!frozen) crash.meet(dt);
    },
    /** place everything between the last two steps */
    update(dt, moving, s) {
      if (late.length) more(); if (!started) T.step(0, ride, true); const a = moving ? window.__game?.rig.alpha ?? 1 : 1, f = (acc - lastD * (1 - a)) / H, lamps = ctx.time?.lamps ?? 0, eye = ctx.camera?.position ?? ride.pos; let n = 0, g = 0, w = 0;
      const lay = (x, y, z, pitch, yaw, wd, l) => { if (n < N) { const e = m4.elements; turned(e, pitch, yaw, 0, x, y + 0.02, z); e[0] *= wd; e[1] *= wd; e[2] *= wd; e[8] *= l; e[9] *= l; e[10] *= l; blobs.setMatrixAt(n++, m4); } };
      if (crash.falling) crash.shade(lay); else if (s) lay(s.px, s.py, s.pz, s.pitch, -s.yaw - Math.PI / 2, 0.62, 2.0);
      for (const c of cars) { pose(c, f); c.d2 = (c.x - eye.x) ** 2 + (c.z - eye.z) ** 2; }
      if (drawCrossing) drawCrossing(cars, ctx.terrain, ride.pos, eye, D.t + f * H, lamps, D.staged);
      else fleet.choose(cars);
      for (const c of cars) {
        const { x, y, z, h } = c, yaw = Math.PI / 2 - h, wink = (D.t + c.id * 0.13) % 0.76 < 0.4, haz = c.hazard > 0, turn = haz ? 2 : -c.ind, on = turn && wink ? turn : 0, brake = c.braking || c.halt || c.hit > 0 ? 1 : 0; c.glow += clamp(brake - c.glow, -dt * 7, dt * 14); if (c.grow < 1) c.m.scale(s3.setScalar(Math.max(0.01, c.grow))); fleet.set(c, c.m, c.spin % 6.2832, c.glow, on, 0.25 + 0.75 * lamps + (c.flash > 0 && c.flash % 0.42 < 0.22 ? 2.2 : 0));
        if (c.d2 < 8100) lay(x, y, z, c.pitch, yaw, c.size[0] * 1.22, c.size[2] * 1.12); if (c.d2 > 420 * 420) continue; const fx = Math.cos(h), fz = Math.sin(h), to = (eye.x - x) * fx + (eye.z - z) * fz;
        for (const end of [1, -1]) { if (to * end < 1) continue; const lamp = c.fleet?.lamps[end > 0 ? 0 : 1]; if (!lamp) continue; for (const sd of lamp[0] ? [-1, 1] : [0]) { if (g >= NG) break; const lit = on === 2 || (on && (!sd || sd === -on)), ew = (lit && !sd ? 0.12 * -on : lamp[0] * sd), el = lamp[2] + 0.03 * end, hh = lamp[1]; m4.makeScale(lit ? 0.6 : end > 0 ? 0.5 + 0.35 * lamps : 0.36 + 0.14 * c.glow, 1, 1).setPosition(x + fx * el - fz * ew, y + hh, z + fz * el + fx * ew); glow.setMatrixAt(g, m4); if (lit) col.setRGB(3.4, 1.25, 0.12); else if (end > 0 && c.flash > 0 && c.flash % 0.42 < 0.22) col.setRGB(7, 6.4, 5.2); else if (end > 0) col.setRGB(2.2 + 1.6 * lamps, 1.6 + 1.3 * lamps, 0.88 + 0.9 * lamps); else col.setRGB(0.75 + 0.5 * lamps + 2 * c.glow, 0.06 + 0.16 * c.glow, 0.02 + 0.05 * c.glow); glow.setColorAt(g++, col); } }
        // at night the lamps light the road
        if (lamps > 0.02 && c.d2 < 26000) { const r = c.bike ? 0.6 : 1; pool[w++] = x + fx * (c.size[2] / 2 + 6.5); pool[w++] = y; pool[w++] = z + fz * (c.size[2] / 2 + 6.5); pool[w++] = 0.62 * lamps * r; pool[w++] = 0.5 * lamps * r; pool[w++] = 0.31 * lamps * r; pool[w++] = 6.5; pool[w++] = x - fx * (c.size[2] / 2 + 0.9); pool[w++] = y; pool[w++] = z - fz * (c.size[2] / 2 + 0.9); pool[w++] = (0.16 + 0.5 * c.glow) * lamps; pool[w++] = 0.012 * lamps; pool[w++] = 0.006 * lamps; pool[w++] = 2.6; }
      }
      pool.length = w; if (w) ctx.pools?.set('traffic', pool); else if (T.pooled) ctx.pools?.set('traffic', null); T.pooled = w > 0;
      fleet.done(); blobs.count = n; part(blobs.instanceMatrix, n); glow.count = g; part(glow.instanceMatrix, g); part(glow.instanceColor, g); flow.draw(); crash.update(moving ? dt : 0); crash.cheer(ride.wheelUp);
    },
  };
  ctx.solids = crash.world; const ends = buildEnds(route); ctx.scene.add(ends); crash.world.add(ends); crash.traffic = T; T.bump = () => flow.bump(); return T;
}
