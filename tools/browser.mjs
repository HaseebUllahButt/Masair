// Shared by the test tools: headless Chromium on the real GPU. Run every tool through
//   ../.pindi-play/tools/pq pic node tools/<tool>.mjs ...
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { homedir } from 'node:os'; import { dirname, join } from 'node:path';
export const base = process.env.BASE ?? 'http://127.0.0.1:5200';
const flags = words => Object.fromEntries(words.filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || '1']; }));
export let args = flags(process.argv.slice(2));
const options = { headless: true, executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--mute-audio'] };
let reusePage, shared, batching = false, gate, record;
// The gate has a fixed order. Sweep runs last because it exposes functions on the page.
// Navigate away before clearing storage so no game worker can write it back.
async function gatePage(look) {
  if (!gate || gate.page.isClosed()) {
    shared ??= await chromium.launch(options);
    const ctx = await shared.newContext(), page = await ctx.newPage();
    const session = await ctx.newCDPSession(page);
    await page.routeWebSocket(u => u.host === new URL(base).host, () => {});
    ctx.on('request', req => record?.request(req));
    gate = { ctx, page, session };
  }
  const { ctx, page, session } = gate;
  const { width, height } = look.viewport, mobile = !!look.isMobile;
  await page.setViewportSize(look.viewport);
  await session.send('Emulation.setDeviceMetricsOverride', {
    width, height, screenWidth: width, screenHeight: height, mobile,
    deviceScaleFactor: look.deviceScaleFactor || 1,
    screenOrientation: { type: 'landscapePrimary', angle: mobile ? 90 : 0 },
  });
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  await session.send('Emulation.setUserAgentOverride', { userAgent: look.userAgent || '' });
  return { ctx, page, browser: { close: async () => {
    await page.goto('about:blank');
    await page.unrouteAll({ behavior: 'wait' });
    await session.send('Storage.clearDataForOrigin', { origin: base, storageTypes: 'all' });
    await session.send('Network.clearBrowserCache');
    page.removeAllListeners('console');
    page.removeAllListeners('pageerror');
  } } };
}
export async function picture(page, options) {
  if (reusePage && args.mobile) {
    // Capture on the same session that sets the phone scale. A screenshot
    // on Playwright's desktop session resets the tab to one dot per pixel.
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const { width, height } = page.viewportSize();
    const { data } = await gate.session.send('Page.captureScreenshot', {
      format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 },
    });
    writeFileSync(options.path, data, 'base64');
  } else await page.screenshot(options);
  record?.picture(options.path);
}

// Start Chromium once. Only the fixed gate sequence shares a tab.
// A first-download measurement needs a new browser as well as a new context.
export async function batch(jobs, singlePage = false) {
  const recording = singlePage && (await import('./checks/page-record.mjs')).recording;
  const original = args;
  batching = true;
  let failed = false;
  try {
    for (const [i, { tool, words }] of jobs.entries()) {
      args = flags(words);
      process.exitCode = 0;
      console.log('Checking', tool, ...words);
      const log = console.log;
      try {
        record = recording ? recording(base, tool, args) : undefined;
        if (!record?.replay()) {
          if (process.env.PINDI_REPLAY_ONLY && singlePage) return false;
          if (record) console.log = (...words) => { record.log(...words); log(...words); };
          reusePage = singlePage;
          await import(tool + '?case=' + i);
          if (!process.exitCode) record?.save();
        }
      } catch (error) {
        if (gate) await gate.page.close().catch(() => {});
        console.error(error);
        process.exitCode = 1;
      } finally { console.log = log; record = null; reusePage = false; }
      failed ||= !!process.exitCode;
      console.log('Finished', tool, ...words, 'exit', process.exitCode);
    }
  } finally {
    batching = false;
    args = original;
    await shared?.close();
    shared = gate = null;
  }
  process.exitCode = failed ? 1 : 0;
  return true;
}
/** A test start is a third of the work in a browser that has seen this build before: the finished shaders, streets and
 *  vehicles of an earlier test lie in ~/.cache/pindi-warm, one folder for each build and address. Every test gets its own
 *  copy (they share the disk space), with nothing of what an earlier test has set. --cold: a browser that knows nothing. */
const STORE = join(homedir(), '.cache/pindi-warm'), KEEP = ['ShaderCache', 'GrShaderCache', 'GraphiteDawnCache', 'GPUPersistentCache', ...['IndexedDB', 'Cache', 'Code Cache', 'GPUCache', 'DawnWebGPUCache', 'DawnGraphiteCache'].map(d => 'Default/' + d)], MOST = 900e6;
const size = d => { try { return readdirSync(d, { withFileTypes: true, recursive: true }).reduce((a, f) => a + (f.isFile() ? statSync(join(f.parentPath, f.name)).size : 0), 0); } catch { return 0; } }, wipe = d => rmSync(d, { recursive: true, force: true });
const copy = (from, to) => { for (const d of KEEP) if (existsSync(join(from, d))) { mkdirSync(dirname(join(to, d)), { recursive: true }); execFileSync('cp', ['-r', '--reflink=auto', join(from, d), join(to, d)], { stdio: 'ignore' }); } };
export async function launch(how, look = {}, address = base, first = false) {
  if (batching && !first) {
    shared ??= await chromium.launch(how);
    const ctx = await shared.newContext(look);
    return { ctx, browser: { close: () => ctx.close() } };
  }
  const cold = async () => { const browser = await chromium.launch(how); return { browser, ctx: await browser.newContext(look) }; }; if (args.cold || first) return cold();
  let own, home; try {
    const text = await Promise.all(['/index.html', '/versions.json'].map(f => fetch(address + f).then(r => r.ok ? r.text() : ''))), key = createHash('sha256').update([address, ...how.args, ...text].join()).digest('hex').slice(0, 16); mkdirSync(STORE, { recursive: true });
    home = join(STORE, key); own = join(STORE, `run-${process.pid}-${Date.now()}`); mkdirSync(own); try { copy(home, own); } catch { wipe(own); mkdirSync(own); } // another test is just putting a new one there
    const had = size(join(own, 'Default/IndexedDB')) + size(join(own, 'Default/GPUCache')), ctx = await chromium.launchPersistentContext(own, { ...how, ...look }), done = () => {
      const has = size(join(own, 'Default/IndexedDB')) + size(join(own, 'Default/GPUCache')), next = own + '-next';
      try { if (has > had * 1.03 && has < MOST) { copy(own, next); const old = own + '-old'; if (existsSync(home)) renameSync(home, old); renameSync(next, home); wipe(old); } } catch { wipe(next); } wipe(own);
      for (const d of readdirSync(STORE)) { const age = (Date.now() - (statSync(join(STORE, d), { throwIfNoEntry: false })?.mtimeMs ?? Date.now())) / 3.6e6; if (age > (d.startsWith('run-') ? 1 : 12)) wipe(join(STORE, d)); }
    };
    return { ctx, browser: { newContext: async () => { throw Error('one page set only in a warm browser: start the tool with --cold'); }, close: async () => { await ctx.close(); done(); } } };
  } catch (e) { if (own) wipe(own); console.warn('cold start:', e.message.split('\n')[0]); return cold(); }
}
/** first: a real first visit is what the tool looks at */
export async function open({ w = 1280, h = 720, mobile = false, first = false } = {}) {
  const look = { viewport: { width: w, height: h }, ...(mobile ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2.6, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) };
  const { browser, ctx, page: saved } = reusePage ? await gatePage(look) : await launch(options, look, base, first);
  const page = saved ?? await ctx.newPage(), errors = [];
  if (args.slow) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: +args.slow }); // a slower processor, like a phone's
  if (!saved) await page.routeWebSocket(u => u.host === new URL(base).host, () => {}); // other helpers save files while a test runs: the page must not reload
  // --draft: src/x/name.draft.js stands in for src/x/name.js in this browser only, so unfinished work never breaks the live page. --draft=city,landmarks takes only those folders
  if (args.draft) await page.route(/\/src\/[\w/]+\.js(\?|$)/, r => { const u = new URL(r.request().url()), f = u.pathname.replace(/\.js$/, '.draft.js'); return existsSync('.' + f) && (args.draft === '1' || args.draft.split(',').some(d => f.startsWith('/src/' + d))) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: `export * from '${f}';` + (/\bexport default\b|\bas default\b/.test(readFileSync('.' + f, 'utf8')) ? ` export { default } from '${f}';` : '') }) : r.continue(); });
  page.on('console', m => { if (m.type() === 'error' || (args.verbose && m.type() !== 'debug')) { record?.error(); errors.push(m.text()); console.error('[page]', m.text().slice(0, 900)); } }); page.on('pageerror', e => { record?.error(); errors.push(e.message); console.error('[pageerror]', e.stack?.slice(0, 600)); });
  return { browser, page, errors };
}
export async function visit(page, query) { await page.goto(base + '/index.html?' + query); await page.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 200000, polling: 50 }); const f = await page.evaluate(() => window.__failed); if (f) throw new Error(f); }
