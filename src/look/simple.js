// One small shader for all simple things: soft shades under cars, wires, mirrors, lamps, sparks, dust, tyre marks, steam.
// Before, each had one of its own, and the card must finish every shader before the ride. A thing says with uFlat what it is.
import * as THREE from 'three';
import { MANY, oneWay } from '../core/share.js';
import { clock } from '../core/shade.js';
const KIND = { picture: 0, wire: 1, glow: 2, dust: 3, mark: 4, steam: 5 };
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
/** the card draws a wire never thinner than this: a pixel at one metre */
export const pixel = { value: 1 / 500 };
const VERTEX = `${MANY}
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
uniform vec4 uFlat; uniform float uPx, uTime; attribute vec2 wuv; varying vec3 vInk; varying vec2 vAt, vMore;
void main() {
  #include <uv_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vInk = manyC; vAt = uv * 2.0 - 1.0; vMore = vec2( 0.0 );
  if ( uFlat.x > 0.5 && uFlat.x < 1.5 ) { // a wire: a band that faces the eye. What is too thin for a pixel turns see-through instead
    vec3 at = ( modelMatrix * vec4( position, 1.0 ) ).xyz, to = cameraPosition - at; float away = length( to ), wide = max( wuv.y, away * uPx * 0.62 ); vMore.x = wuv.y / wide;
    at += normalize( cross( normal, to ) + 1e-6 ) * wuv.x * wide; mvPosition = viewMatrix * vec4( at, 1.0 ); gl_Position = projectionMatrix * mvPosition;
  } else if ( uFlat.x > 1.5 && uFlat.x < 2.5 ) { // the glow of a lamp: always faces the eye and stands a little before the lamp
    vec4 p = modelViewMatrix * vec4( many_[ 3 ].xyz, 1.0 ); float s = length( many_[ 0 ].xyz ), d = - p.z; p.xy += position.xy * s * ( 0.7 + d * 0.010 ); p.xyz *= 1.0 - 0.3 / max( d, 0.6 ); gl_Position = projectionMatrix * p;
  } else if ( uFlat.x > 4.5 ) { // steam: place, size and start of each card stand in its matrix (city/steam.js)
    vec4 pan = vec4( many_[ 3 ].xyz, many_[ 0 ].x ); float shift = many_[ 0 ].y;
    float life = fract( uTime * 0.21 + shift ), turn = shift * 40.0 + floor( uTime * 0.21 + shift ) * 2.4, big = pan.w * ( 0.45 + 0.85 * life );
    vec3 foot = pan.xyz + vec3( 0.16 * sin( uTime * 0.7 + turn ) * life, 1.25 * life + 0.12, 0.16 * cos( uTime * 0.6 + turn ) * life ) * pan.w;
    mvPosition = modelViewMatrix * vec4( foot, 1.0 ); float away = - mvPosition.z; mvPosition.xy += position.xy * big; gl_Position = projectionMatrix * mvPosition;
    vAt = position.xy * 2.0; vMore = vec2( smoothstep( 0.0, 0.18, life ) * ( 1.0 - life ) * smoothstep( 1.4, 3.0, away ) * ( 1.0 - smoothstep( 46.0, 58.0, away ) ), turn );
  }
  #include <fog_vertex>
}`;
const FRAGMENT = `uniform vec3 diffuse; uniform float opacity, uTime; uniform vec4 uFlat; varying vec3 vInk; varying vec2 vAt, vMore;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
void main() {
  vec4 c = vec4( diffuse, opacity ) * texture2D( map, vMapUv ); float kind = uFlat.x, r = length( vAt );
  if ( kind < 0.5 ) c.rgb *= vInk;
  else if ( kind < 1.5 ) c.a *= vMore.x;
  else if ( kind < 2.5 ) c = vec4( vInk * pow( max( 1.0 - r, 0.0 ), 3.0 ), 1.0 );
  else if ( kind < 3.5 ) c = vec4( 0.62, 0.45, 0.31, pow( max( 1.0 - r, 0.0 ), 1.4 ) * ( 0.75 + 0.25 * sin( vAt.x * 5.0 + vInk.g * 40.0 ) * cos( vAt.y * 4.0 + vInk.b * 31.0 ) ) * vInk.r );
  else if ( kind < 4.5 ) c = vec4( vec3( vInk.g ), ( 1.0 - smoothstep( 0.55, 1.0, abs( vAt.x ) ) ) * vInk.r );
  else { vec2 q = vAt + 0.22 * vec2( sin( vAt.y * 4.0 + vMore.y + uTime * 0.8 ), sin( vAt.x * 5.0 + vMore.y * 1.7 - uTime * 0.6 ) );
    float rim = length( q ), edge = smoothstep( 0.1, 0.6, rim ); // white in the middle, a darker warm edge: so it shows before a pale wall
    c = vec4( mix( mix( vec3( 0.62, 0.60, 0.57 ), vec3( 0.24, 0.195, 0.15 ), edge ), mix( vec3( 0.20, 0.19, 0.18 ), vec3( 0.045, 0.035, 0.025 ), edge ), night ), mix( 0.72, 0.85, night ) * vMore.x * ( 1.0 - smoothstep( 0.42, 1.0, rim ) ) ); }
  if ( uFlat.w > 0.5 ) c.a = 1.0; gl_FragColor = c;
  if ( uFlat.y > 0.5 ) {
    #include <fog_fragment>
  }
  #ifdef SCREEN_IN
    gl_FragColor.rgb = uFlat.z > 0.5 ? addScreen( gl_FragColor.rgb ) : onScreen( gl_FragColor.rgb ); // a phone, look/film.js
  #endif
}`;
function family(p) {
  oneWay(p, true); p.customProgramCacheKey = 'pindi-simple'; p.map = p.fog = p.useFog = p.fogExp2 = true; p.mapUv = 'uv';
  p.opaque = p.vertexColors = p.vertexAlphas = p.doubleSided = p.flipSided = false;
}
/** kind: one of KIND. The rest is as for MeshBasicMaterial; haze is on where fog is not false */
export function simple(kind, options = {}) {
  const m = new THREE.MeshBasicMaterial({ map: white, ...options, toneMapped: false }), uFlat = { value: new THREE.Vector4(KIND[kind], +m.fog, +(m.blending === THREE.AdditiveBlending), +!m.transparent) };
  m.tune = family; m.onBeforeCompile = s => { Object.assign(s.uniforms, { uFlat, uPx: pixel, uTime: clock }); s.vertexShader = VERTEX; s.fragmentShader = FRAGMENT; }; m.customProgramCacheKey = () => 'pindi-simple'; return m;
}
