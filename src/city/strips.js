// The walking strips cut where the street changes, each with how busy it is: 0 = no shop beside it, 1 = shops all along.
const STEP = 10;
// What a film shows counts before the shops, in metres of that road. Murree Road north, ride film of 6 November 2026: from 852 to 930 m a bare walk along the garden wall (the houses
// behind the wall counted as shops), then buyers and people who wait beside the parked loaders and cars.
const SEEN = [{ side: 'north', s0: 852, s1: 930, busy: .04 }, { side: 'north', s0: 930, s1: 1000, busy: 1 },
  // Waris Khan, f051 to f067, counted in .pindi-data/real/waris-khan-life.md: 0 to 2 people in a frame before the closed shutters, 1 to 4 from the Honda shop to the coolers, 4 to 5 at Kohati Bazar, some of them standing
  { side: 'north', s0: 3506, s1: 3728, busy: .12 }, { side: 'north', s0: 3728, s1: 3880, busy: .2 }, { side: 'north', s0: 3880, s1: 3942, busy: .35 }];
/** true where a film shows a pavement with almost nobody: layout.js puts no one there */
export const bareWalk = (side, s) => SEEN.some(q => q.side === side && q.busy < .1 && s > q.s0 && s < q.s1);
/** cuts one walk at the ends of the stretches of the film */
const cut = w => { const at = [w.s0, ...new Set(SEEN.flatMap(q => q.side === w.side ? [q.s0, q.s1] : []).filter(s => s > w.s0 + 17 && s < w.s1 - 17)), w.s1]; return at.slice(1).map((s1, i) => { const s0 = at[i], m = (s0 + s1) / 2; return { side: w.side, s0: s0 + (i ? .9 : 0), s1: s1 - (i < at.length - 2 ? .9 : 0), seen: SEEN.find(q => q.side === w.side && m > q.s0 && m < q.s1) }; }); };
export function strips(walks, plots, route) {
  const full = {}; for (const k of ['north', 'south', ...route.ways.map(w => w.id)]) full[k] = new Float32Array(Math.ceil(route[k].length / STEP) + 1);
  const pts = []; for (const p of plots) if (p.shopish) for (const e of p.E) if (e.street) for (let t = 1; t < e.len; t += 2.5) pts.push([e.a[0] + e.rx * t, e.a[1] + e.rz * t, Math.min(2.5, e.len)]);
  const at = {}, box = new Map(), key = (x, z) => (x >> 5) + '_' + (z >> 5); for (const q of pts) { const k = key(q[0], q[1]); (box.get(k) ?? box.set(k, []).get(k)).push(q); }
  for (const k in full) { const used = new Map(); // each metre of shop front counts at the nearest place of the road, up to 26 m from its middle
    for (let s = 0; s < route[k].length; s += 5) { route[k].at(s, at); const i = at.x >> 5, j = at.z >> 5; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of box.get(a + '_' + b) ?? []) { const d = (q[0] - at.x) ** 2 + (q[1] - at.z) ** 2, u = used.get(q); if (d < 676 && (!u || d < u.d)) used.set(q, { d, s }); } }
    for (const [q, u] of used) full[k][u.s / STEP | 0] += q[2]; }
  const out = []; for (const w of walks.flatMap(cut)) { if (w.seen) { const busy = w.seen.busy; out.push({ side: w.side, s0: w.s0, s1: w.s1, busy, seen: true, kind: busy < .12 ? 0 : busy < .6 ? 1 : 2 }); continue; } const len = w.s1 - w.s0, n = Math.max(1, Math.round(len / 50)), parts = [];
    for (let i = 0; i < n; i++) { const s0 = w.s0 + len * i / n, s1 = w.s0 + len * (i + 1) / n; let m = 0, c = 0; for (let s = s0; s < s1; s += STEP / 2) { m += full[w.side][s / STEP | 0]; c++; } const busy = Math.min(1.5, m / c / STEP), kind = busy < .12 ? 0 : busy < .6 ? 1 : 2, l = parts.at(-1); if (l && l.kind === kind && s1 - l.s0 < 170) { l.busy = (l.busy * (l.s1 - l.s0) + busy * (s1 - s0)) / (s1 - l.s0); l.s1 = s1; } else parts.push({ side: w.side, s0, s1, busy, kind }); }
    parts.forEach((p, i) => { if (i) p.s0 += .9; if (i < parts.length - 1) p.s1 -= .9; }); out.push(...parts); } // room to turn round
  return out;
}
