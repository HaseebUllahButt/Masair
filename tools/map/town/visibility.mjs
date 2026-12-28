// The terrain and the walls are immutable. Both threads read the same arrays.
import { Worker, workerData, parentPort } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { trace } from '../../../src/town/look-round.js';
import { blocks, hash } from '../../checks/blocks.mjs';

function run({ map, jobs, key, high, force }) {
  const read = blocks('sight', key, force);
  const deck = b => high.has(b);
  return jobs.map(([tile, points, stamp]) =>
    read(tile, [points, stamp], () => points.map(p => trace(map, p, deck))));
}
if (parentPort && workerData?.sight) parentPort.postMessage(run(workerData));

// A ray cannot leave the square extending R metres on all sides. Include
// the rounded 16 m ground sample and the precomputed high points in it.
export async function visibility(map, stands, high) {
  const { x0, z0, R, TW, TH, GW, GH, wall, top, who, wide, floor, names, rays } = map;
  const key = [process.version, x0, z0, R, rays, [...high], ...[
    './visibility.mjs', '../../../src/town/look-round.js', '../../../src/city/sizes.js', '../../checks/blocks.mjs'
  ].map(path => hash(readFileSync(new URL(path, import.meta.url))))];
  const side = 128, reach = Math.ceil((R + 16) / side);
  const tiles = new Map();
  function stamp(i, j) {
    const tile = i + '_' + j;
    if (tiles.has(tile)) return tiles.get(tile);
    const h = createHash('sha256');
    const ids = new Set();
    for (let z = j * side; z < Math.min(TH, (j + 1) * side); z++) {
      const a = z * TW + i * side, b = z * TW + Math.min(TW, (i + 1) * side);
      h.update(wall.subarray(a, b)).update(top.subarray(a, b)).update(who.subarray(a, b));
      for (let k = a; k < b; k++) if (who[k]) ids.add(who[k]);
    }
    for (let z = j * side / 16; z < Math.min(GH, (j + 1) * side / 16); z++) {
      const a = z * GW + i * side / 16, b = z * GW + Math.min(GW, (i + 1) * side / 16);
      h.update(wide.subarray(a, b)).update(floor.subarray(a, b));
    }
    const value = h.update(JSON.stringify([...ids].map(k => names[k]))).digest('hex');
    tiles.set(tile, value);
    return value;
  }
  const groups = new Map();
  stands.forEach(([x, , z], index) => {
    const i = Math.floor((x - x0) / side), j = Math.floor((z - z0) / side), tile = i + '_' + j;
    if (!groups.has(tile)) groups.set(tile, { i, j, indices: [] });
    groups.get(tile).indices.push(index);
  });
  const jobs = [];
  for (const [tile, { i, j, indices }] of groups) {
    const area = [];
    for (let u = i - reach; u <= i + reach; u++) for (let v = j - reach; v <= j + reach; v++) {
      if (u >= 0 && v >= 0 && u * side < GW * 16 && v * side < GH * 16) area.push([u, v, stamp(u, v)]);
    }
    jobs.push([tile, indices.map(k => stands[k]), hash(JSON.stringify(area))]);
  }
  const data = { sight: true, map, key, high, force: process.argv.includes('--all') || process.argv.includes('--full') };
  let extra = [];
  if (jobs.length > 1 && (process.env.PQ_WORKERS ?? String(Math.min(2, availableParallelism()))) === '2') {
    const other = jobs.splice(Math.floor(jobs.length / 2));
    const worker = new Worker(new URL(import.meta.url), { workerData: { ...data, jobs: other } });
    extra = new Promise((resolve, reject) => {
      worker.once('message', resolve).once('error', reject).once('exit', () => reject(Error('Missing sight lists')));
    });
  }
  const rows = run({ ...data, jobs }).concat(await extra), result = [];
  let n = 0;
  for (const { indices } of groups.values()) {
    const row = rows[n++];
    indices.forEach((k, i) => { result[k] = row[i]; });
  }
  return result;
}
