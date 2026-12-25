// What costs draw calls and triangles, by group, for one spot. flock /tmp/pindi-gpu.lock node tools/calls.mjs --s=5650 --dir=north
import { open, visit, args } from './browser.mjs';
const { browser, page } = await open({ w: 1280, h: 720 });
try {
  await visit(page, `shot=1&q=${args.q ?? 'high'}&dir=${args.dir ?? 'north'}&s=${args.s ?? 5650}&list=${args.list ?? ''}`);
  console.log(await page.evaluate(() => {
    const G = __game, { ctx } = G, { scene } = ctx, out = [], run = () => { ctx.sunRig.force = 2; G.frame(0.016, false); const s = __stats; return [s.calls, s.triangles]; }; const calm = () => { for (let i = 0; i < 4; i++) G.frame(0.016, false); }, all = run(), quiet = (() => { calm(); return [__stats.calls, __stats.triangles]; })(); out.push(`everything ${all} | normal frame ${quiet}`);
    const kids = scene.children.filter(c => !c.isLight); for (const c of kids) { const v = c.visible; if (!v) continue; c.visible = false; const r = run(); calm(); out.push(`${c.name || c.type}: ${all[0] - r[0]} calls, ${all[1] - r[1]} triangles | normal frame ${quiet[0] - __stats.calls}, ${quiet[1] - __stats.triangles}`); c.visible = v; }
    { const by = {}; scene.traverseVisible(o => { if (!o.isMesh) return; let g = o; while (g.parent !== scene) g = g.parent; const k = g.name, t = (o.geometry.userData.pool?.count ?? o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.count ?? 1); const e = (by[k] ??= []); e.push([Math.round(t), o.name + '/' + (o.material.name || o.material.type) + '/' + (o.parent.name || '')]); }); for (const k of (location.search.match(/list=([\w,%20 ]+)/)?.[1] ?? '').split(',')) for (const e of (by[decodeURIComponent(k)] ?? []).sort((a, b) => b[0] - a[0]).slice(0, 45)) out.push('   ' + e.join(' ')); }
    return out.join('\n');
  }));
} finally { await browser.close(); }
