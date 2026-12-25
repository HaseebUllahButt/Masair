// Cut each triangle with the vertical plane through the rider and across the road.
// The two ends of that segment bound a continuous range of rays from the eye.
// This includes vertical faces and gaps too narrow for the downward probes.
// Report the first sample and total per ten metres, side and kind.
// Back faces include the underside of a bridge. Close surfaces include
// intentional overlaps with the same material. Both are review lists.
// closeA_B means top A over B, with -1 ground, 0 walls/paving, 1 lanes,
// 2 U-turn, 3 side street and 4 shoulder or unmarked asphalt.
import {buildChunk} from '../../src/core/ground/build.js'
import {groundIds} from '../../src/core/ground/coverage.js'
export function wide({groups,chunks,net,route,load}){
  const ids=groundIds(load('index'),load('route').lines)
  const cache=new Map(),step=.25,reach=72,N=reach/step
  const key=(i,j)=>i*65536+j
  const counts={},places=new Map()
  let samples=0,serial=0
  function record(kind,id,s,l,d){
    counts[kind]=(counts[kind]||0)+1
    const k=[kind,id,Math.sign(l),Math.floor(s/10)].join('/')
    if(!places.has(k))places.set(k,{kind,id,s,l,d,n:0})
    places.get(k).n++
  }
  function tile(i,j){
    const id=i+'_'+j
    if(!ids.has(id))return
    if(cache.has(id))return cache.get(id)
    const near=[]
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const c=chunks.get(a+'_'+b)
      if(c)near.push(c)
    }
    const g=buildChunk(id,net,near,route),cells=new Map()
    cache.set(id,cells)
    for(const [m,isRoad] of [[g.road,true],[g.hard,false],...net.townShapes?.(i,j)??[]]){
      if(!m)continue
      const {idx,pos:P,at}=m
      for(let k=0;k<idx.length;k+=3){
        const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
        const x=P[a]+at[0],z=P[a+2]+at[2],y=P[a+1]+at[1]
        const u=P[b]-P[a],v=P[b+2]-P[a+2],w=P[c]-P[a],h=P[c+2]-P[a+2]
        const f={x,y,z,u,v,w,h,B:P[b+1]-P[a+1],C:P[c+1]-P[a+1],seen:0,
          type:isRoad?m.col[a/3*4+3]/32:k<m.walls?0:-1}
        const i1=Math.floor((x+Math.max(0,u,w))/8),j1=Math.floor((z+Math.max(0,v,h))/8)
        for(let i=Math.floor((x+Math.min(0,u,w))/8);i<=i1;i++)
          for(let j=Math.floor((z+Math.min(0,v,h))/8);j<=j1;j++){
            const k=key(i,j)
            if(!cells.has(k))cells.set(k,[])
            cells.get(k).push(f)
          }
      }
    }
    return cells
  }
  const top=new Float64Array(2*N),below=top.slice(),back=top.slice(),type=top.slice(),second=top.slice()
  const rays=[[],[]],horizon=[0,0]
  function slice(f,p){
    const x=f.x-p.x,z=f.z-p.z
    const A=x*p.dx+z*p.dz,B=A+f.u*p.dx+f.v*p.dz,C=A+f.w*p.dx+f.h*p.dz
    if(A<0&&B<0&&C<0||A>=0&&B>=0&&C>=0)return
    const l=x*p.rx+z*p.rz,u=f.u*p.rx+f.v*p.rz,w=f.w*p.rx+f.h*p.rz
    let a,b,y,t
    if((A<0)!==(B<0)){const r=A/(A-B);a=l+r*u;y=f.y+r*f.B}
    if((A<0)!==(C<0)){const r=A/(A-C);b=l+r*w;t=f.y+r*f.C}
    if((B<0)!==(C<0)){
      const r=B/(B-C),L=l+u+r*(w-u),Y=f.y+f.B+r*(f.C-f.B)
      if(a===undefined){a=L;y=Y}else{b=L;t=Y}
    }
    if(a>b){let tmp=a;a=b;b=tmp;tmp=y;y=t;t=tmp}
    const ny=f.v*f.w-f.u*f.h,eye=p.y+1.4
    const front=(f.B*f.h-f.v*f.C)*(-x)+ny*(eye-f.y)+(f.u*f.C-f.B*f.w)*(-z)>0
    if(front||f.type===-1){
      for(let k=0;k<2;k++){
        const lo=Math.max(1e-7,k?a:-b),hi=Math.min(reach,k?b:-a)
        if(lo>hi)continue
        const Y=k?y:t,T=k?t:y
        const rate=a===b?0:(T-Y)/(b-a),from=k?a:-b
        const m=(Y+rate*(lo-from)-eye)/lo,n=(T+rate*(hi-from-(a===b?0:b-a))-eye)/hi
        // At the edge of the test strip the sky above the land is
        // allowed to show, even below the level of a high bridge.
        if(hi===reach && f.type===-1)horizon[k]=n
        if(front)rays[k].push({min:Math.min(m,n),max:Math.max(m,n),lo})
      }
    }
    const end=Math.min(2*N,Math.ceil((b+reach)/step-.5))
    for(let i=Math.max(0,Math.ceil((a+reach)/step-.5));i<end;i++){
      const Y=y+(t-y)*(((i+.5)*step-reach-a)/(b-a))
      if(ny<=0){back[i]=Math.max(back[i],Y);continue}
      if(Y>top[i]){below[i]=top[i];second[i]=type[i];top[i]=Y;type[i]=f.type}
      else if(Y>below[i]){below[i]=Y;second[i]=f.type}
    }
  }
  const slope=(a,b)=>a.min-b.min
  for(const [chunk,rows] of groups){
    const [i,j]=chunk.split('_').map(Number),grid=new Map()
    for(const name of cache.keys()){
      const [a,b]=name.split('_').map(Number)
      if(Math.abs(i-a)>1||Math.abs(j-b)>1)cache.delete(name)
    }
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const cells=tile(a,b)
      if(cells)for(const [k,list] of cells)grid.set(k,grid.has(k)?grid.get(k).concat(list):list)
    }
    for(const {id,s,p} of rows){
      serial++;top.fill(-Infinity);below.fill(-Infinity);back.fill(-Infinity)
      rays[0].length=rays[1].length=0;horizon.fill(0)
      let prev
      for(let l=-reach-step;l<=reach;l+=step){
        const x=Math.floor((p.x+p.rx*(l+.125))/8),z=Math.floor((p.z+p.rz*(l+.125))/8)
        const k=key(x,z)
        if(k===prev)continue
        if(prev!==undefined && Math.abs(k-prev)>1 && Math.abs(k-prev)!==65536){
          for(const extra of [key(x-Math.sign(p.rx),z),key(x,z-Math.sign(p.rz))])
            for(const f of grid.get(extra)??[])if(f.seen!==serial){f.seen=serial;slice(f,p)}
        }
        prev=k
        const list=grid.get(k)
        if(list)for(const f of list)if(f.seen!==serial){f.seen=serial;slice(f,p)}
      }
      samples+=2*N
      for(let i=0;i<2*N;i++){
        const l=(i+.5)*step-reach,Y=top[i]
        if(!Number.isFinite(Y))record('void',id,s,l,0)
        else if(back[i]>Y+.05&&back[i]<p.y+1.4)record('back',id,s,l,back[i]-Y)
        else if(Y-below[i]<.02&&(type[i]>0||second[i]>0))record('close'+type[i]+'_'+second[i],id,s,l,Y-below[i])
      }
      for(let k=0;k<2;k++){
        let high=-Infinity,at=0
        for(const r of rays[k].sort(slope)){
          if(r.min>high+.0001&&high<horizon[k]-.0001&&at>0)
            record('eye',id,s,(k?1:-1)*at,(Math.min(r.min,horizon[k])-high)*at)
          if(r.max>high){high=r.max;at=r.lo}
          if(high>=horizon[k])break
        }
      }
    }
  }
  console.log('kind\troad\ts\tlat\tdelta\tsamples')
  for(const {kind,id,s,l,d,n} of places.values())console.log([kind,id,s,l.toFixed(3),d.toFixed(5),n].join('\t'))
  console.error(samples,'wide samples',JSON.stringify(counts))
  if(counts.void||counts.eye)process.exitCode=1
}
