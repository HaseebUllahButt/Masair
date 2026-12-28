// Daytime, normal traffic. Repeat a street only after a stop over 8 s.
// node tools/town_sweep.mjs --set=1/10 [--jobs=2] [--list] [--skip=1,8] [--both]
// The first field of each report is the street ID. Use the printed route
// with rides.mjs --whole --stand=10 --first=SEED to inspect a long stop.
import { town } from './drawn.mjs';
import { rideSlot } from './ride_sim.mjs';
import { Locals } from '../src/town/traffic.js';

const flags = Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));
const [part, count] = (flags.set ?? '1/1').split('/').map(Number);
const jobs = +(flags.jobs ?? process.env.PQ_WORKERS ?? 1);
if (![part,count,jobs].every(n => Number.isSafeInteger(n) && n > 0) || part > count) throw Error('Invalid set or job count');
const locals = new Locals(null,town,{});
locals.read();
const open = town.streets.filter(s=>!s.shut);
const rings = open.filter(s=>locals.rings.has(s));
console.log('Open streets', open.length, 'rings', rings.map(s=>s.id).join(','));

// On short links there are too few points to start and finish on the
// link itself. Continue down a connected street in a legal direction.
function route(s) {
  const length = s.path.length;
  const inset = Math.min(8, Math.floor(length / 8));
  let legs = s.id+':'+inset+'-'+(length-inset);
  if (length < 15) {
    for (const end of [s.b,s.a]) {
      const after = end === s.b;
      const choices = end.ends.filter(e => e.S !== s && !e.S.shut && e.S.path.length > 24 &&
        (after ? e.s < e.S.path.length - 20 || !e.S.oneway && e.s > 20 : e.s > 20 || !e.S.oneway && e.s < e.S.path.length - 20));
      if (!choices.length) continue;
      const {S,s:at} = choices[0];
      const d = (after ? at < S.path.length-20 : at > 20) ? 1 : -1;
      legs = after ? legs+' '+S.id+':'+at+'-'+(at+d*20) : S.id+':'+(at-d*20)+'-'+at+' '+legs;
      break;
    }
  }
  return legs;
}
const skip = new Set(flags.skip?.split(',').map(Number));
const tasks = [];
for (const [i,s] of open.entries()) {
  if (i % count !== part-1 || skip.has(s.id)) continue;
  if (!s.path) throw Error('Missing street '+s.id);
  tasks.push({id:s.id, tour:route(s)});
}
if ('list' in flags) {
  for (const t of tasks) console.log(t.id,t.tour,town.streets[t.id].name);
  process.exit(0);
}
let next = 0, rides = 0, stops = 0, incomplete = 0;
async function run() {
  const worker = rideSlot({});
  try {
    while (next < tasks.length) {
      const {tour,id} = tasks[next++];
      for (const seed of [1,2]) {
        const r = await worker.run({seed,tour,level:'normal',q:'medium',waits:true,stand:8});
        const waits = r.log.filter(l => l.startsWith('WAIT ') && l !== 'WAIT CHECK');
        const seconds = line => +line.match(/ ([0-9.]+)s /)[1];
        stops += waits.filter(line => seconds(line) > 10).length;
        rides++;
        if (!r.done) incomplete++;
        console.log(JSON.stringify({id,seed,tour,done:r.done,touches:r.touches,falls:r.fell,waits,
          ...(r.lock && {lock:r.lock}), ...(r.lost && {lost:r.farAt}), seconds:+r.seconds.toFixed(1)}));
        if (!waits.length && !('both' in flags)) break;
      }
    }
  } finally { await worker.close(); }
}
await Promise.all(Array.from({length:Math.min(tasks.length,jobs)},run));
console.log('Rides', rides, 'stops over 10 s', stops, 'incomplete', incomplete);
if (stops || incomplete) process.exitCode = 1;
