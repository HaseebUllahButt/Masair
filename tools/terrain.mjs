// The ground heights for tools that run without a browser: the wide grid and the fine pieces at the lake stops.
import { readInput as readFileSync } from './checks/finished.mjs';
import { withHeight } from '../src/core/maps.js';
export function readTerrain(root) {
  const floats = n => new Float32Array(Uint8Array.from(readFileSync(root + 'public/map/' + n)).buffer), t = JSON.parse(readFileSync(root + 'public/map/terrain.json', 'utf8'));
  if (t.fine?.length) { const f = floats('terrain_fine.bin'); t.fine = t.fine.map(p => ({ ...p, data: f.subarray(p.at, p.at + p.nx * p.nz) })); }
  return withHeight({ ...t, data: floats('terrain.bin') });
}
