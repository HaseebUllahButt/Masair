// Many drivers finish a shader only when it draws for the first time, and stop the picture for 100 to 280 ms then. So each shader
// (core/shaders.js) is drawn once, unseen: during the start as soon as it is made, and later while a menu is open or the bike stands.
import { HalfFloatType, Vector4, WebGLRenderTarget } from 'three';

const NONE = new Vector4();
export class Unseen {
  constructor(ctx) { this.ctx = ctx; this.age = this.rode = 0; }
  /** On the canvas and into a picture like the mirrors'. Must run before the picture of the ride is painted */
  draw({ o, t, dark = false }, start) {
    const { renderer: r, camera, scene } = this.ctx, none = { value() {} }, cast = { value: () => this.cast(o, t) }, one = Object.create(o, { material: { value: dark ? [o.material].flat()[0] : t }, count: { value: o.isInstancedMesh ? Math.max(1, o.count) : o.count }, layers: { value: camera.layers }, children: { value: [] }, visible: { value: true }, frustumCulled: { value: false }, onBeforeRender: dark ? cast : none, onAfterRender: none }), kids = scene.children, auto = r.shadowMap.autoUpdate, old = r.getRenderTarget(), test = r.getScissorTest(), box = r.getScissor(new Vector4());
    if (!o.geometry?.index && !o.geometry?.attributes.position) return; const side = this.side ??= Object.assign(new WebGLRenderTarget(8, 8, { type: HalfFloatType, samples: 2 }), { scissorTest: true }); side.scissor.set(0, 0, 0, 0);
    scene.children = [...kids.filter(c => c.isLight), one]; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setScissor(0, 0, 0, 0);
    try { for (const to of dark ? [side] : start ? [this.ctx.post?.main ?? null] : [this.ctx.post?.main ?? null, side]) { const was = to?.scissorTest; if (to) { to.scissorTest = true; to.scissor.set(0, 0, 0, 0); } r.setRenderTarget(to); (r.wholeWay ?? r.render).call(r, scene, camera); if (to && to !== side) { to.scissorTest = was; to.scissor.set(0, 0, to.width, to.height); } } }
    finally { scene.children = kids; r.shadowMap.autoUpdate = auto; r.setScissorTest(test); r.setScissor(box); r.setRenderTarget(old); }
  }
  /** the same for the shader of its shadow, in each shadow map. Runs inside a picture: only there three.js can draw a single thing */
  cast(o, m) {
    const { renderer: r, sunRig: S } = this.ctx, was = r.getRenderTarget(); m.colorWrite = false;
    for (const { shadow: { map, camera } } of [S.near, S.far, S.still]) if (map) { r.setRenderTarget(map); r.state.setScissorTest(true); r.state.scissor(NONE); S.wipe.draw(camera, null, o.geometry, m, o, null); r.state.setScissorTest(false); }
    r.setRenderTarget(was);
  }
  /** has the card finished what was drawn unseen before? */
  free() { const gl = this.ctx.renderer.getContext(), s = this.sent; if (!s) return true; if (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) return false; gl.deleteSync(s); this.sent = null; return true; }
  /** one shader that was made and never drawn, whatever made it (core/shaders.js). false: there is none. only: just the one that cannot wait (shaders.one) */
  first(start, only) {
    const { shaders, renderer: r } = this.ctx, l = shaders.cold; if (!this.free()) return true;
    for (let i = 0; i < l.length; i++) { const j = l[i]; if (only && !j.first) return; const p = !j.gone && r.properties.get(j.t).currentProgram; if (p && !shaders.fit.has(p)) continue; /* still in the works */ l.splice(i--, 1); if (!p) continue; this.draw(j, start); const gl = r.getContext(); this.sent = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return true; }
  }
  /** During the start: the first use of a big shader takes the card 40 to 100 ms, and the first picture would wait for all of them. So each one is used
   *  as soon as it is made, while the road and the houses are still on their way */
  begin() { const go = () => { if (globalThis.__ready || this.ctx.renderer.getContext().isContextLost()) return; if (this.ctx.post) this.first(true); setTimeout(go, 10); }; go(); }
  /** every picture. menu: the rider looks at a menu. stands: the bike does not move, or hardly. slow: it has just moved off */
  ahead(menu, stands, slow) {
    if (!globalThis.__ready || this.ctx.time.changing) return; const S = this.ctx.shaders; /* nothing beside the start itself */ if (++this.age % 120 === 0) S.want(this.ctx.scene); // what came with the streets since then
    if (menu || stands) { if (this.age % 2 && !this.first() && !S.left) S.more(); } else if (this.rode++ < 300 || slow) this.first(false, true); // 300 pictures: on a busy computer it is ready only when the bike has moved off, and later it would stop the ride at full speed
  }
}
