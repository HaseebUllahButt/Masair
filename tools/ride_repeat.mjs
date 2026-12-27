// Compare the per-second tracks and complete reports, including real traffic
// faults. The console also shows elapsed time, which depends on other jobs.
// Run tools/rides.mjs with --part=1 --seeds=2 --trace in three fresh folders:
//   asghar,market,saidpur,circular,sixth,asgharback --jobs=1 --out=solo
//   asghar,market,saidpur,circular,sixth,asgharback --jobs=4 --out=busy
//   asgharback,sixth,circular,saidpur,market,asghar --jobs=4 --out=reverse
// node tools/ride_repeat.mjs solo busy reverse
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

const dirs = process.argv.slice(2);
assert.equal(dirs.length, 3, 'Give the three report folders');
assert.equal(new Set(dirs.map(d => realpathSync(d))).size, 3, 'Use three different runs');
const faults = [];
for (const name of ['asghar','market','saidpur','circular','sixth','asgharback']) {
  for (const seed of [1,2]) {
    const file = name + '-' + seed + '-1.txt';
    const [first, ...rest] = dirs.map(dir => readFileSync(join(dir,file), 'utf8'));
    assert.match(first, /^0 \d+ /m, file + ' needs --trace');
    assert.match(first, /^(ok +|FAULT )tour /m, file + ' has no report');
    if (/^FAULT tour /m.test(first)) faults.push(file);
    for (const [i, text] of rest.entries()) {
      if (text === first) continue;
      const lines = first.split('\n'), other = text.split('\n');
      const line = lines.findIndex((s,j) => s !== other[j]);
      assert.fail(join(dirs[i+1],file) + ' differs at line ' + (line < 0 ? lines.length+1 : line+1));
    }
  }
}
console.log('12 identical reports in all three runs. Traffic faults in each run:', faults.join(', ') || 'none');
