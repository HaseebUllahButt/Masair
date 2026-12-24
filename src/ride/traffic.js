// Light, calm traffic. Everything keeps left and holds its lane, slower things on the left. Drivers
// follow the one in front, make room for the rider and sometimes change lane. A close clean pass is
// noticed (onPass). Touches and falls are in crash.js; a struck car brakes, rocks and blinks, and the others stop behind it.
import * as THREE from 'three';
import { clamp } from './handling.js';
import { Crash } from './crash.js';
import { Solid } from './solids.js';

const KINDS = [ // id, share, lane (0 = left), speed m/s, stand-in size
  ['mehran', 5, 1, 10.5, [1.41, 1.41, 3.3]], ['alto', 5, 1, 11.5, [1.48, 1.49, 3.4]], ['corolla', 4, 2, 13.5, [1.78, 1.48, 4.6]], ['city', 3, 2, 13, [1.75, 1.49, 4.4]], ['bolan', 4, 0, 9.5, [1.4, 1.85, 3.3]], ['ravi', 2, 0, 9, [1.4, 1.65, 3.2]],
  ['hiace', 3, 1, 10.5, [1.88, 2.3, 5.4]], ['cd70', 5, 0, 10, [0.72, 1.68, 1.9]], ['cg125', 4, 1, 12, [0.76, 1.72, 1.9]], ['auto', 4, 0, 7.5, [1.37, 1.83, 2.7]], ['qingqi', 3, 0, 7, [1.43, 1.86, 3.1]], ['bedford', 1.2, 0, 8, [2.54, 4.4, 8.4]], ['coach', 1, 1, 10.5, [2.56, 3.9, 12]],
];
const TINT = [0xc52026, 0xe9e4d8, 0x8d9396, 0x2e3b52, 0x5b6a58, 0xb9b2a2];

export async function createTraffic(ctx, { ride, route }) {
  const M = ctx.models ?? {}, path = route.loop, L = path.length, group = new THREE.Group(); group.name = 'traffic'; ctx.scene.add(group);
  let seed = 9; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  // where on the loop the other carriageway passes this spot
  const partner = new Float32Array(Math.ceil(L / 16) + 1); { const S = route.range; for (let i = 0; i < partner.length; i++) { const p = path.at(i * 16), north = i * 16 <= S.north[1], [a, b] = north ? S.south : S.north; let g = north ? b - (i * 16) * ((b - a) / S.north[1]) : S.north[1] - (i * 16 - S.south[0]); g = clamp(g, a, b); let best = 1e12, at = g; for (let s = Math.max(a, g - 420); s <= Math.min(b, g + 420); s += 4) { const k = s | 0, d = (path.x[k] - p.x) ** 2 + (path.z[k] - p.z) ** 2; if (d < best) { best = d; at = s; } } partner[i] = at; } }

  const protos = new Map(), box = size => { const g = new THREE.Group(), [w, h, l] = size, m = new THREE.MeshStandardMaterial({ color: TINT[rnd() * 6 | 0], roughness: 0.4, metalness: 0.3 }), d = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.3 }); g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.45, l).translate(0, h * 0.42, 0), m), new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, h * 0.36, l * 0.55).translate(0, h * 0.8, -l * 0.05), d)); return g; };
  function proto(kind) {
    const id = kind[0]; if (protos.has(id)) return protos.get(id); const size = [...kind[4]]; let near, far;
    try { const m = M[id]; near = m.build(); far = m.lod?.() ?? null; if (m.meta) { size[0] = m.meta.width; size[1] = m.meta.height; size[2] = m.meta.length; } } catch { near = box(size); far = null; }
    for (const [o, isNear] of [[near, true], [far, false]]) o?.traverse(x => { if (!x.isMesh) return; const n = x.material.name; x.castShadow = !/glass|light/i.test(n) && !(isNear && /wheel/.test(x.parent?.name ?? '')); x.receiveShadow = true; x.layers.set(ctx.dynamicLayer); });
    const p = { near, far, size }; protos.set(id, p); return p;
  }
  for (const k of KINDS) proto(k);
  const crash = new Crash(ctx, ride, null), solidOf = k => crash.world.shapeOf('car ' + k[0], () => proto(k).near, { floor: true }); for (const k of KINDS) solidOf(k);
  const total = KINDS.reduce((a, k) => a + k[1], 0), pick = () => { let r = rnd() * total; for (const k of KINDS) if ((r -= k[1]) < 0) return k; return KINDS[0]; };
  // soft dark pool under everything that moves, and small lamps that glow in the low light
  const blobT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), im = x.createImageData(64, 64); for (let i = 0; i < 4096; i++) { const u = Math.abs((i % 64) / 31.5 - 1), v = Math.abs((i >> 6) / 31.5 - 1), e = Math.max(0, 1 - Math.max(u, v)), f = Math.min(1, e / 0.34); im.data[i * 4 + 3] = 255 * f * f * (3 - 2 * f); } x.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); })();
  const N = 40, blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobT, color: 0x05060a, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N); blobs.frustumCulled = false; blobs.renderOrder = 2; group.add(blobs);
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, vertexShader: `varying vec2 vU; varying vec3 vC; void main() { vU = uv * 2.0 - 1.0; vC = instanceColor; vec4 p = modelViewMatrix * vec4( instanceMatrix[3].xyz, 1.0 ); float s = length( instanceMatrix[0].xyz ), d = -p.z; p.xy += position.xy * s * ( 0.7 + d * 0.010 ); p.xyz *= 1.0 - 0.3 / max( d, 0.6 ); gl_Position = projectionMatrix * p; }`, fragmentShader: `varying vec2 vU; varying vec3 vC; void main() { float r = length( vU ); float a = pow( max( 1.0 - r, 0.0 ), 3.0 ); gl_FragColor = vec4( vC * a, 1.0 ); }` }), N * 2); glow.frustumCulled = false; glow.setColorAt(0, new THREE.Color()); group.add(glow);

  const cars = [], laneAt = (p, i) => -p.w / 2 + 0.25 + (p.w - 0.5) / p.lanes * (Math.min(i, p.lanes - 1) + 0.5), p = {}, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const rel = (s, r) => { let d = s - r; d -= L * Math.round(d / L); return d; };
  function add(side, d, id, ln) { // side 0 = our carriageway, 1 = the other one
    const kind = KINDS.find(k => k[0] === id) ?? pick(), pr = proto(kind), base = side ? partner[Math.floor(ride.s / 16)] : ride.s, s = ((base + d) % L + L) % L; path.at(s, p); if (p.kind === 'uturn') return null;
    const lane = ln ?? clamp(kind[2] + (rnd() < 0.18 ? 1 : 0), 0, p.lanes - 1), v = kind[3] * (0.88 + rnd() * 0.26);
    for (const c of cars) if (Math.abs(rel(c.s, s)) < 13 + pr.size[2] && (c.lane === lane)) return null;
    const obj = new THREE.Group(), near = pr.near.clone(); near.visible = false; obj.add(near); let far = null; if (pr.far) { far = pr.far.clone(); obj.add(far); } const wheels = []; near.traverse(o => { if (o.name?.startsWith('wheel')) wheels.push(o); });
    const lat = laneAt(p, lane), c = { kind, size: pr.size, obj, near, far, wheels, s, side, lane, v, v0: v, lat, off: (rnd() - 0.5) * 0.5, latV: 0, spin: 0, ps: s, plat: lat, cd: 2 + rnd() * 8, passed: false, hit: 0, solid: null, x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, rx: 0, rz: 0, rxV: 0, rzV: 0, hazard: 0, halt: false, m: new THREE.Matrix4() }; { const sh = solidOf(kind); if (sh) c.solid = new Solid(sh, null, c); } group.add(obj); cars.push(c); return c;
  }
  /** where a car stands and how it leans, also for the bodies that hit it */
  function pose(c, cs, la, o) { path.at(cs, o); const t = la / (o.w / 2), bike = c.size[0] < 1; o.px = o.x + o.rx * la; o.pz = o.z + o.rz * la; o.py = o.y + 0.05 * (1 - Math.min(1, t * t)); o.h = o.a + Math.atan2(c.latV, Math.max(c.v, 3)) + (c.flip ? Math.PI : 0); e3.set(-Math.atan(o.grade) + c.rx, Math.PI / 2 - o.h, (bike ? clamp(c.latV * 0.12 + o.k * c.v * c.v / 9.8, -0.4, 0.4) : 0) + c.rz); return o; }
  const pp = {}; function settle(c) { pose(c, c.s, c.lat, pp); c.x = pp.px; c.y = pp.py; c.z = pp.pz; c.h = pp.h; c.vx = Math.cos(c.h) * c.v; c.vz = Math.sin(c.h) * c.v; c.solid?.set(c.m.compose(v3.set(c.x, c.y, c.z), q4.setFromEuler(e3), s3.set(1, 1, 1))); if (c.solid) { c.solid.vx = c.vx; c.solid.vz = c.vz; } }
  const max = ctx.quality.traffic; let started = false;
  function populate(first) { let t = 0; const ours = Math.round(max * 0.58); while (cars.length < max && t++ < 40) { const n0 = cars.filter(c => !c.side).length, side = n0 < ours ? 0 : 1; if (first) add(side, n0 === 0 ? 22 + rnd() * 30 : side ? rnd() * 700 - 150 : 24 + rnd() * 520); else if (side) add(1, -(420 + rnd() * 240) + 0); else add(0, ride.v > 9 || rnd() < 0.5 ? 330 + rnd() * 260 : -(90 + rnd() * 80)); } }
  const T = {
    cars, onPass: null, onBump: null,
    /** pictures and tests: put a chosen vehicle d metres ahead */
    put(id, d, lane) { if (!T.staged) { T.reset(); T.staged = true; } started = true; const c = add(0, d, id, lane); if (c) c.off = 0; return c; },
    reset() { crash.cancel(); for (const c of cars) c.obj.removeFromParent(); cars.length = 0; started = false; },
    crash,
    /** a hit car: pushed a little, rocks on its springs; after a fall it brakes and puts on its hazard lights */
    struck(c, n, power, stop) { const fx = Math.cos(c.h), fz = Math.sin(c.h), f = -(n.x * fx + n.z * fz), l = -(n.x * -fz + n.z * fx), k = Math.min(1, 1100 / (300 * c.size[2] * c.size[1])); c.rxV += -f * 1.1 * power * k; c.rzV += l * 1.5 * power * k; c.v = Math.max(0, c.v + f * power * 1.6 * k); c.latV += l * power * 0.7 * k; c.hit = 0.8; c.passed = true; if (stop) { c.halt = true; c.hazard = 14; } },
    /** after a fall: a free lane for the rider */
    clear(r) { for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; c.halt = false; if (c.hazard > 0) c.hazard = 5; const d = rel(c.s, r.s); if (Math.abs(d) < 60 && d > -40 - c.size[2] && d < 45 + c.size[2] / 2 && Math.abs(c.lat - r.lat) < c.size[0] / 2 + 2.1 && Math.hypot(c.x - r.pos.x, c.z - r.pos.z) < 70) { c.obj.removeFromParent(); cars.splice(i, 1); } } },
    warp(sec) { T.step(0, ride); for (let i = 0; i < sec * 30; i++) T.step(1 / 30, ride, true); },
    step(dt, ride, frozen) {
      if (!started) { started = true; populate(true); } else if (cars.length < max) populate(false);
      const base1 = partner[Math.floor(ride.s / 16) % partner.length];
      for (let i = cars.length - 1; i >= 0; i--) {
        const c = cars[i]; c.side = Math.abs(rel(c.s, ride.s)) < 700 ? 0 : 1; c.ps = c.s; c.plat = c.lat; path.at(c.s, p); c.cd -= dt;
        const d = rel(c.s, c.side ? base1 : ride.s); if (d < -(c.side ? 720 : 190) || d > (c.side ? 640 : 700) || p.kind === 'uturn') { c.obj.removeFromParent(); cars.splice(i, 1); continue; }
        // the nearest thing ahead in this lane, traffic or rider
        let gap = 1e9, vo = 0; for (const o of cars) { if (o === c || o.side !== c.side) continue; const g = rel(o.s, c.s) - (o.size[2] + c.size[2]) / 2; if (g > -1 && g < gap && Math.abs(o.lat - c.lat) < (o.size[0] + c.size[0]) / 2 + 0.25) { gap = g; vo = o.v; } }
        let rg = 1e9; if (!c.side) { rg = rel(ride.s, c.s) - 1 - c.size[2] / 2; if (rg > -0.5 && rg < gap && Math.abs(ride.lat - c.lat) < c.size[0] / 2 + 0.6) { gap = Math.max(0.5, rg); vo = ride.v; } }
        // a fallen bike or rider in the way: stop well before it
        let block = 0; for (const b of c.side ? [...crash.blocks, ride.pos] : crash.blocks) { const dx = b.x - c.x, dz = b.z - c.z; if (dx * dx + dz * dz > 6400) continue; const fx = Math.cos(c.h), fz = Math.sin(c.h), al = dx * fx + dz * fz - c.size[2] / 2, si = Math.abs(-dx * fz + dz * fx); if (al > -1 && si < c.size[0] / 2 + 1.1 && al - 1.5 < gap) { gap = Math.max(0.3, al - 1.5); vo = 0; block = al < c.v * c.v / 9 + 3 ? 1 : 0; } }
        const want = 3 + c.v * 1.3 + Math.max(0, c.v * (c.v - vo) / 6), a = clamp(1.6 * (1 - (c.v / c.v0) ** 4 - (want / Math.max(gap, 0.6)) ** 2), -5.5, 1.6); c.v = Math.max(0, c.v + (c.halt ? -7 : block ? Math.min(a, -8) : c.hit > 0 ? -2.5 : a) * dt); c.hit -= dt; if (c.hazard > 0) c.hazard -= dt;
        if (c.rx || c.rxV || c.rz || c.rzV) { c.rxV += (-c.rx * 95 - c.rxV * 4.2) * dt; c.rzV += (-c.rz * 80 - c.rzV * 3.8) * dt; c.rx = clamp(c.rx + c.rxV * dt, -0.12, 0.12); c.rz = clamp(c.rz + c.rzV * dt, -0.12, 0.12); if (Math.abs(c.rx) + Math.abs(c.rz) + Math.abs(c.rxV) * 0.1 + Math.abs(c.rzV) * 0.1 < 2e-4) c.rx = c.rz = c.rxV = c.rzV = 0; }
        // stuck behind something slow, or time to go back to the usual lane: move over if there is room
        if (c.cd < 0 && !crash.falling) { c.cd = 2.5 + rnd() * 5; const usual = clamp(c.kind[2], 0, p.lanes - 1), to = gap < 22 && vo < c.v0 - 1 ? c.lane + (c.lane < p.lanes - 1 ? 1 : -1) : c.lane !== usual ? c.lane + Math.sign(usual - c.lane) : c.lane; if (to !== c.lane) { const l = laneAt(p, to); let free = true; for (const o of cars) if (o !== c && o.side === c.side && Math.abs(o.lat - l) < 1.9 && Math.abs(rel(o.s, c.s)) < 9 + (o.size[2] + c.size[2]) / 2 + Math.max(0, (o.v - c.v) * 2.5)) free = false; if (!c.side && Math.abs(ride.lat - l) < 1.8 && Math.abs(rel(ride.s, c.s)) < 12 + Math.max(0, (ride.v - c.v) * 2.5)) free = false; if (free) c.lane = to; } }
        // hold the lane, with a little life in it; lean away from a rider close beside
        let target = laneAt(p, c.lane) + c.off + 0.10 * Math.sin(c.s * 0.021 + c.off * 20); if (!c.side && Math.abs(rel(ride.s, c.s)) < c.size[2] / 2 + 5) { const g = c.lat - ride.lat, room = c.size[0] / 2 + 0.42 + 0.9; if (Math.abs(g) < room) target += Math.sign(g || 1) * (room - Math.abs(g)) * 0.7; } target = clamp(target, -p.w / 2 + c.size[0] / 2 + 0.25, p.w / 2 - c.size[0] / 2 - 0.25);
        const wv = clamp((target - c.lat) * 0.9, -1.25, 1.25) * Math.min(1, c.v / 4); c.latV += clamp(wv - c.latV, -1.6 * dt, 1.6 * dt); c.lat += c.latV * dt; c.s += (c.flip ? -c.v : c.v) / Math.max(0.3, 1 - p.k * c.lat) * dt; if (c.s >= L) { c.s -= L; c.ps -= L; } c.spin += c.v * dt / 0.29;
        settle(c); if (c.side || frozen) continue;
        const ds = rel(ride.s, c.s), dl = ride.lat - c.lat, hw = c.size[0] / 2 + 0.36; if (crash.falling) continue;
        if (!c.passed && ds > 0 && ds < 4 && ride.v > c.v + 2.2) { c.passed = true; const air = Math.abs(dl) - hw; if (air < 0.95) T.onPass?.(1 - air / 0.95, c); } else if (ds < -14) c.passed = false;
      }
      if (!frozen) crash.meet(dt);
    },
    /** place everything between the last two steps */
    update(dt, moving, s) {
      if (!started) T.step(0, ride); const a = moving ? window.__game?.rig.alpha ?? 1 : 1; let n = 0, g = 0; const col = new THREE.Color();
      const lay = (x, y, z, pitch, yaw, w, l) => { if (n < N) { m4.compose(v3.set(x, y + 0.02, z), q4.setFromEuler(e3.set(pitch, yaw, 0)), s3.set(w, 1, l)); blobs.setMatrixAt(n++, m4); } };
      if (crash.falling) crash.shade(lay); else if (s) lay(s.px, s.py, s.pz, s.pitch, -s.yaw - Math.PI / 2, 0.62, 2.0);
      for (const c of cars) {
        const cs = c.ps + rel(c.s, c.ps) * a, la = c.plat + (c.lat - c.plat) * a; pose(c, cs, la, p); const x = p.px, y = p.py, z = p.pz, h = p.h, yaw = Math.PI / 2 - h, pitch = -Math.atan(p.grade), bike = c.size[0] < 1;
        c.obj.position.set(x, y, z); c.obj.rotation.copy(e3); const d2 = (x - ride.pos.x) ** 2 + (z - ride.pos.z) ** 2, near = !c.far || d2 < 38 * 38; c.near.visible = near; if (c.far) c.far.visible = !near; if (near) for (const w of c.wheels) w.rotation.x = c.spin; lay(x, y, z, pitch, yaw, c.size[0] * 1.22, c.size[2] * 1.12);
        if (d2 < 420 * 420) for (const sd of bike ? [0] : [-1, 1]) for (const f of [1, -1]) { if (g >= N * 2) break; const fx = Math.cos(h), fz = Math.sin(h), ew = c.size[0] * 0.36 * sd, el = c.size[2] / 2 * f; const toward = ((ride.pos.x - x) * fx + (ride.pos.z - z) * fz) * f; const blink = c.hazard > 0 && c.hazard % 0.8 > 0.36; if (toward < 1 && !blink) continue; const hh = Math.min(0.95, c.size[1] * (f > 0 ? 0.46 : 0.52)); m4.makeScale(f > 0 ? 0.62 : 0.40, 1, 1).setPosition(x + fx * el - fz * ew, y + hh, z + fz * el + fx * ew); glow.setMatrixAt(g, m4); col.setRGB(...(blink ? [3.4, 1.25, 0.12] : f > 0 ? [2.6, 1.9, 1.05] : c.halt || c.v < c.v0 * 0.7 ? [2.6, 0.22, 0.08] : [1.1, 0.09, 0.03])); glow.setColorAt(g++, col); }
      }
      blobs.count = n; blobs.instanceMatrix.needsUpdate = true; glow.count = g; glow.instanceMatrix.needsUpdate = true; if (glow.instanceColor) glow.instanceColor.needsUpdate = true; crash.update(moving ? dt : 0);
    },
  };
  crash.traffic = T; return T;
}
