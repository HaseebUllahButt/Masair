import {bus} from './vehicle.js'
import * as T from 'three'
import {kit,V} from './kit.js'

const warm=0xf8ffff,steel=0xf6faf9,ruby=0xbc2634
function addPier(k,x,y,z,a,height){
 const b=(dx,dy,dz,w,h,d,c,r=0)=>k.box(x+dx*Math.cos(a)+dz*Math.sin(a),y+dy,z+dz*Math.cos(a)-dx*Math.sin(a),w,h,d,c,r,'concrete',0,a)
 const shaft=height-4.7
 b(0,shaft/2,0,2.22,shaft+.04,2.19,warm,.13)
 b(0,.36,0,2.37,.72,2.32,0xb5b0a3,.06)
 for(const s of [-1,1]){
  b(0,shaft*.49,1.104*s,.48,shaft*.94,.024,0xc3bbae)
  b(0,shaft*.49,1.121*s,.4,shaft*.91,.02,0xf1e8d6)
  const shape=new T.Shape()
  shape.moveTo(0,-.04);shape.lineTo(1.11,-.04)
  shape.bezierCurveTo(1.27,1.32,2.54,2.39,3.14,2.77)
  shape.lineTo(2.88,2.77);shape.bezierCurveTo(1.55,2.55,.28,2.51,0,2.51)
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:2.13,bevelSegments:1,bevelSize:.03,bevelThickness:.03,curveSegments:6})
  k.geo(g.translate(0,0,-1.065).rotateY(a+(s<0?Math.PI:0)).translate(x,y+shaft,z),warm,'concrete')
  b(s*1.67,height-1.54,0,.79,.24,.89,0x696765)
 }
 b(0,shaft+1.23,0,1.99,2.54,2.08,warm)
 b(0,height-1.91,0,6.57,.57,2.42,warm,.055)
}
export function buildPier(height=9){
 const k=kit();addPier(k,0,0,0,0,height);return k.finish()
}

// Cross section in metres relative to the running surface.
const outline=[[-4.7,0],[4.7,0],[4.7,-.33],[4.53,-.43],[3.32,-.57],[2.77,-1.45],[-2.77,-1.45],[-3.32,-.57],[-4.53,-.43],[-4.7,-.33]]
function sweep(k,p,q){
 function band(section,c){
  for(let i=0;i<section.length;i++){
   const j=(i+1)%section.length
   k.quad(p(...section[i]),q(...section[i]),q(...section[j]),p(...section[j]),Array.isArray(c)?c[i]:c,'concrete')
  }
 }
 band(outline,[0x999388,warm,warm,0xd2cbbf,0xeee5d9,0xd4cabc,0xeee5d9,0xd2cbbf,warm,warm])
 for(const s of [-1,1]){
  band([[4.19,0],[4.39,.41],[4.43,1],[4.69,1],[4.72,.95],[4.72,-.04]].map(([x,y])=>[s*x,y]),warm)
  k.quad(p(s*4.725,.06),q(s*4.725,.06),q(s*4.725,.12),p(s*4.725,.12),0xc4bcae,'concrete')
 }
}
export function buildMetro({track,pierSpacing=28,stations=[]},ctx){
 const group=new T.Group();group.name='metro'
 let k=kit(),length=0,nextPier=0,chunk=0
 const points=track.map(p=>V(...p))
 const edges=points.map((p,i)=>{
  const t=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)])
  t.y=0;t.normalize()
  return (x,y)=>[p.x+x*t.z,p.y+y,p.z-x*t.x]
 })
 for(let i=1;i<points.length;i++){
  const p=points[i-1],q=points[i],len=p.distanceTo(q)
  if(!len)continue
  sweep(k,edges[i-1],edges[i])
  while(nextPier<length+len){
   const {x,y,z}=p.clone().lerp(q,(nextPier-length)/len)
   const angle=Math.atan2(q.x-p.x,q.z-p.z)
   addPier(k,x,y-9.5,z,angle,9.5)
   if(!stations.some(st=>Math.hypot(st.x-x,st.z-z)<st.length/2+3)){
    const px=x+4.54*Math.cos(angle),pz=z-4.54*Math.sin(angle)
    const arm=t=>[px-t*Math.cos(angle),y+7.2+t*.46,pz+t*Math.sin(angle)]
    k.rod([px,y+.95,pz],[px,y+7.74,pz],.087,steel,7,'concrete',.047)
    k.rod(arm(0),arm(1.25),.034,steel,6,'concrete')
    k.rod(arm(1.25),arm(1.76),.089,steel,6,'concrete')
    k.rod([px,y+5.56,pz],arm(.95),.022,steel,5,'concrete')
   }
   nextPier+=Math.max(5,pierSpacing)
  }
  length+=len
  if(length>=(chunk+1)*256||i===points.length-1){
   const g=k.finish();g.name='span_'+chunk++;group.add(g)
  }
 }
 for(const {x,y,z,heading,name,length} of stations){
  const g=buildStation(length||62,name.replace(/^Metro (Bus )?(Terminal|station) (\- )?| Metro Bus Stop$/i,''),false);g.position.set(x,y-9,z);g.rotation.y=Math.PI-heading;group.add(g)
 }
 return group
}

export function buildStation(length=62,name='Saddar',includeDeck=true){
 const k=kit(),{box,rod,quad,sign}=k
 const n=Math.ceil(length/2.5),step=length/n
 const roof=z=>16.8+3.17*Math.cos(2*Math.PI*z/length)
 if(includeDeck)box(0,8.275,0,8.38,1.45,length,warm,.04,"concrete")
 const parked=bus(true).children[0]
 k.geo(parked.geometry.translate(2.3,9,0),parked.geometry.attributes.color,'bus')
 for(const s of [-1,1]){
  for(let i=0;i<n;i++){
   const z=i*step-length/2
   rod([s*7.58,12.4,z],[s*7.58,roof(z+step)-.34,z+step],.054,steel,5)
   rod([s*7.7,roof(z)-.69,z],[s*7.7,roof(z+step)-.69,z+step],.074,steel,5)
  }
 }
 for(const s of [-1,1]){
  box(6*s,9,0,3.65,1.05,length, warm,.07,'concrete')
  box(6*s,9.56,0,3.64,.07,length,0xa89d8b)
  for(let i=0;i<=n;i++){
   const z=i*step-length/2,h=roof(z),j=roof(z+step)
   box(7.65*s,(h+9.4)/2,z,.14,h-9.4,.13,steel)
   box(4.35*s,10.27,z,.08,1.4,.08,steel)
   if(i%3===0){
    box(5.2*s,(h+9.4)/2,z,.21,h-9.4,.22,0xe0dcd5)
    box(4*s,h-.19,z,8,.21,.14,steel)
   }
   if(i===n)continue
   for(const [x,y,h1,h2,col,key] of [[7.64,9.5,h,j,0xadd4da,'stationGlass'],[4.35,9.6,11,11,0x657e88,'glass'],[7.66,9.51,10.2,10.2,steel],[8, h-.56,h,j,ruby]]){
    if(i===1&&x===7.64)continue
    const px=s*x
    quad([px,y,z],[px,key||col===steel?y:j-.56,z+step],[px,h2,z+step],[px,h1,z],col,key)
   }
   for(const y of (i===1?[13.35]:[10.2,11.72,13.35]))box(s*7.66,y,z+step/2,.1,.065,step,steel)
   for(const [dy,col] of [[0,ruby],[-.27,0xccc8c0]])quad([0,h+dy,z],[s*8,h+dy,z],[s*8,j+dy,z+step],[0,j+dy,z+step],col)
  }
  sign(s*7.76,13.6,0,8,1.52,name,'میٹرو بس','#b42430',s*Math.PI/2)
  // Stair and moving stair, with a shared landing.
  const z0=-length/2+3
  box(s*9.6,9.3,z0,3.8,.56,3,0xe1ded0,.05,'concrete')
  for(const x of [8.77,10.46]){
   const dz=15/48
   for(let i=0;i<48;i++)box(x*s,(i+1)*.2-.12,z0+16.5-(i+.5)*dz,1.55,.24,dz+.01,x>10?0x666e72:0xc4bbb2)
   for(const dx of [-.78,.78]){
    const px=(x+dx)*s
    for(const y of [-.3,1])rod([px,y,z0+16.5],[px,9.6+y,z0+1.5],y<0?.22:.055,steel)
    quad([px,0,z0+16.5],[px,9.6,z0+1.5],[px,10.6,z0+1.5],[px,1,z0+16.5],0x728f9a,'glass')
   }
  }
  for(let z=-length/2+3;z<length/2;z+=17)box(6.3*s,4.25,z,1.65,8.55,1.75,warm,.08,'concrete')
 }
 return k.finish()
}
