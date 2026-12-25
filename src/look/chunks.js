// Changes three.js's own shader pieces once, before any material is compiled, so that every material in
// the game (city, models, road) gets the same haze and the same two-part sun shadow without extra work.
import { ShaderChunk } from 'three';
import { P, HAZE_GLSL } from './palette.js';
import { shareUniforms } from './shared.js';
import { GLOW_GLSL } from './film.js';

let done = false;
export function patchShaders(light = false) {
  if (done) return; done = true; shareUniforms();

  // --- haze: thin near, deeper with distance, warm towards the sun and blue away from it ---
  ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vHaze;\n#endif`;
  ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vHaze = mvPosition.xyz * mat3( viewMatrix );\n#endif`;
  ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity;\n varying vec3 vHaze;\n ${HAZE_GLSL}\n${light ? GLOW_GLSL : ''}\n#endif`;
  ShaderChunk.fog_fragment = /* glsl */`#ifdef USE_FOG
    float hazeD = length( vHaze ); vec3 hazeV = vHaze / max( hazeD, 1e-4 );
    float hazeF = 1.0 - exp( - pow( hazeD * ${P.fogDensity.toFixed(6)}, ${P.fogPower.toFixed(3)} ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColor( hazeV ), hazeF * 0.92 );${light ? '\n gl_FragColor.rgb += sunGlow( hazeV, hazeD, 0.62 );' : ''}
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
          s = mix( s, ${light ? 'tent3( directionalShadowMap[ 0 ], a, z )' : '0.5 * ( tent3( directionalShadowMap[ 0 ], a - o, z ) + tent3( directionalShadowMap[ 0 ], a + o, z ) )'}, wa ); }
        return s;
      }
    #endif
  #endif`);
  // The standard material looks at the sun shadow here, as soon as it knows which way the surface looks, and keeps one number. Later
  // the card would have to hold the whole material during the look, and then it can only do half as many points at a time.
  ShaderChunk.clearcoat_normal_fragment_begin += /* glsl */`
  #if ( NUM_DIR_LIGHTS == 2 ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
    #define SUN_EARLY
    #ifndef SUN_WANTED
      #ifdef USE_CLEARCOAT
        #define SUN_WANTED receiveShadow
      #else
        #define SUN_WANTED receiveShadow && dot( normal, directionalLights[ 0 ].direction ) > 0.0
      #endif
    #endif
    float sunS = 1.0; if ( SUN_WANTED ) sunS = sunShadow(); // a surface that looks away from the sun gets no light from it
  #endif
  `;
  const L = ShaderChunk.lights_fragment_begin, i = L.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = L.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (i < 0 || j < 0) throw new Error('three.js light shader changed');
  ShaderChunk.lights_fragment_begin = L.slice(0, i) + /* glsl */`
  #if ( NUM_DIR_LIGHTS == 2 ) && defined( RE_Direct )
    getDirectionalLightInfo( directionalLights[ 0 ], directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
      #ifdef SUN_EARLY
      if ( receiveShadow ) directLight.color *= sunS;
      #else
      // a surface that looks away from the sun gets no light from it: no look at the shadow then
      directLight.color *= ( receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? sunShadow() : 1.0;
      #endif
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #else
  ` + L.slice(i, j) + `\n#endif\n` + /* glsl */`
  #ifdef LAMPS_IN
  if ( lamps > 0.001 ) totalEmissiveRadiance += lampLight( cameraPosition - vViewPosition * mat3( viewMatrix ), geometryNormal * mat3( viewMatrix ) ) * diffuseColor.rgb
  #ifdef STANDARD
    * ( 1.0 - 0.9 * metalnessFactor )
  #endif
    ;
  #endif
  ` + L.slice(j);
  // pools of light from the picture in look/night.js, and the rider's headlight
  ShaderChunk.lights_pars_begin += /* glsl */`
  #ifndef LAMPS_IN
  #define LAMPS_IN
  #ifdef DAY
  const float lamps = 0.0;
  #else
  uniform float lamps;
  #endif
  uniform sampler2D poolT; uniform vec4 poolBox; uniform vec3 headP, headD, headC;
  vec3 lampLight( vec3 p, vec3 n ) {
    vec2 uv = ( p.xz + n.xz * 2.2 - poolBox.xy ) * poolBox.z, e = abs( uv - 0.5 ); float h = p.y - poolBox.w;
    vec3 c = mix( vec3( 0.34, 0.21, 0.105 ), textureLod( poolT, uv, 0.0 ).rgb, 1.0 - smoothstep( 0.42, 0.495, max( e.x, e.y ) ) );
    c *= mix( 0.34, n.y > 0.0 ? 1.0 : 0.15, abs( n.y ) ) * ( 1.0 - 0.94 * smoothstep( 3.5, 13.0, h ) );
    if ( abs( n.y ) < 0.7 && h < 4.0 ) c += textureLod( poolT, clamp( uv + n.xz * 8.0 * poolBox.z, 0.02, 0.98 ), 0.0 ).rgb * ( 0.7 - abs( n.y ) ) * 0.55 * ( 1.0 - smoothstep( 2.2, 4.0, h ) ); // the side of people and cars that looks at a lamp
    vec3 l = headP - p; float d2 = dot( l, l ), d = sqrt( d2 ); l /= max( d, 0.01 ); float s = dot( - l, headD );
    if ( s > 0.8 ) c += headC * ( smoothstep( 0.86, 0.985, s ) * 0.75 + smoothstep( 0.975, 0.999, s ) * 0.7 ) * ( 0.30 + 0.22 * max( dot( n, l ), 0.0 ) ) * smoothstep( 0.6, 3.0, d ) * 66.0 / ( 14.0 + d2 * 0.085 );
    c += headC * 0.30 * exp( - d2 * 0.9 ); // the clocks and the hands catch a little of it
    return c / ( 1.0 + 0.16 * max( c.r, c.g ) ) * lamps;
  }
  #endif
  `;
}
