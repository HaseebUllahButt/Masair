import {readFileSync, statSync, readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='public/map/'
const json=file=>JSON.parse(readFileSync(dir+file+'.json','utf8'))
import * as small from '../../src/core/small.js'
const {SMALL}=small
const {chunks,start}=json('index')
const {lines}=json('route')
const {track,stations}=json('metro')
import {unpack,unpackFine,withHeight} from '../../src/core/maps.js'
const meta=json('terrain'), {nx,nz}=meta
// height.bin holds the land under the pieces of the map, height_lake.bin the wide view at the lake: both exact
const bytes=f=>{const b=readFileSync(dir+f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
const data=new Float32Array(bytes('terrain.bin')), sent=unpack(meta,bytes('height.bin')), lake=meta.lake, far=unpack(lake,bytes('height_lake.bin'))
for(const [ids,S] of [[chunks,json('index').chunkSize],[json('town/index').cells,200]])for(const id of ids){
  const [a,b]=id.split('_').map(Number), m=48
  for(let j=Math.max(0,Math.ceil((b*S-m-meta.z0)/meta.step));j<nz&&meta.z0+j*meta.step<=(b+1)*S+m;j++)
    for(let i=Math.max(0,Math.ceil((a*S-m-meta.x0)/meta.step));i<nx&&meta.x0+i*meta.step<=(a+1)*S+m;i++)assert.equal(sent[j*nx+i],data[j*nx+i],'run node tools/map/pack.mjs')
}
for(let j=0;j<lake.nz;j++)for(let i=0;i<lake.nx;i++)assert.equal(far[j*lake.nx+i],data[(lake.j+j)*nx+lake.i+i],'run node tools/map/pack.mjs')
const near=unpackFine(meta,bytes('fine.bin'),sent), whole=new Float32Array(bytes('terrain_fine.bin'))
for(const p of near)assert.deepEqual(p.data,whole.slice(p.at,p.at+p.nx*p.nz),'run node tools/map/pack.mjs')
for(const n of SMALL)assert.deepEqual(small.unpack(small.pack(json(n)).buffer),json(n),'src/core/small.js changes '+n)
const wide=withHeight({...meta,fine:[],data}),fine=new Float32Array(readFileSync(dir+'terrain_fine.bin').buffer)
for(const p of meta.fine)for(let j=0;j<p.nz;j++)for(let i=0;i<p.nx;i++){
  if(i&&j&&i<p.nx-1&&j<p.nz-1)continue
  assert.equal(fine[p.at+j*p.nx+i],Math.fround(wide.height(p.x0+i*p.step,p.z0+j*p.step)))
}
assert.deepEqual(json('bus'),chunks.flatMap(id=>json('chunks/'+id).points.filter(p=>p.kind==='bus_stop')))
assert.equal(nx*nz*4,statSync(dir+'terrain.bin').size)
const files=new Set(chunks)
assert.equal(files.size,chunks.length)
assert.deepEqual(new Set(readdirSync(dir+'chunks')),new Set(chunks.map(k=>k+'.json')))
const heights=new Map()
assert.equal(lines.length,2)
for(const {id,pts} of [...lines,{id:'metro',pts:track}]){
  let angle,grade=0,kink=0,length=0
  for(const [i,[x,y,z]] of pts.entries()){
    if(id!=='metro')assert(files.has(Math.floor(x/256)+'_'+Math.floor(z/256)))
    if(!i) continue
    const [u,v,w]=pts[i-1]
    const d=Math.hypot(u-x,w-z)
    assert(d>1&&d<(id==='metro'?9:5),id+' spacing '+i)
    length+=d
    grade=Math.max(grade,Math.abs(y-v)/d)
    const bearing=Math.atan2(x-u,w-z)
    if(angle!=null)kink=Math.max(kink,Math.acos(Math.min(1,Math.cos(bearing-angle))))
    angle=bearing
  }
  console.log(id,length.toFixed(0)+' m', (100*grade).toFixed(2)+'%',(kink*180/Math.PI).toFixed(2)+' degrees')
  assert(length>9500 && grade<.061 && kink<(id==='metro'?.55:.21),id)
}
assert(Number.isFinite(start.heading)&&stations.length>=10)
// Keep this independent from the generator. Check the saved, rounded geometry.
const grid=new Map(), cell=32, buildings=[]
function cells(a,b,pad,visit) {
  for(let i=Math.floor((Math.min(a[0],b[0])-pad)/cell);i<=Math.floor((Math.max(a[0],b[0])+pad)/cell);++i)
    for(let j=Math.floor((Math.min(a[1],b[1])-pad)/cell);j<=Math.floor((Math.max(a[1],b[1])+pad)/cell);++j)
      visit(i+','+j)
}
function put(a,b,r,y,h,kind,id) {
  const s={a,b,r,y,h,kind,id}
  cells(a,b,r,key=>{
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(s)
  })
}
const xz=([x,y,z])=>[x,z]
function road({id,pts,width},kind='road'){
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i]
    const d=Math.hypot(b[0]-a[0],b[2]-a[2])
    if(kind==='road')for(const [x,y,z] of [a,b]){
      const key=x+','+z
      assert(Math.abs((heights.get(key)??y)-y)<.05,'junction height '+id)
      heights.set(key,y)
    }
    assert(d>0&&Math.abs(a[1]-b[1])<.061*d,'height jump '+id+' '+i)
    put(xz(a),xz(b),(width??Math.max(a[3],b[3]))/2,a[1],b[1],kind,id)
  }
}
function cross(a,b,c){
  return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
}
function dist(p,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1]
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)))
  return Math.hypot(a[0]+t*dx-p[0],a[1]+t*dz-p[1])
}
function gap(a,b,c,d){
  if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0
  return Math.min(dist(a,c,d),dist(b,c,d),dist(c,a,b),dist(d,a,b))
}
function polygon({poly:p,id,name}){
  let sum=0
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length]
    sum+=a[0]*b[1]-a[1]*b[0]
    assert(a[0]!==b[0]||a[1]!==b[1],id||name)
    for(let j=i+2;j<p.length;j++){
      if(!i&&j===p.length-1)continue
      assert(gap(a,b,p[j],p[(j+1)%p.length])>1e-7,'invalid polygon '+(id||name))
    }
  }
  assert(sum<0,'winding '+(id||name))
}
let size=['index.json','route.json','metro.json','terrain.json','height.bin','fine.bin','stops.json','bus.json'].reduce((s,f)=>s+statSync(dir+f).size,0)
for(const k of chunks){
  const data=json('chunks/'+k)
  size+=statSync(dir+'chunks/'+k+'.json').size
  data.roads.forEach(r=>road(r))
  data.areas.forEach(polygon)
  buildings.push(...data.buildings)
}
// Use the larger kerb distance at each end, including the median taper.
for(const line of lines){
  for(const p of line.pts)assert(p[3]>=(p[4]===3?9.3:7),'narrow lane')
  road(line)
}
for(const station of stations){
  assert(track.some(([x,y,z])=>x===station.x&&y===station.y&&z===station.z),'station off deck '+station.name)
}
for(let i=1;i<track.length;i++){
  const a=track[i-1],b=track[i],p=xz(a),q=xz(b)
  cells(p,q,5,key=>{
    for(const s of grid.get(key)||[])
      if(gap(p,q,s.a,s.b)<5+s.r)assert(Math.min(a[1],b[1])-Math.max(s.y,s.h)>6,'metro clearance '+s.id)
  })
}
road({id:'metro',pts:track,width:7.8},'metro')
for(const b of buildings){
  polygon(b)
  const p=b.poly
  assert(b.front>=0&&b.front<p.length&&b.levels>0,b.id)
  for(const shop of b.shops)assert(shop.edge>=0&&shop.edge<p.length&&shop.t>=0&&shop.t<=1,b.id)
  const xs=p.map(v=>v[0]),zs=p.map(v=>v[1])
  const seen=new Set()
  cells([Math.min(...xs),Math.min(...zs)],[Math.max(...xs),Math.max(...zs)],0,key=>{
    for(const s of grid.get(key)||[]){
      if(seen.has(s))continue
      seen.add(s)
      let inside=false
      for(let i=0;i<p.length;i++){
        const a=p[i],c=p[(i+1)%p.length]
        assert(gap(s.a,s.b,a,c)>=s.r,'building '+b.id+' on '+s.id)
        if((a[1]>s.a[1])!==(c[1]>s.a[1])&&s.a[0]<a[0]+(s.a[1]-a[1])*(c[0]-a[0])/(c[1]-a[1]))inside=!inside
      }
      assert(!inside,'building '+b.id+' contains '+s.id)
    }
  })
}
console.log(buildings.length,'buildings',size,'bytes')
assert(size<6000000)
