// Where a landmark stands, and whether it obeys the rules (docs/CITY.md, "New landmarks"). Needs no graphics card.
//   node src/city/dev/place.mjs --lat=33.6012 --lon=73.0601         position, heading to the road, kerb distance
//   node src/city/dev/place.mjs --dir=north --s=2080 --off=8        the same from a place on the road: front 8 m behind the kerb
//   node src/city/dev/place.mjs liaquatBagh [--draft=1]             checks one landmark, or all of them without an id
import './drafts.mjs'; import { readFileSync } from 'node:fs';
const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), id = process.argv.slice(2).find(a => !a.startsWith('--'));
const root = new URL('../../../public/', import.meta.url); globalThis.fetch = async p => { const b = readFileSync(new URL('.' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), root)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const { buildRoute } = await import('../../core/route.js'), { loadMap } = await import('../../core/maps.js'), route = buildRoute(await loadMap('route')), KX = 111320 * Math.cos(33.6 * Math.PI / 180), n1 = v => +v.toFixed(1), deg = (x, z) => n1((Math.atan2(x, -z) * 180 / Math.PI + 360) % 360);
if (arg.lat || arg.s) {
  let x, z; if (arg.lat) { x = (+arg.lon - 73.065) * KX; z = (33.6 - +arg.lat) * 110574; } else { const p = route[arg.dir ?? 'north'].at(+arg.s, {}), k = p.w / 2 + +(arg.off ?? 6); x = p.x - p.rx * k; z = p.z - p.rz * k; }
  console.log(`x ${n1(x)}, z ${n1(z)}   lat ${(33.6 - z / 110574).toFixed(6)}, lon ${(73.065 + x / KX).toFixed(6)}`); const north = route.north.nearest(x, z).s; for (const [name, Q] of Object.entries({ north: route.north, south: route.south })) { const m = Q.nearest(x, z), p = Q.at(m.s, {}), side = (x - p.x) * p.rx + (z - p.z) * p.rz; console.log(`  ${name} ${n1(m.s)}: ${n1(Math.abs(side) - p.w / 2)} m ${side < 0 ? 'left' : 'right'} of the kerb, front to the road = heading ${deg(side < 0 ? p.rx : -p.rx, side < 0 ? p.rz : -p.rz)}, ground of the road ${n1(p.y)}`); } console.log(`  north metres ${n1(north)}`);
} else {
  globalThis.postMessage = d => { if (d.error) throw new Error(d.error); }; const W = await import('../worker.js'); globalThis.onmessage({ data: { base: '' } }); const w = await W.inspect(), { testPlace } = await import('./placetest.mjs'), list = w.spots.filter(l => !id || l.id === id); let bad = 0;
  if (!list.length) { console.log(id ? `no landmark ${id} in the lists` : 'no landmarks in the lists'); process.exit(id ? 1 : 0); }
  for (const l of list) { const { faults, info } = testPlace(w, W, l); bad += faults.length; console.log(`${faults.length ? 'BAD ' : 'ok  '} ${l.id}  x ${n1(l.x)}, z ${n1(l.z)}, heading ${deg(l.nx, l.nz)}`); for (const t of info) console.log('       ' + t); for (const t of faults) console.log('  BAD  ' + t); } process.exit(bad ? 1 : 0);
}
