// The one material that draws the whole city: a stack of wall textures, the sign sheet, baked shade, soft glow.
import * as THREE from 'three';

const url = (import.meta.env?.BASE_URL ?? '/') + 'tex/city/';
export const LAYERS = 28, ACROSS = 6, TILE = 512;

async function bitmap(name, w) { const b = await (await fetch(url + name)).blob(); return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(w ? { resizeWidth: w, resizeQuality: 'high' } : {}) }); }
/** cuts a sheet into a texture stack, one layer per task so that nothing hangs */
async function stack(name, size, srgb, renderer) {
  const im = await bitmap(name), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; const data = new Uint8Array(size * size * 4 * LAYERS);
  for (let i = 0; i < LAYERS; i++) { g.drawImage(im, i % ACROSS * TILE, Math.floor(i / ACROSS) * TILE, TILE, TILE, 0, 0, size, size); data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); if (i % 3 === 2) await new Promise(r => setTimeout(r)); }
  im.close(); const t = new THREE.DataArrayTexture(data, size, size, LAYERS); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; renderer.initTexture(t); t.image.data = null; return t;
}

export async function cityMaterial(ctx) {
  const level = ctx.quality?.level ?? 2, low = level === 0, size = [256, 320, 400, 512][level], // 400 keeps the city under 200 MB on high
    [walls, bumps, sheet] = await Promise.all([stack('walls_c.webp', size, true, ctx.renderer), stack('walls_n.webp', 256, false, ctx.renderer), bitmap('signs.webp', low ? 2048 : 0)]);
  const signs = new THREE.Texture(sheet); signs.flipY = false; signs.colorSpace = THREE.SRGBColorSpace; signs.minFilter = THREE.LinearMipmapLinearFilter; signs.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy()); signs.needsUpdate = true; ctx.renderer.initTexture(signs);
  const u = { uWalls: { value: walls }, uBumps: { value: bumps }, uSigns: { value: signs }, uTall: { value: sheet.width / sheet.height }, uTime: ctx.uniforms?.time ?? { value: 0 }, uLit: { value: 1 }, uSky: { value: 2.3 } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 1 }); m.name = 'city';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 tint; attribute vec4 aux; attribute vec2 wuv; varying vec3 vTint; varying float vShade; varying vec2 vWuv; varying float vGlow; flat varying float vLayer; flat varying float vSign; varying vec3 vWorldN; uniform float uTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vTint = tint.rgb * tint.rgb * ( tint.rgb * 0.305306011 + 0.682171111 ) + tint.rgb * 0.012522878; vShade = tint.a; vWuv = wuv; vLayer = aux.x; vSign = aux.y; vGlow = aux.z / 255.0;
      if ( aux.w > 0.5 ) { vec3 wp = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
        #ifdef USE_INSTANCING
          wp = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).xyz;
        #endif
        float sw = sin( uTime * 1.3 + wp.x * 0.35 + wp.z * 0.27 ) + 0.5 * sin( uTime * 3.1 + wp.x * 1.7 + wp.y ); transformed += vec3( 0.6, 0.25, 0.5 ) * sw * aux.w * 0.0005; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uWalls, uBumps; uniform sampler2D uSigns; uniform float uLit, uSky, uTall; varying vec3 vTint; varying float vShade; varying vec2 vWuv; varying float vGlow; flat varying float vLayer; flat varying float vSign; vec3 bumpN; vec3 baseC;`)
      .replace('#include <map_fragment>', `
        vec3 wuvl = vec3( vWuv, floor( vLayer + 0.5 ) ); vec2 gx = dFdx( vWuv ), gy = dFdy( vWuv ); float farOff = length( vViewPosition );
        if ( vSign > 0.5 ) { baseC = textureGrad( uSigns, vWuv * vec2( 1.0, uTall ), gx * vec2( 1.0, uTall ), gy * vec2( 1.0, uTall ) ).rgb; bumpN = vec3( 0.5, 0.5, 0.42 ); } // only the picture that is needed is read
        else { baseC = textureGrad( uWalls, wuvl, gx, gy ).rgb * vTint; bumpN = farOff < 70.0 ? textureGrad( uBumps, wuvl, gx, gy ).xyz : vec3( 0.5, 0.5, abs( vLayer - 22.0 ) < 0.5 ? 0.12 : 0.75 ); }
        diffuseColor.rgb *= baseC;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( bumpN.z, 0.06, 1.0 );')
      .replace('#include <normal_fragment_maps>', `
        { vec3 e0 = dFdx( vViewPosition ), e1 = dFdy( vViewPosition ); vec2 t0 = dFdx( vWuv ), t1 = dFdy( vWuv ); vec3 q0 = cross( e1, normal ), q1 = cross( normal, e0 ); vec3 T = - ( q0 * t0.x + q1 * t1.x ), B = - ( q0 * t0.y + q1 * t1.y ); float dt = max( dot( T, T ), dot( B, B ) ), sc = dt > 0.0 ? inversesqrt( dt ) : 0.0;
          vec2 bn = ( bumpN.xy * 2.0 - 1.0 ) * smoothstep( 65.0, 20.0, farOff ); normal = normalize( normal + ( T * bn.x - B * bn.y ) * sc * faceDirection ); }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        if ( vSign < 0.5 && ( abs( vLayer - 22.0 ) < 0.5 || abs( vLayer - 5.0 ) < 0.5 ) ) material.specularColor = vec3( 0.20 );`)
      .replace('#include <aomap_fragment>', `
        float amb = mix( 0.16, 1.0, vShade * vShade ); reflectedLight.indirectDiffuse *= amb * uSky;
        #if NUM_DIR_LIGHTS > 0
        if ( vSign < 0.5 && abs( vLayer - 21.0 ) < 0.5 ) { // low sun shining through leaves
          vec3 sd = directionalLights[ 0 ].direction; float th = 0.7 * pow( max( dot( - normalize( vViewPosition ), sd ), 0.0 ), 3.0 ) + 0.3 * max( dot( - normal, sd ), 0.0 ), sh = 1.0;
          #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
            sh = 0.3 + 0.7 * sunShadow();
          #endif
          reflectedLight.directDiffuse += th * sh * diffuseColor.rgb * directionalLights[ 0 ].color * vec3( 0.28, 0.25, 0.07 ); }
        #endif
        reflectedLight.indirectSpecular *= amb * amb; reflectedLight.directDiffuse *= vSign > 0.5 ? 0.40 : mix( 0.42, 0.70, vShade ); reflectedLight.directSpecular *= mix( 1.0, 0.35, smoothstep( 0.3, 0.7, roughnessFactor ) );`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += baseC * vGlow * vGlow * 5.0 * uLit;`);
  };
  m.customProgramCacheKey = () => 'pindi-city'; m.userData.uniforms = u; return m;
}

export function toGeometry(d) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 4, true)); g.setAttribute('wuv', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('tint', new THREE.BufferAttribute(d.col, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(d.aux, 4)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
  const [a, b, c, e, f, h] = d.box; g.boundingBox = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(e, f, h)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); for (const k in g.attributes) g.attributes[k].onUpload(free); g.index.onUpload(free); return g;
}
function free() { this.array = null; } // the graphics card has its own copy now
