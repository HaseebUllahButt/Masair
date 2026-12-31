// The one material that draws the whole city: a stack of wall textures, the sign sheet, baked shade, soft glow.
import { forPieces, withPieces } from '../core/pool.js';
import { oneWay } from '../core/share.js';
import { BEND } from './people.js';
import { PARK } from './bikeshapes.js';
import { send } from '../core/sends.js';
import { simple, pixel } from '../look/simple.js';
import * as THREE from 'three';
import { picture, firstStack, firstPicture } from '../core/pictures.js';
import { signSheets } from './sheets.js';
import { LETTERS } from './sheet-size.js';
import { sheets as addPrints } from './mesh.js';
import { leafMaterial } from './trees.js';

const root = (import.meta.env?.BASE_URL ?? '/') + 'tex/';
export const ACROSS = 6; // pictures in one row of a sheet

/** a sheet of 6 x 6 pictures as a stack */
const cut = (name, size, srgb, ctx) => firstStack(ctx, size, srgb, Math.min(4, ctx.renderer.capabilities.getMaxAnisotropy()), [name], ACROSS);

/** the sheet of painted boards */
async function flat(name, renderer) { const t = new THREE.Texture(await picture(name)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; await send(renderer, () => renderer.initTexture(t)); return t; }
/** the three colours of every sign: ground, writing, second colour */
function inks(rects) {
  const w = 4096, d = new Uint8Array(w * 3 * 4).fill(255); rects.forEach((r, i) => { for (let k = 0; k < 3; k++) { const c = parseInt(r[4 + k].slice(1), 16), o = (k * w + i) * 4; d[o] = c >> 16; d[o + 1] = c >> 8 & 255; d[o + 2] = c & 255; } });
  const t = new THREE.DataTexture(d, w, 3); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

let early = null; const folder = level => level === 0 ? 'low/' : 'city/'; // phones load small sheets
/** walls, their bumps and the painted boards. The start asks for them before there is a city */
export function wallPictures(ctx, soon = false) {
  const { quality, renderer: R } = ctx;
  const level = quality?.level ?? 2, dir = folder(level), size = [256, 320, 384, 512][level]; // 384 keeps the city under 200 MB on high
  const all = early ?? [cut(dir + 'walls_c', size, true, ctx), cut(dir + 'walls_n', 256, false, ctx), firstPicture(ctx, dir + 'boards', name => flat(name, R))]; early = soon ? all : null; if (soon) for (const u of all) u.ready.catch(() => {}); return all;
}
/** Houses, trees, birds and people share one shader (core/share.js). x: may have signs, y: smooth parts mirror the sky, z: it flaps its wings, w: its joints bend (life.js) */
const KIND = { houses: [1, 1, 0, 0], trees: [0, 0, 0, 0], bikes: [0, 1, .3, 0], birds: [0, 1, 1, 0], people: [0, 1, 0, 1] };
function family(p) { oneWay(p); p.opaque = true; p.vertexColors = p.vertexAlphas = p.doubleSided = p.flipSided = false; p.customProgramCacheKey = 'pindi-city'; }
/** another material with the shader of the houses */
export function cityLike(mat, kind, name) {
  const m = mat.clone(); m.name = name; m.userData = mat.userData; m.tiny = mat.tiny; m.tune = family; const uKind = { value: new THREE.Vector4(...KIND[kind]) }; m.onBeforeCompile = s => { mat.onBeforeCompile(s); s.uniforms.uKind = uKind; }; m.customProgramCacheKey = mat.customProgramCacheKey; return m;
}
export async function cityMaterial(ctx) {
  const level = ctx.quality?.level ?? 2, low = level === 0, dir = folder(level), R = ctx.renderer;
  const sheets = signSheets(ctx, R.capabilities.maxTextureSize < LETTERS.h ? 'low/' : dir), [letters, marks] = sheets.maps, [walls, bumps, boards] = wallPictures(ctx), maps = [walls, bumps, boards, letters, marks], colours = { value: null }, sheet = fetch(root + 'city/sheet.json').then(r => r.json()).then(s => { colours.value = inks(addPrints(s).rects); });
  const u = { uWalls: walls, uBumps: bumps, uLetters: letters, uMarks: marks, uBoards: boards, uInks: colours, uTime: ctx.uniforms?.time ?? { value: 0 }, uLit: { value: 1 }, uSky: { value: 2.3 }, uLamps: ctx.uniforms?.lamps ?? { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 1 }); m.name = 'city'; m.tune = family; m.customProgramCacheKey = () => 'pindi-city'; const uKind = { value: new THREE.Vector4(...KIND.houses) };
  forPieces(m).onBeforeCompile = s => { withPieces(s);
    Object.assign(s.uniforms, u); s.uniforms.uKind = uKind;
    // vA = [texture place, shade, own light]   vB = [layer or number of the sign, 0 wall 1 sign 2 painted advert, light at night, kind of that light]
    s.vertexShader = (s.all ? '#define NOTES gl_InstanceID\n' : '') + s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 tint; attribute vec4 aux; attribute vec2 wuv; uniform vec4 uKind; varying vec3 vTint; varying vec4 vA; flat varying vec4 vB; uniform float uTime, uLit, uLamps;` + (s.all ? BEND + PARK : ''))
      .replace('#include <beginnormal_vertex>', s.all ? 'vec3 objectNormal = normal, bent = position; if ( uKind.w > 0.5 ) bend( bent, objectNormal, aux.w, aux.z / 255.0, uTime ); else if ( uKind.z > 0.2 && uKind.z < 0.5 ) parkTurn( bent, objectNormal, aux.w, manyC );' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef MANY_WAYS
      if ( uKind.z > 0.5 ) { transformed.y += wuv.x * ( 0.5 + 0.5 * sin( uTime * manyC.x + manyC.y ) ); manyC = vec3( 1.0 ); } // a bird: how far this corner goes up, and in place of a colour how fast it flaps and since when
      #endif
      vec3 own = tint.rgb; vec4 key = aux;
      #ifdef MANY_WAYS
      if ( uKind.w > 0.5 ) { transformed = bent; own = wear( aux.y, own, aux.w, uLamps ); key = vec4( aux.x, 0.0, 0.0, 0.0 ); }
      else if ( uKind.z > 0.2 && uKind.z < 0.5 ) { transformed = bent; own = parkPaint( aux.y, own, manyC, position.y ); key = vec4( aux.x, 0.0, aux.z, 0.0 ); manyC = vec3( 1.0 ); } // a parked bike: bikeshapes.js
      #endif
      vTint = own * ( own * ( own * 0.305306011 + 0.682171111 ) + 0.012522878 );
      #ifdef MANY_WAYS
      vTint *= manyC;
      #endif
      vA = vec4( uKind.z > 0.5 ? vec2( 0.0 ) : wuv, tint.a, 0.0 ); float sg = step( 0.5, key.y ), pale = mod( floor( key.y * 0.5 ), 2.0 ), pic = mod( floor( key.y * 0.25 ), 2.0 ); vB = vec4( key.x + 256.0 * floor( key.y * 0.125 ), sg + pic, 0.0, 0.0 ); // Frame.picture packs these
      if ( key.z > 127.5 ) { float k = key.z - 128.0; vB.w = mod( k, 8.0 ); vB.z = ( k - vB.w ) / 120.0 * uLamps; if ( vB.w > 6.5 && key.x != 5.0 && key.x != 26.0 && key.x != 22.0 && key.x != 24.0 ) vA.w = 1.3 * ( 1.0 - uLamps ); } // kind 7 on a wall: a shop room with tubes, lit by day too (day in mesh.js)
      else { float k = key.z / 127.5; vA.w = k * k * uLit * mix( pale > 0.5 ? 2.2 : 4.4, pale > 0.5 ? 1.5 : sg > 0.5 ? 5.2 : 7.0, uLamps ) + ( pale > 0.5 ? 0.10 : sg * 0.22 ) * uLamps; } // signs without tubes get a little light from the street
      if ( uKind.w > 0.5 ) vB.y = -1.0;
      ${SWAY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      #define TINY_ROUND_IF vB.y < -0.5 // people, see life.js
      #define TINY_SKY_IF uKind.y > 0.5
      #define SUN_WANTED receiveShadow && dot( normal, directionalLights[ 0 ].direction ) > 0.0 || ! sign_ && vB.x == 21.0
      precision highp sampler2DArray; uniform sampler2DArray uWalls, uBumps; uniform sampler2D uLetters, uMarks, uBoards, uInks; uniform float uSky; uniform vec4 uKind; varying vec3 vTint; varying vec4 vA; flat varying vec4 vB; vec3 bumpN; vec3 baseC;
      vec3 bulb( float k ) { return k < 3.5 ? mix( vec3( 1.0, 0.44, 0.13 ), vec3( 1.0, 0.72, 0.40 ), k / 3.0 ) : k < 5.5 ? vec3( 0.72, 0.90, 1.0 ) : k < 6.5 ? vec3( 1.0, 0.62, 0.22 ) : vec3( 0.30, 0.48, 1.0 ); }
      float roll( vec2 p ) { return fract( sin( dot( p, vec2( 12.99, 78.23 ) ) ) * 43758.55 ); }`)
      .replace('#include <map_fragment>', `
        bool sign_ = uKind.x > 0.5 && vB.y > 0.5; vec3 wuvl = vec3( vA.xy, vB.x ); float farOff = length( SEEN );
        // all four pixels of a group belong to one triangle, so the branch does not disturb the choice of sharpness
        if ( sign_ ) { bumpN = vec3( 0.5, 0.5, 0.42 ); // only the picture that is needed is read
          if ( vB.y > 1.5 ) baseC = texture( uBoards, vA.xy ).rgb;
          else { // half a pixel of softness on each side of an edge, at any distance. The sheet (sheet-size.js) counts 8 texels from out to in
            float soft = clamp( 320.0 * sqrt( length( dFdx( vA.xy ) * vec2( 1.0, ${(LETTERS.h / LETTERS.w).toFixed(2)} ) ) * length( dFdy( vA.xy ) * vec2( 1.0, ${(LETTERS.h / LETTERS.w).toFixed(2)} ) ) ), 0.03, 0.5 ), thin = ${low ? '0.455' : '0.5'}, f = smoothstep( thin - soft, thin + soft, texture( uLetters, vA.xy ).r ), g = smoothstep( 0.5 - soft * 0.5, 0.5 + soft * 0.5, texture( uMarks, vA.xy ).r ); int id = int( vB.x + 0.5 );
            vec3 ground = texelFetch( uInks, ivec2( id, 0 ), 0 ).rgb; baseC = mix( mix( ground, texelFetch( uInks, ivec2( id, 2 ), 0 ).rgb, g ), mix( texelFetch( uInks, ivec2( id, 1 ), 0 ).rgb, ground, g ), f ); }
          baseC = mix( dot( baseC, vec3( 0.3, 0.55, 0.15 ) ) * vec3( 0.78, 0.74, 0.66 ) + 0.07, baseC, vTint.x ); } // bleached by the sun
        else { baseC = texture( uWalls, wuvl ).rgb; if ( vB.x > 27.5 && vB.x < 33.5 || vB.x > 10.5 && vB.x < 18.5 && vB.x != 15.0 && vB.x != 17.0 ) baseC = mix( vec3( dot( baseC, vec3( 0.3, 0.55, 0.15 ) ) ), baseC, 0.62 ) * vec3( 1.0, 0.97, 0.90 ); baseC *= vTint; bumpN = farOff < 42.0 ? texture( uBumps, wuvl ).xyz : vec3( 0.5, 0.5, vB.x == 22.0 ? 0.12 : 0.75 ); }
        diffuseColor.rgb *= baseC;`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0')) // leaves are seen from both sides and keep their soft light either way
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( bumpN.z, 0.06, 1.0 );')
      .replace('#include <normal_fragment_maps>', `
        if ( farOff < 42.0 ) { vec3 e0 = dFdx( vViewPosition ), e1 = dFdy( vViewPosition ); vec2 t0 = dFdx( vA.xy ), t1 = dFdy( vA.xy ); vec3 q0 = cross( e1, normal ), q1 = cross( normal, e0 ); vec3 T = - ( q0 * t0.x + q1 * t1.x ), B = - ( q0 * t0.y + q1 * t1.y ); float dt = max( dot( T, T ), dot( B, B ) ), sc = dt > 0.0 ? inversesqrt( dt ) : 0.0;
          vec2 bn = ( bumpN.xy * 2.0 - 1.0 ) * smoothstep( 42.0, 15.0, farOff ); normal = normalize( normal + ( T * bn.x - B * bn.y ) * sc * faceDirection ); }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        if ( ! sign_ && ( vB.x == 22.0 || vB.x == 5.0 ) ) material.specularColor = vec3( 0.20 );`)
      // rough walls mirror nothing but the plain sky light
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', 'vec3 iblRadiance = material.roughness > 0.62 ? iblIrradiance * RECIPROCAL_PI : getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );'))
      .replace('#include <aomap_fragment>', `
        float amb = mix( 0.16, 1.0, vA.z * vA.z ); reflectedLight.indirectDiffuse *= amb * uSky;
        #if NUM_DIR_LIGHTS > 0
        if ( ! sign_ && vB.x == 21.0 ) { // low sun shining through leaves
          vec3 sd = SUN_AT; float th = 0.7 * pow( max( dot( normalize( SEEN ), sd ), 0.0 ), 3.0 ) + 0.3 * max( dot( - FACES, sd ), 0.0 ), sh = 1.0;
          #ifdef SUN_EARLY
            if ( th > 0.02 ) sh = 0.3 + 0.7 * sunS;
          #endif
          reflectedLight.directDiffuse += th * sh * diffuseColor.rgb * directionalLights[ 0 ].color * vec3( 0.28, 0.25, 0.07 ); }
        #endif
        reflectedLight.indirectSpecular *= amb * amb; reflectedLight.directDiffuse *= sign_ ? 0.30 : mix( 0.42, 0.70, vA.z ); reflectedLight.directSpecular *= sign_ ? 0.02 : mix( 1.0, 0.35, smoothstep( 0.3, 0.7, roughnessFactor ) ); // a board stays readable along the sun
        if ( lamps > 0.0 ) { float lit = vB.x == 21.0 ? 0.0 : lamps * smoothstep( 0.90, 0.98, FACES.y ); reflectedLight.directDiffuse *= 1.0 - lit; reflectedLight.directSpecular *= 1.0 - lit; reflectedLight.indirectDiffuse *= mix( vec3( 1.0 ), vec3( 1.52, 0.98, 0.62 ), lit ); reflectedLight.indirectSpecular *= mix( vec3( 1.0 ), vec3( 1.30, 1.0, 0.70 ), lit ); } // floors before the shops get the same night as the road: no moon, no blue (NIGHT in look/ground.js)`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += baseC * vA.w;
        if ( lamps > 0.0 && vB.z > 0.0 ) { float lum = dot( baseC, vec3( 0.34 ) ), k = vB.w, y = fract( vA.y ), b = -1.0, g = vB.z; // windows: the glass shines, bars and curtains stand before it. b: the colour of the bulb, g: how strong
          if ( vB.x == 5.0 || vB.x == 26.0 ) { b = k; g *= mix( 1.25, 0.45, y ) * mix( min( lum * 3.0, 0.7 ), 1.0, smoothstep( 0.10, 0.045, lum ) ); }
          else if ( vB.x == 22.0 || vB.x == 24.0 ) { bool pane = vB.x == 22.0; float w = vA.x / 1.8, r = roll( pane ? vec2( floor( w ), k * 7.0 + 1.0 ) : floor( vA.xy ) + k * 3.0 ); b = floor( r * ( pane ? 17.0 : 19.0 ) );
            g *= r < ( pane ? 0.34 : 0.30 ) ? pane ? ( 0.35 + 5.0 * lum ) * smoothstep( 0.0, 0.05, 0.49 - abs( fract( w ) - 0.5 ) ) : 0.8 * smoothstep( 0.055, 0.03, lum ) : 0.0; }
          else g *= k > 6.5 ? 4.5 * g : k > 5.5 ? mix( 9.0 * smoothstep( 0.34, 0.16, abs( fract( vA.y * 9.0 ) - 0.5 ) ), 3.0, smoothstep( 8.0, 30.0, farOff ) ) : 4.5;
          totalEmissiveRadiance += ( b < 0.0 ? baseC : bulb( b ) ) * g; }`);
  };
  m.customProgramCacheKey = () => 'pindi-city';
  // Material.clone JSON-encodes enumerable userData, including texture
  // pixels. Trees, people and birds explicitly share this object instead.
  Object.defineProperty(m.userData, 'uniforms', { value: u, writable: true }); Object.defineProperty(m.userData, 'sheets', { value: sheets });
  m.tiny = 'SKY GLASS PLAIN'; const leaf = leafMaterial(m); Object.defineProperty(m.userData, 'leaf', { value: leaf }); ctx.shaders?.soon(m); ctx.shaders?.soon(leaf, 'many'); m.userData.pictures = Promise.all(maps.map(u => u.ready)); m.userData.pictures.catch(() => {}); await sheet; return m; // the shader is made while the pictures come. The start waits for them right before it draws: the streets do not need them
}

const SWAY = `if ( key.w > 0.5 ) { vec3 wp = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
        #ifdef USE_INSTANCING
          wp = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).xyz;
        #endif
        #ifdef MANY_WAYS
          if ( pieces > 1.5 ) wp = ( modelMatrix * many_ * vec4( position, 1.0 ) ).xyz;
        #endif
        float sw = sin( uTime * 1.3 + wp.x * 0.35 + wp.z * 0.27 ) + 0.5 * sin( uTime * 3.1 + wp.x * 1.7 + wp.y ); transformed += vec3( 0.6, 0.25, 0.5 ) * sw * key.w * 0.0005; }`;
/** draws nothing but depth: near walls go first, so that rooms and walls behind them are never painted */
export function depthFirst(city) {
  const m = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }); m.name = 'city depth'; m.customProgramCacheKey = () => 'pindi-city-first';
  forPieces(m).onBeforeCompile = s => { withPieces(s); s.uniforms.uTime = city.userData.uniforms.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 aux; uniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 key = aux; ' + SWAY); };
  return m;
}
/** all wires: bands that always face the eye and are never thinner than a pixel. What is too thin for that turns see-through instead */
export function wireMaterial() { const w = simple('wire', { color: 0x15130f, transparent: true, depthWrite: false }); w.name = 'city wires'; w.userData.uniforms = { uPx: pixel }; return w; }

export function toGeometry(d) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 4, true)); g.setAttribute('wuv', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('tint', new THREE.BufferAttribute(d.col, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(d.aux, 4)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
  const [a, b, c, e, f, h] = d.box; g.boundingBox = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(e, f, h)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); for (const k in g.attributes) g.attributes[k].onUpload(free); g.index.onUpload(free); return g;
}
const SORT = { Int8Array: 5120, Uint8Array: 5121, Int16Array: 5122, Uint16Array: 5123, Uint32Array: 5125, Float32Array: 5126 }; // the graphics card's numbers for them: core/lane.js asks
function free() { this.bytes = this.array.BYTES_PER_ELEMENT; this.type = SORT[this.array.constructor.name]; this.array = null; } // the graphics card has its own copy now
