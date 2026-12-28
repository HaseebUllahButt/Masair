// Puts the finished landmark models (src/models) on the ground that layout.js kept for them. They are built
// near the start first. Their shapes go to the graphics card in small parts before they come into view.
import * as THREE from 'three';
import { Mesh as Shape, Frame, L, atNight } from './mesh.js';
import { toGeometry } from './material.js';
import { yardSample } from '../models/faizabad.js';

/** after dark: [height of the lamps, metres between them, colour, power, radius] along the front of each place */
const LIT = { flashmans: [3.35, 5.2, 0xffbe78, 1.5, 9], stpauls: [.35, 7, 0xffd9a8, 2.2, 12], liaquat: [.35, 6, 0xfff0d0, 1.7, 10], hospital: [3.2, 6, 0xe2efff, 1.5, 9], mall: [.4, 5.5, 0x9fe8d8, 1.7, 10], arid: [.4, 6, 0xffe0b0, 1.6, 10],
  // these models have their own lamps: only the light on the ground is added
  coachTerminal: [0, 6, 0xeaf2ff, 1.8, 11], roadsideHotel: [0, 6, 0xffc888, 1.7, 10], workshops: [0, 6, 0xfff0d0, 1.4, 8] };
/** wall lamps or ground lights of all places, one small mesh, and their light on the walls and the ground */
function lamps(ctx, group, list) {
  const S = new Shape(1024), pools = []; for (const l of list) { const q = LIT[l.id]; if (!q) continue; const n = Math.max(2, Math.round(l.w / q[1])), F = new Frame(S, l.x, l.y, l.z, Math.cos(l.turn), -Math.sin(l.turn)); for (let i = 0; i < n; i++) { const u = (i + .5) / n * l.w - l.w / 2, d = l.d / 2 + (q[0] > 1 ? .12 : 1.1); if (q[0]) F.box(u - .1, u + .1, q[0] - .14, q[0] + .14, d - .08, d + .1, { l: L.METAL, c: q[2], g: atNight(1) }, ''); S.light(...F.at(u, 0, l.d / 2 + 1.2), q[2], q[3], q[4]); } }
  ctx.pools?.set('landmarks', S.lights); const g = S.done(0, 0, 0); if (!g) return null; const m = new THREE.Mesh(toGeometry(g), ctx.materials.city); m.name = 'landmark lamps'; m.frustumCulled = true; m.matrixAutoUpdate = false; group.add(m); return m;
}

/** a low concrete base under the lots that stand on sloping ground */
function bases(ctx, group, list) {
  const S = new Shape(256); for (const l of list) if (l.drop) new Frame(S, l.x, l.y, l.z, Math.cos(l.turn), -Math.sin(l.turn)).box(-l.w / 2, l.w / 2, -l.drop - .1, .005, -l.d / 2, l.d / 2, { l: L.CONCRETE, c: 0xb9b2a6 }, '');
  const g = S.done(0, 0, 0); if (!g) return; const m = new THREE.Mesh(toGeometry(g), ctx.materials.city); m.name = 'landmark bases'; m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); return m;
}

/** one triangle without size in each material of the places. It goes through the first real pictures, while the game
 *  loads, so that no shader and no sign picture is new during the ride. (compileAsync prepares them for another target.) */
function warm(ctx, all) {
  const W = new THREE.Group(), had = new Set(); let seen = 0; W.name = 'warm places'; for (const l of all) l.g.traverse(o => { if (!o.isMesh || had.has(o.material)) return; had.add(o.material); const q = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(o.geometry.attributes)) q.setAttribute(n, new THREE.BufferAttribute(new a.array.constructor(3 * a.itemSize), a.itemSize, a.normalized)); if (o.geometry.index) q.setIndex([0, 1, 2]); const m = new THREE.Mesh(q, o.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (!W.children.length) m.onAfterRender = () => { seen++; }; W.add(m); });
  ctx.scene.add(W); const end = () => { W.removeFromParent(); for (const m of W.children) m.geometry.dispose(); }; return { end, done: () => seen > 30 && (end(), true) };
}

export async function createLandmarks(ctx, group, list, view, feed, beds) {
  const all = [], pending = [], warming = []; ctx.shaders?.later(yardSample);
  const far = (l,p) => Math.hypot(l.x-p.x,l.z-p.z);
  let started = !ctx.startPos;
  ctx.started?.then(()=>{ started=true; });
  async function build(l) { const M = ctx.models?.[l.id]; if (!M) return; let g; try { g = ctx.placeModel ? await ctx.placeModel(l.id) : M.build(); } catch (e) { console.warn('landmark', l.id, e); if ((l.lost = (l.lost ?? 0) + 1) < 20) setTimeout(() => pending.push(l), 2000); /* a lost download: again in 2 s */ return; } g.name = 'landmark ' + l.id; g.position.set(l.x, l.y, l.z); g.rotation.y = l.turn; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.visible = false; group.add(g); g.updateMatrixWorld(true); if (M.plants && beds) { const a = M.plants(), c = Math.cos(l.turn), n = Math.sin(l.turn); for (let i = 0; i < a.length; i += 9) { const [u, d] = [a[i + 1], a[i + 3]]; a[i + 1] = l.x + u * c + d * n; a[i + 2] += l.y; a[i + 3] = l.z - u * n + d * c; a[i + 7] += l.turn; } g.userData.plants = a; beds.add(g); } const parts = []; g.traverse(o => { if (o.isMesh) parts.push(o.geometry); }); if (started) await ctx.shaders?.have(g); all.push({ ...l, g, parts, sent: false }); }
  const initial=[];
  for (const l of list) {
    if (ctx.startPos && far(l,ctx.startPos)>(ctx.startReach?ctx.startReach+ctx.startAhead:view)) pending.push(l); // those come after the start, the nearest first
    else initial.push(build(l));
  }
  await Promise.all(initial);
  const floor = bases(ctx, group, list), bulbs = lamps(ctx, group, list); if (bulbs) bulbs.visible = false;
  let building=null, n = 0, x = 1e9, z = 1e9, next = null, first = all.length ? warm(ctx,all) : null;
  const lacks = (p, reach = view) => { const near = l => l && far(l, p) <= reach, a = near(building) && building, b = pending.find(near), c = all.find(l => !l.sent && near(l)); return a ? a.id + ' (is being built)' : b ? b.id + ` (waits${building ? ' for ' + building.id : ''})` : c ? c.id + ' (on its way to the card)' : ''; };
  return { list, lacks, ready: (p, reach) => !lacks(p, reach), update(p, bytes) {
    if (!building && pending.length && n%20===0) {
      pending.sort((a,b)=>far(a,p)-far(b,p));
      if (far(pending[0],p)<(started?view+900:ctx.startReach?ctx.startReach+ctx.startAhead:view)) { // before the ride only what the start waits for: a test page never starts one
        const before=all.length;
        building=pending.shift();
        build(building).then(()=>{
          if(all.length>before) warming.push(warm(ctx,[all.at(-1)]));
          building=null;
        });
      }
    }
    for(let j=warming.length-1;j>=0;j--)if(warming[j].done())warming.splice(j,1);
    if (first?.done()) first = null; if (next && bytes > 0) { while (next.parts.length && (bytes = feed.send(next.parts[0], bytes)) >= 0) next.parts.shift(); if (!next.parts.length) { next.sent = true; next = null; x = 1e9; } }
    if (n++ % 10 && Math.hypot(p.x - x, p.z - z) < 20) return; x = p.x; z = p.z; for (const l of all) l.g.visible = l.sent && far(l, p) < view; next ??= all.filter(l => !l.sent && far(l, p) < view + 250).sort((a, b) => far(a, p) - far(b, p))[0]; if (bulbs) bulbs.visible = (ctx.time?.lamps ?? 0) > 0; }, dispose() { for(const w of warming) w.end(); first?.end(); ctx.pools?.set('landmarks', null); if (floor) { floor.removeFromParent(); floor.geometry.dispose(); } if (bulbs) { bulbs.removeFromParent(); bulbs.geometry.dispose(); } for (const l of all) { l.g.removeFromParent(); l.g.traverse(o => { if (o.isMesh) feed.drop(o.geometry); }); } } };
}
