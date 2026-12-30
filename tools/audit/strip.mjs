// The plants in the middle of Murree Road (src/models/strip.js): every corner of every leaf against the lanes, the Metro piers and
// stairs, the lamps, the flower tubs and the deck above. Also counts them.   node tools/audit/strip.mjs [--from=0 --to=9400] [--show]
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildRoute } from '../../src/core/route.js'
import { Net } from '../../src/core/ground/net.js'
import { buildChunk } from '../../src/core/ground/build.js'
import { readTerrain } from '../terrain.mjs'
import { PLANTS } from '../../src/city/foliage.js'
import { allTrees } from '../../src/city/tree-shapes.js'
import { SPECIES } from '../../src/city/sizes.js'
const root = new URL('../../', import.meta.url), load = n => JSON.parse(readFileSync(new URL('public/map/' + n + '.json', root)))
const opt = (k, d) => +(process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1] ?? d), show = process.argv.includes('--show')
const route = buildRoute(load('route')), metro = load('metro'), net = new Net(route, readTerrain(root.pathname), metro), chunks = new Map(load('index').chunks.map(id => [id, load('chunks/' + id)]))
for (const [id, c] of chunks) net.addChunk(id, c.roads)
const ids = new Set(); for (let s = opt('from', 0); s < opt('to', 9460); s += 2) { const { x, z } = route.north.at(s); ids.add(Math.floor(x / 256) + '_' + Math.floor(z / 256)) }
const shapes = allTrees().slice(SPECIES.length).map(forms => forms.map(([near]) => near.pos ?? near.position ?? near.p))
assert(shapes.length === PLANTS.length && shapes[0][0]?.length > 30, 'no shapes: ' + Object.keys(allTrees()[SPECIES.length][0][0]))
const inside = (poly, x, z) => { let k = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) k = !k } return k }
const zones = metro.zones.filter(z => z.kind === 'pier' || z.kind === 'stairs' || z.kind === 'landing'), faults = new Map(), note = (what, s, i, deep) => { const k = what + ' ' + i, f = faults.get(k); if (!f || deep > f.deep) faults.set(k, { what, s, deep }) }
let plants = 0, corners = 0; const kinds = {}
for (const id of ids) {
  const [a, b] = id.split('_').map(Number), near = []; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const c = chunks.get(i + '_' + j); if (c) near.push(c) }
  const { slots } = buildChunk(id, net, near, route), G = slots.green
  for (let i = 0; i < G.length; i += 9) {
    const [kind, X, Y, Z, w, h, t, turn, tone] = G.slice(i, i + 9), forms = shapes[kind], P = forms[(tone * 997 | 0) % forms.length], c = Math.cos(turn), e = Math.sin(turn), s = Math.round(route.north.nearest(X, Z).s), key = id + '.' + i; plants++; kinds[PLANTS[kind]] = (kinds[PLANTS[kind]] ?? 0) + 1
    const close = zones.filter(({ poly }) => poly.some(([x, z]) => Math.hypot(x - X, z - Z) < 14)), deck = net.metroNear(X, Z)
    const posts = [['lamp', slots.lamp, .16], ['tub', slots.planter, .5]].flatMap(([k, a, r]) => { const o = []; for (let j = 0; j < a.length; j += 5) if (Math.hypot(a[j] - X, a[j + 2] - Z) < 4) o.push([k, a[j], a[j + 2], r]); return o })
    for (let j = 0; j < P.length; j += 3) {
      corners++; const x = X + c * w * P[j] + e * t * P[j + 2], z = Z - e * w * P[j] + c * t * P[j + 2], y = Y + h * P[j + 1], q = net.near(x, z)
      if (q && q.e < 0) note('lane', s, key, -q.e)
      for (const o of close) if ((o.kind !== 'landing' || y > Y + 2.4) && inside(o.poly, x, z)) note(o.kind, s, key, 1)
      for (const [k, u, v, r] of posts) if (Math.hypot(u - x, v - z) < r) note(k, s, key, 1)
      if (deck.d < 5 && y > deck.y - 1.9) note('deck', s, key, 1)
    }
  }
}
const list = [...faults.values()].sort((a, b) => a.s - b.s), sum = {}; for (const f of list) sum[f.what] = (sum[f.what] ?? 0) + 1
console.log(plants, 'plants,', corners, 'leaf corners', JSON.stringify(kinds)); console.log(list.length ? 'faults ' + JSON.stringify(sum) : 'nothing touches a lane, a pier, stairs, a lamp, a tub or the deck')
if (show) console.log(list.slice(0, 60).map(f => `${f.what} ${f.s} ${f.deep.toFixed(2)}`).join(' | ')); process.exitCode = list.length ? 1 : 0
