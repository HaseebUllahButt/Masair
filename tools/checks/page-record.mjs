// Only the gate serves a fixed local checkout. Save each successful check separately.
// Keep screenshots and the sweep report with the log so a hit gives the same files.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { format } from 'node:util';

const hash = s => createHash('sha256').update(s).digest('hex');
const store = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'pindi-gate/pages');
let runtime;
function environment(base) {
  const chrome = process.env.CHROME || '/usr/bin/chromium';
  return runtime ??= [base, process.version, process.arch, process.platform, process.env.NODE_OPTIONS,
    chrome, execFileSync(chrome, ['--version'], { encoding: 'utf8' })];
}

export function recording(base, tool, args) {
  if (process.env.PINDI_PAGE_GATE !== '1' || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) return;
  const script = relative('.', resolve('tools', tool));
  if (!['tools/play.mjs', 'tools/audit/sweep.mjs', 'tools/audit/lake.mjs', 'src/city/dev/start.mjs'].includes(script)) return;
  const { out, ...flags } = args;
  if (Object.keys(flags).some(k => !['mobile', 'ranges', 'part', 'time', 'holes'].includes(k))) return;
  if (tool === './audit/sweep.mjs' && !out) return;
  const key = hash(JSON.stringify([environment(base), script, flags, !!out]));
  const path = join(store, key + '.json');
  // Requests include worker imports. Track the files read by vite.config.js
  // before the first request too. New source files can change import.meta.glob.
  const files = new Set(['tools/browser.mjs', 'tools/checks/browser.mjs', 'tools/checks/page-record.mjs',
    script, 'index.html', 'package.json', 'package-lock.json', 'vite.config.js', 'tools/core',
    'tools/map/steps.mjs', 'src/core/small.js', 'src/core/route.js', 'src/city/sizes.js', 'src/core/maps.js',
    'src/look/palette.js', 'public/map/index.json', 'public/map/route.json', 'public/map/terrain.json', 'public/map/height.bin']);
  const git = (...words) => execFileSync('git', words, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const revision = git('rev-parse', 'HEAD');
  const outputs = new Map();
  if (out) outputs.set('report', out);
  let valid = true;
  const log = [];
  return {
    request(req) {
      const url = new URL(req.url());
      if (['blob:', 'data:'].includes(url.protocol)) return;
      if (url.origin !== base) { valid = false; return; }
      const name = decodeURIComponent(url.pathname.slice(1));
      if (/^(@vite\/|@id\/|node_modules\/|@fs\/.*\/node_modules\/)/.test(name)) return;
      if (name.startsWith('@fs/')) { valid = false; return; }
      // A new file in public/ can shadow a module served by Vite.
      files.add('public/' + name);
      if (!/^(map|tex)\//.test(name)) files.add(name);
    },
    picture(file) { outputs.set(file, file); },
    error() { valid = false; },
    log(...words) { log.push(format(...words)); },
    replay() {
      if (process.env.PINDI_FULL) {
        // A failed forced run must not leave an older pass available.
        if (!process.env.PINDI_REPLAY_ONLY) rmSync(path, { force: true });
        return false;
      }
      try {
        const { data, checksum } = JSON.parse(readFileSync(path));
        if (hash(JSON.stringify(data)) !== checksum || data.key !== key) return false;
        git('--literal-pathspecs', 'diff', '--quiet', data.revision, '--', ...data.files);
        git('diff', '--quiet', '--no-renames', '--diff-filter=A', data.revision, '--', 'src');
        for (const [name, bytes] of data.outputs) {
          const file = name === 'report' ? out : name;
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, Buffer.from(bytes, 'base64'));
        }
        for (const line of data.log) console.log(line);
        return true;
      } catch { return false; }
    },
    save() {
      if (!valid || !files.has('public/index.html')) return;
      try {
        // Do not attach a result from a changed working tree to the saved commit.
        git('--literal-pathspecs', 'diff', '--quiet', revision, '--', ...files);
        const data = { key, revision, files: [...files], log,
          outputs: [...outputs].map(([name, file]) => [name, readFileSync(file, 'base64')]) };
        mkdirSync(store, { recursive: true });
        const tmp = path + '.' + process.pid;
        writeFileSync(tmp, JSON.stringify({ data, checksum: hash(JSON.stringify(data)) }));
        renameSync(tmp, path);
      } catch (e) { console.warn('Could not save page result:', e.message); }
    },
  };
}
