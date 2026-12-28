// Which 64 m blocks of the city a rider can see from each place on the town streets and on the closest built part of Murree Road. In a narrow street the first row of houses
// hides all behind it, so the city does not draw those blocks. Made ahead by tools/map/town/life.mjs, read by city/index.js.
import { CELL as BLOCK } from '../city/sizes.js';
export const ROAD = [1850, 5400]; // metres of the northbound road that have a list too: Liaquat Bagh to Chandni Chowk, both ways
export const SQUARE = 16, REACH = 14, KEEP = 40; // metres of one square of the rider; blocks each way that a list covers; nearer blocks always stay
const A = 48, code = n => String.fromCharCode(A + n), at = v => Math.floor(v / SQUARE), block = v => Math.floor(v / BLOCK);
export const keyOf = (x, z) => at(x) + '_' + at(z);
const home = k => k.split('_').map(v => block((+v + .5) * SQUARE));
/** a set of 'i_j' as two letters for each block, counted from the block of the square */
export const packSees = (k, set, wide, ground) => { const g = []; const [i, j] = home(k); let s = ''; for (const id of [...set].sort()) { const [a, b] = id.split('_').map(Number); if (Math.abs(a - i) <= REACH && Math.abs(b - j) <= REACH) { if (ground.has(id)) g.push(s.length / 2); s += code(a - i + REACH) + code(b - j + REACH); } } return (wide ? s + '.' : s) + '|' + g.map(code).join(''); }; // a point behind it: Murree Road. Only the hidden blocks count there, all that is seen keeps its full form as far as ever
/** answers: is this block hidden from here? .flat asks the same for the ground alone: behind the first row of houses a roof still shows, the ground does not.
 *  In the file the ground stands after the '|', as a list of places in the first list. null: nothing is known about this place, all blocks stay */
export function hidden(file, x, z) {
  const k = keyOf(x, z), both = file?.[k]; if (!both) return null; const cut = both.indexOf('|'), s = cut < 0 ? both : both.slice(0, cut), g = cut < 0 ? '' : both.slice(cut + 1), [i, j] = home(k), set = new Set(), low = new Set(); for (let n = 0; n + 1 < s.length; n += 2) set.add((s.charCodeAt(n) - A - REACH + i) * 1e5 + s.charCodeAt(n + 1) - A - REACH + j); { const all = [...set]; for (const c of g) low.add(all[c.charCodeAt(0) - A]); }
  const ask = q => (cx, cz) => { const a = block(cx), b = block(cz); return Math.abs(a - i) <= REACH && Math.abs(b - j) <= REACH && !q.has(a * 1e5 + b); }, f = ask(set); f.flat = cut >= 0 ? ask(low) : f; f.lane = !(s.length & 1); return f;
}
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
  const map = { x0, z0, TW, TH, GW, GH, floor, top, who, wall, names, wide, NONE, R, rays };
  if (batch) return batch(map, stands).then(results => collect(stands, results));
  return collect(stands, stands.map(p => trace(map, p, decks)));
}

// The highest point of `wide` in squares of 64 m, for ends() below.
const CELLS = 4, RING = 16, peaks = new WeakMap();
function peaksOf({ wide, GW, GH }) {
  let p = peaks.get(wide); if (p) return p;
  const w = Math.ceil(GW / CELLS), h = Math.ceil(GH / CELLS), max = new Float64Array(w * h).fill(-Infinity);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = (j >> 2) * w + (i >> 2); if (wide[j * GW + i] > max[k]) max[k] = wide[j * GW + i]; }
  peaks.set(wide, p = { w, h, max }); return p;
}
/** for each 16 m of distance: how steep a look must already be so that nothing farther away can rise above it. There the look ends */
function ends(map, x, y, z, out) {
  const { R, x0, z0 } = map, { w, h, max } = peaksOf(map), S = CELLS * 16, n = Math.ceil(R / RING) + 1, X = x - x0, Z = z - z0; out.fill(-Infinity, 0, n);
  for (let j = Math.max(0, Math.floor((Z - R) / S)); j <= Math.min(h - 1, Math.floor((Z + R) / S)); j++) for (let i = Math.max(0, Math.floor((X - R) / S)); i <= Math.min(w - 1, Math.floor((X + R) / S)); i++) {
    const a = Math.max(X - i * S, (i + 1) * S - X), b = Math.max(Z - j * S, (j + 1) * S - Z), k = Math.min(n - 1, Math.floor((Math.sqrt(a * a + b * b) + 1) / RING)), v = max[j * w + i]; if (v > out[k]) out[k] = v; }
  for (let k = n - 2; k >= 0; k--) if (out[k + 1] > out[k]) out[k] = out[k + 1]; // the highest point from here on
  for (let k = 0; k < n; k++) { const rise = out[k] - y; out[k] = rise > 0 ? rise / (k * RING) : rise / (R + 15); } return out;
}
const dirs = new Map(), directions = rays => { let d = dirs.get(rays); if (!d) { d = new Float64Array(rays * 2); for (let r = 0; r < rays; r++) { const a = r / rays * 6.28318; d[r * 2] = Math.cos(a); d[r * 2 + 1] = Math.sin(a); } dirs.set(rays, d); } return d; }, limits = new Float64Array(256);

/** One eye position. Each question reads the same height maps. */
export function trace(map, [x, y, z], decks) {
  const { x0, z0, TW, GW, floor, top, who, wall, names, wide, NONE, R, rays } = map, D = directions(rays), end = ends(map, x, y, z, limits);
  const found = new Set(), base = new Set(); let id = -1, last = 0, previous;
    for (let r = 0; r < rays; r++) { const dx = D[r * 2], dz = D[r * 2 + 1]; let up = -9;
      for (let d = 1.5, step; d < R; d += step) { step = d < 30 ? .5 : d > 180 ? 3 : d / 60; const px = x + dx * d - x0, pz = z + dz * d - z0, rise = wide[(pz >> 4) * GW + (px >> 4)] - y; if (rise / (rise > 0 ? d : d + 15) <= up) { if (up >= end[d >> 4]) break; step = 15; continue; } const i = px | 0, j = pz | 0, k = j * TW + i, g = floor[(pz / 16 + .5 | 0) * GW + (px / 16 + .5 | 0)], t = Math.max(g + 2.4, top[k] / 10);
        if ((t - y) / d > up) { const b = Math.floor((px + x0) / BLOCK) * 1e5 + Math.floor((pz + z0) / BLOCK); if (previous !== b && ((g + 2.4 - y) / d > up || decks(b))) base.add(previous = b); if (b !== id) found.add(id = b); const n = who[k]; if (n && n !== last) { last = n; found.add(names[n]); } } const w = wall[k]; if (w !== NONE) { const v = (w / 10 - y) / d; if (v > up) up = v; } } }

  return [[...found], [...base]];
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
