import * as T from 'three'
import {vehicle,transport,tyre,trim,windowTint,silver,white,red} from './vehicle.js'
const saffron=0xe9a730,teal=0x187771
export const bikes={
 cd70:transport(.72,1.68,1.9,low=>bike(low,'cd70')),
 cg125:transport(.76,1.72,1.94,low=>bike(low,'cg125')),
 qingqi:transport(1.43,1.86,3.14,low=>bike(low,'qingqi')),
 auto:transport(1.37,1.83,2.72,low=>bike(low,'auto'))
}
function bike(low,id){
 const {box,wheel,lights,finish,rod,geo,quad}=vehicle(low)
 const auto=id==='auto',three=auto||id==='qingqi',cg=id==='cg125'
 const dz=three?(auto?.32:.63):0
 const paint=cg||three?red:0x16171b
 const ball=(x,y,z,w,h,d,col)=>geo(new T.SphereGeometry(1,low?6:12,low?4:9).scale(w,h,d).translate(x,y,z),col)
 const bar=(x,y,z,x2,y2,z2,r,c,n=8,r2=r)=>rod([x,y,z],[x2,y2,z2],r,c,low?5:n,undefined,r2)
 const front=dz+.64,r=auto?.264:.314
 wheel(0,front,r,auto?.128:.081,!auto)
 if(!three)wheel(0,-.597,r,.091,true)
 if(!auto){
  box(0,.739,dz-.292,.281,.131,three?.38:.82,tyre,low?0:.06)
  box(0,.735,dz+.193,.285,cg?.265:.224,.432,paint,low?0:.107,'body',-.062)
  box(0,.572,dz-.121,.237,.186,.303,paint,low?0:.052)
  box(0,.415,dz+.09,.241,.223,.259,silver,low?0:.051)
  bar(-.128,.403,dz+.031,.128,.403,dz+.031,.096,0x999896,16)
  if(!low)for(let i=0;i<6;i++)box(0,.491+i*.021,dz+.183,.214,.011,.162,trim)
  for(const s of [-1,1]){
   bar(s*.097,.339,dz-.59,s*.097,.325,dz+.14,.028,trim)
   bar(s*.074,.315,front,s*.074,.955,dz+.362,.023,silver)
   bar(s*.06,.923,dz+.369,s*.317,1.004,dz+.25,.016,silver)
   if(!low){
    bar(s*.312,1,dz+.246,s*.385,1.22,dz+.319,.008,trim)
    ball(s*.385,1.22,dz+.319,.061,.049,.027,trim)
    for(let j=0;j<3;j++)bar(s*.14,.697+j*.029,dz+.056,s*.14,.765+j*.019,dz+.31,.009,[teal,saffron,white][j])
   }
   if(!three)bar(s*.114,.327,-.605,s*.114,.679,-.404,.026,silver)
  }
  bar(.155,.264,dz-.732,.155,.311,dz+.04,.056,silver,12,.033)
  if(cg)box(0,.907,dz+.439,.212,.169,.163,trim,.026)
  else bar(0,.895,dz+.381,0,.895,dz+.507,.098,trim,12)
  lights(0,.903,dz+.508,.168,.119)
  if(!three)lights(0,.677,-.784,.164,.083,true)
  if(!low)for(const z of three?[front]:[front,-.597]){
   const arc=new T.TorusGeometry(.351,.043,5,15,1.93)
   geo(arc.rotateZ(.632).rotateY(Math.PI/2).translate(0,.309,z),three?red:silver)
  }
 }
 // Rider in a long shirt with bent arms and knees.
 const cloth=cg?0x5e788e:three?0xd0b391:0xd1d0bb,skin=0x925933
 const seat=auto?.765:.82
 const z=auto?.36:dz-.14
 bar(0,seat,z,0,seat+.458,z+.088,.154,cloth,12,.181)
 ball(0,seat+.476,z+.079,.217,.132,.144,cloth)
 bar(0,seat+.516,z+.084,0,seat+.659,z+.112,.073,skin)
 ball(0,seat+.722,z+.13,.1,.141,.119,skin)
 ball(0,seat+.77,z+.106,.108,.109,.119,tyre)
 if(!three){
  ball(0,seat+.752,z+.112,.148,.164,.164,cg?trim:0x58221f)
  ball(0,seat+.745,z+.178,.144,.084,.134,windowTint)
 }
 for(const s of [-1,1]){
  bar(s*.093,seat+.04,z,s*.182,seat-(auto?.114:.178),z+.32,.105,cloth,10,.079)
  bar(s*.182,seat-(auto?.114:.178),z+.32,s*.162,seat-(auto?.256:.454),z+.155,.08,cloth,10,.058)
  ball(s*.158,seat-(auto?.275:.48),z+.2,.066,.045,.134,tyre)
  bar(s*.163,seat+.478,z+.083,s*.245,seat+.26,z+.193,.073,cloth,8,.054)
  bar(s*.245,seat+.26,z+.193,s*.29,seat+.187,z+.39,.053,cloth,8,.04)
  ball(s*.29,seat+.187,z+.39,.047,.048,.063,skin)
 }
 if(three){
  const back=auto?-1.33:-1.52,end=auto?.94:.14,d=end-back,m=(end+back)/2
  const base=auto?saffron:teal
  box(0,.39,m,1.32,.134,d,base,low?0:.042)
  box(0,1.767,m,1.377,.137,d+.112,auto?0x473731:saffron,low?0:.063)
  box(0,1.09,back,1.33,1.33,.063,auto?0x543f34:teal)
  box(0,.63,back+.278,1.29,.22,.486,trim,.036)
  box(0,.918,back+.09,1.23,.48,.112,tyre,.036)
  if(auto){
   box(0,.59,.32,.29,.25,.41,tyre,.056)
   bar(0,.264,.959,0,.94,.762,.049,trim)
   box(0,.773,.956,1.306,.714,.225,0x643e2d,.088)
   box(0,1.078,.99,1.286,.21,.192,saffron,.068)
   box(0,1.416,.953,1.245,.582,.031,windowTint,0,low?'body':'glass',-.185)
   box(0,.588,1.141,.312,.102,.425,tyre,.046)
   box(0,1.334,back-.038,.76,.308,.026,windowTint)
   bar(-.344,.947,.748,.344,.947,.748,.026,trim)
   lights(0,.841,1.078,.28,.163)
  }
  for(const s of [-1,1]){
   wheel(s*.615,back+.49,.247,.135)
   lights(s*.519,.557,back-.045,.094,.163,true)
   bar(s*.632,.401,end,s*.632,1.749,end-.1,.028,base)
   box(s*.651,.754,back+.417,.055,.534,.842,base)
   if(auto)box(s*.651,1.298,back+.39,.064,.816,.82,0x493a34)
   if(!low)for(let j=0;j<8;j++){
    box(s*.676,.594+j*.038,back+.417,.024,.022,.824,[saffron,red,white,teal][j%4])
    box(0,.472+j*.058,back-.041,1.22,.028,.021,[red,saffron,white,teal][j%4])
    if(!auto)box(s*.646,1.331,back+j*.204,.033,.783,.027,silver)
   }
  }
 }
 return finish()
}
