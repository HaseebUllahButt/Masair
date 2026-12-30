// Every bike, car, thing and person beside Murree Road stands on the ground that is drawn. The plan (layout.js) puts them on a smooth line, Net.land; the drawn ground has
// kerbs, dips behind them and lane mouths. After the plan is made, tools/feet.mjs --save measures the drawn ground under each wheel and foot and writes heights.js. Here the plan takes it over.
import { PARKED } from './sizes.js';
const SET = [...Array(94)].map((_, i) => String.fromCharCode(33 + i)).filter(c => !'"\\`'.includes(c)), AT = new Map(SET.map((c, i) => [c, i - 45])); // -45 to 45
export const QUARTER = Math.PI / 720, MOST = 45; // tilts are counted in quarters of a degree, heights in centimetres
export const letter = v => SET[Math.max(-45, Math.min(45, Math.round(v))) + 45];
export const valueOf = c => AT.get(c) ?? 0;
/** how many numbers a thing has: a bike its height and the tilt to the front, a car also the tilt to the side */
export const count = it => it.t === 'bike' ? 2 : PARKED.includes(it.t) ? 3 : 1;
/** three letters that change when anything in the block came, went or moved. Then its saved heights are old and nobody takes them */
export function mark(c) {
  let h = 2166136261; const add = v => { h = Math.imul(h ^ (Math.round(v * 100) | 0), 16777619); };
  for (const i of c.items) { add(i.x); add(i.z); add(i.t.length); } for (let k = 0; k < c.people.length; k += 9) { add(c.people[k + 1]); add(c.people[k + 2]); add(c.people[k + 3]); }
  h >>>= 0; return SET[h % 91] + SET[(h / 91 | 0) % 91] + SET[(h / 8281 | 0) % 91];
}
/** sort and tilts of a parked vehicle in one number: vehicles of other lists have no tilt and stay as they were */
export const packTilt = (t, i) => t + 16 * (((i.pitch ?? 0) + 91) % 91 * 91 + ((i.roll ?? 0) + 91) % 91), tiltOf = v => { const c = v / 16 | 0, f = n => (n > 45 ? n - 91 : n) * QUARTER; return [v & 15, f(c / 91 | 0), f(c % 91)]; };
/** the saved heights go into the plan. Returns the blocks with old heights */
export function settle(cells, heights) {
  const old = []; for (const [id, c] of cells) { const t = heights[id]; if (!t) continue; if (!t.startsWith(mark(c))) { old.push(id); continue; } let k = 3; const next = () => valueOf(t[k++]);
    for (const it of c.items) { const cm = next(); if (cm) it.y = +(it.y + cm / 100).toFixed(3); if (count(it) > 1) { const p = next(); if (p) it.pitch = p; } if (count(it) > 2) { const r = next(); if (r) it.roll = r; } }
    for (let i = 0; i < c.people.length; i += 9) { const cm = next(); if (cm) c.people[i + 2] = +(c.people[i + 2] + cm / 100).toFixed(3); } }
  return old;
}
export const walkName = w => w.side + Math.round(w.s0);
/** how far the drawn ground lies over (or under) the pavement line at s metres of a walking strip, o metres from the kerb. rest: decimetres from the start, then centimetres at .78, 1.1 and 1.42 m from the kerb, and so on (walk-heights.js) */
export function restAt(w, s, o) {
  const r = w.rest; if (!r) return 0; const d = (s - w.s0) * 10; let i = 0; while (i + 4 < r.length && r[i + 4] < d) i += 4; const j = Math.min(i + 4, r.length - 4), k = j === i ? 0 : Math.max(0, Math.min(1, (d - r[i]) / (r[j] - r[i]))), t = Math.max(0, Math.min(2, (o - .78) / .32)), l = t < 1 ? 1 : 2;
  const a = r[i + l] + (r[j + l] - r[i + l]) * k, b = r[i + l + 1] + (r[j + l + 1] - r[i + l + 1]) * k; return (a + (b - a) * (t - l + 1)) / 100;
}
