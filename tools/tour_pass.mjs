// Replay the decision at the three r76 falls on a straight street.
// Distances are metres ahead of the bike and right of the normal line.
import assert from 'node:assert/strict';
import { startTour } from './tour_rider.mjs';

const pts = Array.from({length:40}, (_,i) => [1.5*i,0,0]);
function decision(over, kmh, ...bodies) {
  const tour = {pts, over, i:0, far:0, top:0, marks:[], names:[], run:true, stop:0, wait:699};
  const road = {w:6.5};
  const ride = {frame:{street:{oneway:true}}, pos:{x:0,y:0,z:over}, heading:0, v:kmh/3.6, road, here:()=>road};
  const traffic = {bodies, crash:{count:{touch:0}}};
  startTour({vmax:40/3.6, game:{tour,ride,traffic}}).tick(17);
  return tour;
}
const move = (...args) => decision(...args).over;

const row = {x:12,z:0,h:0,v:5,hl:1.8,hw:.75};
const cd70 = {x:3.5,z:1.6,h:0,v:22/3.6,hl:.95,hw:.38};
const ravi = {x:1.4,z:1.5,h:0,v:19/3.6,hl:1.6,hw:.7};
const alto = {x:3.6,z:1.9,h:0,v:8/3.6,hl:1.7,hw:.75};
assert.equal(move(0,25,row,cd70), 0, 'Market Road 350: crosses a bike');
assert.equal(move(0,26,row,ravi), 0, 'Market Road 457: crosses a pickup');
assert.equal(move(3.5,39,alto), 3.5, 'Saidpur Road 619: returns across a car');
assert.equal(move(3.5,39,{...alto,x:-1}), 3.5, 'still beside the car');
assert.equal(move(3.5,25,{...alto,x:-5,v:13}), 3.5, 'a car is catching up');
assert.ok(decision(2.3,38,{...row,x:4}).want <= 7.5, 'slows beside a van');
assert.equal(move(3.5,39,{...alto,x:-5}), 0, 'can return after the car');
assert.ok(move(0,25,row) > 0, 'can pass with a clear path');
assert.ok(move(0,25,row,{...cd70,y:6}) > 0, 'ignores traffic on a bridge');
console.log('ok: blocked moves, clear moves and separate levels');
