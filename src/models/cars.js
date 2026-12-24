import {vehicle,transport,tyre,trim,windowTint,silver,white} from './vehicle.js'

// Width, height, length, paint, tyre radius, wheelbase, belt line,
// windscreen base, roof front, rear window base and roof back (z).
const types={
 mehran:[1.405,1.41,3.3,0xb4bfbe,.267,2.175,.864,.79,.33,-1.62,-1.36],
 alto:[1.475,1.49,3.395,white,.278,2.46,.91,.94,.32,-1.65,-1.4],
 corolla:[1.775,1.475,4.62,0xb4bbc1,.313,2.7,.967,1.12,.35,-1.77,-.97],
 city:[1.748,1.49,4.44,0x94212c,.305,2.6,.994,1.09,.32,-1.65,-.86],
 bolan:[1.395,1.845,3.255,0xf2e9d9,.272,1.84,1.05,1.59,1.29,-1.6,-1.52],
 ravi:[1.395,1.65,3.23,0xdadfdc,.272,1.84,1.018,1.58,1.28,.21,.23],
 hiace:[1.88,2.285,5.38,0xd4d4ce,.35,3.11,1.24,2.62,2.03,-2.61,-2.52]
}
export const cars=Object.fromEntries(Object.entries(types).map(([id,d])=>[id,transport(...d.slice(0,3),low=>car(id,d,low))]))

function car(id,[width,h,length,c,r,base,y,f,tf,b,tb],low){
 const {wheel,lights,box,quad,rod,finish}=vehicle(low)
 const van=['ravi','bolan','hiace'].includes(id),flat=id==='mehran'||van
 const pickup=id==='ravi',sedan=id==='city'||id==='corolla'
 const w=width/2,l=length/2,t=w*(van?.93:flat?.87:.807)
 const front=base/2+(van?.12:sedan?.08:0),rear=front-base
 const roof=h-(van?.116:flat?.054:.09)
 function ring(x,y,z0,z1,ch){
  return [[-x+ch,y,z1],[x-ch,y,z1],[x,y,z1-ch],[x,y,z0+ch],[x-ch,y,z0],[-x+ch,y,z0],[-x,y,z0+ch],[-x,y,z1-ch]]
 }
 function join(a,b,c,key){
  a.forEach((p,i)=>quad(p,a[(i+1)%8],b[(i+1)%8],b[i],c,key))
 }
 function lid(a,col){
  for(const [i,j,k,m] of [[0,1,2,7],[7,2,3,6],[6,3,4,5]])quad(a[i],a[j],a[k],a[m],col)
 }
 const ch=flat?.068:.153
 const sill=r*2+.044
 const middle=ring(w,sill,-l+.045,l-.048,ch)
 const edge=ring(w*.972,y-(van?.035:.135),-l+.063,l-.09,ch)
 const shoulder=ring(w*.956,y,-l+.103,l-.111,ch)
 if(!van)for(const p of [...edge,...shoulder]){
  if(p[2]>0)p[1]-=(id==='alto'?.095:.068)
  if(p[2]<0&&sedan)p[1]+=.038
 }
 join(shoulder,ring(w*.955,y,b,f,.064),c);join(middle,edge,c);join(edge,shoulder,c);
 const belt=ring(w*.955,y,b,f,.064),rim=ring(t,roof,tb,tf,.073)
 join(belt,rim,low?windowTint:0x456977,low?'body':'glass');lid(belt,trim)
 const top=ring(t*.94,h,tb+.057,tf-.064,.08)
 join(rim,top,c);lid(top,c)
 box(0,.38,0,width-.37,.36,length-.26,trim)
 for(const s of [-1,1]){
  const x=s*w
  const end=s>0?l-.048:-l+.045
  box(0,.393,end*.963,width-.07,.33,.18,flat&&id!=='hiace'?trim:c,low?0:.069)
  box(0,.4,end+s*.048,.383,.133,.023,0xe2dfc6)
  if(!low){
   box(-.15,.4,end+s*.062,.072,.13,.009,0x336947)
   for(let i=0;i<5;i++)box(.019+i*.039-.098,.404,end+s*.062,.021,.061,.01,trim)
  }
  const lightH=id==='alto'?.239:flat?.156:.122
  lights(s*w*.694,van?y-.235:sill+.059,l-.073,w*.432,lightH,false,-.087)
  const tall=van&&!pickup
  lights(s*w*.72,pickup?.39:tall?1:y-.133,-l+.067,tall?.14:w*.426,tall?.49:.152,true)
  if(!low){
   box(s*w*.85,van?y-.23:sill+.061,l-.047,.066,.089,.04,0xe89128,.013)
   box(s*w*.72,pickup?.42:tall?1:y-.129,-l+.029,tall?.125:w*.39,.038,.016,0xd3c3a7)
   box(s*(w+.066),y+.054,f-.17,.176,.095,.13,flat?trim:c,.041)
   box(s*(w+.066),y+.054,f-.233,.125,.059,.012,silver)
   for(const [z,q] of [[b,tb],[f,tf]])rod([s*(w*.955-.031),y,z-.032*Math.sign(z)],[s*(t-.034),roof,q-.03*Math.sign(q)],sedan&&z<0?.073:.048,c,6)
   const count=pickup?1:van?3:2
   for(let i=0;i<count;i++){
    const u=i/count,v=(i+1)/count
    const z=f+(b-f)*v,q=tf+(tb-tf)*v
    if(i<count-1)rod([s*w*.958,y,z],[s*t,roof,q],.044,trim,5)
    if(i<2){
     const door=(z+q)*.5
     box(s*w,y-.166,door+.166,.032,.037,.15,flat?trim:silver,.012)
     if(door>rear+.33)box(s*w,.5*y+.29,door,.009,y-.58,.013,trim)
     const seat=tf+(tb-tf)*(u+.34/count)
     box(x*.47,y-.028,seat,w*.62,.55,.142,trim,.065,'body',-.11)
     box(x*.47,y+.286,seat-.028,.25,.17,.133,trim,.05)
    }
   }
   rod([x*.958,y,b],[x*.958,y,f],.018,trim,5)
   box(x,sill+.022,0,.012,.027,length-.36,flat?trim:silver)
  }
  let start=-l+.045+ch
  for(const z of [rear,front]){
   wheel(x-s*.065,z,r,.17)
   const rad=r+.025
   box(x*.909,(sill+.213)/2,(start+z-rad)/2,.18,sill-.21,z-rad-start,c,low?0:.022)
   start=z+rad
   if(!low){
    for(let i=0;i<10;i++){
     const point=j=>[x,r+rad*Math.sin(j*Math.PI/10),z+rad*Math.cos(j*Math.PI/10)]
     const a=point(i),b=point(i+1)
     quad(a,b,[x,sill,b[2]],[x,sill,a[2]],c)
     rod(a,b,.013,flat?trim:c,5)
    }
   }
  }
  box(x*.909,(sill+.213)/2,(start+l-.048-ch)/2,.18,sill-.21,l-.048-ch-start,c,low?0:.025)
 }
 if(!low){
  if(!pickup)box(0,van?.82:y-.141,-l+.043,.41,.156,.034,0xe2dfc6,.015)
  if(!pickup)box(0,van?.938:y-.04,-l+.043,width*.59,.028,.037,silver)
  for(const side of [-1,1]){
   if(sedan||id==='alto'){
    const z=l-.067
    quad([side*w*.55,sill,z],[side*w*.918,sill,z+.012],[side*w*.98,sill+.147,z-.26],[side*w*.74,sill+.124,z-.053],0xf5edcc,'headlights')
    quad([side*w*.57,y-.2,-z],[side*w*.935,y-.2,-z],[side*w*.99,y-.077,-z+.31],[side*w*.57,y-.057,-z],0xd82a2b,'taillights')
    box(side*w*.746,.364,l-.006,.21,.081,.031,tyre,.014)
    box(side*w*.746,.363,l+.011,.081,.032,.016,silver)
   }
   if(id==='hiace'||id==='bolan')box(w*side,y-.22,-.64,.028,.036,.97,silver)
   rod([side*w*.85,y+.03,f-.054],[side*w*.064,y+.068,f-.078],.012,tyre,5)
   if(!flat)rod([side*w*.56,sill+.076,l-.122],[side*w*.674,y,f],.009,silver,4)
  }
 }
 const grilleY=van?y-.238:sill+.066
 box(0,grilleY,l-.045,w*.907,.165,.052,trim)
 box(0,.324,l+.003,w*.93,.11,.023,tyre)
 if(!low)for(let i=0;i<4;i++)box(0,grilleY+.066-i*.043,l-.016,w*.887,i===0?.024:.009,.009,sedan||i===0?silver:0x616360)
 if(pickup){
  box(0,y+.02,-.682,width-.15,.038,1.69,0x87898a)
  for(const s of [-1,1])box(s*(w-.042),y+.105,-.7,.064,.215,1.8,c)
  box(0,y+.105,-l+.042,width,.215,.074,c)
  for(let j=0;j<6;j++)box(0,1.12+j*.085,.16,width-.1,.031,.031,trim)
 }
 const group=finish()
 // Pull back the corners and crown the roof. Leave wheels circular.
 for(const mesh of group.children){
  if(mesh.name.startsWith('wheel'))continue
  const g=mesh.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),u=Math.min(1,Math.abs(x/w)),v=p.getY(i),z=p.getZ(i)
   const nearEnd=Math.max(0,1-(l-Math.abs(z))/(van?.24:.52))
   const roofBlend=Math.max(0,(v-y)/(h-y))
   const push=Math.min(.98,nearEnd)*u*u*(flat?.043:id==='alto'?.119:sedan?.14:.087)
   p.setZ(i,z-Math.sign(z)*push)
   p.setX(i,x*(1-(flat?.012:.049)*nearEnd))
   const slope=sedan?(id==='city'?.052:.032):id==='alto'?.048:0
   const beltBlend=Math.min(1,Math.max(0,(v-sill+.135)/.32))
   p.setY(i,v-(flat?.027:.067)*u*u*roofBlend-slope*z*beltBlend*(1-roofBlend))
  }
  g.computeVertexNormals()
 }
 return group
}
