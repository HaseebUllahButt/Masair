// Builds the vehicles: their shapes for the card and the grids that a body can hit (fleet-start.js). What it has built
// it keeps in the browser, so the next start only reads it.
import { KERB } from '../models/kerb.js'
import { VEHICLES } from '../models/vehicles.js'
import { KINDS } from './drivers.js'
import { median } from '../models/median.js'
import { Shape, POSTS, POST } from './solids.js'
import { fleetModels, prepareKind } from './fleet.js'
import { hasKept, readKept, keep, save, clearKept } from './fleet-store.js'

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
    if(kind) for(const form of [kind.near,kind.mid,kind.far]) for(const g of [form.body,form.glass]) if(g){
      move.push(g.index.buffer)
      for(const [a] of Object.values(g.attrs)) move.push(a.buffer)
    }
    if(shape) move.push(shape.d.buffer)
  }
  return move
}

// Half of all vehicles in the city are of these kinds, and most parked ones. The start waits for them only.
const FIRST=['cd70','cg125','auto','mehran','alto','corolla','cultus','bolan']

/** The first kinds come at once, without the grids that a body can hit. When the street is ready the page asks for the rest (go): first the
 *  kinds that it names, since such vehicles stand parked at the start, then the grids of the first kinds, then all others, each kind alone.
 *  Kept shapes of an earlier start come from the store */
let kept, all, turn=Promise.resolve()
const early=m=>m.key===m.id&&FIRST.includes(m.id), grid=m=>m.sameShape || m.model.parked ? null : new Shape(m.model.build(),{floor:true})
function forms({id,key,model}){
  const kind=prepareKind(model,id), none=[]
  kind.key=key
  for(const form of [kind.near,kind.mid,kind.far]){
    form.body=pack(form.body,none)
    form.glass=pack(form.glass,none)
  }
  return kind
}
let tell, started; const riding=new Promise(ok=>{ started=ok })
const send=(what,cars)=>tell({[what]:cars},buffers(cars))
async function answer(go,quick){
  if(kept===undefined){ kept=await hasKept(build); if(!kept) await clearKept(build) }
  const wanted=m=>go.includes(m.kind?.key??m.key), sorted=l=>[...l.filter(wanted),...l.filter(m=>!wanted(m))]
  if(kept) try{
    if(!go){ send('first',await readKept(build,'first')); return }
    const [grids,rest]=await Promise.all(['grids','rest'].map(g=>readKept(build,g)))
    for(const car of sorted(rest)) send('rest',[car])
    send('grids',grids)
    tell({saved:true})
    return
  }catch{ kept=false /* build them */ }
  all??=fleetModels(Object.keys(KINDS),VEHICLES).concat(fleetModels(Object.keys(KERB),KERB)).map((m,at)=>({...m,at}))
  if(!go){
    const cars=[], models=all.filter(early)
    for(const m of models){ cars.push({at:m.at,kind:forms(m),shape:null}); tell({done:cars.length/models.length}) }
    keep(build,'first',0,1,cars)
    send('first',cars)
    return
  }
  const models=sorted(all.filter(m=>!early(m))), named=models.filter(wanted).length
  for(let i=0;i<=models.length;i++){
    if(i===named){
      if(!quick) await riding // nothing at the start needs what follows
      const cars=[...all.filter(early).map(m=>({at:m.at,key:m.key,shape:grid(m)})),...POSTS.map((key,i)=>({at:1000+i,key,shape:new Shape(median[key].build(),POST)}))]
      keep(build,'grids',0,1,cars)
      send('grids',cars)
    }
    if(i===models.length) break
    const from=performance.now(), m=models[i], cars=[{at:m.at,kind:forms(m),shape:grid(m)}]
    keep(build,'rest',i,models.length,cars)
    send('rest',cars)
    if(i>=named&&!quick) await new Promise(ok=>setTimeout(ok,1.5*(performance.now()-from))) // the ride has begun: it needs the processor more than a car that comes a second later
  }
  await save(); all=null
  tell({saved:true})
}
export function fleet({go,quick,rest},say){ tell=say; if(rest){ started(); return } const done=turn.then(()=>answer(go,quick)); turn=done.catch(()=>{}); return done } // the page hears of a fault as onerror
