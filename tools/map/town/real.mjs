// Draws every real front of src/town/real-shops.js and real-murree.js alone, near, middle and far: no bad numbers, and each board has its drawing.
//   node tools/map/town/real.mjs
import { readFileSync } from 'node:fs'; const R = new URL('../../../', import.meta.url).href;
const { REAL: TOWN, boardsOf } = await import(R+'src/town/real-shops.js'), { MURREE, idOf } = await import(R+'src/town/real-murree.js'), { ids } = await import(R+'src/town/real-place.js'), REAL = [...TOWN, ...MURREE], { prep, drawPlot } = await import(R+'src/city/building.js'), { Mesh, openSheet } = await import(R+'src/city/mesh.js'), { shopsOf } = await import(R+'src/city/open.js');
const signs = openSheet(JSON.parse(readFileSync(new URL('public/tex/city/sheet.json', R)))), id = [...ids(TOWN), ...MURREE.map(idOf)]; let sum=[0,0,0], lost=[];
REAL.forEach((r,i)=>{ for(const [k] of boardsOf(r)) if(signs.shops[id[i]+'/'+k]==null) lost.push(id[i]+'/'+k);
 const poly=[[0,0],[r.w,0],[r.w,-13],[0,-13]], c={signs,land:()=>0,toRoad:(x,z)=>({x:0,z:1,d:z>-1?5:40,y:0}),zone:'mid'};
 const row=[]; for(const lod of [0,1,2]){ const p=prep({id:id[i],poly:poly.map(q=>q.slice()),use:'retail',levels:r.levels,h:r.levels*3.3+.3,dist:10,trade:'cloth',real:r,look:r.face?'mall':'bikes',street:r.face?'market':'bikes',base:0},c); for(const e of p.E) if(e.street){ e.du=1.3; e.dg=1.6; e.low=2; e.hide=0; } const M=new Mesh(65536); drawPlot(M,p,c,lod); let bad=0; for(let k=0;k<M.n*3;k++) if(!Number.isFinite(M.pos[k])) bad++; row.push(M.t/3|0); sum[lod]+=M.t/3|0; if(bad){ console.log('BAD numbers',id[i],lod,bad); process.exitCode=1; } if(!lod) row.unshift(p.E.filter(e=>e.street).length+' street', p.main? shopsOf(p,p.main).map(u=>u.trade+':'+u.state).join(' '):'-'); }
 console.log(id[i].slice(28).padEnd(24), row.join(' | ')); });
console.log('triangles in all, near/mid/far', sum.join(' '), 'boards without a drawing', lost);
if(lost.length) process.exitCode=1;
