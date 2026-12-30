// Apply to the finished support plan after marir-metro.mjs. Keep the
// surveyed median footing on each side of a station. Order varies by span.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const path='public/map/metro.json', map=JSON.parse(readFileSync(path));
const {zones,supports}=map;
const beams=zones.flatMap((z,i)=>z.kind==='beam'?[i]:[]);
assert.equal(beams.length,supports.length);
// Liaquat Bagh, Committee Chowk, Waris Khan and Shamsabad. Work backwards
// so that removing an outer foot does not change the next zone index.
for(const [first,last] of [[252,256],[123,128],[91,101],[64,68]]){
  for(let i=last;i>=first;i--){
    const [along,...legs]=supports[i], keep=legs.findIndex(v=>v>0);
    assert(keep>=0&&legs[keep]>=3&&legs[keep]<=9.5);
    const j=beams[i],beam=zones[j],base=zones[j+1+keep];
    assert.equal(base.kind,'pier');
    if(legs.length===1 && beam.arm)continue;
    // The old rectangle gives the two horizontal axes even on skew spans.
    const centre=base.poly.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0]);
    const [[a,b],[c,d]]=beam.poly,len=Math.hypot(c-a,d-b);
    const u=(c-a)/len,v=(d-b)/len;
    const east=-legs[keep]-4.64,west=1.83;
    beam.poly=[[east,-1.12],[west,-1.12],[west,1.12],[east,1.12]].map(([t,h])=>
      [centre[0]+t*u-h*v,centre[1]+t*v+h*u].map(n=>+n.toFixed(2)));
    beam.arm=true;
    supports[i]=[along,legs[keep]];
    if(legs.length===2)zones.splice(j+2-keep,1);
  }
}
writeFileSync(path,JSON.stringify(map));
