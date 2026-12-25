// The blue-backed three-wheeler in the November Saddar film.
// Paint and canvas have separate tint channels in the traffic batch.
import * as T from 'three';
import { silver, trim, tyre, windowTint, white, red } from './vehicle.js';

export const green = 0x259542;
const canvas = 0x164198, piping = 0xa3987a, gold = 0xffb92f;

// Hand lettering in rear view. The positive X side of the vehicle is
// on the left of the picture. Coordinates are millimetres on the cloth.
function lettering(quad) {
  const point = (x, y) => [-x / 1000, 1.41 + y / 1000, -1.336];
  function stroke(col, width, ...path) {
    for (let i = 2; i < path.length; i += 2) {
      const x = path[i-2], y = path[i-1], u = path[i], v = path[i+1];
      const a = Math.atan2(v-y,u-x), dx = width * Math.sin(a), dy = width * Math.cos(a);
      quad(point(x+dx,y-dy), point(u+dx,v-dy), point(u-dx,v+dy), point(x-dx,y+dy), col);
    }
  }
  const dot = (x,y,c) => quad(point(x-10,y),point(x,y-10),point(x+10,y),point(x,y+10),c);
  // سلام
  stroke(gold, 6, 156,60, 151,37, 133,35, 123,45, 111,34, 95,34, 87,48, 76,32, 58,32, 43,41, 32,118);
  stroke(gold, 7, 39,68, 32,36, 2,21, -31,26, -51,37, -29,39, 8,60, -45,105);
  stroke(gold, 7, -124,20, -91,55, -83,35, -88,22, -115,30, -147,10, -136,-51);
  // پنڈی
  stroke(white, 6, 151,-37, 150,-59, 128,-68, 106,-66, 94,-52, 88,-67, 53,-76, 20,-74, 43,-59, 23,-40);
  dot(138,-88,white); dot(114,-93,white); dot(124,-111,white); dot(84,-31,white);
  stroke(white, 4, 23,-30, 21,-7, 28,-22, 39,-16, 43,-23, 23,-30);
  stroke(white, 7, -14,-60, -47,-48, -76,-54, -84,-71, -42,-81, -23,-96, -50,-117, -99,-127, -137,-118, -148,-94, -139,-69);
}

export function shell(k, low) {
  const {box, quad, rod, lights, wheel, geo} = k;
  const bar = (a,b,r,c) => rod(a,b,r,c,low ? 4 : 7);
  const rear = (x,y,w,h,z,c) => {
    const l = x-w/2, r = x+w/2, b = y-h/2, t = y+h/2;
    quad([l,b,z],[l,t,z],[r,t,z],[r,b,z],c);
  };
  // Folded mudguards, differential, open step and two seats.
  box(0,0.385,-0.17,1.29,0.085,2.21,green);
  box(0,0.67,-0.895,1.09,0.28,0.56,trim);
  box(0,0.93,-1.191,1.19,0.38,0.091,tyre);
  box(0,0.59,0.32,0.34,0.25,0.43,tyre);
  box(0,0.655,-1.267,1.318,0.588,0.098,green);
  if (!low) {
    bar([-0.6,0.25,-0.84],[0.6,0.25,-0.84],0.035,trim);
    bar([0,0.251,-0.88],[0,0.32,0.064],0.073,tyre);
    box(0,0.824,-0.93,1.169,0.07,0.493,0x664339,0.024);
    bar([-0.335,0.95,0.757],[0.335,0.95,0.757],0.022,trim);
  }
  // Canvas covers the rear bench only. The roof curves across both seats.
  const xs = low ? [-1,-0.85,0.85,1] : [-1,-0.978,-0.911,-0.8,-0.33,0,0.33,0.8,0.911,0.978,1];
  const top = u => [0.664*u,1.83-0.029*u*u-0.084*u**14];
  for (let i=1;i<xs.length;i++) {
    const a=xs[i-1], b=xs[i], [x,y]=top(a), [u,v]=top(b);
    quad([x,y,-1.33],[x,y,0.864],[u,v,0.864],[u,v,-1.33],canvas);
    quad([x,0.933,-1.326],[x,y,-1.33],[u,v,-1.33],[u,0.933,-1.326],canvas);
    quad([x,1.69,0.86],[u,1.69,0.86],[u,v,0.864],[x,y,0.864],canvas);
    if (!low) rear((x+u)/2,(y+v)/2-0.022,u-x,0.022,-1.334,piping);
  }
  for (const s of [-1,1]) {
    const x = s*0.661;
    wheel(s*0.611,-0.84,0.247,0.131);
    box(s*0.638,0.724,-0.88,0.045,0.448,0.86,green);
    box(x,1.313,-0.947,0.015,0.788,0.759,canvas);
    box(x,1.67, -0.226,0.025,0.108,2.175,canvas);
    bar([s*0.62,0.86,0.99],[s*0.61,1.718,0.849],0.026,green);
    bar([s*0.631,0.383,-0.113],[s*0.631,1.69,-0.113],0.02,green);
    lights(s*0.477,0.795,-1.323,0.136,0.09,true);
    rear(s*0.477,0.795,0.185,0.13,-1.32,piping);
    rear(s*0.196,1.36,0.016,0.846,-1.333,piping);
    if (low) continue;
    box(s*0.6,0.314,0.019,0.139,0.044,1.129,silver);
    box(s*0.644,0.396,-0.136,0.037,0.048,1.55,trim);
    box(s*0.662,0.918,-0.87,0.016,0.021,0.87,piping);
    for (let j=0;j<3;j++) box(s*0.662,0.583+j*0.05,-0.867,0.019,0.022,0.813,green);
    bar([x,0.926,-0.573],[x,1.678,-0.573],0.012,piping);
    bar([x,0.926,-1.316],[x,1.715,-1.316],0.012,silver);
    bar([s*0.635,0.49,-1.218],[s*0.635,0.49,-0.494],0.022,silver);
    box(s*0.586,0.308,-1.23,0.155,0.182,0.02,tyre);
    for (let j=0;j<3;j++) box(s*0.382,0.576+j*0.05,-1.321,0.463,0.018,0.015,green);
    for (let i=0;i<8;i++) {
      const u = (i*0.219)%0.49;
      rear(s*(0.117+u),0.379+0.038*Math.sin(i*7)**2,0.039+i%3*0.027,0.006+i%4*0.004,-1.319,0x777252);
    }
    rear(s*0.377,0.445,0.051,0.047,-1.322,trim);
    bar([s*0.537,1.104,0.978],[s*0.648,1.256,1.026],0.01,trim);
    box(s*0.646,1.268,1.025,0.078,0.118,0.039,tyre);
  }
  rear(0,0.949,1.31,0.028,-1.333,piping);
  rear(0,0.733,0.223,0.143,-1.325,white);
  if (!low) {
    lettering(quad);
    // Hand-painted rosettes, pressed ribs, plate and handle.
    for (const y of [1.04,1.714]) {
      for(let i=0;i<8;i++) {
        const t=i*Math.PI/4, p=(d,r)=>[r*Math.sin(t+d),y+r*Math.cos(t+d),-1.335];
        quad(p(0,0.01),p(-0.34,0.046),p(0,0.069),p(0.34,0.046),i%2 ? gold : red);
      }
      rear(0,y,0.025,0.025,-1.338,white);
    }
    box(0,0.847,-1.332,0.38,0.037,0.044,silver);
    box(0,0.513,-1.317,1.214,0.028,0.024,green);
    for (const [i,bits] of [0x5b,0x66,0x07,0x6f].entries()) {
      for(let j=0;j<7;j++) if (bits & (1<<j))
        rear(0.067-i*0.045+[0,-1,-1,0,1,1,0][j]*0.014,0.73+[2,1,-1,-2,-1,1,0][j]*0.017,
          j%3 ? 0.007 : 0.029, j%3 ? 0.034 : 0.007,-1.329,trim);
    }
  }
  // Sloping windscreen, rounded apron, central headlight and mudguard.
  bar([0,0.264,0.96],[0,0.942,0.744],0.051,trim);
  box(0,0.747,0.933,1.244,0.7,0.255,green,low ? 0 : 0.101);
  box(0,1.373,0.93,1.186,0.647,0.025,windowTint,0,low ? 'body' : 'glass',-0.199);
  box(0,1.087,1.027,1.213,0.061,0.083,green);
  box(0,0.854,1.094,0.353,0.236,0.115,trim,low ? 0 : 0.05);
  lights(0,0.863,1.138,0.238,0.129);
  if (low) box(0,0.569,1.115,0.229,0.063,0.426,trim);
  else {
    geo(new T.TorusGeometry(0.284,0.056,6,18,2.12).rotateZ(0.45).rotateY(Math.PI/2).translate(0,0.264,0.96),green);
    bar([-0.454,1.105,1.014],[0.082,1.314,0.968],0.011,tyre);
    bar([-0.19,1.207,0.994],[0.362,1.421,0.951],0.009,tyre);
    for (const s of [-1,1]) {
      box(s*0.455,1.019,1.061,0.151,0.063,0.043,0xe88520);
      box(s*0.404,0.692,1.067,0.293,0.024,0.017,silver);
    }
  }
}
