// Compare Murree Road with a previous drivers.js. Use a local Vite server and pq pic.
// BASE=http://127.0.0.1:5200 node tools/traffic/murree.mjs --before=main --out=/tmp/murree
// The views count triangles, including the mirrors. Use tools/beat.mjs for frame times.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { open, visit, args } from '../browser.mjs';

const out = args.out ?? 'shots/traffic/murree';
const before = args.before && execFileSync('git', ['show', args.before + ':src/ride/drivers.js'], { encoding: 'utf8' });
const stops = [1950, 2180, 2410, 2640, 2870, 3100];
mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w: 1876, h: 981 });
try {
  // Use the same drivers and colours at the start of each comparison.
  await page.route(/\/src\/ride\/traffic\.js(\?|$)/, async r => {
    const response = await r.fetch();
    const body = (await response.text()).replace('9 + (Date.now() % 9973)', '501');
    await r.fulfill({ response, body });
  });
  const file = /\/src\/ride\/drivers\.js(\?|$)/;
  if (before) await page.route(file, r => r.fulfill({ contentType: 'text/javascript', body: before }));
  for (const run of args.day ? ['day'] : before ? ['before', 'night', 'day'] : ['night', 'day']) {
    if (before && run === 'night') await page.unroute(file);
    const day = run === 'day';
    const metres = day ? [985, 1085, 1600, 1900, 2065, 2170, 2350, 2510, 2650, 2760, 2920, 3120, 3230, 3340, 3650, 4020, 4350, 4600, 4850, 4970, 5100, 5300] : stops;
    await visit(page, 'shot=1&clean=1&q=medium&level=normal&time=' + (day ? 'golden' : 'night') + '&dir=north&s=' + metres[0]);
    await page.evaluate(async ({ start, speed }) => {
      const { route, ride, rig, traffic } = window.__game;
      const { Tester } = await import('/src/ride/tester.js');
      traffic.reset();
      traffic.drivers.seed = 501;
      ride.go(route.toLoop('north', start), 0);
      ride.v = speed;
      rig.sync(true);
      traffic.step(0, ride);
      window.pilot = new Tester(ride, traffic.drivers, speed);
    }, { start: metres[0] - 150, speed: day ? 12.5 : 19 });
    for (const s of metres) {
      const data = await page.evaluate(async s => {
        const G = window.__game, { route, ride, rig, traffic, ctx } = G;
        const at = route.toLoop('north', s);
        let samples = 0, inView = 0, close = 0;
        for (let i = 0; ride.s < at; i++) {
          if (i > 120 * 180 || traffic.crash.falling) throw Error('Ride stopped at ' + ride.s);
          ride.update(1 / 120, window.pilot.input());
          traffic.step(1 / 120, ride);
          if (i % 120 === 0) {
            samples++;
            const here = route.side(ride.at).s;
            for (const c of traffic.cars) if (c.road === 0 && c.s >= here - 4 && c.s < here + 40) {
              inView++;
              if (c.s > here && c.s <= here + 25) close++;
            }
          }
        }
        rig.sync(true);
        if (!await G.settle()) throw Error('Missing scene at ' + s);
        ctx.sunRig.force = 2;
        for (let i = 0; i < 11; i++) G.frame(0.016, false);
        await new Promise(requestAnimationFrame);
        const cars = traffic.cars;
        const nearby = cars.filter(c => c.road === 0 && c.s > s && c.s <= s + 25);
        const kinds = nearby.map(c => c.kind.id);
        const centres = nearby.map(c => {
          const p = new G.THREE.Vector3(c.x, c.y + c.size[1] / 2, c.z).project(ctx.camera);
          return [p.x, p.y, c.s - s].map(n => +n.toFixed(2));
        });
        return { s, samples, inView, close, kinds, centres, count: cars.length, near: cars.filter(c => c.road === 0 && c.s >= s - 4 && c.s < s + 40).length,
          missed: cars.filter(c => c.slot == null).length, triangles: window.__stats.triangles };
      }, s);
      console.log(run, JSON.stringify(data));
      if (data.missed) throw Error('No drawing space at ' + s);
      if (run !== 'before') await page.screenshot({ path: out + '/' + run + '-' + s + '.jpg', quality: 92 });
    }
  }
  if (errors.length) throw Error(errors.join('\n'));
} finally {
  await browser.close();
}
