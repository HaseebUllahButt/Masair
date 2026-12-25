// Many views of the underpass from one page load.
//   pq pic node src/landmarks/underpass/dev/shoot.mjs --out=shots/x --at=n2640,n2820:60,s2900:-60:1.5 [--time=night] [--q=high]
//   --base=now=http://127.0.0.1:5310,before=http://127.0.0.1:5200   the same views from several servers, each in its own folder
// n or s = direction, then north metres (s is turned into the same place southbound), degrees right, metres from the middle
import { open as real, args, base } from '../../../../tools/browser.mjs';
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
if (args.out?.endsWith('/before')) { args.out = args.out.slice(0, -7); args.base = 'now=http://127.0.0.1:5310,before=http://127.0.0.1:5200'; args.at = 'n2740,n2820,n2852,n2866:60,n2882,n2920,s2920,s2882,s2820'; }
const out = args.out ?? 'shots/lead/r5/underpass/now', t = args.time ?? 'golden', [w, h] = (args.size ?? '1280x720').split('x').map(Number); mkdirSync(out, { recursive: true });
// --soft draws on the processor, only the road and its walls: slow and small, but it needs no graphics card (pq cpu)
const soft = async ({ w, h }) => { const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: w, height: h } }), errors = []; await page.routeWebSocket(u => u.host === new URL(base).host, () => {}); page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.log('[page]', m.text().slice(0, 1500)); } }); page.on('pageerror', e => { errors.push(e.message); console.log('[pageerror]', e.stack?.slice(0, 500)); }); return { browser, page, errors }; };
const open = args.soft ? soft : real;
const { browser, page, errors } = await open({ w, h, mobile: !!args.mobile });
try {
  const list = (args.at ?? 'n2640,n2740,n2820,n2900,n3000,n3060').split(',').map(a => { const [p, yaw = 0, lat] = a.split(':'); return { d: p[0], s: +p.slice(1), yaw: +yaw, lat: lat == null ? null : +lat }; });
  for (const b of (args.base ?? '').split(',')) { const [name, url] = b ? b.split('=') : ['', base], dir = name ? `${out}/${name}` : out; mkdirSync(dir, { recursive: true });
  await page.goto(url + '/index.html?' + `shot=1&clean=1${args.soft ? '&bare=1' : ''}&q=${args.q ?? 'high'}&dir=north&s=${list[0].s}&time=${t}`); await page.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 200000, polling: 50 });
  await page.evaluate(() => { const G = __game, r = G.rig.render.bind(G.rig); G.yaw = 0; G.rig.render = () => { const s = r(), c = G.ctx.camera; if (G.yaw) { c.rotateOnWorldAxis(new G.THREE.Vector3(0, 1, 0), -G.yaw * Math.PI / 180); c.updateMatrixWorld(true); } return s; }; });
  for (const p of list) {
    const r = await page.evaluate(async p => { const G = __game, { ride, route } = G, n = route.toLoop('north', p.s); let s = n;
      if (p.d === 's') { const a = { ...ride.path.at(n) }; let b = 1e9; for (let k = 18000; k < 19200; k += 2) { const q = ride.path.at(route.toLoop('south', k)), d = Math.hypot(q.x - a.x, q.z - a.z); if (d < b) { b = d; s = route.toLoop('south', k); } } }
      const P = ride.path.at(s), lat = p.lat ?? -P.w / 2 + 0.25 + (P.w - 0.5) / P.lanes * 1.5; ride.go(s, lat); ride.v = 0; G.yaw = p.yaw; G.rig.sync(true); await G.settle(20000); G.traffic?.warp?.(4); G.ctx.sunRig.force = 2; for (let i = 0; i < 8; i++) { G.frame(0.016, false); await new Promise(requestAnimationFrame); } return { s: Math.round(s), calls: __stats.calls, tri: __stats.triangles }; }, p);
    const f = `${dir}/${t === 'night' ? 'night' : 'day'}_${p.d}${p.s}${p.yaw ? '_' + p.yaw : ''}${args.tag ?? ''}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 88 }); console.log(f, JSON.stringify(r));
  }
  }
  if (errors.length) console.log('errors', errors.length);
} finally { await browser.close(); }
