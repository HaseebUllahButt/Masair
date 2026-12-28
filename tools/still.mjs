// node tools/still.mjs dist [--check]. Draw the same saddle view at both light settings.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { serve } from './start_server.mjs'
import { record } from './first_shaders.mjs'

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
const times = ['golden','night'], files = times.flatMap(t => [t, t+'-tall', t+'-small'])
if (process.argv.includes('--check')) {
  for (const time of files) if (!readFileSync(join(cache,time+'.webp')).equals(readFileSync(join(dir,time+'.webp')))) throw Error('Stale '+time+' picture')
  console.log('Street pictures match',key)
  process.exit(0)
}
const shaders=join(cache,'shaders.json')
if (!files.every(t=>existsSync(join(cache,t+'.webp'))) || !existsSync(shaders)) {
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
      const camera=await page.context().newCDPSession(page) // WebP: the same picture in half the bytes of a JPEG
      for(const quality of [70,62,54,47,40]) {
        data=Buffer.from((await camera.send('Page.captureScreenshot',{format:'webp',quality})).data,'base64')
        if(data.length<=40000)break
      }
      writeFileSync(join(cache,time+'.webp'),data)
      // object-fit: cover already clips the two sides on an upright phone.
      // Capture the same centre directly so the browser can skip those bytes.
      for (const [id,x,width,scale] of [['tall',460,360,1],['small',0,1280,.6]]) {
        const shot = await camera.send('Page.captureScreenshot', {
          format:'webp', quality:55, clip:{ x, y:0, width, height:600, scale }
        })
        writeFileSync(join(cache,time+'-'+id+'.webp'),Buffer.from(shot.data,'base64'))
      }
    }
    // and the first shaders of a usual start. Without them a start is 0.1 s slower, no more
    await page.close()
    writeFileSync(shaders,await record(await browser.newPage(),server.url).then(JSON.stringify,e=>{console.warn('The first shaders were not recorded:',e.message);return ''}))
  } finally { await browser?.close(); server.close() }
}
mkdirSync(dir,{recursive:true})
for(const time of files)writeFileSync(join(dir,time+'.webp'),readFileSync(join(cache,time+'.webp')))
const index=join(root,'index.html'), first=readFileSync(shaders,'utf8'), link=/<link id="firstShaders"[^>]*>\n/
if(first)writeFileSync(join(dir,'shaders.json'),first)
writeFileSync(index,readFileSync(index,'utf8').replace('/* stillSize */', `+ (matchMedia('(pointer: coarse)').matches ? innerWidth / innerHeight <= .6 ? '-tall' : '-small' : '')`).replace(/\.webp\?still=[\w-]+/g,'.webp?still='+key).replace(link,'').replace('<link rel="preload"',all=>(first?`<link id="firstShaders" rel="preload" as="fetch" crossorigin media="(pointer: fine)" href="./still/shaders.json?still=${key}">\n`:'')+all))
console.log('Street pictures',key)
