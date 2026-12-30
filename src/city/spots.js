// The modelled landmarks of src/landmarks. placeSpots runs in the worker and claims their ground before any building does,
// createSpots runs on the page and shows each in one of three forms by distance.
import { rect, meet, area, centre, cut } from './claims.js';

const RAD = Math.PI / 180;
/** the frame of a place: r = to the right for somebody before the front, n = the way the front looks */
export const facing = heading => { const nx = Math.sin(heading * RAD), nz = -Math.cos(heading * RAD); return { nx, nz, rx: nz, rz: -nx }; };
const near0 = v => Math.abs(v) < 1e-9 ? 0 : v;
export const solidsOf = m => m.solid ?? [{ box: [-m.size[0] / 2, m.size[0] / 2, -m.size[1], 0], y0: 0, y1: m.size[2] }];
/** how much of a is inside the convex shape b */
function share(a, b) { let p = a; const s = Math.sign(area(b)); for (let i = 0; i < b.length; i++) { const u = b[i], v = b[(i + 1) % b.length], l = Math.hypot(v[0] - u[0], v[1] - u[1]); p = cut(p, u[0], u[1], -(v[1] - u[1]) / l * s, (v[0] - u[0]) / l * s); if (p.length < 3) return 0; } return Math.abs(area(p)) / Math.abs(area(a)); }

export function placeSpots({ spots, claims, buildings, land }) {
  const out = []; for (const m of spots) {
    const { x, z, heading } = m.at, [w, d, h] = m.size, f = facing(heading), box = b => rect(x, z, near0(f.rx), near0(f.rz), ...b), all = box([-w / 2, w / 2, -d, 0]), solids = solidsOf(m), ground = [], cleared = new Set();
    for (const s of solids) if (!s.y0) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) { const [a, b, c, e] = s.box, u = a + (b - a) * i / 6, v = c + (e - c) * j / 4; ground.push(land(x + f.rx * u + f.nx * v, z + f.rz * u + f.nz * v)); }
    const front = land(x, z), hi = Math.max(front, ...ground), lo = Math.min(front, ...ground), y = Math.min(hi, front + (m.up ?? .4)) + .03, make = b => { const poly = box(b), c = centre(poly); for (const q of buildings) if (Math.abs(q.x - c[0]) < 160 && Math.abs(q.z - c[1]) < 160 && meet(poly, q.poly) && share(q.poly, poly) > .45) { q.gone = true; cleared.add(q.id + (q.shops.length ? ' (' + q.shops.map(s => s.name).join(', ') + ')' : '')); } return poly; };
    for (const s of solids) claims.add(make(s.box), s.y0 ? y + s.y0 : Math.min(lo, y) - 3, y + s.y1, 'landmark', m.id).gap = .6;
    for (const b of m.room ?? []) claims.add(make(b), front - 3, front + 12, 'landmark room', m.id).gap = .2;
    const c = centre(all), at = (u, d) => [x + f.rx * u + f.nx * d, z + f.rz * u + f.nz * d];
    out.push({ id: m.id, x, y, z, ...f, w, d, h, hi, base: lo < y - .12 && !m.onGround ? y - lo + .1 : 0, solids: solids.filter(s => !s.y0).map(s => s.box), cx: c[0], cz: c[1], r: Math.hypot(w, d) / 2, poly: all, turn: Math.atan2(f.nx, f.nz), things: m.things ?? [], people: m.people ?? [], trees: m.trees ?? [], room: m.room ?? [], problems: [], replaces: m.replaces ?? [], cleared: [...cleared], steam: (m.steam ?? []).map(q => { const [a, b] = at(q.u, q.d); return [a, y + q.v, b, q.size ?? 1]; }),
      lights: (m.lights ?? []).flatMap(l => { const [a, b] = at(l.u, l.d), k = i => ((l.colour >> i & 255) / 255) ** 2.2 * l.power; return [a, y + (l.v ?? 0), b, k(16), k(8), k(0), l.radius]; }) });
  } return out;
}

/** tools = { make, send, drop } of index.js: a shape from the worker's numbers, an order to the worker, and the way back */
export function createSpots(ctx, group, list, view, level, { make, send, drop }) {
  const NEAR = [55, 70, 90, 140][level], MID = [180, 240, 300, 420][level], FINE = [22, 28, 34, 60][level], reach = view * 1.25, all = list.map(l => ({ ...l, form: [null, null, null], busy: [0, 0, 0], show: -1, lit: false }));
  const off = (l, p) => Math.max(0, Math.hypot(l.cx - p.x, l.cz - p.z) - l.r), limit = [NEAR + 60, MID + 80, reach];
  return {
    list: all,
    /** the most useful missing form: { k: its rank among all wishes, go } */
    want(p, rank, far = 1e9) { let b = null; for (const l of all) { const d = off(l, p); if (d <= far) for (let i = 2; i >= 0; i--) if (d < limit[i] && !l.form[i] && !l.busy[i]) { const k = d * rank({ x: l.cx, z: l.cz }) + [0, 25, 10][i]; if (!b || k < b.k) b = { k, l, i }; } }
      return b && { k: b.k, go() { const { l, i } = b; l.busy[i] = 1; send({ kind: 'place', id: l.id, lod: i }, d => { l.busy[i] = 0; const m = l.form[i] = make(d); m.name = 'place ' + l.id; m.userData.kind = 'place'; if (m.isMesh && i === 2) m.castShadow = false; group.add(m); }, () => { l.busy[i] = 0; }); } }; },
    sort(p) { for (const l of all) { const d = off(l, p), keep = l.show >= 0 ? 8 : 0, w = d < NEAR + (l.show === 0 ? keep : 0) ? 0 : d < MID + (l.show === 1 ? keep : 0) ? 1 : 2, s = d > reach + 40 ? -1 : [w, ...(w === 0 ? [1, 2] : w === 1 ? [2, 0] : [1, 0])].find(i => l.form[i]) ?? -1; l.show = s;
      // Keep the visible fallback until the worker supplies the requested form.
      for (let i = 0; i < 3; i++) if (l.form[i]) { l.form[i].visible = i === s; if (i !== s && d > limit[i] + [70, 120, 260][i]) { drop(l.form[i]); l.form[i] = null; } } if (s === 0) l.form[0].userData.detail?.(d < FINE); const lit = d < view; if (lit !== l.lit) { l.lit = lit; ctx.pools?.set('place ' + l.id, lit && l.lights.length ? l.lights : null); } } },
    /** some form of every place within r metres */
    whole: (p, r) => all.every(l => off(l, p) > r || l.form.some(Boolean)),
    ready: (p, reach) => all.every(l => { const d = off(l, p); return d > reach || l.form[d < NEAR ? 0 : d < MID ? 1 : 2]; }),
    dispose() { for (const l of all) { l.form.forEach(drop); ctx.pools?.set('place ' + l.id, null); } },
  };
}
