// Paints the map: real roads as light lines on nothing (the dark ground is a colour behind it). A worker does this (map-worker.js), so the
// page only shows finished pictures. The data: tools/ui/roads.mjs.
const TAU = Math.PI * 2;
/** each kind of road: colour, width on the small map in pixels, and its real width in metres when the large map is near */
const ROADS = [['#f8e7c8', 4.4, 11], ['#cfc0aa', 3, 9], ['#b9aa97', 2.4, 6.5], ['#a2968a', 1.8, 4.5], ['#5f5966', 1, 3], ['#77707d', 1.4, 5.5]], ORDER = [4, 5, 3, 2, 1, 0];
const WATER = '#3d7391', GREEN = '#41603f', RAIL = '#e0483a', CREAM = '#f6e6cb', DARK = '#1a1620', FONT = '"Avenir Next", "Segoe UI", Inter, system-ui, sans-serif';
/** own small drawings, 16 x 16, for both maps. [colour of the disc, shape in cream] */
export const SIGNS = {
  metro: ['#c23a2f', 'M4.6 4.2h6.8q.9 0 .9.9v5.2q0 .9-.9.9H4.6q-.9 0-.9-.9V5.1q0-.9.9-.9zM5 5.5v2.6h6V5.5zM4.7 11.6h1.6v1.2H4.7zM9.7 11.6h1.6v1.2H9.7z'],
  mosque: ['#2f6b50', 'M3.4 12.4V8.8h.9q0-2.6 2.9-4.3V3.2h.9v1.3q2.9 1.7 2.9 4.3h.3V5.2l.6-1.3.6 1.3v7.2H8.8v-1.6a1.1 1.1 0 0 0-2.2 0v1.6z'],
  chowk: ['#4b4350', 'M8 5.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zm0 1.4a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zM7.4 2.6h1.2v1.8H7.4zM7.4 11.6h1.2v1.8H7.4zM2.6 7.4h1.8v1.2H2.6zM11.6 7.4h1.8v1.2h-1.8z'],
};
const open = l => { const o = new Float32Array(l.length); let x = 0, z = 0; for (let i = 0; i < l.length; i += 2) { o[i] = (x += l[i]) / 2; o[i + 1] = (z += l[i + 1]) / 2; } return o; };
const shape = l => { const p = open(l), b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return { p, b }; };

export class Painter {
  constructor(d) {
    this.names = d.names; this.roads = [[], [], [], [], [], []]; for (const [kind, , name, ...l] of d.roads) this.roads[kind].push({ ...shape(l), name });
    this.water = d.areas.water.map(shape); this.green = d.areas.green.map(shape); this.rail = shape(d.rail);
    this.places = d.places.map(([kind, x, z, name]) => ({ kind, x: x / 2, z: z / 2, name })); this.main = d.main.map(([n, ...l]) => ({ name: d.names[n], p: open(l) })); this.chowks = d.chowks.map(([x, z, name]) => ({ x: x / 2, z: z / 2, name }));
    const all = this.roads.flat(); this.box = [0, 1, 2, 3].map(i => (i < 2 ? Math.min : Math.max)(...all.map(r => r.b[i])));
  }
  /** what the page has to know itself */
  get facts() { return { main: this.main, box: this.box }; }
  /** x, z: the middle. k: pixels of the screen in a metre. w, h: pixels of the screen. dpr: dots in a pixel. large: with names and signs */
  paint(c, { x, z, k, w, h, dpr, large, thick = 1 }) {
    const s = k * dpr, x0 = x - w / 2 / k, z0 = z - h / 2 / k, x1 = x + w / 2 / k, z1 = z + h / 2 / k, seen = l => l.filter(({ b }) => b[0] < x1 && b[2] > x0 && b[1] < z1 && b[3] > z0);
    const trace = (list, shut) => { c.beginPath(); for (const { p } of list) { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); if (shut) c.closePath(); } };
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(s, 0, 0, s, -x0 * s, -z0 * s); c.lineJoin = c.lineCap = 'round';
    c.globalAlpha = large ? .75 : .8; c.fillStyle = GREEN; trace(seen(this.green), true); c.fill(); c.fillStyle = WATER; trace(seen(this.water), true); c.fill(); c.globalAlpha = 1;
    const thin = large ? Math.min(1, Math.max(.34, (k / .5) ** .6)) : thick;
    for (const i of ORDER) { if (i === 4 && k < .06) continue; const [colour, px, m] = ROADS[i]; c.strokeStyle = colour; c.lineWidth = Math.max(px * thin / k, large ? m * .8 : 0); trace(seen(this.roads[i])); c.stroke(); }
    c.strokeStyle = RAIL; c.lineWidth = 1.5 * Math.max(.7, thin) / k; trace([this.rail]); c.stroke();
    if (large) this.words(c, { x0, z0, k, w, h, dpr }, seen);
  }
  /** signs and names, never one over another */
  words(c, { x0, z0, k, w, h, dpr }, seen) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); const taken = [], free = l => l.every(([x, y, r]) => taken.every(t => Math.hypot(t[0] - x, t[1] - y) > t[2] + r)), at = (x, z) => [(x - x0) * k, (z - z0) * k];
    const write = (t, x, y, size, turn, colour) => { c.save(); c.translate(x, y); c.rotate(turn); c.font = `600 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = DARK; c.strokeText(t, 0, 0); c.fillStyle = colour; c.fillText(t, 0, 0); c.restore(); };
    /** circles along the words */
    const room = (t, x, y, size, turn) => { c.font = `600 ${size}px ${FONT}`; const long = c.measureText(t).width, n = Math.max(2, Math.ceil(long / size)), o = []; for (let i = 0; i <= n; i++) { const u = (i / n - .5) * long; o.push([x + Math.cos(turn) * u, y + Math.sin(turn) * u, size * .7]); } return o; };
    const r = k < .12 ? 6 : 9, here = this.places.map(p => [p, ...at(p.x, p.z)]).filter(([, x, y]) => x > -20 && y > -20 && x < w + 20 && y < h + 20);
    for (const [, x, y] of here) taken.push([x, y, r]);
    for (const [p, x, y] of here) { const [disc, path] = SIGNS[p.kind]; c.fillStyle = disc; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.save(); c.translate(x, y); c.scale(r / 8, r / 8); c.translate(-8, -8); c.fillStyle = CREAM; c.fill(new Path2D(path), 'evenodd'); c.restore(); }
    for (const [p, x, y] of here) if (p.name && k > .05) { const l = room(p.name, x, y + r + 9, 12, 0); if (free(l)) { taken.push(...l); write(p.name, x, y + r + 9, 12, 0, CREAM); } }
    if (k > .1) for (const p of this.chowks) { const [x, y] = at(p.x, p.z), l = room(p.name, x, y + 11, 11.5, 0); if (x < -20 || y < -20 || x > w + 20 || y > h + 20 || !free([[x, y, 3], ...l])) continue; taken.push([x, y, 3], ...l); c.fillStyle = DARK; c.beginPath(); c.arc(x, y, 4.2, 0, TAU); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); write(p.name, x, y + 11, 11.5, 0, '#ded0ba'); }
    // each street name once, on the straightest long part of it that is in the picture
    const best = new Map(); for (let kind = 0; kind < 6; kind++) { if ((kind === 2 || kind === 5) && k < .13 || (kind === 3 || kind === 4) && k < .4) continue; if (kind) for (const l of seen(this.roads[kind])) this.candidate(best, this.names[l.name], l.p, kind, at, w, h); else for (const m of this.main) this.candidate(best, m.name, m.p, 0, at, w, h); }
    for (const [name, b] of [...best].sort((a, b) => a[1].kind - b[1].kind || b[1].long - a[1].long)) {
      const size = b.kind ? 11.5 : 13; c.font = `600 ${size}px ${FONT}`; if (b.long < c.measureText(name).width * .55) continue; const l = room(name, b.x, b.y, size, b.turn); if (free(l)) { taken.push(...l); write(name, b.x, b.y, size, b.turn, b.kind > 3 ? '#a59da8' : b.kind ? '#ded0ba' : CREAM); }
    }
  }
  candidate(best, name, p, kind, at, w, h) {
    if (!name) return; for (let i = 2, from = 0; i < p.length; i += 2) {
      const [ax, ay] = at(p[from], p[from + 1]), [bx, by] = at(p[i], p[i + 1]), long = Math.hypot(bx - ax, by - ay), x = (ax + bx) / 2, y = (ay + by) / 2; if (long > 170 || i === p.length - 2) from = i;
      if (long < 24 || x < 40 || y < 30 || x > w - 40 || y > h - 60 || (best.get(name)?.long ?? 0) >= Math.min(170, long)) continue; let turn = Math.atan2(by - ay, bx - ax); if (Math.abs(turn) > Math.PI / 2) turn -= Math.sign(turn) * Math.PI;
      best.set(name, { x, y, turn, long: Math.min(170, long), kind });
    }
  }
}
/** The same desk for a worker and for a page without such workers. BIKE: where the bike stands in the height. SPARE: pixels that the picture of the roads is larger than needed */
export const BIKE = .66, AHEAD = 130, FAR = .58, SPARE = 90;
export async function desk(address) {
  const r = await fetch(address); if (!r.ok) throw Error('map ' + r.status); const P = new Painter(await r.json()), page = () => globalThis.OffscreenCanvas ? new OffscreenCanvas(8, 8) : document.createElement('canvas'), canvas = page(), c = canvas.getContext('2d'), sheet = page(), b = sheet.getContext('2d'), shapes = Object.fromEntries(Object.entries(SIGNS).map(([k, s]) => [k, new Path2D(s[1])]));
  let hole = null, h = null, S = null, has = null;
  return {
    facts: P.facts,
    /** the large map: a finished picture */
    async picture(v) { canvas.width = Math.round(v.w * v.dpr); canvas.height = Math.round(v.h * v.dpr); P.paint(c, v); return canvas.transferToImageBitmap?.() ?? createImageBitmap(canvas); },
    /** the small map: its canvas (once), its size in pixels, dots in a pixel, the size of a sign, how much thicker the roads are */
    fit(v) { if (v.hole) { hole = v.hole; h = hole.getContext('2d'); } S = { ...v, k: BIKE * v.h / AHEAD, size: Math.ceil(2 * (Math.hypot(v.w / 2, BIKE * v.h) / FAR + SPARE)) }; hole.width = Math.round(S.w * S.dpr); hole.height = Math.round(S.h * S.dpr); sheet.width = sheet.height = Math.round(S.size * S.dpr); has = null; },
    /** the bike at x, z, looks along a (0 is north, clockwise), all is zoom times smaller. The roads are painted anew only after some 60 m */
    turn(x, z, a, zoom) {
      const { w, h: H, dpr, k: k0, size, sign, thick } = S, k = k0 * zoom, s = Math.sin(a), co = Math.cos(a), my = H * BIKE;
      if (!has || Math.hypot(x - has.x, z - has.z) * k0 > SPARE * .62) { const on = has ? SPARE * .55 / k0 : 0; has = { x: x + s * on, z: z - co * on }; P.paint(b, { ...has, k: k0, w: size, h: size, dpr, thick }); }
      h.setTransform(dpr, 0, 0, dpr, 0, 0); h.clearRect(0, 0, w, H); h.translate(w / 2, my); h.rotate(-a); h.scale(zoom, zoom); h.drawImage(sheet, (has.x - x) * k0 - size / 2, (has.z - z) * k0 - size / 2, size, size);
      const disc = (px, py, r, colour) => { h.setTransform(dpr, 0, 0, dpr, px * dpr, py * dpr); h.fillStyle = colour; h.beginPath(); h.arc(0, 0, r, 0, TAU); h.fill(); };
      for (const p of P.places) { const u = (p.x - x) * k, v = (p.z - z) * k, px = w / 2 + u * co + v * s, py = my - u * s + v * co; if (px < -9 || py < -9 || px > w + 9 || py > H + 9) continue; disc(px, py, sign / 2, SIGNS[p.kind][0]); h.scale(sign / 16, sign / 16); h.translate(-8, -8); h.fillStyle = CREAM; h.fill(shapes[p.kind], 'evenodd'); }
      // N at the edge, where north is
      const nx = -s, ny = -co, t = Math.min(nx > 0 ? (w / 2 - 10) / nx : nx < 0 ? (w / 2 - 10) / -nx : 1e9, ny > 0 ? (H - my - 9) / ny : ny < 0 ? (my - 10) / -ny : 1e9);
      disc(w / 2 + nx * t, my + ny * t, 7 + thick, DARK); h.fillStyle = CREAM; h.font = `700 ${Math.round(7 + 4 * thick)}px ${FONT}`; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillText('N', 0, .5);
    },
  };
}
