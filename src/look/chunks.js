// Changes three.js's own shader pieces once, before any material is compiled, so that every material in
// the game (city, models, road) gets the same haze and the same two-part sun shadow without extra work.
import { ShaderChunk } from 'three';
import { P, HAZE_GLSL } from './palette.js';

let done = false;
export function patchShaders() {
  if (done) return; done = true;

  // --- haze: thin near, deeper with distance, warm towards the sun and blue away from it ---
  ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vHaze;\n#endif`;
  ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vHaze = mvPosition.xyz * mat3( viewMatrix );\n#endif`;
  ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity;\n varying vec3 vHaze;\n ${HAZE_GLSL}\n#endif`;
  ShaderChunk.fog_fragment = /* glsl */`#ifdef USE_FOG
    float hazeD = length( vHaze ); vec3 hazeV = vHaze / max( hazeD, 1e-4 );
    float hazeF = 1.0 - exp( - pow( hazeD * ${P.fogDensity.toFixed(6)}, ${P.fogPower.toFixed(3)} ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColor( hazeV ), hazeF * 0.92 );
  #endif`;

  // --- sun shadow: a sharp map round the rider (light 0) and a wide one behind it (light 1) ---
  ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(/#endif\s*$/, /* glsl */`
    #if NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
      // four smooth hardware reads make a clean 3x3 tent: no noise, no shimmer
      float tent3( sampler2DShadow m, vec3 c, vec2 size ) {
        vec2 uv = c.xy * size, b = floor( uv + 0.5 ), st = uv + 0.5 - b; b = ( b - 0.5 ) / size;
        vec2 w0 = 3.0 - 2.0 * st, w1 = 1.0 + 2.0 * st, u0 = ( ( 2.0 - st ) / w0 - 1.0 ) / size, u1 = ( st / w1 + 1.0 ) / size;
        return ( w0.x * w0.y * texture( m, vec3( b + u0, c.z ) ) + w1.x * w0.y * texture( m, vec3( b + vec2( u1.x, u0.y ), c.z ) )
               + w0.x * w1.y * texture( m, vec3( b + vec2( u0.x, u1.y ), c.z ) ) + w1.x * w1.y * texture( m, vec3( b + u1, c.z ) ) ) / 16.0;
      }
      float edgeIn( vec2 p ) { vec2 d = abs( p - 0.5 ); return 1.0 - smoothstep( 0.44, 0.495, max( d.x, d.y ) ); }
      float sunShadow() {
        vec3 a = vDirectionalShadowCoord[ 0 ].xyz, b = vDirectionalShadowCoord[ 1 ].xyz;
        a.z += directionalLightShadows[ 0 ].shadowBias; b.z += directionalLightShadows[ 1 ].shadowBias;
        float wa = edgeIn( a.xy ), wb = edgeIn( b.xy ), s = 1.0;
        if ( wb > 0.0 && wa < 1.0 && b.z < 1.0 ) s = mix( 1.0, tent3( directionalShadowMap[ 1 ], b, directionalLightShadows[ 1 ].shadowMapSize ), wb );
        if ( wa > 0.0 && a.z < 1.0 ) {
          // the low sun stretches this map's rows along the road: two looks, a row apart, keep long edges straight
          vec2 z = directionalLightShadows[ 0 ].shadowMapSize; vec3 o = vec3( 0.0, 1.1 / z.y, 0.0 );
          s = mix( s, 0.5 * ( tent3( directionalShadowMap[ 0 ], a - o, z ) + tent3( directionalShadowMap[ 0 ], a + o, z ) ), wa ); }
        return s;
      }
    #endif
  #endif`);
  const L = ShaderChunk.lights_fragment_begin, i = L.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = L.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (i < 0 || j < 0) throw new Error('three.js light shader changed');
  ShaderChunk.lights_fragment_begin = L.slice(0, i) + /* glsl */`
  #if ( NUM_DIR_LIGHTS == 2 ) && defined( RE_Direct )
    getDirectionalLightInfo( directionalLights[ 0 ], directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
      directLight.color *= ( directLight.visible && receiveShadow ) ? sunShadow() : 1.0;
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #else
  ` + L.slice(i, j) + `\n#endif\n` + L.slice(j);
}
