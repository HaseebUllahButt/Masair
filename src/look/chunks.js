// Changes three.js's own shader pieces once, before any material is compiled, so that every material in
// the game (city, models, road) gets the same haze and the same two-part sun shadow without extra work.
import { ShaderChunk } from 'three';
import { P, HAZE_GLSL } from './palette.js';
import { shareUniforms } from './shared.js';
import { tiny } from './tiny.js';
import { GLOW_GLSL } from './film.js';

let done = false;
export function patchShaders(light = false) {
  if (done) return; done = true; shareUniforms();

  // --- haze: thin near, deeper with distance, warm towards the sun and blue away from it ---
  ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vHaze;\n#endif`;
  ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vHaze = mvPosition.xyz * mat3( viewMatrix );\n#endif`;
  ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity;\n varying vec3 vHaze;\n ${HAZE_GLSL}\n${light ? GLOW_GLSL : ''}\n#endif`;
  ShaderChunk.fog_fragment = /* glsl */`#ifdef USE_FOG
    // 1 - exp( - ( distance * density ) ^ power ), with as few roots and powers as it can be
    float hazeQ = dot( vHaze, vHaze ) + 1e-8; vec3 hazeV = vHaze * inversesqrt( hazeQ );
    float hazeF = 1.0 - exp2( - ${(Math.pow(P.fogDensity, P.fogPower) * Math.LOG2E).toExponential(6)} * exp2( ${(P.fogPower / 2).toFixed(4)} * log2( hazeQ ) ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColor( hazeV ), hazeF * 0.92 );${light ? '\n gl_FragColor.rgb += sunGlow( hazeV, sqrt( hazeQ ), 0.62 );' : ''}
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
      // four plain looks: each is a smooth 2x2 already, spread a little wider along the light
      float four( sampler2DShadow m, vec3 c, vec2 o ) { return 0.25 * ( texture( m, vec3( c.xy + o, c.z ) ) + texture( m, vec3( c.xy - o, c.z ) ) + texture( m, vec3( c.x + o.x, c.y - o.y, c.z ) ) + texture( m, vec3( c.x - o.x, c.y + o.y, c.z ) ) ); }
      float edgeIn( vec2 p ) { vec2 d = abs( p - 0.5 ); return 1.0 - smoothstep( 0.44, 0.495, max( d.x, d.y ) ); }
      float sunShadow() {
        vec3 a = vDirectionalShadowCoord[ 0 ].xyz, b = vDirectionalShadowCoord[ 1 ].xyz;
        a.z += directionalLightShadows[ 0 ].shadowBias; b.z += directionalLightShadows[ 1 ].shadowBias;
        float wa = edgeIn( a.xy ), wb = edgeIn( b.xy ), s = 1.0;
        if ( wb > 0.0 && wa < 1.0 && b.z < 1.0 ) s = mix( 1.0, ${tiny.soft ? 'four( directionalShadowMap[ 1 ], b, 0.75 / directionalLightShadows[ 1 ].shadowMapSize )' : 'tent3( directionalShadowMap[ 1 ], b, directionalLightShadows[ 1 ].shadowMapSize )'}, wb );
        if ( wa > 0.0 && a.z < 1.0 ) {
          // the low sun stretches this map's rows along the road: two looks, a row apart, keep long edges straight
          vec2 z = directionalLightShadows[ 0 ].shadowMapSize; vec3 o = vec3( 0.0, 1.1 / z.y, 0.0 );
          s = mix( s, ${tiny.soft || light ? 'tent3( directionalShadowMap[ 0 ], a, z )' : '0.5 * ( tent3( directionalShadowMap[ 0 ], a - o, z ) + tent3( directionalShadowMap[ 0 ], a + o, z ) )'}, wa ); }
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
      #define SUN_WANTED receiveShadow && dot( normal, directionalLights[ 0 ].direction ) > 0.0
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
  uniform float lamps;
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
  // For the pieces that materials add: from the eye to the dot in metres of the world, how deep that is, which way the surface looks and where the sun is
  ShaderChunk.lights_pars_begin += /* glsl */`
  #ifndef SEEN
    #ifdef USE_FOG
      #define SEEN vHaze
    #else
      #define SEEN ( - vViewPosition * mat3( viewMatrix ) )
    #endif
    #define DEEP ( - dot( vec3( viewMatrix[ 0 ].z, viewMatrix[ 1 ].z, viewMatrix[ 2 ].z ), SEEN ) )
    #ifdef TINY
      #define FACES tN
      #define SUN_AT tL
    #else
      #define FACES ( normal * mat3( viewMatrix ) )
      #define SUN_AT ( directionalLights[ 0 ].direction * mat3( viewMatrix ) )
    #endif
  #endif
  `;
  if (tiny.on) tinyLight();
}

/** The short light. three.js reckons for every dot with clear coats, cloth, metals and light spread twice. Our streets need one sun, one
 *  sky and one mirror of it: the same formulas without the rest. A material asks for it with material.tiny = '' and these words:
 *  SKY: it mirrors the sky picture (without: only the mean light of the sky), GLASS: only its smooth parts do, ROUND: small and round, so its shine is softened.
 *  PLAIN: it is never metal.
 *  A shader for many materials says instead which of them: TINY_SKY_IF, TINY_ROUND_IF, TINY_METAL_IF (with the exact shine of metal), TINY_COAT (how much lacquer) */
function tinyLight() {
  const C = ShaderChunk, both = (k, t) => { C[k] = `#ifdef TINY\n${t}\n#else\n${C[k]}\n#endif\n`; };
  C.lights_pars_begin += /* glsl */`
  #ifdef TINY
  #ifndef SUNLESS // where the material takes the sun away afterwards
  #define SUNLESS false
  #endif
  #ifndef LAMP_LIGHT
  #define LAMP_LIGHT lampLight
  #endif
  uniform vec4 skyK[ 7 ];
  vec3 skyFit( vec3 n ) { vec4 a = vec4( n, 1.0 ), b = vec4( n.x * n.y, n.y * n.z, n.z * n.z, n.x * n.z ); return max( vec3( dot( a, skyK[ 0 ] ), dot( a, skyK[ 1 ] ), dot( a, skyK[ 2 ] ) ) + vec3( dot( b, skyK[ 3 ] ), dot( b, skyK[ 4 ] ), dot( b, skyK[ 5 ] ) ) + skyK[ 6 ].rgb * ( n.x * n.x - n.y * n.y ), 0.0 ); }
  #endif
  `;
  both('lights_physical_fragment', `PhysicalMaterial material; material.specularColor = vec3( 0.04 );`);
  both('lights_fragment_begin', /* glsl */`
    vec3 geometryNormal = normal; IncidentLight directLight; directLight.direction = directionalLights[ 0 ].direction; directLight.color = directionalLights[ 0 ].color; directLight.visible = true;
    #ifdef SUN_EARLY
      if ( receiveShadow ) directLight.color *= sunS;
    #endif
    // all of it in the directions of the world, not of the eye: lamps, sky and haze need those, and so only one normal and one line of sight are kept
    vec3 tN = normal * mat3( viewMatrix ), tL = directLight.direction * mat3( viewMatrix ); float tR = roughnessFactor, tG = 0.0;
    #ifdef TINY_ROUND
      vec3 tG3 = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) ); tG = max( max( tG3.x, tG3.y ), tG3.z ); tR = min( max( tR, 0.0525 ) + tG, 1.0 ); // a small round thing shines softly, or it would glitter
    #elif defined( TINY_ROUND_IF ) // only some things of this material are small and round
      if ( TINY_ROUND_IF ) { vec3 tG3 = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) ); tG = max( max( tG3.x, tG3.y ), tG3.z ); tR = min( max( tR, 0.0525 ) + tG, 1.0 ); }
    #endif
    // The order counts: the lamps come first, the highlight of the sun next and the soft sky light last. So the card has to keep few numbers at a time,
    // and only then it paints 16 dots at once and not 8 (tools/compiled.mjs shows it)
    #ifdef LAMPS_IN
      if ( lamps > 0.001 ) totalEmissiveRadiance += LAMP_LIGHT( cameraPosition + SEEN, tN ) * diffuseColor.rgb * ( 1.0 - 0.9 * metalnessFactor );
    #endif
    vec3 tV = - normalize( SEEN ); float tNL = max( dot( tN, tL ), 0.0 ), tNV = clamp( dot( tN, tV ), 0.0, 1.0 );
    vec2 tT = texture2D( dfgLUT, vec2( tR, tNV ) ).rg; float tA1 = tR * tR, tA2 = tA1 * tA1, tK = 1.0 - tT.x - tT.y;
    #ifdef TINY_PLAIN // no metal: one number does where metal needs three
      #define T3 float
      float tB = 0.04, tF = material.specularColor.r;
    #else
      #define T3 vec3
      vec3 tB = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor ), tF = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
    #endif
    T3 tS = tF * tT.x + tT.y, tShine = T3( 0.0 );
    if ( tNL > 0.0 && ! ( SUNLESS ) ) { vec3 tH = normalize( tL + tV ); float tNH = clamp( dot( tN, tH ), 0.0, 1.0 ), k = 1.0 - clamp( dot( tV, tH ), 0.0, 1.0 ), tD = tNH * tNH * ( tA2 - 1.0 ) + 1.0, k5 = k * k; k5 *= k5 * k;
      float gv = 0.5 / max( mix( 2.0 * tNL * tNV, tNL + tNV, tA1 ), 1e-4 ); // smith joint, simplified
      tShine = ( tB * ( 1.0 - k5 ) + k5 ) * ( tNL * gv * tA2 * 0.3183 / ( tD * tD ) );
      #ifdef TINY_METAL_IF
        if ( TINY_METAL_IF ) tShine *= 1.0 + tB * ( tK / ( 1.0 - tK ) );
      #endif
    }
    #ifdef TINY_SKY
      vec3 tM = vec3( 0.0 ); bool tMirror = true;
      #ifdef TINY_SKY_IF // only some things of this material mirror the sky
      tMirror = TINY_SKY_IF;
      #endif
      #ifdef TINY_GLASS
      #ifdef TINY_ROUND_IF
      bool tClear = tMirror && ( tR < 0.62 || TINY_ROUND_IF );
      #else
      bool tClear = tMirror && tR < 0.62; // a rough wall mirrors nothing but the plain sky light
      #endif
      #else
      bool tClear = tMirror;
      #endif
      if ( tClear ) tM = textureLod( envMap, mix( reflect( - tV, tN ), tN, tA2 ), roughnessToMip( tR ) ).rgb * envMapIntensity;
      vec3 tA = skyFit( tN ) * envMapIntensity; if ( ! tClear ) tM = tA;
      #ifdef TINY_METAL_IF
      if ( tMirror && TINY_METAL_IF ) { vec3 tE = tB + ( 1.0 - tB ) * 0.0476; reflectedLight.indirectSpecular = tS * ( tM + tA * tK * tE / ( 1.0 - tK * tE ) ); } else // rough metal throws the light to and fro
      #endif
      reflectedLight.indirectSpecular = tS * ( tMirror ? tM + tA * tK * 0.09 : tA );
    #else
      vec3 tA = skyFit( tN ) * envMapIntensity; reflectedLight.indirectSpecular = tS * tA;
    #endif
    reflectedLight.directSpecular = directLight.color * tShine;
    { vec3 tDiff = diffuseColor.rgb * ( 1.0 - metalnessFactor ); reflectedLight.indirectDiffuse = tA * tDiff * ( 1.0 - material.specularColor.r * tT.x - tT.y ); reflectedLight.directDiffuse = directLight.color * tDiff * ( tNL * 0.303 ); }
    #ifdef TINY_COAT // how much of a thin coat of lacquer lies over the paint: a sharp mirror of the sky and of the sun
      if ( TINY_COAT > 0.0 ) {
        float cR = min( 0.0525 + tG, 1.0 ), keep = 1.0 - TINY_COAT * ( 0.04 + 0.96 * exp2( ( - 5.55473 * tNV - 6.98316 ) * tNV ) ); vec2 cT = texture2D( dfgLUT, vec2( cR, tNV ) ).rg;
        vec3 cS = textureLod( envMap, reflect( - tV, tN ), roughnessToMip( cR ) ).rgb * envMapIntensity * ( 0.04 * cT.x + cT.y );
        if ( tNL > 0.0 ) { vec3 tH = normalize( tL + tV ); float cH = clamp( dot( tN, tH ), 0.0, 1.0 ), k = 1.0 - clamp( dot( tV, tH ), 0.0, 1.0 ), k5 = k * k, c1 = cR * cR, c2 = c1 * c1, cD = cH * cH * ( c2 - 1.0 ) + 1.0; k5 *= k5 * k;
          cS += directLight.color * tNL * ( 0.04 + 0.96 * k5 ) * ( 0.5 / max( mix( 2.0 * tNL * tNV, tNL + tNV, c1 ), 1e-4 ) * c2 * 0.3183 / ( cD * cD ) ); }
        reflectedLight.directDiffuse *= keep; reflectedLight.indirectDiffuse *= keep; reflectedLight.indirectSpecular *= keep; totalEmissiveRadiance *= keep; reflectedLight.directSpecular = reflectedLight.directSpecular * keep + cS * TINY_COAT; }
    #endif`);
  both('lights_fragment_maps', ''); both('lights_fragment_end', '');
}
