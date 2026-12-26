// The sky: a clear golden hour, gold round the sun and soft blue above.
// It is a ready picture (tools/core/sky.mjs paints it), so rich clouds cost nothing. The sun itself is
// drawn live and stays sharp. A small second picture lights the scene.
import * as THREE from 'three';
import { shared } from './shared.js';
import { rest } from '../core/soon.js';
import { send } from '../core/sends.js';
import { picture, points } from '../core/pictures.js';
import { direct, GLOW_GLSL } from './film.js';
import { P, sunDir, moonDir, glslColor, glslVec, HAZE_GLSL } from './palette.js';

// a painted point is saved as sqrt( k x / ( k x + 1 ) ), so that bright and dark parts both have fine steps
const TIMES = { golden: 1, night: 4 };
export const OPEN = /* glsl */`vec3 skyOpen( vec3 e, float k ) { e *= e; return e / ( max( 1.0 - e, 0.01 ) * k ); }
vec3 paintedSky( vec2 at, float grain ) { vec3 k = vec3( 0.0 ); if ( night < 1.0 ) k += ( 1.0 - night ) * skyOpen( textureLod( tSky, at, 0.0 ).rgb + grain, 1.0 ); if ( night > 0.0 ) k += night * skyOpen( textureLod( tNight, at, 0.0 ).rgb + grain, 4.0 ); return k; }`;

// panorama rows are packed towards the horizon: v = 0 at -2 deg, 1 straight up
export const PACK = /* glsl */`const float V0 = -0.035; float elev( float v ) { return V0 + ( 1.5707963 - V0 ) * pow( v, 1.6 ); } float vOf( float e ) { return pow( clamp( ( e - V0 ) / ( 1.5707963 - V0 ), 0.0, 1.0 ), 0.625 ); }`;

export function createSky(renderer, scene, quality, time, first) {
  const from = quality.level >= 2 ? 'core/sky_' : 'low/sky_', gl = renderer.getContext(), skies = { golden: { t: null, job: null, done: false }, night: { t: null, job: null, done: false } }, rooms = {};
  // The place of a light on the card, still empty. The start gives it to the scene at once: which kind of light it is belongs to the name of
  // every shader, so all of them can be made while the pictures are still on their way
  /** room for the light on the card: the same as three.js makes for its own reflections, six sizes from 256 down to 8 */
  const room = id => { if (!rooms[id]) { const { texture: t } = rooms[id] = new THREE.WebGLCubeRenderTarget(256, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: false, type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false }); for (let s = 0; s < 6; s++) t.mipmaps.push({ width: 256 >> s, height: 256 >> s }); t.name = 'PMREM'; t.isPMREMTexture = true; } return rooms[id]; };
  const plain = (kind, tex) => { const { state } = renderer; state.activeTexture(gl.TEXTURE0); state.bindTexture(kind, renderer.properties.get(tex).__webglTexture); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE]]) state.pixelStorei(k, v); };
  /** the painting. During a ride it goes to the card in strips, so that no picture has to wait */
  async function wide(id) {
    const im = await picture(from + id), W = im.width, H = im.height, t = new THREE.FramebufferTexture(W, H); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
    const n = globalThis.__ready ? 16 : 1, h = H / n; for (let y = 0; y < H; y += h) { const part = n > 1 ? await createImageBitmap(im, 0, y, W, h, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : im; await send(renderer, () => { if (!y) renderer.initTexture(t); plain(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, part); }); part.close(); if (n > 1) await rest(16); } im.close(); return t;
  }
  /** the light: six sides of 256 points and five softer steps of them (tools/core/sky.py). core/picture-worker.js reads them: on the page that took a fifth of a second and more */
  async function light(id) {
    const k = TIMES[id], half = Uint16Array.from({ length: 256 }, (_, i) => { const e = (i / 255) ** 2; return THREE.DataUtils.toHalfFloat(e / (Math.max(1 - e, .01) * k)); }), { sides } = await points({ name: 'core/light_' + id, half }), rt = room(id);
    const side = (s, f) => { const n = 256 >> s; plain(gl.TEXTURE_CUBE_MAP, rt.texture); gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, s, 0, 0, n, n, gl.RGBA, gl.HALF_FLOAT, sides ? sides[s * 6 + f] : fitted(id, f, n)); };
    await send(renderer, () => { renderer.initRenderTarget(rt); for (let f = 0; f < 6; f++) side(0, f); }); if (globalThis.__ready) await rest(16); await send(renderer, () => { for (let s = 1; s < 6; s++) for (let f = 0; f < 6; f++) side(s, f); });
  }
  /** one side of the light from the nine numbers, for a browser that hides what a canvas holds */
  const fitted = (id, f, n) => { const list = new Uint16Array(n * n * 4).fill(15360), K = SKY_FIT[id]; for (let i = 0; i < n * n; i++) { const a = (i % n + .5) / n * 2 - 1, b = (Math.floor(i / n) + .5) / n * 2 - 1, v = [[1, -b, -a], [-1, -b, a], [a, 1, b], [a, -1, -b], [a, -b, 1], [-a, -b, -1]][f], l = Math.hypot(...v), [x, y, z] = v.map(q => q / l);
    for (let c = 0; c < 3; c++) list[i * 4 + c] = THREE.DataUtils.toHalfFloat(Math.max(0, K[c][0] * x + K[c][1] * y + K[c][2] * z + K[c][3] + K[c + 3][0] * x * y + K[c + 3][1] * y * z + K[c + 3][2] * z * z + K[c + 3][3] * x * z + K[6][c] * (x * x - y * y))); } return list; };
  /** the pictures of one time of day. The other one comes during the ride, before it is needed */
  const load = id => { const s = skies[id]; return s.job ??= Promise.all([wide(id), rooms[id]?.full ? null : light(id).then(() => { rooms[id].full = true; })]).then(([t]) => { s.t = t; s.done = true; show(); }); };
  const get = id => { const s = skies[id]; if (!s.job) load(id).catch(e => { console.warn('sky', e); setTimeout(() => { s.job = null; }, 5000); }); return s.done; }; // no network: it asks again
  const POWER = { golden: 1.28, night: 1.45 }; scene.environmentIntensity = POWER[first];
  const useFit = id => SKY_FIT[id].forEach((v, i) => shared.skyK.value[i].fromArray(v));

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false, uniforms: { tSky: { value: null }, tNight: { value: null }, time, night: shared.night },
    vertexShader: /* glsl */`varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`precision highp float; uniform sampler2D tSky, tNight; uniform float time; varying vec3 vD; ${PACK} ${HAZE_GLSL} ${OPEN} ${direct.on ? GLOW_GLSL : ''}
      void main() { vec3 d = normalize( vD ); 
        // the clouds drift: two looks at the painting, each carried along by the wind and faded out before it stretches
        vec3 c = vec3( 0.0 ); float ph = time / 70.0, grain = ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0; // hides the steps of the saved picture
        vec2 q0 = d.xz / ( max( d.y, 0.0 ) + 0.16 );
        for ( int i = 0; i < 2; i ++ ) { float f = fract( ph + float( i ) * 0.5 ), wgt = 1.0 - abs( f * 2.0 - 1.0 ); vec2 q = q0 + vec2( 0.86, 0.5 ) * ( f - 0.5 ) * 0.17;
          float n = dot( q, q ), A = n + 1.0, B = 0.16 * n, h = ( -B + sqrt( max( B * B - A * ( 0.0256 * n - 1.0 ), 0.0 ) ) ) / A; // height, back from the cloud plane
          vec3 e = d.y > 0.0 ? normalize( vec3( q.x * ( h + 0.16 ), h, q.y * ( h + 0.16 ) ) ) : d;
          vec2 at = vec2( atan( e.x, -e.z ) / 6.2831853 + 0.5, vOf( asin( clamp( e.y, -1.0, 1.0 ) ) ) ); c += wgt * paintedSky( at, grain ); }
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
  const show = () => { U.tSky.value = skies.golden.t; U.tNight.value = skies.night.t; };
  scene.environment = room(first).texture; useFit(first);
  return {
    dome, begun: load(first), ready: id => skies[id].done,
    /** asks for a sky that will be needed; true when it is there */
    prepare: get,
    /** a phone keeps only the sky it shows: the other one is 8 MB and comes back from the store of the browser */
    keep(id) { const o = skies[id === 'night' ? 'golden' : 'night']; if (!o.done) return; o.t.dispose(); o.t = o.job = null; o.done = false; show(); },
    /** f = 0 golden, 1 night: the light from the sky sinks, changes and comes back */
    fade(f) { const id = f > 0.5 ? 'night' : 'golden', e = Math.abs(f * 2 - 1); if (id !== now) { now = id; scene.environment = room(id).texture; useFit(id); } scene.environmentIntensity = POWER[id] * (0.5 + 0.5 * e); },
  };
}

/** The soft light of each sky for a rough surface, as nine numbers for each colour: straight, twisted and square parts of the
 *  direction (chunks.js, skyFit). After a change of a sky tools/core/sky.mjs says the new numbers. */
const SKY_FIT = {
  golden: [[0.02648, 0.10088, -0.06587, 0.3068], [0.01648, 0.136, -0.03385, 0.29538], [0.00882, 0.20724, -0.01869, 0.33318], [0.02502, -0.04893, 0.07818, -0.04643], [0.01799, -0.03485, 0.04472, -0.03193], [0.01235, -0.03149, 0.02213, -0.02121], [0.00666, -0.00176, -0.01185, 0]],
  night: [[0.0001, -0.0014, -0.00454, 0.05446], [-0.00007, 0.01992, -0.00683, 0.05958], [-0.00038, 0.06868, -0.01061, 0.09322], [0.00013, -0.00331, 0.0067, 0.00113], [-0.00002, -0.00501, 0.00743, 0.00057], [-0.0003, -0.00781, 0.00935, -0.00081], [0.00407, 0.0011, -0.00408, 0]],
};
