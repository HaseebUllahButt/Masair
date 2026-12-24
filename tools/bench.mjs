// Phone: --mobile --size=844x390 --slow=4 (touch screen, processor four times slower).
// A 20 second ride by the scripted rider: frame times and draw calls.
//   flock /tmp/pindi-gpu.lock node tools/bench.mjs [--s=5600 --dir=north --size=1920x1080 --q=high --speed=14 --secs=20]
import { open, visit, args } from './browser.mjs';
const [w, h] = (args.size ?? '1920x1080').split('x').map(Number), { browser, page, errors } = await open({ w, h, mobile: !!args.mobile });
try {
  await visit(page, `bench=1&dir=${args.dir ?? 'north'}&s=${args.s ?? 5600}&speed=${args.speed ?? 14}&secs=${args.secs ?? 20}${args.q ? '&q=' + args.q : ''}${args.query ? '&' + args.query : ''}`);
  await page.waitForFunction(() => window.__bench, null, { timeout: 45000, polling: 500 }); console.log(JSON.stringify(await page.evaluate(() => window.__bench)));
  console.log(await page.evaluate(() => { const g = window.__game.ctx.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); }), 'errors:', errors.length);
} finally { await browser.close(); }
