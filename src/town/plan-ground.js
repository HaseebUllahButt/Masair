// Quick answers for the planner of the town streets (street-plan.js): how far is a point from every road, how high is the land,
// is a space free. Each answer is the same number, to the last bit, as from town/net.js, city/roads.js and city/claims.js.
// Only what cannot matter near a place is left out. For the planner alone: all streets are loaded and no road changes any more.
import { smooth } from '../core/ground/net.js';

const SQUARE = 4, HALF = 2.83 /* half the diagonal of a square */, REACH = 30, ROUND = 1e-6, NONE = 99;
const TILE = 64, NEAR = .7072 /* half the diagonal of 1 m */;
const OLDER = r => !r.route && r.cls !== 'way';
const key = (i, j) => (i + 32768) * 65536 + j + 32768;

/** Math.hypot of two numbers, as V8 rounds it (the plan depends on the last bit), without its call and its list */
export function hyp(a, b) {
  a = Math.abs(a); b = Math.abs(b); const max = a > b ? a : b; if (max === 0) return 0; const n = a / max, m = b / max; return Math.sqrt(n * n + m * m) * max;
}

export function groundOf(net, town) {
  const squares = new Map(), tiles = new Map(), plain = !town.layered;
  // ---- the pieces of road that can be the nearest somewhere in a square of 4 m
  function square(i, j) {
    const x = (i + .5) * SQUARE, z = (j + .5) * SQUARE, L = net.grid.get(Math.floor(x / 24) * 100003 + Math.floor(z / 24)), q = { town: null, streets: null, other: null, older: null, high: undefined };
    for (const old of [false, true]) {
      let best = Infinity; const all = [];
      for (const g of L ?? []) {
        if (OLDER(g.r) !== old) continue; let t = ((x - g.ax) * g.bx + (z - g.az) * g.bz) / g.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = x - g.ax - g.bx * t, dz = z - g.az - g.bz * t, e = Math.sqrt(dx * dx + dz * dz) - g.hw; all.push(g, e); if (e < best) best = e;
      }
      if (best - HALF > NONE) continue; const list = []; for (let n = 0; n < all.length; n += 2) if (all[n + 1] <= best + 2 * HALF + ROUND) { const g = all[n]; list.push(g.ax, g.az, g.bx, g.bz, g.l2, g.hw); }
      if (list.length) q[old ? 'older' : 'other'] = new Float64Array(list);
    }
    streets(q, x, z); squares.set(key(i, j), q); return q;
  }
  /** the pieces of the town streets: for each street [from, to, id, widest, narrowest], for each piece its line, its width and how that changes */
  function streets(q, x, z) {
    const by = new Map(); let cap = REACH;
    for (const { S, P, i, to } of town.grid.get((Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096) ?? []) {
      let s = by.get(P); if (!s) by.set(P, s = { S, P, min: REACH + HALF, all: [] });
      for (let k = i; k < to; k++) { const ax = P.x[k], az = P.z[k], bx = P.x[k + 1] - ax, bz = P.z[k + 1] - az; let t = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1e-9); t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t, d = Math.sqrt(dx * dx + dz * dz); if (d > s.min + 2 * HALF) continue; s.all.push(k, d); if (d < s.min) s.min = d; }
    }
    const num = [], list = []; for (const s of by.values()) cap = Math.min(cap, s.min + HALF);
    for (const { S, P, min, all } of by.values()) { const from = num.length; let wide = 0, thin = 1e9;
      for (let n = 0; n < all.length; n += 2) { if (all[n + 1] > min + 2 * HALF) continue; const k = all[n], bx = P.x[k + 1] - P.x[k], bz = P.z[k + 1] - P.z[k]; num.push(P.x[k], P.z[k], bx, bz, bx * bx + bz * bz || 1e-9, P.w[k], P.w[k + 1] - P.w[k]); wide = Math.max(wide, P.w[k], P.w[k + 1]); thin = Math.min(thin, P.w[k], P.w[k + 1]); }
      if (num.length === from || min - HALF - wide / 2 > cap) { num.length = from; continue; } list.push(from, num.length, S.id, wide, thin); }
    if (list.length) { q.town = new Float64Array(num); q.streets = new Float64Array(list); }
  }
  let qi = NaN, qj = NaN, kept = null; const at = (x, z) => { const i = Math.floor(x / SQUARE), j = Math.floor(z / SQUARE); if (i === qi && j === qj) return kept; qi = i; qj = j; return kept = squares.get(key(i, j)) ?? square(i, j); };
  /** town.outside(x, z) */
  const street = (x, z) => {
    const { town: N, streets: C } = at(x, z); let e = NONE; if (!C) return e;
    for (let s = 0; s < C.length; s += 5) { let d2 = REACH * REACH, w = -1; const to = C[s + 1];
      for (let n = C[s]; n < to; n += 7) { const ax = N[n], az = N[n + 1], bx = N[n + 2], bz = N[n + 3]; let t = ((x - ax) * bx + (z - az) * bz) / N[n + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t, d = dx * dx + dz * dz; if (d < d2) { d2 = d; w = N[n + 5] + N[n + 6] * t; } }
      if (w >= 0) { const o = Math.sqrt(d2) - w / 2; if (o < e) e = o; } }
    return e;
  };
  let px = 0, pz = 0; /* the nearest point of the last nearestOf() */
  const nearestOf = (L, x, z) => {
    let bd = 1e9, bt = 0, b = 0;
    for (let n = 0; n < L.length; n += 6) { const ax = L[n], az = L[n + 1], bx = L[n + 2], bz = L[n + 3]; let t = ((x - ax) * bx + (z - az) * bz) / L[n + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t, e = Math.sqrt(dx * dx + dz * dz) - L[n + 5]; if (e < bd) { bd = e; b = n; bt = t; } }
    px = L[b] + L[b + 2] * bt; pz = L[b + 1] + L[b + 3] * bt; return bd;
  };
  /** metres outside every road, old or new. An older side street whose middle lies on the asphalt of a town street is that same street once more: it does not count */
  const outside = (x, z) => {
    const q = at(x, z); let e = street(x, z);
    if (q.other) { const o = nearestOf(q.other, x, z); if (o < e) e = o; }
    if (q.older) { const o = nearestOf(q.older, x, z); if (o < e && street(px, pz) > 0) e = o; }
    return e;
  };

  // ---- for each square metre: the least and the most that outside() can be in it, and which streets can cross there
  let ti = NaN, tj = NaN, tile = null;
  const tileAt = (i, j) => { const a = i >> 6, b = j >> 6; if (a === ti && b === tj) return tile; ti = a; tj = b; const k = key(a, b); tile = tiles.get(k); if (!tile) { const n = TILE * TILE; tiles.set(k, tile = { lo: new Float64Array(n).fill(NaN), hi: new Float64Array(n), cross: new Int32Array(n) }); } return tile; };
  function measure(T, n, i, j) {
    const x = i + .5, z = j + .5; let lo = NONE, hi = NONE, cross = -1;
    const q = at(x, z), { town: N, streets: C } = q;
    for (let s = 0; s < (C?.length ?? 0); s += 5) { let d = Infinity;
      for (let n = C[s]; n < C[s + 1]; n += 7) { const ax = N[n], az = N[n + 1], bx = N[n + 2], bz = N[n + 3]; let t = ((x - ax) * bx + (z - az) * bz) / N[n + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t; d = Math.min(d, Math.sqrt(dx * dx + dz * dz)); }
      if (d - NEAR - ROUND >= REACH) continue; const a = d - NEAR - C[s + 3] / 2 - ROUND, b = d + NEAR + ROUND < REACH ? d + NEAR - C[s + 4] / 2 + ROUND : NONE;
      if (a < lo) lo = a; if (b < hi) hi = b; if (a < 1.3) cross = cross === -1 ? C[s + 2] : -2; }
    for (const L of [q.other, q.older]) { if (!L) continue; const e = nearestOf(L, x, z), a = e - NEAR - ROUND; if (a < lo) lo = a; if (L === q.other && e + NEAR + ROUND < hi) hi = e + NEAR + ROUND; if (a < 1) cross = -2; }
    T.lo[n] = lo; T.hi[n] = hi; T.cross[n] = cross;
  }
  /** the same as outside(x, z) < k */
  const below = (x, z, k) => { const i = Math.floor(x), j = Math.floor(z), T = tileAt(i, j), n = (i & 63) << 6 | j & 63; if (T.lo[n] !== T.lo[n]) measure(T, n, i, j); return T.lo[n] >= k ? false : T.hi[n] < k ? true : outside(x, z) < k; };
  /** does another road cross street S here? false = surely not, true = ask */
  const mayCross = (x, z, S) => { const i = Math.floor(x), j = Math.floor(z), T = tileAt(i, j), n = (i & 63) << 6 | j & 63; if (T.lo[n] !== T.lo[n]) measure(T, n, i, j); const c = T.cross[n]; return c !== -1 && c !== S.id; };
  /** does the outline p come nearer than k to a road? Asks every `step` metres along it */
  const brushes = (p, k, step = .35) => {
    for (let i = 0, m = p.length; i < m; i++) { const a = p[i], b = p[i + 1 === m ? 0 : i + 1], ax = a[0], az = a[1], bx = b[0], bz = b[1], n = Math.max(1, Math.ceil(hyp(bx - ax, bz - az) / step)); for (let j = 0; j < n; j++) if (below(ax + (bx - ax) * j / n, az + (bz - az) * j / n, k)) return true; }
    return false;
  };

  // ---- height of the streets: a mix of all within 30 m, in the order in which town.near() finds them. The sum depends on that order
  function high(i, j) {
    const x = (i + .5) * SQUARE, z = (j + .5) * SQUARE, L = town.grid.get((Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096), by = new Map(), joins = town.joins.filter(n => (n.x - x) ** 2 + (n.z - z) ** 2 < (REACH + HALF + .01) ** 2);
    (L ?? []).forEach((b, rank) => {
      const { P } = b; let s = by.get(b.S), min = Infinity; const all = [];
      for (let k = b.i; k < b.to; k++) { const ax = P.x[k], az = P.z[k], bx = P.x[k + 1] - ax, bz = P.z[k + 1] - az; let u = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1e-9); u = u < 0 ? 0 : u > 1 ? 1 : u; const p = x - ax - bx * u, q = z - az - bz * u, d = Math.sqrt(p * p + q * q); all.push(k, d); if (d < min) min = d; }
      if (min - HALF >= REACH + ROUND) return; if (!s) by.set(b.S, s = { from: rank, to: rank, sure: false, min: Infinity, boxes: [] });
      if (!s.sure) { s.to = rank; s.sure = min + HALF < REACH - ROUND; } s.min = Math.min(s.min, min); s.boxes.push({ b, all });
    });
    const list = [...by.values()].sort((a, b) => a.from - b.from); for (let n = 1, to = list[0]?.to; n < list.length; n++) { if (list[n].from < to) return null; to = Math.max(to, list[n].to); } // the order is not the same everywhere in this square
    const num = [], boxes = [], streets = []; // boxes: from, to, x0, x1, z0, z1
    for (const s of list) { const first = boxes.length; for (const { b, all } of s.boxes) { const from = num.length, { P } = b; for (let n = 0; n < all.length; n += 2) if (all[n + 1] <= s.min + 2 * HALF + ROUND) { const k = all[n], bx = P.x[k + 1] - P.x[k], bz = P.z[k + 1] - P.z[k]; num.push(P.x[k], P.z[k], bx, bz, bx * bx + bz * bz || 1e-9, P.y[k], P.y[k + 1] - P.y[k]); } if (num.length > from) boxes.push(from, num.length, b.x0, b.x1, b.z0, b.z1); } streets.push(first, boxes.length); }
    return { num: new Float64Array(num), boxes: new Float64Array(boxes), streets: new Int32Array(streets), joins };
  }
  /** town.height(x, z) */
  const height = (x, z) => {
    if (!plain) return town.height(x, z); const q = at(x, z); if (q.high === undefined) q.high = high(Math.floor(x / SQUARE), Math.floor(z / SQUARE)); const h = q.high; if (!h) return town.height(x, z);
    const { num: N, boxes: B, streets: C } = h; let W = 0, Y = 0;
    for (let s = 0; s < C.length; s += 2) {
      let d2 = REACH * REACH, y = 0, got = false;
      for (let b = C[s]; b < C[s + 1]; b += 6) {
        const X = Math.max(B[b + 2] - x, 0, x - B[b + 3]), Z = Math.max(B[b + 4] - z, 0, z - B[b + 5]); if (X * X + Z * Z >= d2) continue;
        for (let n = B[b]; n < B[b + 1]; n += 7) { const ax = N[n], az = N[n + 1], bx = N[n + 2], bz = N[n + 3]; let u = ((x - ax) * bx + (z - az) * bz) / N[n + 4]; u = u < 0 ? 0 : u > 1 ? 1 : u; const p = x - ax - bx * u, q = z - az - bz * u, d = p * p + q * q; if (d < d2) { d2 = d; y = N[n + 5] + N[n + 6] * u; got = true; } }
      }
      if (!got) continue; const f = 1 - Math.sqrt(d2) / REACH, w = f * f / (d2 * d2 + .3); W += w; Y += w * y;
    }
    if (!W) return null; let y = Y / W; for (const n of h.joins) { const dx = x - n.x, dz = z - n.z; if (dx * dx + dz * dz > 900) continue; const m = town.main(n, x, z); y = m.y + (y - m.y) * smooth(0, 6, m.e) * 1; } return y;
  };
  /** the land beside the streets, level with them: town.land() over net.land() */
  const land = (x, z) => { const y = net.land(x, z); if (!plain) return town.land(x, z, y); const e = street(x, z); if (e > 24) return y; const h = height(x, z) + .03; return Math.abs(h - y) > 3 ? y : h + (y - h) * smooth(6, 24, e); };
  return { street, outside, below, brushes, mayCross, height, land };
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
  /** does the outline in T (n numbers) share ground with p? meet() in claims.js */
  const meets = (n, mx, mz, p) => {
    const m = p.length;
    for (let i = 0; i < n; i += 2) { const k = i + 2 === n ? 0 : i + 2, ax = T[i], az = T[i + 1], ux = T[k] - ax, uz = T[k + 1] - az, bx = T[k], bz = T[k + 1]; let c = p[0], cs = ux * (c[1] - az) - uz * (c[0] - ax);
      for (let j = 0; j < m; j++) { const d = p[j + 1 === m ? 0 : j + 1], ds = ux * (d[1] - az) - uz * (d[0] - ax); if (cs * ds < 0) { const vx = d[0] - c[0], vz = d[1] - c[1]; if ((vx * (az - c[1]) - vz * (ax - c[0])) * (vx * (bz - c[1]) - vz * (bx - c[0])) < 0) return true; } c = d; cs = ds; } }
    if (inside(p, T[0], T[1]) || insideFlat(T, n, p[0][0], p[0][1]) || inside(p, mx, mz)) return true; let sx = 0, sz = 0; for (let j = 0; j < m; j++) { sx += p[j][0]; sz += p[j][1]; } return insideFlat(T, n, sx / m, sz / m);
  };
  /** is something in the way? The same as !!claims.hit(poly, y0, y1, skip) */
  const blocked = (poly, y0, y1, skip) => {
    const m = poly.length, n = m * 2; if (n > T.length) T = new Float64Array(n * 2); let sx = 0, sz = 0; for (let i = 0; i < m; i++) { sx += poly[i][0]; sz += poly[i][1]; } sx /= m; sz /= m;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, mx = 0, mz = 0; // drawn in by 3 cm, as tuck() does it
    for (let i = 0; i < m; i++) { const q = poly[i], dx = sx - q[0], dz = sz - q[1], l = hyp(dx, dz) || 1, t = Math.min(.03 * 1.42, l * .5), x = q[0] + dx / l * t, z = q[1] + dz / l * t; T[i * 2] = x; T[i * 2 + 1] = z; mx += x; mz += z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    mx /= m; mz /= m; x0 -= .01; x1 += .01; z0 -= .01; z1 += .01; const lo = y0 + .01, hi = y1 - .01; if (claims.all.length >= marks.length) { const o = marks; marks = new Uint32Array(claims.all.length * 2); marks.set(o); } mark++;
    const big = x1 - x0 > 10 || z1 - z0 > 10, S = big ? 8 : FINE, i1 = Math.floor(x1 / S), j1 = Math.floor(z1 / S);
    for (let i = Math.floor(x0 / S); i <= i1; i++) for (let j = Math.floor(z0 / S); j <= j1; j++) { let L; if (big) { L = claims.grid.get(i * 100003 + j); if (!L) continue; } else { const k = fine(i, j); L = cells.get(k) ?? build(cells, k, i, j, false); }
      for (let q = 0; q < L.length; q++) { const c = L[q]; if (c.y1 <= lo || c.y0 >= hi) continue; const b = c.box; if (b[0] > x1 || b[1] < x0 || b[2] > z1 || b[3] < z0 || marks[c.n] === mark) continue; marks[c.n] = mark; if (skip !== undefined && skip(c)) continue; if (meets(n, mx, mz, c.poly)) return true; } }
    return false;
  };
  return { at: at(cells, false), ground: at(solid, true), blocked };
}
