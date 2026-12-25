// City pictures from the rider's eye, and what the city alone costs.
//   pq pic node src/city/dev/look.mjs --at=north:5700,north:5700:-70:3 --out=shots/city [--q=high]
//   dir:distance[:look turn in degrees, minus = left[:tilt[:metres to the left[:eye height]]]]
import { open, visit, args } from '../../../tools/browser.mjs';
import { mkdirSync } from 'node:fs';
const { browser, page } = await open({ w: 1280, h: 720 }), out = args.out ?? 'shots/city'; mkdirSync(out, { recursive: true });
const list = args.at.split(',').map(a => a.split(':'));
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'high'}&dir=${list[0][0]}&s=${list[0][1]}${args.query ? '&' + args.query : ''}`);
  for (const [d, s, yaw = 0, tilt = 0, left = 0, eye = 1.3] of list) {
    const r = await page.evaluate(async ([d, s, yaw, tilt, left, eye]) => {
      const G = window.__game, { ctx, ride, route, city, post, THREE } = G; ride.go(route.toLoop(d, s), ride.lat); ride.place(); G.rig.sync(true); await G.settle(); G.rig.sync(true); ctx.sunRig.force = 2; for (let i = 0; i < 22; i++) { G.frame(.016, false); await new Promise(requestAnimationFrame); } /* the Metro is switched on and off every 20th frame */
      const cam = ctx.camera, f = new THREE.Vector3(); ride.fwd(f); let sp = null;
      if (yaw || tilt || left || eye !== 1.3) { cam.position.copy(ride.pos); cam.position.y += eye; cam.position.x += f.z * left; cam.position.z -= f.x * left; const a = Math.atan2(f.x, -f.z) + yaw * Math.PI / 180, t = tilt * Math.PI / 180; cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(t), cam.position.y + Math.sin(t), cam.position.z - Math.cos(a) * Math.cos(t)); cam.updateMatrixWorld(); const bike = G.rig.bike?.root; if (bike) bike.visible = false; ctx.renderer.info.reset(); post.render(ctx.scene, cam); sp = bike; }
      // the city alone: colour pass only
      const R = ctx.renderer; ctx.packs?.stop(); /* else the pieces are drawn outside the city group */ const vis = ctx.scene.children.map(o => [o, o.visible]); for (const [o] of vis) if (o !== city.group && !o.isLight) o.visible = false; const rt = new THREE.WebGLRenderTarget(64, 36); const au = R.shadowMap.enabled; R.shadowMap.autoUpdate = false; const need = [ctx.sunRig.near.shadow.needsUpdate, ctx.sunRig.far.shadow.needsUpdate]; ctx.sunRig.near.shadow.needsUpdate = ctx.sunRig.far.shadow.needsUpdate = false; R.setRenderTarget(rt); R.info.reset(); R.render(ctx.scene, cam); const cost = { calls: R.info.render.calls, tris: R.info.render.triangles }; R.setRenderTarget(null); rt.dispose(); for (const [o, v] of vis) o.visible = v; ctx.packs?.start(); R.shadowMap.autoUpdate = true; void au; void need;
      let bytes = 0; city.group.traverse(o => { if (o.geometry && o.name !== 'depth first') { for (const k in o.geometry.attributes) { const b = o.geometry.attributes[k]; bytes += b.count * b.itemSize * (/tint|aux|normal/.test(k) ? 1 : 4); } if (o.geometry.index) bytes += o.geometry.index.count * (o.geometry.index.type ? 4 : 2); } });
      if (sp) sp.visible = true; return { ...cost, geoMB: +(bytes / 1e6).toFixed(1), whole: window.__stats, worst: +city.stats.worst.toFixed(1) };
    }, [d, +s, +yaw, +tilt, +left, +eye]);
    // draw once more for the picture
    const file = `${out}/${args.prefix ?? ''}${d}_${s}${+yaw ? '_y' + yaw : ''}${+left ? '_l' + left : ''}.png`;
    await page.evaluate(([yaw, tilt, left, eye]) => { const G = window.__game, { ctx, ride, post, THREE } = G; if (!(yaw || tilt || left || eye !== 1.3)) { G.frame(.0, false); return; } const f = new THREE.Vector3(); ride.fwd(f); const cam = ctx.camera, b = G.rig.bike?.root; if (b) b.visible = false; post.render(ctx.scene, cam); }, [+yaw, +tilt, +left, +eye]);
    await page.screenshot({ path: file }); console.log(file, JSON.stringify(r));
  }
} finally { await browser.close(); }
