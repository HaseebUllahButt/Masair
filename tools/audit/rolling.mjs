// BASE=http://127.0.0.1:5200 node tools/audit/rolling.mjs --q=medium --out=rolling
// --pace waits out the simulated 100 ms. --dir=south --from=19240 --end=21430
// Guide the bike along the road at 80 km/h. Never wait for scenery between frames.
import {open,visit,args} from '../browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const out=args.out??'rolling',q=args.q??'medium'
mkdirSync(out,{recursive:true})
const {browser,page,errors}=await open({w:800,h:450})
try{
  await page.exposeFunction('saveMiss',(name,jpeg)=>writeFileSync(out+'/'+name+'.jpg',Buffer.from(jpeg.split(',')[1],'base64')))
  for(const start of args.from?[+args.from]:[160,7950]){
    await visit(page,'shot=1&quick=1&time=golden&q='+q+'&dir='+(args.dir??'north')+'&s='+start)
    const report=await page.evaluate(async ({start,limit,dir,pace})=>{
      const {ride,rig,ground,ctx,route,frame,THREE:T}=window.__game
      const {flat,camera}=ctx, views=new Map(), misses=[], render=rig.render
      if(!flat.on)throw Error('Flat renderer required')
      const S=(await ctx.loadMap('index')).chunkSize??256
      const box=new T.Box3(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0)
      let yaw=0,frames=0,rear=0,checks=0
      rig.render=function(){
        const state=render.call(this)
        camera.rotateOnWorldAxis(up,yaw*Math.PI/180)
        camera.updateMatrixWorld(true)
        return state
      }
      // Observe the actual draws after the visibility and distance tests.
      const pass=flat.pass
      flat.pass=function(list,c){
        if(c===camera||c.name==='rear'){
          if(!views.has(c))views.set(c,{seen:new Set(),f:new T.Frustum().setFromProjectionMatrix(matrix.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),c.coordinateSystem,c.reversedDepth)})
        }
        return pass.call(this,list,c)
      }
      for(const [obj,key] of [[flat,'pile'],[flat.lane,'draw']]){
        const draw=obj[key]
        obj[key]=function(e,...rest){
          const c=key==='pile'?flat.pc:rest[3]
          if(e.o.parent?.parent===ground.group && e.g.drawRange.count)views.get(c)?.seen.add(e.o)
          return draw.call(this,e,...rest)
        }
      }
      async function picture(dir,s,look=0){
        const now=performance.now()
        yaw=look;rig.sync(true);views.clear();frame(.1,true);frames++
        const bad=[]
        if(!views.has(camera))throw Error('No camera pass')
        for(const [c,{f,seen}] of views){
          if(c!==camera)rear++
          // The desired pieces come from the camera, independently of
          // the streamer's list. Empty terrain tiles count too.
          const radius=Math.min(250,c.far)
          for(let i=Math.floor((c.position.x-radius)/S);i<=Math.floor((c.position.x+radius)/S);i++)
          for(let j=Math.floor((c.position.z-radius)/S);j<=Math.floor((c.position.z+radius)/S);j++){
            const id=i+'_'+j,x=i*S,z=j*S
            const dx=Math.max(x-c.position.x,0,c.position.x-x-S),dz=Math.max(z-c.position.z,0,c.position.z-z-S)
            if(dx*dx+dz*dz>radius**2)continue
            const g=ground.live.get(id)?.group
            if(!g){
              box.min.set(x,c.position.y-25,z);box.max.set(x+S,c.position.y+25,z+S)
              if(f.intersectsBox(box))bad.push([c.name,id,'unloaded'])
              continue
            }
            for(const o of g.children){
              if(!o.layers.test(c.layers)||!o.intersectsFrustum(f))continue
              checks++
              if(!seen.has(o)||!g.visible||!o.visible)bad.push([c.name,id,o.name||'hidden'])
            }
          }
        }
        if(bad.length){
          const name=[start,frames,dir,Math.round(s),look].join('-')
          misses.push({name,bad})
          await window.saveMiss(name,ctx.renderer.domElement.toDataURL('image/jpeg',.83))
        }
        await new Promise(requestAnimationFrame)
        if(pace)await new Promise(r=>setTimeout(r,Math.max(0,100-performance.now()+now)))
      }
      const speed=80/3.6
      async function run(dir,a,b){
        for(let s=a;s<b;s+=speed*.1){
          ride.go(route.toLoop(dir,s),-1.6);ride.v=speed
          for(let k=0;k<12;k++)ride.update(1/120,{throttle:1,steer:0,brake:0})
          const n=frames%90
          await picture(dir,s,n===15?100:n===30?-100:n===45?180:0)
        }
      }
      const end=limit||(start===160?9450:8062)
      await run(dir,start,end)
      if(!limit){
        const p=route.north.at(end),s=start===7950?13482.86:route.south.nearest(p.x,p.z).s
        const a=ride.pos.clone(),heading=ride.heading
        ride.go(route.toLoop('south',s),-1.6)
        const b=ride.pos.clone(),f=ride.fwd()
        // Turn the view and move across to the return lane, then roll backwards.
        for(let k=1;k<=30;k++){
          const t=Math.PI*k/30
          ride.pos.lerpVectors(a,b,(1-Math.cos(t))/2).addScaledVector(f,-a.distanceTo(b)*Math.sin(t)/2)
          ride.heading=heading+t;ride.v=3
          await picture('turn',s)
        }
        for(let k=0;k<20;k++){
          ride.go(route.toLoop('south',s-k*.3),-1.6);ride.v=0;ride.back=3
          await picture('back',s-k*.3,180)
        }
        await run('south',s-6,start===160?21440:s+260)
      }
      return {start,frames,rear,checks,misses}
    },{start,limit:+args.end||0,dir:args.dir??"north",pace:!!args.pace})
    writeFileSync(out+'/'+start+'.json',JSON.stringify(report))
    console.log(start,report.frames,report.rear,report.checks,report.misses.length,report.misses.slice(0,2))
    if(report.misses.length||!report.checks||q==='medium'&&!report.rear)process.exitCode=1
    if(args.end)break
  }
  if(errors.length)process.exitCode=1
}finally{await browser.close()}
