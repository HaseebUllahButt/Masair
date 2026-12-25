// What moves at the lake: rowing boats on their ropes, egrets, mist on the water, fireflies, and the lamps along the far bank.
import * as THREE from 'three';
import { Mesh, Frame, L, dice, atNight } from '../../city/mesh.js';
import { toGeometry } from '../../city/material.js';
import { HAZE_GLSL } from '../palette.js';
import { LEVEL } from './plan.js';
import { MIRROR } from './water.js';

const m = (l, c, g = 0) => ({ l, c, g });
/** a wooden rowing boat, 4.8 m long, bow towards +x, the water at height 0 */
function boatShape(roof) {
  const M = new Mesh(4096), F = new Frame(M, 0, 0, 0, 1, 0), N = 9, S = []; // stations: x, half width, height of the edge, depth
  for (let i = 0; i <= N; i++) { const t = i / N, x = -2.3 + 4.7 * t, w = .74 * Math.pow(Math.sin(Math.min(1, (1 - t) * 1.35 + .02) * 1.5708), .8) * (.72 + .28 * Math.min(1, t * 4)); S.push([x, i === N ? .02 : w, .34 + .30 * Math.pow(Math.max(0, t - .45) / .55, 2) + .08 * Math.pow(1 - t, 4), -.22 + .20 * t * t * t]); }
  const P = (s, k, j) => { const [x, w, h, d] = s, q = [[0, d], [.62, d + .03], [.92, d + (h - d) * .45], [1, h - .12], [1.02, h]][k]; return [x, q[1], w * q[0] * j]; };
  for (let i = 0; i < N; i++) for (const j of [1, -1]) for (let k = 0; k < 4; k++) { const q = [P(S[i], k, j), P(S[i + 1], k, j), P(S[i + 1], k + 1, j), P(S[i], k + 1, j)]; if (j < 0) q.reverse(); const c = k === 3 ? 0xb03328 : 0xeee6d6; M.face(q, [[i * .4, k * .2], [i * .4 + .4, k * .2], [i * .4 + .4, k * .2 + .2], [i * .4, k * .2 + .2]], c, k < 2 ? .75 : 1, L.WOOD); const o = q.slice().reverse().map(p => [p[0] * .985, p[1] + (k === 0 ? .05 : 0), p[2] * .93]); M.face(o, [[0, 0], [.4, 0], [.4, .2], [0, .2]], 0x3f7f86, .62, L.WOOD); }
  { const s = S[0], q = [P(s, 0, -1), P(s, 2, -1), P(s, 4, -1), P(s, 4, 1), P(s, 2, 1), P(s, 0, 1)].map(p => [p[0], p[1], p[2]]); M.face(q, q.map(p => [p[2], p[1]]), 0xeee6d6, .9, L.WOOD); M.face(q.slice().reverse().map(p => [p[0] + .03, p[1], p[2]]), q.map(p => [p[2], p[1]]), 0x3f7f86, .7, L.WOOD); }
  for (const [x, w] of [[-1.75, .64], [-.55, .72], [.7, .66]]) F.box(x - .13, x + .13, .20, .24, -w, w, m(L.WOOD, 0xa87a4e), '', 1);
  for (let i = 0; i < N; i++) for (const j of [1, -1]) { const a = P(S[i], 4, j), b = P(S[i + 1], 4, j); F.bar(a, b, .035, m(L.WOOD, 0x2f6f8a)); }
  if (!roof) for (const j of [1, -1]) F.bar([-.9, .42, .55 * j], [1.35, .30, .38 * j], .02, m(L.WOOD, 0xc9a878)); // the oars lie in the boat
  else { for (const x of [-1.6, .9]) for (const z of [-.6, .6]) F.bar([x, .3, z], [x, 1.75, z], .022, m(L.METAL, 0xd8d2c4)); const n = 5; for (let i = 0; i < n; i++) { const a = i / n * 3.1416, b = (i + 1) / n * 3.1416, y = q => 1.72 + Math.sin(q) * .26, z = q => -Math.cos(q) * .78, q = [[-1.85, y(a), z(a)], [1.15, y(a), z(a)], [1.15, y(b), z(b)], [-1.85, y(b), z(b)]], c = i % 2 ? 0xf0e6d0 : 0xc23a34; M.face(q.slice().reverse(), [[0, 0], [2, 0], [2, .5], [0, .5]], c, 1, L.CLOTH); M.face(q, [[0, 0], [2, 0], [2, .5], [0, .5]], c, .55, L.CLOTH, 0, atNight(.12, 1)); } F.box(-.06, .06, 1.5, 1.62, -.06, .06, m(L.PLASTER, 0xffdca0, atNight(.8, 1)), ''); }
  return toGeometry(M.done(0, 0, 0));
}
function egretShape() {
  const M = new Mesh(1024), F = new Frame(M, 0, 0, 0, 1, 0), W = m(L.PLASTER, 0xf6f1e4), D = m(L.METAL, 0x2b2722), b = (a, c, r, r1, q = W) => F.bar(a, c, r, { ...q, r1 });
  b([-.26, .40, 0], [-.05, .50, 0], .02, .085); b([-.05, .50, 0], [.14, .55, 0], .085, .05); b([.14, .55, 0], [.10, .72, 0], .035, .022); b([.10, .72, 0], [.19, .86, 0], .022, .018); b([.19, .86, 0], [.25, .92, 0], .026, .022); b([.25, .92, 0], [.40, .89, 0], .012, .003, m(L.METAL, 0xd8a030)); for (const z of [-.03, .03]) b([.0, -.12, z], [.0, .46, z], .008, .008, D); return toGeometry(M.done(0, 0, 0));
}
/** egrets on the wing: two beating triangles and a body, turned by the shader */
function flockMesh(ctx) {
  const p = [], w = [], id = []; const add = (a, i, k) => { for (const q of a) { p.push(...q); w.push(k(q)); id.push(i); } };
  for (let i = 0; i < 9; i++) { const Z = q => Math.abs(q[2]); add([[.34, 0, 0], [-.10, 0, .05], [-.10, 0, -.05], [-.42, 0, 0], [-.10, 0, -.05], [-.10, 0, .05]], i, () => 0); for (const s of [1, -1]) add([[.12, 0, .04 * s], [-.12, 0, .04 * s], [.10, 0, .42 * s], [-.12, 0, .04 * s], [-.06, 0, .44 * s], [.10, 0, .42 * s], [.10, 0, .42 * s], [-.06, 0, .44 * s], [-.10, 0, .86 * s]], i, Z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(w, 1)); g.setAttribute('id', new THREE.Float32BufferAttribute(id, 1));
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: ctx.uniforms.time, night: ctx.uniforms.night, home: { value: new THREE.Vector3() }, way: { value: new THREE.Vector2(1, 0) }, from: { value: 0 } }, toneMapped: false, fog: false,
    vertexShader: `attribute float wing, id; uniform float time, from; uniform vec3 home; uniform vec2 way; varying float vL; varying vec3 vD; void main() { float beat = sin( time * 6.2 + id * 1.7 ) * smoothstep( -0.5, 0.5, sin( time * 0.6 + id * 0.5 ) + 0.55 ); vec3 p = position; p.y += wing * wing * beat * 0.75 + wing * 0.10 - 0.05 * beat;
      float row = floor( ( id + 1.0 ) * 0.5 ), sd = mod( id, 2.0 ) * 2.0 - 1.0, go = mod( ( time - from ) * 7.5 + 130.0, 620.0 ) - 260.0; vec3 c = vec3( go - row * 1.9 + 0.5 * sin( id * 3.0 + time * 0.3 ), 9.0 + 2.0 * sin( time * 0.21 ) + 0.4 * sin( time * 0.7 + id ), sd * row * 1.7 ); p += c; vec3 w = home + vec3( way.x * p.x - way.y * p.z, p.y, way.y * p.x + way.x * p.z ); vL = 0.75 + 0.25 * beat; vD = w - cameraPosition; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); }`,
    fragmentShader: `precision highp float; varying float vL; varying vec3 vD; ${HAZE_GLSL} void main() { float d = length( vD ); vec3 c = mix( vec3( 0.95, 0.78, 0.60 ), vec3( 0.05, 0.07, 0.12 ), night ) * vL; gl_FragColor = vec4( mix( c, hazeColor( vD / d ), 1.0 - exp( - d * 0.0016 ) ), 1.0 ); }` });
  const o = new THREE.Mesh(g, mat); o.name = 'egrets'; o.frustumCulled = false; o.userData.background = true; return o;
}

/** soft cards of mist that lie on the water and drift; they thin out before the eye can reach them */
function mistMesh(ctx, gauge) {
  const R = dice('mist'), at = []; for (let i = 0; i < 900 && at.length < 46 * 4; i++) { const x = 4060 + R() * 2100, z = -13000 + R() * 2700; if (gauge(x, z) > -24) continue; at.push(x, z, 90 + R() * 150, R()); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = at.length / 4;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, uniforms: { time: ctx.uniforms.time, night: ctx.uniforms.night },
    vertexShader: `attribute vec4 at; uniform float time; varying vec2 vU; varying float vF; varying vec3 vD; varying float vS; void main() { vec2 c = at.xy + vec2( sin( time * 0.012 + at.w * 6.3 ), cos( time * 0.010 + at.w * 9.0 ) ) * 26.0; vec2 to = normalize( cameraPosition.xz - c ), s = vec2( - to.y, to.x ); float d = distance( cameraPosition.xz, c ); vec3 w = vec3( c.x + s.x * position.x * at.z, ${LEVEL.toFixed(2)} + 0.03 + position.y * ( 3.2 + at.w * 4.5 ) * ( 0.7 + d * 0.0011 ), c.y + s.y * position.x * at.z );
      vU = vec2( position.x, position.y ); vS = at.w; vF = smoothstep( 50.0, 150.0, d ) * ( 1.0 - smoothstep( 1100.0, 1700.0, d ) ); vD = w - cameraPosition; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); }`,
    fragmentShader: `precision highp float; varying vec2 vU; varying float vF, vS; varying vec3 vD; uniform float time; ${HAZE_GLSL}
      float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); } float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      void main() { float n = vn( vec2( vU.x * 3.0 + vS * 40.0 + time * 0.02, vU.y * 1.5 ) ) * 0.65 + vn( vec2( vU.x * 8.0 - time * 0.03, vU.y * 3.0 + vS * 9.0 ) ) * 0.35, e = 1.0 - vU.x * vU.x; float a = e * e * smoothstep( 0.0, 0.10, vU.y ) * pow( 1.0 - vU.y, 1.6 ) * smoothstep( 0.25, 0.75, n + 0.12 ) * vF; vec3 c = hazeColor( normalize( vec3( vD.x, 0.0, vD.z ) ) ); gl_FragColor = vec4( mix( c * 1.05 + vec3( 0.03 ), c * 1.35 + vec3( 0.006, 0.010, 0.018 ), night ), a * mix( 0.62, 0.34, night ) ); }` });
  const o = new THREE.Mesh(g, mat); o.name = 'mist'; o.frustumCulled = false; o.renderOrder = 8; o.userData.background = true; return o;
}

/** round soft lights: list of [x, y, z, size, strength, r, g, b]. The water mirrors them in long streaks. */
function lightPoints(ctx, list) {
  const g = new THREE.BufferGeometry(), p = [], c = []; for (const [x, y, z, s, k, r = 1, gg = .62, b = .28] of list) { p.push(x, y, z); c.push(r * k, gg * k, b * k, s); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(c, 4));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { px: { value: 700 }, lamps: ctx.uniforms.lamps, big: { value: 1 } },
    vertexShader: `attribute vec4 col; uniform float px, lamps, big; varying vec3 vC; void main() { vec4 p = viewMatrix * vec4( position, 1.0 ); float d = max( - p.z, 0.3 ); p.xyz *= 1.0 - min( 0.25 / d, 0.4 ); gl_Position = projectionMatrix * p; float s = col.w * px / d, m = clamp( s, 6.0 * big, 90.0 ); gl_PointSize = m; vC = col.rgb * lamps * exp( - d * 0.0006 ) * min( s * s / ( m * m ) * 1.5 + 0.8, 1.5 ); }`,
    fragmentShader: `varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot( q, q ); if ( r > 1.0 ) discard; float e = 1.0 - r; gl_FragColor = vec4( vC * ( e * e * e * 0.42 + 5.0 * smoothstep( 0.09, 0.0, r ) ), 1.0 ); }` });
  const o = new THREE.Points(g, mat); o.name = 'lake lamps'; o.frustumCulled = false; o.renderOrder = 1101; o.userData.background = true; o.layers.enable(MIRROR); return o;
}
/** the long broken shine under each far lamp: a strip that lies on the water from the bank towards the eye */
function streaks(ctx, list) {
  const n = 14, p = [], ix = []; for (let i = 0; i <= n; i++) p.push(-1, 0, i / n, 1, 0, i / n); for (let i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(0, 4))), 4)); g.setAttribute('col', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(([, , , , k, r = 1, gg = .62, b = .28]) => [r * k, gg * k, b * k])), 3)); g.instanceCount = list.length;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { time: ctx.uniforms.time, lamps: ctx.uniforms.lamps },
    vertexShader: `uniform float lamps; attribute vec4 at; attribute vec3 col; varying vec3 vC; varying vec3 vP; varying vec2 vT; void main() { vec2 to = at.xz - cameraPosition.xz; float D = length( to ), h = cameraPosition.y - ${LEVEL.toFixed(2)}; to /= D; float e0 = ( at.y - ${LEVEL.toFixed(2)} + h ) / D, e = e0 + position.z * position.z * 0.15, d = min( h / tan( e ), D - 6.0 ); vec2 c = cameraPosition.xz + to * d + vec2( - to.y, to.x ) * position.x * ( 0.0042 * d + 0.05 ); vec3 w = vec3( c.x, ${LEVEL.toFixed(2)} + 0.02, c.y );
      vT = vec2( position.x, position.z ); vP = vec3( w.xz, d ); vC = col * lamps * exp( - D * 0.00045 ) * smoothstep( 40.0, 90.0, D ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); gl_Position.z -= 0.00006 * gl_Position.w; }`,
    fragmentShader: `precision highp float; varying vec3 vC, vP; varying vec2 vT; uniform float time; void main() { float k = 26.0 / ( 1.0 + vP.z * 0.035 ), r = 0.5 + 0.5 * sin( dot( vP.xy, vec2( 0.71, 0.70 ) ) * 0.05 * k + time * 1.7 + 2.0 * sin( vP.y * 0.031 * k - time * 0.9 ) ); float a = ( 1.0 - vT.x * vT.x ) * pow( 1.0 - vT.y, 1.5 ) * mix( 0.30, 1.0, r * r ); gl_FragColor = vec4( vC * a * 0.55, 1.0 ); }` });
  const o = new THREE.Mesh(g, mat); o.name = 'lamp streaks'; o.frustumCulled = false; o.renderOrder = 7; o.userData.background = true; return o;
}
/** by night fireflies over the reeds, by day motes of pollen that catch the low sun */
function sparks(ctx, spots) {
  const p = [], s = []; const R = dice('fly'); for (const [x, y, z] of spots) { p.push(x, y, z); s.push(R()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { px: { value: 700 }, time: ctx.uniforms.time, night: ctx.uniforms.night },
    vertexShader: `attribute float seed; uniform float px, time, night; varying vec3 vC; void main() { float a = seed * 60.0, t = time * ( 0.25 + 0.3 * seed ); vec3 w = position + vec3( sin( t + a ) * 1.3 + sin( t * 2.3 + a * 2.0 ) * 0.4, sin( t * 1.4 + a * 3.0 ) * 0.45, cos( t * 0.8 + a ) * 1.3 ); vec4 p = viewMatrix * vec4( w, 1.0 ); float d = max( - p.z, 0.4 ); gl_Position = projectionMatrix * p; float blink = pow( max( sin( time * ( 0.8 + seed ) + a ), 0.0 ), 3.0 ); gl_PointSize = clamp( mix( 0.035, 0.12, night ) * px / d, 1.5, 22.0 ); vC = ( night * blink * vec3( 0.85, 1.0, 0.22 ) * 1.6 + ( 1.0 - night ) * vec3( 1.0, 0.72, 0.36 ) * 0.38 * ( 0.4 + 0.6 * blink ) ) * smoothstep( 1.0, 3.0, d ) * smoothstep( 60.0, 25.0, d ); }`,
    fragmentShader: `varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot( q, q ); if ( r > 1.0 ) discard; float e = 1.0 - r; gl_FragColor = vec4( vC * ( e * e * 0.55 + 2.2 * smoothstep( 0.14, 0.0, r ) ), 1.0 ); }` });
  const o = new THREE.Points(g, mat); o.name = 'sparks'; o.frustumCulled = false; o.renderOrder = 1102; o.userData.background = true; return o;
}

/** moored and drifting boats: [stop, u, v out over the water, turn in degrees from the wall, roof?] */
export const BOATS = [['west', 12.6, 6.0, 82, 0], ['west', 7.4, 11.2, -98, 0], ['west', 12.6, 11.55, 86, 1], ['west', 26, 44, 35, 0], ['west', 52, 78, -150, 1], ['west', 3, 62, 120, 0],
  ['park', -39.2, 11.6, -84, 0], ['park', -49.0, 10.4, 95, 1], ['park', -18, 21, 158, 0], ['park', -33, 46, 20, 1], ['park', -70, 60, -120, 0], ['park', -8, 74, 70, 0]];
const EGRETS = [['west', 23.6, 3.4, 40], ['west', 29.4, 3.6, 150], ['west', 35.6, 3.0, -60], ['west', 12.86, 14.5, 200, 28.70], ['park', -18.9, 4.2, 160], ['park', -25.2, 3.6, 20], ['park', -31.6, 3.4, 70], ['park', -24.1, 4.6, 130]]; // the last number: standing on a post

/** one small thing of each kind, for the shaders */
export const lifeSamples = ctx => [flockMesh(ctx), mistMesh(ctx, () => -30), lightPoints(ctx, [[0, 0, 0, 1, 1]]), streaks(ctx, [[0, 0, 0, 1, 1]]), sparks(ctx, [[0, 0, 0]])];

export function* createLife(ctx, group, stops, gauge, glow, height) {
  const by = Object.fromEntries(stops.map(s => [s.id, s])), city = ctx.materials.city, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  const boats = []; for (const k of [0, 1]) { yield; const L = BOATS.filter(b => b[4] === k).map(b => { const s = by[b[0]], [x, z] = s.at(b[1], b[2]); return { x, z, a: s.a + b[3] * Math.PI / 180, free: b[2] > 20, s: Math.abs(x * 7 + z) % 6 }; }), i = new THREE.InstancedMesh(boatShape(k), city, L.length); i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 3).fill(1), 3); L.forEach((b, n) => i.setColorAt(n, c.setHSL((b.s * .37) % 1, .10, .86))); i.userData.list = L; i.name = 'boats'; i.castShadow = i.receiveShadow = true; i.frustumCulled = false; i.layers.enable(MIRROR); group.add(i); boats.push(i); }
  yield; const eg = new THREE.InstancedMesh(egretShape(), city, EGRETS.length); eg.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(EGRETS.length * 3).fill(1.15), 3); EGRETS.forEach((b, n) => { const s = by[b[0]], [x, z] = s.at(b[1], b[2]), a = b[3] * Math.PI / 180; eg.setMatrixAt(n, m4.compose(v.set(x, b[4] ?? Math.max(LEVEL - .22, height(x, z)) + .12, z), q.setFromEuler(e.set(0, a, 0)), one)); }); eg.name = 'egrets standing'; eg.frustumCulled = false; eg.castShadow = true; eg.layers.enable(MIRROR); group.add(eg);
  yield; const flock = flockMesh(ctx); yield; const mist = mistMesh(ctx, gauge); yield; group.add(flock, mist);
  // lamps on the far banks: the park, the dam, the roads and houses towards Bani Gala
  const R = dice('shore'), far = []; for (let i = 0; i < 9000 && far.length < 170; i++) { if (!(i & 63)) yield; const x = 4000 + R() * 3400, z = -13200 + R() * 3150, sd = gauge(x, z); if (sd < 5 || sd > 24) continue; const park = x > 5450 && x < 6500 && z < -12100, dam = z > -10450 && x > 4500, east = x > 6300; if (!R.is(park ? .5 : dam ? .5 : east ? .45 : .10)) continue; if (stops.some(s => Math.hypot(s.ex - x, s.ez - z) < 70) || far.some(f => Math.hypot(f[0] - x, f[2] - z) < 26)) continue; const w = R(), y = height(x, z) + 3 + R() * 4; far.push([x, y, z, 1.7 + R(), .85 + .5 * R(), ...(w < .72 ? [1, .60, .26] : w < .9 ? [.92, .88, .74] : [.55, .9, .75])]); }
  yield; const lamps = lightPoints(ctx, [...glow, ...far]); yield; const shine = streaks(ctx, far); group.add(lamps, shine);
  const spots = []; for (const s of stops) for (let i = 0; i < 400 && spots.length < (s.id === 'west' ? 80 : 160); i++) { if (!(i & 63)) yield; const a = R() * 6.283, d = 4 + R() * 32, x = s.ex + Math.cos(a) * d, z = s.ez + Math.sin(a) * d, sd = gauge(x, z); if (sd < -7) continue; spots.push([x, Math.max(LEVEL, height(x, z)) + .5 + R() * 2.1, z]); } const fly = sparks(ctx, spots); group.add(fly);
  return { boats, lamps, mist, flock, fly, arrive(t) { flock.material.uniforms.from.value = t; }, // the egrets come by soon after the rider sits down
    update(t, stop, px) {
      for (const b of boats) { b.userData.list.forEach((o, n) => { const w = o.free ? 1 : .07, k = t * .55 + o.s; m4.compose(v.set(o.x + Math.sin(t * .05 + o.s) * w * 1.6, LEVEL + .02 + Math.sin(k) * .018, o.z + Math.cos(t * .043 + o.s * 2) * w * 1.4), q.setFromEuler(e.set(Math.sin(k * 1.3) * .022, -(o.a - Math.PI / 2) + Math.sin(t * .06 + o.s) * .10 * w, Math.sin(k * .8 + 1) * .010)), one); b.setMatrixAt(n, m4); }); b.instanceMatrix.needsUpdate = true; }
      lamps.visible = ctx.time.lamps > .003; shine.visible = lamps.visible && ctx.camera.position.y > LEVEL + .5; /* the road at Rawal Chowk lies below the lake */ lamps.material.uniforms.px.value = fly.material.uniforms.px.value = px;
      const h = flock.material.uniforms; if (stop) { h.home.value.set(stop.ex + stop.lx * 95, LEVEL, stop.ez + stop.lz * 95); h.way.value.set(-stop.lz * .94 + stop.lx * .3, stop.lx * .94 + stop.lz * .3).normalize(); }
      flock.visible = !!stop && ctx.time.fade < .6; fly.visible = !!stop;
    } };
}
