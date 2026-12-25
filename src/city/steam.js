// Steam above the pans of the kitchens. Owner: LANDMARKS. How it is called: docs/CITY.md, "Steam".
// One draw for all pans near the rider: soft cards that turn to the eye, rise, grow and fade. All movement is in the shader.
import * as THREE from 'three';
const FAR = 60, PANS = 8, WARM = 30; // metres; pans at the same time; pictures at the start in which one card without size goes along, so that the shader is ready
export class Steam {
  /** at: x, y, z, size for each pan of the whole road */
  constructor(ctx, group, at) {
    this.at = at; this.cards = (ctx.quality?.level ?? 2) === 0 ? 1 : 3; this.key = ''; this.seen = 0; this.far2 = FAR * FAR;
    const g = this.geo = new THREE.InstancedBufferGeometry(), n = PANS * this.cards; g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.pan = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.pan.setUsage(THREE.DynamicDrawUsage); g.setAttribute('pan', this.pan); this.shift = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.shift.setUsage(THREE.DynamicDrawUsage); g.setAttribute('shift', this.shift); g.instanceCount = 1;
    const m = this.mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }); m.name = 'steam'; m.customProgramCacheKey = () => 'pindi-steam';
    m.onBeforeCompile = s => { // `night` is already named in the shared haze code (look/palette.js)
      s.uniforms.time = ctx.uniforms.time; s.uniforms.night = ctx.uniforms.night;
      s.vertexShader = 'attribute vec4 pan; attribute float shift; uniform float time; varying vec2 vAt; varying float vA, vShift;\n' + s.vertexShader.replace('#include <project_vertex>', `
        float life = fract( time * 0.21 + shift ), turn = shift * 40.0 + floor( time * 0.21 + shift ) * 2.4, big = pan.w * ( 0.45 + 0.85 * life );
        vec3 foot = pan.xyz + vec3( 0.16 * sin( time * 0.7 + turn ) * life, 1.25 * life + 0.12, 0.16 * cos( time * 0.6 + turn ) * life ) * pan.w;
        vec4 mvPosition = modelViewMatrix * vec4( foot, 1.0 ); float away = - mvPosition.z; mvPosition.xy += position.xy * big; gl_Position = projectionMatrix * mvPosition;
        vAt = position.xy * 2.0; vShift = turn; vA = smoothstep( 0.0, 0.18, life ) * ( 1.0 - life ) * smoothstep( 1.4, 3.0, away ) * ( 1.0 - smoothstep( 46.0, 58.0, away ) );`);
      s.fragmentShader = 'uniform float time; varying vec2 vAt; varying float vA, vShift;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        vec2 q = vAt + 0.22 * vec2( sin( vAt.y * 4.0 + vShift + time * 0.8 ), sin( vAt.x * 5.0 + vShift * 1.7 - time * 0.6 ) );
        float rim = length( q ), edge = smoothstep( 0.1, 0.6, rim ); // white in the middle, a darker warm edge: so it shows before a pale wall
        diffuseColor = vec4( mix( mix( vec3( 0.62, 0.60, 0.57 ), vec3( 0.24, 0.195, 0.15 ), edge ), mix( vec3( 0.20, 0.19, 0.18 ), vec3( 0.045, 0.035, 0.025 ), edge ), night ), mix( 0.72, 0.85, night ) * vA * ( 1.0 - smoothstep( 0.42, 1.0, rim ) ) );`); };
    const o = this.mesh = new THREE.Mesh(g, m); o.name = 'steam'; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.userData.lod = 1; o.matrixAutoUpdate = false; o.renderOrder = 5; o.visible = at.length > 0; group.add(o);
  }
  /** once in each picture; p = the rider */
  update(p) {
    if (!this.at.length) return; const near = []; for (let i = 0; i < this.at.length && near.length < PANS; i++) { const a = this.at[i], x = a[0] - p.x, z = a[2] - p.z; if (x * x + z * z < this.far2) near.push(i); }
    if (this.seen < WARM) { this.seen++; if (!near.length) return; } const key = near.join(); if (key === this.key) { if (!near.length) this.mesh.visible = false; return; } this.key = key; let k = 0;
    for (const i of near) for (let c = 0; c < this.cards; c++, k++) { this.pan.setXYZW(k, ...this.at[i]); this.shift.setX(k, i * .37 % 1 + c / this.cards); } this.pan.needsUpdate = this.shift.needsUpdate = true; this.geo.instanceCount = Math.max(1, k); this.mesh.visible = k > 0;
  }
  dispose() { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}
