// The gate runs Node checks on a clean git archive. Record their local inputs
// before the script starts, including modules, data files and directory listings.
// On another commit compare git's file hashes before joining the queue.
import fs from 'node:fs';
import { registerHooks, syncBuiltinESMExports } from 'node:module';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const read = fs.readFileSync;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const runtime = [process.version, process.arch, process.platform, process.env.NODE_OPTIONS, process.env.WHY];
const script = 'tools/checks/record.mjs';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function previous(path, commit, args) {
  const { data, checksum } = JSON.parse(read(path));
  if (hash(JSON.stringify(data)) !== checksum || !same(args, data.args)) return;
  // The gate can also use the PC's result if that machine still has the
  // same Node version and settings. Keep all other input checks common.
  if (!same(runtime, data.runtime)) {
    const pc = process.env.PINDI_WY_RUNTIME;
    if (!pc || !same(JSON.parse(pc), data.runtime)) return;
  }
  if (!data.files.includes(script) || !data.files.includes(args[0])) return;
  for (const [file, digest] of data.packages) if (hash(read(file)) !== digest) return;
  execFileSync('git', ['--literal-pathspecs', 'diff', '--quiet', data.commit, commit, '--', ...data.files]);
  console.log(data.commit);
}

function record(target, commit) {
  const files = new Set([script, 'package.json', 'package-lock.json']);
  const packages = new Map();
  let valid = true;
  function add(file) {
    if (!valid) return;
    try {
      const path = resolve(file instanceof URL ? fileURLToPath(file) : file);
      const i = path.indexOf('/node_modules/');
      if (i >= 0) {
        packages.set(path.slice(i + 1), hash(read(path)));
      } else {
        const local = relative(process.cwd(), path);
        if (local.startsWith('..')) valid = false;
        else files.add(local || '.');
      }
    } catch { valid = false; }
  }
  registerHooks({ load(url, context, next) {
    if (url.startsWith('file:')) add(new URL(url));
    return next(url, context);
  } });
  // The number checks read their data synchronously. A directory check
  // depends on additions and removals too, so compare its whole subtree.
  for (const key of ['readFileSync', 'statSync', 'readdirSync', 'existsSync']) {
    const original = fs[key];
    fs[key] = function(file, ...rest) { add(file); return original.call(this, file, ...rest); };
  }
  syncBuiltinESMExports();
  const args = [relative(process.cwd(), process.argv[1]), ...process.argv.slice(2)];
  add(process.argv[1]);
  process.on('exit', code => {
    if (code || !valid) return;
    const data = { commit, args, runtime, files: [...files], packages: [...packages] };
    try {
      fs.writeFileSync(target, JSON.stringify({ data, checksum: hash(JSON.stringify(data)) }));
    } catch (e) { console.error('Cannot save check inputs:', e.message); }
  });
}

if (process.env.PINDI_INPUTS) record(process.env.PINDI_INPUTS, process.env.PINDI_REV);
else if (process.argv[2] === '--same') {
  try { previous(process.argv[3], process.argv[4], process.argv.slice(5)); }
  catch { /* no matching result, run the check */ }
}
