// Test both directions against the triangles the rider sees, including adjacent chunks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {turns,openingAt,drivable} from '../../../src/core/ground/turns.js'
import {Net} from '../../../src/core/ground/net.js'
import {buildChunk} from '../../../src/core/ground/build.js'
import {buildRoute} from '../../../src/core/route.js'
import {readTerrain} from '../../terrain.mjs'
const J=name=>JSON.parse(readFileSync('public/map/'+name+'.json'))
const metro=J('metro'),R=buildRoute(J('route')),net=new Net(R,readTerrain('./'),metro)
const obstacles=metro.zones.filter(z=>['pier','stairs'].includes(z.kind))
// Project each convex footprint on each of its edge normals. A diagonal stairway
// may clear the road even if the corners of its axis-aligned box touch the rider.
function closeTo({poly},x,z){
  return poly.every(([a,b],i)=>{
    const [c,d]=poly[(i+1)%poly.length],nx=b-d,nz=c-a
    const v=poly.map(([u,w])=>(u-x)*nx+(w-z)*nz)
    const r=.6*Math.hypot(nx,nz)
    return Math.max(...v)>-r && Math.min(...v)<r
  })
}
const chunks=new Map(J('index').chunks.map(id=>[id,J('chunks/'+id)]))
for(const [id,c] of chunks)net.addChunk(id,c.roads)
const built=new Map(),islands=new Set()
net.inspectMedian=s=>islands.add(s)
function nearby(t){
  const out=[]
  for(let i=Math.floor((t.x-36)/256);i<=Math.floor((t.x+36)/256);i++)
    for(let j=Math.floor((t.z-36)/256);j<=Math.floor((t.z+36)/256);j++){
      const id=i+'_'+j
      if(!chunks.has(id))continue
      if(!built.has(id)){
        const near=[]
        for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
          const c=chunks.get(x+'_'+z)
          if(c)near.push(c)
        }
        built.set(id,buildChunk(id,net,near,R))
      }
      out.push(built.get(id))
    }
  return out
}
function triangles(g,t){
  const pts=[],radius=Math.hypot(t.x-t.north.x,t.z-t.north.z)+9
  for(let i=0;i<g.idx.length;i+=3){
    const k=3*g.idx[i],ax=g.pos[k]+g.at[0],az=g.pos[k+2]+g.at[2]
    if(Math.abs(ax-t.x)>radius+12||Math.abs(az-t.z)>radius+12)continue
    const a=g.pos[k+1]+g.at[1],j=3*g.idx[i+1],l=3*g.idx[i+2]
    const bx=g.pos[j]-g.pos[k],bz=g.pos[j+2]-g.pos[k+2],cx=g.pos[l]-g.pos[k],cz=g.pos[l+2]-g.pos[k+2]
    const det=bx*cz-bz*cx
    if(Math.abs(det)<1e-8)continue
    pts.push({ax,az,a,bx,bz,cx,cz,det,b:g.pos[j+1]-g.pos[k+1],c:g.pos[l+1]-g.pos[k+1]})
  }
  return pts
}
function surface(pts,x,z,base){
  let y=-Infinity
  for(const p of pts){
    const u=((x-p.ax)*p.cz-(z-p.az)*p.cx)/p.det
    if(u<-.00001||u>1.00001)continue
    const v=((z-p.az)*p.bx-(x-p.ax)*p.bz)/p.det
    if(v<-.00001||v+u>1.00001)continue
    const h=p.a+u*p.b+v*p.c
    if(h<base+2.5 && h>y)y=h
  }
  return y
}
// Two quarter circles from the inside lanes, joined by a straight crossing.
function path(t,dir){
  const other=dir==='north'?'south':'north'
  const a=t[dir],b=t[other],p=R[dir].at(a.s),q=R[other].at(b.s)
  const pts=[],r=2.4
  for(let i=0;i<=100;i++){
    const theta=i*Math.PI/200,f=r*(1-Math.sin(theta)),l=r*Math.cos(theta)
    pts.push([a.x-p.dx*f-p.rx*l,a.z-p.dz*f-p.rz*l])
  }
  const count=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.04)
  for(let i=1;i<count;i++){
    const x=a.x+(b.x-a.x)*i/count,z=a.z+(b.z-a.z)*i/count
    assert(drivable(x,z,.5),t.id)
    pts.push([x,z])
  }
  for(let i=100;i>=0;i--){
    const theta=i*Math.PI/200,f=r*(1-Math.sin(theta)),l=r*Math.cos(theta)
    pts.push([b.x+q.dx*f-q.rx*l,b.z+q.dz*f-q.rz*l])
  }
  return pts
}
// Circular Road ends in one carriageway. The narrow Club Road kerb is continuous.
for(const [lo,hi] of [[3374,3386],[14902,14932]]){
  nearby(R.north.at(lo))
  for(let s=lo;s<hi;s+=2)assert(islands.has(s),'false opening at '+s)
}
let peak=0,errors=0
for(const t of turns){
  const pieces=nearby(t),road=pieces.flatMap(c=>triangles(c.road,t)),hard=pieces.flatMap(c=>triangles(c.hard,t))
  const faults=new Set()
  const nearbyPosts=obstacles.filter(o=>o.poly.some(([x,z])=>Math.hypot(x-t.x,z-t.z)<50))
  const fixtures=[]
  for(const {slots} of pieces)for(const [kind,values] of Object.entries(slots))
    { const green=kind==='green',o=+green; /* a plant has nine numbers, its place comes second */ for(let i=0;i<values.length;i+=green?9:5)if(Math.hypot(values[i+o]-t.x,values[i+2+o]-t.z)<30)fixtures.push([kind,values[i+o],values[i+2+o]]) }
  for(const dir of ['north','south']){
    const side=t[dir]
    assert.equal(openingAt(dir,side.s,.5),t)
    assert.equal(openingAt(dir,side.lo,.5),null)
    if(t.type==='end')assert(side.hi-side.lo>=14)
    let prev
    for(const [x,z] of path(t,dir)){
      const h=surface(road,x,z,t.y)
      if(!isFinite(h)||Math.abs(h-t.y)>1)faults.add('road missing')
      if(prev!==undefined){
        const step=Math.abs(h-prev)
        if(step>.03)faults.add('step')
        if(isFinite(step))peak=Math.max(peak,step)
      }
      prev=h
      const solid=surface(hard,x,z,h)
      if(solid>h+.003)faults.add('obstacle')
      if(nearbyPosts.some(p=>closeTo(p,x,z)))faults.add('pier')
      for(const [kind,u,v] of fixtures)if(Math.hypot(u-x,v-z)<(kind==='fence'?2.6:1))faults.add(kind)
      if(process.env.TRACE===t.id&&dir==='north')console.log(x.toFixed(2),z.toFixed(2),h.toFixed(3),solid.toFixed(3))
    }
  }
  if(faults.size){errors++;console.log(t.id,...faults)}
}
console.log(turns.length*2,'paths,',errors,'bad openings, largest step',Math.round(1000*peak),'mm')
if(errors)process.exitCode=1
