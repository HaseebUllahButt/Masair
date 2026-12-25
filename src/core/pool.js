// One draw for many standing pieces. Houses, road and land come in some 70 pieces, and each one cost its own draw:
// a place, a shape, a call, here and again in the browser's drawing process. Now their shapes lie together in a few
// big pages on the graphics card. Each point carries the number of its piece (the unused fourth byte of its normal),
// and the shader looks up the place of that piece. So flat.js draws all pieces of a page with one call.
// For three.js a piece stays a normal shape: its lists are those of the page, and its draw range is its own part.
import { MANY } from './share.js';
import { BufferGeometry, GLBufferAttribute, Mesh, MeshBasicMaterial, Sphere } from 'three';

export const SLOTS = 64; // places in one page: small enough for old phones, which have room for 256 rows of numbers in a shader
const POINTS = 131072, INDICES = 393216, good = new WeakSet();
const HEAD = `#if defined( MANY_WAYS ) || ! defined( USE_INSTANCING ) && ! defined( USE_BATCHING )
#ifndef MANY_WAYS
uniform float pieces;
#endif
attribute vec4 aSlot; uniform vec4 pieceV[ ${SLOTS} ]; uniform vec4 pieceW[ ${SLOTS} ];
mat4 pieceView() { return pieces == 1.0 ? mat4( viewMatrix[ 0 ], viewMatrix[ 1 ], viewMatrix[ 2 ], pieceV[ int( aSlot.w + 0.5 ) ] ) : modelViewMatrix; }
mat4 pieceWorld() { return pieces == 1.0 ? mat4( vec4( 1.0, 0.0, 0.0, 0.0 ), vec4( 0.0, 1.0, 0.0, 0.0 ), vec4( 0.0, 0.0, 1.0, 0.0 ), pieceW[ int( aSlot.w + 0.5 ) ] ) : modelMatrix; }
#define modelViewMatrix pieceView()
#define modelMatrix pieceWorld()
#endif
`;
/** for onBeforeCompile: this shader can draw pieces of a page */
export const withPieces = s => { s.vertexShader = (s.all ? MANY : '') + HEAD + s.vertexShader; }; // all: core/share.js
/** says so for the material */
export const forPieces = m => { good.add(m); return m; };
export const knowsPieces = m => good.has(m);

/** free stretches of a list, the first that fits is taken */
class Room {
  constructor(n) { this.free = [[0, n]]; }
  take(n) { for (let i = 0; i < this.free.length; i++) { const f = this.free[i]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) this.free.splice(i, 1); return at; } return -1; }
  give(at, n) { const l = this.free; let i = 0; while (i < l.length && l[i][0] < at) i++; l.splice(i, 0, [at, n]); if (i + 1 < l.length && at + n === l[i + 1][0]) { l[i][1] += l[i + 1][1]; l.splice(i + 1, 1); } if (i > 0 && l[i - 1][0] + l[i - 1][1] === l[i][0]) { l[i - 1][1] += l[i][1]; l.splice(i, 1); } }
}
class Page {
  constructor(gl, kinds) {
    this.gl = gl; this.kinds = kinds; this.points = new Room(POINTS); this.indices = new Room(INDICES); this.slots = Array.from({ length: SLOTS }, (_, i) => SLOTS - 1 - i); this.tables = new Map(); this.used = 0;
    this.V = new Float32Array(SLOTS * 4).fill(1); this.W = new Float32Array(SLOTS * 4).fill(1); this.at = new Float64Array(SLOTS * 4); this.news = 0; // places as the camera sees them, places in the world, and those again in full length
    this.starts = new Int32Array(SLOTS * 2); this.counts = new Int32Array(SLOTS * 2); this.who = new Int32Array(SLOTS * 2); this.n = 0;
    const make = (T, bytes) => { const b = gl.createBuffer(); gl.bindBuffer(T, b); gl.bufferData(T, bytes, gl.STATIC_DRAW); return b; }; this.buffers = kinds.map(k => make(gl.ARRAY_BUFFER, POINTS * k.bytes)); this.index = make(gl.ELEMENT_ARRAY_BUFFER, INDICES * 4);
    // a stand-in for three.js: it learns the lists of the page and makes the shader ready
    const g = this.shape = new BufferGeometry(); kinds.forEach((k, i) => g.setAttribute(k.name, new GLBufferAttribute(this.buffers[i], k.type, k.size, k.bytes / k.size, POINTS, k.norm))); g.setIndex(new GLBufferAttribute(this.index, gl.UNSIGNED_INT, 1, 4, INDICES)); g.setDrawRange(0, 0); g.boundingSphere = new Sphere();
    this.stand = new Mesh(g, new MeshBasicMaterial()); this.stand.name = 'page'; this.stand.frustumCulled = false; this.stand.layers.mask = -1; this.stand.matrixAutoUpdate = this.stand.matrixWorldAutoUpdate = false; this.known = false;
  }
  /** the table of lists for one shader */
  table(prog, bind) {
    let t = this.tables.get(prog); if (t) return t; const { gl } = this; this.tables.set(prog, t = gl.createVertexArray()); bind(t); const at = prog.getAttributes();
    for (const n in at) { const l = at[n].location, i = this.kinds.findIndex(k => k.name === (n === 'aSlot' ? 'normal' : n)); if (l < 0 || i < 0) continue; const k = this.kinds[i]; gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[i]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k.size, k.type, n === 'aSlot' ? false : k.norm, 0, 0); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index); gl.bindBuffer(gl.ARRAY_BUFFER, null); return t;
  }
}
/** a piece in a page: where its points and indices start and how many they are */
class Piece { constructor(page, first, points, at, count, slot) { Object.assign(this, { page, first, points, at, count, slot }); } }

const pools = new WeakMap();
export function poolOf(gl) {
  let p = pools.get(gl); if (p) return p; const all = new Map(), scratch = new Uint32Array(65536); const off = /[?&]pool=0/.test(globalThis.location?.search ?? '') || gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) < 256;
  pools.set(gl, p = {
    pages: () => [...all.values()].flat(), get off() { return off; },
    /** room for a piece, or null: then it gets its own buffers as before */
    take(kinds, points, indices) {
      if (off || points > POINTS / 2 || indices > INDICES / 2 || !indices || kinds.some(k => k.bytes % 4) || !kinds.some(k => k.name === 'normal' && k.type === gl.BYTE && k.size === 4)) return null;
      const key = kinds.map(k => k.name + k.type + k.size + k.norm).join(); let l = all.get(key); if (!l) all.set(key, l = []);
      for (let i = 0; ; i++) { if (i === l.length) l.push(new Page(gl, kinds)); const q = l[i]; if (!q.slots.length) continue; const first = q.points.take(points); if (first < 0) continue; const at = q.indices.take(indices); if (at < 0) { q.points.give(first, points); continue; } q.used++; return new Piece(q, first, points, at, indices, q.slots.pop()); }
    },
    give(h) { if (h.gone) return; h.gone = true; const q = h.page; q.points.give(h.first, h.points); q.indices.give(h.at, h.count); q.slots.push(h.slot); q.used--; },
    /** the indices of a piece count from the start of the page */
    shifted(a, from, n, first) { const s = n <= scratch.length ? scratch : new Uint32Array(n); for (let i = 0; i < n; i++) s[i] = a[from + i] + first; return s; },
    /** makes g draw only its own part. All others go on speaking of its own first and last triangle */
    part(g, h) { g.userData.pool = h; g.setDrawRange = function (a, n) { this.drawRange.start = h.at + a; this.drawRange.count = Math.max(0, Math.min(n, h.count - a)); }; g.setDrawRange(0, Infinity); g.dispose = function () { this.index = null; this.attributes = {}; BufferGeometry.prototype.dispose.call(this); }; return g; }, // three.js would delete the lists of the whole page
  }); return p;
}
