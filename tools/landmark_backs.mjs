// Which sides of the modelled places in Rawalpindi have no wall? Faces are drawn from one side only, so a front without a back is
// air from behind. This looks at each place from behind and from both sides, in its three forms, and writes src/landmarks/closed.js:
// plain walls that close what is open. Run it again when a place or its size changes.
//   node tools/landmark_backs.mjs             writes the list
//   node tools/landmark_backs.mjs --check=1   writes nothing, and says what is still open
import { writeFileSync } from 'node:fs';
import { Mesh, L } from '../src/city/mesh.js';
import { PlaceFrame } from '../src/city/placekit.js';
import { SPOTS } from '../src/landmarks/index.js';
import isb from '../src/landmarks/isb/index.js';
import waiting from '../src/landmarks/town/waiting.js';
import { closeBacks } from '../src/landmarks/close.js';

const CELL = .25, ROOM = .35, IN = .05, FORMS = ['near', 'middle', 'far'], SIDES = ['back', 'left', 'right'], only = process.argv.slice(2).find(a => !a.startsWith('--')), checking = process.argv.includes('--check=1');
const PLAIN = new Set([L.PLASTER, L.CONCRETE, L.BRICK, L.STAIN]), places = [...SPOTS, ...waiting].filter((m, i, all) => !isb.includes(m) && all.indexOf(m) === i && (!only || m.id === only));
const file = new URL('../src/landmarks/closed.js', import.meta.url), old = checking ? (await import(file)).default : {};
const round = v => Math.round(v * 100) / 100, median = a => a.sort((x, y) => x - y)[a.length >> 1];

/** all triangles of one form, [u, v, d] each, with the plain walls that the list has so far. tone: which plain wall the place has most */
function shape(m, form, list, tone) {
  const M = new Mesh(8192), own = {}, face = M.face; for (const k in m.signs ?? {}) own[k] = { ...m.signs[k] };
  if (tone) M.face = function (P, UV, c, ao, layer, ...rest) { if (PLAIN.has(layer)) { const a = P[0], b = P[1], e = P[P.length - 1], w = Math.hypot(b[0] - a[0], b[2] - a[2]) * Math.abs(e[1] - a[1]); if (w > 1) { const k = layer + ' ' + c; tone.set(k, (tone.get(k) ?? 0) + w); } } return face.call(this, P, UV, c, ao, layer, ...rest); };
  const F = new PlaceFrame(M, 0, 0, 0, 1, 0, own); m[FORMS[form]](F); if (list) closeBacks(F, list, form, 0);
  const D = M.done(0, 0, 0), T = []; if (!D) return T; const p = D.pos, at = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
  for (let i = 0; i < D.idx.length; i += 3) T.push([at(D.idx[i]), at(D.idx[i + 1]), at(D.idx[i + 2])]); return T;
}
/** one solid from one side: a = along the wall, o = how far out the face is, towards the one who looks */
const turn = { back: ([u, v, d]) => [-u, v, -d], left: ([u, v, d]) => [d, v, -u], right: ([u, v, d]) => [-d, v, u] };
const unturn = { back: (a, o) => [-a, -o], left: (a, o) => [-o, a], right: (a, o) => [o, -a] };
function look(T, s, side, others, size) {
  const [u0, u1, d0, d1] = s.box, A = turn[side]([u0, 0, d0]), B = turn[side]([u1, 0, d1]), a0 = Math.min(A[0], B[0]), a1 = Math.max(A[0], B[0]), o0 = Math.min(A[2], B[2]), o1 = Math.max(A[2], B[2]), edge = Math.min(o1 + .2, (side === 'back' ? size[1] : size[0] / 2) + .05); // no wall may leave the ground of the place
  const W = Math.max(1, Math.round((a1 - a0) / CELL)), H = Math.ceil(s.y1 / CELL), cw = (a1 - a0) / W, best = new Float32Array(W * H).fill(-1e9), way = new Int8Array(W * H), big = [];
  for (const t of T) {
    const [p, q, r] = t.map(turn[side]), cross = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), lo = Math.min(p[0], q[0], r[0]), hi = Math.max(p[0], q[0], r[0]);
    const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], area = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], cross) / 2, top = Math.max(p[1], q[1], r[1]);
    if (area > .8 && top > .6) big.push([lo, hi, Math.max(p[2], q[2], r[2]), top]);
    if (Math.abs(cross) < 1e-5) continue;
    const i0 = Math.max(0, Math.floor((lo - a0) / cw)), i1 = Math.min(W - 1, Math.floor((hi - a0) / cw)), j0 = Math.max(0, Math.floor(Math.min(p[1], q[1], r[1]) / CELL)), j1 = Math.min(H - 1, Math.floor(top / CELL));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = a0 + (i + .5) * cw, y = (j + .5) * CELL, k1 = ((x - p[0]) * (r[1] - p[1]) - (y - p[1]) * (r[0] - p[0])) / cross, k2 = ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / cross;
      if (k1 < -1e-6 || k2 < -1e-6 || k1 + k2 > 1 + 1e-6) continue; const o = p[2] + e[2] * k1 + f[2] * k2; if (o < o0 - ROOM || o > o1 + ROOM) continue;
      const n = j * W + i; if (o > best[n] + 1e-3) { best[n] = o; way[n] = cross > 0 ? 1 : -1; }
    }
  }
  /** each column: how high the mass goes without a break, and which part of it is open */
  const cols = []; let open = 0;
  for (let i = 0; i < W; i++) {
    let h = 0, gap = 0, low = 1e9, high = 0, n = 0; const deep = []; for (let j = 0; j < H; j++) { const w = way[j * W + i]; if (!w) { if (++gap > 3) break; continue; } gap = 0; h = j + 1; if (w < 0) { n++; low = Math.min(low, j); high = j + 1; deep.push(best[j * W + i]); } }
    const x = a0 + (i + .5) * cw, v1 = Math.min(h * CELL, s.y1), [pu, pd] = unturn[side](x, o1 + .3), hidden = others.some(q => q !== s && q.box[0] <= pu && q.box[1] >= pu && q.box[2] <= pd && q.box[3] >= pd && q.y1 > v1 - .6);
    if (hidden || n < 3 || v1 < 1.2) { const f = []; for (let j = 0; j < h; j++) if (way[j * W + i]) f.push(best[j * W + i]); cols.push({ none: 1, hidden, b: f.length ? median(f) : 1e9 }); continue; } open += n * cw * CELL;
    // a wall from the ground, or only a piece above a closed ground floor. It stands where the mass ends: at the end of the roof and the side walls
    const up = low * CELL > 2.2, v0 = up ? low * CELL : 0; let o = -1e9; for (const [lo, hi, out, top] of big) if (lo < x + .3 && hi > x - .3 && out <= o1 + .02 && top > v0 + .6) o = Math.max(o, out);
    o = Math.min(o, o1 - IN); cols.push({ v0, v1: up ? Math.min(high * CELL, s.y1) : v1, o: Math.min(edge, Math.max(o, Math.max(...deep) + .03)), up, n: n * cw * CELL });
  }
  const walls = []; for (let i = 0; i < W; i++) { if (cols[i].none) continue; const run = [cols[i]]; let j = i, k = i + 1; for (; k < W && k - j < 10; k++) { const c = cols[k], z = run[run.length - 1]; if (c.none) { if (c.hidden || k - j > 3 && c.b > run[0].o - .6) break; continue; } /* a pillar deep inside does not close the wall line */ if (c.up !== z.up || Math.abs(c.v1 - z.v1) > .55 || Math.abs(c.o - run[0].o) > .45 || Math.abs(c.v1 - run[0].v1) > 1.1 || c.up && Math.abs(c.v0 - run[0].v0) > .6) break; run.push(c); j = k; }
    let e = j + 1; while (e < W && e - j < 10 && cols[e].none && !cols[e].hidden && cols[e].b < run[0].o - .6) e++; if (e < W && !cols[e].none) j = e - 1; // the wall goes on to the next piece
    let l = a0 + i * cw, r = a0 + (j + 1) * cw; if (l - a0 < .6) l = a0 + IN; if (a1 - r < .6) r = a1 - IN;
    if (r - l > .45 && run.reduce((n, c) => n + c.n, 0) > 1) { const o = Math.max(...run.map(c => c.o)), v0 = Math.min(...run.map(c => c.v0)), v1 = Math.min(s.y1, median(run.map(c => c.v1))); walls.push([...unturn[side](l, o), ...unturn[side](r, o), v0, v1].map(round)); } i = j; }
  return { open, walls };
}
const sheet = ([a, b, c, d, l, h]) => [[[a, l, b], [c, l, d], [c, h, d]], [[a, l, b], [c, h, d], [a, h, b]]];
/** mass = simpler blocks of a place whose solids are many thin strips */
const solids = m => (m.mass ?? m.solid ?? [{ box: [-m.size[0] / 2, m.size[0] / 2, -m.size[1], 0], y1: m.size[2] }]).filter(s => (s.y0 ?? 0) < .31 && s.y1 > 1.2);
const wide = s => Math.max(s.box[1] - s.box[0], s.box[3] - s.box[2]) >= 3;
const all = {}; let left = 0, count = 0;
for (const m of places) {
  const S = solids(m), tone = new Map(), list = old[m.id] ?? { t: [L.STAIN, 0xb8ad9a], w: [[], [], []] }, was = [], now = [];
  for (const form of [0, 1, 2]) {
    let T = shape(m, form, list, tone); const n = {}; for (const side of SIDES) n[side] = 0;
    if (!checking) for (let pass = 0; pass < 2; pass++) { let more = 0; for (const s of S.filter(wide)) for (const side of SIDES) { const r = look(T, s, side, S, m.size); if (!pass) n[side] += r.open; if (r.open < 1 || !r.walls.length) continue; const more1 = [...T, ...r.walls.flatMap(sheet)]; if (look(more1, s, side, S, m.size).open > r.open * .7) continue; T = more1; list.w[form].push(...r.walls); more += r.walls.length; } if (!more) break; }
    was.push(SIDES.map(k => Math.round(n[k])).join(' ')); const e = SIDES.map(side => Math.round(S.filter(wide).reduce((a, s) => a + look(T, s, side, S, m.size).open, 0))); now.push(e.join(' ')); left += e[0] + e[1] + e[2];
  }
  const size = shape(m, 2, list).length; if (size > 400) console.log('TOO MANY', m.id, 'far form:', size, 'triangles, the limit is 400');
  const n = list.w.map(w => w.length); count += n[0] + n[1] + n[2]; if (tone.size && !checking) { const [k, c] = [...tone].sort((a, b) => b[1] - a[1])[0][0].split(' ').map(Number); list.t = [k === L.BRICK ? k : L.STAIN, c]; }
  if (n[0] + n[1] + n[2]) all[m.id] = list; if (n[0] + n[1] + n[2] || checking) console.log(m.id.padEnd(20), checking ? '' : 'open before (back left right, m2):', checking ? '' : was.join(' | '), ' still open:', now.join(' | '), ' walls:', n.join(' '));
}
console.log(`${places.length} places, ${Object.keys(all).length} with plain walls, ${count} walls, still open ${left} m2`);
if (!checking && !only) writeFileSync(file, `// Written by tools/landmark_backs.mjs: plain walls that close the backs and sides of the modelled places.\n// t = kind and colour of the wall. w = the walls of the near and middle form, more for the middle form, those of the far form: [u, d, u, d, from, to] in metres\nexport default {\n${Object.entries(all).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
