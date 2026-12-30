import { unpackCell } from '../town/cell.js';
import { marirHeight } from './ground/marir.js';
import {routeSamples} from './route.js';
import { FORMAT, SMALL, unpack as unpackLists } from './small.js';
// Loads files from public/map/ once each. A stand-in road is used only if the map is missing.
const cache = new Map();
const root = import.meta.env?.BASE_URL ?? '/';

// Workers read the map themselves: during the start the page is busy for a second at a time, and nobody should wait for it.
// Only the road comes from the page: its points are worked out there anyway, and each worker gets them as soon as they are.
let remote, here, told, usual = false; const placed = new Promise(ok => { here = ok; }), road = new Promise(ok => { told = ok; }), listeners = new Set();
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.addEventListener('message', e => {
    const d = e.data; if (!d?.mapPort && !d?.mapRoad) return;
    e.stopImmediatePropagation()
    if (d.mapRoad) told({ samples: d.mapRoad }); else { remote = d.mapPort; here(d.mapBase); if (usual = d.usual) pieces = get(USUAL.file + '.json').catch(() => ({})); }
  })
}
/** a worker may ask for files from now on */
export const mapped = placed;

// The map pieces round the usual start (Saddar) are one file of a built game, made by vite.config.js: 30 small files would wait
// for the page and the workers in the busiest moment, and houses and road for them. A start at another place takes the small files.
const USUAL = typeof __USUAL__ === 'undefined' ? null : __USUAL__; let bytes = null, pieces = null; const inside = name => name.startsWith('chunks/') && USUAL?.ids.includes(name.slice(7));
/** the page, before it makes a worker: the ride begins at the usual place */
export function usualStart() { if (USUAL) { usual = true; bytes = get(USUAL.file + '.json', 'bin'); bytes.catch(() => {}); } }
let samples
/** the page has built the road from this file: all workers that need it get it (6 MB), also those that come later */
export function shareRoad(value) { samples = routeSamples(value); for (const f of listeners) f(); }
export function shareMaps(worker, road = true) {
  const { port1, port2 } = new MessageChannel(); let sent = false; const send = () => { sent = true; listeners.delete(send); worker.postMessage({ mapRoad: samples }); };
  // a page that never shares the road (a tool) still answers the worker that asks for it
  port1.onmessage = async ({ data: name, ports: [reply] }) => {
    try { const value = await loadMap(name), s = routeSamples(value); if (!sent) reply.postMessage(s ? { samples: s } : value); } catch (e) { reply.postMessage({ mapError: String(e) }); } finally { reply.close(); }
  }
  worker.postMessage({ mapPort: port2, mapBase: document.baseURI, usual }, [port2]); if (!road) return; if (samples) send(); else listeners.add(send);
}
const theRoad = () => Promise.race([road, new Promise((resolve, reject) => {
  const { port1, port2 } = new MessageChannel(); port1.onmessage = ({ data }) => { port1.close(); data.mapError ? reject(Error(data.mapError)) : resolve(data); }; remote.postMessage('route', [port2]);
})]);

/** a file is on its way: the page asks for the first pieces of the map, so that the bar can move. The workers read them from the store of the browser */
export const fetchMap = name => (bytes && inside(name) ? bytes.catch(() => get(name + '.json', 'bin')) : get(name + '.json', 'bin')).catch(e => { globalThis.rideLoad?.fail(); throw e; });

/** a file of numbers, not kept */
export const mapBytes = path => get(path, 'bin');
async function get(path, kind = 'json') {
  const r = await fetch(remote ? new URL(root + 'map/' + path, await placed) : root + 'map/' + path); // a worker of a built game lives in another folder
  const type = r.headers.get('content-type') ?? '';
  if (!r.ok || (kind === 'json' && type.includes('html'))) throw new Error('no map file ' + path);
  return kind === 'json' ? r.json() : r.arrayBuffer();
}

// a built game has the long lists as small files too (small.js); the text stays beside them for the tools
function list(name) {
  const plain = () => get(name + '.json');
  if (pieces && inside(name)) return pieces.then(all => all[name.slice(7)] ?? plain());
  if (typeof __FILES__ !== 'undefined') {
    if (SMALL.includes(name)) return get(`${name}.${FORMAT}.bin`, 'bin').then(unpackLists).catch(plain);
    if (/^town\/-?\d+_-?\d+$/.test(name)) return get(name + '.steps2.bin', 'bin').then(unpackCell).catch(plain);
  }
  return plain();
}

/** loadMap('index' | 'route' | 'metro' | 'terrain' | 'chunks/cx_cz'). terrain comes with .data and .height(x, z). */
export function loadMap(name) {
  if (!cache.has(name)) cache.set(name, (remote && name === 'route' ? theRoad() : name === 'terrain' ? terrain() : list(name)).catch(e => {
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
  for(let i=from;i<to;){
    const x=i%nx, end=Math.min(to,i-x+nx)
    if(i<nx) for(let left=i?h[i-1]:0;i<end;i++){ const v=bytes[i]|bytes[n+i]<<8; h[i]=left=left+(v>>>1^-(v&1))|0; data[i]=(base+left)/200 }
    else for(let left=x?h[i-1]:0, corner=x?h[i-nx-1]:0, up=0;i<end;i++){ const v=bytes[i]|bytes[n+i]<<8; up=h[i-nx]; h[i]=left=left+up-corner+(v>>>1^-(v&1))|0; corner=up; data[i]=(base+left)/200 } // one row: the first point has only the one above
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
// The usual start needs only the land round Saddar: a small file of its own (vite.config.js), a seventh of the whole land. The whole land comes
// after the start (main.js), or as soon as somebody needs it. So whoever reads heights away from the rider waits for need() of that place first.
async function terrain() {
  const files = () => Promise.all([get('height.bin','bin'),get('fine.bin','bin')]), p = usual && USUAL?.land
  const [meta, near, all] = await Promise.all([get('terrain.json'), p && get(p.file,'bin').catch(()=>null), p ? null : files()])
  const t = withHeight({...meta,data:new Float32Array(meta.nx*meta.nz),fine:[]}), rows=(p,d)=>{ for(let z=0;z<p.nz;z++) t.data.set(d.subarray(z*p.nx,z*p.nx+p.nx),(p.j+z)*t.nx+p.i) }
  const fill=async([h,f],run)=>{ t.data.set(run?await run(unpacking(meta,h)):unpack(meta,h)); t.refine(unpackFine(meta,f,t.data)) }
  if(near){
    rows(p,unpack(p,near)); const side=(o,i,n,all)=>[i?o+i*t.step:-Infinity,i+n<all?o+(i+n-1)*t.step:Infinity], [x0,x1]=side(t.x0,p.i,p.nx,t.nx), [z0,z1]=side(t.z0,p.j,p.nz,t.nz) // no end where the map ends
    let come=null, here=false
    t.whole=run=>come??=files().then(all=>fill(all,run)).then(()=>{ here=true }).catch(e=>{ come=null; throw e })
    t.need=(a,b,c=a,d=b)=>here||a>=x0&&b>=z0&&c<=x1&&d<=z1?undefined:t.whole()
  } else await fill(all ?? await files())
  return t
}
/** the lake shows hills far from the road: their heights come with it, and only on the page */
let lake; export const lakeLand = (T, run) => lake ??= (async () => {
  if (!T.lake) return; await T.whole(); const { i, j, nx, nz } = T.lake, d = await run(unpacking({ nx, nz }, await get('height_lake.bin', 'bin'))); for (let z = 0; z < nz; z++) T.data.set(d.subarray(z * nx, z * nx + nx), (j + z) * T.nx + i);
})().catch(e => { lake = null; throw e; });
export function withHeight(t) {
  const { x0, z0, step, nx, nz, data } = t, fine = (t.fine ?? []).map(withHeight); // small pieces with more detail lie over the wide grid
  t.height = (x, z) => {
    for (const f of fine) if (x >= f.x0 && z >= f.z0 && x < f.x0 + (f.nx - 1) * f.step && z < f.z0 + (f.nz - 1) * f.step) return f.height(x, z);
    const u = Math.min(nx - 1.001, Math.max(0, (x - x0) / step)), v = Math.min(nz - 1.001, Math.max(0, (z - z0) / step));
    const i = u | 0, j = v | 0, f = u - i, g = v - j, a = j * nx + i, b = a + nx;
    const base = (data[a] * (1 - f) + data[a + 1] * f) * (1 - g) + (data[b] * (1 - f) + data[b + 1] * f) * g;
    return x > -235 && x < 220 && z > -594 && z < -29 ? marirHeight(x,z,base) : base;
  };
  /** one more piece over the wide grid (src/town/packs.js) */
  t.more = p => { fine.push(withHeight(p)); };
  t.refine = list => { t.fine = list; fine.push(...list.map(withHeight)); };
  /** need(x0, z0, x1, z1): something to wait for when the heights of that place are not here yet, see terrain() */
  t.need ??= () => undefined; t.whole ??= async () => {};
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
