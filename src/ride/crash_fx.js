// Sparks, road dust and scratch marks for touches and falls. Three draws, only while something is alive.
import * as THREE from 'three';
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);

export class Effects {
  constructor(ctx) {
    const plane = new THREE.PlaneGeometry(1, 1), layer = ctx.dynamicLayer, inst = (g, m, n, order) => { const i = new THREE.InstancedMesh(g, m, n); i.setColorAt(0, new THREE.Color()); i.count = 0; i.frustumCulled = false; i.renderOrder = order; i.layers.set(layer); i.castShadow = false; ctx.scene.add(i); return i; };
    const soft = body => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec2 vU; varying vec3 vC; void main() { vU = uv * 2.0 - 1.0; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }', fragmentShader: `varying vec2 vU; varying vec3 vC; void main() { ${body} }` });
    this.sparks = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 140, 6);
    this.dust = inst(plane, soft('float r = length( vU ), n = 0.75 + 0.25 * sin( vU.x * 5.0 + vC.g * 40.0 ) * cos( vU.y * 4.0 + vC.b * 31.0 ); float a = pow( max( 1.0 - r, 0.0 ), 1.4 ) * n * vC.r; gl_FragColor = vec4( 0.62, 0.45, 0.31, a );'), 60, 5);
    this.marks = inst(plane.clone().rotateX(-Math.PI / 2), soft('float a = ( 1.0 - smoothstep( 0.55, 1.0, abs( vU.x ) ) ) * vC.r; gl_FragColor = vec4( vec3( vC.g ), a );'), 160, 3); const m = this.marks.material; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -3;
    this.s = []; this.d = []; this.m = []; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.p = new THREE.Vector3(); this.k = new THREE.Vector3(); this.c = new THREE.Color(); this.x = new THREE.Vector3(0, 0, 1); this.warm = 4;
  }
  /** a burst of sparks at p, along (tx,ty,tz), away from the surface n */
  spark(p, t, n, count, power = 1) { for (let i = 0; i < count && this.s.length < 140; i++) { const k = rnd(0.35, 0.95), w = 1.7 * power; this.s.push({ x: p.x, y: p.y + 0.01, z: p.z, vx: t.x * k + n.x * rnd(0.3, 1.8) + rnd(-w, w), vy: t.y * k + n.y * rnd(0.5, 2.6) + rnd(0, w), vz: t.z * k + n.z * rnd(0.3, 1.8) + rnd(-w, w), floor: p.y - 0.02, life: 0, end: rnd(0.16, 0.55) }); } }
  puff(p, t, size = 0.4, strength = 0.3) { if (this.d.length >= 60) this.d.shift(); this.d.push({ x: p.x + rnd(-0.1, 0.1), y: p.y + size * 0.35, z: p.z + rnd(-0.1, 0.1), vx: t.x * 0.22 + rnd(-0.3, 0.3), vy: rnd(0.15, 0.5), vz: t.z * 0.22 + rnd(-0.3, 0.3), size: size * rnd(0.7, 1.2), a: strength, life: 0, end: rnd(0.9, 1.7), g: Math.random(), b: Math.random(), turn: rnd(-0.5, 0.5) }); }
  /** a scratch or a tyre mark from a to b */
  mark(a, b, width, shade, strength) { if (this.m.length >= 160) this.m.shift(); this.m.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 0.008, z: (a.z + b.z) / 2, len: Math.hypot(b.x - a.x, b.z - a.z) + 0.03, yaw: Math.atan2(b.x - a.x, b.z - a.z), pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), width, shade, a: strength }); this.fresh = true; }
  clear() { this.s.length = this.d.length = this.m.length = 0; this.fresh = true; }
  update(dt, cam) {
    const { m4, q, v, p, k, c } = this; let n = 0;
    for (let i = this.s.length - 1; i >= 0; i--) { const s = this.s[i]; s.life += dt; if (s.life > s.end) { this.s.splice(i, 1); continue; } s.vy -= 9.8 * dt; const f = 1 - 1.1 * dt; s.vx *= f; s.vz *= f; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < s.floor && s.vy < 0) { s.y = s.floor; s.vy *= -0.35; } const sp = Math.hypot(s.vx, s.vy, s.vz) || 1, e = 1 - s.life / s.end, th = 0.0035 + 0.0045 * e; q.setFromUnitVectors(this.x, v.set(s.vx / sp, s.vy / sp, s.vz / sp)); this.sparks.setMatrixAt(n, m4.compose(p.set(s.x, s.y, s.z), q, k.set(th, th, 0.02 + sp * 0.014))); this.sparks.setColorAt(n++, c.setRGB(9 * e + 1.5, 4.6 * e * e + 0.5, 1.5 * e * e * e)); }
    this.show(this.sparks, n); n = 0;
    for (let i = this.d.length - 1; i >= 0; i--) { const s = this.d[i]; s.life += dt; if (s.life > s.end) { this.d.splice(i, 1); continue; } const f = 1 - 1.6 * dt; s.vx *= f; s.vy *= f; s.vz *= f; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const e = s.life / s.end, w = s.size * (0.7 + 2.1 * Math.sqrt(e)); q.copy(cam.quaternion); this.dust.setMatrixAt(n, m4.compose(p.set(s.x, s.y + w * 0.2, s.z), q, k.set(w, w * 0.8, 1))); this.dust.setColorAt(n++, c.setRGB(s.a * Math.min(1, e * 12) * (1 - e) ** 1.5, s.g, s.b)); }
    this.show(this.dust, n);
    if (this.fresh) { this.fresh = false; const e = (this.eu ??= new THREE.Euler(0, 0, 0, 'YXZ')); this.m.forEach((s, i) => { this.marks.setMatrixAt(i, m4.compose(p.set(s.x, s.y, s.z), q.setFromEuler(e.set(-s.pitch, s.yaw, 0)), k.set(s.width, 1, s.len))); this.marks.setColorAt(i, c.setRGB(s.a, s.shade, 0)); }); this.show(this.marks, this.m.length); } else if (!this.m.length) this.show(this.marks, 0);
    if (this.warm) this.warm--;
  }
  show(i, n) { if (this.warm > 0 && !n) { n = 1; i.setMatrixAt(0, this.m4.makeScale(0, 0, 0)); } i.count = n; i.visible = n > 0; if (n) { i.instanceMatrix.needsUpdate = true; i.instanceColor.needsUpdate = true; } }
}
