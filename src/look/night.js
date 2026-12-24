// What the night adds: pools of light on the ground, glowing lamp heads, tube lights under the Metro and the
// bike's headlight. All pools are drawn into one small picture of the ground seen from above, and every
// material looks up its light there, so a hundred lamps cost the same as one.
import * as THREE from 'three';
import { shared } from './shared.js';

const SIZE = 320, TEX = 256, AHEAD = 105, MAX = 1400, LAMP = [1.75, 1.02, 0.45], TUBE = [1.75, 1.30, 0.80];

export async function createNight(ctx, { ride }) {
  const { renderer, scene } = ctx, group = new THREE.Group(); group.name = 'lights'; scene.add(group);
  // ---- the picture of the pools ----
  const rt = new THREE.WebGLRenderTarget(TEX, TEX, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });
  const g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), col = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); at.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', at); g.setAttribute('col', col); g.instanceCount = 0;
  const quad = new THREE.Mesh(g, new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
    vertexShader: `uniform vec4 poolBox; attribute vec4 at; attribute vec3 col; varying vec2 vP; varying vec3 vC; void main() { vP = position.xy; vC = col; vec2 p = ( at.xy + position.xy * at.z - poolBox.xy ) * poolBox.z; gl_Position = vec4( p * 2.0 - 1.0, 0.0, 1.0 ); }`,
    fragmentShader: `varying vec2 vP; varying vec3 vC; void main() { float r = dot( vP, vP ); if ( r > 1.0 ) discard; float e = 1.0 - r; gl_FragColor = vec4( vC * e * e / ( 1.0 + 2.6 * r ), 1.0 ); }` })); quad.frustumCulled = false;
  const cam = new THREE.Camera(), box = shared.poolBox.value; shared.poolT.value = rt.texture; let count = 0, last = 1e9;
  function gather(x, z) {
    count = 0; const A = at.array, C = col.array; for (const l of ctx.pools.lists.values()) for (let i = 0; i + 6 < l.length && count < MAX; i += 7) {
      if (Math.abs(l[i] - x) > SIZE * 0.5 + l[i + 6] || Math.abs(l[i + 2] - z) > SIZE * 0.5 + l[i + 6]) continue;
      A[count * 4] = l[i]; A[count * 4 + 1] = l[i + 2]; A[count * 4 + 2] = l[i + 6]; C[count * 3] = l[i + 3]; C[count * 3 + 1] = l[i + 4]; C[count * 3 + 2] = l[i + 5]; count++;
    }
    at.clearUpdateRanges(); at.addUpdateRange(0, count * 4); at.needsUpdate = true; col.clearUpdateRanges(); col.addUpdateRange(0, count * 3); col.needsUpdate = true; g.instanceCount = count;
  }
  function draw(x, z, y) {
    const t = SIZE / TEX; x = Math.round(x / t) * t; z = Math.round(z / t) * t; gather(x, z); box.set(x - SIZE / 2, z - SIZE / 2, 1 / SIZE, y);
    const old = renderer.getRenderTarget(), sh = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false); if (count) renderer.render(quad, cam); renderer.setRenderTarget(old); renderer.shadowMap.enabled = sh; ctx.pools.changed = false;
  }

  // ---- tube lights on the flat underside of the Metro, half way between its supports ----
  const tubes = []; try {
    const { track, pierSpacing = 28, stations = [] } = await ctx.loadMap('metro'), P = track.filter((p, i) => !i || p[0] !== track[i - 1][0] || p[2] !== track[i - 1][2]), D = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1], p[2] - P[i][2])), all = D.reduce((a, b) => a + b, 0), pitch = all / Math.max(1, Math.round(all / pierSpacing));
    let i = 0, s = 0; for (let d = pitch / 4; d < all; d += pitch / 2) { while (i < D.length - 1 && s + D[i] < d) s += D[i++]; const k = (d - s) / D[i], a = P[i], b = P[i + 1], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k; if (stations.some(q => Math.hypot(q.x - x, q.z - z) < q.length / 2 + 4)) continue; tubes.push([x, y, z, Math.atan2(b[0] - a[0], b[2] - a[2])]); }
  } catch (e) { console.warn('tube lights', e); }
  const bar = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.07, 1.25), new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.5, emissive: 0xffd9a0, emissiveIntensity: 0 }), 90); bar.name = 'tubes'; bar.castShadow = false; bar.frustumCulled = false; bar.count = 0; group.add(bar);

  // ---- a soft glow at every lamp head, near and far ----
  const NG = 900, gp = new Float32Array(NG * 3), gc = new Float32Array(NG * 4), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3).setUsage(THREE.DynamicDrawUsage)); gg.setAttribute('col', new THREE.BufferAttribute(gc, 4).setUsage(THREE.DynamicDrawUsage));
  const glows = new THREE.Points(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { px: { value: 700 } },
    vertexShader: `attribute vec4 col; uniform float px, lamps; varying vec3 vC; void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); p.xyz *= 1.0 - min( 0.6 / max( -p.z, 1.0 ), 0.5 ); gl_Position = projectionMatrix * p; float s = col.w * px / max( -p.z, 0.5 ), m = clamp( s, 2.5, 110.0 ); gl_PointSize = m; float far = exp( p.z * 0.0011 ); vC = col.rgb * lamps * far * min( s * s / ( m * m ) * 1.6 + 0.35, 1.0 ); }`,
    fragmentShader: `varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot( q, q ); if ( r > 1.0 ) discard; float e = 1.0 - r; gl_FragColor = vec4( vC * ( e * e * e * e * 0.42 + 6.0 * smoothstep( 0.035, 0.0, r ) ), 1.0 ); }` })); glows.frustumCulled = false; glows.renderOrder = 1100; glows.castShadow = false; group.add(glows);

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), old = new THREE.Vector3(1e9, 0, 0), f = new THREE.Vector3();
  let dirty = true; ctx.lampSlots ??= []; let seen = null;
  /** lamps = [x, y, z, turn, ...] of the poles that stand now */
  function place(p) {
    old.copy(p); dirty = false; seen = ctx.lampSlots; let n = 0; const pool = [], put = (x, y, z, c, s, k) => { if (n >= NG) return; gp[n * 3] = x; gp[n * 3 + 1] = y; gp[n * 3 + 2] = z; gc[n * 4] = c[0] * k; gc[n * 4 + 1] = c[1] * k; gc[n * 4 + 2] = c[2] * k; gc[n * 4 + 3] = s; n++; };
    const L = ctx.lampSlots; for (let i = 0; i < L.length; i += 4) for (const s of [-1, 1]) { const x = L[i] + Math.cos(L[i + 3]) * 2.49 * s, z = L[i + 2] - Math.sin(L[i + 3]) * 2.49 * s; put(x, L[i + 1] + 10.9, z, LAMP, 1.9, 0.75); pool.push(L[i] + Math.cos(L[i + 3]) * 6.5 * s, L[i + 1], L[i + 2] - Math.sin(L[i + 3]) * 6.5 * s, ...LAMP, 32); }
    let b = 0; for (const [x, y, z, a] of tubes) { const d = Math.hypot(x - p.x, z - p.z); if (d > 640) continue; const c = Math.cos(a), s = Math.sin(a); for (const k of [-1, 1]) { const tx = x + c * 2.3 * k, tz = z - s * 2.3 * k; put(tx, y - 1.52, tz, TUBE, 1.3, 0.5); if (d < 170 && b < 90) bar.setMatrixAt(b++, m4.compose(v3.set(tx, y - 1.485, tz), q4.setFromEuler(e3.set(0, a, 0)), one)); } if (d < 300) pool.push(x, y - 9, z, ...TUBE, 15.5); }
    bar.count = b; bar.instanceMatrix.needsUpdate = true; gg.setDrawRange(0, n); gg.attributes.position.needsUpdate = true; gg.attributes.col.needsUpdate = true; ctx.pools.set('street lamps', pool);
  }
  const head = { x: 0, y: 0, z: 0 };
  return {
    update() {
      const k = ctx.time.lamps, on = k > 0.002, p = ride.pos; if (dirty || old.distanceToSquared(p) > 900 || seen !== ctx.lampSlots) place(p);
      glows.visible = on; bar.material.emissiveIntensity = k * 5.5; ride.fwd(f); if (!on) { shared.headC.value.setRGB(0, 0, 0); return; }
      glows.material.uniforms.px.value = ctx.post.h * 0.5 * ctx.camera.projectionMatrix.elements[5];
      const cx = p.x + f.x * AHEAD, cz = p.z + f.z * AHEAD, d = Math.hypot(cx - last, cz - (this.lz ?? 0)); if (ctx.pools.changed || d > 6) { last = cx; this.lz = cz; draw(cx, cz, p.y); } box.w = p.y;
      const B = ctx.bikeLight ?? head; shared.headP.value.set(p.x + f.x * 0.7 + (B.x || 0), p.y + 0.92, p.z + f.z * 0.7 + (B.z || 0)); shared.headD.value.set(f.x, -0.075, f.z).normalize(); shared.headC.value.setRGB(1.0, 0.86, 0.66).multiplyScalar(k * (ctx.bikeLight?.off ? 0 : 1));
    },
    refresh() { dirty = true; },
  };
}
