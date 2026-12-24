// The Margalla hills beyond Faizabad: the real ridges, cut into crisp facets, blue with distance, one
// layer behind the other. Painted far to near on the edge of the sky, so they never fight for depth.
import * as THREE from 'three';
import { HAZE_GLSL, glslVec, sunDir } from './palette.js';

export async function createHills(ctx) {
  const buf = await (await fetch((import.meta.env.BASE_URL ?? '/') + 'tex/core/hills.bin')).arrayBuffer(), [n, m] = new Uint32Array(buf, 0, 2), pos = new Float32Array(n * 3), raw = new Int16Array(buf, 8, n * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = raw[i] * 2;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(8 + n * 6 + (n % 2 ? 2 : 0), 8 + n * 6 + (n % 2 ? 2 : 0) + m * 2)), 1));
  const mat = new THREE.ShaderMaterial({ depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec3 vP, vR; void main() { vP = position; vec3 r = position - cameraPosition; vR = r; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * ( r * 0.05 ), 1.0 );
      #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position = vec4( p.xy, p.w * 1e-7, p.w );
      #else
        gl_Position = vec4( p.xy, p.w * 0.9999999, p.w );
      #endif
    }`,
    fragmentShader: /* glsl */`precision highp float; varying vec3 vP, vR; ${HAZE_GLSL}
      void main() {
        vec3 N = normalize( cross( dFdx( vP ), dFdy( vP ) ) ); if ( N.y < 0.0 ) N = -N; vec3 V = normalize( vR ); float d = length( vR );
        const vec3 S = ${glslVec(sunDir)};
        // the sun stands behind the ridges: sort the facets by how they turn from it, with a rim of light on top
        float turn = dot( N, normalize( vec3( S.x + 0.75, 0.28, S.z * 0.45 ) ) ), up = N.y;
        vec3 rock = mix( vec3( 0.040, 0.062, 0.115 ), vec3( 0.105, 0.125, 0.205 ), smoothstep( -0.35, 0.85, turn ) );
        rock = mix( rock, vec3( 0.045, 0.078, 0.085 ), smoothstep( 0.55, 0.95, up ) * 0.55 * ( 1.0 - smoothstep( 14000.0, 30000.0, d ) ) );
        rock += vec3( 0.42, 0.20, 0.09 ) * pow( max( dot( N, S ), 0.0 ), 1.5 ) * 0.9;
        float far = 1.0 - exp( - pow( d / 34000.0, 1.35 ) ), low = exp( - max( vP.y, 0.0 ) / 260.0 );
        vec3 air = mix( vec3( 0.24, 0.29, 0.44 ), hazeColor( V ), 0.16 + 0.30 * pow( max( dot( V, S ), 0.0 ), 10.0 ) );
        vec3 c = mix( rock, air, clamp( far * 0.80 + low * 0.34, 0.0, 0.93 ) );
        vec3 dark = mix( vec3( 0.0075, 0.0125, 0.030 ), nightAir( V ), clamp( far * 0.45 + low * 0.45, 0.0, 0.8 ) );
        gl_FragColor = vec4( mix( c, dark, night ), 1.0 ); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1001; mesh.name = 'hills'; mesh.matrixAutoUpdate = false; mesh.layers.enableAll(); ctx.scene.add(mesh); return {};
}
