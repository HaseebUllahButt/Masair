import { warisEntrance } from './waris.js';
import { footAt } from '../landmarks/underpass/shell.js';
import { bus } from './vehicle.js';
import * as T from 'three';
import { kit, V, registerStationLamps } from './kit.js';

const warm = 0xe4dfd1, steel = 0xe1e5df, ruby = 0xc52735;
const soot = 0x867e6f, seam = 0x635f57, zinc = 0x838982;

// The concrete texture and the shade below the deck reduce the sunlit values.
// Keep some blue in the grey wash under the warm evening sun.
const greyCast = new T.Color(0xcbd1d3);
const creamCast = new T.Color(0xffedc7).multiplyScalar(1.52);
const whiteCast = new T.Color(0xfffffc).multiplyScalar(1.74);
const pierCast = (index,style) => index<42 ? greyCast : style==='vine' ? whiteCast : creamCast;

// Retain the surveyed footprint at road level. The two branches meet only
// at the cap. The gap between them is visible along the full row of piers.
function shaft(k,x,y,z,a,h,lod,index=0,style='plain') {
  const c=Math.cos(a),s=Math.sin(a);
  const b=(u,v,w,width,height,depth,col,r=0) =>
    k.box(x+u*c+w*s,y+v,z+w*c-u*s,width,height,depth,col,r,'concrete',0,a);
  const cast=pierCast(index,style);
  if(lod)b(0,h/2,0,1.26,h,2.19,cast);
  else {
    // Bevel only the vertical corners. A bevel across the top reads as a joint.
    const plan=[[-.63,-1.04],[-.575,-1.095],[.575,-1.095],[.63,-1.04],
      [.63,1.04],[.575,1.095],[-.575,1.095],[-.63,1.04]];
    const outline=new T.Shape(plan.map(([u,v])=>new T.Vector2(u,v)));
    const g=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false});
    k.geo(g.rotateX(-Math.PI/2).rotateY(a).translate(x,y,z),cast,'concrete');
  }
  if(lod===2)return;
  // The approach from Saddar has a grey wash and dark empty sign cases.
  const grey=cast===greyCast;
  const wash=grey?0x646970:cast;
  b(0,.36,0,1.36,.72,2.32,wash);
  if(grey)b(0,1.86,0,1.27,2.28,2.2,wash);
  for(const side of [-1,1]){
    // Raised moulding casts a reveal around the inset arch on each face.
    if(h>1.2){
      const n=lod?4:8, crown=h-.46;
      const arch=(i,r,d)=>{
        const t=Math.PI*Math.max(0,Math.min(n,i))/n;
        const u=-r*Math.cos(t),v=i<0||i>n ? .72 : crown+r*Math.sin(t);
        return [x+u*c+side*d*s,y+v,z-u*s+side*d*c];
      };
      for(let i=-1;i<=n;i++){
        const A=arch(i,.345,1.15),B=arch(i+1,.345,1.15);
        k.quad(arch(i,.345,1.095),arch(i+1,.345,1.095),B,A,seam,'concrete');
        k.quad(A,B,arch(i+1,.405,1.15),arch(i,.405,1.15),grey&&(i<0||i===n)?0x939390:cast,'concrete');
        if(!lod)k.quad(arch(i,.405,1.15),arch(i+1,.405,1.15),arch(i+1,.405,1.085),arch(i,.405,1.085),0xbcb7ab,'concrete');
      }
    }
    if(lod)continue;
    const face=([u,v])=>[x+side*(u*c+1.101*s),y+v,z+side*(1.101*c-u*s)];
    const draw=(a,b,c,d,tint)=>k.quad(face(a),face(b),face(c),face(d),tint,'concrete');
    if(grey){
      b(0,1.86,side*1.117,.67,2.28,.015,0x595e63);
      b(0,2.95,side*1.18,.86,1.63,.06,0x383d40);
      b(0,2.95,side*1.218,.78,1.55,.02,0x525961);
    }else if(style==='weave'){
      // Faded diagonal strokes confined to the recessed panel.
      for(let v=.75;v<h-1.14;v+=.34)for(const dir of [-1,1]){
        const l=.337*dir;
        draw([-l,v],[l,v+.63],[l,v+.65],[-l,v+.02],0xc2b89e);
      }
    }else if(style==='vine'){
      for(const sign of [-1,1]){
        for(let i=0;i<4;i++){
          const v=.75+.36*i,x=.14*sign;
          draw([x-.014,v],[x+.014,v],[x+.014,v+.36],[x-.014,v+.36],leafGreen);
          leaf(draw,x,v,sign*.185,.29,.064,olive);
          leaf(draw,x,v+.13,-sign*.127,.24,.048,leafGreen);
        }
        for(let j=0;j<3;j++)
          leaf(draw,0,h-1.05,sign*(.06+.1*j),.4-.095*j,.042,leafGreen);
      }
    }
    const X=.518*side;
    b(X,h*.5,1.091*side,.088,h,.106,zinc);
    for(let v=1.25;v<h;v+=1.84)b(X,v,1.095*side,.113,.06,.118,seam);
  }
}

// Map Z limits follow individual supports. The busway turns west at Faizabad.
// Later film takes precedence over the 2024 sponsorship paint.
function finishAt(x,z){
  if(z<-600 && z>-1190 || z<-5430 && z>-6050)return 'weave';
  if(z<-2390 && z>-2650)return 'trim';
  if(x>1500 && (z<-5780 && z>-5965 || z<-6060 && z>-6460))return 'vine';
  return 'plain';
}

const leafGreen=0x446c41, olive=0x85994e;
function leaf(draw,x,y,u,v,w,col){
  const r=w/Math.hypot(u,v);
  draw([x,y],[x+u*.36-v*r,y+v*.36+u*r],[x+u,y+v],[x+u*.65+v*r,y+v*.65-u*r],col);
}

// Draw on the solid web below the opening. The sign and its strokes share
// the concrete batch. Coordinates are measured on the face of the Y.
function paintedHead(k,matrix,style){
  for(const side of [-1,1]){
    const point=([x,y],d)=>V(side*x,y,side*d).applyMatrix4(matrix).toArray();
    const draw=(a,b,c,d,col,depth=1.076)=>k.quad(point(a,depth),point(b,depth),point(c,depth),point(d,depth),col,'concrete');
    const arm=[[.34,-4.44],[.41,-4.03],[.52,-3.68],[.77,-3.39],[1.07,-3.1],[1.44,-2.78],[1.83,-2.48],[2.26,-2.18]];
    for(const sign of [-1,1]){
      for(let i=1;i<arm.length;i++){
        const [x,y]=arm[i-1],[u,v]=arm[i],w=style==='trim' ? .045:.019;
        draw([x*sign-w,y],[x*sign+w,y],[u*sign+w,v],[u*sign-w,v],style==='trim'?0x90a480:leafGreen);
        if(style!=='vine')continue;
        leaf(draw,x*sign,y,sign*.23,.04,.065,leafGreen);
        leaf(draw,x*sign,y,sign*.105,.226,.063,olive);
      }
    }
    if(style!=='vine')continue;
    draw([-.59,-4.49],[.59,-4.49],[.59,-4.18],[-.59,-4.18],0x496c37,1.082);
    // Compact hand lettering. Each digit gives a point on a 3 by 3 grid.
    const letters=['61 18 35','206854','2068 34','6082','2068','047 24','025368','147'];
    letters.forEach((glyph,j)=>{
      const xy=n=>[-.524+j*.135+(n%3)*.048,-4.24-Math.floor(n/3)*.092];
      for(const stroke of glyph.split(' '))for(let i=1;i<stroke.length;i++){
        const [x,y]=xy(stroke[i-1]),[u,v]=xy(stroke[i]),r=.012/Math.hypot(u-x,v-y);
        const dx=(v-y)*r,dy=(x-u)*r;
        draw([x-dx,y-dy],[u-dx,v-dy],[u+dx,v+dy],[x+dx,y+dy],0xf2edcf,1.088);
      }
    });
  }
}
// The kit shades vertices below 42 cm. A head is built below local zero
// before it is placed overhead. Undo that factor only on its cast faces.
const elevated=new Map([greyCast,creamCast,whiteCast].map(c=>[c,c.clone().multiplyScalar(1/.76)]));
function head(k,lod,cast=greyCast){
  const base=elevated.get(cast);
  const box=(x,y,w,h,d,col)=>k.box(x,y,0,w,h,d,col,0,'concrete');
  if(lod===2){
    for(const z of [-1.06,1.06])
      k.quad([-.63,-4.7,z],[.63,-4.7,z],[3.2,-1.46,z],[-3.2,-1.46,z],base,'concrete');
    return;
  }
  box(0,-1.805,6.24,.25,2.14,base);
  for(const side of [-1,1]){
    const rim =
      [[0,-4.7],[.63,-4.7],[.67,-4.36],[.78,-4.02],[.96,-3.66],
       [1.21,-3.32],[1.54,-2.98],[1.94,-2.66],[2.44,-2.33],[3.12,-1.93],
       [1.96,-1.93],[1.47,-2.53],[.94,-3.04],[.48,-3.37],[.24,-3.47],[0,-3.5]];
    const shape = new T.Shape(rim.map(([u,v])=>new T.Vector2(u*side,v)));
    k.geo(new T.ExtrudeGeometry(shape,{depth:2.14,bevelEnabled:false}).translate(0,0,-1.07),base,'concrete');
    box(side*2.28,-1.565,.87,.23,1.41,seam);
    box(side*2.28,-1.68,1.06,.08,1.5,soot);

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
const girder=[[.68,-.41],[4.41,-.41],[3.77,-.69],[3.16,-1.36],[3.04,-1.45],[1.42,-1.45],[1.3,-1.36],[1.04,-.67]];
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
    if(!lod){
      for(const x of [1.57,2.24,2.92])
        k.quad(p(side*x,-1.456),q(side*x,-1.456),q(side*(x+.033),-1.456),p(side*(x+.033),-1.456),seam,'concrete');
    }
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
    patch(3.78,-.68,.026,.28,seam);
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
  if(!ctx)return buildLevel(map,ctx,0); // The viewer recentres its sample after construction.
  // The picture tool loads the whole route without the worker. Apply the
  // same detail levels as the worker for the selected picture quality.
  if(!ctx.include && ctx.compactMetro != null)ctx={...ctx,include:()=>true,compact:ctx.compactMetro,streamBuffers:true};
  if(!ctx.include)return freezeMetro(buildLevel(map,ctx,0),ctx);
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
  return freezeMetro(group,ctx);
}

function freezeMetro(group,ctx){
  group.updateMatrixWorld(true);
  group.traverse(o=>{
    o.matrixAutoUpdate=false;
    o.matrixWorldAutoUpdate=false;
    if(o.isMesh)registerStationLamps(ctx,o);
  });
  return group;
}

// Each queued mesh is uploaded in one frame. Keep whole triangles together
// and remap shared vertices instead of expanding every triangle into three.
function splitUpload(section,mesh){
  const g=mesh.geometry;
  if(mesh.name==='body'||mesh.name==='glass'||mesh.name==='stationGlass'||mesh.name==='tintedStationGlass')g.deleteAttribute('uv');
  const stride=Object.values(g.attributes).reduce((n,a)=>n+a.itemSize*a.array.BYTES_PER_ELEMENT,0);
  if(g.attributes.position.count*stride+g.index.count*2<=315000)return;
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
    if(vertices.length*stride+indices.length*2>314800)flush();
    for(let j=i;j<i+3;j++){
      const v=g.index.getX(j);
      if(!lookup.has(v)){lookup.set(v,vertices.length);vertices.push(v);}
      indices.push(lookup.get(v));
    }
  }
  if(indices.length)flush();
}

function buildLevel({ track, supports, zones, access, pierSpacing = 28, stations = [], rise = 9.9 }, ctx, lod) {
  // The map exports heights of the running surface. Sink the base into the terrain.
  const riseAt = (x, y, z) => (ctx?.terrain?.height ? Math.max(6, y - footAt(x, z, ctx.terrain.height(x, z))) : rise);
  const group = new T.Group();
  group.name = 'metro';
  const beams=zones?.filter(z=>z.kind==="beam");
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
  // Short spans let phones drop the detailed bottom soon after passing it.
  // At Chandni Chowk the flyover runs beside the Metro. Shorter
  // sections let the camera skip the far end of a partly visible span.
  let spanLength, end = 0;
  let build = true, start = 1, last = 0;
  const shams=stations.find(st=>/Shamsabad/i.test(st.name));
  const shamsabad=p=>shams && Math.hypot(p.x-shams.x,p.z-shams.z)<350;
  const heads = [];
  let headCast;
  const outline=slab;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i],
      len = p.distanceTo(q);
    if (!len) continue;
    // Still count each skipped pier so the next span uses its own surveyed supports.
    if (i === start) {
      spanLength = ctx?.compact ? 96 : ctx?.include && p.z < -2700 && p.z > -4100 ? 128 : 256;
      end += spanLength;
      build = ctx?.include?.('span_'+chunk,p.x,p.z,spanLength+8) ?? true;
    }
    if (!build) {
      length += len;
      while (nextPier < length + (i === points.length - 1 ? .001 : 0)) { pierIndex++; nextPier += pitch; }
      if (length >= end) { chunk++; start = i+1; }
      continue;
    }
    if(i===start)last=i-1;
    if(i-last>=[1,2,7][lod] || length+len>=end || i===points.length-1){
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
      const finish=finishAt(xx,zz), cast=pierCast(pierIndex,finish);
      // At several stations the median runs beside the deck. The single shaft
      // flares into a long eastern arm and a short outer lip.
      const offsetArm=legs[0]>0 && (pierIndex>=36 && pierIndex<=41 || beams?.[pierIndex-1]?.arm);
      if (supports && (offsetArm || pierIndex>=3 && pierIndex<=10) && legs.length===1){
        if(pierIndex===10)saddarStair(k,lod);
        const c=Math.cos(angle),s=Math.sin(angle),offset=legs[0];
        const px=xx+offset*c,pz=zz-offset*s,h=riseAt(px,top,pz)+.55;
        // Waris has a plain cast shaft under the flared head.
        if(pierIndex>=124&&pierIndex<=129&&lod<2)
          k.rod([px,top-h,pz],[px,top-4.69,pz],.65,greyCast,lod?8:16,'concrete');
        else shaft(k,px,top-h,pz,angle,h-4.7,lod,pierIndex,finish);
        const beam=(x,y,w,height,d,col)=>k.box(xx+x*c,top+y,zz-x*s,w,height,d,col,0,'concrete',0,angle);
        // Broad terminal deck. The flare meets a shallow rib, not a deep crosshead.
        const right=offsetArm ? offset+1.8 : 4.6+6.6*Math.max(0,Math.min(1,(nextPier+along-31)/31,(278-nextPier-along)/30));
        beam((right-4.6)/2,-1.69,right+4.6,.46,2.18,cast);
        if(lod===2)beam(offset,-3.31,2.4,2.78,2.16,cast);
        else{
          const rim=[[.63,-4.7],[.68,-4.24],[.83,-3.78],[1.08,-3.32],
            [1.45,-2.87],[1.93,-2.48],[2.56,-2.15],[3.24,-1.92]];
          const outer=offsetArm ? rim.map(([x,y])=>[.63+(x-.63)*.44,y]) : rim;
          const inner=offsetArm ? rim.map(([x,y])=>[.63+(x-.63)*Math.max(1.65,offset*.29),y]) : rim;
          const shape=new T.Shape([...outer,...inner.slice().reverse().map(([x,y])=>[-x,y])].map(([x,y])=>new T.Vector2(x,y)));
          k.geo(new T.ExtrudeGeometry(shape,{depth:2.16,bevelEnabled:false}).translate(0,0,-1.08).rotateY(angle).translate(px,top,pz),cast,'concrete');
          beam((right-4.6)/2,-1.54,right+4.61,.09,2.21,seam);
        }
      } else if (legs.length === 1 && Math.abs(legs[0]) <= 1.5) {
        const px=xx+legs[0]*Math.cos(angle), pz=zz-legs[0]*Math.sin(angle);
        const h = riseAt(px, top, pz) + 0.55;
        shaft(k,px,top-h,pz,angle,h-4.7,lod,pierIndex,finish);
        const matrix=new T.Matrix4().makeRotationY(angle).setPosition(px,top,pz);
        // Keep one instanced mesh per span. At a paint boundary bake the
        // differently coloured heads into the existing concrete mesh.
        if(!heads.length)headCast=cast;
        if(cast===headCast)heads.push(matrix);
        else {
          const part=kit();
          head(part,lod,cast);
          const g=part.finish().children[0].geometry.applyMatrix4(matrix);
          k.geo(g,g.attributes.color,'concrete');
        }
        if(!lod && (finish==='vine'||finish==='trim'))paintedHead(k,matrix,finish);
      } else {
        const span = stations.some(st=>Math.hypot(xx-st.x,zz-st.z)<50) ? 7 : 2.7;
        const lo = Math.min(-span,...legs)-.85, hi = Math.max(span,...legs)+.85;
        const beam = (offset,y,w,h,d) => {
          if(lod!==2)return k.box(xx+offset*Math.cos(angle),y,zz-offset*Math.sin(angle),w,h,d,cast,0,'concrete',0,angle);
          const v=(u,v,t)=>[xx+(offset+u)*Math.cos(angle)+t*Math.sin(angle),y+v,zz-(offset+u)*Math.sin(angle)+t*Math.cos(angle)];
          for(const sign of [-1,1]){
            k.quad(v(-w/2,-h/2,sign*d/2),v(w/2,-h/2,sign*d/2),v(w/2,h/2,sign*d/2),v(-w/2,h/2,sign*d/2),cast,'concrete');
            k.quad(v(sign*w/2,-h/2,-d/2),v(sign*w/2,-h/2,d/2),v(sign*w/2,h/2,d/2),v(sign*w/2,h/2,-d/2),cast,'concrete');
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
    if (length >= end || i === points.length - 1) {
      const g = k.finish();
      if(heads.length){
        const template=kit();
        head(template,lod,headCast);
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
      access?.[i]?.map(([u,v,w,run,offset])=>{
        const a=Math.PI-heading, end=v+(run??(w<2?17:26));
        const ground=(offset,d)=>ctx?.terrain?.height ?
          9-y+ctx.terrain.height(x+offset*Math.cos(a)+d*Math.sin(a),z-offset*Math.sin(a)+d*Math.cos(a)) : 9-rise;
        return [u,v,w,9-ground(run<0?u+offset:u,end),9-ground(u,v),ground,run,offset];
      }),ctx?.compact && !lod ? 1 : lod, lod,
      stations[i].columns?.map(([u,v])=>{
        const a=Math.PI-heading;
        return [u,v,9-riseAt(x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a))-.55];
      }),stations[i].walk,stations[i].walkPosts,
    );
    g.position.set(x, y - 9, z);
    g.rotation.y = Math.PI - heading;
    group.add(g);
  }
  return group;
}

// Raised letters facing Bank Road. Coordinates run left to right across the sign.
// White access stair beside Zarkon Plaza. Local z increases to the north.
export function saddarStair(k,lod){
  if(lod===2)return;
  const angle=Math.atan2(.698,-.716), C='concrete', chalk=0xe4e6df, shadow=0x777572;
  const p=(x,y,z)=>[-778.76+x*Math.cos(angle)+z*Math.sin(angle),y,644.80+z*Math.cos(angle)-x*Math.sin(angle)];
  const box=(x,y,z,w,h,d,col,tilt=0)=>k.box(...p(x,y,z),w,h,d,col,0,C,tilt,angle);
  function bar(x,y,a,h,b,w,d,col){
    box(x,(y+h)/2,(a+b)/2,w,d,Math.hypot(h-y,b-a),col,Math.atan2(y-h,b-a));
  }
  // The upper doorway is set into the service bay below the running surface.
  box(0,10.79,.08,1.88,2.20,.16,shadow);
  box(0,10.76,.17,1.53,2.13,.045,0x424444);
  box(0,10.76,.2,.045,2.13,.04,zinc);
  const levels=[[0,9.71],[1.6,9.71],[5.8,7.51],[7.2,7.51],[11.4,5.31],[12.8,5.31],[17,3.07]];
  for(let i=1;i<levels.length;i++){
    const [a,y]=levels[i-1],[b,h]=levels[i];
    const steps=y===h||lod?1:13;
    if(steps===1)bar(0,y-.095,a,h-.095,b,1.62,.17,shadow);
    else for(let j=0;j<steps;j++){
      const t=(j+.5)/steps;
      box(0,y+(h-y)*j/steps-.037,a+t*(b-a),1.62,.074,(b-a)/steps-.009,0x8c8275);
    }
    for(const sign of [-1,1]){
      const x=sign*.86;
      bar(x,y-.105,a,h-.105,b,.105,.25,chalk);
      for(const r of lod?[1.04]:[.13,.78,1.04])
        bar(x,y+r,a,h+r,b,.061,.056,r===1.04?steel:0xbac1bd);
      const bars=Math.ceil((b-a)/(lod?1.5:.155));
      for(let j=0;j<bars;j++){
        const t=j/bars, post=lod||j%7===0, w=post?.058:.022;
        box(x,y+(h-y)*t+.51,a+(b-a)*t,w,1.02,w,chalk);
      }
    }
  }
  for(const sign of [-1,1]){
    const x=sign*.86;
    box(x,3.58,17,.062,1.04,.062,chalk);
    for(const [a,h] of [[0,9.71],[5.8,7.51],[11.4,5.31]]){
      const base=3.40-a*.016, n=h>7?2:1;
      for(const z of [a,a+1.4]){
        box(x,(base+h)/2-.13,z,.16,h-base+.02,.16,chalk);
        box(x,base-.065,z,.32,.24,.32,0xb9b4a6);
      }
      if(lod)continue;
      for(let i=0;i<n;i++){
        const v=base+(h-.25-base)*i/n,u=base+(h-.25-base)*(i+1)/n;
        bar(x,v,a,u,a+1.4,.075,.105,chalk);
        bar(x+sign*.078,u,a,v,a+1.4,.075,.105,chalk);
        box(x,u,a+.7,.12,.12,1.4,steel);
        box(x+sign*.12,(u+v)/2,a+.7,.04,.24,.24,steel);
      }
    }
  }
}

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

// Use the mapped stair reservation from the back of the lift to the last tile.
// The platform and top landing are 9.60 above the station model's local datum.
function stationTube(k,board,x,y,z,width,along=false,yaw=0){
  const g=along ? new T.BoxGeometry(.19,.16,width) : new T.BoxGeometry(width,.087,.16);
  if(yaw)g.rotateY(yaw);
  g.translate(x,y,z);
  g.attributes.uv.array.fill(.012);
  g.attributes.uv.setX(0,.018);
  k.geo(g,0xffe5a7,['sign',...board].join('|'));
}

// White service stairs on the median, separate from the covered street
// entrances. Station coordinates are in metres. +Z runs towards Faizabad.
export function serviceStair(k,marir,lod,waris=false){
  if(lod===2)return;
  const x=waris?6.35:marir?5.25:8.18, start=waris?-45:marir?-49:-29, runs=marir?4:3;
  const base=d=>waris?-.63-.004*(d-start):marir?-4.58-.012*(d-start):-1.38+.013*(d-start);
  const floor=base(start)+.06, top=5.49, span=marir?4.96:5.27, flat=1.42;
  const pale=0xf5f7f5, dark=0x747c7f, C='concrete';
  const box=(u,h,d,w,y,l,col,tilt=0)=>k.box(x+u,h,d,w,y,l,col,0,C,tilt);
  const beam=(u,a,y,b,h,w,t,col)=>box(u,(y+h)/2,(a+b)/2,w,t,
    Math.hypot(b-a,h-y),col,Math.atan2(y-h,b-a));
  // Solid treads with open risers. The underside remains visible from below.
  box(0,floor-.14,start,.99,.28,.42,warm);
  for(let i=0;i<runs;i++){
    const a=start+i*span,b=a+span-flat,d=b+flat;
    const y=floor+(top-floor)*i/runs,h=floor+(top-floor)*(i+1)/runs;
    const n=Math.ceil((h-y)/.18);
    if(lod)beam(0,a,y,b,h,1.36,.12,dark);
    else for(let j=1;j<=n;j++){
      const e=a+(b-a)*j/n,r=y+(h-y)*j/n;
      box(0,r-.032,e-(b-a)/n/2,1.34,.064,(b-a)/n+.012,0x93999a);
    }
    box(0,h-.094,b+flat/2,1.36,.188,flat,dark);
    for(const side of [-1,1]){
      const u=side*.69;
      for(const [p,v,q,w] of [[a,y,b,h],[b,h,d,h]]){
        beam(u,p,v,q,w,.11,.26,pale);
        beam(u,p,v+1.09,q,w+1.09,.065,.065,pale);
        if(!lod)beam(u,p,v+.75,q,w+.75,.046,.044,steel);
        const count=Math.ceil((q-p)/(lod?1.1:.16));
        for(let j=0;j<count;j++){
          const e=p+(q-p)*j/count,r=v+(w-v)*j/count;
          if(j%6===0)box(u,r+.54,e,.054,1.09,.054,pale);
          else k.quad([x+u,r,e],[x+u,r+1.09,e],[x+u,r+1.09,e+.029],[x+u,r,e+.029],steel,C);
        }
      }
      // Liaquat q10 shows a single braced upper landing above white posts.
      const liaquat=!waris&&!marir;
      const bottom=base(b),levels=liaquat?(i===runs-1?1:0):Math.ceil((h-bottom)/3.25);
      for(const e of [b,d]){
        const foot=base(e)-.14;
        box(u,(foot+h)/2,e,liaquat?.22:.163,h-foot,liaquat?.22:.17,pale);
        box(u,foot+.09,e,.245,.22,.29,warm);
      }
      for(let j=0;j<levels;j++){
        const r=bottom+(h-bottom-.14)*j/levels,t=bottom+(h-bottom-.14)*(j+1)/levels;
        beam(u,b,r,d,t,.083,.115,pale);
        if(!lod)beam(u+side*.044,b,t,d,r,.07,.115,pale);
        box(u,t,b+flat/2,.15,.13,flat,steel);
      }
    }
  }
  const end=start+runs*span;
  // Recessed service door under the platform on the last landing.
  box(0,6.98,end,1.56,2.98,.27,pale);
  box(0,6.59,end-.15,1.21,2.2,.06,0x45515a);
  box(0,6.59,end-.19,.042,2.2,.04,zinc);
}

// The Faizabad hall and both stairs lie on a dogleg, not opposite sides
// of the platform. Mitre the walkway corners so the roof and deck meet.
function faizabadWalk(k,access,walk,posts,board,lod){
  const {box,quad,rod}=k, C=lod===2?'body':'concrete', red=0xc3382b;
  const axes=walk.slice(1).map(([x,z],i)=>{
    const u=x-walk[i][0],v=z-walk[i][1],r=Math.hypot(u,v);
    return [v/r,-u/r];
  });
  const sides=walk.map(([x,z],i)=>{
    const [a,b]=axes[i-1]??axes[0], [c,d]=axes[i]??axes[i-1];
    const f=1.58/(1+a*c+b*d);
    return (side,y)=>[x+side*(a+c)*f,y,z+side*(b+d)*f];
  });
  for(let i=1;i<walk.length;i++){
    const a=sides[i-1], b=sides[i];
    for(const y of [9.08,9.6,12.4,12.64])
      quad(a(-1,y),a(1,y),b(1,y),b(-1,y),y>12?red:warm,C);
    for(const t of [-1,1]){
      const edge=(y,h,col)=>quad(a(t,y),b(t,y),b(t,h),a(t,h),col,C);
      edge(9.08,9.6,steel);
      edge(11.99,12.64,red);

      const [x,,z]=a(t,0),[u,,v]=b(t,0),r=Math.hypot(u-x,v-z);
      const p=(d,y)=>[x+(u-x)*d/r,y,z+(v-z)*d/r];
      // Leave the opening into the first flight free at the junction.
      const end=r-(i===2&&t===-1?2:0);
      const start=i===1&&t===1?3.1:i===3&&t===-1?2:0;
      rod(p(start,10),p(end,10),.075,steel,4,C);
      const n=Math.ceil((end-start)/2.65);
      if(lod<2)for(let j=0;j<n;j++){
        const l=start+(end-start)*j/n,h=l+(end-start)/n;
        rod(p(l,9.64),p(h,12.02),.081,steel,4,C);
        rod(p(l,12.02),p(h,9.64),.081,steel,4,C);
      }
    }
    if(!lod){
      const [x,z]=walk[i-1],[u,v]=walk[i];
      for(let d=.04;d<1;d+=5/Math.hypot(u-x,v-z))
        stationTube(k,board,x+(u-x)*d,12.32,z+(v-z)*d,1.8);
    }
  }
  const [x0,z0]=walk[0];
  box(x0,10.96,z0,3.16,2.88,.12,steel,0,C);
  box(-7.74,9.32,32,.3,.54,3.1,warm,0,C);
  box(-7.74,12.5,32,.3,.27,3.1,red,0,C);
  for(const [x,z] of posts){
    const base=access[0][5](x,z)-.35;
    box(x,(base+8.91)/2,z,.74,8.91-base,.74,steel,0,C);
    box(x,8.89,z,2.04,.4,2.04,warm,0,C);
    box(x,base+.36,z,.97,.72,.97,zinc,0,C);
  }
  for(const entry of access)skewSteps(k,entry,board,lod,true);
}

// Committee Chowk east, OSM 1302809167. The stair points south-east.
// Turn beside the station instead of crossing either bus lane at deck level.
function skewSteps(k,entry,board,lod,shared=false){
  const [x,z,half,,,ground,run,angle]=entry;
  const {box,quad,rod}=k, red=0xc3382b, C=lod===2?'body':'concrete';
  const sn=Math.sin(angle),cs=Math.cos(angle);
  const p=(u,y,d)=>[x+cs*u+sn*d,y,z-sn*u+cs*d];
  const land=(u,d)=>{const [a,,b]=p(u,0,d);return ground(a,b)};
  function bridge(a,b,c,d,side){
    const len=Math.hypot(c-a,d-b), yaw=Math.atan2(c-a,d-b);
    const edge=(t,y)=>[a+t*(c-a)+1.45*side*Math.cos(yaw),y,b+t*(d-b)-1.45*side*Math.sin(yaw)];
    if(side>0){
      box((a+c)/2,9.33,(b+d)/2,3,.54,len,0xc3bbad,0,C,0,yaw);
      box((a+c)/2,12.54,(b+d)/2,3.11,.28,len,red,0,C,0,yaw);
    }
    // Both inner rails end at the elbow, leaving the walking line clear.
    const turn=c===a, inside=turn?side<0:side>0;
    const lo=(inside?1.46:-1.46)/len,hi=1;
    for(const y of [9.73,10.5,12.14])rod(edge(lo,y),edge(hi,y),y>12?.26:.089,y>12?red:steel,4,C);
    if(!lod)for(let j=0,n=Math.ceil(len/2.5);j<n;j++){
      const u=lo+(hi-lo)*j/n,v=lo+(hi-lo)*(j+1)/n;
      rod(edge(u,9.75),edge(v,11.99),.075,steel,4,C);
      rod(edge(v,9.75),edge(u,11.99),.075,steel,4,C);
    }
  }
  if(shared){
    // The outside half of the square landing closes the turn onto the stairs.
    box(x,9.32,z,3.7,.54,3.7,warm,0,C,0,angle);
    box(x,12.56,z,3.7,.26,3.7,red,0,C,0,angle);
  }else{
    for(const side of [-1,1]){
      bridge(-9.2,z,-9.2,-38.5,side);
      bridge(-9.2,z,x,z,side);
    }
    box(-9.2,10.96,-38.55,3,2.8,.11,steel,0,C);
    box(x-.81,9.33,z,1.62,.54,3,warm,0,C);
    box(x-.81,12.54,z,1.62,.28,3.11,red,0,C);
    box(x-1.57,10.96,z+.82,.12,2.72,1.32,steel,0,C);
  }
  const floor=land(0,run)+.12, mid=(9.6+floor)/2;
  const path=[[0,9.6],[1.65,9.6],[run/2-.57,mid],[run/2+.57,mid],[run-.95,floor],[run,floor]];
  for(let i=1;i<path.length;i++){
    const [a,y]=path[i-1],[b,h]=path[i];
    const count=lod?1:Math.max(1,Math.ceil((y-h)/.176));
    const beam=(u,y0,y1,w,t,col)=>box(...p(u,(y0+y1)/2,(a+b)/2),w,t,
      Math.hypot(y1-y0,b-a),col,0,C,Math.atan2(y0-y1,b-a),angle);
    beam(0,y+3,h+3,2*half+.09,.29,red);
    if(lod)beam(0,y-.1,h-.1,2*half,.22,zinc);
    else for(let j=0;j<count;j++)
      box(...p(0,y+(h-y)*(j+.5)/count-.045,a+(b-a)*(j+.5)/count),
        half*2-.06,.09,(b-a)/count+.01,steel,0,C,0,angle);
    for(const t of [-1,1]){
      const u=t*(half-.09);
      beam(u,y-.15,h-.15,.16,.41,steel);
      beam(u,y+1,h+1,.077,.09,steel);
      if(lod<2){
        beam(u,y+.55,h+.55,.052,.057,zinc);
        for(let j=1,n=Math.ceil((b-a)/.26);j<n;j++){
          const v=a+(b-a)*j/n,r=y+(h-y)*j/n;
          quad(p(u,r,v),p(u,r+1,v),p(u,r+1,v+.034),p(u,r,v+.034),steel,C);
        }
      }
    }
  }
  for(const [j,[d,y]] of path.entries())for(const t of [-1,1]){
    const u=t*(half-.09), foot=land(u,d)-.23;
    box(...p(u,(foot+y+2.92)/2,d),.19,y+2.92-foot,.19,steel,0,C,0,angle);
    box(...p(u,foot+.2,d),.37,.42,.39,warm,0,C,0,angle);
    if(!lod&&j>0&&j<4){
      const [e,r]=path[j-1];
      rod(p(u,foot+.46,d),p(u,r-.21,e),.077,steel,4,C);
      rod(p(u,land(u,e)+.23,e),p(u,y-.21,d),.077,steel,4,C);
    }
  }
  box(...p(0,floor-.23,run-.32),half*2,.45,1.64,warm,0,C,0,angle);
  if(!lod){
    if(shared){
      // Mount the board beyond the roof posts and the last ceiling light.
      box(...p(0,floor+3.19,run+.18),2.64,1.65,.084,0x171922,0,C,0,angle);
      k.sign(...p(0,floor+3.19,run+.23),2.64,1.65,...board,angle);
    }else k.sign(...p(0,floor+2.6,run+.09),2*half-.12,.57,...board,angle);
    for(const d of [0,run/2,run]){
      // Keep both ends of the Faizabad tube inside the angled canopy.
      const inset=shared && d===run ? .6 : 0;
      const [u,y,v]=p(0,(d===0?9.6:d===run?floor:mid)+2.52,d-inset);
      stationTube(k,board,u,y,v,1.6,false,inset?angle:0);
    }
  }
}

function accessHall(k,entry,s,glass,board,lod){
  if(entry[6]<0){
    // Turn the entire entrance around the hall. Only the flights skew
    // outwards, past the horizontal landing. Sample each shoe at its foot.
    const [x,z,w,rise,landingRise,ground,run,offset]=entry, stairs=kit();
    const shift=d=>offset*Math.max(0,Math.min(1,(d+z-1.5)/(-run-1.5)));
    const land=(u,d)=>ground(-u+shift(d),-d);
    accessHall(stairs,[-x,-z,w,rise,landingRise,land,-run],-s,glass,board,lod);
    for(const {geometry:g,name} of stairs.finish().children){
      const {position,normal,color}=g.attributes;
      for(let i=0;i<position.count;i++){
        const d=position.getZ(i),dx=shift(d);
        position.setXYZ(i,-position.getX(i)+dx,position.getY(i),-d);
        const nx=normal.getX(i),ny=normal.getY(i);
        const slope=d+z>1.5&&d+z< -run?offset/(-run-1.5):0;
        const nz=-normal.getZ(i)-nx*slope, r=Math.hypot(nx,ny,nz)||1;
        normal.setXYZ(i,-nx/r,ny/r,nz/r);
      }
      k.geo(g,color,name);
    }
    return;
  }
  if(entry[7]!=null)return skewSteps(k,entry,board,lod);
  const {box,quad,rod,sign}=k;
  const [x,z,width,rise,landingRise,ground,run]=entry;
  const link=run!=null&&/Committee/.test(board[0]), gate=link?-40:z;
  const saddar=/Saddar/.test(board[0]);
  const posts=saddar||/Shamsabad/.test(board[0]);
  const open=posts||link||/Marir|Liaquat|Waris/.test(board[0]);
  const slim=width<2, half=slim?.95:1.8, end=z+(run??(slim?17:26)), top=z+1.5;
  const floor=9-rise+.09, liftFloor=9-landingRise, crest=9.6, mid=(floor+crest)/2;
  const red=0xa91629, iron=0x414952, tile=0xc9b9a6, trim=0xf1b838;
  const pier=lod===2?'body':'concrete', size=Math.abs(x)+half-7.7, center=(x+s*(half-7.7))/2;
  const face=(u,y,a,b,h,col,key)=>quad([u,y,a],[u,y,b],[u,h,b],[u,h,a],col,key);
  const plate=(u,w,a,b,y,h,col,key)=>quad([u-w/2,y,a],[u+w/2,y,a],[u+w/2,h,b],[u-w/2,h,b],col,key);
  const label=(u,y,d,w,h)=>sign(u,y,d,w,h,...board);
  // The white patch in the sign atlas also lights the entrance and bridge.
  const tube=(u,y,d,w)=>stationTube(k,board,u,y,d,w);
  const heightAt=(u,d)=>ground?ground(u,d):floor-.09;
  const nose=end-1.35, split=(nose+top)/2;
  const path=[[end,floor],[nose,floor],[split+.66,mid],[split-.66,mid],[top,crest]];
  // Keep the far silhouette continuous from pavement to platform.
  box(center,9.33,z,size,.54,3,0xc3bbad,0,pier);
  if(link){
    // The west crossing turns north beside the platform. Keep the turn open.
    const a=z+1.5,b=gate+1.5;
    box(9.2,9.33,(a+b)/2,3,.54,b-a,0xc3bbad,0,pier);
    box(9.2,12.54,(a+b)/2,3.12,.27,b-a,red);
    if(lod<2){
      const truss=(x1,z1,x2,z2)=>{
        const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/2.6);
        const at=(i,y)=>[x1+(x2-x1)*i/n,y,z1+(z2-z1)*i/n];
        for(const y of [9.79,10.55,12.21])rod(at(0,y),at(n,y),y>12?.21:.09,y>12?red:steel,4);
        for(let j=0;j<n;j++){
          rod(at(j,9.64),at(j,12.38),.09,steel,4);
          rod(at(j,9.85),at(j+1,12.11),.069,steel,4);
          rod(at(j,12.11),at(j+1,9.85),.069,steel,4);
        }
      };
      truss(7.76,z-1.5,7.76,gate-1.5);
      truss(10.64,a,10.64,b);
      truss(7.76,b,10.64,b);
      if(!lod)for(let v=a+1;v<b;v+=4)tube(9.2,12.33,v,1.7);
    }
  }
  const cap=/Saddar/i.test(board[0])?13.48:17.5;
  const towerZ=z-.93,foot=Math.min(liftFloor,heightAt(x,towerZ-.76))-.36;
  // Keep an open shaft behind the glazing. The solid base carries the lift doors.
  box(x,foot+.34,towerZ,1.48,.68,1.51,0x8b9090,0,pier);
  if(lod===2)box(x,(foot+cap)/2,towerZ,1.48,cap-foot,1.51,0x416276);
  if(lod===2){
    plate(x,2*half,end,top,floor+2.9,crest+2.9,red);
    for(const t of [-1,1]){
      const u=x+half*t;
      quad([u,floor,end],[u,crest,top],[u,crest+2.9,top],[u,floor+2.9,end],0x748085);
    }
    return;
  }
  const deck=(u,w,a,b,y,h,thick,col,key)=>{
    plate(u,w,a,b,y,h,col,key);
    plate(u,w,a,b,y-thick,h-thick,col,key);
    for(const t of [-1,1]){
      const ex=u+t*w/2;
      quad([ex,y,a],[ex,h,b],[ex,h-thick,b],[ex,y-thick,a],col,key);
    }
  };
  // The roof changes pitch over both flat landings. Crossbeams sit under it.
  for(let j=1;j<path.length;j++){
    const [a,y]=path[j-1],[b,h]=path[j];
    deck(x,half*2+.12,a,b,y+3.07,h+3.07,.29,red);
    if(!lod){
      plate(x,half*2-.12,a,b,y+2.77,h+2.77,saddar?0x514c4a:0xe1d6c2);
      if(open && h>y){
        if(saddar)plate(x,half*2-.18,a,b,y-.12,h-.12,0x47494c);
        // White beams carry the dark soffit seen in Saddar t020.
        const beamColor=saddar?0xffffff:steel, surface=saddar?'body':pier;
        for(const t of [-1,1])deck(x+t*(half-.19),.19,a,b,y-.13,h-.13,.32,beamColor,surface);
        if(!slim)deck(x,.2,a,b,y-.13,h-.13,.32,beamColor,surface);
      }else deck(x,2*half,a,b,y-.21,h-.21,.23,open?steel:iron,pier);
    }else plate(x,2*half,a,b,y,h,zinc);
    for(const t of [-1,1]){
      const u=x+t*(half-.07);
      const edge=(low,high,col,key)=>quad([u,y+low,a],[u,h+low,b],[u,h+high,b],[u,y+high,a],col,key);
      if(open){
        edge(-.46,.08,steel);
        edge(.08,.18,zinc);
        for(const h of [.46,.72])edge(h,h+.046,steel);
        if(!lod)for(let i=0,n=Math.ceil((a-b)/.38);i<n;i++){
          const e=a+(b-a)*i/n,v=y+(h-y)*i/n;
          face(u,v+.12,e,e+.042,v+1.02,steel);
        }
      }else{
        edge(-.41,.31,iron);
        edge(.31,2.76,0x7199ad,glass);
      }
      if(!lod){
        edge(.31,.38,steel);
        const v=u-t*.05;
        rod([v,y+1,a],[v,h+1,b],.043,steel,6);
        rod([v,y+2.68,a],[v,h+2.68,b],.055,steel,5);
        if(j===1||j===4){
          const d=j===1?a:b,level=j===1?y:h;
          rod([v,level+1,d],[v,level+.82,d],.043,steel,6);
          rod([v,level+.82,d],[v,level+.82,d+(j===1?-.24:.24)],.043,steel,6);
        }
      }
    }
    if(lod)continue;
    // Two flights share the same rise and nosing. Each tread covers the next riser.
    for(const shift of slim?[0]:[-.84,.84]){
      const u=x+s*shift,w=slim?1.69:1.56, moving=shift>0;
      const count=Math.max(1,Math.ceil((h-y)/.184));
      for(let i=0;i<count;i++){
        const d=a+(b-a)*i/count,next=d+(b-a)/count;
        const level=y+(h-y)*i/count,up=y+(h-y)*(i+1)/count;
        if(h>y){
          plate(u,w,d,d,level,up-.021,moving?0x343c43:0x837d75,pier);
          plate(u,w,d,d-.026,up-.021,up,moving?trim:0xe6dcd0,pier);
        }
        plate(u,w,d-(h>y?.026:0),next,up,up,moving?zinc:tile,pier);
      }
      if(!slim){
        const post=x+s*.04;
        if(moving){
          quad([post,y-.22,a],[post,h-.22,b],[post,h+.92,b],[post,y+.92,a],0x5b7080,glass);
          rod([post,y+.96,a],[post,h+.96,b],.059,0x292e33,6);
        }
      }
    }
  }
  // A small chamfer catches light along each corner of the concrete shoes.
  function shoe(u,y,d){
    const rim=[[-.12,-.16],[.12,-.16],[.145,-.135],[.145,.135],[.12,.16],[-.12,.16],[-.145,.135],[-.145,-.135]];
    const p=(i,h)=>[u+rim[i%8][0],y+h,d+rim[i%8][1]];
    for(let i=0;i<8;i++)quad(p(i,0),p(i+1,0),p(i+1,.46),p(i,.46),0xa4a092,pier);
    for(let i=1;i<7;i+=2)quad(p(0,.46),p(i,.46),p(i+1,.46),p(i+2,.46),warm,pier);
  }
  // Structural bays use the ground height at each post, including sloping sites.
  const slope=d=>{
    const n=Math.max(1,path.findIndex(([v])=>v<=d+.001));
    const [a,y]=path[n-1],[b,h]=path[n];
    return y+(h-y)*(d-a)/(b-a);
  };
  const bays=Math.ceil((end-top)/4.9);
  for(let j=0;j<=bays;j++){
    const d=end-j*(end-top)/bays;
    const cross=slope(d)+2.68;
    box(x,cross,d,2*half,.19,.15,steel);
    for(const t of [-1,1]){
      const u=x+t*(half-.085),base=heightAt(u,d)-.16;
      const width=posts?.24:.154;
      box(u,(base+cross)/2,d,width,cross-base,posts?.24:.16,saddar?0xffffff:steel,0,saddar?'body':pier);
      if(open && !posts && j<bays){
        const next=d-(end-top)/bays;
        const low=heightAt(u,next)+.16,high=slope(d)-.46;
        if(high>low+1.4){
          rod([u,base+.32,d],[u,slope(next)-.46,next],.085,steel,4,pier);
          rod([u,high,d],[u,low,next],.085,steel,4,pier);
        }
      }
      // Knee braces meet the stair stringer above the pedestrian path.
      const ceiling=slope(d)-.39;
      if(ceiling>base+2.8){
        box(u,ceiling-.14,d,.22,.3,.36,iron);
        if(j<bays)rod([u,ceiling-.81,d],[u,slope(d-.75)-.38,d-.75],.07,iron,4);
        if(j>0)rod([u,ceiling-.85,d],[u,slope(d+.75)-.38,d+.75],.07,iron,4);
        if(!lod && j<bays){
          const next=d-(end-top)/bays;
          const a=slope(d)-.35,b=slope(next)-.35;
          rod([u,a,d],[u,b,next],.105,iron,4);
          if(t===-s){
            const bottom=heightAt(u,next);
            for(const y of [.39,.84])rod([u,base+.16+y,d],[u,bottom+y,next],.042,zinc,4);
          }
        }
      }
      if(!lod){
        shoe(u,base,d);
        if(j<bays){
          const d2=d-(end-top)/bays/2;
          const level2=slope(d2);
          box(u,level2+1.27,d2,.079,2.92,.082,steel);
        }
      }
    }
    if(!lod)tube(x,cross-.16,d,2*half-.4);
  }
  // A sunk plinth closes the underside and joins the pedestrian side at grade.
  box(x,floor-.21,end-.65,2*half,.41,1.52,0xb6aea2,0,pier);
  box(x,floor-.16,end+.47,half*2,.28,.83,tile,0,pier);
  box(x,floor+2.91,end,half*2+.15,.38,.29,red,.028);
  if(!lod){
    for(const t of [-1,1]){
      const u=x+t*(half-.085);
      const profile=[[-.085,-.105],[-.085,.085],[-.065,.105],[.065,.105],[.085,.085],[.085,-.105]];
      const p=(i,h)=>[u+profile[i][0],floor+h,end+profile[i][1]];
      for(let i=0;i<5;i++)quad(p(i,0),p(i,2.77),p(i+1,2.77),p(i+1,0),red);
    }
    for(let j=0;j<4;j++)box(x,floor+.004,end-.3*j,half*2-.13,.008,.012,soot);
    for(const t of [-1,1]){
      const u=x+t*(half-.085);
      const rim=[[-.075,-.04],[-.075,.10],[-.055,.12],[.055,.12],[.075,.10],[.075,-.04]];
      const p=(i,d)=>[u+rim[i][0],floor+rim[i][1],end+d];
      for(let i=0;i<5;i++)quad(p(i,.07),p(i,.89),p(i+1,.89),p(i+1,.07),warm,pier);
      for(const d of [.07,.89])for(const i of [1,3])quad(p(0,d),p(i,d),p(i+1,d),p(i+2,d),warm,pier);
    }
    box(x,floor+.01,end-.12,half*2-.38,.018,.13,trim);
    label(x,floor+2.72,end+.17,2*half-.1,.64);
    tube(x,floor+2.37,end+.08,1.22);
  }
  // Return the soffit into the fascia. Stop the wall at the stair opening.
  plate(x,2*half,top,top,crest-.54,crest,iron,pier);
  plate(x,2*half+.12,top,top,crest+2.78,crest+3.07,red);
  // Landing, ticket gates and enclosed bridge. Keep the way to the stair open.
  box(center,12.54,z,size,.27,3.12,red);
  for(const t of [-1,1]){
    const start=link&&t>0?10.7:7.7;
    const d=z+t*1.46,span=Math.abs(x)-start-(t>0?half:.81);
    const u=start+span*.5;
    if(span<=0)continue;
    box(u*s,12.12,d,span,.58,.15,red);
    box(u*s,9.8,d,span,.4,.13,steel);
    if(open)for(const y of [10.35,10.65])box(u*s,y,d,span,.068,.08,steel);
    if(!open)quad([7.7*s,10,d],[(7.7+span)*s,10,d],[(7.7+span)*s,11.86,d],[7.7*s,11.86,d],0x87adbd,glass);
    if(!lod){
      const n=Math.ceil(span/2.45);
      for(let i=0;i<n;i++){
        const l=s*(start+span*i/n),r=l+s*span/n;
        rod([l,9.91,d],[r,11.85,d],.058,steel,4);
        rod([l,11.85,d],[r,9.91,d],.058,steel,4);
      }
    }
  }
  const door=(u,base,d,w)=>{
    box(u,base+1.1,d,w,2.2,.08,0x253c48);
    for(const t of [-1,1]){
      box(u+t*w*.246,base+1.05,d+.05,w*.46,2.04,.035,0x7b8c90);
      box(u+t*w*.245,base+1.43,d+.075,w*.35,.63,.02,0x294358);
    }
    box(u,base+2.24,d,w+.05,.13,.17,steel);
  };
  // Glazed return at the outside of the landing, beside the lift.
  face(x+s*half,9.6,z-1.46,top,12.42,0x578499,glass);
  if(half>.81)box(x+s*(half+.81)/2,11,z-1.46,half-.81,2.85,.14,red);
  box(x+s*half,11,z-.2,.11,2.88,.12,steel);
  box(x,cap,towerZ,1.68,.3,1.7,red);
  const blue=0x28485c;
  // Reflective blue glazing on the street side. Two guides, the car and
  // white mullions remain visible through the other panes.
  for(const t of [-1,1]){
    const u=x+t*.754,d=towerZ+t*.76;
    face(u,foot+.4,towerZ-.7,towerZ+.7,cap-.13,0x447692,glass);
    for(const v of [-.72,.72])box(u,(foot+cap)/2,towerZ+v,.105,cap-foot,.101,steel);
    plate(x,1.44,d,d,foot+.4,cap-.13,0x518198,glass);
    box(x,cap-.68,d,1.5,.88,.075,red);
    box(x+t*.48,(foot+cap)/2,towerZ-.4,.062,cap-foot,.084,zinc);
    for(let y=foot+.64;y<cap-.24;y+=1.53){
      face(u+t*.018,y,towerZ-.71,towerZ+.71,y+.079,steel);
      plate(x,1.46,d+t*.01,d+t*.01,y,y+.079,steel);
    }
  }
  box(x,liftFloor+1.18,towerZ,1.32,2.36,1.28,blue);
  box(x,crest+1.14,towerZ,1.32,2.28,1.28,iron);
  const front=x-s*.788;
  face(front,liftFloor+.22,towerZ-.69,towerZ+.69,liftFloor+2.53,blue);
  for(const t of [-1,1]){
    const l=towerZ+(t<0?-.61:.015);
    face(front-s*.01,liftFloor+.23,l,l+.595,liftFloor+2.28,0x91a6b0);
    face(front-s*.018,liftFloor+1.08,l+.07,l+.525,liftFloor+2.12,blue);
  }
  box(front,liftFloor+2.61,towerZ,.088,.31,1.43,red);
  if(lod)return;
  sign(front-s*.06,liftFloor+2.97,towerZ,1.43,.43,...board,-s*Math.PI/2);
  // Diagonal ties on the rear face and a vertical split in each side window.
  for(let y=foot+.64;y+1.53<cap-.18;y+=1.53){
    rod([x-.68,y,towerZ-.72],[x+.68,y+1.53,towerZ-.72],.045,steel,4);
    for(const t of [-1,1])face(x+t*.783,y,towerZ-.024,towerZ+.024,y+1.53,steel);
  }
  door(x,liftFloor,towerZ+.8,1.22);
  door(x,crest,towerZ+.8,1.22);
  box(x,liftFloor-.12,z+.45,1.52,.24,1.36,warm,0,pier);
  tube(x,11.94,z+.02,1.2);
  const u=s*7.7;
  for(const t of [-1,1]){
    box(u,10.83,gate+t*1.13,.23,2.5,.17,steel);
    box(u,10.82,gate+t*.54,.06,2.39,.97,0x467788,0,glass);
    box(u,10.81,gate+t*.043,.1,2.4,.058,zinc);
  }
  box(u,12.13,gate,.23,.45,2.4,0x18426a);
  tube(u+s*.14,11.88,gate,.19);
  sign(u+s*.13,12.13,gate,2.25,.44,...board,s*Math.PI/2);
}

export function buildStation(length=62,name='Saddar',includeDeck=true,rise=9,access,lod=0,accessLod=lod,columns,walk,walkPosts){
  const k=kit(),{box,rod,quad,sign}=k;
  const n=[36,18,10][lod], step=length/n, saddar=/Saddar/i.test(name);
  const roof=z=>saddar ? 14.85+1.65*Math.cos(Math.PI*2*z/length) :
    16.45-2.85*Math.cos(2.85*Math.PI*(z/length-.015))-2*z/length;
  const C=lod===2?'body':'concrete', sixth=/Sixth Road/i.test(name), G=sixth?'tintedStationGlass':'stationGlass';
  // Put the glazed platform screen bases into the less full batch.
  const screen=access?.length===1 ? C : 'body';
  const board=walk?['Faizabad Station','فیض آباد اسٹیشن','#103960']:[name,'میٹرو بس','#103960'];
  const edge=sixth?0x930f29:ruby;
  if(access && /Marir|Liaquat|Waris/.test(name))serviceStair(k,name.includes("Marir"),accessLod,name.includes("Waris"));
  if(columns){
    // Independent platform stringer, beside the bus girders and above the
    // second row. The square caps project beyond the wall of the hall.
    const pair=name.includes('Waris'), round=pair||name.includes('Shamsabad'), cast=round?greyCast:creamCast;
    const axis=columns[0][0], edge=Math.max(7.82,axis+1.02);
    if(edge>7.82)box((7.82+edge)/2,8.78,0,edge-7.82,.61,length,cast,0,C);
    box(axis,8.15,0,1.87,.67,length,cast,0,C);
    for(const [x,z,base] of columns){
      if(pair && lod<2){
        for(const dz of [-.38,.38])rod([x,base,z+dz],[x,7.56,z+dz],.35,cast,lod?6:14,C);
      }else if(round && lod<2)rod([x,base,z],[x,7.56,z],.69,cast,lod?8:16,C);
      else box(x,(base+7.56)/2,z,1.34,7.56-base,1.34,cast,0,C);
      box(x,7.68,z,1.79,.31,1.84,cast,0,C);
      if(!lod){
        box(x,7.8,z,1.8,.038,1.85,seam,0,C);
        if(pair)continue;
        if(round)rod([x,base,z],[x,base+1.05,z],.71,0x909490,16,C);
        else box(x,base+.53,z,1.38,1.06,1.38,0xb7aea0,0,C);
      }
    }
  }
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
        box(s*6.08,8.18,z,3.43,.60,.49,warm,0,C);
        box(s*7.83,8.94,z,.05,.89,.045,soot,0,screen);
      }
    }
    if(lod<2){
      const z=s*length/2,h=roof(z);
      // Leave the two bus lanes clear below the transom.
      const panel=(a,b,y)=>quad([a,y,z],[b,y,z],[b,h-.28,z],[a,h-.28,z],0x386071,G);
      panel(-7.64,-4.2,9.54);
      panel(4.2,7.64,9.54);
      panel(-4.2,4.2,13.43);
      box(0,h-.34,z,16.16,.68,.15,edge);
      if(!lod){
        for(let i=-5;i<=5;i++){
          const y=Math.abs(i)<3?13.43:9.49;
          box(i*1.4,(h+y)/2,z,.13,h-y,.16,steel);
        }
        box(0,13.43,z,15.26,.15,.16,steel);
        for(const side of [-1,1])box(6*side,9.32,z,3.6,.44,.19,zinc);
      }
    }
    const entrance=access ? access.find(([u])=>Math.sign(u)===s) : [s*9.6,-length/2+3,2,rise,rise];
    const z0=walk?32:entrance?.[6]!=null&&/Committee/.test(name)?-40:entrance?.[1];
    for(let i=0;i<n;i++){
      const z=i*step-length/2,end=z+step,h=roof(z),j=roof(end);
      const face=(x,y,b,u,v,col,key)=>quad([x*s,y,z],[x*s,b,end],[x*s,v,end],[x*s,u,z],col,key);
      const door=entrance && lod<2 && z<z0+1.12 && end>z0-1.12;
      if(door){
        const a=Math.max(z,z0-1.12),b=Math.min(end,z0+1.12);
        face(7.64,12.34,12.34,h,j,0x46758b,G);
        for(const [l,r] of [[z,a],[b,end]])if(r>l)
          quad([s*7.64,9.54,l],[s*7.64,9.54,r],[s*7.64,12.34,r],[s*7.64,12.34,l],0x386071,G);
      }else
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
      if(!door)face(7.68,9.52,9.52,10.14,10.14,steel);
      if(!door)face(7.69,11.81,11.81,11.88,11.88,steel);
      face(7.71,h-.87,j-.87,h-.74,j-.74,steel);
      face(8.035,h-.84,j-.84,h-.71,j-.71,0x534b4d);
      if(!door||z<z0-1.12)box(s*7.65,(h+9.45)/2,z,.144,h-9.45,.14,steel);
      // The opaque roof beams hide transverse tubes from the raised road.
      // Keep the same row behind the window heads in both visible hall forms.
      if(lod===1 || i%2===0){
        const bay=length/18;
        stationTube(k,board,s*7.34,12.57,z+bay/2,bay*.78,true);
      }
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
      box(4.35*s,10.27,z,.08,1.4,.08,steel,0,screen);
      if(!door)rod([s*7.56,12.1,z],[s*7.56,j-.43,end],.066,steel,4);
      if(i%3===0 && (saddar || Math.abs(z)>=length*.18)){
        box(5.2*s,h+.37,z,.22,1.29,.22,steel);
        box(4*s,h+.93,z,8,.19,.21,steel);
        rod([s*5.2,h+.85,z],[s*7.91,h-.07,z],.056,steel,4);
      }
    }
    if(lod<2 && walk){
      const face=new T.PlaneGeometry(6,1.86), uv=face.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setY(j,.5+.5*uv.getY(j));
      k.geo(face.rotateY(s*Math.PI/2).translate(s*7.86,12.72,0),0xffffff,['sign',...board].join('|'));
    }else if(lod<2)sign(s*7.86,12.72,Math.abs(z0)<6?9:0,8,1.36,...board,s*Math.PI/2);
    if(walk&&entrance)faizabadWalk(k,access,walk,walkPosts,board,accessLod);
    else if(entrance&&name.includes("Waris"))warisEntrance(k,entrance,s,board,accessLod,stationTube);
    else if(entrance)accessHall(k,entrance,s,G,board,accessLod);
    if(!access)for(let z=-length/2+3;z<length/2;z+=17)
      box(6.3*s,4+(9-rise)*.5,z,1.65,rise+.05,1.75,warm,0,C);
  }
  return k.finish();
}
