// A short way for most draws. three.js checks the whole material again for every object: about 35,000 processor
// steps each. Our objects are sorted by material, so most draws use what the draw before used: the same material,
// camera and kind of object. Then only three things are new: where it stands, its shape, and how much of it is
// drawn. This file sends just these. Everything else, and the first draw of every material, goes three's own way.
// A second way, the recipe, is for a change of material. three.js looks at some sixty settings again and works out all
// numbers of the shader anew: about 68,000 steps. A recipe remembers where these numbers come from, compares them and
// sends what is new. When something else changed (another shader, picture, light or setting), three's own way does it.
// The picture is the same, point for point (test: tools/same.mjs). ?lane=0 turns both off, ?recipe=0 the second.

import { BufferAttribute, Color, ColorManagement, InterleavedBuffer, Material, Texture, Vector3 } from 'three';
import { fixedSlots } from './slots.js';

const none = Material.prototype.onBeforeRender;

// Who changed? Instead of asking every list, picture and setting in each picture, these report a change themselves.
export const news = { lists: new Set(), listen: false, pictures: 0 };
for (const T of [BufferAttribute, InterleavedBuffer]) Object.defineProperty(T.prototype, 'needsUpdate', { configurable: true, set(v) { if (v === true) { this.version++; if (news.listen) news.lists.add(this); } } });
for (const T of [BufferAttribute, InterleavedBuffer]) T.prototype.onUploadCallback = function () { this.sent = this.version; }; // three.js calls it when a list has gone to the card
{ const d = Object.getOwnPropertyDescriptor(Texture.prototype, 'needsUpdate'); Object.defineProperty(Texture.prototype, 'needsUpdate', { configurable: true, set(v) { news.pictures++; d.set.call(this, v); } }); }
/** a number of a material or colour that counts its changes */
const TURN = Symbol('turn'), held = {}; const hold = (o, k) => { if (!Object.hasOwn(o, k)) return false; const d = Object.getOwnPropertyDescriptor(o, k); let h = held[k]; if (d.get) return d.get === h?.get;
  if (!h) { const s = Symbol(k); h = held[k] = { s, get() { return this[s]; }, set(v) { if (this[s] !== v) { this[s] = v; this[TURN]++; } } }; } o[TURN] ??= 0; o[h.s] = d.value; Object.defineProperty(o, k, { get: h.get, set: h.set, enumerable: true, configurable: true }); return true; };

/** renderer: a THREE.WebGLRenderer. Call it once, before the first picture */
export function shortLane(renderer) {
  if (typeof location !== 'undefined' && /[?&]lane=0/.test(location.search)) return null;
  const gl = renderer.getContext(), slow = renderer.slowWay ??= renderer.renderBufferDirect, props = renderer.properties, info = renderer.info;
  // Which list of shapes (vertex array) the card has now, and which one three.js believes it has.
  const bind = gl.bindVertexArray.bind(gl); let bound = null, theirs = null;
  gl.bindVertexArray = v => { bound = theirs = v; bind(v); };
  // a freed shape: the card lets go of its list by itself, so nobody may ask for it again
  const drop = gl.deleteVertexArray.bind(gl); gl.deleteVertexArray = v => { if (v === bound) bound = null; if (v === theirs) theirs = null; drop(v); };
  // who asks for the list of now wants to put it back later (city/feed.js): that is the one three.js believes in, not one of this short way
  const ask = gl.getParameter.bind(gl); gl.getParameter = q => q === gl.VERTEX_ARRAY_BINDING ? theirs : ask(q);
  // a place changes with every draw: send it without three's comparison, and spoil three's memory of it so that its own way sends it again
  const f16 = new Float32Array(16), place = (u, m) => { const e = m.elements; for (let i = 0; i < 16; i++) f16[i] = e[i]; u.cache[0] = NaN; gl.uniformMatrix4fv(u.addr, false, f16); };
  const slots = fixedSlots(renderer), stats = { slots, on: true, recipes: !/[?&]recipe=0/.test(globalThis.location?.search ?? ''), epoch: 0, short: 0, long: 0, cooked: 0, empty: 0, dead: 0 };
  // what the last draw left on the card
  let frame = -1, cam = null, mat = null, version = -1, side = -1, kind = -1, lit = false, turned = false, prog = null, view = null, normal = null, model = null, more = 0;

  const multi = gl.getExtension('WEBGL_multi_draw'), kindOf = o => !o.isMesh ? -1 : o.isBatchedMesh ? multi && o._colorsTexture === null ? 3 : -1 : o.isSkinnedMesh ? 4 : !o.isInstancedMesh ? 0 : o.morphTexture ? -1 : o.instanceColor ? 2 : 1;
  /** colours with see-through and tangents need another program */
  const extra = g => (g.attributes.color?.itemSize === 4 ? 1 : 0) + (g.attributes.tangent ? 2 : 0);
  const forget = e => { const t = e.target; stats.dead++; for (const q of t.lane ?? []) { q.dead = true; for (const a of q.lists) if (a) buffers.delete(own(a)); if (q.im) buffers.delete(own(q.im)); if (q.ic) buffers.delete(own(q.ic)); } t.lane = undefined; };

  /** remember how this shape was set up by three.js, right after its first draw */
  function learn(holder, object, g) {
    const m = g.morphAttributes; if (m.position || m.normal || m.color || g.isInstancedBufferGeometry || !theirs) return;
    const ix = g.index; let type = 0, size = 1;
    if (ix) { if (ix.isGLBufferAttribute) { type = ix.type; size = ix.elementSize; } else { size = ix.array?.BYTES_PER_ELEMENT ?? ix.bytes; /* freed after the upload: city/material.js noted it */ type = size === 4 ? gl.UNSIGNED_INT : size === 2 ? gl.UNSIGNED_SHORT : 0; if (!type) return; } }
    const names = [], lists = [], used = prog.getAttributes(); for (const n in used) if (used[n].location >= 0) { const a = g.attributes[n]; if (!a && n.startsWith('instance')) return; names.push(n); lists.push(a); } // a shader of a whole family (share.js) has lists that this shape may not have: then undefined is noted, and a list that comes later is seen
    if (!holder.lane) { holder.lane = []; if (!holder.laneOut) { holder.laneOut = true; holder.addEventListener('dispose', forget); } }
    const e = { prog, vao: theirs, g, ix, turn: ix ? ix.version : 0, type, size, names, lists, im: object.instanceMatrix, ic: object.instanceColor, extra: extra(g), dead: false }, i = holder.lane.findIndex(q => q.prog === prog); sources(object, g); if (i < 0) holder.lane.push(e); else { holder.lane[i].dead = true; holder.lane[i] = e; }
  }
  // Lists whose numbers change (people, lights of the traffic): which buffer of the card they went to, and what was sent last
  const buffers = new WeakMap(), missed = new WeakSet(), own = a => a.data ?? a;
  function sources(object, g) { const used = prog.getAttributes(); for (const n in used) { const at = used[n].location, a = n === 'instanceMatrix' ? object.instanceMatrix : n === 'instanceColor' ? object.instanceColor : g.attributes[n]; if (at < 0 || !a || a.isGLBufferAttribute) continue; const b = gl.getVertexAttrib(at, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING); if (b) { const q = own(a); buffers.set(q, { b, version: q.version }); if (missed.has(q)) { missed.delete(q); if (q.sent !== q.version) { q.clearUpdateRanges(); send(q); } } } } }
  function send(a) {
    const s = buffers.get(a); if (!s) return; s.version = a.version; gl.bindBuffer(gl.ARRAY_BUFFER, s.b); const l = a.updateRanges, k = a.array.BYTES_PER_ELEMENT; if (!l.length) gl.bufferSubData(gl.ARRAY_BUFFER, 0, a.array); else { for (let i = 0; i < l.length; i++) gl.bufferSubData(gl.ARRAY_BUFFER, l[i].start * k, a.array, l[i].start, l[i].count); a.clearUpdateRanges(); } a.onUploadCallback?.();
  }
  /** the lists that reported a change since the last picture */
  stats.fresh = () => { if (news.lists.size) { for (const q of news.lists) { const s = buffers.get(q); if (s === undefined) missed.add(q); else if (s.version !== q.version) send(q); } news.lists.clear(); } };
  // The list of corners (index) got new numbers: a kind of vehicle that comes late writes its corners into the batch of all vehicles. Only three.js's own way
  // sends this list, so the next draw goes that way once and the shape is learned again. Without this its body stays invisible (test: tools/late_shapes.mjs).
  const old = e => e.ix !== null && e.ix.version !== e.turn;
  function known(holder, object, g) {
    const l = holder.lane; if (l === undefined) return null; let e = null; for (let i = 0; i < l.length; i++) if (l[i].prog === prog) { e = l[i]; break; }
    if (e === null || e.g !== g || e.ix !== g.index || old(e) || e.im !== object.instanceMatrix || e.ic !== object.instanceColor) return null; const { names, lists } = e, a = g.attributes; for (let i = 0; i < names.length; i++) if (a[names[i]] !== lists[i]) return null; return e;
  }

  // ---- recipes ----
  const recipes = new WeakMap(), state = renderer.state, plainUniform = new Set([gl.SAMPLER_2D, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_ARRAY_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.UNSIGNED_INT_SAMPLER_2D, gl.INT_SAMPLER_2D]);
  let theirsOld = false; // three.js does not know what a recipe did: its next own way must start from nothing
  const say = (t, m) => { if (stats.why) { const k = t + ' | ' + (m.name || m.type); stats.why[k] = (stats.why[k] ?? 0) + 1; } return null; };
  /** the settings of a material that end up in numbers of the shader */
  const COUNT = ['opacity', 'alphaTest', 'roughness', 'metalness', 'emissiveIntensity', 'envMapIntensity', 'bumpScale', 'aoMapIntensity', 'lightMapIntensity', 'reflectivity', 'map', 'alphaMap', 'normalMap', 'envMap', 'fog', 'receiveShadow'], COLOURS = ['color', 'emissive', 'normalScale'];
  /** keys, was: what it is made of. poll: those that cannot report a change. turns: how often the others changed */
  function settings(m) { const keys = [], was = [], poll = [], held_ = []; if (!m.isShaderMaterial) { const add = (o, k) => { if (!hold(o, k)) poll.push(keys.length); keys.push(o, k); was.push(o[k]); }; for (const k of COUNT) if (m[k] !== undefined) add(m, k); if (m[TURN] !== undefined) held_.push(m);
    for (const c of COLOURS) if (m[c]) { add(m, c); for (const k of m[c].isColor ? ['r', 'g', 'b'] : ['x', 'y']) add(m[c], k); if (m[c][TURN] !== undefined) held_.push(m[c]); } } return { keys, was, poll, held: held_, turns: held_.map(o => o[TURN]) }; }
  // Brightness and colours may change in every picture (lamps, the fade of the day): only these numbers are worked out anew
  const LIGHT = new Set(['opacity', 'roughness', 'metalness', 'emissiveIntensity', 'r', 'g', 'b']);
  function renew(R, keys, was, held, turns) {
    const m = R.of, u = R.uniforms; if (!m.isMeshStandardMaterial && !m.isMeshBasicMaterial) return false; for (let i = 0, k = 0; i < was.length; i++, k += 2) if (keys[k][keys[k + 1]] !== was[i] && !LIGHT.has(keys[k + 1])) return false;
    u.opacity.value = m.opacity; u.diffuse.value.copy(m.color); if (m.isMeshStandardMaterial) { u.roughness.value = m.roughness; u.metalness.value = m.metalness; u.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity); }
    for (let i = 0, k = 0; i < was.length; i++, k += 2) was[i] = keys[k][keys[k + 1]]; for (let i = 0; i < held.length; i++) turns[i] = held[i][TURN]; return true;
  }
  const same = R => {
    const { keys, was, poll, held, turns } = R; for (let i = 0; i < poll.length; i++) { const k = poll[i]; if (keys[k][keys[k + 1]] !== was[k >> 1]) return false; }
    let calm = true; for (let i = 0; i < held.length; i++) if (held[i][TURN] !== turns[i]) { calm = false; break; } if (calm) return true;
    for (let i = 0, k = 0; i < was.length; i++, k += 2) if (keys[k][keys[k + 1]] !== was[i]) return renew(R, keys, was, held, turns); for (let i = 0; i < held.length; i++) turns[i] = held[i][TURN]; return true;
  };
  const there = t => { const q = props.get(t); return q.__webglTexture; };
  // Most materials use the same pictures (shadow maps, sky, wall sheets). Each is looked at once, until something may have touched it.
  let touch = 1, mine = false; { const b = gl.bindTexture.bind(gl); gl.bindTexture = (a, t) => { if (!mine) touch++; b(a, t); }; const d = gl.deleteTexture.bind(gl); gl.deleteTexture = t => { touch++; d(t); }; }
  function pictures(R) {
    const l = R.pics, now = touch + news.pictures; for (let i = 0; i < l.length; i++) { const e = l[i]; if (e.of.value !== e.v) return false; if (e.seen === now && !e.many) continue; if (!fine(e)) return false; } return true;
  }
  function fine(e) {
    const { v, t } = e; for (let k = 0; k < t.length; k++) { const q = t[k]; if (e.many && v[k] !== q || there(q) !== e.gl[k]) return false; if (q.version !== e.n[k]) { if (!slots.textures) return false; slots.textures[slots.ways[e.u.type]](q, e.at[k] - gl.TEXTURE0); e.n[k] = q.version; if (there(q) !== e.gl[k]) return false; } }
    mine = true; for (let k = 0; k < t.length; k++) state.bindTexture(e.goal, e.gl[k], e.at[k]); mine = false; e.seen = touch + news.pictures; return true; // three.js may have used a slot for a moment
  }
  /** a picture of a shader: whose it is, which one, on which slot. The same entry for all materials that share it */
  const goal = { [gl.UNSIGNED_INT_SAMPLER_2D]: gl.TEXTURE_2D, [gl.INT_SAMPLER_2D]: gl.TEXTURE_2D, [gl.SAMPLER_2D]: gl.TEXTURE_2D, [gl.SAMPLER_2D_SHADOW]: gl.TEXTURE_2D, [gl.SAMPLER_2D_ARRAY]: gl.TEXTURE_2D_ARRAY, [gl.SAMPLER_3D]: gl.TEXTURE_3D, [gl.SAMPLER_CUBE]: gl.TEXTURE_CUBE_MAP };
  function picOf(u, of, v) { const many = Array.isArray(v) ? [...v] : null, t = many ?? [v ?? slots?.blank[u.type]]; return { u, of, v, many: !!many, t, gl: t.map(q => q ? there(q) : undefined), n: t.map(q => q?.version), at: t.map((_, i) => gl.TEXTURE0 + u.cache[i]), goal: goal[u.type], seen: 0 }; }
  const table = new WeakMap(); function shared(u, of, v) { const n = picOf(u, of, v), o = table.get(of); if (o && o.v === v && o.goal === n.goal && o.at.length === n.at.length && o.at.every((a, i) => a === n.at[i]) && o.gl.every((a, i) => a === n.gl[i])) { o.n = n.n; return o; } table.set(of, n); return n; }
  function write(material, scene, k, extra_) { // right after three's own way
    const p = props.get(material), used = p.currentProgram; if (!used || !p.uniformsList || material.wireframe || material.transmission > 0 || material.lights === true && material.isShaderMaterial) { say('write: no list', material); return; }
    const R = { p, of: material, prog: used, k, extra: extra_, version: material.version, uniforms: p.uniforms, fog: scene?.fog ?? null, sky: scene?.environment ?? null, alone: scene === null, epoch: stats.epoch, moved: slots?.moved ?? 0, map: used.getUniforms().map, nums: [], rest: [], lights: [], pics: [], us: [], live: true, keys: null, was: null, hook: material.onBeforeRender !== none ? material : null }; Object.assign(R, settings(material));
    for (const u of p.uniformsList) { const of = p.uniforms[u.id], v = of.value; if (u.seq || /^(directional|spot|point|hemi|rect|ambient|light|sun)/.test(u.id)) R.lights.push(u, of); else if (plainUniform.has(u.type)) { R.pics.push(shared(u, of, v)); R.us.push(u); } else if (typeof v === 'number' || typeof v === 'boolean') R.nums.push(u, of); else if (v != null) R.rest.push(u, of); }
    for (const n of ['directionalShadowMap', 'spotShadowMap']) { const u = R.map[n]; if (u) { R.pics.push(picOf(u, { get value() { return u.held; } }, u.held)); R.us.push(u); } }
    if (!slots || k > 2 && !slots.textures || R.pics.some(e => !e.goal || e.t.some((q, k) => !q || !e.gl[k] && q.version > 0 || !(e.at[k] >= gl.TEXTURE0 + 16)))) { say('write: picture without a place', material); return; } let l = recipes.get(material); if (!l) recipes.set(material, l = []); const i = l.findIndex(q => q.k === k && q.extra === extra_ && q.alone === R.alone); if (i < 0) l.push(R); else { l[i].live = false; l[i] = R; }
  }
  function find(material, scene, k, extra_) {
    const l = recipes.get(material); if (l === undefined) return null; let R = null; for (let i = 0; i < l.length; i++) if (l[i].k === k && l[i].extra === extra_ && l[i].alone === (scene === null)) { R = l[i]; break; }
    if (R === null) return null; if (R.version !== material.version || R.epoch !== stats.epoch || R.uniforms !== R.p.uniforms || material.uniformsNeedUpdate) return say('version', material); if (slots && slots.moved !== R.moved) return say('slots', material); if (scene !== null && (R.fog !== scene.fog && material.fog || R.sky !== scene.environment && !material.isShaderMaterial)) return say('sky', material); if (!same(R)) return say('setting ' + R.keys[1 + 2 * R.was.findIndex((v, i) => R.keys[2 * i][R.keys[2 * i + 1]] !== v)], material); if (!pictures(R)) return say('picture', material); return R;
  }
  // The numbers of the lights and the camera are the same for all shaders of one view. They are looked at once for each view;
  // a shader gets only those that are new for it.
  const roots = new WeakMap(), sights = new WeakMap(), fogNow = new Color(); let pass = 0, passFrame = -1, passCam = null, sight = null, fogPass = -1;
  /** all single numbers, colours and lists inside the uniform u */
  function leaves(u, root, to, path = []) { if (u.seq) { for (const c of u.seq) leaves(c, root, to, [...path, c.id]); return; } let all = roots.get(root); if (!all) roots.set(root, all = new Map()); const k = path.join('.'); let S = all.get(k); if (!S) all.set(k, S = { root, path, v: null, last: [], id: 0, pass: -1 }); to.push({ u, S, id: -1 }); }
  const parts = (v, to) => { if (typeof v === 'number' || typeof v === 'boolean') to.push(+v); else if (v.isColor) to.push(v.r, v.g, v.b); else if (v.elements) for (let i = 0; i < v.elements.length; i++) to.push(v.elements[i]); else if (v.x !== undefined) to.push(v.x, v.y, v.z ?? 0, v.w ?? 0); else if (v.length !== undefined) for (const x of v) parts(x, to); else to.push(NaN); }; // NaN: unknown, so always sent. Not v[i]: one such line for lists of numbers and lists of things makes the browser turn the numbers into slow boxes, and with them every matrix
  const now = []; function look(S) { S.pass = pass; let v = S.root; for (const k of S.path) v = v[k]; S.v = v; now.length = 0; parts(v, now); const l = S.last; let same = l.length === now.length; for (let i = 0; same && i < l.length; i++) if (l[i] !== now[i]) same = false; if (!same) { S.last = now.slice(); S.id++; } }
  function enter(camera, scene) {
    pass++; passFrame = info.render.frame; passCam = camera; sight = sights.get(camera); if (!sight) sights.set(camera, sight = { last: new Float64Array(16), id: 0, at: new Vector3() }); const e = camera.projectionMatrix.elements, l = sight.last; let same = true; for (let i = 0; i < 16; i++) if (l[i] !== e[i]) { l[i] = e[i]; same = false; } if (!same) sight.id = ++sightIds; sight.at.setFromMatrixPosition(camera.matrixWorld);
  }
  let sightIds = 0;
  function view1(R, camera) { // the first draw of a shader in this view
    const used = R.prog, map = R.map, l = R.lights; let all = used.laneNew !== false, L = used.laneLeaves; used.laneNew = false;
    if (L) for (let i = 0; i < l.length; i += 2) if (l[i + 1].value !== used.laneRoots[i >> 1]) { L = null; break; }
    if (!L) { L = used.laneLeaves = []; used.laneRoots = []; for (let i = 0; i < l.length; i += 2) { const root = l[i + 1].value; used.laneRoots.push(root); if (typeof root === 'object' && root !== null) leaves(l[i], root, L); } all = true; }
    if (all || used.laneSight !== sight.id) { used.laneSight = sight.id; map.projectionMatrix?.setValue(gl, camera.projectionMatrix); } map.viewMatrix?.setValue(gl, camera.matrixWorldInverse); map.cameraPosition?.setValue(gl, sight.at); map.isOrthographic?.setValue(gl, camera.isOrthographicCamera === true); map.toneMappingExposure?.setValue(gl, renderer.toneMappingExposure);
    for (let i = 0; i < L.length; i++) { const e = L[i], S = e.S; if (S.pass !== pass) look(S); if (all || e.id !== S.id) { e.u.setValue(gl, S.v); e.id = S.id; } } for (let i = 0; i < l.length; i += 2) { const v = l[i + 1].value; if (typeof v !== 'object') l[i].setValue(gl, typeof v === 'boolean' ? v ? 1 : 0 : v); }
  }
  function cook(R, camera, scene, material, object) {
    const u = R.uniforms, map = R.map, used = R.prog, f = info.render.frame, first = used.laneFrame !== f || used.laneCam !== camera; state.useProgram(used.program);
    const q = R.pics, us = R.us; for (let i = 0; i < q.length; i++) { const e = q[i], u1 = us[i], c = u1.cache; if (!e.many) { const n = e.at[0] - gl.TEXTURE0; if (c[0] !== n) { gl.uniform1i(u1.addr, n); c[0] = n; } } else for (let k = 0; k < e.at.length; k++) if (c[k] !== e.at[k] - gl.TEXTURE0) { const l = e.at.map(a => a - gl.TEXTURE0); gl.uniform1iv(u1.addr, l); for (let j = 0; j < l.length; j++) c[j] = l[j]; break; } }
    if (passFrame !== f || passCam !== camera) enter(camera, scene); if (first) { used.laneFrame = f; used.laneCam = camera; view1(R, camera); }
    if (scene !== null) { const F = scene.fog; if (F && material.fog && u.fogDensity) { const c = u.fogColor.value; if (fogPass !== pass) { fogPass = pass; F.color.getRGB(fogNow, ColorManagement.workingColorSpace); } c.r = fogNow.r; c.g = fogNow.g; c.b = fogNow.b; u.fogDensity.value = F.density; } if (scene.environment !== null && material.envMap === null && u.envMapIntensity) u.envMapIntensity.value = scene.environmentIntensity; }
    const n = R.nums; for (let i = 0; i < n.length; i += 2) { let v = n[i + 1].value; if (typeof v === 'boolean') v = v ? 1 : 0; /* uniform1i(true) makes the browser throw away the fast code of this function, each time */ if (n[i].cache[0] !== v) n[i].setValue(gl, v); } const r = R.rest; for (let i = 0; i < r.length; i += 2) r[i].setValue(gl, r[i + 1].value);
    map.receiveShadow?.setValue(gl, object.receiveShadow ? 1 : 0); R.p.receiveShadow = object.receiveShadow; theirsOld = true; stats.cooked++;
  }

  /** many at once. A shader that plain things use too gets their places from a small picture (many.js) */
  function crowd(e, o, from, n) {
    if (!o.count) return; const own = prog.many !== null; if (own) { mine = true; renderer.many(prog, o); mine = false; } else o.instanceMatrix.direct = false;
    if (e.ix) gl.drawElementsInstanced(gl.TRIANGLES, n, e.type, from * e.size, o.count); else gl.drawArraysInstanced(gl.TRIANGLES, from, n, o.count); if (own) renderer.many(prog, null); info.update(n, gl.TRIANGLES, o.count);
  }
  function emit(e, object, g, k, from, n) {
    const own = k > 2 && prog.many !== null; if (own) { mine = true; renderer.many(prog, object); mine = false; } else if (k > 2) { const u = prog.getUniforms().map, T = slots.textures; if (k === 3) { u.batchingTexture.setValue(gl, object._matricesTexture, T); u.batchingIdTexture.setValue(gl, object._indirectTexture, T); } else { u.bindMatrix.setValue(gl, object.bindMatrix); u.bindMatrixInverse.setValue(gl, object.bindMatrixInverse); u.boneTexture.setValue(gl, object.skeleton.boneTexture, T); } }
    if (view) place(view, object.modelViewMatrix); if (normal) normal.setValue(gl, object.normalMatrix); if (model) place(model, object.matrixWorld);
    if (bound !== e.vao) { bind(e.vao); bound = e.vao; }
    if (k === 3) { const c = object._multiDrawCount; if (c) multi.multiDrawElementsWEBGL(gl.TRIANGLES, object._multiDrawCounts, 0, e.type, object._multiDrawStarts, 0, c); let all = 0; for (let i = 0; i < c; i++) all += object._multiDrawCounts[i]; info.update(all, gl.TRIANGLES, 1); }
    else if (k === 1 || k === 2) crowd(e, object, from, n);
    else { if (e.ix) gl.drawElements(gl.TRIANGLES, n, e.type, from * e.size); else gl.drawArrays(gl.TRIANGLES, from, n); info.update(n, gl.TRIANGLES, 1); }
    if (own) renderer.many(prog, null);
  }

  renderer.renderBufferDirect = function (camera, scene, g, material, object, group) {
    const range = g.drawRange; if (stats.on && range.count === 0) { stats.empty++; return; } // hidden for this picture
    const k = kindOf(object), holder = k === 1 || k === 2 ? object : g;
    if (stats.on && k >= 0 && camera === cam && material === mat && k === kind && group === null && material.version === version && material.side === side && object.receiveShadow === lit && info.render.frame === frame && !material.uniformsNeedUpdate) {
      const e = known(holder, object, g);
      if (e !== null && e.extra === more && object.matrixWorld.determinantAffine() < 0 === turned) {
        const all = e.ix ? e.ix.count : g.attributes.position.count, from = Math.max(0, range.start), n = Math.min(range.start + range.count, all) - from; if (n <= 0 || n === Infinity) return;
        stats.short++; emit(e, object, g, k, from, n); return;
      }
    }
    if (stats.on && stats.recipes && k >= 0 && group === null) {
      const x = extra(g), R = find(material, scene, k, x); if (R !== null) {
        const e0 = prog; prog = R.prog; const e = known(holder, object, g); if (e === null) prog = e0; else {
          const all = e.ix ? e.ix.count : g.attributes.position.count, from = Math.max(0, range.start), n = Math.min(range.start + range.count, all) - from; if (n <= 0 || n === Infinity) { prog = e0; return; }
          const t = object.matrixWorld.determinantAffine() < 0; cook(R, camera, scene, material, object); state.setMaterial(material, t); view = R.map.modelViewMatrix; normal = R.map.normalMatrix; model = R.map.modelMatrix;
          cam = camera; mat = material; version = material.version; side = material.side; kind = k; lit = object.receiveShadow; frame = info.render.frame; turned = t; more = x; emit(e, object, g, k, from, n); return;
        } } }
    if (theirsOld) { theirsOld = false; state.useProgram(null); }
    if (bound !== theirs) { bind(theirs); bound = theirs; } stats.long++; if (slots) slots.draw++;
    slow.call(renderer, camera, scene, g, material, object, group);
    cam = camera; mat = material; version = material.version; side = material.side; kind = material.wireframe || group !== null ? -1 : k; lit = object.receiveShadow; frame = info.render.frame; let settled = false; if (slots) { const p = props.get(material).currentProgram; if (p) settled = slots.take(p); } { const p = props.get(material).currentProgram; if (p) { p.laneNew = true; if (k > 2 && p.many != null) renderer.many(p, null); } } /* three.js sent its numbers its own way */ if (kind < 0) return;
    turned = object.matrixWorld.determinantAffine() < 0; more = extra(g); const p = props.get(material).currentProgram; if (p !== prog || !view) { prog = p; const u = p.getUniforms().map; view = u.modelViewMatrix; normal = u.normalMatrix; model = u.modelMatrix; }
    if (range.start < (g.index ?? g.attributes.position).count && known(holder, object, g) === null) learn(holder, object, g);
    if (stats.recipes && settled && group === null) write(material, scene, k, more);
  };
  // ---- one thing of a flat list (flat.js) ----
  // s: the notes of this thing, one set for pictures and one for shadow maps: its shape on the card and the recipe of its material.
  const near = new Float32Array(16), far = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); let V = null, v = null, N = null, sentN = null;
  /** a new camera: V is its view, N the turn of it for a thing that is not turned itself */
  stats.begin = (camera, n3) => { V = camera.matrixWorldInverse; v = V.elements; N = n3; for (let i = 0; i < 12; i++) near[i] = v[i]; near[15] = 1; sentN = null; };
  function put(e, o, rec, from, n, shifted) {
    const k = e.k; if (k > 2) { o.modelViewMatrix.multiplyMatrices(V, o.matrixWorld); if (normal) o.normalMatrix.getNormalMatrix(o.modelViewMatrix); sentN = null; emit(rec, o, e.g, k, from, n); return; }
    if (shifted) { const w = o.matrixWorld.elements, x = w[12], y = w[13], z = w[14]; if (view) { near[12] = v[0] * x + v[4] * y + v[8] * z + v[12]; near[13] = v[1] * x + v[5] * y + v[9] * z + v[13]; near[14] = v[2] * x + v[6] * y + v[10] * z + v[14]; view.cache[0] = NaN; gl.uniformMatrix4fv(view.addr, false, near); } if (model) { far[12] = x; far[13] = y; far[14] = z; model.cache[0] = NaN; gl.uniformMatrix4fv(model.addr, false, far); } if (normal && sentN !== normal) { normal.setValue(gl, N); sentN = normal; } }
    else { if (view || normal) o.modelViewMatrix.multiplyMatrices(V, o.matrixWorld); if (view) place(view, o.modelViewMatrix); if (normal) { normal.setValue(gl, o.normalMatrix.getNormalMatrix(o.modelViewMatrix)); sentN = null; } if (model) place(model, o.matrixWorld); }
    if (bound !== rec.vao) { bind(rec.vao); bound = rec.vao; }
    if (k !== 0) crowd(rec, o, from, n);
    else { if (rec.ix) gl.drawElements(gl.TRIANGLES, n, rec.type, from * rec.size); else gl.drawArrays(gl.TRIANGLES, from, n); info.update(n, gl.TRIANGLES, 1); }
  }
  const ready = (R, m, scene) => R.live && R.version === m.version && R.epoch === stats.epoch && R.uniforms === R.p.uniforms && !m.uniformsNeedUpdate && (!slots || slots.moved === R.moved) && (scene === null || (R.fog === scene.fog || !m.fog) && (R.sky === scene.environment || m.isShaderMaterial)) && same(R) && pictures(R);
  stats.kindOf = kindOf;
  // ---- all waiting pieces of one page (pool.js) with one call ----
  const recipeOf = (m, x, alone) => { const l = recipes.get(m); if (l !== undefined) for (let i = 0; i < l.length; i++) { const R = l[i]; if (R.k === 0 && R.extra === x && R.alone === alone) return R; } return null; };
  stats.pile = (q, m, camera, scene, shadowed_) => {
    const { stand, shape, starts, counts, who, n } = q, x = 0; let i = 0; stand.receiveShadow = shadowed_;
    if (!(m === mat && camera === cam && kind === 0 && more === x && !turned && shadowed_ === lit && m.version === version && m.side === side && info.render.frame === frame && !m.uniformsNeedUpdate && prog !== null && prog.lanePieces)) {
      let R = null; for (; i <= n; i++) { // until the material has a recipe the pieces go three.js's own way, one by one
        R = recipeOf(m, x, scene === null); if (R !== null && ready(R, m, scene)) { R.prog.lanePieces ??= (u => u.pieces && u.pieceV ? { on: u.pieces, V: u.pieceV, W: u.pieceW, page: null, news: -1 } : null)(R.map); if (R.prog.lanePieces) break; } R = null; if (i === n) return;
        const k = who[i] * 4, e = stand.matrixWorld.elements; e[12] = q.at[k]; e[13] = q.at[k + 1]; e[14] = q.at[k + 2]; shape.drawRange.start = starts[i] / 4; shape.drawRange.count = counts[i]; stand.modelViewMatrix.multiplyMatrices(V, stand.matrixWorld); stand.normalMatrix.getNormalMatrix(stand.modelViewMatrix); sentN = null; renderer.renderBufferDirect(camera, scene, shape, m, stand, null); shape.drawRange.count = 0;
      }
      if (i === n) return; prog = R.prog; cook(R, camera, scene, m, stand); state.setMaterial(m, false); view = R.map.modelViewMatrix; normal = R.map.normalMatrix; model = R.map.modelMatrix; cam = camera; mat = m; version = m.version; side = m.side; kind = 0; lit = shadowed_; frame = info.render.frame; turned = false; more = x;
    }
    const u = prog.lanePieces; let top = 0, all = 0; for (let k = i; k < n; k++) { if (who[k] > top) top = who[k]; all += counts[k]; }
    gl.uniform1f(u.on.addr, 1); gl.uniform4fv(u.V.addr, q.V, 0, top * 4 + 4); if (u.W && (u.page !== q || u.news !== q.news)) { u.page = q; u.news = q.news; gl.uniform4fv(u.W.addr, q.W); } if (normal && sentN !== normal) { normal.setValue(gl, N); sentN = normal; }
    const t = q.table(prog, bind); if (bound !== t) { bind(t); bound = t; }
    if (multi) multi.multiDrawElementsWEBGL(gl.TRIANGLES, counts, i, gl.UNSIGNED_INT, starts, i, n - i); else for (let k = i; k < n; k++) gl.drawElements(gl.TRIANGLES, counts[k], gl.UNSIGNED_INT, starts[k]); info.update(all, gl.TRIANGLES, 1); stats.short += n - i; gl.uniform1f(u.on.addr, 0);
  };
  /** calm: no shape got other lists since the notes were made */
  stats.draw = (e, s, o, m, camera, scene, shifted, calm) => {
    const g = e.g, range = g.drawRange, rec = s.rec; if (range.count === 0) { stats.empty++; return; }
    if (calm && rec !== null && !rec.dead && rec.ix === g.index && !old(rec) && rec.im === o.instanceMatrix && rec.ic === o.instanceColor) {
      const all = rec.ix ? rec.ix.count : g.attributes.position.count, from = range.start > 0 ? range.start : 0, n = Math.min(range.start + range.count, all) - from; if (n <= 0 || n === Infinity) return;
      const t = shifted ? false : o.matrixWorld.determinantAffine() < 0;
      if (m === mat && camera === cam && e.k === kind && rec.prog === prog && rec.extra === more && t === turned && o.receiveShadow === lit && m.version === version && m.side === side && info.render.frame === frame && !m.uniformsNeedUpdate) { stats.short++; put(e, o, rec, from, n, shifted); return; }
      const R = s.R; if (R !== null && R.prog === rec.prog && R.extra === rec.extra && ready(R, m, scene)) {
        prog = R.prog; cook(R, camera, scene, m, o); state.setMaterial(m, t); view = R.map.modelViewMatrix; normal = R.map.normalMatrix; model = R.map.modelMatrix; cam = camera; mat = m; version = m.version; side = m.side; kind = e.k; lit = o.receiveShadow; frame = info.render.frame; turned = t; more = rec.extra; put(e, o, rec, from, n, shifted); return;
      }
    }
    o.modelViewMatrix.multiplyMatrices(V, o.matrixWorld); o.normalMatrix.getNormalMatrix(o.modelViewMatrix); sentN = null; renderer.renderBufferDirect(camera, scene, g, m, o, null);
    if (mat !== m || kind !== e.k) { s.rec = s.R = null; return; } s.rec = known(e.many ? o : g, o, g); const l = recipes.get(m); s.R = l?.find(q => q.k === e.k && q.extra === more && q.alone === (scene === null)) ?? null;
  };
  stats.slow = slow; stats.send = send; stats.sent = a => buffers.get(a)?.version;
  return stats;
}
