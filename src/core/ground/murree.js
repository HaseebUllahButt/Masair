// Use the same dust on the left pavement, parking area and soil behind them.
export const SADDAR_DUST = 72;
export const dustAt = s => s >= 640 && s <= 852 ? SADDAR_DUST : 0;

// Northbound metres on Murree Road. The open forecourt in Saddar has no step.
// Taper on the same two-metre panels as the paving and keep the house bases.
export function apron(s) {
  return Math.max(0, Math.min(1, (s - 700) / 6, (796 - s) / 6));
}

export function walkRise(side, s) {
  return side === 'north' ? .165 * (1 - apron(s)) : .165;
}

export function roadsideRise(q) {
  if (q.r.route !== 1 || q.side >= 0 || q.e >= 7) return .10;
  return .10 * (1 - apron(2 * (q.i + q.t)) * Math.min(1, (7 - q.e) / 3));
}

// See docs/MURREE-PAINT.md. Lane and edge values are percent lost.
// A kerb uses the spare blend weight of its single concrete layer.
// Zero keeps the old wear. One means bare concrete.
const bare=1, faded=.34, worn=.68, strong=.96;
const stretches = [
  // End in metres, lane loss, edge loss, middle kerb, outer kerb
  [ 236, 100, 100, faded,  bare],
  [ 344, 100, 100, strong, strong],
  [ 560, 100, 100, worn,   bare],
  [ 638, 100, 100, strong, bare],
  [ 850, 100, 100, strong, strong],
  [ 924, 100, 100, strong, worn],
  [1090, 100, 100, strong, bare],
  [1160, 100, 100, strong, worn],
  [1440, 100, 100, strong, bare],
  [1890, 100, 100, strong, strong],
  [2040,  68, 100, strong, faded],
  [2590, 100, 100, worn,   bare],
  [3090, 100,  55, bare,   bare],
  [3560, 100, 100, faded,  bare],
  [3730, 100, 100, worn,   bare],
  [4710, 100, 100, faded,  bare],
  [5330,  18,  24, bare,   bare],
  [5680,  29,  26, worn,   strong],
  [5980,  66,  42, worn,   worn],
  [6590,  24,  28, bare,   bare],
  [7140,  20,  46, worn,   strong],
  [7390,  30,  43, bare,   worn],
  [7950,  14,  23, faded,  strong],
  [8190,  43,  18, strong, worn],
  [8620,  52,  32, worn,   worn],
  [8750,  16,  25, strong, worn],
  [9000,  16,  25, strong, bare],
  [Infinity, 0, 0, 0, 0],
].map(([end,lane,edge,middle,outside])=>({end,lane,edge,middle,outside}));

export function roadPaint(north) {
  for (const paint of stretches) if (north < paint.end) return paint;
}
