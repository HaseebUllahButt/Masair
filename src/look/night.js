// What the night adds: pools of light on the ground, glowing lamp heads, tube lights under the Metro and the
// bike's headlight. All pools are drawn into one small picture of the ground seen from above, and every
// material looks up its light there, so a hundred lamps cost the same as one. The lamps that stand are kept in a copy;
// only the lamps of the traffic are painted over it in every picture.
import * as THREE from 'three';
import { shared } from './shared.js';
import { direct, shine, SHINE } from './film.js';
import { softly } from '../core/shaders.js';
import { solid } from './solid.js';

const SIZE = 320, TEX = 256, AHEAD = 105, MORE = 26 /* metres beyond the picture: so far it can move on with the same list of lamps */, MAX = 4000 /* the bazaars round Banni have about 2,500 within one picture */, LAMP = [1.75, 1.02, 0.45], TUBE = [1.75, 1.30, 0.80];

export async function createNight(ctx, { ride }) {
  const { renderer, scene } = ctx, group = new THREE.Group(); group.name = 'lights'; scene.add(group);
  // ---- the picture of the pools ----
  const target = () => new THREE.WebGLRenderTarget(TEX, TEX, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }), rt = target(); let kept = target(), spare = target();
  const shape = max => { const g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), col = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); at.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', at); g.setAttribute('col', col); g.instanceCount = 0; return { g, at, col, max }; };
  const all = shape(MAX), cars = shape(400);
  const quad = new THREE.Mesh(all.g, new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
    vertexShader: `uniform vec4 poolBox; attribute vec4 at; attribute vec3 col; varying vec2 vP; varying vec3 vC; void main() { vP = position.xy; vC = col; vec2 p = ( at.xy + position.xy * at.z - poolBox.xy ) * poolBox.z; gl_Position = vec4( p * 2.0 - 1.0, 0.0, 1.0 ); }`,
    fragmentShader: `varying vec2 vP; varying vec3 vC; void main() { float r = dot( vP, vP ); if ( r > 1.0 ) discard; float e = 1.0 - r; gl_FragColor = vec4( vC * e * e / ( 1.0 + 2.6 * r ), 1.0 ); }` })); quad.frustumCulled = false;
  const cam = new THREE.Camera(), box = shared.poolBox.value; { const was = renderer.getRenderTarget(); renderer.setRenderTarget(kept); renderer.compile(quad, cam); renderer.setRenderTarget(was); const p = renderer.properties.get(quad.material).currentProgram; if (p) softly(renderer, p); } // the first evening finds it ready
  shared.poolT.value = rt.texture; let last = 1e9;
  /** the pools near x, z go into one shape: the traffic's alone, or all others */
  function gather(S, traffic, x, z, more = 0) {
    let count = 0; const R = SIZE * 0.5 + more; const A = S.at.array, C = S.col.array; for (const [name, l] of ctx.pools.lists) { if ((name === 'traffic') !== traffic) continue; for (let i = 0; i + 6 < l.length && count < S.max; i += 7) {
      if (Math.abs(l[i] - x) > R + l[i + 6] || Math.abs(l[i + 2] - z) > R + l[i + 6]) continue;
      A[count * 4] = l[i]; A[count * 4 + 1] = l[i + 2]; A[count * 4 + 2] = l[i + 6]; C[count * 3] = l[i + 3]; C[count * 3 + 1] = l[i + 4]; C[count * 3 + 2] = l[i + 5]; count++;
    } }
    if (count) { S.at.clearUpdateRanges(); S.at.addUpdateRange(0, count * 4); S.at.needsUpdate = true; S.col.clearUpdateRanges(); S.col.addUpdateRange(0, count * 3); S.col.needsUpdate = true; } S.g.instanceCount = count; return count;
  }
  const paint = S => { quad.geometry = S.g; renderer.render(quad, cam); }, gl = renderer.getContext(), frameOf = t => renderer.properties.get(t).__webglFramebuffer; let mx = 0, mz = 0, gx = 1e9, gz = 0, some = 0;
  /** one picture into another, moved by whole dots */
  function copy(from, to, dx = 0, dz = 0) { renderer.setRenderTarget(to); const s = renderer.state, w = TEX - Math.abs(dx), h = TEX - Math.abs(dz), x = Math.max(0, dx), z = Math.max(0, dz), X = Math.max(0, -dx), Z = Math.max(0, -dz); s.bindFramebuffer(gl.READ_FRAMEBUFFER, frameOf(from)); s.bindFramebuffer(gl.DRAW_FRAMEBUFFER, frameOf(to)); gl.blitFramebuffer(x, z, x + w, z + h, X, Z, X + w, Z + h, gl.COLOR_BUFFER_BIT, gl.NEAREST); s.bindFramebuffer(gl.READ_FRAMEBUFFER, null); s.bindFramebuffer(gl.FRAMEBUFFER, frameOf(to)); }
  /** paints a part of the kept picture afresh */
  function lay(x, z, w, h) { kept.scissor.set(x, z, w, h); kept.scissorTest = w < TEX || h < TEX; renderer.setRenderTarget(kept); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false); if (some) paint(all); kept.scissorTest = false; }
  function draw(x, z, y, fixed) {
    const t = SIZE / TEX, old = renderer.getRenderTarget(), sh = renderer.shadowMap.enabled, auto = renderer.autoClear; renderer.shadowMap.enabled = false; renderer.autoClear = false;
    if (fixed) {
      const ox = mx, oz = mz; mx = Math.round(x / t) * t; mz = Math.round(z / t) * t; box.set(mx - SIZE / 2, mz - SIZE / 2, 1 / SIZE, y); const dx = Math.round((mx - ox) / t), dz = Math.round((mz - oz) / t), W = Math.abs(dx), H = Math.abs(dz);
      const anew = ctx.pools.fixed || gx > 1e8 || W >= TEX || H >= TEX; if (anew || Math.max(Math.abs(mx - gx), Math.abs(mz - gz)) > MORE) { some = gather(all, false, mx, mz, MORE); gx = mx; gz = mz; ctx.pools.area = [gx, gz, SIZE / 2 + MORE]; }
      if (anew) lay(0, 0, TEX, TEX); else if (W || H) { copy(kept, spare, dx, dz); [kept, spare] = [spare, kept]; if (W) lay(dx > 0 ? TEX - W : 0, 0, W, TEX); if (H) lay(0, dz > 0 ? TEX - H : 0, TEX, H); } /* it moves on: only the new edge is painted. Two thousand lamps nine times a second were too much */ ctx.pools.fixed = false; }
    copy(kept, rt);
    if (gather(cars, true, mx, mz)) paint(cars); renderer.setRenderTarget(old); renderer.shadowMap.enabled = sh; renderer.autoClear = auto; ctx.pools.changed = false;
  }

  // ---- tube lights on the flat underside of the Metro, half way between its supports ----
  const tubes = []; try {
    const { track, pierSpacing = 28, stations = [] } = await ctx.loadMap('metro'), P = track.filter((p, i) => !i || p[0] !== track[i - 1][0] || p[2] !== track[i - 1][2]), D = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1], p[2] - P[i][2])), all = D.reduce((a, b) => a + b, 0), pitch = all / Math.max(1, Math.round(all / pierSpacing));
    let i = 0, s = 0; for (let d = pitch / 4; d < all; d += pitch / 2) { while (i < D.length - 1 && s + D[i] < d) s += D[i++]; const k = (d - s) / D[i], a = P[i], b = P[i + 1], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k; if (stations.some(q => Math.hypot(q.x - x, q.z - z) < q.length / 2 + 4)) continue; tubes.push([x, y, z, Math.atan2(b[0] - a[0], b[2] - a[2])]); }
  } catch (e) { console.warn('tube lights', e); }
  const tube = new THREE.BoxGeometry(0.13, 0.07, 1.25); tube.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
  const bar = new THREE.InstancedMesh(tube, solid(new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.5, emissive: 0xffd9a0, emissiveIntensity: 0, vertexColors: true, side: THREE.DoubleSide })), 90); bar.name = 'tubes'; bar.castShadow = false; bar.frustumCulled = false; bar.count = 0; group.add(bar);

  // ---- a soft glow at every lamp head, near and far ----
  const NG = 900, gp = new Float32Array(NG * 3), gc = new Float32Array(NG * 4), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3).setUsage(THREE.DynamicDrawUsage)); gg.setAttribute('col', new THREE.BufferAttribute(gc, 4).setUsage(THREE.DynamicDrawUsage));
  const glows = new THREE.Points(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { px: { value: 700 } },
    vertexShader: `attribute vec4 col; uniform float px, lamps; varying vec4 vC; void main() { float size = abs( col.w ); vec4 p = modelViewMatrix * vec4( position, 1.0 ); p.xyz *= 1.0 - min( ${direct.on ? 'size * 2.4' : '0.6'} / max( -p.z, 1.0 ), ${direct.on ? '0.3' : '0.5'} ); /* nearer to the eye, so that the deck or wall behind a lamp does not cut its glow */ gl_Position = projectionMatrix * p; float s = size * px / max( -p.z, 0.5 ), m = clamp( s, 2.5, 110.0 ); gl_PointSize = m; float far = exp( p.z * 0.0011 ); vC.w = step( 0.0, col.w );${direct.on ? ' if ( col.w < 0.0 ) far *= min( 1.0, 1.3 * abs( p.x ) / max( - p.z, 1.0 ) ); /* a row of shops seen from its end: many halos lie on each other */' : ''} vC.rgb = col.rgb * lamps * far * min( s * s / ( m * m ) * 1.6 + 0.35, 1.0 ); }`,
    fragmentShader: `varying vec4 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot( q, q ); if ( r > 1.0 ) discard; float e = 1.0 - r; gl_FragColor = vec4( vC.rgb * ( e * e * e * e * 0.42 + 6.0 * vC.w * smoothstep( 0.035, 0.0, r ) ), 1.0 ); }` })); glows.frustumCulled = false; glows.renderOrder = 1100; glows.castShadow = false; glows.visible = ctx.time.lamps > 0.002; group.add(glows);

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), old = new THREE.Vector3(1e9, 0, 0), f = new THREE.Vector3();
  let dirty = true; ctx.lampSlots ??= []; let seen = null;
  /** lamps = [x, y, z, turn, ...] of the poles that stand now */
  function place(p) {
    const jump = dirty || old.distanceToSquared(p) > 3600; old.copy(p); dirty = false; seen = ctx.lampSlots; let n = 0; const pool = [], pool0 = [], wide = direct.on ? 1.35 : 1, put = (x, y, z, c, s, k) => { if (n >= NG) return; gp[n * 3] = x; gp[n * 3 + 1] = y; gp[n * 3 + 2] = z; gc[n * 4] = c[0] * k; gc[n * 4 + 1] = c[1] * k; gc[n * 4 + 2] = c[2] * k; gc[n * 4 + 3] = s; n++; };
    const L = ctx.lampSlots; for (let i = 0; i < L.length; i += 4) for (const s of [-1, 1]) { const x = L[i] + Math.cos(L[i + 3]) * 2.49 * s, z = L[i + 2] - Math.sin(L[i + 3]) * 2.49 * s; put(x, L[i + 1] + 10.9, z, LAMP, 1.9 * wide, 0.75); pool0.push(x, L[i + 1] + 10.9, z, ...LAMP, 1); pool.push(L[i] + Math.cos(L[i + 3]) * 6.5 * s, L[i + 1], L[i + 2] - Math.sin(L[i + 3]) * 6.5 * s, ...LAMP, 32); }
    let b = 0; for (const [x, y, z, a] of tubes) { const d = Math.hypot(x - p.x, z - p.z); if (d > 640) continue; const c = Math.cos(a), s = Math.sin(a); for (const k of [-1, 1]) { const tx = x + c * 2.3 * k, tz = z - s * 2.3 * k; put(tx, y - 1.52, tz, TUBE, 1.3, 0.5); pool0.push(tx, y - 1.52, tz, ...TUBE, 0.55); if (d < 170 && b < 90) bar.setMatrixAt(b++, m4.compose(v3.set(tx, y - 1.485, tz), q4.setFromEuler(e3.set(0, a, 0)), one)); } if (d < 300) pool.push(x, y - 9, z, ...TUBE, 15.5); }
    bar.count = b; bar.instanceMatrix.needsUpdate = true; gg.setDrawRange(0, n); gg.attributes.position.needsUpdate = true; gg.attributes.col.needsUpdate = true; ctx.pools.set('street lamps', pool); if (direct.on) { lampsAt = pool0; own = n; if (jump) { turn = 0; work = null; } else showShops(); }
  }
  // ---- the one-pass way has no glow over the whole picture: shop lights get a soft halo of their own, and the nearest
  // lamps and shops shine back from the road (the streaks are in look/ground.js) ----
  let lampsAt = [], own = 0, shops = [], turn = 0; const best = [], near = new Map(); // near: the shops of each square of 4 m
  // The bazaars have more than ten thousand shop lights. All 42 pictures they are gathered anew, a part in each picture
  const PART = 1000, glow = () => ({ at: new Float32Array(NG * 3), col: new Float32Array(NG * 4), n: 0 }); let work = null, made = glow(), next = glow();
  /** the glows of the shops stand in the list behind those of the street lamps */
  function showShops() { const n = Math.max(0, Math.min(made.n, NG - own)); gp.set(made.at.subarray(0, n * 3), own * 3); gc.set(made.col.subarray(0, n * 4), own * 4); gg.setDrawRange(0, own + n); gg.attributes.position.needsUpdate = true; gg.attributes.col.needsUpdate = true; }
  function gatherShops(p, all) {
    if (!work) { near.clear(); next.n = 0; work = { lists: [], i: 0, shops: [] }; for (const [name, l] of ctx.pools.lists) if (/^(city|place|landmarks|lake)/.test(name)) work.lists.push(l); }
    const { lists, shops: found } = work, { at, col } = next; let n = next.n, left = all ? Infinity : PART; for (; work.i < lists.length && left > 0; work.i++) { const l = lists[work.i]; left -= l.length / 7; for (let i = 0; i + 6 < l.length; i += 7) {
      const d = Math.hypot(l[i] - p.x, l[i + 2] - p.z), power = Math.max(l[i + 3], l[i + 4], l[i + 5]); if (d > 190 || power < 0.2 || l[i + 1] < p.y - 60) continue; const k = Math.min(1, power) * Math.min(1, (190 - d) / 60); const X = Math.floor(l[i] / 4), Z = Math.floor(l[i + 2] / 4); let twin = false; for (let a = -1; a < 2 && !twin; a++) for (let b = -1; b < 2 && !twin; b++) { const c = near.get((X + a) * 1e5 + Z + b); if (c) for (const q of c) if (Math.abs(found[q] - l[i]) + Math.abs(found[q + 2] - l[i + 2]) < 4) { twin = true; break; } } if (twin) continue; /* one light for each shop */ { const k = X * 1e5 + Z, c = near.get(k); if (c) c.push(found.length); else near.set(k, [found.length]); } found.push(l[i], l[i + 1] + 2.9, l[i + 2], l[i + 3], l[i + 4], l[i + 5], 0.6);
      if (n < NG) { at[n * 3] = l[i]; at[n * 3 + 1] = l[i + 1] + 2.9; at[n * 3 + 2] = l[i + 2]; for (let c = 0; c < 3; c++) col[n * 4 + c] = l[i + 3 + c] / power * 0.75 * k; col[n * 4 + 3] = -2.8; n++; } } }
    next.n = n; if (work.i < lists.length) return; shops = found; work = null; [made, next] = [next, made]; showShops();
  }
  /** the nearest ones before the rider; the last of them is faded out, so none appears or goes suddenly */
  function pick(list, from, count, p) {
    best.length = 0; for (let i = 0; i < list.length; i += 7) { const x = list[i] - p.x, z = list[i + 2] - p.z, along = x * f.x + z * f.z; if (along > -3 && along < 150) best.push([Math.hypot(x, z) + Math.abs(x * f.z - z * f.x) * 1.5, i, along]); }
    best.sort((a, b) => a[0] - b[0]); const end = Math.min(150, best[count]?.[0] ?? 150);
    for (let j = 0; j < count; j++) { const b = best[j], P = shine.shineP.value[from + j], C = shine.shineC.value[from + j]; if (!b) { P.set(0, 1e3, 0, 0); C.set(0, 0, 0); continue; } const i = b[1]; P.set(list[i], list[i + 1], list[i + 2], list[i + 6] * Math.min(1, (end - b[0]) / (end * 0.3)) * Math.min(1, (b[2] + 3) / 6)); C.set(list[i + 3], list[i + 4], list[i + 5]); }
  }
  const head = { x: 0, y: 0, z: 0 };
  return {
    update() {
      const k = ctx.time.lamps, on = k > 0.002, p = ride.pos; if (dirty || old.distanceToSquared(p) > 900 || seen !== ctx.lampSlots) place(p);
      glows.visible = on; bar.material.emissiveIntensity = k * 5.5; ride.fwd(f); if (!on) { shared.headC.value.setRGB(0, 0, 0); return; }
      glows.material.uniforms.px.value = ctx.post.h * 0.5 * ctx.camera.projectionMatrix.elements[5];
      const cx = p.x + f.x * AHEAD, cz = p.z + f.z * AHEAD, d = Math.hypot(cx - last, cz - (this.lz ?? 0)); const fixed = ctx.pools.fixed || d > 2.5; if (fixed) { last = cx; this.lz = cz; } if (fixed || ctx.pools.changed) draw(cx, cz, p.y, fixed); box.w = p.y;
      if (direct.on) { if (work || turn % 42 === 0) gatherShops(p, !turn); if (turn++ % 6 === 0) { pick(lampsAt, 0, 7, p); pick(shops, 7, SHINE - 7, p); } }
      const B = ctx.bikeLight ?? head; shared.headP.value.set(p.x + f.x * 0.7 + (B.x || 0), p.y + 0.92, p.z + f.z * 0.7 + (B.z || 0)); shared.headD.value.set(f.x, -0.075, f.z).normalize(); shared.headC.value.setRGB(1.0, 0.86, 0.66).multiplyScalar(k * (ctx.bikeLight?.off ? 0 : 1));
    },
    refresh() { dirty = true; },
  };
}
