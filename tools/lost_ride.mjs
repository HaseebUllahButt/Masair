// The connection is gone for some seconds just when the rider comes to a new place. Do the same road and houses stand there
// afterwards as without the cut? Counts their triangles, because a street without houses still has blocks with poles and kerbs.
//   pq pic node tools/lost_ride.mjs [http://127.0.0.1:5200/] [--gone=45] [--to=150]     one file is asked for again for 15 s (core/steady.js); after that the road and the city must ask
import { open, args, base } from './browser.mjs';
const url = process.argv.slice(2).find(a => !a.startsWith('--')) ?? base + '/', gone = +(args.gone ?? 45), { browser, page } = await open({ w: 844, h: 390, first: true }); let cut = 0, off = false;
const ride = async secs => {
  off = false; await page.goto(`${url}?shot=1&clean=1&q=medium&dir=north&s=3400&time=golden`); await page.waitForFunction(() => window.__ready || window.__failed, null, { polling: 100, timeout: 120000 }); off = secs > 0; setTimeout(() => { off = false; }, secs * 1000);
  return page.evaluate(async ([to, max]) => { const G = __game, { ride, route, city, ground, rig } = G, t0 = performance.now(), at = () => Math.round((performance.now() - t0) / 100) / 10; ride.go(route.toLoop('north', to), ride.lat); ride.place(); rig.sync(true); const p = ride.pos; let when = null, more = 40;
    while (at() < max && more > 0) { G.frame(1 / 60, false); await new Promise(requestAnimationFrame); if (when !== null) more--; else if (city.ready(p) && ground.ready()) when = at(); }
    const size = o => { let n = 0; o.traverse(m => { if (m.isMesh && m.name !== 'depth first') n += (m.geometry.userData.pool?.count ?? m.geometry.index?.count ?? 0) / 3; /* pieces in one big list have their own count */ }); return n; }, near = (x, z, r) => Math.hypot(x - p.x, z - p.z) < r, sum = (l, f) => Math.round(l.reduce((a, c) => a + f(c), 0));
    return { when, houses: sum(city.group.children.filter(c => c.userData.kind === 'mid' && c.geometry && near(c.position.x + 32, c.position.z + 32, 300)), size), road: sum([...ground.live.values()].filter(c => c.group && near(c.tile.x, c.tile.z, 400)), c => size(c.group)) }; }, [+(args.to ?? 150), secs + 40]);
};
try {
  await page.context().route('**/map/**', r => off ? (cut++, r.abort('internetdisconnected')) : r.continue());
  const a = await ride(0), b = await ride(gone), same = k => a[k] > 0 && Math.abs(b[k] - a[k]) < a[k] * .01, ok = b.when !== null && cut > 0 && same('houses') && same('road');
  console.log(`${cut} downloads cut in ${gone} s; complete after ${b.when} s (without a cut ${a.when} s). Triangles of houses ${b.houses} of ${a.houses}, of road and ground ${b.road} of ${a.road}: ${ok ? 'ALL STANDS' : 'A HOLE STAYS'}`); process.exitCode = ok ? 0 : 1;
} finally { await browser.close(); }
