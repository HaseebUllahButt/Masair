// All vehicles in one drawing. Every model is kept in three forms (near with turning wheels and glass, middle,
// far); one batch holds them all, so sixty vehicles cost one draw for paint and metal and one for glass.
// What differs from vehicle to vehicle stands in a small picture the shader reads: how far the wheels have
// turned, brake and turn lamps, headlamps, paint, and the colour of the rider's shirt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { ownDepth } from '../core/kinds.js';
import { solid } from '../look/solid.js';
import { paintFor, CLOTH, KINDS } from './mix.js'; // colours of the vehicles seen here

import { backOf } from '../models/rickshaw-backs.js';
const NEAR = 40, NEARS = 9, MID = 135, ROW = 3;
// A low sun turns tan cloth orange. Keep shirts distinct from faces and dark trousers.
const SHIRTS = [0xc7d6df, 0xe4e6e4, 0x90ada7, 0x618cae, 0xcbd1d9, 0x5d8d85, 0xa6c7e2, 0x7f93b6, 0xadcfc2, 0x879ba5, 0xe1e3df];
const TYPE = { headlights: 1, taillights: 2, indicator_left: 3, indicator_right: 4, glass: 6 };

/** one model as one shape; its list uv = (kind of part, wheel height, wheel place, share of paint, or minus the share of cloth) */
function pack(group, id, paint, level) {
  const body = [], glass = [], P = new THREE.Color(paint ?? 0), C = CLOTH[id] ? new THREE.Color(level === 'far' && id !== 'auto' ? 0x857766 : CLOTH[id]) : null, like = (r, g, b, c) => { const k = (r + g + b) / (c.r + c.g + c.b); return k > 0.55 && k < 1.12 && Math.abs(r - c.r * k) + Math.abs(g - c.g * k) + Math.abs(b - c.b * k) < 0.03 * (r + g + b) + 0.0015 ? k : 0; };
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  group.traverse(o => {
    if (!o.isMesh) return; const src = o.geometry, g = new THREE.BufferGeometry(), n = src.attributes.position.count, wheel = /^wheel/.test(o.name), only = /^(back|plate)(\d)$/.exec(o.name) /* a piece that one rickshaw shows and another not */, type = wheel ? 5 : TYPE[o.name] ?? 0, col = new Float32Array(n * 3), part = new Float32Array(n * 4), c = src.attributes.color, a = src.attributes.position;
    const gait = id === 'handcart' || id === 'donkey' ? src.attributes.uv : null;
    for (let i = 0; i < n; i++) {
      const r = c ? c.getX(i) : 0.5, q = c ? c.getY(i) : 0.5, b = c ? c.getZ(i) : 0.5; col[i * 3] = r; col[i * 3 + 1] = q; col[i * 3 + 2] = b; let t = type, tint = 0;
      if (type === 0 && !only) { tint = paint != null ? like(r, q, b, P) : 0; if (!tint && C) { const k = like(r, q, b, C); if (k && a.getY(i) > 0.35) tint = -k; } if (level === 'mid') { const h = new THREE.Color(r, q, b).getHex(); if (h === 0xa60f1e && a.getZ(i) < 0) t = 2; else if (h === 0xc5ceca && a.getZ(i) > 0) t = 1; } }
      part[i * 4] = t; part[i * 4 + 1] = wheel ? o.position.y : only?.[1] === 'back' ? +only[2] : 0; part[i * 4 + 2] = wheel ? o.position.z : only?.[1] === 'plate' ? +only[2] : 0; part[i * 4 + 3] = tint;
      if (gait && gait.getX(i) === -10) {
        part[i * 4] = 7;
        part[i * 4 + 1] = gait.getY(i);
        part[i * 4 + 2] = Math.max(0, 1 - a.getY(i) / .9) * (id === 'handcart' ? .58 : 1);
      }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a.count * 3), 3)); for (let i = 0; i < n; i++) g.attributes.position.setXYZ(i, a.getX(i), a.getY(i), a.getZ(i)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const nn = src.attributes.normal; for (let i = 0; i < n; i++) g.attributes.normal.setXYZ(i, nn.getX(i), nn.getY(i), nn.getZ(i));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(part, 4)); g.setIndex(src.index ? Array.from(src.index.array) : Array.from({ length: n }, (_, i) => i)); g.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)); (type === 6 ? glass : body).push(g);
  });
  return { body: mergeGeometries(body), glass: glass.length ? mergeGeometries(glass) : null };
}

/** the middle of the right-hand lamp (type 1 head, 2 tail), for the glow round it; x = 0 when there is one lamp only */
function lampAt(g, type) {
  const p = g.attributes.position, q = g.attributes.uv; let w = 0; for (let i = 0; i < p.count; i++) if (q.getX(i) === type) w = Math.max(w, Math.abs(p.getX(i))); const o = [0, 0, 0]; let n = 0; const pair = w > 0.3; for (let i = 0; i < p.count; i++) if (q.getX(i) === type && (!pair || p.getX(i) > w * 0.45)) { o[0] += p.getX(i); o[1] += p.getY(i); o[2] += p.getZ(i); n++; } if (!n) return null; for (let k = 0; k < 3; k++) o[k] /= n; if (!pair) o[0] = 0; return o;
}

// Shape keys are separate from the traffic kind. The driver still sees
// each loaded bike as its original model, with the same speed and size.
export function fleetModels(ids, models) {
  const list = [];
  for (const id of ids) {
    const model = models[id];
    if (!model) continue;
    list.push({id, key:id, model});
    for (const ride of model.rides ?? []) list.push({id, ...ride});
  }
  return list;
}

function rideKey(model, id, number) {
  if (!model?.rides || !number) return id;
  // Stable per vehicle. Leave the sequence used for traffic and paint alone.
  let share = (Math.imul(number, 0x9e3779b1) >>> 0) * 100 / 4294967296;
  for (const ride of model.rides) {
    share -= ride.share;
    if (share < 0) return ride.key;
  }
  return id;
}

export function prepareKind(m,id){
  const paintId = id === 'park-auto' ? 'auto' : id;
  const near = pack(m.fleet?.() ?? m.build(), paintId, m.meta?.paint, 'near'), mid = pack(m.mid?.() ?? m.lod(), paintId, m.meta?.paint, 'mid'), far = pack(m.lod(), paintId, m.meta?.paint, 'far');
      return { id, near, mid, far, lamps: [lampAt(near.body, 1), lampAt(near.body, 2)], size: [m.meta.width, m.meta.height, m.meta.length] };
}

/** the grid of a vehicle as it comes from the worker gets its three.js parts back */
export function unpackGrid(shape){
  if(shape){
    shape.min=new THREE.Vector3().copy(shape.min);
    shape.box=new THREE.Box3().copy(shape.box);
  }
  return shape;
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
    unpackGrid(shape);
    return [kind.key ?? kind.id,{kind,shape}];
  }));
}

// room for all kinds: points and corners of the bodies, then of the glass. The first kinds open the batch, the others come later into the same lists
// Reserve space for the loaded vehicles only when the mix expands past the original 21 kinds.
// Static shapes add 77,000 points and 154,000 indices plus 1,000 of each for glass.
// At 52 bytes a point and up to 4 per index, this adds at most 4.68 MB per copy.
// The six backs of the rickshaws need 9,000 points more (0.5 MB). All shapes together: 366,442 points, 764,856 corners.
const ROOM = Object.keys(KINDS).length > 21 ? [374000, 784000, 17000, 17000] : [285000, 634000, 16000, 16000];

/** paint or glass of all vehicles. data = the picture with one row for each of them */
function look(clear, notes, lit) { // paint and glass: the shader of all solid things
  return solid(new THREE.MeshStandardMaterial({ name: clear ? 'glass' : 'body', vertexColors: true, roughness: clear ? 0.15 : 0.42, metalness: clear ? 0.18 : 0.13, side: THREE.DoubleSide, ...(clear ? { transparent: true, opacity: 0.64, depthWrite: false, forceSinglePass: true } : {}) }), { vehicle: { notes, lit } });
}

// Alternate the shades of each model as it enters the market. These are positions
// in the palettes of mix.js. A van and a rickshaw each have three distinct colours.
const saloons = [.25, .58, .78, .18, .97, .9, .56, .3, .995, .8];
const vans = [.18, .91, .68];
const small = [.12, .55, .9];
export class Fleet {
  constructor(ctx, ids, max = 110) {
    this.ctx = ctx; this.group = new THREE.Group(); this.group.name = 'vehicles'; this.kinds = new Map(); this.free = []; this.max = max; this.sort = [];
    this.paintStep = [new Map(), new Map()];
    this.paints = new WeakMap();
    const M = ctx.models ?? {}, all = [];
    for (const {id,key,model} of fleetModels(ids,M)) {
      if (ctx.prepared && ctx.later && !ctx.prepared.has(key)) continue; // it comes a moment later: more()
      const k = ctx.prepared?.get(key)?.kind ?? prepareKind(model,id);
      this.kinds.set(key,k);
      all.push(k.near.body, k.mid.body, k.far.body);
    }
    if (!all.length) return; const sum = (L, f) => L.reduce((a, g) => a + (g ? f(g) : 0), 0), G = [...this.kinds.values()].map(k => k.near.glass);
    this.data = new THREE.DataTexture(new Float32Array(ROW * max * 4), ROW, max, THREE.RGBAFormat, THREE.FloatType); this.data.needsUpdate = true; this.lit = true;
    const mat = this.material(false), clear = this.material(true);
    const size = [sum(all, g => g.attributes.position.count), sum(all, g => g.index.count), Math.max(3, sum(G, g => g.attributes.position.count)), Math.max(3, sum(G, g => g.index.count))].map((n, i) => ctx.later ? Math.max(n, ROOM[i]) : n);
    this.body = new THREE.BatchedMesh(max, size[0], size[1], mat); this.glass = new THREE.BatchedMesh(max, size[2], size[3], clear); this.news = 0;
    for (const b of [this.body, this.glass]) { b.sortObjects = b === this.glass; b.perObjectFrustumCulled = true; b.frustumCulled = false; b.layers.set(ctx.dynamicLayer); b.receiveShadow = b === this.body; b.castShadow = b === this.body; this.group.add(ownDepth(b)); } this.body.name = 'vehicles'; this.glass.name = 'vehicle glass'; this.glass._matricesTexture.dispose(); this.glass._matricesTexture = this.body._matricesTexture; /* the same vehicles at the same places: sent once */
    for (const k of this.kinds.values()) this.shape(k);
    const first = this.kinds.values().next().value, anyClear = [...this.kinds.values()].find(k => k.clear >= 0); for (let i = 0; i < max; i++) { this.body.addInstance(first.ids[2]); this.body.setVisibleAt(i, false); if (anyClear) { this.glass.addInstance(anyClear.clear); this.glass.setVisibleAt(i, false); } this.free.push(max - 1 - i); }
    ctx.fleet = this; // the parked cars of the city (city/parked.js) use the same shapes
  }
  /** also for the parked ones (city/parked.js), with their own data and lamps */
  material(clear) { return look(clear, this.data, this.lit); }
  /** puts the three forms of one kind into the batch */
  shape(k) {
    for (const [b, l] of [[this.body, [k.near.body, k.mid.body, k.far.body]], [this.glass, k.near.glass ? [k.near.glass] : []]]) { let v = b._nextVertexStart, i = b._nextIndexStart; for (const g of l) { v += g.attributes.position.count; i += g.index.count; } if (v > b._maxVertexCount || i > b._maxIndexCount) b.setGeometrySize(Math.max(v, b._maxVertexCount), Math.max(i, b._maxIndexCount)); } // ROOM was too small: works, but costs a stop
    k.ids = [this.body.addGeometry(k.near.body), this.body.addGeometry(k.mid.body), this.body.addGeometry(k.far.body)]; k.clear = k.near.glass ? this.glass.addGeometry(k.near.glass) : -1; k.tris = [k.near.body, k.mid.body, k.far.body].map(g => g.index.count / 3); k.near = k.mid = k.far = null;
  }
  /** one more kind, after the start. news tells the parked ones (city/parked.js) */
  more(k) { this.shape(k); this.kinds.set(k.key ?? k.id, k); this.news++; }
  /** a place in the batch for vehicle c, with its own paint */
  take(c, rnd) {
    const id = c.kind.id;
    const k = this.kinds.get(rideKey(this.ctx.models?.[id], id, c.id)) ?? this.kinds.get(id);
    if (!k || !this.free.length) return false;
    c.slot = this.free.pop();
    c.level = 2;
    c.fleet = k;
    const a = this.data.image.data, o = c.slot * ROW * 4, col = this.col ??= new THREE.Color();
    let swatch = rnd();
    const saved = this.paints.get(c);
    const step = this.paintStep[c.road];
    const north = c.road === 0 ? c.s : 21500 - c.s;
    const market = step && north > 300 && north < 9000 && this.ctx.time?.id !== 'night';
    if (market && !saved) {
      const set = c.bike || id === 'auto' ? small : c.kind.bus || id === 'ravi' ? vans : saloons;
      const i = step.get(id) ?? Math.floor(swatch * set.length);
      swatch = set[i];
      step.set(id, (i + 1) % set.length);
    }
    const body = paintFor(id, rnd, c.kind.age, swatch);
    const shirt = SHIRTS[rnd() * SHIRTS.length | 0];
    const own = id === 'auto' ? backOf(c.id) : null; // the back of a rickshaw, its plate, and the colours that go with it
    const cloth = own ? own.canvas : shirt;
    if (market && !saved) this.paints.set(c, { body, cloth });
    col.set(own?.paint ?? saved?.body ?? body).toArray(a, o+4);
    a[o+7] = own?.back ?? 0;
    a[o+11] = own?.plate ?? 0;
    col.set(saved?.cloth ?? cloth).toArray(a, o+8);
    this.body.setGeometryIdAt(c.slot, k.ids[2]);
    this.body.setVisibleAt(c.slot, true);
    return true;
  }
  drop(c) { if (c.slot == null) return; this.body.setVisibleAt(c.slot, false); this.glass.setVisibleAt(c.slot, false); this.free.push(c.slot); c.slot = null; }
  /** which form each vehicle has, from its distance d2 to the eye; the nearest few are drawn in full */
  choose(cars) {
    const S = this.sort, edge = (NEAR + 4) ** 2 + 60; let close = 0; S.length = 0; for (const c of cars) if (c.slot != null) { S.push(c); if (c.d2 < edge) close++; } if (close > NEARS) S.sort((a, b) => a.d2 - (a.level === 0 ? 60 : 0) - b.d2 + (b.level === 0 ? 60 : 0)); // the order counts only when more are close than may be drawn in full
    for (let i = 0; i < S.length; i++) { const c = S[i], near = c.level === 0 ? NEAR + 4 : NEAR, mid = c.level === 1 ? MID + 8 : MID, L = (i < NEARS || close <= NEARS) && c.d2 < near * near ? 0 : c.d2 < mid * mid ? 1 : 2; if (L === c.level) continue; c.level = L; this.body.setGeometryIdAt(c.slot, c.fleet.ids[L]); if (c.fleet.clear >= 0) { if (L === 0) this.glass.setGeometryIdAt(c.slot, c.fleet.clear); this.glass.setVisibleAt(c.slot, L === 0); } }
  }
  /** m: where it stands; ind: -1 right, 1 left, 2 both, 0 none */
  set(c, m, spin, brake, ind, head) { if (c.slot == null) return; m.toArray(this.body._matricesTexture.image.data, c.slot * 16); const a = this.data.image.data, o = c.slot * ROW * 4; a[o] = spin; a[o + 1] = brake; a[o + 2] = ind; a[o + 3] = head; }
  done() { if (this.data) this.data.needsUpdate = this.body._matricesTexture.needsUpdate = true; }
}
