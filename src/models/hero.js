// The ride camera looks down -Z. Dimensions in metres and masses in kg.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kit, V } from './kit.js';

export const JOINTS=[];
function joint(name,parent,start,end,radius,mass){
 const length=V(...end).distanceTo(V(...start));
 JOINTS.push({name,parent,start,end,length,radius,mass});
}
joint('pelvis',null,[0,.848,.232],[0,.984,.193],.113,11);
joint('chest','pelvis',[0,.984,.193],[0,1.34,-.025],.142,24);
joint('head','chest',[0,1.34,-.025],[0,1.614,-.133],.123,5.5);
for(const s of [-1,1]){
 const n=s<0?'_left':'_right';
 joint('upper_arm'+n,'chest',[s*.19,1.291,.006],[s*.365,1.075,.054],.063,2.1);
 joint('lower_arm'+n,'upper_arm'+n,[s*.365,1.075,.054],[s*.302,1.016,-.249],.049,1.4);
 joint('hand'+n,'lower_arm'+n,[s*.302,1.016,-.249],[s*.295,1.025,-.349],.039,.52);
 joint('thigh'+n,'pelvis',[s*.102,.858,.226],[s*.199,.606,-.091],.084,7.4);
 joint('shin'+n,'thigh'+n,[s*.199,.606,-.091],[s*.176,.291,.154],.058,3.62);
 joint('foot'+n,'shin'+n,[s*.176,.291,.154],[s*.174,.254,-.02],.052,1.13);
}
export const RIDING_POSE=Object.fromEntries(JOINTS.map(j=>[j.name,j]));
const dark=0x1b1b20,metal=0xc7c6c0,copper=0xb45a2d,hide=0x49291e,denim=0x35435a;
function named(parent,obj,name,p=[0,0,0]){
 obj.name=name;obj.position.set(...p);parent.add(obj);return obj;
}
function ball(k,p,r,c,sy=r,sz=r){
 k.geo(new T.SphereGeometry(1,12,8).scale(r,sy,sz).translate(...p),c);
}
function garment(k,j){
 const {name,start:a,end:b,radius:r}=j;
 const c=name==='head'?0xe1d6bf:name.startsWith('foot')?dark:/pelvis|shin|thigh/.test(name)?denim:hide;
 k.rod(a,b,r,c,12);ball(k,a,r,c);ball(k,b,r,c);
}
export function buildHeroRider(){
 const root=new T.Group();
 const bones=JOINTS.map(j=>named(root,new T.Bone(),j.name,j.start));
 root.updateMatrixWorld();
 const skeleton=new T.Skeleton(bones);
 for(const part of ['suit','gloves']){
  const geo=[];
  JOINTS.forEach((j,i)=>{
   if(/lower_arm|hand/.test(j.name)!==(part==='gloves'))return;
   const k=kit();garment(k,j);
   const m=k.finish().children[0],g=m.geometry,n=g.attributes.position.count;
   const indices=new T.Uint16BufferAttribute(new Uint16Array(n*4),4),weights=new T.Float32BufferAttribute(new Float32Array(n*4),4);
   for(let v=0;v<n;v++){indices.setX(v,i);weights.setX(v,1)}
   g.setAttribute('skinIndex',indices);g.setAttribute('skinWeight',weights);geo.push(g);
  });
  const mesh=named(root,new T.SkinnedMesh(mergeGeometries(geo),new T.MeshStandardMaterial({vertexColors:true,roughness:.64})),part);
  mesh.bind(skeleton);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
 }
 return root;
}
const head=V(0,.985,-.40);
function part(parent,k,name,p=[0,0,0]){
 const m=k.finish().children[0];m.geometry.translate(...p.map(x=>-x));
 return named(parent,m,name,p);
}
export function buildHeroBike(){
 const root=new T.Group(),fork=named(root,new T.Group(),'fork',head.toArray());
 const body=kit(),steer=kit();
 for(const s of [-1,1]){
  const wheel=kit(),z=s<0?-.66:.62;
  wheel.geo(new T.TorusGeometry(.263,.042,10,36).rotateY(Math.PI/2).translate(0,.305,z),dark);
  const w=part(s<0?fork:root,wheel,s<0?'wheel_front':'wheel_rear',[0,.305,z]);
  if(s<0)w.position.sub(head);
  steer.rod([.081*s,.305,-.66],[.081*s,1.03,-.38],.021,metal);
  steer.rod([0,1.036,-.39],[.355*s,1.02,-.32],.014,dark);
  const dial=named(fork,new T.Group(),'dial'+s,[s*.061,.072,-.052]);dial.rotation.x=-.771;
  const needle=kit();needle.box(0,.015,0,.003,.043,.002,0xff4521);
  part(dial,needle,s<0?'needle_speed':'needle_rev');
  named(fork,new T.Group(),s<0?'mirror_left':'mirror_right',[s*.41,.075,.075]);
 }
 body.box(0,.72,.237,.232,.11,.701,hide,.051);
 ball(body,[0,.844,-.108],.144,copper,.116,.257);
 body.box(0,.495,-.031,.244,.298,.282,dark,.065);
 named(fork,new T.Group(),'lamp',[0,-.076,-.17]);
 part(root,body,'frame');part(fork,steer,'bars').position.sub(head);
 return root;
}
