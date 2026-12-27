// Run with node tools/traffic/town-kinds.mjs. No renderer or map switch.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRoute } from '../../src/core/route.js';
import { Town } from '../../src/town/net.js';
import { Drivers, KINDS, lanesOf } from '../../src/ride/drivers.js';
import { paintFor } from '../../src/ride/mix.js';
import { streetSpeed } from '../../src/town/traffic-kinds.js';
import { Locals } from '../../src/town/traffic.js';

const read = file => JSON.parse(readFileSync(new URL('../../public/map/' + file + '.json', import.meta.url)));
const route = buildRoute(read('route'));
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const ids = ['handcart', 'donkey', 'shehzore', 'tanker', 'scooter', 'family', 'bikeLoad', 'raviLoad', 'hiaceDoor', 'qingqiFull', 'isbFeeder'];
const kind = id => ({ ...KINDS[id], id });
const feeder = kind('isbFeeder');
const width = (w, pack = '') => ({ pack, edges: [[0,0,0,'','','',w]], path: { length: 50, at: () => ({ w }) } });
for (const map of ['town', 'isb']) {
  const town = new Town(read(map + '/index'), route, async n => read(map + '/' + n));
  await town.need(town.index.cells);
  const D = new Drivers(lanesOf(route), { sizes }), T = D.locals = new Locals(D, town, sizes);
  D.use(Object.keys(KINDS), false);
  D.locate(0, 0, 0, 0, true, null);
  T.read();
  const drawn = new Set();
  for (let i = 0; i < 5000; i++) {
    drawn.add(T.pick().id);
    assert(!ids.includes(D.pick(i % 2).id), 'town vehicle on the main road');
  }
  for (const id of ids) assert(drawn.has(id), id);
  T.any = true; // even a driver with no other exit must respect the width
  for (const id of ['handcart', 'bikeLoad', 'donkey', 'shehzore', 'tanker']) {
    for (const w of [4.99, 5, 5.01]) assert.equal(T.fits(kind(id), width(w), 20), w > 5 || w === 5 && (id === 'handcart' || id === 'bikeLoad'), id);
    const short = width(7);
    short.edges.push(...width(3).edges);
    assert(!T.fits(kind(id), short, 20), id + ' missed a short narrow section');
  }
  for (const id of ['handcart', 'donkey']) assert(!T.fits(kind(id), width(9, 'isb'), 20), id);
  T.any = false;
  for (const id of ids) {
    if (T.fits(kind(id), width(4.9), 20)) assert(streetSpeed(kind(id), 4.9, .82) >= 11 / 3.6, id);
  }
  assert(T.fits(feeder, width(6.5, 'isb'), 20));
  assert(!T.fits(feeder, width(6, 'isb'), 20));
  assert.equal(T.fits(feeder, { ...width(7), pack: undefined }, 20), map === 'isb');
  const wide = T.spots.filter(o => o.w >= 6.5 && o.s > 50 && o.s < o.S.path.length - 100);
  const driving = [];
  for (const id of map === 'town' ? ids.slice(0, -1) : ['isbFeeder']) {
    let car;
    for (const o of wide) {
      if (map === 'isb' && !o.S.oneway) continue;
      car = T.add(o.S, o.s, 1, kind(id), .25);
      if (car) break;
    }
    assert(car, id + ' has no route');
    assert.equal(car.v0 * 3.6 < 11, id === 'donkey' || id === 'handcart', id);
    const x = car.x, z = car.z;
    T.fresh = false;
    T.tick = 60;
    car.run = id === 'isbFeeder' ? 0 : 60;
    let stopped = false;
    for (let i = 0; i < (id === 'isbFeeder' ? 800 : 80); i++) {
      T.step(1 / 40);
      T.set(car, car.u, car.side);
      if (car.rest && car.v < .2) {
        const h = T.here(car);
        assert(h.abs < 0 && h.w / 2 + h.abs - car.hw < .85, 'wrong kerb');
        stopped = true;
      }
    }
    if (id === 'isbFeeder') {
      assert.equal(paintFor(id, () => .4), 0x75dfd5);
      assert(stopped && car.v > .5, 'feeder must stop and leave');
    }
    assert(Math.hypot(x - car.x, z - car.z) > 1, id + ' did not move');
    driving.push(id);
    T.reset();
  }
  const o = wide[Math.floor(wide.length / 2)];
  for (const [level, cap] of [['quiet', 18], ['normal', 68], ['rush', 84]]) {
    D.level = level;
    D.locate(o.x, o.z, 0, 0, true, null);
    T.crowd();
    assert(T.cars.length && T.cars.length <= cap && T.want <= cap, level);
    T.reset();
  }
  console.log(map, driving.join(' '), 'passed');
}
