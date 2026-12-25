// The walking strips cut where the street changes, each with how busy it is: 0 = no shop beside it, 1 = shops all along.
const STEP = 10;
export function strips(walks, plots, route) {
  const full = {}; for (const k of ['north', 'south', ...route.ways.map(w => w.id)]) full[k] = new Float32Array(Math.ceil(route[k].length / STEP) + 1);
  const pts = []; for (const p of plots) if (p.shopish) for (const e of p.E) if (e.street) for (let t = 1; t < e.len; t += 2.5) pts.push([e.a[0] + e.rx * t, e.a[1] + e.rz * t, Math.min(2.5, e.len)]);
  const at = {}, box = new Map(), key = (x, z) => (x >> 5) + '_' + (z >> 5); for (const q of pts) { const k = key(q[0], q[1]); (box.get(k) ?? box.set(k, []).get(k)).push(q); }
  for (const k in full) { const used = new Map(); // each metre of shop front counts at the nearest place of the road, up to 26 m from its middle
    for (let s = 0; s < route[k].length; s += 5) { route[k].at(s, at); const i = at.x >> 5, j = at.z >> 5; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of box.get(a + '_' + b) ?? []) { const d = (q[0] - at.x) ** 2 + (q[1] - at.z) ** 2, u = used.get(q); if (d < 676 && (!u || d < u.d)) used.set(q, { d, s }); } }
    for (const [q, u] of used) full[k][u.s / STEP | 0] += q[2]; }
  const out = []; for (const w of walks) { const len = w.s1 - w.s0, n = Math.max(1, Math.round(len / 50)), parts = [];
    for (let i = 0; i < n; i++) { const s0 = w.s0 + len * i / n, s1 = w.s0 + len * (i + 1) / n; let m = 0, c = 0; for (let s = s0; s < s1; s += STEP / 2) { m += full[w.side][s / STEP | 0]; c++; } const busy = Math.min(1.5, m / c / STEP), kind = busy < .12 ? 0 : busy < .6 ? 1 : 2, l = parts.at(-1); if (l && l.kind === kind && s1 - l.s0 < 170) { l.busy = (l.busy * (l.s1 - l.s0) + busy * (s1 - s0)) / (s1 - l.s0); l.s1 = s1; } else parts.push({ side: w.side, s0, s1, busy, kind }); }
    parts.forEach((p, i) => { if (i) p.s0 += .9; if (i < parts.length - 1) p.s1 -= .9; }); out.push(...parts); } // room to turn round
  return out;
}
