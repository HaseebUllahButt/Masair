// Long lists of the map (route.json, metro.json) as small files: every column alone, in whole steps, each number as the
// change from the numbers before it, low bytes first. That packs six times better than the text and gives the same
// numbers. The build writes the small files from the JSON (vite.config.js), so they can never be old. Dev uses the JSON.
export const FORMAT = 'v1', SMALL = ['route', 'metro', 'town/index'];
const MARK = '#', LONG = 40; // shorter lists stay as they are

/** how many steps make one unit. A few odd numbers (one in fifty) may stand beside the list as they are */
function scale(l) { if (!l.every(x => typeof x === 'number')) return null; for (const k of [1, 10, 100, 1000, 1e4, 1e5]) { const odd = {}; let n = 0; l.forEach((x, i) => { if (!(Math.abs(x * k) < 5e8 && Object.is(Math.round(x * k) / k, x))) { odd[i] = x; n++; } }); if (n * 50 <= l.length) return n ? { k, odd } : { k }; } return null; }
/** columns of a list: numbers, words, or lists of points that have their own list. null = not that kind of list */
function column(l, put) {
  if (typeof l[0] === 'string') { const words = [...new Set(l)]; return words.length < 200 ? { words, ...put(l.map(w => words.indexOf(w)), 1) } : null; }
  if (Array.isArray(l[0])) { if (!l.every(p => Array.isArray(p) && p.length < 200)) return null; const inner = table(l.flat(), put), n = column(l.map(p => p.length), put); return inner && n && { n, inner }; }
  const s = scale(l); return s ? { ...s, ...put(l.map(x => Math.round(x * s.k)), 3) } : null;
}
// Town rows also contain flags, optional joins and short lists of cell names.
// The normal dictionary reader can return these values unchanged.
function townColumn(values, put) {
  const ids = new Map(), words = [], indices = [];
  for (const value of values) {
    const key = JSON.stringify(value);
    if (!ids.has(key)) { ids.set(key, words.length); words.push(value); }
    indices.push(ids.get(key));
  }
  return { words, ...put(indices, 2) };
}
function table(l, put, town = false, cells) {
  const a = l[0]; if (typeof a !== 'object') return null; const keys = Array.isArray(a) ? null : Object.keys(a), names = keys ?? a.map((_, i) => i), same = r => r && typeof r === 'object' && Object.keys(r).length === names.length && names.every(n => n in r);
  if (!l.every(same)) return null; const cols = names.map(n => {
    const values = l.map(r => r[n]);
    // Street sections share the cell names already stored at the top of the map.
    // Store the length of each list and the successive positions in that table.
    if (cells && values.every(Array.isArray)) {
      const ids = new Map(cells.map((name, i) => [name, i]));
      const refs = values.flat().map(name => ids.get(name));
      if (refs.every(Number.isInteger)) return { cells: put(values.map(v => v.length), 1), ...put(refs, 2) };
    }
    // Large way numbers can exceed the range of a second difference.
    if (town && values.some(v => typeof v === 'string' || typeof v === 'boolean' || typeof v === 'object' || typeof v === 'number' && Math.abs(v) >= 5e8)) return townColumn(values, put);
    return column(values, put);
  }); return cols.every(Boolean) ? { rows: l.length, keys, cols } : null;
}
export function pack(value) {
  const parts = []; let at = 0;
  const put = (l, orders) => { // the order of steps with the smallest numbers: none, from the last one, from the slope of the last two
    let best; for (let o = 0; o < orders; o++) { let a = 0, b = 0, sum = 0; const e = l.map(v => { const d = o === 0 ? v : o === 1 ? v - a : v - 2 * a + b; b = a; a = v; const z = (d << 1 ^ d >> 31) >>> 0; sum += Math.log2(z + 1); return z; }); if (!best || sum < best.sum) best = { o, e, sum }; }
    const { o, e } = best, most = e.reduce((a, b) => Math.max(a, b), 0), w = most > 0xffffff ? 4 : most > 0xffff ? 3 : most > 255 ? 2 : 1, out = new Uint8Array(w * e.length); for (let k = 0; k < w; k++) for (let i = 0; i < e.length; i++) out[k * e.length + i] = e[i] >>> 8 * k;
    parts.push(out); const from = at; at += out.length; return { at: from, o, w, rows: l.length };
  };
  const walk = v => { if (!v || typeof v !== 'object') return v; if (Array.isArray(v) && v.length >= LONG) { const n = parts.length, was = at, t = table(v, put, v === value.nodes || v === value.edges, v === value.edges && Array.isArray(value.cells) && value.cells); if (t) return { [MARK]: t }; parts.length = n; at = was; } return Array.isArray(v) ? v.map(walk) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])); };
  const head = new TextEncoder().encode(JSON.stringify(walk(value))), out = new Uint8Array(4 + head.length + at); new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4); let p = 4 + head.length; for (const b of parts) { out.set(b, p); p += b.length; } return out;
}
export function unpack(buffer) {
  const all = new Uint8Array(buffer), n = new DataView(all.buffer, all.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n))), base = 4 + n;
  const numbers = c => { const { o, w, rows, k = 1, odd } = c, at = base + c.at, out = new Array(rows); let a = 0, b = 0; for (let i = 0; i < rows; i++) { let z = 0; for (let j = 0; j < w; j++) z |= all[at + j * rows + i] << 8 * j; const d = z >>> 1 ^ -(z & 1), v = o === 0 ? d : o === 1 ? d + a : d + 2 * a - b; b = a; a = v; out[i] = v / k; } for (const i in odd) out[i] = odd[i]; return out; };
  const list = c => {
    if (c.cells) {
      const names = numbers(c).map(i => head.cells[i]);
      let p = 0;
      return numbers(c.cells).map(n => names.slice(p, p += n));
    }
    if (c.words) return numbers(c).map(i => c.words[i]); if (c.inner) { const t = rows(c.inner); let p = 0; return numbers(c.n).map(n => t.slice(p, p += n)); } return numbers(c);
  };
  const rows = t => { const cols = t.cols.map(list), out = new Array(t.rows); for (let i = 0; i < t.rows; i++) if (t.keys) { const r = out[i] = {}; for (let j = 0; j < cols.length; j++) r[t.keys[j]] = cols[j][i]; } else out[i] = cols.map(c => c[i]); return out; };
  const walk = v => { if (!v || typeof v !== 'object') return v; if (v[MARK]) return rows(v[MARK]); if (Array.isArray(v)) return v.map(walk); for (const k in v) v[k] = walk(v[k]); return v; };
  return walk(head);
}

/** hills.bin: two counts, corners as x y z in steps of 2 m, then the corners of each facet */
export function hillLists(buf) {
  const [n, m] = new Uint32Array(buf, 0, 2), raw = new Int16Array(buf, 8, n * 3), at = 8 + n * 6 + (n % 2 ? 2 : 0); return { pos: Float32Array.from(raw, v => v * 2), index: new Uint16Array(buf.slice(at, at + m * 2)) };
}
export function packHills(buf) {
  const { pos, index } = hillLists(buf), xyz = [], facets = []; for (let i = 0; i < pos.length; i += 3) xyz.push([pos[i] / 2, pos[i + 1] / 2, pos[i + 2] / 2]); for (let i = 0; i < index.length; i += 3) facets.push([index[i], index[i + 1] - index[i], index[i + 2] - index[i]]); return pack({ xyz, facets });
}
