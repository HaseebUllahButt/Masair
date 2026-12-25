// North route metres. Only the short runs visible in the reference set.
// The ground worker still checks the kerbs, openings and Metro footings.
const shrubs = [
  [530, 620], [925, 990], [1660, 1750], [1850, 1940],
  [2360, 2450], [2490, 2868], [2899, 3080],
  [3170, 3260], [3400, 3480], [4380, 4460],
  [4950, 4980], [5070, 5110], [6480, 6520],
  [7210, 7250], [7710, 7750], [8540, 8580],
];
const bare = { fence: false, planter: false, hedge: false, lamps: 30 };
const hedge = { ...bare, hedge: true };
const pots = { ...bare, planter: true };
/** from this north metre on lies Islamabad: a green strip with trees (src/city/isb.js), no fence and no pots. lamps = one in so many 2 m steps */
export const GREEN = 9450;
const green = { ...bare, lamps: 20 }, lake = { ...bare, fence: true, planter: true, hedge: false };
export function medianAt(s) {
  if (s > 16500) return lake;
  if (s > GREEN) return green;
  if (s >= 382 && s <= 456) return pots;
  for (const [start, end] of shrubs) {
    if (s < start) break;
    if (s <= end) return hedge;
  }
  return bare;
}
