// Run through wp. Use the complete plan as an independent list of the
// deck sections and pier groups that a normal streamed ride should see.
import { open,visit } from './browser.mjs'
import { buildMetro } from '../src/models/metro.js'
import { readTerrain } from './terrain.mjs'
import { readFileSync,writeFileSync } from 'node:fs'
const map=JSON.parse(readFileSync('public/map/metro.json'))
const model=buildMetro(map,{terrain:readTerrain('./'),include:key=>key.startsWith('span_'),streamBuffers:true})
const plan=[]
for(const g of model.children)for(const o of g.children){
  if(o.name!=='concrete'||o.userData.lod!==0)continue
  if(o.isInstancedMesh)o.computeBoundingSphere()
  const {center:{x,z},radius:r}=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere
  plan.push({id:g.name+(o.isInstancedMesh?'P':'D'),x,z,r})
}
function monitor(plan){
  const {ctx,ride,route}=window.__game
  const list=[]
  ctx.metro.traverse(o=>{
    if(o.name!=='concrete'||!o.isMesh)return
    const {center:{x,z}}=(o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere).clone().applyMatrix4(o.matrixWorld)
    list.push({x,z,o})
  })
  const mid=[],simple=[],missing=[],wrong=[]
  let total=0
  for(const p of plan){
    const d=Math.hypot(p.x-ride.pos.x,p.z-ride.pos.z)-p.r
    if(d>=150)continue
    total++
    const found=list.filter(({o,x,z})=>!!o.isInstancedMesh===p.id.endsWith('P')&&Math.hypot(x-p.x,z-p.z)<4)
    const active=found.filter(a=>a.o.visible)
    const id=p.id+'@'+Math.round(d)
    if(!active.length)missing.push(id+(found.length?'hidden':'absent'))
    if(active.some(a=>a.o.userData.lod===2))simple.push(id)
    if(active.some(a=>a.o.userData.lod===1))mid.push(id)
    if(active.length>1)wrong.push(id)
  }
  return [Math.round(route.north.nearest(ride.pos.x,ride.pos.z).s),Math.round(ride.v*3.6),total,missing.join('|'),simple.join('|'),mid.join('|'),wrong.join('|')]
}
const {browser,page}=await open({w:960,h:540})
const out=process.env.OUT,rows=['mode,sec,north,kmh,groups,missing,box,middle,duplicates']
async function record(mode,sec){
  const row=[mode,sec,...await page.evaluate(monitor,plan)]
  console.log(row.join(','))
  if(row[4]===0||row[5]||row[6]||row[8])process.exitCode=1
  rows.push(row.join(','))
  writeFileSync(out+'/metro.csv',rows.join('\n')+'\n')
}
try{
  if(!process.argv.includes('photo'))for(const start of [1026,6630]){
    await visit(page,'bench=1&quick=1&clear=1&q=medium&time=night&dir=north&s='+start+'&speed='+40/3.6)
    for(const speed of [40,80]){
      if(speed===80)await page.evaluate(()=>{
        const {route,ride,rig,rider,traffic}=__game
        const s=route.south.nearest(ride.pos.x,ride.pos.z).s
        ride.go(route.toLoop('south',s),route.south.at(s).w/2-1.5)
        traffic.reset()
        ride.v=rider.speed=80/3.6
        rig.sync(true)
      })
      const t=Date.now()
      for(let i=0;i<=(speed===40?20:12);i++){
        await page.waitForTimeout(Math.max(0,t+i*1000-Date.now()))
        await record(start+'-'+speed,i)
        if(i===0||i===12)await page.screenshot({path:out+'/'+start+'-'+speed+'-'+i+'.jpg'})
      }
    }
  }
  await visit(page,'shot=1&q=medium&time=night&dir=north&s=340')
  // Move between refreshes. Ten frames per view would conceal the bug.
  await page.evaluate(()=>{for(let j=0;j<3;j++)__game.frame(.001,false)})
  for(const n of [1026,6756]){
    await page.evaluate(async n=>{
      const g=__game
      g.ride.go(g.route.toLoop('north',n),0)
      g.rig.sync(true)
      if(!await g.settle())throw Error('timeout')
    },n)
    for(const count of [1,3]){
      await page.evaluate(count=>{while(count--)__game.frame(.001,false)},count)
      await record('photo'+n,count===1?1:4)
      await page.screenshot({path:out+'/photo'+n+'-'+count+'.jpg'})
    }
  }
}finally{await browser.close()}
