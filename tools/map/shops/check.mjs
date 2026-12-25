// Validate the field notes and reproduce the smaller file loaded by the ride.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { Path } from '../../../src/core/route.js'

const file = name => new URL(name, import.meta.url)
const read = name => JSON.parse(readFileSync(file(name)))
const { done, shops } = read('shops.json')
const game = '../../../public/map/shops.json'
const { lines } = read('../../../public/map/route.json')
const road = dir => new Path(lines.find(l => l.dir === dir).pts)
const north = road('north'), south = road('south')
const ids = new Set(), pins = new Set(), seen = []
const counts = Array.from({ length: 11 }, () => ({ left: 0, right: 0, sure: 0 }))
const round = v => Math.round(v * 10) / 10
const key = v => v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\d]/gu, '')
const colour = v => /^#[0-9a-f]{6}$/.test(v)
const bearings = { E: 90, SE: 135, W: 270, NW: 315 }
const packed = []
let last
assert.deepEqual(done, [[0, 10336]], 'Check both sides of the whole Saddar to Faizabad ride')
assert(shops.length, 'Empty shop list')

for (const row of shops) {
  const { id, name, ur, lat, lon, x, z, side, s, kind, front, floor, w, bg, fg, c2, source, confidence, urSource } = row
  const check = (ok, issue) => assert(ok, `${name} (${id}, ${s} m) ${issue}`)
  check(id && !ids.has(id), 'duplicate id')
  ids.add(id)
  check(/[a-z]/i.test(name) && /[\u0621-\u063a\u0641-\u064a\u0679-\u06d3]/.test(ur) &&
    !/\p{Nd}{7}/u.test((name + ur).replace(/[\s()+-]/g, '')), 'lettering')
  check(['own','osm','map','photo'].includes(urSource), 'Urdu source')
  check(['sure','likely'].includes(confidence) && source.length &&
    source.every(link => new URL(link).protocol === 'https:') && Number.isFinite(Date.parse(row.seen)), 'source')
  for (const link of source.filter(link => link.includes('openstreetmap.org/'))) {
    check(!pins.has(link), 'duplicate map feature')
    pins.add(link)
  }
  check(confidence !== 'sure' || new Set(source.map(link => new URL(link).hostname)).size > 1, 'needs a second source')
  check(['osm','photo estimate','map estimate'].includes(row.position), 'position source')
  check(row.position !== 'photo estimate' || row.imageDate, 'missing photo date')
  check(row.big === undefined || row.big === true, 'large sign flag')
  check(kind && ['shutter','glass','stall','arcade','plaza'].includes(front), 'front')
  check((floor === null || Number.isInteger(floor)) && (w === undefined || w > 0), 'size')
  check(colour(bg) && colour(fg) && bg !== fg && (!c2 || colour(c2)), 'colours')
  check(round((lon - 73.065) * 111320 * Math.cos(33.6 * Math.PI / 180)) === x &&
    round((33.6 - lat) * 110574) === z, 'coordinates')
  const nearest = north.nearest(x, z, 0, 10336)
  const p = north.at(nearest.s), q = south.at(south.nearest(x, z).s)
  const offset = (x - p.x) * p.rx + (z - p.z) * p.rz
  check(s === nearest.s && done.some(([a,b]) => s >= a && s <= b), 'distance')
  check(side === (offset < 0 ? 'left' : 'right'), 'side')
  // Check the outer edge on each carriageway. Pins can sit at the kerb.
  const gap = side === 'left' ? -offset - p.w/2 : (x - q.x) * -q.rx + (z - q.z) * -q.rz - q.w/2
  check(gap >= 0 && gap < 65, 'outside frontage band: ' + gap.toFixed(1))
  // The recorded direction is a block estimate. Test it against the nearer lane.
  const lane = side === 'left' ? p : q
  const bearing = bearings[row.faces] * Math.PI / 180
  const toward = (lane.x - x) * Math.sin(bearing) - (lane.z - z) * Math.cos(bearing)
  check(toward >= Math.SQRT1_2 * Math.hypot(lane.x - x, lane.z - z), 'faces away from road')
  check(!row.address || /murree?|مری/i.test(row.address), 'side street')
  check(!last || side > last.side || (side === last.side && s >= last.s), 'order')
  check(!seen.some(a => (a.side === side && Math.abs(a.s - s) < 150 &&
    (key(a.name) === key(name) || key(a.ur) === key(ur))) || (a.x === x && a.z === z && a.floor === floor)), 'duplicate')
  last = row
  seen.push(row)
  const count = counts[Math.floor(s / 1000)]
  count[side]++
  if (confidence === 'sure') count.sure++
  packed.push({ id, name, ur, kind, x, z, s, side, big: row.big, floor: floor ?? 0, w, bg, fg, c2, front, sure: confidence === 'sure' })
}
assert.equal(shops.filter(shop => shop.big).length, 30, 'large signs')
const data = JSON.stringify({ done, shops: packed })
if (process.argv.includes('--write')) writeFileSync(file(game), data + '\n')
assert.deepEqual(read(game), JSON.parse(data), 'Run node tools/map/shops/check.mjs --write')
console.table(counts)
console.log(shops.length, 'signs,', Buffer.byteLength(data), 'bytes')
