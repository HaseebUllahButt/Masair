// Paints the two skies of the game and the light that comes from them. The game itself only loads the finished pictures (public/tex/sky):
// to paint them took the graphics driver of a small laptop half a second in each first start. tools/core/sky.mjs runs this and saves them.
import * as THREE from 'three';
import { sunDir, moonDir, glslColor, glslVec, HAZE_GLSL } from '../../src/look/palette.js';
import { PACK } from '../../src/look/sky.js';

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


/** both skies: the painting as numbers (four for each point, rows from the horizon up), the cube of the light with all its softer steps, and its nine-number fit */
export async function paintSkies(renderer, W) {
  const H = W / 4, cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), gl = renderer.getContext();
  const brush = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const paint = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quad, cam); renderer.setRenderTarget(null); };
  const sky = brush(`varying vec2 vUv; ${SKY_GLSL} ${PACK} void main() { float az = ( vUv.x - 0.5 ) * 2.0 * PI, el = elev( vUv.y ); gl_FragColor = vec4( skyAt( vec3( sin( az ) * cos( el ), sin( el ), -cos( az ) * cos( el ) ) ), 1.0 ); }`, { night: { value: 0 }, one: { value: 1 } });
  // what lights the scene: the painted sky, with streets and roofs round the horizon and warm ground below
  const light = brush(/* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D painted; uniform float night; const float PI = 3.14159265359; const vec3 SUN = ${glslVec(sunDir)}; ${PACK}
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
  }`, { painted: { value: null }, night: { value: 0 } }), out = {};
  for (const [id, night] of [['golden', 0], ['night', 1]]) {
    sky.uniforms.night.value = light.uniforms.night.value = night; const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping }); paint(sky, rt);
    const pano = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, pano); light.uniforms.painted.value = rt.texture;
    const flat = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); flat.texture.mapping = THREE.EquirectangularReflectionMapping; paint(light, flat);
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(flat.texture), tex = renderer.properties.get(env.texture).__webglTexture, steps = env.texture.mipmaps.length, cube = [];
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); for (let k = 0; k < steps; k++) for (let f = 0; f < 6; f++) { const n = env.width >> k, px = new Float32Array(n * n * 4); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, tex, k); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('cannot read step ' + k); gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, px); cube.push(px); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); renderer.resetState();
    out[id] = { W, H, pano, size: env.width, steps, cube, fit: fitSky(renderer, env.texture).map(v => v.toArray().map(x => +x.toFixed(5))) }; rt.dispose(); flat.dispose(); env.dispose(); pm.dispose();
  }
  return out;
}

/** the numbers for SKY_FIT in src/look/sky.js (least squares over the picture itself) */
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
