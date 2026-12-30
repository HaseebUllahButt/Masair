// Apply after tools/map/marir.mjs. Keep the original busway plan and the
// existing foundations except for the two in the railway crossing.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const file='public/map/metro.json';
const m=JSON.parse(readFileSync(file)),{track,zones,stations,supports}=m;
const marir=stations.find(s=>s.name.includes('Marir'));
const bagh=stations.find(s=>s.name.includes('Liaquat'));
const index=s=>track.findIndex(([x,,z])=>x===s.x&&z===s.z);
const a=index(marir),b=index(bagh);
const round=v=>Math.round(v*100)/100;
function distances(){
  const d=[0];
  for(let i=1;i<track.length;i++)d.push(d.at(-1)+Math.hypot(...track[i].map((v,k)=>v-track[i-1][k])));
  return d;
}
const old=distances();
const ease=t=>t*t*(3-2*t);
function blend(i,start,end,from,to){
  return round(from+(to-from)*ease((old[i]-old[start])/(old[end]-old[start])));
}
// KartaView 2000068633, 1 July 2024. In the 960 x 540 view, read the
// far bridge at the median. Road to bridge is about 86 pixels (4.6 m).
// Road to girder soffit is about 265 pixels. Allow for perspective.
// Aim for 14.4 m clear plus the 1.45 m girder over road level -4.65.
const high=11.2;
assert(a===137&&b===236);
  function base(d,i){
    const s=d.at(-1)*i/(supports.length-1);
    let j=0;
    while(j<track.length-2&&d[j+1]<=s)j++;
    const [x,y,z]=track[j], [X,Y,Z]=track[j+1], t=(s-d[j])/(d[j+1]-d[j]);
    const len=Math.hypot(X-x,Z-z);
    return {x:x+t*(X-x),z:z+t*(Z-z),y:y+t*(Y-y),u:(X-x)/len,v:(Z-z)/len,slope:(Y-y)/(d[j+1]-d[j])};
  }
if(marir.y!==high){
  // Flat through both 85 m halls. Keep the crest over all three tracks.
  for(let i=a-23;i<=b+18;i++){
    const y=track[i][1];
    track[i][1]=i<a-6?blend(i,a-23,a-6,track[a-23][1],high):
      i<=a+14?high:i<201?blend(i,a+14,201,high,5.65):
      i<b-6?blend(i,201,b-6,5.65,bagh.y):
      i<=b+6?bagh.y:blend(i,b+6,b+18,bagh.y,y);
  }
  for(const z of zones){
    if(!['stairs','landing'].includes(z.kind))continue;
    if(Math.hypot(z.poly[0][0]-marir.x,z.poly[0][1]-marir.z)>80)continue;
    if(z.kind==='landing')z.y0=round(z.y0+high-marir.y);
    z.y1=round(z.y1+high-marir.y);
  }
  marir.y=high;
  // The renderer spaces supports by 3D distance. Compensate for the
  // change of slope so the rest of the line keeps its surveyed footings.
  const now=distances();
  const beams=zones.flatMap((z,i)=>z.kind==='beam'?[i]:[]);
  for(const [i,support] of supports.entries()){
    const p=base(old,i),q=base(now,i);
    const delta=(p.x-q.x)*q.u+(p.z-q.z)*q.v;
    const along=Math.round((support[0]+delta)*1000)/1000;
    support[0]=along;
    // The first shaft sits between the two bridges. The second clears
    // the double track on its north side. Both stand in the median.
    if(i===41)support.splice(0,2,along+8,.9);
    if(i===42)support.splice(0,2,along+12,-1);
    const y=q.y+q.slope*support[0];
    if(i<30||i>74)continue;
    const [beam,...feet]=zones.slice(beams[i],beams[i]+support.length);
    beam.y0=round(y-3.9);beam.y1=round(y-1.45);
    for(const foot of feet){
      foot.y0=Math.min(foot.y0,round(y-16));
      foot.y1=round(y+1);
    }
    // The Leh river bed is lower than the new road surface.
    if(q.z < -165 && q.z > -250)for(const foot of feet)foot.y0=-12;
    if(i===41||i===42){
      const rect=(t,r,h)=>[[-r,-h],[r,-h],[r,h],[-r,h]].map(([u,v])=>[
        round(q.x+(support[0]+v)*q.u+(t+u)*q.v),
        round(q.z+(support[0]+v)*q.v-(t+u)*q.u)
      ]);
      beam.poly=rect(0,3.55,1.1);
      feet[0].poly=rect(support[1],.7,1.18);
    }
  }
}
// KartaView 1999531945, 1999531913, 1999531881 (30 June 2024).
// Columns run down the central strip. The mapped track bends to the
// east. Centre each footing on the strip, not on the busway.
const roads=JSON.parse(readFileSync('public/map/route.json')).lines;
const d=distances();
function edge(q,dir){
  const p=roads.find(l=>l.dir===dir).pts;
  const along=a=>(a[0]-q.x)*q.u+(a[2]-q.z)*q.v;
  for(let j=1;j<p.length;j++){
    const a=p[j-1],b=p[j];
    if(Math.hypot(a[0]-q.x,a[2]-q.z)>22||along(a)*along(b)>0)continue;
    const t=along(a)/(along(a)-along(b));
    const at=k=>a[k]+t*(b[k]-a[k]);
    return (at(0)-q.x)*q.v-(at(2)-q.z)*q.u+(dir==='north'?-1:1)*at(3)/2;
  }
  throw Error('No road at '+q.x);
}
for(let i=40;i>=35;i--){
  const q=base(d,i);
  const left=edge(q,'north'),right=edge(q,'south');
  const offset=round((left+right)/2);
  const beam=zones.filter(z=>z.kind==='beam')[i],j=zones.indexOf(beam);
  const rect=(l,r,h)=>[[l,-h],[r,-h],[r,h],[l,h]].map(([t,v])=>[
    round(q.x+v*q.u+t*q.v),round(q.z+v*q.v-t*q.u)
  ]);
  const end=offset+1.8;
  beam.poly=rect(-4.6,end,1.1);
  if(supports[i].length===3)zones.splice(j+2,1);
  supports[i]=[0,offset];
  zones[j+1].poly=rect(offset-.70,offset+.70,1.18);

}
writeFileSync(file,JSON.stringify(m));
