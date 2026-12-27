// pq cpu node tools/checks/build.mjs --outDir /tmp/a-new-folder [--all]
// Only reuse a complete build in an empty destination. Existing files and
// extra options go through Vite's own checks and cleanup.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { cache, hash } from './blocks.mjs';

function tree(paths) {
  const h = createHash('sha256');
  function visit(path) {
    for (const item of readdirSync(path, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = join(path, item.name);
      if (path === 'node_modules' && item.name.startsWith('.')) continue;
      if (item.isDirectory()) visit(file);
      else if (item.isFile()) h.update(JSON.stringify([file.slice(pathRoot.length), hash(readFileSync(file))]));
      else throw Error('Unexpected link ' + file);
    }
  }
  let pathRoot;
  for (pathRoot of paths) { h.update('root'); visit(pathRoot); }
  return h.digest('hex');
}

function inputs() {
  const env = Object.entries(process.env).filter(([key]) =>
    /^(NODE_|VITE_|PINDI_|CHROME$|TZ$|LANG$|ROLLDOWN_)/.test(key)).sort();
  const root = readdirSync('.').filter(name => /^(\.env|package.*json$|vite\.config)|\.html$/.test(name)).sort();
  return hash(JSON.stringify([process.version, env, process.cwd(), root.map(f => [f, hash(readFileSync(f))]),
    tree(['src', 'tools', 'public', 'node_modules'])]));
}

const args = process.argv.slice(2).filter(w => w !== '--all' && w !== '--full');
const dir = join(cache, 'builds');
let key, out, entry;
if (args[0] === '--outDir' && args[1] && args.slice(2).every(a => a === '--emptyOutDir')) {
  out = resolve(args[1]);
  try {
    key = inputs();
    entry = join(dir, key);
    if (!process.argv.includes('--all') && !process.argv.includes('--full') &&
        (!existsSync(out) || !readdirSync(out).length) && existsSync(entry)) {
      const files = join(entry, 'files');
      if (tree([files]) === readFileSync(join(entry, 'sum'), 'utf8')) {
        cpSync(files, out, { recursive: true, errorOnExist: true, force: false });
        console.log('Reused build', key.slice(0, 12));
        process.exit(0);
      }
    }
  } catch (e) { key = null; console.error('No saved build:', e.message); }
}
const child = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', ...args], {
  encoding: 'utf8', maxBuffer: 16 << 20
});
if (child.stdout) process.stdout.write(child.stdout);
if (child.stderr) process.stderr.write(child.stderr);
if (child.status !== 0) process.exit(child.status ?? 1);
if (key && !/street picture was not made|Chromium unavailable/i.test(child.stdout + child.stderr)) {
  let tmp;
  try {
    if (inputs() === key) {
      mkdirSync(dir, { recursive: true });
      tmp = mkdtempSync(join(dir, 'make-'));
      cpSync(out, join(tmp, 'files'), { recursive: true });
      writeFileSync(join(tmp, 'sum'), tree([join(tmp, 'files')]));
      if (existsSync(entry)) rmSync(entry, { recursive: true });
      renameSync(tmp, entry);
      tmp = null;
    }
  } catch (e) { console.error('Could not save build:', e.message); }
  finally { if (tmp) rmSync(tmp, { recursive: true, force: true }); }
}
