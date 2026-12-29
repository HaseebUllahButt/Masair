// One page. Look from each open street in each legal direction. No riding.
// ../.pindi-play/tools/pq pic node tools/isb_eyes.mjs [--loop] [--only=1,2] [--out=shots/eyes]
import { open, visit, args } from './browser.mjs';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';

const out = args.out ?? 'shots/eyes';
mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w: 640, h: 360 });
try {
  await visit(page, 'shot=1&clean=1&q=medium&time=golden&dir=north&s=8560&isb=1');
  // LOOP must already be open. Include both through carriageways at the Jinnah junction.
  const loop = args.loop && [
    ...JSON.parse(readFileSync('public/map/isb/index.json')).loopWays,
    1164110045,159355760,159355781,21059195,708187008,159728119,730464132,564700121,
    697522946,804323422,23865952,709363741,477974103,159355778,1536189515,
    12528359,406821099,406821098,477974098,477974097,
  ];
  const spots = await page.evaluate(async ways => {
    const { ctx } = window.__game;
    await ctx.packs.need({ x: 1889, z: -6954 });
    const T = ctx.town.net, streets = T.streets.filter(s => s.pack === 'isb' && !s.shut && (!ways || ways.includes(s.edges[0][15])));
    await T.need([...new Set(streets.flatMap(s => s.cells))]);
    const points = [];
    for (const S of streets) {
      const length = S.path.length, n = Math.ceil(length / 100);
      // Centre the samples so that both ends get a look, even on very short links.
      for (let i = 0; i < n; i++) {
        const m = (length - 100 * (n - 1)) / 2 + i * 100, { x, z } = S.path.at(m);
        for (const dir of S.oneway ? [1] : [1, -1])
          points.push({ id: points.length, street: S.id, way: S.edges[0][15], name: S.name || S.cls, m, dir, x, z });
      }
    }
    return points;
  }, loop);
  if (loop && !spots.some(p => p.way === 6356260)) throw Error('Open LOOP first');
  if (!spots.length) throw Error('No streets');
  const index = out + '/points.json', data = JSON.stringify(spots, null, 1);
  if (args.resume && readFileSync(index, 'utf8') !== data) throw Error('The road list changed');
  writeFileSync(index, data);
  const only = args.only?.split(',').map(Number);
  const left = spots.filter(p => (!only || only.includes(p.id)) && !(args.resume && existsSync(out + '/' + p.id + '.jpg')));
  console.log('Open streets', new Set(spots.map(p => p.street)).size, 'views', spots.length, 'to do', left.length);
  let x = 1889, z = -6954, peak = 0;
  const pending = [], retry = [];
  while (left.length || retry.length) {
    if (!left.length) left.push(...retry.splice(0));
    // Do not switch sides in place. The scenery planner updates after four metres.
    const dist = p => {
      const d = (x - p.x) ** 2 + (z - p.z) ** 2;
      return d < 16 ? 120 ** 2 : d;
    };
    const p = left.sort((a, b) => dist(b) - dist(a)).pop();
    ({ x, z } = p);
    const { url, triangles, missing } = await page.evaluate(async ({ street, m, dir }) => {
      const G = window.__game, { ctx, ride, rig, traffic } = G;
      const S = ctx.town.net.streets[street], q = S.path.at(m);
      await ctx.town.near(q);
      ride.streets.put(S, m, S.oneway ? -q.w / 5 : -dir * q.w / 4, dir);
      ride.v = 0;
      rig.sync(true);
      let missing = '';
      if (!await G.settle(6500)) {
        G.frame(.016, false);
        if (!await G.settle(3500, false, 240))
          missing = G.city.lacks(ride.pos, 300) || (!ctx.town.ready(ride.pos) ? 'town' : 'far ground');
      }
      rig.sync(true);
      if (traffic?.locals) { traffic.locals.reset(); traffic.warp(9); }
      const pair = document.createElement('canvas'), view = ctx.renderer.domElement, triangles = [];
      pair.width = 1280;
      pair.height = 360;
      for (const [i, time] of ['golden', 'night'].entries()) {
        if (ctx.time.id !== time) {
          while (!ctx.sky.prepare(time, 6)) await new Promise(requestAnimationFrame);
          ctx.time.set(time, true);
        }
        ctx.sunRig.force = 2;
        for (let frame = 0; frame < 4; frame++) G.frame(.016, false);
        pair.getContext('2d').drawImage(view, i * 640, 0, 640, 360);
        triangles.push(window.__stats.triangles);
      }
      const url = pair.toDataURL('image/jpeg', .88);
      pair.width = 0;
      return { url, triangles, missing };
    }, p);
    if (missing) {
      console.warn('Pending', p.id, missing);
      if (p.retried) pending.push(p.id);
      else retry.push({ ...p, retried: true });
      continue;
    }
    writeFileSync(out + '/' + p.id + '.jpg', Buffer.from(url.split(',')[1], 'base64'));
    peak = Math.max(peak, ...triangles);
    console.log(p.id, p.name, p.way, p.m.toFixed(1), p.dir, ...triangles, left.length);
  }
  console.log('Peak', peak);
  if (pending.length) throw Error('Missing scenery at ' + pending.join(','));
  if (errors.length || peak > 1150000) throw Error(errors.slice(0, 4).join(' | ') || 'Triangle limit');
} finally { await browser.close(); }
