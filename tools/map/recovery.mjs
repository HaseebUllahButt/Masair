// Real page, with a silent worker or a tab frozen mid-load. Only shorten
// the watchdog in the fault test, so two failures fit in one short run.
import {open,base,args} from '../browser.mjs'
import assert from 'node:assert/strict'
const {browser,page,errors}=await open({w:360,h:718,mobile:true})
try{
  const ctx=page.context(), c=await ctx.newCDPSession(page)
  const ready=p=>p.waitForFunction(()=>window.__game&&window.__ready,null,{timeout:60000})
  if(args.silent){
    let loads=0
    await page.route(base+'/',async r=>{
      loads++
      const response=await r.fetch()
      const body=(await response.text()).replace('setTimeout(fail, 20000)','setTimeout(fail, 3500)')
      await r.fulfill({response,body})
    })
    await page.addInitScript(()=>{
      window.Worker=class extends Worker {
        postMessage(...a){if(sessionStorage.getItem('release'))super.postMessage(...a)}
      }
    })
    await page.goto(base+'/',{waitUntil:'commit'})
    await page.locator('#retry').waitFor({state:'visible',timeout:42000})
    assert.equal(loads,2)
    console.log('Silent worker: two starts, then Try again')
  }else{
    await c.send('Network.enable')
    await c.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:500000,uploadThroughput:500000})
    await page.goto(base+'/',{waitUntil:'commit'})
    await page.locator('#meter').waitFor({state:'attached'}) // it is hidden as soon as the button Ride is there
    const other=await ctx.newPage()
    await c.send('Page.setWebLifecycleState',{state:'frozen'})
    await other.goto(base+'/',{waitUntil:'commit'})
    await page.waitForTimeout(1500)
    await c.send('Page.setWebLifecycleState',{state:'active'})
    await page.bringToFront()
    // Only the newest tab rides. The older one wakes up, hears of it and waits for a click (src/core/tabs.js).
    await Promise.all([ready(other),page.locator('#lost button').waitFor({timeout:45000})])
    for(const p of [page,other])assert.equal(await p.evaluate(()=>sessionStorage.getItem('ride-start-retry')),null)
    await page.locator('#lost button').click()
    await Promise.all([ready(page),other.locator('#lost button').waitFor({timeout:45000})])
    console.log('After freeze and resume the newest tab is ready, and a click brings the older one back')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
