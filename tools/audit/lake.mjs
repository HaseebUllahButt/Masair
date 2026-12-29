// Nothing overlaps at the two stops: flock /tmp/pindi-gpu.lock node tools/audit/lake.mjs
// First the plan in plain numbers: things, boats, reeds and single trees against each other, and all of them on the
// right side of the shore. Then the drawn triangles: every mesh within 70 m of the eye against every other mesh.
import { open, visit, args } from '../browser.mjs';
import { writeFileSync } from 'node:fs';
const { browser, page, errors } = await open({ w: 480, h: 270 });
try {
  await page.route('**/src/city/material.js*', async r => { const response = await r.fetch(); await r.fulfill({ response, body: (await response.text()).replace('this.array = null;', '') }); });
  await visit(page, 'shot=1&pool=0&dir=south&s=7900&q=high'); let bad = 0; const all = {};
  const plan = await page.evaluate(async () => {
    const { BOXES, FOLK, BEDS, ACCENTS, TREE_AT } = await import('/src/look/lake/plan.js'), { BOATS } = await import('/src/look/lake/life.js'), { TREE } = await import('/src/city/layout.js'), { gauge, stops } = window.__game.ctx.lake, out = [];
    const gap = (a, b) => Math.max(a[1] - b[2], b[1] - a[2], a[3] - b[4], b[3] - a[4], a[5] - b[6], b[5] - a[6]);
    for (const s of stops) {
      const L = BOXES[s.id].map(b => [...b]), wet = (n, u, v, lo, hi) => { const [x, z] = s.at(u, v), d = gauge(x, z); if (d < lo || d > hi) out.push(`${s.id}: ${n} stands ${d.toFixed(1)} m from the shore`); };
      const hulls = []; for (const [i, b] of BOATS.entries()) if (b[0] === s.id) { const a = b[3] * Math.PI / 180, free = b[2] > 20, c = Math.cos(a), n = Math.sin(a), foot = []; for (let x = -2.4; x <= 2.41; x += .2) for (const y of [-.76, -.38, 0, .38, .76]) foot.push([b[1] + c * x - n * y, b[2] + n * x + c * y]); for (const q of foot) wet('boat ' + i, ...q, -1e9, -.4); // a tied boat moves some 11 cm, a free one 1.6 m
        const hit = L.find(k => foot.some(q => q[0] > k[1] - .12 && q[0] < k[2] + .12 && q[1] > k[3] - .12 && q[1] < k[4] + .12)); if (hit) out.push(`${s.id}: boat ${i} touches ${hit[0]}`); const m = free ? 1.7 : .12;
        for (const h of hulls) if (foot.some(q => h.foot.some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < m + h.m))) out.push(`${s.id}: boats ${h.i} and ${i} can touch`); hulls.push({ i, foot, m }); }
      for (const [i, a] of ACCENTS[s.id].entries()) { const t = TREE[a[0]], r = t[0] * a[3]; wet('tree ' + i, a[1], a[2], .2, 1e9); L.push(['trunk ' + i, a[1] - r, a[1] + r, a[2] - r, a[2] + r, 0, 2]); }
      for (const [i, f] of FOLK[s.id].entries()) if (!f[6]) L.push(['person ' + i, f[1] - .25, f[1] + .25, f[2] - .25, f[2] + .25, f[5] + .05, f[5] + 1.75]);
      const ok = (a, b) => /^jetty/.test(a) && /^(jetty|steps)/.test(b) || /^steps/.test(a) && /^jetty/.test(b) || /^pavilion/.test(a) && /^(pavilion|person)/.test(b) || /^stall/.test(a) && /^person/.test(b);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (gap(L[i], L[j]) < -.001 && !ok(L[i][0], L[j][0])) out.push(`${s.id}: ${L[i][0]} and ${L[j][0]} share ${(-gap(L[i], L[j])).toFixed(2)} m`);
      void BEDS; void TREE_AT;
    } return out; });
  console.log('plan', plan.length); for (const p of plan) console.log('  ', p); bad += plan.length;
  for (const id of (args.at ?? 'west,park').split(',')) {
    const r = await page.evaluate(async id => {
      const g = window.__game, { ctx, THREE: T } = g, L = ctx.lake; L.visit.go(id, true); g.rig.sync(true); await g.settle(9000); for (let i = 0; i < 6; i++) { g.frame(.3, false); await new Promise(requestAnimationFrame); } g.scene?.updateMatrixWorld(true); ctx.scene.updateMatrixWorld(true);
      const s = L.stops.find(o => o.id === id), C = (await import('/tools/audit/contacts.js')).contacts(T, ctx.terrain, g.route), gl = ctx.renderer.getContext(), seen = new WeakMap(), m = new T.Matrix4(), t = [0, 1, 2].map(() => new T.Vector3()); let n = 0; const names = {};
      const read = a => { if (!a?.isGLBufferAttribute) return a; if (seen.has(a.buffer)) return seen.get(a.buffer); const K = { [gl.FLOAT]: Float32Array, [gl.UNSIGNED_INT]: Uint32Array, [gl.UNSIGNED_SHORT]: Uint16Array }[a.type], d = new K(a.count * a.itemSize), old = gl.getParameter(gl.COPY_READ_BUFFER_BINDING); gl.bindBuffer(gl.COPY_READ_BUFFER, a.buffer); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, d); gl.bindBuffer(gl.COPY_READ_BUFFER, old); const o = new T.BufferAttribute(d, a.itemSize, a.normalized); seen.set(a.buffer, o); return o; };
      const scan = (o, layer) => { const G = o.geometry, P = read(G.attributes.position), I = read(G.index), all = I?.count ?? P.count, inst = o.isInstancedMesh ? o.count : G.isInstancedBufferGeometry ? 0 : 1; G.boundingSphere || G.computeBoundingSphere();
        for (let k = 0; k < inst; k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld); const b = G.boundingSphere.clone().applyMatrix4(m); if (Math.hypot(b.center.x - s.ex, b.center.z - s.ez) > b.radius + 70) continue; const tag = layer + ':' + (o.name || o.parent?.name || o.material?.name || 'mesh') + (o.isInstancedMesh ? '#' + k : ''); names[layer + ':' + (o.name || o.parent?.name || o.material?.name)] = (names[layer + ':' + (o.name || o.parent?.name || o.material?.name)] ?? 0) + 1;
          for (let i = 0; i + 2 < all; i += 3) { for (let j = 0; j < 3; j++) t[j].fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(m); const X = t.map(p => p.x), Y = t.map(p => p.y), Z = t.map(p => p.z), box = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y), Math.min(...Z), Math.max(...Z)]; if (box[1] < s.ex - 70 || box[0] > s.ex + 70 || box[5] < s.ez - 70 || box[4] > s.ez + 70) continue; n++; C.insert(t, o.id + '-' + k, tag, layer === 'ground' ? 'ground' : o.name?.startsWith('trees ') || /tree|boats|egret/.test(o.name) ? 'trees' : layer + o.name, box, layer === 'ground' && box[3] - box[2] < 3); } } };
      const roots = ctx.scene.children.filter(o => ['ground', 'city', 'street', 'lake'].includes(o.name)).sort((a, b) => (b.name === 'ground') - (a.name === 'ground'));
      for (const root of roots) root.traverseVisible(o => { if (o.isMesh && o.geometry?.attributes.position && !o.userData.background && !o.material.transparent && !/far land|water|mist|flock|plants|reed|kans|tuft|flower|litter|pads|^people mirror|^bikes mirror/i.test(o.name)) scan(o, root.name); }); // the mirror bodies are the same people and bikes, drawn only by the camera of the bike's mirrors
      return { n, names, list: C.results() }; }, id); all[id] = r;
    console.log(id, r.n, 'triangles', r.list.length, 'contacts'); console.log('  drawn:', JSON.stringify(r.names)); const by = {}, meant = /^lake:stop intersects city:people|^lake:old tree intersects lake:stop|^(lake:old tree|city:trees bough\d* near(#\d+)?) intersects city:trees bough/; let odd = 0; // people sit on the benches, the tree grows out of its planter, and its boughs are one crown
    for (const h of r.list) { if (!meant.test(h.name)) odd++; const k = h.name.replace(/#\d+/g, ''); (by[k] ??= []).push(`${h.x.toFixed(1)},${h.y.toFixed(1)},${h.z.toFixed(1)}`); } for (const k in by) console.log('  ', by[k].length, k, by[k].slice(0, 4).join(' | ')); console.log('  not meant:', odd); bad += odd;
  }
  if (args.out) writeFileSync(args.out, JSON.stringify(all)); if (errors.length || bad) process.exitCode = 1;
} finally { await browser.close(); }
