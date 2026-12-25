// One right-hand U symbol for both the painted lane arrow and the blue board.
// u points right, v points ahead on the road or up on the sign.
function arrow(mesh,point){
  const bar=(a,b,c,d)=>mesh.q(point(a,b),point(c,b),point(c,d),point(a,d))
  bar(-.84,-1,-.5,.28)
  for(let i=0;i<8;i++){
    const arc=(j,r)=>{
      const a=j*Math.PI/8
      return point(-Math.cos(a)*r,.28+Math.sin(a)*r)
    }
    mesh.q(arc(i,.84),arc(i,.50),arc(i+1,.50),arc(i+1,.84))
  }
  bar(.50,-.23,.84,.28)
  mesh.t(point(.18,-.23),point(1.16,-.23),point(.67,-.94))
}

const cream=[1,.97,.84],blue=[.025,.24,.75],back=[.43,.45,.43]
export function laneArrow(mesh,P,s,sky){
  // Match the straight slope between the two vertices of the inner lane.
  const point=(u,v)=>{
    const p=P.at(s+v*1.45),hw=p.w/2,d=hw/p.lanes-u*.66,l=hw-d
    const y=p.y+.05*(1-(1-.7/hw)**2)+
      .05*((1-.7/hw)**2-1/9)*(d-.7)/(hw*2/3-.7)+.007
    return mesh.v(p.x+p.rx*l,y,p.z+p.rz*l,0,1,0,l,v,cream,sky)
  }
  arrow(mesh,point)
}

// A small double-faced board above the raised island, outside the crossing.
export function turnSign(mesh,p,x,y,z,sky){
  const at=(u,h,d,sign,col)=>mesh.v(x+p.rx*u+p.dx*d,y+h,z+p.rz*u+p.dz*d,
    -sign*p.dx,0,-sign*p.dz,u,h,col,sky,0,0,0,col===cream?45:0)
  for(const sign of [-1,1]){
    const panel=(w,b,t,d,col)=>{
      const k=(u,h)=>at(u,h,d*sign,sign,col)
      mesh.q(k(-w,b),k(w,b),k(w,t),k(-w,t))
    }
    panel(.045,-.06,1.62,-.04,back)
    panel(.45,1.62,2.62,-.045,cream)
    panel(.415,1.655,2.585,-.05,blue)
    arrow(mesh,(u,v)=>at((u-.13)*.33*sign,2.10+v*.35,-.057*sign,sign,cream))
    const side=(h,d)=>at(sign*.045,h,d,sign,back)
    mesh.q(side(0,-.04),side(0,.04),side(1.62,.04),side(1.62,-.04))
  }
}
