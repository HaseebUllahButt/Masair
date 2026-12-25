// Count actual network bodies, including worker files, on the same origin twice.
import http from 'node:http'
import {open,base,args} from '../browser.mjs'
let bytes=0,files=[]
const server=http.createServer((req,res)=>{
  http.get(new URL(req.url,base),{headers:req.headers},r=>{
    files.push(req.url)
    r.on('data',b=>bytes+=b.length)
    res.writeHead(r.statusCode,r.headers);r.pipe(res)
  })
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const {browser,page,errors}=await open({w:360,h:718,mobile:true})
try{
 const c=await page.context().newCDPSession(page)
 await c.send('Network.enable')
 await c.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:500000,uploadThroughput:500000})
 for(let n=0;n<2;n++){
   files=[];bytes=0
   if(n)await page.reload({waitUntil:'commit'})
   else await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'commit'})
   await page.waitForFunction(()=>document.querySelector('#ride')?.textContent==='Ride',null,{timeout:42000})
   console.log(n?'repeat':'cold',await page.evaluate(()=>Math.round(performance.now())),bytes,files.length,new Set(files).size,n?files.slice(0,6):'')
   await page.waitForTimeout(1200)
 }
 if(errors.length)process.exitCode=1
}finally{await browser.close();server.close()}
