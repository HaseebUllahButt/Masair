// State Life Tower, 61 Jinnah Avenue. OSM way 1094064531 is the plot, 56 x 123 m; the tower stands in its front part (pin of the map 26 m behind the front line).
// Counted on visitors' photos (Google Maps, found December 2026; front from the avenue, left side, gate): ground and 18 floors, as in the owner's tender papers.
// Three steps at each side of a middle tower. Each step ends in a stone cap of three floors: two rows of three square windows, then a zigzag edge over blue glass.
// Middle: V braces, up and down in turn, from the sign to the glass under the top cap. Behind the steps the side walls are brick panels with small windows.
// Estimated: floor height 3.65 m, all depths, the back, the floor plan behind the front.
import { L, mat, night } from '../../city/placekit.js';
import { landmark } from './stone.js';
import { tinted, cool } from './windows.js';
import { letters, reach } from './letters.js';

const H = 3.65, CAP = 3 * H + .6, SLOPE = .7, C = 1.4;
const STONE = mat(L.PLASTER, 0xdacdba), EDGE = mat(L.PLASTER, 0xd1bfa8), SHADE = mat(L.PLASTER, 0xa4937f), PIER = mat(L.PLASTER, 0xceb69b), PINK = mat(L.PLASTER, 0xd9ad90), LINE = mat(L.PLASTER, 0xe3c6ab), BRICK = mat(L.BRICK, 0xe0b48c), JALI = mat(L.JALI, 0xb98a64);
const FRAME = mat(L.METAL, 0x1f2f40), ROOF = mat(L.CONCRETE, 0xab9d8b), RED = mat(L.METAL, 0xc32836, night(.75)), BLUE = mat(L.METAL, 0x2b6fae, night(.6)), WHITE = mat(L.METAL, 0xe9e7e0), DARK = mat(L.METAL, 0x2a2724);
const SKY = [0x4a9ac8, 0x3f8cbc, 0x5aa8d2, 0x3a80ae].map(c => mat(L.METAL, c, night(.06))), CORE = mat(L.METAL, 0x34708f, night(.05)), DIM = [0x39506a, 0x2f6c98, 0x45536a, 0x2d5f8a];
const pick = (...a) => Math.abs(a.reduce((s, v) => (s * 31 + Math.round(v * 10) * 17) % 1009, 7));
const pane = (list, n) => n % 9 === 0 ? cool : list === SKY ? SKY[n % 4] : tinted(list[n % list.length]);

/** a stone cap on one side: half width w, foot y */
function cap(S, w, y, lod, id) {
  const k = w / 7.1, o = 4.65 * k, a = 1.28 * k, b = 2.07 * k, deep = .7, top = y + CAP, bars = lod ? 'bu' : 'b';
  for (const s of [-1, 1]) S.box(s < 0 ? -w + C : o, s < 0 ? -o : w - C, y, top, -deep, 0, STONE, s < 0 ? 'bl' : 'br');
  for (const [v0, v1] of [[H - .35, H + .3], [2 * H - .35, 2 * H + .3], [3 * H - .35, CAP]]) S.box(-o, o, y + v0, y + v1, -deep, 0, STONE, 'blr');
  for (const s of [-1, 1]) S.box(Math.min(s * a, s * b), Math.max(s * a, s * b), y + H + .3, top - .9, -deep, 0, STONE, bars + 't');
  for (const r of [1, 2]) for (const i of [-1, 0, 1]) {
    const u = i * 3.35 * k, v = y + r * H + .3, t = y + (r + 1) * H - .35, n = pick(id, r, i, w);
    S.wall(u - a, u + a, v, t, -deep, pane(DIM, n), .75, .55);
    if (!lod) S.fine(P => { P.box(u - a, u + a, v + 1.7, v + 1.82, -deep, -deep + .07, FRAME, 'blrtu'); for (const e of [-.42, .42]) P.box(u + e * a * 1.2 - .05, u + e * a * 1.2 + .05, v, t, -deep, -deep + .07, FRAME, 'btu'); P.box(u - .45 * k, u + .45 * k, v + 1.82, v + 2.3, -deep, -deep + .1, FRAME, 'b'); });
  }
  S.wall(-w + 1.1, w - 1.1, y - .1, y + H, -.98, SKY[id % 4], .7, .55); // the glass goes on behind the zigzag
  zigzag(S, y, k, o, STONE, lod);
}
/** the edge below a cap: from both corners straight, then up to a point in the middle, with the small lily under it */
function zigzag(S, y, k, o, stone, lod) {
  const a = 3 * k, b = 3.5 * k, at = p => p.map(([u, v]) => [u, y + v, 0]);
  for (const s of [-1, 1]) {
    const Q = p => { const q = at(p.map(([u, v]) => [s * u, v])); return s < 0 ? q.reverse() : q; };
    S.face(Q([[0, 2.4], [a, 0], [b, .75], [0, 3.35]]), stone); S.face(Q([[a, 0], [o, 0], [o, .75], [b, .75]]), stone);
    if (lod) continue;
    const under = [[0, y + 2.4, -.95], [s * a, y, -.95], [s * a, y, 0], [0, y + 2.4, 0]]; S.face(s < 0 ? under.reverse() : under, SHADE, .55);
    const over = [[0, y + 3.35, 0], [s * b, y + .75, 0], [s * b, y + .75, -.7], [0, y + 3.35, -.7]]; S.face(s < 0 ? over.reverse() : over, stone, .85);
    S.fine(P => { const l = [[0, y + 1.75, .04], [s * .45, y + 2.5, .04], [s * .3, y + 3, .04], [0, y + 2.9, .04]]; P.face(s < 0 ? l.reverse() : l, EDGE); });
  }
}
/** blue glass between two stone posts, y0 to y1 */
function glass(S, w, y0, y1, lod, id, d = -.95, post = 1.05) {
  const g = w - 2.15, n = Math.max(1, Math.round((y1 - y0) / H)), h = (y1 - y0) / n;
  for (let j = 0; j < (lod === 2 ? 1 : n); j++) if (lod) S.wall(-g, g, y0 + (lod === 2 ? 0 : j * h), lod === 2 ? y1 : y0 + (j + 1) * h, d, SKY[pick(id, j, w) % 4], .95, .8); else for (let i = 0; i < 3; i++) S.wall(-g + i * g * 2 / 3, -g + (i + 1) * g * 2 / 3, y0 + j * h, y0 + (j + 1) * h, d, pane(SKY, pick(id, j, w, i)), .95, .8);
  if (post && lod < 2) for (const s of [-1, 1]) S.box(s < 0 ? -g - post : g, s < 0 ? -g : g + post, y0, y1, d - .2, d + .4, PIER, lod ? 'btu' : 'btu');
  if (lod) return;
  S.fine(P => { for (let j = 0; j < n; j++) { const y = y0 + j * h; for (const v of [.05, .8, 2.9]) P.box(-g, g, y + v, y + v + .07, d, d + .06, FRAME, 'blrtu'); for (const i of [-1, 0, 1]) { const u = i * g * .66; for (const e of [-.95, .95]) P.box(u + e - .035, u + e + .035, y, y + h, d, d + .06, FRAME, 'blrtu'); P.box(u - .55, u + .55, y + 1.9, y + 2.5, d, d + .09, FRAME, 'blrtu'); } } });
}
const turned = (F, [u0, u1, d0, d1], i) => { const wide = i % 2 ? d1 - d0 : u1 - u0, deep = i % 2 ? u1 - u0 : d1 - d0; return [F.sub((u0 + u1) / 2, 0, (d0 + d1) / 2, -i * Math.PI / 2).sub(0, 0, deep / 2), wide / 2]; };
/** one step of the tower: its cap with cut corners, and what is below the cap on the sides that can be seen (0 front, 1 right, 2 back, 3 left) */
function step(F, box, top, seen, low, lod, id) {
  const y = top - SLOPE - CAP, t = y + CAP, lid = [];
  if (lod === 2) { for (const i of seen) { const [S, w] = turned(F, box, i), o = w * .65; S.wall(-w, w, y, top - .4, 0, STONE); for (const r of [1, 2]) S.wall(-o, o, y + r * H + .3, y + (r + 1) * H - .35, .06, tinted(DIM[r])); low(S, w, y, i); } const [a, b, d0, d1] = box; F.box(a, b, top - .5, top - .4, d0, d1, ROOF, 'fblru'); return; }
  F.box(box[0] + 1.15, box[1] - 1.15, 0, top - .8, box[2] + 1.15, box[3] - 1.15, CORE, 'tu', .7); // the body behind the glass
  for (let i = 0; i < 4; i++) {
    const [S, w] = turned(F, box, i), open = seen.includes(i), n = seen.includes((i + 1) % 4);
    if (open) { cap(S, w, y, lod, id + i); low(S, w, y, i); }
    if (open || n) S.face([[w - C, y, 0], [w, y, -C], [w, t, -C], [w - C, t, 0]], EDGE, .95);
    if (open && lod < 2) { S.face([[-w, y, -C], [w, y, -C], [w - C, y, 0], [-w + C, y, 0]], SHADE, .5); if (!lod) for (const s of [-1, 1]) S.bar([s * (w - 1.6), y - 1.7, -.75], [s * (w - .5), y + .1, -.55], .26, PIER); }
    S.face([[-w + C, t, 0], [w - C, t, 0], [w - C - .4, top, -.95], [-w + C + .4, top, -.95]], EDGE); S.face([[w - C, t, 0], [w, t, -C], [w - .95, top, -C - .4], [w - C - .4, top, -.95]], EDGE);
    lid.push(S.at(-w + C + .4, top, -.95), S.at(w - C - .4, top, -.95));
  }
  F.m.face(lid, lid.map(p => [p[0] / 3, p[2] / 3]), ROOF.c, 1, ROOF.l);
}
/** the brick side: pale lines, a small window or a carved panel in each field */
function panels(S, w, y0, y1, lod, cols = 3) {
  S.wall(-w, w, y0, y1, 0, PINK, .8, 1); const n = Math.round((y1 - y0) / H), h = (y1 - y0) / n, c = 2 * w / cols;
  for (let j = 0; j < n; j++) {
    const y = y0 + j * h; if (lod === 2) { if (j % 4 === 1) S.wall(-w + 1, w - 1, y + 1, y + 2.6, .03, tinted(DIM[j % 4])); continue; }
    S.box(-w, w, y - .12, y + .12, 0, .1, LINE, 'blr');
    for (let i = 0; i < cols; i++) { const u = -w + (i + .5) * c; if (j === n - 1) S.wall(u - c * .38, u + c * .38, y + 1.9, y + 3.2, .03, JALI); else S.wall(u - .75, u + .75, y + .95, y + 2.75, .03, pane(DIM, pick(i, j, w))); if (!lod) S.fine(P => { P.box(u - 1, u + 1, y + .72, y + .92, 0, .14, LINE, 'b'); P.box(u - .05, u + .05, y + .95, y + 2.75, .03, .08, FRAME, 'btu'); }); }
  }
  if (lod < 2) for (let i = 0; i <= cols; i++) S.box(-w + i * c - .12, -w + i * c + .12, y0, y1, 0, .1, LINE, 'btu');
}
/** the entrance in front: brick panels on a stone frame, cut corners, open below with a zigzag edge */
function porch(F, lod) {
  const w = 7.2, c = 2.6, back = -9, lowest = 5.4, top = 14;
  const side = (S, h, cols) => {
    S.wall(-h, h, lowest, top, 0, BRICK, .8, 1);
    for (let r = 0; r < 2; r++) for (let i = 0; i < cols; i++) { const f = 2 * h / cols, u = -h + (i + .5) * f, v = 6.6 + r * 3.7; if (lod < 2 && cols > 1) S.wall(u - f * .28, u + f * .28, v + .55, v + 2.7, .04, JALI); if (!lod) S.fine(P => { for (const s of [-1, 1]) { P.box(u + s * f * .3 - .08, u + s * f * .3 + .08, v + .4, v + 2.85, 0, .1, LINE, 'b'); P.box(u - f * .3, u + f * .3, v + 1.62 + s * 1.2 - .08, v + 1.62 + s * 1.2 + .08, 0, .1, LINE, 'b'); } }); }
    for (const v of [lowest, 9.95, top - .5]) S.box(-h, h, v, v + .4, 0, .22, STONE, 'blr');
    for (let i = 0; i <= cols; i++) { const u = -h + i * 2 * h / cols; S.box(u - .2, u + .2, lowest, top, 0, .2, STONE, 'btu'); }
    for (const s of [-1, 1]) S.box(s * (h - .35) - .35, s * (h - .35) + .35, 0, lowest, -.7, 0, STONE, 'tu');
    if (lod < 2 && cols > 1) for (const s of [-1, 1]) S.bar([s * (h - .5), 2.4, -.3], [s * (h - 3), lowest, -.3], .3, STONE);
  };
  if (lod === 2) { F.box(-w, w, lowest, top, back, 0, BRICK, 'b'); F.box(-w + 1, w - 1, 0, lowest, back, -2, DARK, 'bt'); return; }
  side(F, w - c, 3); for (const s of [-1, 1]) { side(F.sub(s * (w - c / 2), 0, -c / 2, -s * Math.PI / 4), c / Math.SQRT2, 1); side(F.sub(s * w, 0, (back - c) / 2, -s * Math.PI / 2), (-back - c) / 2, 2); }
  const O = [[-w + c, 0], [w - c, 0], [w, -c], [w, back], [-w, back], [-w, -c]], lid = v => O.map(([u, d]) => [u, v, d]);
  F.face(lid(top), ROOF); F.face(lid(lowest).reverse(), SHADE, .5);
  F.box(-3.4, 3.4, top, top + .5, -7, -2, STONE, 'bu'); F.box(-1.4, 1.4, top + .5, top + 1.3, -5.6, -3.2, WHITE, 'bu');
  F.wall(-w + .8, w - .8, 0, lowest, back + .05, cool, .7, .5, [6, 1]);
  F.box(-3, 3, lowest - .22, lowest - .1, -6, -3, mat(L.METAL, 0xffe2b0, night(.8)), 't');
}

function draw(F, lod) {
  porch(F.sub(0, 0, -.35), lod);
  const B = F.sub(0, 0, -9), X = 20.6, IN = 7.8;
  // front step: caps left, middle and right; under the outer ones glass, a carved band, a second small zigzag and glass to the ground
  const front = (S, w, y, i) => { glass(S, w, 13.9, y, lod, i); const o = w - 1.1;
    if (lod === 2) { S.wall(-w + 1, w - 1, 0, 13.9, -.5, SKY[1], .7); return; }
    S.box(-o, o, 12.2, 13.9, -.95, -.3, PINK, 'b'); if (!lod) for (const e of [-1, 0, 1]) S.wall(e * o * .62 - 1.4, e * o * .62 + 1.4, 12.5, 13.6, -.27, JALI);
    const P = S.sub(0, 0, -.3); for (const s of [-1, 1]) P.box(s < 0 ? -o : 4.65, s < 0 ? -4.65 : o, 8.6, 12.2, -.65, 0, PINK, 'bt'); zigzag(P, 8.6, 1, 4.65, PINK, lod); glass(S, w, 0, 12.2, lod, i + 3); };
  for (const s of [-1, 1]) {
    const box = (a, b, d0, d1) => s < 0 ? [-b, -a, d0, d1] : [a, b, d0, d1], out = s < 0 ? 3 : 1;
    step(B, box(6.4, X, -13, 0), 33.5, [0, out], front, lod, 1 + s);
    step(B, box(IN, X, -23, -9), 50, [0, out], (S, w, y) => glass(S, w, 32.6, y, lod, 5 + s), lod, 5 + s);
    step(B, box(IN, X, -35, -21), 63.4, [0, out, 2], (S, w, y, i) => { if (i !== 2) glass(S, w, 48.8, y, lod, 9 + s); else panels(S, w, 0, y, lod); }, lod, 9 + s);
    const side = (d0, d1, y1) => panels(B.sub(s * (X - .4), 0, (d0 + d1) / 2, -s * Math.PI / 2), (d1 - d0) / 2, 0, y1, lod); side(-23, -13, 33.4); side(-35, -23, 49.8);
    B.box(...(s < 0 ? [-X + .4, -IN] : [IN, X - .4]), 49, 49.8, -35, -23, ROOF, 'bu'); B.box(...(s < 0 ? [-X + .4, -IN] : [IN, X - .4]), 32.6, 33.4, -23, -13, ROOF, 'bu');
    // blind shafts and the strip of glass between them and the middle tower
    B.prism((s < 0 ? [[-11.6, -17], [-10.4, -15.8], [-6, -15.8], [-6, -25], [-11.6, -25]] : [[6, -15.8], [10.4, -15.8], [11.6, -17], [11.6, -25], [6, -25]]), 49, 67.6, PIER);
    const G = B.sub(s * 7, 0, -7.4); G.wall(-.95, .95, 32, 62, 0, SKY[0], .8); if (!lod) G.fine(P => { for (let y = 34; y < 62; y += H / 3) P.box(-.95, .95, y, y + .07, 0, .05, FRAME, 'blrtu'); });
  }
  step(B, [-6.3, 6.3, -12, .9], 34.2, [0], (S, w, y) => glass(S, w, 0, y, lod, 21), lod, 20);
  step(B, [-6.6, 6.6, -17, -4], 70.9, [0, 1, 3], (S, w, y, i) => { if (i) return glass(S, w, 48, y, lod, 24 + i); brace(S, w, y, lod); }, lod, 24);
  B.box(-5.6, 5.6, 60, 74.2, -31, -16.5, PIER, 'u'); B.box(-7.4, 7.4, 0, 63, -35.4, -30, PIER, 'fu');
  B.box(-8, 8, 0, 33, -12, -1.7, CORE, 'btu', .8); B.box(-9.5, 9.5, 33, 63, -21, -7.6, CORE, 'btu', .8); // glass between the blocks
  // the name on the front step
  const h = 1.75, text = 'STATE LIFE', wide = reach(text, h); if (lod === 2) return; letters(B, text, -wide / 2 + 1, 34.4, .2, h, RED, { thick: lod ? 0 : .22 });
  B.face([[-wide / 2 - 1.5, 34.4, .3], [-wide / 2 + .3, 34.4, .3], [-wide / 2 + .3, 36.1, .3], [-wide / 2 - 1.5, 36.1, .3]], BLUE);
  for (let u = -wide / 2; u < wide / 2 + 1; u += 2.4) B.bar([u, 34.1, .1], [u, 35.9, .1], .05, FRAME);
}
/** the middle tower: one floor of glass, then beams with V braces that point down and up in turn */
function brace(S, w, y, lod) {
  const g = w - 1.25; glass(S, w, y - H, y, lod, 30, -.95, 0);
  for (const s of [-1, 1]) S.box(s < 0 ? -w + .2 : g, s < 0 ? -g : w - .2, 33, y, -1.2, -.4, PIER, 'btu');
  for (let j = 0; j < 6; j++) {
    const top = y - H - j * H, low = Math.max(33, top - H); if (top <= 33) break;
    S.wall(-g, g, low, top, -.95, pane(SKY, j * 4 + 2), .9); if (lod === 2) continue;
    S.box(-g, g, top - .62, top, -1, -.55, PIER, 'blr');
    for (const s of [-1, 1]) { const up = j % 2, a = [s * (g - .1), up ? low : top - .6, -.72], b = [s * .35, up ? top - .6 : low, -.72]; S.bar(a, b, .26, PIER); }
    if (!lod) S.fine(P => { for (const u of [-g / 2, 0, g / 2]) P.box(u - .04, u + .04, low, top, -.95, -.88, FRAME, 'btu'); P.box(-g, g, low + 1.6, low + 1.67, -.95, -.88, FRAME, 'blrtu'); });
  }
}

export default landmark('stateLifeTower', -33.7, -12704, 148.2, [42, 46, 75], draw, {
  clears: [56, 123], // the plain block of the map stands further back on the same plot
  lights: [{ u: 0, v: 0, d: 1, colour: 0xffdfab, power: .8, radius: 10 }],
});
