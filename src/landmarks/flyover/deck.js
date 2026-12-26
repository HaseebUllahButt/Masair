// Chandni Chowk, August 2026 street views. Dimensions in metres along each
// carriageway. The pier bays are fitted to road openings, not survey points.
const seats = [4824,4856,4880,4906,4930,4958,4986,5014,5042,5070,5090,5118];
// Sixth Road. May 2026 street views show the car park open at 6340
// and a fluted wall by 6370. Estimate the other end from the crossing.
// Leave the two roads between 6258 and 6292 clear of both pier heads.
const sixth = [6192,6208,6236,6258,6292,6316,6338];
export const bridges = [
  { road:1, first:4560, last:5350, start:4808, end:5136, seats },
  { road:2, first:16192, last:16986, start:16410, end:16738, seats:seats.map(s=>21546-s) },
  { road:1, first:5974, last:6576, start:6180, end:6356, seats:sixth, fluted:true },
  { road:2, first:14970, last:15570, start:15188, end:15364, seats:sixth.map(s=>21544-s), fluted:true }
];
const plan = a => bridges.find(d => d.road===a.rib.route && a.s>=d.first && a.s<d.last);
const concrete=[.80,.76,.71], cap=[.88,.84,.78], shade=[.52,.48,.45], soffit=[.59,.55,.50];
const rubber=[.19,.18,.16], paint=[.21,.48,.41], ivory=[.91,.87,.72], stain=[.41,.36,.30];
const colours=[[.65,.25,.17],[.22,.38,.50],[.86,.63,.22]];
const depth=1.08;

// The bridge sits 6 m above cross traffic. The overhang steps up at the edge.
export function deckWall(hard,T,a,b,A,B,sa,sb){
  const d=plan(a);
  if(!d || A.sg!==-1)return false;
  const open=a.s>=d.start && a.s<d.end;
  const mid=(a.s/2)%10;
  const green=!d.fluted && !open && Math.min(a.e,b.e)>2.35;
  function v(o,E,sk,y,t,c,offset=0,layer=45){
    const x=E.x+E.ox*(.42+offset), z=E.z+E.oz*(.42+offset);
    return hard.v(x,y,z,E.ox,0,E.oz,o.s,t,c,sk,layer,0,
      layer === 47 ? Math.max(0, Math.min(1,(y-T.height(E.x,E.z)+.47)/10)) : 0);
  }
  const panel=(top,bottom,col,light)=>{
    const vert=(o,E,sk,h)=>v(o,E,sk*light,h===null?T.height(E.x,E.z)-.47:o.p.y-h,h??(o.p.y-T.height(E.x,E.z)+.47),col,0,d.fluted ? (bottom===null ? 47 : 50) : 45);
    hard.q(vert(a,A,sa,top),vert(b,B,sb,top),vert(b,B,sb,bottom),vert(a,A,sa,bottom));
  };
  panel(.05,.54,mid===0?concrete:cap,.93);
  if(open){
    if(d.seats.includes(a.s)){
      // Dark joint and water mark above the bearing.
      const corner=(k,h)=>v(a,{...A,x:A.x+(B.x-A.x)*k,z:A.z+(B.z-A.z)*k},.63,a.p.y-h,h,stain,.012);
      hard.q(corner(0,.05),corner(.043,.05),corner(.043,.54),corner(0,.54));
      hard.q(corner(.044,.05),corner(.15,.05),corner(.09,.47),corner(.044,.54));
    }
    return true;
  }
  panel(.54,null,green?paint:concrete,.81);
  if(!green)return true; // Sixth Road notices and dust follow the ribs in the wall material.
  // Dust strip, concrete uprights and the remains of old notices.
  const ground=o=>T.height(o.L.x,o.L.z);
  const patch=(l,y,r,h,c,lift=.015)=>{
    const p=(t,H)=>{
      const x=A.x+(B.x-A.x)*t,z=A.z+(B.z-A.z)*t;
      return hard.v(x+(A.ox+(B.ox-A.ox)*t)*(.42+lift),ground(a)+(ground(b)-ground(a))*t+H,z+(A.oz+(B.oz-A.oz)*t)*(.42+lift),
        A.ox,0,A.oz,a.s+t*2,H,c,.7,46);
    };
    hard.q(p(l,y),p(r,y),p(r,h),p(l,h));
  };
  if(mid===0)panelJoint();
  else {
    patch(0,.18,1,.41,shade);
    if(a.e>2.9 && (a.s%26===4 || a.s%34===6)){
      const y=.86+.1*(mid%4);
      patch(.23,y,.66,y+1.21,ivory);
      patch(.23,y+1.20,.48,y+1.25,ivory);
      patch(.25,y+.84,.64,y+1.14,colours[mid%3],.023);
      patch(.27,y+.63,.58,y+.7,shade,.024);
      patch(.33,y+.46,.61,y+.52,shade,.024);
      patch(.24,y+.08,.48,y+.33,colours[(mid+1)%3],.024);
    }
  }
  function panelJoint(){
    const low=ground(a)-.12, high=a.p.y-.55;
    const p=(E,y)=>v(a,E,sa*.76,y,a.p.y-y,concrete,.021);
    const end={...A,x:A.x+(B.x-A.x)*.13,z:A.z+(B.z-A.z)*.13};
    hard.q(p(A,low),p(end,low),p(end,high),p(A,high));
  }
  return true;
}

// Profiles run along the deck. Each lateral beam includes its shaded web.
// The last number on the lamp surface uses the ground shader's tube flag.
export function underside(hard,net,T,a,b){
  const d=plan(a);
  if(!d)return false;
  if(a.s<d.start || a.s>=d.end)return true;
  const v=(o,l,h,n,u,c,sk=.58,lamp=0)=>hard.v(o.p.x+o.p.rx*l,o.p.y-h,o.p.z+o.p.rz*l,
    o.p.rx*n,u,o.p.rz*n,o.s,l,c,sk,0,0,0,lamp);
  const profile=(l,h,r,H,n,u,c)=>{
    const p=(o,x,y)=>v(o,x??-o.hw-.42,y,n,u,c);
    hard.q(p(a,l,h),p(b,l,h),p(b,r,H),p(a,r,H));
  };
  profile(null,.54,-3.76,.54,0,-1,concrete);
  profile(-3.76,.54,-3.51,depth,-1,-.4,shade);
  profile(-3.51,depth,-.73,depth,0,-1,soffit);
  profile(-.73,depth,-.61,.72,1,-.3,shade);
  profile(-.61,.72,.61,.72,0,-1,rubber);
  profile(.61,.72,.73,depth,-1,-.3,shade);
  profile(.73,depth,3.51,depth,0,-1,soffit);
  profile(3.51,depth,3.76,.54,1,-.4,shade);
  const inner=o=>o.R.median?o.hw+o.R.gap*.5+.025:o.hw+.42;
  hard.q(v(a,3.76,.54,0,-1,concrete),v(b,3.76,.54,0,-1,concrete),
    v(b,inner(b),.54,0,-1,concrete),v(a,inner(a),.54,0,-1,concrete));
  if(a.s%20===0){
    for(const l of [-2.92,-2.71]){
      const rim=(o,h)=>v(o,l,h,l< -2.8?-1:1,0,shade);
      hard.q(rim(a,depth),rim(b,depth),rim(b,1.11),rim(a,1.11));
    }
    const bulb=(o,l)=>v(o,l,1.11,0,-1,ivory,.86,128);
    hard.q(bulb(a,-2.92),bulb(b,-2.92),bulb(b,-2.71),bulb(a,-2.71));
  }
  if(a.s===d.start || b.s===d.end){
    const o=a.s===d.start?a:b, dir=o===a?1:-1;
    const end=(l,h)=>hard.v(o.p.x+o.p.rx*l,o.p.y-h,o.p.z+o.p.rz*l,
      dir*o.p.dx,0,dir*o.p.dz,l,h,concrete,.56);
    const floor=o.e+.55;
    hard.q(end(-o.hw-.42,.54),end(inner(o),.54),end(inner(o),floor),end(-o.hw-.42,floor));
  }
  if(d.seats.includes(a.s))support(hard,net,T,a);
  return true;
}

function support(mesh,net,T,a){
  const {p,rib,s}=a, ground=T.height(p.x,p.z);
  // Check the full head plus a 1.2 m margin against every lower road.
  // Sample both edges as well as the centre. Every point of the head
  // lies within 0.34 m of a sample, even at its corners.
  for(const d of [-.9,-.45,0,.45,.9])for(let l=-4;l<=4;l+=.5){
    if(net.onOther(p.x+l*p.rx+d*p.dx,p.z+l*p.rz+d*p.dz,ground,rib,1.54,3))return;
  }
  const point=(d,l,h,n,w,u,col,light)=>mesh.v(p.x+d*p.dx+l*p.rx,p.y-h,p.z+d*p.dz+l*p.rz,
    p.dx*n+p.rx*w,u,p.dz*n+p.rz*w,d+l,h,col,light);
  function head(y,Y,r,R,half,col,light){
    for(const sign of [-1,1]){
      const face=(l,h)=>point(sign*half,l,h,sign,0,0,col,light);
      mesh.q(face(-r,y),face(r,y),face(R,Y),face(-R,Y));
      const len=Math.hypot(Y-y,R-r);
      const edge=(d,l,h)=>point(d,sign*l,h,0,sign*(Y-y)/len,(R-r)/len,col,light*.88);
      mesh.q(edge(-half,r,y),edge(half,r,y),edge(half,R,Y),edge(-half,R,Y));
    }
  }
  head(1.24,1.77,3.93,3.93,.88,cap,.68);
  head(1.77,2.43,3.93,1.08,.88,concrete,.60);
  head(2.43,a.e-.29,1.08,1.08,.88,concrete,.74);
  head(a.e-.29,a.e+.5,1.10,1.10,.90,shade,.65);
  const top=(d,l)=>point(d,l,1.24,0,0,1,shade,.51);
  mesh.q(top(-.88,-3.93),top(.88,-3.93),top(.88,3.93),top(-.88,3.93));
  for(const side of [-1,1]){
    const b=(d,l,h,w)=>point(d,side*2.25+l,h,0,w,0,rubber,.49);
    for(const sign of [-1,1]){
      mesh.q(b(-.55,sign*.72,1.07,sign),b(.55,sign*.72,1.07,sign),
        b(.55,sign*.72,1.24,sign),b(-.55,sign*.72,1.24,sign));
      const end=(l,h)=>point(sign*.55,side*2.25+l,h,sign,0,0,rubber,.49);
      mesh.q(end(-.72,1.07),end(.72,1.07),end(.72,1.24),end(-.72,1.24));
    }
    const patch=(x,h,w,H,c,y=1.09)=>{
      const v=(l,t)=>point(l,side*y,t,0,side,0,c,.72);
      mesh.q(v(x,h),v(x+w,h),v(x+w,h+H),v(x,h+H));
    };
    patch(-.81,2.44,.12,.89,shade);
    patch(-.66,2.44,.05,.51,stain);
    const k=(s/2)%3;
    patch(-.4,a.e-2.2,.91,1.19,ivory);
    patch(-.36,a.e-2.15,.83,.34,colours[k],1.101);
    patch(-.27,a.e-1.67,.61,.09,shade,1.101);
    patch(-.21,a.e-1.46,.48,.08,shade,1.101);
  }
}
