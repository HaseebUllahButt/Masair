// Pictures along the second ways, one page start for all of them:
//   node tools/way_shot.mjs --out=shots/x --at=chandni-n:120,chandni-s:400:-1:60:eye,N:4540:-3.3   [--time=golden,night --q=medium]
// place = way id or N/S, metres, side place, extra turn of the head in degrees, name. "top:x:z:height" looks straight down.
import { open, visit, args } from './browser.mjs';
import { mkdirSync } from 'fs';
const [w, h] = (args.size ?? '1280x720').split('x').map(Number), { browser, page, errors } = await open({ w, h }), out = args.out ?? 'shots/below'; mkdirSync(out, { recursive: true });
async function setTime(time) {
  const {ctx} = window.__game
  if (ctx.time.id === time) return
  const end = performance.now()+60000
  while (!ctx.sky.prepare(time,6) || (ctx.versions && !ctx.versions.turn(time==='golden'))) {
    if (performance.now()>end) throw Error('Lighting timeout')
    await new Promise(requestAnimationFrame)
  }
  ctx.time.set(time,true)
}
const times = (args.time ?? 'golden').split(',');
try {
  await visit(page, `shot=1&q=${args.q ?? 'medium'}&dir=north&s=${args.s ?? 4560}&time=${times[0]}${args.query ? '&' + args.query : ''}`); await page.addStyleTag({ content: '#osm,#start{display:none!important}' });
  for (const time of times) for (const spec of args.at.split(',')) { const a = spec.split(':'), t = Date.now(); await page.evaluate(setTime, time);
    await page.evaluate(async a => { const G = window.__game, { ride, rig, route, ctx } = G; if (a[0] === 'top') { const [, x, z, y] = a.map(Number); ride.pos.set(x, 6, z); G.view = [x, y, z]; } else { const f = ride.ways?.list.find(f => f.way.id === a[0]); if (f) { ride.go(route.toLoop(f.way.dir, 20000 * 0 + f.way.from)); ride.frame = f; ride.at = +a[1]; ride.lat = +(a[2] || 0); } else { ride.go(route.toLoop(a[0] === 'S' ? 'south' : 'north', +a[1]), +(a[2] || 0)); } ride.place(); G.view = null; } ride.v = 0; rig.sync?.(true);
      await G.settle(40000); G.traffic?.warp?.(+(new URLSearchParams(location.search).get('warp') ?? 4)); const cam = ctx.camera, render = G.post.render.bind(G.post), turn = +(a[3] || 0) * Math.PI / 180; G.post.render = (s, c) => { if (G.view) { cam.position.set(...G.view); cam.up.set(0, 0, -1); cam.lookAt(G.view[0], 0, G.view[2]); cam.updateMatrixWorld(true); } else if (turn) { cam.rotateOnWorldAxis(new G.THREE.Vector3(0, 1, 0), turn); cam.updateMatrixWorld(true); } return render(s, c); };
      // main.js updates Metro visibility every ten frames. After a jump, wait
      // through that interval and refresh both shadow maps on the last frame.
      const frames = 10;
      for (let i = 1; i <= frames; i++) {
        if (i === frames) ctx.sunRig.force = 2;
        G.frame(0.016, false);
        await new Promise(requestAnimationFrame);
      }
      G.post.render = render; cam.up.set(0, 1, 0); }, a);
    const file = `${out}/${times.length > 1 ? time + '_' : ''}${a[4] ?? a.slice(0, 2).join('_')}.png`; await page.screenshot({ path: file }); console.log(file, ((Date.now() - t) / 1000).toFixed(1) + 's', JSON.stringify(await page.evaluate(() => window.__stats))); }
} finally { await browser.close(); } if (errors.length) console.log('errors', errors.length);
