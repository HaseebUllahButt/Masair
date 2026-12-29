// Exercise the real tour tick without a render loop. No wall clock or traffic randomness.
import assert from 'node:assert/strict';
import { startTour, result } from './tour_rider.mjs';

function test({ big = false, cycle = false, timed = false } = {}) {
  const pts = Array.from({ length: 40 }, (_, i) => [1.5 * i, 0, 0]);
  const tour = { pts, over: 0, i: 0, far: 0, top: 0, marks: [], names: [], run: true, stop: 0,
    wait: 699, laps: 1, stops: [], falls: [], late: [], ms: [], touch: 0 };
  const road = { w: 6.5 };
  const ride = { frame: { street: { name: 'test street', oneway: true } }, pos: { x: 0, y: 0, z: 0 },
    at: 4, lat: 0, heading: 0, v: 0, road, here: () => road };
  const cars = cycle ? [1,2].map(id => ({ id, x: id*3, y: 0, z: 0, h: 0, v: 0, hl: 1, hw: .8, still: 60, after: timed })) : [];
  if (cycle) { cars[0].front = cars[1]; cars[1].front = cars[0]; }
  const locals = { cars, waits: c => c.front?.front === c, tell: () => [] };
  const traffic = { bodies: cars, locals, crash: { count: { touch: 0 }, ride } };
  const ends = ['A','B'].map(name => ({ s: 0, S: { name, path: { length: 200, at: () => road } } }));
  const nodes = big ? [{ x: 0, y: 0, z: 0, ends }] : [];
  const game = { tour, ride, traffic, ctx: { town: { net: { nodes } } }, ui: { playing: true } };
  const { tick } = startTour({ vmax: 40/3.6, game });
  let t = 0;
  const advance = seconds => {
    for (let i = 0; tour.run && i < seconds * 10; i++) tick(t += 100);
  };
  return { tour, ride, cars, advance, report: () => result(game), skip: ms => tick(t += ms) };
}
const still = test();
still.advance(59);
still.skip(120000);
assert(still.tour.run);
still.advance(2);
const jam = still.report();
assert.equal(jam.done, false);
assert.match(jam.lock, /test street.*60 s/);
const crossing = test({ big: true });
crossing.advance(70);
assert(crossing.tour.run);
const timed = test({ big: true, cycle: true, timed: true });
timed.advance(65);
assert(timed.tour.run);
const loop = test({ big: true, cycle: true });
loop.advance(35);
assert.match(loop.report().lock, /1 > 2/);
const moving = test();
moving.advance(31);
moving.ride.pos.x = 1;
moving.advance(31);
assert(moving.tour.run);
moving.ride.pos.z = 50;
moving.advance(1);
assert(!moving.tour.run && moving.report().lost);
// Saidpur Road. A gap beyond the Alto looks clear, but there is
// too little road to move across before its rear corner.
function pass(withCar) {
  const scene = test();
  scene.ride.v = 4.4;
  scene.cars.push({ id: 1, x: 15, z: .5, h: 0, v: 0, hw: .65, hl: 1.3 });
  if (withCar) scene.cars.push({ id: 2, x: 10, z: 2, h: 0, v: 0, hw: .74, hl: 1.7 });
  scene.advance(.1);
  return scene.tour.over;
}
assert.equal(pass(true), 0, 'do not steer across the stopped car');
assert(pass(false) > 0, 'use the clear lane without the car');

// The route clears the van but the bike is still to the right of its line.
const van = test();
van.ride.pos.z = .42;
van.cars.push({ id: 1, x: 2.9, z: 1.5, h: 0, v: 0, hw: .73, hl: 1.7 });
van.advance(3);
assert.equal(van.tour.want, 0, 'do not creep into the van');
console.log('OK: lost bike, stationary bike, big crossing, timed yield, closed row, movement, pause and passing a stopped row');
