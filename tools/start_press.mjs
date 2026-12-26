// pq pic node tools/start_press.mjs dist
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { serve } from './start_server.mjs'

const server = await serve(process.argv[2] ?? 'dist')
let browser
try {
  browser = await chromium.launch({executablePath:process.env.CHROME ?? '/usr/bin/chromium',
    args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=gl','--mute-audio']})
  for (const early of [true,false]) {
    const time = early ? 'night' : 'golden'
    const page = await browser.newPage({viewport:{width:844,height:390},hasTouch:early,isMobile:early})
    const pictures = [], errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if (/\/still\/\w+\.webp/.test(r.url())) pictures.push(new URL(r.url()).pathname)})
    await page.addInitScript(()=>{
      window.sounds = []
      window.AudioContext = class extends AudioContext {
        constructor(...args) { super(...args); window.sounds.push(this) }
      }
    })
    let start
    const gate = new Promise(ok=>{ start=ok })
    if (early) await page.route('**/assets/main-*.js',async r=>{ await gate; await r.continue() }) // the entry and the game itself
    await page.goto(server.url+'?time='+time,{waitUntil:'commit'})
    await page.waitForFunction(()=>window.startView?.naturalWidth && window.rideLoad)
    assert.equal(await page.isVisible('#loader'),false)
    if (early) {
      await page.tap('#ride')
      assert.equal(await page.isVisible('#loader'),false)
      await page.waitForSelector('#loader',{state:'visible',timeout:4000})
      start()
    } else {
      await page.waitForFunction(()=>window.__ready)
      assert.equal(await page.evaluate(()=>rideLoad.pressed),false)
      await page.click('#ride')
    }
    await page.waitForFunction(()=>window.__game?.ui?.playing && !document.getElementById('streetStill') && sounds[0]?.state==='running',null,{timeout:60000})
    assert.deepEqual(await page.evaluate(()=>rideLoad.press),{time,place:'city'})
    assert.deepEqual(pictures,['/still/'+time+'.webp'])
    for (const state of ['suspended','running']) {
      await page.keyboard.press('m')
      await page.waitForFunction(s=>sounds[0].state===s,state,{timeout:10000})
    }
    assert.equal(await page.evaluate(()=>sounds.length),1)
    assert.deepEqual(errors,[])
    console.log(time, early?'early tap':'late click','one picture, one sound context, mute and unmute passed')
    await page.close()
  }
} finally { await browser?.close(); server.close() }
