// The railway over Murree Road at Marir, north 1366 to 1400: two dark red plate bridges on beige side walls, with a red and beige support in the
// middle strip and earth banks on both sides. The lines come from the open map (one track at 1378, two at 1394 and 1399), the look from street
// photos of March 2022 and July 2024 (KartaView 1452827033, 2000068633, 2000068665). The clear height is estimated: 5 m, the least that the game allows.
import { L, mat } from '../../city/placekit.js';
import { scrub } from './bushes.js'; import { roll } from '../road/parts.js';
const P = (l, c, g) => mat(l, c, g), RED = P(L.PLASTER, 0x64302f), RIB = P(L.PLASTER, 0x4c2425), CAP = P(L.PLASTER, 0x8a3a38), SAND = P(L.PLASTER, 0xbfae8e), SAND2 = P(L.PLASTER, 0xb8a27c), SOFFIT = P(L.CONCRETE, 0x5a5550), BANK = P(L.CONCRETE, 0xa8946c), YELLOW = P(L.PANEL, 0xe0a81e), BLACK = P(L.PANEL, 0x1d1d1f);
const forms = fn => ({ near: F => fn(F, 0), middle: F => fn(F, 1), far: F => fn(F, 2) });
/** o: depth D. a, z: the road side of the left and right wall at the front, and how it moves for each metre towards you (the road crosses at an angle).
 *  m: the same for the support. v: height below the beams. g: height of a beam. L, R: where the banks end. S: how far the left and the right bank slope out before the front, B: behind the back */
function bridge(o) {
  const { D, a, z, m, v, g, L: far0, R: far1 } = o, at = ([u, k], d) => u + k * d, top = v + g, rail = top - .5;
  const draw = (F, lod) => {
    F.prism([[at(a, -.3) - 1, -.3], [at(z, -.3) + 1, -.3], [at(z, -D + .3) + 1, -D + .3], [at(a, -D + .3) - 1, -D + .3]], v + .25, rail, SOFFIT);
    for (const [d0, d1] of [[-.35, 0], [-D, -D + .35]]) {
      const u0 = at(a, d1) - 1.2, u1 = at(z, d1) + 1.2; F.box(u0, u1, v, top, d0, d1, RED, 'lr'); if (lod > 1) continue; for (const y of [v, top - .1]) F.box(u0, u1, y, y + .1, d0 - .16, d1 + .16, RIB, 'lr');
      const n = Math.round((u1 - u0) / (lod ? 4.2 : 1.4)), out = d1 === 0 ? [0, .13] : [-D - .13, -D]; F.plain(() => { for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; F.box(u - .05, u + .05, v + .1, top - .1, ...out, RIB, d1 === 0 ? 'btu' : 'ftu'); } });
    }
    // the support: round sand columns, a red box above them, yellow and black blocks at the foot
    const N = D > 7 ? 4 : 3; F.prism([[at(m, .1) - .75, .1], [at(m, .1) + .75, .1], [at(m, -D - .1) + .75, -D - .1], [at(m, -D - .1) - .75, -D - .1]], v - 1.15, v, CAP);
    for (let i = 0; i < N; i++) { const d = -.7 - (D - 1.4) * i / (N - 1), u = at(m, d); F.tube(u, d, -.5, v - 1.1, .42, .42, lod ? 6 : 10, SAND, false); }
    if (!lod) for (let i = 0, n = Math.round(D / 1.1); i < n; i++) { const d = -D + (i + .5) * D / n, u = at(m, d); F.box(u - .62, u + .62, -.4, .85, d - D / n / 2, d + D / n / 2, i % 2 ? YELLOW : BLACK, i && i < n - 1 ? 'fb' : ''); }
    for (const [w, g_, end, S, B] of [[a, -1, far0, o.S[0], o.B[0]], [z, 1, far1, o.S[1], o.B[1]]]) {
      const U = (d, o = 0) => at(w, d) + g_ * o, order = p => g_ < 0 ? p : p.slice().reverse();
      F.prism([[U(.12), .12], [U(.12, 2), .12], [U(-D - .12, 2), -D - .12], [U(-D - .12), -D - .12]], -.5, v, SAND); F.prism([[U(.12, 1.3), .12], [U(.12, 2), .12], [U(-D - .12, 2), -D - .12], [U(-D - .12, 1.3), -D - .12]], v, top + .35, SAND2);
      // the bank: flat on top, slopes before and behind, a slope at its end. The wall that holds it follows the road and gets lower outwards
      const e = end - g_ * 6, T = [[U(0, 1.9), 0], [U(-D, 1.9), -D]]; F.face(order([[T[1][0], rail, -D], [e, rail, -D], [e, rail, 0], [T[0][0], rail, 0]]).slice().reverse(), BANK);
      F.face(order([[e, rail, 0], [end, -.5, S], [U(S, 1.9), -.5, S], [T[0][0], rail, 0]]), BANK, .9); F.face(order([[T[1][0], rail, -D], [U(-D - B, 1.9), -.5, -D - B], [end, -.5, -D - B], [e, rail, -D]]), BANK, .8); F.face(order([[e, rail, -D], [end, -.5, -D - B], [end, -.5, S], [e, rail, 0]]), BANK, .85);
      for (const [d, q] of [[0, S], [-D, -D - B]]) { const tri = [[U(d, 1.5), rail + .3, d], [U(q, 1.5), -.5, q], [U(d, 1.5), -.5, d]], back = tri.slice().reverse(); F.face(tri, SAND, .9); F.face(back, SAND, .9); if (lod) continue; F.plain(() => F.bar([U(d, 1.5), rail + .34, d], [U(q, 1.5), -.4, q - Math.sign(q - d) * .2], .13, SAND2)); }
      // wild scrub: close together in some places, bare earth in others. The same places near and far, or the bushes jump
      if (lod < 2) for (const [s, q0, q1] of [[1, 0, S], [-1, -D, -D - B]]) { const wide = Math.abs(q1 - q0); if (wide < 1) continue; const len = Math.abs(e - T[0][0]), side = s * 5 + g_ * 13 + D, ground = d => rail + (-.5 - rail) * Math.min(1, Math.max(0, (d - q0) / (q1 - q0))); let x = 1; for (let i = 0; x < len; i++) { x += roll(i, side) < .3 ? 3.2 + roll(i, side + 1) * 3.4 : .7 + roll(i, side + 1) * 1.1; // a clump, then a bare place
        const size = .5 + roll(i, side + 2) ** 2 * .9, d = q0 + (q1 - q0) * (.14 + roll(i, side + 3) * .72), u = U(d, 2.6 + size) + g_ * x; if (g_ * (end - u) > 2.4 + (s > 0 ? S : B) * .5) { scrub(F, u, d, ground, size, i * 3 + side); } } }
    }
    if (o.more) o.more(F, lod, { at, a, z, v, top });
  };
  const solid = [], n = Math.max(2, Math.round(D / 2.5)), cut = (d0, d1, w, g_, o = 0) => { const p = [at(w, d0), at(w, d1)]; return (g_ < 0 ? Math.max(...p) : Math.min(...p)) + g_ * o; };
  for (let i = 0; i < n; i++) { const d0 = -D - .15 + i * (D + .3) / n, d1 = d0 + (D + .3) / n; solid.push({ box: [far0, cut(d0, d1, a, -1), d0, d1], y0: 0, y1: top + .4 }, { box: [cut(d0, d1, z, 1), far1, d0, d1], y0: 0, y1: top + .4 }); const e = [at(m, d0), at(m, d1)]; solid.push({ box: [Math.min(...e) - .6, Math.max(...e) + .6, d0, d1], y0: -.6, y1: v }); }
  for (const [w, g_, end, S, B] of [[a, -1, far0, o.S[0], o.B[0]], [z, 1, far1, o.S[1], o.B[1]]]) for (const [d0, d1] of [[.15, S / 2], [S / 2, S], [-D - .15 - B / 2, -D - .15], [-D - B, -D - .15 - B / 2]]) if (d1 - d0 > .3) solid.push({ box: [end, cut(d0, d1, w, g_, 1), d0, d1].map((q, i, l) => i < 2 && g_ > 0 ? l[1 - i] : q), y0: 0, y1: top + .9 });
  solid.push({ box: [Math.min(at(a, 0), at(a, -D)) - 2, Math.max(at(z, 0), at(z, -D)) + 2, -D - .2, .2], y0: v, y1: top + .4 });
  return { draw, solid, size: [2 * Math.max(-far0, far1) + .2, D + Math.max(...o.B) + Math.max(...o.S) + .2, top + 2.4] };
}
/** a place whose front line is the wall, though things stand up to `ahead` metres before it (as in marrir.js) */
const fore = (ahead, o) => {
  const h = o.at.heading * Math.PI / 180, box = b => [b[0], b[1], b[2] - ahead, b[3] - ahead], back = q => ({ ...q, d: q.d - ahead }), shift = F => { const f = F.sub(0, 0, -ahead); f.land = F.land; return f; };
  return { ...o, at: { x: +(o.at.x + Math.sin(h) * ahead).toFixed(2), z: +(o.at.z - Math.cos(h) * ahead).toFixed(2), heading: o.at.heading }, near: F => o.near(shift(F)), middle: F => o.middle(shift(F)), far: F => o.far(shift(F)), solid: o.solid.map(q => ({ ...q, box: box(q.box) })), lights: o.lights.map(back) };
};
const S = 7, S2 = 5, south = bridge({ D: 5, a: [-21.8, -.6], z: [19.4, -.16], m: [-2.6, -.34], v: 5.25, g: 1.75, L: -38, R: 50, S: [S, S], B: [.3, 5],
  more(F, lod, { at, a, v }) { if (lod) return; F.board('clean', -23, v + .1, 15.6, .14); const u = at(a, 0); for (let i = 0; i < 7; i++) { const w = u - 3.6 - i * 1.3; F.box(w, w + 1.22, -.3, .8, 1.2 + i * .75, 1.75 + i * .75, i % 2 ? YELLOW : BLACK, 'u'); } } });
const north = bridge({ D: 10, a: [-26, -.54], z: [15.3, -.4], m: [-6.3, -.53], v: 4.75, g: 1.9, L: -66, R: 60, S: [.3, S2], B: [7, 7] });
// the row of yellow and black concrete blocks along the left kerb under the bridge (photo 2000068633 of July 2024): each at its own place, a little out of line. Where the kerb opens there is none
const BLOCKS = [[-18.59, 1.9], [-17.02, 1.79], [-15.45, 1.67], [-13.88, 1.59], [-12.3, 1.51], [-10.73, 1.37], [-9.15, 1.22], [-7.57, 1.11], [-5.98, 1.01], [-4.39, .85], [13.53, -.12], [15.2, -.11], [16.87, -.08], [18.54, -.08]], jog = i => (i * 7 % 5 - 2) * .02 - .3;
const RAW = P(L.CONCRETE, 0xa59d90); const blocks = (F, lod) => BLOCKS.forEach(([u, q], i) => {
  const z = q + jog(i), k0 = i * 7 % 5, L2 = .6 + k0 % 3 * .02, h = .8 + k0 * .012, G = F.sub(u + (i * 3 % 5 - 2) * .025, 0, z, (i * 11 % 7 - 3) * .034); // each one a little turned, with a gap to the next
  if (lod > 1) { G.box(-L2, L2, 0, h, -.17, .17, i % 2 ? YELLOW : BLACK, ''); return; }
  const n = 3, w = 2 * L2 / n; for (let k = 0; k < n; k++) { const a = -L2 + k * w, b = a + w, m = (k + i) % 2 ? YELLOW : BLACK; for (const g of [1, -1]) for (const [v, y, e, f] of [[0, .28, .28, .24], [.28, h, .24, .1]]) { const c = [[a, v, g * e], [b, v, g * e], [b, y, g * f], [a, y, g * f]]; G.face(g > 0 ? c : c.slice().reverse(), m, v ? 1 : .72); } G.face([[a, h, .1], [b, h, .1], [b, h, -.1], [a, h, -.1]], m); }
  for (const g of [1, -1]) { const x = g * L2, c = [[x, 0, .28], [x, 0, -.28], [x, .28, -.24], [x, h, -.1], [x, h, .1], [x, .28, .24]]; G.face(g > 0 ? c : c.slice().reverse(), RAW); }
  if (lod) return; const at = y => (y < .28 ? .28 - y * .143 : .24 - (y - .28) * .14 / (h - .28)) + .006; // the paint is off at the edges, and the concrete shows
  for (const [x, y, a, b] of [[-L2 + .1, h - .1, .1, .1], [L2 - .16, h - .07, .15, .07], [(k0 - 2) * .17, .1, .2, .1], [L2 - .1, .3 + k0 * .05, .09, .12]].filter((_, k) => (k + i) % 3)) for (const g of [1, -1]) { const c = [[x - a, y - b * .6, 0], [x + a * .3, y - b, 0], [x + a, y + b * .2, 0], [x + a * .5, y + b, 0], [x - a * .7, y + b * .7, 0]].map(([p, t]) => [p, Math.max(0, t), g * at(Math.max(0, t))]); G.face(g > 0 ? c : c.slice().reverse(), RAW); }
});
const lamp = (u, d) => ({ u, d, v: 4.6, colour: 0xffe2b4, power: .7, radius: 10 });
export default [
  fore(S, { id: 'railSouth', at: { x: -145.59, z: -22.28, heading: 209.7 }, size: south.size, signs: { clean: { en: 'KEEP RAWALPINDI CLEAN', ur: 'صاف پنڈی، پیارا پنڈی', bg: '#127a78', fg: '#ffffff', c2: '#ffe14a', shape: 10 } }, ...forms(south.draw), solid: south.solid, lights: [lamp(-11, -2.5), lamp(8, -2.5)] }),
  fore(S2, { id: 'railNorth', at: { x: -130.98, z: -33.26, heading: 197.53 }, size: north.size, signs: {}, ...forms(north.draw), solid: north.solid, lights: [lamp(-14, -5), lamp(5, -5)] }),
  fore(2.3, { id: 'marirBlocks', at: { x: -162.05, z: -27.6, heading: 129.73 }, size: [38.7, 3.2, 1.2], signs: {}, ...forms(blocks), solid: BLOCKS.map(([u, q], i) => ({ box: [u - .75, u + .75, q + jog(i) - .28, q + jog(i) + .28], y0: .05, y1: .85 })), lights: [] }),
];
