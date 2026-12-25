// Build all collision grids before the first vehicle enters the scene.
import '../core/steady.js';
import { MODELS } from '../models/index.js'
import { KINDS } from './drivers.js'
import { Shape } from './solids.js'
import { prepareKind } from './fleet.js'

onmessage=()=>{
  const move=[], cars=[]
  const pack=g=>{
    if(!g)return null
    const index=g.index.array, attrs={}
    move.push(index.buffer)
    for(const [key,a] of Object.entries(g.attributes)){
      attrs[key]=[a.array,a.itemSize]
      move.push(a.array.buffer)
    }
    return {index,attrs}
  }
  for(const id of Object.keys(KINDS)){
    const m=MODELS[id]
    if(!m)continue
    const kind=prepareKind(m,id)
    for(const form of [kind.near,kind.mid,kind.far]){
      form.body=pack(form.body)
      form.glass=pack(form.glass)
    }
    const shape=new Shape(m.build(),{floor:true})
    move.push(shape.d.buffer)
    cars.push({kind,shape})
    postMessage({count:cars.length,total:Object.keys(KINDS).length})
  }
  postMessage({cars},move)
}
