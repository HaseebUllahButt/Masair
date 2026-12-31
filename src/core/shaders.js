// Makes the shaders on the side, a few at a time, from the first second of the start. All at once would fill the
// line to the graphics process, and the page would stand still until most of them are done (6 s on a busy PC with
// the usual Linux path of Chrome). A shader is ready when the card has it and the page knows its numbers: then its
// first picture costs nothing more. The shadow shaders come along; three.js would make them in the first picture.
import { forPieces } from './pool.js';
import { shade } from './shade.js';
import { ownDepth } from './kinds.js';
import { rest as soon } from './soon.js';
import { BufferAttribute, BufferGeometry, FrontSide, BackSide, DoubleSide, InstancedBufferAttribute, InstancedMesh, Mesh, MeshDepthMaterial } from 'three';

const AT_ONCE = globalThis.__once ?? 4, SLICE = 8; // shaders in the works (one where the card cannot say that it is ready); ms of one turn
const CAST = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide }; // the side that three.js draws into a shadow map

/** For a shader made while we ride. Many browsers cannot say when it is ready, and the first question to a fresh one waits
 *  until the driver is done and the card has painted all that is in its line: 40 to 280 ms. So it rests first (ms), then we
 *  wait for a moment when the card has nothing to do, and ask then: 5 to 10 ms */
export async function softly(renderer, program, rest = 900) {
  const gl = renderer.getContext(), wait = ms => new Promise(ok => setTimeout(ok, ms)), lost = () => gl.isContextLost() || !program.program; await wait(rest); for (let i = 0; i < 400 && !lost() && !program.isReady(); i++) await wait(8); if (lost()) return;
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; i < 100 && s && !gl.isContextLost() && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await wait(1); if (s) gl.deleteSync(s); if (lost()) return;
  program.getUniforms(); program.getAttributes();
}

export function shaderMaker(renderer, scene, camera) {
  const gl = renderer.getContext(), seen = new Set(), line = [], late = new Map(), busy = [], waiting = [], shadows = new Map(); let timer = 0, watched = 0, open = false, sampling = false; const far = new Map(); /* jobs for things far ahead (sampling: they come now). They wait for a calm moment, more() */ const TELLS = renderer.extensions.has('KHR_parallel_shader_compile'), group = TELLS ? AT_ONCE : 1; // TELLS: the browser says when a shader is ready, so it needs no rest
  // Shadow maps are drawn without the haze of the scene, but with its lights: the lights are part of a shader's name
  const dark = { traverseVisible: f => scene.traverseVisible(f) };
  const first = new MeshDepthMaterial({ side: DoubleSide }); // three.js draws the first shadow of each new thing itself, and gives its own material the picture of the thing
  const kind = (o, m) => { const g = o.geometry, a = g?.attributes ?? {}; return `${m.id} ${o.isSkinnedMesh ? 's' : o.isBatchedMesh ? 'b' + !!o._colorsTexture : o.isInstancedMesh ? 'i' + !!o.instanceColor + !!o.morphTexture : 'p'} ${a.color?.itemSize === 4} ${!!a.tangent} ${!!a.uv1} ${!!m.map} ${m.side}`; };
  // late: only things that the rider does not see use it so far (hidden, or like the rider's own suit from the saddle only in the shadow map). Ride does not wait for those; rest() makes them right after
  function add(object, material, target, hidden) { const k = kind(object, material) + (target === dark); if (seen.has(k)) { if (!hidden && !sampling) for (const l of [late, far]) if (l.has(k)) { line.push(l.get(k)); l.delete(k); } return; } seen.add(k); const job = { object, material, target, how: target === dark && { side: material.side, map: material.map, alphaMap: material.alphaMap } }; if (hidden) late.set(k, job); else if (sampling) far.set(k, job); else line.push(job); }
  function caster(o, m) { // the same choice as depth() in flat.js: plain things need their picture only when it cuts holes, and their shader knows the pieces of the big lists
    const side = m.shadowSide ?? CAST[m.side], own = o.customDepthMaterial, holes = own || m.alphaTest > 0, map = holes ? m.map ?? null : null, alpha = holes ? m.alphaMap ?? null : null; let d = own;
    if (!d) { const k = [side, map?.id, alpha?.id, m.alphaTest].join(); d = shadows.get(k); if (!d) { shadows.set(k, d = forPieces(new MeshDepthMaterial())); d.onBeforeCompile = shade; d.alphaTest = m.alphaTest; } }
    d.side = side; d.map = map; d.alphaMap = alpha; return d;
  }
  function look(o, hidden, all) {
    hidden ||= !all && !o.visible; if (o.material && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) for (const m of Array.isArray(o.material) ? o.material : [o.material]) { add(o, m, scene, hidden || !o.layers.test(camera.layers)); if ((o.castShadow || o.userData.casts) && o.isMesh) { add(o, caster(o, m), dark, hidden || !o.castShadow); /* casts: it throws a shadow only at times, as a tree far away. Its shader is made after the start, not when the first one comes near */ if (m.map && m.side === DoubleSide && !(m.alphaTest > 0) && !o.customDepthMaterial && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh) { first.map = m.map; add(o, first, dark, hidden); } } }
    for (const c of o.children) look(c, hidden, all);
  }
  function want(root) { look(root, false); go(); }
  function rest(first) { if (first === true) for (const o of soonest.splice(0).reverse()) one(o); line.push(...late.values()); late.clear(); go(); }
  const soonest = [], going = new WeakMap();
  /** on the ride it waits for no other shader: the first pictures are full of them, and the bike moves off */
  async function one(object) {
    const job = { object, material: object.material, target: scene, first: true }; if (!open || !riding()) return new Promise(call => { line.unshift({ ...job, call }); go(); });
    while (still()) await new Promise(ok => setTimeout(ok, 100));
    const p = make(job); if (!p) return; const i = busy.indexOf(p); if (i >= 0) busy.splice(i, 1);
    if (!going.has(p)) { going.set(p, known.has(p) || p.usedTimes > 1 ? 0 : softly(renderer, p, TELLS ? 30 : 1500)); known.add(p); } await going.get(p); fit.add(p);
  }
  function make({ object, material, target, how, call, first: next }) {
    const was = object.material; object.material = material; Object.assign(material, how); // one shadow material serves many looks, as in three.js. compile() asks the object for its material
    try { renderer.compile({ traverse: f => f(object), traverseVisible() {} }, camera, target); } finally { object.material = was; }
    const program = renderer.properties.get(material).currentProgram; if (program && !busy.includes(program)) busy.push(program);
    if (program && material !== first && !object.userData.empty) { const { blending, side, depthWrite, depthTest, transparent } = material, k = [program.id, target === dark, blending, side, depthWrite, depthTest, transparent, object.isPoints, object.isLine].join(); if (!met.has(k)) { met.add(k); const e = { o: object, t: material, dark: target === dark, gone: false, first: next }; next ? cold.unshift(e) : cold.push(e); object.geometry.addEventListener('dispose', () => { e.gone = true; }); } }
    if (call) program ? calls.set(program, call) : call(); return program;
  }
  // One question to the card about a finished shader waits for all others in the line. So the page only looks from time to
  // time which ones are done (that look does not wait) and sends the next, so that the card always has some to make. It asks
  // for the numbers when nothing is in the works any more: at the end, or when somebody waits for one shader.
  let asking = false; const ripe = []; // done, but the page does not know its numbers yet. A shader without a program was thrown away in the meantime
  const samples = [], cold = [], met = new Set(); // made, but never drawn: look/unseen.js draws them unseen while a menu is open. One of each way to draw
  // While we ride: one after another, and no question that could wait
  let quiet = false, riding = () => false, menu = () => false, still = () => false, calm = () => false; const known = new WeakSet(), fit = new WeakSet(); // fit: the page knows its numbers, so a draw does not wait for them
  async function quietly() {
    quiet = true; busy.unshift(...ripe.splice(0));
    try {
      while ((line.length || busy.length) && riding() && !gl.isContextLost()) {
        if (still()) { await new Promise(ok => setTimeout(ok, 100)); continue; }
        const four = []; for (const most = menu() && !TELLS ? 4 : 1; four.length < most && (line.length || busy.length);) { // in a menu four rest side by side
          const p = busy.length ? busy[0] : make(line.shift()), old = known.has(p) || p?.usedTimes > 1; busy.shift(); if (!p || old) { if (p) fit.add(p); told(p); continue; } known.add(p); four.push(softly(renderer, p, TELLS && (menu() || calm()) ? 250 /* some pictures between two of them: the menu has to answer */ : menu() ? 900 : 1500).then(() => { fit.add(p); told(p); })); if (most > 1) await new Promise(ok => setTimeout(ok, 30));
        }
        await Promise.all(four);
      }
    } finally { quiet = false; go(); }
  }
  function turn() {
    timer = 0; if (quiet) return; if (gl.isContextLost()) for (const p of [...calls.keys()]) told(p); if (open && !asking && line.length + busy.length + ripe.length && riding()) { quietly(); return; }
    if (gl.isContextLost()) line.length = busy.length = ripe.length = 0; const until = performance.now() + SLICE;
    if (!asking) {
      for (let i = busy.length - 1; i >= 0; i--) if (!busy[i].program || busy[i].isReady()) ripe.push(...busy.splice(i, 1));
      const wanted = ripe.length > 0 && (group === 1 || calls.size > 0 && ripe.some(p => calls.has(p))); if (!wanted) while (open && line.length && busy.length < group) make(line.shift());
      asking = ripe.length > 0 && !busy.length;
    }
    if (asking) { while (ripe.length && performance.now() < until) { const p = ripe.pop(); if (p.program) { p.getUniforms(); p.getAttributes(); known.add(p); fit.add(p); } told(p); } if (!ripe.length) asking = false; }
    if (busy.length || ripe.length || open && line.length) go(); else if (open) for (const ok of waiting.splice(0)) ok();
  }
  const go = () => { if (!timer) { timer = 1; soon(3).then(turn); } };
  const calls = new Map(); /* who waits for one shader */ function told(p) { const f = calls.get(p); if (f) { calls.delete(p); f(); } }
  return {
    /** the shaders of this object and of all that hangs on it */
    want,
    /** a material that will be on large things soon: its shaders are made before the first of them is there. A twin with the same switches does
     *  too: three.js finds the shader by its switches. kind: 'many' (instanced, with a colour for each), 'skin' or 'batch' */
    soon(material, kind) {
      const g = new BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new BufferAttribute(new Float32Array(9), 3)); const o = kind === 'many' ? new InstancedMesh(g, material, 1) : new Mesh(g, material);
      if (kind === 'many') o.instanceColor = new InstancedBufferAttribute(new Float32Array(3), 3); if (kind === 'skin') o.isSkinnedMesh = true; if (kind === 'batch') { o.isBatchedMesh = true; o._colorsTexture = null; } if (kind) ownDepth(o);
      o.castShadow = o.receiveShadow = true; o.userData.empty = kind === 'skin' || kind === 'batch'; want(o); // empty: has no bones or list, so it can never be drawn
    },
    /** the shader of one object, before all others. For a thing that is drawn once, as soon as it can be */
    one,
    /** the same, but not before Ride is shown: rest(true) makes it, before all that is still hidden */
    next(object) { soonest.push(object); },
    /** the light of the sky is part of a shader's name too: nothing is made before it is there */
    begin() { open = true; watched = setInterval(() => want(scene), 60); want(scene); },
    /** all that is shown in the scene now is ready. all: the hidden things too. own: hidden now, but in the first picture (the mirrors) */
    async done(all, own) { clearInterval(watched); look(own, false, true); want(scene); if (all) rest(); if (line.length || busy.length || ripe.length) await new Promise(ok => { waiting.push(ok); go(); }); },
    /** a thing that comes later: want it, and wait until its shaders are there. Then its first picture costs nothing more */
    async have(root) { want(root); rest(); if (line.length || busy.length || ripe.length) await new Promise(ok => { waiting.push(ok); go(); }); },
    /** the shaders of what is still hidden: after Ride can be pressed */
    rest,
    /** f says whether the rider rides now: then every shader is made softly. m: a menu is open. s: nothing may stop the picture now. c: the bike stands, or nearly: a short stop is not felt */
    ride(f, m, s, c) { riding = f; menu = m; still = s; calm = c; },
    get samples() { return samples.length; }, get left() { return line.length + busy.length + ripe.length / 9 + (quiet ? 1 : 0); }, cold, fit,
    /** f makes small samples of things that come later in the ride. Their shaders are made last, and only in a calm moment: with some drivers the picture stops while a shader is made, with others at its first draw */
    later(f) { samples.push(f); },
    /** a calm moment, and nothing is in the works: the next shaders for things far ahead, then for hidden things, then the next sample */
    more() {
      const l = far.size ? far : late; let n = menu() && !TELLS ? 4 : 1; for (const [k, j] of l) { if (!n--) break; l.delete(k); line.push(j); }
      if (line.length) { go(); return true; }
      const f = samples.shift(); if (!f) return false; Promise.resolve(f()).then(l => { sampling = true; try { l.forEach(o => look(o, false)); } finally { sampling = false; } }); return true;
    },
  };
}
