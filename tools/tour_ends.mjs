// At 1115 m the rider must stay at the far end of Liaqat Road.
import assert from 'node:assert/strict';
import {prepareTour} from './tour_rider.mjs';

async function run(a,b,ring=false) {
  const start = {}, path = {length:ring ? 60 : 1115, at:s=>({x:s,z:0,w:6,rx:0,rz:1})};
  const street = {path, a:start, b:ring ? start : {}, oneway:true, cells:[]};
  const net = {streets:[street], need(){}, near:()=>[], island(){}, joins:[]};
  const ride = {pos:{}, streets:{put(_,s){ride.pos.x=s; ride.pos.z=0;}}};
  const game = {ctx:{town:{net,near(){}}}, ride, rig:{sync(){}}, settle(){}};
  await prepareTour({game,legs:[[0,a,b]]});
  const pts = game.tour.pts;
  return [pts[0][0],pts.at(-1)[0]];
}
assert.deepEqual(await run(980,1115),[980,1115]);
assert.deepEqual(await run(1115,980),[1115,980]);
assert.deepEqual(await run(1114,1117),[1114,1115]);
assert.deepEqual(await run(57,63,true),[57,3]);
console.log('ok: both ends of a street and a turn around a ring');
