// PQ_FAST=1 pq pic taskset -c 4-9 node tools/start_time.mjs dist [--turns=5] [--mobile] [--time=night] [--stay=8000]
import { chromium } from 'playwright'
import { serve } from './start_server.mjs'
const args = Object.fromEntries(process.argv.slice(2).filter(a=>a.startsWith('--')).map(a=>a.slice(2).split('=')))
const turns = Number(args.turns??5), mobile = 'mobile' in args
if (!Number.isInteger(turns)||turns<1) throw Error('Use at least one turn')
const server = await serve(process.argv[2]??'dist'), rows = []
async function visit(context, stay = 0) { // stay: the rider rides so many ms before the page is closed. The game keeps its finished pieces for the next visit in these seconds
  const page = await context.newPage()
  try {
    page.on('pageerror', e=>console.error(e.message))
    await page.addInitScript(()=>{
      let press, shown, origin
      const tick = () => {
        const now=performance.now(), b=document.getElementById('ride'), img=document.getElementById('streetStill')
        const g=window.__game
        if (!press && b && !b.disabled && b.textContent==='Ride' && b.checkVisibility({visibilityProperty:true})) {
          if (img?.getAttribute('src') && !img.naturalWidth) return requestAnimationFrame(tick)
          if (!img && !window.__ready) return requestAnimationFrame(tick)
          shown=now
          press=performance.now()
          b.click()
          window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w',bubbles:true}))
        }
        if (press && g?.ride) {
          const {x,z}=g.ride.pos
          origin??={x,z}
          if(g.ui?.playing && g.ride.v>0 && Math.hypot(x-origin.x,z-origin.z)>.001) {
            window.startResult={screen:Math.round(shown),movement:Math.round(now),afterPress:Math.round(now-press)}
            return
          }
        }
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await page.goto(server.url+'?time='+(args.time??'golden'),{waitUntil:'commit'})
    await page.waitForFunction(()=>window.startResult||window.__failed,null,{timeout:180000})
    const result = await page.evaluate(()=>{if(window.__failed)throw Error(window.__failed);return window.startResult})
    await page.waitForTimeout(stay)
    return result
  } finally { await page.close() }
}
try {
  for(let i=0;i<turns;i++){
    const browser=await chromium.launch({executablePath:process.env.CHROME??'/usr/bin/chromium',args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=gl','--mute-audio']})
    try {
      const context=await browser.newContext(mobile?{viewport:{width:718,height:360},deviceScaleFactor:2.75,isMobile:true,hasTouch:true}:{viewport:{width:1688,height:883}})
      const cold=await visit(context,Number(args.stay??8000)),warm=await visit(context)
      console.log(i+1,{cold,warm})
      rows.push([cold.screen,cold.movement,warm.movement])
    } finally {await browser.close()}
  }
} finally {server.close()}
const limits=[400,1500,800], p40=limits.map((_,k)=>rows.map(row=>row[k]).sort((a,b)=>a-b)[Math.floor(rows.length*.4)])
console.log('40th percentile in ms, street and button, cold movement, repeat movement',p40,'limits',limits)
if (p40.some((v,i)=>v>=limits[i]))process.exitCode=1
