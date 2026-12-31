// The power lines: which pole is joined to which. A pole without a line looks broken, so a line tries to hang in three ways:
// slack, tight (over the mouth of a side street), or only its upper strands (over signs, awnings and low roofs).
// join() then connects what is still loose with the next pole, and what stays alone becomes a plain street lamp.
import { LOOSE } from './loose-wires.js';
import { rect } from './claims.js';
export const HANG = [{ sag: 1.35 }, { sag: .5, tight: true }, { sag: .45, high: true }]; // sag of the lowest strand in metres
const own = c => c.tag === 'pole' || c.tag === 'transformer' || c.tag === 'wire', N = 5;

/** row(pole): the side of a road that this pole must keep to, or undefined. by(x, z, e): the place lies less than e metres beside such a road */
export function lines({ net, claims, cell, row = () => {}, by = () => false }) {
  const along = (a, b) => row(a) !== undefined && row(a) === row(b), beside = (a, b) => { for (let t = 0; t <= 1; t += .05) if (by(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 8)) return true; return false; };
  /** the free way of one line between two poles, or null */
  const way = (a, b, how) => {
    const l = Math.hypot(b.x - a.x, b.z - a.z), rx = (b.x - a.x) / l, rz = (b.z - a.z) / l, foot = how.high ? 8.3 : 6.5, wide = along(a, b) ? .98 : 1.2 /* the wires hang .94 m from the pole */, h = t => a.y + (b.y - a.y) * t, low = t => h(t) + foot - how.sag * 4 * t * (1 - t), ps = [];
    for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, lo = Math.min(low(t0), low(t1), low((t0 + t1) / 2)), hi = Math.max(h(t0), h(t1)) + 9.5, P = rect(a.x + rx * l * t0, a.z + rz * l * t0, rx, rz, i ? 0 : .45, l / N - (i === N - 1 ? .45 : 0), -wide, wide); if (claims.hit(P, lo, hi, own)) return null; ps.push([P, lo, hi]); }
    for (let j = 0, n = Math.ceil(l); j <= n; j++) { const t = j / n; if (net.onOther(a.x + rx * l * t, a.z + rz * l * t, low(t), null, 1.25, 5.35)) return null; } return ps;
  };
  const hang = (a, b, tag, seed, thin) => { for (const how of HANG) { const ps = way(a, b, how); if (!ps) continue; for (const p of ps) claims.add(...p, 'wire', 'wire' + tag); cell(a.x, a.z).wires.push({ a, b, seed, tight: how.tight, high: how.high || thin }); /* thin: only the six upper strands, no black bundle */ return true; } return false; };
  /** after everything stands: loose poles find the next one, and nobody stays alone */
  const join = (cells, fronts) => {
    const poles = [], to = new Map(); for (const c of cells.values()) for (const p of c.items) if (p.t === 'pole' && !p.bare || p.t === 'transformer') { poles.push(p); to.set(p, []); }
    for (const c of cells.values()) for (const w of c.wires) if (!w.to) { to.get(w.a)?.push(w.b); to.get(w.b)?.push(w.a); }
    const loose = poles.filter(p => to.get(p).length < 2), pairs = [], turn = (p, q, r) => { const ax = q.x - p.x, az = q.z - p.z, bx = r.x - p.x, bz = r.z - p.z; return (ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz)); }; // 1 = the same direction
    for (let i = 0; i < loose.length; i++) for (let j = i + 1; j < loose.length; j++) { const a = loose[i], b = loose[j]; if (Math.abs(a.x - b.x) > 57 || Math.abs(a.z - b.z) > 57) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 9 && d < 56 && Math.abs(a.y - b.y) < 4) pairs.push([d + (to.get(a).length + to.get(b).length) * 8, a, b]); }
    pairs.sort((p, q) => p[0] - q[0] || p[1].x - q[1].x || p[1].z - q[1].z);
    const across = (a, b) => { for (let t = .05; t < 1; t += .05) { const q = net.nearMain(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t); if (q && q.e < 0) return true; } return false; }; // not over Murree Road
    for (const [, a, b] of pairs) { const A = to.get(a), B = to.get(b); if (A.length > 1 || B.length > 1 || A.includes(b) || A.some(r => turn(a, b, r) > .3) || B.some(r => turn(b, a, r) > .3) || across(a, b) || !along(a, b) && (row(a) !== row(b) || beside(a, b))) continue; if (hang(a, b, 'join', 'join' + a.seed + b.seed)) { A.push(b); B.push(a); } }
    // the last pole of a line feeds the nearest house, so that no line stops in the air
    const S = 34, squares = new Map(), id = (x, z) => Math.floor(x / S) * 100003 + Math.floor(z / S); fronts.forEach(({ e: w }, n) => { if (w.g == null) return; const k = id(...w.a), l = squares.get(k); if (l) l.push(n); else squares.set(k, [n]); });
    const round = p => { const l = []; for (const i of [-S, 0, S]) for (const j of [-S, 0, S]) l.push(...(squares.get(id(p.x + i, p.z + j)) ?? [])); return l.sort((a, b) => a - b); }; // the fronts near a pole, in their order
    for (const p of poles) { if (to.get(p).length !== 1 || p.t !== 'pole') continue; const r = to.get(p)[0], near = [];
      for (const n of round(p)) { const { p: h, e: w } = fronts[n]; if (w.g == null || Math.abs(w.a[0] - p.x) > 34 || Math.abs(w.a[1] - p.z) > 34) continue; for (const u of [.2, .5, .8]) for (const v of [h.h - .5, h.h * .75, 5.2]) if (v > 4.4 && v < 9.2) { const x = w.a[0] + w.rx * u * w.len + w.nx * .03, z = w.a[1] + w.rz * u * w.len + w.nz * .03, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l > 2 && l < 27 && (dx * w.nx + dz * w.nz) / l < -.2 && turn(p, r, { x, z }) < .75) near.push([l - v * .3, x, w.g + v, z, dx / l, dz / l, l, h.id]); } }
      near.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, x, y, z, dx, dz, l, id] of near.slice(0, 60)) { const y0 = p.y + 6.6, lo = Math.min(y, y0) - .75, hi = Math.max(y, y0) + .1, P = rect(p.x + dx * .5, p.z + dz * .5, dx, dz, 0, l - .6, -.45, .45); if (claims.hit(P, lo, hi, c => own(c) || c.own === id && !/^(plot|lean)$/.test(c.tag))) continue; let low = false; for (let j = 0; j <= l && !low; j++) low = net.onOther(p.x + dx * j, p.z + dz * j, lo, null, .55, 5.35) || by(p.x + dx * j, p.z + dz * j, 0); if (low) continue; claims.add(P, lo, hi, 'wire', 'wirejoin').to = id; if (!LOOSE.has(p.seed + 'end' + n)) cell(p.x, p.z).wires.push({ a: p, to: [x, y, z], seed: p.seed + 'end' + n }); if (++n > 1) break; } }
    const alone = new Set(poles.filter(p => !to.get(p).length)); // no line at all: a street lamp stays a lamp, the rest goes
    for (const c of cells.values()) { if (c.wires.some(w => alone.has(w.a))) c.wires = c.wires.filter(w => !alone.has(w.a)); if (c.items.some(p => alone.has(p))) c.items = c.items.filter(p => { if (!alone.has(p) || /:real\d/.test(p.seed) /* a picture shows it there */) return true; if (p.t !== 'pole' || p.dark) return false; p.bare = true; return true; }); }
  };
  return { hang, join };
}
