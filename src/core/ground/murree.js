// Northbound shop edge. End every slope on a two-metre road section.
// See docs/MURREE-PAINT.md for photos and estimated limits.
export const SADDAR_DUST = 72, SHOP_TAR = 73, WARIS_WALK = 74;
// Asphalt type, in steps of 1/32. Between plain route (1) and lake road (<.75).
export const SHOP_EDGE = 28 / 32;
// Film f026–027. The wall ends before the bank. The shop side of
// the service road is about 2 m ahead in its own station numbers.
export const COMMITTEE_END = 3098;
const bankRamp = COMMITTEE_END + 2 - 6;
const ramp = (s,a,b) => Math.max(0, Math.min(1,(s-a)/6,(b-s)/6));

// The shop edge follows the surface lane at both forks. Its metres
// start at the fork, while the main road continues at a different height.
export function shopMetres(side,s) {
  if (side === 'north') return s;
  if (side === 'committee-n') return s + 2588;
  if (side === 'chandni-n') return s + 4560;
  return -1;
}

export function apron(s) {
  if (s < 700 || s >= 4716) return 0;
  if (s < 900) return ramp(s,700,796);
  if (s < 2000) return ramp(s,918,1096);
  if (s < bankRamp) return ramp(s,2034,2596);
  if (s < 3160) return ramp(s,bankRamp,3160);
  if (s < 3250) return ramp(s,3176,3208);
  if (s < 3300) return ramp(s,3256,3290);
  if (s < 3600) return ramp(s,3394,3456);
  // The lane mouth runs through 3766. Raise the walk on its far side.
  if (s < 3800) return ramp(s,3698,3772);
  return ramp(s,3870,4716);
}

export const dustAt = s => (s >= 640 && s <= 852) || apron(s) > 0 ? SADDAR_DUST : 0;

// A low worn lip outside the parts shops. Match the two-metre panels
// in build.js so walkers follow the same small changes as the paving.
const lip = [.11, .105, .115, .09, .105, .11, .12, .115, .10, .08, .105];
function warisLip(m) {
  const i = Math.floor(m / 2), a = lip[i % lip.length], b = lip[(i+1) % lip.length];
  return a + (b-a)*(m/2-i);
}

export function walkRise(side,s) {
  const m = shopMetres(side,s);
  // The chairs and stalls stand on short worn kerbs after the underpass.
  const kerb = m >= 3456 && m < 3876 ? warisLip(m)
    : m >= 3102 && m < 3456 ? .115 : .165;
  return kerb * (1 - apron(m));
}

export function roadsideRise(q, base=.10) {
  if (q.side >= 0 || q.e >= 10) return base;
  const s = shopMetres(q.r.id,2*(q.i+q.t));
  // Keep the forecourt level to the shop steps. Blend back under the
  // buildings. At the old Saddar parking strip the walls stand closer.
  const reach = s < 900 ? 7 : 10;
  return base * (1 - apron(s) * Math.max(0,Math.min(1,(reach-q.e)/3)));
}

// The education office faces 83.3 degrees. Its road rises about 38 cm
// along the 44 m front. Use the high end for the level site, then blend
// back to the terrain outside the walls (castle.js, 53.3 m deep).
const office = { x: 24.4, z: -1009.5 };
const heading = 83.3 * Math.PI / 180, nx = Math.sin(heading), nz = -Math.cos(heading);
export function officeLevel(net) {
  return net.nearMain(office.x + 22 * nz, office.z - 22 * nx)?.y ?? 0;
}
export function officeLand(x, z, y, level) {
  const dx = x - office.x, dz = z - office.z;
  const along = Math.abs(dx * nz - dz * nx), back = -dx * nx - dz * nz;
  const weight = Math.min(1, (28 - along) / 6, (60 - back) / 6, 1 + back / 2);
  return weight > 0 ? y + (level - y) * weight : y;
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
