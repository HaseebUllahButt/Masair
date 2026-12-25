// The last step of every frame: soft glow, film curve, colour grade, sharpening. The 3D picture is
// drawn into its own buffer, so its resolution can follow the measured frame time.
import * as THREE from 'three';
import { Shafts } from './shafts.js';
import { Gloss } from './gloss.js';
import { FILM_GLSL } from './film.js';
import { shared } from './shared.js';
import { isPhone } from '../core/quality.js';

const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });

export class Post {
  constructor(renderer, quality, sunRig) {
    this.r = renderer; this.q = quality; this.scale = 1; this.w = 0; this.h = 0;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    const small = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...small, depthBuffer: true, samples: quality.msaa });
    if (quality.shafts) { this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.rays = new THREE.WebGLRenderTarget(4, 4, small); this.shafts = new Shafts(sunRig, quality.shafts); this.gloss = new Gloss(quality.shafts + 2); this.rays2 = new THREE.WebGLRenderTarget(4, 4, small); }
    this.night = 0;
    this.mips = []; for (let i = 0; i < 5; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, small));
    const u = v => ({ value: v });
    this.down = mat(/* glsl */`uniform sampler2D t; uniform vec2 px, lim; uniform float first, dark;
      vec3 g( vec2 o ) { vec3 c = textureLod( t, min( vUv * lim + o * px, lim - px ), 0.0 ).rgb; return min( c, vec3( 12.0 ) ); }
      void main() { vec3 c = ( g( vec2( -1.0 ) ) + g( vec2( 1.0, -1.0 ) ) + g( vec2( -1.0, 1.0 ) ) + g( vec2( 1.0 ) ) ) * 0.25;
        if ( first > 0.5 ) { float l = max( c.r, max( c.g, c.b ) ); c *= smoothstep( mix( 0.9, 0.35, dark ), mix( 2.6, 1.6, dark ), l ) * 0.8 + 0.03; }
        gl_FragColor = vec4( c, 1.0 ); }`, { t: u(null), px: u(new THREE.Vector2()), lim: u(new THREE.Vector2(1, 1)), first: u(0), dark: u(0) });
    this.up = mat(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float k;
      vec3 g( float x, float y ) { return texture2D( t, vUv + vec2( x, y ) * px ).rgb; }
      void main() { gl_FragColor = vec4( ( g( -1.0, 0.0 ) + g( 1.0, 0.0 ) + g( 0.0, 1.0 ) + g( 0.0, -1.0 ) + 2.0 * ( g( -0.5, 0.5 ) + g( 0.5, 0.5 ) + g( -0.5, -0.5 ) + g( 0.5, -0.5 ) ) ) / 12.0 * k, 1.0 ); }`, { t: u(null), px: u(new THREE.Vector2()), k: u(1) });
    this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.ldr = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    // edge smoothing on the finished picture (after FXAA 3.11 by T. Lottes): far cheaper here than hardware samples
    this.edges = mat(/* glsl */`uniform sampler2D t; uniform vec2 px;
      float L( vec3 c ) { return dot( c, vec3( 0.299, 0.587, 0.114 ) ); }
      float at( vec2 p ) { return L( textureLod( t, p, 0.0 ).rgb ); }
      void main() {
        vec3 cM = textureLod( t, vUv, 0.0 ).rgb; float M = L( cM ), N = at( vUv + vec2( 0.0, px.y ) ), S = at( vUv - vec2( 0.0, px.y ) ), E = at( vUv + vec2( px.x, 0.0 ) ), W = at( vUv - vec2( px.x, 0.0 ) );
        float hi = max( M, max( max( N, S ), max( E, W ) ) ), lo = min( M, min( min( N, S ), min( E, W ) ) ), rg = hi - lo;
        if ( rg < max( 0.040, hi * 0.115 ) ) { gl_FragColor = vec4( cM, 1.0 ); return; }
        float NE = at( vUv + px ), NW = at( vUv + vec2( -px.x, px.y ) ), SE = at( vUv + vec2( px.x, -px.y ) ), SW = at( vUv - px );
        float eH = abs( NW + SW - 2.0 * W ) + 2.0 * abs( N + S - 2.0 * M ) + abs( NE + SE - 2.0 * E ), eV = abs( NW + NE - 2.0 * N ) + 2.0 * abs( W + E - 2.0 * M ) + abs( SW + SE - 2.0 * S ); bool hz = eH >= eV;
        float l1 = hz ? S : W, l2 = hz ? N : E, g1 = abs( l1 - M ), g2 = abs( l2 - M ); bool one = g1 >= g2; float st = ( hz ? px.y : px.x ) * ( one ? -1.0 : 1.0 ), av = 0.5 * ( ( one ? l1 : l2 ) + M ), gs = 0.25 * max( g1, g2 );
        vec2 p = vUv + ( hz ? vec2( 0.0, st * 0.5 ) : vec2( st * 0.5, 0.0 ) ), o = hz ? vec2( px.x, 0.0 ) : vec2( 0.0, px.y ), a = p - o, b = p + o; float da = at( a ) - av, db = at( b ) - av; bool ra = abs( da ) >= gs, rb = abs( db ) >= gs;
        float k = 1.0; for ( int i = 0; i < 7; i ++ ) { if ( ra && rb ) break; k = i < 3 ? 1.5 : i < 5 ? 2.0 : 5.0; if ( ! ra ) { a -= o * k; da = at( a ) - av; ra = abs( da ) >= gs; } if ( ! rb ) { b += o * k; db = at( b ) - av; rb = abs( db ) >= gs; } }
        float A = hz ? vUv.x - a.x : vUv.y - a.y, B = hz ? b.x - vUv.x : b.y - vUv.y, dn = min( A, B ); bool ok = ( A < B ? da : db ) < 0.0 != M - av < 0.0; float off = ok ? 0.5 - dn / ( A + B ) : 0.0;
        float sub = clamp( abs( ( 2.0 * ( N + S + E + W ) + NE + NW + SE + SW ) / 12.0 - M ) / rg, 0.0, 1.0 ); sub = sub * sub * ( 3.0 - 2.0 * sub ); off = max( off, sub * sub * 0.55 );
        gl_FragColor = vec4( textureLod( t, vUv + ( hz ? vec2( 0.0, off * st ) : vec2( off * st, 0.0 ) ), 0.0 ).rgb, 1.0 ); }`, { t: u(null), px: u(new THREE.Vector2()) });
    this.final = mat(/* glsl */`uniform sampler2D t, tGlow, tRays; uniform vec2 px, lim, rpx; uniform float glow, sharp, fade, time, aspect, dark, eye;
      vec3 at( vec2 o ) { return textureLod( t, min( vUv * lim + o * px, lim - px * 0.5 ), 0.0 ).rgb; }
      ${FILM_GLSL}
      float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
      void main() {
        vec3 c = at( vec2( 0.0 ) );
        if ( sharp > 0.0 ) { // bring back the edge a lower resolution loses, without halos
          vec3 a = at( vec2( 0.0, -1.0 ) ), b = at( vec2( 0.0, 1.0 ) ), l = at( vec2( -1.0, 0.0 ) ), r = at( vec2( 1.0, 0.0 ) );
          vec3 mn = min( c, min( min( a, b ), min( l, r ) ) ), mx = max( c, max( max( a, b ), max( l, r ) ) );
          c = clamp( c + ( c * 4.0 - a - b - l - r ) * 0.25 * sharp, mn, mx );
        }
        if ( rpx.x > 0.0 ) c += ( textureLod( tRays, vUv + rpx * vec2( -1.0 ), 0.0 ).rgb + textureLod( tRays, vUv + rpx * vec2( 1.0, -1.0 ), 0.0 ).rgb + textureLod( tRays, vUv + rpx * vec2( -1.0, 1.0 ), 0.0 ).rgb + textureLod( tRays, vUv + rpx, 0.0 ).rgb ) * 0.25;
        c += texture2D( tGlow, vUv ).rgb * glow;
        c = film( c * mix( 1.25, 1.65, dark ) * eye ) * corners( vUv );
        c += ( hash( gl_FragCoord.xy + time ) - 0.5 ) / 200.0;
        gl_FragColor = vec4( c * fade, 1.0 ); }`, { t: u(null), tGlow: u(null), tRays: u(null), rpx: u(new THREE.Vector2()), px: u(new THREE.Vector2()), lim: u(new THREE.Vector2(1, 1)), glow: u(0.55), sharp: u(0.3), fade: u(1), time: u(0), aspect: u(1.7), dark: u(0), eye: shared.eye });
  }
  /** w, h = the biggest size the 3D picture may have; scale (0..1) makes it smaller when frames are late */
  resize(w, h, samples = this.q.msaa) {
    this.full = [w, h]; this.w = Math.max(8, Math.round(w * this.scale)); this.h = Math.max(8, Math.round(h * this.scale));
    if (this.main.samples !== samples) { this.main.dispose(); this.main.samples = samples; }
    this.main.setSize(this.w, this.h); this.ldr.setSize(this.w, this.h); this.vw = this.w; this.vh = this.h;
    let mw = this.w, mh = this.h; for (const m of this.mips) { mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1); m.setSize(mw, mh); }
    this.rays2?.setSize(Math.max(8, this.w >> 2), Math.max(8, this.h >> 2)); this.rays?.setSize(Math.max(8, this.w >> 2), Math.max(8, this.h >> 2));
  }
  setScale(s) { this.scale = s; if (this.full) this.resize(...this.full, this.main.samples); }
  glide(s) { this.setScale(s); }
  /** gives the memory of the big pictures back while the page is hidden; three.js makes them again at the next frame */
  sleep(on) { if (on) for (const t of [this.main, this.ldr, this.rays, this.rays2, ...this.mips]) t?.dispose(); }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.quad, this.cam); }
  render(scene, camera) {
    const r = this.r, ac = r.autoClear;
    r.setRenderTarget(this.main); r.clear(true, true, true); r.autoClear = false; r.render(scene, camera);
    const info = { calls: r.info.render.calls, triangles: r.info.render.triangles };
    const sm = r.shadowMap.enabled; r.shadowMap.enabled = false;
    const n = this.night, d = this.down.uniforms; d.dark.value = this.final.uniforms.dark.value = n; const lim = [this.vw / this.w, this.vh / this.h];
    let wet = false; if (this.q.glow) {
      let src = this.main.texture, sw = this.w, sh = this.h;
      this.mips.forEach((m, i) => { d.t.value = src; d.px.value.set(0.5 / sw, 0.5 / sh); d.lim.value.set(i ? 1 : lim[0], i ? 1 : lim[1]); d.first.value = i ? 0 : 1; if (i) d.px.value.multiplyScalar(1); this.pass(this.down, m); src = m.texture; sw = m.width; sh = m.height; });
      if (n > 0.02 && this.gloss?.ready(camera, this.main.depthTexture, this.mips[2].texture, this.rays.width, this.rays.height, n)) { this.pass(this.gloss.mat, this.rays2); this.gloss.blur.uniforms.t.value = this.rays2.texture; this.pass(this.gloss.blur, this.rays); wet = true; }
      const up = this.up.uniforms, w = [0.55, 0.8, 0.95, 1.05];
      for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; up.t.value = m.texture; up.px.value.set(1 / m.width, 1 / m.height); up.k.value = w[i - 1]; this.pass(this.up, this.mips[i - 1]); }
    }
    const f = this.final.uniforms, rays = wet || n < 0.5 && this.shafts?.ready(camera, this.main.depthTexture, Math.max(0, 1 - n * 2)); if (rays && !wet) this.pass(this.shafts.mat, this.rays);
    f.tRays.value = this.rays?.texture ?? null; if (rays) f.rpx.value.set(1 / this.rays.width, 1 / this.rays.height); else f.rpx.value.set(0, 0);
    f.t.value = this.main.texture; f.tGlow.value = this.mips[0].texture; f.glow.value = this.q.glow ? 0.34 + 0.20 * n : 0; f.px.value.set(1 / this.w, 1 / this.h); f.lim.value.set(...lim); f.time.value = (f.time.value + 1.37) % 61;
    if (this.main.samples > 0) this.pass(this.final, null);
    else { this.pass(this.final, this.ldr); this.edges.uniforms.t.value = this.ldr.texture; this.edges.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.edges, null); } r.autoClear = ac; r.shadowMap.enabled = sm;
    return info;
  }
}

/**
 * The short way for phones: one pass, straight to the screen. Their graphics chips paint the picture in small
 * tiles and are slow at putting whole pictures away and reading them back, so there is no second picture here.
 * Edges are smoothed by the chip itself, the materials finish their own colours (film.js), and the browser
 * enlarges the picture smoothly. When frames are late, it is painted in fewer dots.
 */
export class Direct {
  constructor(renderer, quality) { this.r = renderer; this.q = quality; this.scale = this.want = 1; this.room = isPhone() ? 0 : 1; this.night = 0; this.final = { uniforms: { fade: shared.veil } }; this.w = this.h = this.vw = this.vh = 8; }
  /** The canvas has room for the full size (on a phone: for the size at hand, memory is short there). A smaller picture uses a
   *  corner of it, and the page stretches that corner over the screen. So a new size needs no new canvas: that stopped the ride for 60 ms or more */
  resize(w, h) {
    this.full = [w, h]; if (this.scale > this.room) this.room = Math.max(this.scale, this.want); const W = Math.max(8, Math.round(w * this.room)), H = Math.max(8, Math.round(h * this.room)), r = this.r, a = Math.max(8, Math.round(w * this.scale)), b = Math.max(8, Math.round(h * this.scale));
    if (W !== this.W || H !== this.H) { this.W = W; this.H = H; r.setPixelRatio(1); r.setSize(W, H, false); this.w = 0; } if (a === this.w && b === this.h) return;
    this.w = this.vw = a; this.h = this.vh = b; const less = a < W || b < H, look = r.domElement.style; r.setViewport(0, 0, a, b); r.setScissor(0, 0, a, b); r.setScissorTest(less);
    look.transformOrigin = '0 100%'; look.transform = less ? `scale(${W / (a - 0.5)}, ${H / (b - 0.5)})` : ''; // half a dot stays outside: beside it is nothing to mix with
  }
  setScale(s) { this.scale = this.want = s; if (this.full) this.resize(...this.full); }
  /** the same without a jump: some 0.2 in a second */
  glide(s) { this.want = s; }
  sleep(on) { if (on) { this.w = this.h = this.W = 0; this.r.setSize(8, 8, false); } else if (this.full) this.resize(...this.full); }
  render(scene, camera) {
    if (this.want !== this.scale) { const d = this.want - this.scale; this.scale = Math.abs(d) < 0.0035 ? this.want : this.scale + Math.sign(d) * 0.0035; this.resize(...this.full); }
    const r = this.r, L = shared.lens.value; L.set(1 / this.w, 1 / this.h, (1.25 + 0.4 * this.night) * shared.eye.value, 1); r.setRenderTarget(null); r.render(scene, camera); L.w = 0;
    return { calls: r.info.render.calls, triangles: r.info.render.triangles };
  }
}
