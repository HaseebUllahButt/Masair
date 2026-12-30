// node tools/traffic_wait_test.mjs
import assert from 'node:assert/strict';
import { Locals } from '../src/town/traffic.js';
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
// Waris Khan. One bike lets a rickshaw pass. Neither bike behind it
// may keep the kerb lane reserved. Their actual bodies always count.
const N = { join:{s:30} };
const queue = [1,2,3].map(id => ({
  ...car(id), h:0, x:24-2*id, z:-6,
  zones:[{ N, road:0, s:30, held:true, bend:1 }]
}));
const [lead,middle,last] = queue;
middle.front = lead;
last.front = middle;
const street = Object.assign(Object.create(Locals.prototype), {
  cars:queue, town:{joins:[]},
  D:{ roads:[{at:()=>({a:0})}], where:(road,x,z)=>({s:x,lat:z,w:10}) }
});
function claims() {
  const list = [];
  street.ghosts(list);
  return list.map(g => [g.c.id,g.s]);
}
lead.lets = 4;
assert.deepEqual(claims(),[]);
last.z = -5.2;
assert.deepEqual(claims(),[[3,last.x]]);
last.z = -6;
last.zones[0].N = {join:{s:30}};
assert.deepEqual(claims(),[[3,25]]);
last.zones[0].N = N;
lead.lets = 0;
assert.deepEqual(claims(),[[1,25],[2,25],[3,25]]);
console.log('ok: waits at a crossing, a U-turn, a road entrance and on an empty road');
