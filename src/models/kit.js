import * as T from 'three';
import { solid } from '../look/solid.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (...a) => new T.Vector3(...a);
const materials = new Map();
export const pending = [];
let painting = null;
/** f = painting() of core/pictures.js. Only the page has it, a worker sends its shapes with the name of the sign */
export function signsFrom(f) { painting = f; }
export function material(name) {
  if (materials.has(name)) return materials.get(name);
  const opts = { name, vertexColors: true, roughness: 0.49, metalness: 0.13, side: T.DoubleSide };
  if (name === 'stationGlass' || name === 'tintedStationGlass')
    Object.assign(opts, {
      transparent: true,
      opacity: name === 'stationGlass' ? 0.36 : 0.64,
      depthWrite: false,
      roughness: 0.14,
      forceSinglePass: true,
    });
  if (name === 'glass')
    Object.assign(opts, {
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
      roughness: 0.16,
      metalness: 0.18,
      forceSinglePass: true,
    });
  if (name === 'concrete') {
    Object.assign(opts, { metalness: 0, roughness: 1, normalScale: new T.Vector2(0.48, 0.48) });
    if (typeof document !== 'undefined')
      for (const [key, file] of Object.entries({ map: 'diff', roughnessMap: 'rough', normalMap: 'nor_gl' })) {
        const tex = new T.Texture(); // the first row of the picture lies at the bottom
        pending.push(import('../core/pictures.js').then((m) => m.picture('models/' + file, { imageOrientation: 'flipY' })).then((im) => { tex.image = im; tex.needsUpdate = true; return true; }, () => false));
        if (key === 'map') tex.colorSpace = T.LinearSRGBColorSpace;
        tex.wrapS = tex.wrapT = T.RepeatWrapping;
        if (key === 'map') opts.color = new T.Color(1.47, 1.52, 1.72);
        opts[key] = tex;
      }
  }
  if (name.startsWith('sign|') && painting) { const [, title, urdu, bg] = name.split('|'); opts.map = painting('sign', { title, urdu, bg }); }
  // At night the glass of a station shines warm, and its signs shine in their own colours, the tubes in the white corner of the picture most
  const m = solid(new T.MeshStandardMaterial(opts), name === 'concrete' ? { sky: false } : name.endsWith('|#103960') ? { glow: [0, 0, 0, 1.35, 5] } : name === 'stationGlass' || name === 'tintedStationGlass' ? { glow: [.47, .245, .093, 0, 0] } : {});
  materials.set(name, m);
  return m;
}

// The sign batch carries the lamp locations through the Metro worker.
// A marked corner on each tube lies in the white part of the sign atlas.
export function registerStationLamps(ctx, mesh) {
  if (!ctx.pools || !mesh.name.endsWith('|#103960') || mesh.userData.lod > 0) return;
  const { position, uv } = mesh.geometry.attributes;
  const lights = [], p = V();
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(uv.getX(i) - .018) > .0001) continue;
    p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    lights.push(p.x, p.y, p.z, 1.45, .83, .39, 5.2);
  }
  if (lights.length) ctx.pools.set('metro ' + mesh.name, lights);
}

/** The lists of one surface. They grow by doubling: vehicles and Metro have half a million numbers at the start, and plain arrays cost twice the time */
class Batch {
  constructor() { this.n = this.m = 0; this.room(256); this.index = new Uint32Array(512); }
  room(n) { this.most = n; for (const [k, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { const a = new Float32Array(n * size); if (this[k]) a.set(this[k]); this[k] = a; } }
  corner(i) { if (this.m === this.index.length) { const a = new Uint32Array(this.m * 2); a.set(this.index); this.index = a; } this.index[this.m++] = i; }
  geometry() {
    const g = new T.BufferGeometry(), { n, m } = this; for (const [k, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) g.setAttribute(k, new T.BufferAttribute(this[k].slice(0, n * size), size));
    let large = false; for (let i = m - 1; i >= 0; i--) if (this.index[i] >= 65535) { large = true; break; }
    return g.setIndex(new T.BufferAttribute(large ? this.index.slice(0, m) : new Uint16Array(this.index.subarray(0, m)), 1));
  }
}
/** the numbers of a colour, worked out once */
const tones = new Map(), tone = col => { let t = tones.get(col); if (!t) { const c = new T.Color(col); tones.set(col, t = [c.r, c.g, c.b]); } return t; };
const BOX = (() => { const g = new T.BoxGeometry(2, 2, 2), { position, normal, uv } = g.attributes; return { p: position.array, n: normal.array, uv: uv.array, index: g.index.array }; })();

// Merge parts as we build. Each finish() creates one mesh per surface type.
export function kit(paint, flatHead, flatTail) {
  const batches = new Map();
  function batch(key) {
    let b = batches.get(key); if (!b) batches.set(key, b = new Batch());
    return b;
  }
  function vertex(b, x, y, z, nx, ny, nz, u, v, r, g, l, flat, stone) {
    if (b.n === b.most) b.room(b.most * 2);
    const k = b.n++ * 3, { position, normal, color, uv } = b, f = flat ? 1 : (0.86 + 0.14 * ny) * (y < 0.42 ? 0.76 + (0.24 * Math.max(0, y)) / 0.42 : 1), q = k / 3 * 2;
    position[k] = x; position[k + 1] = y; position[k + 2] = z; normal[k] = nx; normal[k + 1] = ny; normal[k + 2] = nz;
    color[k] = r * f; color[k + 1] = g * f; color[k + 2] = l * f;
    if (stone) { uv[q] = (Math.abs(nx) > 0.65 ? z : x) / 5; uv[q + 1] = (Math.abs(ny) > 0.65 ? z : y) / 5; } else { uv[q] = u; uv[q + 1] = v; }
  }
  const isFlat = col => col === paint || col === flatHead || col === flatTail;
  function geo(g, col, key = 'body') {
    const b = batch(key), start = b.n, { position: { array: p, count }, normal: { array: n }, uv: { array: uv } } = g.attributes, own = col?.isBufferAttribute, c = own ? null : tone(col), flat = own || isFlat(col), stone = key === 'concrete';
    for (let i = 0; i < count; i++) {
      const k = i * 3; if (own) vertex(b, p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2], uv[i * 2], uv[i * 2 + 1], col.getX(i), col.getY(i), col.getZ(i), true, stone);
      else vertex(b, p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2], uv[i * 2], uv[i * 2 + 1], c[0], c[1], c[2], flat, stone);
    }
    const ix = g.index?.array; for (let i = 0, e = ix ? ix.length : count; i < e; i++) b.corner(start + (ix ? ix[i] : i));
  }
  /** a box that stands straight: most of all parts. The same numbers as T.BoxGeometry(w, h, d).translate(x, y, z) */
  function block(x, y, z, w, h, d, col, key = 'body') {
    const b = batch(key), start = b.n, c = tone(col), flat = isFlat(col), stone = key === 'concrete', { p, n, uv, index } = BOX, f = Math.fround;
    for (let i = 0; i < 24; i++) { const k = i * 3; vertex(b, f(f(p[k] * (w / 2)) + x), f(f(p[k + 1] * (h / 2)) + y), f(f(p[k + 2] * (d / 2)) + z), n[k], n[k + 1], n[k + 2], uv[i * 2], uv[i * 2 + 1], c[0], c[1], c[2], flat, stone); }
    for (let i = 0; i < 36; i++) b.corner(start + index[i]);
  }
  function box(x, y, z, w, h, d, col, r = 0, key, rx = 0, ry = 0, rz = 0) {
    if (!r && !rx && !ry && !rz && w > 0 && h > 0 && d > 0) { block(x, y, z, w, h, d, col, key); return; }
    const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
    geo(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), col, key);
  }
  function rod(a, b, r, col, n = 8, key, r2 = r) {
    const p = V(...a),
      q = V(...b),
      dir = q.clone().sub(p);
    if (dir.length() < 0.00001) return;
    const g = new T.CylinderGeometry(r2, r, dir.length(), n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()));
    geo(g.translate(...p.lerp(q, 0.5).toArray()), col, key);
  }
  function quad(a, b, c, d, col, key = 'body') {
    const B = batch(key), i = B.n, tint = tone(col), flat = isFlat(col), stone = key === 'concrete';
    // the way it faces: (b - a) x (d - a)
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const k = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= k; ny *= k; nz *= k;
    const put = (p, u, v) => vertex(B, p[0], p[1], p[2], nx, ny, nz, u, v, tint[0], tint[1], tint[2], flat, stone); put(a, 0, 0); put(b, 1, 0); put(c, 1, 1); put(d, 0, 1);
    for (const n of [0, 1, 2, 0, 2, 3]) B.corner(i + n);
  }
  function sign(x, y, z, w, h, title, urdu = '', bg = '#116749', angle = 0) {
    const dx = (Math.cos(angle) * w) / 2,
      dz = (-Math.sin(angle) * w) / 2;
    quad(
      [x - dx, y - h / 2, z - dz],
      [x + dx, y - h / 2, z + dz],
      [x + dx, y + h / 2, z + dz],
      [x - dx, y + h / 2, z - dz],
      0xffffff,
      ['sign', title, urdu, bg].join('|'),
    );
  }
  function finish(group = new T.Group()) {
    for (const [key, b] of batches) {
      const g = b.geometry();
      const mesh = new T.Mesh(g, material(key));
      mesh.name = key;
      mesh.castShadow = key !== 'glass' && key !== 'stationGlass' && key !== 'tintedStationGlass';
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    batches.clear();
    return group;
  }
  return { box, rod, geo, quad, finish, sign };
}
export function entry(width, height, length, build, lod) {
  const centered = (make) => () => {
    const group = make();
    const bounds = new T.Box3().setFromObject(group);
    const offset = bounds.getCenter(V());
    offset.y = bounds.min.y;
    for (const part of group.children) part.position.sub(offset);
    return group;
  };
  return { meta: { width, height, length }, build: centered(build), ...(lod ? { lod: centered(lod) } : {}) };
}
