// Sends new pieces of the city to the graphics card a little in each frame, before they are shown. Otherwise
// three.js sends a whole piece (up to 3 MB) in the frame of its first draw, and that frame comes late.
import * as THREE from 'three';
import { poolOf } from '../core/pool.js';

const PARTS = [['position', 'pos', 3, false], ['normal', 'nor', 4, true], ['wuv', 'uv', 2, false], ['tint', 'col', 4, true], ['aux', 'aux', 4, false]];

export class Feed {
  constructor(renderer) { this.gl = renderer.getContext(); this.jobs = new Map(); this.desk = this.gl.createVertexArray(); this.pool = poolOf(this.gl); }
  /** sends at most so many bytes of piece d. True when all of it is on the card */
  step(d, bytes) { return this.put(d, [...PARTS.map(p => d[p[1]]), d.idx], true, bytes, PARTS.map(([name, key, size, norm]) => this.kind(name, d[key], size, norm))) >= 0; }
  /** how a list lies on the card */
  kind(name, a, size, norm) { return { name, type: this.type(a), size, norm: !!norm, bytes: size * a.BYTES_PER_ELEMENT }; }
  type(a) { const { gl } = this; return a instanceof Float32Array ? gl.FLOAT : a instanceof Uint32Array ? gl.UNSIGNED_INT : a instanceof Uint16Array ? gl.UNSIGNED_SHORT : a instanceof Int8Array ? gl.BYTE : gl.UNSIGNED_BYTE; }
  /** a model's shape goes the same way. Its numbers stay readable. Answers the bytes left over, or -1 while more is to come */
  send(g, bytes, together = false) {
    if (g.userData.buffers) return bytes; const names = Object.keys(g.attributes), all = [...names.map(n => g.attributes[n]), ...(g.index ? [g.index] : [])], left = this.put(g, all.map(a => a.array), !!g.index, bytes, together && g.index ? names.map(n => this.kind(n, g.attributes[n].array, g.attributes[n].itemSize, g.attributes[n].normalized)) : null); if (left < 0) return -1;
    if (!g.boundingSphere) g.computeBoundingSphere(); const { buffers, h } = this.jobs.get(g), own = all.map((a, i) => this.own(a.array, buffers[i], a.itemSize, a.normalized, h && i === names.length ? h : null)); this.jobs.delete(g); names.forEach((n, i) => g.setAttribute(n, own[i])); if (g.index) g.setIndex(own.at(-1)); g.userData.buffers = buffers; if (h) this.pool.part(g, h); return left;
  }
  /** sends lists one after the other, the index list last. job = whose they are */
  put(job, lists, indexed, bytes, kinds = null) {
    const gl = this.gl, was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(this.desk); // an own table, so that three.js finds its bindings as it left them
    let j = this.jobs.get(job); if (!j) {
      this.jobs.set(job, j = { k: 0, at: 0, buffers: [], h: null }); // a piece for a page: its lists go into the big ones
      if (kinds) { const n = kinds.findIndex(k => k.name === 'normal'), points = lists[0].length / kinds[0].size, h = this.pool.take(kinds, points, lists.at(-1).length); if (h) { j.h = h; j.buffers = [...h.page.buffers, h.page.index]; j.from = [...kinds.map(k => h.first * k.bytes), h.at * 4]; for (let i = 3, a = lists[n]; i < a.length; i += 4) a[i] = h.slot; } }
    }
    while (j.k < lists.length && bytes > 0) {
      const a = lists[j.k], last = indexed && j.k === lists.length - 1, T = last ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER; if (j.h) gl.bindBuffer(T, j.buffers[j.k]); else if (!j.at) { j.buffers[j.k] = gl.createBuffer(); gl.bindBuffer(T, j.buffers[j.k]); gl.bufferData(T, a.byteLength, gl.STATIC_DRAW); } else gl.bindBuffer(T, j.buffers[j.k]);
      const n = Math.min(a.length - j.at, Math.max(1, Math.floor(bytes / a.BYTES_PER_ELEMENT))); if (j.h && last) gl.bufferSubData(T, j.from[j.k] + j.at * 4, this.pool.shifted(a, j.at, n, j.h.first), 0, n); else gl.bufferSubData(T, (j.h ? j.from[j.k] : 0) + j.at * a.BYTES_PER_ELEMENT, a, j.at, n); j.at += n; bytes -= n * a.BYTES_PER_ELEMENT; if (j.at >= a.length) { j.k++; j.at = 0; }
    }
    gl.bindVertexArray(was); gl.bindBuffer(gl.ARRAY_BUFFER, null); return j.k === lists.length ? Math.max(0, bytes) : -1;
  }
  /** a list that is already on the card, in the form that three.js draws from */
  own(a, b, size, norm, h = null) { const q = h ? new THREE.GLBufferAttribute(b, this.gl.UNSIGNED_INT, 1, 4, h.at + h.count) : new THREE.GLBufferAttribute(b, this.type(a), size, a.BYTES_PER_ELEMENT, a.length / size, norm); q.array = a; return q; }
  /** the finished shape. The numbers stay readable (attribute.array) until its first draw: src/ride/solids.js takes them from there */
  geometry(d) {
    const { buffers, h } = this.jobs.get(d), g = new THREE.BufferGeometry(); this.jobs.delete(d);
    PARTS.forEach(([name, key, size, norm], i) => g.setAttribute(name, this.own(d[key], buffers[i], size, norm))); g.setIndex(this.own(d.idx, buffers[PARTS.length], 1, false, h));
    const b = d.box; g.boundingBox = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); g.userData.buffers = buffers; return h ? this.pool.part(g, h) : g;
  }
  /** the same shape with only some parts of each point, without readable numbers */
  share(g, names) { const s = new THREE.BufferGeometry(), copy = q => new THREE.GLBufferAttribute(q.buffer, q.type, q.itemSize, q.elementSize, q.count, q.normalized); for (const n of names) s.setAttribute(n, copy(g.attributes[n])); s.setIndex(copy(g.index)); s.boundingBox = g.boundingBox; s.boundingSphere = g.boundingSphere; return g.userData.pool ? this.pool.part(s, g.userData.pool) : s; }
  /** the card has its own copy: the numbers may go */
  free(g) { for (const k in g.attributes) g.attributes[k].array = null; g.index.array = null; }
  drop(g) { const b = g.userData.buffers, h = g.userData.pool; g.dispose(); if (h) this.pool.give(h); else if (b) for (const q of b) this.gl.deleteBuffer(q); } // also when it was never drawn
  dispose() { for (const j of this.jobs.values()) if (j.h) this.pool.give(j.h); else for (const b of j.buffers) this.gl.deleteBuffer(b); this.jobs.clear(); this.gl.deleteVertexArray(this.desk); }
}
