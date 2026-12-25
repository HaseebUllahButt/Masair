// Does the beat settle soon, and stay? At most two sizes and one try for 60 in a ride. Simulated phones and browsers, no browser needed: slow graphics, slow script, heat, and a
// browser that gives only 30 pictures a second, or 120, or changes in mid-ride. Each case runs with and without the card's own time.
import { Load, Pace } from '../src/core/quality.js';
const Hz = n => 1000 / n, full = s => s === 1, cases = {
  'fast phone': { gpu: 9, js: 5, want: full, fps: 60 }, 'slow graphics (22 ms at full size)': { gpu: 22, js: 5, want: s => s >= 0.72 && s <= 0.88, fps: 55 }, 'slow script (24 ms)': { gpu: 9, js: 24, want: s => s >= 0.9, fps: 30, even: true },
  'script 14 ms and hitches': { gpu: 9, js: 13, hitch: 0.03, want: s => s >= 0.9 }, 'very slow graphics (60 ms)': { gpu: 60, js: 5, want: s => s <= 0.8 }, 'menus, and stalls of 50 ms': { gpu: 9, js: 9, hitch: 0.05, long: 50, menus: true, want: s => s >= 0.9 },
  'gets hot after 60 s': { gpu: 11, js: 5, hot: 60, want: s => s < 0.95 && s >= 0.72, fps: 55 }, 'graphics 34 ms: no size reaches 60': { gpu: 34, js: 5, want: s => s >= 0.72, fps: 30, even: true },
  'browser gives 30': { gpu: 9, js: 5, hz: () => 30, want: full, fps: 30, even: true }, 'browser gives 30, card 20 ms': { gpu: 20, js: 5, hz: () => 30, want: full, fps: 30, even: true }, 'browser gives 30, not known at the start': { gpu: 14, js: 5, hz: () => 30, blind: true, want: full, fps: 30, even: true },
  'browser gives 30, script stalls for 20 s': { gpu: 14, js: 20, stall: [60e3, 80e3], hz: () => 30, want: s => s >= 0.9, fps: 30, even: true }, 'script stalls for 20 s': { gpu: 9, js: 8, stall: [60e3, 80e3], want: full, fps: 60, even: true },
  'browser gives 120, phone': { gpu: 9, js: 5, hz: () => 120, phone: true, want: full, fps: 60, even: true }, 'browser gives 120, computer': { gpu: 9, js: 5, hz: () => 120, want: full, fps: 58 },
  'from 60 to 30 in mid-ride': { gpu: 14, js: 5, hz: t => t < 90e3 ? 60 : 30, want: s => s >= 0.96, fps: 30, even: true }, 'from 30 to 60 in mid-ride': { gpu: 14, js: 5, hz: t => t < 90e3 ? 30 : 60, want: s => s >= 0.9, fps: 58 }, 'from 30 to 60 in a pause, card 20 ms': { gpu: 20, js: 5, menus: true, hz: t => t < 90e3 ? 30 : 60, want: s => s >= 0.72 && s <= 0.95, fps: 55 },
  // a computer that is busy with other programs: less work (Load) comes before fewer pictures, and all the work comes back
  'busy computer, less work is enough': { gpu: 9, js: 16, eases: true, want: s => s >= 0.9, fps: 57, load: [1, 2] }, 'busy computer, 60 is out of reach': { gpu: 9, js: 38, eases: true, want: s => s >= 0.9, fps: 30, even: true, load: [3, 3] },
  // other programs hold the card or the browser: the page and the card's own time are fine, and still every third picture is late
  'jam in the first 5 s': { gpu: 8, js: 7, jam: [0, 5e3], want: full, fps: 60, even: true }, 'jam all the time': { gpu: 8, js: 7, jam: [0, 1e9], want: s => s >= 0.9, fps: 28, beats: 3 },
  'busy computer for 30 s': { gpu: 9, js: 7, eases: true, stall: [30e3, 60e3], stalled: 26, want: s => s >= 0.9, fps: 58, even: true, load: [0, 0] },
};
let bad = 0; for (const [name, c] of Object.entries(cases)) for (const told of [true, false]) for (const queue of [0, 1]) { // queue: the card may be one picture behind. Without its time a few late frames then look like hitches, so a little is allowed there
  let changes = 0, beats = 0, when = 0, t = 0, g0 = 0, free = 0, last = 0, seed = 7; const load = new Load(), p = new Pace({ minScale: 0.72 }, () => changes++, told ? { get ms() { return g0; }, clear() {} } : null, c.eases || c.js > 12 ? load : null), hz = c.hz ?? (() => 60), rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, end = 240e3, tail = [], gaps = [];
  p.told = () => { beats++; when ||= t; }; p.scale = 0.9; if (!c.blind) p.rhythm(Hz(hz(0)));
  while (t < end) {
    const L = Hz(hz(t)), menu = !!c.menus && t % 60e3 > 50e3, tick = x => Math.max(1, Math.ceil((x - t) / L - 0.02)) * L; if (!p.due(t, !menu, menu, c.phone)) { t += L; continue; }
    const ms = t - last, g = c.gpu * (c.hot && t > c.hot * 1000 ? 1.8 : 1) * (0.4 + 0.6 * p.scale ** 2) * (0.95 + rnd() * 0.1), j = (c.stall && t > c.stall[0] && t < c.stall[1] ? c.stalled ?? 70 : c.js) * (c.eases ? [1, .85, .72, .62][load.level] : 1) * (0.9 + rnd() * 0.2) + (rnd() < (c.hitch ?? 0) ? c.long ?? 30 : 0); last = t; g0 = g; p.add(ms, j, !menu); if (t > end * 0.6 && !menu && ms < 200) { gaps.push(ms); tail.push(p.scale); }
    free = Math.max(free, t) + g; t += tick(Math.max(t + j, free - queue * L)) + (c.jam && p.beat === 1 && t >= c.jam[0] && t < c.jam[1] && rnd() < 0.35 ? L : 0);
  }
  const mid = l => [...l].sort((a, b) => a - b)[l.length >> 1], size = mid(tail), m = mid(gaps), fps = 1000 * gaps.length / gaps.reduce((a, b) => a + b, 0), even = gaps.filter(g => Math.abs(g - m) < 2).length / gaps.length;
  const guess = !told && queue ? 0.88 : 1, ok = (c.want(size) || (guess < 1 && size >= 0.72 && c.gpu * (c.hot ? 1.8 : 1) > 19)) && changes <= (c.menus ? 8 : told && !c.blind ? 2 : 4) && beats <= (c.beats ?? (c.stall || c.hot || !told ? 3 : 2)) && !(c.load && (load.level < c.load[0] || load.level > c.load[1])) && !(fps < (c.fps ?? 0) * 0.95 * guess) && !(c.even && even < 0.93 && !(guess < 1 && c.gpu > 30)); if (!ok) bad++; console.log(`${ok ? 'good' : 'BAD '} ${name}${told ? '' : ', card time unknown'}${queue ? ', queued' : ''}: size ${size.toFixed(2)}, ${changes} sizes, ${beats} beats${when ? ' first at ' + (when / 1000).toFixed(1) + ' s' : ''}, ${fps.toFixed(0)} a second, ${Math.round(even * 100)}% even, limit ${p.limit.toFixed(1)}`);
}
console.log(bad ? `${bad} BAD` : 'all good'); process.exitCode = bad ? 1 : 0;
