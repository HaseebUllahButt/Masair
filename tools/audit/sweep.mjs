// pq pic node tools/audit/sweep.mjs --ranges=0-1800,5400-7200 --pairs
// Distances follow the north line. Each visit checks both sides and connecting roads.
import { open,visit,args } from '../browser.mjs'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
const start=Number(args.from??0)
const ranges=(args.ranges??(start+'-'+(args.to??start+1024))).split(',').map(r=>{
  if(!/^\d+-\d+$/.test(r))throw Error('Expected start-end in metres: '+r)
  const [a,b]=r.split('-').map(Number)
  if(!Number.isSafeInteger(b)||b<=a)throw Error('Invalid range: '+r)
  return [a,b]
})
const from=ranges[0][0]
// Built copies, remote sites and draft modules must still use their own served files.
const local=args.metro&&!process.env.BASE&&Object.keys(args).every(k=>['metro','ranges','from','to','out'].includes(k))
const params=[ranges,!!args.pairs,!!args.metro]
const {browser,page,errors}=local?{errors:[]}:await open({w:480,h:270})
try {
  if(page){
    // The built copy puts the city material in the shared tree module.
    // Retain its geometry after upload so the scan sees the same vertices.
    await page.route(/\/(src\/city\/material|assets\/trees-[^/]+)\.js(\?|$)/,async r=>{
      const response=await r.fetch()
      await r.fulfill({response,body:(await response.text()).replace(/this\.array\s*=\s*null;?/,'')})
    })
    // A static build omits these test imports. Both are plain ES modules.
    if(args.built)for(const path of ['tools/audit/contacts.js','src/core/ground/net.js','src/landmarks/underpass/shell.js']){
      await page.route('**/'+path+'*',r=>r.fulfill({contentType:'application/javascript',body:readFileSync(path)}))
    }
    // Keep a single version of the page throughout each run, even on a live dev server.
    await page.route('**/@vite/client*',r=>r.fulfill({contentType:'application/javascript',body:'export function createHotContext(){return {accept(){},dispose(){},on(){}}} export function updateStyle(){} export function removeStyle(){} export function injectQuery(s){return s}'}))
    if(args.pictures){
      mkdirSync(args.pictures,{recursive:true})
      await page.exposeFunction('saveRoadPicture',(s,data)=>writeFileSync(args.pictures+'/'+s+'.jpg',Buffer.from(data.split(',')[1],'base64')))
    }
    // pool=0: each piece keeps its own lists. In the game the pieces share a few big ones (src/core/pool.js), and this test reads the shapes
    await visit(page,'shot=1&whole=1&q=high&pool=0&s='+from+(args.metro?'&bare=1':''))
    // Return discarded buffers to Chromium during a long scan, not just at page close.
    const session=await page.context().newCDPSession(page)
    // The city worker just finished planning the whole route. Let it release
    // temporary layout data together with the main page's startup allocations.
    await session.send('Memory.simulatePressureNotification',{level:'critical'}).catch(()=>{})
    await page.exposeFunction('releaseSweep',async s=>{
      await session.send('HeapProfiler.collectGarbage')
      if(args.memory){
        const {usedSize,backingStorageSize}=await session.send('Runtime.getHeapUsage')
        console.error('sweep',s,'m, live page MB',Math.round((usedSize+backingStorageSize)/1e6))
      }
    })
  }
  const result=page?await page.evaluate(scanRoute,params):await scanRoute(params,(await import('./metro-scene.mjs')).metroScene())
  writeFileSync(args.out||'/tmp/sweep-'+from+'.json',JSON.stringify(result))
  console.log(args.ranges??from,result.visits.length,result.triangles,result.hits.length,result.contacts?.length??0,errors.length)
  if(errors.length||result.hits.length||result.contacts?.length)process.exitCode=1
} finally {await browser?.close()}

async function scanRoute([ranges,pairs,metroOnly],local){
    const {route,ctx,ground,city,ride,rig,THREE:T,part}=local??window.__game
    if(metroOnly){
      const {buildMetro}=local??await import('/src/models/metro.js')
      ctx.metro=buildMetro(await ctx.loadMap('metro'),ctx)
      ctx.scene.add(ctx.metro)
    }else if(!city||!ctx.metro)throw Error('missing scenery')
    const contacts=pairs?(await import('/tools/audit/contacts.js?run='+Date.now())).contacts(T,ctx.terrain,route):null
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
    // The second ways: the roads below a flyover. They change width quickly, so a step counts with its narrow end.
    for(const way of route.ways){
      for(let i=0;i<way.path.length-2;i+=2){
        const p=way.path.at(i),q=way.path.at(i+2)
        prism(p,q,Math.min(p.w,q.w)/2,way.id,i+1,true)
      }
    }
    for(const [n,u] of route.uturns.entries()){
      const a=u.raw.map(([x,y,z])=>({x,y,z}))
      for(let j=1;j<a.length;j++)prism(a[j-1],a[j],4.2,'turn'+n,j,false)
    }
    const ix=await ctx.loadMap('index')
    const {Net}=local??await import('/src/core/ground/net.js')
    const roads=new Net(route,ctx.terrain,await ctx.loadMap('metro'))
    const areas=ranges.map(([from,to])=>{
      if(from>=route.north.length+90)throw Error('Outside the route: '+from)
      const {x,z}=route.north.at((from+to)/2)
      return {x,z,r:(to-from)/2+420}
    })
    for(const id of ix.chunks){
      const [i,j]=id.split('_').map(Number)
      if(!areas.some(c=>Math.hypot(i*256+128-c.x,j*256+128-c.z)<=c.r))continue
      // Audit the same densified and laterally separated road as the ground worker.
      const first=roads.ribs.length
      roads.addChunk(id,(await ctx.loadMap('chunks/'+id)).roads)
      for(const r of roads.ribs.slice(first)){
        let connected
        for(let j=1;j<r.pts.length;j++){
          const a=r.pts[j-1],b=r.pts[j]
          const count=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/3)
          const at=t=>({x:a[0]+t*(b[0]-a[0]),y:a[1]+t*(b[1]-a[1]),z:a[2]+t*(b[2]-a[2])})
          for(let k=0;k<count;k++){
            const p=at((k+.5)/count)
            // A shared spatial bucket is not a junction. A parallel service road or
            // overpass can occupy it without ever joining the carriageway.
            const near=roads.near(p.x,p.z,l=>l.route)
            if(!near||near.e>7+r.hw||Math.abs(near.y-p.y)>1.5)continue
            const link=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2])
            if(!(connected??=r.pts.some((v,i)=>{
              const q=roads.near(v[0],v[2],l=>l.route)
              if(q&&q.e<.6&&Math.abs(q.y-v[1])<1.5)return true
              const w=r.pts[i+1]
              if(!w)return false
              for(let u=1;u<link(v,w);u+=2){
                const t=u/link(v,w),p=roads.near(v[0]+t*(w[0]-v[0]),v[2]+t*(w[2]-v[2]),l=>l.route)
                if(p&&p.e<.6&&Math.abs(p.y-v[1]-t*(w[1]-v[1]))<1.5)return true
              }
              return false
            })))continue
            const surface=t=>{
              const a=at(t),q=roads.near(a.x,a.z,l=>l.route)
              if(Math.abs(a.y-ctx.terrain.height(a.x,a.z))<=1)a.y=roads.land(a.x,a.z)+.045
              if(q&&q.e<5&&Math.abs(q.y-a.y)<1.5){
                const u=Math.max(0,q.e/5),v=Math.max(0,Math.min(1,(Math.abs(q.y-at(t).y)-.35)/1.15))
                a.y+=(q.y-.003-a.y)*(1-u*u*(3-2*u))*(1-v*v*(3-2*v))
              }
              return a
            }
            prism(surface(k/count),surface((k+1)/count),r.hw,'mouth'+r.id,k,false)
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
    // Reject disjoint triangles before allocating any clipped polygons.
    const projected=[[0,0,0],[0,0,0],[0,0,0]]
    function test(t,v,name){
      let outside=63
      for(let i=0;i<3;i++){
        const p=t[i]
        const x=p.x-v.x,z=p.z-v.z,s=x*v.dx+z*v.dz
        const l=z*v.dx-x*v.dz,h=p.y-v.y-s*v.g,w=v.w-.001
        outside&=(h<.051)|((h>v.h)<<1)|((s>v.l)<<2)|((-s>v.l)<<3)|((l>w)<<4)|((-l>w)<<5)
        projected[i][0]=s;projected[i][1]=l;projected[i][2]=h
      }
      if(outside)return
      let points=projected
      // Road crown rises 5 cm. Use a millimetre for boundary contact.
      for(const [axis,sign,limit] of [[2,-1,-.051],[2,1,v.h],[0,1,v.l],[0,-1,v.l],[1,1,v.w-.001],[1,-1,v.w-.001]]){
        if(points.every(p=>sign*p[axis]>limit))return
        if(points.some(p=>sign*p[axis]>limit))points=clip(points,axis,sign,limit)
        if(!points.length)return
      }
      const p=points.reduce((a,b)=>a[2]>b[2]?a:b)
      // A straight rectangle extends beyond the real kerb on a bend or taper.
      // Reproject the clipped polygon onto the two rendered kerb edges.
      if(v.dir==='north'||v.dir==='south'){
        const P=route[v.dir],a=P.at(v.s-1),b=P.at(v.s+1)
        for(const sign of [-1,1]){
          const ax=a.x+sign*a.rx*a.w/2,az=a.z+sign*a.rz*a.w/2
          const dx=b.x+sign*b.rx*b.w/2-ax,dz=b.z+sign*b.rz*b.w/2-az
          if(points.every(([s,l])=>sign*((v.z+s*v.dz+l*v.dx-az)*dx-(v.x+s*v.dx-l*v.dz-ax)*dz)>=-.001*Math.hypot(dx,dz)))return
        }
      }
      if(!metroOnly&&(v.dir.startsWith('mouth')||v.dir.startsWith('turn')||name.endsWith('/road'))){
        const x=v.x+p[0]*v.dx-p[1]*v.dz,z=v.z+p[0]*v.dz+p[1]*v.dx,y=v.y+p[0]*v.g
        const surface=roadAt(x,y,z)
        // A rectangle at a curved junction can extend beyond the asphalt.
        // A road triangle that is the underlying surface cannot obstruct itself.
        // Only a lower tunnel may lie under a point outside a curved mouth.
        if(v.dir.startsWith('mouth')&&Math.abs(surface-y)>=1.5)return
        if(name.endsWith('/road')&&p[2]<1.5){
          // A second asphalt sheet is visible only where it ends above a lower one.
          // Probe across all three edges. A continuous crown has no vertical drop.
          const top=y+p[2]
          if(surface>top+.002)return
          let step=false
          for(const [dx,dz] of [[.02,0],[-.02,0],[0,.02],[0,-.02]]){
            const next=roadAt(x+dx,y,z+dz)
            if(Number.isFinite(next)&&top-next>.051&&top-next<1.5){step=true;break}
          }
          if(!step)return
        }else if(Math.abs(surface-y)<1.5&&y+p[2]<=surface+.002)return
      }
      const id=name+'/'+v.dir+'/'+v.s+'/'+Math.round(v.x)+'/'+Math.round(v.z)
      if((hits.get(id)?.height??0)<p[2])hits.set(id,{name,dir:v.dir,s:v.s+p[0],lat:p[1],height:p[2],x:v.x+p[0]*v.dx-p[1]*v.dz,z:v.z+p[0]*v.dz+p[1]*v.dx})
    }
    const matrix=new T.Matrix4(),t=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
    let triangles=0,serial=0
    const checked=new WeakSet()
    // Index the actual road triangles. A cambered side road is not a flat
    // extrusion of its centre line. Ray hits must start at its drawn surface.
    const decks=new Map(),ray=new T.Ray(),point=new T.Vector3()
    // Nine doubles per face. Keep the exact transformed coordinates, including
    // shared edges. Buckets hold only offsets and the next stop reuses the space.
    const face=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
    let coords=new Float64Array(9*8192),tail=0
    function roadAt(x,y,z){
      ray.origin.set(x,y+12,z);ray.direction.set(0,-1,0)
      let best=Infinity
      for(const tri of decks.get(key(Math.floor(x/8),Math.floor(z/8)))||[]){
        for(let i=0;i<3;i++)face[i].fromArray(coords,tri+3*i)
        if(!ray.intersectTriangle(face[0],face[1],face[2],false,point))continue
        // The rider travels on the highest continuous surface at this junction.
        // Keep a distinct crossing above or below the junction separate.
        if(Math.abs(point.y-y)<1.5){
          if(Math.abs(best-y)>=1.5||point.y>best)best=point.y
        }else if(Math.abs(point.y-y)<Math.abs(best-y))best=point.y
      }
      return best
    }
    // City meshes can keep only a graphics card copy after the first draw.
    // Read that same buffer once, including for shared meshes without CPU data.
    const buffers=new Map()
    function readable(a){
      if(!a?.isGLBufferAttribute)return a
      // Feed keeps the original numbers until the first draw (pool=0).
      if(a.array)return new T.BufferAttribute(a.array,a.itemSize,a.normalized)
      if(buffers.has(a.buffer))return buffers.get(a.buffer)
      const gl=ctx.renderer.getContext()
      const Type=({[gl.FLOAT]:Float32Array,[gl.UNSIGNED_INT]:Uint32Array,[gl.UNSIGNED_SHORT]:Uint16Array})[a.type]
      const data=new Type(a.count*a.itemSize)
      const old=gl.getParameter(gl.COPY_READ_BUFFER_BINDING)
      gl.bindBuffer(gl.COPY_READ_BUFFER,a.buffer)
      gl.getBufferSubData(gl.COPY_READ_BUFFER,0,data)
      gl.bindBuffer(gl.COPY_READ_BUFFER,old)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Cannot read city geometry')
      const attr=new T.BufferAttribute(data,a.itemSize,a.normalized)
      buffers.set(a.buffer,attr)
      return attr
    }
    function scan(o,name,pos,indexDeck=false){
      const g=o.geometry
      if(!o.isMesh||!g?.attributes.position||o.isBatchedMesh)return // a batch holds shapes, not places: 'parked walls' stand for the parked cars
      if(!indexDeck&&!contacts&&!o.isInstancedMesh&&checked.has(o))return
      let attr,idx,uv
      g.boundingSphere||g.computeBoundingSphere()
      for(let instance=0;instance<(o.isInstancedMesh?o.count:1);instance++){
        if(o.isInstancedMesh){o.getMatrixAt(instance,matrix);matrix.premultiply(o.matrixWorld)}
        else matrix.copy(o.matrixWorld)
        const sphere=g.boundingSphere.clone().applyMatrix4(matrix)
        if(!metroOnly&&Math.hypot(pos.x-sphere.center.x,pos.z-sphere.center.z)>sphere.radius+110)continue
        if(!attr){
          attr=readable(g.attributes.position);idx=readable(g.index)
          if(contacts&&g.attributes.aUV)uv=readable(g.attributes.aUV)
        }
        if(!indexDeck&&!o.isInstancedMesh)checked.add(o)
        const tag=name+'/'+(o.parent.name||'')+'/'+(o.name||o.material?.name||'mesh')+(o.isInstancedMesh?'#'+instance:'')
        const layer=o.name.startsWith('trees ')?'trees':name
        const id=o.id+'-'+instance
        if(contacts && (layer==='trees'||layer==='street')){
          const x=matrix.elements[12],y=matrix.elements[13],z=matrix.elements[14]
          // The 74 m tile edge can contain terrain but omit the supporting
          // pavement triangle. Only test bases inside the fully loaded core.
          if(Math.abs(x-pos.x)<68&&Math.abs(z-pos.z)<68)contacts.base(tag,x,y,z)
        }
        for(let i=0;i<(idx?.count??attr.count);i+=3){
          for(let j=0;j<3;j++)t[j].fromBufferAttribute(attr,idx?idx.getX(i+j):i+j).applyMatrix4(matrix)
          const [a,b,c]=t
          const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z)
          const y0=Math.min(a.y,b.y,c.y),y1=Math.max(a.y,b.y,c.y)
          if(indexDeck){
            if(tail===coords.length){
              const larger=new Float64Array(2*tail)
              larger.set(coords);coords=larger
            }
            const tri=tail
            for(const p of t){p.toArray(coords,tail);tail+=3}
            for(let i=Math.floor(x0/8);i<=Math.floor(x1/8);i++)for(let j=Math.floor(z0/8);j<=Math.floor(z1/8);j++){
              const k=key(i,j)
              if(!decks.has(k))decks.set(k,[])
              decks.get(k).push(tri)
            }
            continue
          }
          if(contacts&&x1>pos.x-74&&x0<pos.x+74&&z1>pos.z-74&&z0<pos.z+74){
            // Terrain vertices lie on the 4 m grid with world x,z stored as UVs.
            const land=layer==='ground'&&uv&&t.every(({x,z},j)=>{
              const k=idx?idx.getX(i+j):i+j
              return !(uv.getX(k)%4)&&!(uv.getY(k)%4)&&Math.abs(x-uv.getX(k))+Math.abs(z-uv.getY(k))<.002
            })
            contacts.insert(t,id,tag,layer,[x0,x1,y0,y1,z0,z1],land)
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
    const stops=new Set()
    for(const [from,to] of ranges)
      for(let s=from;s<Math.min(to,route.north.length+90);s+=100)stops.add(s)
    for(const s of stops){
      let pos
      if(!local){
        ride.go(route.toLoop('north',s),0);rig.sync(true)
        pos=ride.pos
        let last=performance.now()
        do {
          const added=ground.update(pos,300,true), changed=city?.update(pos,.016)
          if(added||changed)last=performance.now()
          await new Promise(r=>setTimeout(r,1))
          if(performance.now()-last>60000)throw Error('loading '+s)
        }while((city&&!city.ready(pos))||!ground.ready())
        part('createStreet')?.update(.016,false,rig.render())
      }
      ctx.scene.updateMatrixWorld(true)
      if(!metroOnly)ground.group.traverse(o=>{if(o.isMesh&&o.geometry.attributes.aRoad)scan(o,'ground',pos,true)})
      for(const root of ctx.scene.children)if(['ground','city','street','metro','lake'].includes(root.name)){
        if(metroOnly&&root.name!=='metro')continue
        const inspect=o=>{if(!o.userData.background)scan(o,root.name,pos)}
        if(root.name==='metro')root.traverse(inspect)
        else{root.traverseVisible(inspect);for(const c of root.children)if(c.name==='parked walls')inspect(c)}
      }
      if(local){visits.push(s);break}
      if(window.saveRoadPicture){
        for(const dir of ['north','south']){
          const m=dir==='north'?s:route.south.length-s
          if(m>route[dir].length)continue
          ride.go(route.toLoop(dir,m),-2);rig.sync(true)
          // Metro visibility normally refreshes every twentieth frame.
          ctx.metro.traverse(o=>{
            if(!o.isMesh)return
            const b=o.geometry.boundingSphere
            o.visible=b.center.clone().applyMatrix4(o.matrixWorld).distanceTo(ride.pos)-b.radius<ctx.quality.view
          })
          window.__game.frame(.016,false)
          await window.saveRoadPicture(dir+m,ctx.renderer.domElement.toDataURL('image/jpeg',.83))
        }
      }
      // Drop readbacks, faces and contact pairs before loading the next piece.
      // Keep only faults and the weak set of meshes already tested.
      buffers.clear();decks.clear();tail=0;contacts?.reset()
      visits.push(s)
      if(visits.length%4===0||pairs){
        // With no picture, Flat.open never drains the add/remove list. It
        // holds every retired street and its vertex arrays until the next draw.
        if(ctx.flat?.on&&!window.saveRoadPicture)ctx.flat.scan()
        await window.releaseSweep(s)
      }
      if(metroOnly&&!pairs&&!window.saveRoadPicture)break // One scan covers the full Metro.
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
    return {ranges,visits,triangles,contacts:contacts?.results(),hits:[...hits.values()]}
}
