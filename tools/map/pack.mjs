// Run after generating the lake. Keep the reference floats for offline checks.
import {readFileSync,writeFileSync} from 'node:fs'
import {withHeight} from '../../src/core/maps.js'
const dir='public/map/', read=n=>readFileSync(dir+n), json=n=>JSON.parse(read(n+'.json'))
const meta=json('terrain'), data=new Float32Array(read('terrain.bin').buffer)
const n=meta.nx*meta.nz, packed=Buffer.alloc(2*n+4)
const base=Math.round(data[0]*200)
packed.writeInt32LE(base)
const H=new Int32Array(n), nx=meta.nx
for(let i=0;i<n;i++){
  const h=H[i]=Math.round(data[i]*200)-base, x=i%nx, z=i>=nx
  // the step away from the slope of the three neighbours before it: mostly zero, so it packs to half the size
  const e=h-(x&&z?H[i-1]+H[i-nx]-H[i-nx-1]:x?H[i-1]:z?H[i-nx]:0), v=(e<<1^e>>31)>>>0
  if(v>65535)throw Error('terrain step')
  packed[4+i]=v;packed[4+n+i]=v>>8
  data[i]=(h+base)/200
}
const coarse=withHeight({...meta,fine:[],data}),fine=new Float32Array(read('terrain_fine.bin').buffer)
for(const p of meta.fine)for(let j=0;j<p.nz;j++)for(let i=0;i<p.nx;i++){
  if(i&&j&&i<p.nx-1&&j<p.nz-1)continue
  fine[p.at+j*p.nx+i]=coarse.height(p.x0+i*p.step,p.z0+j*p.step)
}
writeFileSync(dir+'terrain.bin',Buffer.from(data.buffer))
writeFileSync(dir+'terrain_fine.bin',Buffer.from(fine.buffer))
writeFileSync(dir+'height.bin',packed)
writeFileSync(dir+'bus.json',JSON.stringify(json('index').chunks.flatMap(id=>json('chunks/'+id).points.filter(p=>p.kind==='bus_stop'))))
