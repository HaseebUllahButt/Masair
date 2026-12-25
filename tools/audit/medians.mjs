// Check the actual indexed mesh after clipping, including runs across chunk edges.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildRoute} from '../../src/core/route.js'
import {Net} from '../../src/core/ground/net.js'
import {buildChunk} from '../../src/core/ground/build.js'
import {readTerrain} from '../terrain.mjs'
const read=name=>readFileSync(new URL('../../public/map/'+name,import.meta.url))
const load=name=>JSON.parse(read(name+'.json'))
const route=buildRoute(load('route'))
const net=new Net(route,readTerrain(new URL('../../',import.meta.url).pathname),load('metro'))
const chunks=new Map(load('index').chunks.map(id=>[id,load('chunks/'+id)]))
for(const [id,c] of chunks)net.addChunk(id,c.roads)
const panels=new Set(),ids=new Set()
// --from=2400 --to=3300: only the map pieces of this stretch (north metres), for a quick check of one place
const opt=(k,d)=>+(process.argv.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]??d)
for(let s=opt('from',0);s<Math.min(opt('to',1e9),route.north.length);s+=2){
  const {x,z}=route.north.at(s)
  ids.add(Math.floor(x/256)+'_'+Math.floor(z/256))
}
for(const id of ids){
  const rows=[]
  net.inspectMedian=(s,first,last)=>rows.push({s,first,last})
  const [x,z]=id.split('_').map(Number),near=[]
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
    const chunk=chunks.get(i+'_'+j)
    if(chunk)near.push(chunk)
  }
  const {hard:g}=buildChunk(id,net,near,route)
  const used=new Set(g.idx)
  for(const {s,first,last} of rows){
    assert(!panels.has(s),'duplicate island at '+s)
    panels.add(s)
    // Both edges have a vertical painted face and a horizontal kerb top.
    for(const k of [first,first+8]){
      for(let j=k;j<k+8;j++)assert(used.has(j)&&g.lay[4*j+3]===255,'missing kerb at '+s)
      for(const [a,b] of [[0,1],[3,2]])assert(g.pos[3*(k+b)+1]-g.pos[3*(k+a)+1]>.16,'flat island at '+s)
    }
    for(let j=last-12;j<last;j++)assert(used.has(j),'missing median surface at '+s)
  }
}
assert(panels.size>0)
let count=0
for(const start of panels){
  if(panels.has(start-2))continue
  let end=start
  while(panels.has(end))end+=2
  assert(end-start>=12,'short island at '+start)
  count++
}
console.log(count,'raised medians,',panels.size*2,'metres, all with two kerbs')
