// The six places of the comparison sheet: flock /tmp/pindi-gpu.lock node tools/map/lake/photos.mjs --time=golden
import {open, visit, args} from '../../browser.mjs';
import {mkdirSync} from 'node:fs';
const [w,h]=(args.size||'1120x630').split('x').map(Number);
const {browser,page,errors}=await open({w,h});
const time=args.time||'golden', folder=(args.out||'shots/lake')+'/'+time;
mkdirSync(folder,{recursive:true});
try {
  await visit(page,'shot=1&clean=1&dir=south&s=4395&lat=-3.4&q='+(args.q||'high')+'&time='+time);
  // park and west are the views from the two stops
  for(const [name,dir,d,lat] of [
    ['park'],['west'],['rawal','north',12200,-2],
    ['woods','north',14700,-2],['bend','north',16050,-2],['hills','north',19400,-2],
    ['glimpse','south',7640,-3.4],['bay','south',7770,-3.4]
  ].filter(p=>!args.at||args.at.split(',').includes(p[0]))){
    const stats=await page.evaluate(async ([name,dir,d,lat])=>{
      const g=window.__game;
      g.ctx.lake.visit.stop();
      if(dir)g.ride.go(g.route.toLoop(dir,d),lat);else g.ctx.lake.visit.go(name,true);
      g.rig.sync(true);g.traffic?.reset?.();
      if(!await g.settle(8500))throw Error('loading '+name);
      g.ctx.sunRig.force=2;
      for(let i=0;i<12;i++){g.frame(.16,false);await new Promise(requestAnimationFrame);}
      return window.__stats;
    },[name,dir,d,lat]);
    console.log(name,JSON.stringify(stats));
    await page.screenshot({path:folder+'/'+name+'.jpg',quality:91});
  }
  if(errors.length) process.exitCode=1;
} finally {await browser.close();}
