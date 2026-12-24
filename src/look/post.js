// The last step of every frame: soft glow, film curve, colour grade, sharpening. The 3D picture is
// drawn into its own buffer, so its resolution can change from one frame to the next without a hitch.
import * as THREE from 'three';

const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });

export class Post {
  constructor(renderer, quality) {
    this.r = renderer; this.q = quality; this.scale = 1; this.w = 0; this.h = 0;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    const small = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...small, depthBuffer: true, samples: quality.msaa });
    this.mips = []; for (let i = 0; i < 5; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, small));
    const u = v => ({ value: v });
    this.down = mat(/* glsl */`uniform sampler2D t; uniform vec2 px, lim; uniform float first;
      vec3 g( vec2 o ) { vec3 c = textureLod( t, min( vUv * lim + o * px, lim - px ), 0.0 ).rgb; return min( c, vec3( 12.0 ) ); }
      void main() { vec3 c = ( g( vec2( -1.0 ) ) + g( vec2( 1.0, -1.0 ) ) + g( vec2( -1.0, 1.0 ) ) + g( vec2( 1.0 ) ) ) * 0.25;
        if ( first > 0.5 ) { float l = max( c.r, max( c.g, c.b ) ); c *= smoothstep( 0.75, 2.4, l ) * 0.9 + 0.035; }
        gl_FragColor = vec4( c, 1.0 ); }`, { t: u(null), px: u(new THREE.Vector2()), lim: u(new THREE.Vector2(1, 1)), first: u(0) });
    this.up = mat(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float k;
      vec3 g( float x, float y ) { return texture2D( t, vUv + vec2( x, y ) * px ).rgb; }
      void main() { gl_FragColor = vec4( ( g( -1.0, 0.0 ) + g( 1.0, 0.0 ) + g( 0.0, 1.0 ) + g( 0.0, -1.0 ) + 2.0 * ( g( -0.5, 0.5 ) + g( 0.5, 0.5 ) + g( -0.5, -0.5 ) + g( 0.5, -0.5 ) ) ) / 12.0 * k, 1.0 ); }`, { t: u(null), px: u(new THREE.Vector2()), k: u(1) });
    this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.final = mat(/* glsl */`uniform sampler2D t, tGlow; uniform vec2 px, lim; uniform float glow, sharp, fade, time, aspect;
      vec3 at( vec2 o ) { return textureLod( t, min( vUv * lim + o * px, lim - px * 0.5 ), 0.0 ).rgb; }
      vec3 film( vec3 c ) { // ACES film curve (Hill fit): the deep, warm contrast of the Godot picture
        c = mat3( 0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777 ) * c;
        c = ( c * ( c + 0.0245786 ) - 0.000090537 ) / ( c * ( 0.983729 * c + 0.4329510 ) + 0.238081 );
        return clamp( mat3( 1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602 ) * c, 0.0, 1.0 ); }
      float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
      void main() {
        vec3 c = at( vec2( 0.0 ) );
        if ( sharp > 0.0 ) { // bring back the edge a lower resolution loses, without halos
          vec3 a = at( vec2( 0.0, -1.0 ) ), b = at( vec2( 0.0, 1.0 ) ), l = at( vec2( -1.0, 0.0 ) ), r = at( vec2( 1.0, 0.0 ) );
          vec3 mn = min( c, min( min( a, b ), min( l, r ) ) ), mx = max( c, max( max( a, b ), max( l, r ) ) );
          c = clamp( c + ( c * 4.0 - a - b - l - r ) * 0.25 * sharp, mn, mx );
        }
        c += texture2D( tGlow, vUv ).rgb * glow;
        c = film( c * 1.18 );
        c = mix( c / 12.92 * 12.92 * 12.92, 1.055 * pow( max( c, 0.0 ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
        // grade: shade is lifted towards a cool blue-grey and never reaches black; lights lean to cream
        float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        float toe = 1.0 - smoothstep( 0.0, 0.34, l ); c += vec3( 0.040, 0.047, 0.066 ) * toe * toe;
        c *= mix( vec3( 0.955, 0.985, 1.035 ), vec3( 1.035, 1.0, 0.945 ), smoothstep( 0.08, 0.62, l ) );
        c = mix( vec3( l ), c, 1.10 );
        c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.16 );
        vec2 p = ( vUv - 0.5 ) * vec2( 1.0, 0.82 ); c *= 1.0 - 0.20 * smoothstep( 0.5, 1.08, length( p ) * 2.0 );
        c += ( hash( gl_FragCoord.xy + time ) - 0.5 ) / 200.0;
        gl_FragColor = vec4( c * fade, 1.0 ); }`, { t: u(null), tGlow: u(null), px: u(new THREE.Vector2()), lim: u(new THREE.Vector2(1, 1)), glow: u(0.55), sharp: u(0.3), fade: u(1), time: u(0), aspect: u(1.7) });
  }
  /** full = the biggest size the 3D picture may have; scale (0..1) then uses part of it. */
  resize(w, h, samples = this.q.msaa) {
    this.w = Math.max(8, Math.round(w)); this.h = Math.max(8, Math.round(h));
    if (this.main.samples !== samples) { this.main.dispose(); this.main.samples = samples; }
    this.main.setSize(this.w, this.h); this.setScale(this.scale);
    let mw = this.w, mh = this.h; for (const m of this.mips) { mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1); m.setSize(mw, mh); }
  }
  setScale(s) { this.scale = s; this.vw = Math.max(8, Math.round(this.w * s)); this.vh = Math.max(8, Math.round(this.h * s)); this.main.viewport.set(0, 0, this.vw, this.vh); this.main.scissor.set(0, 0, this.vw, this.vh); this.main.scissorTest = s < 1; }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.quad, this.cam); }
  render(scene, camera) {
    const r = this.r, ac = r.autoClear;
    r.setRenderTarget(this.main); r.clear(true, true, true); r.autoClear = false; r.render(scene, camera);
    const info = { calls: r.info.render.calls, triangles: r.info.render.triangles };
    const sm = r.shadowMap.enabled; r.shadowMap.enabled = false;
    const d = this.down.uniforms, lim = [this.vw / this.w, this.vh / this.h];
    if (this.q.glow) {
      let src = this.main.texture, sw = this.w, sh = this.h;
      this.mips.forEach((m, i) => { d.t.value = src; d.px.value.set(0.5 / sw, 0.5 / sh); d.lim.value.set(i ? 1 : lim[0], i ? 1 : lim[1]); d.first.value = i ? 0 : 1; if (i) d.px.value.multiplyScalar(1); this.pass(this.down, m); src = m.texture; sw = m.width; sh = m.height; });
      const up = this.up.uniforms, w = [0.55, 0.8, 0.95, 1.05];
      for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; up.t.value = m.texture; up.px.value.set(1 / m.width, 1 / m.height); up.k.value = w[i - 1]; this.pass(this.up, this.mips[i - 1]); }
    }
    const f = this.final.uniforms; f.t.value = this.main.texture; f.tGlow.value = this.mips[0].texture; f.glow.value = this.q.glow ? 0.34 : 0; f.px.value.set(1 / this.w, 1 / this.h); f.lim.value.set(...lim); f.time.value = (f.time.value + 1.37) % 61;
    this.pass(this.final, null); r.autoClear = ac; r.shadowMap.enabled = sm;
    return info;
  }
}
