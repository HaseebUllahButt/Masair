// Fails when a power pole stands without a line (the owner, 25 December 2026: "wires aren't connected").   wq main node src/city/dev/wires.mjs [--list]
import { check } from '../../../tools/checks/finished.mjs';
if (import.meta.main) {
  // Any argument requests the extra line, including --full.
  const words = process.argv.slice(2);
  const { log, finish } = check(import.meta.url, [], false, words.length ? [...words, '--list'] : words);
  const { loadCity } = await import('./city-inputs.mjs');
  const bad = wires(await loadCity(), log, process.argv[2]);
  finish(!bad);
  process.exit(bad ? 1 : 0);
}
export function wires({ w }, log, list) {
const { route } = w;
const poles = [], spans = [], drops = new Map(); for (const c of w.cells.values()) { for (const i of c.items) if (i.t === 'pole' || i.t === 'transformer') poles.push(i); for (const x of c.wires) if (x.to) drops.set(x.a, (drops.get(x.a) ?? 0) + 1); else if (x.a) spans.push(x); }
const deg = new Map(); for (const s of spans) for (const p of [s.a, s.b]) deg.set(p, (deg.get(p) ?? 0) + 1); const n = [0, 0, 0], city = [0, 0, 0]; const l = [];
for (const p of poles) { let b; for (const Q of [route.north, route.south]) { const q = Q.nearest(p.x, p.z); if (!b || q.d < b.d) b = { ...q, t: Q.tag }; } const d = Math.min(2, deg.get(p) ?? 0); n[d]++; const c = b.t[0] === 'n' ? b.s < 9900 : b.s > 11400; if (c) city[d]++; if (d < 1) l.push(`${b.t} ${Math.round(b.s)} ${drops.get(p) ?? 0}`); }
const ends = poles.filter(p => (deg.get(p) ?? 0) === 1), bare = poles.filter(p => p.bare).length; log('plain lamps', bare, 'line ends', ends.length, 'of them into a house', ends.filter(p => drops.get(p)).length); log(`poles ${poles.length}: no line ${n[0]}, line end ${n[1]}, two sides ${n[2]}. City only: ${city.join(' / ')}. spans ${spans.length}, to houses ${[...drops.values()].reduce((a, b) => a + b, 0)}`); const bad = poles.filter(p => !p.bare && !deg.get(p)).length; if (list) log(l.slice(0, 60).join(', ')); log(bad ? `FAULTS ${bad}: poles without a line` : 'every pole has a line'); return bad;
}
