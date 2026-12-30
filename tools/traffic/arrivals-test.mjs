// Masair. Check the clock independently of drivers who turn or stop before the line.
import assert from 'node:assert/strict';
import { Arrivals, hourly, onApproach } from '../../src/ride/arrivals.js';

const rates = { quiet:[1540,1330], normal:[2567,2216], rush:[3733,3223], night:[1167,1007] };
function simulate(road, mode, follow = 0, blocked = 0) {
  let id = 0;
  const admitted = [];
  const D = {
    level:mode==='night'?'normal':mode, night:mode==='night', t:0,
    rnd:(a,b)=>(a+b)/2, between:([a,b])=>(a+b)/2,
    next:()=>({id:++id}), entryKind:(r,s,k)=>k,
    enter(r,s,e,k) {
      if (D.t<blocked) return null;
      admitted.push({id:k.id,t:D.t});
      return k;
    }
  };
  assert.equal(hourly(road,D.level,D.night),rates[mode][road]);
  const A = new Arrivals(D,road,[4,8],0,600), E = {a:{},b:{}};
  for (let tick=1;tick<=40*600;tick++) {
    D.t = tick/40;
    const s = follow * A.speed * D.t;
    A.advance(D,s,s+600,E);
  }
  return { A, admitted };
}
for (const road of [0,1]) {
  assert(!onApproach(road,road?20952:600));
  assert(onApproach(road,road?13694:7850));
  for (const mode in rates) {
    const {A,admitted} = simulate(road,mode);
    assert(Math.abs(admitted.length - rates[mode][road]/6) < 6);
    assert.equal(A.front.entered,0);
  }
}
const {A,admitted} = simulate(0,'rush',0,15);
assert(A.back.delayed>10);
assert.equal(admitted[0].id,1);
for (let i=1;i<admitted.length;i++) assert(admitted[i].t-admitted[i-1].t >= .4-1e-8);
assert.equal(simulate(0,'normal',1).admitted.length,0);
const fast = simulate(0,'normal',2);
assert.equal(fast.A.back.entered,0);
assert(Math.abs(fast.A.front.entered-rates.normal[0]/6)<6);
console.log('ok: directional rates, blocked entry, moving observer');
