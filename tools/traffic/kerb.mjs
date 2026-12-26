// Browser check. Place two temporary city vehicles on the same test strip.
// Drive into their real parked walls. No city plan or saved ride changes.
import {mkdir,writeFile} from 'node:fs/promises';
import {open,visit,base} from '../browser.mjs';
import assert from 'node:assert/strict';
const {browser,page,errors}=await open({w:960,h:540});
try {
  const dir='shots/traffic/kerb';
  await mkdir(dir,{recursive:true});
  await page.route('**/crowd-check*',r=>r.fulfill({contentType:'text/html',body:'<canvas></canvas>'}));
  for(const time of ['golden','night']){
    await page.goto(base+'/crowd-check?q=high&shot=1&time='+time);
    const images=await page.evaluate(async day=>{
      const {createCtx}=await import('/src/core/ctx.js');
      const {Post}=await import('/src/look/post.js');
      const {Fleet}=await import('/src/ride/fleet.js');
      const {MODELS:VEHICLES}=await import('/src/models/index.js');
      const ids=Object.keys(VEHICLES).filter(id=>id.startsWith('isb')||id.startsWith('park-')&&day);
      const T=await import('/node_modules/three/build/three.module.js');
      const canvas=document.querySelector('canvas'),ctx=await createCtx(canvas);
      const {scene,camera,renderer,sunRig,quality,time}=ctx;
      const post=new Post(renderer,quality,sunRig),f=time.fade;
      ctx.sky.fade(f);sunRig.fade(f);post.night=f;
      const fleet=new Fleet({...ctx,models:VEHICLES},ids);
      scene.add(fleet.group);
      const floor=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({color:0x878579}));
      floor.rotation.x=-Math.PI/2;floor.updateMatrixWorld(true);floor.receiveShadow=true;scene.add(floor);
      const width=648,height=396;
      renderer.setSize(width,height);post.resize(width,height);camera.aspect=width/height;
      const origin=new T.Vector3(),fwd=new T.Vector3(0,0,1),images={};
      for(const id of ids){
        const c={kind:{id,age:0},id:1,d2:48};
        const {height:h,length:l}=VEHICLES[id].meta;
        if(!fleet.take(c,()=>.11))throw Error(id);
        fleet.choose([c]);
        const a=fleet.data.image.data;
        new T.Color(VEHICLES[id].meta.paint).toArray(a,c.slot*12+4);
        if(id==='park-auto')new T.Color(0x164198).toArray(a,c.slot*12+8);
        for(const [tag,angle] of [['front',2.19],['back',.818]]){
          const d=Math.max(h*2.6,l*1.48);
          camera.position.set((id==='isbMetro'?-1:1)*Math.sin(angle)*d,h*.98,-Math.cos(angle)*d);
          camera.lookAt(0,h*.47,0);camera.fov=27;camera.updateProjectionMatrix();
          fleet.set(c,new T.Matrix4(),.32,0,0,f);
          fleet.done();sunRig.force=2;sunRig.update(origin,fwd,camera);
          post.render(scene,camera);
          images[id+'-'+tag]=canvas.toDataURL('image/jpeg',.97);
        }
        fleet.drop(c);
      }
      return images;
    },time==='golden');
    for(const [key,data] of Object.entries(images))
      await writeFile(dir+'/'+time+'-'+key+'.jpg',Buffer.from(data.split(',')[1],'base64'));
  }
  await visit(page,'shot=1&clean=1&q=medium&s=5450');
  const result=await page.evaluate(async()=>{
    const {Parked,FIT}=await import('/src/city/parked.js');
    const {PARKED}=await import('/src/city/sizes.js');
    const {ride,traffic,ctx,rig,THREE}=__game;
    const group=new THREE.Group(), city=new Parked(ctx,group,2);
    const c=traffic.crash, W=c.world, start=ride.s, list=[];
    ctx.scene.add(group);
    // A short perpendicular approach keeps automatic steering from rejoining the traffic lane.
    const gap=1.35;
    for (const id of ['mehran','park-delivery']){
      const key='impact', type=PARKED.push(key)-1;
      FIT[key]={[id]:1};
      try {
        traffic.reset(); traffic.staged=true;
        ride.go(start,-2);rig.sync(true);
        const origin=ride.pos.clone(), heading=ride.heading+Math.PI/2;
        const x=Math.cos(heading),z=Math.sin(heading), length=ctx.models[id].meta.length;
        const point=origin.clone().addScaledVector(new THREE.Vector3(x,0,z),gap+length/2);
        const data=new Float32Array([point.x,origin.y,point.z,x,z,type,31]);
        city.set(key,data);city.update(origin);
        const wall=city.walls(data);
        W.add(wall);W.work(100);
        const a=origin.clone().setY(origin.y+.52), b=point.clone().setY(a.y);
        const distance=W.cast(a,b,false)*a.distanceTo(b);
        ride.release();ride.heading=heading;ride.v=13;c.full=true;
        const base=c.count.fall, touch=c.count.touch;
        for(let j=0;j<18&&!c.falling;j++)ride.update(1/120,{steer:0,brake:0,throttle:0});
        list.push({id,distance,gap,loose:ride.loose,speed:ride.v,touch:c.count.touch-touch,hit:c.last?.kind,drawn:city.all[0]?.slot>=0,fall:c.count.fall>base,travel:origin.distanceTo(ride.pos)});
        W.drop(wall);wall.geometry.dispose();city.set(key,null);
      } finally {delete FIT[key];PARKED.pop();}
    }
    group.removeFromParent();city.dispose();
    return list;
  });
  console.log(result);
  for(const row of result)assert(row.drawn&&Math.abs(row.distance-row.gap-.03)<.015&&row.fall&&row.hit==='wall'&&row.travel>.35&&row.travel<row.gap,row.id);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
