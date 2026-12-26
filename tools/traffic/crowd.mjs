// Run with pq pic. Only the private reference sheet uses photographs.
import { open, base, args } from '../browser.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const dir=args.out??'shots/lead/r12/traffic', refs='../.pindi-data/ref/traffic/crowd';
const rows={
  raviLoad:['Loaded Ravi','sacks3'],shehzore:['Shehzore','truck8'],tanker:['Water tanker','tanker0'],
  hiaceDoor:['HiAce wagon','hiaceDoor4'],qingqiFull:['Qingqi','qingqiFull4'],donkey:['Donkey cart','donkey6'],
  handcart:['Fruit cart','handcart4'],family:['Family','family1'],bikeLoad:['Bales','bikeLoad3'],
  scooter:['Electric scooter','scooter1'],delivery:['Delivery','delivery2']
};
await mkdir(dir,{recursive:true});
const {browser,page,errors}=await open({w:1280,h:720});
try {
  await page.route('**/crowd-check*',r=>r.fulfill({contentType:'text/html',body:'<canvas></canvas>'}));
  for(const time of ['golden','night']){
    await page.goto(base+'/crowd-check?q=high&shot=1&time='+time);
    const images=await page.evaluate(async ids=>{
      const {createCtx}=await import('/src/core/ctx.js');
      const {Post}=await import('/src/look/post.js');
      const {Fleet}=await import('/src/ride/fleet.js');
      const {VEHICLES}=await import('/src/models/vehicles.js');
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
        if(!fleet.take(c,()=>id==='scooter'||id==='delivery'?.79:.11))throw Error(id);
        fleet.choose([c]);
        for(const [tag,angle] of [['front',1.991],['back',.769]]){
          const d=Math.max(h*2.74,l*1.83);
          camera.position.set(Math.sin(angle)*d,h*.98,-Math.cos(angle)*d);
          camera.lookAt(0,h*.47,0);camera.fov=27;camera.updateProjectionMatrix();
          fleet.set(c,new T.Matrix4(),.32,0,0,f);
          fleet.done();sunRig.force=2;sunRig.update(origin,fwd,camera);
          post.render(scene,camera);
          images[id+'-'+tag]=canvas.toDataURL('image/jpeg',.97);
        }
        fleet.drop(c);
      }
      return images;
    },Object.keys(rows));
    for(const [key,data] of Object.entries(images))
      await writeFile(join(dir,time+'-'+key+'.jpg'),Buffer.from(data.split(',')[1],'base64'));
  }
  if(errors.length)throw Error(errors.join('\n'));
} finally {await browser.close();}
const magick=(...a)=>execFileSync('magick',a),font=execFileSync('fc-match',['-f','%{file}','sans']).toString();
const parts=[],bg='#18202a';
for(const [id,[title,ref]] of Object.entries(rows)){
  const line=join(dir,id+'.jpg');
  magick('-background',bg,'-font',font,'-fill','white','-pointsize','19','-gravity','center',
    '(' ,join(refs,ref+'.jpg'),'-resize','444x236','-extent','444x236','-gravity','south','-splice','0x35','-annotate','+0+7',title,')',
    ...['golden-front','golden-back','night-front','night-back'].map(view=>join(dir,view.replace('-','-'+id+'-')+'.jpg')),
    '+append','-quality','95',line);
  parts.push(line);
}
magick(...parts,'-append','-quality','95',join(dir,'crowd.jpg'));
