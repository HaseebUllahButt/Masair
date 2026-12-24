// Sun shafts: the thin morning haze glows where the sun reaches it and stays clear in the shade of
// walls and Metro piers. A quarter size picture walks along each view ray through the wide shadow map.
import * as THREE from 'three';
import { P, glslVec, sunDir } from './palette.js';

const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
export const REACH = 150;

export class Shafts {
  constructor(sunRig, steps) {
    this.sun = sunRig; const u = v => ({ value: v });
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tDepth: u(null), tSun: u(null), sunM: u(new THREE.Matrix4()), inv: u(new THREE.Matrix4()), eye: u(new THREE.Vector3()), k: u(1), nf: u(new THREE.Vector2()) },
      fragmentShader: /* glsl */`precision highp float; precision highp sampler2DShadow; varying vec2 vUv;
      uniform sampler2D tDepth; uniform sampler2DShadow tSun; uniform mat4 sunM, inv; uniform vec3 eye; uniform vec2 nf; uniform float k;
      void main() {
        float z = textureLod( tDepth, vUv, 0.0 ).r; vec4 w = inv * vec4( vUv * 2.0 - 1.0, 1.0, 1.0 ); vec3 ray = w.xyz / w.w - eye; // the far plane point
        float far = length( ray ), zv = nf.x * nf.y / ( nf.y - z * ( nf.y - nf.x ) ), len = min( far * zv / nf.y, ${REACH.toFixed(1)} ); ray /= far;
        // each pixel of a 4 x 4 block starts at its own depth; the block is averaged when it is drawn
        vec2 b = mod( floor( gl_FragCoord.xy ), 4.0 ); float d0 = mod( b.x * 4.0 + mod( b.x + b.y * 2.0, 4.0 ) * 1.0 + b.y * 9.0, 16.0 ) / 16.0 + 0.03;
        float sum = 0.0, prev = 0.0;
        for ( int i = 0; i < ${steps}; i ++ ) {
          float f = ( float( i ) + d0 ) / ${steps}.0, t = len * f * ( 0.35 + 0.65 * f ); // closer steps near the eye
          vec4 c = sunM * vec4( eye + ray * t, 1.0 ); vec3 p = c.xyz / c.w; vec2 e = abs( p.xy - 0.5 );
          float lit = max( e.x, e.y ) > 0.495 || p.z > 1.0 ? 1.0 : texture( tSun, vec3( p.xy, p.z - 0.001 ) );
          sum += lit * ( t - prev ) * exp( - t * 0.004 ); prev = t;
        }
        float c = max( dot( ray, ${glslVec(sunDir)} ), 0.0 ), phase = 0.05 + 0.18 * pow( c, 6.0 ) + 0.80 * pow( c, 24.0 );
        gl_FragColor = vec4( vec3( 1.0, 0.60, 0.28 ) * sum * phase * k * ${(P.shaft).toFixed(5)}, 1.0 );
      }` });
  }
  /** Fills in this frame's numbers. False when there is no shadow picture yet. */
  ready(camera, depth, k = 1) {
    const s = this.sun.far.shadow, t = s.map?.depthTexture; if (!t || !depth) return false;
    const u = this.mat.uniforms; u.k.value = k; u.tDepth.value = depth; u.tSun.value = t; u.sunM.value.copy(s.matrix); u.eye.value.setFromMatrixPosition(camera.matrixWorld); u.nf.value.set(camera.near, camera.far);
    u.inv.value.copy(camera.projectionMatrixInverse).premultiply(camera.matrixWorld); return true;
  }
}
