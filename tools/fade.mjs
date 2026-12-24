// Changes day and night while riding and measures every frame, with a picture half way.
//   flock /tmp/pindi-gpu.lock node tools/fade.mjs
import { open, visit } from './browser.mjs';
const { browser, page, errors } = await open({ w: 1920, h: 1080 });
try {
  await visit(page, 'x=1'); await page.waitForTimeout(6000); await page.click('#ride'); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(2500);
  for (const to of ['night', 'golden']) {
    await page.evaluate(() => { const f = window.__f = []; let l = performance.now(); window.__on = true; const g = () => { const n = performance.now(); f.push([n - l, __game.ctx.time.fade]); l = n; if (window.__on) requestAnimationFrame(g); }; requestAnimationFrame(g); }); await page.keyboard.press('KeyN'); await page.waitForTimeout(6500);
    console.log(to, JSON.stringify(await page.evaluate(() => { window.__on = false; const t = __f.slice(3).map(x => x[0]).sort((a, b) => a - b); return { id: __game.ctx.time.id, fade: __game.ctx.time.fade, frames: t.length, median: +t[t.length >> 1].toFixed(1), worst: +t.at(-1).toFixed(1), over25: t.filter(x => x > 25).length }; })));
  }
  await page.keyboard.press('KeyN'); for (const k of [1, 2, 3]) { await page.waitForTimeout(700); await page.screenshot({ path: `shots/core/menu/fade_${k}.png` }); } console.log('page errors:', errors.length);
} finally { await browser.close(); }
