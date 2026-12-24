// The rider: brown leather jacket and gloves, jeans, a cream open-face helmet. In first person only the
// gloves and the ends of the sleeves are drawn.
import * as THREE from 'three';
import { V, loft, sweep, lathe, place, assemble } from './shapes.js';

function looks(mats) {
  const M = (color, r, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, ...o }), n = mats.tex, two = new THREE.Vector2(0.7, 0.7);
  const leather = (c, r, k) => { const m = M(c, r); m.onBeforeCompile = s => { s.uniforms.tNR = { value: n }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNR; varying vec2 vLU;').replace('#include <normal_fragment_maps>', `{ vec3 g = texture2D( tNR, vLU * ${k.toFixed(1)} ).rgb; normal = normalize( normal + vec3( g.xy * 2.0 - 1.0, 0.0 ) * 0.55 ); }`).replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness * ( 0.75 + 0.5 * texture2D( tNR, vLU * ${k.toFixed(1)} ).b );`); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLU = uv;'); }; return m; };
  void two; return { ...mats, glove: leather(0x5a3420, 0.60, 11), gloveDark: leather(0x33201a, 0.66, 11), jacket: leather(0x3b2318, 0.56, 6), cuff: M(0x241712, 0.7), jeans: M(0x2b3850, 0.9), boot: leather(0x2a1c15, 0.5, 6), helmet: new THREE.MeshPhysicalMaterial({ color: 0xeadfc6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }), visor: new THREE.MeshPhysicalMaterial({ color: 0x1c130c, roughness: 0.05, metalness: 0.3 }), red: M(0xb3261c, 0.45) };
}
/** gloves closed round the grips, in the steering group's space */
export function buildHands(mats, grips) {
  const L = looks(mats), parts = [];
  for (const { s, g0, g1, out } of grips) {
    // axes at the grip: o = along the bar outwards, f = forward, u = up
    const o = out.clone(), f = V(0, 0, -1).addScaledVector(o, o.z).normalize(), u = V().crossVectors(o, f).multiplyScalar(-s).normalize(); if (u.y < 0) u.negate();
    const c0 = g0.clone().addScaledVector(o, 0.020), P = (a, b, c) => c0.clone().addScaledVector(o, a).addScaledVector(f, b).addScaledVector(u, c);
    // four fingers: over the top, down the front, back underneath
    for (let i = 0; i < 4; i++) {
      const a = 0.012 + i * 0.0205, r = [0.0098, 0.0102, 0.0098, 0.0086][i], d = 0.0275, k = i === 3 ? 0.92 : 1; // i = 0 is the pointing finger, nearest the middle of the bike
      parts.push(['glove', sweep([P(a + 0.001, -0.030, 0.026), P(a, -0.006, 0.0325 * k), P(a, 0.017, 0.0265 * k), P(a, d, 0.006), P(a, 0.0245, -0.014), P(a, 0.008, -0.0235)], t => r * (1.10 - 0.18 * t + 0.07 * Math.exp(-(((t - 0.36) / 0.07) ** 2)) + 0.05 * Math.exp(-(((t - 0.66) / 0.07) ** 2))), { nu: 30, nv: 14, bump: (t, w) => -0.035 * Math.exp(-(((t - 0.44) / 0.02) ** 2)) - 0.035 * Math.exp(-(((t - 0.58) / 0.02) ** 2)) + 0.004 * Math.sin(w * 3 + t * 20) })]);
      parts.push(['gloveDark', sweep([P(a, -0.024, 0.0365), P(a, -0.010, 0.0400 * k), P(a, 0.003, 0.0385 * k)], [0.0072, 0.0046].length ? () => [0.0050, 0.0072] : 0.006, { nu: 8, nv: 10 })]); // knuckle pads
    }
    // back of the hand and palm
    parts.push(['glove', sweep([P(0.043, -0.006, 0.0235), P(0.042, -0.030, 0.0205), P(0.039, -0.058, 0.012), P(0.035, -0.086, 0.000), P(0.033, -0.104, -0.008)], t => [0.0150 + 0.004 * Math.sin(t * Math.PI), 0.0455 - 0.0135 * t ** 1.4], { nu: 24, nv: 24, bump: (t, w) => 0.012 * Math.sin(w * 4) * (1 - t) })]);
    parts.push(['glove', sweep([P(0.024, -0.060, -0.004), P(0.004, -0.036, -0.012), P(-0.004, -0.010, -0.0225), P(0.004, 0.012, -0.0245), P(0.014, 0.022, -0.018)], t => 0.0150 - 0.0048 * t, { nu: 22, nv: 14 })]); // thumb
    // strap, cuff, then the sleeve that runs back to the elbow
    const el = V(0.36 * s, 0.045, 0.40), w0 = P(0.033, -0.100, -0.007), dir = el.clone().sub(w0), W = t => w0.clone().addScaledVector(dir, t);
    parts.push(['gloveDark', sweep([P(0.034, -0.092, -0.004), W(0.02), W(0.055)], t => [0.0245 + 0.0035 * t, 0.0305 + 0.003 * t], { nu: 10, nv: 22 })]); parts.push(['cuff', sweep([W(0.045), W(0.062)], [0.031, 0.036].length ? () => [0.0310, 0.0365] : 0.03, { nu: 6, nv: 22 })]);
    parts.push(['jacket', sweep([W(0.058), W(0.2), W(0.5).add(V(0.012 * s, 0.004, 0)), W(1), el.clone().add(V(-0.08 * s, 0.14, 0.12))], t => { const r = 0.0355 + 0.020 * Math.min(1, t * 1.7); return [r, r * 1.04]; }, { nu: 70, nv: 30, bump: (t, w) => 0.028 * Math.sin(t * 46 + Math.sin(w * 2 + 1) * 1.5) * Math.sin(w + t * 5) + 0.018 * Math.sin(t * 90 + w * 2) * Math.max(0, 1 - t * 4) })]);
  }
  return assemble(parts, L);
}
export function buildRider(mats, grips, HEAD) {
  const L = looks(mats), g = new THREE.Group(), parts = [], add = (m, x) => parts.push([m, x]);
  const fold = (n, k) => (t, w) => k * Math.sin(t * n + Math.sin(w * 2) * 1.4) * Math.sin(w + t * 4);
  // body, leaning to the bars
  add('jacket', sweep([[0, 0.90, 0.36], [0, 1.02, 0.31], [0, 1.18, 0.20], [0, 1.32, 0.09], [0, 1.40, 0.02]], t => [0.115 + 0.035 * Math.sin(t * 2.6), 0.155 + 0.060 * t - 0.09 * Math.max(0, t - 0.8) * 4], { nu: 40, nv: 36, bump: fold(26, 0.02) })); add('red', sweep([[0, 1.385, 0.045], [0, 1.44, 0.0]], () => [0.066, 0.074], { nu: 8, nv: 22, bump: fold(18, 0.05) }));
  for (const { s, g1 } of grips) {
    const h = g1.clone().add(HEAD); add('jacket', sweep([[0.165 * s, 1.35, 0.05], [0.235 * s, 1.27, 0.03], [0.30 * s, 1.13, -0.02], [h.x - 0.01 * s, h.y + 0.05, h.z + 0.17], [h.x - 0.045 * s, h.y + 0.004, h.z + 0.085]], t => 0.066 - 0.026 * t, { nu: 44, nv: 24, bump: fold(40, 0.04) }));
    add('jeans', sweep([[0.085 * s, 0.90, 0.34], [0.15 * s, 0.86, 0.16], [0.185 * s, 0.74, -0.08], [0.175 * s, 0.62, -0.03], [0.165 * s, 0.42, 0.16], [0.165 * s, 0.35, 0.22]], t => 0.088 - 0.036 * Math.min(1, t * 1.1), { nu: 48, nv: 24, bump: fold(38, 0.035) }));
    add('boot', sweep([[0.165 * s, 0.47, 0.13], [0.165 * s, 0.37, 0.20], [0.170 * s, 0.335, 0.20], [0.178 * s, 0.325, 0.12], [0.180 * s, 0.322, 0.06]], t => 0.050 - 0.012 * t, { nu: 24, nv: 18 }));
  }
  // head
  add('helmet', loft([[-0.155, 0.02, 1.60, 1.66, 2], [-0.13, 0.085, 1.555, 1.70, 2.1], [-0.05, 0.122, 1.50, 1.735, 2.1], [0.04, 0.126, 1.475, 1.735, 2.1], [0.10, 0.092, 1.50, 1.70, 2], [0.13, 0.02, 1.57, 1.63, 2]], { nu: 30, nv: 36, shape: (x, y, z) => [x, y - 0.02, z - 0.03] })); add('visor', loft([[-0.150, 0.05, 1.555, 1.625, 2.4], [-0.142, 0.092, 1.535, 1.645, 2.4], [-0.09, 0.118, 1.53, 1.65, 2.4], [-0.02, 0.129, 1.54, 1.64, 2.4]], { nu: 14, nv: 30, shape: (x, y, z) => [x, y - 0.02, z - 0.032] })); add('red', loft([[-0.13, 0.012, 1.695, 1.71, 3], [0.0, 0.016, 1.722, 1.742, 3], [0.09, 0.012, 1.68, 1.71, 3]], { nu: 16, nv: 10, shape: (x, y, z) => [x, y - 0.018, z - 0.03] }));
  assemble(parts, L, g); return g;
}
