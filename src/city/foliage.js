// Crowns made of leaf cards. A card is a small folded sheet with a cut-out picture of many leaves (tools/city/leaves.py).
// Plain numbers only, for the city worker. Where a card has its numbers: aux = the way from the middle of the card to this
// corner in 1/64 m, and in the last byte how much it sways (0 to 127) and 128 for a card that stays when the tree is far.
// The shader (leaf.js) lets the others shrink and these grow, so the far form has the same outline when it takes over.
import { TREE } from './sizes.js';
export const GROW = [1.95, 1.6], STAY = [4, 12]; // beyond NEAR metres each fourth card stays and grows, beyond FLAT each twelfth one, and that once more
export const FLAT = 135;
export const TILE = { euca: [0, 1], round: [2], heart: [3], needles: [4], grass: [5], flowers: [6] }, BARK = { rough: .75, pale: .875 };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, sat = x => Math.min(1, Math.max(0, x)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => { const f = i => (a >> i & 255) + ((b >> i & 255) - (a >> i & 255)) * sat(t) | 0; return f(16) << 16 | f(8) << 8 | f(0); }, byte = x => Math.max(0, Math.min(255, Math.round(x * 64 + 128)));

/** small plants. One unit is their half width, and their height */
export const PLANTS = ['bush', 'bloom', 'tuft']; const ROOM = { bush: [0, 1.12, -.2, 1.06], bloom: [0, 1.12, -.2, 1.06], tuft: [0, .75, -.1, 1.02] };
export class Foliage {
  /** k: number of the species in sizes.js. Nothing leaves its room there */
  constructor(M, R, k, level) { this.M = M; this.R = R; this.level = level; this.near = !level; /* 0 near, 1 far, 2 flat */ this.n = 0; [this.foot, this.wide, this.low, this.high] = TREE[k] ?? ROOM[k]; this.low /= .92; this.shades = []; }
  put(p, n, u, v, c, ao, arm, last) { const i = this.M.v(p[0], p[1], p[2], n[0], n[1], n[2], u, v, c, ao, 0); this.M.aux.set([byte(arm[0]), byte(arm[1]), byte(arm[2]), last], i * 4); return i; }
  room(p) { const r = Math.hypot(p[0], p[2]), m = this.wide * .985, q = r > m ? m / r : 1; return [p[0] * q, Math.min(this.high * .995, Math.max(this.low * 1.01, p[1])), p[2] * q]; }
  /** a round limb through points, smooth at its joints */
  limb(pts, r, bark, c, n = 6) {
    if (this.level > 1 && n < 8) { if (n < 5 && pts.length < 3) return; pts = [pts[0], pts.at(-1)]; r = [r[0], r.at(-1)]; } /* far away a limb is one straight piece */ n = this.near ? n : n > 7 ? 6 - this.level : 3;  let old = null, up = 0; for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(s, d); if (i) up += Math.hypot(...pts[i].map((q, j) => q - pts[i - 1][j]));
      const ring = Array.from({ length: n + 1 }, (_, j) => { const w = j / n * 6.2832, x = Math.cos(w), y = Math.sin(w), m = [0, 1, 2].map(q => s[q] * x + t[q] * y), e = j / n; return this.put(pts[i].map((q, z) => q + m[z] * r[i]), m, bark + .001 + e * .123, (pts[i][1] + up) * .125, c, .55 + .45 * sat(pts[i][1] / 1.2) - .25 * sat((pts[i][1] - this.low) / 3), [0, 0, 0], 0); });
      if (old) for (let j = 0; j < n; j++) { this.M.tri(old[j], ring[j], old[j + 1]); this.M.tri(old[j + 1], ring[j], ring[j + 1]); } old = ring; }
  }
  /** c: middle, d: the way the twig hangs, side: across it. light( p ) gives the normal, the shade and the colour at a corner */
  card(c, d, side, size, tile, light, sway) {
    const { level, near, R } = this, no = this.n++, keep = no % STAY[1] === 0 ? 2 : no % STAY[0] === 0 ? 1 : 0, flip = R.is(.5) ? -1 : 1, fold = R.in(.10, .24) * (R.is(.5) ? 1 : -1); if (keep < level) return; c = this.room(c);
    const z = cross(d, side), all = this.same ? [1, 1, 1] : [1, GROW[0], GROW[0] * GROW[1]], big = all[keep], own = all[level], u0 = tile % 3 * .25, v0 = Math.floor(tile / 3) * .25 + (near ? 0 : 1), id = []; // the picture repeats downwards: a place one further down says that this is a far form
    for (const t of [0, 1]) for (const s of near ? [-1, 0, 1] : [-1, 1]) {
      const o = this.room([0, 1, 2].map(i => c[i] + size * big * (d[i] * (t - .5) + side[i] * s * .5 + z[i] * (s ? -.5 : .5) * fold))).map((q, i) => (q - c[i]) / big * own), p = o.map((q, i) => c[i] + q), L = light(o.map((q, i) => c[i] + q / own * big));
      id.push(this.put(p, L.n, u0 + .003 + (s * flip + 1) * .122, v0 + .003 + t * .244, L.c, L.ao, level < 2 && !(this.same && keep) ? o : [0, 0, 0], (keep > level ? 128 : 0) + Math.min(127, sway * (.35 + .65 * t))));
    }
    const [a, b, e, f, g, h] = id, q = (i, j, k) => this.M.tri(i, j, k); if (near) { q(a, f, b); q(b, f, g); q(b, g, e); q(e, g, h); } else { q(a, e, b); q(b, e, f); }
    if (keep >= Math.max(1, level)) this.shades.push([c, d, side, size * all[Math.max(1, level)]]);
  }
  /** leaves on uneven masses [x, y, z, rx, ry, rz]. o: tile list, count, size, hang 0 to 1, colours from the inside out */
  crown(masses, o) {
    const { R } = this, top = Math.max(...masses.map(m => m[1] + m[4])), low = Math.min(...masses.map(m => m[1] - m[4])), mid = [0, (top + low) / 2, 0], W = masses.reduce((s, m) => s + m[3] * m[4], 0); let far = 0; for (const m of masses) { mid[0] += m[0] / masses.length; mid[2] += m[2] / masses.length; } for (const m of masses) far = Math.max(far, Math.hypot(m[0] - mid[0], m[2] - mid[2]) + m[3]);
    const whole = p => Math.hypot((p[0] - mid[0]) / far, (p[1] - mid[1]) / (top - low) * 2, (p[2] - mid[2]) / far), jobs = [];
    for (const m of masses) { const n = Math.round(o.count * m[3] * m[4] / W), turn = R() * 6.28; for (let i = 0; i < n; i++) {
      const h = 1 - (i + .5) / n * 2, a = turn + i * 2.39996 + R.in(-.3, .3), q = Math.sqrt(1 - h * h), u = [Math.cos(a) * q, h, Math.sin(a) * q], z = R(), k = z < .2 ? R.in(.25, .55) : z > .86 ? R.in(1, 1.2) : R.in(.64, .96), c = [m[0] + u[0] * m[3] * k, m[1] + u[1] * m[4] * k, m[2] + u[2] * m[5] * k];
      if (masses.some(b => b !== m && Math.hypot((c[0] - b[0]) / b[3], (c[1] - b[1]) / b[4], (c[2] - b[2]) / b[5]) < .5)) continue; jobs.push([m, u, c, k]); } }
    for (let i = jobs.length; i > 1;) { const j = Math.floor(R() * i--); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
    for (const [m, u, c, k] of jobs) {
      const d = norm([u[0] * (1 - o.hang * .6) + R.in(-.45, .45), -o.hang * 1.5 + u[1] * (1 - o.hang) * .8 + R.in(-.35, .35), u[2] * (1 - o.hang * .6) + R.in(-.45, .45)]);
      let s = cross(d, norm([u[0] + R.in(-.75, .75), u[1] + R.in(-.5, .5), u[2] + R.in(-.75, .75)])); s = norm(Math.hypot(...s) < .1 ? cross(d, [1, 0, 0]) : s); const tone = R.in(-.22, .22);
      const light = p => { const a = [0, 1, 2].map(i => (p[i] - m[i]) / m[3 + i]), w = whole(p), own = Math.hypot(...a), out = sat((w - .35) * 1.35), n = norm([a[0] * .8 + (p[0] - mid[0]) / far * .7, a[1] * .8 + (p[1] - mid[1]) / (top - low) * 1.2 + .12, a[2] * .8 + (p[2] - mid[2]) / far * .7]), up = sat(a[1] * .35 + .5);
        return { n, ao: .20 + .80 * sat(out * .55 + sat(own * 1.1 - .25) * .30 + up * .25), c: mix(o.col[0], o.col[1], .15 + out * .35 + up * .3 + sat(own - .4) * .25 + tone) }; };
      this.card(c, d, s, o.size * R.in(.82, 1.18), o.tiles[Math.floor(R() * o.tiles.length)], light, o.sway * (.4 + .6 * k)); }
  }
  /** what throws the shadow: the limbs, and a ragged leaf in place of each far card, without a cut-out picture */
  done(leaves) { const { M } = this; M.hush(() => { for (const [c, d, s, l] of this.shades) for (const e of [-1, 1]) { const at = (t, w) => this.put(this.room([0, 1, 2].map(i => c[i] + l * (d[i] * t + s[i] * w * e))), [0, 1, 0], 0, 0, 0, 1, [0, 0, 0], 0); M.tri(at(-.42, .04), at(-.12, .40), at(.10, .06)); M.tri(at(-.02, .12), at(.40, .24), at(.22, -.04)); } }); const g = M.done(0, 0, 0); g.leafy = true; g.wood = leaves; return g; }
}

const about = (R, x, z, by) => [x + R.in(-by, by), z + R.in(-by, by)];
/** tall and pale. The stem parts into some rising limbs, each one ends in its own hanging cloud of fine leaves, with sky between */
function eucalyptus(f, v) {
  const { R } = f, n = [12, 13, 11][v], lean = [.25, -.35, .5][v], turn = R() * 6.28, P = y => [lean * (y / 12) ** 2 * 1.6 + .10 * Math.sin(y * .9 + turn), y, .12 * Math.sin(y * .7 + turn * 2)], masses = [], limbs = [], first = [4.4, 5.2, 3.9][v];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), y = first + t * 5.4, a = turn + i * 2.3 + R.in(-.3, .3), l = (1 - t * .55) * R.in(.95, 1.95) * [1, .9, 1.1][v], up = R.in(1.3, 1.9), p = P(y - .2), e = [p[0] + Math.cos(a) * l, y + up, p[2] + Math.sin(a) * l], r = (1 - t * .2) * R.in(.62, .98); limbs.push([p, [p[0] + Math.cos(a) * l * .55, y + up * .42, p[2] + Math.sin(a) * l * .55], e, t]); masses.push([e[0], e[1] - .1, e[2], r, r * R.in(1.0, 1.25), r]); }
  const e = P(11.5); masses.push([e[0], 11.5, e[2], .95, 1.3, .95], [P(8.8)[0], 8.8, P(8.8)[2], .8, 1.1, .8]);
  f.crown(masses, { tiles: TILE.euca, count: 170, size: 1.24, hang: .92, sway: 110, col: [0x43544a, 0x8d9f86] }); const leaves = f.M.t, c = 0xddd3c4;
  f.limb([0, .3, 1.4, 3, 5, 7.2, 9.4, 11.4].map(y => y ? P(y) : [P(0)[0], -.1, P(0)[2]]), [.33, .25, .215, .19, .16, .115, .07, .02], BARK.pale, c, 8); for (const [a, b, e, t] of limbs) f.limb([a, b, e], [.095 - t * .045, .06 - t * .025, .018], BARK.pale, c, 4); return leaves;
}
/** a trunk that parts low into limbs, each with some heaps of leaves of different size, and holes between them */
function broad(f, o) {
  const { R } = f, { fork, n, reach, rise, r, flat, crownTop, lean = 0, trunk: w, bark: c, loose = 0 } = o, turn = R() * 6.28, F = [lean, fork, R.in(-.1, .1)], masses = [], limbs = [], heap = (e, q) => masses.push([...e, q * R.in(.9, 1.15), q * flat * R.in(.85, 1.15), q * R.in(.9, 1.15)]);
  for (let i = 0; i < n; i++) { // the first limbs go wide, the last ones up
    const t = i / (n - 1), a = turn + i * 2.39996 + R.in(-.3, .3), l = reach * (1 - t * .85) * R.in(.8, 1.1), y = fork + rise + (crownTop - fork - rise) * t ** .9 * R.in(.85, 1.05), e = [F[0] + Math.cos(a) * l, y, F[2] + Math.sin(a) * l], q = r * R.in(.8, 1.15) * (1 - t * .12); limbs.push([e, t]); heap(e, q);
    const b = a + (R.is(.5) ? 1 : -1) * R.in(.5, 1.0), g = l * .62 + .25, h = [F[0] + Math.cos(b) * g, y + R.in(-.15, .75), F[2] + Math.sin(b) * g]; heap(h, q * R.in(.55, .78));
    if (R.is(loose)) { const s = 1.22 + t * .1, x = [F[0] + (e[0] - F[0]) * s, Math.min(y + q * flat * R.in(.35, .8), f.high - q * .42 - .45), F[2] + (e[2] - F[2]) * s]; limbs.push([x, 1]); heap(x, q * .42); } } // a bough that leaves the round
  f.crown(masses, o); const leaves = f.M.t, at = q => [F[0] * q, F[1] * q, F[2] * q];
  f.limb([[0, -.1, 0], [lean * .08, .25, 0], [lean * .45 + .04, fork * .5, F[2] * .4], [lean * .8, fork * .82, F[2] * .8], [F[0], fork + .25, F[2]]], [w * 1.5, w * 1.1, w * .9, w * .85, w * .5], BARK.rough, c, 8);
  for (const [e, t] of limbs) { const s = at(.84), m = [F[0] + (e[0] - F[0]) * .45 + R.in(-.15, .15), F[1] + (e[1] - F[1]) * .42, F[2] + (e[2] - F[2]) * .45 + R.in(-.15, .15)], k = 1 - t * .3; f.limb([s, [s[0] * .5 + m[0] * .5 + (m[0] - s[0]) * .08, s[1] * .55 + m[1] * .45, s[2] * .5 + m[2] * .5 + (m[2] - s[2]) * .08], m, e], [w * .62 * k, w * .5 * k, w * .34 * k, w * .08], BARK.rough, c, 6); if (f.near) for (let i = 0; i < 2; i++) { const a = R() * 6.28; f.limb([m, [m[0] + Math.cos(a) * .9, m[1] + R.in(.5, 1.0), m[2] + Math.sin(a) * .9]], [w * .22, w * .04], BARK.rough, c, 4); } } return leaves;
}
/** the chir pine: a long bare stem, then whorls of boughs that turn up at their ends, each with its own soft tuft of long needles */
function pine(f, v) {
  const { R } = f, turn = R() * 6.28, lean = [.1, -.3, .3][v], P = y => [lean * (y / 9) ** 2, y, .06 * Math.sin(y + turn)], first = [4.7, 5.4, 4.1][v], rings = [5, 4, 6][v], masses = [], limbs = [];
  for (let i = 0; i < rings; i++) { const t = i / (rings - 1), y = first + (8.7 - first) * t, n = t > .9 ? 2 : t > .5 ? 3 : 4; for (let j = 0; j < n; j++) {
    const a = turn + i * 1.1 + j / n * 6.283 + R.in(-.3, .3), l = (1.85 - t * 1.25) * R.in(.72, 1.1), p = P(y - .85), e = [p[0] + Math.cos(a) * l, y + R.in(.0, .45), p[2] + Math.sin(a) * l], r = (.74 - t * .16) * R.in(.8, 1.15); limbs.push([p, [p[0] + Math.cos(a) * l * .6, y - .38, p[2] + Math.sin(a) * l * .6], e]); masses.push([e[0], e[1] + .12, e[2], r, r * .62, r]);
    if (l > 1.2) masses.push([p[0] + Math.cos(a) * l * .5, y + .1, p[2] + Math.sin(a) * l * .5, r * .6, r * .4, r * .6]); } }
  const e = P(9.2); masses.push([e[0], 9.25, e[2], .55, .6, .55]); f.crown(masses, { tiles: TILE.needles, count: 165, size: .98, hang: .22, sway: 45, col: [0x33482c, 0x8b9c58] }); const leaves = f.M.t;
  f.limb([0, .3, 1.6, 3.2, 5, 6.8, 8.4, 9.4].map(y => y ? P(y) : [P(0)[0], -.1, P(0)[2]]), [.31, .23, .195, .175, .15, .11, .06, .02], BARK.rough, 0x9c8672, 8); for (const l of limbs) f.limb(l, [.055, .04, .014], BARK.rough, 0x9c8672, 4); return leaves;
}
/** the new kinds: three forms of each */
export const KINDS = {
  pine,
  eucalyptus,
  shisham: (f, v) => broad(f, { fork: [2.6, 3.0, 2.3][v], lean: [.25, -.35, .15][v], n: [7, 6, 8][v], reach: [2.3, 2.0, 2.5][v], rise: [2.0, 1.7, 2.1][v], r: 1.12, flat: .8, crownTop: [7.3, 7.5, 6.9][v], tiles: TILE.round, count: 250, size: 1.3, hang: .55, sway: 70, trunk: .21, bark: 0xa8957f, col: [0x33532f, 0x76944e] }),
  mulberry: (f, v) => broad(f, { fork: [1.5, 1.7, 1.4][v], lean: [.1, .2, -.2][v], n: [6, 5, 7][v], reach: [2.15, 1.95, 2.3][v], rise: [1.35, 1.3, 1.4][v], r: .70, flat: .72, loose: 1, crownTop: [4.5, 4.6, 4.35][v], tiles: TILE.heart, count: 150, size: .88, hang: .5, sway: 60, trunk: .16, bark: 0xa39a8c, col: [0x2f4a2b, 0x86a357] }),
};
/** a loose round bush, low in the grass. Lower leaves are dark */
const bush = (f, v, col, flowers) => {
  const { R } = f, masses = [[0, .30, 0, .74, .50, .74]]; for (let i = 0; i < 4; i++) { const a = i * 1.57 + R.in(-.4, .4) + v, r = R.in(.34, .52); masses.push([Math.cos(a) * .52, R.in(.12, .58), Math.sin(a) * .52, r, r * .72, r]); }
  f.crown(masses, { tiles: TILE.round, count: 38, size: .66, hang: -.05, sway: 14, col }); if (flowers) f.crown(masses.map(m => [...m.slice(0, 3), m[3] * 1.12, m[4] * 1.12, m[5] * 1.12]), { tiles: TILE.flowers, count: 15, size: .5, hang: -.1, sway: 14, col: flowers }); return f.M.t;
};
const SMALL = {
  bush: (f, v) => bush(f, v, [[0x34502a, 0x86a04c], [0x3a5430, 0x93a65a], [0x2f4a2c, 0x7c9850]][v]),
  bloom: (f, v) => bush(f, v, [0x34502a, 0x86a04c], [[0xb35a14, 0xf0a030], [0xa8431c, 0xee8a34], [0xa02a60, 0xec6aa0]][v]),
  tuft(f, v) { const { R } = f; f.same = true; for (let i = 0; i < 6; i++) { const a = i * 1.07 + v, h = R.in(.78, 1), c = R.in(0, .12); f.card([Math.cos(a) * c, h * .48, Math.sin(a) * c], norm([R.in(-.12, .12), 1, R.in(-.12, .12)]), norm([Math.cos(a), 0, Math.sin(a)]), h, TILE.grass[0], p => ({ n: norm([p[0] * .5, .9, p[2] * .5]), ao: .35 + .65 * sat(p[1] * 1.3), c: mix([0x5f6a34, 0x6f7040, 0x56682f][v], [0xb4b468, 0xcabd80, 0x9db05a][v], p[1]) }), 60); } return f.M.t; },
};
/** a small plant: name of PLANTS, level 0 near, 1 far, 2 flat, one of its forms */
export function smallPlant(M, R, name, level, v) { const f = new Foliage(M, R, name, level); return f.done(SMALL[name](f, v)); }
export function leafyTree(M, R, k, name, level, v) { const f = new Foliage(M, R, k, level); return f.done(KINDS[name](f, v)); }
