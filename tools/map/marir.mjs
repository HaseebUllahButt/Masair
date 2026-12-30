// Run after the route and service roads have been built. Two short spans
// over cuts in level ground. The generic 190 m approaches overlap here.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../public/map/', import.meta.url);
const level = -4.65; // game metres, between the two ends of the old approach
const spans = [[1585,1664], [1789,1820]];

function levelRoads(data) {
  const north = data.lines.find(l => l.dir === 'north').pts;
  const metres = [0];
  for (let i = 1; i < north.length; i++) {
    const [x,,z] = north[i], prev = north[i-1];
    metres.push(metres[i-1] + Math.hypot(x-prev[0],z-prev[2]));
  }
  // Use the same cross sections on both sides of the median.
  for (const line of data.lines) {
    const points = line.pts, reverse = line.dir === 'south';
    const along = points.map(([x,,z],i) => {
      if (!reverse) return metres[i];
      if (x < -200 || x > 150 || z < -640 || z > 10) return -1;
      let best = Infinity, s = -1;
      for (let j = 1; j < north.length && metres[j] < 2100; j++) {
        const [a,,b] = north[j-1], dx = north[j][0]-a, dz = north[j][2]-b;
        const t = Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
        const d = (x-a-dx*t)**2 + (z-b-dz*t)**2;
        if (d < best) { best = d; s = metres[j-1]+t*(metres[j]-metres[j-1]); }
      }
      return s;
    });
    for (let i = 0; i < points.length-1; i++) {
      const s = along[i];
      if (s < 1410 || s > 1990) continue;
      const p = points[i];
      // Blend into the unchanged grades at both ends. Round only once.
      const t = Math.min(1,(s-1410)/28,(1990-s)/28);
      const end = s < 1700 ? -4.6 : -4.71;
      p[1] = Math.round(100*(end+(level-end)*t))/100;
      const mid = (s+along[i+1])/2;
      p[5] = spans.some(([lo,hi]) => mid >= lo && mid < hi) ? 'bridge' : 'road';
    }
  }
}

// Preserve the Tipu Road turn below the deck. Heights below are estimates.
// Its two branches share the end points of the lower lane. The other
// road mouths meet the carriageways at grade and taper back to old ground.
const profiles = {
  1151088174: [level,level],
  23628044: [level,level,level,level,level,level,level,level,level,level],
  230824105: [level,level,level,level,level,level,level,level],
  '519696644-3': [-6.49,-6.44,-6.42,-6.42,-6.33,-5.53,-4.8,level,level,level],
  '519696644-4': [level,level],
  519696647: [level,-4.62,-5.23,-5.56,-6.28,-6.42,-5.96,-5.4],
  754504234: [-5.42,-5.62,-5.81,-6,-6.08,-5.92,-5.64,-5.3,-4.98,-4.75,-4.74,-4.5,-4.28,level],
  533847255: [-3.04,-3.55,-4.1,level,level],
  '533847256-1': [-4.23,-4.36,-4.55,level,level,level,level],
  754504235: [level,level,level,-5.2,-5.42,-6.07,-6.79],
  1302809152: [level,level,level],
  1302809153: [level,level],
  1302809154: [-9.4,-8.1,-6.85,-6.58,-5.25,level],
  1302809155: [level,-5.37,-5.84,-6.04,-7.43],
  1302809156: [-7.43,-7.83,-8,-8.2,-8.88,-9.4,-9.4,-9.4,-9.4],
  1471724540: [level,level],
  1471724541: [level,level],
  1471724542: [level,level,level,level]
};
function edit(name,text) {
  if (name === 'route') {
    const data = JSON.parse(text);
    levelRoads(data);
    return JSON.stringify(data);
  }
  return text.replace(/"id":"(\d+)-(\d+)"[^{}]*?"pts":(\[\[.*?\]\])/g,(row,id,n,raw) => {
    const ys = profiles[n === "0" ? id : id+"-"+n];
    if (!ys) return row;
    const pts = JSON.parse(raw);
    if (pts.length !== ys.length) throw Error('Changed road '+id);
    pts.forEach((p,i) => p[1] = ys[i]);
    return row.replace(raw,JSON.stringify(pts));
  });
}

for (const name of ['route','chunks/-1_-1','chunks/0_-1','chunks/0_-2']) {
  const file = new URL(name+'.json',root), before = readFileSync(file,'utf8');
  const after = edit(name,before);
  if (before !== after) writeFileSync(file,after);
}
