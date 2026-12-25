// The large shaders exist in two versions. The day version leaves out all code for lamps and night air (#define DAY, see
// shared.js): a third less work for the graphics card. By day night = 0 and lamps = 0, so both versions give the same picture and
// can be swapped at any time without a trace: before dusk and after dawn, one material per picture.
// A new shader takes the driver a tenth of a second or more. So nobody may meet the other version for the first time in a ride:
//   ahead()    makes the missing shaders of the other version one after another, softly (core/shaders.js), from the first second on
//   dark()     brings the night version in, one step per picture, and says when it is there. Until then the day goes on (time.hold)
import { heavy, twin, way } from './shared.js';
import { softly } from '../core/shaders.js';

const kindOf = o => { const g = o.geometry; return [o.isInstancedMesh, !!o.instanceColor, o.isBatchedMesh, !!o._colorsTexture, o.isSkinnedMesh, g.attributes.color?.itemSize, !!g.attributes.tangent].join(); };

export class Versions {
  constructor(ctx) { this.ctx = ctx; this.made = new Map(); this.left = this.job = null; this.n = 0; this.done = false; this.off = !way.day && ctx.time.id !== 'night'; /* ?day=0 */ }
  /** all pairs of a heavy material and a kind of object that stand in the scene and have no shader of this version yet */
  missing(day) {
    const out = []; this.ctx.scene.traverse(o => { const m = o.material; if (!m || !heavy.has(m) || !o.geometry) return; const k = `${m.uuid} ${day} ${kindOf(o)}`; if (this.made.has(k)) return; if (m.byDay === day && this.ctx.renderer.properties.has(m)) { this.made.set(k, null); return; } this.made.set(k, undefined); out.push({ k, m, o, day }); });
    for (const e of out) this.made.delete(e.k); return out;
  }
  make({ k, m, o, day }) {
    const { renderer, camera, scene } = this.ctx, t = twin(m, day), was = renderer.getRenderTarget(); // a twin of the material, so that the one in use is not touched
    renderer.setRenderTarget(null); renderer.compile(Object.create(o, { material: { value: t }, children: { value: [] } }), camera, scene); renderer.setRenderTarget(was); this.made.set(k, renderer.properties.get(t).currentProgram ?? null);
  }
  /** makes one shader, lets it rest and asks for its numbers when the card has time. Nothing waits for it */
  soft(e, rest) { this.make(e); const p = this.made.get(e.k); this.job = (p ? softly(this.ctx.renderer, p, rest) : Promise.resolve()).finally(() => { this.job = null; this.n = 0; }); }
  /** every picture. quiet = the rider looks at a menu. First the shaders of this version (things not seen yet, like the tiles of the
   *  underpass), then those of the other one */
  ahead(quiet) {
    if (this.done || this.off || this.left || this.job || ++this.n % (quiet ? 10 : 30)) return; const l = [...this.missing(way.day), ...this.missing(!way.day)];
    if (l.length) this.soft(l[0], 900); else this.done = true;
  }
  /** one step towards this version. true: it is in use everywhere */
  turn(day) {
    if (this.goal !== day) { this.goal = day; this.left = null; } // the rider changed his mind half way
    if (way.day === day && !this.left) return true;
    if (!this.left) { if (this.job) return false; const l = this.missing(day); if (l.length) { this.soft(l[0], 250); return false; } for (const p of this.made.values()) if (p && !p.isReady()) return false; this.left = [...heavy].filter(m => m.byDay !== day); way.day = day; }
    const m = this.left.pop(); if (m) { m.byDay = day; m.needsUpdate = true; } if (!this.left.length) this.left = null; return !this.left;
  }
  dark() { return this.turn(false); }
  /** every picture: back to the day version when the night is over */
  rest({ id, fade }) { if (!this.off && fade === 0 && id !== 'night' && (!way.day || this.left)) this.turn(true); }
}
