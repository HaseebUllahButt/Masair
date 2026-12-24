// One golden hour, as numbers. Everything that lights or tints the frame reads from here, so the sky,
// the haze, the hills and the shade always agree.
import * as THREE from 'three';
const DEG = Math.PI / 180;
const c = h => new THREE.Color(h);

// The sun stands low, a little left of the road at Rehmanabad / 6th Road (the road there runs 19 deg
// east of north). It is placed for the picture; the real sun never stands in the north.
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const SUN_AZ = +(q.get('az') ?? 11) * DEG, SUN_EL = +(q.get('el') ?? 13) * DEG;
export const sunDir = new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_AZ) * Math.cos(SUN_EL)).normalize();

export const P = {
  // sky: clear gold round the sun, soft blue overhead, cream over the far side
  zenith: c('#4685bd'), mid: c('#f4b081'), horizon: c('#ffa958'),
  antiZenith: c('#4470a4'), antiMid: c('#a3b8d2'), antiHorizon: c('#fbc48d'),
  cloudLit: c('#ffdcae'), cloudDark: c('#8f9bbb'),
  sun: new THREE.Color(1.0, 0.58, 0.25), // the glow round the sun, linear
  sunLight: new THREE.Color(1.0, 0.61, 0.30), sunPower: 7.8,
  fogSun: c('#f9ab6c'), fogAway: c('#d0c3ba'), fogDensity: 0.00125, fogPower: 1.12, shaft: 0.0072,
  shade: c('#a2a8b4'), // what the shade is pushed towards: cool and clear, not violet
};
export const glslColor = k => { const v = P[k]; return `vec3(${v.r.toFixed(5)}, ${v.g.toFixed(5)}, ${v.b.toFixed(5)})`; };
export const glslVec = v => `vec3(${v.x.toFixed(6)}, ${v.y.toFixed(6)}, ${v.z.toFixed(6)})`;

/** Haze colour towards direction d (unit). Shared by the sky's foot, the hills and every object. */
export const HAZE_GLSL = /* glsl */`
vec3 hazeColor( vec3 d ) {
  float a = clamp( dot( normalize( d.xz + 1e-5 ), normalize( ${glslVec(sunDir)}.xz ) ) * 0.5 + 0.5, 0.0, 1.0 );
  float s = max( dot( d, ${glslVec(sunDir)} ), 0.0 );
  return mix( ${glslColor('fogAway')} * 0.86, ${glslColor('fogSun')} * 0.90, a * a ) + ${glslColor('sun')} * ( 0.22 * pow( s, 12.0 ) );
}`;
