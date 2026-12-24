import {open,visit} from '../../browser.mjs';
import assert from 'node:assert/strict';
const {browser,page,errors}=await open({w:1280,h:720});
try {
  await visit(page,'q=medium');
  await page.click('[data-set="place:lake"]');
  await page.evaluate(()=>window.__game.settle(9000));
  await page.click('#ride');
  await page.waitForTimeout(2100);
  const state=()=>page.evaluate(()=>{
    const {ride,menu,route}=window.__game;
    return {menu:menu.open,s:route.side(ride.s),lat:ride.lat,v:ride.v};
  });
  const a=await state(); console.log(a);
  assert(!a.menu && a.s.dir==='south' && Math.abs(a.s.s-5600)<3 && a.lat<-5);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(2200);
  const b=await state(); console.log(b);
  assert(b.v>0 && b.s.s>a.s.s && errors.length===0);
} finally {await browser.close();}
