// Waris Khan, northbound November ride f054–057. Both landings open
// directly onto the roofed stairs. Dimensions are in the hall's axes.
export function warisEntrance(k, entry, side, board, lod, tube) {
  const {box, quad, sign} = k;
  const [x,z,,rise,,ground,run] = entry;
  const white=0xfbfaf4, red=0xf04824, grey=0x979994, dark=0x555859;
  const edge=x+side*1.8, start=side*7.7, w=Math.abs(edge-start);
  const center=(edge+start)/2, end=z+run, floor=9-rise+.09;
  const C=lod===2?'body':'concrete';
  if(lod===2){
    box(center,11.02,z,w,3.06,3.1,red);
    const len=run-1.55, angle=Math.atan2(9.6-floor,len);
    box(x,(floor+9.6)/2+1.52,(z+1.55+end)/2,3.58,2.9,Math.hypot(9.6-floor,len),grey,0,C,angle);
    return;
  }
  box(center,9.33,z,w,.54,3.1,grey,0,C);
  box(center,12.58,z,w,.21,3.32,red);
  // Tall folded fascia. Leave the stair throat clear under the inner rail.
  for(const t of [-1,1]){
    const d=z+t*1.55, span=t<0?w:w-3.6, m=start+side*span/2;
    box(center,12.12,d,w,1.13,.16,red);
    box(m,9.75,d,span,.28,.14,white);
    box(m,10.42,d,span,.08,.1,white);
    const bays=Math.ceil(span/2.24), step=side*span/bays;
    for(let i=0;i<bays;i++){
      const a=start+i*step,b=a+step;
      for(const [h,j] of [[9.83,11.6],[11.6,9.83]])
        quad([a,h-.11,d],[b,j-.11,d],[b,j+.11,d],[a,h+.11,d],white);
      if(i)box(a,10.72,d,.11,1.76,.1,white);
    }
  }
  const mid=(floor+9.6)/2, split=(z+1.55+end-1.2)/2;
  const levels=[[z+1.55,9.6],[split-.62,mid],[split+.62,mid],[end-1.2,floor],[end,floor]];
  for(let i=1;i<levels.length;i++){
    const [a,y]=levels[i-1],[b,h]=levels[i], angle=Math.atan2(y-h,b-a);
    const band=(u,height,width,depth,col,key)=>
      box(u,(h+y)/2+height,(a+b)/2,width,depth,Math.hypot(y-h,b-a),col,0,key,angle);
    band(x,2.97,3.79,.24,red);
    band(x,-.19,3.58,.35,grey,C);
    for(const t of [-1,1]){
      const u=x+t*1.73;
      band(u,.08,.14,.24,white);
      band(u,1.02,.09,.09,white);
      if(lod)continue;
      band(u,.68,.05,.06,white);
      for(let j=1,n=Math.ceil((b-a)/.24);j<n;j++){
        const d=a+(b-a)*j/n,v=y+(h-y)*j/n;
        quad([u,v,d],[u,v+1,d],[u,v+1,d+.039],[u,v,d+.039],white);
      }
    }
    if(lod||h===y)continue;
    const n=Math.ceil((y-h)/.175);
    for(let j=0;j<n;j++){
      const v=y+(h-y)*j/n,d=a+(b-a)*j/n,e=d+(b-a)/n;
      quad([x-1.67,v,d],[x+1.67,v,d],[x+1.67,v,e],[x-1.67,v,e],0xd6cfc2);
      quad([x-1.67,v,e],[x+1.67,v,e],[x+1.67,v+(h-y)/n,e],[x-1.67,v+(h-y)/n,e],dark);
    }
  }
  for(const [d,y] of levels){
    for(const t of [-1,1]){
      const u=x+t*1.63,base=ground(u,d)-.25;
      if(d!==split+.62&&d!==end-1.2)
        box(u,(base+y)/2,d,.32,y-base,.32,white,0,C);
      box(u,y+1.43,d,.14,2.91,.14,white);
    }
    if(!lod)tube(k,board,x,y+2.73,d,1.69);
  }
  box(x,floor-.24,end+.27,3.6,.46,1.2,grey,0,C);
  box(x,floor+2.69,end,3.74,.58,.18,red);
  sign(x,floor+2.7,end+.1,3.52,.52,...board);
  box(edge,10.65,z,.14,2.12,3,red);
  if(!lod)for(let d=9;d<Math.abs(x);d+=4)tube(k,board,d*side,12.35,z,1.74);
}
