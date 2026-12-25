import { bus } from './vehicle.js';
import * as T from 'three';
import { kit, V } from './kit.js';

const warm = 0xf8ffff,
  steel = 0xf6faf9,
  ruby = 0xbc2634;
function addPier(k, x, y, z, a, height) {
  const b = (dx, dy, dz, w, h, d, c, r = 0) =>
    k.box(
      x + dx * Math.cos(a) + dz * Math.sin(a),
      y + dy,
      z + dz * Math.cos(a) - dx * Math.sin(a),
      w,
      h,
      d,
      c,
      r,
      'concrete',
      0,
      a,
    );
  const shaft = height - 4.7;
  b(0, shaft / 2, 0, 1.26, shaft, 2.19, warm, 0.13);
  b(0, 0.36, 0, 1.36, 0.72, 2.32, 0xb5b0a3, 0.06);
  for (const s of [-1, 1]) {
    b(0, shaft * 0.49, 1.104 * s, 0.48, shaft * 0.94, 0.024, 0xc3bbae);
    b(0, shaft * 0.49, 1.121 * s, 0.4, shaft * 0.91, 0.02, 0xf1e8d6);
    const shape = new T.Shape();
    shape.moveTo(0, -0.04);
    shape.lineTo(.63, -0.04);
    shape.bezierCurveTo(.78, 1.32, 2.54, 2.39, 3.14, 2.77);
    shape.lineTo(2.88, 2.77);
    shape.bezierCurveTo(1.55, 2.55, 0.28, 2.51, 0, 2.51);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, {
      depth: 2.13,
      bevelSegments: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      curveSegments: 6,
    });
    k.geo(
      g
        .translate(0, 0, -1.065)
        .rotateY(a + (s < 0 ? Math.PI : 0))
        .translate(x, y + shaft, z),
      warm,
      'concrete',
    );
    b(s * 1.67, height - 1.54, 0, 0.79, 0.24, 0.89, 0x696765);
  }
  b(0, shaft + 1.23, 0, 1.26, 2.54, 2.08, warm);
  b(0, height - 1.91, 0, 6.57, 0.57, 2.42, warm, 0.055);
}
export function buildPier(height = 9) {
  const k = kit();
  addPier(k, 0, 0, 0, 0, height);
  return k.finish();
}

// Cross section in metres relative to the running surface.
const outline = [
  [-4.7, 0],
  [4.7, 0],
  [4.7, -0.33],
  [4.53, -0.43],
  [3.32, -0.57],
  [2.77, -1.45],
  [-2.77, -1.45],
  [-3.32, -0.57],
  [-4.53, -0.43],
  [-4.7, -0.33],
];
function sweep(k, p, q, platform) {
  function band(section, c) {
    for (let i = 0; i < section.length; i++) {
      const j = (i + 1) % section.length;
      k.quad(
        p(...section[i]),
        q(...section[i]),
        q(...section[j]),
        p(...section[j]),
        Array.isArray(c) ? c[i] : c,
        'concrete',
      );
    }
  }
  band(outline, [0x999388, warm, warm, 0xd2cbbf, 0xeee5d9, 0xd4cabc, 0xeee5d9, 0xd2cbbf, warm, warm]);
  if (platform) return;
  for (const s of [-1, 1]) {
    band(
      [
        [4.19, 0],
        [4.39, 0.41],
        [4.43, 1],
        [4.69, 1],
        [4.72, 0.95],
        [4.72, -0.04],
      ].map(([x, y]) => [s * x, y]),
      warm,
    );
    k.quad(p(s * 4.725, 0.06), q(s * 4.725, 0.06), q(s * 4.725, 0.12), p(s * 4.725, 0.12), 0xc4bcae, 'concrete');
  }
}
export function buildMetro({ track, supports, access, pierSpacing = 28, stations = [], rise = 9.9 }, ctx) {
  // The map exports heights of the running surface. Sink the base into the terrain.
  const riseAt = (x, y, z) => (ctx?.terrain?.height ? Math.max(6, y - ctx.terrain.height(x, z)) : rise);
  const group = new T.Group();
  group.name = 'metro';
  let pierIndex = 0, k = kit(),
    length = 0,
    nextPier = 0,
    chunk = 0;
  const points = track.map((p) => V(...p)).filter((p, i, a) => !i || !p.equals(a[i - 1]));
  const distance = points.reduce((d, p, i) => (i ? d + p.distanceTo(points[i - 1]) : 0), 0);
  // Spread the last short remainder across the line to support both ends.
  const pitch = distance / Math.max(1, Math.round(distance / Math.max(5, pierSpacing)));
  const edges = points.map((p, i) => {
    const t = points[Math.min(points.length - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]);
    t.y = 0;
    t.normalize();
    return (x, y) => [p.x + x * t.z, p.y + y, p.z - x * t.x];
  });
  let build = true, start = 1;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i],
      len = p.distanceTo(q);
    if (!len) continue;
    // Still count each skipped pier so the next span uses its own surveyed supports.
    if (i === start) build = ctx?.include?.('span_'+chunk,p.x,p.z,264) ?? true;
    if (!build) {
      length += len;
      while (nextPier < length + (i === points.length - 1 ? .001 : 0)) { pierIndex++; nextPier += pitch; }
      if (length >= (chunk + 1)*256) { chunk++; start = i+1; }
      continue;
    }
    sweep(
      k,
      edges[i - 1],
      edges[i],
      stations.some((st) => Math.hypot(st.x - (p.x + q.x) / 2, st.z - (p.z + q.z) / 2) < st.length / 2),
    );
    if (i === 1 || i === points.length - 1) {
      const caps = [];
      if (i === 1) caps.push(edges[0]);
      if (i === points.length - 1) caps.push(edges[i]);
      for (const at of caps)
        for (let j = 1; j < outline.length - 1; j++) {
          const a = at(...outline[0]),
            b = at(...outline[j]),
            c = at(...outline[j + 1]);
          k.quad(a, b, c, c, warm, 'concrete');
        }
    }
    while (nextPier < length + len + (i === points.length - 1 ? 0.001 : 0)) {
      const { x, y, z } = p.clone().lerp(q, (nextPier - length) / len);
      const angle = Math.atan2(q.x - p.x, q.z - p.z);
      const [along,...legs] = supports?.[pierIndex++] ?? [0,0];
      const xx = x + along * Math.sin(angle), zz = z + along * Math.cos(angle);
      const top = y + along * (q.y-p.y)/len;
      if (legs.length === 1 && Math.abs(legs[0]) <= 1.5) {
        const px=xx+legs[0]*Math.cos(angle), pz=zz-legs[0]*Math.sin(angle);
        const h = riseAt(px, top, pz) + 0.55;
        addPier(k, px, top - h, pz, angle, h);
      } else {
        const span = stations.some(st=>Math.hypot(xx-st.x,zz-st.z)<50) ? 7 : 2.7;
        const lo = Math.min(-span,...legs)-.85, hi = Math.max(span,...legs)+.85;
        const beam = (offset,y,w,h,d) => k.box(xx+offset*Math.cos(angle),y,zz-offset*Math.sin(angle),w,h,d,warm,.06,'concrete',0,angle);
        beam((lo+hi)/2,top-2.55,hi-lo,1.7,2.1);
        for(const t of legs) {
          const base = top-riseAt(xx+t*Math.cos(angle),top,zz-t*Math.sin(angle))-.45;
          beam(t,(base+top-3.35)/2,1.72,top-3.35-base,1.95);
          beam(t,top-3.62,2.3,.52,2.05);
        }
      }
      if (!stations.some((st) => Math.hypot(st.x - x, st.z - z) < st.length / 2 + 3)) {
        const px = x + 4.54 * Math.cos(angle),
          pz = z - 4.54 * Math.sin(angle);
        const arm = (t) => [px - t * Math.cos(angle), y + 7.2 + t * 0.46, pz + t * Math.sin(angle)];
        k.rod([px, y + 0.95, pz], [px, y + 7.74, pz], 0.087, steel, 7, 'concrete', 0.047);
        k.rod(arm(0), arm(1.25), 0.034, steel, 6, 'concrete');
        k.rod(arm(1.25), arm(1.76), 0.089, steel, 6, 'concrete');
        k.rod([px, y + 5.56, pz], arm(0.95), 0.022, steel, 5, 'concrete');
      }
      nextPier += pitch;
    }
    length += len;
    if (length >= (chunk + 1) * 256 || i === points.length - 1) {
      const g = k.finish();
      g.name = 'span_' + chunk++; start = i+1;
      group.add(g);
    }
  }
  for (const [i,{ x, y, z, heading, name, length }] of stations.entries()) {
    if (ctx?.include && !ctx.include('station_'+i,x,z,90)) continue;
    const g = buildStation(
      length || 62,
      name.replace(/^Metro (Bus )?(Terminal|station) (\- )?| Metro Bus Stop$/i, ''),
      false,
      riseAt(x, y, z),
      access?.[i]?.map(([u,v,w])=>{
        const a=Math.PI-heading, end=v+(w<2?17:26);
        const heightAt = d => riseAt(x+u*Math.cos(a)+d*Math.sin(a),y,z-u*Math.sin(a)+d*Math.cos(a));
        return [u,v,w,heightAt(end),heightAt(v)];
      }),
    );
    g.position.set(x, y - 9, z);
    g.rotation.y = Math.PI - heading;
    group.add(g);
  }
  return group;
}

export function buildStation(length = 62, name = 'Saddar', includeDeck = true, rise = 9, access) {
  const k = kit(),
    { box, rod, quad, sign } = k;
  const n = Math.ceil(length / 2.5),
    step = length / n;
  const roof = (z) => 16.8 + 3.17 * Math.cos((2 * Math.PI * z) / length);
  if (includeDeck) box(0, 8.275, 0, 8.38, 1.45, length, warm, 0.04, 'concrete');
  const parked = bus(true).children[0];
  k.geo(parked.geometry.translate(2.3, 9, 0), parked.geometry.attributes.color, 'bus');
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const z = i * step - length / 2;
      rod([s * 7.58, 12.4, z], [s * 7.58, roof(z + step) - 0.34, z + step], 0.054, steel, 5);
      rod([s * 7.7, roof(z) - 0.69, z], [s * 7.7, roof(z + step) - 0.69, z + step], 0.074, steel, 5);
    }
  }
  for (const s of [-1, 1]) {
    box(6 * s, 9, 0, 3.65, 1.05, length, warm, 0.07, 'concrete');
    box(6 * s, 9.56, 0, 3.64, 0.07, length, 0xa89d8b);
    for (let i = 0; i <= n; i++) {
      const z = i * step - length / 2,
        h = roof(z),
        j = roof(z + step);
      box(7.65 * s, (h + 9.4) / 2, z, 0.14, h - 9.4, 0.13, steel);
      box(4.35 * s, 10.27, z, 0.08, 1.4, 0.08, steel);
      if (i % 3 === 0) {
        box(5.2 * s, (h + 9.4) / 2, z, 0.21, h - 9.4, 0.22, 0xe0dcd5);
        box(4 * s, h - 0.19, z, 8, 0.21, 0.14, steel);
      }
      if (i === n) continue;
      for (const [x, y, h1, h2, col, key] of [
        [7.64, 9.5, h, j, 0xadd4da, 'stationGlass'],
        [4.35, 9.6, 11, 11, 0x657e88, 'glass'],
        [7.66, 9.51, 10.2, 10.2, steel],
        [8, h - 0.56, h, j, ruby],
      ]) {
        if (i === 1 && x === 7.64) continue;
        const px = s * x;
        quad(
          [px, y, z],
          [px, key || col === steel ? y : j - 0.56, z + step],
          [px, h2, z + step],
          [px, h1, z],
          col,
          key,
        );
      }
      for (const y of i === 1 ? [13.35] : [10.2, 11.72, 13.35])
        box(s * 7.66, y, z + step / 2, 0.1, 0.065, step, steel);
      for (const [dy, col] of [
        [0, ruby],
        [-0.27, 0xccc8c0],
      ])
        quad([0, h + dy, z], [s * 8, h + dy, z], [s * 8, j + dy, z + step], [0, j + dy, z + step], col);
    }
    sign(s * 7.76, 13.6, 0, 8, 1.52, name, 'میٹرو بس', '#b42430', (s * Math.PI) / 2);
    // Stair and moving stair, with a shared landing.
    const entrance = access?.find(([u])=>Math.sign(u)===s);
    if(access && !entrance) continue;
    const [offset,z0,width,riseHere,landingRise] = entrance ?? [s*9.6,-length/2+3,2,rise];
    box((offset+s*(width-7.7))/2, 9.3, z0, Math.abs(offset)+width-7.7, 0.56, 3, 0xe1ded0, 0.05, 'concrete');
    if (landingRise) {
      const foot = 9 - landingRise - .4;
      box(offset,(9.05+foot)/2,z0,1.2,9.05-foot,1.4,warm,.05,'concrete');
    }
    // Leave the exit into the stairs open. Anchor the landing rails to the slab.
    for (const side of [-1,1]) {
      const end = offset + s*(side<0 ? width : -width);
      const z = z0 + side*1.45;
      rod([s*7.7,10.6,z],[end,10.6,z],.07,steel);
      const count = Math.max(1,Math.ceil(Math.abs(end-s*7.7)/2.4));
      for (let j=0;j<=count;j++) {
        const x = s*7.7+(end-s*7.7)*j/count;
        rod([x,9.56,z],[x,10.6,z],.048,steel);
      }
    }
    for (const x of width<2?[Math.abs(offset)]:[Math.abs(offset)-.84, Math.abs(offset)+.84]) {
      const floor = 9 - riseHere,
        count = Math.ceil((riseHere + 0.6) / 0.2),
        dz = (width<2?15.5:24.5)/count,
        end = z0 + 1.5 + dz * count;
      for (let i = 0; i < count; i++)
        box(
          x * s,
          floor + ((i + 1) * (riseHere + 0.6)) / count - 0.12,
          end - (i + 0.5) * dz,
          1.55,
          0.24,
          dz + 0.01,
          x > 10 ? 0x666e72 : 0xc4bbb2,
        );
      for (const dx of [-0.78, 0.78]) {
        const px = (x + dx) * s;
        for (const y of [-0.3, 1]) rod([px, floor + y, end], [px, 9.6 + y, z0 + 1.5], y < 0 ? 0.22 : 0.055, steel);
        quad([px, floor, end], [px, 9.6, z0 + 1.5], [px, 10.6, z0 + 1.5], [px, floor + 1, end], 0x728f9a, 'glass');
      }
    }
    if (!access) for (let z = -length / 2 + 3; z < length / 2; z += 17)
      box(6.3 * s, 4 + (9 - rise) * 0.5, z, 1.65, rise + 0.05, 1.75, warm, 0.08, 'concrete');
  }
  return k.finish();
}
