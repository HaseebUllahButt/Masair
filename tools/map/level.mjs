// The lanes to Pindi are level beside the lanes to the lake from north 10150 to 10650. The map calls only a short piece a bridge,
// where a small loop road passes below; street pictures of April 2026 (north 10250, 10440, 10500, 10560) show both sides level.
// The loop road now ends at each carriageway. Run once after tools/map/lake/join.py: node tools/map/level.mjs
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { buildRoute } from '../../src/core/route.js';

const file = new URL('../../public/map/route.json', import.meta.url), text = read(file, 'utf8'), data = JSON.parse(text);
const { north, south } = buildRoute(JSON.parse(text)), line = data.lines.find(l => l.dir === 'south');
const FROM = 10110, TO = 10700, r2 = v => Math.round(v * 100) / 100, smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
// how much higher the lanes to Pindi are than the others, at each end of the stretch
const rise = s => { const p = north.at(s); return south.at(south.nearest(p.x, p.z).s).y - p.y; }, a = rise(FROM), b = rise(TO); let n = 0;
for (const p of line.pts) {
  const q = north.nearest(p[0], p[2]); if (q.d > 40 || q.s < FROM || q.s > TO) continue;
  p[1] = r2(north.at(q.s).y + a + (b - a) * smooth((q.s - FROM) / (TO - FROM))); if (p[5] === 'bridge') p[5] = 'road'; n++;
}
write(file, JSON.stringify(data) + (text.endsWith('\n') ? '\n' : ''));

const flat = buildRoute(JSON.parse(JSON.stringify(data))).south, chunk = name => new URL(`../../public/map/chunks/${name}.json`, import.meta.url);
const edit = (name, id, change) => { const t = read(chunk(name), 'utf8'), c = JSON.parse(t), w = c.roads.find(w => w.id === id); change(w); write(chunk(name), JSON.stringify(c) + (t.endsWith('\n') ? '\n' : '')); };
// the loop road: from the middle strip on it is left out
edit('10_-33', '1218312647-1', w => { const i = w.pts.findIndex(p => p[0] < 2740); if (i > 0) { const [x, , z] = w.pts[i]; const q = north.nearest(x, z), m = north.at(q.s), k = 4.4 / q.d; w.pts = [[r2(m.x + (x - m.x) * k), r2(m.y), r2(m.z + (z - m.z) * k)], ...w.pts.slice(i)]; } });
// the slip road that climbed to the bridge
edit('11_-34', 'lake-1218312646-1', w => { const e = w.pts.at(-1), y0 = w.pts[0][1], y1 = flat.at(flat.nearest(e[0], e[2]).s).y; w.pts.forEach((p, i) => { p[1] = r2(y0 + (y1 - y0) * i / (w.pts.length - 1)); }); });
console.log(`${n} points level`);
