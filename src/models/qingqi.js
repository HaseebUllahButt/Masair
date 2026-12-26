// A motorcycle pulling two back-to-back benches. The rails at each
// end are open so passengers step up behind or beside the driver.
import { trim, tyre, silver, white, red } from './vehicle.js';

const yellow = 0xf5b724, blue = 0x215992, pink = 0xbd3872;
export function benches(k,low,paint,trousers) {
  const {box,rod,quad,lights,wheel} = k;
  const axle = -1.03;
  box(0,0.379,-0.678,1.354,0.092,1.704,paint);
  box(0,0.545,-0.761,1.207,0.287,0.791,paint);
  box(0,0.713,-0.761,1.228,0.083,0.797,tyre);
  box(0,0.96,-0.75,1.244,0.447,0.096,trim);
  box(0,0.478,-1.485,1.339,0.135,0.074,paint);
  box(0,0.496,0.287,0.132,0.371,0.124,trim,0,'body',0.302);
  if (!low) {
    rod([-0.62,0.247,axle],[0.62,0.247,axle],0.047,trim,8);
    rod([0,0.643,0.283],[0,0.366,0.107],0.047,silver,6);
    rod([0,0.48,0.588],[0,0.756,0.819],0.051,trim,6);
  }
  // The light roof reaches forward over the rider's head.
  box(0,1.805,-0.357,1.422,0.069,2.328,yellow);
  if (!low) box(0,1.843,-0.377,1.316,0.032,2.208,paint);
  for (const s of [-1,1]) {
    const x = s*0.674;
    wheel(s*0.623,axle,0.247,0.14);
    lights(s*0.511,0.481,-1.51,0.148,0.092,true);
    box(x,1.231,-0.779,0.041,1.109,0.841,paint);
    for(const z of [-1.455,-0.069]) {
      box(x,1.107,z,0.034,1.384,0.034,yellow);
      if (!low) {
        box(x,0.708,z,0.067,0.455,0.067,silver);
        box(x,1.528,z,0.05,0.263,0.05,red);
        box(x,1.322,z,0.048,0.061,0.048,white);
      }
    }
    // Roof stays and the open rail beside each seat.
    if (!low) {
      rod([x,1.564,-0.069],[x,1.786,0.565],0.017,paint,5);
      for (const z of [-1.312,-0.202]) {
        box(x,0.954,z,0.034,0.03,0.32,silver);
        box(x,0.825,z,0.029,0.029,0.32,paint);
      }
      box(x,0.658,-0.851,0.044,0.105,1.218,paint);
      box(x,0.498,-0.426,0.049,0.217,0.623,paint);
      box(x,0.49,-1.422,0.049,0.233,0.19,paint);
      box(x,0.249,-1.443,0.079,0.135,0.023,tyre);
    }
    const side = (y,z,w,h,col,off=0.022) => {
      const u=s*(0.674+off);
      quad([u,y-h,z-w*s],[u,y+h,z-w*s],[u,y+h,z+w*s],[u,y-h,z+w*s],col);
    };
    for(const y of [0.778,1.115,1.433,1.701]) side(y,-0.78,0.419,0.027,yellow);
    if (low) continue;
    // Loose trouser leg and the hem of the driver's long shirt.
    if (trousers) {
      const p = (a,y,z) => [s*a,y,z];
      quad(p(0.162,0.947,0.426),p(0.181,0.882,0.638),p(0.256,0.711,0.859),p(0.263,0.653,0.539),0xd0b391);
      quad(p(0.191,0.772,0.56),p(0.263,0.712,0.865),p(0.262,0.434,0.755),p(0.231,0.554,0.539),trousers);
      quad(p(0.165,0.778,0.779),p(0.246,0.706,0.875),p(0.25,0.434,0.751),p(0.109,0.421,0.737),trousers);
    }
    // Layered lozenges and small flowers on the painted side screens.
    for (const z of [-1.176,-0.381]) side(1.242,z,0.016,0.456,red,0.024);
    for (const y of [0.946,1.274,1.568]) {
      side(y,-0.78,0.371,0.105,y===1.274 ? red : blue,0.024);
      for (const z of [-1.015,-0.78,-0.545]) {
        for (const [i,c] of [yellow,pink,white,paint].entries()) {
          const u=s*(0.701+0.002*i), a=0.103-0.024*i;
          quad([u,y,z-s*a],[u,y+a,z],[u,y,z+s*a],[u,y-a,z],c);
        }
      }
    }
    const edge=(t,r,offset=0)=>[s*(0.702+offset),0.247+r*Math.sin(t),axle+r*Math.cos(t)];
    for(let i=0;i<12;i++){
      const a=Math.PI*(0.08+0.07*i), b=a+Math.PI*0.07;
      quad(edge(a,0.274),edge(b,0.274),edge(b,0.356),edge(a,0.356),i%2?red:yellow);
      quad(edge(a,0.298,0.002),edge(b,0.298,0.002),edge(b,0.327,0.002),edge(a,0.327,0.002),white);
    }
    for(let j=0;j<9;j++) box(s*(0.054+j*0.074),1.746,0.786,0.041,0.085-(j%2)*0.029,0.039,j%2?red:blue);
  }
  if (!low) {
    box(0,0.325,-1.487,1.379,0.042,0.131,silver);
    box(0,1.699,-1.484,1.37,0.121,0.044,paint);
    for(let i=-5;i<=5;i++) box(i*0.111,1.697,-1.51,0.066,0.066,0.009,i%2?yellow:red,0,'body',0,0,Math.PI/4);
  }
}
