// The map in the corner needs every road as a few numbers. This makes that one file from the map of the game, with each build and for each
// request to the dev server (vite.config.js). So a new road in public/map is on the small map without any change here.
//   node tools/ui/roads.mjs      prints what is in it and how large it is
// The file: { names, chowks: [[x, z, name]], roads: [[kind, half metres of width, name, ...line]], areas: { water, green }, rail, places: [[kind, x, z, name]], main: [[name, ...line]] }
// A line is x, z and then the steps, all in half metres. kind: 0 main road, 1 large, 2 street, 3 lane, 4 a real street that one can not ride, 5 a large one. Those come from tools/ui/streets.json.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const LARGE = /^(trunk|primary)/, STREET = /^(secondary|tertiary)/;
const MOSQUES = ['jamiaMasjid', 'motiMasjid', 'masjid6th', 'masjidAwaisia', 'marirMosque', 'faisalMosque'];

/** leaves out the points that change the line by less than d metres */
function thin(pts, d) {
  if (pts.length < 3) return pts; const keep = new Uint8Array(pts.length), todo = [[0, pts.length - 1]]; keep[0] = keep[pts.length - 1] = 1;
  while (todo.length) {
    const [a, b] = todo.pop(), [x, z] = pts[a], u = pts[b][0] - x, v = pts[b][1] - z, l = u * u + v * v; let far = d, at = 0;
    for (let i = a + 1; i < b; i++) { const p = pts[i][0] - x, q = pts[i][1] - z, t = l ? Math.max(0, Math.min(1, (p * u + q * v) / l)) : 0, o = Math.hypot(p - t * u, q - t * v); if (o > far) { far = o; at = i; } }
    if (at) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
export const line = (pts, d = .6) => { let x = 0, z = 0; return thin(pts, d).flatMap(p => { const a = Math.round(p[0] * 2), b = Math.round(p[1] * 2), o = [a - x, b - z]; x = a; z = b; return o; }); };
const flat = p => [p[0], p[2]], size = l => Math.abs(l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

export function roads(root = ROOT) {
  const map = join(root, 'public/map/'), J = f => JSON.parse(readFileSync(map + f, 'utf8')), names = [''], roads = [], ridden = new Set(), rode = new Set(), key = (x, z) => Math.round(x / 8) * 65536 + Math.round(z / 8);
  const mark = (set, x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) set.add(key(x + i * 8, z + j * 8)); };
  /** the parts of a line that lie beside none of the roads in the set */
  const rest = (pts, set) => { const all = pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q) return [p]; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 8) || 1; return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }), out = []; let part = null; all.forEach((p, i) => { if (set.has(key(...p))) { part?.push(p); part = null; } else { if (!part) out.push(part = i ? [all[i - 1]] : []); part.push(p); } }); return out.filter(l => l.length > 3); };
  const name = n => { n = (n ?? '').split(';')[0].trim(); if (n) n = n[0].toUpperCase() + n.slice(1); const i = names.indexOf(n); return i < 0 ? names.push(n) - 1 : i; };
  const add = (kind, width, n, pts) => { if (pts.length > 1) roads.push([kind, Math.round(width * 2), name(n), ...line(pts)]); };
  // the streets of the town and of Islamabad: their lines lie in the cells
  for (const part of ['town', 'isb']) {
    if (!existsSync(map + part + '/index.json')) continue; const index = J(part + '/index.json'), rows = new Map();
    for (const c of index.cells) for (const [id, from, list] of J(`${part}/${c}.json`).edges ?? []) { const r = rows.get(id) ?? rows.set(id, []).get(id); list.forEach((p, i) => { r[from + i] = [p[0] / 100, p[1] / 100]; mark(rode, p[0] / 100, p[1] / 100); }); }
    for (const e of index.edges) { const c = e[5]; ridden.add(String(Math.abs(e[15]))); add(LARGE.test(c) ? 1 : STREET.test(c) ? 2 : 3, e[6], e[3], (rows.get(e[0]) ?? []).filter(Boolean)); }
  }
  const route = J('route.json'), near = new Set();
  for (const l of route.lines) for (const p of l.pts) mark(near, p[0], p[2]);
  for (const w of route.ways ?? []) for (const p of w.pts) mark(near, p[0], p[2]);
  // all real streets round the game. One that the game has already is left out, but not the part of it where the game ends
  const open = JSON.parse(readFileSync(join(root, 'tools/ui/streets.json'), 'utf8')), known = new Set(), other = (id, large, n, pts) => { for (const l of ridden.has(id) ? rest(pts, rode) : large ? rest(pts, near) : [pts]) roads.push([large ? 5 : 4, large ? 14 : 7, name(n), ...line(l, 1)]); };
  for (const [id, large, n, ...l] of open.roads) { known.add(String(id)); let x = 0, z = 0; const pts = []; for (let i = 0; i < l.length; i += 2) pts.push([(x += l[i]) / 2, (z += l[i + 1]) / 2]); other(String(id), large, n, pts); }
  // the other real roads round the main road, and the areas, are cut into square pieces
  const water = [], green = [], big = [];
  for (const id of J('index.json').chunks) {
    const c = J(`chunks/${id}.json`);
    for (const r of c.roads) {
      const pts = r.pts.map(flat); if (/^(trunk|primary)$/.test(r.class)) big.push([r.name, pts]);
      const id = r.id.split('-')[0]; if (!known.has(id) && r.class !== 'raceway') other(id, LARGE.test(r.class) || STREET.test(r.class), r.name, pts); // beyond the edge of streets.json
    }
    for (const a of c.areas) if (a.kind === 'water') { if (a.name !== 'Rawal Lake') water.push(line(a.poly, 1)); } else if (/^(park|wood|forest|grass|cemetery)$/.test(a.kind) && size(a.poly) > 900) green.push(line(a.poly, 1.5));
  }
  for (const l of J('lake.json')) water.push(line(l, 1.5));
  // the main road last. Its name changes on the way to the lake: the nearest large road of the map tells it
  const main = []; for (const l of route.lines) {
    const step = 12; let part = null; for (let i = 0; i < l.pts.length; i += step) {
      const [x, , z] = l.pts[i]; let best = 40, n = null; for (const [m, pts] of big) for (const p of pts) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best) { best = d; n = m; } }
      if (z > -11900) n = 'Murree Road'; n = /[A-Za-z]/.test(n ?? '') ? n : part?.n ?? l.name; if (part && (part.n === n)) part.pts.push(flat(l.pts[i])); else { if (part) part.pts.push(flat(l.pts[i])); main.push(part = { n, pts: [flat(l.pts[i])] }); }
    }
    part.pts.push(flat(l.pts.at(-1))); add(0, 10.2, l.name, l.pts.map(flat));
  }
  for (const w of route.ways ?? []) add(0, w.pts[0][3], 'Murree Road', w.pts.map(flat));
  const metro = J('metro.json'), places = metro.stations.map(s => ['metro', s.x, s.z, s.name.replace(/Metro (Bus )?(Terminal|Station|Stop|station)( - )?/g, '').replace(/\s+/g, ' ').trim()]);
  // Landmarks: the place comes from the file that builds them. One that is taken out of the game goes from the map too
  let text = ''; (function read(d) { for (const f of readdirSync(d, { withFileTypes: true })) if (f.isDirectory()) read(join(d, f.name)); else if (/\.js$/.test(f.name) && !/draft/.test(f.name)) text += readFileSync(join(d, f.name), 'utf8') + '\n'; })(join(root, 'src/landmarks'));
  const N = '(-?[\\d.]+)', found = id => (new RegExp(`id: '${id}',\\s*at: \\{ x: ${N}, z: ${N}`).exec(text) ?? new RegExp(`landmark\\('${id}',\\s*${N},\\s*${N}`).exec(text) ?? new RegExp(`'${id}',\\s*(?:at: at\\(${N}, ${N}|\\{ x: ${N}, z: ${N})`).exec(text) ?? (id === 'masjidAwaisia' ? new RegExp(`MASJID = \\{ x: ${N}, z: ${N}`).exec(text) : null))?.slice(1).filter(v => v !== undefined).map(Number), left = [];
  for (const id of MOSQUES) { const p = found(id); if (p) places.push(['mosque', ...p, '']); else left.push(id); }
  const chowk = (x, z, n) => { if (!places.some(p => Math.hypot(p[1] - x, p[2] - z) < 30)) places.push(['chowk', x, z, n]); }; // a station right above it says enough
  for (const [, n, x, z] of readFileSync(join(root, 'src/ride/hud.js'), 'utf8').matchAll(/\[['"]([\w ]+ Chowk)['"], ['"][^'"]+['"], (-?[\d.]+), (-?[\d.]+)/g)) chowk(+x, +z, n);
  for (const [id, n] of [['fowaraPavilion', 'Fowara Chowk'], ['zeroPoint', 'Zero Point']]) { const p = found(id); if (p) chowk(...p, n); else left.push(id); }
  const bare = n => n.toLowerCase().replace(/[^a-z0-9]|[aeiou]/g, ''), chowks = open.chowks.filter(([x, z, n]) => !places.some(p => { const d = Math.hypot(p[1] - x, p[2] - z); return p[3] && (d < 60 || d < 400 && bare(p[3]) === bare(n)); })).map(([x, z, n]) => [x * 2, z * 2, n]);
  roads.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  return { left, data: { names, chowks, roads, areas: { water, green }, rail: line(metro.track.map(flat)), places: places.map(([k, x, z, n]) => [k, Math.round(x * 2), Math.round(z * 2), n && n[0].toUpperCase() + n.slice(1)]), main: main.map(m => [name(m.n), ...line(m.pts, 4)]) } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { data, left } = roads(), text = JSON.stringify(data); console.log(`${data.roads.length} roads, ${text.length} bytes, ${gzipSync(text).length} packed`); console.log('not found:', left.join(' ') || 'none');
  console.log(data.places.map(p => p.join(' ')).join('\n')); console.log('main road:', data.main.map(m => `${data.names[m[0]]} ${m[1] / 2}:${m[2] / 2}`).join(', '));
}
