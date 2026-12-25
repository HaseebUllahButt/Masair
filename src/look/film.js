// The film look of the finished picture. On a laptop look/post.js applies it in a last pass over the whole
// screen. A phone draws straight to the screen instead: there every material ends with the same few lines
// (direct below), so the graphics card never has to put the picture away and read it back.
import * as THREE from 'three';
import { shared } from './shared.js';
import { P, glslVec, sunDir } from './palette.js';

/** c = light in, screen colour out. k = exposure */
export const FILM_GLSL = /* glsl */`
#ifndef FILM_IN
#define FILM_IN
vec3 film( vec3 c ) { // ACES film curve (Hill fit): the deep, warm contrast of the Godot picture
  c = mat3( 0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777 ) * c;
  c = ( c * ( c + 0.0245786 ) - 0.000090537 ) / ( c * ( 0.983729 * c + 0.4329510 ) + 0.238081 );
  c = clamp( mat3( 1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602 ) * c, 0.0, 1.0 );
  c = mix( c * 12.92, 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
  // grade: shade is lifted towards a cool blue-grey and never reaches black; lights lean to cream
  float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  float toe = 1.0 - smoothstep( 0.0, 0.34, l ); c += vec3( 0.040, 0.046, 0.056 ) * toe * toe;
  c *= mix( vec3( 0.975, 0.995, 1.025 ), vec3( 1.035, 1.0, 0.945 ), smoothstep( 0.08, 0.62, l ) );
  c = mix( vec3( l ), c, 1.10 );
  return mix( c, c * c * ( 3.0 - 2.0 * c ), 0.24 ); }
float corners( vec2 uv ) { vec2 p = ( uv - 0.5 ) * vec2( 1.0, 0.82 ); return 1.0 - 0.07 * smoothstep( 0.5, 1.08, length( p ) * 2.0 ); }
#endif
`;

const HEAD = FILM_GLSL + /* glsl */`
#ifndef SCREEN_IN
#define SCREEN_IN
uniform vec4 lens; uniform float veil; // 1 / width, 1 / height, exposure, 1 on the screen or 0 in a side picture; how far the screen is lit
// at night a lamp, a tube or a sign is far brighter than the film can show. It would turn white: hold its strength back and keep its colour
vec3 tame( vec3 c ) { float m = max( c.r, max( c.g, c.b ) ), top = 1.15; return m > top && lens.z > 1.3 ? c * mix( 1.0, ( top + 0.30 * log2( m / top ) ) / m, ( lens.z - 1.25 ) * 2.5 ) : c; }
vec3 onScreen( vec3 c ) { if ( lens.w < 0.5 ) return c; float n = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); return ( film( tame( max( c, 0.0 ) * lens.z ) ) * corners( gl_FragCoord.xy * lens.xy ) + ( n - 0.5 ) / 255.0 ) * veil; }
vec3 addScreen( vec3 c ) { return lens.w < 0.5 ? c : ( film( max( c, 0.0 ) * lens.z ) - film( vec3( 0.0 ) ) ) * veil; }
#endif
`;
export const direct = { on: false };
/** The lights that shine back from the smooth road at night: place and strength, colour. look/night.js picks them, the road reads them. */
export const SHINE = 12, shine = { shineP: { value: Array.from({ length: SHINE }, () => new THREE.Vector4()) }, shineC: { value: Array.from({ length: SHINE }, () => new THREE.Vector3()) } };
/** The warm glow of the thin haze towards the sun. The laptop walks through the shadow map for it (shafts.js); a
 *  phone takes the same light for an open street. v = look direction, d = metres, open = how much sky is over the way */
export const GLOW_GLSL = /* glsl */`vec3 sunGlow( vec3 v, float d, float open ) { float c = max( dot( v, ${glslVec(sunDir)} ), 0.0 ), c6 = c * c * c; c6 *= c6; float c24 = c6 * c6; c24 *= c24;
  return vec3( 1.0, 0.60, 0.28 ) * ( 0.05 + 0.18 * c6 + 0.80 * c24 ) * ( 1.0 - exp( - min( d, 150.0 ) * 0.004 ) ) * 250.0 * open * ${P.shaft.toFixed(5)} * max( 0.0, 1.0 - night * 2.0 ); }`;
/** From now on every material finishes its own colours. Before any material is compiled. */
export function drawDirect() {
  direct.on = true; shared.lens = { value: new THREE.Vector4(1, 1, 1.25, 0) }; shared.veil = { value: 1 };
  const C = THREE.ShaderChunk; C.fog_pars_fragment = HEAD + C.fog_pars_fragment;
  C.premultiplied_alpha_fragment = `#ifdef FILM_ADDS\n gl_FragColor.rgb = addScreen( gl_FragColor.rgb );\n#else\n gl_FragColor.rgb = onScreen( gl_FragColor.rgb );\n#endif\n` + C.premultiplied_alpha_fragment;
}
/** Called for each shader as it is made (look/shared.js). Our own shaders have no shared pieces: add the lines at their end. */
export function finish(material, shader) {
  if (!direct.on) return; const adds = material.blending === THREE.AdditiveBlending;
  if (!material.isShaderMaterial) { if (adds) shader.fragmentShader = '#define FILM_ADDS\n' + shader.fragmentShader; return; }
  if (!material.depthTest || material.isRawShaderMaterial) return; // a helper that fills a side picture, not a thing in the world
  const f = shader.fragmentShader, end = f.lastIndexOf('}'), i = f.search(/void\s+main\s*\(/);
  shader.fragmentShader = f.slice(0, i) + HEAD + f.slice(i, end) + `gl_FragColor.rgb = ${adds ? 'addScreen' : 'onScreen'}( gl_FragColor.rgb );\n}` + f.slice(end + 1);
}
