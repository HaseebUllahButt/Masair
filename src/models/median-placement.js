// North route metres. Only the short runs visible in the reference set.
// The ground worker still checks the kerbs, openings and Metro footings.
const shrubs = [
  [530, 620], [925, 990], [1660, 1750], [1850, 1940],
  [2360, 2450], [2490, 2750], [2880, 2990],
  [3170, 3260], [3400, 3480], [4380, 4460],
  [4950, 4980], [5070, 5110], [6480, 6520],
  [7210, 7250], [7710, 7750], [8540, 8580],
];
const bare = { fence: false, planter: false, hedge: false };
const hedge = { ...bare, hedge: true };
const pots = { ...bare, planter: true };
const lake = { ...bare, fence: true, planter: true };
export function medianAt(s) {
  if (s > 10336) return lake;
  if (s >= 382 && s <= 456) return pots;
  for (const [start, end] of shrubs) {
    if (s < start) break;
    if (s <= end) return hedge;
  }
  return bare;
}
