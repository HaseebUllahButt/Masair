// The index lists streets and buildings. The ground continues beyond the
// last building. The worker can draw an empty neighbour from terrain alone.
export function groundIds(index,lines) {
  const ids=new Set(index.chunks),S=index.chunkSize??256
  if(!ids.size)return ids
  for(const {pts} of lines)for(let n=0;n<pts.length;n+=4){
    const [x,,z]=pts[n]
    for(let i=Math.floor((x-270)/S);i<=Math.floor((x+270)/S);i++)
      for(let j=Math.floor((z-270)/S);j<=Math.floor((z+270)/S);j++)
        ids.add(i+'_'+j)
  }
  return ids
}
