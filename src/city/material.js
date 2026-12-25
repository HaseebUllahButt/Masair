// The one material that draws the whole city: a stack of wall textures, the sign sheet, baked shade, soft glow.
import * as THREE from 'three';

const root = (import.meta.env?.BASE_URL ?? '/') + 'tex/';
export const LAYERS = 36, ACROSS = 6, TILE = 512;

async function bitmap(name, w) { const b = await (await fetch(root + name)).blob(); return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(w ? { resizeWidth: w, resizeQuality: 'high' } : {}) }); }
/** cuts a sheet into a texture stack, one layer per task so that nothing hangs */
async function stack(name, size, srgb, renderer, tile = TILE) {
  const im = await bitmap(name), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; const data = new Uint8Array(size * size * 4 * LAYERS);
  for (let i = 0; i < LAYERS; i++) { g.drawImage(im, i % ACROSS * tile, Math.floor(i / ACROSS) * tile, tile, tile, 0, 0, size, size); data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); if (i % 3 === 2) await new Promise(r => setTimeout(r)); }
  im.close(); const t = new THREE.DataArrayTexture(data, size, size, LAYERS); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; renderer.initTexture(t); t.image.data = null; return t;
}

export async function cityMaterial(ctx) {
  const level = ctx.quality?.level ?? 2, low = level === 0, size = [256, 320, 384, 512][level], // 384 keeps the city under 200 MB on high
    [walls, bumps, sheet] = await Promise.all(low ? [stack('low/walls_c.webp', 256, true, ctx.renderer, 256), stack('low/walls_n.webp', 256, false, ctx.renderer, 256), bitmap('low/signs.webp')] : [stack('city/walls_c.webp', size, true, ctx.renderer), stack('city/walls_n.webp', 256, false, ctx.renderer), bitmap('city/signs.webp')]); // phones load small sheets
  const signs = new THREE.Texture(sheet); signs.flipY = false; signs.colorSpace = THREE.SRGBColorSpace; signs.minFilter = THREE.LinearMipmapLinearFilter; signs.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy()); signs.needsUpdate = true; ctx.renderer.initTexture(signs);
  const u = { uWalls: { value: walls }, uBumps: { value: bumps }, uSigns: { value: signs }, uTall: { value: sheet.width / sheet.height }, uTime: ctx.uniforms?.time ?? { value: 0 }, uLit: { value: 1 }, uSky: { value: 2.3 }, uLamps: ctx.uniforms?.lamps ?? { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 1 }); m.name = 'city';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    // vA = [texture place, shade, own light]   vB = [layer, sign? (2 = a pale one), light at night, kind of that light]
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 tint; attribute vec4 aux; attribute vec2 wuv; varying vec3 vTint; varying vec4 vA; flat varying vec4 vB; uniform float uTime, uLit, uLamps;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 own = tint.rgb; vec4 key = aux; vTint = own * ( own * ( own * 0.305306011 + 0.682171111 ) + 0.012522878 );
      vA = vec4( wuv, tint.a, 0.0 ); vB = vec4( key.x, key.y, 0.0, 0.0 );
      if ( key.z > 127.5 ) { float k = key.z - 128.0; vB.w = mod( k, 8.0 ); vB.z = ( k - vB.w ) / 120.0 * uLamps; }
      else { float k = key.z / 127.5; vA.w = k * k * uLit * mix( 5.0, key.y > 1.5 ? 1.5 : key.y > 0.5 ? 5.2 : 7.0, uLamps ) + ( key.y > 1.5 ? 0.10 : key.y * 0.22 ) * uLamps; } // signs without tubes get a little light from the street
      ${SWAY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uWalls, uBumps; uniform sampler2D uSigns; uniform float uSky, uTall; varying vec3 vTint; varying vec4 vA; flat varying vec4 vB; vec3 bumpN; vec3 baseC;
      vec3 bulb( float k ) { return k < 3.5 ? mix( vec3( 1.0, 0.44, 0.13 ), vec3( 1.0, 0.72, 0.40 ), k / 3.0 ) : k < 5.5 ? vec3( 0.72, 0.90, 1.0 ) : k < 6.5 ? vec3( 1.0, 0.62, 0.22 ) : vec3( 0.30, 0.48, 1.0 ); }
      float roll( vec2 p ) { return fract( sin( dot( p, vec2( 12.99, 78.23 ) ) ) * 43758.55 ); }`)
      .replace('#include <map_fragment>', `
        bool sign_ = vB.y > 0.5; vec3 wuvl = vec3( vA.xy, vB.x ); float farOff = length( vViewPosition );
        // all four pixels of a group belong to one triangle, so the branch does not disturb the choice of sharpness
        if ( sign_ ) { baseC = texture( uSigns, vA.xy * vec2( 1.0, uTall ) ).rgb; bumpN = vec3( 0.5, 0.5, 0.42 ); } // only the picture that is needed is read
        else { baseC = texture( uWalls, wuvl ).rgb * vTint; bumpN = farOff < 42.0 ? texture( uBumps, wuvl ).xyz : vec3( 0.5, 0.5, vB.x == 22.0 ? 0.12 : 0.75 ); }
        diffuseColor.rgb *= baseC;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( bumpN.z, 0.06, 1.0 );')
      .replace('#include <normal_fragment_maps>', `
        if ( farOff < 42.0 ) { vec3 e0 = dFdx( vViewPosition ), e1 = dFdy( vViewPosition ); vec2 t0 = dFdx( vA.xy ), t1 = dFdy( vA.xy ); vec3 q0 = cross( e1, normal ), q1 = cross( normal, e0 ); vec3 T = - ( q0 * t0.x + q1 * t1.x ), B = - ( q0 * t0.y + q1 * t1.y ); float dt = max( dot( T, T ), dot( B, B ) ), sc = dt > 0.0 ? inversesqrt( dt ) : 0.0;
          vec2 bn = ( bumpN.xy * 2.0 - 1.0 ) * smoothstep( 42.0, 15.0, farOff ); normal = normalize( normal + ( T * bn.x - B * bn.y ) * sc * faceDirection ); }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        if ( ! sign_ && ( vB.x == 22.0 || vB.x == 5.0 ) ) material.specularColor = vec3( 0.20 );`)
      // a wall that looks away from the sun needs no shadow; rough walls mirror nothing but the plain sky light
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( directLight.visible && receiveShadow ) ?', '( receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ?'))
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', 'vec3 iblRadiance = material.roughness > 0.62 ? iblIrradiance * RECIPROCAL_PI : getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );'))
      .replace('#include <aomap_fragment>', `
        float amb = mix( 0.16, 1.0, vA.z * vA.z ); reflectedLight.indirectDiffuse *= amb * uSky;
        #if NUM_DIR_LIGHTS > 0
        if ( ! sign_ && vB.x == 21.0 ) { // low sun shining through leaves
          vec3 sd = directionalLights[ 0 ].direction; float th = 0.7 * pow( max( dot( - normalize( vViewPosition ), sd ), 0.0 ), 3.0 ) + 0.3 * max( dot( - normal, sd ), 0.0 ), sh = 1.0;
          #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
            if ( th > 0.02 ) sh = 0.3 + 0.7 * sunShadow();
          #endif
          reflectedLight.directDiffuse += th * sh * diffuseColor.rgb * directionalLights[ 0 ].color * vec3( 0.28, 0.25, 0.07 ); }
        #endif
        reflectedLight.indirectSpecular *= amb * amb; reflectedLight.directDiffuse *= sign_ ? 0.40 : mix( 0.42, 0.70, vA.z ); reflectedLight.directSpecular *= mix( 1.0, 0.35, smoothstep( 0.3, 0.7, roughnessFactor ) );`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += baseC * vA.w;
        if ( vB.z > 0.0 ) { float lum = dot( baseC, vec3( 0.34 ) ), k = vB.w, y = fract( vA.y ); // windows: the glass shines, bars and curtains stand before it
          if ( vB.x == 5.0 || vB.x == 26.0 ) totalEmissiveRadiance += bulb( k ) * vB.z * mix( 1.25, 0.45, y ) * mix( min( lum * 3.0, 0.7 ), 1.0, smoothstep( 0.10, 0.045, lum ) );
          else if ( vB.x == 22.0 ) { float c = floor( vA.x / 1.8 ), r = roll( vec2( c, k * 7.0 + 1.0 ) ); if ( r < 0.34 ) totalEmissiveRadiance += bulb( floor( r * 17.0 ) ) * ( 0.35 + 5.0 * lum ) * vB.z * smoothstep( 0.0, 0.05, abs( fract( vA.x / 1.8 ) - 0.5 ) * -1.0 + 0.49 ); }
          else if ( vB.x == 24.0 ) { float r = roll( floor( vA.xy ) + k * 3.0 ); if ( r < 0.30 ) totalEmissiveRadiance += bulb( floor( r * 19.0 ) ) * vB.z * 0.8 * smoothstep( 0.055, 0.03, lum ); }
          else totalEmissiveRadiance += baseC * vB.z * ( k > 5.5 && k < 6.5 ? mix( 9.0 * smoothstep( 0.34, 0.16, abs( fract( vA.y * 9.0 ) - 0.5 ) ), 3.0, smoothstep( 8.0, 30.0, farOff ) ) : 4.5 ); }`);
  };
  m.customProgramCacheKey = () => 'pindi-city';
  // Material.clone JSON-encodes enumerable userData, including texture
  // pixels. Trees, people and birds explicitly share this object instead.
  Object.defineProperty(m.userData, 'uniforms', { value: u, writable: true });
  return m;
}

const SWAY = `if ( key.w > 0.5 ) { vec3 wp = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
        #ifdef USE_INSTANCING
          wp = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).xyz;
        #endif
        float sw = sin( uTime * 1.3 + wp.x * 0.35 + wp.z * 0.27 ) + 0.5 * sin( uTime * 3.1 + wp.x * 1.7 + wp.y ); transformed += vec3( 0.6, 0.25, 0.5 ) * sw * key.w * 0.0005; }`;
/** draws nothing but depth: near walls go first, so that rooms and walls behind them are never painted */
export function depthFirst(city) {
  const m = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }); m.name = 'city depth'; m.customProgramCacheKey = () => 'pindi-city-first';
  m.onBeforeCompile = s => { s.uniforms.uTime = city.userData.uniforms.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 aux; uniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 key = aux; ' + SWAY); };
  return m;
}
/** all wires: bands that always face the eye and are never thinner than a pixel. What is too thin for that turns see-through instead */
export function wireMaterial(ctx) {
  const u = { uPx: { value: 1 / 500 } }, w = new THREE.MeshBasicMaterial({ color: 0x15130f, transparent: true, depthWrite: false }); w.name = 'city wires'; w.userData.uniforms = u; w.customProgramCacheKey = () => 'pindi-wires';
  w.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec2 wuv; varying float vThin; uniform float uPx;').replace('#include <project_vertex>', `
      vec3 at = ( modelMatrix * vec4( position, 1.0 ) ).xyz, to = cameraPosition - at; float away = length( to ), wide = max( wuv.y, away * uPx * 0.62 ); vThin = wuv.y / wide;
      at += normalize( cross( normal, to ) + 1e-6 ) * wuv.x * wide; vec4 mvPosition = viewMatrix * vec4( at, 1.0 ); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying float vThin;').replace('#include <map_fragment>', 'diffuseColor.a *= vThin;'); };
  return w;
}

export function toGeometry(d) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 4, true)); g.setAttribute('wuv', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('tint', new THREE.BufferAttribute(d.col, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(d.aux, 4)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
  const [a, b, c, e, f, h] = d.box; g.boundingBox = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(e, f, h)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); for (const k in g.attributes) g.attributes[k].onUpload(free); g.index.onUpload(free); return g;
}
function free() { this.array = null; } // the graphics card has its own copy now
