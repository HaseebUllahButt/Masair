// Shared by the test tools: headless Chromium on the real GPU. Run every tool through
//   flock /tmp/pindi-gpu.lock node tools/<tool>.mjs ...
import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
export const base = process.env.BASE ?? 'http://127.0.0.1:5200';
export const args = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || '1']; }));
export async function open({ w = 1280, h = 720, mobile = false } = {}) {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--mute-audio'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(mobile ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2.6, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) }), page = await ctx.newPage(), errors = [];
  if (args.slow) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: +args.slow }); // a slower processor, like a phone's
  await page.routeWebSocket(u => u.host === new URL(base).host, () => {}); // other helpers save files while a test runs: the page must not reload
  // --draft: src/x/name.draft.js stands in for src/x/name.js in this browser only, so unfinished work never breaks the live page. --draft=city,landmarks takes only those folders
  if (args.draft) await page.route(/\/src\/[\w/]+\.js(\?|$)/, r => { const u = new URL(r.request().url()), f = u.pathname.replace(/\.js$/, '.draft.js'); return existsSync('.' + f) && (args.draft === '1' || args.draft.split(',').some(d => f.startsWith('/src/' + d))) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: `export * from '${f}';` + (/\bexport default\b|\bas default\b/.test(readFileSync('.' + f, 'utf8')) ? ` export { default } from '${f}';` : '') }) : r.continue(); });
  page.on('console', m => { if (m.type() === 'error' || (args.verbose && m.type() !== 'debug')) { errors.push(m.text()); console.error('[page]', m.text().slice(0, 900)); } }); page.on('pageerror', e => { errors.push(e.message); console.error('[pageerror]', e.stack?.slice(0, 600)); });
  return { browser, page, errors };
}
export async function visit(page, query) { await page.goto(base + '/index.html?' + query); await page.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 200000, polling: 50 }); const f = await page.evaluate(() => window.__failed); if (f) throw new Error(f); }
