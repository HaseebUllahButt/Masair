// A short way for most draws. three.js checks the whole material again for every object: about 35,000 processor
// steps each. Our objects are sorted by material, so most draws use what the draw before used: the same material,
// camera and kind of object. Then only three things are new: where it stands, its shape, and how much of it is
// drawn. This file sends just these. Everything else, and the first draw of every material, goes three's own way.
// The picture is the same, point for point (test: tools/same.mjs). ?lane=0 turns it off.

import { fixedSlots } from './slots.js';

/** renderer: a THREE.WebGLRenderer. Call it once, before the first picture */
export function shortLane(renderer) {
  if (typeof location !== 'undefined' && /[?&]lane=0/.test(location.search)) return null;
  const gl = renderer.getContext(), slow = renderer.renderBufferDirect, props = renderer.properties, info = renderer.info;
  // Which list of shapes (vertex array) the card has now, and which one three.js believes it has.
  const bind = gl.bindVertexArray.bind(gl); let bound = null, theirs = null;
  gl.bindVertexArray = v => { bound = theirs = v; bind(v); };
  // a freed shape: the card lets go of its list by itself, so nobody may ask for it again
  const drop = gl.deleteVertexArray.bind(gl); gl.deleteVertexArray = v => { if (v === bound) bound = null; if (v === theirs) theirs = null; drop(v); };
  // who asks for the list of now wants to put it back later (city/feed.js): that is the one three.js believes in, not one of this short way
  const ask = gl.getParameter.bind(gl); gl.getParameter = q => q === gl.VERTEX_ARRAY_BINDING ? theirs : ask(q);
  // a place changes with every draw: send it without three's comparison, and spoil three's memory of it so that its own way sends it again
  const f16 = new Float32Array(16), place = (u, m) => { const e = m.elements; for (let i = 0; i < 16; i++) f16[i] = e[i]; u.cache[0] = NaN; gl.uniformMatrix4fv(u.addr, false, f16); };
  const slots = fixedSlots(renderer), stats = { slots, on: true, short: 0, long: 0, empty: 0 };
  // what the last draw left on the card
  let frame = -1, cam = null, mat = null, version = -1, side = -1, kind = -1, lit = false, turned = false, prog = null, view = null, normal = null, model = null, more = 0;

  const kindOf = o => !o.isMesh || o.isSkinnedMesh || o.isBatchedMesh ? -1 : !o.isInstancedMesh ? 0 : o.morphTexture ? -1 : o.instanceColor ? 2 : 1;
  /** colours with see-through and tangents need another program */
  const extra = g => (g.attributes.color?.itemSize === 4 ? 1 : 0) + (g.attributes.tangent ? 2 : 0);
  const forget = e => { e.target.lane = undefined; };

  /** remember how this shape was set up by three.js, right after its first draw */
  function learn(holder, object, g) {
    const m = g.morphAttributes; if (m.position || m.normal || m.color || g.isInstancedBufferGeometry || !theirs) return;
    const ix = g.index; let type = 0, size = 1;
    if (ix) { if (ix.isGLBufferAttribute) { type = ix.type; size = ix.elementSize; } else { size = ix.array?.BYTES_PER_ELEMENT ?? ix.bytes; /* freed after the upload: city/material.js noted it */ type = size === 4 ? gl.UNSIGNED_INT : size === 2 ? gl.UNSIGNED_SHORT : 0; if (!type) return; } }
    const names = [], lists = [], used = prog.getAttributes(); for (const n in used) if (used[n].location >= 0) { const a = g.attributes[n]; if (a) { names.push(n); lists.push(a); } else if (n !== 'instanceMatrix' && n !== 'instanceColor') return; }
    if (!holder.lane) { holder.lane = []; if (!holder.laneOut) { holder.laneOut = true; holder.addEventListener('dispose', forget); } }
    const e = { prog, vao: theirs, g, ix, type, size, names, lists, im: object.instanceMatrix, ic: object.instanceColor, extra: extra(g) }, i = holder.lane.findIndex(q => q.prog === prog); if (i < 0) holder.lane.push(e); else holder.lane[i] = e;
  }
  function known(holder, object, g) {
    const l = holder.lane; if (l === undefined) return null; let e = null; for (let i = 0; i < l.length; i++) if (l[i].prog === prog) { e = l[i]; break; }
    if (e === null || e.g !== g || e.ix !== g.index || e.im !== object.instanceMatrix || e.ic !== object.instanceColor) return null; const { names, lists } = e, a = g.attributes; for (let i = 0; i < names.length; i++) if (a[names[i]] !== lists[i]) return null; return e;
  }

  renderer.renderBufferDirect = function (camera, scene, g, material, object, group) {
    const range = g.drawRange; if (stats.on && range.count === 0) { stats.empty++; return; } // hidden for this picture
    const k = kindOf(object), holder = k > 0 ? object : g;
    if (stats.on && k >= 0 && camera === cam && material === mat && k === kind && group === null && material.version === version && material.side === side && object.receiveShadow === lit && info.render.frame === frame && !material.uniformsNeedUpdate) {
      const e = known(holder, object, g);
      if (e !== null && e.extra === more && object.matrixWorld.determinantAffine() < 0 === turned) {
        const all = e.ix ? e.ix.count : g.attributes.position.count, from = Math.max(0, range.start), n = Math.min(range.start + range.count, all) - from; if (n <= 0 || n === Infinity) return;
        if (view) place(view, object.modelViewMatrix); if (normal) normal.setValue(gl, object.normalMatrix); if (model) place(model, object.matrixWorld);
        if (bound !== e.vao) { bind(e.vao); bound = e.vao; } stats.short++;
        if (k > 0) { if (!object.count) return; if (e.ix) gl.drawElementsInstanced(gl.TRIANGLES, n, e.type, from * e.size, object.count); else gl.drawArraysInstanced(gl.TRIANGLES, from, n, object.count); info.update(n, gl.TRIANGLES, object.count); }
        else { if (e.ix) gl.drawElements(gl.TRIANGLES, n, e.type, from * e.size); else gl.drawArrays(gl.TRIANGLES, from, n); info.update(n, gl.TRIANGLES, 1); }
        return;
      }
    }
    if (bound !== theirs) { bind(theirs); bound = theirs; } stats.long++; if (slots) slots.draw++;
    slow.call(renderer, camera, scene, g, material, object, group);
    cam = camera; mat = material; version = material.version; side = material.side; kind = material.wireframe || group !== null ? -1 : k; lit = object.receiveShadow; frame = info.render.frame; if (slots) { const p = props.get(material).currentProgram; if (p) slots.take(p); } if (kind < 0) return;
    turned = object.matrixWorld.determinantAffine() < 0; more = extra(g); const p = props.get(material).currentProgram; if (p !== prog || !view) { prog = p; const u = p.getUniforms().map; view = u.modelViewMatrix; normal = u.normalMatrix; model = u.modelMatrix; }
    if (range.start < (g.index ?? g.attributes.position).count && known(holder, object, g) === null) learn(holder, object, g);
  };
  return stats;
}
