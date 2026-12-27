// What stands behind the front row: back houses, boundary walls, open plots, side streets, and the low roofs far away.
// Owner: SIDES. How the three functions are called: docs/CITY.md, "Behind the front row".
// Near (to 262 m): rows of plain houses on both sides of the side roads, then houses, yards and trees on the ground that is
// still free. Far (to 1000 m): the real outlines of public/map/backs.json (tools/map/backs.mjs), only those a rider can see.
import { rampField } from '../core/ground/faizabad.js';
import { dice, Frame, L } from './mesh.js';
import { rect, inside, centre } from './claims.js';
import { ROUTE, SIDE } from './roads.js';
import { prep, drawPlot } from './building.js';
import { drawItem } from './roadside.js';
import { PARKED } from './sizes.js';
import { GREEN_Z, shrub, hem, villa, villaFront } from './isb.js';

/** stretches of Murree Road that are finished and looked at, in metres going north. Outside them nothing of this file is planned */
export const DONE = [[0, 9400]];
const REAL = 58, REACH = 262, SLOT = 12, TILE = 98, NEAR_MAIN = 20; // metres: houses nearer than REAL come from the house builder of the city; how far behind the road, one house along a side road, one square of free ground, kept free beside Murree Road
const OPEN = /park|garden|cemet|pitch|grass|wood|forest|scrub|water|dam|parking|fuel|station|railway|stadium/; // ground of the map that stays as it is
/** ground without houses that pictures from above show, as a line and its half width. Read by eye, good to about 15 m */
const BARE = [
  // the Leh at north 1710: thick trees on both banks, and the pointed wood between the river and the road. wood = how many of the places every 7 m have a tree
  { pts: [[-2, -318], [22, -350]], w: 26, wood: .95, trees: 0 }, { pts: [[-14, -262], [14, -290]], w: 24, wood: .95, trees: 0 }, { pts: [[-133, -447], [-100, -412], [-31, -330]], w: 17, wood: .95, trees: 0, big: 1 }, { pts: [[-251, -530], [-166, -475]], w: 16, wood: .9, trees: 0, big: 1 },
  { pts: [[-53, -510], [-53, -400], [4, -362]], w: 11, wood: .85, trees: 0 }, { pts: [[-215, -425], [-150, -380], [-100, -325], [-62, -262], [-48, -205]], w: 15, wood: .6, trees: 0 }, { pts: [[110, -452], [235, -430]], w: 19, wood: .95, trees: 0 },
  { pts: [[-240, -480], [-182, -460], [-79, -370], [-27, -306], [-6, -229], [60, -170]], w: 34, trees: 0 }, // the river and its banks
  { pts: [[-450, -126], [-150, -36], [150, 50]], w: 16, trees: .15 }, // the railway at Marrir
  { pts: [[1440, -5420], [1475, -5560]], w: 25, trees: .3 }, // lawns of the offices at north 5900, right
  { pts: [[1040, -4920], [1110, -4870]], w: 45, trees: .8 }, // a small wood at north 6510, left
  { pts: [[1430, -6310], [1465, -6270]], w: 42, trees: .6 }, { pts: [[1755, -6310], [1760, -6275]], w: 38, trees: .6 }, // yards full of trees at north 8010, both sides
  { pts: [[2010, -6490], [2010, -6660]], w: 55, trees: .7 }, { pts: [[1990, -6890], [2170, -6780]], w: 45, trees: .7 }, // the wood behind the houses at north 8460 and 8700, right
  { pts: [[1815, -6930], [1850, -6945]], w: 32, trees: 0, wood: .5, off: 5 }, // bushes between the two roads at Faizabad
  // Faizabad between the ramps: grass, bushes and rows of small trees, no houses. off = metres kept free beside every ramp
  { pts: [[1903, -7300], [1930, -7225]], w: 22, wood: .75, trees: 0, off: 5, small: 1 }, { pts: [[1868, -7340], [1868, -7130]], w: 13, wood: .7, trees: 0, off: 5 }, { pts: [[2256, -7270], [2268, -7130], [2292, -6900]], w: 27, wood: .8, trees: 0, off: 5, big: 1 },
  { pts: [[2010, -6955], [2150, -6890]], w: 17, wood: .6, trees: 0, off: 5, small: 1 }, { pts: [[2215, -7060], [2240, -6930]], w: 14, wood: .55, trees: 0, off: 5, small: 1 }, { pts: [[1950, -6990], [2005, -6955]], w: 16, wood: .5, trees: 0, off: 5, small: 1 },
  { pts: [[1820, -7300], [1840, -7190]], w: 27, trees: .1, grass: 1 }, { pts: [[1955, -7155], [1956, -7155]], w: 48, wood: .06, trees: 0, off: 5, small: 1, grass: 1 }, { pts: [[2057, -7305], [2057, -7260]], w: 62, wood: .06, trees: 0, off: 5, small: 1, grass: 1 },
  { pts: [[2160, -7142], [2161, -7142]], w: 76, wood: .08, trees: 0, off: 5, small: 1, grass: 1 }, { pts: [[2042, -7035], [2042, -7000]], w: 52, wood: .12, trees: 0, off: 5, small: 1, grass: 1 }, { pts: [[2080, -6985], [2150, -6900]], w: 48, wood: .16, trees: 0, off: 5, small: 1, grass: 1 },
  { pts: [[2170, -7060], [2225, -6950]], w: 42, wood: .12, trees: 0, off: 5, small: 1, grass: 1 }, { pts: [[1920, -7340], [1890, -7060]], w: 50, wood: .08, trees: 0, off: 5, small: 1, grass: 1 }, { pts: [[2190, -7300], [2215, -7230]], w: 45, wood: .2, trees: 0, off: 5, small: 1, grass: 1 }, { pts: [[2300, -7340], [2330, -6900]], w: 62, wood: .06, trees: 0, off: 5, small: 1 },
  // Liaquat Bagh: big trees round the lawns. high = on a trunk, one can look below them
  { pts: [[-124, -784], [-4, -738], [36, -690]], w: 14, wood: .75, trees: 0, high: 1 }, { pts: [[-74, -726], [-84, -621]], w: 10, wood: .7, trees: 0, high: 1 }, { pts: [[-159, -631], [1, -623]], w: 13, wood: .75, trees: 0, high: 1 }, { pts: [[6, -690], [30, -645]], w: 13, wood: .7, trees: 0, high: 1 }, { pts: [[-134, -760], [-131, -690]], w: 9, wood: .7, trees: 0, high: 1 },
  { pts: [[60, -1262], [128, -1235], [118, -1125]], w: 27, wood: .7, trees: 0, high: 1 }, { pts: [[158, -1090], [158, -975]], w: 18, wood: .25, trees: 0, high: 1 }, // the graveyards at north 2568, right, and behind the houses at north 2430
  { pts: [[-307, 157], [-279, 199]], w: 26, trees: 2.4, wild: 1 }, { pts: [[-206, 95], [-202, 185], [-181, 234]], w: 18, trees: 2.4, wild: 1 }, // wild: trees also on railway ground; the trees round the green roofs and along the side road at north 1260, right
  { pts: [[-460, 405], [-430, 395]], w: 45, trees: .8 }, { pts: [[-325, 255], [-305, 240]], w: 28, trees: .4 }, // the wood and the gardens at north 950, right
  { pts: [[-10, 25], [70, 45]], w: 38, trees: .1 }, { pts: [[-320, -165], [-250, -150]], w: 45, trees: .05 }, { pts: [[-180, -124], [-160, -124]], w: 30, trees: .5 }, { pts: [[-325, 25], [-305, 25]], w: 28, trees: .1 }, // dust fields and the round garden at the railway, north 1300 to 1500
  { pts: [[162, -436], [214, -436]], w: 20, trees: .9 }, { pts: [[-125, -525], [-75, -495]], w: 32, trees: .1 }, { pts: [[22, -335], [22, -330]], w: 34, trees: .9 }, // woods and a dust yard at the Leh, north 1700 to 1900
  { pts: [[93, -1155], [93, -1130]], w: 34, trees: .9 }, { pts: [[150, -1090], [150, -1000]], w: 16, trees: .4 }, // a wood and graves at north 2400, right
  { pts: [[73, -1500], [73, -1486]], w: 22, trees: .3 }, { pts: [[-60, -1326], [-46, -1326]], w: 24, trees: .7 }, { pts: [[189, -1980], [189, -1962]], w: 20, trees: .2 }, // small open plots at Committee Chowk and north 3400
  { pts: [[555, -3045], [612, -3045]], w: 36, trees: .9 }, // the garden of the hospital at north 4560, right
  { pts: [[658, -3690], [658, -3650]], w: 36, trees: .7 }, { pts: [[907, -3870], [907, -3840]], w: 32, trees: .8 }, // the garden and the yards with trees at north 5300
  { pts: [[1275, -5791], [1424, -5765]], w: 20, trees: .7 }, { pts: [[1620, -5634], [1650, -5634]], w: 36, trees: .1 }, // a row of trees and a pitch at north 7450
];
/** the middle line of the Leh, and how wide the water is to each side */
const LEH = { pts: [[-251, -485], [-186, -445], [-116, -390], [-66, -330], [-37, -272], [-14, -222], [6, -196]], w: 15 };
/** footpaths of trodden earth or paving in the open ground: in Liaquat Bagh, and in the graveyard */
const PATHS = [[[-128, -668], [-86, -676], [-40, -664], [8, -668], [30, -664]], [[-86, -676], [-92, -640]], [[-40, -664], [-30, -730]], [[50, -1178], [82, -1184], [112, -1172], [140, -1180]], [[82, -1184], [88, -1236], [80, -1262]]];
/** men at cricket on the lawn of Liaquat Bagh: kind, x, z, where he looks (x, z), pose */
const CRICKET = [[3, -12, -704, 2, -700, 5], [0, 2, -700, -12, -704, 0], [6, 6, -696, -12, -704, 0], [2, -20, -692, -4, -702, 0], [0, 9, -712, -4, -702, 0], [3, -26, -712, -4, -702, 0], [1, 16, -700, -4, -702, 3], [0, 17, -701, 16, -700, 3], [6, -2, -686, -4, -702, 1]];
/** graves: rows in these outlines, seen through the trees */
const GRAVES = [[42, 104, -1262, -1112], [134, 182, -1095, -972]];
const WALLS = [0xc9b394, 0xb9ad9a, 0xd3c7ae, 0xa8a196, 0xb58f74, 0xc4a88a, 0xb3aa9c, 0xd8d0bf, 0x9fa39c], BRICKS = [0xa67a62, 0x9c705a, 0xad836a, 0xa17766], m = (l, c, g = 0) => ({ l, c, g });
const shade = (c, k) => { const f = i => Math.min(255, (c >> i & 255) * k) | 0; return f(16) << 16 | f(8) << 8 | f(0); };

// ---- the far houses
let far = {}, last = null, high = [], home = () => null;
/** the drawing asks how far the road is, also when the plan came with the game */
export const knowRoad = route => last = mainRoad(route);
export async function loadBacks(loadMap) {
  const [q, index] = await Promise.all([loadMap('backs'), loadMap('index')]), S = index.chunkSize ?? 256, b = Uint8Array.from(atob(q.b), c => c.charCodeAt(0)), v = new DataView(b.buffer), full = index.chunks.filter(id => !q.bare?.includes(id)), mid = full.map(id => [id, ...id.split('_').map(k => (+k + .5) * S)]); far = {}; home = (x, z) => { const id = Math.floor(x / S) + '_' + Math.floor(z / S); if (full.includes(id)) return id; let to = null, bd = 1e9; for (const [k, a, c] of mid) { const d = Math.hypot(a - x, c - z); if (d < bd) { bd = d; to = k; } } return to; }; // the piece of the map a thing is drawn with
  high = [...(q.mosques ?? []).map(p => ['m', ...p]), ...(q.towers ?? []).map(p => ['t', ...p])];
  for (let i = 0; i < q.n; i++) { const x = v.getInt16(i * 8, true) * q.step, z = v.getInt16(i * 8 + 2, true) * q.step; 
    (far[home(x, z)] ??= []).push({ k: 'f', own: `f${x}_${z}`, x, z, w: b[i * 8 + 4] * q.step, d: b[i * 8 + 5] * q.step, t: b[i * 8 + 6] / 256 * Math.PI, lv: b[i * 8 + 7] }); }
}
const farPoly = b => rect(b.x, b.z, Math.cos(b.t), Math.sin(b.t), -b.w / 2, b.w / 2, -b.d / 2, b.d / 2);

/** distance to Murree Road, also far from it */
const roadMap = new WeakMap();
function mainRoad(route) {
  let g = roadMap.get(route); if (g) return g; const C = 16, S = 64, num = (i, j) => i * 100003 + j, grid = new Map(), memo = new Map();
  for (const Q of [route.north, route.south]) for (let s = 0; s < Q.length; s += 16) { const p = Q.at(s, {}), k = num(Math.floor(p.x / S), Math.floor(p.z / S)); (grid.get(k) ?? grid.set(k, []).get(k)).push([p.x, p.z, p.dx, p.dz, p.y + 1.6, (s / 16 & 1) === 0, Q === route.north ? s : -1]); }
  const look = (x, z, north = false) => { const i = Math.floor(x / S), j = Math.floor(z / S); let d = 1e9, o = null; for (let r = 0; r < 18 && (r - 1) * S < d; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b += Math.abs(a) === r ? 1 : 2 * r || 1) for (const p of grid.get(num(i + a, j + b)) ?? []) { if (north && p[7] !== undefined) continue; const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; o = p; } } return o; }; // ring by ring
  for (const L of grid.values()) for (const p of L) if (p[6] < 0) p[7] = 0; for (const L of grid.values()) for (const p of L) if (p[7] === 0) p[6] = look(p[0], p[1], true)[6]; // every place knows its metres going north
  g = (x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C), k = num(i, j); let p = memo.get(k); if (p === undefined) memo.set(k, p = look((i + .5) * C, (j + .5) * C)); return { d: p ? Math.hypot(p[0] - x, p[1] - z) : 1e9, p }; }; g.round = (x, z) => { const o = [], i = Math.floor(x / S), j = Math.floor(z / S); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (const p of grid.get(num(i + a, j + b)) ?? []) if (p[5]) o.push(p); return o; }; roadMap.set(route, g); return g;
}

export function planSides(w) {
  const t0 = performance.now();
  const { net, route, claims, land, tree, views } = w, main = knowRoad(route), done = (x, z) => { const s = main(x, z).p?.[6] ?? -1; return DONE.some(([a, b]) => s >= a && s < b); };
  const here = (x, z, more) => w.here(x, z, more) && done(x, z), sides = w.sides.map(S => ({ ...S, on: s => { if (!S.on(s)) return false; const p = S.Q.at(Math.min(S.Q.length, s), {}); return done(p.x, p.z); } }));
  const areas = w.areas.filter(a => a.poly && OPEN.test(a.kind)).map(a => { const X = a.poly.map(p => p[0]), Z = a.poly.map(p => p[1]); return [a.poly, Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; });
  const open = (x, z) => areas.some(([p, a, b, c, d]) => x > a && x < b && z > c && z < d && inside(p, x, z)), seen = (x, z) => views.some(v => v?.length && inside(v, x, z));
  const bare = (x, z) => BARE.find(b => inZone(b, x, z)), inZone = (b, x, z) => { const X = b.box ??= [0, 1].flatMap(k => [Math.min(...b.pts.map(p => p[k])) - b.w, Math.max(...b.pts.map(p => p[k])) + b.w]); return x > X[0] && x < X[1] && z > X[2] && z < X[3] && b.pts.some((p, i) => { const q = b.pts[i + 1]; if (!q) return false; const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < b.w; }); };
  /** ground that is free for something of ours: level, off the roads, not open land of the map, not in the view of a landmark */
  const level = poly => { let a = 1e9, b = -1e9; for (const p of poly) { const y = land(...p); a = Math.min(a, y); b = Math.max(b, y); } return [a, b]; };
  const edge = (x, z) => Math.min(net.near(x, z, ROUTE)?.e ?? 99, net.near(x, z, SIDE)?.e ?? 99); // metres to the nearest road; the lookup knows these two questions
  /** no road nearer than k metres to any point of the outline. The middle answers for most ground, else a point every 2 m */
  const clearOf = (poly, k) => { const c = centre(poly), far = Math.max(...poly.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))), q = edge(c[0], c[1]); if (q > far + k) return true; if (q < k) return false;
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let j = 0; j < n; j++) { if (edge(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n) < k) return false; } } return true; };
  const may = (poly, road, mind = true, near = NEAR_MAIN) => { const c = centre(poly), all = [...poly, c], q = net.near(c[0], c[1], ROUTE); // the middle first: most ground is far from Murree Road
    if (q && q.e < near + 9 && all.some(p => (net.near(p[0], p[1], ROUTE)?.e ?? 99) < near) || !clearOf(poly, road)) return false;
    return !all.some(p => open(...p) || seen(...p) || mind && bare(...p)); };
  /** would this hide a real front or a landmark from Murree Road? Looks on from the road, over the place, for 45 m */
  const hides = (x, z) => { const { d, p } = main(x, z); if (d > 75) return false; const l = Math.hypot(x - p[0], z - p[1]) || 1, a = (x - p[0]) / l, b = (z - p[1]) / l; for (let k = 4; k < 45; k += 2.5) for (const v of [-4, 4]) { const c = claims.at(x + a * k - b * v, z + b * k + a * v, c => c.tag === 'landmark' || c.tag === 'plot' && fronts.has(c.own)); if (c) return true; } return false; };
  const fronts = new Set(w.plots.filter(p => p.E?.some(e => e.street)).map(p => p.id));
  // a new 64 m piece would be one more draw. So where the street has no piece of its own, a thing goes into the 256 m piece of the far houses
  // And a street piece with shops is dear: if it grows wider, it is drawn also when its shops are out of the picture. So there a thing must stand inside the box that the shops fill already
  const box64 = new Map(); for (const [id, c] of w.cells) { if (!c.plots.length && !c.items.length && !c.floor.length) continue; const b = [1e9, 1e9, -1e9, -1e9], add = (x, z, r) => { b[0] = Math.min(b[0], x - r); b[1] = Math.min(b[1], z - r); b[2] = Math.max(b[2], x + r); b[3] = Math.max(b[3], z + r); }; if (!c.plots.length) add(0, 0, 1e6);
    for (const p of c.plots) for (const q of p.poly) add(...q, 0); for (const i of c.items) if (!PARKED.includes(i.t)) add(i.x, i.z, .3); for (const f of c.floor) { for (const q of f.lane ?? f.yard ?? f.p?.poly ?? []) add(...q, 0); if (f.x !== undefined) add(f.x, f.z, 1); } if (c.plots.length) { b[0]++; b[1]++; b[2]--; b[3]--; } box64.set(id, b); }
  const here64 = (x, z, r = 1) => { const b = box64.get(Math.floor(x / 64) + '_' + Math.floor(z / 64)); return !!b && x - r > b[0] && x + r < b[2] && z - r > b[1] && z + r < b[3]; }, behind = {}, close = []; // outlines near the road become houses of ours, the others stay boxes
  const green = new Set(), water = (x, z) => { let d = 1e9; for (let i = 0; i + 1 < LEH.pts.length; i++) { const p = LEH.pts[i], q = LEH.pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t)); } return d - LEH.w; }; // metres to the water of the Leh
  const yard = [], wait = [], put_ = (x, z, o) => { if (here64(x, z, Math.max(o.w ?? 4.4, o.d ?? 0) / 2)) (w.cell(x, z).back ??= []).push(o); else { const q = main(x, z).p; if (q) { const l = Math.hypot(q[0] - x, q[1] - z) || 1; o.to = [(q[0] - x) / l, (q[1] - z) / l]; if (l < 30) o.close = 1; } (behind[home(x, z)] ??= []).push(o); } return true; }, note = (x, z, o) => { if (/[hpw]/.test(o.k)) wait.push([x, z, o]); else put_(x, z, o); return true; }; // houses and walls wait for the test at the end: can anybody see them?
  /** a loose thing of the street. Outside the boxes it goes to the far piece too; parked vehicles have their own drawing */
  const loose = (t, x, z, ...o) => { const it = w.put(t, x, z, ...o); if (it && !PARKED.includes(t) && !here64(x, z)) { const l = w.cell(x, z).items; l.splice(l.indexOf(it), 1); put_(x, z, { k: 'i', own: t + it.seed, x, z, it }); } return it; };
  /** a house: middle, right hand (rx, rz), size, floors. It looks along (-rz, rx) */
  const full = c => c.tag !== 'walk';
  const house = (own, x, z, rx, rz, W, D, lv, road, gap = 0) => {
    if (claims.at(x, z, full) || claims.at(x + rx * W * .4, z + rz * W * .4, full) || claims.at(x - rx * W * .4, z - rz * W * .4, full)) return false; // the cheap test first
    const poly = rect(x, z, rx, rz, -W / 2, W / 2, -D / 2, D / 2); if (!may(poly, road) || hides(x, z)) return false; const [a, b] = level(poly); if (b - a > 1.8) return false; const h = lv * 3.15 + dice('back' + own + 'h').in(.1, .9), md = main(x, z).d, real = md < REAL && here64(x, z, Math.max(W, D) / 2);
    if (!claims.take(poly, a - 2, b + h + (real ? 5.6 : 3.4), 'back', own)) return false;     const o = { own, k: 'h', x, y: b, z, rx, rz, w: W, d: D, h, lv, dig: b - a + 1 };
    if (real) { // a plot like those of the front row, a little smaller than its claim, so that sills, pipes and boards stay inside
      const i = .62, p = { id: 'back' + own, poly: rect(x, z, rx, rz, -W / 2 + i, W / 2 - i, -D / 2 + i, D / 2 - i), h, levels: lv, use: gap && dice('shop' + own).is(md < 90 ? .4 : .15) ? 'retail' : 'residential', source: 'osm', front: 2, dist: 60, name: '', shops: [] };
      prep(p, { land, toRoad: w.toRoad, zone: w.zoneOf(z) }); const q = main(x, z).p, l = q ? Math.hypot(q[0] - x, q[1] - z) || 1 : 1; for (const e of p.E) { e.hide = q && (q[0] - x) / l * e.nx + (q[1] - z) / l * e.nz < -.35 ? 99 : 0; e.dg = e.du = .55; e.ds = .5; } o.k = 'p'; o.p = p; }
    note(x, z, o); if (gap && md < 150 && here64(x, z)) { const R = dice('step' + own), nx = -rz, nz = rx; for (let j = 0, n = R.of([0, 0, 0, 1, 2]), u = R.in(-W / 2 + .8, 1); j < n; j++) { const v = D / 2 + gap / 2 + .1, q = u + j * .85; loose('bike', x + rx * q + nx * v, z + rz * q + nz * v, rx, rz, 'back' + own + j, { kerb: .12 }); } }
    return true; };
  /** a piece of boundary wall from (x, z), len metres along (rx, rz) */
  const wall = (own, x, z, rx, rz, len, road, sort, near) => {
    if (bare(x, z)?.off) return false; if (x > -150 && x < 66 && z > -815 && z < -575 && [[14, 0], [-14, 0], [0, 14], [0, -14]].some(([a, b]) => open(x + a, z + b))) sort = 3; // between the ramps of Faizabad there are no walls, and round Liaquat Bagh one looks through a green railing
    const poly = rect(x, z, rx, rz, 0, len, -.2, .2); if (!may(poly, road, false, near) || hides(x + rx * len / 2, z + rz * len / 2)) return false; const [a, b] = level(poly); if (b - a > 1.1) return false;
    if (!claims.take(poly, a - 1, b + 2.7, 'back', own)) return false; return note(x + rx * len / 2, z + rz * len / 2, { own, k: 'w', x, y: a, z, rx, rz, w: len, h: b - a + 2.1, sort }); };

  // ---- 0. the real outlines first
   for (const id in far) for (const b of far[id]) { if (main(b.x, b.z).d < REACH + 8) { close.push(b); continue; } if (!done(b.x, b.z)) continue; if (here(b.x, b.z)) { const y = land(b.x, b.z), q = farPoly(b); if (claims.hit(q, y - 2, y + 14) || !clearOf(q, .5)) continue; claims.add(q, y - 2, y + b.lv * 3.2 + 3, 'back', b.own); } (behind[home(b.x, b.z)] ??= []).push(b); }
  for (const b of close) if (here(b.x, b.z)) { const c = Math.cos(b.t), n = Math.sin(b.t), q = main(b.x, b.z).p, turn = (q[0] - b.x) * -n + (q[1] - b.z) * c < 0 ? -1 : 1; house(b.own, b.x, b.z, c * turn, n * turn, b.w, b.d, b.lv, 1.2); }
  // ---- the map guesses 2, 3 or 4 floors for every far house: let some be lower, so that the roofs make no straight line
  for (const b of w.buildings) if (b.source === 'ml' && b.dist >= 75 && done(b.x, b.z)) { const R = dice('floors' + b.id), lv = Math.min(b.levels, R.of([1, 2, 2, 3, 3, 4, 4])); if (lv < b.levels) { b.levels = lv; b.h = lv * 3.2 + R.in(0, .9); } }
  // ---- 1. a boundary wall beside Murree Road where nothing stands within 34 m
  for (const { Q, spot, tag, on } of sides) for (let k = 0; k * 8 + 14 < Q.length; k++) {
    const s = k * 8 + 6; if (!on(s) || !on(s + 8)) continue; const p = spot(s, 13.5), q = spot(s + 8, 13.5); if (p.z < -8400 || !p.flat || !q.flat) continue;
    let free = true; for (let o = 13; o < 34 && free; o += 2.5) { const c = spot(s + 4, o); if (claims.at(c.x, c.z, c => /^(plot|landmark|metro)/.test(c.tag))) free = false; } if (!free) continue;
    const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 4 || l > 12) continue; const block = dice('back' + tag + 'wall' + Math.floor(k / 6)); wall(`${tag}w${k}`, p.x, p.z, dx / l, dz / l, l - .02, .8, block.of([0, 0, 1, 2]), 12);
  }
  // ---- 1b. minarets and water towers: at their real place, or on the nearest free ground
  for (const [k, x0, z0] of high) { if (!here(x0, z0)) continue; const own = `high${x0}_${z0}`, R = dice('back' + own), r = k === 'm' ? 1.5 : 5.2, h = k === 'm' ? R.in(17, 25) : R.in(19, 23);
    for (const [a, b] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [13, 0], [-13, 0], [0, 13], [0, -13], [14, 14], [-14, -14], [14, -14], [-14, 14], [24, 0], [-24, 0], [0, 24], [0, -24]]) { const x = x0 + a, z = z0 + b, poly = rect(x, z, 1, 0, -r, r, -r, r); if (claims.at(x, z, full) || !may(poly, 1, false)) continue; const [y, y1] = level(poly); if (y1 - y > 2 || !claims.take(poly, y - 1, y + h + 5, 'back', own)) continue; note(x, z, { own, k, x, y, z, rx: 1, rz: 0, w: r, h }); break; } }
  // ---- the ground: dust in uneven tones over the bare plate, in squares of 4 m whose corners move a little
  const asked = new Map(), bareSoil = (x, z) => { const k = x + '_' + z; let v = asked.get(k); if (v === undefined) asked.set(k, v = soilAt(x, z)); return v; }, soilAt = (x, z) => !claims.at(x, z, c => /^(plot|landmark$|back|metro|retaining|lane|walk|front)/.test(c.tag)) && edge(x, z) > .22, nodes = q => { const c = centre(q); if (!bareSoil(...c) || !q.every(p => bareSoil(...p))) return false; if (edge(...c) > 4.4) return true; // near a lane: 9 by 9 points
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const u = i / 8, v = j / 8, [x, z] = [0, 1].map(k => (q[0][k] * (1 - u) + q[1][k] * u) * (1 - v) + (q[3][k] * (1 - u) + q[2][k] * u) * v); if (edge(x, z) < .28) return false; } return true; };
  const soil = q => { const m = centre(q); if (!nodes(q)) return false; const y = q.map(p => land(...p)); if (Math.max(...y) - Math.min(...y) > 1.6) return false; const g = { own: 'soil', k: 'g', x: m[0], z: m[1], q }; note(...m, g); return g; }, met = new Map(), squares = [];
  /** poles and wires on one side of a side street, dust along its edges, and a house at its end */
  function street(r, long) {
    const P = s => { let i = 0; while (i < r.s.length - 2 && r.s[i + 1] < s) i++; const a = r.pts[i], b = r.pts[i + 1], t = (s - r.s[i]) / (r.s[i + 1] - r.s[i] || 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return { x: a[0] + (b[0] - a[0]) * t, z: a[2] + (b[2] - a[2]) * t, y: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / l, dz: (b[2] - a[2]) / l }; };
    const flat = p => here(p.x, p.z) && p.z > -8500 && Math.abs(p.y - net.terrain.height(p.x, p.z)) < 1.2, v = dice('side' + r.id).is(.5) ? 1 : -1; let last = null; if (long < 14) return;
    for (let k = 0; k * 28 + 10 < long; k++) { const p = P(k * 28 + 10), x = p.x - p.dz * v * (r.hw + .62), z = p.z + p.dx * v * (r.hw + .62); if (!flat(p) || main(p.x, p.z).d > 170 || !here64(x, z)) { last = null; continue; }
      const it = loose('pole', x, z, -p.dz * v, p.dx * v, 'back' + r.id + k, { y: land(x, z), kerb: .15 }); if (it && last && Math.hypot(it.x - last.x, it.z - last.z) < 36) w.hang(last, it, 'back', 'back' + r.id + k); last = it; }
    for (let k = 0; (k + 1) * 4 < long; k++) { const a = P(k * 4), b = P(k * 4 + 4); if (!flat(a) || main(a.x, a.z).d > 150) continue; for (const v of [1, -1]) { const at = (p, o) => [p.x - p.dz * v * (r.hw + o), p.z + p.dx * v * (r.hw + o)], j = (n, t) => dice('edge' + r.id + n + v).in(.36, t); soil([at(a, j(k, .7)), at(b, j(k + 1, .7)), at(b, 2.15), at(a, 2.15)]); } }
    for (const [s, d] of [[0, -1], [long - .01, 1]]) { const p = P(s), ex = p.dx * d, ez = p.dz * d, o = net.near(p.x + ex * 7, p.z + ez * 7); if (!flat(p) || o && o.e < 2.5 || main(p.x, p.z).d < 40) continue; house(`${r.id}end${d}`, p.x + ex * 8.6, p.z + ez * 8.6, -ez, ex, 11, 10, dice('end' + r.id + d).of([2, 2, 3]), 1.2); }
  }
  // ---- 2. both sides of every side road: a row of houses, and a wall where no house fits
  for (const r of net.ribs) {
    if (r.route || r.cls === 'uturn' || r.kind !== 'road') continue; const long = r.s[r.s.length - 1]; let i = 0; street(r, long);
    for (let k = 0; (k + 1) * SLOT < long; k++) {
      const s = (k + .5) * SLOT; while (r.s[i + 1] < s) i++; const a = r.pts[i], b = r.pts[i + 1], t = (s - r.s[i]) / (r.s[i + 1] - r.s[i] || 1), x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; if (!here(x, z) || z < -8500) continue; const { d: n, p: near } = main(x, z); if (n > REACH || Math.abs(a[1] - net.terrain.height(x, z)) > 1.2) continue;
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l; if (n < 70 && Math.abs(dx * near[2] + dz * near[3]) > .8) continue; // a lane beside Murree Road
      for (const v of [1, -1]) { const own = `${r.id}:${k}${v > 0 ? 'r' : 'l'}`, R = dice('back' + own), nx = -dz * v, nz = dx * v; // away from the road
        const D = R.in(9, 12.5), W = R.in(9.6, 11.9), o = r.hw + 2.3, lv = R.of([1, 2, 2, 2, 3, 3]); // the house looks back at the road: (-rz, rx) = (-nx, -nz)
        if (R.is(.9) && house(own, x + nx * (o + D / 2), z + nz * (o + D / 2), -nz, nx, W, D, lv, 1.2, o - r.hw)) continue;
        if (R.is(.9) && house(own, x + nx * (o + 3.6), z + nz * (o + 3.6), -nz, nx, R.in(7, 9), 7, Math.min(lv, 2), 1.2)) continue;
        if (n > 24) wall(own, x - dx * (SLOT / 2 - .03) + nx * (r.hw + 2.1), z - dz * (SLOT / 2 - .03) + nz * (r.hw + 2.1), dx, dz, SLOT - .06, .9, dice('row' + r.id + v + Math.floor(k / 6)).of([0, 0, 1, 2]), 12);
      }
    }
  }
  // ---- 3. the ground that is still free: houses in the direction of the road, with yards and trees between them
  const tiles = new Map(); for (const Q of [route.north, route.south]) for (let s = 0; s < Q.length; s += 40) { const p = Q.at(s, {}); if (p.z < -8500 || !here(p.x, p.z, REACH + 60)) continue; const n = Math.ceil(REACH / TILE); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = Math.floor(p.x / TILE) + i, b = Math.floor(p.z / TILE) + j; tiles.set(a + '_' + b, [a, b]); } }
  for (const [id, [i, j]] of [...tiles].sort((a, b) => a[0] < b[0] ? -1 : 1)) { const cx = (i + .5) * TILE, cz = (j + .5) * TILE, to = main(cx, cz).p; if (!to) continue; const [, , dx, dz] = to;
    for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) { const x = cx + dx * u * 14 - dz * v * 14, z = cz + dz * u * 14 + dx * v * 14; if (Math.floor(x / TILE) !== i || Math.floor(z / TILE) !== j || !here(x, z)) continue; const q = main(x, z); if (q.d > REACH) continue;
      const own = `t${id}:${u}_${v}`, R = dice('back' + own), sd = (x - q.p[0]) * -dz + (z - q.p[1]) * dx > 0 ? -1 : 1, b = bare(x, z); // sd: the house looks at the road
      if (!b && q.d > 60 && R.is(.74) && house(own, x + R.in(-.8, .8), z + R.in(-.8, .8), dx * sd, dz * sd, R.in(9, 12), R.in(9, 12), R.of([1, 2, 2, 2, 3, 3, 4]), 1.2)) continue;
      if (!b?.wild && open(x, z) || q.d < (b?.wild ? 26 : 48) || !R.is(b ? b.trees * .2 : .04)) continue; yard.push([0, x + R.in(-2, 2), z + R.in(-2, 2), R.in(.75, 1.15), 'back' + own]);
    }
  }
  // ---- 4. the wide bare ground before the shops: vehicles in rows, noses to the shops, with gaps
  const stand = [...w.cells.values()].flatMap(c => c.items.filter(i => PARKED.includes(i.t)));
  for (const { Q, spot, tag, on, free } of sides) for (let k = 0; k * 2.7 < Q.length - 20; k++) { const s = k * 2.7 + 9; if (!on(s)) continue; const block = dice('back' + tag + 'park' + Math.floor(k / 9)), full_ = block.of([0, .35, .6, .8]); if (!full_) continue; const q = spot(s, 14); if (q.z < -8400 || !q.flat || !here64(q.x, q.z) || seen(q.x, q.z) || open(q.x, q.z)) continue; const room = free(s, 44); if (room < 19) continue;
    if (stand.filter(i => Math.hypot(i.x - q.x, i.z - q.z) < 45).length > 3) continue; // enough vehicles of the city stand here already
    for (const o of [13.4, 19.6, 25.8]) { if (o + 4.6 > room) break; const R = dice('back' + tag + 'park' + k + '_' + o); if (!R.is(full_ * (o > 14 ? .15 : .4))) continue; const p = spot(s, o), t = R.of(['car', 'car', 'car', 'van', 'van', 'rickshaw', 'bike', 'cart']), turn = R.is(.75) ? 1 : -1; if (t === 'bike') { for (const j of [-.8, 0, .8]) { const b = spot(s + j, o); loose('bike', b.x, b.z, b.rx, b.rz, 'back' + tag + k + '_' + o + j, {}); } continue; }
      if (t === 'cart') { loose(R.of(['bricks', 'bricks', 'drum', 'tyres']), p.x, p.z, -p.rx, -p.rz, 'back' + tag + k + '_' + o, {}); continue; } loose(t, p.x, p.z, -p.rz * turn, p.rx * turn, 'back' + tag + k + '_' + o, { kerb: .6 }); } }
  // ---- 5. beside Murree Road: heaps, a drain, tyre tracks, and dust on every square that is still a bare plate
  for (const { Q, spot, tag, on, free } of sides) for (let k = 0; k * 4 + 12 < Q.length; k++) {
    // room: metres to the first side road or house; ground: to the first house
    const s = k * 4 + 6; if (!on(s) || !on(s + 4)) continue; const p0 = spot(s, 6); if (p0.z < -8400 || !p0.flat || !here64(p0.x, p0.z) || open(p0.x, p0.z)) continue; let ground = 38; for (let o = 2.6; o < ground; o += 2) { const c = spot(s + 2, o); if (claims.at(c.x, c.z, c => c.tag === 'plot' || c.tag === 'landmark')) ground = o; } if (ground < 4) continue; const room = Math.min(free(s, 40), free(s + 4, 40)); const R = dice('back' + tag + 'soil' + k);
    if (room > 11 && R.is(.1)) { const o = R.in(5, room - 2), c = spot(s, o), r = R.in(.9, 1.5), poly = rect(c.x, c.z, 1, 0, -r, r, -r, r), own = `${tag}heap${k}`; if (clearOf(poly, .5) && !seen(c.x, c.z) && claims.take(poly, c.y - .5, c.y + 1.2, 'back', own)) note(c.x, c.z, { own, k: 's', x: c.x, y: land(c.x, c.z), z: c.z, r }); }
    else if (room > 9 && R.is(.1)) { const c = spot(s, R.in(4, room - 2)); if (!seen(c.x, c.z)) loose(R.of(['bricks', 'bricks', 'drum', 'tyres']), c.x, c.z, c.dx, c.dz, 'back' + tag + 'x' + k, {}); }
    if (room > 14.5) { const a = spot(s, 12.3), b = spot(s + 4, 12.3), l = Math.hypot(b.x - a.x, b.z - a.z), rx = (b.x - a.x) / l, rz = (b.z - a.z) / l, poly = rect(a.x, a.z, rx, rz, 0, l - .02, -.36, .36), own = `${tag}drain${k}`; if (dice('back' + tag + 'drain' + Math.floor(k / 14)).is(.55) && clearOf(poly, .5) && claims.take(poly, a.y - .5, a.y + .16, 'back', own)) note(a.x, a.z, { own, k: 'd', x: a.x, z: a.z, rx, rz, w: l - .02, n: k }); }
    if (k % 5 === 0 && room > 8 && R.is(.7)) { const pts = [], t = R.in(.25, .7) * R.of([-1, 1]), far_ = Math.min(room - 1.5, 24); for (let o = 2.4; o < far_; o += 1.6) { const c = spot(s + t * o + 2 * Math.sin(o * .16), o); if (!bareSoil(c.x, c.z) || edge(c.x, c.z) < 1.6) break; pts.push([c.x, c.z]); } if (pts.length > 3) note(...pts[1], { own: 'track', k: 't', x: pts[1][0], z: pts[1][1], pts }); }
    for (let j = 0; j < 9; j++) { const o = 2.3 + j * 4; if (o + 1 > ground) break; const at = (i, m) => { const g = dice('node' + tag + (k + i) + '_' + (j + m)), c = spot(s + i * 4 + g.in(-.9, .9), o + m * 4 + (j + m ? g.in(-.9, .9) : g.in(0, .7))); return [c.x, c.z]; }; const q = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], g = soil(q); if (g) { squares.push(g); for (const p of q) met.set(p[0] + '_' + p[1], (met.get(p[0] + '_' + p[1]) ?? 0) + 1); continue; }
      const h = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [a, b, c, d] = q, m = h(a, c), ab = h(a, b), bc = h(b, c), cd = h(c, d), da = h(d, a); for (const t of [[a, ab, m, da], [ab, b, bc, m], [m, bc, c, cd], [da, m, cd, d]]) { const g = soil(t); if (g) squares.push(g); } }
  }
  const lone = g => { const n = g.q.map(p => met.get(p[0] + '_' + p[1]) ?? 0).sort((a, b) => b - a); return n[0] < 2 || n[0] >= 4 && n[1] <= 2; }; for (let i = squares.length; i--;) if (lone(squares[i])) squares[i].gone = true; // a single square, or the corner of a field, looks like a stamp
  for (const g of squares) g.k4 = g.q.map(p => met.get(p[0] + '_' + p[1]) >= 4 ? 1 : .5); // full dust inside, thin at the rim
  // ---- 5b. woods, water, graves, paths and people where the pictures from above show open ground
  for (const [n, b] of BARE.entries()) { if (!b.wood) continue; inZone(b, 0, 0); const G = b.big ? 10 : 7, [x0, x1, z0, z1] = b.box, own = 'wood' + n; if (!here((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2)) continue;
    for (let i = Math.floor(x0 / G); i * G < x1; i++) for (let j = Math.floor(z0 / G); j * G < z1; j++) { const R = dice(own + i + '_' + j), x = (i + R.in(.15, .85)) * G, z = (j + R.in(.15, .85)) * G, r = b.small ? R.in(1.5, 3) : b.big ? R.in(5, 7) : b.high ? R.in(3.4, 5) : R.in(3.2, 5), h = b.small ? r * R.in(1, 1.7) : b.high ? R.in(7, 11.5) : R.in(5, 10.5) * (r / 8 + .5);
      if (!R.is(b.wood) || !inZone(b, x, z) || !here(x, z) || water(x, z) < r) continue; const q = r * 1.22, poly = rect(x, z, 1, 0, -q, q, -q, q), y = land(x, z); if (main(x, z).d > 330 || seen(x, z) || !clearOf(poly, b.off ?? 1.2) || hides(x, z) || claims.hit(poly, y + (b.high ? h * .36 - .4 : -.5), y + h + .3, c => c.own === own)) continue; if (b.high) { const t = rect(x, z, 1, 0, -.35, .35, -.35, .35); if (!claims.take(t, y - .5, y + h * .36 - .4, 'back', own, c => c.own === own)) continue; } claims.add(poly, y + (b.high ? h * .36 - .4 : -.5), y + h + .3, 'back', own); wait.push([x, z, { own, k: 'c', x, y, z, r, h, high: b.high, close2: main(x, z).d < 45 && !b.small, back2: main(x, z).d > 100 }]); } }
  { const flow = []; for (let i = 0; i + 1 < LEH.pts.length; i++) { const [a, b] = [LEH.pts[i], LEH.pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 14); for (let j = 0; j < n; j++) flow.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } const side_ = (i, k) => { const a = flow[Math.max(0, i - 1)], b = flow[Math.min(flow.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = k * (LEH.w + 2 * Math.sin(i * 1.3 + k)); return [flow[i][0] - (b[1] - a[1]) / l * o, flow[i][1] + (b[0] - a[0]) / l * o]; };
    for (let i = 0; i + 1 < flow.length; i++) { const m = flow[i]; if (here(...m)) note(...m, { own: 'soil', k: 'r', x: m[0], z: m[1], q: [side_(i, -1), side_(i + 1, -1), side_(i + 1, 1), side_(i, 1)], n: i }); } }
  for (const [n, p] of PATHS.entries()) for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (here(...m)) note(...m, { own: 'soil', k: 'a', x: m[0], z: m[1], a, b, w: n < 3 ? 1.3 : .9 }); }
  for (const [n, [x0, x1, z0, z1]] of GRAVES.entries()) for (let x = x0; x < x1; x += 4.6) for (let z = z0; z < z1; z += 2.7) { const R = dice('grave' + x.toFixed(1) + '_' + z.toFixed(1)), X = x + R.in(-1, 1), Z = z + R.in(-.5, .5), own = `grave${x.toFixed(1)}_${z.toFixed(1)}`; if (!here(X, Z) || !R.is(n ? .3 : .5) || n === 0 && main(X, Z).d > 85 || !open(X, Z)) continue; const poly = rect(X, Z, 1, 0, -1.15, 1.15, -.55, .55), y = land(X, Z); if (clearOf(poly, 1.5) && claims.take(poly, y - .3, y + 1.3, 'back', own)) wait.push([X, Z, { own, k: 'e', x: X, y, z: Z, h: 1 }]); }
  for (const [n, [kind, x, z, tx, tz, pose]] of CRICKET.entries()) { if (!here(x, z) || !w.cells.get(Math.floor(x / 64) + '_' + Math.floor(z / 64))?.plots.length) continue; const y = land(x, z) + .02, R = dice('cricket' + n); if (claims.take(rect(x, z, 1, 0, -.27, .27, -.27, .27), y, y + 1.8, 'person', 'cricket' + n)) w.cell(x, z).people.push(kind, x, y, z, Math.atan2(tx - x, tz - z), pose, R(), R(), .45); }
  // grass and earth in soft patches, so that no green plate of the map ends with a hard edge
  for (const b of BARE) { if (!b.grass) continue; inZone(b, 0, 0); const G = 5, [x0, x1, z0, z1] = b.box; for (let i = Math.floor(x0 / G); i * G < x1; i++) for (let j = Math.floor(z0 / G); j * G < z1; j++) { const x = (i + .5) * G, z = (j + .5) * G, k = i + '_' + j; if (green.has(k) || !inZone(b, x, z) || !here(x, z) || main(x, z).d > 42 || water(x, z) < 4) continue; green.add(k); const at = (a, c) => { const g = dice('turf' + a + '_' + c); return [a * G + g.in(-1, 1), c * G + g.in(-1, 1)]; }, g = soil([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]); if (g) g.turf = 1; } }
  // ---- 6. what no place of Murree Road can see keeps its ground, but is not drawn. A picture of heights in squares of 5 m, and lines from the road over it
  { const C = 5, woods = new Set(BARE.map((b, i) => b.wood && !b.high && !b.small ? 'wood' + i : '')); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const tall_ = claims.all.filter(c => c.tag === 'plot' || c.tag === 'back' && c.y1 - c.y0 > 6); if (!tall_.length) x0 = x1 = z0 = z1 = 0; for (const c of tall_) for (const p of c.poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    x0 = Math.floor(x0 / C) * C; z0 = Math.floor(z0 / C) * C; const nx = Math.ceil((x1 - x0) / C) + 1, nz = Math.ceil((z1 - z0) / C) + 1, top = new Float32Array(Math.max(1, nx * nz)).fill(-1e4);
    for (const c of tall_) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of c.poly) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); b0 = Math.min(b0, p[1]); b1 = Math.max(b1, p[1]); } for (let i = Math.floor((a0 - x0) / C); i <= (a1 - x0) / C; i++) for (let j = Math.floor((b0 - z0) / C); j <= (b1 - z0) / C; j++) { const k = j * nx + i, h = c.y1 - (woods.has(c.own) ? 1.8 : 5.6); if (h > top[k] && inside(c.poly, x0 + (i + .5) * C, z0 + (j + .5) * C)) top[k] = h; } }
    const visible = (x, z, y, r) => { for (const [px, pz, , , eye] of main.round(x, z)) { const D = Math.hypot(x - px, z - pz); if (D < 34) return true; const ux = (x - px) / D, uz = (z - pz) / D, a = (y - eye) / D; for (const v of [0, r, -r]) { let hid = false; const fx = ux - uz * v / D, fz = uz + ux * v / D; for (let t = Math.max(12, D - 190 + (D % 5)); t < D - r - 5; t += 5) { const i = (px + fx * t - x0) / C | 0, j = (pz + fz * t - z0) / C | 0; if (i >= 0 && j >= 0 && i < nx && j < nz && (top[j * nx + i] - eye) / t > a) { hid = true; break; } } if (!hid) return true; } } return false; };
    const alone = o => { const q = c => c.own !== o.own && (c.tag === 'back' || c.tag === 'plot') && c.y1 - c.y0 > 2; for (const u of [-9, -4, -.8, o.w + .8, o.w + 4, o.w + 9]) for (const v of [-4, 0, 4]) if (claims.at(o.x + o.rx * u - o.rz * v, o.z + o.rz * u + o.rx * v, q)) return false; return true; }; // one short wall in open land looks forgotten
    // roofs that a rider on a bridge looks down on: a stair head, tanks, washing, sun panels
    for (const [, , o] of wait) if (o.k === 'h') { const q = main(o.x, o.z); if (q.d < 160 && q.p[4] > land(o.x, o.z) + 4.5 && o.y + o.h < q.p[4] + 1.5) o.roof = 1; }
    for (const b of w.buildings) { if (b.dist < 75 || b.dist > 170 || b.gone || !done(b.x, b.z)) continue; const [x, z] = centre(b.poly), y = (Number.isFinite(b.base) ? b.base : land(x, z)) + b.h, q = main(x, z); if (!q.p || y > q.p[4] + 1.5 || q.p[4] < land(x, z) + 4.5 || !here(x, z) || !visible(x, z, y + 2, 4)) continue; const p = b.poly[0], r = b.poly[1], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, rx = (r[0] - p[0]) / l, rz = (r[1] - p[1]) / l; let s = 0; for (const k of [3, 4, 5]) if (rect(x, z, rx, rz, -k, k, -k, k).every(c => inside(b.poly, ...c)) && inside(b.poly, x, z)) s = k; if (s) note(x, z, { own: b.id, k: 'o', x, z, y, rx, rz, w: s * 2, d: s * 2 }); }
    wait.push(...w.woods ?? []); // the woods of Islamabad, planned in isb.js
    const away = new Map(wait.filter(q => /[cj]/.test(q[2].k)).map(q => [q, main(q[0], q[1]).d])); wait.sort((a, b) => (away.get(a) ?? 0) - (away.get(b) ?? 0)); // near trees first, they hide those behind them
    for (const [x, z, o] of wait) if (!(o.k === 'w' && o.w < 16 && alone(o)) && visible(x, z, o.y + o.h + (/[wcjq]/.test(o.k) ? 0 : 1), o.k === 'w' ? 3 : /[cj]/.test(o.k) ? o.r : 6)) put_(x, z, o);
    for (const t of yard) if (visible(t[1], t[2], land(t[1], t[2]) + 7 * t[3], 3)) tree(...t);
    for (const b of w.buildings) if (b.dist >= 75 && b.dist < 260 && !b.gone && done(b.x, b.z)) { let r = 0; const [x, z] = centre(b.poly); for (const p of b.poly) r = Math.max(r, Math.hypot(p[0] - x, p[1] - z)); if (r < 24 && !visible(x, z, land(x, z) + b.h + 2.5, r)) b.gone = true; } }
  planSides.ms = performance.now() - t0; planSides.last = behind; return behind;
}

// ---- drawing
/** the four walls of a box as frames of their own: front, right, back, left */
const around = (F, w, d) => [[F.sub(-w / 2, 0, d / 2, 0), w], [F.sub(w / 2, 0, d / 2, -Math.PI / 2), d], [F.sub(w / 2, 0, -d / 2, Math.PI), w], [F.sub(-w / 2, 0, -d / 2, Math.PI / 2), d]];
const roofOf = (F, w, d, h, t) => F.m.face([F.at(-w / 2, h, d / 2), F.at(w / 2, h, d / 2), F.at(w / 2, h, -d / 2), F.at(-w / 2, h, -d / 2)], [[0, 0], [w / 3, 0], [w / 3, d / 3], [0, d / 3]], t.c, .95, t.l);

function house(mesh, b, lod, e) {
  const v = b.to && b.z < GREEN_Z && !e.low && villa(b); if (v) b = v;
  const F = new Frame(mesh, b.x, b.y, b.z, b.rx, b.rz), R = dice('house' + b.own), brick = R.is(.42), c = R.of(brick ? BRICKS : WALLS), { w, d, h, lv } = b, trim = m(L.PLASTER, brick ? 0xb9ae9e : shade(c, .82)), body = m(brick ? L.BRICK : R.is(.3) ? L.STAIN : L.PLASTER, c), W = around(F, w, d), coat = R.of(WALLS), glazed = m(L.FARWALL, brick ? coat : c), n = 3.6;
  if (b.to) { plain(F, b, W, R, brick, glazed, body, trim, n); if (v) villaFront(...W[v.side], h, lv, dice('villa' + b.own)); return; }
  W.forEach(([f, l], i) => {
    if (e.low && i === 2 || b.to && f.nx * b.to[0] + f.nz * b.to[1] < -.35) return; f.wall(0, l, -b.dig, .5, .0, m(L.CONCRETE, 0x9c9388), .5, .7);
    const blank = brick && i !== 0 && R.is(.2), nb = Math.max(1, Math.round(l / n)); // many side walls are bare brick
    if (blank || brick && i) f.wall(0, l, .5, h, 0, body, .75, 1, body.l === L.STAIN ? [l / 4, 1] : undefined); else f.wall(0, l, .5, h, 0, glazed, .75, 1, [nb, lv]);
    if (lod === 0 && brick && !blank && i) mesh.hush(() => { for (let v = 0; v < lv; v++) for (let k = 0; k < nb; k++) { const u = (k + .5) * l / nb; f.wall(u - .62, u + .62, .5 + v * (h - .5) / lv + .95, .5 + v * (h - .5) / lv + 2.15, -.0, m(L.WINDOW, 0xffffff), .9, .95, [1, 1]); } });
  });
  roofOf(F, w - .02, d - .02, h, m(L.CONCRETE, 0xa39a8d)); const P = around(F, w, d); for (const [f, l] of P) f.box(0, l, h, h + .85, -.16, 0, trim, lod ? 'bulr' : 'ulr');
  // on the roof: the head of the stair, a water tank, washing
  if (b.roof) topping(F, h, w - .5, d - .5, R); else {
  const s = R.of([-1, 1]), z = R.in(-d / 2 + 1.6, d / 2 - 1.6), tank = [R.of([0x2f5f9e, 0x1f1f22, 0x1f1f22, 0xb9b2a6]), -s * R.in(.5, w / 2 - 1.2), R.in(-d / 2 + 1.2, d / 2 - 1.2)];
  if (R.is(.6)) F.box(s > 0 ? w / 2 - 3 : -w / 2 + .3, s > 0 ? w / 2 - .3 : -w / 2 + 3, h, h + 2.3, z - 1.2, z + 1.2, trim, 'u', 1, .8);
  if (R.is(.7)) { F.box(tank[1] - .5, tank[1] + .5, h, h + .8, tank[2] - .5, tank[2] + .5, m(L.CONCRETE, 0x9c9388), 'u'); F.tube(tank[1], tank[2], h + .8, h + 2, .55, .5, lod ? 5 : 9, m(L.METAL, tank[0])); } }
  if (lod) return;
  const [f, l] = W[0], u = l / 6; mesh.hush(() => { f.wall(u - .95, u + .95, .02, 2.35, 0, m(L.SHUTTER, R.of([0x3f5f4e, 0x5a4a40, 0x47617c, 0x7d3a30, 0x8d9294])), .8, .8); }); // the gate of the house
}

const md = b => last?.(b.x, b.z).d ?? 1e9;
/** the form in the far pieces: the walls that look towards the road, a roof, and one thing on it. About 20 triangles */
function plain(F, b, W, R, brick, glazed, body, trim, n) {
  const { w, d, h, lv } = b, far = md(b) > 130; W.forEach(([f, l], i) => { if (f.nx * b.to[0] + f.nz * b.to[1] < -.35) return; const raw = brick && i && far; f.wall(0, l, -b.dig, h, 0, raw ? body : glazed, .7, 1, raw ? undefined : [Math.max(1, Math.round(l / n)), lv]); f.wall(0, l, h, h + .85, 0, trim); });
  roofOf(F, w, d, h, m(L.CONCRETE, 0xa39a8d)); const u = R.in(-w / 2 + 1.6, w / 2 - 1.6), v = R.in(-d / 2 + 1.6, d / 2 - 1.6);
  if (md(b) < 130) { const [f, l] = W[0]; if (f.nx * b.to[0] + f.nz * b.to[1] > -.35) f.wall(l * .1, l * .1 + 2, .05, 2.4, .02, m(L.SHUTTER, R.of([0x3f5f4e, 0x5a4a40, 0x47617c, 0x7d3a30, 0x8d9294])), .8, .8); }
  if (b.roof) topping(F, h, w - .5, d - .5, R); else if (R.is(.45)) F.box(u - 1.4, u + 1.4, h, h + 2.3, v - 1.2, v + 1.2, trim, 'u', 1, .8); else if (R.is(.8)) F.box(u - .55, u + .55, h + .5, h + 2, v - .55, v + .55, m(L.METAL, R.of([0x2f5f9e, 0x1f1f22, 0x1f1f22, 0xb9b2a6])), 'u');
}

/** what stands on a flat roof seen from above: about 60 triangles. The space is w by d metres round the middle, y = the roof */
function topping(F, y, w, d, R) {
  const c = m(L.PLASTER, R.of(WALLS)), sx = R.of([-1, 1]), sz = R.of([-1, 1]), a = w / 2 - .4, b = d / 2 - .4, box = (x0, x1, z0, z1, y0, y1, t, skip = 'u') => F.box(Math.min(x0, x1), Math.max(x0, x1), y + y0, y + y1, Math.min(z0, z1), Math.max(z0, z1), t, skip, 1, .8);
  box(sx * a, sx * (a - 2.4), sz * b, sz * (b - 2.2), 0, 2.4, c); box(sx * (a + .15), sx * (a - 2.6), sz * (b + .1), sz * (b - 2.4), 2.4, 2.52, m(L.CONCRETE, 0xa89f92)); // the head of the stair
  const k = m(L.METAL, R.of([0x2f6fb4, 0x2f6fb4, 0x1f1f22, 0xc9c4b8])), t = -sx * (a - .8), v = sz * (b - .9); box(t - .55, t + .55, v - .55, v + .55, 0, .7, m(L.BRICK, 0xa87058)); F.tube(t, v, y + .7, y + 1.95, .58, .5, 6, k); // a tank on a brick stand
  if (R.is(.55)) { const z = -sz * (b - .7), n = R.of([2, 3, 4]); for (const u of [-a + .3, a - .3]) box(u - .04, u + .04, z - .04, z + .04, 0, 1.9, m(L.METAL, 0x6b655c)); for (let i = 0; i < n; i++) { const u = -a + .7 + (i + R.in(0, .3)) * (2 * a - 1.6) / n, l = R.in(.7, 1.1), q = m(L.CLOTH, R.of([0xe8e4da, 0xb8433a, 0x3f7fa8, 0xd8a83c, 0x4a8a5c, 0xc8c0d0])); F.wall(u, u + l, y + .75, y + 1.8, z, q); F.sub(0, 0, z, Math.PI).wall(-u - l, -u, y + .75, y + 1.8, .01, q); } } // washing on a line
  else if (R.is(.5)) { const g = m(L.METAL, 0x1d2a44), z = -sz * (b - 1.6); for (let i = 0; i < 2; i++) { const u = -1.9 + i * 2; F.m.face([F.at(u, y + .3, z + .8), F.at(u + 1.8, y + .3, z + .8), F.at(u + 1.8, y + 1.1, z - .8), F.at(u, y + 1.1, z - .8)], [[0, 0], [.9, 0], [.9, .8], [0, .8]], g.c, 1, g.l); } } // sun panels
  else { const x = -sx * R.in(0, a - 1.4), z = -sz * R.in(.4, b - 1.2); box(x - .95, x + .95, z - .5, z + .5, .3, .42, m(L.WOOD, 0x9a7650)); box(x - .95, x + .95, z - .5, z - .42, 0, .3, m(L.WOOD, 0x7a5a3c)); } // a rope bed
}
const roofTop = (mesh, b) => topping(new Frame(mesh, b.x, 0, b.z, b.rx, b.rz), b.y, b.w, b.d, dice('roof' + b.own));
function wall(mesh, b, lod) {
  const F = new Frame(mesh, b.x, b.y, b.z, b.rx, b.rz), R = dice('wall' + b.own), l = b.w, h = b.h; if (b.sort === 3) { const g = m(L.METAL, 0x2f6b45), n = lod ? 4 : 14; F.box(0, l, -.5, .55, -.14, .14, m(L.PLASTER, 0xc99a8c), '', 1, .7); for (const v of [.75, h - .25]) F.box(0, l, v, v + .06, -.03, .03, g, 'lr'); for (let i = 0; i <= n; i++) { const u = i * (l - .08) / n; F.box(u, u + (i % 7 ? .035 : .08), .55, i % 7 ? h - .1 : h, -.02, .02, g, 'u'); } return; } // the green railing of a park
  const t = [m(L.PLASTER, 0xc6b89f), m(L.BRICK, 0xa8705a), m(L.PLASTER, 0xb1aba0)][b.sort];
  F.box(0, l, -.6, h, -.1, .1, t, 'lru', .98, .62); F.box(0, l, h, h + .1, -.15, .15, m(L.CONCRETE, 0xb4aca0), 'lr');
  if (!lod) { F.box(0, .32, -.6, h + .02, -.17, .17, m(L.CONCRETE, 0xa79f92), 'u', 1, .7); if (b.sort !== 1 && R.is(.3)) mesh.hush(() => { const u = R.in(.8, Math.max(.9, l - 3)); F.wall(u, Math.min(l - .1, u + 2.2), .8, 1.65, .112, m(L.POSTERS, 0xe9e2d2), .85, .9, [1.7, .75]); }); }
}

/** a minaret (m) or a water tower (t) */
function tall(mesh, b, lod) {
  const F = new Frame(mesh, b.x, b.y, b.z, 1, 0), R = dice('tall' + b.own), h = b.h, n = lod ? 6 : 10;
  if (b.k === 't') { const c = m(L.CONCRETE, 0xb9b1a4), q = h - 6; for (let i = 0; i < 6; i++) { const a = i * 1.047; F.bar([Math.cos(a) * 3.2, -1, Math.sin(a) * 3.2], [Math.cos(a) * 3.2, q, Math.sin(a) * 3.2], .3, c); } F.tube(0, 0, -1, q, .9, .9, 6, c, false); F.tube(0, 0, q, q + 1.4, 3.4, 4.8, n + 2, c, false, .55, .8); F.tube(0, 0, q + 1.4, h, 4.8, 4.8, n + 2, c, false); F.tube(0, 0, h, h + 1.3, 4.9, .6, n + 2, m(L.CONCRETE, 0xa89f92)); return; }
  const c = m(L.PLASTER, R.of([0xe4dfd2, 0xe4dfd2, 0xd8cfba, 0xcfe0d2])), g = m(L.PLASTER, R.of([0x2f7a55, 0x2f7a55, 0xb98c42, 0x3a7f86])); F.box(-1.3, 1.3, -1, 4, -1.3, 1.3, c, 'u', 1, .7); F.tube(0, 0, 4, h * .72, .95, .8, n, c, false);
  for (const v of [h * .45, h * .72]) F.tube(0, 0, v, v + .7, 1.35, 1.45, n, v > h * .5 ? g : c); F.tube(0, 0, h * .72 + .7, h, .7, .7, n, c, false); F.tube(0, 0, h, h + .4, 1.05, 1.05, n, g); F.tube(0, 0, h + .4, h + 1.4, .85, .7, n, g, false); F.tube(0, 0, h + 1.4, h + 2.6, .7, .05, n, g, false); if (!lod) F.tube(0, 0, h + 2.6, h + 3.6, .05, .03, 4, m(L.METAL, 0xd9b45a), false);
}

// ---- the ground
const wave = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, h = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.55; return q - Math.floor(q); }, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const EARTH = [[136, 119, 95], [164, 145, 117], [150, 133, 109], [176, 160, 135], [126, 116, 101]], PLATE = [180, 171, 160];
/** the tone of the ground at a place: dust, packed earth, gravel. The same for neighbours, so no square shows */
const tone = (x, z) => { const a = wave(x / 13 + 7, z / 13) * .62 + wave(x / 4.3, z / 4.3 + 3) * .38, k = Math.min(3.999, Math.max(0, a * 5.4 - .7)), i = k | 0, f = k - i; return EARTH[i].map((c, n) => c + (EARTH[i + 1][n] - c) * f | 0); };
const GRASS = [104, 108, 62], turf = (x, z) => { const k = Math.min(1, Math.max(0, wave(x / 19 + 3, z / 19 + 5) * 1.9 - .35)), t = tone(x, z); return t.map((v, i) => v + (GRASS[i] * (.85 + .3 * wave(x / 5, z / 5)) - v) * k | 0); };
function soil(mesh, b, lod, e) { if (b.gone) return;
  // Flat plates cut through the ramp banks. Keep the stones and tufts
  // on the continuous gravel and grass surface drawn with the terrain.
  if (!rampField(b.x, b.z)) {
    const up = (p, k) => [p[0], e.land(p[0], p[1]) + k, p[1]], q = b.q.map(p => up(p, .03)), A = (b.q[1][0] - b.q[0][0]) * (b.q[3][1] - b.q[0][1]) - (b.q[1][1] - b.q[0][1]) * (b.q[3][0] - b.q[0][0]); const K = b.k4?.slice(); if (A > 0) { q.reverse(); K?.reverse(); } // seen from above
    // The compacted strips between grass and kerb at Faizabad pick up
    // both the bike light and the light from the new road lamps.
    const bank = b.z < -6980 && b.z > -7460 && Math.abs(b.x - 1902 - .063*(b.z+7050) - .34*Math.min(0,b.z+7330)) < 12;
    mesh.hush(() => { const i = q.map((p, n) => { const [r, g, c] = bank ? tone(p[0],p[2]).map((v,j) => v * [.48,.56,.42][j] | 0) : b.turf ? turf(p[0], p[2]) : tone(p[0], p[2]).map((v, j) => PLATE[j] + (v - PLATE[j]) * (K ? K[n] : .85) | 0); return mesh.v(p[0], p[1], p[2], 0, 1, 0, p[0] / 3, p[2] / 3, r << 16 | g << 8 | c, .95, L.ROAD); }); mesh.quad(...i); });
  }
  if (lod) return; const R = dice('soil' + b.x.toFixed(1) + b.z.toFixed(1)), at = () => { const u = R.in(.12, .88), v = R.in(.12, .88), p = b.q; return [0, 1].map(k => (p[0][k] * (1 - u) + p[1][k] * u) * (1 - v) + (p[3][k] * (1 - u) + p[2][k] * u) * v); };
  mesh.fine(() => { for (let k = 0, n = R.of([0, 1, 2]); k < n; k++) { const [x, z] = at(), s = R.in(.03, .1), F = new Frame(mesh, x, e.land(x, z), z, 1, 0).sub(0, 0, 0, R() * 6); if (R.is(.72)) F.box(-s, s, 0, .03 + s * .7, -s * .7, s * .7, m(L.CONCRETE, R.of([0x9c9184, 0x857a6d, 0xb0a594, 0xa0684f])), 'bu'); else F.m.face([F.at(-s, .045, s), F.at(s, .045, s), F.at(s, .05, -s), F.at(-s, .045, -s)], [[.5, .5], [.5, .5], [.5, .5], [.5, .5]], R.of([0xe9e2d2, 0xd8d0c0, 0xb3402a, 0x3a6a8a, 0x5f7a3a]), .95, L.METAL); } // gravel and litter
    if (R.is(.18)) { const [x, z] = at(), F = new Frame(mesh, x, e.land(x, z), z, 1, 0); for (let k = 0; k < 9; k++) { const a = R() * 6.28, l = R.in(.12, .34), u = R.in(-.3, .3), v = R.in(-.3, .3), c = Math.cos(a), t = Math.sin(a); F.m.face([F.at(u - t * .02, 0, v + c * .02), F.at(u + t * .02, 0, v - c * .02), F.at(u + c * l * .5, l, v + t * l * .5)], [[.5, .5], [.5, .5], [.5, .5]], R.of([0xa8935c, 0x8f8450, 0xb8a46c]), .9, L.METAL, 0, 0, 0); F.m.face([F.at(u + t * .02, 0, v - c * .02), F.at(u - t * .02, 0, v + c * .02), F.at(u + c * l * .5, l, v + t * l * .5)], [[.5, .5], [.5, .5], [.5, .5]], 0x94864f, .9, L.METAL); } } }); // dry grass
}
const mixed = (a, b, t) => { const f = i => (a >> i & 255) + ((b >> i & 255) - (a >> i & 255)) * t | 0; return f(16) << 16 | f(8) << 8 | f(0); };
/** the crown of one tree in a wood: dark soft lumps with many small ragged leaves on them. About 150 triangles beside the road, 75 farther off. Thick woods need many, so it is far simpler than the street trees */
function clump(mesh, b, lod, e) {
  const R = dice('clump' + b.x.toFixed(1) + b.z.toFixed(1)), { r, h } = b, close = b.close2 && !e.low, y0 = b.high ? h * .36 : 0, C = R.of([[0x213d1b, 0x86a044], [0x25431d, 0x92a549], [0x1f3b22, 0x748d44], [0x304523, 0x98a052]]), sway = e.low ? 0 : 14;
  const put = (x, y, z, n, t, ao) => mesh.v(b.x + x, b.y + y, b.z + z, n[0], n[1], n[2], (x + z * .4) * .6, y * .6, mixed(C[0], C[1], Math.min(1, Math.max(0, t))), ao, L.LEAF, 0, 0, sway), unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const H = h - y0, mass = close ? [[-.36, .36, -.2, .62], [.4, .42, .12, .58], [-.02, .3, .46, .55], [.06, .64, -.12, .6]] : [[0, .42, 0, .96]], turn = R() * 6.28, ct = Math.cos(turn), st = Math.sin(turn), leaves = close ? 16 : e.low ? 6 : b.back2 ? 6 : 12;
  for (const [u, v, w, k] of mass) { const cx = (u * ct - w * st) * r, cz = (u * st + w * ct) * r, cy = y0 + v * H, q = k * r, up = Math.min(H * (close ? .36 : .55), y0 + H * .97 - cy), down = b.high ? H * .3 : cy + .2, n = close || b.back2 || e.low ? 5 : 6, flat = !b.high && (b.back2 || close && v > .5), spin = R() * 6;
    const ring = (f, y, t, ao) => Array.from({ length: n }, (_, i) => { const a = spin + (i + y * .5) / n * 6.283, g = q * f * R.in(.86, 1.1), c = Math.cos(a), s = Math.sin(a); return put(cx + c * g, cy + (y < 0 ? y * down : y * up), cz + s * g, unit(c, .25 + y * .7, s), t, ao); });
    const A = flat ? null : ring(b.high ? .55 : .85, -1, .0, .3), B = ring(.94, flat && !close ? -.9 : .05, .08, .5), D = ring(.62, .72, .24, .7), T = put(cx, cy + up, cz, [0, 1, 0], .3, .75); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (A) { mesh.tri(A[i], B[i], A[j]); mesh.tri(A[j], B[i], B[j]); } mesh.tri(B[i], D[i], B[j]); mesh.tri(B[j], D[i], D[j]); mesh.tri(D[i], T, D[j]); }
    for (let i = 0; i < leaves; i++) { const y = R.in(-.35, 1), a = i * 2.39996 + spin, g = Math.sqrt(Math.max(.05, 1 - y * y)), c = Math.cos(a), s = Math.sin(a), o = unit(c * g, y + .15, s * g), l = R.in(.75, 1.25) * (close ? .9 : r * .35), wide = l * R.in(.34, .52), w1 = R.in(-1, 1), w2 = R.in(-.35, 1), d = unit(-s * w1 - c * y * w2 + o[0] * .42, g * w2 + o[1] * .42, c * w1 - s * y * w2 + o[2] * .42), sx = unit(d[1] * o[2] - d[2] * o[1], d[2] * o[0] - d[0] * o[2], d[0] * o[1] - d[1] * o[0]), P = [c * g * q * 1.0 + cx, cy + y * (y < 0 ? down * .8 : up * 1.0), s * g * q * 1.0 + cz], n_ = unit(o[0] * .8, o[1] + .35, o[2] * .8), t = .34 + y * .34 + R.in(-.16, .3), ao = .66 + .34 * Math.max(0, y);
      const f = (k, m, z) => { let x = P[0] + d[0] * l * k + sx[0] * wide * m, w = P[2] + d[2] * l * k + sx[2] * wide * m; const far_ = Math.hypot(x, w) / (r * 1.18); if (far_ > 1) { x /= far_; w /= far_; } return put(x, Math.min(h + .25, Math.max(b.high ? y0 - .3 : .05, P[1] + d[1] * l * k + sx[1] * wide * m)), w, n_, t + z, ao); }, I = [f(-.2, 0, -.1), f(.35, 1, 0), f(1, 0, .12), f(.3, -1, 0)]; const q_ = I.map(k => k * 3), p_ = mesh.pos, X = k => p_[q_[k]], Y = k => p_[q_[k] + 1], Z = k => p_[q_[k] + 2], u1 = X(1) - X(0), u2 = Y(1) - Y(0), u3 = Z(1) - Z(0), v1 = X(3) - X(0), v2 = Y(3) - Y(0), v3 = Z(3) - Z(0); if ((u2 * v3 - u3 * v2) * o[0] + (u3 * v1 - u1 * v3) * o[1] + (u1 * v2 - u2 * v1) * o[2] < 0) I.reverse(); mesh.quad(...I); } }
  if (b.high) { const F = new Frame(mesh, b.x, b.y, b.z, 1, 0); F.tube(0, 0, -.2, y0 + H * .3, .24, .17, lod ? 4 : 5, m_BARK, false, .6, .5); }
}
const m_BARK = { l: L.BARK, c: 0x6a5342, g: 0 };
/** the Leh: dark slow water, and banks that rise from it, grown over and full of litter */
function water(mesh, b, lod, e) { const [a, c, d, f] = b.q, Y = p => e.land(p[0], p[1]), R = dice('leh' + b.n), out = (p, o, k, up) => { const l = Math.hypot(p[0] - o[0], p[1] - o[1]); return [p[0] + (p[0] - o[0]) / l * k, Y(p) + up, p[1] + (p[1] - o[1]) / l * k]; }, at = (p, up) => [p[0], Y(p) + up, p[1]];
  const flat = (q, col, l, ao) => { const A = (q[1][0] - q[0][0]) * (q[3][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[3][0] - q[0][0]); if (A > 0) q.reverse(); mesh.face(q, q.map(p => [p[0] / 3, p[2] / 3]), col, ao, l); };
  mesh.hush(() => { flat([at(a, .07), at(c, .07), at(d, .07), at(f, .07)], 0x34332a, L.ROAD, .8); for (const [p, q, o, s] of [[a, c, f, d], [f, d, a, c]]) { flat([at(p, .08), at(q, .08), out(q, s, 2.4, 1.1), out(p, o, 2.4, 1.1)], R.of([0x5a5a34, 0x66603c, 0x4f5a30]), L.LEAF, .7); flat([out(p, o, 2.4, 1.1), out(q, s, 2.4, 1.1), out(q, s, 7, .05), out(p, o, 7, .05)], R.of([0x646b3a, 0x70683f, 0x59683a]), L.LEAF, .95); }
    for (let k = 0; k < 5; k++) { const p = R.is(.5) ? [a, f] : [f, a], [x, y, z] = out(p[0], p[1], R.in(.6, 2), .7), s = R.in(.15, .4), t = R.in(-5, 5); flat([[x - s, y + .1, z + t - s], [x + s, y + .1, z + t - s], [x + s, y + .16, z + t + s], [x - s, y + .16, z + t + s]], R.of([0xd8d4c8, 0x9fb4c0, 0xc4b8a0, 0xb05a48]), L.METAL, .95); } }); }
/** a trodden path over the grass */
function path(mesh, b, lod, e) { const l = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]), dx = (b.b[0] - b.a[0]) / l, dz = (b.b[1] - b.a[1]) / l, n = Math.ceil(l / 5), P = (i, v) => { const s = l * i / n, x = b.a[0] + dx * s - dz * b.w * v, z = b.a[1] + dz * s + dx * b.w * v; return [x, e.land(x, z) + .05, z]; }; mesh.hush(() => { for (let i = 0; i < n; i++) { const q = [P(i, 1), P(i + 1, 1), P(i + 1, -1), P(i, -1)]; mesh.face(q, q.map(p => [p[0] / 3, p[2] / 3]), 0xb8a684, .95, L.ROAD); } }); }
/** a grave: a low white or stone box with a headstone */
function grave(mesh, b, lod) { const F = new Frame(mesh, b.x, b.y, b.z, 1, 0), R = dice(b.own), c = m(R.is(.6) ? L.PLASTER : L.STONE, R.of([0xe2ded2, 0xd2ccbe, 0xb9b2a4, 0x9fb49c, 0xc8d4d2])); F.box(-1, .9, -.1, R.in(.3, .55), -.42, .42, c, lod ? 'bu' : 'u', 1, .75); if (R.is(.75)) F.box(.9, 1.02, -.1, R.in(.8, 1.2), -.36, .36, c, 'u', 1, .75); }
/** two worn tyre tracks from the road to the shops */
function track(mesh, b, e) { mesh.hush(() => { for (const v of [-.68, .68]) for (let i = 0; i + 1 < b.pts.length; i++) { const p = b.pts[i], q = b.pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, P = (o, w) => { const x = o[0] + nx * (v + w), z = o[1] + nz * (v + w); return [x, e.land(x, z) + .042, z]; }, k = [P(p, -.11), P(q, -.11), P(q, .11), P(p, .11)]; if ((k[1][0] - k[0][0]) * (k[3][2] - k[0][2]) - (k[1][2] - k[0][2]) * (k[3][0] - k[0][0]) > 0) k.reverse(); mesh.face(k, k.map(o => [o[0] / 3, o[2] / 3]), 0x6d6050, .85, L.ROAD); } }); }
/** an open drain between two rows of stones, with a slab here and there */
function drain(mesh, b, lod, e) { const F = new Frame(mesh, b.x, e.land(b.x, b.z), b.z, b.rx, b.rz), l = b.w, dy = e.land(b.x + b.rx * l, b.z + b.rz * l) - e.land(b.x, b.z); if (Math.abs(dy) > .3) return; const k = m(L.CONCRETE, 0xa79c8b), up = Math.max(0, dy), R = dice('drain' + b.own); mesh.hush(() => { F.box(0, l, -.2, .1 + up, -.34, -.22, k, 'lru', 1, .7); F.box(0, l, -.2, .1 + up, .22, .34, k, 'lru', 1, .7); F.box(0, l, -.2, .04 + up, -.22, .22, m(L.ROAD, 0x3a382f), 'fblru'); if (R.is(.4)) { const u = R.in(.2, l - 1.4); F.box(u, u + 1.1, .1 + up, .15 + up, -.33, .33, m(L.CONCRETE, 0xb4aa9a), 'u'); } }); }
/** a heap of sand or gravel */
function heap(mesh, b, lod) { const F = new Frame(mesh, b.x, b.y, b.z, 1, 0), R = dice('heap' + b.own), t = m(L.ROAD, R.of([0xb59a6c, 0xa99068, 0x9a948a, 0xa8694f])), n = lod ? 6 : 10, r = b.r * .94, h = r * .62; F.tube(0, 0, -.25, h * .55, r, r * .62, n, t, false, .7, .9); F.tube(0, 0, h * .55, h, r * .62, r * .12, n, t, true, .9, 1); }

/** draws c.back of one 64 m cell; lod 0 = near, 1 = middle; low = a phone */
export function drawSides(mesh, c, lod, e) { for (const b of c.back) DRAW[b.k](mesh, b, lod, e); }
const DRAW = { j: shrub, q: hem, i: (M, b, lod, e) => drawItem(M, b.it, lod, e.signs), f: roofBox, h: house, w: wall, m: tall, c: clump, o: roofTop, r: water, a: path, e: grave, t: (M, b, lod, e) => b.pts ? track(M, b, e) : tall(M, b, lod), g: soil, d: drain, s: heap, p: (M, b, lod, e) => drawPlot(M, b.p, { ...e, zone: b.p.zone }, lod) };

/** draws the far houses of one 256 m chunk: only the walls that look towards the road */
export function drawFar(mesh, list, e) { mesh.hush(() => { for (const b of list) DRAW[b.k](mesh, b, b.close && !e.low && /[gi]/.test(b.k) ? 0 : 1, e); }); }
function roofBox(mesh, b, lod, e) {
  const y = e.net.terrain.height(b.x, b.z), F = new Frame(mesh, b.x, y, b.z, Math.cos(b.t), Math.sin(b.t)), R = dice('far' + b.x + '_' + b.z), h = b.lv * 3.2, t = m(L.FARWALL, R.of(R.is(.3) ? BRICKS : WALLS)), to = b.to ??= road(b.x, b.z);
  for (const [f, l] of around(F, b.w, b.d)) if (!to || f.nx * to[0] + f.nz * to[1] > -.25) { f.wall(0, l, -2, h, 0, t, .7, 1, [Math.max(1, Math.round(l / 3.8)), b.lv]); f.wall(0, l, h, h + .8, 0, m(L.PLASTER, shade(t.c, .9))); }
  if (R.is(.5)) F.box(-.7, .7, h, h + 2.1, -.7, .7, m(L.METAL, R.of([0x2f5f9e, 0x26262a, 0xb9b2a6])), 'bu');
}
const road = (x, z) => { const q = last?.(x, z); return q?.p ? [(q.p[0] - x) / q.d, (q.p[1] - z) / q.d] : null; };
