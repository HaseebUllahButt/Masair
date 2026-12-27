// Only the stationary street details go into these meshes. The city draws
// people and parked cars from the lists attached to their block.
import { PlaceFrame, dice, mat, L } from '../city/placekit.js';
import { PARKED } from '../city/sizes.js';
import { bike, bikeBox, cart } from '../city/props.js';
import { handheld } from '../city/mesh.js';
import { shrub } from '../city/isb.js';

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

export function streetLife(mesh, rows, lod, height, pavement, boards, people, cars) {
  for (const [tag,u,v,angle] of rows) {
    const x = u/100, z = v/100, R = dice('sector'+u+'/'+v);
    const F = new PlaceFrame(mesh,x,height(x,z),z,Math.cos(angle),Math.sin(angle));
    if (tag === 'person' || tag === 'path') {
      const y = tag === 'path' ? F.o[1]+.11 : pavement(x,z)+.15;
      people?.push(R.of([0,2,3,4,5]),x,y+.01,z,Math.PI/2-angle+R.in(-.45,.45),
        R.of([0,0,3,6]),R(),R(),.45);
    } else if (tag === 'car') {
      apron(F,2.57,1.1,height);
      cars?.push(x,F.o[1],z,F.rx,F.rz,PARKED.indexOf('car'),Math.floor(R()*1e6));
    } else if (tag === 'bike') {
      if (lod === 2) continue;
      apron(F,1.13,.52,height);
      if (lod || handheld.on) bikeBox(F,0,R);
      else bike(F,0,0,0,R);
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
