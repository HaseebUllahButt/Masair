// The shader of all leaves. Light, shade of the sun and lamps are reckoned at the corners of the leaf cards, so a dot on the
// screen costs one look at the leaf sheet, the haze and the film: many leaves may lie over each other on a small card.
import * as THREE from 'three';
import { oneWay } from '../core/share.js';
import { withPieces, forPieces } from '../core/pool.js';
import { picture } from '../core/pictures.js';
import { send } from '../core/sends.js';
import { direct } from '../look/film.js';
import { GROW, FLAT } from './foliage.js';

const VERTEX = /* glsl */`
#define TINY
#include <common>
#include <fog_pars_vertex>
#include <lights_pars_begin>
#if NUM_DIR_LIGHT_SHADOWS == 2
  uniform mat4 directionalShadowMatrix[ 2 ]; uniform highp sampler2DShadow directionalShadowMap[ 2 ];
  float shadeAt( vec3 p ) { // one smooth look for each corner: the near map, and the wide one round it
    vec4 a = directionalShadowMatrix[ 0 ] * vec4( p, 1.0 ); vec2 e = abs( a.xy - 0.5 ); if ( max( e.x, e.y ) < 0.485 && a.z < 1.0 ) return texture( directionalShadowMap[ 0 ], a.xyz - vec3( 0.0, 0.0, 0.0012 ) );
    a = directionalShadowMatrix[ 1 ] * vec4( p, 1.0 ); e = abs( a.xy - 0.5 ); return max( e.x, e.y ) < 0.485 && a.z < 1.0 ? texture( directionalShadowMap[ 1 ], a.xyz - vec3( 0.0, 0.0, 0.002 ) ) : 1.0; }
#endif
attribute vec4 tint, aux; attribute vec2 wuv; uniform float uTime, uNear, uSky, envMapIntensity; varying vec2 vAt; varying vec3 vLit, vThru; varying float vCut;
void main() {
  #include <uv_vertex> // the place of this tree: core/many.js
  #include <begin_vertex>
  vec3 root = many_[ 3 ].xyz; float far = distance( root, cameraPosition ), stays = step( 128.0, aux.w ), wind = aux.w - 128.0 * stays, leaf = step( wuv.x, 0.7499 );
  bool near = wuv.y < 1.0; float at = near ? uNear : ${FLAT.toFixed(1)}; // the next simpler form takes over with the same outline
  transformed += ( aux.xyz - 128.0 ) * 0.015625 * ( mix( 1.0, stays > 0.5 ? near ? ${GROW[0]} : ${GROW[1].toFixed(2)} : 0.0, smoothstep( at * 0.5, at - 7.0, far ) ) - 1.0 );
  vec3 wp = ( many_ * vec4( transformed, 1.0 ) ).xyz; float sw = sin( uTime * 1.1 + root.x * 0.35 + root.z * 0.27 + wp.y * 0.25 ) + 0.45 * sin( uTime * 2.7 + wp.x * 1.3 + wp.z * 1.1 );
  wp += vec3( 0.6, 0.18, 0.5 ) * sw * wind * 0.00055; vec4 mvPosition = viewMatrix * vec4( wp, 1.0 ); gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
  vAt = wuv; vCut = mix( 0.5, 0.30, smoothstep( 15.0, 160.0, far ) ); // small copies of the picture lose their thin parts: cut less there
  vec3 n = normalize( mat3( many_ ) * normal ), own = tint.rgb; float road = step( 3.0, manyC.x ); manyC.x -= 4.0 * road; vec3 dust = mix( vec3( dot( manyC, vec3( 0.3, 0.59, 0.11 ) ) ), manyC, leaf ); own = own * ( own * ( own * 0.305306011 + 0.682171111 ) + 0.012522878 ) * dust; float ao = tint.a; // 4 more red: this one stands in Pindi (trees.js). The colour of the dust is for the leaves, bark only gets its brightness
  own = mix( own, vec3( 0.30, 0.255, 0.19 ) * ( 0.35 + 0.65 * ao ), leaf * mix( 0.12, 0.42, road ) * ( 1.0 - smoothstep( 1.0, 5.5, wp.y - root.y ) ) ); // dust on the low leaves
  vec3 sunAt = directionalLights[ 0 ].direction * mat3( viewMatrix ), sun = directionalLights[ 0 ].color; float s = 1.0;
  #if NUM_DIR_LIGHT_SHADOWS == 2
    s = shadeAt( wp + n * 0.12 );
  #endif
  float nl = dot( n, sunAt ), soft = mix( max( nl, 0.0 ), max( ( nl + 0.4 ) / 1.4, 0.0 ), leaf );
  vLit = skyFit( n ) * envMapIntensity * uSky * mix( 0.16, 1.0, ao * ao ) + sun * s * soft * 0.303 * mix( 0.42, 0.75, ao );
  float th = 0.7 * pow( max( dot( normalize( wp - cameraPosition ), sunAt ), 0.0 ), 3.0 ) + 0.3 * max( - nl, 0.0 );
  vThru = own * sun * ( leaf * th * ( 0.25 + 0.75 * s ) * ao ) * vec3( 0.26, 0.30, 0.06 ); // the low sun shines through
  if ( lamps > 0.001 ) vLit += lampLight( wp, n ) * mix( 1.0, 0.3 + 0.25 * ao, leaf ); // leaves shade each other
  vLit *= own;
}`;
const FRAGMENT = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform sampler2D leafT; varying vec2 vAt; varying vec3 vLit, vThru; varying float vCut;
void main() {
  vec3 flat_ = cross( dFdx( vHaze ), dFdy( vHaze ) ); float face = abs( dot( flat_, vHaze ) ) * inversesqrt( dot( flat_, flat_ ) * dot( vHaze, vHaze ) + 1e-20 ), cut = vCut;
  if ( vAt.x < 0.75 ) cut += 0.8 * ( 1.0 - smoothstep( 0.10, 0.34, face ) ); // a card seen from its edge would be a streak: its leaves grow small and go
  vec4 t = texture2D( leafT, vAt ); float a = ( t.a - cut ) / max( fwidth( t.a ), 0.02 ) + 0.5;
  #ifdef SOFT_EDGE
    if ( a <= 0.02 ) discard; a = min( a, 1.0 );
  #else
    if ( a < 0.5 ) discard; a = 1.0;
  #endif
  gl_FragColor = vec4( t.rgb * ( vLit + vThru ), a );
  #include <fog_fragment>
  #ifdef SCREEN_IN
    gl_FragColor.rgb = onScreen( gl_FragColor.rgb );
  #endif
}`;
function sketch() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256; let n = 1; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) { const k = i % 12, a = r() * 6.28, q = Math.sqrt(r()) * 25; g.fillStyle = `hsl(55 16% ${60 + r() * 25}%)`; g.beginPath(); g.ellipse(k % 3 * 64 + 32 + Math.cos(a) * q, (k / 3 | 0) * 64 + 32 + Math.sin(a) * q, 5, 2.4, a, 0, 7); g.fill(); }
  for (const [x, h] of [[192, 30], [224, 40]]) for (let i = 0; i < 32; i++) { g.fillStyle = `hsl(${h} 14% ${60 + r() * 14}%)`; g.fillRect(x + i, 0, 1, 256); } return c;
}
function family(p) { oneWay(p); p.opaque = true; p.vertexColors = p.vertexAlphas = p.doubleSided = p.flipSided = false; p.customProgramCacheKey = 'pindi-leaf'; }
/** city: the material of the houses, for its clock and sky. near: from here on the far forms are drawn */
export function leafCards(ctx, city, near) {
  const t = new THREE.Texture(), soft = direct.on, R = ctx.renderer, u = city.userData.uniforms, m = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, alphaToCoverage: soft }); m.name = 'leaves'; m.tune = family; m.customProgramCacheKey = () => 'pindi-leaf';
  t.flipY = false; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(2, R.capabilities.getMaxAnisotropy());
  const own = { leafT: { value: t }, uTime: u.uTime, uSky: u.uSky, uNear: { value: near } };
  forPieces(m).onBeforeCompile = s => { s.vertexShader = VERTEX; s.fragmentShader = (soft ? '#define SOFT_EDGE\n' : '') + FRAGMENT; withPieces(s); Object.assign(s.uniforms, own); };
  const show = p => { t.dispose(); t.image = p; t.needsUpdate = true; return send(R, () => R.initTexture(t)); }, phone = ctx.quality?.level === 0 && ctx.started;
  // a phone starts with a rough drawing made here. The small picture comes after Ride
  m.userData.ready = phone ? show(sketch()) : picture('city/leaves').then(show); if (phone) ctx.started.then(() => picture('low/leaves')).then(show).catch(e => console.warn('Keeping the drawn leaves', e));
  m.userData.ready.catch(() => {}); m.addEventListener('dispose', () => t.dispose()); return m;
}
