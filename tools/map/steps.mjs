/** each height as the step away from the slope of the three neighbours before it: mostly zero, so it packs to half the size. unpack() in src/core/maps.js reads it */
export function pack(h,nx){
  const n=h.length, out=Buffer.alloc(2*n+4), base=h[0]
  out.writeInt32LE(base)
  for(let i=0;i<n;i++){
    const x=i%nx, z=i>=nx, e=(h[i]-base)-(x&&z?h[i-1]+h[i-nx]-h[i-nx-1]-base:x?h[i-1]-base:z?h[i-nx]-base:0), v=(e<<1^e>>31)>>>0
    if(v>65535)throw Error('terrain step')
    out[4+i]=v;out[4+n+i]=v>>8
  }
  return out
}
