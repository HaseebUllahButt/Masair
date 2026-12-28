// Run one ride using the real road, drivers, steering and collision checks.
// No render loop. The first fall ends the test and records its cause.
// pq cpu node tools/ride_sim.mjs --tour=sixth --seed=3 [--night] [--level=rush] [--strict] [--trace]
// --tour also accepts a quoted list of legs. Fixed tests: --scene=saidpur, --scene=pair --seed=4 --level=rush.
// --exact uses even keyboard intervals. By default --hz=60 uses the browser clock rounded to 0.1 ms.
import { piece } from './checks/pieces.mjs';
import { slot } from './checks/slot.mjs';
import { pathToFileURL } from 'node:url';

// A batch has fixed map options. The standalone API keeps its own worker.
export function rideSlot(options) {
  const worker = slot(new URL('./checks/piece_worker.mjs', import.meta.url), {
    argv: options.isb ? ['--isb'] : [],
  });
  return {
    async run(args, remember = true) {
      const start = performance.now();
      const saved = remember ? piece(args) : {};
      if (saved.report) return { ...saved.report, real: (performance.now() - start) / 1000, reused: true };
      const { report, files } = await worker.run(args);
      saved.store?.(report, files);
      return { ...report, real: (performance.now() - start) / 1000 };
    },
    close: worker.close,
  };
}
export async function simulate(args = {}) {
  const worker = rideSlot(args);
  try { return await worker.run(args, false); }
  finally { await worker.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args=Object.fromEntries(process.argv.slice(2).map(s=>{const [k,v]=s.replace(/^--/,'').split('=');return [k,v??true];}));
  const r = await simulate(args);
  console.log(r.log.join('\n'));
  console.log(r.seconds.toFixed(1),'seconds in', r.real.toFixed(2),'s', (r.seconds/r.real).toFixed(1)+'x', (process.resourceUsage().maxRSS/1024).toFixed(1),'MiB');
  process.exitCode = r.ok ? 0 : 1;
}
