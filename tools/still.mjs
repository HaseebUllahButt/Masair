// node tools/still.mjs dist [--check]. Draw the same saddle view at both light settings.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { serve } from './start_server.mjs'

const root = process.argv[2] || 'dist', chrome = process.env.CHROME || '/usr/bin/chromium'
if (process.env.PINDI_STILL==='0') process.exit(0)
if (!existsSync(chrome)) { console.log('Chromium unavailable. Using the saved street pictures.'); process.exit(0) }
const hash = createHash('sha256').update(readFileSync(new URL(import.meta.url)))
for (const file of readdirSync(root,{recursive:true,withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))) {
  if (!file.isFile() || file.name.endsWith('.html') || file.parentPath===join(root,'still')) continue
  hash.update(join(file.parentPath,file.name).slice(root.length)).update(readFileSync(join(file.parentPath,file.name)))
}
const key = hash.digest('hex').slice(0,16)
const dir = join(root,'still'), cache = join('node_modules/.cache/pindi-still',key)
const times = ['golden','night']
if (process.argv.includes('--check')) {
  for (const time of times) if (!readFileSync(join(cache,time+'.jpg')).equals(readFileSync(join(dir,time+'.jpg')))) throw Error('Stale '+time+' picture')
  console.log('Street pictures match',key)
  process.exit(0)
}
if (!times.every(t=>existsSync(join(cache,t+'.jpg')))) {
  mkdirSync(cache,{recursive:true})
  const server = await serve(root)
  let browser
  try {
    browser = await chromium.launch({executablePath:chrome,args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=gl','--mute-audio']})
    const page = await browser.newPage({viewport:{width:1280,height:600}})
    page.on('pageerror',e=>console.error(e.message))
    await page.goto(server.url+'?shot=1&clean=1&quick=1&time=golden&q=medium&s=160&lat=-4')
    await page.waitForFunction(()=>window.__ready||window.__failed,null,{timeout:240000})
    for (const time of times) {
      await page.evaluate(async t=>{
        if (window.__failed) throw Error(window.__failed)
        const {ctx,frame,ride,rig}=window.__game
        ride.lat=1.1-ride.path.at(ride.s).w/2
        ride.place()
        rig.sync(true)
        const end=performance.now()+60000
        while (!ctx.sky.prepare(t,6) || (ctx.versions && !ctx.versions.turn(t==='golden'))) {
          if(performance.now()>end) throw Error('Light did not settle')
          await new Promise(requestAnimationFrame)
        }
        ctx.time.set(t,true)
        ctx.sunRig.force=2
        for(let i=0;i<12;i++)frame(.016,false)
      },time)
      let data
      for(const quality of [83,77,70,62,54,45]) {
        data=await page.screenshot({type:'jpeg',quality})
        if(data.length<=70000)break
      }
      writeFileSync(join(cache,time+'.jpg'),data)
    }
  } finally { await browser?.close(); server.close() }
}
mkdirSync(dir,{recursive:true})
for(const time of times)writeFileSync(join(dir,time+'.jpg'),readFileSync(join(cache,time+'.jpg')))
const index=join(root,'index.html')
writeFileSync(index,readFileSync(index,'utf8').replace(/\.jpg\?still=[\w-]+/g,'.jpg?still='+key))
console.log('Street pictures',key)
