// One result per command and set of options, including --part, --share and the seed.
// Use only for deterministic checks. Never reuse a live or timed ride.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import * as modules from 'node:module';
import { homedir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { threadId } from 'node:worker_threads';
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
let active = false, tracking = false;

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

const directory = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'pindi-checks');
function options(url, words) {
  const entry = name(new URL(url));
  const town = entry === 'tools/town_test.mjs';
  const force = words.includes('--full') || words.includes('--all');
  // --all already selects every street in town_test. --whole selects those streets with reuse.
  const args = words.filter(a => a !== '--full' && a !== '--all').concat(town && force && words.includes('--all') ? ['--whole'] : []);
  const key = hash(JSON.stringify([entry, args, process.version, process.arch, process.platform, process.env.SHOW, process.env.TOWN]));
  const bypass = args.some(a => a.startsWith('--draft')) || !modules.registerHooks || process.env.NODE_OPTIONS ||
    process.execArgv.some(a => /^(-r|--(?:import|require|loader|experimental-loader))(=|$)/.test(a));
  return { entry, args, force, bypass, file: join(directory, key + '.json') };
}

// The traffic coordinator can answer a finished scene without starting a worker.
export function savedResult(url, words, known = new Map()) {
  const { file, force, bypass } = options(url, words);
  if (force || bypass) return;
  try {
    const { files, lines, checksum, failed } = JSON.parse(readFileSync(file, 'utf8'));
    if (typeof failed !== 'boolean' || checksum !== hash(JSON.stringify([files, lines, failed]))) return;
    for (const [p, h] of files) {
      if (!known.has(p)) known.set(p, digest(p));
      if (known.get(p) !== h) return;
    }
    return { lines, failed, files };
  } catch { /* missing, incomplete or changed input */ }
}

// A block depends on the inputs already loaded by the common setup.
// A caller must add its local data and any later imports before taking this snapshot.
export function inputKey(extra = [], local = []) {
  if (!active) return;
  for (const path of extra) if (!inputs.has(path)) inputs.set(path, digest(path));
  return hash(JSON.stringify([process.version, [...inputs].filter(([p]) => !local.includes(p)).sort(([a], [b]) => a.localeCompare(b))]));
}

export function check(url, extra = [], worker = false, words = process.argv.slice(2), print = console.log, replay = console.log) {
  const { entry, args, file, bypass } = options(url, words);
  if (bypass) return { log: print, finish() {}, part: (_, run) => run() };
  const prior = !worker && savedResult(url, words);
  if (prior) {
    console.error('Reused', entry, args.join(' '), '(saved times, --full runs again)');
    for (const line of prior.lines) replay(line);
    process.exit(prior.failed ? 1 : 0);
  }
  try { rmSync(file, { force: true }); } catch { /* read-only directory */ }
  trackInputs([entry, ...extra]);
  const lines = [];
  function log(...args) {
    print(...args);
    if (lines.length < 2000) lines.push(format(...args));
    else active = false;
  }
  // A finished deterministic scene can report a collision on every replay.
  // Only the street and traffic tests opt in. A crash or timeout never gets here.
  function finish(ok, keepFaults = false) {
    if (!active || (!ok && !keepFaults)) return;
    write(file, lines, !ok);
  }
  function write(file, lines, failed) {
    const tmp = file + '.' + process.pid + '.' + threadId;
    try {
      const files = [...inputs];
      if (!files.every(([p, h]) => digest(p) === h)) return;
      const checksum = hash(JSON.stringify([files, lines, failed]));
      mkdirSync(directory, { recursive: true });
      writeFileSync(tmp, JSON.stringify({ files, lines, checksum, failed }));
      renameSync(tmp, file);
    } catch (e) {
      console.error('Could not save check:', e.message);
      try { rmSync(tmp, { force: true }); } catch {}
    }
  }
  // Store each town section with its own fault count. Replay in test order
  // so the combined summary, diagnostics and exit status stay unchanged.
  const known = new Map();
  async function part(name, run) {
    if (worker || !active) return run();
    const argv = [...words.filter(w => !w.startsWith('--part=')), '--section=' + name];
    const prior = savedResult(url, argv, known);
    if (prior) {
      for (const [p, h] of prior.files) inputs.set(p, h);
      const [count, ...text] = prior.lines;
      for (const line of text) log(line);
      return count;
    }
    const start = lines.length;
    const count = await run();
    if (active) write(options(url, argv).file, [count, ...lines.slice(start)], count > 0);
    return count;
  }
  return { log, finish, part };
}

// Install before importing the game in a new worker.
export function trackInputs(extra) {
  active = true;
  try {
    for (const p of [name(new URL(import.meta.url)), 'package.json', 'package-lock.json', ...extra]) inputs.set(p, digest(p));
  } catch { active = false; }
  // Start before the game imports. Follow their actual dependencies, including dynamic imports.
  if (!tracking) modules.registerHooks({ load(url, context, next) {
    const result = next(url, context);
    if (url.startsWith('file:')) {
      const p = name(new URL(url));
      inputs.set(p, result.source == null ? digest(p) : hash(result.source));
    }
    return result;
  } });
  tracking = true;
  return () => active ? [...inputs] : null;
}

// Remove files that were only read by the previous piece. Each ride reloads
// the chunks at its own start. The map and imported modules stay in memory.
export function restoreInputs(common) {
  if (!common) return;
  inputs.clear();
  for (const [p, h] of common) inputs.set(p, h);
}
