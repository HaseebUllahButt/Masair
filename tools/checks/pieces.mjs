// A ride has its own seed, legs and inputs. Keep exact numbers, undefined
// fields and the complete failure report, even if other rides never finish.
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import * as modules from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deserialize, serialize } from 'node:v8';
import { cache, hash, save } from './blocks.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = join(cache, 'ride');
const known = new Map();
function current([name, digest]) {
  const path = resolve(root, name);
  const { ino, size, ctimeNs, mtimeNs } = statSync(path, { bigint: true });
  const stamp = [ino, size, ctimeNs, mtimeNs].join('/');
  if (known.get(name)?.stamp !== stamp) known.set(name, { stamp, sum: hash(readFileSync(path)) });
  return known.get(name).sum === digest;
}

// Scheduling, output paths and selection do not change a piece once its
// exact legs and seed are known. New simulation flags count by default.
const batch = new Set(['out','jobs','seeds','first','part','piece','whole','all','full']);
export function piece(args) {
  if (!modules.registerHooks || process.env.NODE_OPTIONS || process.env.PINDI_INPUTS ||
      process.execArgv.some(a => /^(-r|--(?:import|require|loader|experimental-loader))/.test(a))) return {};
  const options = Object.keys(args).sort().filter(k => !batch.has(k)).map(k => [k, args[k]]);
  const key = hash(serialize([process.version, process.arch, process.platform, options]));
  const file = join(dir, key);
  if (!args.full && !args.all) {
    try {
      const buf = readFileSync(file);
      const data = buf.subarray(64);
      if (buf.toString('ascii', 0, 64) === hash(data)) {
        const saved = deserialize(data);
        if (saved.key === key && saved.files.every(current)) return { report: saved.report };
      }
    } catch { /* missing, changed or incomplete */ }
  }
  return { key };
}

// Commit in the worker before it announces completion. Another process
// can recover the piece even if the parent dies before writing its log.
export function checkpoint(key, report, files) {
  if (!key || !files) return;
  try {
    if (!files.every(current)) return;
    const data = serialize({ key, files, report });
    mkdirSync(dir, { recursive: true });
    save(join(dir, key), Buffer.concat([Buffer.from(hash(data)), data]));
  } catch (err) { console.error('Cannot save ride:', err.message); }
}
