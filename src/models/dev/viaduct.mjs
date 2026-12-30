// One page for both light settings. Run with tools/wp.
import { open,visit } from '../../../tools/browser.mjs';
const {browser,page}=await open({w:1024,h:576});
try {
  await visit(page,'shot=1&clean=1&q=medium&time=golden&dir=north&s=452');
  for(const [s,time] of [[452],[464],[475],[497],[618],[7010],[5870,'night'],[6170,'night']]){
    const counts=await page.evaluate(async ([s,time])=>{
      const G=__game,{ride,ctx,rig}=G;
      if(ctx.time.id!==time){
        while(!ctx.sky.prepare(time,6))await new Promise(requestAnimationFrame);
        ctx.time.set(time,true);
      }
      ride.go(G.route.toLoop('north',s),0);
      ride.v=0;
      ride.gaze=s<=475?0:-.17;
      rig.glance(s===452 ? .3:s===464 ? .65:s===475?1:0,s<=475 ? .7:0);
      rig.sync(true);
      if(!await G.settle())throw Error('Unsettled '+s);
      ctx.sunRig.force=2;
      const n=[];
      for(let i=0;i<10;i++){G.frame(.00001,false);n.push(__stats.triangles);}
      return Math.min(...n);
    },[s,time??'golden']);
    console.log(s,counts);
    await page.screenshot({path:process.env.OUT+'/'+s+'.jpg',quality:92});
  }
} finally {await browser.close();}
