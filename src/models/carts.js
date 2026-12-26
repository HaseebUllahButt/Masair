import * as T from 'three';
import { vehicle, trim, tyre, silver, red } from './vehicle.js';

const paint=0x187771, skin=0x9a6040, shirt=0x9dc3da, cloth=0x27384d;
const wood=0x935a2e, ochre=0xe2a637, hide=0x856e5c, pale=0xc8bba2;
const sides=[-1,1];

// Mark only leg vertices. The shared vehicle shader uses the wheel travel as
// its clock. The feet lift on the forward stroke. The hips never leave the body.
function joint(k,from,to,r,t,color,phase,n) {
  const a=new T.Vector3(...from), b=new T.Vector3(...to), d=b.clone().sub(a);
  const g=new T.CylinderGeometry(t,r,d.length(),n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,-10,phase);
  k.geo(g.translate(...a.lerp(b,.5).toArray()),color);
}

export function cart(low,animal,parked=false) {
  const k=vehicle(low,paint), {box,rod,wheel,lights,geo}=k;
  const middle=animal?-1.077:.389, front=middle+.716, tail=middle-.716;
  const width=animal?1.326:.919;
  const oval=(x,y,z,w,h,l,c,a=0,n=9)=>{
    const g=new T.SphereGeometry(1,low?5:parked?Math.min(n,7):n,low?3:parked?5:6);
    geo(g.scale(w,h,l).rotateX(a).translate(x,y,z),c);
  };
  const bar=(a,b,r,c,t=r)=>rod(a,b,r,c,low?3:parked?5:7,'body',t);
  const leg=(a,b,r,t,c,phase)=>joint(k,a,b,r,t,c,phase,low?3:parked?5:7);
  box(0,.751,middle,width,.104,1.448,paint);
  box(0,.812,middle,width,.031,1.449,wood);
  for (const s of sides) {
    wheel(s*width*.52,middle,.344,.068,true);
    box(s*(width*.5-.036),.649,middle,.061,.139,1.379,wood);
    box(s*(width*.5-.018),.891,middle,.041,.148,1.423,paint);
    // Small battery lamps on the frame and red markers on the back board.
    lights(s*(animal?.304:width*.369),animal?.85:.76,animal?1.192:front+.014,.071,.074);
    lights(s*width*.369,.74,tail-.014,.076,.066,true);
    if(!low){
      for(const d of sides) {
        bar([s*width*.448,.344,middle],[s*width*.446,.631,middle+d*.322],.029,trim);
        if(s>0)box(0,.886,middle+d*.693,width,.157,.042,paint);
      }
      box(s*width*.499,.889,middle,.012,.029,1.408,ochre);
      for(let i=0;i<7;i++)
        box(s*width*.502,.893,tail+.122+i*.199,.011,.069,.069,i%2?red:silver,0,'body',Math.PI/4);
    }
  }
  if(!low)bar([-width*.52,.344,middle],[width*.52,.344,middle],.044,trim);
  if(animal) {
    // Rice sacks rest behind the driver. Two shafts run to a padded collar.
    if(low)box(0,1.078,-1.247,1.249,.51,1.038,pale);
    else for(let j=0;j<2;j++)for(let i=0;i<3-j;i++)for(const s of sides){
      const z=-1.576+.354*i+.167*j;
      oval(s*.303,.965+j*.243,z,.343,.166,.205,j?pale:0xb19671,.072);
      bar([s*.318,1.114+j*.241,z],[s*.369,1.152+j*.247,z+.018],.043,wood,.018);
    }
    for(const s of sides) {
      bar([s*.465,.691,front],[s*.298,.847,1.21],.036,wood);
      bar([s*.286,1.02,1.41],parked?[s*.465,.691,front]:[s*.179,1.178,-.092],.008,trim);
    }
    oval(0,.907,.791,.256,.336,.621,hide,0,14);
    oval(0,.973,.424,.252,.294,.289,hide);
    bar([0,.981,1.093],[0,1.354,1.399],.226,hide,.134);
    oval(0,1.311,1.527,.155,.193,.28,hide,.38,12);
    oval(0,1.176,1.723,.13,.108,.144,pale,.236);
    for(const s of sides) {
      bar([s*.064,1.431,1.43],[s*.127,1.692,1.333],.058,hide,.018);
      if(!low){
        bar([s*.066,1.473,1.474],[s*.122,1.656,1.379],.032,0x402824,.009);
        oval(s*.14,1.352,1.563,.023,.026,.029,tyre);
        oval(s*.076,1.208,1.839,.017,.013,.017,tyre);
        bar([s*.14,1.446,1.474],[s*.131,1.195,1.704],.017,red);
        bar([s*.152,1.35,1.45],[s*.286,.853,1.155],.018,trim);
        bar([s*.085,1.292,1.229],[s*.292,.828,1.167],.046,red);
        bar([s*.082,1.31,1.245],[s*.28,.989,1.213],.023,ochre);
        oval(s*.171,.843,.403,.121,.222,.156,hide);
      }
      for(const fore of [false,true]) {
        const phase=(s<0?0:Math.PI)+(fore?Math.PI/2:0);
        const z=fore?1.127:.412, x=s*.161, bend=fore?.035:-.093;
        leg([x,.885,z],[x,.443,z+bend],.095,.046,hide,phase);
        leg([x,.46,z+bend],[x,.116,z],.046,.033,pale,phase);
        leg([x,.125,z],[x,.017,z+.029],.036,.059,trim,phase);
      }
    }
    if(!low){
      bar([0,1.169,.994],[0,1.481,1.336],.056,0x493933,.04);
      bar([0,1.039,.207],[0,.649,.048],.022,hide);
      bar([0,.649,.048],[0,.438,.071],.041,tyre,.029);
      bar([-.111,1.246,1.746],[.111,1.246,1.746],.021,red);
    }
  } else {
    // Oranges, purple plums and apples separated by timber strips.
    const fruit=[0xd38a16,0x77284d,0x8da733];
    for(let j=0;j<3;j++){
      const z=tail+.252+j*.466;
      box(0,.924,z,.839,.195,.443,fruit[j]);
      if(low)continue;
      box(0,.952,z-.222,.849,.214,.019,wood);
      for(let a=0;a<7;a++)for(let b=0;b<4;b++)
        geo(new T.SphereGeometry(.068,5,3).translate((a-3)*.116,1.033+.085*Math.cos((a-3)*.466),z+(b-1.5)*.109),fruit[j]+((a+b)%3)*0x090702);
    }
    if(!low)box(0,.958,front-.019,.876,.199,.026,wood);
    for(const s of sides)bar([s*.362,.677,tail+.074],[s*.284,.981,-.627],.026,wood);
  }
  if (parked) {
    if (!animal) for (const s of sides) bar([s*.33,.71,tail],[s*.33,.018,tail-.068],.021,wood);
    return k.finish();
  }
  // The driver sits at the front of the cart. The vendor leans into the handles.
  const z=animal?-.498:-.822, hip=animal?.859:.891;
  bar([0,hip,z],[0,hip+.482,z+.107],.158,shirt,.191);
  oval(0,hip+.694,z+.151,.109,.151,.122,skin);
  if(!low){
    oval(0,hip+.469,z+.103,.237,.12,.132,shirt);
    bar([0,hip+.491,z+.11],[0,hip+.617,z+.128],.074,skin);
    oval(0,hip+.781,z+.138,.123,.062,.131,animal?0xd6d1b8:tyre);
    oval(0,hip+.633,z+.197,.093,.072,.091,0x34261f);
  }
  for(const s of sides){
    const hand=animal?[s*.179,1.178,-.092]:[s*.284,.969,-.609];
    const elbow=[s*.236,hip+.214,z+.132];
    bar([s*.177,hip+.467,z+.083],elbow,.074,shirt,.061);
    bar(elbow,hand,.061,shirt,.049);
    if(!low)oval(...hand,.061,.062,.073,skin);
    if(animal){
      bar([s*.107,hip,z],[s*.194,.837,-.152],.102,cloth,.089);
      bar([s*.194,.837,-.152],[s*.195,.51,-.168],.085,cloth,.058);
      if(!low)box(s*.195,.491,-.118,.136,.063,.219,tyre);
    }else{
      const phase=s<0?0:Math.PI;
      leg([s*.091,.916,z],[s*.109,.489,z+.037],.107,.099,cloth,phase);
      leg([s*.109,.501,z+.037],[s*.113,.091,z],.094,.067,cloth,phase);
      leg([s*.113,.063,z-.043],[s*.113,.063,z+.158],.062,.056,tyre,phase);
    }
  }
  return k.finish();
}
