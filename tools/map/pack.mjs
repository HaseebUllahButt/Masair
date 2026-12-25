// Run after generating the lake. Keep the reference floats for offline checks.
import {readFileSync,writeFileSync} from 'node:fs'
import {withHeight} from '../../src/core/maps.js'
const dir='public/map/', read=n=>readFileSync(dir+n), json=n=>JSON.parse(read(n+'.json'))
const meta=json('terrain'), data=new Float32Array(read('terrain.bin').buffer)
const n=meta.nx*meta.nz, {nx,nz,x0,z0,step}=meta, H=Int32Array.from(data,v=>Math.round(v*200))
for(let i=0;i<n;i++)data[i]=H[i]/200
// A start needs only the land under the road and the city: the pieces of the map and 64 m round them. All other
// places repeat the last height of their row, which packs to nothing. The lake shows far hills: they have their own file.
const S=json('index').chunkSize, M=64, inside=new Uint8Array(n), at=(v,o,most,f)=>Math.min(most,Math.max(0,Math[f]((v-o)/step)))
for(const id of json('index').chunks){
  const [a,b]=id.split('_').map(Number)
  for(let j=at(b*S-M,z0,nz-1,'floor');j<=at((b+1)*S+M,z0,nz-1,'ceil');j++)
    inside.fill(1,j*nx+at(a*S-M,x0,nx-1,'floor'),j*nx+at((a+1)*S+M,x0,nx-1,'ceil')+1)
}
const E=H.slice()
for(let j=0;j<nz;j++){
  let v=E[j*nx+Math.max(0,inside.subarray(j*nx,j*nx+nx).indexOf(1))]
  if(!inside.subarray(j*nx,j*nx+nx).includes(1)){for(let i=0;i<nx;i++)E[j*nx+i]=j?E[(j-1)*nx+i]:0;continue}
  for(let i=0;i<nx;i++){const q=j*nx+i;if(inside[q])v=E[q];else E[q]=v}
}
/** each height as the step away from the slope of the three neighbours before it: mostly zero, so it packs to half the size */
function pack(h,nx){
  const n=h.length, out=Buffer.alloc(2*n+4), base=h[0]
  out.writeInt32LE(base)
  for(let i=0;i<n;i++){
    const x=i%nx, z=i>=nx, e=(h[i]-base)-(x&&z?h[i-1]+h[i-nx]-h[i-nx-1]-base:x?h[i-1]-base:z?h[i-nx]-base:0), v=(e<<1^e>>31)>>>0
    if(v>65535)throw Error('terrain step')
    out[4+i]=v;out[4+n+i]=v>>8
  }
  return out
}
const lake=meta.lake={i:at(2500,x0,nx-1,'floor'),j:at(-15000,z0,nz-1,'floor')};lake.nx=at(9700,x0,nx-1,'ceil')-lake.i+1;lake.nz=at(-9100,z0,nz-1,'ceil')-lake.j+1
const L=new Int32Array(lake.nx*lake.nz);for(let j=0;j<lake.nz;j++)for(let i=0;i<lake.nx;i++)L[j*lake.nx+i]=H[(lake.j+j)*nx+lake.i+i]
const coarse=withHeight({...meta,fine:[],data}),fine=new Float32Array(read('terrain_fine.bin').buffer)
for(const p of meta.fine)for(let j=0;j<p.nz;j++)for(let i=0;i<p.nx;i++){
  if(i&&j&&i<p.nx-1&&j<p.nz-1){fine[p.at+j*p.nx+i]=Math.round(fine[p.at+j*p.nx+i]*200)/200;continue}
  fine[p.at+j*p.nx+i]=coarse.height(p.x0+i*p.step,p.z0+j*p.step)
}
writeFileSync(dir+'terrain.bin',Buffer.from(data.buffer))
writeFileSync(dir+'terrain_fine.bin',Buffer.from(fine.buffer))
// the fine pieces, one after the other. The game puts their edges on the wide grid itself, so the file repeats the inner points there
const small=meta.fine.map(p=>{
  const h=new Int32Array(p.nx*p.nz), in_=(v,n)=>Math.min(n-2,Math.max(1,v))
  for(let j=0;j<p.nz;j++)for(let i=0;i<p.nx;i++)h[j*p.nx+i]=Math.round(fine[p.at+in_(j,p.nz)*p.nx+in_(i,p.nx)]*200)
  return pack(h,p.nx)
})
writeFileSync(dir+'fine.bin',Buffer.concat(small))
writeFileSync(dir+'height.bin',pack(E,nx))
writeFileSync(dir+'height_lake.bin',pack(L,lake.nx))
writeFileSync(dir+'terrain.json',JSON.stringify(meta))
writeFileSync(dir+'bus.json',JSON.stringify(json('index').chunks.flatMap(id=>json('chunks/'+id).points.filter(p=>p.kind==='bus_stop'))))
