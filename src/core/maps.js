import {routeSamples} from './route.js';
import { FORMAT, SMALL, unpack as unpackLists } from './small.js';
// Loads files from public/map/ once each. A stand-in road is used only if the map is missing.
const cache = new Map();
const root = import.meta.env?.BASE_URL ?? '/';

// Workers request the page's cached map. Each gets a private copy because
// the city annotates buildings and the ground worker indexes roads.
let remote
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.addEventListener('message', e => {
    if (!e.data?.mapPort) return
    e.stopImmediatePropagation()
    remote = e.data.mapPort
  })
}
export function shareMaps(worker) {
  const {port1,port2}=new MessageChannel()
  port1.onmessage=async ({data:name,ports:[reply]})=>{
    try {
      if(name.startsWith('chunks/')){ const text=(await pieceText(name)).slice(0); reply.postMessage({text},[text]); return }
      const value=await loadMap(name)
      if(name==='terrain'){
        const {height,fine,...grid}=value
        reply.postMessage({...grid,fine:fine?.map(({height,...p})=>p)})
      } else if(name==='route' && routeSamples(value)) reply.postMessage({samples:routeSamples(value)})
      else reply.postMessage(value)
    } catch(e){reply.postMessage({mapError:String(e)})}
    finally {reply.close()}
  }
  worker.postMessage({mapPort:port2},[port2])
}
function shared(name){
  return new Promise((resolve,reject)=>{
    const {port1,port2}=new MessageChannel()
    port1.onmessage=({data})=>{
      port1.close()
      if(data.mapError) reject(Error(data.mapError))
      else resolve(name==='terrain'?withHeight(data):data.text?read(data.text):data)
    }
    remote.postMessage(name,[port2])
  })
}

// The text of a map piece as it came. The page only hands it on. Before, it read the text and copied the result for each
// worker: some 10 ms (30 on a slow computer) when a new stretch of the city is planned, as 50 to 90 pieces come at once.
const texts = new Map(), read = text => JSON.parse(new TextDecoder().decode(text));
export function pieceText(name) {
  if (!texts.has(name)) texts.set(name, get(name + '.json', 'bin').catch(e => { texts.delete(name); globalThis.rideLoad?.fail(); throw e; }));
  return texts.get(name);
}

async function get(path, kind = 'json') {
  const r = await fetch(root + 'map/' + path);
  const type = r.headers.get('content-type') ?? '';
  if (!r.ok || type.includes('html')) throw new Error('no map file ' + path);
  return kind === 'json' ? r.json() : r.arrayBuffer();
}

// a built game has the long lists as small files too (small.js); the text stays beside them for the tools
const list = name => typeof __FILES__ !== 'undefined' && SMALL.includes(name) ? get(`${name}.${FORMAT}.bin`, 'bin').then(unpackLists).catch(() => get(name + '.json')) : get(name + '.json');

/** loadMap('index' | 'route' | 'metro' | 'terrain' | 'chunks/cx_cz'). terrain comes with .data and .height(x, z). */
export function loadMap(name) {
  if (!cache.has(name)) cache.set(name, (remote ? shared(name) : name === 'terrain' ? terrain() : name.startsWith('chunks/') ? pieceText(name).then(read) : list(name)).catch(e => {
    globalThis.rideLoad?.fail();
    if (name.startsWith('chunks/')) { cache.delete(name); throw e; } // steady.js asked for 15 s. Not an empty piece for ever: the road and the city ask again later
    const s = standIn(name); if (s) { console.warn('stand-in map used for', name); return s; }
    throw e;
  }));
  return cache.get(name);
}

export function unpack(meta, buf) { for (const w = unpacking(meta, buf); ;) { const r = w.next(); if (r.done) return r.value } }
/** the same in parts, see parts.js */
export function* unpacking(meta, buf) {
  const n=meta.nx*meta.nz, bytes=new Uint8Array(buf,4), data=new Float32Array(n)
  if(bytes.length!==2*n) throw Error('terrain size')
  const base=new DataView(buf).getInt32(0,true)
  // each height is stored as the step away from the slope of its three neighbours before it, low bytes first
  const nx=meta.nx, h=new Int32Array(n)
  for(let i=0;i<n;i+=16384){ heights(data,h,bytes,base,nx,i,Math.min(n,i+16384)); yield }
  return data
}
function heights(data, h, bytes, base, nx, from, to) {
  const n=h.length
  for(let i=from;i<to;i++){
    const x=i%nx, z=i>=nx, v=bytes[i]+256*bytes[n+i]
    h[i]=(x&&z?h[i-1]+h[i-nx]-h[i-nx-1]:x?h[i-1]:z?h[i-nx]:0)+(v>>>1^-(v&1))
    data[i]=(base+h[i])/200
  }
}
/** the small pieces with a point every 2 m. Their edge is not in the file: it lies exactly on the wide grid */
export function unpackFine(meta,buf,data) {
  const wide=withHeight({...meta,fine:[],data}); let at=0
  return meta.fine?.map(p=>{
    const {x0,z0,step,nx,nz}=p, d=unpack(p,buf.slice(at,at+=4+2*nx*nz))
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i+=j&&j<nz-1&&!i?nx-1:1)d[j*nx+i]=wide.height(x0+i*step,z0+j*step)
    return {...p,data:d}
  })
}
async function terrain() {
  const [meta, buf, f] = await Promise.all([get('terrain.json'),get('height.bin','bin'),get('fine.bin','bin')]), data=unpack(meta,buf)
  return withHeight({...meta,data,fine:unpackFine(meta,f,data)})
}
/** the lake shows hills far from the road: their heights come with it, and only on the page */
let lake; export const lakeLand = (T, run) => lake ??= (async () => {
  if (!T.lake) return; const { i, j, nx, nz } = T.lake, d = await run(unpacking({ nx, nz }, await get('height_lake.bin', 'bin'))); for (let z = 0; z < nz; z++) T.data.set(d.subarray(z * nx, z * nx + nx), (j + z) * T.nx + i);
})().catch(e => { lake = null; throw e; });
export function withHeight(t) {
  const { x0, z0, step, nx, nz, data } = t, fine = (t.fine ?? []).map(withHeight); // small pieces with more detail lie over the wide grid
  t.height = (x, z) => {
    for (const f of fine) if (x >= f.x0 && z >= f.z0 && x < f.x0 + (f.nx - 1) * f.step && z < f.z0 + (f.nz - 1) * f.step) return f.height(x, z);
    const u = Math.min(nx - 1.001, Math.max(0, (x - x0) / step)), v = Math.min(nz - 1.001, Math.max(0, (z - z0) / step));
    const i = u | 0, j = v | 0, f = u - i, g = v - j, a = j * nx + i, b = a + nx;
    return (data[a] * (1 - f) + data[a + 1] * f) * (1 - g) + (data[b] * (1 - f) + data[b + 1] * f) * g;
  };
  return t;
}

function standIn(name) {
  if (name === 'index') return { version: -1, chunkSize: 256, chunks: [], bounds: { minX: -500, maxX: 500, minZ: -3000, maxZ: 200 } };
  if (name === 'metro') return { track: [], pierSpacing: 28, stations: [] };
  if (name === 'terrain') return withHeight({ x0: -4000, z0: -4000, step: 4000, nx: 3, nz: 3, data: new Float32Array(9) });
  if (name !== 'route') return null;
  const line = (dir) => {
    const pts = [];
    for (let i = 0; i <= 700; i++) { const t = dir === 'north' ? i : 700 - i, z = -t * 4, c = Math.sin(z / 260) * 40; pts.push([c + (dir === 'north' ? -7 : 7), 0.2, z, 10.2, 3, 'road']); }
    return { id: dir, name: 'Murree Road', dir, pts };
  };
  return { lines: [line('north'), line('south')] };
}
