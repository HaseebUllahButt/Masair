// Night: the smooth road carries long soft reflections of lamps and shop signs. A quarter size picture
// walks from each spot of ground along the mirrored ray and gathers the bright things that stand there.
import * as THREE from 'three';
const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;

export class Gloss {
  constructor(steps) {
    const u = v => ({ value: v });
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tDepth: u(null), tBright: u(null), vp: u(new THREE.Matrix4()), inv: u(new THREE.Matrix4()), eye: u(new THREE.Vector3()), nf: u(new THREE.Vector2()), px: u(new THREE.Vector2()), k: u(1) },
      fragmentShader: /* glsl */`precision highp float; varying vec2 vUv;
      uniform sampler2D tDepth, tBright; uniform mat4 vp, inv; uniform vec3 eye; uniform vec2 nf, px; uniform float k;
      float lin( float z ) { return nf.x * nf.y / ( nf.y - z * ( nf.y - nf.x ) ); }
      vec3 at( vec2 uv ) { float z = textureLod( tDepth, uv, 0.0 ).r; vec4 w = inv * vec4( vec3( uv, z ) * 2.0 - 1.0, 1.0 ); return w.xyz / w.w; }
      float h12( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float waves( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h12( i ), h12( i + vec2( 1, 0 ) ), f.x ), mix( h12( i + vec2( 0, 1 ) ), h12( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      void main() {
        gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 ); float z0 = textureLod( tDepth, vUv, 0.0 ).r; if ( z0 >= 0.99999 ) return;
        vec3 p = at( vUv ), v = p - eye; float d = length( v ); if ( d > 150.0 || v.y > -0.25 ) return; v /= d;
        vec3 a = at( vUv + vec2( px.x, 0.0 ) ) - p, b = at( vUv - vec2( px.x, 0.0 ) ) - p, c = at( vUv + vec2( 0.0, px.y ) ) - p, e = at( vUv - vec2( 0.0, px.y ) ) - p;
        vec3 n = normalize( cross( dot( a, a ) < dot( b, b ) ? a : -b, dot( c, c ) < dot( e, e ) ? c : -e ) ); if ( n.y < 0.0 ) n = -n; float flat_ = smoothstep( 0.93, 0.985, n.y ); if ( flat_ <= 0.0 ) return;
        vec2 b4 = mod( floor( gl_FragCoord.xy ), 4.0 ); float j = mod( b4.x * 4.0 + mod( b4.x + b4.y * 2.0, 4.0 ) + b4.y * 9.0, 16.0 ) / 16.0;
        // the tiny waves of the asphalt tilt the mirror along the view: that is what draws the lamps out long
        float patch_ = 0.55 + 0.75 * waves( p.xz * 0.55 ); vec3 nn = normalize( vec3( 0.0, 1.0, 0.0 ) + vec3( v.x, 0.0, v.z ) * ( j - 0.5 ) * 0.15 + vec3( v.z, 0.0, -v.x ) * ( waves( p.xz * 7.0 ) - 0.5 ) * 0.022 );
        vec3 r = reflect( v, nn ); if ( r.y < 0.004 ) return; vec3 sum = vec3( 0.0 ); float t = 0.7 + j * 0.5, left = 1.0;
        for ( int i = 0; i < ${steps}; i ++ ) {
          t *= 1.38; vec4 q = vp * vec4( p + r * t, 1.0 ); if ( q.w < 0.1 ) break; vec2 uv = q.xy / q.w * 0.5 + 0.5; if ( uv.y > 1.0 || uv.x < 0.0 || uv.x > 1.0 ) break;
          float zs = lin( textureLod( tDepth, uv, 0.0 ).r ), diff = q.w - zs; // over 0: something stands in front of the ray
          float hit = diff > 0.0 ? smoothstep( t * 0.75 + 2.0, 0.0, diff ) : smoothstep( - t * 0.30 - 0.5, 0.0, diff ); if ( zs > 2000.0 ) hit = 0.30 * smoothstep( 6.0, 45.0, t ); // the moon and the lamps against the sky
          sum += textureLod( tBright, uv, 0.0 ).rgb * hit * left; left *= 1.0 - hit * 0.72;
        }
        float f = 0.05 + 0.95 * pow( 1.0 - max( - v.y, 0.0 ), 5.0 ); gl_FragColor.rgb = min( sum * 2.0 * f * flat_ * patch_ * k, vec3( 6.0 ) );
      }` });
  }
  /** the starting points are spread over 4 x 4 blocks: average exactly one block, and draw it out a little downwards */
  blur = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } },
    fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 box( float o ) { vec3 c = vec3( 0.0 ); for ( int i = 0; i < 2; i ++ ) for ( int j = 0; j < 2; j ++ ) c += textureLod( t, vUv + px * ( vec2( i, j ) * 2.0 - 0.5 + vec2( 0.0, o ) ), 0.0 ).rgb; return c * 0.25; } void main() { gl_FragColor = vec4( box( 0.0 ) * 0.42 + ( box( 4.0 ) + box( - 4.0 ) ) * 0.22 + ( box( 8.0 ) + box( - 8.0 ) ) * 0.07, 1.0 ); }` });
  ready(camera, depth, bright, w, h, k) {
    const u = this.mat.uniforms; u.tDepth.value = depth; u.tBright.value = bright; u.eye.value.setFromMatrixPosition(camera.matrixWorld); u.nf.value.set(camera.near, camera.far); u.px.value.set(1 / w, 1 / h); u.k.value = k;
    this.blur.uniforms.t.value = null; this.blur.uniforms.px.value.set(1 / w, 1 / h);
    u.vp.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.inv.value.copy(u.vp.value).invert(); return !!depth;
  }
}
