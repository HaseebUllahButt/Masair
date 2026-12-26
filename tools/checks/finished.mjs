// One result per command and set of options, including --part, --share and the seed.
// Only the four deterministic Node checks use this. Never reuse a live or timed ride.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import * as modules from 'node:module';
import { homedir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format } from 'node:util';

const root = fileURLToPath(new URL('../../', import.meta.url));
const name = path => {
  const file = path instanceof URL ? fileURLToPath(path) : path;
  // The gate links node_modules from another checkout.
  const modules = file.indexOf('/node_modules/');
  return modules < 0 ? relative(root, file) : file.slice(modules + 1);
};
const hash = data => createHash('sha256').update(data).digest('hex');
const digest = path => hash(readFileSync(resolve(root, path)));
const inputs = new Map();
let active = false;

export function readInput(file, encoding) {
  if (!active) return readFileSync(file, encoding);
  const path = name(file);
  try {
    const data = readFileSync(file);
    inputs.set(path, hash(data));
    return encoding ? data.toString(encoding) : data;
  } catch (e) {
    active = false; // even a missing optional file can change the result next time
    throw e;
  }
}

export function check(url, extra = []) {
  const args = process.argv.slice(2).filter(a => a !== '--full');
  const entry = name(new URL(url));
  const key = hash(JSON.stringify([entry, args, process.version, process.arch, process.platform]));
  const dir = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'pindi-checks');
  const file = join(dir, key + '.json');
  // Drafts can introduce a new file that did not exist in the previous run.
  if (args.some(a => a.startsWith('--draft')) || !modules.registerHooks || process.execArgv.some(a => /^(-r|--(?:import|require|loader|experimental-loader))(=|$)/.test(a)))
    return { log: console.log, finish() {} };
  if (!process.argv.includes('--full')) {
    try {
      const { files, lines, checksum } = JSON.parse(readFileSync(file, 'utf8'));
      if (checksum === hash(JSON.stringify([files, lines])) && files.every(([p, h]) => digest(p) === h)) {
        console.error('Reused', entry, args.join(' '), '(saved times, --full runs again)');
        for (const line of lines) console.log(line);
        process.exit(0);
      }
    } catch { /* missing, incomplete or changed input: run it */ }
  }
  try { rmSync(file, { force: true }); } catch { /* read-only directory */ }
  active = true;
  try {
    for (const p of [entry, name(new URL(import.meta.url)), 'package.json', 'package-lock.json', ...extra]) inputs.set(p, digest(p));
  } catch { active = false; }
  // Start before the game imports. Follow their actual dependencies, including dynamic imports.
  modules.registerHooks({ load(url, context, next) {
    const result = next(url, context);
    if (url.startsWith('file:')) {
      const p = name(new URL(url));
      inputs.set(p, result.source == null ? digest(p) : hash(result.source));
    }
    return result;
  } });
  const lines = [];
  function log(...args) {
    console.log(...args);
    if (lines.length < 2000) lines.push(format(...args));
    else active = false;
  }
  function finish(ok) {
    if (!active || !ok) return;
    const tmp = file + '.' + process.pid;
    try {
      const files = [...inputs];
      if (!files.every(([p, h]) => digest(p) === h)) return;
      const checksum = hash(JSON.stringify([files, lines]));
      mkdirSync(dir, { recursive: true });
      writeFileSync(tmp, JSON.stringify({ files, lines, checksum }));
      renameSync(tmp, file);
    } catch (e) {
      console.error('Could not save check:', e.message);
      try { rmSync(tmp, { force: true }); } catch {}
    }
  }
  return { log, finish };
}
