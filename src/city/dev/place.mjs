// Where a landmark stands, and whether it obeys the rules (docs/CITY.md, "New landmarks"). Needs no graphics card.
//   node src/city/dev/place.mjs --lat=33.6012 --lon=73.0601         position, heading to the road, kerb distance
//   node src/city/dev/place.mjs --dir=north --s=2080 --off=8        the same from a place on the road: front 8 m behind the kerb
//   node src/city/dev/place.mjs liaquatBagh [--draft=1]             checks one landmark, or all of them without an id
import './drafts.mjs';
import { check } from '../../../tools/checks/finished.mjs';
const KX = 111320 * Math.cos(33.6 * Math.PI / 180), n1 = v => +v.toFixed(1), deg = (x, z) => n1((Math.atan2(x, -z) * 180 / Math.PI + 360) % 360);
if (import.meta.main) {
const { log, finish } = check(import.meta.url, ['src/city/dev/drafts.mjs']);
const { serveMap, loadCity } = await import('./city-inputs.mjs');
const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), id = process.argv.slice(2).find(a => !a.startsWith('--'));
if (arg.lat || arg.s) {
  serveMap();
  const { buildRoute } = await import('../../core/route.js'), { loadMap } = await import('../../core/maps.js'), route = buildRoute(await loadMap('route'));
  let x, z; if (arg.lat) { x = (+arg.lon - 73.065) * KX; z = (33.6 - +arg.lat) * 110574; } else { const p = route[arg.dir ?? 'north'].at(+arg.s, {}), k = p.w / 2 + +(arg.off ?? 6); x = p.x - p.rx * k; z = p.z - p.rz * k; }
  log(`x ${n1(x)}, z ${n1(z)}   lat ${(33.6 - z / 110574).toFixed(6)}, lon ${(73.065 + x / KX).toFixed(6)}`); const north = route.north.nearest(x, z).s; for (const [name, Q] of Object.entries({ north: route.north, south: route.south })) { const m = Q.nearest(x, z), p = Q.at(m.s, {}), side = (x - p.x) * p.rx + (z - p.z) * p.rz; log(`  ${name} ${n1(m.s)}: ${n1(Math.abs(side) - p.w / 2)} m ${side < 0 ? 'left' : 'right'} of the kerb, front to the road = heading ${deg(side < 0 ? p.rx : -p.rx, side < 0 ? p.rz : -p.rz)}, ground of the road ${n1(p.y)}`); } log(`  north metres ${n1(north)}`);
  finish(true);
} else {
  const bad = await places(await loadCity(), log, id);
  finish(!bad);
  process.exit(bad ? 1 : 0);
}
}
export async function places(city, log, id) {
  const { w } = city, { landmarkChecks } = await import('./placetest.mjs'), testPlace = landmarkChecks(city), list = w.spots.filter(l => !id || l.id === id); let bad = 0;
  if (!list.length) { log(id ? `no landmark ${id} in the lists` : 'no landmarks in the lists'); return id ? 1 : 0; }
  for (const l of list) { const { faults, info } = testPlace(l); bad += faults.length; log(`${faults.length ? 'BAD ' : 'ok  '} ${l.id}  x ${n1(l.x)}, z ${n1(l.z)}, heading ${deg(l.nx, l.nz)}`); for (const t of info) log('       ' + t); for (const t of faults) log('  BAD  ' + t); } return bad;
}
