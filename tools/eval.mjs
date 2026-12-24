// Run a bit of code in the game page: flock /tmp/pindi-gpu.lock node tools/eval.mjs --page="shot=1&s=5650" --code="__stats" [--out=x.png]
import { open, visit, args } from './browser.mjs';
const [w, h] = (args.size ?? '1280x720').split('x').map(Number), { browser, page } = await open({ w, h, mobile: !!args.mobile });
try { await visit(page, args.page ?? 'shot=1'); console.log(JSON.stringify(await page.evaluate(args.code ?? '__stats'))); if (args.out) await page.screenshot({ path: args.out }); } finally { await browser.close(); }
