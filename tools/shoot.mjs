// pq pic node tools/shoot.mjs --at=n330,s330,north:2140:-50,south:19000 --time=golden,night
// pq pic node tools/shoot.mjs --dir=both --from=0 --to=600 --step=150 --views=-60,0,60
// --base=old=http://127.0.0.1:5310,new=http://127.0.0.1:5200 saves matching views side by side.
import { args, base, open } from './browser.mjs'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const out = args.out ?? 'shots/shoot'
const [w,h] = (args.size ?? '1120x630').split('x').map(Number)
const times = (args.time ?? 'golden').split(',').map(t => t === 'day' ? 'golden' : t)
if (!times.every(t => ['golden','night'].includes(t))) throw Error('Use golden or night')
const builds = (args.base ?? base).split(',').map(spec => {
  const [,name = '',url] = /^(?:([\w-]+)=)?(https?:\/\/.+)$/.exec(spec) ?? []
  if (!url) throw Error('Expected --base=http://host or --base=old=http://host,new=http://host')
  return {name,url,dir:join(out,name)}
})
if (builds.length > 1 && (builds.some(b=>!b.name) || new Set(builds.map(b=>b.name)).size !== builds.length))
  throw Error('Give each build a different name')

const views = (args.views ?? '0').split(',').map(Number)
const shots = new Map()
function add(dir, s, paired, yaw, lat) {
  if (![s,yaw,lat ?? 0].every(Number.isFinite) || s < 0) throw Error('Invalid place or angle')
  const label = (paired ? 's' : dir) + s + '_y' + yaw + (lat == null ? '' : '_lat'+lat)
  shots.set(label,{label,dir,s,paired,yaw,lat})
}
if (args.at) {
  for (const spec of args.at.split(',')) {
    const match = /^(north:|south:|n|s)(\d+(?:\.\d+)?)(?::(-?[\d.]+))?(?::(-?[\d.]+))?$/.exec(spec)
    if (!match) throw Error('Expected n330,s330 or north:330:60:1.5')
    const [,side,m,y,lat] = match
    for (const a of y == null ? views : [+y])
      add(side.startsWith('s')?'south':'north',+m,side==='s',a,lat == null ? null : +lat)
  }
} else {
  const from = Number(args.from ?? 0), to = Number(args.to ?? from), step = Number(args.step ?? 100)
  const dir = args.dir ?? 'north'
  if (![from,to,step].every(Number.isSafeInteger) || step<=0 || to<from || !['north','south','both'].includes(dir))
    throw Error('Invalid --dir, --from, --to or --step')
  for (let s=from; s<=to; s+=step) for (const a of views) {
    if (dir !== 'south') add('north',s,false,a)
    if (dir !== 'north') add('south',s,dir==='both',a)
  }
}

// These functions run inside the game page. Keep one rider and all loaded assets.
async function setTime(time) {
  const {ctx} = window.__game
  if (ctx.time.id === time) return
  const end = performance.now()+60000
  while (!ctx.sky.prepare(time,6) || (ctx.versions && !ctx.versions.turn(time==='golden'))) {
    if (performance.now()>end) throw Error('Lighting timeout')
    await new Promise(requestAnimationFrame)
  }
  ctx.time.set(time,true)
}
async function move({dir,s,paired,yaw,lat}) {
  const game = window.__game
  const {route,ride,rig,ctx,traffic,THREE} = game
  if (s > route[paired?'north':dir].length) throw Error('Outside the road: '+s)
  if (paired) {
    const p = route.north.at(s)
    s = route.south.nearest(p.x,p.z).s
  }
  const metre = route.toLoop(dir,s)
  const p = ride.path.at(metre)
  lat ??= -p.w/2+.25+(p.w-.5)/p.lanes*1.5
  const moved = game.lastMetre !== metre || game.lastLat !== lat
  if (moved) {
    ride.go(metre,lat)
    ride.v = 0
    rig.sync(true)
    if (!await game.settle()) throw Error('Scenery timeout at '+dir+' '+s+', missing: '+(game.ground.ready()?'':'road or land, ')+(game.city?.lacks?.(ride.pos,420)||'near houses, a landmark or a place in full detail'))
    rig.sync(true)
    if (traffic?.drivers?.kinds.length) traffic.warp(4)
    game.lastMetre = metre
    game.lastLat = lat
  }
  const render = rig.render, up = new THREE.Vector3(0,1,0)
  rig.render = function () {
    const state = render.call(this)
    ctx.camera.rotateOnWorldAxis(up,-yaw*Math.PI/180)
    ctx.camera.updateMatrixWorld(true)
    return state
  }
  try {
    // Cover the ten-frame Metro visibility refresh after each jump.
    ctx.sunRig.force = 2
    for (let i=0;i<(moved?11:2);i++) game.frame(.016,false)
    await new Promise(requestAnimationFrame)
  } finally { rig.render = render }
}

async function combine(images) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')
  const list = await Promise.all(images.map(async data => {
    const image = new Image()
    image.src = 'data:image/jpeg;base64,' + data
    await image.decode()
    return image
  }))
  canvas.width = list[0].width*list.length
  canvas.height = list[0].height
  list.forEach((image,i)=>g.drawImage(image,i*image.width,0))
  return canvas.toDataURL('image/jpeg',.94).split(',')[1]
}

const {browser,page,errors} = await open({w,h,mobile:!!args.mobile})
try {
  let starts = 0, count = 0
  const files = new Set()
  for (const build of builds) {
    mkdirSync(build.dir,{recursive:true})
    let started = false
    for (const time of times) for (const shot of shots.values()) {
      const name = time+'_'+shot.label+'.jpg'
      files.add(name)
      const path = join(build.dir,name)
      if (args.skip && existsSync(path)) continue
      if (!started) {
        const params = new URLSearchParams(args.query)
        for (const [key,value] of Object.entries({shot:1,clean:1,q:args.q??'high',time,dir:shot.paired?'north':shot.dir,s:shot.s}))
          params.set(key,value)
        const url = new URL('index.html',build.url.replace(/\/?$/,'/'))
        url.search = params.toString()
        await page.goto(url.href,{waitUntil:'commit'})
        await page.waitForFunction(()=>window.__ready||window.__failed,null,{timeout:300000})
        const error = await page.evaluate(()=>window.__failed)
        if (error) throw Error(error)
        starts++
        started = true
      }
      await page.evaluate(setTime,time)
      await page.evaluate(move,shot)
      await page.screenshot({path,type:'jpeg',quality:88})
      count++
    }
  }
  if (builds.length>1) for (const name of files) {
    const images = builds.map(b=>readFileSync(join(b.dir,name),'base64'))
    writeFileSync(join(out,name),Buffer.from(await page.evaluate(combine,images),'base64'))
  }
  console.log(starts,'starts,',count,'pictures,',errors.length,'errors in',out)
  if (errors.length) process.exitCode = 1
} finally { await browser.close() }
