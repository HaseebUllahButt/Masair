import { bus } from './vehicle.js';
import * as T from 'three';
import { kit, V } from './kit.js';

const warm = 0xe4dfd1, steel = 0xe1e5df, ruby = 0xc52735;
const soot = 0x867e6f, seam = 0x635f57, zinc = 0x838982;

// Retain the surveyed footprint at road level. The two branches meet only
// at the cap. The gap between them is visible along the full row of piers.
function shaft(k,x,y,z,a,h,lod,index=0,painted=false) {
  const c=Math.cos(a),s=Math.sin(a);
  const b=(u,v,w,width,height,depth,col,r=0) =>
    k.box(x+u*c+w*s,y+v,z+w*c-u*s,width,height,depth,col,r,'concrete',0,a);
  b(0,h/2,0,1.26,h,2.19,warm,lod ? 0 : .105);
  if(lod===2)return;
  // The approach from Saddar has a grey wash and dark empty sign cases.
  const grey=index<45 && h>3.5;
  b(0,.36,0,1.36,.72,2.32,grey?0x777a78:0xa09b89);
  if(grey)b(0,1.45,0,1.27,1.47,2.2,0x808383);
  for(const side of [-1,1]){
    b(0,h*.5,1.097*side,.63,h*.9,.012,soot);
    b(0,h*.49,1.106*side,.55,h*.89,.012,0xcac5b7);
    if(lod)continue;
    // Slender moulded panel, wash marks and local repainting.
    for(let j=1;j<h-1;j+=1.32)
      b(.631*side,j,0,.01,.016,1.95,0xaea99b);
    b(.633*side,.85,0,.012,.42,1.97,0x8b8878);
    const tint=[0x56816b,0x9c6451,0x57808a,0x7b8351][index%4];
    const face=(u,v)=>[x+side*(u*c+1.126*s),y+v,z+side*(1.126*c-u*s)];
    const tile=(a,b,c,d,tint)=>k.quad(face(...a),face(...b),face(...c),face(...d),tint,'concrete');
    if(!grey){
      b(.633*side,1.41,0,.009,.67,1.99,0xa19682);
      for(let j=0;j<5;j++){
        const u=-.54+j*.216,v=1.52+.44*Math.sin(index+j*37);
        tile([u,.71],[u+.216,.71],[u+.216,v+.12],[u,v],j%2?0x968c7d:0xa39a8a);
      }
    }
    if(painted && h>3.6){
      b(0,h*.55,side*1.115,1.09,h*.76,.015,0xf4e7bf);
      for(let j=0;j<7;j++){
        const v=h*(.23+j*.105);
        for(const u of [-.33,0,.33])
          tile([u-.158,v],[u,v+.19],[u+.158,v],[u,v-.19],u===0?0x206c60:j%2?0xb59040:0x408542);
      }
      for(const u of [-.38,.38]){
        b(u,2.12,1.16*side,.29,.22,.18,0x915735);
        for(let j=-1;j<=1;j++)b(u+j*.088,2.32-.04*Math.abs(j),1.2*side,.09,.24,.08,0x507635);
      }
    }else if(grey){
      b(0,1.45,side*1.117,.58,1.47,.015,0x707474);
      b(0,3,side*1.14,.86,1.63,.06,0x383d40);
      b(0,3,side*1.178,.78,1.55,.02,0x525961);
    }else if(index%3!==0 && h>3.2){
      b(0,2.04,side*1.146,.96,1.5,.018,0xe4d5af);
      b(0,2.5,side*1.164,.93,.48,.014,tint);
      for(let j=0;j<4;j++) b(0,2.1-j*.175,side*1.165,.71-j*.09,.063,.016,j%2?tint:seam);
    }
    if(!grey && !painted){
      b(.38,1.43,side*1.14,.19,.31,.012,0xc7bda3);
      b(-.14,1.34,side*1.142,.27,.12,.013,0xd9ceb6);
    }
    const X=.518*side;
    b(X,h*.5,1.091*side,.088,h,.106,zinc);
    for(let v=1.25;v<h;v+=1.84)b(X,v,1.095*side,.113,.06,.118,seam);
  }
}

// Continue the column diamonds up both arms and across the crosshead.
function paintedHead(k, matrix){
  const point=(x,y,z)=>V(x,y,z).applyMatrix4(matrix).toArray();
  function diamond(x,y,z,w,h,col){
    k.quad(point(x-w,y,z),point(x,y+h,z),point(x+w,y,z),point(x,y-h,z),col,'concrete');
  }
  for(const side of [-1,1]){
    for(const sign of [-1,1]){
      const arm=[[.29,-4.49],[.39,-4.08],[.57,-3.69],[.89,-3.34],[1.24,-3],[1.64,-2.68],[2.09,-2.41]];
      arm.forEach(([x,y],i)=>diamond(x*sign,y,side*1.085,.22,.18,i%2?0xb59336:0x217550));
    }
    for(let i=-8;i<=8;i++)
      diamond(i*.35,-1.94,side*1.225,.17,.19,i%2?0x22634b:0xa39136);
  }
}
function head(k,lod){
  const box=(x,y,w,h,d,col)=>k.box(x,y,0,w,h,d,col,0,'concrete');
  if(lod===2){
    for(const z of [-1.06,1.06])
      k.quad([-.63,-4.7,z],[.63,-4.7,z],[3.2,-1.46,z],[-3.2,-1.46,z],warm,'concrete');
    return;
  }
  box(0,-1.96,6.57,.56,2.42,warm);
  for(const side of [-1,1]){
    const rim =
      [[0,-4.71],[.63,-4.71],[.76,-4.23],[1.11,-3.65],[1.84,-2.96],[2.97,-2.23],
       [1.77,-2.23],[1.11,-2.96],[.66,-3.32],[.28,-3.5],[0,-3.54]];
    const shape = new T.Shape(rim.map(([u,v])=>new T.Vector2(u*side,v)));
    k.geo(new T.ExtrudeGeometry(shape,{depth:2.14,bevelEnabled:false}).translate(0,0,-1.07),warm,'concrete');
    box(side*2.28,-1.565,.87,.23,1.41,seam);
    box(side*2.28,-1.68,1.06,.08,1.5,soot);
    if(!lod){
      box(side*3.04,-2.17,.44,.12,2.45,soot);
      box(side*3.292,-1.84,.023,.066,2.26,soot);
    }
  }
}

export function buildPier(height=9){
  const k=kit();
  shaft(k,0,-height,0,0,height-4.7,0);
  head(k,0);
  const g=k.finish();
  g.children[0].geometry.translate(0,height,0);
  return g;
}

// Two beams below the slab. Keep the tube lights at +/-2.3 m, 1.52 m down.
const slab=[[-4.6,0],[4.6,0],[4.6,-.32],[4.41,-.41],[-4.41,-.41],[-4.6,-.32]];
const girder=[[.92,-.405],[3.71,-.405],[3.37,-.65],[3.2,-1.36],[3.08,-1.45],[1.45,-1.45],[1.32,-1.36],[1.2,-.65]];
function sweep(k,p,q,platform,lod,painted) {
  function band(section,colors) {
    for(let i=0;i<section.length;i++){
      const j=(i+1)%section.length;
      k.quad(p(...section[i]),q(...section[i]),q(...section[j]),p(...section[j]),colors[i]??warm,'concrete');
    }
  }
  if(lod===2){
    band([[-4.6,1],[4.6,1],[3.8,-1.45],[-3.8,-1.45]],[soot,warm,soot,warm]);
    return;
  }
  band(slab,[0x948f84,warm,0xbeb6a6,0xa19b90,0xbeb6a6,warm]);
  for(const side of [-1,1]){
    const mirror=a=>a.map(([x,y])=>[side*x,y]);
    band(mirror(girder),[soot,0xaaa398,warm,0xc7c2b4,0xbab6aa,soot,0x968f80,soot]);
    if(platform)continue;
    band(mirror([[4.12,0],[4.34,.63],[4.37,.99],[4.59,.99],[4.61,-.04]]),[0xbab4a8,warm,warm,0xd5d1c4,soot]);
    const stripe=(x,y,h,col)=>k.quad(p(side*x,y),q(side*x,y),q(side*x,y+h),p(side*x,y+h),col,'concrete');
    stripe(4.62,-.06,.075,soot);
    stripe(4.62,.93,.065,steel);
    if(!lod){
      stripe(4.46,1.54,.048,zinc);
      stripe(4.46,1.12,.034,zinc);
      const bars=painted?15:5;
      for(let j=0;j<bars;j++){
        const t=j/bars;
        const at=(f,y)=>p(4.46*side,y).map((v,i)=>v+(q(4.46*side,y)[i]-v)*f);
        if(painted){
          const y=j%2?1.48:1.18,end=2.66-y;
          k.quad(at(t,y),at(t+1/bars,end),at(t+1/bars,end+.043),at(t,y+.043),seam,'concrete');
        }
        k.quad(at(t,.985),at(t+.009,.985),at(t+.009,1.59),at(t,1.59),zinc,'concrete');
      }
    }
  }
}
function joints(k,at,idx) {
  for(const side of [-1,1]){
    const patch=(x,y,w,h,col,shift=0)=>{
      const a=at(side*x,y), b=at(side*x,y+h), right=[a[0]-at(0,y)[0],a[2]-at(0,y)[2]];
      const edge=(p,f)=>[p[0]+right[1]*(f+shift)/x,p[1],p[2]-right[0]*(f+shift)/x];
      k.quad(edge(a,0),edge(a,w),edge(b,w),edge(b,0),col,'concrete');
    };
    patch(3.38,-.68,.026,.28,seam);
    patch(4.619,-.315,.026,1.3,soot);
    for(let j=0;j<3;j++){
      const d=Math.sin(idx*39+j*7+side);
      patch(4.623,.97,.05+.034*d,-.79-.49*d,0x867969,j*.11);
      patch(4.626,.75,.019,-.49-.35*d,0xe2dcca,j*.11+.055);
      patch(4.621,-.31,.11+.07*d,.27+.04*d,0x867d6e,j*.16);
    }
  }
}

// The startup worker asks for each span once. Give it all three resolutions
// without advancing its sent-set three times. Standalone callers use full detail.
export function buildMetro(map,ctx){
  if(!ctx?.include)return buildLevel(map,ctx,0);
  const enabled=new Map();
  const include=(key,...a)=>{
    if(!enabled.has(key))enabled.set(key,ctx.include(key,...a));
    return enabled.get(key);
  };
  const group=new T.Group();
  group.name='metro';
  // All resolutions of a section switch at the same distance.
  const spheres=[];
  for(const lod of [0,1,2]){
    const g=buildLevel(map,{...ctx,include},lod);
    g.traverse(o=>{if(o.isMesh)o.userData.lod=lod;});
    for(const [i,section] of [...g.children].entries()){
      if(!lod){
        const bounds=new T.Box3();
        for (const mesh of section.children) {
          if (mesh.isInstancedMesh) continue;
          mesh.geometry.computeBoundingBox();
          bounds.union(mesh.geometry.boundingBox);
        }
        spheres[i]=bounds.getBoundingSphere(new T.Sphere());
      }
      for(const mesh of [...section.children]){
        if(mesh.isInstancedMesh)continue;
        mesh.geometry.boundingSphere=spheres[i];
        if (!ctx.streamBuffers) splitUpload(section,mesh);
      }
      group.add(section);
    }
  }
  return group;
}

// Each queued mesh is uploaded in one frame. Keep whole triangles together
// and remap shared vertices instead of expanding every triangle into three.
function splitUpload(section,mesh){
  const g=mesh.geometry;
  if(g.attributes.position.count*44+g.index.count*2<=315000)return;
  section.remove(mesh);
  let indices=[],vertices=[],lookup=new Map();
  function flush(){
    const packet=new T.BufferGeometry();
    for(const [key,a] of Object.entries(g.attributes)){
      const n=a.itemSize, buf=new Float32Array(n*vertices.length);
      vertices.forEach((j,i)=>{for(let k=0;k<n;k++)buf[i*n+k]=a.array[j*n+k];});
      packet.setAttribute(key,new T.BufferAttribute(buf,n));
    }
    packet.setIndex(indices);
    packet.boundingSphere=g.boundingSphere;
    const m=mesh.clone();
    m.geometry=packet;
    section.add(m);
    indices=[];vertices=[];lookup.clear();
  }
  for(let i=0;i<g.index.count;i+=3){
    if(vertices.length*44+indices.length*2>314800)flush();
    for(let j=i;j<i+3;j++){
      const v=g.index.getX(j);
      if(!lookup.has(v)){lookup.set(v,vertices.length);vertices.push(v);}
      indices.push(lookup.get(v));
    }
  }
  if(indices.length)flush();
}

function buildLevel({ track, supports, access, pierSpacing = 28, stations = [], rise = 9.9 }, ctx, lod) {
  // The map exports heights of the running surface. Sink the base into the terrain.
  const riseAt = (x, y, z) => (ctx?.terrain?.height ? Math.max(6, y - ctx.terrain.height(x, z)) : rise);
  const group = new T.Group();
  group.name = 'metro';
  let pierIndex = 0, k = kit(),
    length = 0,
    nextPier = 0,
    chunk = 0;
  const points = track.map((p) => V(...p)).filter((p, i, a) => !i || !p.equals(a[i - 1]));
  const distance = points.reduce((d, p, i) => (i ? d + p.distanceTo(points[i - 1]) : 0), 0);
  // Spread the last short remainder across the line to support both ends.
  const pitch = distance / Math.max(1, Math.round(distance / Math.max(5, pierSpacing)));
  const edges = points.map((p, i) => {
    const t = points[Math.min(points.length - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]);
    t.y = 0;
    t.normalize();
    return (x, y) => [p.x + x * t.z, p.y + y, p.z - x * t.x];
  });
  let build = true, start = 1, last = 0;
  const shams=stations.find(st=>/Shamsabad/i.test(st.name));
  const shamsabad=p=>shams && Math.hypot(p.x-shams.x,p.z-shams.z)<350;
  const heads = [];
  const outline=slab;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i],
      len = p.distanceTo(q);
    if (!len) continue;
    // Still count each skipped pier so the next span uses its own surveyed supports.
    if (i === start) build = ctx?.include?.('span_'+chunk,p.x,p.z,264) ?? true;
    if (!build) {
      length += len;
      while (nextPier < length + (i === points.length - 1 ? .001 : 0)) { pierIndex++; nextPier += pitch; }
      if (length >= (chunk + 1)*256) { chunk++; start = i+1; }
      continue;
    }
    if(i===start)last=i-1;
    if(i-last>=[1,2,7][lod] || length+len>=(chunk+1)*256 || i===points.length-1){
      sweep(
      k,
      edges[last],
      edges[i],
      stations.some((st) => Math.hypot(st.x - (p.x + q.x) / 2, st.z - (p.z + q.z) / 2) < st.length / 2),
      lod,shamsabad(p),
      );
      if(!lod) joints(k,edges[i],i);
      // The south terminal has a ribbed cantilever over the northbound lane.
      // Keep the crossing at Bank Road clear below the slab.
      if(supports && length<280){
        const extent=d=>4.6+6.6*Math.max(0,Math.min(1,(d-31)/31,(278-d)/30));
        const a=extent(length+len-points[last].distanceTo(q)),b=extent(length+len);
        const u=edges[last],v=edges[i];
        const strip=(l,r,L,R,h,col)=>k.quad(u(l,h),v(L,h),v(R,h),u(r,h),col,'concrete');
        strip(-4.6,a,-4.6,b,-1.46,0xcfc8b8);
        if(lod<2)strip(4.6,a,4.6,b,-.19,0xb9b2a1);
        for(const side of [-1,1]){
          const x=side<0?-4.6:a,y=side<0?-4.6:b;
          k.quad(u(x,-1.46),v(y,-1.46),v(y,-.19),u(x,-.19),warm,'concrete');
        }
        if(!lod){
          for(let j=1;j<14;j++){
            const x=(a+4.6)*j/14-4.6,y=(b+4.6)*j/14-4.6;
            strip(x,x+.055,y,y+.055,-1.475,0x655e53);
            strip(x+.055,x+.093,y+.055,y+.093,-1.475,0xf0e8d7);
          }
          const cross=(x,y)=>u(x,-1.48).map((c,n)=>c+.009*(v(y,-1.48)[n]-c));
          k.quad(u(-4.6,-1.48),cross(-4.6,-4.6),cross(a,b),u(a,-1.48),soot,'concrete');
        }
      }
      last=i;
    }
    if (i === 1 || i === points.length - 1) {
      const caps = [];
      if (i === 1) caps.push(edges[0]);
      if (i === points.length - 1) caps.push(edges[i]);
      for (const at of caps)
        for (let j = 1; j < outline.length - 1; j++) {
          const a = at(...outline[0]),
            b = at(...outline[j]),
            c = at(...outline[j + 1]);
          k.quad(a, b, c, c, warm, 'concrete');
        }
    }
    while (nextPier < length + len + (i === points.length - 1 ? 0.001 : 0)) {
      const { x, y, z } = p.clone().lerp(q, (nextPier - length) / len);
      const angle = Math.atan2(q.x - p.x, q.z - p.z);
      const [along,...legs] = supports?.[pierIndex++] ?? [0,0];
      const xx = x + along * Math.sin(angle), zz = z + along * Math.cos(angle);
      const top = y + along * (q.y-p.y)/len;
      if (supports && pierIndex>=3 && pierIndex<=10 && legs.length===1){
        const c=Math.cos(angle),s=Math.sin(angle),offset=legs[0];
        const px=xx+offset*c,pz=zz-offset*s,h=riseAt(px,top,pz)+.55;
        shaft(k,px,top-h,pz,angle,h-4.7,lod,pierIndex,shamsabad(p));
        const beam=(x,y,w,height,d,col)=>k.box(xx+x*c,top+y,zz-x*s,w,height,d,col,0,'concrete',0,angle);
        beam(3.3,-2.03,15.55,1.14,2.34,warm);
        if(lod===2)beam(offset,-3.65,2.4,2.12,2.16,warm);
        else{
          const shape=new T.Shape([[-.63,-4.71],[.63,-4.71],[.84,-3.95],[1.45,-3.19],[2.72,-2.59],[-2.72,-2.59],[-1.45,-3.19],[-.84,-3.95]].map(([x,y])=>new T.Vector2(x,y)));
          k.geo(new T.ExtrudeGeometry(shape,{depth:2.16,bevelEnabled:false}).translate(0,0,-1.08).rotateY(angle).translate(px,top,pz),warm,'concrete');
          beam(3.3,-1.58,15.62,.21,2.48,seam);
          if(!lod)for(let j=-3;j<=10;j++){
            const t=.5+.46*Math.sin(j*53+pierIndex);
            beam(j,-1.69-t*.4,.03+t*.13,.8*t,2.36,j%3?0xa59b87:0x766e60);
          }
        }
      } else if (legs.length === 1 && Math.abs(legs[0]) <= 1.5) {
        const px=xx+legs[0]*Math.cos(angle), pz=zz-legs[0]*Math.sin(angle);
        const h = riseAt(px, top, pz) + 0.55;
        shaft(k,px,top-h,pz,angle,h-4.7,lod,pierIndex,shamsabad(p));
        const matrix=new T.Matrix4().makeRotationY(angle).setPosition(px,top,pz);
        heads.push(matrix);
        if(!lod && shamsabad(p))paintedHead(k,matrix);
      } else {
        const span = stations.some(st=>Math.hypot(xx-st.x,zz-st.z)<50) ? 7 : 2.7;
        const lo = Math.min(-span,...legs)-.85, hi = Math.max(span,...legs)+.85;
        const beam = (offset,y,w,h,d) => {
          if(lod!==2)return k.box(xx+offset*Math.cos(angle),y,zz-offset*Math.sin(angle),w,h,d,warm,0,'concrete',0,angle);
          const v=(u,v,t)=>[xx+(offset+u)*Math.cos(angle)+t*Math.sin(angle),y+v,zz-(offset+u)*Math.sin(angle)+t*Math.cos(angle)];
          for(const sign of [-1,1]){
            k.quad(v(-w/2,-h/2,sign*d/2),v(w/2,-h/2,sign*d/2),v(w/2,h/2,sign*d/2),v(-w/2,h/2,sign*d/2),warm,'concrete');
            k.quad(v(sign*w/2,-h/2,-d/2),v(sign*w/2,-h/2,d/2),v(sign*w/2,h/2,d/2),v(sign*w/2,h/2,-d/2),warm,'concrete');
          }
        };
        beam((lo+hi)/2,top-2.46,hi-lo,1.98,2.1);
        if(!lod){
          beam((lo+hi)/2,top-1.67,hi-lo+.16,.18,2.25);
          for(let t=lo+1;t<hi;t+=2.6){
            for(const side of [-1,1]){
              k.box(xx+t*Math.cos(angle)+side*1.057*Math.sin(angle),top-2.45,
                zz-t*Math.sin(angle)+side*1.057*Math.cos(angle),.038,1.9,.02,soot,0,'concrete',0,angle);
            }
          }
        }
        for(const t of legs) {
          const base = top-riseAt(xx+t*Math.cos(angle),top,zz-t*Math.sin(angle))-.45;
          beam(t,(base+top-3.35)/2,1.72,top-3.35-base,1.95);
          if(lod<2)beam(t,top-3.62,2.3,.52,2.05);
        }
      }
      if (!lod && !stations.some((st) => Math.hypot(st.x - x, st.z - z) < st.length / 2 + 3)) {
        const px = x + 4.54 * Math.cos(angle),
          pz = z - 4.54 * Math.sin(angle);
        const arm = (t) => [px - t * Math.cos(angle), y + 7.2 + t * 0.46, pz + t * Math.sin(angle)];
        k.rod([px, y + 0.95, pz], [px, y + 7.74, pz], 0.087, steel, 7, 'concrete', 0.047);
        k.rod(arm(0), arm(1.25), 0.034, steel, 6, 'concrete');
        k.rod(arm(1.25), arm(1.76), 0.089, steel, 6, 'concrete');
        k.rod([px, y + 5.56, pz], arm(0.95), 0.022, steel, 5, 'concrete');
      }
      nextPier += pitch;
    }
    length += len;
    if (length >= (chunk + 1) * 256 || i === points.length - 1) {
      const g = k.finish();
      if(heads.length){
        const template=kit();
        head(template,lod);
        const m=template.finish().children[0];
        const instances=new T.InstancedMesh(m.geometry,m.material,heads.length);
        instances.name='concrete';
        instances.castShadow=instances.receiveShadow=true;
        heads.forEach((mat,i)=>instances.setMatrixAt(i,mat));
        if (ctx?.include)g.add(instances);
        else {
          const combined=kit();
          for(const matrix of heads){
            const geometry=m.geometry.clone().applyMatrix4(matrix);
            combined.geo(geometry,geometry.attributes.color,'concrete');
          }
          combined.finish(g);
        }
        heads.length=0;
      }
      g.name = 'span_' + chunk++; start = i+1;
      group.add(g);
    }
  }
  for (const [i,{ x, y, z, heading, name, length }] of stations.entries()) {
    if (ctx?.include && !ctx.include('station_'+i,x,z,90)) continue;
    const g = buildStation(
      length || 62,
      name.replace(/^Metro (Bus )?(Terminal|station) (\- )?| Metro Bus Stop$/i, ''),
      false,
      riseAt(x, y, z),
      access?.[i]?.map(([u,v,w])=>{
        const a=Math.PI-heading, end=v+(w<2?17:26);
        const heightAt = d => riseAt(x+u*Math.cos(a)+d*Math.sin(a),y,z-u*Math.sin(a)+d*Math.cos(a));
        return [u,v,w,heightAt(end),heightAt(v)];
      }),lod,
    );
    g.position.set(x, y - 9, z);
    g.rotation.y = Math.PI - heading;
    group.add(g);
  }
  return group;
}

// Raised letters facing Bank Road. Coordinates run left to right across the sign.
function saddarLetters(k) {
  const A=[[0,0],[.36,1],[.68,1],[1.04,0],[.76,0],[.69,.22],[.35,.22],[.28,0]];
  const D=[[0,0],[0,1],[.53,1],[.8,.92],[.94,.71],[.94,.29],[.8,.08],[.53,0]];
  const hole=[[.27,.24],[.27,.76],[.49,.76],[.64,.68],[.68,.5],[.64,.32],[.49,.24]];
  const red=0xce253b;
  const letters=[
    [0x238765,[[0,0],[0,1],[.26,1],[.26,0]]],
    [red,[[.6,0],[.06,.51],[0,.73],[.08,.93],[.25,1],[.44,.99],[.6,.85],[.76,.99],[.95,1],[1.12,.93],[1.2,.73],[1.14,.51]]],
    [steel,[[.05,.17],[.2,.33],[.42,.22],[.61,.23],[.63,.34],[.16,.48],[.04,.62],[.04,.81],[.18,.96],[.51,1],[.84,.9],[.73,.7],[.48,.79],[.29,.76],[.31,.67],[.76,.54],[.9,.4],[.9,.2],[.75,.04],[.39,0],[.18,.04]]],
    [0xffda52,A,[[.42,.42],[.52,.76],[.62,.42]]],
    [red,D,hole],[0x42a6dc,D,hole],[steel,A,[[.42,.42],[.52,.76],[.62,.42]]],
    [0xe75d37,[[0,0],[0,1],[.64,1],[.86,.9],[.91,.65],[.84,.49],[.68,.39],[.98,0],[.64,0],[.4,.35],[.27,.35],[.27,0]],
      [[.27,.56],[.27,.78],[.56,.78],[.64,.71],[.61,.6],[.56,.56]]]
  ];
  for(const y of [8.47,8.94,9.41])k.box(7.96,y,-24, .14,.08,10.7,seam);
  let z=-19;
  const path=a=>a.map(([x,y])=>new T.Vector2(x*1.17,y*1.29));
  for(const [color,outline,cut] of letters){
    const shape=new T.Shape(path(outline));
    if(cut)shape.holes.push(new T.Path(path(cut)));
    const letter=new T.ExtrudeGeometry(shape,{depth:.125,bevelEnabled:false});
    k.geo(letter.rotateY(Math.PI/2).translate(8,8.31,z),color);
    z-=Math.max(...outline.map(p=>p[0]))*1.17+.19;
  }
}

export function buildStation(length=62,name='Saddar',includeDeck=true,rise=9,access,lod=0){
  const k=kit(),{box,rod,quad,sign}=k;
  const n=[36,18,10][lod], step=length/n, saddar=/Saddar/i.test(name);
  const roof=z=>saddar ? 14.85+1.65*Math.cos(Math.PI*2*z/length) :
    16.45-2.85*Math.cos(2.85*Math.PI*(z/length-.015))-2*z/length;
  const C='concrete', sixth=/Sixth Road/i.test(name), G=sixth?'glass':'stationGlass';
  const edge=sixth?0x930f29:ruby;
  if(saddar && access && !lod)saddarLetters(k);
  if(includeDeck)box(0,8.275,0,8.38,1.45,length,warm,0,C);
  if(lod===0){
    const parked=bus(true).children[0];
    k.geo(parked.geometry.translate(2.3,9,0),parked.geometry.attributes.color);
  }
  for(const s of [-1,1]){
    box(6*s,9,0,3.65,1.05,length,warm,0,C);
    if(lod<2)box(6*s,9.56,0,3.64,.07,length,0xbfa986);
    if(!lod){
      box(4.56*s,9.605,0,.24,.018,length,0xf0bb41);
      box(s*7.86,9.03,0,.08,.14,length,soot);
      for(let z=-length/2+1.8;z<length/2;z+=5.5){
        box(s*6.12,8.19,z,3.56,.59,.49,warm,0,C);
        box(s*7.83,8.94,z,.05,.89,.045,soot);
      }
    }
    if(sixth && lod<2){
      const z=s*length/2,h=roof(z);
      quad([-7.64,9.54,z],[7.64,9.54,z],[7.64,h-.28,z],[-7.64,h-.28,z],0x386071,'glass');
      box(0,h-.34,z,16.16,.68,.15,edge);
    }
    const entrance=access?.find(([u])=>Math.sign(u)===s);
    const [offset,z0,width,riseHere,landingRise]=entrance??[s*9.6,-length/2+3,2,rise];
    for(let i=0;i<n;i++){
      const z=i*step-length/2,end=z+step,h=roof(z),j=roof(end);
      const face=(x,y,b,u,v,col,key)=>quad([x*s,y,z],[x*s,b,end],[x*s,v,end],[x*s,u,z],col,key);
      if(!entrance||Math.abs(z+step/2-z0)>step*.8)
        face(7.64,9.54,9.54,h,j,lod===2?0x415b68:sixth?0x386071:0x1e4053,lod===2?'body':G);
      // Fold the outer lip down over the beam ends. The face slopes away
      // from the low sun, which otherwise puts a gold reflection on each bay.
      if(sixth)quad([s*8.04,h-.74,z],[s*8.04,j-.74,end],[s*8.42,j,end],[s*8.42,h,z],edge);
      else face(8,h-.68,j-.68,h,j,0xd92b34);
      if(!lod && !saddar && !sixth){
        // Recessed dark glass above eye level. Leave a clear band round the bus.
        face(7.56,12.85,12.85,h-.45,j-.45,0x15333d,G);
        face(8.01,h-.68,j-.68,h-.58,j-.58,0x76242c);
      }
      const e=sixth?8.42:8;
      quad([0,h,z],[s*e,h,z],[s*e,j,end],[0,j,end],edge);
      if(sixth && lod<2)quad([s*7.6,h-.74,z],[s*8.04,h-.74,z],[s*8.04,j-.74,end],[s*7.6,j-.74,end],edge);
      if(lod===2)continue;
      quad([0,h-.26,z],[s*8,h-.26,z],[s*8,j-.26,end],[0,j-.26,end],0xccc8c0);
      face(7.68,9.52,9.52,10.14,10.14,steel);
      face(7.69,11.81,11.81,11.88,11.88,steel);
      face(7.71,h-.87,j-.87,h-.74,j-.74,steel);
      box(s*7.65,(h+9.45)/2,z,.144,h-9.45,.14,steel);
      if(i%3===0){
        box(5.2*s,(h+9.48)/2,z,.24,h-9.48,.24,steel);
        box(s*4,h-.2,z,8,.22,.19,steel);
      }
      // Straight white portals stand proud of the valley in the red roof.
      if(!saddar && Math.abs(z)<length*.18 && (lod || i%2===0)){
        const top=20.1;
        box(s*5.2,(top+h)/2,z,.27,top-h+.17,.25,steel);
        box(s*2.66,top,z,5.58,.24,.26,steel);
        if(z<length*.18-step*(lod?1:2))box(s*5.2,top-.85,z+step*(lod?.5:1),.2,.2,step*(lod?1:2),steel);
      }
      if(lod)continue;
      face(4.35,9.6,9.6,11,11,0x517482,G);
      face(7.68,13.1,13.1,13.18,13.18,steel);
      box(4.35*s,10.27,z,.08,1.4,.08,steel);
      rod([s*7.56,12.1,z],[s*7.56,j-.43,end],.066,steel,4);
      if(i%3===0 && (saddar || Math.abs(z)>=length*.18)){
        box(5.2*s,h+.37,z,.22,1.29,.22,steel);
        box(4*s,h+.93,z,8,.19,.21,steel);
        rod([s*5.2,h+.85,z],[s*7.91,h-.07,z],.056,steel,4);
      }
    }
    if(lod<2)sign(s*7.86,12.72,0,8,1.36,name,'میٹرو بس','#b42430',s*Math.PI/2);
    if(access&&!entrance)continue;
    const size=Math.abs(offset)+width-7.7, center=(offset+s*(width-7.7))/2;
    box(center,9.3,z0,size,.56,3,0xd3cdbe,0,C);
    const foot=9-(landingRise??rise)-.4;
    if(landingRise)box(offset,(9.05+foot)/2,z0,1.2,9.05-foot,1.4,warm,0,C);
    if(lod===2)continue;
    // The lift fits the existing landing support. Do not move its footprint.
    if(landingRise){
      const tower=saddar?12.75:17.5;
      box(offset,(foot+tower)/2,z0,1.21,tower-foot,1.42,saddar?ruby:steel);
      box(offset,tower,z0,1.56,.34,1.74,ruby);
      for(const t of [-1,1]){
        box(offset,(foot+tower-.2)/2,z0+t*.72,1.04,tower-.2-foot,.025,0x42606c);
        if(!lod)for(let y=foot+1;y<tower-.2;y+=1.32)box(offset,y,z0+t*.74,1.17,.058,.04,steel);
      }
    }
    if(!lod){
      box(center,12.53,z0,size,.22,3.24,saddar?ruby:steel);
      for(const side of [-1,1]){
        const z=z0+side*1.46;
        box(center,12.04,z,size,.89,.14,saddar?ruby:steel);
        const count=Math.ceil(size/2.3);
        for(let i=0;i<count;i++){
          const a=s*(7.7+size*i/count),b=a+s*size/count;
          rod([a,9.56,z],[b,11.63,z],.063,steel,4);
          rod([a,11.63,z],[b,9.56,z],.063,steel,4);
        }
      }
    }
    const run=width<2?15.5:24.5,end=z0+1.5+run,floor=9-riseHere;
    for(const dx of width<2?[0]:[-.84,.84]){
      const x=offset+dx*s, escalator=dx>0;
      const count=lod?1:Math.ceil((riseHere+.6)/.2);
      for(let i=0;i<count;i++){
        const z=end-i*run/count,y=floor+i*(9.6-floor)/count;
        const next=z-run/count,up=y+(9.6-floor)/count;
        const band=(a,h,b,g,col)=>quad([x-.77,h,a],[x+.77,h,a],[x+.77,g,b],[x-.77,g,b],col);
        if(lod)band(z,y,next,up,zinc);
        else{
          band(z,y,z,up,escalator?seam:soot);
          band(z,up,next,up,escalator?zinc:warm);
        }
      }
      for(const side of [-1,1]){
        const u=x+side*.78;
        rod([u,floor+1,end],[u,10.6,z0+1.5],escalator?.075:.05,escalator?seam:steel,5);
        quad([u,floor-.24,end],[u,9.36,z0+1.5],[u,10.59,z0+1.5],[u,floor+1,end],0x829fa5,G);
        if(!lod)rod([u,floor-.2,end],[u,9.4,z0+1.5],.125,steel,5);
      }
      quad([x-.8,floor-.21,end],[x+.8,floor-.21,end],[x+.8,9.39,z0+1.5],[x-.8,9.39,z0+1.5],steel);
    }
    if(!access)for(let z=-length/2+3;z<length/2;z+=17)
      box(6.3*s,4+(9-rise)*.5,z,1.65,rise+.05,1.75,warm,0,C);
  }
  return k.finish();
}
