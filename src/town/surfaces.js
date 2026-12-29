import { marketWay } from './market.js';
// OSM ways in tools/map/town/raja.py. The same way can have many edges.
// Keep the walk and the concrete square on their own mapped outlines.
const bazaar = new Set([
  23130966,1020614430,23013731,14181413,318321583,236165577,236165578,236165580,14184756,
  23013695,23526315,23013722,23493944,23615369,236165575,263937064,625708805,625708806,
  833369430,833429412,833429402,833369431,833369433,
  230824100,230824103,230824098,230824101,1385915866,230824102,318321577,22703444,22703664,22733364,836294937
]);
const saddar = new Set([
  23013702,23013697,23013698,230805725,1119690772,230805723,773659568,264416235,
  23013694,23526688,23628119,23628133,23628137,10316403,
  203048384,203058397,203048381,230805727,203058395,203058393,688983175,
  10316238,230172022,230172024,230172025,23526839,11019979,10316231,1445828280,
  23013611,836294936,836294935,10316241,264416970,23130990
]);

const market = { dirt: 1, paint: false }, liaqat = { dirt: .83, paint: true, stripe: true };
const shops = { dirt: .54, paint: false }, kashmir = { dirt: .43, paint: true };
/** the edge of a street outside the bazaars. bare: no paving stones and no painted kerb, only grey concrete up to the shop steps: Circular Road (film
 *  GrGy3WJ6Aic) and the two ways of Commercial Market Road (street photos of 1 July 2024). The brick street of Commercial Market has clean stones and a
 *  plain kerb (film yHsts0tdhkU, November 2026) */
const BARE = { dirt: .3, paint: false, bare: true }, BRICK = { dirt: .08, paint: false };
const FLAT = { ...BARE, flat: true };
export const edgeOf = street => marketWay(street.edges?.[0]?.[15]) ? FLAT : street.name === 'Circular Road' ? BARE : street.name === 'Commercial Market Road' ? street.path?.w[0] < 5 ? BRICK : BARE : null;
export function approach(street) {
  const id = street.edges[0][15];
  if (bazaar.has(id)) return street.name === 'Liaqat Road' || street.name === 'Liaquat Road' ? liaqat : market;
  if (saddar.has(id)) return street.cls === 'secondary' ? kashmir : shops;
}
