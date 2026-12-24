import * as T from 'three'
import {kit,entry} from './kit.js'
export const tyre=0x211f20,trim=0x32343a,silver=0xbabec0,red=0xc52026,white=0xeeeae3,windowTint=0x455e68

export function vehicle(low){
 const k=kit(),group=new T.Group()
 function wheel(x,z,r,width,bike=false,pair=0){
  const w=low?k:kit()
  for(const offset of pair?[-pair,pair]:[0]){
   const a=(low?x:0)+offset,b=low?r:0,c=low?z:0
   function disc(rad,d,color,n=low?10:24){
    w.rod([a-d/2,b,c],[a+d/2,b,c],rad,color,n)
   }
   if(bike&&!low){
    w.geo(new T.TorusGeometry(r-width*.47,width*.47,8,24).rotateY(Math.PI/2).translate(a,b,c),tyre)
    w.geo(new T.TorusGeometry(r-width,.014,5,24).rotateY(Math.PI/2).translate(a,b,c),silver)
    for(let i=0;i<20;i++){
     const t=i*Math.PI/10
     w.rod([a+.027*(i%2?1:-1),b,c],[a,b+(r-width)*Math.sin(t),c+(r-width)*Math.cos(t)],.0035,silver,4)
    }
   }else disc(r,width,tyre)
   disc(r*(bike?.23:.61),width*1.03,silver)
   if(!low&&!bike){
    disc(r*.49,width*1.05,trim);disc(r*.21,width*1.13,silver,12)
    for(let i=0;i<8;i++){
     const t=i*Math.PI/4
     w.box(a,b+.34*r*Math.cos(t),c+.34*r*Math.sin(t),width*1.07,r*.38,r*.12,silver,0,'body',t)
    }
   }
  }
  if(!low){
   const child=w.finish().children[0];child.name='wheel_'+group.children.length
   child.position.set(x,r,z);group.add(child)
  }
 }
 function lights(x,y,z,w,h,rear=false,rx=0){
  k.box(x,y,z,w,h,.065,rear?0xdb2424:0xfff6cf,low?0:h*.2,low?'body':rear?'taillights':'headlights',rx)
 }
 function finish(){return k.finish(group)}
 return {...k,wheel,lights,finish,low}
}
export function transport(width,height,length,make){
 return entry(width,height,length,()=>make(false),()=>make(true))
}

export function bus(low,coach=false){
 const {box,wheel,lights,finish}=vehicle(low)
 const l=coach?12:18,h=coach?3.72:3.22,c=coach?0xe5e6e0:red
 const f=l/2
 for(const [back,front] of coach?[[-6,6]]:[[-9,-2.26],[-1.12,9]]){
  const z=(back+front)/2,d=front-back
  if(coach){
   box(0,.692,z,2.478,.859,d-.018,0x1386b8,low?0:.116)
   for(const s of [-1,1])box(s*1.236,1.329,z,.035,.377,d-.27,0x50b5d9,0,"body",-.061)
  }
  box(0,h/2+.13,z,2.46,h-.32,d-.04,c,low?0:.16)
  box(0,h-.11,z,2.49,.22,d,c,low?0:.1)
  box(0,h-1.02,z,2.49,1.54,d,trim,low?0:.09)
  box(0,h-.84,z,2.46,.94,d+.03,windowTint,low?0:.04,low?'body':'glass')
  if(low)continue
  box(0,h+.09,z,1.72,.23,3.3,silver,.09)
  for(const s of [-1,1]){
   box(s*1.237,h-1.84,z,.033,.1,d-.14,coach?0x1e5675:white)
   box(s*1.236,.42,z,.024,.074,d-.26,trim)
   for(let a=back+.84;a<front-.5;a+=1.52){
    box(1.25*s,h-1.06,a,.017,1.34,1.44,windowTint,0,'glass')
    box(1.261*s,h-.66,a,.016,.03,1.48,tyre)
    box(1.237*s,.94,a,.012,.013,1.44,trim)
    box(1.237*s,.7,a-.71,.013,.65,.012,trim)
   }
   for(const a of [front-.9,...(coach?[]:[back+1.24])]){
    box(s*1.267,1.49,a,.03,2.38,1.35,tyre)
    for(const m of [-1,1])box(s*1.286,1.56,a+m*.316,.018,2.09,.55,windowTint,0,'glass')
   }
  }
 }
 if(!coach)for(let i=0;i<(low?1:19);i++)box(0,1.64,-2.26+(i+.5)*1.14/(low?1:19),i%2?2.28:2.37,2.82,low?1.2:.061,i%2?trim:0x606164)
 for(const z of coach?[-3.5,3.45]:[-6.25,.96,6.25])wheel(0,z,.495,.32,false,1.145)
 box(0,h-1.47,f,2.24,coach?2.04:1.68,.041,windowTint,low?0:.02,low?'body':'glass')
 box(0,h-.53,f+.023,1.77,.33,.04,tyre)
 box(0,.64,f-.01,1.64,.29,.09,tyre)
 box(0,.44,f+.037,.42,.15,.02,0xe2b35b)
 for(const s of [-1,1]){
  lights(s*.99,.68,f,.29,.23);lights(s*.99,.79,-f,.24,.42,true)
  if(!low){
   box(s*1.32,2.46,f-.18,.36,.055,.15,trim)
   box(s*1.48,2.24,f-.18,.11,.44,.21,trim,.049)
   box(s*.47,h-2.04,f+.05,.73,.035,.02,tyre,0,'body',0,0,.14)
  }
 }
 return finish()
}
