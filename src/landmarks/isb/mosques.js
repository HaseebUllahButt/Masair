// The mosque in Ankara Park with the cream kiosks and the blue fountain beside it, and the mosque of the Islamabad Club.
// Both places are pins of the map of December 2026. Kiosks and fountain follow a visitor's picture. The mosques themselves are not shown there, only
// the arched lattice windows of the club's one, so their size and domes are guesses.
import { L, mat, night } from '../../city/placekit.js';
const WHITE = mat(L.PLASTER, 0xf1eee6), CREAM = mat(L.PLASTER, 0xe5cf9f), SOFT = mat(L.PLASTER, 0xd6cdb8), GREEN = mat(L.TILE, 0x2f7a55), LEAD = mat(L.METAL, 0x8d989c), GOLD = mat(L.METAL, 0xd9b45a), BLUE = mat(L.TILE, 0x3f7fae), WATER = mat(L.METAL, 0x5f93a6), PATH = mat(L.PAVE, 0xc4b79f), SHADE = mat(L.PLASTER, 0x6b5f4c);
/** a row of pointed openings with light behind them */
function windows(F, us, w, v0, v1, d, lod, lamp = .8) {
  const glass = mat(L.OFFICE, 0x8a7a58, night(lamp, 1)); for (const u of us) { if (lod) { F.wall(u - w / 2, u + w / 2, v0, v1 - .2, d + .03, glass); continue; }
    const k = 6, P = [[u - w / 2, v0, d + .04], [u + w / 2, v0, d + .04]]; for (let i = 0; i <= k; i++) { const t = 1 - i / k * 2; P.push([u + t * w / 2, v1 - w * .6 + w * .6 * (1 - Math.abs(t)) ** .6, d + .04]); } F.face(P, glass);
    F.fine(F => { for (let i = 1; i < 4; i++) F.box(u - w / 2 + i * w / 4 - .02, u - w / 2 + i * w / 4 + .02, v0, v1 - w * .35, d + .04, d + .07, WHITE, 'btu'); for (let v = v0 + .4; v < v1 - w * .6; v += .4) F.box(u - w / 2, u + w / 2, v - .02, v + .02, d + .04, d + .07, WHITE, 'blr'); }); }
}
function minaret(F, u, d, h, r, lod) { const n = lod ? 6 : 10; F.tube(u, d, -.3, h * .7, r, r * .86, n, WHITE, false, 1, .8); if (lod > 1) { F.tube(u, d, h * .7, h, r * .8, .05, n, WHITE, false); return; } F.tube(u, d, h * .7, h * .7 + .35, r * 1.5, r * 1.5, n, SOFT); F.tube(u, d, h * .7 + .35, h * .88, r * .7, r * .7, n, WHITE, false); if (lod < 2) F.dome(u, d, h * .88, r * .85, h * .09, GREEN, { n, rings: 3 }); if (!lod) F.tube(u, d, h * .96, h, .04, .01, 4, GOLD, false); }
/** an eight-sided cream kiosk with pointed openings and a small lead dome */
function kiosk(F, u, d, lod) {
  const K = F.sub(u, 0, d), r = 1.35, n = lod ? 6 : 8; if (lod < 2) K.tube(0, 0, -.3, .35, r + .35, r + .35, n, SOFT); K.tube(0, 0, .35, 3.1, r, r, n, CREAM, false, 1, .8); K.tube(0, 0, 3.1, 3.4, r + .28, r + .28, n, CREAM); K.dome(0, 0, 3.4, r * .92, 1.05, LEAD, { n, rings: lod ? 2 : 4 }); if (lod > 1) return;
  K.tube(0, 0, 4.42, 4.85, .05, .02, 4, GOLD, false); for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.283, q = r * Math.cos(Math.PI / n) + .02, S = K.sub(Math.cos(a) * q, 0, Math.sin(a) * q, a - Math.PI / 2); S.wall(-.3, .3, .9, 2.55, .01, SHADE); }
}
function park(F, lod) {
  F.paving(-3, 3, -16, 0, PATH);
  { const M = F.sub(0, 0, -17); M.box(-5.5, 5.5, -.4, 4.4, -7.5, 0, WHITE, 'u', 1, .8); M.box(-5.8, 5.8, 4.4, 4.8, -7.8, .3, SOFT, ''); M.tube(0, -3.8, 4.8, 5.5, 2.5, 2.5, lod ? 8 : 14, WHITE, false); M.dome(0, -3.8, 5.5, 2.6, 2.5, GREEN, { n: lod ? 8 : 14, rings: lod ? 3 : 5, bulge: .1 }); if (lod < 2) windows(M, [-3.9, 0, 3.9], 1.7, .2, 3.4, 0, lod); minaret(M, 6.6, -1.2, 11, .55, lod); }
  for (const [u, d] of [[-9, -5], [9, -5], [-11, -13]]) kiosk(F, u, d, lod);
  // the fountain: a round blue wall with water in it
  const W = F.sub(0, 0, -6), n = lod ? 10 : 18; W.tube(0, 0, -.3, .75, 3, 3, n, BLUE, false); W.tube(0, 0, .75, .8, 3.12, 3.12, n, SOFT); W.tube(0, 0, .8, .83, 2.7, 2.7, n, WATER); if (lod < 2) { W.tube(0, 0, .8, 1.9, .2, .12, 8, SOFT, false); W.tube(0, 0, 1.6, 1.75, .3, .8, 8, SOFT); }
}
function club(F, lod) {
  F.box(-7.5, 7.5, -.4, 4.9, -8, 0, CREAM, 'u', 1, .8); F.box(-7.8, 7.8, 4.9, 5.4, -8.3, .3, WHITE, ''); F.tube(0, -4.2, 5.4, 6.3, 2.7, 2.7, lod ? 8 : 16, CREAM, false); F.dome(0, -4.2, 6.3, 2.8, 2.7, WHITE, { n: lod ? 8 : 16, rings: lod ? 3 : 6, bulge: .1 }); if (lod < 2) { windows(F, [-6, -3.6, 3.6, 6], 1.7, .6, 3.9, 0, lod, 1); windows(F, [0], 2.6, .1, 4.3, 0, lod, 1); F.tube(0, -4.2, 8.95, 9.6, .05, .02, 4, GOLD, false); } minaret(F, -8.7, -1, 14, .6, lod);
}
const place = (id, at, size, fn, more = {}) => ({ id, at, size, signs: {}, near(F) { fn(F, 0); }, middle(F) { fn(F, 1); }, far(F) { fn(F, 2); }, ...more }), glow = (u, d, power = .8) => ({ u, v: 0, d, colour: 0xffdca0, power, radius: 9 });
export default [
  place('isbParkMosque', { x: 4259.1, z: -10216.2, heading: 275 }, [26, 25.4, 11.1], park, { room: [[-3.2, 3.2, -16.6, 0]], solid: [{ box: [-5.9, 7.5, -24.9, -16.6], y0: 0, y1: 11.1 }, { box: [-10.8, -7.2, -6.8, -3.2], y0: 0, y1: 5 }, { box: [7.2, 10.8, -6.8, -3.2], y0: 0, y1: 5 }, { box: [-12.8, -9.2, -14.8, -11.2], y0: 0, y1: 5 }, { box: [-3.2, 3.2, -9.2, -2.8], y0: 0, y1: 2 }], lights: [glow(0, -16), glow(0, -2, .5)], people: [{ kind: 'elder', pose: 'stand', u: 1.6, d: -14.6, look: 0 }, { kind: 'man', pose: 'talk', u: 2.5, d: -14.2, look: 220 }] }),
  place('isbClubMosque', { x: 3772.5, z: -11787.6, heading: 75 }, [19.4, 9, 14.1], (F, lod) => club(F.sub(0, 0, -.35), lod), { lights: [glow(-4, 1.5), glow(4, 1.5)] }),
];
