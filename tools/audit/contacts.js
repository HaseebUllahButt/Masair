// Cross-layer contacts in world space. Merged meshes retain a layer name only.
export function contacts(T,terrain,route) {
  const cells=new Map(), surfaces=new Map(), collisions=new Map(), ray=new T.Ray(), point=new T.Vector3()
  const key=(x,z)=>x*65536+z
  function pierce(a,b) {
    for(let i=0;i<3;i++){
      ray.origin.copy(a[i])
      ray.direction.subVectors(a[(i+1)%3],a[i])
      const length=ray.direction.length()
      if(length<.005)continue
      ray.direction.divideScalar(length)
      if(ray.intersectTriangle(...b,false,point)){
        const d=point.distanceTo(ray.origin)
        if(d>.002&&d<length-.002)return true
      }
    }
    return false
  }
  function report(name,x,y,z,detail){
    const id=name+'/'+Math.round(x/2)+'/'+Math.round(z/2)
    if(collisions.has(id))return
    const a=route.north.nearest(x,z), b=route.south.nearest(x,z)
    const dir=a.d<b.d?'north':'south', s=Math.min(a.d,b.d)===a.d?a.s:b.s
    const p=route[dir].at(s)
    collisions.set(id,{name,detail,x,y,z,dir,s,lat:(x-p.x)*p.rx+(z-p.z)*p.rz,height:y-p.y})
  }
  function insert(t,id,name,layer,box,land) {
    const [x0,x1,y0,y1,z0,z1]=box
    const X=Math.floor(x0/3),Z=Math.floor(z0/3)
    if(layer==='ground'){
      // Ground is loaded first. Keep its horizontal faces for vertical tests.
      const surface=t.map(p=>p.clone())
      for(let i=X;i<=Math.floor(x1/3);i++)for(let j=Z;j<=Math.floor(z1/3);j++){
        const k=key(i,j)
        if(!surfaces.has(k))surfaces.set(k,[])
        surfaces.get(k).push(surface)
      }
      // A foundation goes into soil. Keep that terrain for the base ray,
      // but never classify a sloping grid cell as a retaining wall.
      if(land||y1-y0<.4||name.endsWith('/road'))return
    }
    const item={id,name,layer,box,tri:t.map(p=>p.clone())}
    for(let i=X;i<=Math.floor(x1/3);i++)for(let j=Z;j<=Math.floor(z1/3);j++){
      const k=key(i,j)
      let list=cells.get(k)
      if(!list)cells.set(k,list=[])
      for(const other of list){
        if(id===other.id||layer===other.layer&&layer!=='trees')continue
        const [a,b,c,d,e,f]=other.box
        if(a>x1||b<x0||c>y1||d<y0||e>z1||f<z0)continue
        if(pierce(t,other.tri)||pierce(other.tri,t)){
          const {x,y,z}=point
          if(y>terrain.height(x,z)+.3)report(name+' intersects '+other.name,x,y,z)
        }
      }
      list.push(item)
    }
  }
  function base(name,x,y,z){
    const faces=surfaces.get(key(Math.floor(x/3),Math.floor(z/3)))
    if(!faces)return
    ray.origin.set(x,y+12,z)
    ray.direction.set(0,-1,0)
    let delta=Infinity
    for(const face of faces){
      if(!ray.intersectTriangle(...face,false,point))continue
      if(Math.abs(y-point.y)<Math.abs(delta))delta=y-point.y
    }
    if(!Number.isFinite(delta))delta=y-terrain.height(x,z)
    if(delta>.4||delta<-.6)report(name+(delta>0?' floating':' buried'),x,y,z,{delta,faces:faces.length})
  }
  return {insert,base,reset:()=>{cells.clear();surfaces.clear()},results:()=>[...collisions.values()]}
}
