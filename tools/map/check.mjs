import {spawnSync} from 'node:child_process'
import {readFileSync, statSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='public/map/'
const json=file=>JSON.parse(readFileSync(dir+file+'.json','utf8'))
const {chunks,start}=json('index')
const {lines}=json('route')
const {track,stations}=json('metro')
const {nx,nz}=json('terrain')
assert.equal(nx*nz*4,statSync(dir+'terrain.bin').size)
const files=new Set(chunks)
assert.equal(files.size,chunks.length)
for(const key of chunks) json('chunks/'+key)
assert.equal(lines.length,2)
for(const {id,pts} of [...lines,{id:'metro',pts:track}]){
  let angle,grade=0,kink=0,length=0
  for(const [i,[x,y,z]] of pts.entries()){
    if(id!=='metro')assert(files.has(Math.floor(x/256)+'_'+Math.floor(z/256)))
    if(!i) continue
    const [u,v,w]=pts[i-1]
    const d=Math.hypot(u-x,w-z)
    assert(d>1&&d<(id==='metro'?9:5),id+' spacing '+i)
    length+=d
    grade=Math.max(grade,Math.abs(y-v)/d)
    const bearing=Math.atan2(x-u,w-z)
    if(angle!=null)kink=Math.max(kink,Math.acos(Math.min(1,Math.cos(bearing-angle))))
    angle=bearing
  }
  console.log(id,length.toFixed(0)+' m', (100*grade).toFixed(2)+'%',(kink*180/Math.PI).toFixed(2)+' degrees')
  assert(length>9500 && grade<.061 && kink<(id==='metro'?.55:.21),id)
}
assert(Number.isFinite(start.heading)&&stations.length>=10)
const result=spawnSync('python3',['-I','tools/map/check.py'],{stdio:'inherit'})
process.exitCode=result.status??1
