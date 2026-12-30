// All that only a new plan of the streets needs: worker.js loads it when it plans, which a first start does after Ride.
export { makeLayout } from './layout.js';
import { HEIGHTS } from './heights.js'; import { settle as take } from './settle.js';
export { PLACED, STRIPS } from './known.js'; export const settle = cells => take(cells, HEIGHTS);
export { SPOTS } from '../landmarks/index.js';
