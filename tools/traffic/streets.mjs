// Medium ride lighting, sky, material and camera. Use --studio to skip the Saddar views.
// Run with --draft=models/bikes,models/vehicle,ride/mix,ride/fleet,ride/traffic to inspect changes.
import { open, base, args, visit } from '../browser.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const dir = 'shots/lead/r4/traffic/';
const samples = {
  auto: ['../saddar/pairs/14_north_1085.jpg','243x270+555+268', -0.08],
  qingqi: ['models/qingqi0.jpg',null, 1.57],
  cd70: ['models/cd700.jpg',null, -1.57],
  cg125: ['models/cg1250.jpg',null, -1.57],
  delivery: ['traffic/delivery01.jpg',null, -0.68],
};
// The suffix is the driver number. Test both normal bikes and each load.
const ids = [...new Set([...Object.keys(samples), 'cd70-2','cd70-5','cd70-20','cg125-2','cg125-5',
  ...(args.ids?.split(',') ?? ['auto-2','auto-3'])])];
await mkdir(dir,{recursive:true});
const { browser, page, errors } = await open({w:1920,h:1080});
try {
  await page.route('**/street-check*', r => r.fulfill({contentType:'text/html',body:'<canvas></canvas>'}));
  await page.goto(base + '/street-check?q=medium&shot=1');
  const result = await page.evaluate(async ({ids,samples}) => {
    const {createCtx} = await import('/src/core/ctx.js');
    const {Post,Direct} = await import('/src/look/post.js');
    const {Fleet} = await import('/src/ride/fleet.js');
    const {bikes} = await import('/src/models/bikes.js');
    const T = await import('/node_modules/three/build/three.module.js');
    const canvas = document.querySelector('canvas'), ctx = await createCtx(canvas);
    const {scene, camera, renderer, sunRig, quality} = ctx;
    const post = quality.short ? new Direct(renderer,quality) : new Post(renderer,quality,sunRig);
    const fleet = new Fleet({...ctx,models:bikes},Object.keys(bikes));
    const floor = new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({color:0x737479,side:T.DoubleSide}));
    floor.rotation.x=-Math.PI/2;
    floor.receiveShadow=true;
    scene.add(fleet.group);
    scene.add(floor);
    const width=576,height=432;
    renderer.setSize(width,height);
    post.resize(width,height);
    camera.aspect=width/height;
    const origin=new T.Vector3(), fwd=new T.Vector3(0,0,1), images={};
    for (const name of ids) {
      const [id,number] = name.split('-'), c={kind:{id,age:0},id:+number||1};
      const swatch = id==='auto' ? [0.1,0.5,0.8][(+number||1)-1] : 0.61;
      if (!fleet.take(c,()=>swatch)) throw Error(id);
      function shot(tag, angle, d, lens, eye) {
        c.d2=d*d;
        fleet.choose([c]);
        const y=bikes[id].meta.height*0.5;
        camera.position.set(Math.sin(angle)*d,eye,-Math.cos(angle)*d);
        camera.lookAt(0,y,0);
        camera.fov=lens;
        camera.updateProjectionMatrix();
        fleet.set(c,new T.Matrix4().makeRotationY(-Math.PI*0.19),0,0,0,0.1);
        fleet.done();
        sunRig.update(origin,fwd,camera);
        post.render(scene,camera);
        images[name+'-'+tag]=canvas.toDataURL('image/jpeg',0.97);
      }
      const pose=samples[id][2]+Math.PI*0.19;
      shot('match',pose,5,id==='auto'?28:id==='qingqi'?34:25,id==='auto'?1.41:1.12);
      for(const d of [8,15,30]) shot(d+'m',0.1,d,18,1.55);
      shot('front',Math.PI+0.12,5.5,26,1.32);
      shot('rear',Math.PI*0.19,4.5,31,1.27);
      fleet.drop(c);
    }
    return images;
  },{ids,samples});
  const save = async images => {
    for(const [key,pic] of Object.entries(images))
      await writeFile(dir+key+'.jpg',Buffer.from(pic.split(',')[1],'base64'));
  };
  await save(result);
  if (!args.studio) {
    await visit(page, 'shot=1&clean=1&s=985&q=medium&dir=north');
    const street = await page.evaluate(ids => {
      const {ctx,traffic,ride,frame,THREE:T} = window.__game;
      traffic.reset();
      traffic.staged=true;
      const fleet=traffic.fleet, images={}, screen=ctx.renderer.domElement;
      const target=document.createElement('canvas');
      target.width=576;
      target.height=432;
      const draw=target.getContext('2d');
      for(const id of ids) {
        const c={kind:{id,age:0},id:1};
        if (!fleet.take(c,()=>id==='auto'?0.1:0.61)) throw Error(id);
        for(const d of [8,15,30]) {
          const p=ride.path.at(ride.s+d,{}), l=ride.lat+1.3;
          const pos=new T.Vector3(p.x+p.rx*l,p.y+0.045,p.z+p.rz*l);
          c.d2=d*d;
          fleet.choose([c]);
          const pose = new T.Euler(-Math.atan(p.grade),Math.atan2(p.dx,p.dz)+0.21,0,'YXZ');
          fleet.set(c,new T.Matrix4().makeRotationFromEuler(pose).setPosition(pos),0,0,0,0.25);
          fleet.done();
          frame(0,false);
          pos.y+=c.fleet.size[1]/2;
          pos.project(ctx.camera);
          const x=screen.width*(0.5+0.5*pos.x), y=screen.height*(0.5-0.5*pos.y);
          draw.drawImage(screen,x-192,y-144,384,288,0,0,576,432);
          images[id+'-'+d+'m']=target.toDataURL('image/jpeg',0.97);
        }
        fleet.drop(c);
      }
      return images;
    }, Object.keys(samples));
    await save(street);
  }
  if (errors.length) throw Error(errors.join('\n'));
} finally { await browser.close(); }
for(const name of ids) {
  const [file,crop]=samples[name.split('-')[0]];
  const ref=file.startsWith('../')?dir+file:'../.pindi-data/ref/'+file;
  execFileSync('magick',['(',ref,...(crop?['-crop',crop,'+repage']:[]),'-resize','576x432','-gravity','center','-background','#ecebeb','-extent','576x432',')',
    ...['match','8m','15m','30m','front'].map(k=>dir+name+'-'+k+'.jpg'),'+append','-quality','96',dir+name+'-line.jpg']);
}

execFileSync('magick',[...Object.keys(samples).map(id=>dir+id+'-line.jpg'),'-append','-quality','95',dir+'street-review.jpg']);
execFileSync('magick',['montage',...ids.filter(id=>id.includes('-')).flatMap(id=>[dir+id+'-match.jpg',dir+id+'-rear.jpg']),
  '-tile','4x','-geometry','480x360+1+1',dir+'street-variants.jpg']);
