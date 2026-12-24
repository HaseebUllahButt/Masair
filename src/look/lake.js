// A single shoreline mesh samples the same panoramas as the sky.
// The low ridge and its reflection share a profile, with no extra camera pass.
import * as T from 'three';
import { glslVec, moonDir, sunDir } from './palette.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const level = 27.32;
const relief = `
float ridge(float a) {
  return .028 + .055*max(0.,cos(a)) + .024*sin(6.*a)+.012*sin(19.*a)+.006*sin(46.*a);
}
vec3 slope(float a,float h,float night,vec3 sky){
  float y=ridge(a);
  vec3 c=mix(vec3(.22,.24,.32),vec3(.013,.019,.043),night);
  if(h<y*.58+.012*cos(22.*a)) c*=vec3(.46,.63,.68);
  if(h<y*.33+.004*sin(51.*a)) c*=vec3(.51,.68,.51);
  return mix(c,sky,smoothstep(y-.001,y+.001,h));
}`;

function reservoir(ctx, rings) {
  const shapes = rings.map(r => new T.Shape(r.map(([x,z])=>new T.Vector2(x,-z))));
  const g = new T.ShapeGeometry(shapes).rotateX(-Math.PI/2).translate(0,level,0);
  const { tSky,tNight,night,time } = ctx.sky.dome.material.uniforms;
  const mat = new T.ShaderMaterial({
    uniforms:{ tSky,tNight,night,time }, side:T.DoubleSide,
    vertexShader:`varying vec3 world;void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:`uniform sampler2D tSky,tNight;uniform float night,time;varying vec3 world;
      ${relief}
      void main(){
        vec3 d=normalize(world-cameraPosition);
        float ripple=sin(world.x*1.7+world.z*3.+time)*.009+sin(world.z*6.-time*.8)*.005;
        float a=atan(d.x,-d.z)+ripple;
        float h=asin(clamp(-d.y+ripple,-1.,1.));
        vec2 uv=vec2(a/6.2831853+.5,pow(clamp((h+.035)/1.605796,0.,1.),.625));
        vec3 sky=mix(texture2D(tSky,uv).rgb,texture2D(tNight,uv).rgb,night);
        vec3 c=slope(a,h,night,sky);
        vec3 light=mix(${glslVec(sunDir)},${glslVec(moonDir)},night);
        float gleam=pow(max(0.,dot(normalize(d.xz),normalize(light.xz))),180.);
        c=mix(c*vec3(.54,.76,.88),mix(vec3(.026,.16,.19),vec3(.009,.031,.06),night),.27+.45*abs(d.y));
        c+=mix(vec3(1.,.56,.22),vec3(.24,.42,.65),night)*gleam*(.24+smoothstep(.007,.014,ripple))*exp(-5.*abs(h-light.y));
        gl_FragColor=vec4(c,1.);
      }`
  });
  const group=new T.Group();
  const surface=new T.Mesh(g,mat); surface.userData.background=true; group.add(surface);
  const horizon=new T.Mesh(new T.SphereGeometry(2230,64,12),new T.ShaderMaterial({
    side:T.BackSide, uniforms:{night},depthWrite:false,
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);}`,
    fragmentShader:`varying vec3 ray;uniform float night;${relief}
      void main(){vec3 d=normalize(ray);float a=atan(d.x,-d.z),h=asin(d.y);
      if(h>ridge(a)) discard;gl_FragColor=vec4(slope(a,h,night,vec3(.2,.25,.31)),1.);}`
  }));
  horizon.userData.background=true; horizon.frustumCulled=false; horizon.renderOrder=1002;
  group.add(horizon);
  return group;
}

// Group all coloured parts of each stop into one draw.
function batch() {
  const parts=[];
  function add(g,x,y,z,color,yaw=0){
    g.rotateY(yaw).translate(x,y,z);
    const c=new T.Color(color), a=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)c.toArray(a,i);
    g.setAttribute('color',new T.BufferAttribute(a,3));
    parts.push(g);
  }
  function box(x,y,z,w,h,d,c,yaw){add(new T.BoxGeometry(w,h,d),x,y,z,c,yaw);}
  function finish(){
    const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.84}));
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
  return {add,box,finish};
}

function stop(ctx,p,id){
  const {box,add,finish}=batch();
  const wood=0x985231, iron=0x243e42, roof=0xa83225, cream=0xffda94;
  // Local x follows the road, z goes towards the water.
  box(0,-.58,12,36,1.45,6,0xaa8d6c);
  for(let i=-35;i<=35;i++){
    box(i*.50,.153,12,.49,.022,5.94,i%3===0?0xa97c55:0xb58c64);
  }
  // Yellow grass and low shrubs below the viewing platform.
  for(let j=0;j<130;j++){
    const x=Math.sin(j*49.46)*24,z=16+Math.abs(Math.sin(j*7.82))*19;
    const y=ctx.terrain.height(p.x-p.dx*x-p.rx*z,p.z-p.dz*x-p.rz*z)-p.y;
    if(y+p.y<level+.1) continue;
    const size=.32+.28*Math.sin(j*1.47);
    for(let i=-1;i<=1;i++){
      add(new T.ConeGeometry(.12+size*.28,.66+size,4).rotateZ(i*.45),
        x+i*.35,y+.18,z,j%4===0?0xb99e3b:0x82832b);
    }
  }
  for(let i=-18;i<=18;i+=2)box(i,.63,14.75,.09,1,.09,iron);
  for(const y of [.46,.81,1.14])box(0,y,14.75,36,.065,.07,iron);
  for(const i of [-6,5]){
    for(const a of [-.86,.86]) {
      box(i+a,.44,12.6,.09,.6,.45,iron);
      box(i+a,.86,12.4,.08,.58,.08,iron);
    }
    for(const h of [.89,1.07])box(i,h,12.39,2.2,.14,.06,wood);
    for(const d of [12.47,12.63,12.79])box(i,.75,d,2.2,.06,.14,wood);
  }
  for(const x of [9,13,-14,-10])for(const z of [10,13])box(x,1.54,z,.13,2.8,.13,iron);
  for(const x of [-12,11]){
    add(new T.ConeGeometry(3.4,1.15,4).rotateY(Math.PI/4),x,3.45,11.5,x<0?0x227069:roof);
    box(x,2.91,11.5,4.85,.14,4.85,cream);
  }
  box(11,.72,10.25,4,1.15,.74,0x226563);
  box(11,1.32,10.25,4.28,.1,.94,wood);
  box(11,1.5,13,4,2.7,.1,wood);
  for(let j=0;j<12;j++){
    box(9.13+j*.34,2.7,9.17,.34,.36,.12,j%2?cream:roof);
    add(new T.CylinderGeometry(.066,.047,.15,8),9.3+j*.115,1.45,10,cream);
  }
  for(const x of [11.6,12.25]){
    add(new T.SphereGeometry(.22,10,6),x,1.55,10.2,0xbabbab);
    add(new T.TorusGeometry(.15,.023,4,10),x,1.8,10.2,iron);
    add(new T.CylinderGeometry(.045,.08,.3,6).rotateZ(.95),x-.22,1.64,10.2,0xafab93);
  }
  const mesh=finish();
  mesh.rotation.y=Math.PI-p.a; mesh.position.set(p.x,p.y,p.z);
  const x=p.x-p.dx*11-p.rx*10,z=p.z-p.dz*11-p.rz*10;
  ctx.pools.set('tea'+id,[x,p.y,z,2,1.12,.46,9]);
  const lamp=new T.Mesh(new T.SphereGeometry(.14,8,6),new T.MeshBasicMaterial({color:0xffdb89}));
  lamp.position.set(11,2.43,10); mesh.add(lamp);
  return mesh;
}

function banks(rings){
  const {box,add,finish}=batch();
  let seed=316;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(const r of rings)for(const [x,z] of r){
    if(x>4800 && rand()>.18)continue;
    for(let i=0;i<5;i++){
      add(new T.ConeGeometry(.12,.65+rand()*1.4,3).rotateZ(rand()-.5),x+rand()*3,level+.25,z+rand()*2,rand()<.5?0x949435:0xd3a451);
    }
  }
  for(const [x,z] of [[4280,-11220],[4350,-11200],[4760,-12340],[4810,-12260],[5190,-11900]]){
    add(new T.CylinderGeometry(1,.65,.78,8).scale(3,1,1.12),x,level+.15,z,0xa73526);
    box(x,level+.6,z,4,.12,1.5,0xffdda1);
    for(const i of [-1.45,1.45])for(const a of [-.7,.7])box(x+i,level+1.24,z+a,.07,1.35,.07,0x225052);
    box(x,level+1.94,z,3.8,.16,1.98,0x15797a);
  }
  for(let j=-7;j<=7;j++){
    const x=5368+j*10;
    box(x,level-2,-10367,2.6,12,14,0xa69a7e);
    box(x,level+4,-10367,10,.9,7,0xe3d6b7);
    box(x,level+4.9,-10370,.11,1.3,.12,0x385353);
    box(x,level+5.52,-10370,10,.1,.12,0x385353);
    if(j<7)box(x+5,level-2,-10367,7.4,8,1.2,0x395555);
  }
  const mesh=finish(); mesh.castShadow=false;
  return mesh;
}

export async function createLake(ctx,{ride,route}){
  const rings=await ctx.loadMap('lake'), lake=reservoir(ctx,rings);
  lake.name='lake';ctx.scene.add(lake);
  const shore=banks(rings); lake.add(shore);
  const stops=[5600,7660].map((s,i)=>{
    const mesh=stop(ctx,route.south.at(s),i);
    lake.add(mesh);return mesh;
  });
  ctx.lakeStops=stops;
  let pan=0;
  return {update(dt){
    const {x,z}=ride.pos;
    lake.visible=z<-8550 && x<8620;
    for(const m of stops)m.visible=m.position.distanceToSquared(ride.pos)<500**2;
    const parked=ride.lat<-5 && ride.v<2 && ride.road.w>13 && !window.__game?.menu?.open;
    pan=T.MathUtils.damp(pan,parked?1:0,4,dt);
    if(pan>.001){
      ctx.camera.rotateY(1.55*pan);
      ctx.camera.position.x-=ride.road.rx*4.6*pan;
      ctx.camera.position.z-=ride.road.rz*4.6*pan;
      ctx.camera.position.y+=.48*pan;
      const e=new T.Euler().setFromQuaternion(ctx.camera.quaternion,"YXZ");
      e.z*=1-pan; e.x=T.MathUtils.lerp(e.x,-.06,pan); ctx.camera.quaternion.setFromEuler(e);
      ctx.camera.updateMatrixWorld();
    }
  }};
}
