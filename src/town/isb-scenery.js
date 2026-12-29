// Loaded by town/index only when the Islamabad pack opens. The city owns
// the material, upload queue, shared props and collision subscriptions.
import { kit } from '../models/kit.js';
import { NEAR, NEXT } from '../city/desk.js';
import { shareMaps } from '../core/maps.js';
import { startWorker } from '../core/start-worker.js';
import { parts } from '../core/parts.js';
import { BLUE } from './isb-part.js';

// kit.sign uses the same worker-painted English and Urdu signs as the Pindi gantries.
const labels = [null, ['↖  I-8', 'آئی ۸'], ['↖  Zero Point', 'زیرو پوائنٹ'],
  ['↑  Faizabad', 'فیض آباد'], ['↑  Faisal Avenue', 'فیصل ایونیو'],
  ['↑  Islamabad', 'اسلام آباد'], ['↑  Zero Point', 'زیرو پوائنٹ'],
  ['I-8 Markaz', 'آئی ۸ مرکز'], ['↑  Blue Area', 'بلیو ایریا'], ['↑  D-Chowk', 'ڈی چوک'],
  ['↑  Jinnah Avenue', 'جناح ایونیو'], ['↑  Faisal Avenue', 'فیصل ایونیو'],
  ['Road Closed', 'راستہ بند ہے', '#a5262c']];
function addSign(mesh, [id, x, y, z, angle, w = 9.08, h = 2.4]) {
  const panel = kit();
  panel.sign(0, 0, 0, w, h, ...labels[id]);
  const sign = panel.finish().children[0];
  sign.position.set(x, y, z).sub(mesh.position);
  sign.rotation.y = -angle;
  sign.castShadow = false;
  mesh.add(sign);
  sign.updateMatrixWorld(true);
}

const distance = (b, p) => Math.hypot(
  Math.max(0, Math.abs(b.x - p.x) - b.pad), Math.max(0, Math.abs(b.z - p.z) - b.pad));

export async function createScenery(ctx) {
  const level = ctx.quality.level, near = NEAR[level], middle = level ? 300 : 175;
  const fine = [15, 28, 34, 60][level], view = level ? 565 : 410;
  // The busway comes with Blue Area. Use game time so buses
  // stay still when the menu pauses the ride or the camera settles.
  const all = ctx.packs?.all === '!', blue = BLUE || all;
  let red, previous, laying = blue, hurry = false;
  if (blue) {
    // The line stands on Jinnah Avenue, kilometres from the place where the
    // map opens. It is built beside the ride, 2 ms in each picture. At the
    // start and after a jump the pictures wait for it, so it may take more.
    Promise.all([import('../models/isb-red.js'), ctx.loadMap('isb/red')])
      .then(([{ redLine }, line]) => parts(() => hurry ? 40 : 2).run(redLine(ctx, line)))
      .then(line => {
        if (closed) { line.dispose(); return; }
        red = line;
        previous = ctx.uniforms.time.value;
      }).catch(e => console.error('red line', e)).finally(() => { laying = false; });
  }
  const worker = startWorker(() => new Worker(new URL('./isb-worker.js', import.meta.url), { type: 'module' }), shareMaps);
  let blocks, guest, busy = 0, queue = [], changed = false, closed = false, retry = Infinity;
  let lastX = Infinity, lastZ = Infinity;
  const key = b => 'isb ' + b.id;
  function drop(b) {
    for (const m of b.forms) if (m) guest.drop(m);
    b.forms = [];
    if (b.walls) guest.drop(b.walls);
    if (b.props) guest.fill(key(b));
    b.walls = b.props = null;
    b.show = -1;
    changed = true;
  }

  // Swap only after upload. A late reply can never leave a hole.
  function show(b) {
    const { forms, d } = b;
    const use = forms[b.want] ? b.want : forms[b.show] ? b.show : forms.findIndex(Boolean);
    if (use < 0) return;
    const m = forms[use];
    m.visible = true;
    if (b.show !== use) {
      if (b.show >= 0) forms[b.show].visible = false;
      // The shared list draws the trees at every distance (city/trees.js).
      if (b.props && b.show < 0) guest.fill(key(b), b.props);
      b.show = use;
      changed = true;
    }
    if (!use) m.userData.detail?.(d < fine);
    if (b.props?.parked.length && d < near && !b.walls) b.walls = guest.walls(b.props);
    if (b.walls && d > near + 32) { guest.drop(b.walls); b.walls = null; }
    for (let l = 0; l < 2; l++) {
      if (forms[l] && use !== l && d > (l ? b.middle : near) + 160) {
        guest.drop(forms[l]);
        forms[l] = null;
      }
    }
  }

  function failure(e, b) {
    console.error('Islamabad scenery', e);
    if (!b) { closed = true; worker.terminate(); return; }
    b.pending = false;
    busy--;
    b.retry = performance.now() + 2000;
    retry = Math.min(retry, b.retry);
    b.lost = (b.lost ?? 0) + 1;
  }

  worker.onerror = e => failure(e.message);
  worker.onmessage = ({ data }) => {
    if (closed) return;
    if (data.list) {
      blocks = data.list.map(([x, z, pad, place, wood], id) => ({
        id, x, z, pad, wood, middle: blue && place && z < -11200 && level ? 710 : wood ? 128 : middle, forms: [], show: -1, reach: place ? 1300 : view,
      }));
      return;
    }
    const b = blocks?.[data.id];
    if (data.error) return failure(data.error, b);
    guest.take(data, m => {
      busy--;
      b.pending = false;
      if (closed || b.d > b.reach + 190) { guest.drop(m); return; }
      if (!b.props && data.parked) {
        const { trees, parked, lights, people } = data;
        b.props = { trees, parked, lights, people };
      }
      for (const sign of data.boards) addSign(m, sign);
      b.forms[data.lod] = m;
      show(b);
      if (!b.forms[b.want]) lastX = Infinity;
    });
  };
  worker.postMessage({ low: !level, blue, all });

  function plan(p, dir, now) {
    queue = [];
    lastX = p.x;
    lastZ = p.z;
    retry = Infinity;
    for (const b of blocks) {
      const d = b.d = distance(b, p);
      if (d > b.reach + 190) {
        if (b.show >= 0) drop(b);
        continue;
      }
      // Ask early on approach. Keep a small margin when riding back out.
      b.want = d < near + (b.show === 0 ? 10 : 0) ? 0 :
        d < b.middle + (b.show === 1 ? 18 : 0) ? 1 : 2;
      if (b.show >= 0) show(b);
      if (b.pending || d > b.reach || b.lost >= 3) continue;
      if (b.retry > now) { retry = Math.min(retry, b.retry); continue; }
      const lod = d < near + NEXT ? 0 : d < b.middle + 35 ? 1 : 2;
      if (b.forms[b.want] && b.forms[lod]) continue;
      b.next = b.forms[lod] ? b.want : lod;
      const dx = b.x - p.x, dz = b.z - p.z;
      const forward = dir ? (dx * dir.x + dz * dir.z) / (Math.hypot(dx, dz) || 1) : 0;
      b.score = d * (1 - .25 * forward) + (b.show < 0 ? 0 : 70);
      queue.push(b);
    }
    queue.sort((a, b) => b.score - a.score);
  }

  return {
    // World listens for childadded and childremoved on the city group.
    // guest.take marks the two lighter forms before the group receives them.
    join() {},
    update(p, dir, burst) {
      hurry = !!burst;
      if (red && !closed) {
        const time = ctx.uniforms.time.value;
        red.update(time - previous, p);
        previous = time;
      }
      guest ??= ctx.city?.guest;
      if (closed || !blocks || !guest) return false;
      const now = performance.now();
      if ((p.x - lastX) ** 2 + (p.z - lastZ) ** 2 >= 16 || now >= retry) plan(p, dir, now);
      while (busy < 2 && queue.length) {
        const b = queue.pop();
        b.pending = true;
        busy++;
        worker.postMessage({ id: b.id, lod: b.next, fill: !b.props });
      }
      const added = changed;
      changed = false;
      return added;
    },
    ready(p, metres = 300) {
      if (laying) return false;
      if (closed || (ctx.city && !ctx.city.guest)) return true;
      if (!blocks || !guest) return false;
      return blocks.every(b => {
        const d = distance(b, p);
        return d > Math.min(b.reach, Math.max(300, metres)) || b.lost >= 3 ||
          (b.show >= 0 && (d >= near || b.show === 0));
      });
    },
    dispose() {
      red?.dispose();
      closed = true;
      worker.terminate();
      for (const b of blocks ?? []) if (b.show >= 0) drop(b);
    },
  };
}
