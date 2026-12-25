// Every picture (wall sheet, shadow map, sky, ...) keeps one fixed slot on the graphics card. three.js deals the slots
// out anew for each material, 0, 1, 2 and so on, so nearly every change of material binds about eight pictures again,
// here and in the browser's own drawing process. With a fixed slot a picture is bound once and stays.
// The shaders may read any slot of the card (at least 32, mostly 64 or more), only 16 in one shader.
// Slots below 16 stay three's own: it still uses them for empty places and for uploads. ?slots=0 turns this off.
const FIRST = 16;

export function fixedSlots(renderer) {
  const gl = renderer.getContext(), end = Math.min(gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS), 64); if (end - FIRST < 32 || typeof location !== 'undefined' && /[?&]slots=0/.test(location.search)) return null;
  const who = new Array(end).fill(null), used = new Float64Array(end), slot = new WeakMap(), S = { draw: 1, on: true, bound: 0, moved: 0 }; let next = FIRST;
  /** the slot of a picture. When all are taken, the one that waited longest gives way, never one of this draw */
  function place(t) {
    let u = slot.get(t); if (u !== undefined && who[u] === t) { used[u] = S.draw; return u; }
    if (next < end) u = next++; else { u = FIRST; for (let i = FIRST + 1; i < end; i++) if (used[i] < used[u]) u = i; S.moved++; }
    who[u] = t; used[u] = S.draw; slot.set(t, u); return u;
  }
  const ways = { [gl.SAMPLER_2D]: 'setTexture2D', [gl.SAMPLER_2D_SHADOW]: 'setTexture2D', [gl.SAMPLER_2D_ARRAY]: 'setTexture2DArray', [gl.SAMPLER_3D]: 'setTexture3D', [gl.SAMPLER_CUBE]: 'setTextureCube' };
  const done = new WeakSet();
  /** from now on the pictures of this program use fixed slots */
  S.take = program => {
    if (done.has(program)) return; done.add(program); for (const u of program.getUniforms().seq) {
      const way = ways[u.type], old = u.setValue; if (!way) continue; S.bound++;
      if (u.size === undefined) u.setValue = function (g, t, textures) { if (!t || !S.on) { old.call(this, g, t, textures); return; } const n = place(t); if (this.cache[0] !== n) { g.uniform1i(this.addr, n); this.cache[0] = n; } textures[way](t, n); };
      else { const list = new Int32Array(u.size); u.setValue = function (g, l, textures) {
        let whole = S.on && l.length === list.length; for (let i = 0; whole && i < l.length; i++) if (!l[i]) whole = false; if (!whole) { old.call(this, g, l, textures); return; }
        const c = this.cache; let same = c.length === l.length; for (let i = 0; i < l.length; i++) { const n = list[i] = place(l[i]); if (c[i] !== n) { same = false; c[i] = n; } } if (!same) g.uniform1iv(this.addr, list); for (let i = 0; i < l.length; i++) textures[way](l[i], list[i]); }; }
    }
  };
  return S;
}
