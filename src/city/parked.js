// The parked cars, vans, coaches and rickshaws. They have the same shapes as the moving ones: the traffic has put them
// on the graphics card already (ride/fleet.js), and this file only lists where they stand. One draw for the bodies and
// one for the glass, however many there are; a third for the dark patch under the near ones. layout.js says what stands where; the footprints there stay the limit.
import * as THREE from 'three';
import { ownDepth } from '../core/kinds.js';
import { patch } from '../core/pictures.js';
import { simple } from '../look/simple.js';
import { paintFor } from '../ride/mix.js';
import { dice } from './mesh.js';
import { PARKED } from './sizes.js';
import { bikeBoxes } from './bikes.js';

/** which models may stand on a place, and how often: those that fit its footprint in layout.js (guessed from docs/TRAFFIC.md) */
export const FIT = {
  car: { mehran: 5, cultus: 5, corolla: 5, oldcorolla: 3, bolan: 2, alto: 3, city: 2, civic: 1, wagonr: 1, swift: 1 },
  van: { bolan: 6, every: 3, 'park-raviLoad': 4, mehran: 3, alto: 1 }, rickshaw: { 'park-auto': 1 }, coach: { coach: 1 },
  // models/kerb.js: they only stand, nobody drives them
  pickup: { 'park-raviLoad': 1 }, truck: { 'park-shehzore': 1 }, tanker: { 'park-tanker': 1 }, hiace: { 'park-hiaceDoor': 1 }, qingqi: { 'park-qingqiFull': 1 }, donkey: { 'park-donkey': 1 }, barrow: { 'park-handcart': 1 },
  loadbike: { 'park-family': 3, 'park-bikeLoad': 4, 'park-scooter': 2, 'park-delivery': 2 },
};
export const SHRINK = { coach: .94, 'park-raviLoad': .97 }; // by place or by model
const scale = (type, id) => SHRINK[id] ?? SHRINK[type] ?? 1;
/** parked rickshaws: [body, canvas]. Greens of several ages, some blue, some yellow roofs */
const AUTOS = [[0x259542, 0x164198], [0x14643a, 0x20212b], [0x5a9a4c, 0xd2a02a], [0x24598c, 0x20212b], [0x2f6f5e, 0xc9a13a], [0x7c9448, 0x3a4a3c], [0x1f4f7a, 0xd8ab35], [0x1d7a3c, 0x6b5a48]];
const SAND = new THREE.Color(0xa3937a), ROW = 3;
/** one parked vehicle from its place in the layout: always the same model and paint */
export function choose(type, seed) {
  const R = dice('parked' + seed), list = Object.entries(FIT[PARKED[type]]); let k = R() * list.reduce((a, b) => a + b[1], 0), id = list[0][0]; for (const [n, share] of list) { if ((k -= share) < 0) { id = n; break; } }
  const own = id === 'park-auto' ? AUTOS[dice('auto' + seed)() * AUTOS.length | 0] : null, c = new THREE.Color(own ? own[0] : paintFor(id.replace('park-', ''), R)), top = new THREE.Color(own?.[1] ?? 0x4d4a45); if (R.is(.5)) c.lerp(SAND, R.in(.12, .45)); if (own) top.lerp(SAND, R.in(0, .25)); return { id, c, top }; // every second one has stood in the dust for some time
}

export class Parked {
  constructor(ctx, group, level) {
    this.ctx = ctx; this.group = group; this.cells = new Map(); this.all = []; this.max = 260; this.near = [13, 25, 25, 32][level]; this.most = [2, 4, 7, 9][level]; this.mid = [40, 62, 85, 130][level]; this.end = [240, 330, 450, 600][level]; this.last = new THREE.Vector3(1e9, 0, 0); this.dirty = true;
  }
  /** list: x, y, z, rx, rz, type, seed for each vehicle of one cell; null = the cell is gone */
  set(id, list) {
    if (!list?.length && !this.cells.has(id)) return; for (const c of this.cells.get(id) ?? []) this.free(c); this.cells.delete(id); this.dirty = true; if (!list?.length) return; const out = [];
    for (let i = 0; i < list.length; i += 7) { const [x, y, z, rx, rz, t, seed] = list.subarray(i, i + 7), pick = choose(t, seed), k = scale(PARKED[t], pick.id); out.push({ ...pick, x, y, z, slot: -1, level: -1, d: 0, m: new THREE.Matrix4().set(rz * k, 0, rx * k, x, 0, k, 0, y, -rx * k, 0, rz * k, z, 0, 0, 0, 1) }); }
    this.cells.set(id, out);
  }
  /** a second list of vehicles on the shapes of the traffic: nothing is sent to the card twice */
  open(fleet) {
    this.fleet = fleet; const { max } = this; this.data = new THREE.DataTexture(new Float32Array(ROW * max * 4), ROW, max, THREE.RGBAFormat, THREE.FloatType); this.data.needsUpdate = true;
    const own = { data: this.data, lit: false }, twin = (of, clear) => { const b = new THREE.BatchedMesh(max, 3, 3, fleet.material.call(own, clear)); b.geometry.dispose(); b.geometry = of.geometry; for (const k of ['_geometryInfo', '_geometryCount', '_nextVertexStart', '_nextIndexStart', '_maxVertexCount', '_maxIndexCount']) b[k] = of[k]; b._geometryInitialized = true; b.sortObjects = clear; b.frustumCulled = false; b.receiveShadow = b.castShadow = !clear; b.userData.lod = 1; b.name = clear ? 'parked glass' : 'parked'; return ownDepth(b); };
    this.body = twin(fleet.body, false); this.glass = twin(fleet.glass, true); this.glass._matricesTexture.dispose(); this.glass._matricesTexture = this.body._matricesTexture; const any = [...fleet.kinds.values()], g = any.find(k => k.clear >= 0);
    this.slots = []; for (let i = 0; i < max; i++) { this.body.addInstance(any[0].ids[2]); this.body.setVisibleAt(i, false); this.glass.addInstance(g.clear); this.glass.setVisibleAt(i, false); this.slots.push(max - 1 - i); } this.body.visible = this.glass.visible = false; this.group.add(this.body, this.glass);
    // the soft dark patch under each one, as under the moving ones
    const b = this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), simple('picture', { map: patch(), color: 0x05060a, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 64); b.name = 'parked shade'; b.frustumCulled = false; b.renderOrder = 2; b.count = 0; b.visible = false; this.group.add(b);
  }
  /** more kinds came into the batch of the traffic: the same lists, only the counts are copied */
  follow() { const f = this.fleet; this.news = f.news; this.dirty = true; for (const [b, of] of [[this.body, f.body], [this.glass, f.glass]]) { b.geometry = of.geometry; for (const k of ['_geometryInfo', '_geometryCount', '_nextVertexStart', '_nextIndexStart', '_maxVertexCount', '_maxIndexCount']) b[k] = of[k]; } }
  free(c) { if (c.slot < 0) return; this.body.setVisibleAt(c.slot, false); this.glass.setVisibleAt(c.slot, false); this.slots.push(c.slot); c.slot = c.level = -1; }
  /** the kinds that stand within r metres and are not built yet */
  missing(p, r) { const ids = new Set(); for (const L of this.cells.values()) for (const c of L) if (Math.hypot(c.x - p.x, c.z - p.z) < r && !this.ctx.fleet?.kinds.has(c.id)) ids.add(c.id); return [...ids]; }
  /** which form each one has now. True when one came or went, so the shadows are drawn again */
  update(p) {
    if (!this.fleet) { if (!this.ctx.fleet?.body) return false; this.open(this.ctx.fleet); } if (this.news !== this.fleet.news) this.follow(); if (!this.dirty && this.last.distanceToSquared(p) < 4) return false; this.dirty = false; this.last.copy(p); const { all } = this; all.length = 0; let news = false;
    for (const L of this.cells.values()) for (const c of L) { c.d = Math.hypot(c.x - p.x, c.z - p.z); if (c.d < this.end + (c.slot < 0 ? 0 : 15)) all.push(c); else if (c.slot >= 0) { this.free(c); } } all.sort((a, b) => a.d - b.d); while (all.length > this.max) this.free(all.pop());
    for (let i = 0; i < all.length; i++) {
      const c = all[i], k = this.fleet.kinds.get(c.id); if (!k) continue; const l = i < this.most && c.d < this.near + (c.level === 0 ? 2 : 0) ? 0 : c.d < this.mid + (c.level === 1 ? 5 : 0) ? 1 : 2;
      if (c.slot < 0) { if (!this.slots.length) continue; const s = c.slot = this.slots.pop(), a = this.data.image.data, o = s * ROW * 4; a.fill(0, o, o + ROW * 4); a[o + 4] = c.c.r; a[o + 5] = c.c.g; a[o + 6] = c.c.b; if (c.id === 'park-auto') c.top.toArray(a, o + 8); else { a[o + 8] = .3; a[o + 9] = .28; a[o + 10] = .24; } this.data.needsUpdate = true; this.body.setMatrixAt(s, c.m); this.body.setVisibleAt(s, true); news ||= c.d < 160; }
      if (l === c.level) continue; c.level = l; this.body.setGeometryIdAt(c.slot, k.ids[l]); if (k.clear >= 0) { if (!l) this.glass.setGeometryIdAt(c.slot, k.clear); this.glass.setVisibleAt(c.slot, !l); }
    }
    const e = new THREE.Matrix4(), b = this.shade; let n = 0; for (const c of all) { if (n >= 64 || c.d > 90) break; const s = this.fleet.kinds.get(c.id)?.size; if (!s || c.slot < 0) continue; e.copy(c.m); const q = e.elements, w = s[0] * 1.22, l = s[2] * 1.12; for (const k of [0, 1, 2]) { q[k] *= w; q[8 + k] *= l; } q[13] += .075; b.setMatrixAt(n++, e); } b.count = n; b.visible = n > 0; b.instanceMatrix.needsUpdate = true;
    this.body.visible = all.length > 0; this.glass.visible = all.length > 0 && all[0].level === 0; return news;
  }
  /** what the rider and a falling bike can touch: two plain boxes for each vehicle, never drawn */
  walls(list, bikes) {
    const P = [], I = [], box = ([x, y, z, rx, rz], a, b, y0, y1, w) => { const n = P.length / 3; for (const [u, v, d] of [[a, y0, -w], [b, y0, -w], [b, y0, w], [a, y0, w], [a, y1, -w], [b, y1, -w], [b, y1, w], [a, y1, w]]) P.push(x + rx * u - rz * d, y + v, z + rz * u + rx * d); for (const f of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]) I.push(n + f[0], n + f[1], n + f[2], n + f[0], n + f[2], n + f[3]); }; if (bikes) bikeBoxes(bikes, box); for (let i = 0; i < list.length; i += 7) { const [x, y, z, rx, rz, t, seed] = list.subarray(i, i + 7), { id } = choose(t, seed), s = this.ctx.models?.[id]?.meta; if (!s) continue; const k = scale(PARKED[t], id), w = s.width / 2 * k - .02, l = s.length / 2 * k - .03, h = s.height * k, tall = h > 1.62;
      for (const [w1, a, b, y0, y1] of tall ? [[w, -l, l, .25, h]] : [[w, -l, l, .22, h * .64], [w * .8, -l * .8, l * .35, h * .64, h]]) box([x, y, z, rx, rz], a, b, y0, y1, w1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); const m = new THREE.Mesh(g, NONE); m.name = 'parked walls'; m.visible = false; return m;
  }
  dispose() { if (!this.fleet) return; for (const b of [this.body, this.glass]) { b.removeFromParent(); b.material.dispose(); b._indirectTexture.dispose(); } this.body._matricesTexture.dispose(); this.data.dispose(); this.shade.removeFromParent(); this.shade.geometry.dispose(); this.shade.material.map.dispose(); this.shade.material.dispose(); this.shade.dispose(); }
}
const NONE = simple('picture');
