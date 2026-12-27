// Exact inputs for one independent block, crossing or street. Store the raw
// counts and faults, then apply the original limits to the combined report.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { threadId } from 'node:worker_threads';

export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const cache = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'pindi-checks');
export function save(file, data) {
  const tmp = file + '.' + process.pid + '.' + threadId;
  writeFileSync(tmp, data);
  renameSync(tmp, file);
}

export function blocks(test, common, force = process.argv.includes('--all') || process.argv.includes('--full')) {
  const dir = join(cache, test);
  try { if (common) mkdirSync(dir, { recursive: true }); } catch { common = null; }
  return (id, local, run) => {
    if (!common) return run?.();
    const file = join(dir, hash(String(id)) + '.json');
    const key = hash(JSON.stringify([common, id, local]));
    if (!force) {
      try {
        const [sum, json] = JSON.parse(readFileSync(file));
        if (sum === hash(key + json)) return JSON.parse(json);
      } catch { /* miss */ }
    }
    if (!run) return;
    const result = run();
    try {
      const json = JSON.stringify(result);
      save(file, JSON.stringify([hash(key + json), json]));
    } catch (e) { console.error('Could not save block:', e.message); }
    return result;
  };
}

// Keep the order of first occurrence within a block. A global fault limit or
// a percentage must only be applied after all blocks have been combined.
export function report(initial) {
  const count = { ...initial }, faults = new Map();
  const fault = (kind, detail) => {
    if (!faults.has(kind)) faults.set(kind, []);
    faults.get(kind).push(detail);
  };
  function measure(run) {
    const before = { ...count }, start = new Map([...faults].map(([key, list]) => [key, list.length]));
    run();
    const totals = {}, errors = [];
    for (const k in count) {
      if (count[k] !== before[k]) totals[k] = count[k] - (before[k] ?? 0);
      if (k in before) count[k] = before[k]; else delete count[k];
    }
    for (const [key, list] of faults) {
      const added = list.splice(start.get(key) ?? 0);
      if (added.length) errors.push([key, added]);
      if (!start.has(key)) faults.delete(key);
    }
    return { totals, errors };
  }
  function combine(rows) {
    for (const { totals, errors } of rows) {
      for (const k in totals) count[k] = (count[k] ?? 0) + totals[k];
      for (const [key, list] of errors) for (const t of list) fault(key, t);
    }
  }
  return { count, faults, fault, measure, combine };
}

// Many vertices of a house share the same horizontal position. Never round a
// coordinate. A hash collision costs another distance calculation.
export function distances(deep) {
  const xs = new Float64Array(4096), zs = new Float64Array(4096), ds = new Float64Array(4096);
  const owner = new Array(4096);
  return (poly, x, z) => {
    const k = ((x * 179) ^ (z * 349)) & 4095;
    if (owner[k] === poly && xs[k] === x && zs[k] === z) return ds[k];
    owner[k] = poly;
    xs[k] = x;
    zs[k] = z;
    return ds[k] = deep(poly, x, z);
  };
}
