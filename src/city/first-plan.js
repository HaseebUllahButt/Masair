// The streets round the first start, planned when the game is built (tools/core/first_plan.mjs): planning takes the worker
// 1 to 3 s, and every new rider begins at the same place. Here the file is made and read. Lengths are whole millimetres.
const EXACT = new Set(['a', 'poly', 'base', 'h', 'top', 'g', 'changed']); // corners and heights of a house: its windows and signs hang on them, to the last digit
const LEFT = new Set(['len', 'rx', 'rz', 'nx', 'nz', 'space', 'room', 'k', 'd']); // of a wall: what follows from the corners, and what only the planning needs
const SMALL = 2, digits = (v, k) => Math.round(v * k) / k;
/** the number with 3 digits, or 4 for a small one. Trees and shrubs take their looks from their place with one digit: that one must stay as it was (38.1501 is 38.2, but 38.15 is 38.1) */
const short = v => { if (Number.isInteger(v)) return v; const k = Math.abs(v) < SMALL ? 1e4 : 1e3, r = digits(v, k); return r.toFixed(1) === v.toFixed(1) ? r : digits(r + Math.sign(v - r) / k, k); };

// The things and the people of a town street are thousands of the same form: they are written in columns, one string for each, as steps
// from the one before. A number is one or more letters of 45 steps; a letter of the second half says that more follow.
const SET = [...Array(94)].map((_, i) => String.fromCharCode(33 + i)).filter(c => !'"\\\'`'.includes(c)), HALF = 45, WHERE = new Map(SET.map((c, i) => [c, i]));
const letters = v => { let n = v < 0 ? -2 * v - 1 : 2 * v, t = ''; for (; n >= HALF; n = Math.floor(n / HALF)) t += SET[HALF + n % HALF]; return t + SET[n]; };
function numbers(text) { const out = []; let n = 0, k = 1; for (const c of text) { const i = WHERE.get(c); n += i % HALF * k; if (i >= HALF) k *= HALF; else { out.push(n % 2 ? -(n + 1) / 2 : n / 2); n = 0; k = 1; } } return out; }
const PLAIN = 't,x,y,z,rx,rz,seed', THING = PLAIN + ',dark,bare,steel,plain', FLAGS = ['dark', 'bare', 'steel', 'plain'], MEN = 9, TURN = 250, FINE = 2e4,
  EXACT_TURN = new Set(['board', 'shelter', 'chowk', 'hoarding']); // the shade of writing hangs on the place of its corner, rounded to half a metre: these keep the exact turn, all others turn in steps of 0.2 degrees
/** what only the planner reads of a modelled place: the ready plan leaves it out */
const DRAWN = new Set(['id', 'x', 'y', 'z', 'rx', 'rz', 'cx', 'cz', 'r', 'steam', 'lights']);
export const drawnPlace = s => ({ ...Object.fromEntries(Object.entries(s).filter(([k]) => DRAWN.has(k))), base: digits(s.base, 1e3), solids: s.base ? s.solids : [] }); // the solids carry the plain base; where there is none, nobody reads them
const LEVEL = new Set(['base', 'h', 'top', 'g']); // heights of a house: to a thousandth of a millimetre, so that no floor or window changes
/** a length in millimetres; null when rounding would change its first digit, which some looks hang on */
const mm = v => { const n = Math.round(v * 1e3); return Number.isFinite(v) && (n / 1e3).toFixed(1) === v.toFixed(1) ? n : null; };
const cents = v => { const n = Math.round(v * 100); return Math.abs(v * 100 - n) < 1e-6 ? n : null; }, chance = v => cents(v) ?? 200 + Math.round(v * 1e4);
const placed = (get, step) => { const u = get('u'); return ['x', 'y', 'z'].map(k => { const c = step(k); return u ? (c * 10 + get('m')) / 1e3 : c / 100; }); };
class Columns {
  constructor() { this.rows = 0; this.words = []; this.last = {}; this.cols = {}; }
  add(k, v) { (this.cols[k] ??= []).push(letters(v)); }
  step(k, v) { this.add(k, v - (this.last[k] ?? 0)); this.last[k] = v; }
  word(k, w) { let i = this.words.indexOf(w); if (i < 0) i = this.words.push(w) - 1; this.add(k, i); return i; }
  /** three lengths, in centimetres when all are whole ones, else with the millimetres in a column of their own */
  place(l) { const fine = l.some(v => v % 10); this.add('u', fine ? 1 : 0); l.forEach((v, i) => { const c = Math.floor(v / 10); this.step('xyz'[i], c); if (fine) this.add('m', v - c * 10); }); }
  done() { return { rows: this.rows, words: this.words, cols: Object.fromEntries(Object.entries(this.cols).map(([k, l]) => [k, l.join('')])) }; }
}
const turned = (q, n, e) => { const a = q * Math.PI / 2 + n / TURN + e / FINE; return [+Math.cos(a).toFixed(4), +Math.sin(a).toFixed(4)]; };
/** a thing of a town street as a row; undefined when it has another form */
function thingRow(C, v) {
  const form = Object.keys(v).join(), flags = form === THING; if (!flags && form !== PLAIN || typeof v.seed !== 'string' || flags && FLAGS.some(f => typeof v[f] !== 'boolean')) return; const xyz = [v.x, v.y, v.z].map(mm), n = v.seed.match(/\d+/g) ?? []; if (xyz.includes(null) || n.some(d => String(+d) !== d || +d > 1e12) || v.seed.includes('#') || Math.abs(Math.hypot(v.rx, v.rz) - 1) > 1e-3) return;
  const A = Math.atan2(v.rz, v.rx), q = Math.floor(A / (Math.PI / 2)), a = A - q * Math.PI / 2, n_ = Math.round(a * TURN), e_ = Math.round((a - n_ / TURN) * FINE), e = !EXACT_TURN.has(v.t) ? 0 : [0, 1, -1, 2, -2].map(k => e_ + k).find(k => { const [x, z] = turned(q, n_, k); return x === short(v.rx) && z === short(v.rz); }); if (e === undefined) return;
  C.word('t', v.t); C.place(xyz); C.add('q', q); C.step('a', n_); if (EXACT_TURN.has(v.t)) C.add('e', e);
  const w = C.word('s', v.seed.replace(/\d+/g, '#')); n.forEach((d, i) => C.step('n' + w + '_' + i, +d)); C.add('f', flags ? FLAGS.reduce((b, f, i) => b + (v[f] ? 1 << i : 0), 0) : 16); return C.rows++;
}
function things({ rows, words, cols }) {
  const c = {}, last = {}; for (const k in cols) c[k] = numbers(cols[k]).values(); const get = k => c[k].next().value, step = k => last[k] = (last[k] ?? 0) + get(k);
  return Array.from({ length: rows }, () => { const v = { t: words[get('t')] }; [v.x, v.y, v.z] = placed(get, step); const [rx, rz] = turned(get('q'), step('a'), !EXACT_TURN.has(v.t) ? 0 : get('e')), w = get('s'); let i = 0; v.rx = rx; v.rz = rz; v.seed = words[w].replace(/#/g, () => step('n' + w + '_' + i++)); const f = get('f'); if (f < 16) FLAGS.forEach((k, j) => { v[k] = !!(f & 1 << j); }); return v; });
}
/** one person: kind, x, y, z, face, pose, two chances, seat */
function manRow(C, [kind, x, y, z, face, pose, r1, r2, seat]) {
  const at = [x, y, z].map(mm), n = [Math.round(face * 100), cents(seat)] /* half a degree of a turn is not seen */; if (at.includes(null) || n.includes(null) || !Number.isInteger(kind) || !Number.isInteger(pose) || r1 < 0 || r2 < 0) return;
  C.add('k', kind); C.place(at); C.add('f', n[0]); C.add('p', pose); C.add('r', chance(r1)); C.add('s', chance(r2)); C.step('h', n[1]); return C.rows++;
}
function men({ rows, cols }) {
  const c = {}, last = {}; for (const k in cols) c[k] = numbers(cols[k]).values(); const get = k => c[k].next().value, step = k => last[k] = (last[k] ?? 0) + get(k), r = n => n >= 200 ? (n - 200) / 1e4 : n / 100;
  return Array.from({ length: rows }, () => [get('k'), ...placed(get, step), get('f') / 100, get('p'), r(get('r')), r(get('s')), step('h') / 100]);
}

/** parts that follow each other by number, in one entry: { $: 203 }, { $: 204 }, { $: 205 } is { $: 203, n: 3 } */
function runs(l) {
  const out = []; for (const v of l) { const k = v && typeof v === 'object' && !Array.isArray(v) ? ['$', '#', '@', '~'].find(k => k in v) ?? '' : '', o = out.at(-1); if (k && o && typeof o === 'object' && k in o && v.n === undefined && o[k] + (o.n ?? 1) === v[k]) o.n = (o.n ?? 1) + 1; else out.push(k ? { ...v } : v); } return out;
}
/** plain data with parts that stand in several places: each part is written once. The patches of bare ground, more than half of all, get lists of their own */
export function packPlan(root) {
  const times = new Map(); (function look(v) { if (typeof v === 'number' && !Number.isFinite(v)) throw Error('first plan: ' + v); if (v === null || typeof v !== 'object') return; const n = times.get(v) ?? 0; times.set(v, n + 1); if (!n) for (const x of Object.values(v)) look(x); })(root);
  const at = new Map(), parts = [], owners = [], ground = [], corners = new Map(), points = []; let px = 0, pz = 0, last = 0;
  const T = new Columns(), M = new Columns(), H = new Columns(); // H: the corners of the houses of the town, whole centimetres. Such a part is a 0 in the list
  const crowd = l => { const out = []; for (let i = 0; i < l.length; i += MEN) { const p = l.slice(i, i + MEN), n = p.length === MEN ? manRow(M, p) : undefined; if (n === undefined) out.push(...p.map(short)); else out.push({ '~': n }); } return runs(out); };
  const corner = ([x, z]) => { const a = Math.round(x * 1e3), b = Math.round(z * 1e3), k = a + ' ' + b; if (!corners.has(k)) { corners.set(k, corners.size); points.push(a - px, b - pz); px = a; pz = b; } const i = corners.get(k), d = i - last; last = i; return d; };
  // the middle of a patch, to 10 cm, is the seed of its stones: a corner gives way by a millimetre or two when the short numbers would change it
  const middle = (q, k) => (Math.round(q[0][k] * 1e3) / 1e3 + Math.round(q[1][k] * 1e3) / 1e3 + Math.round(q[2][k] * 1e3) / 1e3 + Math.round(q[3][k] * 1e3) / 1e3) / 4;
  const steady = g => { const q = g.q.map(p => [...p]); for (const [k, v] of [[0, g.x], [1, g.z]]) for (let n = 0; n < 9 && middle(q, k).toFixed(1) !== v.toFixed(1); n++) q[0][k] += Math.sign(v - middle(q, k)) * 1e-3; return q; };
  const patch = g => { let o = owners.indexOf(g.own); if (o < 0) o = owners.push(g.own) - 1; ground.push([o, ...steady(g).map(corner), (g.k4 ? 16 + g.k4.reduce((n, v, i) => n + (v === 1 ? 1 << i : 0), 0) : 0) + (g.gone ? 32 : 0) + (g.close ? 64 : 0) + (g.to ? 128 : 0), ...(g.to ?? []).map(v => Math.round(v * 1e3))]); return { '#': ground.length - 1 }; };
  const plain = (v, exact) => Array.isArray(v) ? runs(v.map(x => put(x, exact))) : Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== undefined && !(v.a && v.len && 'nx' in v && LEFT.has(k))).map(([k, x]) => [k, typeof x === 'number' && LEVEL.has(k) && typeof v.k !== 'string' ? digits(x, 1e6) : k === 'people' && Array.isArray(x) && typeof (x[0] ?? 0) === 'number' ? crowd(x) : put(x, exact || EXACT.has(k) && !(k === 'h' && typeof v.k === 'string'))] /* a simple house behind the first row has its floors as a number, so a millimetre is enough for its height */));
  const put = (v, exact) => {
    if (typeof v === 'number') return exact ? v : short(v); if (v === undefined) return null; if (v === null || typeof v !== 'object') return v;
    if (v.k === 'g') { if (!at.has(v)) at.set(v, patch(v)); return at.get(v); }
    if (times.get(v) > 1) { if (!at.has(v)) { at.set(v, parts.length); parts.push(0); if (Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number' && cents(n) !== null && cents(n) / 100 === n)) v.forEach((n, i) => H.step('xz'[i], cents(n))); else parts[at.get(v)] = plain(v, exact); } return { $: at.get(v) }; }
    const n = thingRow(T, v); if (n !== undefined) return { '@': n };
    return plain(v, exact);
  };
  const tree = put(root); parts.forEach((p, i) => { if (Array.isArray(p)) parts[i] = runs(p); }); const flat = i => points.filter((_, k) => k % 2 === i).map(letters).join(''), wide = Array.from({ length: 8 }, (_, k) => ground.map(g => k < g.length ? letters(g[k]) : '').join(''));
  return { tree, parts, owners, ground: wide, points: [flat(0), flat(1)], things: T.done(), men: M.done(), homes: H.done().cols };
}
/** the length and the direction of each wall, as prep() in building.js calculates them */
function walls({ poly, E }) { for (const e of E) { const q = poly[(poly.indexOf(e.a) + 1) % poly.length], dx = q[0] - e.a[0], dz = q[1] - e.a[1]; e.len = Math.hypot(dx, dz); e.rx = dx / e.len; e.rz = dz / e.len; e.nx = -e.rz; e.nz = e.rx; } }
export function unpackPlan({ tree, parts, owners, ground, points, things: T, men: M, homes: H }) {
  const rows = things(T), folk = men(M);
  const made = [], hx = numbers(H.x ?? ''), hz = numbers(H.z ?? ''); let x_ = 0, z_ = 0, h_ = 0; parts.forEach((p, i) => { if (p === 0) made[i] = [(x_ += hx[h_]) / 100, (z_ += hz[h_++]) / 100]; });
  const P = [], [px, pz] = points.map(numbers); for (let i = 0, x = 0, z = 0; i < px.length; i++) P.push([(x += px[i]) / 1e3, (z += pz[i]) / 1e3]);
  const G = ground.map(numbers), moved = G[6].values(), aside = G[7].values(); /* only some patches have a way aside: `to` */
  let last = 0; const patches = G[0].map((o, i) => { const [a, b, c, d, f] = [1, 2, 3, 4, 5].map(k => G[k][i]); const q = [a, b, c, d].map(n => [...P[last += n]]), g = { own: owners[o], k: 'g', x: (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, z: (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, q }; if (f & 32) g.gone = true; if (f & 16) g.k4 = [1, 2, 4, 8].map(n => f & n ? 1 : .5); if (f & 128) g.to = [moved.next().value / 1e3, aside.next().value / 1e3]; if (f & 64) g.close = 1; return g; });
  const get = v => { if (v === null || typeof v !== 'object') return v; if (v['#'] !== undefined) return patches[v['#']]; if (v['@'] !== undefined) return rows[v['@']]; if (v.$ === undefined) return fill(Array.isArray(v) ? [] : {}, v); const i = v.$; return made[i] ?? fill(made[i] = Array.isArray(parts[i]) ? [] : {}, parts[i]); };
  const fill = (to, v) => { if (Array.isArray(v)) for (const x of v) { const k = x && typeof x === 'object' && ['$', '#', '@', '~'].find(k => k in x); if (k === '~') for (let i = 0; i < (x.n ?? 1); i++) to.push(...folk[x[k] + i]); else if (k && x.n > 1) { for (let i = 0; i < x.n; i++) to.push(get({ [k]: x[k] + i })); } else to.push(get(x)); } else { for (const k in v) to[k] = get(v[k]); if (to.E && to.poly) walls(to); } return to; };
  return get(tree);
}
