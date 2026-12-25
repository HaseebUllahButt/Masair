import {open,base,args} from './browser.mjs'
const {browser,page,errors}=await open({w:844,h:390,mobile:true})
try{
 const c=await page.context().newCDPSession(page)
 await c.send('Network.enable')
 if(!args.fast) await c.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:500000,uploadThroughput:500000})
 // A fresh context has no warm files. Count packed response bodies, including worker requests.
 const sizes={},seen=new Set(),jobs=[]
 await page.addInitScript(()=>{
   window.stages=[]
   new MutationObserver(()=>{
     const label=document.getElementById('ride')?.textContent
     if(label && label!==stages.at(-1)?.[0])stages.push([label,Math.round(performance.now())])
   }).observe(document,{childList:true,subtree:true})
 })
 page.on('requestfailed',r=>console.error(r.url(),r.failure()))
 page.on('response',r=>{
  const p=new URL(r.url()).pathname
  jobs.push(r.headerValue('content-length').then(n=>{
   const k=p.includes('/chunks/')?'chunks':p.startsWith('/assets/')?'code':p
   sizes[k]=(sizes[k]||0)+Number(n)
   seen.add(p)
  }))
 })
 await page.goto(base+'/',{waitUntil:'commit'})
 const ready=await page.waitForFunction(()=>document.querySelector('#ride')?.textContent==='Ride',null,{timeout:52000,polling:30}).catch(()=>null)
 const stages=await page.evaluate(()=>window.stages)
 const ms=stages.find(s=>s[0]==='Ride')?.[1]??52000
 console.log(stages)
 const count=jobs.length
 if(ready && !await page.evaluate(()=>!!window.__game.city && window.__settled)) throw Error('Incomplete scenery')
 await Promise.all(jobs)
 console.log({ms,count,unique:seen.size,bytes:Object.values(sizes).reduce((a,b)=>a+b,0),sizes})
 if(!ready) throw Error('Ride did not appear within 52 seconds')
 if(args.lake){
   await page.click('[data-set="place:lake"]')
   await page.waitForFunction(()=>window.__game.ctx.lake && !document.querySelector('#ride').disabled,null,{timeout:28000})
   console.log('Lake ready',await page.evaluate(()=>Math.round(performance.now())))
 }
 if(args.photo){await page.click('#ride');await page.waitForTimeout(800);await page.screenshot({path:args.photo})}
 if(!args.fast && (ms>15000 || Object.values(sizes).reduce((a,b)=>a+b,0)>3500000))process.exitCode=1
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
