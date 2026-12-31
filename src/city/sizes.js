// Sizes that the plan (layout.js), the drawing and the page share. The plan's own code loads only when something is planned.
export const CELL = 64, SPECIES = ['shisham', 'mulberry', 'eucalyptus', 'ashok', 'bougainvillea', 'neem', 'banyan', 'pine', 'chatin'];
// at size 1: trunk radius, crown radius, height where the crown starts, full height
// Envelope of all vertices at both detail levels. Include the shortest vertical
// scale (0.92) and circumscribe the crown with an octagon.
export const TREE = [[.55,3.86,2.90,8.6],[.55,3.60,1.88,5.6],[.55,3.19,2.04,13],[.55,1.33,.38,9.6],[.55,1.71,.15,2.72],[.55,4.27,2.68,7.6],[.95,6.79,-.05,10],[.38,2.65,1.8,10],[.38,5.9,2.95,8.8]];
/** the vehicles that stand still: parked.js draws them with the models of the traffic */
export const PARKED = ['car', 'van', 'rickshaw', 'coach', 'pickup', 'truck', 'tanker', 'hiace', 'qingqi', 'donkey', 'barrow', 'loadbike'];
/** which models may stand on a place, and how often: those that fit its footprint in layout.js (guessed from docs/TRAFFIC.md) */
export const FIT = {
  car: { mehran: 5, cultus: 5, corolla: 5, oldcorolla: 3, bolan: 2, alto: 3, city: 2, civic: 1, wagonr: 1, swift: 1 },
  van: { bolan: 6, every: 3, 'park-raviLoad': 4, mehran: 3, alto: 1 }, rickshaw: { 'park-auto': 1 }, coach: { coach: 1 },
  // models/kerb.js: they only stand, nobody drives them
  pickup: { 'park-raviLoad': 1 }, truck: { 'park-shehzore': 1 }, tanker: { 'park-tanker': 1 }, hiace: { 'park-hiaceDoor': 1 }, qingqi: { 'park-qingqiFull': 1 }, donkey: { 'park-donkey': 1 }, barrow: { 'park-handcart': 1 },
  loadbike: { 'park-family': 3, 'park-bikeLoad': 4, 'park-scooter': 2, 'park-delivery': 2 },
};
/** true length and height of the parked cars (models/cars.js). A shop's cloth roof begins at 1.8 m: a low car stands with its side below the edge of it, a van does not. A Mehran
 *  fits between two carts where a Corolla does not */
export const CARS = { mehran: [3.3, 1.41], alto: [3.4, 1.49], cultus: [3.6, 1.54], corolla: [4.62, 1.48], oldcorolla: [4.53, 1.48], city: [4.44, 1.49], civic: [4.63, 1.44], swift: [3.85, 1.52], wagonr: [3.6, 1.67] };
/** footprint of every loose thing in its own frame: u from, to, d from, to, height */
export const FOOT = {
  pickup: [-1.64, 1.64, -.72, .72, 2.08], truck: [-2.6, 2.6, -.95, .95, 2.5], tanker: [-3.25, 3.25, -1.15, 1.15, 2.96], hiace: [-2.72, 2.72, -1.05, 1.05, 2.3], qingqi: [-1.59, 1.59, -.74, .74, 1.88], donkey: [-1.95, 1.95, -.76, .76, 1.78], barrow: [-1.18, 1.18, -.56, .56, 1.23], loadbike: [-1.08, 1.08, -.51, .51, 1.85],
  clock: [-3.8, 3.8, -3.8, 3.8, 19], pole: [-.36, .36, -.36, .42, 7.2], transformer: [-.75, .75, -1.6, 1.6, 9], bike: [-.42, .42, -.98, .98, 1.3], car: [-2.32, 2.32, -.93, .93, 1.95], van: [-1.72, 1.72, -.78, .78, 1.95], rickshaw: [-1.4, 1.4, -.72, .72, 1.8], coach: [-5.75, 5.8, -1.5, 1.5, 3.8],
  chai: [-3.1, 3.1, -1.35, 2.75, 2.8], cart: [-1.5, 1.5, -1.5, 1.1, 2.5], juice: [-1.35, 1.35, -1.15, 1.2, 2.6], fruit: [-1.6, 1.6, -1.5, .95, 2.7], shelter: [-3.3, 3.3, -1.35, 1.35, 3.3], crates: [-.75, .95, -.2, .75, 1.0], sacks: [-.3, 1.3, -.3, .35, .7],
  bench: [-.1, 1.85, -.25, .55, .95], genset: [-1.5, 1.5, -.66, .66, 2.2], drum: [-.36, .36, -.36, .36, 1.2], bricks: [-.75, .75, -.5, .5, .8], tyres: [-.4, .4, -.4, .4, 1.2], cooler: [-.5, .5, -.42, .42, 1.95], gasCage: [-2.35, 2.35, -.75, .75, 2.4], rack: [-.85, .85, -.32, .32, 1.75], bush: [-1.6, 1.6, -.5, .5, 1.4], shrub: [-1.12, 1.12, -1.12, 1.12, 1.8], polelamp: [-.2, .2, -.2, .2, 9.3], plants: [-1.05, 1.05, -.4, .4, 1.4], barber: [-1.0, 1.0, -.85, 1.05, 2.35], cobbler: [-.9, .9, -.75, .75, 1.7], tikka: [-1.35, 1.35, -1.25, .85, 2.4], cat: [-.14, .3, -.18, .2, .45], board: [-.4, .4, -.28, .28, 1.25], sweep: [-.2, .2, -.2, .2, 1.8], bollard: [-.16, .16, -.16, .16, .9], swings: [-.6, .6, -.6, .6, 1.9], dustbin: [-.32, .32, -.32, .32, 1.15],
  spread: [-1.05, 1.05, -.98, .72, .62], bags: [-.52, .52, -.32, .32, .62], stools: [-.58, .58, -.34, .34, .5],
  steelbench: [-.78, .78, -.3, .4, .9], wheelbin: [-.32, .32, -.42, .36, 1.1], planter: [-.56, .56, -.56, .56, 2.5], slatbox: [-1.68, 1.68, -.68, .68, 2.15],
  load: [-.32, .32, -.32, .32, .36], chowk: [-3.3, 3.3, -3.3, 3.3, 12.1], umbrella: [-1.06, 1.06, -1.06, 1.06, 3.48], rehri: [-1.15, 1.15, -.58, .58, 1.7], arcade: [-2.21, 2.21, -.44, .5, 4.95], lamppost: [-.42, .42, -.18, .18, 4.3], shoewall: [-.95, .95, -.34, .34, 2.1], swatch: [-.92, .92, -.24, .24, 1.8], dummies: [-.9, .9, -.32, .32, 1.75], fruitcart: [-1.15, 1.15, -.58, .58, 1.4], degh: [-.62, .62, -.55, .55, 1.3], charpai: [-.98, .98, -.5, .5, 1.6], glasscase: [-.75, .75, -.3, .3, 1.1], water: [-.24, .24, -.24, .27, 1.25], chairs: [-.7, .7, -.38, .38, .95], bundle: [-.62, .62, -.4, .4, 1.05], cartons: [-.58, .6, -.36, .36, 1.5], pots: [-.35, .35, -.35, .35, 1.98], cone: [-.21, .21, -.21, .21, .75], trunks: [-.6, .6, -.4, .4, 1.85], rugs: [-.95, .95, -.4, .4, 1.9], rail: [-1.75, 1.75, -.07, .07, 1.1],
  heap: [-.95, .95, -.46, .46, 1.12], shoerow: [-.95, .95, -.46, .46, .95], bookpile: [-.95, .95, -.46, .46, 1.05], shadeS: [-1.12, 1.12, -.72, .72, 3], shadeL: [-1.62, 1.62, -.95, .95, 3], tarp4: [-1.6, 1.6, -2, 2, 1.1], tarp5: [-1.9, 1.9, -2.5, 2.5, 1.1], tarp6: [-2.1, 2.1, -3, 3, 1.1], tarp7: [-2.1, 2.1, -3.5, 3.5, 1.1],
  flood: [-.26, .26, -.26, .55, 10.2], floodpole: [-.26, .26, -.26, .26, 12.8], palmBox: [-1.12, 1.12, -.24, .24, 2.2],
  sapling: [-.84, .84, -.84, .84, 3.5], rims: [-1.1, 1.1, -.3, .3, 2], toys: [-1.25, 1.25, -.35, .5, 1.36], bananas: [-1, 1, -.45, .45, 1.2],
  ucbin: [-.7, .7, -.5, .5, 1.26], extinguishers: [-.76, .76, -.3, .32, .75], palmpot: [-.73, .73, -.73, .73, 1.9], whitepot: [-.4, .4, -.4, .4, 1.6], covered: [-1.3, 1.3, -.55, .55, 1.56], fans: [-.95, .95, -.3, .3, 1.78], fridge: [-.38, .38, -.34, .36, 1.88], cycle: [-.88, .88, -.28, .28, 1.02],
  shortPalm: [-.72, .72, -.72, .72, 2.9], kerbBlock: [-.84, .84, -.23, .23, .85],
  roundBush: [-.56, .56, -.56, .56, 1.5], broadBush: [-.73, .73, -.73, .73, 1.5],
};
export const MARGIN = 220;
/** the part of the city at a place: its houses, trades and names */
export const zoneOf = z => z > 250 ? 'saddar' : z > -2500 ? 'old' : z > -3650 ? 'mid' : 'north';
