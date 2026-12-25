// What stands behind the front row: back houses, boundary walls, open plots, side streets, and the low roofs far away.
// Owner: SIDES. How the three functions are called: docs/CITY.md, "Behind the front row".
// Near (to 262 m): rows of plain houses on both sides of the side roads, then houses, yards and trees on the ground that is
// still free. Far (to 1000 m): the real outlines of public/map/backs.json (tools/map/backs.mjs), only those a rider can see.
import { dice, Frame, L } from './mesh.js';
import { rect, inside, centre } from './claims.js';
import { ROUTE } from './roads.js';

const REACH = 262, SLOT = 12, TILE = 98, NEAR_MAIN = 20; // metres: how far behind the road, one house along a side road, one square of free ground, kept free beside Murree Road
const OPEN = /park|garden|cemet|pitch|grass|wood|forest|scrub|water|dam|parking|fuel|station|railway|stadium/; // ground of the map that stays as it is
/** ground without houses that pictures from above show, as a line and its half width. Read by eye, good to about 15 m */
const BARE = [
  { pts: [[-240, -480], [-182, -460], [-79, -370], [-27, -306], [-6, -229], [60, -170]], w: 34, trees: .8 }, // the banks of the Leh at north 1710
  { pts: [[-450, -126], [-150, -36], [150, 50]], w: 16, trees: .15 }, // the railway at Marrir
];
const WALLS = [0xc9b394, 0xb9ad9a, 0xd3c7ae, 0xa8a196, 0xb58f74, 0xc4a88a, 0xb3aa9c, 0xd8d0bf, 0x9fa39c], BRICKS = [0xa67a62, 0x9c705a, 0xad836a, 0xa17766], m = (l, c, g = 0) => ({ l, c, g });
const shade = (c, k) => { const f = i => Math.min(255, (c >> i & 255) * k) | 0; return f(16) << 16 | f(8) << 8 | f(0); };

// ---- the far houses
let far = {}, last = null, high = [], home = () => null;
export async function loadBacks(loadMap) {
  const [q, index] = await Promise.all([loadMap('backs'), loadMap('index')]), S = index.chunkSize ?? 256, b = Uint8Array.from(atob(q.b), c => c.charCodeAt(0)), v = new DataView(b.buffer), mid = index.chunks.map(id => [id, ...id.split('_').map(k => (+k + .5) * S)]); far = {}; home = (x, z) => { const id = Math.floor(x / S) + '_' + Math.floor(z / S); if (index.chunks.includes(id)) return id; let to = null, bd = 1e9; for (const [k, a, c] of mid) { const d = Math.hypot(a - x, c - z); if (d < bd) { bd = d; to = k; } } return to; }; // the piece of the map a thing is drawn with
  high = [...(q.mosques ?? []).map(p => ['m', ...p]), ...(q.towers ?? []).map(p => ['t', ...p])];
  for (let i = 0; i < q.n; i++) { const x = v.getInt16(i * 8, true) * q.step, z = v.getInt16(i * 8 + 2, true) * q.step; 
    (far[home(x, z)] ??= []).push({ x, z, w: b[i * 8 + 4] * q.step, d: b[i * 8 + 5] * q.step, t: b[i * 8 + 6] / 256 * Math.PI, lv: b[i * 8 + 7] }); }
}
const farPoly = b => rect(b.x, b.z, Math.cos(b.t), Math.sin(b.t), -b.w / 2, b.w / 2, -b.d / 2, b.d / 2);

/** distance to Murree Road, also far from it */
const roadMap = new WeakMap();
function mainRoad(route) {
  let g = roadMap.get(route); if (g) return g; const C = 16, S = 64, num = (i, j) => i * 100003 + j, grid = new Map(), memo = new Map();
  for (const Q of [route.north, route.south]) for (let s = 0; s < Q.length; s += 16) { const p = Q.at(s, {}), k = num(Math.floor(p.x / S), Math.floor(p.z / S)); (grid.get(k) ?? grid.set(k, []).get(k)).push([p.x, p.z, p.dx, p.dz]); }
  const look = (x, z) => { const i = Math.floor(x / S), j = Math.floor(z / S); let d = 1e9, o = null; for (let r = 0; r < 18 && (r - 1) * S < d; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b += Math.abs(a) === r ? 1 : 2 * r || 1) for (const p of grid.get(num(i + a, j + b)) ?? []) { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; o = p; } } return o; }; // ring by ring
  g = (x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C), k = num(i, j); let p = memo.get(k); if (p === undefined) memo.set(k, p = look((i + .5) * C, (j + .5) * C)); return { d: p ? Math.hypot(p[0] - x, p[1] - z) : 1e9, p }; }; roadMap.set(route, g); return g;
}

export function planSides(w) {
  const t0 = performance.now();
  const { net, route, sides, claims, land, here, tree, views } = w, main = last = mainRoad(route);
  const areas = w.areas.filter(a => a.poly && OPEN.test(a.kind)).map(a => { const X = a.poly.map(p => p[0]), Z = a.poly.map(p => p[1]); return [a.poly, Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; });
  const open = (x, z) => areas.some(([p, a, b, c, d]) => x > a && x < b && z > c && z < d && inside(p, x, z)), seen = (x, z) => views.some(v => v?.length && inside(v, x, z));
  const bare = (x, z) => BARE.find(b => b.pts.some((p, i) => { const q = b.pts[i + 1]; if (!q) return false; const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < b.w; }));
  /** ground that is free for something of ours: level, off the roads, not open land of the map, not in the view of a landmark */
  const level = poly => { let a = 1e9, b = -1e9; for (const p of poly) { const y = land(...p); a = Math.min(a, y); b = Math.max(b, y); } return [a, b]; };
  /** no road nearer than k metres to any point of the outline. The middle answers for most ground, else a point every 2 m */
  const clearOf = (poly, k) => { const c = centre(poly), far = Math.max(...poly.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))), q = net.near(c[0], c[1]); if (!q || q.e > far + k) return true; if (q.e < k) return false;
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let j = 0; j < n; j++) { const o = net.near(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n); if (o && o.e < k) return false; } } return true; };
  const may = (poly, road, mind = true, near = NEAR_MAIN) => { const c = centre(poly), all = [...poly, c], q = net.near(c[0], c[1], ROUTE); // the middle first: most ground is far from Murree Road
    if (q && q.e < near + 9 && all.some(p => (net.near(p[0], p[1], ROUTE)?.e ?? 99) < near) || !clearOf(poly, road)) return false;
    return !all.some(p => open(...p) || seen(...p) || mind && bare(...p)); };
  /** would this hide a real front or a landmark from Murree Road? Looks on from the road, over the place, for 45 m */
  const hides = (x, z) => { const { d, p } = main(x, z); if (d > 75) return false; const l = Math.hypot(x - p[0], z - p[1]) || 1, a = (x - p[0]) / l, b = (z - p[1]) / l; for (let k = 4; k < 45; k += 2.5) for (const v of [-4, 4]) { const c = claims.at(x + a * k - b * v, z + b * k + a * v, c => c.tag === 'landmark' || c.tag === 'plot' && fronts.has(c.own)); if (c) return true; } return false; };
  const fronts = new Set(w.plots.filter(p => p.E?.some(e => e.street)).map(p => p.id));
  // a new 64 m piece would be one more draw. So where the street has no piece of its own, a thing goes into the 256 m piece of the far houses
  const own64 = new Set([...w.cells].filter(([, c]) => c.plots.length || c.items.length || c.floor.length).map(([id]) => id)), here64 = (x, z) => own64.has(Math.floor(x / 64) + '_' + Math.floor(z / 64)), behind = {}; for (const id in far) behind[id] = far[id].slice();
  const note = (x, z, o) => { if (here64(x, z)) (w.cell(x, z).back ??= []).push(o); else { const q = main(x, z).p; if (q) { const l = Math.hypot(q[0] - x, q[1] - z) || 1; o.to = [(q[0] - x) / l, (q[1] - z) / l]; } (behind[home(x, z)] ??= []).push(o); } return true; };
  /** a house: middle, right hand (rx, rz), size, floors. It looks along (-rz, rx) */
  const full = c => c.tag !== 'walk';
  const house = (own, x, z, rx, rz, W, D, lv, road, gap = 0) => {
    if (claims.at(x, z, full) || claims.at(x + rx * W * .4, z + rz * W * .4, full) || claims.at(x - rx * W * .4, z - rz * W * .4, full)) return false; // the cheap test first
    const poly = rect(x, z, rx, rz, -W / 2, W / 2, -D / 2, D / 2); if (!may(poly, road) || hides(x, z)) return false; const [a, b] = level(poly); if (b - a > 1.8) return false; const h = lv * 3.15 + dice('back' + own + 'h').in(.1, .9);
    if (!claims.take(poly, a - 2, b + h + 3.4, 'back', own)) return false; const o = { own, k: 'h', x, y: b, z, rx, rz, w: W, d: D, h, lv, dig: b - a + 1 }; note(x, z, o); if (!gap) return true;
    // the strip between the house and its street: a motorbike, or worn concrete
    const R = dice('step' + own), nx = -rz, nz = rx; if (main(x, z).d < 150 && here64(x, z) && R.is(.34)) { const u = R.in(-W / 2 + 1.2, W / 2 - 1.2), v = D / 2 + gap / 2 + .02; if (w.put('bike', x + rx * u + nx * v, z + rz * u + nz * v, nx, nz, 'back' + own, { kerb: .2 })) return true; }
    const st = rect(x, z, rx, rz, -W / 2, W / 2, D / 2 + .02, D / 2 + gap - .15); if (clearOf(st, .12) && claims.take(st, a - .5, b + .1, 'back', own)) o.step = gap - .15; return true; };
  /** a piece of boundary wall from (x, z), len metres along (rx, rz) */
  const wall = (own, x, z, rx, rz, len, road, sort, near) => {
    const poly = rect(x, z, rx, rz, 0, len, -.2, .2); if (!may(poly, road, false, near) || hides(x + rx * len / 2, z + rz * len / 2)) return false; const [a, b] = level(poly); if (b - a > 1.1) return false;
    if (!claims.take(poly, a - 1, b + 2.7, 'back', own)) return false; return note(x + rx * len / 2, z + rz * len / 2, { own, k: 'w', x, y: a, z, rx, rz, w: len, h: b - a + 2.1, sort }); };

  // ---- 1. a boundary wall beside Murree Road where nothing stands within 34 m
  for (const { Q, spot, tag, on } of sides) for (let k = 0; k * 8 + 14 < Q.length; k++) {
    const s = k * 8 + 6; if (!on(s) || !on(s + 8)) continue; const p = spot(s, 13.5), q = spot(s + 8, 13.5); if (p.z < -8400 || !p.flat || !q.flat) continue;
    const m0 = spot(s + 4, 0); let free = true; for (let o = 13; o < 34 && free; o += 2.5) { const c = spot(s + 4, o); if (claims.at(c.x, c.z, c => /^(plot|landmark|metro)/.test(c.tag))) free = false; } if (!free) continue; void m0;
    const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 4 || l > 12) continue; const block = dice('back' + tag + 'wall' + Math.floor(k / 6)); wall(`${tag}w${k}`, p.x, p.z, dx / l, dz / l, l - .02, .8, block.of([0, 0, 1, 2]), 12);
  }
  // ---- 1b. minarets and water towers: at their real place, or on the nearest free ground
  for (const [k, x0, z0] of high) { if (!here(x0, z0)) continue; const own = `high${x0}_${z0}`, R = dice('back' + own), r = k === 'm' ? 1.5 : 5.2, h = k === 'm' ? R.in(17, 25) : R.in(19, 23);
    for (const [a, b] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [13, 0], [-13, 0], [0, 13], [0, -13], [14, 14], [-14, -14], [14, -14], [-14, 14], [24, 0], [-24, 0], [0, 24], [0, -24]]) { const x = x0 + a, z = z0 + b, poly = rect(x, z, 1, 0, -r, r, -r, r); if (claims.at(x, z, full) || !may(poly, 1, false)) continue; const [y, y1] = level(poly); if (y1 - y > 2 || !claims.take(poly, y - 1, y + h + 5, 'back', own)) continue; note(x, z, { own, k, x, y, z, rx: 1, rz: 0, w: r, h }); break; } }
  // ---- 2. both sides of every side road: a row of houses, and a wall where no house fits
  for (const r of net.ribs) {
    if (r.route || r.cls === 'uturn' || r.kind !== 'road') continue; const long = r.s[r.s.length - 1]; let i = 0;
    for (let k = 0; (k + 1) * SLOT < long; k++) {
      const s = (k + .5) * SLOT; while (r.s[i + 1] < s) i++; const a = r.pts[i], b = r.pts[i + 1], t = (s - r.s[i]) / (r.s[i + 1] - r.s[i] || 1), x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; if (!here(x, z) || z < -8500) continue; const { d: n, p: near } = main(x, z); if (n > REACH || Math.abs(a[1] - net.terrain.height(x, z)) > 1.2) continue;
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l; if (n < 70 && Math.abs(dx * near[2] + dz * near[3]) > .8) continue; // a lane beside Murree Road
      for (const v of [1, -1]) { const own = `${r.id}:${k}${v > 0 ? 'r' : 'l'}`, R = dice('back' + own), nx = -dz * v, nz = dx * v; // away from the road
        const D = R.in(9, 12.5), W = R.in(9.6, 11.9), o = r.hw + 1.55, lv = R.of([1, 2, 2, 2, 3, 3]); // the house looks back at the road: (-rz, rx) = (-nx, -nz)
        if (R.is(.9) && house(own, x + nx * (o + D / 2), z + nz * (o + D / 2), -nz, nx, W, D, lv, 1.2, o - r.hw)) continue;
        if (R.is(.9) && house(own, x + nx * (o + 3.6), z + nz * (o + 3.6), -nz, nx, R.in(7, 9), 7, Math.min(lv, 2), 1.2)) continue;
        if (n > 24) wall(own, x - dx * (SLOT / 2 - .03) + nx * (r.hw + 1.4), z - dz * (SLOT / 2 - .03) + nz * (r.hw + 1.4), dx, dz, SLOT - .06, .9, dice('row' + r.id + v + Math.floor(k / 6)).of([0, 0, 1, 2]), 12);
      }
    }
  }
  // ---- 3. the ground that is still free: houses in the direction of the road, with yards and trees between them
  const tiles = new Map(); for (const Q of [route.north, route.south]) for (let s = 0; s < Q.length; s += 40) { const p = Q.at(s, {}); if (p.z < -8500 || !here(p.x, p.z, REACH + 60)) continue; const n = Math.ceil(REACH / TILE); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = Math.floor(p.x / TILE) + i, b = Math.floor(p.z / TILE) + j; tiles.set(a + '_' + b, [a, b]); } }
  for (const [id, [i, j]] of [...tiles].sort((a, b) => a[0] < b[0] ? -1 : 1)) { const cx = (i + .5) * TILE, cz = (j + .5) * TILE, to = main(cx, cz).p; if (!to) continue; const [, , dx, dz] = to;
    for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) { const x = cx + dx * u * 14 - dz * v * 14, z = cz + dz * u * 14 + dx * v * 14; if (Math.floor(x / TILE) !== i || Math.floor(z / TILE) !== j || !here(x, z)) continue; const q = main(x, z); if (q.d > REACH) continue;
      const own = `t${id}:${u}_${v}`, R = dice('back' + own), sd = (x - q.p[0]) * -dz + (z - q.p[1]) * dx > 0 ? -1 : 1, b = bare(x, z); // sd: the house looks at the road
      if (!b && q.d > 60 && R.is(.74) && house(own, x + R.in(-.8, .8), z + R.in(-.8, .8), dx * sd, dz * sd, R.in(9, 12), R.in(9, 12), R.of([1, 2, 2, 2, 3, 3, 4]), 1.2)) continue;
      if (open(x, z) || q.d < 22 || !R.is(b ? b.trees : .3)) continue; tree(R.of([0, 1, 5, 5, 0]), x + R.in(-2, 2), z + R.in(-2, 2), R.in(.75, 1.15), 'back' + own);
    }
  }
  // ---- 4. the wide bare ground before the shops: vehicles in rows, noses to the shops, with gaps
  for (const { Q, spot, tag, on, free } of sides) for (let k = 0; k * 2.7 < Q.length - 20; k++) { const s = k * 2.7 + 9; if (!on(s)) continue; const block = dice('back' + tag + 'park' + Math.floor(k / 9)), full_ = block.of([0, .35, .6, .8]); if (!full_) continue; const q = spot(s, 14); if (q.z < -8400 || !q.flat || !here64(q.x, q.z) || seen(q.x, q.z) || open(q.x, q.z)) continue; const room = free(s, 44); if (room < 19) continue;
    for (const o of [13.4, 19.6, 25.8]) { if (o + 4.6 > room) break; const R = dice('back' + tag + 'park' + k + '_' + o); if (!R.is(full_ * (o > 14 ? .7 : 1))) continue; const p = spot(s, o), t = R.of(['car', 'car', 'car', 'van', 'van', 'rickshaw', 'bike', 'cart']), turn = R.is(.75) ? 1 : -1; if (t === 'bike') { for (const j of [-.8, 0, .8]) { const b = spot(s + j, o); w.put('bike', b.x, b.z, b.rx, b.rz, 'back' + tag + k + '_' + o + j, {}); } continue; }
      if (t === 'cart') { w.put(R.of(['bricks', 'crates', 'drum', 'cart']), p.x, p.z, -p.rx, -p.rz, 'back' + tag + k + '_' + o, {}); continue; } w.put(t, p.x, p.z, -p.rz * turn, p.rx * turn, 'back' + tag + k + '_' + o, { kerb: .6 }); } }
  planSides.ms = performance.now() - t0; planSides.last = behind; return behind;
}

// ---- drawing
/** the four walls of a box as frames of their own: front, right, back, left */
const around = (F, w, d) => [[F.sub(-w / 2, 0, d / 2, 0), w], [F.sub(w / 2, 0, d / 2, -Math.PI / 2), d], [F.sub(w / 2, 0, -d / 2, Math.PI), w], [F.sub(-w / 2, 0, -d / 2, Math.PI / 2), d]];
const roofOf = (F, w, d, h, t) => F.m.face([F.at(-w / 2, h, d / 2), F.at(w / 2, h, d / 2), F.at(w / 2, h, -d / 2), F.at(-w / 2, h, -d / 2)], [[0, 0], [w / 3, 0], [w / 3, d / 3], [0, d / 3]], t.c, .95, t.l);

function house(mesh, b, lod, e) {
  const F = new Frame(mesh, b.x, b.y, b.z, b.rx, b.rz), R = dice('house' + b.own), brick = R.is(.42), c = R.of(brick ? BRICKS : WALLS), { w, d, h, lv } = b, trim = m(L.PLASTER, brick ? 0xb9ae9e : shade(c, .82)), body = m(brick ? L.BRICK : R.is(.3) ? L.STAIN : L.PLASTER, c), W = around(F, w, d), coat = R.of(WALLS), glazed = m(L.FARWALL, brick ? coat : c), n = 3.6;
  if (b.to) return plain(F, b, W, R, brick, glazed, body, trim, n);
  W.forEach(([f, l], i) => {
    if (e.low && i === 2 || b.to && f.nx * b.to[0] + f.nz * b.to[1] < -.35) return; f.wall(0, l, -b.dig, .5, .0, m(L.CONCRETE, 0x9c9388), .5, .7);
    const blank = brick && i !== 0 && R.is(.6), nb = Math.max(1, Math.round(l / n)); // many side walls are bare brick
    if (blank || brick && i) f.wall(0, l, .5, h, 0, body, .75, 1, body.l === L.STAIN ? [l / 4, 1] : undefined); else f.wall(0, l, .5, h, 0, glazed, .75, 1, [nb, lv]);
    if (lod === 0 && brick && !blank && i) mesh.hush(() => { for (let v = 0; v < lv; v++) for (let k = 0; k < nb; k++) { const u = (k + .5) * l / nb; f.wall(u - .62, u + .62, .5 + v * (h - .5) / lv + .95, .5 + v * (h - .5) / lv + 2.15, -.0, m(L.WINDOW, 0xffffff), .9, .95, [1, 1]); } });
  });
  roofOf(F, w - .02, d - .02, h, m(L.CONCRETE, 0xa39a8d)); const P = around(F, w, d); for (const [f, l] of P) f.box(0, l, h, h + .85, -.16, 0, trim, lod ? 'bulr' : 'ulr');
  if (b.step) { const g = R.of([m(L.CONCRETE, 0x9b9084), m(L.CONCRETE, 0xa3937c), m(L.PAVE, 0x958c80), m(L.ROAD, 0x8a8178), m(L.CONCRETE, 0x8c7d68)]), N = lod ? 1 : 3; mesh.hush(() => { for (let k = 0; k < N; k++) { const q = [[-w / 2 + w * k / N, d / 2 + b.step], [-w / 2 + w * (k + 1) / N, d / 2 + b.step], [-w / 2 + w * (k + 1) / N, d / 2 + .02], [-w / 2 + w * k / N, d / 2 + .02]].map(([u, v]) => { const p = F.at(u, 0, v); p[1] = e.land(p[0], p[2]) + .05; return p; }); mesh.face(q, q.map(p => [p[0] / 3, p[2] / 3]), g.c, [.95, .95, .6, .6], g.l); } }); }
  // on the roof: the head of the stair, a water tank, washing
  const s = R.of([-1, 1]), z = R.in(-d / 2 + 1.6, d / 2 - 1.6), tank = [R.of([0x2f5f9e, 0x1f1f22, 0x1f1f22, 0xb9b2a6]), -s * R.in(.5, w / 2 - 1.2), R.in(-d / 2 + 1.2, d / 2 - 1.2)];
  if (R.is(.6)) F.box(s > 0 ? w / 2 - 3 : -w / 2 + .3, s > 0 ? w / 2 - .3 : -w / 2 + 3, h, h + 2.3, z - 1.2, z + 1.2, trim, 'u', 1, .8);
  if (R.is(.7)) { F.box(tank[1] - .5, tank[1] + .5, h, h + .8, tank[2] - .5, tank[2] + .5, m(L.CONCRETE, 0x9c9388), 'u'); F.tube(tank[1], tank[2], h + .8, h + 2, .55, .5, lod ? 5 : 9, m(L.METAL, tank[0])); }
  if (lod) return;
  const [f, l] = W[0], u = l / 6; mesh.hush(() => { f.wall(u - .95, u + .95, .02, 2.35, 0, m(L.SHUTTER, R.of([0x3f5f4e, 0x5a4a40, 0x47617c, 0x7d3a30, 0x8d9294])), .8, .8); }); // the gate of the house
}

/** the form in the far pieces: the walls that look towards the road, a roof, and one thing on it. About 20 triangles */
function plain(F, b, W, R, brick, glazed, body, trim, n) {
  const { w, d, h, lv } = b; W.forEach(([f, l], i) => { if (f.nx * b.to[0] + f.nz * b.to[1] < -.35) return; const raw = brick && i; f.wall(0, l, -b.dig, h, 0, raw ? body : glazed, .7, 1, raw ? undefined : [Math.max(1, Math.round(l / n)), lv]); f.wall(0, l, h, h + .85, 0, trim); });
  roofOf(F, w, d, h, m(L.CONCRETE, 0xa39a8d)); const u = R.in(-w / 2 + 1.6, w / 2 - 1.6), v = R.in(-d / 2 + 1.6, d / 2 - 1.6);
  if (R.is(.45)) F.box(u - 1.4, u + 1.4, h, h + 2.3, v - 1.2, v + 1.2, trim, 'u', 1, .8); else if (R.is(.8)) F.box(u - .55, u + .55, h + .5, h + 2, v - .55, v + .55, m(L.METAL, R.of([0x2f5f9e, 0x1f1f22, 0x1f1f22, 0xb9b2a6])), 'u');
}

function wall(mesh, b, lod) {
  const F = new Frame(mesh, b.x, b.y, b.z, b.rx, b.rz), R = dice('wall' + b.own), l = b.w, h = b.h, t = [m(L.PLASTER, 0xc6b89f), m(L.BRICK, 0xa8705a), m(L.CONCRETE, 0xaea698)][b.sort];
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

/** draws c.back of one 64 m cell; lod 0 = near, 1 = middle; low = a phone */
export function drawSides(mesh, c, lod, e) { for (const b of c.back) b.k === 'h' ? house(mesh, b, lod, e) : b.k === 'w' ? wall(mesh, b, lod) : tall(mesh, b, lod); }

/** draws the far houses of one 256 m chunk: only the walls that look towards the road */
export function drawFar(mesh, list, e) {
  const mine = list.filter(b => b.k); if (mine.length) mesh.hush(() => drawSides(mesh, { back: mine }, 1, e));
  for (const b of list) { if (b.k) continue; const y = e.net.terrain.height(b.x, b.z), F = new Frame(mesh, b.x, y, b.z, Math.cos(b.t), Math.sin(b.t)), R = dice('far' + b.x + '_' + b.z), h = b.lv * 3.2, c = R.of(R.is(.3) ? BRICKS : WALLS), t = m(L.FARWALL, c), to = b.to ??= road(b.x, b.z);
    for (const [f, l] of around(F, b.w, b.d)) if (!to || f.nx * to[0] + f.nz * to[1] > -.25) { f.wall(0, l, -2, h, 0, t, .7, 1, [Math.max(1, Math.round(l / 3.8)), b.lv]); f.wall(0, l, h, h + .8, 0, m(L.PLASTER, shade(c, .9))); }
    if (R.is(.5)) F.box(-.7, .7, h, h + 2.1, -.7, .7, m(L.METAL, R.of([0x2f5f9e, 0x26262a, 0xb9b2a6])), 'bu'); }
}
const road = (x, z) => { const q = last?.(x, z); return q?.p ? [(q.p[0] - x) / q.d, (q.p[1] - z) / q.d] : null; };
