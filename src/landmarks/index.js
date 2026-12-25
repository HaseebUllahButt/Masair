// All places that were modelled from pictures. src/city plans and draws them.
import saddar from './saddar/index.js';
import road from './road/index.js';
import fuel from './fuel.js';
import isb from './isb/index.js';
import town from './town/index.js';
export const SPOTS = [...saddar, ...road, ...fuel, ...isb, ...town];
