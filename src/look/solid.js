// The solid things: stalls, poles, signs, the concrete and the glass of the Metro, all vehicles, the rider's own bike and the rider. They all
// share one shader (core/share.js), drawn alone, many at once, as vehicles (BatchedMesh) or with bones. Numbers say what a material has:
//   picture  it has a picture (map)            stone  bumps and roughness come from pictures too (normalMap, roughnessMap)
//   sky      it mirrors the sky                round  small and round: its shine is softened
//   glow     its own light at night: red, green, blue, how much of its own colour, and how much of it in the white corner of a sign (tubes)
//   lit      its emissive colour is taken times its picture
//   fin      each corner has its own finish, see finOf: roughness, metal, night glow and lacquer
//   vehicle  the list uv says what each corner is (ride/fleet.js), and which rickshaw shows it. notes: a picture with 12 numbers for each vehicle (core/many.js), lit: its lamps burn at night
//   lamp     how much of the lamps' light it takes at night      hands   it takes that light softly, as the rider's own hands do
import * as THREE from 'three';
import { plainWhite } from '../core/white.js';
import { MANY, DRAW, oneWay } from '../core/share.js';

/** the finish of one corner as two numbers, for the third and fourth place of the list uv. All from 0 to 1, the glow to 2 */
export const finOf = (rough, metal, glow, coat) => [Math.round(rough * 4095) + 4096 * Math.round(metal * 4095), Math.round(glow * 2047.5) + 4096 * Math.round(coat * 4095)];
/** two bones and how much of the first, for the first two places of the list uv */
export const boneOf = (a, b, much) => [a + 64 * b, much];

const HEAD = `#define BONES
#define NOTES gl_DrawID
${DRAW}uniform vec4 uWay; uniform float roughness, metalness, lamps; varying vec4 vFin;
bool wheel() { return uWay.x > 1.5 && uv.x > 4.5 && uv.x < 5.5; }
// A back or a plate of another rickshaw: its number does not fit. All three corners fall into one point (models/rickshaw-backs.js).
bool notMine() { return uWay.x > 1.5 && uv.x < 0.5 && ( uv.y > 0.5 && abs( uv.y - note1.w ) > 0.5 || uv.z > 0.5 && abs( uv.z - note2.w ) > 0.5 ); }
// Walk at the rate of wheel travel. Opposite feet have opposite phases.
vec2 stride() {
  float phase = note0.x * 1.36 + uv.y;
  return vec2( 0.076 * max( 0.0, cos(phase) ), 0.231 * sin(phase) ) * uv.z;
}
vec2 rolled( vec2 q ) { float c = cos( note0.x ), s = sin( note0.x ); return vec2( c * q.x - s * q.y, s * q.x + c * q.y ); }
`;
const FIN = `
  vFin = vec4( roughness, metalness, 0.0, 0.0 ); // roughness, metal, own light, lacquer
  if ( uWay.x > 1.5 ) { // a vehicle. uv: kind of part, height and place of its wheel, share of paint (or minus the share of cloth)
    if ( uv.w > 0.0 ) vColor.rgb = note1.rgb * uv.w; else if ( uv.w < 0.0 ) vColor.rgb = note2.rgb * - uv.w;
    if ( uv.x < 0.5 ) { if ( uv.w != 0.0 ) vFin.x = uv.w > 0.0 ? 0.24 : 0.95; }
    else if ( uv.x < 4.5 ) { vFin.x = 0.21; vFin.z = uv.x < 1.5 ? note0.w * 2.6 : uv.x < 2.5 ? ( uWay.x > 2.5 ? lamps * 0.6 : 0.0 ) + note0.y * 3.4 : uv.x < 3.5 ? max( note0.z, 0.0 ) * 4.5 : ( note0.z > 1.5 ? 1.0 : max( - note0.z, 0.0 ) ) * 4.5; }
  } else if ( uWay.x > 0.5 ) { vec2 q = floor( uv.zw / 4096.0 ); vFin = vec4( uv.z - q.x * 4096.0, q.x, ( uv.w - q.y * 4096.0 ) * 2.0 * lamps, q.y ) / 4095.0; }
`;
const HANDS = `
  // at night the hands take only soft light from the lamps they pass and a faint glow from the clocks, not the bike's own headlight
  vec3 solidLight( vec3 p, vec3 n ) {
    #ifdef LAMPS_IN
    if ( uWay.w > 0.5 ) { vec2 uv = ( p.xz - poolBox.xy ) * poolBox.z, e = abs( uv - 0.5 ); vec3 c = mix( vec3( 0.2 ), textureLod( poolT, uv, 0.0 ).rgb, 1.0 - smoothstep( 0.42, 0.495, max( e.x, e.y ) ) ); float g = dot( c, vec3( 0.3, 0.55, 0.15 ) );
      c = mix( c, vec3( g ), 0.65 ) * ( 0.10 + 0.26 * max( n.y, 0.0 ) ); vec3 l = headP - p; c += vec3( 0.05, 0.042, 0.032 ) * exp( - dot( l, l ) * 1.6 ) * max( 0.3 - n.y * 0.3, 0.0 ); return c / ( 1.0 + g ) * lamps; }
    return uWay.y * lampLight( p, n );
    #else
    return vec3( 0.0 );
    #endif
  }
  void main() {`;

const STANDARD = { STANDARD: '' }, MORE = { multiDraw: true };
function family(p) {
  oneWay(p, true); p.wide = true; p.defines = STANDARD; p.map = true; p.mapUv = 'uv.xy'; p.vertexColors = p.vertexAlphas = p.doubleSided = true; p.customProgramCacheKey = 'solid';
  p.normalMap = p.normalMapTangentSpace = p.packedNormalMap = p.normalMapUv = p.roughnessMap = p.roughnessMapUv = p.vertexTangents = p.flipSided = p.opaque = false;
}
export function solid(m, how = {}) {
  const { sky = true, round = sky, glow = [0, 0, 0, 0, 0], lit = false, fin = false, vehicle = null, lamp = 1, hands = false } = how; if (m.side === THREE.BackSide) throw new Error('solid things are not drawn from the back alone: ' + m.name);
  const has = { value: new THREE.Vector4(m.map ? 1 : 0, m.normalMap ? 1 : 0, sky ? 1 : 0, round ? 1 : 0) }, uGlow = { value: new THREE.Vector4(...glow.slice(0, 4)) }, uMore = { value: new THREE.Vector2(glow[4] ?? glow[3], lit ? 1 : 0) }, uWay = { value: new THREE.Vector4(vehicle ? (vehicle.lit ? 3 : 2) : fin ? 1 : 0, lamp, fin ? 1 : 0, hands ? 1 : 0) };
  m.tiny = 'SKY'; m.tune = family; m.extensions = MORE; if (vehicle) m.notes = vehicle.notes; m.customProgramCacheKey = () => 'solid'; m.again = () => solid(m.clone(), how); // clone() alone leaves all this out
  m.onBeforeCompile = s => {
    const u = s.uniforms; u.has = has; u.uGlow = uGlow; u.uMore = uMore; u.uWay = uWay; if (!m.map) u.map.value = plainWhite(); u.stoneN = { value: m.normalMap ?? plainWhite() }; u.stoneR = { value: m.roughnessMap ?? plainWhite() }; u.stoneK = { value: m.normalScale };
    if (s.all) s.vertexShader = MANY + HEAD + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>' + FIN)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n if ( wheel() ) objectNormal.yz = rolled( objectNormal.yz );')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n if ( notMine() ) transformed = vec3( 0.0 ); else if ( wheel() ) transformed.yz = uv.yz + rolled( transformed.yz - uv.yz ); else if ( uWay.x > 1.5 && uv.x > 6.5 ) transformed.yz += stride();');
    s.fragmentShader = `#undef OPAQUE
      #define TINY_SKY_IF has.z > 0.5
      #define TINY_ROUND_IF has.w > 0.5
      #define TINY_METAL_IF uWay.z > 0.5
      #define TINY_COAT vFin.w
      #define LAMP_LIGHT solidLight
      uniform vec4 has, uGlow, uWay; varying vec4 vFin; uniform vec2 uMore; uniform sampler2D stoneN, stoneR; uniform vec2 stoneK;
      ` + s.fragmentShader
      .replace('#include <map_fragment>', '#ifdef USE_MAP\n if ( has.x > 0.5 ) diffuseColor *= texture2D( map, vMapUv );\n #endif')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFin.x;\n #ifdef USE_MAP\n if ( has.y > 0.5 ) roughnessFactor *= texture2D( stoneR, vMapUv ).g;\n #endif')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFin.y;').replace('void main() {', HANDS)
      .replace('#include <normal_fragment_maps>', `#ifdef USE_MAP
        if ( has.y > 0.5 ) { // the bumps of concrete, as three.js does it without a list of tangents
          vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 st0 = dFdx( vMapUv ), st1 = dFdy( vMapUv ); vec3 q1perp = cross( q1, normal ), q0perp = cross( normal, q0 );
          vec3 T = q1perp * st0.x + q0perp * st1.x, B = q1perp * st0.y + q0perp * st1.y; float det = max( dot( T, T ), dot( B, B ) ), k = det == 0.0 ? 0.0 : inversesqrt( det );
          vec3 mapN = texture2D( stoneN, vMapUv ).xyz * 2.0 - 1.0; mapN.xy *= stoneK; normal = normalize( mat3( T * k * faceDirection, B * k * faceDirection, normal ) * mapN ); }
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vFin.z;
        #if defined( LAMPS_IN ) && defined( USE_MAP )
        if ( uMore.y > 0.5 ) totalEmissiveRadiance *= texture2D( map, vMapUv ).rgb;
        if ( lamps > 0.0 ) totalEmissiveRadiance += lamps * ( uGlow.rgb + diffuseColor.rgb * ( vMapUv.x < .03 && vMapUv.y < .05 ? uMore.x : uGlow.w ) );
        #endif`);
  };
  return m;
}
