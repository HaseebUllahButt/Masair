// The sky: a clear golden hour, gold round the sun and soft blue above.
// It is painted once into a panorama, so rich clouds cost nothing while riding. The sun itself is
// drawn live and stays sharp. A small second painting lights the scene.
import * as THREE from 'three';
import { shared } from './shared.js';
import { rest } from '../core/soon.js';
import { tiny } from './tiny.js';
import { direct, GLOW_GLSL } from './film.js';
import { P, sunDir, moonDir, glslColor, glslVec, HAZE_GLSL } from './palette.js';

const FULL = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;

// one is 1. The driver cannot know that, so it leaves the loops as loops. Written out, the 80 layers of noise kept it busy
// for half a second, and the whole start waits for this shader.
const SKY_GLSL = /* glsl */`
precision highp float;
#define PI 3.14159265359
const vec3 SUN = ${glslVec(sunDir)}, MOON = ${glslVec(moonDir)};
${HAZE_GLSL}
float hash12( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float vnoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ), u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
  return mix( mix( hash12( i ), hash12( i + vec2( 1, 0 ) ), u.x ), mix( hash12( i + vec2( 0, 1 ) ), hash12( i + vec2( 1, 1 ) ), u.x ), u.y ); }
uniform int one;
float fbm( vec2 p, int n ) { float s = 0.0, a = 0.5, w = 0.0; for ( int i = 0; i < n * one; i ++ ) { s += a * vnoise( p ); w += a; p = mat2( 0.8, 0.6, -0.6, 0.8 ) * p * 2.04; a *= 0.5; } return s / w; }

vec3 air( vec3 d ) {
  float up = d.y, h = max( up, 0.0 );
  float side = pow( clamp( dot( normalize( d.xz + 1e-5 ), normalize( SUN.xz ) ) * 0.5 + 0.5, 0.0, 1.0 ), 2.6 );
  vec3 zen = mix( ${glslColor('antiZenith')}, ${glslColor('zenith')}, side );
  vec3 mid = mix( ${glslColor('antiMid')}, ${glslColor('mid')}, side );
  vec3 hor = mix( ${glslColor('antiHorizon')}, ${glslColor('horizon')}, side );
  vec3 col = mix( hor, mid, smoothstep( 0.0, 0.26, h ) );
  col = mix( col, zen, smoothstep( 0.10, 0.52, h ) );
  col += hor * pow( 1.0 - min( abs( up ) * 3.4, 1.0 ), 2.2 ) * mix( 0.10, 0.34, side );
  return col;
}
// two cloud decks, warped so they pile up instead of lying as one sheet
float deck( vec2 uv, vec2 warp, int oct ) {
  float d = fbm( uv + warp * 1.42, oct );
  d = mix( d, fbm( uv * 0.38 + 3.1, 2 ), 0.30 );
  return d - fbm( uv * 2.15 + warp * 0.6, 3 ) * 0.15;
}
vec3 skyFull( vec3 d, vec2 uv, vec2 warp, float den0 ) {
  float up = d.y, h = max( up, 0.0 );
  vec3 col = air( d );
  float ang = acos( clamp( dot( d, SUN ), -1.0, 1.0 ) );
  float halo = exp( -ang * 7.0 ) * 0.62 + exp( -ang * 2.2 ) * 0.20;
  float facing = pow( max( dot( d, SUN ) * 0.5 + 0.5, 0.0 ), 3.0 );
  vec3 lit = ${glslColor('cloudLit')}, dark = ${glslColor('cloudDark')}, sun = ${glslColor('sun')};
  dark = mix( dark, vec3( 0.44, 0.34, 0.34 ), facing * 0.7 );
  // high streaks
  vec2 cu = d.xz / ( h + 0.22 ) * 0.62; cu = mat2( 0.94, 0.34, -0.34, 0.94 ) * cu; cu.x *= 3.1;
  float cir = smoothstep( 0.50, 0.86, fbm( cu + fbm( cu * 0.7, 2 ), 5 ) ) * smoothstep( 0.05, 0.30, h );
  col = mix( col, lit * ( 0.55 + 0.75 * facing ), cir * 0.42 );
  // main deck
  float den = den0 + ( fbm( uv * 5.2 + warp * 2.2, 4 ) - 0.5 ) * 0.085, base = 0.500, edge = 0.090;
  float a = smoothstep( base, base + edge, den ), thick = clamp( ( den - base ) / 0.20, 0.0, 1.0 );
  // light reaches a cloud from the sun's side: look a little that way and see how much cloud is there
  vec2 ts = normalize( SUN.xz ) * 0.16; float occ = 0.0;
  for ( int i = 1; i <= 4 * one; i ++ ) occ += clamp( ( deck( uv + ts * float( i ), warp, 6 ) - base ) / 0.16, 0.0, 1.0 ) * ( 0.36 - 0.06 * float( i ) );
  a *= smoothstep( 0.0, 0.10, up ) * 0.93;
  float shade = clamp( 1.08 - occ * 0.92 - thick * 0.42, 0.0, 1.0 ); shade = shade * shade * ( 3.0 - 2.0 * shade );
  vec3 cc = mix( dark, lit, clamp( facing * 0.34 + shade * 0.74, 0.0, 1.0 ) );
  float rim = pow( 1.0 - thick, 1.7 ) * facing;
  cc += sun * rim * ( 0.55 + halo ) + sun * halo * facing * 0.40;
  cc = mix( cc, air( d ), 0.20 * ( 1.0 - facing ) );
  // far bank, low over the hills
  vec2 bu = d.xz / ( h + 0.045 ) * vec2( 1.5, 0.8 ); float bd = fbm( bu + 9.0, 6 );
  float ba = smoothstep( 0.47, 0.70, bd ) * smoothstep( 0.0, 0.03, up ) * ( 1.0 - smoothstep( 0.06, 0.17, up ) ) * 0.62;
  vec3 bc = mix( dark, lit, clamp( facing * 0.5 + ( 1.0 - smoothstep( 0.5, 0.8, bd ) ) * 0.6, 0.0, 1.0 ) ) + sun * facing * 0.25;
  col += sun * ( halo + pow( max( dot( d, SUN ), 0.0 ), 8.0 ) * 0.16 ) * ( 1.0 - a * 0.72 );
  col = mix( col, bc, ba ); col = mix( col, cc, a );
  // the foot of the sky is the same haze that covers the far road
  col = mix( hazeColor( d ), col, smoothstep( -0.005, 0.075, up ) );
  return col;
}
// the night: deep blue, a few stars where the city glow lets them through, thin clouds edged by the moon
vec3 skyNight( vec3 d, float den ) {
  float up = d.y, h = max( up, 0.0 ); vec3 col = nightAir( d );
  float mo = max( dot( d, MOON ), 0.0 ), halo = pow( mo, 60.0 ) * 0.16 + pow( mo, 900.0 ) * 0.5; col += vec3( 0.42, 0.55, 0.80 ) * halo;
  float az = atan( d.x, -d.z ), el = asin( clamp( up, -1.0, 1.0 ) ); vec2 g = vec2( az * 46.0 * max( cos( el ), 0.2 ), el * 46.0 ), id = floor( g ), q = fract( g ) - 0.5; float r = hash12( id + 7.7 );
  vec2 o = ( vec2( hash12( id + 1.3 ), hash12( id + 9.1 ) ) - 0.5 ) * 0.7; float st = r > 0.72 ? ( 1.0 - smoothstep( 0.010, 0.062, length( q - o ) ) ) * ( 0.12 + 1.1 * pow( ( r - 0.72 ) / 0.28, 5.0 ) ) : 0.0;
  float a = smoothstep( 0.50, 0.66, den ) * smoothstep( 0.01, 0.14, up ), thick = clamp( ( den - 0.50 ) / 0.24, 0.0, 1.0 );
  col += vec3( 0.80, 0.88, 1.0 ) * st * smoothstep( 0.10, 0.45, up ) * ( 1.0 - a );
  vec3 cloud = mix( vec3( 0.032, 0.044, 0.082 ), vec3( 0.020, 0.028, 0.056 ), thick ) + vec3( 0.070, 0.044, 0.028 ) * exp( - h * 4.0 ) + vec3( 0.20, 0.26, 0.38 ) * pow( mo, 14.0 ) * ( 1.0 - thick * 0.75 );
  return mix( col, cloud, a * 0.80 );
}
// both skies have the same kind of clouds, so the long part is there once: the shader is made in half the time
vec3 skyAt( vec3 d ) {
  bool dark = night > 0.5; vec2 uv = d.xz / ( max( d.y, 0.0 ) + 0.16 ) * ( dark ? 1.75 : 2.05 ) + ( dark ? vec2( 12.1, 57.3 ) : vec2( 41.3, 17.9 ) );
  vec2 warp = vec2( fbm( uv * 0.72, 3 ), fbm( uv * 0.72 + vec2( 5.2, 1.7 ), 3 ) ); float den = deck( uv, warp, dark ? 7 : 8 );
  if ( dark ) return skyNight( d, den ); return skyFull( d, uv, warp, den );
}`;

// panorama rows are packed towards the horizon: v = 0 at -2 deg, 1 straight up
const PACK = /* glsl */`const float V0 = -0.035; float elev( float v ) { return V0 + ( 1.5707963 - V0 ) * pow( v, 1.6 ); } float vOf( float e ) { return pow( clamp( ( e - V0 ) / ( 1.5707963 - V0 ), 0.0, 1.0 ), 0.625 ); }`;

export function createSky(renderer, scene, quality, time, first) {
  const W = quality.level >= 2 ? 4096 : 2048, H = W / 4;
  const canvas = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  // A sky shader takes up to a second to make on a busy PC. It is made on the side: the page paints with it when the card has it
  const brush = (frag, uniforms) => { const mat = new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false }), b = { mat, ok: false }; b.made = made(mat).then(() => { b.ok = true; }); return b; };
  const made = async (mat, begin = () => renderer.compile(new THREE.Mesh(quad.geometry, mat), cam)) => { begin(); const p = renderer.properties.get(mat).currentProgram; while (!p.isReady() && !renderer.getContext().isContextLost()) await rest(4); };
  const paint = (mat, target, part = null) => {
    quad.material = mat;
    const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; if (part) { target.scissorTest = true; target.scissor.set(...part); } renderer.setRenderTarget(target); renderer.render(quad, cam); if (part) { target.scissorTest = false; target.scissor.set(0, 0, target.width, target.height); } renderer.autoClear = ac; renderer.setRenderTarget(old);
  };
  // each time of day has its own painting. The one that is not needed yet is painted later, a strip per frame. One shader paints both and
  // stays: a new one would stop the picture for a third of a second when the rider asks for the night
  const strips = 48, skies = { golden: { rt: null, n: 0 }, night: { rt: null, n: 0 } }, at = (b, id) => { b.mat.uniforms.night.value = id === 'night' ? 1 : 0; return b.mat; };
  function strip(id, count) { const s = skies[id]; if (!sky.ok) return; s.rt ??= canvas(); for (; count > 0 && s.n < strips; count--, s.n++) paint(at(sky, id), s.rt, [Math.floor(W * s.n / strips), 0, Math.ceil(W / strips) + 1, H]); }
  const PANO = `varying vec2 vUv; ${SKY_GLSL} ${PACK} void main() { float az = ( vUv.x - 0.5 ) * 2.0 * PI, el = elev( vUv.y ); gl_FragColor = vec4( skyAt( vec3( sin( az ) * cos( el ), sin( el ), -cos( az ) * cos( el ) ) ), 1.0 ); }`;

  const sky = brush(PANO, { night: { value: 0 }, one: { value: 1 } });
  // what lights the scene: the painted sky, with streets and roofs round the horizon and warm ground below
  const pm = new THREE.PMREMGenerator(renderer), light = brush(/* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D painted; uniform float night; const float PI = 3.14159265359; const vec3 SUN = ${glslVec(sunDir)}; ${PACK}
  vec3 sky( vec3 d ) { return textureLod( painted, vec2( atan( d.x, -d.z ) / ( 2.0 * PI ) + 0.5, vOf( asin( clamp( d.y, 0.0, 1.0 ) ) ) ), 0.0 ).rgb; }
  void main() {
    // three.js panorama layout: u = atan( z, x ), v = asin( y )
    float az = ( vUv.x - 0.5 ) * 2.0 * PI, el = ( vUv.y - 0.5 ) * PI; vec3 d = vec3( cos( az ) * cos( el ), sin( el ), sin( az ) * cos( el ) ), f = normalize( vec3( d.x, max( d.y, 0.0 ), d.z ) );
    vec3 c, wall, ground; float along = pow( abs( dot( normalize( d.xz + 1e-5 ), normalize( SUN.xz ) ) ), 6.0 );
    if ( night < 0.5 ) {
      c = sky( f ); float lum = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      // shade is lit by this: take the violet out, keep it clear and a little cool
      float toSun = pow( max( dot( d, SUN ), 0.0 ), 3.0 ); c = mix( c, lum * ${glslColor('shade')} / 0.33, 0.62 * ( 1.0 - toSun ) ) * 1.5;
      float sunFace = 0.5 - 0.5 * dot( normalize( d.xz + 1e-5 ), normalize( SUN.xz ) );
      wall = mix( vec3( 0.20, 0.20, 0.235 ), vec3( 0.86, 0.56, 0.36 ), sunFace * 0.62 ) * 0.62; ground = vec3( 0.20, 0.165, 0.145 );
    } else { // the street itself lights the night: a clear blue from above, a warm shine from shop fronts and lamps
      c = sky( f ) * vec3( 1.5, 1.7, 1.75 ) + vec3( 0.022, 0.036, 0.070 ); wall = vec3( 0.105, 0.080, 0.066 ); ground = vec3( 0.050, 0.038, 0.030 );
    }
    float roof = mix( 0.24, 0.03, along ); c = mix( wall, c, smoothstep( roof - 0.03, roof + 0.03, d.y ) );
    gl_FragColor = vec4( mix( c, ground, smoothstep( 0.0, -0.10, d.y ) ), 1.0 );
  }`, { painted: { value: null }, night: { value: 0 } }), envs = {}, rooms = {};
  // The place of a light on the card, still empty. The start gives it to the scene at once: which kind of light it is belongs to the name of
  // every shader, so all of them can be made while the sky is still being painted
  const room = id => { if (!rooms[id]) { pm._setSize(256); rooms[id] = pm._allocateTarget(); } return rooms[id]; };
  /** the light of this sky: true when it is there. The second one is made during the ride, before the sky changes */
  function lights(id) {
    if (envs[id]) return true; if (!light.ok || !skies[id].rt) return false; light.mat.uniforms.painted.value = skies[id].rt.texture;
    const rt = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); rt.texture.mapping = THREE.EquirectangularReflectionMapping;
    paint(at(light, id), rt); envs[id] = pm.fromEquirectangular(rt.texture, room(id)).texture; rt.dispose(); if (/[?&]fit=1/.test(globalThis.location?.search ?? '')) console.warn('sky fit ' + id + ' ' + JSON.stringify(fitSky(renderer, envs[id]).map(v => v.toArray().map(x => +x.toFixed(5))))); if (envs.golden && envs.night) pm.dispose(); return true;
  }
  const POWER = { golden: 1.28, night: 1.45 }; scene.environmentIntensity = POWER[first];
  const useFit = id => SKY_FIT[id].forEach((v, i) => shared.skyK.value[i].fromArray(v));

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false, uniforms: { tSky: { value: skies.golden.rt?.texture ?? null }, tNight: { value: skies.night.rt?.texture ?? null }, time, night: shared.night },
    vertexShader: /* glsl */`varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`precision highp float; uniform sampler2D tSky, tNight; uniform float time; varying vec3 vD; ${PACK} ${HAZE_GLSL} ${direct.on ? GLOW_GLSL : ''}
      void main() { vec3 d = normalize( vD ); 
        // the clouds drift: two looks at the painting, each carried along by the wind and faded out before it stretches
        vec3 c = vec3( 0.0 ); float ph = time / 70.0; vec2 q0 = d.xz / ( max( d.y, 0.0 ) + 0.16 );
        for ( int i = 0; i < 2; i ++ ) { float f = fract( ph + float( i ) * 0.5 ), wgt = 1.0 - abs( f * 2.0 - 1.0 ); vec2 q = q0 + vec2( 0.86, 0.5 ) * ( f - 0.5 ) * 0.17;
          float n = dot( q, q ), A = n + 1.0, B = 0.16 * n, h = ( -B + sqrt( max( B * B - A * ( 0.0256 * n - 1.0 ), 0.0 ) ) ) / A; // height, back from the cloud plane
          vec3 e = d.y > 0.0 ? normalize( vec3( q.x * ( h + 0.16 ), h, q.y * ( h + 0.16 ) ) ) : d;
          vec2 at = vec2( atan( e.x, -e.z ) / 6.2831853 + 0.5, vOf( asin( clamp( e.y, -1.0, 1.0 ) ) ) ); vec3 k = vec3( 0.0 );
          if ( night < 1.0 ) k += ( 1.0 - night ) * textureLod( tSky, at, 0.0 ).rgb; if ( night > 0.0 ) k += night * textureLod( tNight, at, 0.0 ).rgb; c += wgt * k; }
        float a = acos( clamp( dot( d, ${glslVec(sunDir)} ), -1.0, 1.0 ) );
        // the disc: hot, partly behind the cloud that is painted there
        c += vec3( 1.0, 0.72, 0.42 ) * ( 1.0 - smoothstep( 0.0125, 0.0150, a ) ) * 9.0 * ( 1.0 - night );
        if ( night > 0.0 ) { vec3 m = ${glslVec(moonDir)}; float b = acos( clamp( dot( d, m ), -1.0, 1.0 ) ); vec2 u = vec2( dot( d, normalize( cross( vec3( 0.0, 1.0, 0.0 ), m ) ) ), d.y - m.y ) / 0.0175; float sea = sin( u.x * 3.1 + 1.0 ) * sin( u.y * 2.6 + u.x * 1.7 + 0.4 );
          c = mix( c, vec3( 0.92, 0.96, 1.0 ) * ( 2.3 - 0.75 * smoothstep( 0.1, 0.7, sea ) ), ( 1.0 - smoothstep( 0.0165, 0.0180, b ) ) * night ); ${direct.on ? 'c += night * ( vec3( 0.34, 0.29, 0.22 ) * 0.34 * exp( - b * 13.0 ) + vec3( 0.050, 0.029, 0.014 ) * exp( - abs( d.y ) * 7.0 ) );' : ''} }
        if ( d.y < 0.0 ) c = mix( c, hazeColor( d ), smoothstep( 0.0, -0.02, d.y ) );
        ${direct.on ? 'c += sunGlow( d, 150.0, 0.8 ) + vec3( 1.0, 0.70, 0.40 ) * ( 2.0 * exp( - a * 30.0 ) + 0.22 * exp( - a * 7.0 ) ) * ( 1.0 - night );' : ''}
        gl_FragColor = vec4( c, 1.0 ); }`,
  }));
  dome.frustumCulled = false; dome.renderOrder = 1000; dome.name = 'sky'; dome.matrixAutoUpdate = false; dome.castShadow = false; dome.layers.enableAll();
  scene.add(dome);
  const U = dome.material.uniforms; let now = first;
  const show = () => { U.tSky.value = skies.golden.rt?.texture ?? null; U.tNight.value = skies.night.rt?.texture ?? null; };
  // the first sky and its light, for the start. Nothing can be drawn, and no other shader made, before they are there
  // three.js makes the shaders that soften the light at the moment it draws with them, and the page stands still. A target without
  // sizes makes it build them and draw nothing: then they are made on the side too
  const soft = () => { pm.compileEquirectangularShader(); pm._setSize(256); pm._getSourceTarget(); pm._applyPMREM({ texture: { mipmaps: [] } }); return [pm._equirectMaterial, pm._ggxMaterial, pm._integrationMaterial].map(m => made(m, () => pm._compileMaterial(m))); };
  scene.environment = room(first).texture;
  const begun = (async () => { await Promise.all([sky.made, light.made, ...soft()]); strip(first, strips); lights(first); useFit(first); scene.environment = envs[first]; show(); })();
  return {
    dome, begun, ready: id => skies[id].n >= strips && !!envs[id],
    /** paints a little more of a sky that will be needed; true when it is finished */
    prepare(id, count = 1) { const s = skies[id]; if (s.n < strips) { strip(id, count); show(); return false; } return lights(id); },
    /** a phone keeps only the sky it shows: the other one is 8 MB and is painted again in under a second */
    keep(id) { const o = skies[id === 'night' ? 'golden' : 'night']; if (!o.rt) return; o.rt.dispose(); o.rt = null; o.n = 0; (id === 'night' ? U.tSky : U.tNight).value = null; },
    /** f = 0 golden, 1 night: the light from the sky sinks, changes and comes back */
    fade(f) { const id = f > 0.5 ? 'night' : 'golden', e = Math.abs(f * 2 - 1); if (id !== now) { now = id; scene.environment = envs[id]; useFit(id); } scene.environmentIntensity = POWER[id] * (0.5 + 0.5 * e); },
  };
}

/** The soft light of each sky for a rough surface, as nine numbers for each colour: straight, twisted and square parts of the
 *  direction (chunks.js, skyFit). After a change of a sky, open the game with ?fit=1 and copy the numbers from the console. */
const SKY_FIT = {
  golden: [[0.02648, 0.10088, -0.06587, 0.3068], [0.01648, 0.136, -0.03385, 0.29538], [0.00882, 0.20724, -0.01869, 0.33318], [0.02502, -0.04893, 0.07818, -0.04643], [0.01799, -0.03485, 0.04472, -0.03193], [0.01235, -0.03149, 0.02213, -0.02121], [0.00666, -0.00176, -0.01185, 0]],
  night: [[0.0001, -0.0014, -0.00454, 0.05446], [-0.00007, 0.01992, -0.00683, 0.05958], [-0.00038, 0.06868, -0.01061, 0.09322], [0.00013, -0.00331, 0.0067, 0.00113], [-0.00002, -0.00501, 0.00743, 0.00057], [-0.0003, -0.00781, 0.00935, -0.00081], [0.00407, 0.0011, -0.00408, 0]],
};
/** only for ?fit=1: finds those numbers (least squares over the picture itself) */
function fitSky(renderer, tex) {
  const W = 32, H = 16, rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { t: { value: tex }, lod: { value: tex.mipmaps.length - 1 } }, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: `precision highp float; uniform samplerCube t; uniform float lod; out vec4 c; void main() { vec2 q = gl_FragCoord.xy / vec2( ${W}.0, ${H}.0 ); float a = q.x * 6.2831853, y = q.y * 2.0 - 1.0, r = sqrt( 1.0 - y * y ); c = textureLod( t, vec3( cos( a ) * r, y, sin( a ) * r ), lod ); }` });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const q = new THREE.Mesh(g, m); q.frustumCulled = false; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(q, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); const px = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(old); rt.dispose(); m.dispose(); g.dispose();
  const N = 9, A = Array.from({ length: N }, () => new Float64Array(N + 3)); let err = 0;
  const row = i => { const a = ((i % W) + .5) / W * 2 * Math.PI, y = (Math.floor(i / W) + .5) / H * 2 - 1, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, y, z, 1, x * y, y * z, z * z, x * z, x * x - y * y]; };
  for (let i = 0; i < W * H; i++) { const b = row(i); for (let j = 0; j < N; j++) { for (let k = 0; k < N; k++) A[j][k] += b[j] * b[k]; for (let c = 0; c < 3; c++) A[j][N + c] += b[j] * px[i * 4 + c]; } }
  for (let p = 0; p < N; p++) { let s = p; for (let r = p + 1; r < N; r++) if (Math.abs(A[r][p]) > Math.abs(A[s][p])) s = r; [A[p], A[s]] = [A[s], A[p]]; for (let r = 0; r < N; r++) if (r !== p) { const f = A[r][p] / A[p][p]; for (let k = p; k < N + 3; k++) A[r][k] -= f * A[p][k]; } }
  const K = (j, c) => A[j][N + c] / A[j][j], out = []; for (let c = 0; c < 3; c++) out.push(new THREE.Vector4(K(0, c), K(1, c), K(2, c), K(3, c))); for (let c = 0; c < 3; c++) out.push(new THREE.Vector4(K(4, c), K(5, c), K(6, c), K(7, c))); out.push(new THREE.Vector4(K(8, 0), K(8, 1), K(8, 2), 0));
  let top = 0; for (let i = 0; i < W * H; i++) { const b = row(i); for (let c = 0; c < 3; c++) { let v = 0; for (let j = 0; j < N; j++) v += b[j] * K(j, c); err = Math.max(err, Math.abs(v - px[i * 4 + c])); top = Math.max(top, px[i * 4 + c]); } } console.log(`sky fit: worst ${err.toFixed(4)} of ${top.toFixed(3)}`); return out;
}
