// Trace short motor roads linking the two OSM carriageways. Run from the project root.
import { readFileSync, readdirSync } from 'node:fs'
import {buildRoute} from '../../../src/core/route.js'
const read = file => JSON.parse(readFileSync(file))
const root = '../.pindi-data/'
const route = buildRoute(read('public/map/route.json'))
const ways = new Map(), nodes = new Map(), links = new Map(), restrictions = new Map()
for (const way of read(root+'osm/roads.json').elements) ways.set(way.id,way)
for (const file of readdirSync(root+'lake').filter(f=>f.startsWith('map-'))) {
  for (const e of read(root+'lake/'+file).elements) {
    if (e.type==='node') nodes.set(e.id,e)
    if (e.type==='way' && e.tags?.highway) ways.set(e.id,e)
    if (e.tags?.type==='restriction') restrictions.set(e.id,e)
  }
}
const scale = 111320*Math.cos(Math.PI*33.6/180)
const project = p => [(p.lon-73.065)*scale,(33.6-p.lat)*110574]
const key = p => p.lat+','+p.lon
const sides = new Map()
for(const file of ['build.py','lake/build.py']){
  const code = readFileSync('tools/map/'+file,'utf8')
  for(const [,dir,ids] of code.matchAll(/^(north|south)\s*=\s*(\[.*?\])/gm)){
    for(const id of JSON.parse(ids)) sides.set(id,dir)
  }
}
const roads={north:new Map(),south:new Map()}
for(const [id,w] of ways){
  const t=w.tags
  if(!t || /foot|cycle|steps|track|path|busway|pedestrian|construction|proposed/.test(t.highway))continue
  const pts=w.geometry??w.nodes.map(n=>nodes.get(n))
  if(sides.has(id)){
    const dir=sides.get(id)
    for(const p of pts){
      const {s,d}=route[dir].nearest(...project(p))
      if(d<5)roads[dir].set(key(p),{s,p})
    }
    continue
  }
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1], b=pts[i], [x,z]=project(a), [X,Z]=project(b)
    for(const [u,v,f] of [[key(a),key(b),1],[key(b),key(a),-1]]){
      if(!links.has(u))links.set(u,[])
      links.get(u).push({v,id,d:Math.hypot(X-x,Z-z),forward:t.oneway==='yes'?f>0:t.oneway==='-1'?f<0:true})
    }
  }
}
const found=[]
for(const [k,start] of roads.north){
  const seen=new Map()
  function walk(u,path,d,fw,bw,ids){
    const state=u+fw+bw
    if(seen.get(state)<=d)return
    seen.set(state,d)
    if(roads.south.has(u)){
      const end=roads.south.get(u)
      const lat=(start.p.lat+end.p.lat)/2,lon=(start.p.lon+end.p.lon)/2
      const tags=ids.map(id=>{const t=ways.get(id).tags;return [id,t['name:en']||t.name,t.highway,t.lanes,t.width,t.oneway,t.layer,t.access,t.motor_vehicle].map(x=>x??'').join('/')})
      found.push([start.s,end.s,lat.toFixed(6),lon.toFixed(6),fw?'N':'-',bw?'S':'-',Math.round(d),...tags])
      return
    }
    if(path.length>1 && roads.north.has(u))return
    for(const {v,id,d:length,forward} of links.get(u)??[]){
      if(path.includes(v)||d+length>500||path.length>45)continue
      const reverse=links.get(v).find(e=>e.v===u&&e.id===id).forward
      if((fw&&forward)||(bw&&reverse))walk(v,[...path,v],d+length,fw&&forward,bw&&reverse,ids.includes(id)?ids:[...ids,id])
    }
  }
  walk(k,[k],0,true,true,[])
}
for(const a of found.sort((a,b)=>a[0]-b[0]))console.log(...a)
for(const e of restrictions.values())if(e.members.some(m=>sides.has(m.ref)))console.log(e.id,e.tags.restriction,e.members.map(m=>m.ref))
for(const r of read(root+'ref/turns/kumi.json').elements) if(r.members.some(m=>sides.has(m.ref)))console.log('restriction',r.id,r.tags.restriction,r.members.map(m=>m.ref))
if(process.argv.includes('--detail')){
  for(const k of ['north','south']){
    for(const [u,{s,p}] of roads[k]){
      if(!links.has(u))continue
      const n=route.north.nearest(...project(p)).s
      const a=links.get(u).filter(l=>l.d>0).map(l=>{
        const q=project({lat:l.v.split(',')[0],lon:l.v.split(',')[1]}),P=route[k].at(s)
        const lat=((q[0]-P.x)*P.rx+(q[1]-P.z)*P.rz)
        const t=ways.get(l.id).tags
        if(lat<1.5)return null
        return [l.id,t['name:en']??t.name??'',t.highway,l.forward?'+':'-',Math.round(lat)].join('/')
      }).filter(Boolean)
      if(a.length)console.log(n,k,...a)
    }
  }
}
