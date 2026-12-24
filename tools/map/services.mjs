// Export the shifted service lanes as additional obstacles for the Metro planner.
import {readFileSync} from 'node:fs'
import {buildRoute} from '../../src/core/route.js'
import {Net} from '../../src/core/ground/net.js'
const load=id=>JSON.parse(readFileSync('public/map/'+id+'.json'))
const net=new Net(buildRoute(load('route')),null,{track:[]})
for(const id of load('index').chunks)net.addChunk(id,load('chunks/'+id).roads)
console.log(JSON.stringify(net.ribs.filter(r=>r.chunk).map(r=>[r.w,r.pts])))
