// One golden hour, as numbers. Everything that lights or tints the frame reads from here, so the sky,
// the haze, the hills and the shade always agree.
import * as THREE from 'three';
const DEG = Math.PI / 180;
const c = h => new THREE.Color(h);

// The sun stands low, a little left of the road at Rehmanabad / 6th Road (the road there runs 19 deg
// east of north). It is placed for the picture; the real sun never stands in the north.
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const SUN_AZ = +(q.get('az') ?? 11) * DEG, SUN_EL = +(q.get('el') ?? 9.5) * DEG;
export const sunDir = new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_AZ) * Math.cos(SUN_EL)).normalize();

export const P = {
  zenith: c('#363a63'), mid: c('#c9717c'), horizon: c('#ffbf7d'),
  antiZenith: c('#4a5c8c'), antiMid: c('#8f8fb4'), antiHorizon: c('#c9a9ae'),
  ground: c('#3a3430'),
  cloudLit: c('#ffcb90'), cloudDark: c('#5d4467'),
  sun: new THREE.Color(1.0, 0.60, 0.30), // the light the sun gives, linear
  sunLight: new THREE.Color(1.0, 0.665, 0.40), sunPower: 7.2,
  fogSun: c('#f0a878'), fogAway: c('#8f93b6'), fogDensity: 0.00072,
  shade: c('#8e9ab8'), // what the shade is pushed towards: cool and clear, not violet
};
export const glslColor = k => { const v = P[k]; return `vec3(${v.r.toFixed(5)}, ${v.g.toFixed(5)}, ${v.b.toFixed(5)})`; };
export const glslVec = v => `vec3(${v.x.toFixed(6)}, ${v.y.toFixed(6)}, ${v.z.toFixed(6)})`;

/** Haze colour towards direction d (unit). Shared by the sky's foot, the hills and every object. */
export const HAZE_GLSL = /* glsl */`
vec3 hazeColor( vec3 d ) {
  float a = clamp( dot( normalize( d.xz + 1e-5 ), normalize( ${glslVec(sunDir)}.xz ) ) * 0.5 + 0.5, 0.0, 1.0 );
  float s = max( dot( d, ${glslVec(sunDir)} ), 0.0 );
  return mix( ${glslColor('fogAway')}, ${glslColor('fogSun')}, a * a * a ) * ( 0.62 + 0.30 * a ) + ${glslColor('sun')} * ( 0.34 * pow( s, 12.0 ) );
}`;
