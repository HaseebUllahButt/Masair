// Do the legs stay inside the long shirt while walking? The same bending as BEND in people.js, for legs and skirt only.
//   node src/city/dev/clothes.mjs
import { body, KINDS, PART, STEP } from '../people.js';
const turn = (p, y, z, a) => { const c = Math.cos(a), s = Math.sin(a), q = p[1] - y, r = p[2] - z; return [p[0], y + q * c - r * s, z + q * s + r * c]; }, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let bad = 0;
for (const low of [false, true]) for (let k = 0; k < KINDS.length; k++) { if (KINDS[k] === 'youth' || KINDS[k] === 'boy') continue;
  const g = body(k, low), n = g.pos.length / 3, part = (i) => g.aux[i * 4 + 3], P = (i) => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]; const S = STEP[k]; let out = 0, all = 0, worst = 0, top = 0;
  for (let f = 0; f < 16; f++) { const t = f / 16 * 6.2832, s = Math.sin(t), c = Math.cos(t), hip = [-.43 * S * s - .05, .43 * S * s - .05], knee = [.1 + .85 * S * Math.max(0, c) ** 1.4, .1 + .85 * S * Math.max(0, -c) ** 1.4];
    const at = [], leg = []; for (let i = 0; i < n; i++) { let p = P(i); const q = part(i);
      if (q >= 1 && q <= 4) { const l = q === 1 || q === 3 ? 0 : 1; if (q > 2) p = turn(p, .485, .01, knee[l]); p = turn(p, .9, 0, hip[l]); leg.push(i); }
      else if (q === PART.skirt) { const w = g.aux[i * 4 + 2] / 255, d = sm(-.1, .1, p[0]), z = p[2]; const Z = [0, 1].map(l => { const ky = .9 - .415 * Math.cos(hip[l]); return p[1] > ky ? (p[1] - .9) * Math.tan(hip[l]) : -.415 * Math.sin(hip[l]) + (p[1] - ky) * Math.tan(Math.min(1, hip[l] + knee[l])); }), off = [.3 * sm(.03, .13, p[0]), .3 * sm(.03, .13, -p[0])], e = (Math.abs(p[0]) - .1) / .16, r = .128 * Math.sqrt(Math.max(0, 1 - e * e));
        const y = z + (Z[0] * (1 - d) + Z[1] * d) * .6 * w; p = [p[0], p[1], z >= 0 ? Math.max(y, (Math.max(Z[0] - off[0], Z[1] - off[1]) + r) * w) : Math.min(y, (Math.min(Z[0] + off[0], Z[1] + off[1]) - r) * w)]; } at[i] = p; }
    const T = []; for (let i = 0; i < g.idx.length; i += 3) if (part(g.idx[i]) === PART.skirt) T.push([at[g.idx[i]], at[g.idx[i + 1]], at[g.idx[i + 2]]]);
    // bodies in the distance have fewer sides: 5 cm is allowed there
    // a leg point is covered when there is shirt outside it, along the way it faces (front or back)
    for (const i of leg) { const p = at[i]; let near = -9, any = false; const dir = p[2] >= 0 ? 1 : -1; for (const [a, b, d] of T) { const D = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-9) continue; const u = ((p[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (p[1] - a[1])) / D, v = ((b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1])) / D; if (u < 0 || v < 0 || u + v > 1) continue; any = true; near = Math.max(near, dir * (a[2] + u * (b[2] - a[2]) + v * (d[2] - a[2]) - p[2])); }
      if (!any) continue; all++; if (near < 0) { out++; if (-near > worst) { worst = -near; top = p[1]; } } } }
  if (worst > (low ? .05 : .002)) bad += out; console.log(KINDS[k].padEnd(7), low ? 'far ' : 'near', 'leg points under the shirt', all, 'showing through', out, 'worst', (worst * 100).toFixed(1), 'cm at height', top.toFixed(2)); }
console.log(bad ? 'LEGS SHOW THROUGH' : 'LEGS STAY INSIDE'); process.exit(bad ? 1 : 0);
