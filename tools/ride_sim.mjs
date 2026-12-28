// Run one ride using the real road, drivers, steering and collision checks.
// No render loop. The first fall ends the test and records its cause.
// pq cpu node tools/ride_sim.mjs --tour=sixth --seed=3 [--night] [--level=rush] [--strict] [--trace]
// --tour also accepts a quoted list of legs. Fixed tests: --scene=saidpur, --scene=pair --seed=4 --level=rush.
// --exact uses even keyboard intervals. By default --hz=60 uses the browser clock rounded to 0.1 ms.
import { piece } from './checks/pieces.mjs';
import { Worker } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';

// One worker per ride. Do not carry ground, traffic or a module cache into
// the next test. Wait for exit before starting another ride in this slot.
export async function simulate(args = {}, remember = false) {
  const start = performance.now();
  const saved = remember ? piece(args) : {};
  if (saved.report) return { ...saved.report, real: (performance.now() - start) / 1000, reused: true };
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./checks/piece_worker.mjs', import.meta.url), {
      workerData: { args, record: !!saved.store }, argv: args.isb ? ['--isb'] : [],
    });
    let report;
    worker.once('message', r => { report = r; });
    worker.once('error', reject);
    worker.once('exit', code => {
      if (code || !report) reject(Error('Ride worker ended without a report, exit ' + code));
      else {
        saved.store?.(report.report, report.files);
        resolve({ ...report.report, real: (performance.now() - start) / 1000 });
      }
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args=Object.fromEntries(process.argv.slice(2).map(s=>{const [k,v]=s.replace(/^--/,'').split('=');return [k,v??true];}));
  const r = await simulate(args);
  console.log(r.log.join('\n'));
  console.log(r.seconds.toFixed(1),'seconds in', r.real.toFixed(2),'s', (r.seconds/r.real).toFixed(1)+'x', (process.resourceUsage().maxRSS/1024).toFixed(1),'MiB');
  process.exitCode = r.ok ? 0 : 1;
}
