// A row is ready to join Murree Road. A stream of passing cars leaves
// almost enough space, but no gap in the kerb lane lasts three seconds.
import assert from 'node:assert/strict';
import { Path } from '../src/core/route.js';
import { Locals } from '../src/town/traffic.js';

const car = s => ({s, road:0, v:8, acc:0, hw:.8, hl:2, lat:-3, letT:0, noLet:0});
const c = {hw:.65, hl:1.5, wait:0, queued:0};
const o = {road:0, s:100, a:0, b:45};
const me = {seen:false, lat:-3, hw:.4, s:82, v:7};
const close = car(91), next = car(58), inner = {...car(58),lat:1};
const stream = [next,inner,close];
const D = {lists:[stream], me:[me], roads:[{at:()=>({w:9})}]};
const town = Object.assign(Object.create(Locals.prototype), {D, p:{}});

assert.equal(town.gap(c,o), false);
assert.equal(next.letT, 0, "leave moving traffic alone");
assert.equal(c.nogap,next);
c.wait = c.queued = 6;
town.rs = 5;
town.zip = () => 85;
next.s = 45;
assert.equal(town.gap(c,o), false, 'the ramp waits for a gap too');
assert.ok(next.letT > 0, 'a driver in the kerb lane lets one from the ramp in');
next.letT = 0;
next.letIn = null;
next.s = 58;
delete town.zip;
close.acc = -2; // he may stop in the mouth
assert.equal(town.gap(c,o), false);
assert.ok(next.letT > 0, 'ask the next driver for a gap');
assert.equal(close.letT, 0, 'let the car already at the mouth pass');
assert.equal(inner.letT, 0, 'leave the next lane alone');
const room = next.letIn.s - next.letIn.hl - next.hl - next.s;
assert.ok(room >= next.v ** 2 / 4 + 4, 'leave room for gentle braking');
next.letT = 0;
me.seen = true;
assert.equal(town.gap(c,o), false, 'rider has priority');
assert.equal(next.letT, 0);
me.seen = false;
close.acc = 0;
town.rs = 0; // the front of the queue has waited, the rider has only just arrived
assert.equal(town.gap(c,o), true, 'the moving car will clear the long turn before we get there');
assert.equal(town.gap(c,{...o, b:20}), false, 'the same gap is too short at a short turn');
close.v = 2;
assert.equal(town.gap(c,o), false, 'do not count on a crawling vehicle to clear');
close.s = 110;
next.s = 78;
assert.equal(town.gap(c,o), false, 'no room to brake before the reserved lane');
next.s = 58;
next.v = 3;
assert.equal(town.gap(c,o), true, 'only enter after the gap opens');
console.log('ok: kerb lane yields with room to brake, rider keeps priority');

// Use the same smoothed widths as a street in the game.
const bike = {bike:true, hw:.4, kind:{id:'cd70'}};
function offset(name, width) {
  const path = new Path([[0,0,0,width,1,'road'], [50,0,0,width,1,'road']]);
  return town.lane(bike, {name, oneway:false}, path.at(25, {}).w);
}
const left = offset('Bohar Bazaar', 3.5);
assert.ok(left - bike.hw > -1.75, 'keep both wheels inside the kerb');
assert.ok(-2 * (left + bike.hw) > 1, 'leave a metre between oncoming bikes');
assert.ok(offset('Kartarpura Road', 3.6) > -.9, 'leave the usual kerb space at 3.6 m');
