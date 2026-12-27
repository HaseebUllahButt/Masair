// pq cpu node tools/ride_proof.mjs
// Add --old on 2fba27c, or --fixed after both traffic repairs. These also check the two known jams.
import assert from 'node:assert/strict';
import { simulate } from './ride_sim.mjs';

const start = { tour: 'sixth', seed: 1, max: 35, trace: true };
const first = await simulate(start);
const kerb = first.hits.find(h => h.includes('kerb, lane Murree Road 331'));
assert.match(kerb ?? '', /331 lat -4\.0 .* 14 km\/h, .*front 0\.6 side -1/);
console.log(kerb);
const other = await simulate({scene:'saidpur', seed:1, max:75});
const repeat = await simulate(start);
assert.deepEqual(repeat.log, first.log);
console.log('Same ride after another street and new drivers.');
const old = process.argv.includes('--old');
if (old || process.argv.includes('--fixed')) {
  assert.equal(other.crawls.length, old ? 1 : 0);
  assert.equal(other.ok, !old);
  console.log('Saidpur:', other.crawls[0] ?? 'clear');
  const market = await simulate({scene:'pair', seed:4, level:'rush', max:148});
  assert.equal(market.jams.length, old ? 1 : 0);
  assert.equal(market.ok, !old);
  console.log('Commercial Market:', market.jams[0]?.split('\n')[0] ?? 'clear');
}
