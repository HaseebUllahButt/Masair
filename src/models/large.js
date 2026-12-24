import * as T from 'three'
import {vehicle,transport,tyre,trim,windowTint,silver,red,white,bus} from './vehicle.js'
const blue=0x007584,green=0x127549,amber=0xffbb30,pink=0xd82e65
const motifs=[green,pink,amber,red,white,blue]
function truck(low){
 const {box,rod,geo,wheel,lights,finish}=vehicle(low)
 const b=(x,y,z,w,h,d,c,r=0)=>box(x,y,z,w,h,d,c,low?0:r)
 b(0,.79,0,1.74,.33,7.72,trim)
 for(const z of [-2.43,2.87])for(const s of [-1,1])wheel(s*1.013,z,.529,.396)
 b(0,1.22,-1.35,2.46,.234,5.73,blue,.062)
 b(0,2.366,-1.35,2.317,2.13,5.71,0x924625,.081)
 b(0,1.46,2.06,2.214,1.02,1.61,red,.168)
 b(0,2.355,2.06,2.097,.873,1.506,windowTint,.115,low?'body':'glass')
 b(0,2.812,2.06,2.253,.185,1.713,red,.074)
 b(0,1.579,3.332,1.286,.827,1.408,red,.223)
 b(0,1.447,4.027,1.013,.534,.091,silver,.045)
 b(0,1.447,4.064,.908,.436,.064,trim,.032)
 b(0,.828,4.032,2.433,.235,.258,red,.056)
 b(0,3.429,2.19,2.47,1.035,1.979,blue,.045)
 b(0,2.356,2.819,.052,.921,.064,red)
 for(const s of [-1,1]){
  b(s*.878,1.31,3.344,.691,.444,1.217,red,.171)
  b(s*1.072,2.337,2.697,.084,.851,.108,red)
  b(s*1.075,2.337,1.626,.084,.851,.112,red)
  lights(s*.828,1.334,3.941,.251,.246)
  lights(s*.948,.946,-4.201,.218,.133,true)
  if(!low){
   rod([s*1.018,2.47,2.6],[s*1.37,2.539,2.47],.022,silver)
   b(s*1.373,2.442,2.461,.117,.334,.174,trim,.042)
   rod([s*.827,1.332,3.925],[s*.827,1.332,3.963],.198,silver,16)
   b(s*1.174,2.3,-1.35,.056,2.016,5.69,amber)
   for(let i=0;i<7;i++){
    const z=-3.759+.8*i
    b(s*1.208,2.29,z,.049,1.77,.726,blue)
    for(let j=0;j<2;j++){
     const y=1.89+.788*j
     b(s*1.241,y,z,.026,.707,.679,red)
     for(let a=0;a<3;a++)box(s*(1.26+.011*a),y,z,.018,.465-.147*a,.465-.147*a,[amber,green,white][a],0,'body',.785)
    }
   }
   b(s*1.205,3.523,-.44,.081,.731,7.561,blue)
   for(let i=0;i<5;i++)b(s*1.254,3.214+.152*i,-.44,.039,.079,7.561,motifs[i])
   for(let i=0;i<12;i++)rod([s*1.145,1.193,-4.156+.154*i],[s*1.145,.77,-4.156+.154*i],.016,i%2?amber:silver,5)
  }
 }
 if(!low){
  for(let j=0;j<5;j++)b(0,1.267+j*.091,4.102,.917,.021,.024,silver)
  for(let j=0;j<3;j++)b(0,1.467+.891*j,-4.218,2.298,.144,.037,amber)
  for(let i=-8;i<=8;i++){
   const x=i*.14,top=4.395-.386*x*x
   b(x,(top+3.18)/2,3.164,.14,top-3.18,.125,red)
   for(let j=0;j<4;j++)b(x,top-.152*j,3.249,.139,.098,.051,motifs[(j+Math.abs(i))%6])
   b(x,.823,4.168,.092,.093,.038,i%2?white:green)
   rod([x,.692,4.069],[x,.468+.105*x*x,4.069],.019,i%2?amber:silver,5)
  }
  for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
   const radius=.368-.118*j
   box(.712*i,2.331,-4.267-.022*j,radius*1.41,radius*1.41,.028,[red,blue,amber][j],0,'body',0,0,.785)
   geo(new T.CylinderGeometry(radius,radius,.042,12).rotateX(Math.PI/2).translate(.641*i,3.524,3.285+j*.038),[green,amber,pink][j])
  }
 }
 return finish()
}
export const large={bedford:transport(2.54,4.43,8.43,truck),coach:transport(2.56,3.93,12,low=>bus(low,true))}
