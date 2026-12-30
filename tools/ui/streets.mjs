// All real streets and chowks of the open map round the game, for the map in the corner and the large one. Source: the OpenStreetMap extract of
// docs/MAP.md in ../.pindi-data/osm. It writes tools/ui/streets.json, and tools/ui/roads.mjs puts that on the map with each build. Run it only for a new extract:
//   node tools/ui/streets.mjs
// { roads: [[way, large, name, ...line]], chowks: [[x, z, name]] }   a line is x, z and then the steps, all in half metres. A name is the English one, if the map has it.
import { readFileSync, writeFileSync } from 'node:fs';
import { line } from './roads.mjs';
const J = f => JSON.parse(readFileSync(new URL(`../../../.pindi-data/osm/${f}.json`, import.meta.url), 'utf8')).elements, xz = p => [(p.lon - 73.065) * 111320 * Math.cos(33.6 * Math.PI / 180), (33.6 - p.lat) * 110574];
const name = t => (t['name:en'] ?? t.name ?? '').split(';')[0].trim().replace(/\s+/g, ' '), ways = J('roads');
const STREET = /^(trunk|primary|secondary|tertiary|residential|living_street|unclassified|pedestrian|service)(_link)?$/, LARGE = /^(trunk|primary|secondary|tertiary)/, roads = [];
for (const { id, tags: t, geometry: g } of ways) if (STREET.test(t.highway) && !/parking_aisle|driveway/.test(t.service) && !(t.highway === 'service' && /^(no|private)$/.test(t.access)) && g?.length > 1) roads.push([id, +LARGE.test(t.highway), name(t), ...line(g.map(xz), 1)]);
// a chowk is a point or a roundabout with that word in its name, never a shop, a stop or an office beside it. One name stands once
const bare = n => n.toLowerCase().replace(/[^a-z0-9]|[aeiou]/g, ''), chowks = [], all = [...J('poi').filter(e => e.type === 'node'), ...ways.filter(e => e.tags.junction === 'roundabout')];
const found = all.filter(({ tags: t = {} }) => /\b(chowk|chock)\b|چوک/i.test(`${t.name} ${t['name:en']}`) && !['amenity', 'office', 'shop', 'public_transport', 'bus', 'building'].some(k => t[k]) && t.highway !== 'bus_stop').map(e => ({ n: name(e.tags), g: (e.geometry ?? [e]).map(xz) }));
for (const { n, g } of found.sort((a, b) => /[a-z]/i.test(b.n) - /[a-z]/i.test(a.n))) { const x = g.reduce((s, p) => s + p[0], 0) / g.length, z = g.reduce((s, p) => s + p[1], 0) / g.length; if (!chowks.some(c => { const d = Math.hypot(c[0] - x, c[1] - z); return d < 60 || d < 400 && bare(c[2]) === bare(n) || d < 250 && !/[a-z]/i.test(n); })) chowks.push([Math.round(x), Math.round(z), n[0].toUpperCase() + n.slice(1)]); }
writeFileSync(new URL('streets.json', import.meta.url), `{"roads":[\n${roads.map(r => JSON.stringify(r)).join(',\n')}\n],\n"chowks":${JSON.stringify(chowks)}}\n`);
console.log(`${roads.length} streets, ${new Set(roads.map(r => r[2])).size - 1} names, ${chowks.length} chowks:`, chowks.map(c => c[2]).join(', '));
