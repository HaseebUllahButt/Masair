// Builds the vehicles: their shapes for the card and the grids that a body can hit. Several of these workers share
// the list (fleet-start.js). What one has built it keeps in the browser, so the next start only reads it.
import '../core/steady.js';
import { MODELS } from '../models/index.js'
import { KINDS } from './drivers.js'
import { Shape } from './solids.js'
import { fleetModels, prepareKind } from './fleet.js'
import { readKept, keep, clearKept } from './fleet-store.js'

// The name of a built worker holds a sum of its contents: another build never finds what this one kept.
const build = /-([\w-]{8})\.js/.exec(self.location?.href ?? '')?.[1]
const pack=(g,move)=>{
  if(!g)return null
  const index=g.index.array, attrs={}
  move.push(index.buffer)
  for(const [key,a] of Object.entries(g.attributes)){
    attrs[key]=[a.array,a.itemSize]
    move.push(a.array.buffer)
  }
  return {index,attrs}
}
function buffers(cars){
  const move=[]
  for(const {kind,shape} of cars){
    for(const form of [kind.near,kind.mid,kind.far]) for(const g of [form.body,form.glass]) if(g){
      move.push(g.index.buffer)
      for(const [a] of Object.values(g.attrs)) move.push(a.buffer)
    }
    if(shape) move.push(shape.d.buffer)
  }
  return move
}

/** part 0 looks first for what an earlier start kept. of: how many workers share the list */
onmessage=async({data})=>{
  const {part=0,of=1}=data??{}
  if(part===0){
    const kept=await readKept(build)
    if(kept){ postMessage({kept:true,cars:kept},buffers(kept)); return }
    await clearKept(build)
    postMessage({missing:true})
  }
  const cars=[], models=fleetModels(Object.keys(KINDS),MODELS)
  for(let at=part;at<models.length;at+=of){
    const {id,key,model,sameShape}=models[at], kind=prepareKind(model,id), none=[]
    kind.key=key
    for(const form of [kind.near,kind.mid,kind.far]){
      form.body=pack(form.body,none)
      form.glass=pack(form.glass,none)
    }
    cars.push({at,kind,shape:sameShape ? null : new Shape(model.build(),{floor:true})})
    postMessage({one:true,total:models.length})
  }
  const {saved}=await keep(build,part,of,cars)
  postMessage({cars},buffers(cars))
  await saved
  postMessage({saved:true})
}
