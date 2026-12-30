// Relative weights on town streets. See docs/TRAFFIC.md for the estimates.
// Split the small bikes, vans and rickshaws among their different loads.
import { busy, byApron } from './busy.js';
import { KINDS } from '../ride/mix.js';

const minimum = 11 / 3.6;
const likes = { cg125: 1.1, delivery: 1.6, auto: 2.6, haval: .35, civic: .5, corolla: .6, coach: 0, bedford: 0 };
const local = {
  cd70: 31.2, family: 4, bikeLoad: 2, scooter: 2,
  ravi: 1, raviLoad: 1, hiace: 1, hiaceDoor: 1, qingqi: 1, qingqiFull: 2,
  handcart: 2, donkey: 1, shehzore: 1, tanker: .5, isbFeeder: 2,
};
export const STOPS = {
  auto: .9, qingqi: .9, bolan: .4, every: .3, ravi: .5,
  qingqiFull: .9, hiaceDoor: .75, raviLoad: .5, shehzore: .25, handcart: .6, isbFeeder: 1,
};

export function streetList(drivers) {
  return Object.entries(KINDS).map(([id, k]) => [
    drivers.kinds.find(q => q.id === id) ?? { id, ...k },
    local[id] ?? k.share * (likes[id] ?? 1),
  ]).filter(([, weight]) => weight > 0);
}

// A long shopping street that must stay full and still move: no slow loads in
// the lane, fewer cars, more bikes and rickshaws. The number of vehicles stays.
const LIVELY = new Set(['Commercial Market Road']);
export const lively = S => LIVELY.has(S?.name);
// The roads of Islamabad: mostly cars. The lead chose about 25 % motorbikes; the car-size share of the survey points to 7 to 24 %
// (docs/TOWN-FLOW.md). Few rickshaws: the police stop those that come into the city (docs/TRAFFIC.md, July 2023).
const AVENUE = { bikes: .22, rickshaws: .09, cars: 1, vans: .55 };
export function liking(k, S) {
  if (S?.pack) return AVENUE[k.bike ? 'bikes' : /^(auto|qingqi)/.test(k.id) ? 'rickshaws' : /^(bolan|every|ravi|hiace|shehzore)/.test(k.id) ? 'vans' : 'cars'];
  if (byApron(S) && k.v < minimum) return .25; // the film of the divided part shows no moving cart among 30 vehicles
  if (!LIVELY.has(S?.name)) return k.bike && S ? busy(S).bike ?? 1 : 1;
  return k.bike ? 1.2 : k.id === 'auto' || k.id === 'qingqi' || k.id === 'qingqiFull' ? 1.4 : .4;
}

// Test every piece, even short links that the driver's six metre look-ahead
// can skip. Keep the same limits on a driver's last choice at a crossing.
export function allowed(k, S, town) {
  if (S.name === 'Commercial Market lane') return false;
  if (k.id === 'isbFeeder') {
    const isb = S.pack === 'isb' || town.index.stage === 'Islamabad';
    return isb && S.edges.every(e => e[6] >= 6.5);
  }
  if (k.v < minimum && S.pack === 'isb') return false; // no carts on the wide roads of Islamabad
  if ((k.v < minimum || k.id === 'bikeLoad' || k.id === 'donkey') && LIVELY.has(S.name)) return false;
  if (k.id === 'donkey' || k.id === 'shehzore' || k.id === 'tanker') return S.edges.every(e => e[6] > 5);
  if (k.v < minimum || k.id === 'bikeLoad') return S.edges.every(e => e[6] >= 5);
  return true;
}

export function streetSpeed(k, width, variation) {
  // Carts keep walking speed even when they have the whole road.
  if (k.v < minimum) return k.v * variation;
  const free = Math.min(10.5, Math.max(3, k.v * (width > 5.5 ? .82 : .5))) * variation;
  return Math.max(minimum, free);
}
