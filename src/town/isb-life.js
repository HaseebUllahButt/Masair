// Only the stationary street details go into these meshes. The city draws
// people and parked cars from the lists attached to their block.
import { PlaceFrame, dice, mat, night, L } from '../city/placekit.js';
import { PARKED } from '../city/sizes.js';
import { bench, cart, dustbin } from '../city/props.js';
import { bakeBike, bikeLooks } from '../city/bikeshapes.js';
import { POSE } from '../city/people.js';
import { handheld } from '../city/mesh.js';
import { board } from '../landmarks/isb/streetParts.js';
import { shrub, clip, tuft } from '../city/isb.js';

const gravel = mat(L.ROAD, 0x837662), steel = mat(L.METAL, 0x686b68);
const dark = mat(L.METAL, 0x215747), fruitWood = mat(L.WOOD, 0x825638);
const fruit = [0xad3821, 0xeab644, 0x809236].map(c => mat(L.PLASTER,c));

function apron(F, u, d, height) {
  // Keep the tyres on a level patch. Taper its edges into the verge.
  const ring = [[-1,1],[1,1],[1,-1],[-1,-1]];
  const rim = ring.map(([i,j]) => {
    const [x,,z] = F.at(i*u,0,j*d);
    return height(x,z);
  });
  const top = Math.max(F.o[1],...rim) + .018;
  F.o[1] = top;
  const flat = ring.map(([i,j]) => [i*u*.82,0,j*d*.74]);
  const edge = ring.map(([i,j],k) => [i*u,rim[k]-top-.11,j*d]);
  F.face(flat,gravel,.72);
  for (let k=0; k<4; k++) {
    const n = (k+1)%4;
    F.face([edge[k],edge[n],flat[n],flat[k]],gravel,.87);
  }
}

function flowerRow(F, height, lod, R) {
  for (const u of [-.87,0,.87]) {
    const [x,,z] = F.at(u,0,0), y = height(x,z);
    const h = R.in(.51,.83);
    shrub(F.m, {x,y,z,r:.46,h,bloom:true},lod || handheld.on);
  }
}

const white = mat(L.METAL, 0xddd9ca), red = mat(L.METAL, 0xa6342a);
const glass = mat(L.OFFICE, 0x72a9ae, night(.19)), tube = mat(L.METAL, 0xfff2db, night(.9));

// Three clipped pieces. Sample the ground at each root.
function hedge(F, height, R) {
  const h = R.in(.57,.89), bloom = R.is(.16);
  for (const u of [-1.44,0,1.44]) {
    const [x,,z] = F.at(u,0,0), y = height(x,z);
    clip(F,u-.72,u+.72,y-F.o[1],h,.42,'life');
    if (bloom) shrub(F.m,{ x,y:y+h*.4,z,r:.36,h:h*.66,bloom },true);
  }
}

// A national flag on the ring display. Two circular arcs form the crescent.
function chowk(F, height, lod, fill) {
  const black = mat(L.METAL,0x252929), green = mat(L.METAL,0x086444,night(.56));
  const ivory = mat(L.METAL,0xe9f5ef,night(.87));
  for (const u of [-2.92,2.92]) {
    F.box(u-.15,u+.15,-.64,3.68,-.22,.08,black,'u');
    if (lod < 2) F.bar([u,0,-1.45],[u,6.92,-.33],.09,black);
  }
  F.box(-4.18,4.18,3.68,8.92,-.34,.21,black,'u');
  F.wall(-4.03,4.03,3.83,8.77,.23,green);
  F.wall(-4.03,-2.03,3.83,8.77,.245,ivory);
  const r = 1.47, inner = 1.31, offset = .52, n = lod === 2 ? 12 : 26;
  const a = Math.acos((r*r + offset*offset - inner*inner)/(2*r*offset));
  const b = Math.acos((r*Math.cos(a)-offset)/inner);
  const point = (x,y) => [.94+.8*x-.6*y,6.3+.6*x+.8*y,.251];
  const arc = (i,t,r,x) => {
    const p = t+(2*Math.PI-2*t)*i/n;
    return point(x+r*Math.cos(p),r*Math.sin(p));
  };
  for (let i=0;i<n;i++) {
    const band = [arc(i,a,r,0),arc(i+1,a,r,0)];
    if (i<n-1) band.push(arc(i+1,b,inner,offset));
    if (i) band.push(arc(i,b,inner,offset));
    F.face(band,ivory);
  }
  const ray = i => {
    const p = Math.PI*i/5, size = i%2 ? .24 : .62;
    return point(1.22+size*Math.cos(p),size*Math.sin(p));
  };
  for (let i=0;i<10;i++) F.face([point(1.22,0),ray(i),ray(i+1)],ivory);
  if (fill) F.m.light(...F.at(0,3,1),0xcfffcf,.86,9);
  if (lod === 2) return;
  const clay = mat(L.PLASTER,0xa35e39), petals = mat(L.LEAF,0xf1a521);
  for (const u of [-3.45,-1.72,0,1.72,3.45]) {
    const [x,,z] = F.at(u,0,.96), y = height(x,z)-F.o[1];
    F.tube(u,.96,y-.08,y+.43,.36,.65,9,clay);
    F.tube(u,.96,y+.43,y+.5,.68,.68,9,clay);
    for (const side of [-.35,0,.35]) {
      F.tube(u+side,.96,y+.5,y+.78,.27,.18,6,petals);
    }
  }
}

function stand(tag, F, R, angle, lod, height, sheet, people) {
  const person = (u,d,kind,turn=0) => people?.push(kind,...F.at(u,.01,d),
    -angle+turn+R.in(-.22,.22),0,R(),kind===1 ? .65 : R(),.45);
  if (tag === 'cda') {
    // White roofs at the two Green Line stops on Srinagar Highway.
    apron(F,3.88,2.46,height);
    F.box(-3.85,3.85,3.04,3.23,-2.39,2.39,white);
    F.box(-3.85,3.85,2.85,3.04,-2.38,2.38,dark,'u');
    for (const u of [-3.04,3.04]) for (const d of [-1.64,1.64])
      F.box(u-.09,u+.09,0,2.85,d-.09,d+.09,steel,'ut');
    if (lod < 2) {
      F.box(-2.95,2.95,.22,2.77,-1.68,-1.6,glass);
      for (const u of [-1,1]) F.box(u-.04,u+.04,0,2.85,-1.72,-1.56,steel,'ut');
      for (const u of [-1.9,1.9]) {
        F.box(u-1.17,u+1.17,2.78,2.85,.46,.6,tube,'u');
        bench(F,u-.85,0,-1.02,R);
      }
      if (people) F.m.light(...F.at(0,2.73,.54),0xfff2db,.56,8);
    }
    for (const u of [-2.13,-.62,1.64]) person(u,R.in(.16,1.13),R.of([0,2,3,4,5]));
  } else if (tag === 'queue') {
    apron(F,2.44,1.04,height);
    for (const u of [-1.84,1.84]) F.box(u-.06,u+.06,0,2.64,-.68,-.56,steel,'ut');
    F.box(-2.11,2.11,2.64,2.86,-.87,.98,red,'u');
    F.box(-1.76,1.76,.43,2.51,-.7,-.64,glass,'u');
    if (lod < 2) {
      F.box(-1.29,1.29,.42,.5,-.6,-.25,white,'u');
      for (const u of [-1,1]) F.box(u-.05,u+.05,0,.42,-.56,-.3,steel,'ut');
      F.box(-1.82,1.82,2.56,2.64,.63,.69,tube,'t');
    }
    for (const u of [-1.34,-.12,1.45]) person(u,.27,R.of([0,2,3,4,5]));
  } else if (tag === 'guard') {
    apron(F,1.61,1.06,height);
    F.box(-1.24,.17,0,1,-.72,.66,white,'ut');
    F.box(-1.24,.17,1,2.13,-.72,.66,glass,'ut');
    F.box(-1.43,.36,2.13,2.41,-.93,.94,dark,'u');
    if (lod < 2) {
      F.wall(-1.24,.17,.62,.82,.67,dark);
      for (const u of [-1.2,-.55,.13]) F.box(u-.04,u+.04,1,2.13,.66,.7,steel,'ut');
    }
    person(.86,0,1);
  } else {
    apron(F,2.14,1.6,height);
    const trim = R.of([dark,red]);
    F.box(-1.63,1.63,0,1,-1.12,.23,trim,'u');
    F.box(-1.63,1.63,1,2.27,-1.12,-.72,steel,'ut');
    F.box(-1.89,1.89,2.27,2.48,-1.33,1.12,trim,'u');
    F.box(-1.8,1.8,2.48,3.08,.9,1.09,trim,'u');
    if (lod < 2) {
      F.wall(-1.55,1.55,1.06,2.26,-.71,mat(L.SWEETS,0xffe2ad,74));
      F.box(-1.61,1.61,2.21,2.27,.41,.47,tube,'t');
      for (const u of [-1.54,1.54]) F.box(u-.04,u+.04,1,2.27,.11,.19,white,'ut');
      board(F,sheet,'tea',Math.floor(R()*71),-1.74,1.74,2.51,.54,1.1,76,lod);
      F.box(-1.71,1.71,.93,1.03,.23,.37,white,'u');
    }
    person(.74,.86,2,Math.PI);
  }
  if (people) F.m.light(...F.at(0,2.08,.83),0xffe2b1,.45,5);
}

// Keep the split between lanes low. Only the strips farther from a
// junction carry a woody centre or a foot track.
const earth = mat(L.ROAD,0x887858);
function meadow(F, tag, height, lod, R) {
  if (lod === 2) return;
  const grass = (u,d,h) => {
    const [x,,z] = F.at(u,0,d);
    tuft(F.m,x,height(x,z),z,h,x.toFixed(2)+'/'+z.toFixed(2));
  };
  if (tag === 'trail') {
    let a,b;
    const bend = R.in(-.22,.22);
    for (let i=-5; i<=5; i++) {
      const mid = bend*(1-i*i/25)+R.in(-.05,.05);
      const r = R.in(.36,.53)*Math.min(1,(5.2-Math.abs(i))*.56);
      const at = d => {
        const [x,,z] = F.at(i,0,d);
        return [i,height(x,z)-F.o[1]+.055,d];
      };
      const c = at(mid+r), d = at(mid-r);
      if (a) F.face([a,c,d,b],earth,R.in(.87,1));
      a = c; b = d;
      if (!lod && !handheld.on && R.is(.76))
        grass(i*.92,(i%2 ? 1 : -1)*R.in(.92,.99),R.in(.28,.51));
    }
  } else if (tag === 'brush') {
    const [x,,z] = F.at(-.44,0,0);
    shrub(F.m,{x,y:height(x,z),z,r:R.in(.42,.69),h:R.in(.51,.95)},lod);
    if (lod || handheld.on) return;
    for (const u of [-1.57,.81,1.56]) for (const d of [-.35,.35])
      grass(u,d,R.in(.39,.65));
  } else if (!lod && !handheld.on) {
    for (let i=-2; i<=2; i++)
      grass(i*.54,R.in(-.27,.27),R.in(.23,.39));
  }
}

// A path through the garden with a small bay for the bench. Sample the
// ridge on both sides so that the path follows the fall of the lawn.
const pavers = mat(L.PAVE,0xc2ad94);
function garden(F,height,lod,R) {
  const at = (u,d) => {
    const [x,,z] = F.at(u,0,d);
    return [u,height(x,z)-F.o[1]+.065,d];
  };
  let a = at(-4.45,1.2), b = at(-4.45,-.22);
  for (const u of [-2.25,0,2.25,4.45]) {
    const c = at(u,1.2), d = at(u,-.22);
    F.face([a,c,d,b],pavers);
    a = c; b = d;
  }
  const bay = F.sub(0,0,-.76);
  apron(bay,1.23,.50,height);
  if (lod===2) return;
  bench(bay,-.85,0,-.15,R);
  for (const u of [-.71,.71]) bay.box(u-.035,u+.035,.46,.93,-.15,-.08,steel);
  for (const y of [.58,.78]) bay.box(-.85,.85,y,y+.13,-.08,-.015,fruitWood);
  for (const u of [-3.56,-2.43,2.43,3.56]) {
    const [x,,z] = F.at(u,0,-.77);
    shrub(F.m,{x,y:height(x,z),z,r:.41,h:R.in(.49,.82),bloom:true},lod);
  }
}

// Short stepped panels follow the banks at school and car park boundaries.
const plaster = mat(L.PLASTER,0xdecfb5), cap = mat(L.STONE,0x998c78);
function boundary(F, height, lod, tag) {
  const rail = tag === 'rail';
  const level = u => {
    const [x,,z] = F.at(u,0,0);
    return height(x,z)-F.o[1];
  };
  const y = [-4.66,0,4.66].map(level);
  for (let i=0; i<2; i++) {
    const a = (i-1)*4.66+.17, b = i*4.66-.17;
    const base = Math.min(y[i],y[i+1])-.6;
    const top = Math.max(y[i],y[i+1])+(rail ? .64 : 1.62);
    if (tag === 'gardenGate' && !i) {
      F.box(a,b,base,top+.14,-.08,.08,dark);
      if (!lod) {
        for (let u=a+.12; u<b-.04; u+=.23) F.wall(u,u+.048,base,top+.14,.089,steel);
        for (const u of [a+.15,b-.15]) F.box(u-.09,u+.09,top-.24,top-.16,.09,.18,tube);
      }
      continue;
    }
    F.box(a,b,base,top,-.11,.11,plaster,'u');
    if (lod===2) continue;
    F.box(a,b,top,top+.09,-.15,.15,cap,'u');
    if (!rail) continue;
    for (const h of [.24,1.06]) F.box(a,b,top+h,top+h+.06,-.05,.05,dark);
    for (let u=a+.12; u<b-.06; u+=lod ? .56 : .18) {
      F.wall(u-.024,u+.024,top+.09,top+1.23,0,dark);
      F.face([[u+.024,top+.09,0],[u-.024,top+.09,0],[u-.024,top+1.23,0],[u+.024,top+1.23,0]],dark);
    }
  }
  for (let i=0; i<3; i++) {
    const u = (i-1)*4.66, top = Math.max(...y)+1.94;
    F.box(u-.17,u+.17,y[i]-.65,top,-.18,.18,plaster,'u');
    if (lod!==2) F.box(u-.21,u+.21,top,top+.1,-.22,.22,cap,'u');
  }
}

export function streetLife(mesh, rows, lod, height, pavement, boards, people, cars, sheet) {
  const place = (u,v) => u + '/' + v, parked = rows.filter(r => r[0] === 'bike').map(([,u,v]) => ({ t: 'bike', x: u/100, z: v/100, seed: 'sector'+u+'/'+v }));
  const looks = new Map(bikeLooks(parked).map(o => [place(Math.round(o.it.x*100),Math.round(o.it.z*100)),o]));
  for (const [tag,u,v,angle] of rows) {
    const x = u/100, z = v/100, R = dice('sector'+u+'/'+v);
    const F = new PlaceFrame(mesh,x,height(x,z),z,Math.cos(angle),Math.sin(angle),sheet);
    if (tag === 'reed' || tag === 'brush' || tag === 'trail') {
      meadow(F,tag,height,lod,R);
    } else if (tag === 'seat' || tag === 'walkBay') {
      garden(F,height,lod,R);
      if (people && tag === 'walkBay') {
        for (const t of [R.in(-3,-.68),R.in(.68,3)]) {
          const [px,,pz] = F.at(t,0,.51);
          people.push(R.of([0,2,3,4,5]),px,height(px,pz)+.07,pz,
            Math.sign(-t)*Math.PI/2-angle+R.in(-.3,.3),R.of([0,3,6]),R(),R(),.45);
        }
      }
    } else if (tag === 'rail' || tag === 'wall' || tag === 'gardenGate') {
      boundary(F,height,lod,tag);
    } else if (tag === 'shade') {
      // The east entrance has two open sides and narrow metal roofs.
      apron(F,9.35,4.5,height);
      for (const d of [-2.3,2.3]) {
        F.box(-8.75,8.75,2.8,3.02,d-1.48,d+1.48,white);
        F.box(-8.78,8.78,2.61,2.8,d-.14,d+.14,dark);
        for (const a of [-7.4,-3.7,0,3.7,7.4]) {
          F.box(a-.11,a+.11,0,2.61,d-.11,d+.11,steel,'ut');
          if (!lod) F.box(a-.07,a+.07,2.69,2.8,d-1.42,d+1.42,steel,'t');
        }
        if (people) F.m.light(...F.at(0,2.57,d),0xfffbe1,.54,7);
      }
    } else if (tag === 'screen') {
      chowk(F,height,lod,!!people);
    } else if (tag === 'hedge') {
      hedge(F,height,R);
    } else if (tag === 'cda' || tag === 'queue' || tag === 'guard' || tag === 'kiosk') {
      stand(tag,F,R,angle,lod,height,sheet,people);
    } else if (tag === 'bin') {
      if (lod || handheld.on) F.tube(0,0,0,1,.21,.27,6,dark);
      else dustbin(F,R);
    } else if (tag === 'visitor') {
      people?.push(R.of([0,2,3,4,5]),x,F.o[1]+.01,z,-angle+R.in(-.61,.61),0,R(),R(),.45);
    } else if (tag === 'person' || tag === 'path') {
      const y = tag === 'path' ? F.o[1]+.11 : pavement(x,z)+.15;
      const ahead = Math.PI/2-angle, one = (u,face,pose,kind) => people?.push(kind,
        x+F.rx*u,y+.01,z+F.rz*u,face,pose,R(),R(),.45);
      // two friends who talk, a man on his phone, or one who waits with a bag
      if (R.is(.6)) {
        const women = R.is(.3), who = () => R.of(women ? [4,4,5] : [0,2,0,3]);
        one(-.41,ahead+R.in(-.35,.35),R.of([POSE.talk,POSE.fold]),who());
        one(.41,ahead+Math.PI+R.in(-.35,.35),R.of([POSE.stand,POSE.talk]),who());
      } else one(0,ahead+R.in(-.4,.4),R.of([POSE.phone,POSE.phone,POSE.bag]),R.of([0,2,2,3]));
    } else if (tag === 'car') {
      apron(F,2.57,1.1,height);
      cars?.push(x,F.o[1],z,F.rx,F.rz,PARKED.indexOf('car'),Math.floor(R()*1e6));
    } else if (tag === 'bike') {
      if (lod === 2) continue;
      apron(F,1.13,.52,height);
      bakeBike(F.sub(0,0,0,Math.PI/2),looks.get(place(u,v)),lod || handheld.on ? 3 : 1);
    } else if (tag === 'fruit') {
      apron(F,2.2,1.55,height);
      // The seller stands at the end clear of both handles and umbrella.
      people?.push(1,...F.at(-1.64,.01,0),Math.PI/2-angle,5,R(),R(),.45);
      if (!lod && !handheld.on) cart(F,R);
      else {
        F.box(-1,1,.65,.93,-.53,.53,fruitWood,'u');
        for (const i of [-1,0,1]) F.box(.62*i-.29,.62*i+.29,.93,1.08,-.45,.45,fruit[i+1],'u');
        for (const a of [-.8,.8]) F.box(a-.09,a+.09,0,.65,-.5,.5,steel,'ut');
      }
    } else if (tag === 'markaz') {
      for (const a of [-1.24,1.24]) F.tube(a,0,-.7,2.85,.068,.052,6,steel);
      F.box(-1.82,1.82,1.68,2.88,.06,.15,dark,'u');
      boards.push([7,...F.at(0,2.28,.164),angle,3.57,1.14]);
    } else if (tag === 'flowers' && lod < 2) flowerRow(F,height,lod,R);
  }
}
