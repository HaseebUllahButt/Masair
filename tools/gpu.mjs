// Where the time of a frame goes: draws the same view again and again and waits for the GPU each time.
//   flock /tmp/pindi-gpu.lock node tools/gpu.mjs --s=5650 --size=1920x1080
import { open, visit, args } from './browser.mjs';
const [w, h] = (args.size ?? '1920x1080').split('x').map(Number), { browser, page } = await open({ w, h });
try {
  await visit(page, `shot=1&q=${args.q ?? 'high'}&dir=${args.dir ?? 'north'}&s=${args.s ?? 5650}`);
  console.log(await page.evaluate(async () => {
    const G = __game, { ctx, post } = G, { scene, renderer, camera } = ctx, gl = renderer.getContext(), px = new Uint8Array(4), out = [], by = n => scene.children.find(c => c.name === n);
    const time = (n = 24, f = () => G.frame(0, false)) => { for (let i = 0; i < 4; i++) f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < n; i++) { f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / n; };
    const base = time(); out.push(`frame ${base.toFixed(1)} ms at ${post.vw}x${post.vh}`); const cmp = (name, on, off) => { on(); const t = time(); off(); out.push(`${name}: ${(base - t).toFixed(1)} ms saved`); };
    { const f = () => G.frame(0, false), n = 40; const t = performance.now(); for (let i = 0; i < n; i++) f(); out.push(`script only ${((performance.now() - t) / n).toFixed(1)} ms`); }
    cmp('no near shadow draw', () => { ctx.sunRig.place = l => { l.shadow.needsUpdate = false; }; }, () => { delete ctx.sunRig.place; });
    for (const n of ['city', 'ground', 'metro', 'street', 'traffic', 'rider bike', 'sky', 'hills']) { const o = by(n); if (o) cmp('no ' + n, () => { o.visible = false; }, () => { o.visible = true; }); }
    cmp('no glow', () => { ctx.quality.glow = false; }, () => { ctx.quality.glow = true; });
    const s = post.main.samples; cmp('no edge smoothing', () => post.resize(...post.full, 0), () => post.resize(...post.full, s)); cmp('4x edge smoothing', () => post.resize(...post.full, 4), () => post.resize(...post.full, s));
    cmp('0.7 scale', () => post.setScale(0.7), () => post.setScale(1)); cmp('0.5 scale', () => post.setScale(0.5), () => post.setScale(1));
    const cheap = new G.THREE.MeshBasicMaterial({ color: 0x888888, fog: false }); cmp('flat materials', () => { scene.overrideMaterial = cheap; }, () => { scene.overrideMaterial = null; });
    return out.join('\n');
  }));
} finally { await browser.close(); }
