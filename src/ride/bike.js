// The rider's bike: a small 125 cc cafe racer. Copper tank with dark stripes, twin round clocks, low
// bars with round mirrors at the ends. Forward is -Z, the origin is on the ground between the wheels.
import * as THREE from 'three';
import { V, surface, loft, sweep, lathe, place, aim, box, assemble } from './shapes.js';
import { buildRider, buildHands } from './rider.js';

const R = 0.305, AXF = -0.66, AXR = 0.62, HEAD = V(0, 0.985, -0.40), RAKE = 0.44; // wheel radius, axles, steering head

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function dial(max, step, big, unit, red) {
  return canvas(512, 512, (x) => {
    const g = x.createRadialGradient(256, 230, 40, 256, 256, 256); g.addColorStop(0, '#1b2126'); g.addColorStop(1, '#0a0d10'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.textAlign = 'center'; x.textBaseline = 'middle';
    const A = v => Math.PI * (0.75 + 1.5 * v / max);
    if (red) { x.strokeStyle = '#d8331f'; x.lineWidth = 16; x.beginPath(); x.arc(256, 256, 214, A(red), A(max)); x.stroke(); }
    for (let v = 0; v <= max + 1e-6; v += step) { const a = A(v), b = Math.abs(v / big - Math.round(v / big)) < 1e-6, r0 = b ? 186 : 204; x.strokeStyle = '#f3e7cf'; x.lineWidth = b ? 9 : 4; x.beginPath(); x.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); x.lineTo(256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224); x.stroke(); if (b) { x.fillStyle = '#f8ecd4'; x.font = '600 50px sans-serif'; x.fillText(String(Math.round(v)), 256 + Math.cos(a) * 143, 256 + Math.sin(a) * 143); } }
    x.fillStyle = '#c9b48d'; x.font = '500 30px sans-serif'; x.fillText(unit, 256, 356);
  });
}
const DIAL = v => -(-0.75 + 1.5 * v) * Math.PI; // needle angle for 0..1

export function buildBike(ctx) {
  const tex = new THREE.TextureLoader().load((import.meta.env.BASE_URL ?? '/') + 'tex/core/leather_nr.webp'); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(9, 9);
  const M = (color, r, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...o });
  const stripes = canvas(512, 64, (x, w, h) => { x.fillStyle = '#b4633a'; x.fillRect(0, 0, w, h); for (const s of [-1, 1]) { x.fillStyle = '#efe0c2'; x.fillRect(w / 2 + s * 40 - 19, 0, 38, h); x.fillStyle = '#1d1512'; x.fillRect(w / 2 + s * 40 - 14, 0, 28, h); } });
  const mats = {
    paint: new THREE.MeshPhysicalMaterial({ map: stripes, color: 0xffffff, roughness: 0.34, metalness: 0.62, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.25 }),
    copper: new THREE.MeshPhysicalMaterial({ color: 0xb4633a, roughness: 0.34, metalness: 0.62, clearcoat: 1, clearcoatRoughness: 0.05 }),
    chrome: M(0xe4e2de, 0.10, 1, { envMapIntensity: 1.15 }), alloy: M(0xa9a7a2, 0.36, 0.95), dark: M(0x15161a, 0.42, 0.25), rubber: M(0x141416, 0.82), engine: M(0x56585c, 0.5, 0.8), cable: M(0x0e0f11, 0.5), clamp: M(0x2b2a2a, 0.46, 0.7),
    seat: M(0x4a2a1a, 0.62, 0, { roughness: 0.62, bumpMap: null }), lamp: M(0xfff3da, 0.1, 0, { emissive: 0xffd9a0, emissiveIntensity: 2.2 }), tail: M(0x8c0c08, 0.25, 0, { emissive: 0xff2010, emissiveIntensity: 0.9 }), glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.10, depthWrite: false }), tex,
  };
  const root = new THREE.Group(), body = new THREE.Group(), steer = new THREE.Group(); root.name = 'rider bike'; root.add(body, steer); steer.position.copy(HEAD); steer.rotation.order = 'YXZ';
  const parts = [], front = [], add = (m, g) => parts.push([m, g]), fadd = (m, g) => front.push([m, place(g, { p: [-HEAD.x, -HEAD.y, -HEAD.z] })]);

  // ---- tank, seat, tail ----
  add('paint', loft([[-0.345, 0.012, 0.842, 0.868, 2.2], [-0.335, 0.070, 0.800, 0.905, 2.4], [-0.27, 0.118, 0.765, 0.945, 2.5], [-0.17, 0.140, 0.752, 0.962, 2.6], [-0.05, 0.134, 0.752, 0.950, 2.6], [0.06, 0.104, 0.758, 0.914, 2.5], [0.145, 0.082, 0.765, 0.872, 2.4], [0.165, 0.030, 0.79, 0.835, 2.2]], {
    nu: 40, nv: 44, uv: q => [q[0] / 0.44 + 0.5, q[2] * 3],
    shape: (x, y, z) => { const d = Math.exp(-(((z - 0.02) / 0.11) ** 2) - (((y - 0.845) / 0.045) ** 2)); return [x * (1 - 0.20 * d), y, z]; }, // knee dents
  }));
  add('chrome', place(lathe([[0, 0.016], [0.018, 0.016], [0.031, 0.013], [0.034, 0.006], [0.036, -0.012]]), { p: [0, 0.958, -0.135], r: [-0.05, 0, 0] })); add('dark', place(lathe([[0.0365, -0.004], [0.043, -0.002], [0.045, -0.014]]), { p: [0, 0.957, -0.135], r: [-0.05, 0, 0] }));
  const seatShape = (x, y, z) => [x, y + (y > 0.83 ? Math.sin(z * 105) * 0.0022 * Math.max(0, 1 - Math.abs(x) * 7) : 0), z];
  add('seat', loft([[0.13, 0.055, 0.80, 0.835, 2.4], [0.16, 0.088, 0.782, 0.862, 2.6], [0.28, 0.108, 0.775, 0.858, 2.8], [0.42, 0.112, 0.775, 0.866, 2.8], [0.50, 0.108, 0.785, 0.895, 2.6], [0.545, 0.09, 0.80, 0.93, 2.4], [0.56, 0.03, 0.83, 0.91, 2.2]], { nu: 44, nv: 26, shape: seatShape }));
  add('copper', loft([[0.535, 0.09, 0.775, 0.925, 2.4], [0.56, 0.108, 0.772, 0.952, 2.4], [0.64, 0.104, 0.778, 0.945, 2.4], [0.74, 0.078, 0.795, 0.905, 2.3], [0.80, 0.045, 0.815, 0.868, 2.2], [0.815, 0.010, 0.835, 0.848, 2]], { nu: 22, nv: 28 }));
  add('tail', place(lathe([[0, 0.012], [0.022, 0.010], [0.030, 0.004], [0.031, -0.02]], 20), { p: [0, 0.835, 0.815], r: [Math.PI / 2, 0, 0] })); add('chrome', place(new THREE.TorusGeometry(0.031, 0.004, 8, 24), { p: [0, 0.835, 0.812] }));
  // ---- frame, engine, exhaust ----
  const pair = (m, pts, r, o) => { for (const s of [-1, 1]) add(m, sweep(pts.map(p => [p[0] * s, p[1], p[2]]), r, o)); };
  add('dark', sweep([[0, 0.90, -0.40], [0, 0.80, -0.2], [0, 0.78, 0.2]], 0.024)); pair('dark', [[0.02, 0.86, -0.38], [0.055, 0.55, -0.25], [0.07, 0.27, -0.10], [0.085, 0.25, 0.12], [0.08, 0.42, 0.24], [0.07, 0.76, 0.2]], 0.014, { nu: 36 }); pair('dark', [[0.06, 0.765, 0.16], [0.075, 0.765, 0.42], [0.07, 0.785, 0.7]], 0.012); pair('dark', [[0.09, 0.36, 0.2], [0.1, 0.33, 0.4], [0.105, R, AXR]], 0.016);
  for (const s of [-1, 1]) { const a = V(0.125 * s, R + 0.05, 0.56), b = V(0.115 * s, 0.76, 0.47), d = b.clone().sub(a), c = []; for (let i = 0; i <= 60; i++) { const t = i / 60, w = t * 9 * Math.PI * 2, p = a.clone().addScaledVector(d, 0.2 + t * 0.62); c.push([p.x + Math.cos(w) * 0.024, p.y, p.z + Math.sin(w) * 0.024]); } add('copper', sweep(c, 0.0042, { nu: 110, nv: 5 })); add('chrome', sweep([a.toArray(), b.toArray()], 0.011)); }
  add('engine', loft([[-0.17, 0.06, 0.30, 0.44, 3], [-0.14, 0.12, 0.25, 0.49, 3.4], [0.0, 0.135, 0.235, 0.50, 3.6], [0.17, 0.125, 0.25, 0.47, 3.4], [0.20, 0.06, 0.30, 0.42, 3]], { nu: 20, nv: 32 }));
  for (const s of [-1, 1]) { add('alloy', aim(lathe([[0, 0.026], [0.05, 0.026], [0.085, 0.018], [0.094, 0], [0.094, -0.02]]), [0.128 * s, 0.355, -0.035], [s, 0, 0])); add('dark', aim(lathe([[0.02, 0.029], [0.03, 0.030], [0.04, 0.028]]), [0.128 * s, 0.355, -0.035], [s, 0, 0])); }
  for (let i = 0; i < 9; i++) add('engine', place(new THREE.CylinderGeometry(0.088 - (i === 8 ? 0.02 : 0), 0.088, 0.0065, 26), { p: [0, 0.50 + i * 0.0165, -0.115 - i * 0.0055], r: [-0.32, 0, 0], s: [1, 1, 1.1] })); add('dark', place(new THREE.CylinderGeometry(0.062, 0.062, 0.16, 20), { p: [0, 0.565, -0.136], r: [-0.32, 0, 0] })); add('alloy', place(new THREE.CylinderGeometry(0.052, 0.074, 0.05, 20), { p: [0, 0.662, -0.168], r: [-0.32, 0, 0] }));
  add('chrome', sweep([[0.02, 0.60, -0.21], [0.05, 0.53, -0.30], [0.085, 0.36, -0.30], [0.115, 0.255, -0.16], [0.13, 0.25, 0.1], [0.145, 0.27, 0.3]], 0.0185, { nu: 48, nv: 14 })); add('dark', sweep([[0.145, 0.27, 0.27], [0.155, 0.285, 0.36], [0.17, 0.32, 0.66], [0.174, 0.33, 0.74]], t => 0.022 + 0.022 * Math.min(1, t * 5) - 0.008 * Math.max(0, (t - 0.86) / 0.14), { nu: 40, nv: 20 })); add('chrome', place(new THREE.TorusGeometry(0.036, 0.004, 8, 24), { p: [0.174, 0.331, 0.755], r: [0.1, 0.1, 0] }));
  add('dark', box(0.03, 0.05, 0.42, { p: [-0.115, 0.36, 0.42], r: [0.06, 0, 0] })); for (const s of [-1, 1]) { add('alloy', sweep([[0.10 * s, 0.30, 0.22], [0.2 * s, 0.31, 0.22]], 0.011)); add('rubber', sweep([[0.14 * s, 0.31, 0.22], [0.215 * s, 0.31, 0.22]], 0.015)); }
  const plate = canvas(256, 192, (x) => { x.fillStyle = '#f4efe2'; x.fillRect(0, 0, 256, 192); x.strokeStyle = '#1a1a1a'; x.lineWidth = 6; x.strokeRect(8, 8, 240, 176); x.fillStyle = '#161616'; x.textAlign = 'center'; x.font = '700 74px sans-serif'; x.fillText('RIK 24', 128, 88); x.fillText('1947', 128, 162); }); const pl = new THREE.Mesh(place(new THREE.PlaneGeometry(0.19, 0.14), { p: [0, 0.66, 0.865], r: [-0.22, 0, 0] }), M(0xffffff, 0.6, 0, { map: plate })); body.add(pl);
  add('dark', surface(16, 8, (u, v) => { const a = 0.25 + u * 1.6, w = (v - 0.5) * 0.13, r = R + 0.045 - Math.abs(v - 0.5) ** 2 * 0.05; return [w, R + Math.sin(a) * r, AXR + Math.cos(a) * r]; }, { closeV: false })); mats.dark.side = THREE.DoubleSide;

  // ---- wheels ----
  const wheel = z => {
    const g = new THREE.Group(), P = []; g.position.set(0, R, z); P.push(['rubber', place(new THREE.TorusGeometry(R - 0.048, 0.050, 12, 36), { r: [0, Math.PI / 2, 0], s: [1, 1, 1.05] })]); P.push(['alloy', new THREE.LatheGeometry([[-0.03, 0.218], [-0.03, 0.228], [-0.012, 0.212], [0.012, 0.212], [0.03, 0.228], [0.03, 0.218], [0.012, 0.204], [-0.012, 0.204], [-0.03, 0.218]].map(p => new THREE.Vector2(p[1], p[0])), 48).rotateZ(Math.PI / 2)]);
    P.push(['alloy', new THREE.CylinderGeometry(0.052, 0.052, 0.10, 20).rotateZ(Math.PI / 2)]); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, b = a + (i % 4 < 2 ? 0.33 : -0.33), s = i % 2 ? 0.036 : -0.036; P.push(['chrome', sweep([[s, Math.cos(b) * 0.048, Math.sin(b) * 0.048], [s * 0.25, Math.cos(a) * 0.208, Math.sin(a) * 0.208]], 0.0016, { nu: 1, nv: 4, caps: false })]); }
    if (z < 0) { P.push(['chrome', place(new THREE.RingGeometry(0.075, 0.118, 36), { p: [-0.066, 0, 0], r: [0, -Math.PI / 2, 0] })]); P.push(['chrome', place(new THREE.RingGeometry(0.075, 0.118, 36), { p: [-0.062, 0, 0], r: [0, Math.PI / 2, 0] })]); } return assemble(P, mats, g);
  };
  const wf = wheel(AXF), wr = wheel(AXR); body.add(wr); wf.position.sub(HEAD); steer.add(wf);

  // ---- front end: forks, lamp, clocks, bars ----
  const ax = V(0, Math.cos(RAKE), Math.sin(RAKE)), on = (d, x = 0, f = 0) => [x, HEAD.y + ax.y * d - ax.z * f * -1 * 0, HEAD.z + ax.z * d - f]; // along the fork axis
  for (const s of [-1, 1]) { const x = 0.088 * s, top = on(0.045, x, 0.045), bot = [x, R, AXF + 0.02]; const T = V(...top), B = V(...bot), at = t => T.clone().lerp(B, t).toArray(); fadd('chrome', sweep([at(0), at(0.62)], 0.0155, { nu: 4, nv: 16 })); fadd('dark', sweep([at(0.52), at(1.0)], t => 0.0225 + (t < 0.04 ? 0.003 : 0), { nu: 24, nv: 16 })); fadd('rubber', sweep([at(0.30), at(0.53)], (t) => 0.021 + 0.0035 * Math.sin(t * 60), { nu: 40, nv: 12 })); fadd('alloy', aim(lathe([[0, 0.010], [0.010, 0.010], [0.014, 0.006], [0.0165, 0], [0.0165, -0.02]]), at(-0.004), ax.toArray())); }
  // top clamp: a drilled alloy plate
  const sh = new THREE.Shape(); sh.moveTo(-0.115, 0.045); sh.quadraticCurveTo(-0.118, 0.075, -0.088, 0.078); sh.quadraticCurveTo(-0.04, 0.06, 0, 0.058); sh.quadraticCurveTo(0.04, 0.06, 0.088, 0.078); sh.quadraticCurveTo(0.118, 0.075, 0.115, 0.045); sh.quadraticCurveTo(0.09, 0.0, 0.03, -0.028); sh.quadraticCurveTo(0, -0.036, -0.03, -0.028); sh.quadraticCurveTo(-0.09, 0.0, -0.115, 0.045);
  for (const [x, y, r] of [[-0.045, 0.022, 0.009], [0.045, 0.022, 0.009]]) { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); sh.holes.push(h); }
  const plateG = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 14 }); fadd('clamp', plateG.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + RAKE)).translate(...on(0.018, 0, 0.0))); fadd('chrome', aim(lathe([[0, 0.016], [0.013, 0.016], [0.016, 0.012], [0.017, 0]], 6), on(0.034), ax.toArray()));
  // clocks: speed on the left, revs on the right, tipped to the rider's eye
  const tilt = 0.80, needles = []; const faces = [dial(140, 10, 20, 'km/h'), dial(10, 1, 2, 'x1000', 8.5)];
  [-1, 1].forEach((s, i) => {
    const c = V(0.061 * s, HEAD.y + 0.072, HEAD.z - 0.052), n = V(-0.10 * s * 0, Math.cos(tilt), Math.sin(tilt)), pod = new THREE.Group(); pod.position.copy(c).sub(HEAD); pod.quaternion.setFromUnitVectors(V(0, 0, 1), n);
    fadd('dark', aim(lathe([[0, -0.052], [0.030, -0.050], [0.043, -0.034], [0.0475, -0.012], [0.048, 0.004]], 40), c.toArray(), n.toArray())); fadd('chrome', aim(lathe([[0.0445, 0.003], [0.0465, 0.008], [0.050, 0.009], [0.0525, 0.005], [0.0525, -0.003], [0.0490, -0.006]], 48), c.toArray(), n.toArray()));
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.0455, 40), new THREE.MeshStandardMaterial({ map: faces[i], roughness: 0.8, emissive: 0xffffff, emissiveMap: faces[i], emissiveIntensity: 0.38 })); face.position.z = -0.001; const nd = new THREE.Group(); nd.position.z = 0.003; const red = M(0xff4a22, 0.4, 0, { emissive: 0xff3510, emissiveIntensity: 0.8 });
    nd.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-0.0014, -0.009], [0.0014, -0.009], [0.0005, 0.036], [-0.0005, 0.036]].map(p => new THREE.Vector2(...p)))), red), new THREE.Mesh(new THREE.CircleGeometry(0.0055, 20).translate(0, 0, 0.0005), mats.dark)); pod.add(face, nd); steer.add(pod); needles.push(nd);
  });
  // lamp: chrome ring and bucket in front of the clocks
  const lp = [0, HEAD.y - 0.005, HEAD.z - 0.155]; fadd('copper', aim(lathe([[0, -0.075], [0.03, -0.073], [0.062, -0.05], [0.080, -0.01], [0.084, 0.03]], 44), lp, [0, -0.05, -1])); fadd('chrome', aim(lathe([[0.083, 0.024], [0.090, 0.028], [0.092, 0.038], [0.088, 0.046], [0.080, 0.046]], 48), lp, [0, -0.05, -1])); fadd('lamp', aim(lathe([[0, 0.056], [0.04, 0.052], [0.080, 0.042]], 36), lp, [0, -0.05, -1]));
  for (const s of [-1, 1]) { fadd('dark', sweep([[0.092 * s, HEAD.y - 0.03, HEAD.z - 0.045], [0.093 * s, HEAD.y - 0.01, HEAD.z - 0.15]], 0.008)); fadd('lamp', place(new THREE.SphereGeometry(0.0001), {})); fadd('dark', aim(lathe([[0, 0.02], [0.013, 0.016], [0.017, 0], [0.012, -0.02], [0, -0.022]], 16), [0.135 * s, HEAD.y - 0.02, HEAD.z - 0.15], [0, 0, -1])); fadd('dark', sweep([[0.092 * s, HEAD.y - 0.02, HEAD.z - 0.12], [0.135 * s, HEAD.y - 0.02, HEAD.z - 0.15]], 0.005)); }
  // bars, grips, levers, switches
  const grips = [];
  for (const s of [-1, 1]) {
    const B = p => [p[0] * s, HEAD.y + p[1], HEAD.z + p[2]], out = V(0.9635 * s, -0.085, 0.254).normalize(), g0 = V(...B([0.235, 0.045, 0.048])), g1 = g0.clone().addScaledVector(out, 0.125);
    fadd('dark', sweep([B([0, 0.052, 0.012]), B([0.05, 0.052, 0.012]), B([0.11, 0.058, 0.014]), g0.toArray(), g0.clone().addScaledVector(out, 0.02).toArray()], 0.0112, { nu: 30, nv: 14 })); fadd('clamp', box(0.030, 0.030, 0.036, { p: B([0.032, 0.046, 0.012]) }));
    fadd('rubber', sweep([g0.toArray(), g1.toArray()], t => 0.0168 + (t < 0.04 || t > 0.96 ? 0.004 : 0) , { nu: 24, nv: 14 })); fadd('alloy', aim(lathe([[0, 0.014], [0.012, 0.012], [0.0155, 0.004], [0.0155, -0.004]], 20), g1.toArray(), out.toArray()));
    // lever and its perch
    const pe = V(...B([0.195, 0.050, 0.02])); fadd('dark', box(0.030, 0.026, 0.034, { p: B([0.200, 0.046, 0.030]), r: [0, 0.25 * s, 0] })); fadd('alloy', sweep([pe.toArray(), B([0.225, 0.045, -0.026]), B([0.29, 0.036, -0.030]), B([0.352, 0.026, 0.004])], t => [0.0050 - 0.001 * t, 0.0078 - 0.0015 * t], { nu: 26, nv: 10 }));
    fadd('dark', box(0.028, 0.030, 0.034, { p: B([0.166, 0.053, 0.030]), r: [0, 0.2 * s, 0] })); if (s > 0) { fadd('dark', box(0.040, 0.022, 0.032, { p: B([0.150, 0.082, 0.020]), r: [0, 0.2, 0] })); fadd('clamp', box(0.037, 0.003, 0.029, { p: B([0.150, 0.0945, 0.020]), r: [0, 0.2, 0] })); }
    fadd('cable', sweep([B([0.205, 0.045, 0.0]), B([0.17, 0.075, -0.09]), B([0.07, 0.06, -0.135]), B([0.045, -0.06, -0.09]), B([0.03, -0.16, 0.0])], 0.0036, { nu: 30, nv: 8 }));
    grips.push({ s, g0: g0.clone().sub(HEAD), g1: g1.clone().sub(HEAD), out });
  }
  fadd('cable', sweep([[0.02, HEAD.y + 0.03, HEAD.z - 0.09], [0.03, HEAD.y - 0.05, HEAD.z - 0.10], [0.05, HEAD.y - 0.2, HEAD.z - 0.13]], 0.004));
  // front mudguard, brake
  fadd('copper', surface(20, 10, (u, v) => { const a = 0.75 + u * 1.75, w = (v - 0.5) * 0.12, r = R + 0.036 - Math.abs(v - 0.5) ** 2 * 0.07; return [w, R + Math.sin(a) * r, AXF + Math.cos(a) * r]; }, { closeV: false })); mats.copper.side = THREE.DoubleSide; fadd('dark', box(0.028, 0.07, 0.045, { p: [-0.088, R + 0.075, AXF + 0.085], r: [0.5, 0, 0] }));
  assemble(parts, mats, body); assemble(front, mats, steer);

  // ---- round mirrors on the bar ends ----
  const live = ctx.quality.mirrors, rear = live ? new THREE.WebGLRenderTarget(384, 192, { type: THREE.HalfFloatType, samples: 2 }) : null, mirrors = [];
  const glassOf = side => (live ? new THREE.MeshBasicMaterial({ map: rear.texture, color: 0xd8dde2, toneMapped: false, fog: false }) : new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.03, metalness: 1 }));
  for (const g of grips) {
    const st = [], base = g.g1.clone().addScaledVector(g.out, 0.004), c = base.clone().add(V(0.050 * g.s, 0.040, -0.004)); st.push(['dark', sweep([base.toArray(), base.clone().add(V(0.026 * g.s, 0.004, -0.002)).toArray(), c.clone().add(V(-0.012 * g.s, -0.022, -0.012)).toArray()], 0.0052, { nu: 12, nv: 10 })]); const n = V(-0.34 * g.s, 0.30, 1).normalize();
    st.push(['dark', aim(lathe([[0, -0.018], [0.020, -0.016], [0.036, -0.007], [0.0405, 0.002]], 40), c.toArray(), n.toArray())]); st.push(['chrome', aim(lathe([[0.0375, 0.002], [0.0405, 0.0045], [0.0425, 0.001], [0.0415, -0.003]], 44), c.toArray(), n.toArray())]); assemble(st, mats, steer);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.0378, 40), glassOf(g.s)); { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const x = uv.getX(i) * 2 - 1, y = uv.getY(i) * 2 - 1; uv.setXY(i, 0.5 - g.s * 0.20 - x * 0.24, 0.56 + y * 0.42); } } m.position.copy(c).addScaledVector(n, 0.002); m.quaternion.setFromUnitVectors(V(0, 0, 1), n); m.userData.side = g.s; steer.add(m); mirrors.push(m);
  }

  const rider = buildRider(mats, grips, HEAD), hands = buildHands(mats, grips); body.add(rider); steer.add(hands);
  const casts = new Set(['plain', 'copper', 'jacket', 'helmet']);
  root.traverse(o => { if (o.isMesh) o.castShadow = casts.has(o.name) && (o.geometry.index?.count ?? o.geometry.attributes.position.count) > 4000; });
  root.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.frustumCulled = false; o.layers.set(ctx.dynamicLayer); } });
  // a soft contact shade under the bike
  let tick = 0, shown = 0, skip = null; const back = new THREE.PerspectiveCamera(38, 2, 0.3, 190); back.layers.enable(ctx.dynamicLayer);
  return {
    root, body, steer, mirrors, rider, hands, mats,
    setMode(m) { const fp = m === 'fp'; rider.traverse(o => o.layers.set(fp ? ctx.shadowLayer : ctx.dynamicLayer)); for (const o of hands.children) if (o.name === 'jacket') o.visible = fp; },
    /** what the mirrors show: a small picture of the road behind, renewed every third frame */
    update(s) {
      if (!live) return; tick++; if (tick > 4 && (ctx.sunRig.frame % 2 === 1 || tick - shown < 4)) return; shown = tick; const r = ctx.renderer, sh = r.shadowMap.autoUpdate, fx = Math.cos(s.yaw), fz = Math.sin(s.yaw); back.position.set(s.px - fx * 0.2, s.py + 1.32, s.pz - fz * 0.2); back.lookAt(s.px - fx * 20, s.py + 1.1 - Math.sin(s.pitch) * 20, s.pz - fz * 20); back.updateMatrixWorld();
      root.visible = false; skip ??= ctx.scene.children.filter(c => ['street', 'hills'].includes(c.name)); for (const o of skip) o.visible = false; r.shadowMap.autoUpdate = false; const old = r.getRenderTarget(); r.setRenderTarget(rear); r.clear(); r.render(ctx.scene, back); r.setRenderTarget(old); r.shadowMap.autoUpdate = sh; root.visible = true; for (const o of skip) o.visible = true;
    },
    pose(s, yaw, vib, lean) {
      root.position.set(s.px, s.py + s.bump * 0.03, s.pz); root.rotation.set(s.pitch, yaw, -s.lean * lean); wf.rotation.x = wr.rotation.x = -s.wheel;
      steer.rotation.set(0, 0, 0); steer.rotateOnAxis(ax, -s.bars); steer.rotateX(vib * 0.0035); steer.position.set(HEAD.x, HEAD.y + s.bump * 0.02, HEAD.z);
      needles[0].rotation.z = DIAL(Math.min(1, s.v * 3.6 / 140)) + vib * 0.008; needles[1].rotation.z = DIAL(Math.min(1, s.revs * 0.92)) + vib * 0.012; mats.tail.emissiveIntensity = 0.9;
    },
  };
}
