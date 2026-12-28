// Reeds, silver kans grass, tufts, wild flowers and fallen leaves. A few shapes, drawn many times near the rider only.
import * as THREE from 'three';
import { MIRROR } from './water.js';
import { BEDS, TREE_AT } from './plan.js';

const rnd = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 2246822519); seed = Math.imul(seed ^ seed >>> 13, 3266489917); return ((seed ^= seed >>> 16) >>> 0) / 4294967296; };
export const KIND = { reed: 0, kans: 1, tuft: 2, flower: 3, litter: 4, pads: 5 };

class Shape {
  constructor(seed) { this.p = []; this.n = []; this.c = []; this.s = []; this.i = []; this.R = rnd(seed); }
  v(p, n, c, sway) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.s.push(sway); return this.p.length / 3 - 1; }
  /** a blade that bends over: foot, height, way, bend, width, colours at foot and tip */
  blade(x, z, h, a, bend, w, c0, c1, parts = 3, tone = 1, thin = .96) {
    const dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx; let last = null;
    for (let k = 0; k <= parts; k++) { const t = k / parts, r = bend * h * t * t, y = h * (t - .18 * bend * t * t), g = c0.map((q, i) => (q + (c1[i] - q) * t) * tone), W = w * (1 - t * t * thin) * .5, P = [x + dx * r, y, z + dz * r], N = [dx * .25, .92, dz * .25];
      const now = k === parts && thin > .9 ? [this.v(P, N, g, t * h)] : [this.v([P[0] + sx * W, P[1], P[2] + sz * W], N, g, t * h), this.v([P[0] - sx * W, P[1], P[2] - sz * W], N, g, t * h)];
      if (last) { if (now.length === 2) this.i.push(last[0], last[1], now[1], last[0], now[1], now[0]); else this.i.push(last[0], last[1], now[0]); } last = now; }
    return [x + dx * bend * h, h * (1 - .18 * bend), z + dz * bend * h];
  }
  /** a soft plume or a flower head: two crossed leaves */
  plume(at, a, len, w, c, lean = .35, y = 0) { for (const q of [0, 1.57]) { const dx = Math.cos(a), dz = Math.sin(a), sx = Math.cos(a + 1.57 + q) * w, sz = Math.sin(a + 1.57 + q) * w, s = at[1] + y, N = [0, 1, 0], P = (t, k) => [at[0] + dx * lean * len * t * t + sx * k, at[1] - .02 + len * t, at[2] + dz * lean * len * t * t + sz * k]; const b = [this.v(P(0, 0), N, c.map(q => q * .8), s), this.v(P(.35, 1), N, c, s), this.v(P(.35, -1), N, c, s), this.v(P(1, 0), N, c.map(q => Math.min(1, q * 1.12)), s)]; this.i.push(b[0], b[1], b[2], b[1], b[3], b[2]); } }
  /** the feather of kans grass: one full spindle that nods to its side, seen from any side as two crossed leaves */
  feather(at, a, len, w, c, nod) { const dx = Math.cos(a), dz = Math.sin(a), W = [.18, .8, 1, .62, 0], T = [0, .22, .5, .8, 1]; for (const q of [.4, 1.97]) { const sx = Math.cos(a + 1.57 + q) * w, sz = Math.sin(a + 1.57 + q) * w; let l = null; for (let k = 0; k < 5; k++) { const t = T[k], P = j => [at[0] + dx * nod * len * t * t + sx * W[k] * j, at[1] - .05 + len * t * (1 - nod * .3 * t), at[2] + dz * nod * len * t * t + sz * W[k] * j], col = c.map(v => v * (.78 + .34 * t)), n = k === 4 ? [this.v(P(0), [0, 1, 0], col, at[1])] : [this.v(P(1), [0, 1, 0], col, at[1]), this.v(P(-1), [0, 1, 0], col, at[1])]; if (l) { if (n.length === 2) this.i.push(l[0], l[1], n[1], l[0], n[1], n[0]); else this.i.push(l[0], l[1], n[0]); } l = n; } } }
  leaf(x, y, z, r, a, tilt, c) { const N = [0, 1, 0], P = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + tilt * (u + r) * .5, z + Math.sin(a) * u + Math.cos(a) * v], b = [this.v(P(-r, 0), N, c, 0), this.v(P(0, r * .5), N, c, 0), this.v(P(r, 0), N, c, 0), this.v(P(0, -r * .5), N, c, 0)]; this.i.push(b[0], b[1], b[2], b[0], b[2], b[3]); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); return g; }
}
/** the shape of each kind, in parts (core/parts.js) */
export function* shapes() {
  const a = new Shape(11), b = new Shape(12), c = new Shape(13), d = new Shape(14), e = new Shape(15), f = new Shape(16), T = 6.283;
  yield; for (let i = 0; i < 17; i++) { const R = a.R, r = .42 * Math.sqrt(R()), q = R() * T, h = 1.25 + R() * 1.0, k = R(), tip = a.blade(Math.cos(q) * r, Math.sin(q) * r, h, q + (R() - .5) * 1.4, .10 + R() * .34, .034 + R() * .02, [.035, .055, .020], k < .3 ? [.42, .33, .13] : [.17 + .1 * k, .25 + .06 * k, .055], 3, .85 + .3 * R()); if (i % 4 === 1) a.plume(tip, q, .26, .028, [.20, .105, .045], .2, 0); }
  yield; for (let i = 0; i < 15; i++) { const R = b.R, r = .3 * Math.sqrt(R()), q = R() * T; b.blade(Math.cos(q) * r, Math.sin(q) * r, .75 + R() * .75, q + (R() - .5), .45 + R() * .4, .022, [.050, .062, .022], [.36, .31, .13], 3, .85 + .3 * R()); }
  yield; for (let i = 0; i < 6; i++) { const R = b.R, r = .2 * Math.sqrt(R()), q = R() * T, tip = b.blade(Math.cos(q) * r, Math.sin(q) * r, 1.45 + R() * .5, q, .12 + R() * .12, .026, [.10, .11, .04], [.27, .23, .12], 2, 1, .25); b.feather(tip, q, .34 + R() * .12, .034, [.33, .26, .175], .45); }
  yield; for (let i = 0; i < 24; i++) { const R = c.R, r = .52 * Math.pow(R(), .7), q = R() * T, k = R(); c.blade(Math.cos(q) * r, Math.sin(q) * r, (.20 + R() * .32) * (1.15 - r * .7), q + (R() - .5), .4 + R() * .5, .020 + R() * .01, [.032, .055, .016], [.13 + .14 * k, .24 + .03 * k, .055], 2, .85 + .3 * R()); }
  yield; for (let i = 0; i < 12; i++) { const R = d.R, q = R() * T, r = .42 * Math.sqrt(R()); d.blade(Math.cos(q) * r, Math.sin(q) * r, .16 + R() * .16, q, .6, .024, [.032, .058, .018], [.10, .20, .05], 2); }
  yield; for (let i = 0; i < 11; i++) { const R = d.R, q = R() * T, r = .46 * Math.sqrt(R()), h = .20 + R() * .24, x = Math.cos(q) * r, z = Math.sin(q) * r, tip = d.blade(x, z, h, q, .2, .010, [.05, .09, .03], [.08, .15, .04], 1), N = [0, 1, 0], s = .038 + R() * .022; for (let k = 0; k < 5; k++) { const w = k / 5 * T + q, w2 = w + .55, P = (g, l, y) => [tip[0] + Math.cos(g) * l, tip[1] + y, tip[2] + Math.sin(g) * l], v0 = d.v([tip[0], tip[1] + .004, tip[2]], N, [2.0, 1.55, .25], h), v1 = d.v(P(w - .5, s, .016), N, [-1, -1, -1], h), v2 = d.v(P(w + .5, s, .016), N, [-1, -1, -1], h); void w2; d.i.push(v0, v1, v2); } }
  yield; for (let i = 0; i < 11; i++) { const R = e.R, k = R(); e.leaf((R() - .5) * 1.7, .012 + R() * .012, (R() - .5) * 1.7, .045 + R() * .035, R() * T, (R() - .4) * .5, k < .5 ? [.26, .13, .040] : k < .8 ? [.34, .21, .055] : [.16, .072, .030]); }
  yield; for (let i = 0; i < 9; i++) { const R = f.R, x = (R() - .5) * 2.2, z = (R() - .5) * 2.2, r = .12 + R() * .13, q = R() * T, N = [0, 1, 0], g = [.045 + .03 * R(), .115 + .04 * R(), .035], m = f.v([x, .012, z], N, g.map(v => v * .8), 0); let last = null; for (let k = 0; k <= 7; k++) { const w = q + .25 + k / 7 * 5.8, n = f.v([x + Math.cos(w) * r, .018, z + Math.sin(w) * r], N, g, 0); if (last != null) f.i.push(m, n, last); last = n; } if (i % 4 === 0) f.plume([x, .02, z], q, .10, .05, [.85, .42, .55], .1); }
  const all = []; for (const s of [a, b, c, d, e, f]) { yield; all.push(s.geometry()); } return all;
}
const BLOOM = [[.90, .84, .72], [.86, .62, .10], [.62, .16, .30], [.46, .30, .66], [.86, .33, .10]];

export function material(ctx) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9, metalness: 0 }); m.name = 'plants';
  m.onBeforeCompile = s => { s.uniforms.time = ctx.uniforms.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform float time; varying float vUp;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n #ifdef USE_INSTANCING_COLOR\n if ( color.r < 0.0 ) vColor.rgb = instanceColor; else { float k_ = dot( instanceColor, vec3( 0.3333 ) ); vColor.rgb = color.rgb * ( 0.72 + 0.6 * fract( k_ * 7.31 ) ); }\n #endif')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vUp = sway; { vec3 wp = ( instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz; float g = sin( time * 0.9 + wp.x * 0.11 + wp.z * 0.08 ) * 0.6 + 0.4 * sin( time * 2.3 + wp.x * 0.9 + position.x * 3.0 + wp.z ); transformed.x += g * sway * sway * 0.045; transformed.z += g * sway * sway * 0.028; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0'))
      .replace('#include <aomap_fragment>', `float low_ = smoothstep( -0.05, 0.75, vUp ); reflectedLight.indirectDiffuse *= mix( 0.75, 2.1, low_ ); reflectedLight.directDiffuse *= mix( 0.30, 0.62, low_ );
        #if NUM_DIR_LIGHTS > 0
        { vec3 sd = SUN_AT; float th = pow( max( dot( normalize( SEEN ), sd ), 0.0 ), 3.0 ), sh = 1.0;
          #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
          if ( th > 0.02 ) sh = 0.25 + 0.75 * sunShadow();
          #endif
          reflectedLight.directDiffuse += th * sh * low_ * diffuseColor.rgb * directionalLights[ 0 ].color * vec3( 0.17, 0.145, 0.075 ); }
        #endif
        reflectedLight.directSpecular *= 0.25;`); };
  m.customProgramCacheKey = () => 'pindi-plants'; return m;
}

/** sets of plants by name: Float32Array [kind, x, y, z, size, turn, tone, ...]. Only what is near is drawn. */
export class Plants {
  constructor(ctx, group, shapes, caps = [520, 620, 5200, 1500, 900, 60]) {
    this.sets = new Map(); this.green = { visible: false, userData: { plants: [] } }; /* reeds and tufts: city/trees.js draws them */ this.at = new THREE.Vector3(1e9, 0, 0); this.look = new THREE.Vector3(); this.dirty = true; const mat = material(ctx), k = [.45, .7, 1, 1][ctx.quality.level]; this.far = [150, 125, 38 + 14 * k, 42 + 14 * k, 30, 60];
    this.mesh = shapes.map((g, i) => { const m = new THREE.InstancedMesh(g, mat, Math.round(caps[i] * k)); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = i < 2; m.name = 'plants ' + Object.keys(KIND)[i]; m.userData.background = true; if (i < 2) m.layers.enable(MIRROR); group.add(m); return m; });
  }
  /** trees: the list of the city that draws reeds and tufts from leaf cards */
  lend(trees) { this.trees = trees; trees.beds.add(this.green); this.dirty = true; }
  set(name, a) { if (a?.length) this.sets.set(name, a); else if (!this.sets.delete(name)) return; this.dirty = true; }
  update(p, dir) {
    if (!this.dirty && this.at.distanceToSquared(p) < 25 && this.look.dot(dir) > .93) return; this.dirty = false; this.at.copy(p); this.look.copy(dir); const n = this.mesh.map(() => 0), F = this.far, green = [], leafy = this.trees;
    for (const a of this.sets.values()) { if (Math.hypot(a[1] - p.x, a[3] - p.z) > 260) continue;
      for (let i = 0; i < a.length; i += 7) { const k = a[i]; if (leafy && (k === KIND.reed || k === KIND.tuft)) { const reed = k === KIND.reed, s = a[i + 4], t = a[i + 6], x = a[i + 1], z = a[i + 3], e = reed ? 125 : 80; if ((x - p.x) ** 2 + (z - p.z) ** 2 < e * e) green.push(2, x, a[i + 2] - .04, z, s * (reed ? .55 : .46), s * (reed ? 1.75 + t * .5 : .42 + t * .16), s * (reed ? .55 : .46), a[i + 5], t); continue; } const m = this.mesh[k], dx = a[i + 1] - p.x, dz = a[i + 3] - p.z, d = dx * dx + dz * dz; if (d > F[k] * F[k] || n[k] >= m.instanceMatrix.count || d > 100 && dx * dir.x + dz * dir.z < -.15 * Math.sqrt(d)) continue;
        const s = a[i + 4] * Math.min(1, (F[k] - Math.sqrt(d)) / (F[k] * .22)), t = a[i + 5], c = Math.cos(t) * s, q = Math.sin(t) * s, e = m.instanceMatrix.array, o = n[k] * 16; e[o] = c; e[o + 1] = 0; e[o + 2] = -q; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = s * (.85 + a[i + 6] * .3); e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = q; e[o + 9] = 0; e[o + 10] = c; e[o + 11] = 0; e[o + 12] = a[i + 1]; e[o + 13] = a[i + 2]; e[o + 14] = a[i + 3]; e[o + 15] = 1;
        const b = BLOOM[(a[i + 6] * 4.999) | 0], w = m.instanceColor.array, j = n[k]++ * 3; w[j] = b[0] + a[i + 6] * .01; w[j + 1] = b[1]; w[j + 2] = b[2] + (a[i + 6] * 37 % 1) * .05; } }
    if (leafy) { this.green.userData.plants = green; this.green.visible = green.length > 0; leafy.dirty = true; }
    this.mesh.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[k] * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n[k] * 3); m.instanceColor.needsUpdate = true; });
  }
}

/** clumps of reeds, grass and flowers for the bank round a stop. free(x, z) = nothing stands there */
export function* bankPlants(stop, gauge, height, free, seed) {
  const R = rnd(seed), out = [], put = (k, x, z, s, y) => out.push(k, x, y ?? height(x, z), z, s, R() * 6.283, R());
  const beds = []; // reeds grow in beds of very different size, with open water between them
  for (let i = 0; i < 5000 && beds.length < 60; i++) { if (!(i & 63)) yield; const a = R() * 6.283, d = 9 + R() * 105, x = stop.ex + Math.cos(a) * d, z = stop.ez + Math.sin(a) * d, sd = gauge(x, z); if (sd > .5 || sd < -5 || beds.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2] + 5.5)) continue; const f = (x - stop.ex) * stop.lx + (z - stop.ez) * stop.lz; if (!free(x, z)) continue; beds.push([x, z, (f > 0 && d < 24 ? .9 : 1.3) + R() * R() * 5]); }
  for (const [u, v, r] of BEDS[stop.id]) beds.push([...stop.at(u, v), r]);
  for (const [x, z, r] of beds) for (let i = (yield, 0), n = Math.round(4 + r * r * 1.5); i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * r, px = x + Math.cos(a) * q * 1.3, pz = z + Math.sin(a) * q, sd = gauge(px, pz); if (sd > 1.4 || sd < -6.5 || !free(px, pz)) continue; put(KIND.reed, px, pz, (.75 + R() * .5) * (1.12 - q / r * .35), Math.max(height(px, pz), 26.5)); }
  for (const [x, z, r] of beds) if (R() < .5) for (let i = 0; i < 3; i++) { const a = R() * 6.283, px = x + Math.cos(a) * (r + 1.4), pz = z + Math.sin(a) * (r + 1.4); if (gauge(px, pz) < -2.2 && free(px, pz)) put(KIND.pads, px, pz, .8 + R() * .5, 27.32); }
  for (let i = 0; i < 12000; i++) { if (!(i & 63)) yield; const a = R() * 6.283, d = 5 + Math.pow(R(), .8) * 80, x = stop.ex + Math.cos(a) * d, z = stop.ez + Math.sin(a) * d, sd = gauge(x, z); if (sd < 1.2 || !free(x, z)) continue; const patch = Math.sin(x * .21) + Math.sin(z * .17 + 2) + Math.sin((x + z) * .09), k = R();
    if (sd < 9 && patch > .2 && k < .22) put(KIND.kans, x, z, .75 + R() * .5); else if (patch > 1.0 && k < .5) put(KIND.flower, x, z, .8 + R() * .6); else if (k < .9) put(KIND.tuft, x, z, (.7 + R() * .8) * (sd < 6 ? 1.25 : 1)); else put(KIND.litter, x, z, .9 + R() * .4); }
  // leaves under the old tree and along the foot of the wall
  for (let i = 0; i < 46; i++) { const w = stop.wall, [tu, tv] = TREE_AT[stop.id], u = i < 30 ? tu + (R() - .5) * 11 : w.from + R() * (w.to - w.from), v = i < 30 ? tv + (R() - .3) * 5.4 : -.95 - R() * .4; if (u < w.from + 1 || u > w.to - 1 || v > -.95 || v < -w.deep + 1) continue; const [x, z] = stop.at(u, v); put(KIND.litter, x, z, .55 + R() * .5, stop.top + .004); }
  return new Float32Array(out);
}

/** reeds and silver grass along a stretch of shore, in pieces: calls set(name, list) */
export function* shorePlants(set, box, gauge, height, free) {
  const R = rnd(977), cells = new Map(), [x0, z0, x1, z1] = box, put = (k, x, z, s) => { const id = Math.floor(x / 48) + '_' + Math.floor(z / 48); (cells.get(id) ?? cells.set(id, []).get(id)).push(k, x, Math.max(height(x, z), 26.5), z, s, R() * 6.283, R()); };
  for (let i = 0; i < 26000; i++) { if (!(i & 63)) yield; const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), sd = gauge(x, z); if (sd < -5 || sd > 11 || !free(x, z)) continue; const bed = Math.sin(x * .11 + z * .07) + Math.sin(z * .23 - x * .05 + 1) + Math.sin((x - z) * .043);
    if (sd < 1.2) { if (bed > .7 && sd > -4.4) put(KIND.reed, x, z, .8 + R() * .5); } else if (bed > .1 && R() < .5) put(KIND.kans, x, z, .75 + R() * .55); else if (R() < .5) put(KIND.tuft, x, z, .9 + R() * .8); }
  for (const [id, a] of cells) set('shore ' + id, new Float32Array(a));
}
