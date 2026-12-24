import * as T from 'three'
import {entry,kit} from './kit.js'
const metal=0x838886,iron=0x353a38,gold=0xdfa639
function lamp(){
 const {box,rod,finish}=kit()
 box(0,.34,0,.53,.68,.53,0xeaebeb,.036,'concrete')
 rod([0,.67,0],[0,10.42,0],.116,metal,10,'body',.058)
 rod([0,.67,0],[0,1.82,0],.149,iron)
 for(const s of [-1,1]){
  for(const y of [9.04,9.93]){
   let a=[0,y,0]
   for(let i=1;i<=7;i++){
    const t=i/7,b=[s*2.38*t,y+(11.03-y)*(1-(1-t)**1.76),0]
    rod(a,b,y<9.5?.035:.047,metal,6);a=b
   }
  }
  box(s*2.48,11.03,0,.791,.149,.334,iron,.066,'body',0,0,s*.054)
  box(s*2.49,10.956,0,.584,.042,.242,0xfdf0bd,.02)
  rod([0,10.39,0],[s*1.09,10.54,0],.025,metal,5)
 }
 return finish()
}
function kerb(){
 const k=kit()
 for(let i=0;i<8;i++)k.box(0,.113,i*.5-1.75,.27,.226,.498,i%2?0xffc531:0x282728,.021,'concrete')
 return k.finish()
}
function fence(){
 const {rod,box,geo,finish}=kit()
 box(0,.118,0,.98,.236,4,0xd7bb8a,.032,'concrete')
 rod([0,.228,2],[0,1.83,2],.035,iron,6)
 rod([0,1.79,2],[0,1.939,2],.057,gold,6,"body",.006)
 for(let j=0;j<2;j++){
  const z=-2+2*j
  rod([0,.228,z],[0,1.83,z],.035,iron,6)
  rod([0,1.79,z],[0,1.939,z],.057,gold,6,'body',.006)
  box(0,.356,z+1,.047,.048,2,iron)
  const height=t=>1.49+1.05*(t-.5)**2
  for(let i=0;i<14;i++){
   const t=i/14,a=z+2*t
   rod([0,.352,a],[0,height(t)+.065,a],.013,iron,5)
   rod([0,height(t),a],[0,height(t+1/14),a+1/7],.024,iron,5)
  }
  for(let i=0;i<14;i++){
   const g=new T.DodecahedronGeometry(1,0)
   const r=.16+.072*Math.sin(i*2.31)
   geo(g.scale(r,r*1.4,r*1.6).rotateY(i).translate(i%2?.25:-.25,.36+r*.25,z+.194+i*.124),[0x567128,0x456724,0x758431,0x2f5324][i%4])
  }
 }
 return finish()
}
function planter(){
 const {rod,geo,finish}=kit()
 rod([0,0,0],[0,.54,0],.26,0xb24927,14,'body',.383)
 rod([0,.482,0],[0,.58,0],.397,0xc86539,14)
 rod([0,.571,0],[0,.592,0],.359,0x503824,14)
 for(let i=0;i<22;i++){
  const r=.318*Math.sqrt(i/22),x=r*Math.sin(2.4*i),z=r*Math.cos(2.4*i),y=.975-.68*r+i%3*.052
  geo(new T.IcosahedronGeometry(.122).scale(.97,1.67,1).translate(x,y-.143,z),[0x356424,0x54852d,0x244a1a][i%3])
  geo(new T.IcosahedronGeometry(.061).translate(x,y+.053,z),i%2?0xf8ad18:0xf17814)
 }
 return finish()
}
export const median={
 lamp:entry(5.76,11.12,.53,lamp),kerb:entry(.27,.226,4,kerb),
 fence:entry(.98,1.94,4,fence),planter:entry(.8,1.1,.8,planter)
}
