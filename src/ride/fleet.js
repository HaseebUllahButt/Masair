// All vehicles in one drawing. Every model is kept in three forms (near with turning wheels and glass, middle,
// far); one batch holds them all, so sixty vehicles cost one draw for paint and metal and one for glass.
// What differs from vehicle to vehicle stands in a small picture the shader reads: how far the wheels have
// turned, brake and turn lamps, headlamps, paint, and the colour of the rider's shirt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const NEAR = 40, NEARS = 9, MID = 135, ROW = 3;
const PAINT = { // what one sees on the road here: mostly white and silver, a few colours
  mehran: [0xb4bfbe, 0xe9e6dc, 0xe9e6dc, 0x7d868b, 0x6f1f23, 0x2d4a5c, 0x8f9a78], alto: [0xeeeae3, 0xeeeae3, 0xaab2b6, 0x5b6469, 0x27415f, 0x8e2126], corolla: [0xb4bbc1, 0xe8e6e0, 0xe8e6e0, 0x23262b, 0x5f666b, 0x4c3a33, 0x8a8375], city: [0x94212c, 0xe8e6e0, 0x23262b, 0x9aa2a7, 0x33485d],
  bolan: [0xf2e9d9, 0xf2e9d9, 0xc9d0cc, 0x9fb0b4, 0xd8cba8], ravi: [0xdadfdc, 0xe9e3d2, 0x3f6a8a, 0xb8bdb9], hiace: [0xe8e7e2, 0xd4d4ce, 0xf0ead8, 0xb7bcbd], coach: [0xe5e6e0, 0xd9cfae, 0xc7d3da], bedford: [0xc52026, 0xc52026, 0x1d6a4b, 0x1f4f86, 0xd08a1c], cd70: [0x16171b, 0x16171b, 0xa3161c, 0xa3161c, 0x1f3557], cg125: [0xc52026, 0xc52026, 0x16171b, 0x16171b, 0x24466e], auto: [0xe9a730], qingqi: [0x187771, 0x9c2a26, 0x2f5f94, 0x3d7a3a],
};
const CLOTH = { cd70: 0xd1d0bb, cg125: 0x5e788e, auto: 0xd0b391, qingqi: 0xd0b391 }, SHIRTS = [0xd1d0bb, 0xe4e0d4, 0x8f9aa0, 0x5e788e, 0x3d4a5a, 0x7a6a52, 0xb29a72, 0x54614d, 0x2e3036, 0x8a5a48, 0xc9c4b4];
const TYPE = { headlights: 1, taillights: 2, indicator_left: 3, indicator_right: 4, glass: 6 };

/** one model as one shape; part = (kind of part, wheel height, wheel place, share of paint, or minus the share of cloth) */
function pack(group, id, paint, level) {
  const body = [], glass = [], P = new THREE.Color(paint ?? 0), C = CLOTH[id] ? new THREE.Color(level === 'far' ? 0x857766 : CLOTH[id]) : null, like = (r, g, b, c) => { const k = (r + g + b) / (c.r + c.g + c.b); return k > 0.55 && k < 1.12 && Math.abs(r - c.r * k) + Math.abs(g - c.g * k) + Math.abs(b - c.b * k) < 0.03 * (r + g + b) + 0.0015 ? k : 0; };
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  group.traverse(o => {
    if (!o.isMesh) return; const src = o.geometry, g = new THREE.BufferGeometry(), n = src.attributes.position.count, wheel = /^wheel/.test(o.name), type = wheel ? 5 : TYPE[o.name] ?? 0, col = new Float32Array(n * 3), part = new Float32Array(n * 4), c = src.attributes.color, a = src.attributes.position;
    for (let i = 0; i < n; i++) {
      const r = c ? c.getX(i) : 0.5, q = c ? c.getY(i) : 0.5, b = c ? c.getZ(i) : 0.5; col[i * 3] = r; col[i * 3 + 1] = q; col[i * 3 + 2] = b; let t = type, tint = 0;
      if (type === 0) { tint = paint != null ? like(r, q, b, P) : 0; if (!tint && C) { const k = like(r, q, b, C); if (k && a.getY(i) > 0.35) tint = -k; } if (level === 'mid') { const h = new THREE.Color(r, q, b).getHex(); if (h === 0xa60f1e && a.getZ(i) < 0) t = 2; else if (h === 0xc5ceca && a.getZ(i) > 0) t = 1; } }
      part[i * 4] = t; part[i * 4 + 1] = wheel ? o.position.y : 0; part[i * 4 + 2] = wheel ? o.position.z : 0; part[i * 4 + 3] = tint;
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a.count * 3), 3)); for (let i = 0; i < n; i++) g.attributes.position.setXYZ(i, a.getX(i), a.getY(i), a.getZ(i)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const nn = src.attributes.normal; for (let i = 0; i < n; i++) g.attributes.normal.setXYZ(i, nn.getX(i), nn.getY(i), nn.getZ(i));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('part', new THREE.BufferAttribute(part, 4)); g.setIndex(src.index ? Array.from(src.index.array) : Array.from({ length: n }, (_, i) => i)); g.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)); (type === 6 ? glass : body).push(g);
  });
  return { body: mergeGeometries(body), glass: glass.length ? mergeGeometries(glass) : null };
}

/** the middle of the right-hand lamp (type 1 head, 2 tail), for the glow round it; x = 0 when there is one lamp only */
function lampAt(g, type) {
  const p = g.attributes.position, q = g.attributes.part; let w = 0; for (let i = 0; i < p.count; i++) if (q.getX(i) === type) w = Math.max(w, Math.abs(p.getX(i))); const o = [0, 0, 0]; let n = 0; const pair = w > 0.3; for (let i = 0; i < p.count; i++) if (q.getX(i) === type && (!pair || p.getX(i) > w * 0.45)) { o[0] += p.getX(i); o[1] += p.getY(i); o[2] += p.getZ(i); n++; } if (!n) return null; for (let k = 0; k < 3; k++) o[k] /= n; if (!pair) o[0] = 0; return o;
}

export function prepareKind(m,id){
  const near = pack(m.fleet?.() ?? m.build(), id, m.meta?.paint, 'near'), mid = pack(m.mid?.() ?? m.lod(), id, m.meta?.paint, 'mid'), far = pack(m.lod(), id, m.meta?.paint, 'far');
      return { id, near, mid, far, lamps: [lampAt(near.body, 1), lampAt(near.body, 2)], size: [m.meta.width, m.meta.height, m.meta.length] };
}

export function unpackCars(cars){
  const geometry=data=>{
    if(!data)return null;
    const g=new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(data.index,1));
    for(const [name,[a,n]] of Object.entries(data.attrs))g.setAttribute(name,new THREE.BufferAttribute(a,n));
    return g;
  };
  return new Map(cars.map(({kind,shape})=>{
    for(const form of [kind.near,kind.mid,kind.far]){
      form.body=geometry(form.body);
      form.glass=geometry(form.glass);
    }
    shape.min=new THREE.Vector3().copy(shape.min);
    shape.box=new THREE.Box3().copy(shape.box);
    return [kind.id,{kind,shape}];
  }));
}

export class Fleet {
  constructor(ctx, ids, max = 110) {
    this.ctx = ctx; this.group = new THREE.Group(); this.group.name = 'vehicles'; this.kinds = new Map(); this.free = []; this.max = max; this.sort = [];
    const M = ctx.models ?? {}, all = [];
    for (const id of ids) {
      const m = M[id]; if (!m) continue; const k = ctx.prepared?.get(id)?.kind ?? prepareKind(m,id); this.kinds.set(id, k); all.push(k.near.body, k.mid.body, k.far.body);
    }
    if (!all.length) return; const sum = (L, f) => L.reduce((a, g) => a + (g ? f(g) : 0), 0), G = [...this.kinds.values()].map(k => k.near.glass);
    this.data = new THREE.DataTexture(new Float32Array(ROW * max * 4), ROW, max, THREE.RGBAFormat, THREE.FloatType); this.data.needsUpdate = true; this.lamps = ctx.uniforms?.lamps ?? { value: 0 };
    const mat = this.material(false), clear = this.material(true);
    this.body = new THREE.BatchedMesh(max, sum(all, g => g.attributes.position.count), sum(all, g => g.index.count), mat); this.glass = new THREE.BatchedMesh(max, Math.max(3, sum(G, g => g.attributes.position.count)), Math.max(3, sum(G, g => g.index.count)), clear);
    for (const b of [this.body, this.glass]) { b.sortObjects = b === this.glass; b.perObjectFrustumCulled = true; b.frustumCulled = false; b.layers.set(ctx.dynamicLayer); b.receiveShadow = b === this.body; b.castShadow = b === this.body; this.group.add(b); } this.body.name = 'vehicles'; this.glass.name = 'vehicle glass';
    for (const k of this.kinds.values()) { k.ids = [this.body.addGeometry(k.near.body), this.body.addGeometry(k.mid.body), this.body.addGeometry(k.far.body)]; k.clear = k.near.glass ? this.glass.addGeometry(k.near.glass) : -1; k.tris = [k.near.body, k.mid.body, k.far.body].map(g => g.index.count / 3); k.near = k.mid = k.far = null; }
    const first = this.kinds.values().next().value, anyClear = [...this.kinds.values()].find(k => k.clear >= 0); for (let i = 0; i < max; i++) { this.body.addInstance(first.ids[2]); this.body.setVisibleAt(i, false); if (anyClear) { this.glass.addInstance(anyClear.clear); this.glass.setVisibleAt(i, false); } this.free.push(max - 1 - i); }
  }
  material(clear) {
    const m = new THREE.MeshStandardMaterial({ name: clear ? 'glass' : 'body', vertexColors: true, roughness: clear ? 0.16 : 0.42, metalness: clear ? 0.18 : 0.13, side: THREE.DoubleSide, ...(clear ? { transparent: true, opacity: 0.64, depthWrite: false, forceSinglePass: true } : {}) });
    m.onBeforeCompile = sh => {
      sh.uniforms.fleet = { value: this.data }; sh.uniforms.fleetLamps = this.lamps;
      sh.vertexShader = `attribute vec4 part; uniform highp sampler2D fleet; varying vec4 vPart; varying vec4 vLamp;\n` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          int fi = int( getIndirectIndex( gl_DrawID ) ); vec4 f0 = texelFetch( fleet, ivec2( 0, fi ), 0 ), f1 = texelFetch( fleet, ivec2( 1, fi ), 0 ), f2 = texelFetch( fleet, ivec2( 2, fi ), 0 );
          vPart = part; vLamp = f0; float cw = cos( f0.x ), sw = sin( f0.x ); if ( part.x > 4.5 && part.x < 5.5 ) objectNormal.yz = vec2( cw * objectNormal.y - sw * objectNormal.z, sw * objectNormal.y + cw * objectNormal.z );`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          if ( part.x > 4.5 && part.x < 5.5 ) { vec2 q = transformed.yz - part.yz; transformed.yz = part.yz + vec2( cw * q.x - sw * q.y, sw * q.x + cw * q.y ); }`)
        .replace('#include <color_vertex>', `#include <color_vertex>
          { ivec2 at = ivec2( 0, int( getIndirectIndex( gl_DrawID ) ) ); if ( part.w > 0.0 ) vColor.rgb = texelFetch( fleet, at + ivec2( 1, 0 ), 0 ).rgb * part.w; else if ( part.w < 0.0 ) vColor.rgb = texelFetch( fleet, at + ivec2( 2, 0 ), 0 ).rgb * -part.w; }`);
      sh.fragmentShader = `uniform float fleetLamps; varying vec4 vPart; varying vec4 vLamp;\n` + sh.fragmentShader
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          if ( vPart.x < 0.5 ) roughnessFactor = vPart.w > 0.0 ? 0.33 : vPart.w < 0.0 ? 0.95 : roughnessFactor; else if ( vPart.x < 4.5 ) roughnessFactor = 0.21;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float t = vPart.x, e = 0.0; if ( t > 0.5 && t < 1.5 ) e = vLamp.w * 2.6; else if ( t > 1.5 && t < 2.5 ) e = fleetLamps * 0.6 + vLamp.y * 3.4; else if ( t > 2.5 && t < 3.5 ) e = max( vLamp.z, 0.0 ) * 4.5; else if ( t > 3.5 && t < 4.5 ) e = ( vLamp.z > 1.5 ? 1.0 : max( -vLamp.z, 0.0 ) ) * 4.5; totalEmissiveRadiance += vColor.rgb * e; }`);
    };
    m.customProgramCacheKey = () => 'fleet' + clear; return m;
  }
  /** a place in the batch for vehicle c, with its own paint */
  take(c, rnd) {
    const k = this.kinds.get(c.kind.id); if (!k || !this.free.length) return false; c.slot = this.free.pop(); c.level = 2; c.fleet = k; const P = PAINT[k.id] ?? [0xffffff], a = this.data.image.data, o = c.slot * ROW * 4, col = this.col ??= new THREE.Color(); col.set(P[rnd() * P.length | 0]); a[o + 4] = col.r; a[o + 5] = col.g; a[o + 6] = col.b; col.set(SHIRTS[rnd() * SHIRTS.length | 0]); a[o + 8] = col.r; a[o + 9] = col.g; a[o + 10] = col.b; this.body.setGeometryIdAt(c.slot, k.ids[2]); this.body.setVisibleAt(c.slot, true); return true;
  }
  drop(c) { if (c.slot == null) return; this.body.setVisibleAt(c.slot, false); this.glass.setVisibleAt(c.slot, false); this.free.push(c.slot); c.slot = null; }
  /** which form each vehicle has, from its distance d2 to the eye; the nearest few are drawn in full */
  choose(cars) {
    const S = this.sort; S.length = 0; for (const c of cars) if (c.slot != null) S.push(c); S.sort((a, b) => a.d2 - (a.level === 0 ? 60 : 0) - b.d2 + (b.level === 0 ? 60 : 0));
    for (let i = 0; i < S.length; i++) { const c = S[i], near = c.level === 0 ? NEAR + 4 : NEAR, mid = c.level === 1 ? MID + 8 : MID, L = i < NEARS && c.d2 < near * near ? 0 : c.d2 < mid * mid ? 1 : 2; if (L === c.level) continue; c.level = L; this.body.setGeometryIdAt(c.slot, c.fleet.ids[L]); if (c.fleet.clear >= 0) { if (L === 0) this.glass.setGeometryIdAt(c.slot, c.fleet.clear); this.glass.setVisibleAt(c.slot, L === 0); } }
  }
  /** m: where it stands; ind: -1 right, 1 left, 2 both, 0 none */
  set(c, m, spin, brake, ind, head) { if (c.slot == null) return; this.body.setMatrixAt(c.slot, m); if (c.level === 0 && c.fleet.clear >= 0) this.glass.setMatrixAt(c.slot, m); const a = this.data.image.data, o = c.slot * ROW * 4; a[o] = spin; a[o + 1] = brake; a[o + 2] = ind; a[o + 3] = head; }
  done() { if (this.data) this.data.needsUpdate = true; }
}
