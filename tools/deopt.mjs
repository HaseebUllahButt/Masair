// Which functions does the browser make fast and throw away again during a ride, and where? Each one runs slowly until its new fast code is ready.
//   npx vite build --minify false --outDir /tmp/x ; pq pic node tools/deopt.mjs /tmp/x [--from=1900 --secs=90 --skip=30 (seconds of warming up that do not count) --time=night --top=40]
// "dependent prototype chain" or "field": a thing got a new field during the ride. Give it that field where it is made: class Car in src/ride/drivers.js.
// "not a heap number": a call to the card got true or false. "wrong map": things of different kinds come to the same place.
import { spawn } from 'node:child_process'; import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { chromium } from 'playwright'; import { serve } from './start_server.mjs';
const root = process.argv[2], args = Object.fromEntries(process.argv.slice(3).map(a => a.replace(/^--/, '').split('='))), secs = +(args.secs ?? 90), skip = +(args.skip ?? 30), site = await serve(root), dir = mkdtempSync(join(tmpdir(), 'pindi-deopt-'));
const c = spawn(process.env.CHROME ?? '/usr/bin/chromium', ['--headless=new', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--mute-audio', '--window-size=960,500', `--js-flags=--log-deopt --logfile=${dir}/v8.log`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const over = new Promise(ok => c.on('exit', ok));
try {
  const port = await new Promise((ok, no) => { c.stderr.on('data', d => { const m = /ws:\/\/\S+/.exec(d); if (m) ok(m[0]); }); c.on('exit', () => no(Error('the browser did not start'))); }), p = await (await chromium.connectOverCDP(port)).contexts()[0].newPage(); p.on('pageerror', e => { process.exitCode = 1; console.log('[pageerror]', e.message); });
  await p.addInitScript(() => { let s = 7; Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; });
  await p.goto(`${site.url}?bench=1&fixed=1&secs=99999&dir=north&s=${args.from ?? 1900}&q=medium&time=${args.time ?? 'night'}&speed=17&near=1&traffic=normal&scale=1`); await p.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 120000 });
  const to = await p.evaluate(async secs => { const G = __game, { ride, rig, traffic: T, ctx } = G; ctx.renderer.setAnimationLoop(null); const t0 = performance.now(); while (performance.now() - t0 < secs * 1000) { await new Promise(requestAnimationFrame); rig.now = null; rig.step(1 / 60, () => G.rider.input(), d => T.step(d, ride)); G.frame(1 / 60, true); ctx.hud?.update(1 / 60, true); } return Math.round(ride.s); }, secs);
  c.kill(); await over; const files = new Map(), text = u => { const f = new URL(u).pathname.slice(1); if (!files.has(f)) { let t = []; try { t = readFileSync(join(root, f), 'utf8').split('\n'); } catch { /* not ours */ } files.set(f, t); } return files.get(f); };
  console.log(`rode to ${to} m`); for (const f of readdirSync(dir).filter(f => f.endsWith('v8.log'))) {
    const at = new Map(), rows = readFileSync(join(dir, f), 'utf8').split('\n').filter(l => l.startsWith('code-deopt,')).map(l => l.split(',')); if (!rows.length) continue; const end = +rows.at(-1)[1] / 1e6, from = end - (secs - skip); let n = 0;
    for (const q of rows) { if (+q[1] / 1e6 < from) continue; n++; const k = q.slice(7, -1).join(',') + ' ' + q.at(-1); at.set(k, (at.get(k) ?? 0) + 1); } if (n < 5) continue;
    console.log(`\n${n} thrown away in the last ${secs - skip} s (${/isolate-(\w+)/.exec(f)?.[1]}: the page has the most, the others are workers)`);
    for (const [k, m] of [...at].sort((a, b) => b[1] - a[1]).slice(0, +(args.top ?? 40))) { const q = /<(\S+?):(\d+):(\d+)>/.exec(k), line = q ? text(q[1])[q[2] - 1] ?? '' : '', x = q ? +q[3] - 1 : 0; console.log(`${String(m).padStart(4)}  ${k.replace(/https?:\/\/[^/]+\/assets\//g, '').slice(0, 130)}\n        ${line.slice(Math.max(0, x - 70), x).trimStart()}>>>${line.slice(x, x + 70)}`); } }
} catch (e) { process.exitCode = 1; console.error(e.message.slice(0, 400)); } finally { c.kill(); await over; site.close(); rmSync(dir, { recursive: true, force: true }); }
process.exit();
