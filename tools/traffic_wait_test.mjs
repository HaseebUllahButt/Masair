// node tools/traffic_wait_test.mjs
import assert from 'node:assert/strict';
import { watchWaits } from './traffic_wait.mjs';

const faults = [], reports = [];
const car = id => ({ id, kind:{ id:'bike' }, x:0, z:0, y:0, ch:1, sh:0, hl:1, hw:.4, v:0, still:1, road:-1 });
const [a,b,c] = [1,2,3].map(car);
const D = { cars:[], rider:{ x:-12, z:0 } };
const T = { cars:[c,a,b], walkers:{ list:[] } };
const sample = watchWaits(D,T, line => faults.push(line), line => reports.push(line));
function run(from, to, turn) {
  for (let t=from; t<=to; t+=.25) {
    T.t = D.t = a.whyT = b.whyT = t;
    turn?.();
    sample(t);
  }
}

// An ordinary queue before a pair that each claim the other has priority.
c.front = a;
a.ask = b.ask = {};
a.why = 'row behind 2';
b.why = 'lets in 1';
run(0,9.75);
b.v = .4;
run(10,10);
b.v = 0;
run(10.25,20);
assert.equal(faults.length,0);
run(20.25,22);
assert.equal(faults.length,1);
assert.match(faults[0], /bike 1 > bike 2 > bike 1/);
assert.doesNotMatch(faults[0], /bike 3/);
b.why = 'crosses 1';
for (const excuse of [{by:'rider'},{pass:{}},{rev:1},{rest:{}},{hit:1}]) {
  Object.assign(b, excuse);
  run(D.t+.25,D.t+12);
  delete b[Object.keys(excuse)[0]];
}
assert.equal(faults.length,1);

// A U-turn uses actual turn refusals. Old refusals expire with the step.
T.cars = [];
D.cars = [a,b];
a.road = b.road = 1;
a.pass = b.pass = -1e9;
run(90,103, () => { D.onTurnWait(a,b); D.onTurnWait(b,a); });
run(104,118);
assert.equal(faults.length,2);
assert.equal(reports.length,0);

// A clear road without a known blocker warrants a report only.
D.cars = [];
T.cars = [a];
a.road = -1;
a.pass = null;
a.ask = null;
run(119,135);
assert.equal(reports.length,1);
assert.equal(faults.length,2);
console.log('ok: waits at a crossing, a U-turn and on an empty road');
