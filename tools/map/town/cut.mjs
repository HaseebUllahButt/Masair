// Takes away from the saved town plan (public/map/town/life) what no picture shows, without a new plan. Taking away cannot make an overlap.
//   node tools/map/town/cut.mjs [--write]     without --write it only counts
// Goes: carts, stalls and sellers' umbrellas with the people who belong to them (src/city/carts.js), everything on the strip between two roads
// except plants, lamps, poles, signs and fences (strips.js), wires across streets (WIRES below says which stay), the market of Raja Bazaar.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { buildRoute } from '../../../src/core/route.js';
import { Town } from '../../../src/town/net.js';
import { FOOT } from '../../../src/city/sizes.js';
import { dice } from '../../../src/city/mesh.js';
import { CARTS, guessed } from '../../../src/city/carts.js';
import { betweenRoads, mayStand } from '../../../src/town/strips.js';
import { counted } from '../../../src/town/counts.js';
import { inList } from '../../../src/town/real-life.js';
const ROOT = new URL('../../../public/map/', import.meta.url), LIFE = new URL('town/life/', ROOT), read = n => JSON.parse(readFileSync(new URL(n + '.json', ROOT))), CM = .01, write = process.argv.includes('--write');
/** wires across the street stay only here: films idvK3c8V_9Q (Sarafa) and GrGy3WJ6Aic (Circular Road, with the net from the tower of Banni Chowk) */
const WIRES = /^(Sarafa Bazar|Circular Road)$/;
const town = new Town(read('town/index'), buildRoute(read('route')), async n => read('town/' + n)); await town.need(town.index.cells);
// the walking street of Raja Bazaar: its middle line as in landmarks/raja/walk.js, and the arches 10 m from it on both sides
const RAJA = { x: -892.2, z: -1445, tx: .0685, tz: -.99765 }, onRaja = (x, z) => { const s = (x - RAJA.x) * RAJA.tx + (z - RAJA.z) * RAJA.tz, o = (x - RAJA.x) * -RAJA.tz + (z - RAJA.z) * RAJA.tx; return s > 4 && s < 365 && Math.abs(o) < 9.95; };
const files = readdirSync(LIFE).filter(f => !/index|sees/.test(f)).sort(), all = files.map(f => [f, JSON.parse(readFileSync(new URL(f, LIFE)))]);
const count = { things: {}, strip: {}, raja: {}, wires: 0, people: { cart: 0, strip: 0, raja: 0 }, gaps: 0 }, tally = (o, t) => { o[t] = (o[t] ?? 0) + 1; };

// 1. the things. gone: a list for each 4 m, for the people round them. stays: what else a seller or a buyer may stand at
const gone = new Map(), stays = new Map(), shown = new Map(), key = (x, z) => Math.floor(x / 4) * 100003 + Math.floor(z / 4), into = (M, q) => { const k = key(q.x, q.z); (M.get(k) ?? M.set(k, []).get(k)).push(q); };
const STAND = /^(rack|glasscase|shoewall|swatch|dummies|heap|shoerow|rugs|trunks|bookpile|pots|charpai|crates|sacks|bike|chairs|bench|steelbench|stools|cooler)$/;
// The film of Sarafa Bazar shows one red umbrella farther on, on the side of the pale one. The plan has one there, 14 m on, but green: a new seed paints it red
const FILM = 'st31Rrow54000', red = seed => { for (let k = 0; ; k++) if (/[23]/.test(dice('umbrella' + seed + '~film' + k)() * 6 | 0)) return seed + '~film' + k; };
const cutThings = list => list.filter(o => { if (o[0] === 'umbrella' && o[5] === FILM) o[5] = red(FILM); const [t, cx, , cz, a, seed] = o;
  const x = cx * CM, z = cz * CM, it = { t, seed, x, z, rx: Math.cos(a / 1e4), rz: Math.sin(a / 1e4), f: FOOT[t] };
  const why = guessed(t, seed) ? 'things' : onRaja(x, z) && !/^(pole|transformer|arcade)$/.test(t) ? 'raja' : !mayStand(it) && betweenRoads(town, x, z) ? 'strip' : null;
  if (!why) { if (STAND.test(t) || CARTS.test(t)) into(stays, it); if (CARTS.test(t) || /rags\d/.test(seed)) into(shown, it); /* what a picture shows keeps its seller: carts.js, and the two red cloth stalls of Haider Road */ return true; } it.why = why; tally(count[why], t); into(gone, it); return false;
});
for (const [, J] of all) for (const id in J) { const c = J[id]; c.i = cutThings(c.i); if (c.n) c.n[0] = cutThings(c.n[0]); }

// 2. the people: who sells at such a thing, sits at it, looks at it from close by, or stood on the market
const round = (M, x, z) => { const l = []; for (const i of [-4, 0, 4]) for (const j of [-4, 0, 4]) l.push(...(M.get(key(x + i, z + j)) ?? [])); return l; };
/** metres from a place to the outline of a thing, and the angle between his face and the nearest part of it */
const to = (q, x, z, face) => { const dx = x - q.x, dz = z - q.z, u = dx * q.rx + dz * q.rz, d = -dx * q.rz + dz * q.rx, [u0, u1, d0, d1] = q.t === 'umbrella' ? [-1, 1, -.5, .4] : q.f, cu = Math.min(u1, Math.max(u0, u)), cd = Math.min(d1, Math.max(d0, d)), far = Math.hypot(u - cu, d - cd), mu = Math.min(u1 * .55, Math.max(u0 * .55, u)), gx = q.x + q.rx * mu - x, gz = q.z + q.rz * mu - z; let a = Math.abs(Math.atan2(gx, gz) - face) % (2 * Math.PI); if (a > Math.PI) a = 2 * Math.PI - a; return { far, a }; };
const SELL = 5, POUR = 4, SIT = 2, RIDE = 14;
const belongs = (x, z, face, pose, l) => { let b = null; for (const q of l) { const { far, a } = to(q, x, z, face), sells = pose === SELL || pose === POUR; const ok = sells ? far < .9 : pose === SIT || pose === RIDE ? far < .45 : far < .3 || far < 1.25 && a < .6; if (ok && (!b || far < b.far)) b = { far, q }; } return b; };
const cutPeople = m => { const out = []; for (let i = 0; i < m.length; i += 9) {
  const x = m[i + 1] * CM, z = m[i + 3] * CM, face = m[i + 4] * CM, pose = m[i + 5]; let why = onRaja(x, z) ? 'raja' : null;
  if (!why) { const b = belongs(x, z, face, pose, round(gone, x, z)), o = b && belongs(x, z, face, pose, round(stays, x, z)); if (b && !(o && o.far < b.far)) why = b.q.why === 'strip' ? 'strip' : 'cart'; }
  if (why) count.people[why]++; else out.push(...m.slice(i, i + 9)); } return out; };
// 3. the wires, and the places where walkers step in to look at the goods of the market
const cutWires = w => w.filter(([a, , seed]) => { if (!/web|^chowk/.test(seed)) return true; const S = /^st(\d+)[LR]/.exec(seed), N = /^chowk(\d+)wire/.exec(seed), name = S ? [town.streets[+S[1]].name] : N ? town.nodes[+N[1]].ends.map(e => e.S.name) : []; if (name.some(n => WIRES.test(n))) return true; count.wires++; return false; });
let left = 0, lone = 0;
for (const [, J] of all) for (const id in J) { const c = J[id]; c.m = cutPeople(c.m); if (c.n) c.n[1] = cutPeople(c.n[1]); c.w = cutWires(c.w);
  if (c.g) { const g = []; for (let i = 0; i < c.g.length; i += 4) if (onRaja(c.g[i] * CM, c.g[i + 1] * CM)) count.gaps++; else g.push(...c.g.slice(i, i + 4)); if (g.length) c.g = g; else delete c.g; } }

// 4. too many people: each 20 m of a counted street keeps as many as its film or photos show (counts.js), every other street none.
// Those who stand close together stay or go together, so nobody talks to the air. Those of the night go: they come on top of the day
const crowd = new Map(); count.people.many = 0;
for (const [, J] of all) for (const id in J) { const c = J[id]; if (c.n) { count.people.many += c.n[1].length / 9; c.n[1] = []; }
  for (let i = 0; i < c.m.length; i += 9) { const p = { c, i, x: c.m[i + 1] * CM, z: c.m[i + 3] * CM, group: null }; into(crowd, p); } }
const people = [...crowd.values()].flat(), street = (x, z) => { let b = null; for (const q of town.near(x, z)) if (!b || q.e < b.e) b = q; return b; };
const groups = []; for (const p of people) { if (p.group) continue; const g = [p], q = street(p.x, p.z); p.group = g; for (const a of g) for (const b of round(crowd, a.x, a.z)) if (!b.group && Math.hypot(a.x - b.x, a.z - b.z) < 1.15 && g.length < 4) { b.group = g; g.push(b); } g.name = q?.S.name; g.part = q && q.S.id + '_' + Math.floor(q.s / 60); g.q = q; g.luck = g.some(a => inList(a.x, a.z) || round(shown, a.x, a.z).some(q => to(q, a.x, a.z, 0).far < .9)) ? -1 : dice('few' + p.x.toFixed(2) + p.z.toFixed(2))(); groups.push(g); }
const parts = new Map(), stay = new Set(); for (const g of groups) if (g.part) (parts.get(g.part) ?? parts.set(g.part, []).get(g.part)).push(g);
for (const l of parts.values()) { const { S, s } = l[0].q, s0 = Math.floor(s / 60) * 60; let most = 0; for (let u = s0 + 2; u < Math.min(s0 + 60, S.path.length); u += 4) most += counted(S, u)[0] / 5; most = Math.floor(most + dice('most' + l[0].part)()); let n = 0; for (const g of l.sort((a, b) => a.luck - b.luck)) if (g.luck < 0 || n + g.length <= most) { n += g.length; for (const p of g) stay.add(p); } }
const kept = new Map(); for (const p of stay) (kept.get(p.c) ?? kept.set(p.c, new Set()).get(p.c)).add(p.i);
for (const [, J] of all) for (const id in J) { const c = J[id], k = kept.get(c), m = []; for (let i = 0; i < c.m.length; i += 9) if (k?.has(i)) m.push(...c.m.slice(i, i + 9)); else count.people.many++; c.m = m; }
const by = {}; for (const p of stay) tally(by, p.group.name);

// 5. what is left
const rest = {}, sellers = []; for (const [, J] of all) for (const id in J) { const c = J[id]; for (const L of [c.i, c.n?.[0] ?? []]) for (const [t, x, , z, , seed] of L) { if (CARTS.test(t)) { tally(rest, t); console.log('stays:', t, seed, (x * CM).toFixed(1), (z * CM).toFixed(1)); if (guessed(t, seed)) lone++; } if (betweenRoads(town, x * CM, z * CM) && !mayStand({ t, seed })) left++; }
  for (const m of [c.m, c.n?.[1] ?? []]) for (let i = 0; i < m.length; i += 9) if (m[i + 5] === SELL || m[i + 5] === POUR) { const x = m[i + 1] * CM, z = m[i + 3] * CM; if (!round(stays, x, z).some(q => to(q, x, z, 0).far < 1)) sellers.push([x, z]); } }
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), list = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ');
console.log(`carts and stalls ${sum(count.things)}: ${list(count.things)}\non strips ${sum(count.strip)}: ${list(count.strip)}\nmarket of Raja Bazaar ${sum(count.raja)}: ${list(count.raja)}, places to look ${count.gaps}\nwires ${count.wires}\npeople that go: ${list(count.people)}\npeople that stay ${stay.size}: ${list(by)}`);
console.log(`left: ${lone} guessed carts, ${left} things on strips, sellers without a stand ${sellers.length}`, sellers.slice(0, 8).map(p => p.map(v => v.toFixed(1)).join(',')).join(' | '));
if (write) for (const [f, J] of all) writeFileSync(new URL(f, LIFE), JSON.stringify(J));
process.exit(lone || left ? 1 : 0);
