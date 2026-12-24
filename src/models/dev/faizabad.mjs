// Run under flock /tmp/pindi-gpu.lock against the local model viewer.
import { open, base } from '../../../tools/browser.mjs';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { faizabad } from '../faizabad.js';

for (const [id, model] of Object.entries(faizabad)) {
  const { width, length, height } = model.meta;
  const actual = new Box3().setFromObject(model.build()).getSize(new Vector3());
  assert(actual.distanceTo(new Vector3(width, height, length)) < .001, id + ' bounds');
}
const { browser, page, errors } = await open({ w: 400, h: 300 });
try {
  await page.route('**/src/models/dev/view.js*', async route => {
    const response = await route.fetch();
    // Use the same version of the live module that Vite gave the models.
    const model = await page.request.get(base + '/src/models/faizabad.js');
    const sharedPath = (await model.text()).match(/from "([^"]+look\/shared.js[^"]*)"/)[1];
    await route.fulfill({ response, body: await response.text() + `
      import { shared } from '${sharedPath}';
      window.dark = () => {
        shared.lamps.value = shared.night.value = 1;
        sun.intensity = .25;
        sun.color.set(0x8ca5ff);
        scene.background.set(0x162443);
        scene.children.find(o => o.isHemisphereLight).intensity = .26;
      };` });
  });
  await page.goto(base + '/models.html?shot');
  await page.waitForFunction(() => window.__ready && window.dark);
  const { images, stats } = await page.evaluate(async ids => {
    const sheet = document.createElement('canvas'), source = document.querySelector('canvas');
    sheet.width = 1600;
    sheet.height = ids.length * 300;
    const c = sheet.getContext('2d'), images = [], stats = {};
    for (const night of [false, true]) {
      if (night) window.dark();
      for (const [i,id] of ids.entries()) {
        for (let v=0; v<4; v++) {
          stats[id] = await window.show(id,v);
          c.drawImage(source,v*400,i*300,400,300);
        }
      }
      images.push(sheet.toDataURL());
    }
    return { images, stats };
  }, Object.keys(faizabad));
  for (const [i,data] of images.entries())
    await writeFile('/tmp/faizabad-' + i + '.png',Buffer.from(data.split(',')[1],'base64'));
  console.table(stats);
  assert(Object.values(stats).every(s => s.calls <= 8 && s.triangles > 0));
  assert(!errors.length);
} finally { await browser.close(); }
