// All frontages face +Z. The yard slabs define their outer limits.
import * as T from 'three';
import { entry, kit } from './kit.js';
import { large } from './large.js';
import { shared } from '../look/shared.js';

const ivory = 0xeee1bf, red = 0xb12c24, teal = 0x116565, iron = 0x364039, ochre = 0xe6a033;
const glass = 0x264453, shade = 0x232528, steel = 0x9ba19b, wood = 0x90572c;
const glow = 'faizLights';

function yard(width, depth) {
  const k = kit();
  k.box(0, .07, 0, width, .14, depth, 0x94897b, 0, 'concrete');
  return k;
}

function finish(k) {
  return lightYard(k.finish());
}

/** one small thing of each material of a yard and of a Metro station, for the shaders */
export function yardSample() { const k = kit(); for (const m of ['concrete', 'body', glow]) k.box(0, 0, 0, .01, .01, .01, 0xffffff, 0, m); k.sign(0, 0, 0, .01, .01, 'PINDI');
  const station = kit(); station.sign(0, 0, 0, .01, .01, 'PINDI', '', '#103960'); station.box(0, 0, 0, .01, .01, .01, 0xffffff, 0, 'stationGlass'); return [...finish(k).children, ...station.finish().children].map(o => { o.castShadow = o.receiveShadow = true; return o; }); }

export function lightYard(group) {
  for (const m of group.children) {
    if (m.name !== glow && !m.name.startsWith('sign|')) continue;
    // Keep the kit's cached daylight materials unchanged for other models.
    m.material = m.material.clone();
    const power = m.name === glow ? 1.45 : .68;
    m.material.onBeforeCompile = shader => {
      shader.uniforms.faizLamps = shared.lamps;
      shader.fragmentShader = 'uniform float faizLamps;\n' + shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * faizLamps * ' + power + ';',
      );
    };
    m.material.customProgramCacheKey = () => 'faiz' + power;
  }
  return group;
}

// Bake parked vehicles into the yard. Retain the lamps, glass colour and artwork
// but omit the overhead of independent wheel transforms and moving light channels.
function park(k, id, x, z, angle, paint, simple = false) {
  const model = large[id], vehicle = simple ? model.mid() : model.fleet();
  vehicle.position.set(x, .145, z);
  vehicle.rotation.y = angle;
  vehicle.updateMatrixWorld(true);
  const c = new T.Color(), tint = new T.Color(glass);
  for (const m of vehicle.children) {
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    const a = g.attributes.color;
    if (!a) continue;
    for (let i = 0; i < a.count; i++) {
      c.fromBufferAttribute(a, i);
      if (c.getHex() === model.meta.paint) c.set(paint);
      if (m.name === 'glass') c.lerp(tint, .5);
      a.setXYZ(i, c.r, c.g, c.b);
    }
    const key = m.name === 'headlights' ? glow : 'body';
    k.geo(g, a, key);
  }
}

function canopy(k, x, z, w, d, y, col) {
  const {box, rod} = k;
  box(x,y,z,w,.24,d,ivory,.055);
  box(x,y+.2,z,w+.04,.38,d+.04,col,.045);
  box(x,y-.07,z+d/2+.02,w,.08,.03,ochre);
  const n = Math.round(w/5);
  for(let i=0;i<=n;i++) {
    const u=x+(w-1)*(i/n-.5);
    box(u,(y+.12)/2,z-d/2+.65,.21,y-.15,.21,iron);
    box(u,.46,z-d/2+.65,.38,.62,.38,ochre);
    rod([u,y-1.55,z-d/2+.65],[u,y-.18,z+d*.24],.065,iron,5);
    box(u,y-.19,z,.13,.14,d-.14,steel);
    if(i<n) box(u+(w-1)/n/2,y-.15,z+.52,1.52,.05,.16,0xffeac1,0,glow);
  }
}

function terminal() {
  const k = yard(36,24), {box, sign} = k;
  box(0,2.56,-9.25,35,4.84,5.3,0xc2bcae,0,'concrete');
  box(0,5.08,-9.25,35.45,.22,5.48,ivory,.08);
  box(0,1,-6.56,35,1.7,.14,0x235773);
  for(let i=-7;i<=7;i++){
    box(i*2.2,3.3,-11.93,1.4,.8,.08,glass);
    box(i*2.2,3.3,-11.98,1.4,.06,.032,steel);
  }
  for(let i=-5;i<=5;i++) {
    const x=3*i,door=Math.abs(i)===5;
    box(x,door?1.56:2.04,-6.45,2.68,door?2.84:1.86,.15,iron);
    box(x,door?1.56:2.04,-6.36,2.47,door?2.68:1.66,.05,door?glass:0xfac77e,0,door?'body':glow);
    box(x,2,-6.29,.055,1.82,.06,steel);
    box(x,2.66,-6.29,2.63,.05,.06,steel);
    if(!door) {
      box(x,1.1,-6.16,2.87,.12,.81,ivory,.028);
      box(x,3.32,-6.39,2.75,.54,.17,0x174366);
      k.geo(new T.CircleGeometry(.18,12).translate(x,3.32,-6.296),ivory);
      box(x,3.32,-6.28,.09,.19,.02,red);
    }
  }
  canopy(k,0,-4,35.6,5.65,4.64,red);
  box(0,5.81,-1.4,12,2.08,.37,iron);
  sign(0,5.81,-1.2,11.85,1.95,'FAIZABAD TERMINAL','فیض آباد بس اڈہ','#133959');
  for(const x of [-11,-5,1,7,13]){
    box(x,.152,4.5,.09,.016,13.9,ivory,0,'body',0,-.12);
    box(x,.225,-1.07,2.1,.16,.32,ochre);
  }
  park(k,'coach',-8,4.6,-.12,0xf7ede2);
  park(k,'coach',4,4.6,-.12,0x1f738b);
  park(k,'coach',10,4.6,-.12,0xc94632,true);
  for(const x of [-15,-2,15]){
    for(const s of [-1,1]) box(x+s*.91,.36,-3.42,.09,.43,.45,iron);
    box(x,.61,-3.42,2.5,.11,.53,steel);
    box(x,.93,-3.67,2.5,.49,.08,0x226490);
  }
  return finish(k);
}

function hotel() {
  const k=yard(18,12), {box,sign}=k;
  box(0,7.12,-1.35,17.36,13.96,9.16,0xd6b991,0,'concrete');
  box(0,14.18,-1.35,17.8,.27,9.3,ivory,.075);
  // Rear stairwell, service windows, downpipes and rooftop water tank.
  for(const x of [-7.35,-3.7,0,3.7,7.35]){
    for(const y of [2,5.7,8.94,12.18]){
      box(x,y,-5.946,1.48,1.51,.052,glass);
      box(x,y,-5.98,.066,1.51,.03,steel);
    }
  }
  for(const x of [-6,6])box(x,7,-5.96,.091,13.7,.071,steel);
  k.rod([4.8,14.315,-2.1],[4.8,15.65,-2.1],1.03,iron,14);
  for(const y of [14.46,15.12,15.58]) k.rod([4.8,y,-2.1],[4.8,y+.044,-2.1],1.06,steel,14);
  for(let i=-2;i<=2;i++){
    const x=i*3.35;
    box(x,1.86,3.31,3.12,3.4,.25,glass);
    box(x,2.91,3.48,2.96,.73,.05,0xffda8a,0,glow);
    box(x,1.82,3.5,.075,3.3,.08,ivory);
    if(i)box(x,.6,3.46,3.13,.88,.08,teal);
    for(let j=0;j<3;j++){
      const y=5.78+j*3.24;
      box(x,y,3.26,2.55,2.4,.32,ivory);
      const lit=(i+j*3)%4===0;
      box(x,y,3.46,2.31,2.16,.1,lit?0xffcb80:glass,0,lit?glow:'body');
      box(x,y,3.55,.085,2.2,.08,iron);
      box(x,y+.58,3.55,2.32,.06,.08,iron);
      box(x,y-1.21,3.67,2.87,.15,.93,ivory);
      if(i===0||Math.abs(i)===2){
        for(let a=-5;a<=5;a++)box(x+a*.249,y-.76,4.09,.034,.79,.04,iron);
        box(x,y-.36,4.09,2.75,.065,.08,iron);
      }else{
        box(x+.55,y-1.56,3.53,.96,.54,.56,0xd8d4c3);
        k.geo(new T.CircleGeometry(.212,12).translate(x+.69,y-1.56,3.82),iron);
        for(let a=-2;a<=2;a++)box(x+.69,y-1.56+a*.075,3.84,.42,.017,.02,steel);
      }
      for(const s of [-1,1]){
        box(8.7*s,y,x*.47-1.35,.095,1.83,1.05,glass);
        box(8.79*s,y+.99,x*.47-1.35,.33,.14,1.26,ivory);
      }
    }
  }
  for(const x of [-8.44,-1.68,1.68,8.44])box(x,7.21,3.43,.3,14.14,.64,0x9c4833);
  box(0,3.66,4.36,17.7,.19,2.78,ivory,.04);
  box(0,4.03,5.64,17.7,.65,.22,red);
  sign(0,4.04,5.76,7.1,.62,'GUEST HOUSE','','#922a21');
  box(0,14.98,3.23,9.2,1.82,.34,iron);
  sign(0,14.98,3.42,9,1.72,'PINDI HOTEL','پنڈی ہوٹل','#922a21');
  for(let i=0;i<3;i++)box(0,.19+i*.08,4.3-i*.21,3.13,.1+i*.16,2.05-i*.42,0xb8ac99);
  return finish(k);
}

function workshops(){
  const k=yard(24,10),{box,rod,sign}=k;
  const bays=[['TYRES','ٹائر','#863529'],['DIESEL','ڈیزل','#244e61'],['AUTO ELECTRIC','آٹو الیکٹرک','#175b45'],['RADIATOR','ریڈی ایٹر','#8e3918']];
  box(0,2.37,-2.8,23.8,4.46,4.2,0x9b7860,0,'concrete');
  for(let i=0;i<4;i++){
    const x=i*5.9-8.85;
    box(x,2,-.63,5.54,3.72,.22,shade);
    box(x,4.14,.06,5.85,1.15,1.84,0xbda281);
    sign(x,4.14,.99,5.74,1.06,...bays[i]);
    box(x,3.51,.71,5.88,.12,2.93,steel,0,'body',.12);
    for(let j=0;j<21;j++)box(x+(j-10)*.275,3.6,.71,.045,.08,2.92,iron,0,'body',.12);
    box(x,3.16,.65,2.14,.06,.13,0xffdb93,0,glow);
    box(x-2.78,1.89,.15,.26,3.5,1.08,0xb89675);
    const drop=i===2?20:4;
    for(let j=0;j<drop;j++)box(x,3.42-j*.149,-.04,5.26,.138,.11,i%2?teal:0x756d60);
    if(i===2)continue;
    box(x+.96,.58,.2,2.57,.88,.98,0x664330);
    box(x+.96,1.06,.22,2.7,.09,1,steel);
    for(let j=0;j<5;j++)box(x+j*.41,1.3,.14,.25,.4,.23,[red,steel,ochre][j%3]);
    for(let j=0;j<3;j++)rod([x-2+j*.48,.16,.5],[x-2+j*.48,1.64,.5],.18,[red,teal,steel][j],9);
    if(i===3)for(let j=0;j<3;j++){
      box(x+j*.94, .67,1.45,.84,1.06,.19,iron);
      for(let f=-4;f<=4;f++)box(x+j*.94+f*.08,.67,1.56,.03,.98,.04,0xae7746);
    }
  }
  for(const x of [-10.6,-9.4,-7.9,-1.5]){
    for(let i=0;i<(x===-9.4?5:3);i++)
      k.geo(new T.TorusGeometry(.369,.134,5,14).rotateX(Math.PI/2).translate(x,.279+.26*i,2.18),shade);
    k.geo(new T.TorusGeometry(.368,.135,6,16).translate(x,.647,2.93),shade);
  }
  box(11.74,1.89,.15,.26,3.5,1.08,0xb89675);
  return finish(k);
}

function bed(k,x,z,i){
  const {box,rod}=k;
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const p=x+s*1.03,q=z+t*.49;
      rod([p,.14,q],[p,.68,q],.057,wood,7,undefined,.082);
      rod([p,.59,q],[p,.63,q],.088,ochre,7);
    }
    box(x,.558,z+.49*s,2,.083,.08,wood);
    box(x+s*1.03,.558,z,.08,.085,.96,wood);
  }
  // Two warp colours and three woven bands on the rope bed.
  for(let j=0;j<24;j++)box(x+(j-11.5)*.081,.562,z,.075,.037,.935,j%6<3?0xcaa060:i?red:teal);
  for(let j=-3;j<=3;j++)box(x,.587,z+j*.121,1.97,.009,.035,ivory);
  box(x-.73,.657,z,.34,.124,.67,i?0xdd9253:teal,.05);
}

function truckStop(){
  const k=yard(28,18),{box,rod,sign}=k;
  box(-6,1.92,-6.6,14.65,3.56,4.4,0xba8960,0,'concrete');
  box(-6,1.54,-4.36,13.48,2.8,.19,shade);
  canopy(k,-6,-2.32,15.2,5.9,3.44,teal);
  sign(-6,3.53,.675,5.48,.94,'CHAI • PARATHA','چائے پراٹھا','#94271b');
  box(-6,.68,-3.56,11.7,1.08,1.05,0x21716d);
  box(-6,1.28,-3.55,11.92,.14,1.18,ivory);
  for(let i=0;i<5;i++){
    const x=-10+i*1.68;
    rod([x,1.36,-3.43],[x,1.85,-3.43],.39,steel,12,undefined,.34);
    rod([x,1.85,-3.43],[x,1.94,-3.43],.35,ivory,12,undefined,.08);
    rod([x,1.94,-3.43],[x,2,-3.43],.064,iron);
  }
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)bed(k,-11.3+4.38*i,2.08+3.21*j,(i+j)%2);
  for(let i=0;i<9;i++){
    const x=-12.5+i*1.62,h=3.24-.33*Math.sin(i*Math.PI/8);
    rod([x,h,.4],[x,h-.24,.4],.015,iron,4);
    k.geo(new T.SphereGeometry(.079,7,4).translate(x,h-.28,.4),0xffca67,glow);
    if(i)rod([x-1.62,3.24-.33*Math.sin((i-1)*Math.PI/8),.4],[x,h,.4],.012,iron,4);
  }
  park(k,'bedford',5,-.98,-.21,0xb41f22);
  park(k,'bedford',10.55,.6,-.21,0x168782);
  return finish(k);
}

function planting(){
  const k=kit();
  // The open ends of the two arcs leave a clear view through the loop.
  const arc=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
    k.quad(arc(b,.01,.02),arc(b,6.9,.02),arc(a,6.9,.02),arc(a,.01,.02),i%2?0x759343:0x819e48);
    k.quad(arc(b,.01,.035),arc(b,4.32,.035),arc(a,4.32,.035),arc(a,.01,.035),0x627d31);
    if(i%20<3||i%20>16)continue;
    for(const [r,h] of [[5.84,.68],[3.84,.39]]){
      const [x,,z]=arc(a,r,0);
      k.box(x,h/2,z,r*.158,h,.78,i%2?0x406730:0x517b32,0,'body',0,a);
      if(h<.5)k.geo(new T.IcosahedronGeometry(.16,0).translate(x,h+.05,z),i%3?ochre:0xd95534);
    }
  }
  for(const [x,z] of [[0,0],[1.62,.73],[-1.43,-.89]]){
    for(let i=0;i<15;i++){
      const a=i*2.4, h=i===0?1.34:.55+.46*Math.sin(i*3.7)**2;
      const point=(u,v,y)=>[x+u*Math.cos(a)-v*Math.sin(a),y,z+u*Math.sin(a)+v*Math.cos(a)];
      k.quad(point(0,0,.05),point(.34,-.16,h*.64),point(1.1,0,h),point(.34,.16,h*.64),i%2?0x3c7843:0x84a342);
    }
  }
  return finish(k);
}

export const faizabad={
  coachTerminal:entry(36,6.85,24,terminal),
  roadsideHotel:entry(18,15.89,12,hotel),
  workshops:entry(24,4.715,10,workshops),
  truckStop:entry(28,4.616,18,truckStop),
  loopGarden:entry(13.8,1.34,13.8,planting),
};
