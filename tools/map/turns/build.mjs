// North road distances snapped to the two metre mesh. See docs/TURNS.md for evidence and offsets.
import {readFileSync,writeFileSync} from 'node:fs'
import {buildRoute} from '../../../src/core/route.js'
const route=buildRoute(JSON.parse(readFileSync('public/map/route.json')))
const sites=[
  ['saddar',104,24,'end','S'],
  ['haider',218,24,'crossing','NS',230172022,10316238],
  ['bank',329,10,'crossing','NS',23070631],
  ['saddar-service',719,10,'opening','NS',760085932],
  ['marrir-west',990,12,'opening','NS',1124272374],
  ['marrir',1338,12,'signal','S',203047742],
  ['railway',1550,12,'opening','NS',1151088174],
  ['liaquat-east',2473,10,'opening','NS',1302809162],
  ['kohati',3896,16,'crossing','NS',263939308],
  ['waris',4120,12,'opening','NS',1596163303],
  ['faizabad-n',8062,12,'slip','N',264335720],
  ['faizabad-s',8080,12,'slip','S',264335719],
  ['club',14726,12,'slip','N',1573946727],
  ['club-east',15194,12,'opening','NS',1266958136],
  ['lake-view',17240,12,'slip','N',1379425270],
  ['park',17950,12,'opening','NS',650995368],
  ['park-east',18286,12,'opening','NS',1247763798],
  ['bhara-west',21020,12,'opening','NS',318770813],
  ['bhara-east',21328,12,'opening','NS',1271288252],
  ['bhara',21454,24,'end','N']
]
function edge(dir,s){
  const p=route[dir].at(s)
  return {s,x:p.x+p.rx*p.w/2,y:p.y,z:p.z+p.rz*p.w/2}
}
// Use the actual south road edge. The two sides have different lengths and bends.
function opposite(s){
  const {x,z}=edge('north',s)
  const near=2*Math.round(route.south.nearest(x,z).s/2)
  let best=Infinity,out
  for(let j=near-4;j<near+4;j+=2){
    const a=edge('south',j),b=edge('south',j+2),dx=b.x-a.x,dz=b.z-a.z
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
    const d=Math.hypot(x-a.x-t*dx,z-a.z-t*dz)
    if(d<best){best=d;out=j+t*2}
  }
  return out
}
const turns=sites.map(([id,s,width,type,directions,...ways])=>{
  const north={...edge('north',s),lo:s-width/2,hi:s+width/2}
  const south={...edge('south',opposite(s)),lo:opposite(north.hi),hi:opposite(north.lo)}
  const x=(north.x+south.x)/2,y=(north.y+south.y)/2,z=(north.z+south.z)/2
  const lat=33.6-z/110574,lon=73.065+x/(111320*Math.cos(Math.PI*33.6/180))
  const allowed=[...directions].map(d=>d==='N'?'north':'south')
  return {id,type,ways,lat,lon,x,y,z,width,allowed,north,south}
})
const row=t=>JSON.stringify(t,(key,v)=>typeof v==='number'?+v.toFixed(['lat','lon'].includes(key)?7:3):v)
writeFileSync('public/map/turns.json','[\n'+turns.map(row).join(',\n')+'\n]\n')
