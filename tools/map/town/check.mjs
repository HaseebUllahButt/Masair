// Check the files a rider receives. No renderer or web server.
import assert from 'node:assert/strict';
import {roadCell} from './client.mjs';
import {packCell, unpackCell} from '../../../src/town/cell.js';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {buildRoute} from '../../../src/core/route.js';
import {inside} from '../../../src/city/claims.js';
import {ground} from './ground.mjs';

const load = id => readFileSync('public/map/'+id+'.json');
const route = buildRoute(JSON.parse(load('route')));
const folder = process.argv.includes('--islamabad') ? 'isb' : process.argv.includes('--raja') ? 'expansion/raja' : 'town';
const {cells, nodes, edges, markets, active, walk=[], closed=[]} = JSON.parse(load(folder+'/index'));
const faults = [], errors = (where, message) => faults.push(where+' '+message);
const chunks = new Map(), points = edges.map(() => []), graph = nodes.map(() => []);
const seen = new Set(), widths = {}, sources = {}, outlines = {};
const mouths = new Map(nodes.filter(n=>n[5]).map(n=>[n[5][2],null]));
const net = ground(route);
for (const id of JSON.parse(load('index')).chunks) {
  net.addChunk(id, JSON.parse(load('chunks/'+id)).roads.filter(r => mouths.has(r.id)));
}
for (const r of net.ribs) if (mouths.has(r.id)) mouths.set(r.id,r);
function segmentDistance(p,a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);
}
let peak=0, packed=0, grade=0, distance=0, joins=0, plots=0;
for (const id of cells) {
  const raw = load(folder+'/'+id), c = JSON.parse(raw), size = gzipSync(raw).length;
  if (folder === 'town') {
    const steps = JSON.stringify(packCell(roadCell(JSON.parse(raw))));
    assert.deepEqual(unpackCell(JSON.parse(steps)), roadCell(c), id);
  }
  chunks.set(id,c);
  peak=Math.max(peak,size);
  packed+=size;
  if (size>=25000) errors(id, size+' packed bytes');
  for (const [i,k,run] of c.edges) {
    if (!edges[i]?.[13].includes(id) || run.length<2) errors(id,'unexpected edge '+i);
    run.forEach((p,j) => {
      const prev=points[i][k+j];
      if (prev && String(prev)!==String(p)) errors(id,'broken seam '+i);
      points[i][k+j]=p;
    });
  }
  plots+=c.plots.length;
  for (const p of c.plots) outlines[p[7]]=(outlines[p[7]]||0)+1;
}
for (const [i,x,z,y,kind,join] of nodes) {
  if (kind!=='join') continue;
  joins++;
  seen.add(i);
  const [name,s,rid,w]=join, p=route[name].at(s);
  if (Math.hypot(x/100-p.x+p.rx*p.w/2,z/100-p.z+p.rz*p.w/2)>.03 || Math.abs(y/100-p.y)>.01)
    errors(rid,'wrong join at '+name+' '+s);
  const old = mouths.get(rid), xy = old?.pts.map(([x,,z])=>[x,z]);
  if (!old || old.w!==w || !xy.slice(1).some((q,j)=>segmentDistance([x/100,z/100],xy[j],q)<.03))
    errors(rid,'moved away from existing road');
  const near = edges.filter(e=>e[1]===i || e[2]===i);
  if (!near.length || near.some(e=>e[6]!==w || !rid.startsWith(e[15]+'-'))) errors(rid,'wrong mouth');
}
const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
for (const [i,a,b,en,,cls,w,lanes,one,speed,surface,l,r,keys,source] of edges) {
  const label=(en||cls)+' #'+i, line=points[i];
  graph[a].push(b); graph[b].push(a);
  widths[w]=(widths[w]||0)+1;
  sources[source]=(sources[source]||0)+1;
  if (!(w>=1.8 && w<=24 && l>=0 && r>=0 && (cls==='walk' ? lanes===0 : lanes>=1) && speed>0 && surface && typeof one==='boolean'))
    errors(label,'bad width or tags');
  if (!['tag','lanes','mouth','class','gap','arcade','photo','spacing'].includes(source)) errors(label,'unknown width source');
  if (closed.includes(edges[i][15])) errors(label,'closed street');
  if (walk.includes(edges[i][15]) && (cls!=='walk'||w!==3.4||one||l||r||surface!=='paving_stones'))
    errors(label,'walking street restrictions lost');
  if (keys.some(k=>!chunks.get(k)?.edges.some(row=>row[0]===i))) errors(label,'missing cell');
  if (String(line[0])!==String(nodes[a].slice(1,4)) || String(line.at(-1))!==String(nodes[b].slice(1,4)))
    errors(label,'does not meet node');
  for (let j=1;j<line.length;j++) {
    const p=line[j-1], q=line[j];
    if (!p || !q) { errors(label,'missing sample '+j); continue; }
    const d=dist(p,q), g=Math.abs(p[2]-q[2])/d;
    distance+=d/100;
    grade=Math.max(grade,g);
    if (!(d>0 && d<=400 && g<=.08)) errors(label,'spacing or grade at '+p);
    const x=(p[0]+q[0])/2, z=(p[1]+q[1])/2;
    const c=chunks.get(Math.floor(x/20000)+'_'+Math.floor(z/20000));
    if (!c || ![...c.asphalt,...c.junctions.map(a=>a[1])].some(rings=>
      inside(rings[0],x,z) && !rings.slice(1).some(r=>inside(r,x,z)))) errors(label,'missing asphalt at '+p);
  }
}
for (const i of seen) for (const j of graph[i]) seen.add(j);
for (const [i,x,z] of nodes) if (!seen.has(i)) errors('node '+i,'no route at '+[x,z]);
if (!plots || !joins || !edges.length) errors('town','missing plots, joins or streets');
if (folder!=='town' && active!==false) errors(folder,'expansion must stay off');
for (const key of walk) if (!edges.some(e=>e[15]===key)) errors(key,'missing walking street');
checkHouses();
console.log({metres:Math.round(distance),edges:edges.length,nodes:nodes.length,joins,plots,outlines,
  gradePercent:+(grade*100).toFixed(2),minWidth:Math.min(...Object.keys(widths)),maxWidth:Math.max(...Object.keys(widths)),sources,cells:cells.length,peak,packed,faults:faults.length});
if (faults.length) {
  console.error(faults.join('\n'));
  process.exitCode=1;
}

function checkHouses() {
  const grid = new Map(), stride=2400;
  const turn=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const contains=(rings,p)=>inside(rings[0],...p) && !rings.slice(1).some(r=>inside(r,...p));
  function overlaps(h,rings) {
    if (contains(rings,h[0]) || inside(h,...rings[0][0])) return true;
    for (const ring of rings) for (let i=0;i<h.length;i++) {
      const a=h[i], b=h[(i+1)%h.length];
      for (let j=0;j<ring.length;j++) {
        const c=ring[j], d=ring[(j+1)%ring.length];
        if (Math.max(a[0],b[0])<Math.min(c[0],d[0]) || Math.max(c[0],d[0])<Math.min(a[0],b[0]) ||
            Math.max(a[1],b[1])<Math.min(c[1],d[1]) || Math.max(c[1],d[1])<Math.min(a[1],b[1])) continue;
        if (turn(a,b,c)*turn(a,b,d)<=0 && turn(c,d,a)*turn(c,d,b)<=0) return true;
      }
    }
    return false;
  }
  function insert(rings,label,house=false) {
    const h=rings[0], x=h.map(p=>p[0]), z=h.map(p=>p[1]), checked=new Set();
    const obj={rings,label};
    for (let i=Math.floor(Math.min(...x)/stride);i<=Math.floor(Math.max(...x)/stride);i++)
      for (let j=Math.floor(Math.min(...z)/stride);j<=Math.floor(Math.max(...z)/stride);j++) {
        const key=i+'_'+j;
        if (!grid.has(key)) grid.set(key,[]);
        const block=grid.get(key);
        if (house) for (const prev of block) if (!checked.has(prev)) {
          checked.add(prev);
          if (overlaps(h,prev.rings)) errors(label,'overlaps '+prev.label);
        }
        block.push(obj);
      }
  }
  for (const [id,c] of chunks) {
    for (const r of c.asphalt) insert(r,id+' asphalt');
    for (const r of c.walks) insert(r,id+' walk');
    for (const [n,r] of c.junctions) insert(r,id+' junction '+n);
  }
  const lengths=points.map(line=>line.reduce((s,p,i)=>s+(i?dist(line[i-1],p):0),0));
  for (const [id,c] of chunks) for (const [outline,i,side,a,b,floors,use,source,sure] of c.plots) {
    const label=id+' plot '+outline[0]+' on edge '+i;
    if (!(edges[i] && (side===-1 || side===1) && a>=0 && b>a && b<=lengths[i]+1 && floors>=1 &&
        use && ['osm','ms','estimate'].includes(source) && sure>=0 && sure<=1 && outline.length>=3))
      errors(label,'bad plot fields');
    if (source==='estimate' && (use!=='shop' || !markets.includes(edges[i]?.[15]))) errors(label,'non-market fill');
    if (use==='shop' && (b-a<300 || b-a>800)) errors(label,'shop frontage outside 3 to 8 metres');
    insert([outline],label,true);
  }
}
