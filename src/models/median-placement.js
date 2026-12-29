// Fences, flower pots and lamps in the middle of the road, in north route metres. The plants: strip.js.
// The ground worker still checks the kerbs, openings and Metro footings.
const bare = { fence: false, planter: false, lamps: 30 };
const pots = { ...bare, planter: true };
/** from this north metre on lies Islamabad: a green strip with trees (src/city/isb.js), no fence and no pots. lamps = one in so many 2 m steps */
export const GREEN = 9450;
const green = { ...bare, lamps: 20 }, lake = { ...bare, fence: true, planter: true };
export function medianAt(s) {
  if (s > 16500) return lake;
  if (s > GREEN) return green;
  if (s >= 382 && s <= 456) return pots;
  return bare;
}
