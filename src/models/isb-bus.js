// The Red Line uses centre platforms. The shorter electric bus boards at the kerb.
// Local +Z is the nose, +X the left side. Distances are metres from the centre.
import { solid } from '../look/solid.js';
import { atOnce } from '../core/parts.js';
import { kit,entry } from './kit.js';
import { vehicle,transport,tyre,silver,trim } from './vehicle.js';

const ink=0x162027, pane=0x314a54, panel=0x233742, amber=0xffb541;
const routes={
  isbMetro:{paint:0xc82039, length:18,height:3.43,side:-1,doors:[7.94,2.63,-.18,-6.61],axles:[5.91,.999,-5.01],sections:[[-9,-2.26],[-1.12,9]]},
  isbFeeder:{paint:0x75dfd5,length:10,height:3.35,side:1,doors:[3.99,-.72],axles:[2.64,-2.62],sections:[[-5,5]]}
};
const glyphs={S:'74717',A:'25755',D:'65556',R:'65655',P:'65644',I:'72227',M:'57555',K:'55655',E:'74647',C:'74447',' ':'00000'};
function destination(k,z,name,lit=false) {
  const step=.055, w=name.length*4*step;
  k.box(0,2.781,z,w+.12,.343,.018,ink);
  for(let j=0;j<name.length;j++)for(let i=0;i<5;i++)for(let u=0;u<3;u++){
    const bits=parseInt(glyphs[name[j]][i],16);
    if(!(bits & (4>>u)))continue;
    const x=(4*j+u+1)*step-w/2, y=2.781+(.102-i*.051);
    if(lit) lens(k,x,y,z+.016,.044,.041,amber);
    else k.box(x,y,z+.012,.044,.041,.009,amber);
  }
}

// The Red Line runs outside the traffic batch. Its own lights share two
// surfaces at all distances. Both use the same lamp fade as the street.
function lens(k,x,y,z,w,h,c){
  const point=(i,j)=>[x+i*w/2,y+j*h/2,z];
  k.quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1),c,'redLineBulb');
}
function serviceLights(k,z,far=false){
  for(const s of [-1,1]){
    lens(k,s*1.009,.816,z,.18,.15,0xfff2cb);
    lens(k,s*1.042,1.267,-z,.17,.28,0xff2120);
    if(!far){
      lens(k,s*1.116,.94,z,.04,.36,0xfff2cb);
      lens(k,s*.97,3.04,z-.056,.16,.05,amber);
      lens(k,s*1.04,1.63,-z,.066,.54,0xf62919);
    }
  }
}
// It gives way at every yield: the Red Line builds its buses during the ride.
function* cityBus(spec,low,route) {
  const {paint,length,side,doors,axles,sections}=spec;
  const articulated=sections.length===2, f=length/2, w=1.215;
  const k=vehicle(low,paint), {box,rod,quad,wheel,lights}=k;
  const cab=articulated?1.04:.937;
  const waist=articulated?1.52:1.22, roof=articulated?3.16:3.074;
  const top=roof-.204;
  const sides=[-1,1];
  const face=(s,x,y0,y1,z0,z1,c,key)=>{
    const p=(y,z)=>[s*x,y,z];
    quad(p(y0,z0),p(y1,z0),p(y1,z1),p(y0,z1),c,key);
  };
  for(const [a,b] of sections){
    const d=b-a,z=(a+b)/2;
    // Three continuous bands with rounded end caps and an inset lower skirt.
    box(0,(waist+.339)/2,z,2*w,waist-.339,d-.12,paint,low?0:.114);
    box(0,(top+waist)/2,z,2*w-.012,top-waist+.025,d-.17,ink,low?0:.121);
    box(0,top+.079,z,2*w,.242,d-.229,paint,low?0:.091);
    yield;
    box(0,.345,z,2.324,.173,d-.211,paint);
    box(0,roof+.085,z,1.896,.227,Math.min(4.05,d-.722),paint,low?0:.097);
    if(!low)for(let j=-5;j<=5;j++)box(j*.139,roof+.196,z,.064,.009,1.94,trim);
    for(const s of sides){
      yield;
      const near=doors.filter(t=>s===side && t>a && t<b);
      const n=Math.round((d-.53)/1.34);
      for(let i=0;i<n;i++){
        const left=a+.21+(d-.42)*i/n,right=left+(d-.42)/n;
        face(s,w-.004,waist+.058,top-.088,left+.023,right-.023,i%3?pane:panel,route?'redLineGlass':'body');
        if(route&&!low) {
          face(s,w-.002,top-.203,top-.16,left+.17,right-.17,0xffdfab,'redLineBulb');
          face(s,w-.002,waist+.06,waist+.28,left+.053,right-.053,ink);
        }
        if(low)continue;
        face(s,w-.002,top-.433,top-.411,left+.012,right-.012,ink);
        face(s,w-.002,waist+.114,top-.497,left+.129,left+.151,0x8a8361);
        face(s,w-.001,waist+.081,waist+.221,right-.445,right-.114,0x435d63);
      }
      for(const t of near){
        const floor=articulated?.848:.307;
        face(s,w+.004,floor,top-.027,t-.662,t+.662,ink);
        for(const sign of sides){
          const c=t+.307*sign;
          face(s,w+.007,floor+.065,top-.125,c-.259,c+.259,pane,route?'redLineGlass':'body');
          if(low)continue;
          face(s,w+.011,floor+.079,waist+.021,c-.231,c+.231,panel);
          face(s,w+.015,floor+.357,top-.282,c-.041,c-.015,0xdaa239);
          face(s,w+.013,waist-.059,waist-.027,c-.245,c+.245,silver);
        }
        if(!low)box(s*w,floor-.019,t,.056,.033,1.319,silver);
      }
      if(!low) {
        for(let j=0;j<6;j++)face(s,w+.004,waist-.395+j*.043,waist-.377+j*.043,a+.25,a+1.42,trim);
        if(articulated){
          // Flowers on the red panels, as on the Saddar to Secretariat buses.
          for(const t of [a+1.64,b-1.862,b-2.458]){
            if(near.some(q=>Math.abs(q-t)<.98))continue;
            for(let j=0;j<7;j++){
              const u=j*Math.PI*2/7,y=.973+.189*Math.sin(u),zz=t+.189*Math.cos(u);
              const p=(dy,dz)=>[s*(w+.006),y+dy,zz+dz];
              quad(p(.103,0),p(0,.093),p(-.103,0),p(0,-.093),j%2?0xffb628:0xffe391);
            }
            face(s,w+.009,.897,1.047,t-.077,t+.077,0xf5efbc);
          }
        }else{
          for(let j=0;j<3;j++){
            const u=.23+j*.295;
            quad([s*1.221,.549,u],[s*1.221,.937,u+.171],[s*1.221,.937,u+.37],[s*1.221,.549,u+.191],j===1?0xffeabc:0x247b65);
          }
        }
      }
    }
  }
  if(articulated){
    box(0,1.699,-1.69,2.26,2.693,1.35,trim);
    if(!low)for(let j=0;j<16;j++){
      const z=-2.288+.08*j;
      for(const s of sides)face(s,1.132,.38,3.017,z,z+.038,0x747879);
      box(0,3.051,z,2.27,.012,.032,0x707778);
    }
  }
  yield;
  // Broad black mask, a tapered lower edge and a separate destination board.
  const front=(x,y)=>[x,y,f-.035-.021*(y-cab)];
  quad(front(-1.124,cab+.285),front(-.802,cab),front(.802,cab),front(1.124,cab+.285),ink);
  quad(front(-1.124,cab+.285),front(1.124,cab+.285),front(1.124,top),front(-1.124,top),ink);
  const glass=(x,y)=>[x,y,f-.027-.021*(y-cab)];
  quad(glass(-1.089,cab+.336),glass(1.089,cab+.336),glass(1.089,top-.362),glass(-1.089,top-.362),pane,low?'body':'glass');
  box(0,2.225,-f+.077,2.019,1.068,.047,panel,low?0:.021);
  box(0,.519,f-.034,.426,.166,.036,0xe7b141);
  if(route) {
    destination(k,f-.049,route,true);
    serviceLights(k,f-.004);
  }
  yield;
  if(!low){
    if(!route)destination(k,f-.049,articulated?'SADDAR':'PIMS');
    for(const s of sides){
      rod([s*.902,cab+.405,f-.021],[s*.118,cab+.291,f-.019],.017,tyre,5);
      rod([s*1.103,2.827,f-.337],[s*1.194,2.759,f-.008],.026,ink,6);
      box(s*1.198,2.56,f-.046,.132,.434,.086,ink,.038);
      box(s*1.198,2.56,f-.092,.103,.389,.008,silver);
    }
    for(let j=0;j<6;j++)box(0,1.101+.076*j,-f+.041,1.61,.033,.019,trim);
    box(0,.522,-f+.041,.429,.18,.023,0xe7b141);
    box(0,cab+.189,f-.015,1.426,.025,.022,silver);
  }
  for(const s of sides){
    yield;
    if(!low){
      const p=(x,y)=>[s*x,y,f-.038];
      quad(p(.79,.444),p(1.115,.417),p(1.162,1.123),p(.868,.872),articulated?ink:0x509e9d);
      box(s*1.046,1.186,-f+.051,.209,1.298,.042,ink);
      rod([s*.947,.605,f-.034],[s*.947,.605,f-.012],.068,silver,10);
    }
    if(!route){
      lights(s*1.009,.816,f-.045,.173,.148);
      lights(s*1.042,1.267,-f+.045,.172,.279,true);
    }
    for(const z of axles){
      if(s===1)wheel(0,z,.473,.256,false,1.115);
      if(!low){
        const p=(i,r)=>[s*1.223,.473+r*Math.sin(i*Math.PI/12),z+r*Math.cos(i*Math.PI/12)];
        for(let j=0;j<12;j++)quad(p(j,.477),p(j,.534),p(j+1,.534),p(j+1,.477),trim);
      }
    }
  }
  yield;
  return k.finish();
}

function far(spec,route){
  const {paint,axles,sections,length}=spec;
  const k=kit(paint), {box,rod,finish}=k;
  for(const [a,b] of sections){
    box(0,.848,(a+b)/2,2.437,1.118,b-a,paint);
    box(0,2.176,(a+b)/2,2.411,1.591,b-a,ink);
    box(0,3.011,(a+b)/2,2.381,.159,b-a,paint);
  }
  if(route) {
    for(const [a,b] of sections) for(const x of [-1.21,1.21])
      k.quad([x,1.73,a+.2],[x,2.8,a+.2],[x,2.8,b-.2],[x,1.73,b-.2],pane,'redLineGlass');
    serviceLights(k,length/2+.004,true);
    lens(k,0,2.77,length/2+.004,1.36,.17,amber);
  }
  if(sections.length>1)box(0,1.671,-1.69,2.2,2.62,1.15,trim);
  for(const z of axles)rod([-1.25,.472,z],[1.25,.472,z],.472,tyre,4);
  return finish();
}

function* serviceSteps(dir,lod){
  const spec=routes.isbMetro, route=dir>0?'PAK SEC':'SADDAR';
  const whole=lod===2 ? far(spec,route) : yield* cityBus(spec,lod===1,route);
  yield;
  const g=entry(2.55,spec.height,spec.length,()=>whole).build();
  for(const m of g.children){
    if(m.name==='redLineGlass') m.material=solid(m.material.clone(),{glow:[.42,.29,.15,0]});
    if(m.name==='redLineBulb') m.material=solid(m.material.clone(),{glow:[0,0,0,2.4]});
  }
  return g;
}

export const isbBus=Object.fromEntries(Object.entries(routes).map(([id,s])=>{
  const model=transport(2.55,s.height,s.length,low=>atOnce(cityBus(s,low)),s.paint);
  model.lod=entry(2.55,s.height,s.length,()=>far(s)).build;
  if(id==='isbMetro')model.service=serviceSteps;
  model.meta.doors=s.doors;
  model.meta.doorSide=s.side;
  if(s.sections.length>1)model.meta.joint=-1.69;
  return [id,model];
}));
