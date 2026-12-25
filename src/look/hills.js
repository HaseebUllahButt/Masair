// The Margalla hills beyond Faizabad: the real ridges, cut into crisp facets, blue with distance, one
// layer behind the other. Painted far to near on the edge of the sky, so they never fight for depth.
import * as THREE from 'three';
import { FORMAT, hillLists, unpack } from '../core/small.js';
import { HAZE_GLSL, glslVec, sunDir } from './palette.js';
import { direct, GLOW_GLSL } from './film.js';

/** corners in steps of 2 m, and which three make a facet. A built game has the same lists in a smaller file (core/small.js) */
async function ridges() {
  const root = (import.meta.env?.BASE_URL ?? '/') + 'tex/core/hills.', file = async end => (await fetch(root + end)).arrayBuffer();
  if (typeof __FILES__ !== 'undefined') try { const { xyz, facets } = unpack(await file(FORMAT + '.bin')); return { pos: Float32Array.from(xyz.flat(), v => v * 2), index: Uint16Array.from(facets.flatMap(([a, b, c]) => [a, a + b, a + c])) }; } catch { /* the plain file */ }
  return hillLists(await file('bin'));
}
export async function createHills(ctx) {
  const { pos, index } = await ridges(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(index, 1));
  const mat = new THREE.ShaderMaterial({ depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec3 vP, vR; void main() { vP = position; vec3 r = position - cameraPosition; vR = r; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * ( r * 0.05 ), 1.0 );
      #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position = vec4( p.xy, p.w * 1e-7, p.w );
      #else
        gl_Position = vec4( p.xy, p.w * 0.9999999, p.w );
      #endif
    }`,
    fragmentShader: /* glsl */`precision highp float; varying vec3 vP, vR; ${HAZE_GLSL} ${direct.on ? GLOW_GLSL : ''}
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
        // over the lake the ridges stand clear of the town's dust: blue steps, each paler than the one before it
        float lake = smoothstep( -8600.0, -10200.0, cameraPosition.z ); if ( lake > 0.0 ) { float st = floor( clamp( ( d - 2500.0 ) / 3400.0, 0.0, 5.0 ) + 0.35 * sin( vP.x * 0.0011 ) ) / 5.0; vec3 blue = mix( vec3( 0.070, 0.125, 0.215 ), vec3( 0.290, 0.345, 0.455 ), clamp( st, 0.0, 1.0 ) ) * ( 0.86 + 0.24 * smoothstep( -0.35, 0.85, turn ) );
          float glow = pow( max( dot( V, S ), 0.0 ), 7.0 ); blue = mix( blue, vec3( 0.86, 0.50, 0.26 ), 0.42 * glow ); blue = mix( blue, hazeColor( V ), ( 0.20 + 0.30 * glow ) * exp( - max( vP.y, 0.0 ) / 170.0 ) + 0.05 ); c = mix( c, blue, lake * 0.88 ); }
        vec3 dark = mix( vec3( 0.0075, 0.0125, 0.030 ), nightAir( V ), clamp( far * 0.45 + low * 0.45, 0.0, 0.8 ) );
        gl_FragColor = vec4( mix( c, dark, night )${direct.on ? ' + sunGlow( V, 150.0, 0.7 )' : ''}, 1.0 ); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1001; mesh.name = 'hills'; mesh.matrixAutoUpdate = false; mesh.layers.enableAll(); ctx.scene.add(mesh); return {};
}
