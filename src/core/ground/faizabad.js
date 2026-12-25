// Faizabad. Each row covers [start, end) on the two-metre road samples.
// Keep each end on one full-width seat, even where the grade flattens.
export const spans = {
  '5191350-2':   { start:39, piers:[47,60] },
  '5191350-3':   { piers:[5,19] },
  '8043558-0':   { piers:[4,22,33,46] },
  '23378734-0':  { end:17, piers:[6] },
  '233822655-10':{ start:32, piers:[38] },
  '15056317-0':  { piers:[5,16] },
  '15056321-0':  { end:15, piers:[10] }
};
export const approach = r => spans[r.id] || ['5191339-0','5191343-0','8889412-1','5191353-2','5191353-3'].includes(r.id);

// Wall face in local coordinates. Joint lines and rain marks follow the grade.
// Leave the upper parapet clear of paper.
export function finish(hard,a,b,side,base) {
  const d=(a.hw+.3)*side, X=side*a.rx, Z=side*a.rz;
  const x=a.c[0]+d*a.rx,z=a.c[2]+d*a.rz;
  const dx=b.c[0]+d*b.rx-x,dz=b.c[2]+d*b.rz-z;
  const v=(t,h,c,l)=>hard.v(x+t*dx+X*l,a.c[1]+t*(b.c[1]-a.c[1])+h,z+t*dz+Z*l,
    X,0,Z,a.s+t*2,h,c,.79);
  const patch=(u,w,top,low,c,l=.012,tail=w)=>{
    hard.q(v(u,top,c,l),v(w,top,c,l),v(tail,low,c,l),v(u,low,c,l));
  };
  const seed=a.i+Math.round(a.c[0]/11);
  if(a.i%3===0){
    patch(.02,.044,.85,base,[.39,.37,.35]);
    patch(.05,.15,.05,Math.max(base,-1.9-.31*(seed%5)),[.63,.59,.55],.012,.08);
    patch(.18,.21,.05,Math.max(base,-.86),[.68,.64,.6],.012,.19);
  }
  if(base> -2 || seed%7!==2)return;
  const ink=seed%2?[.07,.33,.24]:[.63,.16,.08], h=Math.max(base+.75,-1.75);
  patch(.3,.69,h+.54,h-.44,[.96,.9,.73],.018,.63);
  patch(.3,.69,h+.54,h+.35,ink,.03);
  patch(.34,.47,h+.25,h-.09,[.27,.24,.23],.03);
  patch(.51,.64,h+.22,h+.15,ink,.03);
  patch(.51,.62,h+.08,h+.03,ink,.03);
  patch(.33,.65,h-.2,h-.35,ink,.03,.62);
}

// Surveyed junctions. Anchor the outer rail at the main road station and
// the first clear row of the ramp. Fill the inside shoulder to the fork.
export const mouths = {
  '5191353-3': { dir:'south', station:12528, rail:23, from:13, to:19 },
  '5191343-0': { dir:'south', station:12638, rail:8, split:true, from:11, to:21 },
  '5191339-0': { dir:'north', station:9054, rail:13, split:true, from:20, to:28 },
  '15056321-0':{ dir:'north', station:8892, rail:31, from:23, to:29 }
};
