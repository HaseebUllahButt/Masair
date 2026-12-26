// The streets round the first start, planned when the game is built (tools/core/first_plan.mjs): planning takes the worker
// 1 to 3 s, and every new rider begins at the same place. Here the file is made and read. Lengths are whole millimetres.
const EXACT = new Set(['a', 'poly', 'base', 'h', 'top', 'g', 'changed']); // corners and heights of a house: its windows and signs hang on them, to the last digit
const LEFT = new Set(['len', 'rx', 'rz', 'nx', 'nz', 'space', 'room', 'k', 'd']); // of a wall: what follows from the corners, and what only the planning needs
const SMALL = 2, digits = (v, k) => Math.round(v * k) / k;
/** the number with 3 digits, or 4 for a small one. Trees and shrubs take their looks from their place with one digit: that one must stay as it was (38.1501 is 38.2, but 38.15 is 38.1) */
const short = v => { if (Number.isInteger(v)) return v; const k = Math.abs(v) < SMALL ? 1e4 : 1e3, r = digits(v, k); return r.toFixed(1) === v.toFixed(1) ? r : digits(r + Math.sign(v - r) / k, k); };

/** parts that follow each other by number, in one entry: { $: 203 }, { $: 204 }, { $: 205 } is { $: 203, n: 3 } */
function runs(l) {
  const out = []; for (const v of l) { const k = v && typeof v === 'object' && !Array.isArray(v) ? '$' in v ? '$' : '#' in v ? '#' : '' : '', o = out.at(-1); if (k && o && typeof o === 'object' && k in o && v.n === undefined && o[k] + (o.n ?? 1) === v[k]) o.n = (o.n ?? 1) + 1; else out.push(k ? { ...v } : v); } return out;
}
/** plain data with parts that stand in several places: each part is written once. The patches of bare ground, more than half of all, get lists of their own */
export function packPlan(root) {
  const times = new Map(); (function look(v) { if (typeof v === 'number' && !Number.isFinite(v)) throw Error('first plan: ' + v); if (v === null || typeof v !== 'object') return; const n = times.get(v) ?? 0; times.set(v, n + 1); if (!n) for (const x of Object.values(v)) look(x); })(root);
  const at = new Map(), parts = [], owners = [], ground = [], corners = new Map(), points = []; let px = 0, pz = 0, last = 0;
  const corner = ([x, z]) => { const a = Math.round(x * 1e3), b = Math.round(z * 1e3), k = a + ' ' + b; if (!corners.has(k)) { corners.set(k, corners.size); points.push(a - px, b - pz); px = a; pz = b; } const i = corners.get(k), d = i - last; last = i; return d; };
  // the middle of a patch, to 10 cm, is the seed of its stones: a corner gives way by a millimetre or two when the short numbers would change it
  const middle = (q, k) => (Math.round(q[0][k] * 1e3) / 1e3 + Math.round(q[1][k] * 1e3) / 1e3 + Math.round(q[2][k] * 1e3) / 1e3 + Math.round(q[3][k] * 1e3) / 1e3) / 4;
  const steady = g => { const q = g.q.map(p => [...p]); for (const [k, v] of [[0, g.x], [1, g.z]]) for (let n = 0; n < 9 && middle(q, k).toFixed(1) !== v.toFixed(1); n++) q[0][k] += Math.sign(v - middle(q, k)) * 1e-3; return q; };
  const patch = g => { let o = owners.indexOf(g.own); if (o < 0) o = owners.push(g.own) - 1; ground.push([o, ...steady(g).map(corner), (g.k4 ? 16 + g.k4.reduce((n, v, i) => n + (v === 1 ? 1 << i : 0), 0) : 0) + (g.gone ? 32 : 0) + (g.close ? 64 : 0), ...(g.to ?? []).map(v => Math.round(v * 1e3))]); return { '#': ground.length - 1 }; };
  const plain = (v, exact) => Array.isArray(v) ? runs(v.map(x => put(x, exact))) : Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== undefined && !(v.a && v.len && 'nx' in v && LEFT.has(k))).map(([k, x]) => [k, put(x, exact || EXACT.has(k))]));
  const put = (v, exact) => {
    if (typeof v === 'number') return exact ? v : short(v); if (v === undefined) return null; if (v === null || typeof v !== 'object') return v;
    if (v.k === 'g') { if (!at.has(v)) at.set(v, patch(v)); return at.get(v); }
    if (times.get(v) > 1) { if (!at.has(v)) { at.set(v, parts.length); parts.push(0); parts[at.get(v)] = plain(v, exact); } return { $: at.get(v) }; }
    return plain(v, exact);
  };
  const tree = put(root); parts.forEach((p, i) => { if (Array.isArray(p)) parts[i] = runs(p); }); return { tree, parts, owners, ground, points };
}
/** the length and the direction of each wall, as prep() in building.js calculates them */
function walls({ poly, E }) { for (const e of E) { const q = poly[(poly.indexOf(e.a) + 1) % poly.length], dx = q[0] - e.a[0], dz = q[1] - e.a[1]; e.len = Math.hypot(dx, dz); e.rx = dx / e.len; e.rz = dz / e.len; e.nx = -e.rz; e.nz = e.rx; } }
export function unpackPlan({ tree, parts, owners, ground, points }) {
  const P = [], made = []; for (let i = 0, x = 0, z = 0; i < points.length; i += 2) P.push([(x += points[i]) / 1e3, (z += points[i + 1]) / 1e3]);
  let last = 0; const patches = ground.map(([o, a, b, c, d, f, tx, tz]) => { const q = [a, b, c, d].map(n => [...P[last += n]]), g = { own: owners[o], k: 'g', x: (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, z: (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, q }; if (f & 32) g.gone = true; if (f & 16) g.k4 = [1, 2, 4, 8].map(n => f & n ? 1 : .5); if (tx !== undefined) g.to = [tx / 1e3, tz / 1e3]; if (f & 64) g.close = 1; return g; });
  const get = v => { if (v === null || typeof v !== 'object') return v; if (v['#'] !== undefined) return patches[v['#']]; if (v.$ === undefined) return fill(Array.isArray(v) ? [] : {}, v); const i = v.$; return made[i] ?? fill(made[i] = Array.isArray(parts[i]) ? [] : {}, parts[i]); };
  const fill = (to, v) => { if (Array.isArray(v)) for (const x of v) { if (x?.n > 1 && (x.$ ?? x['#']) !== undefined) { const k = '$' in x ? '$' : '#'; for (let i = 0; i < x.n; i++) to.push(get({ [k]: x[k] + i })); } else to.push(get(x)); } else { for (const k in v) to[k] = get(v[k]); if (to.E && to.poly) walls(to); } return to; };
  return get(tree);
}
