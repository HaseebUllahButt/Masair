// node tools/audit/surface.mjs > misses.tsv
// node tools/audit/surface.mjs --wide > roadside.tsv  (both verges and eye-level gaps)
// Road and land share one indexed mesh at all viewing distances (chunks.js).
// Check the final triangles after clipping and rounding to local float positions.
import { check, readInput as readFileSync } from '../checks/finished.mjs'
const wideMode=process.argv.includes('--wide')
const print=line=>line.includes(' points, ')?console.error(line):console.log(line)
const {log,finish}=check(import.meta.url,[],wideMode,process.argv.slice(2),print,print)
const {buildRoute}=await import('../../src/core/route.js')
const {Net}=await import('../../src/core/ground/net.js')
const {buildChunk}=await import('../../src/core/ground/build.js')
const {readTerrain}=await import('../terrain.mjs')

const root=new URL('../../',import.meta.url)
const load=name=>JSON.parse(readFileSync(new URL('public/map/'+name+'.json',root)))
const route=buildRoute(load('route'))
const net=new Net(route,readTerrain(root.pathname),load('metro'))
const chunks=new Map(load('index').chunks.map(id=>[id,load('chunks/'+id)]))
for(const [id,c] of chunks)net.addChunk(id,c.roads)
if(!process.argv.includes('--notown'))await (await import('./town.mjs')).withTown(net,route,load)

// Group the half-metre stations by map piece. Neighbouring pieces can
// carry either half of a road across a boundary.
const lines=[...net.route,...net.ways],groups=new Map()
for(const {P,id} of lines)for(let s=0;s<=P.length;s+=.5){
  const p=P.at(s),key=Math.floor(p.x/256)+'_'+Math.floor(p.z/256)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push({id,s,p})
}
if(process.argv.includes("--wide")){
  const {wide}=await import("./wide.mjs")
  wide({groups,chunks,net,route,load})
}else checkLanes()

function checkLanes(){
const cells=new Map(),cell=(x,z)=>x*65536+z
// Discard triangles outside the strip before storing them.
for(const rows of groups.values())for(const {p} of rows){
  const r=p.w/2+3
  for(let i=Math.floor((p.x-r)/3);i<=Math.floor((p.x+r)/3);i++)
    for(let j=Math.floor((p.z-r)/3);j<=Math.floor((p.z+r)/3);j++){
      const key=cell(i,j)
      if(!cells.has(key))cells.set(key,[])
    }
}
function index(g,road) {
  if(!g)return
  const {idx,pos,at}=g
  for(let k=0;k<idx.length;k+=3){
    const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
    const x=pos[a]+at[0],y=pos[a+1]+at[1],z=pos[a+2]+at[2]
    const u=pos[b]-pos[a],v=pos[b+2]-pos[a+2],w=pos[c]-pos[a],h=pos[c+2]-pos[a+2]
    const det=u*h-v*w
    if(Math.abs(det)<1e-10)continue
    const face={x,y,z,u,v,w,h,det,by:pos[b+1]-pos[a+1],cy:pos[c+1]-pos[a+1],road}
    const hi=Math.floor((x+Math.max(0,u,w))/3),end=Math.floor((z+Math.max(0,v,h))/3)
    for(let i=Math.floor((x+Math.min(0,u,w))/3);i<=hi;i++)
      for(let j=Math.floor((z+Math.min(0,v,h))/3);j<=end;j++){
        const key=cell(i,j)
        cells.get(key)?.push(face)
      }
  }
}
let samples=0,misses=0
function probe(id,s,p,lat,y=p.y+.05*(1-(2*lat/p.w)**2)){
  samples++
  const x=p.x+p.rx*lat,z=p.z+p.rz*lat
  let top=-Infinity,hit,asphalt=-Infinity
  for(const f of cells.get(cell(Math.floor(x/3),Math.floor(z/3)))??[]){
    const dx=x-f.x,dz=z-f.z
    const b=(dx*f.h-dz*f.w)/f.det,c=(dz*f.u-dx*f.v)/f.det
    if(b< -1e-7||c< -1e-7||b+c>1.0000001)continue
    const t=f.y+b*f.by+c*f.cy
    // Start half a metre up like Ride.ground, below any overhead deck.
    if(t>y+.5)continue
    if(f.road && f.det<0 && t>asphalt)asphalt=t
    if(t<=top)continue
    top=t; hit=f
  }
  // Painted arrows can be a few millimetres above the asphalt. Both
  // the visible surface and the road under it must pass independently.
  if(hit && hit.det<0 && Math.abs(top-y)<=.05 && Math.abs(asphalt-y)<=.05)return
  misses++
  console.log([id,s,lat.toFixed(3),x.toFixed(3),z.toFixed(3),y.toFixed(4),top.toFixed(4),
    !hit?'missing':hit.det>0?'down':!hit.road?'land':'height'].join('\t'))
}
log('road\ts\tlat\tx\tz\tbike\ttop\tfault')
for(const id of groups.keys()){
  const [x,z]=id.split('_').map(Number),near=[]
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
    const c=chunks.get(i+'_'+j)
    if(c)near.push(c)
  }
  const g=buildChunk(id,net,near,route)
  index(g.road,true); index(g.hard,false)
  for(const [m,isRoad] of net.townShapes?.(...id.split('_').map(Number))??[])index(m,isRoad)
}
for(const rows of groups.values())for(const {id,s,p} of rows){
  // Also test the exposed strip to a raised slip road. It is outside
  // the painted lanes but inside the combined width of the two decks.
  if((id==='north'||id==='south') && p.y-net.terrain.height(p.x,p.z)>1.5){
    const x=p.x-p.rx*p.w/2,z=p.z-p.rz*p.w/2;
    const q=net.near(x,z,r=>!r.route && /^(primary|trunk)_link$/.test(r.cls))
    if(q && q.side>0 && q.e>0 && q.e<1.75 && Math.abs(q.y-p.y)<.22){
      const [a,,b]=q.r.pts[q.i],[c,,d]=q.r.pts[q.i+1]
      const dot=((c-a)*p.dx+(d-b)*p.dz)/Math.hypot(c-a,d-b)
      if(dot>.9)for(let u=.125;u<q.e/dot;u+=.25)probe(id,s,p,-p.w/2-u,p.y)
    }
  }
  const n=Math.ceil(p.w/.25)
  for(let i=0;i<n;i++)probe(id,s,p,p.w*((i+.5)/n-.5))
}
log(samples+' points, '+misses+' misses')
finish(!misses)
process.exitCode=misses?1:0
}
