// The plain solid things: vehicles that stand on the street, stalls, poles, signs, the concrete and the glass of the Metro. They all
// share one shader (core/share.js), drawn alone or many at once. Numbers say what a material has:
//   picture  it has a picture (map)            stone  bumps and roughness come from pictures too (normalMap, roughnessMap)
//   sky      it mirrors the sky                round  small and round: its shine is softened
//   glow     its own light at night: red, green, blue, how much of its own colour, and how much of it in the white corner of a sign (tubes)
//   lit      its emissive colour is taken times its picture
import * as THREE from 'three';
import { plainWhite } from '../core/white.js';
import { MANY, oneWay } from '../core/share.js';

const STANDARD = { STANDARD: '' };
function family(p) {
  oneWay(p); p.defines = STANDARD; p.map = true; p.mapUv = 'uv'; p.vertexColors = p.vertexAlphas = p.doubleSided = true; p.customProgramCacheKey = 'solid';
  p.normalMap = p.normalMapTangentSpace = p.packedNormalMap = p.normalMapUv = p.roughnessMap = p.roughnessMapUv = p.vertexTangents = p.flipSided = p.opaque = false;
}
export function solid(m, how = {}) {
  const { sky = true, round = sky, glow = [0, 0, 0, 0, 0], lit = false } = how; if (m.side === THREE.BackSide) throw new Error('solid things are not drawn from the back alone: ' + m.name);
  const has = { value: new THREE.Vector4(m.map ? 1 : 0, m.normalMap ? 1 : 0, sky ? 1 : 0, round ? 1 : 0) }, uGlow = { value: new THREE.Vector4(...glow.slice(0, 4)) }, uMore = { value: new THREE.Vector2(glow[4] ?? glow[3], lit ? 1 : 0) };
  m.tiny = 'SKY'; m.tune = family; m.customProgramCacheKey = () => 'solid'; m.again = () => solid(m.clone(), how); // clone() alone leaves all this out
  m.onBeforeCompile = s => {
    const u = s.uniforms; u.has = has; u.uGlow = uGlow; u.uMore = uMore; if (!m.map) u.map.value = plainWhite(); u.stoneN = { value: m.normalMap ?? plainWhite() }; u.stoneR = { value: m.roughnessMap ?? plainWhite() }; u.stoneK = { value: m.normalScale };
    if (s.all) s.vertexShader = MANY + s.vertexShader;
    s.fragmentShader = `#undef OPAQUE
      #define TINY_SKY_IF has.z > 0.5
      #define TINY_ROUND_IF has.w > 0.5
      uniform vec4 has, uGlow; uniform vec2 uMore; uniform sampler2D stoneN, stoneR; uniform vec2 stoneK;
      ` + s.fragmentShader
      .replace('#include <map_fragment>', '#ifdef USE_MAP\n if ( has.x > 0.5 ) diffuseColor *= texture2D( map, vMapUv );\n #endif')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n #ifdef USE_MAP\n if ( has.y > 0.5 ) roughnessFactor *= texture2D( stoneR, vMapUv ).g;\n #endif')
      .replace('#include <normal_fragment_maps>', `#ifdef USE_MAP
        if ( has.y > 0.5 ) { // the bumps of concrete, as three.js does it without a list of tangents
          vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 st0 = dFdx( vMapUv ), st1 = dFdy( vMapUv ); vec3 q1perp = cross( q1, normal ), q0perp = cross( normal, q0 );
          vec3 T = q1perp * st0.x + q0perp * st1.x, B = q1perp * st0.y + q0perp * st1.y; float det = max( dot( T, T ), dot( B, B ) ), k = det == 0.0 ? 0.0 : inversesqrt( det );
          vec3 mapN = texture2D( stoneN, vMapUv ).xyz * 2.0 - 1.0; mapN.xy *= stoneK; normal = normalize( mat3( T * k * faceDirection, B * k * faceDirection, normal ) * mapN ); }
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #if defined( LAMPS_IN ) && defined( USE_MAP )
        if ( uMore.y > 0.5 ) totalEmissiveRadiance *= texture2D( map, vMapUv ).rgb;
        if ( lamps > 0.0 ) totalEmissiveRadiance += lamps * ( uGlow.rgb + diffuseColor.rgb * ( vMapUv.x < .03 && vMapUv.y < .05 ? uMore.x : uGlow.w ) );
        #endif`);
  };
  return m;
}
