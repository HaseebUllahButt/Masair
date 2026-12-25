// Build all collision grids before the first vehicle enters the scene.
import '../core/steady.js';
import { MODELS } from '../models/index.js'
import { KINDS } from './drivers.js'
import { Shape } from './solids.js'
import { fleetModels, prepareKind } from './fleet.js'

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
  const models = fleetModels(Object.keys(KINDS), MODELS)
  for(const {id,key,model,sameShape} of models){
    const kind=prepareKind(model,id)
    kind.key=key
    for(const form of [kind.near,kind.mid,kind.far]){
      form.body=pack(form.body)
      form.glass=pack(form.glass)
    }
    const shape=sameShape ? null : new Shape(model.build(),{floor:true})
    if(shape) move.push(shape.d.buffer)
    cars.push({kind,shape})
    postMessage({count:cars.length,total:models.length})
  }
  postMessage({cars},move)
}
