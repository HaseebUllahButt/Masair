// A four metre run with a dark skirt, broken shoulders and new shoots.
// Keep the same outline at a distance and in the shadow pass.
export function hedgeRun(quad, detail = true) {
  const rows = detail ? 12 : 4;
  const leaves = [0x4a602e,0x697443,0x566b39,0x72814b,0x667038];
  let last;
  for (let i=0;i<=rows;i++) {
    const j=i*12/rows, z=3.99*(i/rows-.5);
    const h=.545+.058*Math.sin(j*1.9)+.035*Math.cos(j*.67);
    const w=.302+.041*Math.sin(j*2.33), lean=.04*Math.sin(j);
    const row=[[-.192,-.15],[-w,h*.66],[-.196+lean,h],[.18+lean,h-.041*Math.cos(j)],
      [w,h*.73],[.19,-.15]].map(([x,y])=>[x,y,z]);
    if(last)for(let k=0;k<6;k++){
      const next=(k+1)%6;
      const color=[0x45562e,0x505f34,leaves[j%5],0x4c6030,0x43562c,0x313324][k];
      quad(last[k],row[k],row[next],last[next],color);
    }
    if(!i || i===rows){
      const [a,b,c,d,e,f]=i?row.slice().reverse():row;
      quad(a,b,e,f,0x38442c);
      quad(b,c,d,e,0x536437);
    }
    last=row;
  }
  const n=detail?64:12;
  for(let i=0;i<n;i++){
    const side=i%2?1:-1, z=3.71*((i+.5)/n-.5), j=(z/3.99+.5)*12;
    const h=.545+.058*Math.sin(j*1.9)+.035*Math.cos(j*.67);
    const high=i%3===0, x=high?.13:.268, y=h*(high?.9:.42+.19*Math.sin(i*1.72));
    const tip=high?Math.min(.7,h+.062+.037*Math.sin(i*4)):y+.205;
    const p=(a,b,c)=>[side*a,b,z+c];
    quad(p(x-.066,y-.09,0),p(x+.046,y+.035,-.115),p(x+.123,tip,.054*Math.sin(i)),
      p(x+.05,y+.061,.115),leaves[(i+2)%5]);
  }
}

// Only in a cleared bay. Use the existing ground mesh for dry leaf tips,
// a little paper caught at the kerb and the occasional tall sword plant.
export function hedgeDetails(hard,x,y,z,angle,step,sheltered,tall){
  const c=Math.cos(angle),s=Math.sin(angle);
  function point(u,h,v,color,light=.72){
    return hard.v(x+u*c+v*s,y+h,z-u*s+v*c,0,1,0,u,v,color,light);
  }
  if(step%14===4){
    const paper=[.91,.85,.7], p=(a,h,b)=>point(a,h,b,paper);
    hard.q(p(.41,.022,-.06),p(.56,.02,-.01),p(.53,.047,.08),p(.39,.034,.04));
  }
  if(!sheltered && !tall)return;
  const n=tall?17:7;
  for(let i=0;i<n;i++){
    const a=i*2.4, u=Math.sin(a),v=Math.cos(a);
    const col=tall?[.28,.47,.13]:[.42,.36,.18];
    const leaf=(r,h,w)=>point(u*r-v*w,h,v*r+u*w,col);
    const h=tall?1.17-.037*i:.51+.045*Math.sin(i*3.7);
    const r=tall?.18+.017*i:.26+.013*i;
    hard.q(leaf(.04,.21,0),leaf(.58*r,h-.11,-.061),leaf(r,h,0),leaf(.61*r,h-.19,.067));
  }
}
