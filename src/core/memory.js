// Counts what the game holds on the graphics card, in bytes. Only for ?report=1 and the test tools: the ride
// itself does not load this file. It must run before the renderer is made.
const PX = { 0x8C43: 4, 0x8058: 4, 0x8C3A: 4, 0x881A: 8, 0x8814: 16, 0x81A6: 4, 0x81A5: 2, 0x8CAC: 4, 0x88F0: 4, 0x8229: 1, 0x822B: 2, 0x8051: 4, 0x881B: 8, 0x822D: 2, 0x822F: 4, 0x9278: 1, 0x9279: 1, 0x9274: .5, 0x9275: .5 };
export function countMemory() {
  const P = WebGL2RenderingContext.prototype, held = new Map(), bound = new Map(); let unit = 0; const seen = { buffers: 0, textures: 0, targets: 0 }, total = () => seen.buffers + seen.textures + seen.targets;
  const set = (o, kind, bytes, note) => { if (!o) return; drop(o); held.set(o, { kind, bytes, note }); seen[kind] += bytes; api.peak = Math.max(api.peak, total()); }, drop = o => { const h = held.get(o); if (h) { seen[h.kind] -= h.bytes; held.delete(o); } };
  const wrap = (n, f) => { const own = P[n]; if (own) P[n] = function (...a) { const r = own.apply(this, a); f(a); return r; }; };
  const tex = t => bound.get('t' + unit + (t >= 0x8515 && t <= 0x851A ? 0x8513 : t)), size = (w, h, d, f, levels) => { let b = 0; for (let i = 0; i < levels; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * d * (PX[f] ?? 4); return b; };
  wrap('activeTexture', a => { unit = a[0]; }); wrap('bindTexture', a => bound.set('t' + unit + a[0], a[1])); wrap('bindBuffer', a => bound.set('b' + a[0], a[1])); wrap('bindRenderbuffer', a => bound.set('r', a[1]));
  wrap('bufferData', a => set(bound.get('b' + a[0]), 'buffers', typeof a[1] === 'number' ? a[1] : a[4] ? a[4] * a[1].BYTES_PER_ELEMENT : a[1]?.byteLength ?? 0));
  const cube = t => t === 0x8513 ? 6 : 1, rt = f => f === 0x8C3A || f === 0x881A || f === 0x81A6 || f === 0x81A5 || f === 0x8CAC; // these kinds are only made for drawing into
  wrap('texStorage2D', ([t, l, f, w, h]) => set(tex(t), rt(f) ? 'targets' : 'textures', size(w, h, cube(t), f, l), `${w}x${h}`)); wrap('texStorage3D', ([t, l, f, w, h, d]) => set(tex(t), 'textures', size(w, h, d, f, l), `${w}x${h}x${d}`));
  wrap('texImage2D', a => { if (a[1] || a.length < 9) return; set(tex(a[0]), rt(a[2]) || a[8] == null ? 'targets' : 'textures', size(a[3], a[4], cube(a[0]), a[2], 1), `${a[3]}x${a[4]}`); });
  wrap('renderbufferStorage', ([, f, w, h]) => set(bound.get('r'), 'targets', size(w, h, 1, f, 1), `${w}x${h} rb`)); wrap('renderbufferStorageMultisample', ([, n, f, w, h]) => set(bound.get('r'), 'targets', size(w, h, Math.max(1, n), f, 1), `${w}x${h} x${n}`));
  for (const n of ['deleteBuffer', 'deleteTexture', 'deleteRenderbuffer']) wrap(n, a => drop(a[0]));
  const api = { peak: 0, seen, total, list: kind => [...held.values()].filter(h => h.kind === kind).sort((a, b) => b.bytes - a.bytes) }; return globalThis.__memory = api;
}
