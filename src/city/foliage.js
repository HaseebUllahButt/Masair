// Crowns made of leaf cards. A card is a small folded sheet with a cut-out picture of many leaves (tools/city/leaves.py).
// Plain numbers only, for the city worker. Where a card has its numbers: aux = the way from the middle of the card to this
// corner in 1/64 m, and in the last byte how much it sways (0 to 127) and 128 for a card that stays when the tree is far.
// The shader (leaf.js) lets the others shrink and these grow, so the far form has the same outline when it takes over.
import { TREE } from './sizes.js';
export const GROW = [1.95, 1.6], STAY = [4, 12]; // beyond NEAR metres each fourth card stays and grows, beyond FLAT each twelfth one, and that once more
export const FLAT = 135;
export const TILE = { euca: [0, 1], round: [2], heart: [3], needles: [4], grass: [5], flowers: [6], feathers: [7], glossy: [8], ribbons: [9], fronds: [10, 11] }, BARK = { rough: .75, pale: .875 };
const len = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c) /* Math.hypot is slow, and this runs for each corner */, norm = v => { const l = len(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, sat = x => Math.min(1, Math.max(0, x)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => { const f = i => (a >> i & 255) + ((b >> i & 255) - (a >> i & 255)) * sat(t) | 0; return f(16) << 16 | f(8) << 8 | f(0); }, byte = x => Math.max(0, Math.min(255, Math.round(x * 64 + 128)));

/** small plants. One unit is their half width, and their height */
export const PLANTS = ['bush', 'bloom', 'tuft', 'thicket', 'hedge', 'posy', 'palm', 'bough', 'yucca', 'fir']; const ROOM = { yucca: [.05, .40, -.1, 1.04], fir: [.05, .36, -.1, 1.03], bough: [0, 1.2, -1.15, 1.06], palm: [0, 1.05, -.62, 1.06], posy: [0, 1.12, -.2, 1.06], thicket: [0, 1.16, -.2, 1.04], hedge: [0, 1.45, -.2, 1.06], bush: [0, 1.12, -.2, 1.06], bloom: [0, 1.12, -.2, 1.06], tuft: [0, .75, -.1, 1.02] };
export class Foliage {
  /** k: number of the species in sizes.js. Nothing leaves its room there */
  constructor(R, k) { this.R = R; this.ops = []; this.n = 0; [this.foot, this.wide, this.low, this.high] = TREE[k] ?? ROOM[k]; this.low /= .92; this.shades = []; this.tree = !!TREE[k]; }
  put(p, n, u, v, c, ao, arm, last) { const i = this.M.v(p[0], p[1], p[2], n[0], n[1], n[2], u, v, c, ao, 0); this.M.aux.set([byte(arm[0]), byte(arm[1]), byte(arm[2]), last], i * 4); return i; }
  room(p) { const r = len(p[0], p[2]), m = this.wide * .985, q = r > m ? m / r : 1; return [p[0] * q, Math.min(this.high * .995, Math.max(this.low * 1.01, p[1])), p[2] * q]; }
  /** a round limb through points, smooth at its joints */
  limb(...a) { this.ops.push(() => this.drawLimb(...a)); }
  /** c: its colour, or [ at the foot, from 2.5 m up ] */
  drawLimb(pts, r, bark, c, n = 6) {
    if (this.level > 1 && n < 8) { if (n < 5 && pts.length < 3) return; pts = [pts[0], pts.at(-1)]; r = [r[0], r.at(-1)]; } /* far away a limb is one straight piece */ n = this.near ? n : n > 7 ? 6 - this.level : 3;  let old = null, up = 0; for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(s, d); if (i) up += Math.hypot(...pts[i].map((q, j) => q - pts[i - 1][j]));
      const ring = Array.from({ length: n + 1 }, (_, j) => { const w = j / n * 6.2832, x = Math.cos(w), y = Math.sin(w), m = [0, 1, 2].map(q => s[q] * x + t[q] * y), e = j / n; return this.put(pts[i].map((q, z) => q + m[z] * r[i]), m, bark + .001 + e * .123, (pts[i][1] + up) * .125, Array.isArray(c) ? mix(c[0], c[1], sat(pts[i][1] / 2.5)) : c, .55 + .45 * sat(pts[i][1] / 1.2) - .25 * sat((pts[i][1] - this.low) / 3), [0, 0, 0], 0); });
      if (old) for (let j = 0; j < n; j++) { this.M.tri(old[j], ring[j], old[j + 1]); this.M.tri(old[j + 1], ring[j], ring[j + 1]); } old = ring; }
  }
  /** c: middle, d: the way the twig hangs, side: across it. light( p ) gives the normal, the shade and the colour at a corner */
  card(c, d, side, size, tile, light, sway) {
    const { R } = this, no = this.n++, flip = R.is(.5) ? -1 : 1, fold = R.in(.10, .24) * (R.is(.5) ? 1 : -1), keep = no % STAY[1] === 0 ? 2 : no % (this.most ?? STAY[0]) === 0 ? 1 : 0; c = this.room(c); this.ops.push(() => { if (keep >= this.level) this.drawCard(c, d, side, size, tile, light, sway, flip, fold, keep); });
  }
  drawCard(c, d, side, size, tile, light, sway, flip, fold, keep) {
    const { level, near } = this, folded = near || level === 1 && this.tree /* the same fold: the leaves stay where they are when the form changes */;
    const z = cross(d, side), all = this.same ? [1, 1, 1] : [1, GROW[0], GROW[0] * GROW[1]], big = all[keep], own = all[level], u0 = tile % 3 * .25, v0 = Math.floor(tile / 3) * .25 + (near ? 0 : 1), id = []; // the picture repeats downwards: a place one further down says that this is a far form
    for (const t of [0, 1]) for (const s of folded ? [-1, 0, 1] : [-1, 1]) {
      const o = this.room([0, 1, 2].map(i => c[i] + size * big * (d[i] * (t - .5) + side[i] * s * .5 + z[i] * (s ? -.5 : .5) * fold))).map((q, i) => (q - c[i]) / big * own), p = o.map((q, i) => c[i] + q), L = light(o.map((q, i) => c[i] + q / own * big));
      id.push(this.put(p, L.n, u0 + .003 + (s * flip + 1) * .122, v0 + .003 + t * .244, L.c, L.ao, level < 2 && !(this.same && keep) ? o : [0, 0, 0], (keep > level ? 128 : 0) + Math.min(127, sway * (.35 + .65 * t))));
    }
    const [a, b, e, f, g, h] = id, q = (i, j, k) => this.M.tri(i, j, k); if (folded) { q(a, f, b); q(b, f, g); q(b, g, e); q(e, g, h); } else { q(a, e, b); q(b, e, f); }
    if (keep >= Math.max(1, level)) this.shades.push([c, d, side, size * all[Math.max(1, level)]]);
  }
  /** the dark inside of thick green, so that nobody looks through it. rows: [height, half width, half depth], from the ground up */
  core(...a) { this.ops.push(() => this.drawCore(...a)); }
  drawCore(rows, n, c, turn = 0) {
    let old = null; for (const [y, w, d] of rows) { const ring = Array.from({ length: n }, (_, i) => { const a = turn + i / n * 6.2832, x = Math.cos(a), z = Math.sin(a), t = sat(y); return this.put([x * w, y, z * d], norm([x, .35 + t * .6, z]), BARK.rough + .01 + (i & 1) * .1, y * .5, c, .62 + .3 * t, [0, 0, 0], 0); });
      if (old) for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.M.tri(old[i], ring[i], old[j]); this.M.tri(old[j], ring[i], ring[j]); } old = ring; }
    for (let i = 1; i + 1 < n; i++) this.M.tri(old[0], old[i + 1], old[i]);
  }
  /** leaves on uneven masses [x, y, z, rx, ry, rz]. o: tile list, count, size, hang 0 to 1, colours from the inside out */
  crown(masses, o) {
    const { R } = this, top = Math.max(...masses.map(m => m[1] + m[4])), low = Math.min(...masses.map(m => m[1] - m[4])), mid = [0, (top + low) / 2, 0], W = masses.reduce((s, m) => s + m[3] * m[4], 0); let far = 0; for (const m of masses) { mid[0] += m[0] / masses.length; mid[2] += m[2] / masses.length; } for (const m of masses) far = Math.max(far, len(m[0] - mid[0], m[2] - mid[2]) + m[3]);
    const whole = p => len((p[0] - mid[0]) / far, (p[1] - mid[1]) / (top - low) * 2, (p[2] - mid[2]) / far), jobs = [];
    for (const m of masses) { const n = Math.round(o.count * m[3] * m[4] / W), turn = R() * 6.28; for (let i = 0; i < n; i++) {
      const h = 1 - (i + .5) / n * 2, a = turn + i * 2.39996 + R.in(-.3, .3), q = Math.sqrt(1 - h * h), u = [Math.cos(a) * q, h, Math.sin(a) * q], z = R(), k = z < .2 ? R.in(.25, .55) : z > .86 ? R.in(1, 1.2) : R.in(.64, .96), c = [m[0] + u[0] * m[3] * k, m[1] + u[1] * m[4] * k, m[2] + u[2] * m[5] * k];
      if (masses.some(b => b !== m && len((c[0] - b[0]) / b[3], (c[1] - b[1]) / b[4], (c[2] - b[2]) / b[5]) < .5)) continue; jobs.push([m, u, c, k]); } }
    for (let i = jobs.length; i > 1;) { const j = Math.floor(R() * i--); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
    for (const [m, u, c, k] of jobs) {
      const d = norm([u[0] * (1 - o.hang * .6) + R.in(-.45, .45), -o.hang * 1.5 + u[1] * (1 - o.hang) * .8 + R.in(-.35, .35), u[2] * (1 - o.hang * .6) + R.in(-.45, .45)]);
      let s = cross(d, norm([u[0] + R.in(-.75, .75), u[1] + R.in(-.5, .5), u[2] + R.in(-.75, .75)])); s = norm(Math.hypot(...s) < .1 ? cross(d, [1, 0, 0]) : s); const tone = R.in(-.22, .22);
      const light = p => { const a = [0, 1, 2].map(i => (p[i] - m[i]) / m[3 + i]), w = whole(p), own = Math.hypot(...a), out = sat((w - .35) * 1.35), n = norm([a[0] * .8 + (p[0] - mid[0]) / far * .7, a[1] * .8 + (p[1] - mid[1]) / (top - low) * 1.2 + .12, a[2] * .8 + (p[2] - mid[2]) / far * .7]), up = sat(a[1] * .35 + .5);
        return { n, ao: .20 + .80 * sat(out * .55 + sat(own * 1.1 - .25) * .30 + up * .25), c: mix(o.col[0], o.col[1], .15 + out * .35 + up * .3 + sat(own - .4) * .25 + tone) }; };
      this.card(c, d, s, o.size * R.in(.82, 1.18), o.tiles[Math.floor(R() * o.tiles.length)], light, o.sway * (.4 + .6 * k)); }
  }
  /** what throws the shadow: the limbs, and a ragged leaf in place of each far card, without a cut-out picture */
  mark() { return this.ops.length; }
  /** what only the near form has */
  close(grow) { const from = this.ops.length; grow(); for (let i = from; i < this.ops.length; i++) { const f = this.ops[i]; this.ops[i] = () => { if (!this.level) f(); }; } }
  /** level: 0 near, 1 far, 2 flat. A plant grows once, and all its forms are drawn from that. leaves: how many steps belong to the leaves */
  draw(M, level) { this.M = M; this.level = level; this.near = !level; this.shades = []; let leaves = 0; this.ops.forEach((f, i) => { f(); if (i === this.leaves - 1) leaves = M.t; }); return this.done(leaves); }
  done(leaves) { const { M } = this; M.hush(() => { for (const [c, d, s, l] of this.shades) for (const e of [-1, 1]) { const at = (t, w) => this.put(this.room([0, 1, 2].map(i => c[i] + l * (d[i] * t + s[i] * w * e))), [0, 1, 0], 0, 0, 0, 1, [0, 0, 0], 0); M.tri(at(-.42, .04), at(-.12, .40), at(.10, .06)); M.tri(at(-.02, .12), at(.40, .24), at(.22, -.04)); } }); const g = M.done(0, 0, 0); g.leafy = true; g.wood = leaves; return g; }
}

const about = (R, x, z, by) => [x + R.in(-by, by), z + R.in(-by, by)];
/** tall and pale. The stem parts into some rising limbs, each one ends in its own hanging cloud of fine leaves, with sky between */
function eucalyptus(f, v) {
  const { R } = f, n = [12, 13, 11][v], lean = [.25, -.35, .5][v], turn = R() * 6.28, P = y => [lean * (y / 12) ** 2 * 1.6 + .10 * Math.sin(y * .9 + turn), y, .12 * Math.sin(y * .7 + turn * 2)], masses = [], limbs = [], first = [4.4, 5.2, 3.9][v];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), y = first + t * 5.4, a = turn + i * 2.3 + R.in(-.3, .3), l = (1 - t * .55) * R.in(.95, 1.95) * [1, .9, 1.1][v], up = R.in(1.3, 1.9), p = P(y - .2), e = [p[0] + Math.cos(a) * l, y + up, p[2] + Math.sin(a) * l], r = (1 - t * .2) * R.in(.62, .98); limbs.push([p, [p[0] + Math.cos(a) * l * .55, y + up * .42, p[2] + Math.sin(a) * l * .55], e, t]); masses.push([e[0], e[1] - .1, e[2], r, r * R.in(1.0, 1.25), r]); }
  const e = P(11.5); masses.push([e[0], 11.5, e[2], .95, 1.3, .95], [P(8.8)[0], 8.8, P(8.8)[2], .8, 1.1, .8]);
  f.crown(masses, { tiles: TILE.euca, count: 170, size: 1.24, hang: .92, sway: 110, col: [0x43544a, 0x8d9f86] }); const leaves = f.mark(), c = 0xddd3c4;
  f.limb([0, .3, 1.4, 3, 5, 7.2, 9.4, 11.4].map(y => y ? P(y) : [P(0)[0], -.1, P(0)[2]]), [.33, .25, .215, .19, .16, .115, .07, .02], BARK.pale, c, 8); for (const [a, b, e, t] of limbs) f.limb([a, b, e], [.095 - t * .045, .06 - t * .025, .018], BARK.pale, c, 4); return leaves;
}
/** a trunk that parts low into limbs, each with some heaps of leaves of different size, and holes between them */
function broad(f, o) {
  const { R } = f, { fork, n, reach, rise, r, flat, crownTop, lean = 0, trunk: w, bark: c, loose = 0 } = o, turn = R() * 6.28, F = [lean, fork, R.in(-.1, .1)], masses = [], limbs = [], heap = (e, q) => masses.push([...e, q * R.in(.9, 1.15), q * flat * R.in(.85, 1.15), q * R.in(.9, 1.15)]);
  for (let i = 0; i < n; i++) { // the first limbs go wide, the last ones up
    const t = i / (n - 1), a = turn + i * 2.39996 + R.in(-.3, .3), l = reach * (1 - t * .85) * R.in(.8, 1.1), y = fork + rise + (crownTop - fork - rise) * t ** .9 * R.in(.85, 1.05), e = [F[0] + Math.cos(a) * l, y, F[2] + Math.sin(a) * l], q = r * R.in(.8, 1.15) * (1 - t * .12); limbs.push([e, t]); heap(e, q);
    const b = a + (R.is(.5) ? 1 : -1) * R.in(.5, 1.0), g = l * .62 + .25, h = [F[0] + Math.cos(b) * g, y + R.in(-.15, .75), F[2] + Math.sin(b) * g]; heap(h, q * R.in(.55, .78));
    if (R.is(loose)) { const s = 1.22 + t * .1, x = [F[0] + (e[0] - F[0]) * s, Math.min(y + q * flat * R.in(.35, .8), f.high - q * .42 - .45), F[2] + (e[2] - F[2]) * s]; limbs.push([x, 1]); heap(x, q * .42); } } // a bough that leaves the round
  f.crown(masses, o); const leaves = f.mark(), at = q => [F[0] * q, F[1] * q, F[2] * q];
  f.limb([[0, -.1, 0], [lean * .08, .25, 0], [lean * .45 + .04, fork * .5, F[2] * .4], [lean * .8, fork * .82, F[2] * .8], [F[0], fork + .25, F[2]]], [w * 1.5, w * 1.1, w * .9, w * .85, w * .5], BARK.rough, c, 8);
  for (const [e, t] of limbs) { const s = at(.84), m = [F[0] + (e[0] - F[0]) * .45 + R.in(-.15, .15), F[1] + (e[1] - F[1]) * .42, F[2] + (e[2] - F[2]) * .45 + R.in(-.15, .15)], k = 1 - t * .3; f.limb([s, [s[0] * .5 + m[0] * .5 + (m[0] - s[0]) * .08, s[1] * .55 + m[1] * .45, s[2] * .5 + m[2] * .5 + (m[2] - s[2]) * .08], m, e], [w * .62 * k, w * .5 * k, w * .34 * k, w * .08], BARK.rough, c, 6); f.close(() => { for (let i = 0; i < 2; i++) { const a = R() * 6.28; f.limb([m, [m[0] + Math.cos(a) * .9, m[1] + R.in(.5, 1.0), m[2] + Math.sin(a) * .9]], [w * .22, w * .04], BARK.rough, c, 4); } }); } return leaves;
}
/** the chir pine: a long bare stem, then whorls of boughs that turn up at their ends, each with its own soft tuft of long needles */
function pine(f, v) {
  const { R } = f, turn = R() * 6.28, lean = [.1, -.3, .3][v], P = y => [lean * (y / 9) ** 2, y, .06 * Math.sin(y + turn)], first = [5.3, 5.9, 4.7][v], layers = [5, 4, 5][v], limbs = [], pads = [];
  for (let i = 0; i < layers; i++) { const t = i / (layers - 1), y = first + (8.6 - first) * t, n = [4, 4, 3, 3, 2][i]; for (let j = 0; j < n; j++) {
    const a = turn + i * 1.3 + j / n * 6.283 + R.in(-.35, .35), l = (1.95 - t * 1.25) * R.in(.7, 1.05), p = P(y - .35), u = [Math.cos(a), 0, Math.sin(a)], e = [p[0] + u[0] * l, y + R.in(-.05, .35), p[2] + u[2] * l]; limbs.push([p, [p[0] + u[0] * l * .55, y - .22, p[2] + u[2] * l * .55], e]); pads.push([e, u, .62 - t * .16, 8]); if (l > 1.15) pads.push([[p[0] + u[0] * l * .5, y + .1, p[2] + u[2] * l * .5], u, .42, 4]); } }
  const top = P(9.0); pads.push([[top[0], 9.0, top[2]], [0, 0, 0], .42, 9]); const jobs = []; for (const [e, u, r, n] of pads) for (let i = 0; i < n; i++) { const a = i * 2.39996 + R(), q = r * Math.sqrt((i + .5) / n); jobs.push([e, u, r, [e[0] + Math.cos(a) * q, e[1] + R.in(.0, .22), e[2] + Math.sin(a) * q], [Math.cos(a), 0, Math.sin(a)]]); }
  for (let i = jobs.length; i > 1;) { const j = Math.floor(R() * i--); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
  for (const [e, u, r, c, o] of jobs) { const d = norm([o[0] * .8 + u[0] * .5 + R.in(-.3, .3), R.in(.35, .95), o[2] * .8 + u[2] * .5 + R.in(-.3, .3)]), s = norm(cross(d, [R.in(-1, 1), R.in(-.4, .4), R.in(-1, 1)])), tone = R.in(-.18, .18); // tufts point out and up from a flat layer
    f.card(c, d, s, .92 * R.in(.85, 1.15), TILE.needles[0], p => { const h = sat((p[1] - e[1] + .3) / .8), w = sat(len(p[0] - e[0], p[2] - e[2]) / (r + .4)); return { n: norm([(p[0] - e[0]) * .8, .55 + (p[1] - e[1]) * .5, (p[2] - e[2]) * .8]), ao: .32 + .68 * sat(h * .65 + w * .35), c: mix(0x2c4232, 0x7d9a62, h * .6 + w * .25 + tone) }; }, 30); }
  const leaves = f.mark(); f.limb([0, .3, 1.6, 3.2, 5, 6.8, 8.4, 9.2].map(y => y ? P(y) : [P(0)[0], -.1, P(0)[2]]), [.31, .23, .195, .175, .15, .11, .06, .02], BARK.rough, [0x83817a, 0xa3a198], 8); for (const l of limbs) f.limb(l, [.06, .045, .016], BARK.rough, 0x8f8d86, 4); return leaves;
}
/** how many forms: the neem has two more, the jacaranda (violet) and the amaltas (yellow chains). They take its place here and there in Islamabad (trees.js) */
export const FORMS = { neem: 5 };
function flowering(f, v) {
  const o = { fork: 2.2, lean: [.2, -.2][v], n: 6, reach: 2.4, rise: 1.8, r: 1.02, flat: .72, loose: .4, crownTop: 6.3, tiles: TILE.feathers, count: 120, size: 1.2, hang: .5, sway: 80, trunk: .2, bark: 0x908e87, col: [[0x34502e, 0x86a052], [0x31502c, 0x83a04c]][v] }, was = f.crown;
  f.crown = (m, q) => { was.call(f, m, q); was.call(f, m.map(e => [e[0], e[1] + .1, e[2], e[3] * 1.06, e[4] * 1.06, e[5] * 1.06]), { ...q, tiles: TILE.flowers, count: 95, size: 1.0, hang: [.3, .95][v], col: [[0x5a4a9a, 0xa898ec], [0xa87a10, 0xf4d040]][v] }); }; return broad(f, o);
}
/** pipal and banyan: a stout trunk of many stems, a very wide low crown of glossy leaves, and thin roots that hang from the limbs */
function banyan(f, v) {
  const { R } = f, turn = R() * 6.28, masses = [], limbs = [], n = [7, 8, 6][v], w = 0x98958c; for (let i = 0; i < n; i++) {
    const a = turn + i / n * 6.283 + R.in(-.25, .25), l = [3.7, 3.5, 4.0][v] * R.in(.82, 1.1), y = R.in(4.7, 5.6), r = R.in(1.35, 1.75); limbs.push([Math.cos(a) * l, y, Math.sin(a) * l]); masses.push([Math.cos(a) * l, y + .3, Math.sin(a) * l, r, r * .72, r]); const b = a + .4, q = l * .55; masses.push([Math.cos(b) * q, R.in(6.6, 7.6), Math.sin(b) * q, 1.55, 1.15, 1.55]); }
  masses.push([.3, 8.3, -.2, 1.8, 1.15, 1.7]); limbs.push([.2, 7.8, 0]); f.crown(masses, { tiles: TILE.glossy, count: 270, size: 1.75, hang: .42, sway: 45, col: [0x25422a, 0x759448] }); const leaves = f.mark();
  f.limb([[0, -.1, 0], [0, .35, 0], [.05, 1.4, 0], [.05, 2.6, 0], [0, 3.4, 0]], [.92, .68, .52, .5, .3], BARK.rough, w, 10); f.close(() => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + turn; f.limb([[Math.cos(a) * .78, -.1, Math.sin(a) * .78], [Math.cos(a) * .47, 1.2, Math.sin(a) * .47], [Math.cos(a) * .42, 2.6, Math.sin(a) * .42]], [.17, .14, .08], BARK.rough, w, 6); } });
  for (const e of limbs) f.limb([[e[0] * .04, 2.5, e[2] * .04], [e[0] * .32, 3.7, e[2] * .32], [e[0] * .68, e[1] * .5 + 2.2, e[2] * .68], e], [.32, .24, .17, .05], BARK.rough, w, 6);
  f.close(() => { for (let i = 0; i < 14; i++) { const e = limbs[i % n], q = R.in(.4, .85), x = e[0] * q + R.in(-.2, .2), z = e[2] * q + R.in(-.2, .2); f.limb([[x, 4.7, z], [x + R.in(-.1, .1), R.in(2.9, 3.6), z]], [.028, .010], BARK.rough, 0xa09d95, 4); } }); return leaves;
}
/** a slim spire of long leaves that all hang down */
function ashok(f, v) {
  const { R } = f, top = [9.3, 8.9, 9.4][v], n = 112, prof = t => (.40 + .42 * Math.min(1, t * 5) * (1 - t * .2)) * Math.pow(1 - t, .55) + .03, bend = R.in(-.1, .1);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = i * 2.39996, r = prof(t) * R.in(.55, .95), s = (.95 - t * .5) * R.in(.85, 1.15), y = 1.0 + t * (top - 1.45), u = [Math.cos(a), 0, Math.sin(a)], tone = R.in(-.2, .2), ox = bend * t * t * 3;
    f.card([ox + u[0] * r, y, u[2] * r], norm([u[0] * .22, -1, u[2] * .22]), norm([-u[2] + u[0] * R.in(-.5, .5), 0, u[0] + u[2] * R.in(-.5, .5)]), s, TILE.ribbons[0], p => { const q = sat(len(p[0] - ox, p[2]) / (prof(t) + .15)); return { n: norm([p[0] - ox, .30, p[2]]), ao: .25 + .75 * sat(q * .75 + t * .25), c: mix(0x233f2b, 0x5c7f3e, q * .55 + t * .2 + tone + .1) }; }, 25); }
  const leaves = f.mark(); f.limb([[0, -.1, 0], [0, .9, 0], [bend * .5, 4.5, 0], [bend * 2.7, top - .7, 0]], [.15, .11, .08, .02], BARK.rough, 0x908e87, 6); return leaves;
}
/** a heap of flowers on arching stems */
function bougainvillea(f, v) {
  const { R } = f, M = [[-.42, .85, .1, .66, .55, .6], [.5, .8, -.1, .66, .5, .62], [0, 1.45, .05, .78, .62, .74], [.35, 1.95, -.15, .5, .42, .5]]; f.crown(M, { tiles: TILE.round, count: 44, size: .72, hang: .25, sway: 30, col: [0x2f4f2a, 0x84a04c] });
  f.crown(M.map(m => [m[0], m[1] + .08, m[2], m[3] * 1.1, m[4] * 1.08, m[5] * 1.1]), { tiles: TILE.flowers, count: 62, size: .66, hang: .45, sway: 36, col: [[0x8a1f5c, 0xf060a4], [0x9a2a78, 0xe884c8], [0xa8400f, 0xf0903c]][v] }); const leaves = f.mark();
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + R(); f.limb([[Math.cos(a) * .06, -.05, Math.sin(a) * .06], [Math.cos(a) * .25, .7, Math.sin(a) * .25], [Math.cos(a) * .6, 1.4, Math.sin(a) * .6]], [.05, .035, .012], BARK.rough, 0x928f88, 4); } return leaves;
}
/** the new kinds: three forms of each */
export const KINDS = {
  pine,
  eucalyptus,
  neem: (f, v) => v > 2 ? flowering(f, v - 3) : broad(f, { fork: [2.3, 2.6, 2.1][v], lean: [-.1, .25, -.3][v], n: [6, 7, 6][v], reach: [2.5, 2.3, 2.7][v], rise: [1.75, 1.6, 1.9][v], r: 1.12, flat: .76, loose: .5, crownTop: [6.3, 6.5, 6.1][v], tiles: TILE.feathers, count: 205, size: 1.24, hang: .5, sway: 80, trunk: .23, bark: 0x908e87, col: [0x2c4a2a, 0x80a04a] }),
  banyan,
  ashok,
  bougainvillea,
  shisham: (f, v) => broad(f, { fork: [2.6, 3.0, 2.3][v], lean: [.25, -.35, .15][v], n: [7, 6, 8][v], reach: [2.3, 2.0, 2.5][v], rise: [2.0, 1.7, 2.1][v], r: 1.12, flat: .8, crownTop: [7.3, 7.5, 6.9][v], tiles: TILE.round, count: 250, size: 1.3, hang: .55, sway: 70, trunk: .21, bark: 0x9a9890, col: [0x33532f, 0x76944e] }),
  mulberry: (f, v) => broad(f, { fork: [1.5, 1.7, 1.4][v], lean: [.1, .2, -.2][v], n: [6, 5, 7][v], reach: [2.15, 1.95, 2.3][v], rise: [1.35, 1.3, 1.4][v], r: .70, flat: .72, loose: 1, crownTop: [4.5, 4.6, 4.35][v], tiles: TILE.heart, count: 150, size: .88, hang: .5, sway: 60, trunk: .16, bark: 0x9d9b93, col: [0x2f4a2b, 0x86a357] }),
  /** the shade tree of the middle strips (Commercial Market Road, photos of July 2024): a slim grey-brown trunk and a wide flat crown over half of each road. */
  chatin: (f, v) => broad(f, { fork: [2.9, 3.1, 2.8][v], lean: [.2, -.25, .1][v], n: [8, 7, 8][v], reach: [3.7, 3.5, 3.8][v], rise: [1.5, 1.5, 1.6][v], r: 1.28, flat: .62, loose: .3, crownTop: [7.2, 7.4, 6.9][v], tiles: TILE.glossy, count: 270, size: 1.3, hang: .4, sway: 70, trunk: .135, bark: 0x86847d, col: [0x33562f, 0x82a552] }),
};
/** a loose round bush, low in the grass. Lower leaves are dark */
const bush = (f, v, col, flowers) => {
  const { R } = f, masses = [[0, .30, 0, .74, .50, .74]]; for (let i = 0; i < 4; i++) { const a = i * 1.57 + R.in(-.4, .4) + v, r = R.in(.34, .52); masses.push([Math.cos(a) * .52, R.in(.12, .58), Math.sin(a) * .52, r, r * .72, r]); }
  f.crown(masses, { tiles: TILE.round, count: 38, size: .66, hang: -.05, sway: 14, col }); if (flowers) f.crown(masses.map(m => [...m.slice(0, 3), m[3] * 1.12, m[4] * 1.12, m[5] * 1.12]), { tiles: TILE.flowers, count: 30, size: .56, hang: -.1, sway: 14, col: flowers }); return f.mark();
};
const SMALL = {
  bush: (f, v) => bush(f, v, [[0x34502a, 0x86a04c], [0x3a5430, 0x93a65a], [0x2f4a2c, 0x7c9850]][v]),
  bloom: (f, v) => bush(f, v, [0x34502a, 0x86a04c], [[0xb35a14, 0xf0a030], [0x8a2f8e, 0xdc7fd2], [0xa02a60, 0xec6aa0]][v]),
  /** flowers of a pot or a bed, close together: pink, violet, or orange marigolds */
  posy(f, v) {
    const { R } = f, M = [[0, .42, 0, .72, .46, .72], [.38, .5, .2, .45, .36, .45], [-.34, .52, -.24, .45, .36, .45]]; f.crown(M, { tiles: TILE.round, count: 26, size: .6, hang: 0, sway: 12, col: [0x34502a, 0x86a04c] });
    f.crown(M.map(m => [m[0], m[1] + .1, m[2], m[3] * 1.1, m[4] * 1.1, m[5] * 1.1]), { tiles: TILE.flowers, count: 52, size: .62, hang: -.2, sway: 12, col: [[0xc02a72, 0xff86c0], [0x7a2cb0, 0xc98cf4], [0xd86a08, 0xffb832]][v] }); return f.mark();
  },
  /** a mass of a willow: thin leaves over it, long twigs that hang far down from it */
  bough(f, v) {
    const { R } = f, col = [[0x34502a, 0x94ac50], [0x304c2c, 0x86a04c]][v]; f.crown([[0, .5, 0, .74, .46, .74], [.45, .4, .2, .5, .36, .5], [-.4, .45, -.3, .5, .36, .5]], { tiles: TILE.euca, count: 84, size: .58, hang: .75, sway: 60, col });
    for (let i = 0; i < 30; i++) { const a = i * 2.39996 + R(), r = Math.sqrt((i + .5) / 30) * .95, x = Math.cos(a) * r, z = Math.sin(a) * r, l = R.in(.45, .62), y = R.in(-.55, .25), b = R() * 6.28, tone = R.in(-.2, .2); f.card([x, y, z], norm([x * .15, -1, z * .15]), [Math.cos(b), 0, Math.sin(b)], l, TILE.euca[i & 1], p => ({ n: norm([p[0], .5, p[2]]), ao: .55 + .45 * sat(r), c: mix(col[0], col[1], .5 + r * .35 + tone) }), 110); } return f.mark();
  },
  /** the head of a palm, its foot is where the leaves begin: long feathers, or fans on stalks */
  palm(f, v) {
    const { R } = f, n = 38; f.same = true; f.most = 2; /* half of them stay far away: a palm has few leaves */ for (let i = 0; i < n; i++) { const t = ((i * 15) % n + .5) / n, a = i * 2.39996 + R.in(-.2, .2), e = (v ? -.95 : -.62) + t * (v ? 2.1 : 1.8), c = [Math.cos(a), 0, Math.sin(a)], d = norm([c[0] * Math.cos(e), Math.sin(e), c[2] * Math.cos(e)]), l = .98, tone = R.in(-.15, .15);
      f.card([d[0] * l * .52, .06 + d[1] * l * .5, d[2] * l * .52], d, [-c[2], 0, c[0]], l, TILE.fronds[v], p => { const q = sat(Math.hypot(...p)); return { n: norm([p[0] * .7, .75 + p[1] * .4, p[2] * .7]), ao: .35 + .65 * sat(q * .8 + t * .3), c: t < .16 ? mix(0x7a6a42, 0xa8935c, q) : mix(0x36542c, 0x8fae5c, q * .5 + t * .3 + tone) }; }, 40); }
    return f.mark();
  },
  /** a sword plant (dracaena, yucca): bare stems from one foot, each with a round head of stiff pointed leaves, dry ones below. One high, in true proportion */
  yucca(f, v) {
    const { R } = f, heads = [[[.02, .74, .01, .27], [-.13, .50, .07, .22], [.12, .40, -.09, .20]], [[-.03, .72, -.02, .28], [.13, .46, .06, .22]]][v]; f.same = true; f.most = 2;
    for (const [x, y, z, r] of heads) for (let i = 0; i < 13; i++) { const e = 1.25 - i / 12 * 2.0, a = i * 2.39996 + R.in(-.2, .2), d = norm([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]), l = r * R.in(.95, 1.15), tone = R.in(-.15, .15); f.card([x + d[0] * l * .5, y + d[1] * l * .5, z + d[2] * l * .5], d, [-Math.sin(a), 0, Math.cos(a)], l, TILE.grass[0], p => { const q = sat(Math.hypot(p[0] - x, p[1] - y, p[2] - z) / r); return { n: norm([p[0] - x, .22 + p[1] - y, p[2] - z]), ao: .35 + .65 * sat(q * .8 + e * .25 + .1), c: i > 10 ? mix(0x6d6040, 0x9a8a5c, q) : mix(0x34502e, 0x86a065, q * .55 + e * .2 + tone + .1) }; }, 18); }
    const n = f.mark(); for (const [x, y, z] of heads) f.limb([[x * .3, -.08, z * .3], [x, y, z]], [.022, .015], BARK.rough, 0x7d7058, 4); return n;
  },
  /** a tiered dark fir of the parks: flat rings of branches round one straight stem. One high */
  fir(f, v) {
    const { R } = f; f.same = true; f.most = 2; for (let k = 0; k < 7; k++) { const y = .16 + k * .125, r = .34 * (1 - k / 7.6), n = 7 - (k >> 1); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + k * 1.1 + v, d = norm([Math.cos(a), .10 + k * .03, Math.sin(a)]), tone = R.in(-.18, .18); f.card([d[0] * r * .52, y + d[1] * r * .5, d[2] * r * .52], d, [-Math.sin(a), 0, Math.cos(a)], r * 1.12, TILE.needles[0], p => { const q = sat(len(p[0], p[2]) / .34); return { n: norm([p[0], .55, p[2]]), ao: .35 + .65 * sat(q * 1.2), c: mix(0x213d28, 0x5b7c4a, .15 + q * .6 + tone) }; }, 14); } }
    const n = f.mark(); f.limb([[0, -.08, 0], [0, .97, 0]], [.022, .006], BARK.rough, 0x6b5c4c, 5); return n;
  },
  tuft(f, v) { const { R } = f; f.same = true; for (let i = 0; i < 6; i++) { const a = i * 1.07 + v, h = R.in(.78, 1), c = R.in(0, .12); f.card([Math.cos(a) * c, h * .48, Math.sin(a) * c], norm([R.in(-.12, .12), 1, R.in(-.12, .12)]), norm([Math.cos(a), 0, Math.sin(a)]), h, TILE.grass[0], p => ({ n: norm([p[0] * .5, .9, p[2] * .5]), ao: .35 + .65 * sat(p[1] * 1.3), c: mix([0x5f6a34, 0x6f7040, 0x56682f][v], [0xb4b468, 0xcabd80, 0x9db05a][v], p[1]) }), 60); } return f.mark(); },
  /** one tree of a thick wood, green down to the ground */
  thicket(f, v) {
    const { R } = f, M = [[0, .62, 0, .62, .40, .62]]; for (let i = 0; i < 5; i++) { const a = i * 1.257 + R.in(-.3, .3) + v, r = R.in(.36, .46); M.push([Math.cos(a) * .58, i % 2 ? R.in(.24, .34) : R.in(.5, .68), Math.sin(a) * .58, r, r * .66, r]); }
    f.crown(M, { tiles: [TILE.round, TILE.glossy][v], count: 104, size: .50, hang: .3, sway: 22, col: [[0x3a562f, 0x7f994c], [0x365032, 0x74904e]][v] }); f.core([[-.1, .16, .16], [.20, .36, .36], [.42, .48, .48], [.72, .22, .22]], 5, 0x4d6a38, v); return f.mark();
  },
  /** a clipped hedge, 1.5 m of it: leaves all over a flat top and two flat sides */
  hedge(f, v) {
    const { R } = f, n = 77, col = [[0x3a5a32, 0x7a9a48], [0x3d5e34, 0x86a04e]][v]; for (let i = 0; i < n; i++) {
      const k = i % 11, top = k > 6 && k < 10, end = k === 10, e = i % 2 ? 1 : -1, x = end ? e * .94 : ((i * .61803) % 1 * 2 - 1) * 1.04, y = top ? .90 : .1 + (i * .7549) % 1 * .78, z = top || end ? R.in(-.7, .7) : e * .80, o = top ? [0, 1, 0] : end ? [e, 0, 0] : [0, 0, e];
      const d = norm(top ? [R.in(-1, 1), .22, R.in(-1, 1)] : [R.in(-.6, .6) + o[0] * .3, R.in(.3, 1), R.in(-.2, .2) + o[2] * .3]), s = cross(d, norm([o[0] + R.in(-.3, .3), o[1] + R.in(-.3, .3), o[2] + R.in(-.3, .3)])), tone = R.in(-.2, .2);
      f.card([x, y, z], d, norm(s), .52 * R.in(.85, 1.15), TILE.round[0], p => ({ n: norm([o[0] + p[0] * .15, o[1] + .35, o[2] + p[2] * .3]), ao: .60 + .40 * sat(p[1] * 1.1), c: mix(col[0], col[1], .15 + sat(p[1]) * .6 + tone) }), 8); }
    f.core([[-.1, 1.38, .96], [.80, 1.38, .96]], 4, 0x587a48, .7854); return f.mark();
  },
};
const grown = (f, leaves) => { f.leaves = leaves; return f; };
/** a small plant: name of PLANTS, one of its forms. draw( M, level ) of it gives the shape */
export const smallPlant = (R, name, v) => { const f = new Foliage(R, name); return grown(f, SMALL[name](f, v)); };
export const leafyTree = (R, k, name, v) => { const f = new Foliage(R, k); return grown(f, KINDS[name](f, v)); };
