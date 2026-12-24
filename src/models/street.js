import {kit,entry} from './kit.js'
const steel=0x8c9999,black=0x252a2d,amber=0xffae29,pale=0xe6ebe5
export function buildGantry(left=['Faizabad','فیض آباد'],right=['Islamabad','اسلام آباد']){
 const {box,rod,sign,finish}=kit()
 for(const s of [-1,1]){
  const x=s*6.393
  box(x,.475,0,.861,.95,.87,pale,.069,'concrete')
  for(const z of [-.341,.341]){
   rod([x,.941,z],[x,8.091,z],.128,steel,10)
   for(const y of [5.91,7.854])rod([0,y,z],[x,y,z],.089,steel)
  }
  for(let i=0;i<8;i++){
   rod([x,i*.887+.927,i%2?.341:-.341],[x,(i+1)*.887+.927,i%2?-.341:.341],.041,steel,6)
   rod([i*.795*s,i%2?5.91:7.854,-.341],[(i+1)*.795*s,i%2?7.854:5.91,-.341],.053,steel,6)
  }
  box(s*3.032,6.893,.483,5.924,2.592,.192,steel,.079)
  const [english,urdu]=s<0?left:right
  sign(s*3.032,6.893,.591,5.89,2.551,(s<0?'↖  ':'↑  ')+english,urdu)
 }
 return finish()
}
function signal(){
 const {box,rod,finish}=kit()
 box(-2.314,.399,0,.49,.798,.49,pale,.028,'concrete')
 rod([-2.314,.69,0],[-2.314,6.978,0],.105,steel,9,'body',.063)
 rod([-2.314,5.312,0],[.51,6.657,0],.069,steel)
 rod([.51,6.657,0],[2.315,6.657,0],.069,steel)
 for(const [x,y] of [[-2.314,3.397],[.499,6.461],[2.316,6.461]]){
  box(x,y,.162,.491,1.336,.262,black,.065)
  for(let i=0;i<3;i++){
   const h=y+.394-i*.394
   rod([x,h,.289],[x,h,.331],.161,[0x612620,0x67582c,0x21eb84][i],18,i===2?'green':'body')
   box(x,h+.178,.417,.361,.044,.283,black,.019)
   for(const s of [-1,1])box(x+s*.169,h+.081,.387,.026,.209,.186,black)
  }
 }
 return finish()
}
function shelter(){
 const {box,rod,sign,finish}=kit()
 box(0,.117,0,6.28,.234,2.62,pale,.055,'concrete')
 box(0,2.946,0,6.252,.159,2.463,black,.065,'body',-.083)
 for(const x of [-2.91,0,2.91]){
  rod([x,.214,-.794],[x,2.866,-1.079],.074,black)
  rod([x,.217,-.642],[x,3.014,1.043],.076,black)
 }
 for(let i=0;i<19;i++)box(0,.561+i*.116,-.794-i*.013,5.893,.059,.067,0x805730)
 for(const s of [-1,1]){
  for(const dx of [-.826,.826])box(s*1.447+dx,.454,-.211,.078,.487,.413,black)
  box(s*1.447,.678,-.231,2.316,.076,.591,steel,.029)
  box(s*1.447,1.057,-.569,2.316,.459,.062,steel,.029,'body',-.148)
 }
 box(0,2.919,1.221,6.278,.484,.119,black)
 sign(0,2.919,1.293,3.438,.474,'BUS STOP','بس اسٹاپ','#145381')
 return finish()
}
function transformer(){
 const {box,rod,finish}=kit()
 for(const s of [-1,1]){
  const x=s*1.077
  rod([x,0,0],[x,11.078,0],.189,pale,9,'concrete',.095)
  for(const h of [10.471,9.308,8.235]){
   box(x,h,0,.108,.094,2.04,steel)
   for(const z of [-.89,0,.89]){
    rod([x,h,z],[x,h+.29,z],.051,black)
    for(let i=0;i<3;i++)rod([x,h+.063+i*.069,z],[x,h+.101+i*.069,z],.094,0x503628,7)
   }
  }
  const a=s*.519
  rod([a,5.311,.41],[a,6.936,.41],.43,0x3d4844,16)
  for(const h of [5.373,6.909])rod([a,h,.41],[a,h+.066,.41],.482,black,16)
  for(let i=0;i<9;i++)box(a+(i-4)*.095,6.02,.873,.04,1.034,.298,0x58605d)
  for(const dx of [-.212,0,.212])rod([a+dx,6.959,.41],[a+dx,7.239,.41],.054,0x6b432e)
 }
 box(0,5.176,.32,2.661,.261,1.32,steel)
 for(let i=0;i<15;i++){
  const s=i%2?1:-1,h=8.48+i%3*1.127
  let last=[s*1.077,h,i%3*.885-.885]
  for(let j=1;j<=10;j++){
   const t=j/10,ang=t*6.28
   const next=i<9?[s*(1.077-.561*t)+Math.sin(ang)*.208,h*(1-t)+7.192*t-1.2*Math.sin(t*Math.PI),last[2]*(1-1/(11-j))+.41/(11-j)+.087*Math.sin(ang+i)]:[s*(1.077-2.154*t),h-1.16*Math.sin(t*Math.PI)+.126*Math.sin(i+ang),.693*Math.cos(ang+i)]
   rod(last,next,.023,black,5);last=next
  }
 }
 return finish()
}
export const street={
 faizabad:entry(13.67,8.1,1.2,()=>buildGantry()),
 gantry:entry(13.67,8.1,1.2,()=>buildGantry(['Saddar','صدر'],['Murree Road','مری روڈ'])),
 signal:entry(5.152,7.14,.82,signal),
 shelter:entry(6.28,3.17,2.62,shelter),
 transformer:entry(2.67,11.08,2.15,transformer)
}
