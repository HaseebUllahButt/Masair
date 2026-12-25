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

// the moon stands over the road ahead of a northbound rider, high enough to clear most roofs
const MOON_AZ = -6 * DEG, MOON_EL = 23 * DEG;
export const moonDir = new THREE.Vector3(Math.sin(MOON_AZ) * Math.cos(MOON_EL), Math.sin(MOON_EL), -Math.cos(MOON_AZ) * Math.cos(MOON_EL)).normalize();

export const P = {
  moonLight: new THREE.Color(0.50, 0.66, 1.0), moonPower: 0.55,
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
#ifndef NIGHT_IN
#define NIGHT_IN
#ifdef DAY
const float night = 0.0;
#else
uniform float night;
#endif
#endif
// at night the air is deep blue, with the warm shine of the city low over the roofs
vec3 nightAir( vec3 d ) {
  float low = exp( - max( d.y, 0.0 ) * 5.5 ), m = pow( max( dot( d, ${glslVec(moonDir)} ), 0.0 ), 9.0 );
  return mix( vec3( 0.0085, 0.0170, 0.0480 ), vec3( 0.026, 0.042, 0.090 ), low ) + vec3( 0.105, 0.060, 0.034 ) * exp( - abs( d.y ) * 10.5 ) + vec3( 0.020, 0.028, 0.045 ) * m;
}
vec3 hazeColor( vec3 d ) {
  float a = clamp( dot( normalize( d.xz + 1e-5 ), normalize( ${glslVec(sunDir)}.xz ) ) * 0.5 + 0.5, 0.0, 1.0 );
  float s = max( dot( d, ${glslVec(sunDir)} ), 0.0 ); s *= s; s *= s; // to the power of 12 below
  float s2 = s * s, s4 = s2 * s2, s12 = s4 * s4 * s4;
  vec3 day = mix( ${glslColor('fogAway')} * 0.86, ${glslColor('fogSun')} * 0.90, a * a ) + ${glslColor('sun')} * ( 0.22 * s12 );
  return night > 0.0 ? mix( day, nightAir( d ), night ) : day;
}`;
