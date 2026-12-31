import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { kit, entry } from './kit.js';
import { backs } from './rickshaw-backs.js';
export const tyre = 0x211f20,
  trim = 0x32343a,
  silver = 0xbabec0,
  red = 0xc52026,
  white = 0xeeeae3,
  windowTint = 0x455e68;

export function vehicle(low, paint) {
  const k = kit(paint, 0xc5ceca, 0xa60f1e),
    group = new T.Group();
  function wheel(x, z, r, width, bike = false, pair = 0) {
    const w = low ? k : kit();
    for (const offset of pair ? [-pair, pair] : [0]) {
      const a = (low ? x : 0) + offset,
        b = low ? r : 0,
        c = low ? z : 0;
      function disc(rad, d, color, n = low ? 8 : 16) {
        w.rod([a - d / 2, b, c], [a + d / 2, b, c], rad, color, n);
      }
      if (bike && low) {
        w.geo(
          new T.TorusGeometry(r - width * 0.5, width * 0.5, 3, 10).rotateY(Math.PI / 2).translate(a, b, c),
          tyre,
        );
        for (let i = 0; i < 3; i++) {
          const t = i * Math.PI / 3;
          const p = (u,v) => [a, b + u*Math.cos(t) - v*Math.sin(t), c + u*Math.sin(t) + v*Math.cos(t)];
          w.quad(p(-r,-0.009),p(-r,0.009),p(r,0.009),p(r,-0.009),silver);
        }
      } else if (bike) {
        w.geo(
          new T.TorusGeometry(r - width * 0.47, width * 0.47, 5, 16).rotateY(Math.PI / 2).translate(a, b, c),
          tyre,
        );
        w.geo(new T.TorusGeometry(r - width, 0.014, 4, 16).rotateY(Math.PI / 2).translate(a, b, c), silver);
        for (let i = 0; i < 12; i++) {
          const t = (i * Math.PI) / 6;
          // Two thin ribbons cross at right angles so spokes stay visible
          // from either side without 12 tiny closed cylinders per wheel.
          const spoke = (r,dx,d) => [a + dx + 0.027 * (i % 2 ? 1 : -1) * (1 - r / rad),
            b + r*Math.sin(t) + d*Math.cos(t), c + r*Math.cos(t) - d*Math.sin(t)];
          const rad = r - width;
          for (const [x,y] of [[0.004,0],[0,0.004]])
            w.quad(spoke(0,x,y),spoke(0,-x,-y),spoke(rad,-x,-y),spoke(rad,x,y),silver);
        }
      } else disc(r, width, tyre);
      disc(r * (bike ? 0.23 : 0.61), width * 1.03, low ? 0x858686 : silver);
      if (!low && !bike) {
        disc(r * 0.49, width * 1.05, trim);
        disc(r * 0.21, width * 1.13, silver, 12);
        for (let i = 0; i < 8; i++) {
          const t = (i * Math.PI) / 4;
          w.box(
            a,
            b + 0.34 * r * Math.cos(t),
            c + 0.34 * r * Math.sin(t),
            width * 1.07,
            r * 0.38,
            r * 0.12,
            silver,
            0,
            'body',
            t,
          );
        }
      }
    }
    if (!low) {
      const child = w.finish().children[0];
      child.name = 'wheel_' + group.children.length;
      child.position.set(x, r, z);
      group.add(child);
    }
  }
  function lights(x, y, z, w, h, rear = false, rx = 0) {
    if (!low) {
      for (const s of x === 0 ? [-1, 1] : [Math.sign(x)])
        k.box(
          x + s * w * 0.49,
          y,
          z + (rear ? -0.014 : 0.014),
          Math.min(0.071, w * 0.23),
          h * 0.72,
          0.058,
          0xcb5710,
          0,
          'indicator',
        );
    }
    k.box(
      x,
      y,
      z,
      w,
      h,
      0.065,
      rear ? 0xa60f1e : 0xc5ceca,
      0,
      low ? 'body' : rear ? 'taillights' : 'headlights',
      rx,
    );
  }
  function finish() {
    k.finish(group);
    if (!low) wireLamps(group);
    return group;
  }
  return { ...k, wheel, lights, finish, low };
}
// Lamp channels share two draws. Alpha distinguishes clear glass from the headlamp lenses.
const lightCache = new WeakMap();
// Named controls drive the shared shader without splitting lenses into extra draw calls.
export function lampMaterials(group) {
  if (!lightCache.has(group)) setVehicleLights(group);
  const value = lightCache.get(group);
  if (!value.controls)
    value.controls = Object.fromEntries(
      ['head', 'brake', 'indicator', 'hazard'].map((name, i) => {
        const material = new T.MeshStandardMaterial({ name });
        Object.defineProperty(material, 'emissiveIntensity', {
          get: () => value.getComponent(i),
          set: (n) => value.setComponent(i, n),
        });
        return [name, material];
      }),
    );
  return value.controls;
}
function lightMaterial(name, values) {
  const front = name === 'headlights';
  const material = new T.MeshStandardMaterial({
    name,
    vertexColors: true,
    roughness: 0.21,
    side: T.DoubleSide,
    transparent: front,
    depthWrite: !front,
    forceSinglePass: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.vehicleLights = { value: values };
    shader.vertexShader =
      'attribute vec4 lampMask; varying vec4 vLamp;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp=lampMask;');
    shader.fragmentShader =
      'uniform vec4 vehicleLights; varying vec4 vLamp;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
    float signal=max(vehicleLights.w,max(0.,vehicleLights.z*sign(vLamp.z)));
    totalEmissiveRadiance+=vColor.rgb*(vehicleLights.x*(vLamp.x*2.+vLamp.y*.52)+vehicleLights.y*vLamp.y*3.+signal*abs(vLamp.z)*4.);
  `,
      );
  };
  return material;
}
/** a small piece of a vehicle's front lamps and glass, for their shader (core/shaders.js, later): in Islamabad the red buses are the first that use it */
export function lampSample() {
  const g = new T.BufferGeometry();
  for (const [n, k] of [['position', 3], ['normal', 3], ['color', 4], ['lampMask', 4]])
    g.setAttribute(n, new T.BufferAttribute(new Float32Array(3 * k), k));
  const m = new T.Mesh(g, lightMaterial('headlights', new T.Vector4()));
  m.receiveShadow = true;
  return m;
}
function wireLamps(group) {
  const values = new T.Vector4(0, 0, 0, 0);
  for (const name of ['headlights', 'taillights']) {
    const front = name === 'headlights';
    const parts = group.children.filter((m) => m.name === name || m.name === (front ? 'glass' : 'indicator'));
    if (!parts.length) continue;
    const geometries = parts.map((m) => {
      const g = m.geometry,
        { position: p, color: c } = g.attributes;
      const rgba = [],
        mask = [];
      for (let i = 0; i < p.count; i++) {
        rgba.push(c.getX(i), c.getY(i), c.getZ(i), m.name === 'glass' ? 0.62 : 1);
        mask.push(
          +(m.name === 'headlights'),
          +(m.name === 'taillights'),
          m.name === 'indicator' ? Math.sign(p.getX(i)) : 0,
          0,
        );
      }
      g.setAttribute('color', new T.Float32BufferAttribute(rgba, 4));
      g.setAttribute('lampMask', new T.Float32BufferAttribute(mask, 4));
      group.remove(m);
      return g;
    });
    const mesh = new T.Mesh(mergeGeometries(geometries), lightMaterial(name, values));
    mesh.name = name;
    group.add(mesh);
  }
}
// A cloned vehicle starts with shared materials. Allocate its private controls only once.
export function setVehicleLights(group, { head = 0, brake = 0, indicator = 0, hazard = 0 } = {}) {
  let v = lightCache.get(group);
  if (!v) {
    v = new T.Vector4();
    lightCache.set(group, v);
    for (const m of group.children) if (m.geometry?.attributes.lampMask) m.material = lightMaterial(m.name, v);
  }
  v.set(head, brake, indicator, hazard);
}
function distant(width, h, l, color, shape) {
  const { box, quad, rod, finish } = kit(color),
    w = width / 2,
    f = l / 2;
  if (shape === 'auto') {
    box(0,0.647,-0.894,1.32,0.574,0.88,color);
    box(0,1.354,-0.975,1.32,0.841,0.733,0x164198);
    box(0,1.743,-0.234,1.33,0.144,2.212,0x164198);
    backs(quad, 'far');
    box(0,0.749,0.922,1.243,0.712,0.233,color);
    box(0,1.39,0.922,1.22,0.61,0.036,windowTint,0,'body',-0.193);
    box(0,0.407,0,1.3,0.091,1.967,color);
    box(0,1.093,0.314,0.397,0.843,0.34,0xbca680);
    for (const s of [-1,1]) rod([s*0.538,0.247,-0.84],[s*0.677,0.247,-0.84],0.247,tyre,5);
    rod([-0.065,0.264,0.96],[0.065,0.264,0.96],0.264,tyre,6);
    return finish();
  }
  if (shape === 'qingqi' || (width < 1.44 && h > 1.64 && l < 3.2)) {
    const cabin = width > 1;
    const z = cabin ? 0.39 : 0;
    box(0, 0.633, z, 0.34, 0.257, cabin ? 1.234 : 1.078, color);
    rod([0, 0.74, z], [0, 1.301, z + 0.093], 0.171, shape === 'cg125' ? 0x455976 : 0xbdac92, 5);
    rod([0, 1.304, z + 0.092], [0, 1.594, z + 0.138], 0.146, trim, 5);
    if (shape === 'delivery') box(0, 1.036, -0.596, 0.516, 0.51, 0.464, 0xd11960);
    if (cabin) {
      box(0, 0.537, -0.678, width, 0.405, 1.704, color);
      box(0, 1.238, -0.761, width, 1.109, 0.841, color);
      box(0, 1.805, -0.357, width, 0.069, 2.328, 0xf5b724);
    }
    for (const d of [-1, 1]) {
      const rear = d < 0 && cabin, x = rear ? w : 0.071;
      const r = rear ? 0.247 : 0.303, axle = rear ? -1.03 : d * (f - 0.339);
      rod([-x, r, axle], [x, r, axle], r, tyre, 6);
    }
    rod([0, 0.302, f - 0.339], [0, 0.96, f - 0.56], 0.056, trim, 3);
    return finish();
  }
  const suv = shape === 'haval', wagon = shape === 'wagonr',
    van = h > 1.6 && !suv && !wagon,
    pick = shape === 'ravi',
    sedan = l > 4 && !van && !suv,
    truck = shape === 'bedford';
  const r = width > 2 ? 0.5 : width * 0.18,
    y = truck ? 1.61 : van ? h * 0.58 : suv ? 1.136 : wagon ? 0.98 : 0.88;
  const sections = [
    [-f, 0.92, y * 0.93],
    [-f * 0.91, 1, y],
    [f * 0.89, 1, y],
    [f, 0.91, y * 0.82],
  ];
  function shell(rows, bottom, paint, roof) {
    for (let i = 1; i < rows.length; i++) {
      const [a, b, c] = rows[i - 1],
        [d, e, g] = rows[i];
      for (const s of [-1, 1])
        quad([s * w * b, bottom, a], [s * w * e, bottom, d], [s * w * e, g, d], [s * w * b, c, a], paint);
      quad([-w * b, c, a], [w * b, c, a], [w * e, g, d], [-w * e, g, d], roof);
    }
    for (const [z, x, t] of [rows[0], rows.at(-1)])
      quad([-w * x, bottom, z], [w * x, bottom, z], [w * x, t, z], [-w * x, t, z], paint);
  }
  shell(truck ? [sections[0], sections[3]] : sections, r * 0.67, color, color);
  if (truck) box(0, 2.797, -1.246, width, 2.28, 5.886, 0x126074);
  shell(
    [
      [pick ? 0.19 : -f * (sedan ? 0.74 : 0.96), 0.89, y + 0.02],
      [pick ? 0.25 : -f * (sedan ? 0.46 : 0.84), 0.8, h],
      [f * (truck ? 0.49 : van ? 0.79 : wagon ? 0.31 : 0.22), 0.8, h],
      [f * (truck ? 0.68 : van ? 0.97 : 0.54), 0.89, y + 0.02],
    ],
    y - 0.055,
    truck ? 0x166568 : windowTint,
    color,
  );
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) {
      rod([s * (w - 0.17), r, z * f * 0.62], [s * (w + 0.015), r, z * f * 0.62], r, tyre, 6);
      const x = s * w * 0.68,
        t = z * (f + 0.002);
      quad(
        [x - 0.106, y * 0.66, t],
        [x + 0.106, y * 0.66, t],
        [x + 0.106, y * 0.79, t],
        [x - 0.106, y * 0.79, t],
        z < 0 ? red : white,
      );
    }
  }
  return finish();
}

export function transport(width, height, length, make, color = white, shape = '') {
  const model = entry(
    width,
    height,
    length,
    () => make(false),
    () => distant(width, height, length, color, shape),
  );
  model.mid = entry(width, height, length, () => make(true)).build;
  model.meta.paint = color;
  // The traffic renderer repacks these separate surfaces into its own shared batch.
  model.fleet = () => {
    const group = model.build();
    for (const mesh of [...group.children]) {
      if (!mesh.geometry.attributes.lampMask) continue;
      const g = mesh.geometry.toNonIndexed(),
        { lampMask: mask } = g.attributes;
      const split = new Map();
      for (let i = 0; i < mask.count; i += 3) {
        const name = mask.getX(i)
          ? 'headlights'
          : mask.getY(i)
            ? 'taillights'
            : mask.getZ(i) > 0
              ? 'indicator_left'
              : mask.getZ(i) < 0
                ? 'indicator_right'
                : 'glass';
        if (!split.has(name)) split.set(name, { position: [], color: [], normal: [], uv: [] });
        for (const [key, out] of Object.entries(split.get(name))) {
          const a = g.attributes[key];
          for (let j = i; j < i + 3; j++) {
            out.push(a.getX(j), a.getY(j));
            if (key !== 'uv') out.push(a.getZ(j));
          }
        }
      }
      group.remove(mesh);
      for (const [key, data] of split) {
        const geo = new T.BufferGeometry();
        for (const [k, a] of Object.entries(data))
          geo.setAttribute(k, new T.Float32BufferAttribute(a, k === 'uv' ? 2 : 3));
        const m = new T.Mesh(geo, mesh.material);
        m.name = key;
        m.position.copy(mesh.position);
        group.add(m);
      }
    }
    return group;
  };
  return model;
}

export function bus(low, coach = false) {
  const { box, wheel, lights, finish, rod, quad } = vehicle(low, coach ? 0xe5e6e0 : red);
  const l = coach ? 12 : 18,
    h = coach ? 3.72 : 3.22,
    c = coach ? 0xe5e6e0 : red;
  const f = l / 2;
  for (const [back, front] of coach
    ? [[-6, 6]]
    : [
        [-9, -2.26],
        [-1.12, 9],
      ]) {
    const z = (back + front) / 2,
      d = front - back;
    if (coach) {
      box(0, 0.692, z, 2.478, 0.859, d - 0.018, 0x1386b8, low ? 0 : 0.116);
      for (const s of [-1, 1]) box(s * 1.236, 1.329, z, 0.035, 0.377, d - 0.27, 0x50b5d9, 0, 'body', -0.061);
    }
    if (coach && !low) {
      box(0, 1.26, z, 2.46, 1.415, d - 0.04, c, 0.13);
      box(0, 2.77, z, 2.481, 1.605, d - 0.156, trim, 0.096);
      box(0, 3.57, z, 2.487, 0.227, d, c, 0.08);
      for (let i = 0; i < 9; i++) {
        const a = back + 0.613 + i * 1.171;
        for (const side of [-1, 1]) {
          box(side * 1.252, 2.543, a, 0.032, 0.684, 0.49, 0x1a354a);
          box(side * 1.251, 2.884, a, 0.029, 0.173, 0.411, 0xa5a599);
          box(side * 1.255, 2.65, a + 0.283, 0.032, 1.26, 0.079, trim);
        }
      }
      for (let i = 0; i < 10; i++) box(0, 0.886 + i * 0.063, back - 0.016, 1.402, 0.031, 0.042, trim);
      box(0, 0.519, back - 0.025, 0.484, 0.171, 0.056, 0xf4d197);
      box(0, 2.588, front - 0.041, 2.336, 1.516, 0.064, 0x253848);
      rod([-0.611, 1.81, front + 0.004], [-0.611, 2.21, front + 0.004], 0.144, 0x7396a4);
      rod([-0.611, 2.21, front + 0.004], [-0.611, 2.414, front + 0.004], 0.101, 0xab734e);
      for (const s of [-1, 1])
        for (const a of [-3.5, 3.45]) {
          for (let i = 0; i < 12; i++) {
            const point = (j, r) => [
              1.31 * s,
              0.495 + r * Math.sin((j * Math.PI) / 12),
              a + r * Math.cos((j * Math.PI) / 12),
            ];
            quad(point(i, 0.484), point(i, 0.561), point(i + 1, 0.561), point(i + 1, 0.484), trim);
          }
        }
    } else {
      box(0, h / 2 + 0.13, z, 2.46, h - 0.32, d - 0.04, c, low ? 0 : 0.16);
      box(0, h - 0.11, z, 2.49, 0.22, d, c, low ? 0 : 0.1);
      box(0, h - 1.02, z, 2.49, 1.54, d, trim, low ? 0 : 0.09);
      box(0, h - 0.84, z, 2.46, 0.94, d + 0.03, windowTint, low ? 0 : 0.04, low ? 'body' : 'glass');
    }
    if (low) continue;
    box(0, h + 0.09, z, 1.72, 0.23, 3.3, silver, 0.09);
    for (const s of [-1, 1]) {
      box(s * 1.237, h - 1.84, z, 0.033, 0.1, d - 0.14, coach ? 0x1e5675 : white);
      box(s * 1.236, 0.42, z, 0.024, 0.074, d - 0.26, trim);
      for (let a = back + 0.84; a < front - 0.5; a += 1.52) {
        box(1.25 * s, h - 1.06, a, 0.017, 1.34, 1.44, windowTint, 0, 'glass');
        box(1.261 * s, h - 0.66, a, 0.016, 0.03, 1.48, tyre);
        box(1.237 * s, 0.94, a, 0.012, 0.013, 1.44, trim);
        box(1.237 * s, 0.7, a - 0.71, 0.013, 0.65, 0.012, trim);
      }
      for (const a of [front - 0.9, ...(coach ? [] : [back + 1.24])]) {
        box(s * 1.267, 1.49, a, 0.03, 2.38, 1.35, tyre);
        for (const m of [-1, 1]) box(s * 1.286, 1.56, a + m * 0.316, 0.018, 2.09, 0.55, windowTint, 0, 'glass');
      }
    }
  }
  if (!coach)
    for (let i = 0; i < (low ? 1 : 19); i++)
      box(
        0,
        1.64,
        -2.26 + ((i + 0.5) * 1.14) / (low ? 1 : 19),
        i % 2 ? 2.28 : 2.37,
        2.82,
        low ? 1.2 : 0.061,
        i % 2 ? trim : 0x606164,
      );
  for (const z of coach ? [-3.5, 3.45] : [-6.25, 0.96, 6.25]) wheel(0, z, 0.495, 0.32, false, 1.145);
  box(
    0,
    h - 1.47,
    coach ? f + 0.034 : f,
    2.24,
    coach ? 2.04 : 1.68,
    0.041,
    windowTint,
    low ? 0 : 0.02,
    low ? 'body' : 'glass',
  );
  box(0, h - 0.53, f + 0.023, 1.77, 0.33, 0.04, tyre);
  box(0, 0.64, f - 0.01, 1.64, 0.29, 0.09, tyre);
  box(0, 0.44, f + 0.037, 0.42, 0.15, 0.02, 0xe2b35b);
  for (const s of [-1, 1]) {
    lights(s * 0.99, 0.68, f, 0.29, 0.23);
    lights(s * 0.99, 0.79, -f, 0.24, 0.42, true);
    if (!low) {
      box(s * 1.32, 2.46, f - 0.18, 0.36, 0.055, 0.15, trim);
      box(s * 1.48, 2.24, f - 0.18, 0.11, 0.44, 0.21, trim, 0.049);
      box(s * 0.47, h - 2.04, f + 0.05, 0.73, 0.035, 0.02, tyre, 0, 'body', 0, 0, 0.14);
    }
  }
  const group = finish();
  if (coach)
    for (const m of group.children) {
      if (m.name.startsWith('wheel')) continue;
      const g = m.geometry,
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        const nose = Math.max(0, z - 5);
        p.setZ(i, z - nose * (Math.max(0, y - 1.55) * 0.091 + x * x * 0.087));
      }
      g.computeVertexNormals();
    }
  return group;
}
