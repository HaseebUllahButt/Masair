// Islamabad: the land beside the road from Faizabad (north 9450) to Rawal Lake. Owner: SIDES.
// Read from street pictures of February to September 2026 and from OpenStreetMap (docs/CITY.md, "Islamabad").
// All distances along the road are north metres, also for the lanes to Pindi. Called by layout.js, drawn by roadside.js.
import { rect } from './claims.js';
import { atNight, dice, Frame, L } from './mesh.js';
import { TREE } from './sizes.js';
import { wire } from './props.js';

/** north of this line lies Islamabad: grass and trees, no poles with many wires */
export const GREEN_Z = -7535;
export const LAST = 16500; // north of this metre nothing was compared with pictures: the old road stays
const PLANTED = 14750, FOREST = [15330, 16330]; // to here the trees come from the table below

/** trees beside the road: side of the road going north, from, to, first row, last row (metres from the kerb), how thick 0 to 1.
 *  Between the groups is grass. Thick and thin parts are read from the pictures, the single trees are not */
const BELTS = [
  ['L', 9450, 9700, 5, 42, .32], ['L', 9700, 9960, 14, 40, .42], ['L', 9960, 10600, 62, 100, .8], ['L', 10600, 11060, 4, 60, .85], ['L', 11060, 11480, 7, 70, .5], ['L', 11480, 11700, 6, 60, .7], ['L', 11700, 12060, 48, 80, .6], ['L', 12060, 12480, 7, 60, .35],
  ['R', 9450, 10180, 7, 34, .32], ['R', 10180, 10620, 12, 70, .35], ['R', 10620, 11620, 5, 62, .6], ['R', 11620, 11900, 9, 62, .55], ['R', 11900, 12480, 56, 100, .6],
  // from Rawal Chowk: the hotels, the golf club, the Islamabad Club; on the right Ankara Park and the bank of the lake
  ['L', 12480, 12600, 30, 80, .3], ['L', 12600, 12680, 22, 36, .5], ['L', 12680, 12745, 13, 60, .8], ['L', 12745, 12860, 26, 60, .45], ['L', 12860, 12965, 26, 60, .4], ['L', 12965, 13140, 26, 66, .42], ['L', 13140, 13780, 8, 60, .9], ['L', 13780, 14130, 11, 70, .4], ['L', 14130, 14560, 9, 70, .7], ['L', 14560, 14750, 4.5, 48, .95], ['L', 15330, 16330, 26, 40, .3],
  ['R', 12480, 12700, 40, 90, .5], ['R', 12700, 12780, 9, 66, .7], ['R', 12780, 13400, 7, 60, .68], ['R', 13400, 13680, 14, 60, .5], ['R', 13680, 13880, 40, 74, .7], ['R', 13880, 14180, 13, 66, .85], ['R', 14180, 14480, 24, 70, .55], ['R', 14480, 14750, 26, 80, .45], ['R', 15330, 16330, 15, 30, .28],
];
/** young trees in rows on the grass, and clipped round ones before the wedding halls: side, from, to, metres from the kerb, step, size */
/** thick wood and scrub, low and simple, that closes the view behind and between the trees: side, from, to, first and last metre from the kerb, how thick, height */
/** a wood with trees under so many metres is a field of single bushes, a higher one grows together */ const LOW = 4.5;
const WOODS = [
  ['L', 9450, 9700, 30, 92, .6, 6], ['L', 9700, 9960, 24, 92, .7, 7], ['L', 9960, 10600, 64, 104, .9, 7.5], ['L', 10600, 11060, 7, 74, .62, 4.2], ['L', 11060, 11480, 34, 96, .7, 7], ['L', 11480, 11700, 26, 90, .7, 6.5], ['L', 11700, 12060, 62, 100, .7, 7], ['L', 12060, 12480, 60, 100, .7, 7],
  ['R', 9450, 10180, 22, 92, .62, 6], ['R', 10180, 10620, 40, 96, .7, 6], ['R', 10620, 11620, 16, 88, .66, 5.5], ['R', 11620, 11900, 14, 84, .8, 6], ['R', 11900, 12480, 70, 112, .8, 7],
  ['L', 13170, 13790, 6.6, 13, 1.1, .95], // low bushes right behind the wire
  ['L', 12480, 12600, 60, 100, .5, 6], ['L', 12900, 13140, 40, 92, .7, 6], ['L', 13140, 13780, 27, 84, .85, 5.5], ['L', 13780, 14130, 40, 100, .5, 6], ['L', 14130, 14330, 12, 90, .7, 6], ['L', 14430, 14560, 62, 100, .6, 6], ['L', 14560, 14750, 40, 92, .7, 6.5], ['L', 15330, 16330, 6.4, 9, .8, .95], ['L', 15330, 16330, 27, 62, 1, 6.5],
  ['R', 12480, 12780, 70, 112, .7, 6], ['R', 12780, 13400, 60, 104, .75, 7], ['R', 13400, 13680, 9, 70, .5, 3.2], ['R', 13880, 14180, 34, 90, .8, 6.5], ['R', 14180, 14480, 28, 84, .7, 5], ['R', 14480, 14750, 60, 104, .6, 6], ['R', 15330, 16330, 6.4, 9, .8, .95], ['R', 15330, 16330, 27, 62, 1, 6.5],
];
const ROWS = [['L', 9985, 10560, 9, 11, .5], ['L', 9992, 10560, 17, 11, .46], ['L', 11720, 12050, 6.5, 15, .52], ['R', 10190, 10600, 7.5, 14, .5], ['L', 12672, 12752, 3.2, 5.2, .4, 1], ['L', 12676, 12750, 7.6, 6.4, .5, 1], ['L', 12750, 12860, 7, 11, .55], ['L', 13005, 13130, 7, 14, .6]];
/** loose groups of 3 to 5 big trees whose crowns touch, the first ones close to the pavement: side, from, to, metres from the kerb to the leaves */
const GROVES = [['L', 12700, 13150, .3], ['L', 12706, 13150, 12.5], ['L', 15330, 16330, .3], ['L', 15336, 16330, 12.5], ['R', 15330, 16330, .3]];
/** what lines the road: side, from, to, metres from the kerb, kind, height. Read from the pictures, ends good to about 20 m */
const FENCES = [
  ['L', 9800, 9898, 4.6, 'screen', 2.4], ['L', 9902, 9925, 4.4, 'agave', .9], ['L', 9962, 9990, 4.4, 'agave', .9], // the traffic police behind black cloth, agaves before it
  ['L', 10120, 10480, 21, 'stone', .7], // low wall of the graveyard
  ['L', 11485, 11690, 12, 'mesh', 1.9], ['L', 12062, 12200, 9, 'cloth', 1.7], // green cloth behind the trees
  ['R', 11610, 11900, 6.5, 'dark', 2.3], ['R', 11906, 12180, 26, 'dark', 1.6], ['R', 10440, 10600, 11, 'lot', 1.1],
  // garden walls with gates before the houses that a rider can see
  ['L', 9450, 9500, 54, 'yard', 1.9], ['L', 9930, 9972, 46, 'yard', 1.9], ['R', 9545, 9600, 44, 'yard', 1.9], ['R', 9855, 9905, 48, 'yard', 1.9], ['R', 10015, 10062, 48, 'yard', 1.9], ['R', 10218, 10268, 50, 'yard', 1.9], ['R', 10540, 10625, 58, 'yard', 1.9], ['L', 14425, 14545, 92, 'yard', 1.9],
  ['L', 13010, 13140, 11, 'hedge', 1], ['L', 13140, 13782, 5.2, 'mesh', 2], ['L', 13180, 13782, 3.9, 'agave', .75], ['L', 13796, 14120, 4.1, 'agave', .7], ['L', 13792, 14120, 8.6, 'net', 8.5], ['L', 13790, 14125, 5.4, 'cloth', 1.5], ['L', 14130, 14415, 5, 'hedge', 2.3], ['L', 14420, 14550, 6.4, 'hedge', 2.3], ['L', 14430, 14550, 4.6, 'agave', .8],
  ['W', 12592, 12768, 2, 'climber', 2.4], // young plants on sticks at the foot of the dark wall of the ramp, on the side of the lanes to the lake
  ['M', 14440, 14620, 2.6, 'stone', .55], // low stone wall in the wide middle strip
  ['R', 13690, 13860, 9, 'hedge', .8], ['R', 13690, 13860, 15, 'hedge', 1], ['R', 13690, 13840, 22, 'hedge', .9], ['R', 13890, 14160, 12, 'mesh', 1.3],
];
/** graves in rows: side, from, to, first and last metre from the kerb */
const GRAVE_ROWS = [['L', 10130, 10470, 24, 56]];
/** the narrow strip from the towers to the bridge at the lake: slim dark trees in a row, a bush between them, a round tree where there is room. Seen from above only, picture of 2026 */
const SLIM = [15094, 16330];
/** a bed of marigolds in the middle strip: from, to */
const BEDS = [[10385, 10490]];
/** the middle strip: from, to, how many of the places every 13 m have a round dark tree, and how many of those between have a bush */
const STRIP = [[9450, 9640, .35, .8], [9640, 10060, .95, .3], [10060, 10600, .12, .5], [10600, 10880, .45, .9], [10880, 11300, .9, .3], [11300, 11480, .7, .3], [11480, 12070, .95, .25], [12070, 12260, 0, 1],
  [12740, 12905, 0, 1, 2.3, 1], [12905, 13120, .25, .7], [13120, 13400, .85, .4], [13400, 13680, .15, 1, 1.3], [13680, 13900, .9, .5], [13900, 14200, .05, .15], [14200, 14470, .9, .3],
  [14750, 15090, .5, .5]];
/** bus stops that the map of December 2026 shows beside this road: which lanes, metre along those lanes */
export const STOPS = [['south', 10220], ['south', 9521], ['south', 8665], ['south', 6927], ['south', 6454], ['north', 12060], ['north', 14522]];
/** small things on the middle strip, seen in the pictures: kind, north metre, height. The cages guard young trees */
const THINGS = [['solar', 12998, 4.4], ['camera', 13030, 6.6], ['camera', 13062, 6.6], ...[12768, 12846, 12872, 12960, 13018, 13092, 13154, 13236, 13322, 13446, 13530, 14010, 14100, 14655].map(s => ['cage', s, 1.5])];
/** the wide middle strip before Club Road: from, to, metres from the kerb of the lanes to the lake, step, size, kind (3 = tall and narrow) */
const WIDE = [[14440, 14625, 5.6, 8, .4, 3], [14446, 14600, 15, 13, .55, 1], [14636, 14650, 9, 30, 1.15, 0], [14655, 14740, 7, 17, .6, 5]];
/** steel power towers of the map, the middle of each, in game metres. Two lines of 220 kV. Heights are read from pictures */
const TOWERS = [
  [[2259, -7049], [2272, -7193], [2300, -7421], [2448, -7622], [2581, -7804], [2664, -7966], [2764, -8202], [2890, -8535], [2954, -8640], [3033, -8698], [3243, -8838], [3509, -9014], [3636, -9099], [3756, -9232], [3991, -9506], [4215, -9767], [4386, -10029], [4328, -10299], [4284, -10558], [4245, -10800], [4145, -11183], [4131, -11237], [4006, -11538], [3966, -11754], [3933, -11989], [4166, -12183], [4394, -12372], [4626, -12564], [4921, -12806], [5196, -13035], [5374, -13057], [5517, -13229], [5652, -13388]],
  [[3774, -12112], [3986, -12311], [4173, -12411], [4328, -12496], [4560, -12660], [4803, -12837], [4925, -12925], [5152, -13065], [5236, -13276], [5473, -13426]],
];
const sagOf = l => l * l / 18000, HIGH = 34, FOOT = 3.1; // metres: the tower, half its foot
const ROUND = [0, 1, 5, 0, 1, 5, 1]; // shisham, mulberry, neem: spreading crowns. No mast ashoka here

export function planGreen({ route, sides, claims, cell, land, tree, net, here }) {
  const N = route.north, spotAt = (Q, s, o) => { const p = Q.at(s, {}), k = p.w / 2 + o; return { x: p.x - p.rx * k, z: p.z - p.rz * k, p }; };
  // ---- the towers first: nothing else can move for them
  TOWERS.forEach((T, line) => T.forEach(([x0, z0], i) => {
    const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), rx = -(b[1] - a[1]) / l, rz = (b[0] - a[0]) / l; // the arms stand across the line
    if (!here(x0, z0)) return; const at = { x: x0, z: z0 }, y = land(at.x, at.z), own = 'power' + line; claims.add(rect(at.x, at.z, rx, rz, -FOOT, FOOT, -FOOT, FOOT), y - 1, y + HIGH, 'tower', own);
    cell(at.x, at.z).wires.push({ k: 'tower', x: at.x, y, z: at.z, rx, rz, seed: `tower${line}_${i}`, own, to: i + 1 < T.length ? next(T, i) : null }); if (i + 1 < T.length) air({ x: at.x, y, z: at.z }, next(T, i), own);
  }));
  /** the air below the wires stays free: no tree grows into it */
  function air(a, b, own) { const l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, low = t => a.y + (b.y - a.y) * t + ARMS[0][0] - 1.9 - sagOf(l) * 4 * t * (1 - t), n = Math.ceil(l / 14); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y = Math.min(low(t0), low(t1), t0 < .5 && t1 > .5 ? low(.5) : 1e9) - .8, poly = rect(a.x + ux * l * t0, a.z + uz * l * t0, ux, uz, 0, l / n, -6, 6); if (!claims.hit(poly, y, y + 22, c => c.tag !== 'plot')) claims.add(poly, y, y + 22, 'wire', own); } }
  /** where the wires arrive: the next tower at its place of the map */
  function next(T, i) { const [x, z] = T[i + 1], a = T[i], b = T[Math.min(T.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x, z, y: land(x, z), rx: -(b[1] - a[1]) / l, rz: (b[0] - a[0]) / l }; }

  const woods = []; // simple crowns and bushes: given to sides.js, which leaves out what nobody can see
  for (const [kind, s, h] of THINGS) { const p = N.at(s, {}), a = spotR(p); if (!a?.e || a.e < 2.4 || !here(p.x, p.z)) continue; const u = p.w / 2 + Math.min(a.e / 2, 3.2), x = p.x + p.rx * u, z = p.z + p.rz * u, y = land(x, z), own = kind + s, w = kind === 'solar' ? 1 : .5; if (claims.take(rect(x, z, p.rx, p.rz, -w, w, -w, w), y - .5, y + h, 'back', own)) woods.push([x, z, { own, k: 'q', kind, x, y, z, dy: 0, rx: p.rx, rz: p.rz, w: 1, h, i: 0 }]); }
  // ---- the middle strip: round trees with a clear trunk, bushes between them, never beside a lamp
  for (const [from, to, trees, bushes, tall = 1.2, tiers = 0] of STRIP) for (let k = Math.ceil(from / 40) * 3; k / 3 * 40 < to; k++) for (const half of [0, 1]) {
    const s = Math.floor(k / 3) * 40 + [4, 14, 34][k % 3] + half * 5, R = dice('strip' + s); if (s < from || s > to || !R.is(half ? bushes : trees)) continue; const p = N.at(s, {}), a = spotR(p), gap = a && a.e; if (!gap || gap < 2.4 || gap > 14 || !here(p.x, p.z)) continue;
    const x = p.x + p.rx * (p.w / 2 + gap / 2), z = p.z + p.rz * (p.w / 2 + gap / 2); if (!half) { tree(5, x, z, Math.min(.95, (gap / 2 - .12) / 4.3) * R.in(.93, 1), 'strip' + s, true, 'strip'); continue; }
    const h = tall * R.in(.6, 1), r = h * (tiers ? R.in(.45, .56) : R.in(.6, .78)), y = land(x, z), g = r * 1.22, poly = rect(x, z, 1, 0, -g, g, -g, g); if (claims.take(poly, y - .5, y + h + .3, 'back', 'strip' + s)) woods.push([x, z, { own: 'strip' + s, k: 'j', x, y, z, r, h, tiers }]);
  }
  for (let b = Math.floor(SLIM[0] / 40); b * 40 < SLIM[1]; b++) for (const [i, at] of [4, 9, 14, 19, 29, 34, 39].entries()) { const s = b * 40 + at, R = dice('slim' + s), own = 'strip' + s; if (s < SLIM[0] || s > SLIM[1] || !R.is(.86)) continue; const p = N.at(s, {}), gap = spotR(p)?.e; if (!gap || gap < .9 || gap > 14 || !here(p.x, p.z)) continue;
    const o = p.w / 2 + gap / 2, x = p.x + p.rx * o, z = p.z + p.rz * o; if (i % 2 === 0 && gap > 1.95) { if (gap > 4 && R.is(.35)) tree(5, x, z, Math.min(.8, (gap / 2 - .12) / 4.3), own, true, 'strip'); else tree(3, x, z, Math.min(.74, (gap / 2 - .1) / 1.36) * R.in(.86, 1), own, true, 'strip'); continue; }
    const thin = gap < 1.95, h = thin ? R.in(.9, 1.6) : R.in(.6, 1), r = Math.min(h * .7, thin ? Math.max(.27, gap / 2 - .24) : gap / 2 - .32), y = land(x, z), g = r * 1.18; if (r > .2 && (net.near(x, z)?.e ?? 99) > g && claims.take(rect(x, z, 1, 0, -g, g, -g, g), y - .5, y + h + .3, 'back', own)) woods.push([x, z, { own, k: 'j', x, y, z, r, h }]); }
  function spotR(p) { const x = p.x + p.rx * (p.w / 2 + .1), z = p.z + p.rz * (p.w / 2 + .1), n = route.south.nearest(x, z), q = route.south.at(n.s, {}); return Math.abs(q.y - p.y) < 1 ? { e: n.d - q.w / 2 + .1 } : null; }

  for (const [from, to, o, step, size, kind] of WIDE) for (let s = from; s < to; s += step) { const R = dice(`wide${o}_${s}`), p = N.at(s, {}), k = p.w / 2 + o + R.in(-.3, .3), x = p.x + p.rx * k, z = p.z + p.rz * k; if (here(p.x, p.z) && R.is(.92)) tree(kind, x, z, size * R.in(.85, 1.15), `wide${o}_${s}`, true); if (!here(p.x, p.z) || !R.is(.6)) continue;
    const u = k + 3.2, bx = p.x + p.rx * u + p.rz * 2, bz = p.z + p.rz * u - p.rx * 2, h = R.in(.7, 1.2), r = h * .7, y = land(bx, bz), g = r * 1.22; if ((net.near(bx, bz)?.e ?? 99) > g * 1.42 + .8 && claims.take(rect(bx, bz, 1, 0, -g, g, -g, g), y - .5, y + h + .3, 'back', `wide${o}_${s}`)) woods.push([bx, bz, { own: `wide${o}_${s}`, k: 'j', x: bx, y, z: bz, r, h }]); }

  // ---- the trees beside the road
  const wave = (s, o) => Math.sin(s * .071 + o * .05) + Math.sin(s * .031 - o * .09 + 2) + .6 * Math.sin(s * .19 + o * .13);
  for (const { Q, on } of sides.slice(0, 2)) { const side = Q === N ? 'L' : 'R', metre = s => { if (side === 'L') return s; const p = Q.at(s, {}); return N.nearest(p.x, p.z).s; };
    for (const [d, from, to, o] of GROVES) if (d === side) for (let g = 0, [s, end] = side === 'L' ? [from, to] : [to, from].map(m => { const p = N.at(m, {}); return Q.nearest(p.x, p.z).s; }); s < end; g++) { const own = `grove${from < 13000 ? '' : side + from + '_'}${o}_${g}`, R = dice(own), n = 3 + R() * 3 | 0; let last = 0; for (let i = 0; i < n; i++) { const kind = [0, 5, 0, 1, 5][(i + g) % 5], size = R.in(.92, 1.14), r = TREE[kind][1] * size * 1.09; s += i ? (last + r) * .66 : r; last = r; const q = spotAt(Q, s, o + r + (i % 2 ? R.in(1.6, 3.4) : R.in(0, .5))); if (on(s)) tree(kind, q.x, q.z, size, `rowL_${own}_${i}`, false, own); } s += last + (o < 5 ? R.in(1.5, 6) : R.in(8, 15)); }
    for (let s = 6; s < Q.length - 6; s += 6.5) { if (!on(s)) continue; const p0 = Q.at(s, {}); if (p0.z > GREEN_Z) continue; const n = metre(s); if (!planted(n)) continue;
      const b = BELTS.find(b => b[0] === side && n >= b[1] && n < b[2]); if (b) for (let o = b[3], row = 0; o < b[4]; o += 7.5 + row * .5, row++) { const R = dice(`green${side}${Math.round(s)}_${row}`), v = wave(s, o); if (!R.is(Math.min(1, b[5] * (1.15 + v * .5)))) continue; const q = spotAt(Q, s + R.in(-2.6, 2.6), o + R.in(-.5, 3.4)); tree(R.of(ROUND), q.x, q.z, R.in(.78, 1.25), `green${side}${Math.round(s)}_${row}`); } }
    for (const [d, from, to, o, step, size, kind] of ROWS) if (d === side) for (let s = 6; s < Q.length - 6; s += step) { if (!on(s) || Q.at(s, {}).z > GREEN_Z) continue; const n = metre(s); if (n < from || n > to) continue; const R = dice(`row${side}${o}_${Math.round(s)}`), q = spotAt(Q, s, o + R.in(-.4, .4)); if (R.is(.86)) tree(kind ?? R.of([1, 5, 0]), q.x, q.z, size * R.in(.85, 1.15), `row${side}${o}_${Math.round(s)}`); }
  }
  // ---- the woods behind
  for (const { Q, on } of sides.slice(0, 2)) { const side = Q === N ? 'L' : 'R';
    for (let s = 8; s < Q.length - 8; s += 5.2) { if (!on(s)) continue; const p0 = Q.at(s, {}); if (p0.z > GREEN_Z) continue; const n = side === 'L' ? s : N.nearest(p0.x, p0.z).s; if (!planted(n)) continue; for (const b of WOODS) { if (b[0] !== side || n < b[1] || n >= b[2]) continue;
      const own = 'wood' + side, one = (s, row) => { const o = b[3] + row * 5.6, R = dice(`${own}${Math.round(s)}_${row}`); if (row < 0 || o >= b[4] || !R.is(b[5] * (1.05 + .5 * wave(s, o)))) return null; const q = spotAt(Q, s + R.in(-2.4, 2.4), o + R.in(-2, 2)), h = b[6] * R.in(.7, 1.3); return { q, h, r: b[6] < 3 ? h * R.in(.7, .95) : Math.min(5.2, Math.max(2.2, h * R.in(.55, .8))) }; };
      for (let o = b[3], row = 0; o < b[4]; o += 5.6, row++) { const t = one(s, row); if (!t) continue; const { q } = t; let fit = 1;
        if (b[6] < LOW) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = (i || j) && one(s + i * 5.2, row + j); if (a) fit = Math.min(fit, Math.hypot(a.q.x - q.x, a.q.z - q.z) / (a.r + t.r) / 1.16); } // two low bushes that would stand in each other are smaller: they only touch
        const h = t.h * (.4 + .6 * fit), r = t.r * fit, k = r * 1.22, y = land(q.x, q.z), poly = rect(q.x, q.z, 1, 0, -k, k, -k, k);
        if (!here(q.x, q.z) || (net.near(q.x, q.z)?.e ?? 99) < k * 1.42 + 1 || claims.hit(poly, y - .5, y + h + .3, c => c.own === own)) continue; claims.add(poly, y - .5, y + h + .3, 'back', own); woods.push([q.x, q.z, { own, k: b[6] < 3 ? 'j' : 'c', x: q.x, y, z: q.z, r, h, close2: o < 24, back2: o > 60 }]); } } } }
  // ---- fences, hedges and screens beside the road, in pieces that follow the ground; graves; marigolds
  const along = (side, from, to, step, fn) => { const south = side === 'R' || side === 'W', Q = south ? route.south : N, a = !south ? [from, to] : [to, from].map(m => { const p = N.at(m, {}); return Q.nearest(p.x, p.z).s; }); for (let s = a[0], i = 0; s + step <= a[1]; s += step, i++) { const p = Q.at(s, {}); if (here(p.x, p.z)) fn(Q, s, i); } };
  for (const [side, from, to, o, kind, h] of FENCES) along(side, from, to, 6, (Q, s, i) => {
    const far = side === 'M' || side === 'W' ? -Q.at(s, {}).w - o : o, a = spotAt(Q, s, far), b = spotAt(Q, s + 6, far), l = Math.hypot(b.x - a.x, b.z - a.z), rx = (b.x - a.x) / l, rz = (b.z - a.z) / l, w = kind === 'hedge' ? .62 : kind === 'agave' ? .75 : kind === 'climber' ? .7 : .3, poly = rect(a.x, a.z, rx, rz, 0, l, -w, w), ya = land(a.x, a.z), yb = land(b.x, b.z), y = Math.min(ya, yb), own = `${kind}${side}${from}`;
    if (Math.abs(ya - yb) > 1.2 || [0, .5, 1].some(t => (net.near(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)?.e ?? 99) < 1) || claims.hit(poly, y - .4, y + h + .4, c => c.own === own)) return;
    claims.add(poly, y - .6, Math.max(ya, yb) + h + .3, 'back', own); woods.push([a.x + rx * l / 2, a.z + rz * l / 2, { own, k: 'q', kind, x: a.x, y: ya, z: a.z, dy: yb - ya, rx, rz, w: l, h, i }]); });
  for (const [side, from, to, o0, o1] of GRAVE_ROWS) along(side, from, to, 4.6, (Q, s) => { for (let o = o0; o < o1; o += 3.1) { const R = dice(`grave${Math.round(s)}_${o}`), q = spotAt(Q, s + R.in(-.7, .7), o + R.in(-.4, .4)), y = land(q.x, q.z), own = `grave${q.x.toFixed(1)}_${q.z.toFixed(1)}`; if (R.is(.42) && (net.near(q.x, q.z)?.e ?? 99) > 2.5 && claims.take(rect(q.x, q.z, 1, 0, -1.15, 1.15, -.55, .55), y - .3, y + 1.3, 'back', own)) woods.push([q.x, q.z, { own, k: 'e', x: q.x, y, z: q.z, h: 1 }]); } });
  for (const [from, to] of BEDS) for (let s = from; s < to; s += 1.5) { const p = N.at(s, {}), a = spotR(p); if (!a?.e || a.e < 2.4 || !here(p.x, p.z)) continue; const x = p.x + p.rx * (p.w / 2 + a.e / 2), z = p.z + p.rz * (p.w / 2 + a.e / 2), y = land(x, z), own = 'bed' + from; if (claims.hit(rect(x, z, p.rx, p.rz, -.7, .7, -.8, .8), y - .2, y + .6, c => c.own === own)) continue; claims.add(rect(x, z, p.rx, p.rz, -.7, .7, -.8, .8), y - .2, y + .6, 'back', own); woods.push([x, z, { own, k: 'j', x, y, z, r: .6, h: .5, bloom: 1 }]); }
  // dark advert screens on the lamp posts of the middle strip
  for (let s = 12824; s < 13560; s += 40) { const p = N.at(s, {}), a = spotR(p); if (!a?.e || a.e > 14 || !here(p.x, p.z)) continue; const x = p.x + p.rx * (p.w / 2 + a.e / 2), z = p.z + p.rz * (p.w / 2 + a.e / 2), y = land(x, z), own = 'screen' + s; if (claims.take(rect(x, z, p.rx, p.rz, -.7, .7, -.5, .5), y + 3.6, y + 5.8, 'back', own)) woods.push([x, z, { own, k: 'q', kind: 'advert', x, y, z, dy: 0, rx: p.rx, rz: p.rz, w: 1, h: 5.7, i: 0 }]); }
  return woods;
}
const FENCE = {
  // a panel that looks to the south on a post, with its box; a camera post; the iron cage round a young tree
  solar(F, b, lod) { F.bar([0, -.3, 0], [0, 3.5, 0], .07, IRON); const P = [[-.9, 3.3, .6], [.9, 3.3, .6], [.9, 4.2, -.6], [-.9, 4.2, -.6]]; F.m.face(P.map(p => F.at(...p)), [[0, 0], [1, 0], [1, 1], [0, 1]], 0x1c2c4a, 1, L.METAL); F.m.face(P.slice().reverse().map(p => F.at(...p)), [[0, 0], [1, 0], [1, 1], [0, 1]], 0x8d9192, .7, L.METAL); if (!lod) F.box(-.24, .24, 1.3, 2.1, .06, .34, CEMENT, ''); },
  camera(F, b, lod) { F.bar([0, -.3, 0], [0, 6.4, 0], .08, IRON); F.bar([0, 6.1, 0], [-.45, 6.3, 0], .04, IRON); F.bar([0, 6.1, 0], [.45, 6.3, 0], .04, IRON); if (lod) return; for (const u of [-.42, .42]) for (const d of [-.32, .02]) F.box(u - .07, u + .07, 6.32, 6.47, d, d + .3, { l: L.METAL, c: 0xe8eaea, g: 0 }, ''); F.box(-.2, .2, 1.4, 2, .08, .3, { l: L.METAL, c: 0xc9cccb, g: 0 }, ''); },
  cage(F, b, lod, R) { const K = { l: L.METAL, c: 0x26282a, g: 0 }; for (const u of [-.38, .38]) for (const d of [-.38, .38]) F.bar([u, -.1, d], [u, 1.05, d], .018, K); if (!lod) for (const v of [.3, .65, 1.02]) for (const q of [-.38, .38]) { F.bar([-.38, v, q], [.38, v, q], .012, K); F.bar([q, v, -.38], [q, v, .38], .012, K); } const [x, y, z] = F.at(0, .45, 0); F.bar([0, -.1, 0], [0, .8, 0], .02, { l: L.WOOD, c: 0x6a5140, g: 0 }); shrub(F.m, { x, y, z, r: .3, h: R.in(.6, .95) }, 1); },
  // the high net of the golf course, on thin poles: only the lines that a rider can make out
  net(F, b, lod) { const N = { l: L.METAL, c: 0x9aa39d, g: 0 }; if (b.i % 2 === 0) F.box(-.05, .05, 0, b.h, -.05, .05, N, ''); for (const v of lod ? [b.h] : [b.h, b.h * .66, b.h * .33]) F.bar([0, v, 0], [b.w, v, 0], .012, N); },
  climber(F, b, lod, R) { for (const u of lod ? [2] : [1.2, 4.2]) { const h = b.h * R.in(.62, .96), w = u + R.in(-.4, .4), t = R.in(-.12, .12), [x, y, z] = F.at(w, -.05, 0); F.bar([w, -.1, 0], [w + t, h + .3, 0], .022, { l: L.WOOD, c: 0xa58a5c, g: 0 }); shrub(F.m, { x, y, z, r: R.in(.34, .46), h }, 1); } },
  advert(F, b, lod) { F.box(-.55, .55, 3.9, 5.5, -.32, -.2, { l: L.METAL, c: 0x2b2e33, g: 0 }, ''); F.box(-.55, .55, 3.9, 5.5, .2, .32, { l: L.METAL, c: 0x2b2e33, g: 0 }, ''); if (!lod) for (const v of [4.1, 5.3]) F.box(-.05, .05, v, v + .06, -.2, .2, IRON, ''); },
  screen(F, b, lod, R) { F.box(0, b.w, .1, b.h * R.in(.94, 1), -.03, .03, { l: L.CLOTH, c: 0x2a2b31, g: 0 }, ''); if (lod && b.i % 2) return; for (const u of [0, 3]) F.box(u - .04, u + .04, 0, b.h + .12, -.06, .06, IRON, 'u'); for (const [u, v] of [[.42, .22], [.3, .32], [.16, .38]]) F.box(1.5 - u, 1.5 + u, 1.45 - v, 1.45 + v, -.05 + u * .02, .05 - u * .02, { l: L.METAL, c: 0xcdbd90, g: 0 }, 'lrtu'); },
  cloth(F, b, lod) { F.box(0, b.w, .15, b.h, -.02, .02, { l: L.CLOTH, c: 0x1d3b2a, g: 0 }, ''); for (const u of lod ? [0] : [0, 3]) F.box(u - .04, u + .04, 0, b.h + .25, -.05, .05, IRON, 'u'); },
  mesh(F, b, lod) { for (const u of lod ? [0] : [0, 3]) F.box(u - .06, u + .06, 0, b.h, -.06, .06, CEMENT, 'u'); if (!lod) for (let v = .3; v < b.h; v += .38) F.box(0, b.w, v, v + .018, -.01, .01, IRON, 'lr'); else F.box(0, b.w, b.h - .15, b.h - .1, -.02, .02, IRON, 'lr'); },
  dark(F, b, lod) { F.box(0, b.w, -.3, b.h, -.1, .1, { l: L.CONCRETE, c: 0x6d6b66, g: 0 }, 'u', 1, .7); if (!lod) for (const u of [.12, 3]) F.box(u - .1, u + .1, -.3, b.h + .08, -.14, .14, { l: L.CONCRETE, c: 0x7a7872, g: 0 }, 'u', 1, .7); },
  /** the low dark wall with a steel gate now and then */
  lot(F, b, lod, R) { if (b.i % 9 === 4) gate(F, b, .9, 5.1, 1.9, R); else FENCE.dark(F, b, lod); },
  /** a plastered garden wall with a cap; every sixth piece is a gate between two posts */
  yard(F, b, lod, R) { const c = { l: L.PLASTER, c: [0xd9d2c2, 0xcfc4ae, 0xe2ddd2][b.i / 6 % 3 | 0], g: 0 }, open = b.i % 6 === 2; for (const [u0, u1] of open ? [[0, 1], [5, b.w]] : [[0, b.w]]) { F.box(u0, u1, -.6, b.h, -.1, .1, c, 'u', 1, .7); F.box(u0, u1, b.h, b.h + .1, -.15, .15, CEMENT, 'lr'); } if (open) gate(F, b, 1, 5, b.h, R); },
  stone(F, b) { F.box(0, b.w, -.3, b.h, -.13, .13, { l: L.STONE, c: 0xa9a093, g: 0 }, 'u', 1, .7); },
  hedge(F, b, lod, R) {
    const n = Math.max(1, Math.round(b.w / 1.5)), l = b.w / n; if (b.h < 1.4) { for (let i = 0; i < n; i++) clip(F, l * i, l * (i + 1), 0, b.h, .5, 'hem'); return; }
    for (let i = 0; i < n; i++) clip(F, l * i, l * (i + 1), 0, b.h * R.in(.5, .74), R.in(.44, .54), 'low', R.in(-.03, .03)); for (let i = 0, u = 0; u < b.w - .1; i++) { let e = u + R.in(.9, 1.7); if (e > b.w - .6) e = b.w; const y = b.h * R.in(.26, .48); clip(F, u, e, y, b.h - y, R.in(.42, .54), 'top', R.in(-.03, .03)); u = e; } // no straight joint between low and high
  },
  agave(F, b, lod) { for (let k = 0, n = lod ? 3 : 5; k < n; k++) spears(F, (k + .5) * b.w / n, 0, 0, b.h, lod); },
};
const IRON = { l: L.METAL, c: 0x8d9192, g: 0 }, CEMENT = { l: L.CONCRETE, c: 0xb4aea2, g: 0 };
/** a steel gate of two leaves between two posts with a lamp on each */
function gate(F, b, u0, u1, h, R) { const g = { l: L.METAL, c: R.of([0x2d3b36, 0x5b2f26, 0x3a3d42]), g: 0 }, m = (u0 + u1) / 2; for (const u of [u0, u1]) { F.box(u - .22, u + .22, -.6, h + .35, -.22, .22, CEMENT, 'u', 1, .7); F.box(u - .1, u + .1, h + .35, h + .58, -.1, .1, { l: L.OFFICE, c: 0xffe9c4, g: atNight(1, 1) }, 'u'); } for (const [a, c] of [[u0 + .24, m - .02], [m + .02, u1 - .24]]) { F.box(a, c, .12, h, -.03, .03, g, 'u'); F.box(a, c, h * .5, h * .5 + .08, -.05, .05, CEMENT, 'lr'); } }

/** houses of Islamabad beside the road: the side that looks to the road steps back 1.1 m and gets a door, balconies and a tall stone fin */
export function villa(b) {
  const n = [[-b.rz, b.rx], [b.rx, b.rz], [b.rz, -b.rx], [-b.rx, -b.rz]], dot = n.map(q => q[0] * b.to[0] + q[1] * b.to[1]), side = dot.indexOf(Math.max(...dot)), k = 1.1; if ((side % 2 ? b.d : b.w) < 5 || Math.min(b.w, b.d) < 6) return null;
  return { ...b, x: b.x - n[side][0] * k / 2, z: b.z - n[side][1] * k / 2, w: b.w - (side % 2 ? k : 0), d: b.d - (side % 2 ? 0 : k), side };
}
export function villaFront(F, l, h, lv, R) {
  const fh = (h - .5) / lv, w = Math.min(l * .55, 6), left = R.is(.5), a = left ? .9 : l - w - .9, white = { l: L.PLASTER, c: R.of([0xefece4, 0xe6e0d2, 0xdadcdc]), g: 0 }, fin = { l: R.is(.5) ? L.STONE : L.BRICK, c: R.of([0xa89880, 0x9c6a52, 0x8b8d90]), g: 0 }, u = left ? a + w + .15 : a - .75;
  F.box(u, u + .6, -.4, h + 1.2, 0, .55, fin, 'bu', 1, .8); // the fin beside the balconies
  for (let v = 1; v <= lv; v++) { const y = .5 + v * fh - .1; F.box(a, a + w, y - .1, y + .1, 0, 1.05, white, 'b'); if (v < lv) { F.box(a, a + w, y + .1, y + .95, .97, 1.05, white, 'u'); F.wall(a + .3, a + w - .3, y + .2, y + fh - .45, .02, R.is(.4) ? { l: L.OFFICE, c: 0x5e6f78, g: atNight(.75, 1) } : { l: L.METAL, c: 0x5f7886, g: 0 }); } }
  const p = [a + .06, a + w - .24]; for (const q of p) F.box(q, q + .18, -.4, .4 + fh, .84, 1.02, white, 'tu'); // posts of the porch
  F.wall(a + w / 2 - .65, a + w / 2 + .65, .3, 2.6, .03, { l: L.WOOD, c: 0x7a4a2c, g: 0 }); F.box(a + w / 2 - 1.1, a + w / 2 + 1.1, -.3, .3, 0, .8, CEMENT, 'bu');
}
/** a clipped hedge from u0 to u1, at most about 2 m long, half as deep as d. The page draws its leaves (foliage.js) */
export function clip(F, u0, u1, y, h, d, seed, v = 0) {
  const [x, Y, z] = F.at((u0 + u1) / 2, y, v), [ax, , az] = F.at(u0, y, v), w = (u1 - u0) / 2, R = dice(seed + x.toFixed(1) + z.toFixed(1)); F.m.plant(4, x, Y, z, w, h * R.in(.95, 1), d, -Math.atan2(z - az, x - ax) + (R.is(.5) ? Math.PI : 0), .46 + R() * .08); /* nearly one green, so that no blocks show */ if (outline.on) F.box(u0, u1, y, y + h, v - d, v + d, { l: L.LEAF, c: 0, g: 0 }, 'u');
}
/** an agave: many stiff grey-green blades from one foot, the inner ones upright */
export function spears(F, u, y, d, h, lod) {
  const R = dice('spears' + F.at(u, y, d).map(q => q.toFixed(1))), n = lod ? 9 : 17; for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = i * 2.39996 + R(), c = Math.cos(a), s = Math.sin(a), l = h * (.78 - t * .55) * R.in(.85, 1.1), up = h * (.42 + t * .55) * R.in(.92, 1), w = h * (lod ? .085 : .065), at = (k, q, v) => F.at(u + c * k - s * q, y + v, d + s * k + c * q);
    const A = at(.03, 0, -.03), B = at(l * .5, w, up * .62), C = at(l, 0, up), D = at(l * .5, -w, up * .62), E = at(l * .54, 0, up * .56), uv = [[0, 0], [.1, .4], [.05, .8]], col = R.of([0x8fa583, 0x83997a, 0x9aad88]);
    for (const [p, q, r_, k] of [[A, E, B, .9], [B, E, C, 1], [A, D, E, .8], [D, C, E, .92]]) { F.m.face([p, q, r_], uv, col, k, L.PLASTER, 0, 0, 0); if (!lod) F.m.face([p, r_, q], uv, 0x6d8468, k * .75, L.PLASTER, 0, 0, 0); } }
}
/** one piece of 6 m of a fence, hedge or screen */
export function hem(mesh, b, lod) { const F = new Frame(mesh, b.x, b.y + b.dy * .5, b.z, b.rx, b.rz); FENCE[b.kind](F, b, lod, dice(b.kind + b.x.toFixed(1))); }
/** is this place beside the road in the part that this file plants? */
export const isGreen = (route, p, to) => { if (p.z >= GREEN_Z) return false; const s = route.north.nearest(p.x, p.z).s; return to ? s < to : planted(s); };
function planted(s) { return s < PLANTED || s > FOREST[0] && s < FOREST[1]; }

// ---- drawing: thin bars in the mesh of the wires, which never get thinner than a dot of the screen
const ARMS = [[19.5, 4.6], [24.6, 5.4], [29.7, 4.4]], STEEL = 0x8c9296, LINE = 0x1d1c1f, waist = v => v < 17 ? 3 - v * .118 : .99 - (v - 17) * .044;
const place = (t, u, v, d) => [t.x + t.rx * u - t.rz * d, t.y + v, t.z + t.rz * u + t.rx * d];
export function tower(mesh, w) {
  const P = (u, v, d) => place(w, u, v, d), bar = (a, b, r) => wire(mesh, a, b, 0, r, STEEL, 1), V = [0, 5.5, 10, 13.8, 17, 19.5, 22, 24.6, 27.2, 29.7, HIGH - .5];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { bar(P(3 * a, -.4, 3 * b), P(waist(17) * a, 17, waist(17) * b), .1); bar(P(waist(17) * a, 17, waist(17) * b), P(.2 * a, HIGH, .2 * b), .075); }
  for (let i = 0; i + 1 < V.length; i++) { const p = waist(V[i]), q = waist(V[i + 1]); for (const [f, g] of [[(u, v, k) => P(u, v, k), 1], [(u, v, k) => P(k, v, u), 1]]) for (const k of [-1, 1]) { bar(f(-p, V[i], k * p), f(q, V[i + 1], k * q), .042); if (i < 6) bar(f(p, V[i], k * p), f(-q, V[i + 1], k * q), .042); if (i && i < 8) bar(f(-p, V[i], k * p), f(p, V[i], k * p), .045); void g; } }
  for (const [v, u] of ARMS) for (const s of [-1, 1]) { const r = waist(v), t = P(s * u, v, 0); for (const d of [-1, 1]) bar(P(s * r, v, d * r), t, .05); bar(P(s * waist(v + 1.7), v + 1.7, 0), t, .05); wire(mesh, t, P(s * u, v - 1.9, 0), 0, .055, 0x6b4a38, 1); }
  if (!w.to) return; const n = w.to, l = Math.hypot(n.x - w.x, n.z - w.z), turn = n.rx * w.rx + n.rz * w.rz < 0 ? -1 : 1, sag = sagOf(l);
  for (const [v, u] of ARMS) for (const s of [-1, 1]) wire(mesh, P(s * u, v - 1.9, 0), place(n, s * u * turn, v - 1.9, 0), sag, .024, LINE, 10); wire(mesh, P(0, HIGH, 0), place(n, 0, HIGH, 0), sag * .8, .016, LINE, 8);
}

/** checks measure corner points: with this on, a small plant leaves the outline of its room there */
export const outline = { on: false };
export function rim(mesh, x, y, z, r, h) { if (outline.on) for (let i = 0; i < 16; i++) { const a = (i >> 1) / 8 * 6.283; mesh.v(x + Math.cos(a) * r, y + (i & 1) * h, z + Math.sin(a) * r, 0, 1, 0, 0, 0, 0, 1, L.LEAF); } }
/** a low round bush, half sunk in the grass. The page draws it from leaf cards, near and far (foliage.js) */
export function shrub(mesh, b, lod) {
  if (b.tiers) return tiers(mesh, b, lod);
  const R = dice('shrub' + b.x.toFixed(1) + b.z.toFixed(1)), r = b.r * 1.02; mesh.plant(b.bloom === 1 ? 5 : b.bloom ? 1 : 0, b.x, b.y, b.z, r, b.h * .94, r, R() * 6.28, b.bloom === 1 ? 500.5 / 997 : R()); /* 1: a bed of marigolds */ rim(mesh, b.x, b.y, b.z, r * 1.12, b.h);
}
/** the head of a palm on top of its trunk, r wide each way. fan: round leaves on stalks */
export function fronds(F, u, v, d, r, h = r, fan = 0) { const [x, y, z] = F.at(u, v, d); F.m.plant(6, x, y, z, r, h, r, Math.abs(x * 3.7 + z) % 6.28, (498.5 + fan) / 997); if (!F.w) rim(F.m, x, y - h * .5, z, r, h * 1.5); }
/** a tuft of long grass, partly dry */
export function tuft(mesh, x, y, z, h, seed) { const R = dice('tuft' + seed); mesh.plant(2, x, y - .03, z, h * R.in(.75, 1), h, h * R.in(.75, 1), R() * 6.28, R()); rim(mesh, x, y, z, h * .5, h); }

/** a juniper cut into round plates one above the other, as they stand in the middle strip after Rawal Chowk */
function tiers(mesh, b, lod) {
  const R = dice('tiers' + b.x.toFixed(1) + b.z.toFixed(1)), n = 4, F = new Frame(mesh, b.x, b.y, b.z, 1, 0); F.tube(0, 0, -.1, b.h * .8, .05, .03, 4, { l: L.BARK, c: 0x6a5342, g: 0 }, false, .6, .8);
  for (let i = 0; i < n; i++) { const a = i * 2.3 + R(), r = b.r * (.84 - i * .14) * R.in(.92, 1.04), o = i ? b.r * .16 : 0; mesh.plant(0, b.x + Math.cos(a) * o, b.y + b.h * (.08 + i * .225), b.z + Math.sin(a) * o, r, b.h * .2, r, R() * 6.28, R() * .5); } rim(mesh, b.x, b.y, b.z, b.r, b.h);
}
