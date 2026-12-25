// Does the picture size settle well? Simulated phones: a slow graphics card, a slow script, both fast, and one that gets hot. No browser needed.
import { Pace } from '../src/core/quality.js';
const tick = 1000 / 60, cases = {
  'fast phone': { gpu: 9, js: 5, want: s => s === 1 }, 'slow graphics (22 ms at full size)': { gpu: 22, js: 5, want: s => s >= 0.78 && s <= 0.88 }, 'slow script (24 ms)': { gpu: 9, js: 24, want: s => s >= 0.9 },
  'script 14 ms and hitches': { gpu: 9, js: 14, hitch: 0.03, want: s => s >= 0.9 }, 'very slow graphics (60 ms)': { gpu: 60, js: 5, want: s => s <= 0.8 }, 'as in the ride of the owner: menus, and stalls of 50 ms': { gpu: 9, js: 9, hitch: 0.05, long: 50, menus: true, want: s => s >= 0.9 },
  'card measured, script late': { gpu: 9, js: 24, told: true, want: s => s >= 0.9 }, 'card measured, card late': { gpu: 22, js: 5, told: true, want: s => s >= 0.74 && s <= 0.88 },
  'gets hot after 60 s': { gpu: 11, js: 5, hot: 60, want: s => s < 0.9 && s > 0.72 },
};
let bad = 0; for (const [name, c] of Object.entries(cases)) {
  let changes = 0, t = 0; let g0 = 0; const p = new Pace({ minScale: 0.72 }, () => changes++, c.told ? { get ms() { return g0; }, clear() {} } : null); p.scale = 0.9; let sum = 0, n = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, end = 240e3, tail = [];
  while (t < end) { const g = c.gpu * (c.hot && t > c.hot * 1000 ? 1.9 : 1) * p.scale ** 2 * (0.95 + rnd() * 0.1); g0 = g; const j = c.js * (0.9 + rnd() * 0.2) + (rnd() < (c.hitch ?? 0) ? c.long ?? 30 : 0); let ms = Math.max(1, Math.ceil(Math.max(g, j) / tick - 0.02)) * tick; t += ms; const menu = c.menus && t % 60e3 > 50e3; if (menu) { ms = 1000; t += 1000; } p.add(ms, j, !menu); if (menu) continue; if (t > end / 2) { sum += ms; n++; tail.push(p.scale); } }
  tail.sort((a, b) => a - b); const mid = tail[tail.length >> 1], ok = c.want(mid) && changes < 30; if (!ok) bad++; console.log(`${ok ? 'good' : 'BAD '} ${name}: size ${mid.toFixed(2)}, ${changes} changes in 4 minutes, ${(1000 * n / sum).toFixed(0)} pictures a second`);
}
process.exitCode = bad ? 1 : 0;
