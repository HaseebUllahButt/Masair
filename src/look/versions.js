// The large shaders exist in two versions. The day version leaves out all code for lamps and night air (#define DAY, see
// shared.js): a third less work for the graphics card. By day night = 0 and lamps = 0, so both versions give the same picture and
// can be swapped at any time without a trace: before dusk and after dawn, one material per picture.
// A new shader takes the driver a tenth of a second or more. So nobody may meet the other version for the first time in a ride:
//   ahead()    makes the missing shaders of the other version one after another, softly (core/shaders.js), from the first second on,
//              and draws each one once, unseen, while a menu is open or the bike stands
//   dark()     brings the night version in, one step per picture, and says when it is there. Until then the day goes on (time.hold)
import { HalfFloatType, Vector4, WebGLRenderTarget } from 'three';
import { heavy, twin, way } from './shared.js';
import { softly } from '../core/shaders.js';

const kindOf = o => { const g = o.geometry; return [o.isInstancedMesh, !!o.instanceColor, o.isBatchedMesh, !!o._colorsTexture, o.isSkinnedMesh, g.attributes.color?.itemSize, !!g.attributes.tangent].join(); };

const NONE = new Vector4();
export class Versions {
  constructor(ctx) { this.ctx = ctx; this.made = new Map(); this.left = null; this.cold = []; this.n = this.job = this.age = 0; this.done = false; this.off = !way.day && ctx.time.id !== 'night'; /* ?day=0 */ }
  /** all pairs of a heavy material and a kind of object that stand in the scene and have no shader of this version yet */
  missing(day) {
    const out = []; this.ctx.scene.traverse(o => { const m = o.material; if (!m || !heavy.has(m) || !o.geometry) return; const k = `${m.uuid} ${day} ${kindOf(o)}`; if (this.made.has(k)) return; if (m.byDay === day && this.ctx.renderer.properties.has(m)) { this.made.set(k, null); return; } this.made.set(k, undefined); out.push({ k, m, o, day }); });
    for (const e of out) this.made.delete(e.k); return out;
  }
  make(e) {
    const { k, m, o, day } = e, { renderer, camera, scene } = this.ctx, t = e.t = twin(m, day), was = renderer.getRenderTarget(); // a twin of the material, so that the one in use is not touched
    renderer.setRenderTarget(null); renderer.compile(Object.create(o, { material: { value: t }, children: { value: [] } }), camera, scene); renderer.setRenderTarget(was); this.made.set(k, renderer.properties.get(t).currentProgram ?? null);
  }
  /** makes one shader, lets it rest and asks for its numbers when the card has time. Nothing waits for it */
  soft(e, rest) { this.make(e); const p = this.made.get(e.k); this.job++; (p ? softly(this.ctx.renderer, p, rest) : Promise.resolve()).finally(() => { this.job--; if (p) this.cold.push(e); }); }
  /** Draws it once where nobody sees it: many drivers finish a shader only then, and stop the picture for 100 to 280 ms. On the
   *  canvas and into a picture like the mirrors'. Must run before the picture of the ride is painted */
  draw({ o, t, dark = false }) {
    const { renderer: r, camera, scene } = this.ctx, none = { value() {} }, cast = { value: () => this.cast(o, t) }, one = Object.create(o, { material: { value: dark ? [o.material].flat()[0] : t }, count: { value: o.isInstancedMesh ? Math.max(1, o.count) : o.count }, layers: { value: camera.layers }, children: { value: [] }, visible: { value: true }, frustumCulled: { value: false }, onBeforeRender: dark ? cast : none, onAfterRender: none }), kids = scene.children, auto = r.shadowMap.autoUpdate, old = r.getRenderTarget(), test = r.getScissorTest(), box = r.getScissor(new Vector4());
    if (!o.geometry?.index && !o.geometry?.attributes.position) return; const side = this.side ??= Object.assign(new WebGLRenderTarget(8, 8, { type: HalfFloatType, samples: 2 }), { scissorTest: true }); side.scissor.set(0, 0, 0, 0);
    scene.children = [...kids.filter(c => c.isLight), one]; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setScissor(0, 0, 0, 0);
    try { for (const to of dark ? [side] : [this.ctx.post?.main ?? null, side]) { const was = to?.scissorTest; if (to) { to.scissorTest = true; to.scissor.set(0, 0, 0, 0); } r.setRenderTarget(to); (r.wholeWay ?? r.render).call(r, scene, camera); if (to && to !== side) { to.scissorTest = was; to.scissor.set(0, 0, to.width, to.height); } } }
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
  /** one shader that was made and never drawn, whatever made it (core/shaders.js). false: there is none */
  first() {
    const { shaders, renderer: r } = this.ctx, l = shaders.cold; if (!this.free()) return true;
    for (let i = 0; i < l.length; i++) { const j = l[i], p = !j.gone && r.properties.get(j.t).currentProgram; if (p && !shaders.fit.has(p)) continue; /* still in the works */ l.splice(i--, 1); if (!p) continue; this.draw(j); const gl = r.getContext(); this.sent = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return true; }
  }
  /** every picture. menu: the rider looks at a menu. stands: the bike does not move. First the shaders of this version (things not seen yet, like the tiles of the
   *  underpass), then those of the other one */
  ahead(menu, stands) {
    if (!globalThis.__ready) return; const quiet = menu || stands, S = this.ctx.shaders; /* nothing beside the start itself */ if (++this.age % 120 === 0) { S.want(this.ctx.scene); this.done = false; } // what came with the streets since then
    if (quiet && this.age % 2) { if (!this.first() && menu && !S.left && this.done && !this.job && !this.cold.length) S.more(); }
    if (this.off || this.left || this.done && !this.cold.length || !quiet && this.job || ++this.n % (quiet ? 8 : 30)) return; if (quiet && this.cold.length) { this.draw(this.cold.shift()); return; } if (this.done) return;
    const l = [...this.missing(way.day), ...this.missing(!way.day)]; if (l.length) this.soft(l[0], quiet ? 900 : 3000); else if (!this.job) this.done = true; // on a busy computer the driver needs its time, and in a ride nothing hurries. In a menu all of them rest side by side
  }
  /** one step towards this version. true: it is in use everywhere */
  turn(day) {
    if (this.goal !== day) { this.goal = day; this.left = null; } // the rider changed his mind half way
    if (way.day === day && !this.left) return true;
    if (!this.left) { if (this.job) return false; const l = this.missing(day); if (l.length) { this.soft(l[0], 250); return false; } if (this.cold.length) { if (++this.n % 12 === 0) this.draw(this.cold.shift()); return false; } for (const p of this.made.values()) if (p && !p.isReady()) return false; this.left = [...heavy].filter(m => m.byDay !== day); way.day = day; }
    const m = this.left.pop(); if (m) { m.byDay = day; m.needsUpdate = true; } if (!this.left.length) this.left = null; return !this.left;
  }
  dark() { return this.turn(false); }
  /** every picture: back to the day version when the night is over */
  rest({ id, fade }) { if (!this.off && fade === 0 && id !== 'night' && (!way.day || this.left)) this.turn(true); }
}
