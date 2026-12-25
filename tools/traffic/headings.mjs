// Inspect both sunlit flanks under the same sun, sky, shadow maps and film as the ride.
// Run with the dev server started. Use --level=mid for the simpler models.
// Rows follow the car list, columns turn 45 degrees.
import { open, base, args } from '../browser.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const dir = args.out || 'shots/lead/r4/traffic/headings';
await mkdir(dir, { recursive: true });
const { browser, page, errors } = await open();
try {
  await page.route('**/side-check*', r => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }));
  await page.goto(base + '/side-check?q=medium&shot=1');
  const report = await page.evaluate(async level => {
    const {createCtx} = await import('/src/core/ctx.js');
    const {Post,Direct} = await import('/src/look/post.js');
    const {Fleet} = await import('/src/ride/fleet.js');
    const {cars} = await import('/src/models/cars.js');
    const {buildRoute} = await import('/src/core/route.js');
    const {Vector3, Matrix4, Euler} = await import('/node_modules/three/build/three.module.js');
    const canvas = document.querySelector('canvas'), ctx = await createCtx(canvas);
    const {scene, camera, renderer, sunRig, quality} = ctx;
    const route = buildRoute(await ctx.loadMap('route')), p = route.loop.at(route.toLoop('north',160), {});
    const origin = new Vector3(p.x,p.y,p.z), post = quality.short ? new Direct(renderer,quality) : new Post(renderer, quality, sunRig);
    const ids = Object.keys(cars), fleet = new Fleet({...ctx,models:cars}, ids);
    scene.add(fleet.group);
    const w = 416, h = 172;
    renderer.setSize(w,h);
    post.resize(w,h);
    camera.fov = 12;
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    ctx.sky.prepare('golden', 1);
    ctx.sky.fade(0);
    sunRig.fade(0);
    const sheet = document.createElement('canvas');
    sheet.width = w*8;
    sheet.height = h*ids.length;
    const draw = sheet.getContext('2d',{willReadFrequently:true});
    const mask = document.createElement('canvas');
    mask.width = sheet.width;
    mask.height = sheet.height;
    const delta = mask.getContext('2d');
    const rows = [];
    for (const [row,id] of ids.entries()) {
      const c = {kind:{id,age:0},d2:level === 'mid' ? 2500 : 144};
      fleet.take(c, () => 0.2);
      fleet.choose([c]);
      const scores = [];
      for (let j=0; j<8; j++) {
        const yaw = Math.atan2(p.dx,p.dz) + j*Math.PI/4;
        const rot = new Matrix4().makeRotationFromEuler(new Euler(-Math.atan(p.grade),yaw,0,'YXZ'));
        const eyeSide = new Vector3(1,0,0).applyMatrix4(rot).dot(sunRig.dir)>0 ? 1 : -1;
        camera.position.set(eyeSide*11.46,1.55,-3.55).applyMatrix4(rot).add(origin);
        camera.lookAt(origin.clone().add(new Vector3(0,cars[id].meta.height/2,0)));
        fleet.set(c,rot.setPosition(origin),0,0,0,0);
        fleet.done();
        const x = j*w, y = row*h;
        const render = receive => {
          fleet.body.receiveShadow = receive;
          sunRig.update(origin,new Vector3(p.dx,0,p.dz),camera);
          post.render(scene,camera);
          draw.drawImage(canvas,x,y);
          return draw.getImageData(x,y,w,h);
        };
        const off = render(false), on = render(true);
        let count = 0;
        for(let i=0;i<w*h;i++) {
          const d = Math.max(0,off.data[i*4+1]-on.data[i*4+1]);
          const u = i%w, v = Math.floor(i/w);
          if (d>=4 && Math.abs(u-w/2)<44 && v>h/2+4 && v<h/2+24) count++;
          off.data[i*4] = off.data[i*4+1] = off.data[i*4+2] = d*12;
        }
        delta.putImageData(off,x,y);
        scores.push(count);
      }
      rows.push([id,...scores]);
      fleet.drop(c);
    }
    return {rows, quality:quality.name, view:sheet.toDataURL(), shadows:mask.toDataURL()};
  }, args.level);
  if(errors.length) throw Error(errors.join('\n'));
  console.log(report.quality, 'Pixels darkened by 4 or more green levels in the central 87 by 19 patch');
  console.table(report.rows);
  for (const k of ['view','shadows'])
    await writeFile(dir+'/'+k+'.png', Buffer.from(report[k].split(',')[1],'base64'));
} finally {
  await browser.close();
}
