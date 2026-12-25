// The blue road sign on the island where a second way leaves the main road (core/route.js, ways). The northbound one is drawn after
// a street picture of August 2026: one pole, two boards with arrows down to the left, two with arrows up to the right.
// The words of the other three are a guess. Pictures: ../.pindi-data/ref/below/sources.md
import * as THREE from 'three';
const SIGNS = {
  'chandni-n': [[['Commercial Market', 'کمرشل مارکیٹ'], ['Rawal Road', 'راول روڈ']], [['Murree', 'مری'], ['Islamabad', 'اسلام آباد']]],
  'sixth-n': [[['Sixth Road', 'سکستھ روڈ'], ['Satellite Town', 'سیٹلائٹ ٹاؤن']], [['Murree', 'مری'], ['Islamabad', 'اسلام آباد']]],
  'sixth-s': [[['Sixth Road', 'سکستھ روڈ'], ['Satellite Town', 'سیٹلائٹ ٹاؤن']], [['Chandni Chowk', 'چاندنی چوک'], ['Saddar', 'صدر']]],
  'chandni-s': [[['Commercial Market', 'کمرشل مارکیٹ'], ['Rawal Road', 'راول روڈ']], [['Liaquat Bagh', 'لیاقت باغ'], ['Saddar', 'صدر']]],
};
const AFTER = 9, LOW = 5.3, W = 2.5, H = 1.0, SEEN = 420, ROW = 124; // metres behind the nose of the island; lower edge of the boards; size of one board

function paint(ids) {
  const cv = document.createElement('canvas'), h = ROW, w = 512; cv.width = 1024; cv.height = THREE.MathUtils.ceilPowerOfTwo(ids.length * 2 * h + 32); const g = cv.getContext('2d'); g.fillStyle = '#8d9395'; g.fillRect(0, 0, cv.width, cv.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  ids.forEach((id, k) => SIGNS[id].forEach((col, c) => col.forEach(([en, ur], r) => {
    const x = c * w, y = (k * 2 + r) * h; g.fillStyle = '#17417f'; g.fillRect(x, y, w, h); g.strokeStyle = g.fillStyle = '#eef2f4'; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    const ax = x + (c ? w - 58 : 58), ay = y + h / 2; g.save(); g.translate(ax, ay); g.rotate(c ? Math.PI / 4 : -Math.PI * .75); g.beginPath(); g.moveTo(0, -36); g.lineTo(21, -10); g.lineTo(7, -10); g.lineTo(7, 34); g.lineTo(-7, 34); g.lineTo(-7, -10); g.lineTo(-21, -10); g.closePath(); g.fill(); g.restore();
    const mid = x + (c ? 205 : w - 205), fit = (t, ty, size, fam) => { g.font = `600 ${size}px ${fam}`; const m = g.measureText(t).width; if (m > 340) g.font = `600 ${size * 340 / m}px ${fam}`; g.fillText(t, mid, ty); };
    fit(ur, y + 38, 42, '"Noto Nastaliq Urdu", "Noto Naskh Arabic", "Noto Sans Arabic", serif'); fit(en, y + 92, 40, '"Inter", "Segoe UI", "Noto Sans", sans-serif');
  })));
  ['#e8b41c', '#17171a', '#d8d8d2', '#c2261c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(40 + i * 40, cv.height - 30, 36, 28); });
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map;
}

export async function createForks(ctx, { route, ride }) {
  const ways = route.ways.filter(w => SIGNS[w.id]); if (!ways.length) return { update() {} };
  const map = paint(ways.map(w => w.id)), TH = map.image.height, mat = new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: .1, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 }), all = [];
  ways.forEach((way, k) => {
    const M = route[way.dir], p = M.at(way.nose[0] + AFTER, {}), n = way.path.nearest(p.x - p.rx * p.w / 2, p.z - p.rz * p.w / 2), q = way.path.at(n.s, {}), ax = q.x + q.rx * q.w / 2, az = q.z + q.rz * q.w / 2, bx = p.x - p.rx * p.w / 2, bz = p.z - p.rz * p.w / 2, x = (ax + bx) / 2, z = (az + bz) / 2, y = q.y + .18;
    const pos = [], nor = [], uv = [], idx = [], quad = (P, N, U) => { const i = pos.length / 3; for (let j = 0; j < 4; j++) { pos.push(...P[j]); nor.push(...N); uv.push(...U[j]); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }, grey = [.5, .5 / TH], plain = [grey, grey, grey, grey], top = LOW + 2 * H + .12;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = (i + 1) / 8 * Math.PI * 2, r0 = .14, r1 = .1, m = (a + b) / 2; quad([[Math.cos(b) * r0, 0, Math.sin(b) * r0], [Math.cos(a) * r0, 0, Math.sin(a) * r0], [Math.cos(a) * r1, top, Math.sin(a) * r1], [Math.cos(b) * r1, top, Math.sin(b) * r1]], [Math.cos(m), 0, Math.sin(m)], plain); }
    for (const c of [0, 1]) for (const r of [0, 1]) { const x0 = c ? .16 : -.16 - W, x1 = x0 + W, y1 = LOW + (2 - r) * H - .02, y0 = y1 - H + .04, u0 = c / 2, u1 = u0 + .5, v1 = 1 - (k * 2 + r) * ROW / TH, v0 = v1 - ROW / TH; quad([[x0, y0, .13], [x1, y0, .13], [x1, y1, .13], [x0, y1, .13]], [0, 0, 1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); quad([[x1, y0, .1], [x0, y0, .1], [x0, y1, .1], [x1, y1, .1]], [0, 0, -1], plain); }
    for (const h of [LOW + .4, LOW + 1.6]) quad([[-W * .8, h - .04, .09], [W * .8, h - .04, .09], [W * .8, h + .04, .09], [-W * .8, h + .04, .09]], [0, 0, -1], plain);
    // the nose: a short block painted yellow and black, and a post with bright bands, so that the parting is seen from far
    const sw = i => { const u = (58 + i * 40) / 1024, v = 16 / TH; return [[u, v], [u, v], [u, v], [u, v]]; }, box = (cx, cz, hx, hz, y0, y1, c) => { const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * hx, cz + b * hz]); for (let i = 0; i < 4; i++) { const [a, b] = [A[i], A[(i + 1) % 4]], n = [b[1] - a[1], 0, a[0] - b[0]], l = Math.hypot(n[0], n[2]); quad([[b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]], [n[0] / l, 0, n[2] / l], sw(c)); } quad([[A[3][0], y1, A[3][1]], [A[2][0], y1, A[2][1]], [A[1][0], y1, A[1][1]], [A[0][0], y1, A[0][1]]], [0, 1, 0], sw(c)); };
    const b0 = M.at(way.nose[0] + 1.5, {}), bn = way.path.nearest(b0.x - b0.rx * b0.w / 2, b0.z - b0.rz * b0.w / 2), bq = way.path.at(bn.s, {}), nx = (b0.x - b0.rx * b0.w / 2 + bq.x + bq.rx * bq.w / 2) / 2 - x, nz = (b0.z - b0.rz * b0.w / 2 + bq.z + bq.rz * bq.w / 2) / 2 - z, lx = nx * p.rx + nz * p.rz, lz = -(nx * p.dx + nz * p.dz); // in the frame of the sign: x to the right, z towards the rider
    for (let i = 0; i < 6; i++) box(lx, lz - i * .45, .19, .225, -.1, .34, i % 2); for (const [y0, y1, c] of [[.34, .62, 1], [.62, .84, 0], [.84, 1.0, 2], [1.0, 1.16, 3], [1.16, 1.22, 1]]) box(lx, lz - .5, .07, .07, y0, y1, c);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const o = new THREE.Mesh(g, mat); o.name = 'fork sign'; o.position.set(x, y, z); o.rotation.y = Math.atan2(-p.dx, -p.dz); o.castShadow = o.receiveShadow = true; o.updateMatrixWorld(true); o.visible = false; ctx.scene.add(o); all.push(o);
  });
  let solid = false; return { update() { if (!solid && ctx.solids) { solid = true; for (const o of all) ctx.solids.add(o); } const p = ride.pos; for (const o of all) o.visible = Math.abs(o.position.x - p.x) + Math.abs(o.position.z - p.z) < SEEN; mat.emissiveIntensity = .16 * (ctx.time?.lamps ?? 0); } };
}
