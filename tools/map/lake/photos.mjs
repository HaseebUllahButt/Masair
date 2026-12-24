import {open, visit, args} from '../../browser.mjs';
import {mkdirSync} from 'node:fs';
const {browser,page,errors}=await open({w:1120,h:630});
const time=args.time||'golden', folder='shots/lake/'+time;
mkdirSync(folder,{recursive:true});
try {
  await visit(page,'shot=1&clean&dir=south&s=5600&lat=-6.2&q=high&time='+time);
  for(const [name,dir,d,lat] of [
    ['park','south',5600,-6.2],['west','south',7660,-6.2],['rawal','north',12200,-2],
    ['woods','north',14700,-2],['bend','north',16050,-2],['hills','north',19400,-2]
  ]){
    const stats=await page.evaluate(async ([dir,d,lat])=>{
      const g=window.__game;
      g.ride.go(g.route.toLoop(dir,d),lat);g.rig.sync(true);g.traffic?.reset?.();
      if(!await g.settle(8500))throw Error('loading '+d);
      g.ctx.sunRig.force=2;
      for(let i=0;i<9;i++)g.frame(.16,false);
      return window.__stats;
    },[dir,d,lat]);
    console.log(name,JSON.stringify(stats));
    await page.screenshot({path:folder+'/'+name+'.jpg',quality:91});
  }
  if(errors.length) process.exitCode=1;
} finally {await browser.close();}
