// Quick answers for the planner of the town streets (street-plan.js): how far is a point from every road, how high is the land,
// is a space free. Each answer is the same number, to the last bit, as from town/net.js, city/roads.js and city/claims.js.
// Only what cannot matter near a place is left out. For the planner alone: all streets are loaded and no road changes any more.
// Every run compares a sample of the answers with those files (proof() and blocked()) and stops at the first difference.
import { smooth } from '../core/ground/net.js';

const REACH = 30, ROUND = 1e-6, NONE = 99, TILE = 64 /* metres of one tile of answers */;
const BLOCK = 8, SQUARE = 2, HALF = Math.SQRT2 + ROUND /* half the diagonal of a square */, SQUARES = TILE / SQUARE, NEAR = Math.SQRT1_2 + ROUND /* half the diagonal of 1 m */;
const OLDER = r => !r.route && r.cls !== 'way';
const key = (i, j) => (i + 32768) * 65536 + j + 32768;

/** Math.hypot of two numbers, as V8 rounds it (the plan depends on the last bit), without its call and its list */
export function hyp(a, b) {
  a = Math.abs(a); b = Math.abs(b); const max = a > b ? a : b; if (max === 0) return 0; const n = a / max, m = b / max; return Math.sqrt(n * n + m * m) * max;
}

export function groundOf(net, town) {
  const tiles = new Map(), plain = !town.layered;
  // ---- the town streets as one long list of pieces: a line (from, way, length squared), its width and height at the start and how they change
  const N = 9, first = new Map(), longest = new Map(); let G; {
    let n = 0; const all = new Set(town.by); for (const S of all) if (S.path) { first.set(S.path, n); n += S.path.n - 1; } G = new Float64Array(n * N); n = 0;
    for (const S of all) { const P = S.path; if (!P) continue; let most = 0; for (let k = 0; k < P.n - 1; k++, n += N) { const bx = P.x[k + 1] - P.x[k], bz = P.z[k + 1] - P.z[k], l = bx * bx + bz * bz || 1e-9; if (l > most) most = l; G[n] = P.x[k]; G[n + 1] = P.z[k]; G[n + 2] = bx; G[n + 3] = bz; G[n + 4] = l; G[n + 5] = P.w[k]; G[n + 6] = P.w[k + 1] - P.w[k]; G[n + 7] = P.y[k]; G[n + 8] = P.y[k + 1] - P.y[k]; } longest.set(P, most); }
  }
  /** Which pieces of one street can be the nearest somewhere in a square with sides of `side` metres round (x, z)? The nearest piece has an end that is at most half
   *  a piece farther away than every other end. How much farther one end is than another one changes evenly over the square, so its corners decide.
   *  from and out: runs of pieces [from, to, ...] */
  function runs(slack, from, x, z, side, out) {
    let best = Infinity, X = 0, Z = 0; const end = (n, last) => { const px = last ? G[n] + G[n + 2] : G[n], pz = last ? G[n + 1] + G[n + 3] : G[n + 1], dx = x - px, dz = z - pz, d = dx * dx + dz * dz; if (d < best) { best = d; X = px; Z = pz; } };
    for (let r = 0; r < from.length; r += 2) { for (let n = from[r]; n < from[r + 1]; n += N) end(n, false); end(from[r + 1] - N, true); }
    const start = out.length, may = (px, pz) => { const dx = x - px, dz = z - pz; return dx * dx + dz * dz - best - side * (Math.abs(X - px) + Math.abs(Z - pz)) <= slack; };
    for (let r = 0; r < from.length; r += 2) { let had = may(G[from[r]], G[from[r] + 1]); for (let n = from[r], to = from[r + 1]; n < to; n += N) { const next = n + N < to ? may(G[n + N], G[n + N + 1]) : may(G[n] + G[n + 2], G[n + 1] + G[n + 3]); if (had || next) { if (out.length > start && out[out.length - 1] === n) out[out.length - 1] = n + N; else out.push(n, n + N); } had = next; } }
    return out;
  }
  const away = (n, x, z) => { const ax = G[n], az = G[n + 1], bx = G[n + 2], bz = G[n + 3]; let t = ((x - ax) * bx + (z - az) * bz) / G[n + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t; return Math.sqrt(dx * dx + dz * dz); };
  const least = (l, x, z) => { let d = Infinity; for (let r = 0; r < l.length; r += 2) for (let n = l[r]; n < l[r + 1]; n += N) { const e = away(n, x, z); if (e < d) d = e; } return d; };
  // the pieces of the roads of net.js in one table: a line (from, way, length squared) and half the width
  let H = new Float64Array(6 * 4096), used = 0; const slots = new Map(), slot = g => { let n = slots.get(g); if (n !== undefined) return n; slots.set(g, n = used); if (n + 6 > H.length) { const o = H; H = new Float64Array(o.length * 2); H.set(o); } H[n] = g.ax; H[n + 1] = g.az; H[n + 2] = g.bx; H[n + 3] = g.bz; H[n + 4] = g.l2; H[n + 5] = g.hw; used += 6; return n; };
  let E = new Float64Array(1024);
  /** those of a list that can be the nearest within `half` of (x, z), or null */
  function pick(list, x, z, half) {
    if (list === null) return null; const m = list.length; if (m > E.length) E = new Float64Array(m * 2); let best = Infinity;
    for (let i = 0; i < m; i++) { const n = list[i], ax = H[n], az = H[n + 1], bx = H[n + 2], bz = H[n + 3]; let t = ((x - ax) * bx + (z - az) * bz) / H[n + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t, e = Math.sqrt(dx * dx + dz * dz) - H[n + 5]; E[i] = e; if (e < best) best = e; }
    if (best - half > NONE) return null; const out = [], most = best + 2 * half; for (let i = 0; i < m; i++) if (E[i] <= most) out.push(list[i]); return out.length ? out : null;
  }
  /** In which order does town.near() find the streets? By the first box of each that is within 30 m. null: not the same everywhere within `half` of (x, z) */
  function order(list, x, z, half) {
    const o = []; for (const s of list) { let from = -1, to = -1; for (const b of s.boxes) { const d = least(b.run, x, z); if (d - half >= REACH) continue; if (from < 0) from = b.rank; to = b.rank; if (d + half < REACH) break; } if (from >= 0) o.push({ s, from, to }); }
    o.sort((a, b) => a.from - b.from); let to = -1; for (const q of o) { if (q.from < to) return null; to = Math.max(to, q.to); } return o.map(q => q.s);
  }
  // what is near a block of 8 m: the squares of 2 m in it choose from that
  const blocks = new Map(); function blockAt(i, j) {
    const k = key(i, j); let b = blocks.get(k); if (b) return b; const x = (i + .5) * BLOCK, z = (j + .5) * BLOCK, half = BLOCK * Math.SQRT1_2 + ROUND, all = net.grid.get(Math.floor(x / 24) * 100003 + Math.floor(z / 24)) ?? [], by = new Map();
    (town.grid.get((Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096) ?? []).forEach(({ S, P, i, to }, rank) => { const f = first.get(P) * N, run = [f + i * N, f + to * N]; let s = by.get(P); if (!s) by.set(P, s = { id: S.id, slack: longest.get(P) / 4 + ROUND, boxes: [], run: [] }); s.boxes.push({ rank, run }); if (s.run.at(-1) === run[0]) s.run[s.run.length - 1] = run[1]; else s.run.push(...run); });
    const list = [...by.values()].filter(s => least(s.run, x, z) - half < REACH); for (const s of list) { s.boxes = s.boxes.filter(b => least(b.run, x, z) - half < REACH); s.run = runs(s.slack, s.run, x, z, BLOCK, []); }
    const sort = [[], []], route = all.some(g => g.r.route); for (const g of all) sort[OLDER(g.r) ? 1 : 0].push(slot(g)); blocks.set(k, b = { route, other: pick(sort[0], x, z, half), older: pick(sort[1], x, z, half), list, order: order(list, x, z, half), joins: town.joins.filter(n => (n.x - x) ** 2 + (n.z - z) ** 2 < (REACH + half) ** 2) }); return b;
  }
  /** what is near a square of 2 m */
  function square(i, j) {
    const x = (i + .5) * SQUARE, z = (j + .5) * SQUARE, b = blockAt(i >> 2, j >> 2), near = []; let cap = REACH;
    for (const s of b.list) { const l = runs(s.slack, s.run, x, z, SQUARE, [s.id]), d = least(l.slice(1), x, z); if (d - HALF >= REACH) continue; let wide = 0; for (let r = 1; r < l.length; r += 2) for (let n = l[r]; n < l[r + 1]; n += N) wide = Math.max(wide, G[n + 5], G[n + 5] + G[n + 6]); cap = Math.min(cap, d + HALF); near.push([d - HALF - wide / 2 - ROUND, l]); }
    const list = near.filter(n => n[0] <= cap).map(n => n[1]); return { route: b.route, streets: list.length ? list : null, other: pick(b.other, x, z, HALF), older: pick(b.older, x, z, HALF), high: undefined, least: NaN, most: NaN };
  }

  // ---- tiles of 64 m. For each 2 m the pieces that are near, and for each square metre the least and the most that outside() can be in it
  let ti = NaN, tj = NaN, tile = null;
  const tileAt = (i, j) => { const a = i >> 6, b = j >> 6; if (a === ti && b === tj) return tile; ti = a; tj = b; const k = key(a, b); tile = tiles.get(k); if (!tile) tiles.set(k, tile = { lo: null, hi: null, town: null, cross: null, squares: new Array(SQUARES * SQUARES).fill(null) }); return tile; };
  const at = (x, z) => { const i = Math.floor(x / SQUARE), j = Math.floor(z / SQUARE), T = tileAt(i * SQUARE, j * SQUARE), n = (i & SQUARES - 1) * SQUARES + (j & SQUARES - 1); return T.squares[n] ?? (T.squares[n] = square(i, j)); };
  const edge = (list, x, z) => { let e = NONE;
    for (let s = 0; s < list.length; s++) { const l = list[s]; let d2 = REACH * REACH, w = -1;
      for (let r = 1; r < l.length; r += 2) for (let n = l[r], to = l[r + 1]; n < to; n += N) { const ax = G[n], az = G[n + 1], bx = G[n + 2], bz = G[n + 3]; let t = ((x - ax) * bx + (z - az) * bz) / G[n + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t, d = dx * dx + dz * dz; if (d < d2) { d2 = d; w = G[n + 5] + G[n + 6] * t; } }
      if (w >= 0) { const o = Math.sqrt(d2) - w / 2; if (o < e) e = o; } }
    return e; };
  /** town.outside(x, z) */
  const street = (x, z) => { const l = at(x, z).streets; return l === null ? NONE : edge(l, x, z); };
  let px = 0, pz = 0; /* the nearest point of the last nearestOf() */
  const nearestOf = (L, x, z) => {
    let bd = 1e9, bt = 0, b = 0;
    for (let i = 0; i < L.length; i++) { const n = L[i], ax = H[n], az = H[n + 1], bx = H[n + 2], bz = H[n + 3]; let t = ((x - ax) * bx + (z - az) * bz) / H[n + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t, e = Math.sqrt(dx * dx + dz * dz) - H[n + 5]; if (e < bd) { bd = e; b = n; bt = t; } }
    px = H[b] + H[b + 2] * bt; pz = H[b + 1] + H[b + 3] * bt; return bd;
  };
  /** metres outside every road, old or new. An older side street whose middle lies on the asphalt of a town street is that same street once more: it does not count */
  const outside = (x, z) => {
    const q = at(x, z); let e = q.streets === null ? NONE : edge(q.streets, x, z);
    if (q.other !== null) { const o = nearestOf(q.other, x, z); if (o < e) e = o; }
    if (q.older !== null) { const o = nearestOf(q.older, x, z); if (o < e && street(px, pz) > 0) e = o; }
    return e;
  };
  function measure(T, m, i, j) {
    const x = i + .5, z = j + .5, q = at(x, z); let lo = NONE, hi = NONE, cross = -1;
    for (const l of q.streets ?? []) { let d = Infinity, wide = 0, thin = 1e9;
      for (let r = 1; r < l.length; r += 2) for (let n = l[r]; n < l[r + 1]; n += N) { const u = G[n + 5], v = u + G[n + 6]; d = Math.min(d, away(n, x, z)); wide = Math.max(wide, u, v); thin = Math.min(thin, u, v); }
      if (d - NEAR >= REACH) continue; const a = d - NEAR - wide / 2, b = d + NEAR < REACH ? d + NEAR - thin / 2 : NONE; if (a < lo) lo = a; if (b < hi) hi = b; if (a < 1.3) cross = cross === -1 ? l[0] : -2; }
    T.town[m] = hi; for (const L of [q.other, q.older]) { if (L === null) continue; const e = nearestOf(L, x, z); if (e - NEAR < lo) lo = e - NEAR; if (L === q.other && e + NEAR < hi) hi = e + NEAR; if (e - NEAR < 1) cross = -2; }
    T.lo[m] = lo; T.hi[m] = hi; T.cross[m] = cross;
  }
  let cell = 0; const metre = (x, z) => { const i = Math.floor(x), j = Math.floor(z), T = tileAt(i, j), n = cell = (i & 63) << 6 | j & 63; if (T.lo === null) { const m = TILE * TILE; T.lo = new Float64Array(m).fill(NaN); T.hi = new Float64Array(m); T.town = new Float64Array(m); T.cross = new Int32Array(m); } if (T.lo[n] !== T.lo[n]) measure(T, n, i, j); return T; };
  /** the same as outside(x, z) < k */
  const below = (x, z, k) => { const T = metre(x, z), n = cell; return T.lo[n] >= k ? false : T.hi[n] < k ? true : outside(x, z) < k; };
  /** surely not more than 6 m outside a street: there the land is as high as the street, whatever the exact distance is */
  const beside = (x, z) => metre(x, z).town[cell] < 6;
  /** can another road cross street S here? */
  const mayCross = (x, z, S) => { const c = metre(x, z).cross[cell]; return c !== -1 && c !== S.id; };
  /** does a street other than S come nearer than 1.3 m? A street that square() left out is farther away than that */
  const crossed = (x, z, S) => { const l = at(x, z).streets; if (l !== null) for (let i = 0; i < l.length; i++) if (l[i][0] !== S.id) { one[0] = l[i]; if (edge(one, x, z) < 1.3) return true; } return false; }, one = [null];
  /** is a road of net.js nearer than 1 m? */
  const byRoad = (x, z) => { const { other, older } = at(x, z); return other !== null && nearestOf(other, x, z) < 1 || older !== null && nearestOf(older, x, z) < 1; };
  /** does the outline p come nearer than k to a road? Asks every `step` metres along it */
  const brushes = (p, k, step = .35) => {
    for (let i = 0, m = p.length; i < m; i++) { const a = p[i], b = p[i + 1 === m ? 0 : i + 1], ax = a[0], az = a[1], bx = b[0], bz = b[1], n = Math.max(1, Math.ceil(hyp(bx - ax, bz - az) / step)); for (let j = 0; j < n; j++) if (below(ax + (bx - ax) * j / n, az + (bz - az) * j / n, k)) return true; }
    return false;
  };

  // ---- height of the streets: a mix of all within 30 m, in the order in which town.near() finds them. The sum depends on that order
  function high(i, j) {
    const x = (i + .5) * SQUARE, z = (j + .5) * SQUARE, b = blockAt(i >> 2, j >> 2), list = b.order ?? order(b.list, x, z, HALF), joins = b.joins.filter(n => (n.x - x) ** 2 + (n.z - z) ** 2 < (REACH + HALF) ** 2);
    return { streets: list && list.map(s => runs(s.slack, s.run, x, z, SQUARE, [])), joins };
  }
  /** town.height(x, z) */
  const height = (x, z) => {
    if (!plain) return town.height(x, z); const q = at(x, z); if (q.high === undefined) q.high = high(Math.floor(x / SQUARE), Math.floor(z / SQUARE)); const { streets, joins } = q.high; if (streets === null) return town.height(x, z); let W = 0, Y = 0;
    for (let s = 0; s < streets.length; s++) { const l = streets[s]; let d2 = REACH * REACH, y = NaN;
      for (let r = 0; r < l.length; r += 2) for (let n = l[r], to = l[r + 1]; n < to; n += N) { const ax = G[n], az = G[n + 1], bx = G[n + 2], bz = G[n + 3]; let t = ((x - ax) * bx + (z - az) * bz) / G[n + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t, d = dx * dx + dz * dz; if (d < d2) { d2 = d; y = G[n + 7] + G[n + 8] * t; } }
      if (d2 < REACH * REACH) { const f = 1 - Math.sqrt(d2) / REACH, w = f * f / (d2 * d2 + .3); W += w; Y += w * y; } }
    if (!W) return null; let y = Y / W; for (const n of joins) { const dx = x - n.x, dz = z - n.z; if (dx * dx + dz * dz > 900) continue; const m = town.main(n, x, z); y = m.y + (y - m.y) * smooth(0, 6, m.e) * 1; } return y;
  };
  // ---- between which heights does the land lie in a square of 2 m? Only beside a street and away from Murree Road, elsewhere the answer is: anything
  /** the lowest and the highest point of the terrain that can count in a box: the land between its points is never beyond them */
  const terrainIn = (t, x0, x1, z0, z1, out) => {
    for (const f of t.fine ?? []) if (x1 >= f.x0 && z1 >= f.z0 && x0 <= f.x0 + f.nx * f.step && z0 <= f.z0 + f.nz * f.step) terrainIn(f, x0, x1, z0, z1, out); const cut = (v, n) => Math.min(n - 1, Math.max(0, v));
    for (let j = cut(Math.floor((z0 - t.z0) / t.step) - 1, t.nz), e = cut(Math.floor((z1 - t.z0) / t.step) + 2, t.nz); j <= e; j++) for (let i = cut(Math.floor((x0 - t.x0) / t.step) - 1, t.nx), l = cut(Math.floor((x1 - t.x0) / t.step) + 2, t.nx); i <= l; i++) { const v = t.data[j * t.nx + i]; if (v < out[0]) out[0] = v; if (v > out[1]) out[1] = v; } return out;
  };
  const weight = d => { if (d >= REACH) return 0; const f = 1 - d / REACH; return f * f / (d * d * d * d + .3); };
  function levels(q, i, j) {
    q.least = -Infinity; q.most = Infinity; if (!plain || q.route) return; if (q.high === undefined) q.high = high(i, j); const { streets, joins } = q.high, x = (i + .5) * SQUARE, z = (j + .5) * SQUARE; if (streets === null || joins.length) return;
    const S = []; let edge = Infinity; for (const l of streets) { let y0 = Infinity, y1 = -Infinity, thin = Infinity; for (let r = 0; r < l.length; r += 2) for (let n = l[r]; n < l[r + 1]; n += N) { const a = G[n + 7], b = a + G[n + 8]; y0 = Math.min(y0, a, b); y1 = Math.max(y1, a, b); thin = Math.min(thin, G[n + 5], G[n + 5] + G[n + 6]); } const d = least(l, x, z); if (d - HALF >= REACH) continue; if (d + HALF < REACH) edge = Math.min(edge, d + HALF - thin / 2); S.push({ y0, y1, a: weight(d + HALF), b: weight(Math.max(0, d - HALF)) }); }
    if (!(edge < 6)) return; // the height is a mean of the streets. It is highest when the high ones count as much as they can and the low ones as little
    const mean = (y, up) => { let best = up ? -Infinity : Infinity; const l = [...S].sort((p, q) => up ? q[y] - p[y] : p[y] - q[y]); for (let k = 0; k < l.length; k++) { let W = 0, Y = 0; l.forEach((s, n) => { const w = n <= k ? s.b : s.a; W += w; Y += w * s[y]; }); if (W > 0) best = up ? Math.max(best, Y / W) : Math.min(best, Y / W); } return best; };
    const lo = mean('y0', false) - ROUND, hi = mean('y1', true) + ROUND, t = terrainIn(net.terrain, x - 1, x + 1, z - 1, z + 1, [Infinity, -Infinity]); if (hi + .03 - t[0] < 2.99 && t[1] - lo - .03 < 2.99) { q.least = lo; q.most = hi; }
  }
  /** height() lies between least and most here, and land() 3 cm above it. Numbers that say nothing where that is not sure */
  const span = (x, z) => { const q = at(x, z); if (q.least !== q.least) levels(q, Math.floor(x / SQUARE), Math.floor(z / SQUARE)); return q; };
  /** the land beside the streets, level with them: town.land() over net.land() */
  const land = (x, z) => { const y = at(x, z).route ? net.land(x, z) : net.terrain.height(x, z) /* far from Murree Road net.land() is that */; if (!plain) return town.land(x, z, y); if (beside(x, z)) { const h = height(x, z) + .03; return Math.abs(h - y) > 3 ? y : h; } const e = street(x, z); if (e > 24) return y; const h = height(x, z) + .03; return Math.abs(h - y) > 3 ? y : h + (y - h) * smooth(6, 24, e); };
  return { street, outside, below, brushes, mayCross, crossed, byRoad, height, span, land };
}

/** compares the answers at places along all streets with the slow ones. outside: outsideOf() in street-plan.js */
export function proof(ground, net, town, outside) {
  let seed = 1; const random = () => (seed = seed * 48271 % 2147483647) / 2147483647, streets = town.streets.filter(S => S.path);
  for (let n = 0; n < 3000 && streets.length; n++) {
    const S = streets[n % streets.length], p = S.path.at(random() * S.path.length), e = (random() - .5) * (n % 3 ? 26 : 90), x = p.x + p.rx * e, z = p.z + p.rz * e, o = outside(x, z), r = net.near(x, z);
    const crossed = town.near(x, z).some(q => q.S !== S && q.e < 1.3), pairs = { street: [ground.street(x, z), town.outside(x, z)], outside: [ground.outside(x, z), o], below: [ground.below(x, z, .3), o < .3], height: [ground.height(x, z), town.height(x, z)], land: [ground.land(x, z), town.land(x, z, net.land(x, z))], crossed: [ground.crossed(x, z, S), crossed], byRoad: [ground.byRoad(x, z), !!r && r.e < 1], mayCross: [ground.mayCross(x, z, S) || !(crossed || r && r.e < 1), true] };
    const y = net.land(x, z), h = ground.height(x, z), l = ground.land(x, z), { least, most } = ground.span(x, z); pairs.span = [!(least > -Infinity) || h >= least && h <= most && l === h + .03 && Math.abs(h - y) < 3.1, true];
    for (const k in pairs) if (!Object.is(...pairs[k])) throw Error(`plan-ground.js: ${k}(${x}, ${z}) is ${pairs[k][0]}, not ${pairs[k][1]}`);
  }
}

// ---- free space
const GROUND = /^(plot|landmark|back|metro)/, FINE = 2, fine = (i, j) => (i + 32768) * 65536 + j + 32768;
/** The claimed spaces in squares of 2 m, each made from the square of 8 m when somebody asks for it. A bazaar claims hundreds of small things in 8 m */
export function spacesOf(claims) {
  const cells = new Map(), solid = new Map(); let marks = new Uint32Array(Math.max(1024, claims.all.length * 2)), mark = 0, T = new Float64Array(64);
  const touches = (c, i, j) => c.box[0] <= (i + 1) * FINE && c.box[1] >= i * FINE && c.box[2] <= (j + 1) * FINE && c.box[3] >= j * FINE;
  const build = (map, k, i, j, ground) => { const L = (claims.grid.get((i >> 2) * 100003 + (j >> 2)) ?? []).filter(c => touches(c, i, j) && (!ground || GROUND.test(c.tag))); map.set(k, L); return L; };
  const add = claims.add.bind(claims);
  claims.add = (poly, y0, y1, tag, own) => {
    const c = add(poly, y0, y1, tag, own), b = c.box, ground = GROUND.test(tag); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    const i0 = Math.max(Math.floor(b[0] / FINE), Math.floor(x0 / 8) * 4), i1 = Math.min(Math.floor(b[1] / FINE), Math.floor(x1 / 8) * 4 + 3), j0 = Math.max(Math.floor(b[2] / FINE), Math.floor(z0 / 8) * 4), j1 = Math.min(Math.floor(b[3] / FINE), Math.floor(z1 / 8) * 4 + 3);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = fine(i, j); cells.get(k)?.push(c); if (ground) solid.get(k)?.push(c); }
    return c;
  };
  const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const insideFlat = (p, n, x, z) => { let c = false; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  /** claims.at(x, z, test): the same thing, the first in the same order */
  const at = (map, ground) => (x, z, test) => { const i = Math.floor(x / FINE), j = Math.floor(z / FINE), k = fine(i, j), L = map.get(k) ?? build(map, k, i, j, ground); for (let n = 0; n < L.length; n++) { const c = L[n], b = c.box; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && (!test || test(c)) && inside(c.poly, x, z)) return c; } return null; };
  /** does the outline in T (n numbers, middle mx, mz) share ground with p? meet() in claims.js, the quick questions first */
  const meets = (n, mx, mz, p) => {
    const m = p.length; if (inside(p, mx, mz)) return true;
    for (let i = 0; i < n; i += 2) { const k = i + 2 === n ? 0 : i + 2, ax = T[i], az = T[i + 1], ux = T[k] - ax, uz = T[k + 1] - az, bx = T[k], bz = T[k + 1]; let c = p[0], cs = ux * (c[1] - az) - uz * (c[0] - ax);
      for (let j = 0; j < m; j++) { const d = p[j + 1 === m ? 0 : j + 1], ds = ux * (d[1] - az) - uz * (d[0] - ax); if (cs * ds < 0) { const vx = d[0] - c[0], vz = d[1] - c[1]; if ((vx * (az - c[1]) - vz * (ax - c[0])) * (vx * (bz - c[1]) - vz * (bx - c[0])) < 0) return true; } c = d; cs = ds; } }
    if (inside(p, T[0], T[1]) || insideFlat(T, n, p[0][0], p[0][1])) return true; let sx = 0, sz = 0; for (let j = 0; j < m; j++) { sx += p[j][0]; sz += p[j][1]; } return insideFlat(T, n, sx / m, sz / m);
  };
  let recent = null, asked = 0; // recent: what was in the way the last time. Often it still is
  const inWay = (c, lo, hi, skip, n, x0, x1, z0, z1, mx, mz) => { if (c.y1 <= lo || c.y0 >= hi) return false; const b = c.box; return !(b[0] > x1 || b[1] < x0 || b[2] > z1 || b[3] < z0) && !(skip !== undefined && skip(c)) && meets(n, mx, mz, c.poly); };
  /** Is there a thing on the ground T whose top is above lo and whose foot is below hi? x0 to z1: the box round T, mx and mz: its middle.
   *  These numbers go from hand to hand on purpose: kept in variables beside the functions they would cost more than the search */
  const search = (lo, hi, skip, n, x0, x1, z0, z1, mx, mz) => {
    if (recent !== null && inWay(recent, lo, hi, skip, n, x0, x1, z0, z1, mx, mz)) return true;
    if (claims.all.length >= marks.length) { const o = marks; marks = new Uint32Array(claims.all.length * 2); marks.set(o); } const now = ++mark, seen = marks;
    const big = x1 - x0 > 10 || z1 - z0 > 10, S = big ? 8 : FINE, i1 = Math.floor(x1 / S), j1 = Math.floor(z1 / S);
    for (let i = Math.floor(x0 / S); i <= i1; i++) for (let j = Math.floor(z0 / S); j <= j1; j++) { let L; if (big) { L = claims.grid.get(i * 100003 + j); if (!L) continue; } else { const k = fine(i, j); L = cells.get(k) ?? build(cells, k, i, j, false); }
      for (let q = 0; q < L.length; q++) { const c = L[q]; if (c.y1 <= lo || c.y0 >= hi || seen[c.n] === now) continue; seen[c.n] = now; if (inWay(c, lo, hi, skip, n, x0, x1, z0, z1, mx, mz)) { recent = c; return true; } } }
    return false;
  };
  /** the same as !!claims.hit(poly, y0, y1, skip): draws the outline in by 3 cm as tuck() does it, and looks */
  const blocked = (poly, y0, y1, skip) => {
    const m = poly.length, n = m * 2; if (n > T.length) T = new Float64Array(n * 2); const t = T; let sx = 0, sz = 0; for (let i = 0; i < m; i++) { sx += poly[i][0]; sz += poly[i][1]; } sx /= m; sz /= m; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, mx = 0, mz = 0;
    for (let i = 0; i < m; i++) { const q = poly[i], px = q[0], pz = q[1], dx = sx - px, dz = sz - pz, l = hyp(dx, dz) || 1, k = Math.min(.03 * 1.42, l * .5), x = px + dx / l * k, z = pz + dz / l * k; t[i * 2] = x; t[i * 2 + 1] = z; mx += x; mz += z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const b = search(y0 + .01, y1 - .01, skip, n, x0 - .01, x1 + .01, z0 - .01, z1 + .01, mx / m, mz / m);
    if ((asked++ & 4095) === 0 && b !== !!claims.hit(poly, y0, y1, skip)) throw Error('plan-ground.js: blocked() is not hit() at ' + JSON.stringify([poly, y0, y1])); return b;
  };
  /** Is the place (x, z) well inside this outline? Closer than a hair to the line of an edge the answer is no */
  const within = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j], az = a[1], bz = b[1], ux = b[0] - a[0], uz = bz - az, s = ux * (z - az) - uz * (x - a[0]); if (s < 1e-6 && s > -1e-6) return false; if (az > z !== bz > z && (uz > 0 ? s > 0 : s < 0)) c = !c; } return c; };
  /** The same for a thing with the ground f = [left, right, back, front, height] at (x, z), `deep` metres into the land, when the land there is between least and most:
   *  true = something is in the way at each of these heights. false = ask blocked() with the true height */
  const surely = (x, z, rx, rz, f, least, most, skip, deep = .2) => {
    const lo = most - deep + .01 + 1e-6, hi = least + f[4] - .01 - 1e-6; if (!(lo < Infinity)) return false; const a = f[0], b = f[1], c = f[2], d = f[3], r = recent;
    if (r !== null && r.y1 > lo && r.y0 < hi) { const u = (a + b) / 2, v = (c + d) / 2; if (within(r.poly, x + rx * u - rz * v, z + rz * u + rx * v) && !(skip !== undefined && skip(r))) return true; }
    const t = T; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, mx = 0, mz = 0, sx = 0, sz = 0; t[0] = x + rx * a - rz * c; t[1] = z + rz * a + rx * c; t[2] = x + rx * b - rz * c; t[3] = z + rz * b + rx * c; t[4] = x + rx * b - rz * d; t[5] = z + rz * b + rx * d; t[6] = x + rx * a - rz * d; t[7] = z + rz * a + rx * d;
    for (let i = 0; i < 8; i += 2) { sx += t[i]; sz += t[i + 1]; } sx /= 4; sz /= 4;
    for (let i = 0; i < 8; i += 2) { const px = t[i], pz = t[i + 1], dx = sx - px, dz = sz - pz, l = hyp(dx, dz) || 1, k = Math.min(.03 * 1.42, l * .5), q = px + dx / l * k, w = pz + dz / l * k; t[i] = q; t[i + 1] = w; mx += q; mz += w; if (q < x0) x0 = q; if (q > x1) x1 = q; if (w < z0) z0 = w; if (w > z1) z1 = w; }
    return search(lo, hi, skip, 8, x0 - .01, x1 + .01, z0 - .01, z1 + .01, mx / 4, mz / 4);
  };
  return { at: at(cells, false), ground: at(solid, true), blocked, surely };
}
