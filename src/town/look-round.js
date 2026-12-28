// Makes the lists of sees.js: looks round from every place where a rider can be. Only for tools/map/town/life.mjs, the game reads the lists.
import { CELL as BLOCK } from '../city/sizes.js';
import { REACH, SQUARE, block, keyOf, packSees } from './sees.js';

/** Looks round from every town street, 1.7 m wide of the middle and 2.4 m high, and from the whole width of the roads: [{ path, from, to }]. claims: all that stands in the city. land(x, z).
 *  homes: thing -> the block that draws it. A house belongs to the block of its front, its back may stand in another one */
export function lookRound({ claims, town, land, homes, roads = [], decks = () => false, rays = 720, every = 8, batch }) {
  const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const streets = town.streets.filter(S => S.path), R = (REACH - 1) * BLOCK; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const stands = [], add = (x, y, z, road) => { stands.push([x, y + 2.4, z, road]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }; for (const S of streets) for (let s = 0; s < S.path.length; s += every) { const p = S.path.at(s); for (const e of [-1, 1]) { add(p.x + p.rx * 1.7 * e, p.y, p.z + p.rz * 1.7 * e, false); } }
  for (const { path, from, to } of roads) for (let s = from; s <= to; s += every) { const p = path.at(s), h = Math.max(1, p.w / 2 - .5), n = Math.ceil(h / 2); for (let k = 0; k <= n; k++) { const e = (k / n * 2 - 1) * h; add(p.x + p.rx * e, p.y, p.z + p.rz * e, true); } }
  const array = (Type, n) => batch ? new Type(new SharedArrayBuffer(n * Type.BYTES_PER_ELEMENT)) : new Type(n);
  x0 -= R; z0 -= R; x1 += R; z1 += R; const TW = Math.ceil(x1 - x0), TH = Math.ceil(z1 - z0), NONE = -3e4, wall = array(Int16Array, TW * TH).fill(NONE), top = array(Int16Array, TW * TH).fill(NONE), who = array(Uint16Array, TW * TH), names = [-1], order = new Map(), num = c => { const [i, j] = homes.get(c.own)?.split('_').map(Number) ?? [block(c.poly.reduce((s, q) => s + q[0], 0) / c.poly.length), block(c.poly.reduce((s, q) => s + q[1], 0) / c.poly.length)], b = i * 1e5 + j; if (!order.has(b)) { order.set(b, names.length); names.push(b); } return order.get(b); }, GW = Math.ceil((x1 - x0) / 16) + 1, GH = Math.ceil((z1 - z0) / 16) + 1, floor = array(Float32Array, GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) floor[j * GW + i] = land(x0 + i * 16, z0 + j * 16);
  const fill = (map, c, m, loose) => { const n = map === top ? num(c) : 0; const w = TW, h = TH, v = Math.round(m * 10); /* one point a metre, heights in decimetres */ const [a, b, d, e] = c.box, i0 = Math.max(0, Math.floor(a - x0)), i1 = Math.min(w - 1, Math.floor(b - x0)), j0 = Math.max(0, Math.floor(d - z0)), j1 = Math.min(h - 1, Math.floor(e - z0)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (map[j * w + i] < v && (loose || inside(c.poly, x0 + i + .5, z0 + j + .5))) { map[j * w + i] = v; if (n) who[j * w + i] = n; } };
  // a house claims up to 5.5 m above its roof: water tanks, boards. It hides only what is lower than the roof
  for (const c of claims.all) { if (/^wire/.test(c.tag)) continue; const y = c.tag === 'plot' ? c.y1 - 2 : c.y1 + 1; fill(top, c, y, c.box[1] - c.box[0] < 4 || c.box[3] - c.box[2] < 4); if (c.tag === 'plot') fill(wall, c, c.y1 - 5.8, false); }
  // the highest thing within 16 m of each 16 m square: where nothing rises above the houses in front, a look jumps on
  const high = array(Float32Array, GW * GH).fill(-1e3), wide = array(Float32Array, GW * GH); for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const k = (j >> 4) * GW + (i >> 4); if (top[j * TW + i] > high[k] * 10) high[k] = top[j * TW + i] / 10; } for (let k = 0; k < high.length; k++) for (const o of [0, 1, GW, GW + 1]) high[k] = Math.max(high[k], (floor[k + o] ?? -1e3) + 3);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let m = -1e3; for (let b = Math.max(0, j - 1); b <= Math.min(GH - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(GW - 1, i + 1); a++) m = Math.max(m, high[b * GW + a]); wide[j * GW + i] = m; }
  const map = together({ x0, z0, TW, TH, GW, GH, floor, top, who, wall, names, wide, NONE, R, rays }, array);
  if (batch) return batch(map, stands).then(results => collect(stands, results));
  return collect(stands, stands.map(p => trace(map, p, decks)));
}

/** What trace() needs besides the maps, made once in each thread. For each square of 16 m: the highest wall, the highest ground and which blocks a look can find there.
 *  Blocks have numbers from 0 here. max: the highest point of `wide` in squares of 64 m, for ends() */
const CELLS = 4, RING = 16, ready = new WeakMap();
function prepare(map) {
  let p = ready.get(map.wide); if (p) return p; const { x0, z0, TW, TH, GW, GH, floor, cells, tiles, across, names, wide, NONE } = map, w = Math.ceil(GW / CELLS), h = Math.ceil(GH / CELLS), max = new Float64Array(w * h).fill(-Infinity);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = (j >> 2) * w + (i >> 2); if (wide[j * GW + i] > max[k]) max[k] = wide[j * GW + i]; }
  const ids = [], numbers = new Map(), number = b => { let n = numbers.get(b); if (n === undefined) { numbers.set(b, n = ids.length); ids.push(b); } return n; }, kinds = Int32Array.from(names, (b, n) => n ? number(b) : -1), n = GW * GH;
  const ux = block(x0), uz = block(z0), BW = block(x0 + TW) - ux + 1, BH = block(z0 + TH) - uz + 1, grid = new Int32Array(BW * BH); for (let v = 0; v < BH; v++) for (let u = 0; u < BW; u++) grid[v * BW + u] = number((u + ux) * 1e5 + v + uz);
  const walls = new Float64Array(n).fill(-Infinity), ground = new Float64Array(n), from = new Int32Array(n + 1), list = [], own = new Uint8Array(n); // the first own[c] blocks of a square are those it lies in
  for (let j = 0, c = 0; j < GH; j++) for (let i = 0; i < GW; i++, c++) {
    from[c] = list.length; const all = [], put = m => { if (!all.includes(m)) all.push(m); }, X = i * 16, Z = j * 16; for (const v of [Z, Z + 16 - 1e-10]) for (const u of [X, X + 16 - 1e-10]) put(grid[Math.min(BH - 1, block(v + z0) - uz) * BW + Math.min(BW - 1, block(u + x0) - ux)]); own[c] = all.length;
    let g = -Infinity; for (const o of [0, 1, GW, GW + 1]) g = Math.max(g, floor[c + o] ?? Infinity); ground[c] = g + 2.4; const t = tiles[(j >> 2) * across + (i >> 2)];
    if (t) { let m = NONE, last = 0; for (let v = Z; v < Z + 16; v++) for (let u = X; u < X + 16; u++) { const k = cellAt(t, u, v); if (cells[k + 1] > m) m = cells[k + 1]; const q = cells[k + 2] & 65535; if (q !== 0 && q !== last) { last = q; put(kinds[q]); } } if (m !== NONE) walls[c] = m / 10; }
    list.push(...all);
  }
  from[n] = list.length; ready.set(wide, p = { w, h, max, ids, kinds, grid, ux, uz, BW, walls, ground, from, list: Int32Array.from(list), own, eye: 0, found: new Int32Array(ids.length), base: new Int32Array(ids.length), done: new Int32Array(n), tried: new Int32Array(n), tick: 0 }); return p;
}
const cellAt = (t, i, j) => t * 4096 + (j & 62) * 64 + (i & 60) * 2 + ((j & 1) << 2) + (i & 3) << 2;
/** for each 16 m of distance: how steep a look must already be so that nothing farther away can rise above it. There the look ends */
function ends(map, x, y, z, out) {
  const { R, x0, z0 } = map, { w, h, max } = prepare(map), S = CELLS * 16, n = Math.ceil(R / RING) + 1, X = x - x0, Z = z - z0; out.fill(-Infinity, 0, n);
  for (let j = Math.max(0, Math.floor((Z - R) / S)); j <= Math.min(h - 1, Math.floor((Z + R) / S)); j++) for (let i = Math.max(0, Math.floor((X - R) / S)); i <= Math.min(w - 1, Math.floor((X + R) / S)); i++) {
    const a = Math.max(X - i * S, (i + 1) * S - X), b = Math.max(Z - j * S, (j + 1) * S - Z), k = Math.min(n - 1, Math.floor((Math.sqrt(a * a + b * b) + 1) / RING)), v = max[j * w + i]; if (v > out[k]) out[k] = v; }
  for (let k = n - 2; k >= 0; k--) if (out[k + 1] > out[k]) out[k] = out[k + 1]; // the highest point from here on
  for (let k = 0; k < n; k++) { const rise = out[k] - y; out[k] = rise > 0 ? rise / (k * RING) : rise / (R + 15); } return out;
}
const dirs = new Map(), directions = rays => { let d = dirs.get(rays); if (!d) { d = new Float64Array(rays * 2); for (let r = 0; r < rays; r++) { const a = r / rays * 6.28318; d[r * 2] = Math.cos(a); d[r * 2 + 1] = Math.sin(a); } dirs.set(rays, d); } return d; }, limits = new Float64Array(256);

/** The three big maps in one: top, wall and who of a place stand side by side, in tiles of 64 m with pieces of 4 x 2 m. A look reads a new place at every step,
 *  and the computer waits longer for the memory than it counts. Tiles where nothing stands share one empty tile */
export function together(map, array) {
  const { TW, TH, top, wall, who, NONE } = map, W = (TW >> 6) + 1, H = (TH >> 6) + 1, tiles = array(Int32Array, W * H); let n = 1;
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { let full = false; for (let j = b * 64; j < Math.min(TH, b * 64 + 64) && !full; j++) for (let k = j * TW + a * 64, e = j * TW + Math.min(TW, a * 64 + 64); k < e; k++) if (top[k] !== NONE || wall[k] !== NONE) { full = true; break; } if (full) tiles[b * W + a] = n++; }
  const cells = array(Int16Array, n * 4096 * 4); for (let k = 0; k < 4096 * 4; k += 4) { cells[k] = cells[k + 1] = NONE; }
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const t = tiles[b * W + a]; if (!t) continue; for (let v = 0; v < 64; v++) for (let u = 0; u < 64; u++) { const i = a * 64 + u, j = b * 64 + v, k = cellAt(t, u, v), q = j * TW + i, there = i < TW && j < TH; cells[k] = there ? top[q] : NONE; cells[k + 1] = there ? wall[q] : NONE; cells[k + 2] = there ? who[q] : 0; } }
  return Object.assign(map, { cells, tiles, across: W });
}

/** One eye position. A look goes out in steps of .5 to 3 m, or 15 m where nothing near it rises above the houses in front. Answers the blocks where something shows,
 *  and those where the ground shows. up: how steep the highest wall so far stands. A point at distance d with the height h shows when (h - y) / d > up. Most points are
 *  far from that limit: h > y + up * d says the same without the division. Only within CLOSE of the limit the division itself decides.
 *  Where all that a square of 16 m can add is on the lists already, only a higher wall matters */
const CLOSE = 1e-6;
export function trace(map, [x, y, z], decks) {
  const P = prepare(map), { x0, z0, GW, floor, cells, tiles, across, wide, NONE, R, rays } = map, D = directions(rays), end = ends(map, x, y, z, limits);
  const { ids, kinds, grid, ux, uz, BW, walls, ground, from, list, own, found, base, done, tried } = P, eye = ++P.eye, seen = [], low = []; let tick = ++P.tick;
  // is everything of this square on the lists? 1: all but the ground, 2: the ground too
  const full = c => { let q = from[c]; const e = from[c + 1], o = q + own[c]; let all = true; for (; q < o; q++) { if (found[list[q]] !== eye) return 0; if (base[list[q]] !== eye) all = false; } for (; q < e; q++) if (found[list[q]] !== eye) return 0; if (all) return 2; for (q = from[c]; q < o; q++) if (decks(ids[list[q]])) return 0; return 1; };
  const mark = eye * 4; let id = -1, last = 0, previous = -1, b = -1, bx = NaN, bz = NaN; // b: the block of the last point that showed, bx and bz: its corner
  for (let r = 0; r < rays; r++) {
    const dx = D[r * 2], dz = D[r * 2 + 1]; let up = -9;
    for (let d = 1.5; d < R;) {
      const px = x + dx * d - x0, pz = z + dz * d - z0, c = (pz >> 4) * GW + (px >> 4), rise = wide[c] - y, far = rise > 0 ? d : d + 15, over = rise - up * far;
      if (over < -CLOSE || over <= CLOSE && rise / far <= up) { if (up >= end[d >> 4]) break; d += 15; continue; }
      const line = y + up * d, all = done[c] - mark; if (walls[c] - line >= -CLOSE || all !== 2 && (all !== 1 || ground[c] - line >= -CLOSE)) {
        const i = px | 0, j = pz | 0, k = tiles[(j >> 6) * across + (i >> 6)] * 4096 + (j & 62) * 64 + (i & 60) * 2 + ((j & 1) << 2) + (i & 3) << 2;
        if (all !== 2) {
          const g = floor[(pz / 16 + .5 | 0) * GW + (px / 16 + .5 | 0)] + 2.4, h = cells[k], over = g - line, high = h * .1 - line;
          if (over > CLOSE || high > CLOSE || (over > -CLOSE || high > -CLOSE) && (Math.max(g, h / 10) - y) / d > up) {
            const wx = px + x0, wz = pz + z0; if (!(wx >= bx && wx < bx + BLOCK && wz >= bz && wz < bz + BLOCK)) { const u = block(wx), v = block(wz); bx = u * BLOCK; bz = v * BLOCK; b = grid[(v - uz) * BW + u - ux]; }
            if (previous !== b && (over > CLOSE || over > -CLOSE && (g - y) / d > up || decks(ids[b]))) { previous = b; if (base[b] !== eye) { base[b] = eye; low.push(b); tick++; } }
            if (b !== id) { id = b; if (found[b] !== eye) { found[b] = eye; seen.push(b); tick++; } }
            const n = cells[k + 2] & 65535; if (n !== 0 && n !== last) { last = n; const m = kinds[n]; if (found[m] !== eye) { found[m] = eye; seen.push(m); tick++; } }
          }
        }
        const w = cells[k + 1]; if (w !== NONE && w * .1 - line > -CLOSE) { const v = (w / 10 - y) / d; if (v > up) up = v; }
        if (all !== 2 && tried[c] !== tick) { tried[c] = tick; const a = full(c); if (a !== 0) done[c] = mark + a; }
      }
      d += d < 30 ? .5 : d > 180 ? 3 : d / 60;
    }
  }
  P.tick = tick;
  return [seen.map(n => ids[n]), low.map(n => ids[n])];
}

// Merge results in the order of the original samples, including the JSON keys.
function collect(stands, results) {
  const seen = new Map(), lanes = new Set(), note = (x, z) => { const k = keyOf(x, z); return seen.get(k) ?? seen.set(k, Object.assign(new Set(), { ground: new Set() })).get(k); };
  for (let i = 0; i < stands.length; i++) {
    const [x, , z, road] = stands[i], [found, base] = results[i];
    const names_ = q => [...q].map(b => { const i = Math.floor((b + 5e4) / 1e5); return i + '_' + (b - i * 1e5); }), list = names_(found), low = names_(base);
    for (const k of new Set([[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]].map(([a, b]) => keyOf(x + a, z + b)))) { const [i, j] = k.split('_'), set = note((+i + .5) * SQUARE, (+j + .5) * SQUARE); for (const n of list) set.add(n); for (const n of low) set.ground.add(n); if (!road) lanes.add(k); } }
  return Object.fromEntries([...seen].map(([k, set]) => [k, packSees(k, set, !lanes.has(k), set.ground)]));
}
