// After rides.mjs --waits --out=DIR print the waits, falls, crawls and
// contacts by place. With older reports replay only possible long waits.
// Use the same source, daylight and normal traffic unless --level=rush.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { simulate } from './ride_sim.mjs';

const args = process.argv.slice(2);
const level = args.includes('--level=rush') ? 'rush' : 'normal';
let count = 0, contacts = 0, waits = 0, falls = 0, crawls = 0, vehicles = 0;
for (const dir of args.filter(a=>!a.startsWith('--'))) {
  for (const file of readdirSync(dir).sort()) {
    const match = file.match(/^([a-z]+)-(\d+)-(\d+)\.txt$/);
    if (!match) continue;
    const [,name,seed,part] = match;
    const key = name + '/' + part + '/' + seed;
    const lines = readFileSync(join(dir,file),'utf8').split('\n');
    const summary = lines.find(s => /^(ok +|FAULT )tour /.test(s));
    if (!summary) throw Error('No report for '+key);
    const [,g,t,f,stops,queue,v,slow] = summary.match(/waits at the big road (\d+), touches (\d+), falls (.*?), long stops (.*?), waits in a queue (.*?), farthest .*street vehicles (\d+), crawls (.*), jams /);
    count++;
    contacts += +t;
    vehicles += +v;
    const events = [];
    let track = lines;
    if (!lines.includes('WAIT CHECK') && (+g || stops!=='0' || queue!=='0')) {
      const repeat = await simulate({ tour:lines[0], level, seed, waits:true });
      if (!repeat.log.includes(summary)) throw Error('Changed ride '+key);
      track = repeat.log;
    }
    for (const line of track) if (line.startsWith('WAIT ') && line!=='WAIT CHECK') {
      events.push(line);
      waits++;
    }
    if (f !== '0') { events.push('FALL '+f.split(' going ')[0]); falls++; }
    if (slow !== '0') for (const place of slow.split('; ')) { events.push('CRAWL '+place); crawls++; }
    if (lines.some(s=>s.startsWith('Time limit ')) || summary.includes('LOST')) events.push('INCOMPLETE');
    if (events.length || +t) console.log(key, 'hits', t, events.join(' | '));
  }
}
if (!count) throw Error('No reports');
console.log(level, count, 'rides', waits, 'waits', falls, 'falls', crawls, 'crawls', contacts, 'touches', vehicles, 'end vehicles');
