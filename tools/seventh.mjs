// Probe the rendered lanes and the banks which the bike can reach.
// node tools/seventh.mjs --isb=all [--ways=way,way,...]
import { readFileSync } from 'node:fs';
import { around, town, world } from './drawn.mjs';
import { crosses } from '../src/ride/solids.js';

if (!process.argv.includes('--isb=all')) throw Error('Use --isb=all to check the paving under closures');
const { loopWays, loopEnds } = JSON.parse(readFileSync(new URL('../public/map/isb/index.json',import.meta.url)));
const ways = new Set(process.argv.find(s => s.startsWith('--ways='))?.slice(7).split(',').map(Number) ?? [
  ...loopWays.filter(w => !loopEnds.includes(w)).map(Math.abs),
  1116065431,1116065426,1116065427,1116065430, // below the interchange
  442021538,23865952,709363741,93773101,477974103,159355778,1536189515, // Jinnah to 7th
  159355760,159355781,21059195,159728119,730464132,708187008,564700121,697522946,804323422, // return
  159344340,1536189514,1536189511,1536189512,1536189513,19887259, // both tunnel lanes
  477974096,477974095,12528359,477974098,477974097,13787347, // upper decks
  804323418,804323414,804323413,804323419,804323416,697522945,
]);
const faces = { t: [], i: [] };
function top(x,y,z) {
  world.find(x,y-2,z,x,y+1.8,z,faces);
  let first = 1;
  for (let k=0;k<faces.n;k++) {
    const v = faces.t[k], i = faces.i[k];
    const up = (v[i+5]-v[i+2])*(v[i+6]-v[i])-(v[i+3]-v[i])*(v[i+8]-v[i+2]);
    if (up>0) first = Math.min(first,crosses(v,i,x,y+1.8,z,0,-3.8,0));
  }
  return first < 1 ? y+1.8-3.8*first : -Infinity;
}

let lanes = 0, banks = 0, length = 0, faults = 0;
// Separate paths stop short of their shared node after smoothing.
// Probe the gap as well as the last four metres of both approaches.
// A height check against Town.height alone misses a dent in that height.
let joins=0, worst=0;
function checkJoin(S,node,end) {
  const P=S.path, p=P.at(end ? P.length : 0), sign=end ? -1 : 1;
  around(node.x,node.z);
  let peak=0, where;
  for (let l=-1;l<=1;l+=.25) {
    let prev;
    for (let j=-4;j<=16;j++) {
      const s=j*.25*sign, x=node.x+s*p.dx+l*p.rx, z=node.z+s*p.dz+l*p.rz;
      const y=top(x,node.y,z);
      const delta=Number.isFinite(y) ? Math.abs(y-prev) : Infinity;
      if (delta>peak) { peak=delta; where=[s,l,x,z].map(v=>v.toFixed(2)); }
      prev=y;
    }
  }
  joins++;
  worst=Math.max(worst,peak);
  if (peak>.03) {
    console.log('join',S.edges[0][15],end?'end':'start',peak.toFixed(4),...where);
    faults++;
  }
}
const seen = new Set();
for (const S of town.streets) {
  const way = Math.abs(S.edges[0][15]);
  if (!S.pack || !ways.has(way)) continue;
  seen.add(way);
  length += S.path.length;
  for (const node of [S.a,S.b]) {
    if (!node.ends.some(t=>t.S.name.startsWith("7th Avenue"))) continue;
    if (node.ends.some(t=>t.S!==S)) checkJoin(S,node,node===S.b);
  }
  if (process.argv.includes('--joins')) continue;
  const n = Math.ceil(S.path.length/.5);
  const errors = new Map();
  for (let j=0;j<=n;j++) {
    const s = S.path.length*j/n, p = S.path.at(s), half = p.w/2;
    around(p.x,p.z);
    for (const side of [-1,1]) {
      const dx = side*p.rx, dz = side*p.rz;
      const miss = (reason,d,dy) => {
        const key = reason+' '+side;
        const group = errors.get(key) ?? { first:s, count:0, worst:0 };
        group.last = s;
        group.count++;
        if (Math.abs(dy)>Math.abs(group.worst)) {
          group.worst = dy;
          group.at = [s,d*side,p.x+d*dx,p.z+d*dz].map(v=>v.toFixed(2)).join(' ');
        }
        errors.set(key,group);
        faults++;
      };
      const edge = half-.1, steps = Math.ceil(edge/.25);
      let last;
      for (let k=0;k<=steps;k++) {
        const d = edge*k/steps, x=p.x+dx*d,z=p.z+dz*d;
        const y = top(x,p.y,z), h = town.height(x,z,S.level);
        lanes++;
        if (Math.abs(y-h)>.05) miss('lane',d,y-h);
        last = y;
      }
      if (!Number.isFinite(last)) continue;
      // Start on the lane side. Stop only at a physical barrier.
      const a = { x:p.x+edge*dx, y:p.y+.5, z:p.z+edge*dz };
      // A tall wall can run between downward rays or above their origin.
      const hit = world.cast({ x:p.x, y:a.y, z:p.z },a,false);
      if (hit < 1) miss('wall',edge*hit,.5);
      const b = { x:a.x+3.1*dx, y:a.y, z:a.z+3.1*dz };
      const end = world.cast(a,b,false)*3.1;
      for (let u=.2;u<end;u+=.25) {
        const d = edge+u, y = top(p.x+d*dx,last,p.z+d*dz);
        if (y-last>.5) break; // hit the top of a wall rising from the sidewalk
        banks++;
        if (last-y>.34) { miss('drop',d,y-last); break; }
        last = y;
      }
    }
  }
  for (const [what,g] of errors) console.log(S.id,S.edges[0][15],what,g.count,g.first.toFixed(1),g.last.toFixed(1),g.worst.toFixed(3),g.at);
}
for (const id of ways) if (!seen.has(id)) throw Error('Missing way '+id);
console.log({ways:seen.size,length,lanes,banks,joins,worst,faults});
if (faults) process.exitCode=1;
