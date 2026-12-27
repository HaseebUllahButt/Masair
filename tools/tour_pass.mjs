// Replay the decision at the three r76 falls on a straight street.
// Distances are metres ahead of the bike and right of the normal line.
import assert from 'node:assert/strict';
import { startTour } from './tour_rider.mjs';

const pts = Array.from({length:40}, (_,i) => [1.5*i,0,0]);
function choose(pts, over, kmh, stop, bodies) {
  const tour = {pts, over, i:0, far:0, top:0, marks:[], names:[], run:true, stop, wait:699};
  const road = {w:6.5};
  const ride = {frame:{street:{oneway:true}}, pos:{x:0,y:0,z:over}, heading:0, v:kmh/3.6, road, here:()=>road};
  const traffic = {bodies, crash:{count:{touch:0}}};
  startTour({vmax:40/3.6, game:{tour,ride,traffic}}).tick(17);
  return tour;
}
const decision = (over, kmh, ...bodies) => choose(pts,over,kmh,0,bodies);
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
// At the exit onto Murree Road the road direction differs from the bike's.
const bend = pts.map(([x]) => [x*Math.cos(.5), -x*Math.sin(.5), 0]);
const beside = {...cd70,x:-.4,z:-1.5,h:.65,v:0};
const start = (...cars) => choose(bend,0,0,3,cars).want;
assert.ok(start(beside)>0 && start(beside)<2, 'Market Road 137: start past a stopped bike behind');
assert.equal(start(beside,{...cd70,x:1.4,z:0,v:0}),0,'still wait for the bike ahead');
const cart = {...row, x:3, z:-1.15, v:0, rest:true};
assert.ok(choose(pts,0,0,3,[cart]).want > 0, 'start to pass the cart at the kerb');
assert.equal(choose(pts,0,0,3,[cart,{...cd70,x:1.7,z:1.2}]).want,0,'still wait for the passing bike');
// A family bike crosses Asghar Mall Road from the left at 349 m.
const family = {...cd70, x:15, z:-4.5, v:4, h:1.9};
assert.ok(decision(0,40,family).want < 9, 'slow before a crossing bike enters the lane');
assert.ok(decision(0,40,{...family,h:-1.9}).want > 10, 'ignore the bike moving away');
assert.ok(decision(0,40,{...family,y:6}).want > 10, 'ignore the crossing above');
console.log('ok: blocked moves, clear moves and separate levels');
