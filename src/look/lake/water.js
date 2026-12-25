// The lake itself: one flat sheet. Its edge comes from a picture of the distance to the shore, so it is smooth at
// every range. It mirrors a small second picture of what stands round it, bent by wind waves, and the sun and the
// moon glitter on it as they do on real water (more waves = a wider path).
import * as THREE from 'three';
import { glslVec, sunDir, moonDir, HAZE_GLSL, P } from '../palette.js';
import { LEVEL } from './plan.js';

export const MIRROR = 8; // the layer of all that the water mirrors
export const BOX = [3990, -13230, 3400];

/** wave slopes (red, green) and slow patches (blue), one tile that repeats without a seam */
function* waves(renderer) {
  const N = 256, d = new Uint8Array(N * N * 4), H = new Float32Array(N * N), B = new Float32Array(N * N); let s = 71; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const wave = new Float64Array(N), add = function* (F, n, lo, hi, pow, ax) { for (let i = 0; i < n; i++) { const k = lo + (hi - lo) * R(), a = (ax ?? 0) + (R() - .5) * (ax == null ? 6.283 : 2.0), kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), l = Math.hypot(kx, ky) || 1, m = Math.pow(l, -pow), ph = R() * 6.283; for (let k = 0; k < N; k++) wave[k] = m * Math.sin(k / N * 6.283185307 + ph); /* the wave repeats: N steps are all it has */ yield; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) F[y * N + x] += wave[kx * x + ky * y & N - 1]; } };
  yield* add(H, 46, 2, 22, 1.25, .7); yield* add(B, 14, 1, 5, 1); yield;
  let big = 0; for (const h of B) big = Math.max(big, Math.abs(h)); const g = []; let sum = 0;
  for (let y = 0; y < N; y++) for (let x = (y & 31 || (yield), 0); x < N; x++) { const a = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], b = H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]; g.push(a, b); sum += a * a + b * b; }
  yield; const k = 1 / Math.sqrt(sum / (N * N)); // the mean square slope is now one: shaders scale it
  for (let i = 0; i < N * N; i++) { if (!(i & 8191)) yield; d[i * 4] = Math.max(0, Math.min(255, 127.5 + g[i * 2] * k * 42)); d[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + g[i * 2 + 1] * k * 42)); d[i * 4 + 2] = 127.5 + B[i] / big * 127; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}

export async function createWater(ctx, run) {
  const { renderer, scene } = ctx, U = ctx.sky.dome.material.uniforms, low = ctx.quality.level === 0;
  const img = await createImageBitmap(await (await fetch((import.meta.env?.BASE_URL ?? '/') + 'tex/core/lake.png')).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const shore = new THREE.Texture(img); shore.flipY = false; shore.format = THREE.RedFormat; shore.generateMipmaps = false; shore.minFilter = shore.magFilter = THREE.LinearFilter; shore.colorSpace = THREE.NoColorSpace; shore.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  const tWave = await run(waves(renderer)), m4 = new THREE.Matrix4(), uniforms = { tShore: { value: shore }, tWave: { value: tWave }, tSky: U.tSky, tNight: U.tNight, tMirror: { value: rt.texture }, mirrorM: { value: m4 }, mirror: { value: 0 }, fov: { value: new THREE.Vector2(1.2, 1.9) }, time: ctx.uniforms.time, night: ctx.uniforms.night, lamps: ctx.uniforms.lamps };
  const mat = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: true, toneMapped: false, fog: false,
    vertexShader: `varying vec3 W; void main() { W = position; gl_Position = projectionMatrix * viewMatrix * vec4( W, 1.0 ); }`,
    fragmentShader: /* glsl */`precision highp float; varying vec3 W; uniform sampler2D tShore, tWave, tSky, tNight, tMirror; uniform mat4 mirrorM; uniform float mirror, time, lamps; uniform vec2 fov;
      ${HAZE_GLSL}
      // how strongly the sun or moon shines back: the share of tiny wave faces that stand just right
      float glint( vec3 v, vec3 l, vec2 s, float s2, float f ) { vec3 h = normalize( l - v ); vec2 q = h.xz / h.y + s; float D = exp( - dot( q, q ) / s2 ) / ( 3.14159 * s2 ); return f * D / ( 4.0 * max( - v.y, 0.035 ) * h.y * h.y * h.y * h.y ); }
      vec3 skyAt( vec3 d ) { vec2 uv = vec2( atan( d.x, - d.z ) / 6.2831853 + 0.5, pow( clamp( ( asin( clamp( d.y, 0.0, 1.0 ) ) + 0.035 ) / 1.605796, 0.0, 1.0 ), 0.625 ) );
        vec3 c = vec3( 0.0 ); if ( night < 1.0 ) c += ( 1.0 - night ) * textureLod( tSky, uv, 0.0 ).rgb; if ( night > 0.0 ) c += night * textureLod( tNight, uv, 0.0 ).rgb;
        return mix( c * mix( vec3( 0.42, 0.52, 0.55 ), vec3( 0.55 ), night ), c, smoothstep( 0.03, 0.13, d.y ) ); }
      void main() {
        float sd = ( texture2D( tShore, ( W.xz - vec2( ${BOX[0].toFixed(1)}, ${BOX[1].toFixed(1)} ) ) / ${BOX[2].toFixed(1)} ).r * 255.0 - 128.0 ) / 4.0; if ( sd > 2.6 ) discard;
        vec3 v = W - cameraPosition; float dist = length( v ); v /= dist;
        // wind: slow patches of ruffled and of smooth water, calmer close to the shore
        vec2 p = W.xz; float patch_ = texture2D( tWave, p / 520.0 + vec2( time * 0.0007, 0.0 ) ).b * 0.6 + texture2D( tWave, p.yx / 190.0 - vec2( 0.0, time * 0.0011 ) ).b * 0.4;
        float open = smoothstep( 1.0, 45.0, - sd ), wind = mix( 0.30, 1.0, smoothstep( 0.40, 0.66, patch_ ) ) * mix( 0.55, 1.0, open );
        vec2 a = texture2D( tWave, p / 11.0 + vec2( 0.031, 0.022 ) * time ).rg - 0.5, b = texture2D( tWave, mat2( 0.8, 0.6, -0.6, 0.8 ) * p / 4.3 - vec2( 0.045, -0.038 ) * time ).rg - 0.5, c = texture2D( tWave, mat2( 0.28, 0.96, -0.96, 0.28 ) * p / 37.0 + vec2( 0.012, -0.009 ) * time ).rg - 0.5;
        vec2 s = ( a * 0.115 + b * vec2( 0.09 ) + c * 0.05 ) * wind;
        // what the picture of the waves can no longer show at a distance still widens the shine
        float seen = 1.0 - smoothstep( 20.0, 320.0, dist ), s2 = wind * wind * mix( 0.0088, 0.0030, seen ) + 0.0008;
        float cosv = max( - v.y, 0.0 ), F = 0.02 + 0.98 * pow( 1.0 - max( dot( normalize( vec3( - s.x, 1.0, - s.y ) ), - v ), 0.0 ), 5.0 ); F = mix( F, F * 0.82, wind );
        // the mirrored view, tilted by the wave under the eye
        vec2 dir = normalize( v.xz ); float along = dot( s, dir ), across = dot( s, vec2( - dir.y, dir.x ) ), e = asin( cosv ), up = abs( e + 2.0 * along ) + sqrt( s2 ) * 1.25 * smoothstep( 15.0, 160.0, dist ), side = - 2.0 * across * ( up + 0.02 ); // from far away only the wave faces that lean towards the eye are seen, so the water mirrors a higher, bluer sky
        float ca = cos( side ), sa = sin( side ); vec2 d2 = mat2( ca, sa, - sa, ca ) * dir; vec3 r = vec3( d2.x * cos( up ), sin( up ), d2.y * cos( up ) ), ref = skyAt( r );
        if ( mirror > 0.0 ) { vec4 q = mirrorM * vec4( W, 1.0 ); vec2 uv = q.xy / q.w, off = vec2( side / fov.y, ( up - e ) / fov.x ), blur = vec2( 0.0, sqrt( s2 ) * 1.5 / fov.x );
          float lod = clamp( log2( 1.0 + blur.y * 90.0 ), 0.0, 3.2 ), j = ( texture2D( tWave, p / 2.1 + time * 0.05 ).b - 0.5 ) * 0.9; vec3 m = vec3( 0.0 ); vec2 lo = vec2( 0.002 ), hi = vec2( 0.998 );
          for ( int i = 0; i < 5; i ++ ) m += textureLod( tMirror, clamp( uv + off + blur * ( float( i ) - 2.0 + j ) * 0.8, lo, hi ), lod ).rgb * ( i == 2 ? 0.3 : i == 1 || i == 3 ? 0.22 : 0.13 );
          vec2 ed = abs( uv - 0.5 ); ref = mix( ref, m, mirror * ( 1.0 - smoothstep( 0.52, 0.62, max( ed.x, ed.y ) ) ) ); }
        // away from the sun the water keeps the blue of the high sky and does not melt into the cream of the horizon
        float face = clamp( dot( dir, normalize( ${glslVec(sunDir)}.xz ) ) * 0.5 + 0.5, 0.0, 1.0 ); ref *= mix( mix( vec3( 0.50, 0.70, 0.90 ), vec3( 1.0 ), smoothstep( 0.35, 0.95, face ) ), vec3( 1.0 ), night );
        // the body of the water: deep green blue, sand and weed shining through at the edge
        float depth = max( - sd * 0.13 + 0.18, 0.0 ); vec3 light = mix( vec3( 1.0, 0.86, 0.72 ), vec3( 0.050, 0.075, 0.125 ), night );
        vec3 deep = vec3( 0.010, 0.070, 0.088 ) * light, sand = vec3( 0.115, 0.105, 0.052 ) * light, body = mix( deep, sand, exp( - depth * 1.5 ) );
        vec3 col = mix( body, ref, F );
        vec3 S = ${glslVec(sunDir)}, M = ${glslVec(moonDir)}; float f0 = 0.02 + 0.98 * pow( 1.0 - max( dot( - v, normalize( S - v ) ), 0.0 ), 5.0 ), f1 = 0.02 + 0.98 * pow( 1.0 - max( dot( - v, normalize( M - v ) ), 0.0 ), 5.0 );
        if ( night < 1.0 ) { float g = glint( v, S, s, s2, f0 ); col += vec3( 1.0, 0.60, 0.26 ) * ( 1.0 - night ) * 6.5 * g / ( 1.0 + g * 1.4 );
          vec2 tw = texture2D( tWave, p / 1.9 + vec2( 0.11, -0.08 ) * time ).rg - 0.5; col += vec3( 1.0, 0.74, 0.42 ) * ( 1.0 - night ) * 9.0 * smoothstep( 0.20, 0.42, tw.x * 0.8 + tw.y * 0.6 ) * smoothstep( 0.02, 0.5, g ) * seen; }
        if ( night > 0.0 ) { float g = glint( v, M, s, max( s2 * 1.7, 0.0125 ), f1 ); col += vec3( 0.55, 0.70, 1.0 ) * night * 1.15 * g / ( 1.0 + g * 0.75 ); }
        col += night * vec3( 0.0045, 0.0105, 0.0235 ) * clamp( 0.85 + 7.0 * ( s.x * 0.5 - s.y ), 0.15, 2.2 ) * ( 1.0 - F ); // moonlight in the water itself: never a black hole
        // the edge: a thin moving line of light, then a dark wet strip on the bank
        float lap = sd + 0.35 * sin( time * 0.7 + texture2D( tWave, p / 26.0 ).b * 12.0 ); float line = smoothstep( 0.75, 0.0, abs( lap + 0.35 ) ) * ( 1.0 - smoothstep( 60.0, 200.0, dist ) ); col += light * vec3( 0.20, 0.17, 0.13 ) * line * 0.55;
        float wet = smoothstep( 0.25, 0.75, lap ), alpha = mix( smoothstep( 0.55, -2.6, sd ) * 0.55 + 0.45, 0.42 * smoothstep( 2.5, 0.8, sd ), wet ); alpha = mix( alpha, max( alpha, F * 0.9 ), 1.0 - wet ); col = mix( col, vec3( 0.022, 0.018, 0.012 ) * light, wet );
        float hz = 1.0 - exp( - pow( dist * ${P.fogDensity.toFixed(6)}, ${P.fogPower.toFixed(3)} ) ); col = mix( col, hazeColor( normalize( vec3( v.x, 0.0, v.z ) ) ), hz * 0.55 );
        gl_FragColor = vec4( col, alpha ); }` });
  const [bx, bz, bs] = BOX, sheet = new THREE.Mesh(new THREE.PlaneGeometry(bs, bs, 24, 24).rotateX(-Math.PI / 2).translate(bx + bs / 2, LEVEL, bz + bs / 2), mat);
  sheet.name = 'water'; sheet.frustumCulled = false; sheet.userData.background = true; sheet.renderOrder = 5; scene.updateMatrixWorld();

  // ---- the mirrored picture ----
  const eye = new THREE.PerspectiveCamera(); eye.layers.set(MIRROR); const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), pos = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(), rot = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), qv = new THREE.Vector4(); let tick = 0;
  for (const l of [ctx.sunRig.near, ctx.sunRig.far]) l.layers.enable(MIRROR); // light 2 of the sun stays as it is: shaders count two lights
  return {
    sheet, uniforms, rt, eye,
    /** strength 0..1; every = draw the mirrored picture on each n-th frame */
    reflect(camera, strength, every = 1) {
      uniforms.mirror.value = low ? 0 : strength; if (low || strength <= 0 || tick++ % every) return;
      const h = Math.max(8, Math.round(ctx.post.h * .5)), w = Math.max(8, Math.round(ctx.post.w * .5)); if ((rt.width !== w || rt.height !== h) && (rt.width < 8 || ctx.post.want === ctx.post.scale)) rt.setSize(w, h); // not in each picture while the size of the main picture glides
      pos.setFromMatrixPosition(camera.matrixWorld); if (pos.y < LEVEL + .1) return; rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot); up.set(0, 1, 0).applyMatrix4(rot); look.y = -look.y; up.y = -up.y; pos.y = 2 * LEVEL - pos.y;
      eye.position.copy(pos); eye.up.set(-up.x, -up.y, -up.z); eye.lookAt(look.add(pos)); eye.near = camera.near; eye.far = camera.far; eye.updateMatrixWorld(); eye.projectionMatrix.copy(camera.projectionMatrix); eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
      m4.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); uniforms.fov.value.set(2 * Math.atan(1 / camera.projectionMatrix.elements[5]), 2 * Math.atan(1 / camera.projectionMatrix.elements[0]));
      // nothing under the water may show: tilt the near plane onto the surface
      plane.normal.set(0, 1, 0); plane.constant = -(LEVEL - .02); plane.applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const p = eye.projectionMatrix, E = p.elements;
      qv.set((Math.sign(clip.x) + E[8]) / E[0], (Math.sign(clip.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); clip.multiplyScalar(2 / clip.dot(qv)); E[2] = clip.x; E[6] = clip.y; E[10] = clip.z + 1; E[14] = clip.w; eye.projectionMatrixInverse.copy(p).invert();
      const old = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto; return true;
    },
  };
}
