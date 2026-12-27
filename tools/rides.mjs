// Many fast rides at once (tools/fastclock.mjs): each tour is cut into pieces of about 500 m, every piece is ridden with each seed.
//   pq pic node tools/rides.mjs market,saidpur --seeds=3 [--jobs=4] [--first=1] [--out=folder] [--q=medium] [--night] [--piece=500]
// Finds touches, falls, stops and jams. For looks and frame times ride one real tour: tools/tour.mjs
import { spawn } from 'child_process'; import { mkdirSync, writeFileSync } from 'fs'; import { freemem, loadavg, cpus } from 'os';
import { TOURS } from './tours.mjs';
const [names, ...more] = process.argv.slice(2), a = Object.fromEntries(more.map(w => { const [k, v] = w.replace(/^--/, '').split('='); return [k, v ?? '1']; })), out = a.out ?? '/tmp/pindi-rides'; mkdirSync(out, { recursive: true });
const piece = +(a.piece ?? 500), jobs = [], len = l => { const [x, y] = l.split(':')[1].split('-'); return Math.abs(y - x); };
const tail = l => { const [id, r] = l.split(':'), [x, y] = r.split('-').map(Number), d = Math.sign(y - x); return Math.abs(y - x) > 90 ? `${id}:${y - d * 80}-${y}` : l; }, half = l => { const [id, r] = l.split(':'), [x, y] = r.split('-').map(Number), n = Math.ceil(len(l) / piece), d = (y - x) / n; return Array.from({ length: n }, (_, i) => `${id}:${Math.round(x + d * i)}-${Math.round(x + d * (i + 1))}`); };
for (const name of names.split(',')) {
  const pieces = []; let now = [], m = 0, before = null; const put = l => { now.push(l); m += len(l); }, end = () => { if (now.length) pieces.push(now); before = now.at(-1); now = []; m = 0; };
  for (const l of (TOURS[name] ?? name).split(' ').flatMap(half)) { if (m > 60 && m + len(l) > piece * 1.3) { end(); const t = tail(before), [i, r] = t.split(':'), [j, q] = l.split(':'); if (i === j && r.split('-')[1] === q.split('-')[0]) { put(`${i}:${r.split('-')[0]}-${q.split('-')[1]}`); continue; } put(t); } put(l); } end();
  for (let s = 0; s < +(a.seeds ?? 1); s++) pieces.forEach((p, k) => jobs.push({ name, seed: +(a.first ?? 1) + s, k: k + 1, of: pieces.length, legs: p.join(' ') }));
}
if (a.list) { for (const j of jobs) console.log(j.name, j.k, j.legs); process.exit(); }
const t0 = Date.now(), room = +(a.jobs ?? Math.max(1, Math.min(4, Math.floor(cpus().length - loadavg()[0]), Math.floor(freemem() / 1.6e9)))); let at = 0, bad = 0, rode = 0; console.log(`${jobs.length} rides, ${room} at a time`);
const one = j => new Promise(done => { const c = spawn('node', ['tools/tour.mjs', '--fast', `--tour=${j.legs}`, `--seed=${j.seed}`, `--q=${a.q ?? 'medium'}`, `--max=${a.max ?? 300}`, ...(a.night ? ['--night'] : [])]); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', code => { writeFileSync(`${out}/${j.name}-${j.seed}-${j.k}.txt`, `${j.legs}\n${o}`); const f = o.match(/fast clock: (\d+) s of riding in (\d+) s/), g = o.match(/slowed by a vehicle (\d+) s.*touches (\d+), falls (.*?), long stops (.*?), waits in a queue/); rode += +(f?.[1] ?? 0); if (code) bad++;
  console.log(`${code ? 'FAULT' : 'ok   '} ${j.name} ${j.k}/${j.of} seed ${j.seed}: ${f ? `${f[1]} s in ${f[2]} s` : 'no ride'}${g ? `, behind vehicles ${g[1]} s, touches ${g[2]}, falls ${g[3].slice(0, 80)}, long stops ${g[4].slice(0, 120)}` : ', ' + o.trim().split('\n').at(-1)?.slice(0, 160)}`); done(); }); });
await Promise.all(Array.from({ length: room }, async () => { while (at < jobs.length) await one(jobs[at++]); }));
const s = (Date.now() - t0) / 1000; console.log(`${rode} s of riding in ${s.toFixed(0)} s: ${(rode / s).toFixed(1)} times real time. ${bad ? `FAULTS ${bad}, see ${out}` : 'no faults'}`); process.exitCode = bad ? 1 : 0;
