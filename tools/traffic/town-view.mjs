// Masair. Does a street feel dead? Somebody rides along it at 30 km/h (50 in Islamabad) and looks ahead. This counts the vehicles that he can see:
// at most 120 m away, in front of him, and not behind houses.
// node tools/traffic/town-view.mjs --roads=saidpur,sixth [--isb] [--mode=night] [--seed=1]
import { readFileSync } from 'node:fs';
import { route, town } from '../drawn.mjs';
import { Drivers, KINDS, lanesOf } from '../../src/ride/drivers.js';
import { Locals } from '../../src/town/traffic.js';

const arg = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const mode = arg.mode ?? 'night', seed = +(arg.seed ?? 1), pack = !!arg.isb, speed = (pack ? 50 : 30) / 3.6, hz = 40;
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
for (const name of String(arg.roads).split(',')) {
  const L = town.streets.filter(S => S.path && !S.shut && S.lanes !== 0 && !!S.pack === pack && (S.name ?? '').toLowerCase().startsWith(name) && S.path.length > 120).sort((a, b) => b.path.length - a.path.length).slice(0, 2);
  for (const S of L) {
    const D = new Drivers(lanesOf(route), { sizes, seed }), T = D.locals = new Locals(D, town, sizes, seed); T.read();
    D.use(Object.keys(KINDS), mode === 'night'); D.level = mode === 'night' ? 'normal' : mode;
    await T.walkers.read(async n => JSON.parse(readFileSync(new URL('../../public/map/' + n + '.json', import.meta.url))), [...town.cells.keys()]);
    const end = Math.min(S.path.length - 10, 1000); let s = 10, seen = 0, some = 0, n = 0, empty = 0, longest = 0, first = true;
    while (s < end) {
      const p = S.path.at(s, {}), lat = S.oneway ? 0 : -p.w / 4; D.locate(p.x + p.rx * lat, p.z + p.rz * lat, speed, p.a, first, p.y); first = false; D.step(1 / hz); T.step(1 / hz, { heading: p.a }); s += speed / hz;
      let k = 0; const dx = Math.cos(p.a), dz = Math.sin(p.a);
      for (const c of T.cars) { const x = c.x - p.x, z = c.z - p.z, d = Math.hypot(x, z); if (d < 120 && x * dx + z * dz > d * .7 && !T.hidden(c.x, c.z)) k++; }
      n++; seen += k; if (k) { some++; empty = 0; } else longest = Math.max(longest, empty += 1 / hz);
    }
    console.log(`${S.name}, street ${S.id}, ${mode}, seed ${seed}: ${Math.round(end)} m, sees ${(seen / n).toFixed(1)} vehicles, at least one ${(100 * some / n).toFixed(0)} % of the time, longest without ${longest.toFixed(0)} s`);
  }
}
