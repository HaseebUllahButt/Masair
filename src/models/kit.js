import * as T from 'three';
import { shared } from '../look/shared.js';
import { numbered } from '../core/steady.js';
import { plainWhite } from '../core/white.js';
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
        const loader = new T.TextureLoader();
        let done;
        pending.push(new Promise((resolve) => (done = resolve)));
        const tex = loader.load(
          numbered((import.meta.env?.BASE_URL ?? '/') + 'tex/models/' + file + '.webp'),
          done,
          undefined,
          () => done(false),
        );
        if (key === 'map') tex.colorSpace = T.LinearSRGBColorSpace;
        tex.wrapS = tex.wrapT = T.RepeatWrapping;
        if (key === 'map') opts.color = new T.Color(1.47, 1.52, 1.72);
        opts[key] = tex;
      }
  }
  if (name.startsWith('sign|') && painting) { const [, title, urdu, bg] = name.split('|'); opts.map = painting('sign', { title, urdu, bg }); }
  const m = new T.MeshStandardMaterial(opts); if (name === 'concrete') m.tiny = ''; else if (name === 'body') m.tiny = 'SKY ROUND';
  const stationSign = name.endsWith('|#103960');
  if (stationSign || name === 'stationGlass' || name === 'tintedStationGlass') {
    // Emission uses the shop lamp fade. The small white atlas corner is for tubes.
    // Signs and windows have the same fragment shader, to the letter: the card makes the second one in 10 ms, not 120.
    const glow = { value: stationSign ? new T.Vector4(0, 0, 0, 1) : new T.Vector4(.47, .245, .093, 0) };
    m.tiny = 'SKY ROUND';
    m.map ??= plainWhite();
    m.onBeforeCompile = shader => {
      shader.uniforms.metroLamps = shared.lamps;
      shader.uniforms.metroGlow = glow;
      shader.fragmentShader = '#undef OPAQUE\nuniform float metroLamps; uniform vec4 metroGlow;\n' + shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance += metroLamps * (metroGlow.rgb + metroGlow.w * diffuseColor.rgb * (vMapUv.x < .03 && vMapUv.y < .05 ? 5.0 : 1.35));'
      );
    };
    m.customProgramCacheKey = () => 'metroLit';
  }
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

// Merge parts as we build. Each finish() creates one mesh per surface type.
export function kit(paint, flatHead, flatTail) {
  const batches = new Map();
  function batch(key) {
    if (!batches.has(key)) batches.set(key, { position: [], normal: [], color: [], uv: [], index: [] });
    return batches.get(key);
  }
  const tint = new T.Color();
  function vertex(b, x, y, z, nx, ny, nz, u, v, col, key, sourceIndex) {
    b.position.push(x, y, z);
    b.normal.push(nx, ny, nz);
    if (col?.isBufferAttribute) tint.fromBufferAttribute(col, sourceIndex);
    else if (col === paint || col === flatHead || col === flatTail) tint.set(col);
    else tint.set(col).multiplyScalar((0.86 + 0.14 * ny) * (y < 0.42 ? 0.76 + (0.24 * Math.max(0, y)) / 0.42 : 1));
    b.color.push(tint.r, tint.g, tint.b);
    if (key === 'concrete') b.uv.push((Math.abs(nx) > 0.65 ? z : x) / 5, (Math.abs(ny) > 0.65 ? z : y) / 5);
    else b.uv.push(u, v);
  }
  function geo(g, col, key = 'body') {
    const b = batch(key),
      start = b.position.length / 3,
      { position: p, normal: n, uv } = g.attributes;
    for (let i = 0; i < p.count; i++)
      vertex(b, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), uv.getX(i), uv.getY(i), col, key, i);
    for (let i = 0; i < (g.index?.count ?? p.count); i++) b.index.push(start + (g.index ? g.index.getX(i) : i));
  }
  function box(x, y, z, w, h, d, col, r = 0, key, rx = 0, ry = 0, rz = 0) {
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
    const batchData = batch(key),
      i = batchData.position.length / 3;
    const n = V(...b)
      .sub(V(...a))
      .cross(V(...d).sub(V(...a)))
      .normalize();
    for (const [j, p] of [a, b, c, d].entries())
      vertex(batchData, ...p, n.x, n.y, n.z, +(j === 1 || j === 2), +(j > 1), col, key);
    batchData.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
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
      const g = new T.BufferGeometry();
      for (const k of ['position', 'normal', 'color', 'uv'])
        g.setAttribute(k, new T.Float32BufferAttribute(b[k], k === 'uv' ? 2 : 3));
      g.setIndex(b.index);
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
