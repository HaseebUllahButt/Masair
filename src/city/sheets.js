// The two sheets with the writing of all signs (letters and marks). Each point holds how far it is from the edge of a letter.
// A first start at Saddar loads only the signs that stand near it (first-signs.js), a quarter of the bytes. They go to their
// places on an empty sheet. The whole sheets come after Ride is shown, some strips in each picture, and take the place of the first.
import * as THREE from 'three';
import { FIRST } from './first-signs.js';
import { LETTERS } from './sheet-size.js';
import { picture, points, coming } from '../core/pictures.js';
import { send } from '../core/sends.js';
const NAMES = ['letters', 'marks'], known = new Set(FIRST.ids), STRIP = 256e3, HIGH = LETTERS.h / LETTERS.w, SLOW = 50, ROOM = 12; // bytes of one strip; a sheet is this much higher than wide; ms: a picture that is too long, and what all strips of one picture may take

const look = (t, R) => { t.format = THREE.RedFormat; t.flipY = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return t; };
async function whole(name, R) { const t = look(new THREE.Texture(await picture(name)), R); t.needsUpdate = true; await send(R, () => R.initTexture(t)); return t; }
/** room for a sheet on the card, still empty: 0 means no letter */
function room(size, R) { const t = look(new THREE.DataTexture(null, size, size * HIGH), R); t.mipmapsAutoUpdate = false; t.source.dataReady = false; t.needsUpdate = true; R.initTexture(t); return t; }
/** one piece of a sheet goes to its place. list = one number for each point; from, wide: where it lies in the list */
function put(R, t, list, x, y, w, h, from = 0, wide = w) {
  const gl = R.getContext(), S = R.state; S.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture); S.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); S.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); S.pixelStorei(gl.UNPACK_ALIGNMENT, 1); S.pixelStorei(gl.UNPACK_ROW_LENGTH, wide);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RED, gl.UNSIGNED_BYTE, list, from); S.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); S.unbindTexture();
}
function smaller(R, t) { const gl = R.getContext(); R.state.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); R.state.unbindTexture(); }

async function near(name, size, R) {
  const { list, wide } = await points({ name }), k = FIRST.w / wide;
  return send(R, () => { const t = room(size, R); for (const q of FIRST.list) { const [x, y, w, h, u, v] = q.map(n => n / k); put(R, t, list, x, y, w, h, v * wide + u, wide); } smaller(R, t); return t; });
}

/** How many strips go to the card in one picture. While we ride one, at the start screen up to most: with one the sheets need 131 pictures, and that
 *  is 44 s where a picture takes a third of a second. Fewer where a strip is slow, or where the pictures get longer than 50 ms by it */
export class Strips {
  constructor(most) { this.most = this.top = most; this.ms = this.last = this.sent = this.turns = 0; this.n = 1; this.long = [0, 0]; this.seen = [0, 0]; }
  /** a new picture begins. One of four holds one strip only: so we know how long the pictures take without the others */
  begin(now, riding) {
    const gap = now - this.last, k = this.sent > 1 ? 1 : 0; this.last = now; if (this.sent && gap < 1000) this.long[k] += (gap - this.long[k]) / Math.min(++this.seen[k], 6);
    const [one, more] = this.long; if (this.seen[1] > 3 && more > SLOW && more - one > Math.max(12, one * .15)) { this.top = Math.max(1, this.top >> 1); this.seen[1] = 0; } // it stays so for this start
    this.n = riding || this.turns % 4 === 0 ? 1 : Math.max(1, Math.min(this.top, Math.floor(ROOM / Math.max(this.ms, .1)))); if (this.sent) this.turns++; this.sent = 0;
  }
  /** may one more strip go into this picture? */
  fits() { return this.sent > 0 && this.sent < this.n; }
  took(ms) { this.sent++; this.ms = Math.max(ms, this.ms * .9); } // a slow one counts for some time
}

export function signSheets(ctx, dir) {
  const R = ctx.renderer, low = dir === 'low/', at = ctx.startPos, first = !!ctx.startReach && !!at && Math.hypot(at.x - FIRST.at[0], at.z - FIRST.at[1]) < 20;
  const size = [LETTERS.w, LETTERS.w / 2].map(n => low ? n / 2 : n), maps = NAMES.map((n, i) => coming(first ? near(dir + 'first_' + n, size[i], R) : whole(dir + n, R)));
  let job = null, full = !first, done; const all = first ? new Promise(ok => { done = ok; }) : Promise.resolve();
  const pace = new Strips(low ? 1 : 4), half = new Map(); // a sheet that is not complete yet: { t, y }, the next strip starts at y. After a fault it goes on there
  async function rest() {
    for (const [i, name] of NAMES.entries()) if (!maps[i].value.whole) {
      const W = size[i], H = W * HIGH, rows = Math.floor(STRIP / W); if (!half.has(name)) half.set(name, { t: room(W, R), y: 0 }); const h = half.get(name), { t } = h;
      const get = y => { const p = y < H ? points({ name: dir + name, y, h: Math.min(rows, H - y) }) : null; p?.catch(() => {}); return p; }, more = 2 * pace.most + 2, ahead = Array.from({ length: more }, (_, k) => get(h.y + k * rows)); // some strips ahead, so that no picture waits for one
      while (h.y < H) { const { list } = await ahead.shift(); ahead.push(get(h.y + more * rows)); await turn(); const from = performance.now(); put(R, t, list, 0, h.y, W, list.length / W); pace.took(performance.now() - from); h.y += rows; }
      await drawn(); smaller(R, t); await drawn(); await drawn(); const old = maps[i].value; maps[i].value = t; t.whole = true; half.delete(name); old.dispose();
    }
    full = true; done();
  }
  let next = null; const drawn = () => new Promise(ok => { next = ok; }), turn = () => pace.fits() ? null : drawn(); // the next picture, or still in this one
  return {
    maps, get full() { return full; },
    /** the whole sheets may come now: Ride is shown, or a sign near the start is not on the small ones */
    load() { if (!full) job ??= (async () => { await Promise.all(maps.map(u => u.ready)); for (let n = 0, at = ''; ; n++) try { return await rest(); } catch (e) { const now = [...half].map(([k, h]) => k + h.y).join(); if (now !== at) n = 0; at = now; /* it came farther than the last time */ console.warn('the sign sheets come later', e.message); await new Promise(ok => setTimeout(ok, 2000 + 1000 * Math.min(n, 8))); } })(); return all; },
    /** true when all these signs are on the sheets that are there */
    has: ids => full || !ids?.length || ids.every(i => known.has(i)),
    /** once in each picture: the next piece may go to the card */
    step() { pace.begin(performance.now(), !!ctx.room?.on); const f = next; next = null; f?.(); }, pace,
  };
}
