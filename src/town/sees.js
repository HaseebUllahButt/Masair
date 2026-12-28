// Which 64 m blocks of the city a rider can see from each place on the town streets and on the closest built part of Murree Road. In a narrow street the first row of houses
// hides all behind it, so the city does not draw those blocks. Made ahead by tools/map/town/life.mjs (look-round.js), read by city/index.js.
import { CELL as BLOCK } from '../city/sizes.js';
export const ROAD = [1850, 5400]; // metres of the northbound road that have a list too: Liaquat Bagh to Chandni Chowk, both ways
export const SQUARE = 16, REACH = 14, KEEP = 40; // metres of one square of the rider; blocks each way that a list covers; nearer blocks always stay
export const block = v => Math.floor(v / BLOCK);
const A = 48, code = n => String.fromCharCode(A + n), at = v => Math.floor(v / SQUARE);
export const keyOf = (x, z) => at(x) + '_' + at(z);
const home = k => k.split('_').map(v => block((+v + .5) * SQUARE));
/** a set of 'i_j' as two letters for each block, counted from the block of the square */
export const packSees = (k, set, wide, ground) => { const g = []; const [i, j] = home(k); let s = ''; for (const id of [...set].sort()) { const [a, b] = id.split('_').map(Number); if (Math.abs(a - i) <= REACH && Math.abs(b - j) <= REACH) { if (ground.has(id)) g.push(s.length / 2); s += code(a - i + REACH) + code(b - j + REACH); } } return (wide ? s + '.' : s) + '|' + g.map(code).join(''); }; // a point behind it: Murree Road. Only the hidden blocks count there, all that is seen keeps its full form as far as ever
/** answers: is this block hidden from here? .flat asks the same for the ground alone: behind the first row of houses a roof still shows, the ground does not.
 *  In the file the ground stands after the '|', as a list of places in the first list. null: nothing is known about this place, all blocks stay */
export function hidden(file, x, z) {
  const k = keyOf(x, z), both = file?.[k]; if (!both) return null; const cut = both.indexOf('|'), s = cut < 0 ? both : both.slice(0, cut), g = cut < 0 ? '' : both.slice(cut + 1), [i, j] = home(k), set = new Set(), low = new Set(); for (let n = 0; n + 1 < s.length; n += 2) set.add((s.charCodeAt(n) - A - REACH + i) * 1e5 + s.charCodeAt(n + 1) - A - REACH + j); { const all = [...set]; for (const c of g) low.add(all[c.charCodeAt(0) - A]); }
  const ask = q => (cx, cz) => { const a = block(cx), b = block(cz); return Math.abs(a - i) <= REACH && Math.abs(b - j) <= REACH && !q.has(a * 1e5 + b); }, f = ask(set); f.flat = cut >= 0 ? ask(low) : f; f.lane = !(s.length & 1); return f;
}
