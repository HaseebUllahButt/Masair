// pq cpu node tools/rides.mjs market,saidpur --seeds=3 [--jobs=4] [--first=1] [--out=folder] [--q=medium] [--night]
// Restart the same command to resume. --full repeats saved rides. --stand=8 reports waits over eight seconds.
// --see=begin,end,interval,radius prints nearby traffic. Bare --see reads SEE.
// --whole keeps long queues. Otherwise --piece=500 splits with 80 m overlap. --list shows the legs, --part=2 selects one.
import { save } from './checks/blocks.mjs';
import { mkdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { rideSlot } from './ride_sim.mjs';
import { TOURS, parseLegs } from './tours.mjs';

function split(tour, size) {
  const legs = parseLegs(tour), parts = [];
  let part = [], distance = 0;
  for (const [id, a, b] of legs) {
    const n = Math.max(1, Math.ceil(Math.abs(b-a) / size));
    for (let i = 0; i < n; i++) {
      const from = Math.round(a + (b-a)*i/n), to = Math.round(a + (b-a)*(i+1)/n);
      if (distance > 60 && distance + Math.abs(to-from) > size*1.3) {
        parts.push(part);
        const overlap = [];
        distance = 0;
        for (let k = part.length-1; k >= 0 && distance < 80; k--) {
          const [road,x,y] = part[k], take = Math.min(80-distance, Math.abs(y-x));
          overlap.unshift([road, y-Math.sign(y-x)*take, y]);
          distance += take;
        }
        part = overlap;
      }
      const last = part.at(-1);
      if (last && last[0] === id && last[2] === from && Math.sign(last[2]-last[1]) === Math.sign(to-from)) last[2] = to;
      else part.push([id, from, to]);
      distance += Math.abs(to-from);
    }
  }
  return [...parts, part].map(p => p.map(([id,a,b]) => `${id}:${a}-${b}`).join(' '));
}

async function batch() {
  const args = {}, names = [];
  for (const value of process.argv.slice(2)) {
    if (!value.startsWith('--')) names.push(...value.split(','));
    else { const [key, val] = value.slice(2).split('='); args[key] = val ?? true; }
  }
  if (args.see === true) args.see = process.env.SEE ?? '0,10,1,20';
  if (args.stand != null) args.waits = true;
  if (args.tour) names.push(args.tour);
  if (args.scene) throw Error('Use tools/ride_sim.mjs for a fixed scene');
  const size = +(args.piece ?? 500), count = +(args.seeds ?? 1), first = +(args.first ?? args.seed ?? 1);
  const limit = +(args.jobs ?? 4), jobs = [];
  if (size < 100 || ![count, size, limit].every(n => Number.isSafeInteger(n) && n > 0) || !Number.isSafeInteger(first)) throw Error('Invalid size, seed or job count');
  for (const name of (!names.length || names.includes('all') ? Object.keys(TOURS) : names)) {
    const tour = TOURS[name] ?? name, pieces = args.whole ? [tour] : split(tour, size);
    if (args.whole) parseLegs(tour);
    for (let s = 0; s < count; s++) pieces.forEach((legs, i) => {
      if (!args.part || +args.part === i+1) jobs.push({ name, legs, seed: first+s, part: i+1, of: pieces.length });
    });
  }
  if (!jobs.length) throw Error('No matching parts');
  const label = j => `${j.name} ${j.part}/${j.of} seed ${j.seed}`;
  if (args.list) { for (const j of jobs) console.log(label(j), j.legs); return; }
  const out = args.out ?? '/tmp/pindi-rides';
  mkdirSync(out, { recursive: true });
  // Start the longest whole tours first.
  if (args.whole) {
    const length = job => parseLegs(job.legs).reduce((sum,[,a,b]) => sum+Math.abs(b-a),0);
    jobs.sort((a,b) => length(b)-length(a));
  }
  const start = performance.now(), room = Math.min(limit, jobs.length, availableParallelism());
  let next = 0, total = 0, faults = 0;
  console.log(`${jobs.length} rides, ${room} at a time`);
  async function run() {
    const worker = rideSlot(args);
    try {
      while (next < jobs.length) {
        const job = jobs[next++];
        const r = await worker.run({ ...args, seed: job.seed, tour: job.legs });
        if (r.reused) console.error('Reused', label(job));
        for (const line of r.nearby ?? []) console.log(line);
        const slug = job.name.replace(/[^a-z0-9_-]+/gi,'_');
        save(join(out, `${slug}-${job.seed}-${job.part}.txt`), [job.legs, ...r.log, ''].join('\n'));
        total += r.seconds;
        if (!r.ok) faults++;
        console.log(`${r.ok?'ok   ':'FAULT'} ${label(job)}: ${r.seconds.toFixed(1)} s in ${r.real.toFixed(2)} s${!r.done && !r.fell.length ? r.lost ? ', LOST ' + r.farAt : r.lock ? ', ' + r.lock : ', TIME LIMIT' : ''}, behind vehicles ${r.held} s, touches ${r.touches}, falls ${r.fell.join('; ')||0}, long stops ${r.stops.join('; ')||0}, crawls ${r.crawls.join('; ')||0}`);
      }
    } finally { await worker.close(); }
  }
  await Promise.all(Array.from({length:room},run));
  const elapsed = (performance.now()-start)/1000;
  console.log(`${total.toFixed(0)} s of riding in ${elapsed.toFixed(1)} s: ${(total/elapsed).toFixed(1)} times real time. ${faults ? 'FAULTS '+faults : 'no faults'}, see ${out}`);
  process.exitCode = faults ? 1 : 0;
}

await batch();
