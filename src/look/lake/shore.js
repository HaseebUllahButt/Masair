// The land round the lake that is too far away for the ground worker, and the woods that stand on it.
import * as THREE from 'three';
import { LEVEL } from './plan.js';
import { BOX, MIRROR } from './water.js';
import { shared } from '../shared.js';

const rnd = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 2246822519); seed = Math.imul(seed ^ seed >>> 13, 3266489917); return ((seed ^= seed >>> 16) >>> 0) / 4294967296; };
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const value = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

/** metres to the shore, below zero in the water; answers only within 32 m, then it stays there */
export function* shoreGauge(image) {
  const c = document.createElement('canvas'), n = image.width, H = 64, d = new Uint8Array(n * n); c.width = n; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.globalCompositeOperation = 'copy';
  for (let y = 0; y < n; y += H) { const h = Math.min(H, n - y); g.drawImage(image, 0, y, n, h, 0, 0, n, h); const px = g.getImageData(0, 0, n, h).data; for (let i = 0, o = y * n; i < n * h; i++) d[o + i] = px[i * 4]; yield; }
  return (x, z) => { const u = (x - BOX[0]) / BOX[2] * n - .5, v = (z - BOX[1]) / BOX[2] * n - .5; if (u < 0 || v < 0 || u >= n - 1 || v >= n - 1) return 32; const i = u | 0, j = v | 0, f = u - i, h = v - j, k = j * n + i; return ((d[k] * (1 - f) + d[k + 1] * f) * (1 - h) + (d[k + n] * (1 - f) + d[k + n + 1] * f) * h - 128) / 4; };
}

/** computeVertexNormals() of three.js in parts, with the same numbers */
function* normals(g) {
  const p = g.attributes.position.array, I = g.index.array, n = new Float32Array(p.length);
  for (let t = 0; t < I.length; t += 3) { if (t % 6144 === 0) yield; const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = p[c] - p[b], uy = p[c + 1] - p[b + 1], uz = p[c + 2] - p[b + 2], vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; } }
  for (let i = 0; i < n.length; i += 3) { if (i % 12288 === 0) yield; const k = 1 / (Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1); n[i] *= k; n[i + 1] *= k; n[i + 2] *= k; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); yield;
}

export function* createFarLand(ctx, group, gauge) {
  const T = ctx.terrain, st = 48, x0 = 2600, z0 = -14900, nx = 146, nz = 118, view = ctx.quality.view, pos = [], col = [], idx = [], c = new THREE.Color(), at = new Int32Array(nx * nz).fill(-1);
  for (let j = 0; j < nz; j++, yield) for (let i = 0; i < nx; i++) { const x = x0 + i * st, z = z0 + j * st, y = T.height(x, z); at[j * nx + i] = pos.length / 3; pos.push(x, y < LEVEL - .5 && gauge(x, z) < 6 ? LEVEL - 4 : y - 1.4, z);
    const a = value(x / 210, z / 210), b = value(x / 90 + 9, z / 90); c.setRGB(.075 + .05 * a + .03 * b, .115 + .035 * b, .040 + .012 * a); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < nz - 1; j++, yield) for (let i = 0; i < nx - 1; i++) { const a = at[j * nx + i], b = a + 1, d = a + nx, e = d + 1; if ([a, b, d, e].every(k => pos[k * 3 + 1] < LEVEL - 3)) continue; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); yield* normals(g);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = s => { s.uniforms.rimAt = { value: view * .86 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float rimAt;').replace('#include <clipping_planes_fragment>', 'if ( distance( vAt.xz, cameraPosition.xz ) < rimAt ) discard;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= 1.9;'); };
  const m = new THREE.Mesh(g, mat); m.name = 'far land'; m.userData.background = true; m.frustumCulled = false; m.layers.enable(MIRROR); m.receiveShadow = false; group.add(m); return m;
}

// ---- woods: simple faceted trees, many at once ----
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); return g.attributes.position.array; })();
/** a crown of uneven lumps. masses = [x, y, z, rx, ry, rz] */
function treeShape(masses, trunk, seed, spire) {
  const p = [], c = [], R = rnd(seed); let y0 = 1e9, y1 = -1e9; for (const m of masses) { y0 = Math.min(y0, m[1] - m[4]); y1 = Math.max(y1, m[1] + m[4]); }
  const put = (P, lo) => { for (const q of P) { p.push(...q); const t = Math.min(1, Math.max(0, (q[1] - y0) / (y1 - y0))); const k = lo ?? .38 + .62 * t; c.push(k, k, k); } };
  for (const m of masses) { const w = [1, 1, 1].map(() => .8 + R() * .35), s = R() * 9; for (let i = 0; i < ICO.length; i += 9) put([0, 1, 2].map(k => { const a = ICO[i + k * 3], b = ICO[i + k * 3 + 1], d = ICO[i + k * 3 + 2], n = 1 + .22 * Math.sin(a * 5 + s) * Math.cos(d * 4 + b * 3 + s); return [m[0] + a * m[3] * n * w[0], m[1] + (b < 0 ? b * .62 : b) * m[4] * n, m[2] + d * m[5] * n * w[2]]; })); }
  if (spire) { const n = 7, L = [[.10, .30], [.34, .24], [.58, .17], [.80, .10], [1, 0]]; for (let l = 0; l + 1 < L.length; l++) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + l * .4, b = (i + 1) / n * 6.283 + l * .4, h = spire, P = (t, r, q, j) => [Math.cos(q) * r * h * (.85 + .3 * hash(i + l * 7, j)), t * h, Math.sin(q) * r * h * (.85 + .3 * hash(i + l * 7, j))]; const A = P(L[l][0], L[l][1], a, 1), B = P(L[l][0], L[l][1], b, 1), D = P(Math.min(1, L[l + 1][0] + .12), L[l + 1][1] * .35, (a + b) / 2, 2); y0 = 0; y1 = h; put([A, D, B]); } }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283, b = (i + 1) / 4 * 6.283, [r, h] = trunk, A = [Math.cos(a) * r, -1.5, Math.sin(a) * r], B = [Math.cos(b) * r, -1.5, Math.sin(b) * r], C = [Math.cos(b) * r * .6, h, Math.sin(b) * r * .6], D = [Math.cos(a) * r * .6, h, Math.sin(a) * r * .6]; for (const q of [[A, D, C], [A, C, B]]) { for (const v of q) { p.push(...v); c.push(-1, -1, -1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('shade', new THREE.Float32BufferAttribute(c.filter((_, i) => i % 3 === 0), 1)); g.computeVertexNormals(); return g;
}
// each kind twice: as seen from near, and one lump for the far bank
const SHAPES = [
  [[[[-1.7, 4.6, .3, 2.1, 1.7, 2.0], [1.7, 5.0, -.4, 2.1, 1.8, 2.0], [.1, 6.5, .2, 2.4, 1.9, 2.3], [.3, 4.2, 1.7, 1.8, 1.3, 1.6]], [.3, 4], 3], [[[0, 5.3, 0, 3.4, 2.9, 3.2]], [.3, 4], 4]],
  [[[[-.7, 6.2, .3, 1.5, 2.0, 1.5], [.8, 8.0, -.3, 1.5, 2.1, 1.4], [-.1, 10.0, .1, 1.2, 1.9, 1.2]], [.25, 7], 5], [[[0, 8, 0, 1.7, 3.9, 1.6]], [.25, 7], 6]],
  [[[], [.2, 2], 7, 9.5], [[[0, 4.2, 0, 1.6, 5.4, 1.6]], [.2, 2], 8]],
  [[[[0, 1.1, 0, 1.7, 1.2, 1.5], [1.6, .9, .7, 1.2, .95, 1.1]], [.05, .3], 9], [[[.5, 1.0, .3, 2.1, 1.2, 1.7]], [.05, .3], 10]],
];
export function woodMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, flatShading: false }); m.name = 'woods';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float shade; varying float vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShade;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n if ( vShade < 0.0 ) diffuseColor.rgb = vec3( 0.075, 0.052, 0.036 ); else diffuseColor.rgb *= mix( 0.55, 1.12, vShade );')
      .replace('#include <aomap_fragment>', `float open_ = vShade < 0.0 ? 0.35 : mix( 0.35, 1.0, vShade * vShade ); reflectedLight.indirectDiffuse *= open_ * 1.75;
        #if NUM_DIR_LIGHTS > 0
        if ( vShade >= 0.0 ) { vec3 sd = directionalLights[ 0 ].direction; float th = 0.16 * pow( max( dot( - normalize( vViewPosition ), sd ), 0.0 ), 3.0 ) + 0.12 * max( dot( - normal, sd ), 0.0 ); reflectedLight.directDiffuse *= 0.62; reflectedLight.directDiffuse += th * vShade * diffuseColor.rgb * directionalLights[ 0 ].color * vec3( 0.22, 0.20, 0.06 ); }
        #endif`)
      // the air over the lake is clear: the far woods keep their colour and only turn bluer
      .replace('#include <fog_fragment>', `float hd = length( vHaze ), hf = 1.0 - exp( - pow( hd * 0.00125, 1.12 ) ); vec3 hv = vHaze / max( hd, 1e-4 ), air_ = mix( mix( vec3( 0.36, 0.40, 0.47 ), hazeColor( hv ), 0.45 ), nightAir( hv ), night ); gl_FragColor.rgb = mix( gl_FragColor.rgb, air_, hf * 0.66 );`); };
  return m;
}

/** free(x, z) = nothing else claims this spot. Every tree is [shape, x, y, z, size, turn, tone] */
export function* createWoods(ctx, group, gauge, free) {
  const T = ctx.terrain, R = rnd(816), list = [];
  const put = (k, x, z, s) => { const y = T.height(x, z); if (y >= LEVEL + .25) list.push([k, x, y - .15, z, s, R() * 6.283, R()]); };
  // denser in some places than in others: groves, open meadows between them
  for (let x = BOX[0] - 260; x < BOX[0] + BOX[2] + 500; x += 13) {
    for (let z = BOX[1] - 200, i = 0; z < BOX[1] + BOX[2] + 160; z += 13) { if (!(++i & 15)) yield;
    const a = x + (R() - .5) * 11, b = z + (R() - .5) * 11, sd = gauge(a, b); if (sd < 4) continue; const near = sd < 31.5, grove = value(a / 95, b / 95) * .65 + value(a / 38 + 5, b / 38) * .35;
    if (a > 4275 && a < 4350 && b > -11275 && b < -11015) continue; const want = near ? (grove > .34 ? .92 : .34) : grove > .55 ? .30 : .02; if (R() > want || !free(a, b)) continue;
    const kind = value(a / 60 + 31, b / 60), r = R(); put(sd < 7.5 || r < .16 ? 3 : kind > .62 ? (r < .75 ? 1 : 0) : kind < .3 ? (r < .5 ? 2 : 0) : r < .8 ? 0 : 1, a, b, .95 + R() * .85);
  }
  }
  for (let x = 4280; x < 4346; x += 6.5, yield) for (let z = -11265; z < -11025; z += 6.5) { const a = x + (R() - .5) * 5, b = z + (R() - .5) * 5, sd = gauge(a, b); if (sd < 1.6) continue; const r = R(); put(sd < 4 ? 3 : r < .22 ? 2 : r < .40 ? 1 : 0, a, b, 1.0 + R() * .75); } // the narrow point north of the west stop is all wood
  yield; const mat = woodMaterial(), n = list.length, counts = [0, 0, 0, 0], sets = []; for (const t of list) counts[t[0]]++;
  for (let k = 0; k < SHAPES.length; k++) { const pair = []; for (const form of SHAPES[k]) { yield; const m = new THREE.InstancedMesh(treeShape(...form), mat, counts[k]); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3), 3); m.count = 0; m.name = 'woods'; m.userData.background = true; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; m.layers.enable(MIRROR); group.add(m); pair.push(m); } sets.push(pair); }
  const M = new Float32Array(n * 16), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { if (!(i & 511)) yield; const [k, x, y, z, s, a, h] = list[i], c = Math.cos(a) * s, q = Math.sin(a) * s, o = i * 16; M[o] = c; M[o + 2] = -q; M[o + 5] = s * (.88 + h * .3); M[o + 8] = q; M[o + 10] = c; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; C.set(k === 1 ? [.125 + .06 * h, .170 + .05 * h, .085] : k === 2 ? [.050 + .03 * h, .115 + .04 * h, .045] : [.095 + .085 * h, .165 + .06 * h, .050 + .02 * (1 - h)], i * 3); }
  const at = new THREE.Vector3(1e9, 0, 0), look = new THREE.Vector3(), near = [240, 330, 420, 600][ctx.quality.level];
  return { sets, list, count: n,
    /** only what stands in the wide field of view is handed to the graphics card, far trees as one lump each */
    update(p, dir) {
      if (at.distanceToSquared(p) < 900 && look.dot(dir) > .985) return; at.copy(p); look.copy(dir); const used = sets.map(() => [0, 0]);
      for (let i = 0; i < n; i++) { const t = list[i], dx = t[1] - p.x, dz = t[3] - p.z, d = Math.sqrt(dx * dx + dz * dz), f = dx * dir.x + dz * dir.z; if (d > 60 && f < d * .42 || d > 2500 || t[0] === 3 && d > 900) continue; const l = d < near ? 0 : 1, m = sets[t[0]][l], j = used[t[0]][l]++; m.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), j * 16); m.instanceColor.array.set(C.subarray(i * 3, i * 3 + 3), j * 3); }
      sets.forEach((s, k) => s.forEach((m, l) => { const c = m.count = used[k][l]; m.visible = c > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, c * 3); m.instanceColor.needsUpdate = true; }));
    } };
}
