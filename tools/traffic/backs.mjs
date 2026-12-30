// The backs of the rickshaws with the real shader: all six near and in the middle form, moving and parked, by day and at night.
//   node tools/traffic/backs.mjs [--out=shots/traffic/backs] [--soft]     --soft: without a graphics card
import { mkdir, writeFile } from 'node:fs/promises'; import { chromium } from 'playwright';
import { open, base, args } from '../browser.mjs';
const soft = args.soft && await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const { browser, page, errors = [] } = soft ? { browser: soft, page: await soft.newPage({ viewport: { width: 960, height: 540 } }) } : await open({ w: 960, h: 540 }); if (soft) { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text().slice(0, 900)); }); }
const dir = args.out ?? 'shots/traffic/backs'; await mkdir(dir, { recursive: true });
try {
  await page.route('**/backs-check*', r => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }));
  for (const time of (args.time ?? 'golden,night').split(',')) {
    await page.goto(base + '/backs-check?q=' + (args.q ?? 'high') + '&shot=1&time=' + time);
    const { picture, notes } = await page.evaluate(async day => {
      const { createCtx } = await import('/src/core/ctx.js'), { Post } = await import('/src/look/post.js'), { Fleet, prepareKind } = await import('/src/ride/fleet.js'), { MODELS } = await import('/src/models/index.js'), { Parked } = await import('/src/city/parked.js'), { PARKED } = await import('/src/city/sizes.js'), { backOf, BACKS } = await import('/src/models/rickshaw-backs.js'), T = await import('/node_modules/three/build/three.module.js');
      const canvas = document.querySelector('canvas'), ctx = await createCtx(canvas), { scene, camera, renderer, sunRig, quality, time } = ctx, post = new Post(renderer, quality, sunRig), f = time.fade, notes = [], W = 1500, H = 760; ctx.sky.fade(f); sunRig.fade(f); post.night = f;
      const fleet = new Fleet({ ...ctx, models: MODELS }, ['auto', 'park-auto']); ctx.fleet = fleet; scene.add(fleet.group);
      const floor = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({ color: 0x878579 })); floor.rotation.x = -Math.PI / 2; floor.updateMatrixWorld(true); floor.receiveShadow = true; scene.add(floor);
      const N = BACKS.length, number = Array.from({ length: N }, (_, b) => { for (let i = 1; ; i++) { const o = backOf(i); if (o.back === b + 1 && o.plate === b + 1) return i; } }), cars = [], origin = new T.Vector3(), fwd = new T.Vector3(0, 0, 1);
      // first row: near. Second row: the middle form. They look away from the camera
      for (const [row, d2] of [[0, 40], [1, 3000]]) for (let b = 0; b < N; b++) { const c = { kind: { id: 'auto', age: 0 }, id: number[b], d2, s: 0, road: 0 }; if (!fleet.take(c, () => .11)) throw Error('no room'); c.at = new T.Matrix4().makeTranslation((2.5 - b) * 2.2, 0, row ? 7 : 0); cars.push(c); }
      fleet.choose(cars); for (const c of cars) { fleet.set(c, c.at, .3, 0, 0, f); } fleet.done(); notes.push('near ' + cars.filter(c => c.level === 0).length + ', middle ' + cars.filter(c => c.level === 1).length);
      // third row: parked ones, through the same class as in the city
      const group = new T.Group(), park = new Parked(ctx, group, 2), type = PARKED.findIndex(t => t === 'rickshaw'), list = []; scene.add(group); for (let b = 0; b < N; b++) list.push((2.5 - b) * 2.2, 0, -5.2, 0, 1, type, number[b]); park.set('test', new Float32Array(list)); park.update(origin); notes.push('parked ' + park.all.length + ': backs ' + park.all.map(c => c.back).join(' '));
      renderer.setSize(W, H); post.resize(W, H); camera.aspect = W / H; camera.fov = 40; camera.position.set(2.2, 4.6, -17); camera.lookAt(0, 1, 0); camera.updateProjectionMatrix(); sunRig.force = 2; sunRig.update(origin, fwd, camera); for (let i = 0; i < 3; i++) post.render(scene, camera);
      // every back must be in the near and the middle shape of both kinds, every plate in the near one
      for (const id of ['auto', 'park-auto']) for (const form of ['near', 'mid', 'far']) { const u = prepareKind(MODELS[id], id)[form].body.attributes.uv, B = new Set(), P = new Set(); for (let i = 0; i < u.count; i++) if (u.getX(i) < .5) { B.add(u.getY(i)); P.add(u.getZ(i)); } for (let b = form === 'near' ? 1 : 2; b <= N; b++) if (!B.has(b)) throw Error(`${id} ${form}: back ${b} is missing`); if (form === 'near' && P.size !== 7) throw Error(id + ': plates are missing'); }
      notes.push('triangles near ' + fleet.kinds.get('auto').tris[0]); return { picture: canvas.toDataURL('image/jpeg', .94), notes };
    }, time !== 'night');
    await writeFile(`${dir}/${time}.jpg`, Buffer.from(picture.split(',')[1], 'base64')); console.log(time, notes.join('; '));
  }
} finally { await browser.close(); }
if (errors.length) { console.log(errors.slice(0, 5).join('\n')); process.exit(1); } console.log('RICKSHAW BACKS DRAWN WITHOUT AN ERROR'); process.exit(0);
