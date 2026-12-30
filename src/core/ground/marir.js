// Marir. Both roads stay at street level. The channels go under them.
// The banks, water level and buried drain section are estimates in metres.
export const leh = {
  pts: [[-251,-485],[-186,-445],[-116,-390],[-66,-330],[-37,-272],
    [-14,-222],[8,-206],[34,-185],[58,-165]],
  w: 15
};
export const drain = { pts: [[44,-386],[112,-379]], w: 3 };
export const waterLevel = -10.1;

function fade(t) {
  t = Math.min(1,Math.max(0,t));
  return t*t*(3-2*t);
}

export function bankDistance(x,z,line) {
  let best = Infinity;
  for (let i=1; i<line.pts.length; i++) {
    const [a,b] = line.pts[i-1], dx = line.pts[i][0]-a, dz = line.pts[i][1]-b;
    const t = Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    best = Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2);
  }
  return Math.sqrt(best)-line.w;
}

// Keep the shop plots level up to and behind Moti Mahal Plaza. Round off
// the join to the old height grid outside the street and behind the houses.
export function marirHeight(x,z,base) {
  const axis = z > -215 ? 11-(z+215)*.8 : z > -315 ? 11-(z+215)*.54 : Math.min(89,65-(z+315)*.18);
  const plaza = fade((-z-170)/48)*fade((z+340)/40);
  const side = x-axis;
  const weight = fade((83+plaza*(side>0?64:0)-Math.abs(side))/37)
    * fade((-z-29)/35)*fade((z+594)/40);
  const level = base + (-4.65-base)*weight;
  if (x < -95 || x > 90 || z < -360 || z > -130) return level;
  const cut = fade((x+95)/46)*fade((z+360)/62)*fade((13-bankDistance(x,z,leh))/9);
  return level + (waterLevel-1-level)*cut;
}

export const tipu = r => r.id === '1302809154-0' || r.id === '1302809155-0' || r.id === '1302809156-0';
