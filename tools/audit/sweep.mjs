// flock /tmp/pindi-gpu.lock node tools/audit/sweep.mjs --from=0 --to=1024
// Distances follow the north line. Each visit checks both sides and connecting roads.
import { open,visit,args } from '../browser.mjs'
import { writeFileSync,mkdirSync } from 'node:fs'
const from=+(args.from||0), to=+(args.to||from+1024)
const {browser,page,errors}=await open({w:480,h:270})
try {
  await page.route("**/src/city/material.js*",async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace("this.array = null;","")})})
  // Keep a single version of the page throughout each run, even on a live dev server.
  await page.route('**/@vite/client*',r=>r.fulfill({contentType:'application/javascript',body:'export function createHotContext(){return {accept(){},dispose(){},on(){}}} export function updateStyle(){} export function removeStyle(){} export function injectQuery(s){return s}'}))
  if(args.pictures){
    mkdirSync(args.pictures,{recursive:true})
    await page.exposeFunction('saveRoadPicture',(s,data)=>writeFileSync(args.pictures+'/'+Number(s)+'.jpg',Buffer.from(data.split(',')[1],'base64')))
  }
  await visit(page,'shot=1&q=high&s='+from+(args.metro?'&bare=1':''))
  const result=await page.evaluate(async ([from,to,pairs,metroOnly])=>{
    const {route,ctx,ground,city,ride,rig,THREE:T,part}=window.__game
    if(metroOnly){
      const {buildMetro}=await import('/src/models/metro.js')
      ctx.metro=buildMetro(await ctx.loadMap('metro'),ctx)
      ctx.scene.add(ctx.metro)
    }else if(!city||!ctx.metro)throw Error('missing scenery')
    const contacts=pairs?(await import('/tools/audit/contacts.js')).contacts(T,ctx.terrain,route):null
    const grid=new Map(), hits=new Map(), visits=[]
    const key=(x,z)=>x*65536+z
    function index(x,z,r,obj){
      for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)
        for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){
          let k=key(i,j)
          if(!grid.has(k))grid.set(k,[])
          grid.get(k).push(obj)
        }
    }
    function prism(a,b,w,dir,s,bridge){
      const d=Math.hypot(b.x-a.x,b.z-a.z)
      if(!d)return
      const x=(a.x+b.x)/2,z=(a.z+b.z)/2,r=Math.hypot(w,d/2)
      index(x,z,r,{x,z,r,y:(a.y+b.y)/2,dx:(b.x-a.x)/d,dz:(b.z-a.z)/d,g:(b.y-a.y)/d,w,l:d/2,dir,s,h:bridge?4.5:5})
    }
    for(const dir of ['north','south']){
      const path=route[dir]
      for(let i=0;i<path.length;i+=2){
        const p=path.at(i),q=path.at(i+2)
        prism(p,q,(p.w+q.w)/4,dir,i+1,p.kind==='underpass')
      }
    }
    for(const [n,u] of route.uturns.entries()){
      const a=u.raw.map(([x,y,z])=>({x,y,z}))
      for(let j=1;j<a.length;j++)prism(a[j-1],a[j],4.2,'turn'+n,j,false)
    }
    const ix=await ctx.loadMap('index')
    const centre=route.north.at((from+to)/2)
    for(const id of ix.chunks){
      const [i,j]=id.split('_').map(Number)
      if(Math.hypot(i*256+128-centre.x,j*256+128-centre.z)>(to-from)/2+420)continue
      for(const r of (await ctx.loadMap('chunks/'+id)).roads){
        for(let j=1;j<r.pts.length;j++){
          const a=r.pts[j-1],b=r.pts[j]
          const count=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/3)
          const at=t=>({x:a[0]+t*(b[0]-a[0]),y:a[1]+t*(b[1]-a[1]),z:a[2]+t*(b[2]-a[2])})
          for(let k=0;k<count;k++){
            const p=at((k+.5)/count)
            const nearest=(grid.get(key(Math.floor(p.x/8),Math.floor(p.z/8)))||[]).find(v=>v.dir==='north'||v.dir==='south')
            if(nearest)prism(at(k/count),at((k+1)/count),r.width/2,'mouth'+r.id,k,r.kind==='underpass')
          }
        }
      }
    }
    // Clip against six faces in road coordinates. Include triangles whose vertices
    // are all outside, e.g. a retaining wall across the entire road.
    function clip(points,axis,sign,limit){
      const out=[]
      let a=points.at(-1),da=sign*a[axis]-limit
      for(const b of points){
        const db=sign*b[axis]-limit
        if((da>0)!==(db>0))out.push(a.map((x,i)=>x+(b[i]-x)*da/(da-db)))
        if(db<=0)out.push(b)
        a=b;da=db
      }
      return out
    }
    function test(t,v,name){
      let points=t.map(p=>{
        const x=p.x-v.x,z=p.z-v.z,s=x*v.dx+z*v.dz
        return [s,z*v.dx-x*v.dz,p.y-v.y-s*v.g]
      })
      // Road crown rises 5 cm. Use a millimetre for boundary contact.
      for(const [axis,sign,limit] of [[2,-1,-.051],[2,1,v.h],[0,1,v.l],[0,-1,v.l],[1,1,v.w-.001],[1,-1,v.w-.001]]){
        if(points.every(p=>sign*p[axis]>limit))return
        if(points.some(p=>sign*p[axis]>limit))points=clip(points,axis,sign,limit)
        if(!points.length)return
      }
      const p=points.reduce((a,b)=>a[2]>b[2]?a:b)
      const id=name+'/'+v.dir+'/'+v.s+'/'+Math.round(v.x)+'/'+Math.round(v.z)
      if((hits.get(id)?.height??0)<p[2])hits.set(id,{name,dir:v.dir,s:v.s+p[0],lat:p[1],height:p[2],x:v.x+p[0]*v.dx-p[1]*v.dz,z:v.z+p[0]*v.dz+p[1]*v.dx})
    }
    const matrix=new T.Matrix4(),t=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
    let triangles=0,serial=0
    const checked=new WeakSet()
    function scan(o,name,pos){
      const g=o.geometry
      if(!o.isMesh||!g?.attributes.position)return
      if(!contacts&&!o.isInstancedMesh&&checked.has(o))return
      const attr=g.attributes.position,idx=g.index
      g.boundingSphere||g.computeBoundingSphere()
      for(let instance=0;instance<(o.isInstancedMesh?o.count:1);instance++){
        if(o.isInstancedMesh){o.getMatrixAt(instance,matrix);matrix.premultiply(o.matrixWorld)}
        else matrix.copy(o.matrixWorld)
        const sphere=g.boundingSphere.clone().applyMatrix4(matrix)
        if(!metroOnly&&Math.hypot(pos.x-sphere.center.x,pos.z-sphere.center.z)>sphere.radius+110)continue
        if(!o.isInstancedMesh)checked.add(o)
        const tag=name+'/'+(o.parent.name||'')+'/'+(o.name||o.material?.name||'mesh')+(o.isInstancedMesh?'#'+instance:'')
        const layer=o.name.startsWith('trees ')?'trees':name
        const id=o.id+'-'+instance
        if(contacts && (layer==='trees'||layer==='street')){
          const x=matrix.elements[12],y=matrix.elements[13],z=matrix.elements[14]
          contacts.base(tag,x,y,z)
        }
        for(let i=0;i<(idx?.count??attr.count);i+=3){
          for(let j=0;j<3;j++)t[j].fromBufferAttribute(attr,idx?idx.getX(i+j):i+j).applyMatrix4(matrix)
          const [a,b,c]=t
          const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z)
          const y0=Math.min(a.y,b.y,c.y),y1=Math.max(a.y,b.y,c.y)
          if(contacts&&x1>pos.x-74&&x0<pos.x+74&&z1>pos.z-74&&z0<pos.z+74&&o.name!=='road'){
            contacts.insert(t,id,tag,layer,[x0,x1,y0,y1,z0,z1])
          }
          triangles++;serial++
          for(let X=Math.floor(x0/8);X<=Math.floor(x1/8);X++)for(let Z=Math.floor(z0/8);Z<=Math.floor(z1/8);Z++){
            const bucket=grid.get(key(X,Z))
            if(!bucket)continue
            for(const v of bucket){
              if(v.last===serial||x1<v.x-v.r||x0>v.x+v.r||z1<v.z-v.r||z0>v.z+v.r||y0>v.y+v.h+.25||y1<v.y-.2)continue
              v.last=serial
              test(t,v,tag)
            }
          }
        }
      }
    }
    for(let s=from;s<Math.min(to,route.north.length+90);s+=100){
      ride.go(route.toLoop('north',s),0);rig.sync(true)
      contacts?.reset()
      const pos=ride.pos
      const start=performance.now()
      do {
        ground.update(pos,300,true);city?.update(pos,.016)
        await new Promise(r=>setTimeout(r,1))
        if(performance.now()-start>9000)throw Error('loading '+s)
      }while((city&&!city.ready(pos))||!ground.ready())
      part('createStreet')?.update(.016,false,rig.render())
      ctx.scene.updateMatrixWorld(true)
      for(const root of ctx.scene.children)if(['ground','city','street','metro'].includes(root.name)){
        if(metroOnly&&root.name!=='metro')continue
        const inspect=o=>scan(o,root.name,pos)
        if(root.name==='metro')root.traverse(inspect)
        else root.traverseVisible(inspect)
      }
      if(window.saveRoadPicture){
        for(let m=s;m<s+100&&m<route.north.length;m+=25){
          ride.go(route.toLoop('north',m),-2);rig.sync(true)
          // Metro visibility normally refreshes every twentieth frame.
          ctx.metro.traverse(o=>{
            if(!o.isMesh)return
            const b=o.geometry.boundingSphere
            o.visible=b.center.clone().applyMatrix4(o.matrixWorld).distanceTo(ride.pos)-b.radius<ctx.quality.view
          })
          window.__game.frame(.016,false)
          await window.saveRoadPicture(m,ctx.renderer.domElement.toDataURL('image/jpeg',.83))
        }
      }
      visits.push(s)
      if(metroOnly&&!window.saveRoadPicture)break
    }
    // A mouth also needs a reproducible camera position on the main road.
    for(const hit of hits.values()){
      if(hit.dir==='north'||hit.dir==='south')continue
      const a=route.north.nearest(hit.x,hit.z),b=route.south.nearest(hit.x,hit.z)
      hit.feature=hit.dir
      hit.localLat=hit.lat
      hit.dir=a.d<b.d?'north':'south'
      hit.s=hit.dir==='north'?a.s:b.s
      const p=route[hit.dir].at(hit.s)
      hit.lat=(hit.x-p.x)*p.rx+(hit.z-p.z)*p.rz
    }
    return {visits,triangles,contacts:contacts?.results(),hits:[...hits.values()]}
  },[from,to,!!args.pairs,!!args.metro])
  writeFileSync(args.out||'/tmp/sweep-'+from+'.json',JSON.stringify(result))
  console.log(from,result.visits.length,result.triangles,result.hits.length)
  if(errors.length||result.hits.length||result.contacts?.length)process.exitCode=1
} finally {await browser.close()}
