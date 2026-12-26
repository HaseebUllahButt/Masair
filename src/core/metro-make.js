// Produce only spans and stations near the rider. Never send a section twice. Runs in shapes-worker.js.
import {buildMetro} from '../models/metro.js'
import {loadMap,mapped} from './maps.js'
import {landmarks} from '../models/landmarks.js'
import {PLACED} from '../city/known.js'
// the lots at Faizabad are 8 km from the start: their shapes come when a rider gets near
const lot=async id=>landmarks[id]??(await import('../models/faizabad.js')).faizabad[id]
const sent=new Set(), prepared=new Map()
let first=true
mapped.then(()=>{ for(const name of ['metro','terrain']) loadMap(name) }) // before the page asks
export async function metro({x,z,radius,place,compact},tell) {
  const send=(g,place)=>pack(g,place,tell)
  try {
    if(place) {
      const g=prepared.get(place)??(await lot(place)).build()
      prepared.delete(place)
      g.position.set(0,0,0)
      g.rotation.y=0
      send(g,place)
      return
    }
    const [map,terrain]=await Promise.all(['metro','terrain'].map(loadMap))
    const far=radius+400; await terrain.need(x-far,z-far,x+far,z+far)
    const include=(key,a,b,pad)=>{
      if(sent.has(key)||Math.hypot(x-a,z-b)>radius+pad)return false
      sent.add(key)
      return true
    }
    send(buildMetro(map,{terrain,include,compact,streamBuffers:true}))
    // The city worker still has to plan the streets. Use this time to build
    // only the named lots within the initial view on the same map.
    if(first) {
      first=false
      for(const {id,front} of PLACED){
        if(!front || Math.hypot(x-front[0],z-front[1])>radius/1.3)continue
        const model=await lot(id)
        if(model)prepared.set(id,model.build())
      }
    }
  }catch(e){tell({place,error:String(e.stack??e)})}
}
function pack(g,place,tell) {
    const meshes=[], transfer=new Set()
    g.updateMatrixWorld()
    g.traverse(o=>{
      if(!o.isMesh)return
      const geo=o.geometry, index=geo.index.array, attrs={}
      transfer.add(index.buffer)
      for(const [key,a] of Object.entries(geo.attributes)){
        attrs[key]=[a.array,a.itemSize]
        transfer.add(a.array.buffer)
      }
      if(!geo.boundingSphere)geo.computeBoundingSphere()
      const instances=o.isInstancedMesh?o.instanceMatrix.array:null
      if(instances){transfer.add(instances.buffer);o.computeBoundingSphere()}
      let box
      if(!place && !instances){
        if(!geo.boundingBox)geo.computeBoundingBox()
        const b=geo.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(.01)
        box={min:b.min.toArray(),max:b.max.toArray()}
      }
      meshes.push({box,matrix:o.matrixWorld.elements,name:o.name,material:o.material.name,index,attrs,
        instances,count:o.count,lod:o.userData.lod,sphere:geo.boundingSphere,bounds:o.boundingSphere})
    })
    tell({place,meshes},[...transfer])
}
