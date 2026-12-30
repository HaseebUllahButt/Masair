// All that only a new plan of the streets needs: worker.js loads it when it plans, which a first start does after Ride.
export { makeLayout } from './layout.js';
import { PLACED, STRIPS as BARE } from './known.js'; import { HEIGHTS, WALKS } from './heights.js'; import { settle as take, walkName } from './settle.js';
export { PLACED }; export const STRIPS = BARE.map(w => WALKS[walkName(w)] ? { ...w, rest: WALKS[walkName(w)] } : w), settle = cells => take(cells, HEIGHTS);
export { SPOTS } from '../landmarks/index.js';
