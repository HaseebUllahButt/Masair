// Is the shadow of the simple shapes (src/models/cd70shade.js) the shadow of the real bike and rider? No browser: both are laid over each
// other as the sun and the moon see them, in a straight ride, a curve, a wheelie and with the parts of a fall in many ways.
//   node tools/models/shade_check.mjs [--pictures=folder]
import { mkdirSync, writeFileSync } from 'node:fs';
import * as T from 'three';
const R = new URL('../../', import.meta.url).pathname, arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const [{ buildBike }, { heroShapes }, { sunDir, moonDir }] = await Promise.all(['src/ride/bike.js', 'src/models/cd70shapes.js', 'src/look/palette.js'].map((f) => import(R + f)));
const ctx = { quality: { mirrors: false }, dynamicLayer: 2, shadowLayer: 3, scene: new T.Scene(), sunRig: {} }, shapes = heroShapes(), bike = buildBike(ctx, { shapes, pictures: { map: null, still: null } }); ctx.scene.add(bike.root); bike.setMode('fp');
const count = (test) => { let n = 0, d = 0; bike.root.traverse((o) => { if (o.isMesh && test(o)) { n += o.geometry.index.count / 3; d++; } }); return `${n} triangles in ${d} draws`; }, casts = (o) => /^shade_/.test(o.name), was = (o) => /^(wheel_front|wheel_rear|frame|bars|suit|gloves)$/.test(o.name);
console.log('shadow before:', count(was), '| now:', count(casts)); const now = {}; bike.root.traverse((o) => { if (casts(o)) now[o.name] = o.geometry.index.count / 3; }); console.log(now);
const base = { px: 0, py: 0, pz: 0, yaw: -Math.PI / 2, pitch: 0, tip: 0, dive: 0, lean: 0, bump: 0, heave: 0, wheel: 0, bars: 0, foot: 0, fork: 0, forkz: 0, v: 10, t: 5, throttle: 0.3, brake: 0, clutch: 0 };
const POSES = { straight: {}, 'curve left': { lean: -0.5, bars: -0.1 }, 'curve right': { lean: 0.5, bars: 0.1 }, 'full steer': { bars: 0.49, foot: 1, v: 1 }, wheelie: { tip: 0.52 }, braking: { fork: 1, dive: 0.03, brake: 1 } };
const v = new T.Vector3();
/** all points of the chosen things in the world */
function points(test) {
  const out = []; ctx.scene.updateMatrixWorld(true); ctx.scene.traverse((o) => { if (!o.isMesh || !test(o)) return; const g = o.geometry, p = g.attributes.position, b = g.attributes.uv, all = new Float32Array(p.count * 3);
    if (o.isSkinnedMesh) o.skeleton.update(); const M = (k) => new T.Matrix4().fromArray(o.skeleton.boneMatrices, k * 16), Ms = o.isSkinnedMesh ? o.skeleton.bones.map((_, k) => M(k)) : null, a = new T.Vector3(), c = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (Ms) { const two = b.getX(i), much = b.getY(i); a.copy(v).applyMatrix4(Ms[two % 64]).multiplyScalar(much); c.copy(v).applyMatrix4(Ms[Math.floor(two / 64)]).multiplyScalar(1 - much); v.copy(a).add(c); } else v.applyMatrix4(o.matrixWorld); v.toArray(all, i * 3); } // the shader reads the two joints in the same way (look/solid.js)
    out.push([all, g.index.array]); }); return out;
}
const N = 640, CELL = 0.00625; // 4 m by 4 m, in pieces of 6 mm
function shadow(list, dir) {
  const side = new T.Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(side), M = new Uint8Array(N * N), mid = new T.Vector3(0, 0.9, 0);
  for (const [P, I] of list) for (let i = 0; i < I.length; i += 3) {
    const q = [0, 1, 2].map((k) => { const o = I[i + k] * 3, x = P[o] - mid.x, y = P[o + 1] - mid.y, z = P[o + 2] - mid.z; return [(x * side.x + y * side.y + z * side.z) / CELL + N / 2, N / 2 - (x * up.x + y * up.y + z * up.z) / CELL]; }), [a, b, c] = q, ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-9) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(N - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(N - 1, Math.max(a[0], b[0], c[0])); x++) { const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / ar, w = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / ar; if (u >= 0 && w >= 0 && u + w <= 1) M[y * N + x] = 1; }
  } return M;
}
/** as the game shows it: pieces of 4 cm, softened over two of them */
function soft(M) { const S = 6, n = Math.floor(N / S), A = new Float32Array(n * n), B = new Float32Array(n * n); for (let y = 0; y < n * S; y++) for (let x = 0; x < n * S; x++) A[Math.floor(y / S) * n + Math.floor(x / S)] += M[y * N + x] / (S * S); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += A[(y + j) * n + x + i]; B[y * n + x] = s / 9; } return B; }
let worst = 0, bad = 0; const sums = { before: 0, now: 0, missing: 0, extra: 0 }; if (arg.pictures) mkdirSync(arg.pictures, { recursive: true });
function look(name, dir) {
  const A = shadow(points(was), dir), B = shadow(points(casts), dir), a = soft(A), b = soft(B); let n = 0, m = 0, miss = 0, more = 0, most = 0, dim = 0; for (let i = 0; i < A.length; i++) { n += A[i]; m += B[i]; if (A[i] && !B[i]) miss++; if (B[i] && !A[i]) more++; } for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); most = Math.max(most, d); dim += d; }
  sums.before += n; sums.now += m; sums.missing += miss; sums.extra += more; worst = Math.max(worst, most); if (most > 0.5) bad++;
  const pct = (x) => (x / n * 100).toFixed(1) + ' %'; if (!arg.quiet) console.log(name.padEnd(28), 'size', (m / n * 100).toFixed(1) + ' %', 'missing', pct(miss), 'extra', pct(more), 'biggest soft step', most.toFixed(2));
  if (arg.pictures) { const I = Buffer.alloc(N * N * 3); for (let i = 0; i < N * N; i++) { const c = A[i] ? (B[i] ? [90, 90, 90] : [230, 40, 30]) : B[i] ? [30, 160, 60] : [245, 245, 245]; I.set(c, i * 3); } writeFileSync(`${arg.pictures}/${name.replace(/\W+/g, '_')}.ppm`, Buffer.concat([Buffer.from(`P6 ${N} ${N} 255\n`), I])); }
}
for (const [name, p] of Object.entries(POSES)) for (const [l, d] of [['sun', sunDir], ['moon', moonDir]]) for (const turn of name === 'straight' ? [0, 45, 90, 135, 180, 270] : [30, 200]) { const s = { ...base, ...p }; bike.pose(s, turn * Math.PI / 180, 0, 1); look(`${name} ${l} ${turn}`, d); }
// in a fall bike and rider lie in any way: light from all sides, and arms and legs somewhere
bike.loosen(true); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 8; k++) { for (const b of bike.bones) { b.quaternion.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, 3).normalize(); } bike.root.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); bike.sleeves(null); look(`fall ${k}`, k % 2 ? sunDir : moonDir); }
const pct = (x) => (x / sums.before * 100).toFixed(1) + ' %'; console.log(`all: size ${pct(sums.now)}, missing ${pct(sums.missing)}, extra ${pct(sums.extra)}, biggest soft step ${worst.toFixed(2)}`); process.exitCode = bad ? 1 : 0; console.log(bad ? `${bad} views differ too much` : 'the shadows match');
