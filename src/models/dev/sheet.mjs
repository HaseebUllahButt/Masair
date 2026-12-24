// flock /tmp/pindi-gpu.lock node src/models/dev/sheet.mjs /tmp/check.png [ids...]
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/chromium',
  args: [
    '--ignore-gpu-blocklist',
    '--enable-gpu',
    '--use-angle=vulkan',
    '--enable-features=Vulkan',
    '--enable-unsafe-swiftshader',
  ],
});
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 310 } });
  page.on('pageerror', (e) => console.error(e));
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text());
  });
  await page.route('**/@vite/client', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: 'export const createHotContext=()=>null' }),
  );
  await page.goto('http://127.0.0.1:5200/models.html?shot' + (process.argv.includes('--low') ? '&distant' : ''));
  await page.waitForFunction(() => window.__ready);
  const { url, stats, gpu } = await page.evaluate(async (selected) => {
    const low = selected[0] === '--mid' ? 'mid' : selected[0] === '--low';
    if (low) selected.shift();
    const list = selected.length ? selected : low ? window.lods : window.ids;
    const sheet = document.createElement('canvas'),
      source = document.querySelector('canvas');
    const gl = source.getContext('webgl2');
    const gpu = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    sheet.width = 1440;
    sheet.height = 310 * list.length;
    const c = sheet.getContext('2d'),
      stats = {};
    for (const [i, id] of list.entries()) {
      if (!low && window.lods.includes(id)) stats[id + ' low'] = await window.show(id, 0, true);
      for (let v = 0; v < 4; v++) {
        stats[id] = await window.show(id, v, low);
        c.drawImage(source, 360 * v, 310 * i);
      }
      c.font = '16px sans-serif';
      c.fillText(id, 8, 310 * i + 20);
    }
    return { url: sheet.toDataURL(), stats, gpu };
  }, process.argv.slice(3));
  console.log(gpu);
  console.table(stats);
  await writeFile(process.argv[2], Buffer.from(url.split(',')[1], 'base64'));
  if (Object.values(stats).some((s) => !s.triangles || s.calls > 8)) throw Error('Invalid draw count');
} finally {
  await browser.close();
}
