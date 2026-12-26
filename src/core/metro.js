import {stream,fixedBounds} from './stream.js'
import * as T from 'three'
import { startWorker } from './start-worker.js';
import {shareMaps} from './maps.js'
import {faizabad,lightYard} from '../models/faizabad.js'
import {material,registerStationLamps} from '../models/kit.js'
import {forMany,ownDepth} from './kinds.js'

export function metroStream(ctx){
  const worker=startWorker(() => new Worker(new URL('./metro-worker.js',import.meta.url),{type:'module'}), w=>shareMaps(w,false))
  const group=new T.Group(), queue=[]
  group.name='metro'
  const feed=stream(ctx)
  let sending, busy=false, last, resolve, reject
  const ask=(pos,radius)=>{
    busy=true
    last={x:pos.x,z:pos.z}
    worker.postMessage({...last,radius})
  }
  // A landmark uses the same indexed meshes and named materials as a span.
  const jobs=new Map()
  ctx.placeModel=place=>new Promise((ok,no)=>{
    jobs.set(place,{ok,no})
    worker.postMessage({place})
  })
  worker.onmessage=({data})=>{
    if(data.place) {
      const job=jobs.get(data.place)
      jobs.delete(data.place)
      if(data.error)return job.no(Error(data.error))
      const g=new T.Group()
      for(const mesh of data.meshes)add(mesh,g)
      job.ok(faizabad[data.place]?lightYard(g):g)
      return
    }
    busy=false
    if(data.error){reject?.(Error(data.error)); console.error(data.error);return}
    queue.push(...data.meshes)
    resolve?.(group)
  }
  worker.onerror=e=>reject?.(Error(e.message))
  function add(data,target=group){
    const {matrix,name,index,attrs,sphere,bounds,instances,count,lod,material:key}=data,g=new T.BufferGeometry()
    g.setIndex(new T.BufferAttribute(index,1))
    for(const [key,[a,size]] of Object.entries(attrs))g.setAttribute(key,new T.BufferAttribute(a,size))
    g.boundingSphere=new T.Sphere(new T.Vector3().copy(sphere.center),sphere.radius)
    const m=instances?new T.InstancedMesh(g,forMany(material(key)),count):new T.Mesh(g,material(key))
    if(instances){
      m.instanceMatrix=new T.InstancedBufferAttribute(instances,16)
      m.boundingSphere=new T.Sphere(new T.Vector3().copy(bounds.center),bounds.radius)
      ownDepth(m)
    }
    m.userData.lod=lod
    m.name=name
    m.matrixAutoUpdate=false
    m.matrix.fromArray(new Float64Array(matrix)) // a list that comes from a worker is of the browser's slow, general kind. One look at it made every matrix of the game slow
    m.castShadow=m.receiveShadow=true
    if(target)target.add(m)
    m.updateMatrixWorld(true)
    if (!target || target === group) registerStationLamps(ctx,m)
    if (!target || target === group) fixedBounds(m,data.box) // landmarks can move with their parent
    return m
  }
  return {
    async initial(pos){
      const ready=new Promise((ok,no)=>{resolve=ok; reject=no})
      ask(pos,ctx.quality.view*1.3)
      await ready
      while(queue.length)add(queue.shift())
      resolve=reject=null
      last=null
      return group
    },
    update(pos,register){
      if(sending || queue.length){
        sending ??= add(queue.shift(),null)
        // The small trim, glass and sign meshes can use the ordinary
        // first draw. Stage the large structures before they enter view.
        if(sending.geometry.attributes.position.count > 2000 && !feed.send(sending.geometry))return
        group.add(sending)
        register(sending)
        sending=null
      }
      else if(!busy&&(!last||(pos.x-last.x)**2+(pos.z-last.z)**2>90000))ask(pos,ctx.quality.view*1.3+850)
    }
  }
}
