// The backs of the rickshaws, as a ride film of Murree Road shows them (November 2026, frames f027 to f094), and their plates with invented numbers.
// Every rickshaw has the same shape with all backs and all plates in it. Each back is a flat piece with a number: 'back3', each plate too: 'plate2'.
// The shader folds away all pieces that do not carry the number of this vehicle (look/solid.js, ride/fleet.js), so one draw still does for all.
const gold = 0xffb92f, white = 0xf4f1ea, red = 0xc9241c, ink = 0x1a1a1c, piping = 0xa3987a, yellow = 0xf6cf12, teal = 0x0d6f86, cream = 0xf0e7d6, coral = 0xe0633c, blue = 0x2450ae, brass = 0xb99a55, rose = 0xc98a80, slate = 0x6f8ba6, khaki = 0xb49a62;
/** share of the rickshaws in percent, colour of the roof and the sides (the canvas), body paint where it is not green */
export const BACKS = [
  { share: 10, canvas: 0x164198 }, // 1 blue canvas with lettering (film of Saddar)
  { share: 28, canvas: 0x24464f, paint: 0x58a544 }, // 2 two teal fields and a white one, coral piping (f088 to f094)
  { share: 22, canvas: 0x1f2c25, paint: 0x4fa23c }, // 3 a yellow advert board (f027 to f048)
  { share: 14, canvas: 0x24479c, paint: 0x6cb241 }, // 4 shiny blue between bands of brass (f056 to f058)
  { share: 13, canvas: 0xb9ab8c, paint: 0xd9a21c }, // 5 a cloth curtain under a rolled roof, yellow body (f061 to f066)
  { share: 13, canvas: 0xa38a55, paint: 0xd9a21c }, // 6 plain canvas with a black diamond, yellow body (f027)
];
export const PLATES = 6;
const NUMBERS = [[1, 8, 6, 3], [5, 0, 4, 7], [7, 3, 1, 2], [9, 4, 2, 6], [3, 5, 9, 0], [6, 2, 8, 4]], BITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
/** which back and which plate a vehicle has: always the same for one number, and no dice of the traffic is used up. Both from 1 up. near: the ones beside it, it takes another back and plate than these */
export function backOf(number, near = []) {
  let i = 0; for (let n = 0; n < 12; n++) { let k = (Math.imul(number + n * 977 + 1, 0x9e3779b1) >>> 0) / 4294967296 * 100; i = 0; while (i < BACKS.length - 1 && (k -= BACKS[i].share) >= 0) i++; if (!near.some(o => o.back === i + 1)) break; }
  let plate = 1 + (Math.imul(number + 7, 0x85ebca6b) >>> 8) % PLATES; for (let n = 1; n < PLATES && near.some(o => o.plate === plate); n++) plate = plate % PLATES + 1; return { back: i + 1, plate, ...BACKS[i] };
}

const Z = -1.3365; // just behind the canvas, inside the length of the body
/** all backs and plates. form: 'near', 'mid' or 'far' */
export function backs(quad, form) {
  const near = form === 'near', far = form === 'far';
  // positive x is on the left of the picture
  const field = (key, x, y, w, h, c, z = Z) => { const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2; quad([l, b, z], [l, t, z], [r, t, z], [r, b, z], c, key); };
  if (far) { const flat = (n, c, x = 0, w = 1.31) => field('back' + n, x, 1.36, w, .8, c, -1.345); flat(2, teal); flat(2, cream, 0, .4); flat(3, yellow); flat(4, blue); flat(5, rose); flat(6, khaki); return; }
  const on = key => {
    const point = (x, y, z) => [-x / 1000, 1.41 + y / 1000, z];
    /** lines on the cloth, in millimetres from its middle */
    const stroke = (c, wide, path, [x0, y0, k] = [0, 0, 1], z = Z - .002) => { for (let i = 2; i < path.length; i += 2) { const x = x0 + path[i - 2] * k, y = y0 + path[i - 1] * k, u = x0 + path[i] * k, v = y0 + path[i + 1] * k, a = Math.atan2(v - y, u - x), dx = wide * Math.sin(a), dy = wide * Math.cos(a); quad(point(x + dx, y - dy, z), point(u + dx, v - dy, z), point(u - dx, v + dy, z), point(x - dx, y + dy, z), c, key); } };
    const dot = (x, y, c, r = 10, z = Z - .002) => quad(point(x - r, y, z), point(x, y - r, z), point(x + r, y, z), point(x, y + r, z), c, key);
    return { stroke, dot, f: (x, y, w, h, c, z) => field(key, x, y, w, h, c, z) };
  };
  const salam = ({ stroke, dot }, c, d, at = [0, 0, 1], wide = 1) => { // سلام پنڈی
    stroke(c, 6 * wide, [156, 60, 151, 37, 133, 35, 123, 45, 111, 34, 95, 34, 87, 48, 76, 32, 58, 32, 43, 41, 32, 118], at); stroke(c, 7 * wide, [39, 68, 32, 36, 2, 21, -31, 26, -51, 37, -29, 39, 8, 60, -45, 105], at); stroke(c, 7 * wide, [-124, 20, -91, 55, -83, 35, -88, 22, -115, 30, -147, 10, -136, -51], at);
    stroke(d, 6 * wide, [151, -37, 150, -59, 128, -68, 106, -66, 94, -52, 88, -67, 53, -76, 20, -74, 43, -59, 23, -40], at); for (const [x, y] of [[138, -88], [114, -93], [124, -111], [84, -31]]) dot(at[0] + x * at[2], at[1] + y * at[2], d, 10 * at[2]);
    stroke(d, 4 * wide, [23, -30, 21, -7, 28, -22, 39, -16, 43, -23, 23, -30], at); stroke(d, 7 * wide, [-14, -60, -47, -48, -76, -54, -84, -71, -42, -81, -23, -96, -50, -117, -99, -127, -137, -118, -148, -94, -139, -69], at);
  };
  /** small writing that nobody can read from a bike: words from right to left, each a low bow with a tall stroke and dots. Not a real text */
  const line = ({ stroke, dot }, x, y, w, h, c) => { const n = Math.max(1, Math.round(w / h / (h < 45 ? 1.9 : 1.35))), W = w / n, t = h * .075; for (let i = 0; i < n; i++) { const r = Math.abs(Math.sin(i * 12.9 + x * .37 + y * 1.7)), q = x + w / 2 - W * (i + .06), e = W * (.72 + .16 * r), k = h * (.16 + .12 * r), at = q - e * (r > .5 ? .24 : .62);
    if (h < 45) { stroke(c, t * 1.2, [q, y + k, q - e * (.3 + .2 * r), y - h * .14, q - e, y + h * .12 * r]); stroke(c, t, [at, y - h * .1, at + h * .03, y + h * .5]); continue; }
    stroke(c, t, [q, y + k, q - e * .1, y - h * .12, q - e * .38, y - h * .12, q - e * .45, y + k, q - e * .52, y - h * .12, q - e * .78, y - h * (.12 + .22 * r), q - e, y + h * .1]); stroke(c, t, [at, y - h * .1, at + h * .03, y + h * .5]); dot(q - e * .5, y - h * .36, c, h * .07); if (r > .4) dot(q - e * .8, y + h * .34, c, h * .07); } };
  const digits = ({ f }, x, y, h, c, text) => [...text].forEach((d, i) => { const w = h * .52, X = x - i * w * 1.42, t = h * .15; for (let j = 0; j < 7; j++) if (BITS[d] & 1 << j) f(X + [0, -1, -1, 0, 1, 1, 0][j] * w / 2, y + [2, 1, -1, -2, -1, 1, 0][j] * h / 4, j % 3 ? t : w, j % 3 ? h / 2 : t, c, Z - .002); });

  // 1: the blue canvas itself is the ground; piping, letters and two rosettes on it
  if (near) {
    const b = on('back1'); for (const s of [-1, 1]) b.f(s * .196, 1.36, .016, .846, piping, -1.333); salam(b, gold, white);
    for (const y of [1.04, 1.714]) { for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, p = (d, r) => [r * Math.sin(t + d), y + r * Math.cos(t + d), -1.335]; quad(p(0, .01), p(-.34, .046), p(0, .069), p(.34, .046), i % 2 ? gold : red, 'back1'); } b.f(0, y, .025, .025, white, -1.338); }
  }
  // 2: teal, white, teal, with double coral piping
  { const b = on('back2'); for (const s of [-1, 1]) b.f(s * .436, 1.363, .45, .83, teal); b.f(0, 1.363, .42, .83, cream); if (near) { for (const x of [-.65, -.21, .21, .65]) { b.f(x, 1.363, .022, .85, coral, Z - .002); b.f(x, 1.363, .007, .85, white, Z - .003); } for (const y of [.955, 1.782]) { b.f(0, y, 1.31, .022, coral, Z - .002); b.f(0, y, 1.31, .007, white, Z - .003); } for (const s of [-1, 1]) b.f(s * .5, 1.39, .11, .62, 0x15788f, Z - .001); } }
  // 3: the advert board of a tea shop: our own drawing, no number to call
  { const b = on('back3'); b.f(0, 1.372, 1.25, .83, white); b.f(0, 1.372, 1.21, .79, yellow, Z - .001); b.f(0, 1.5, 1.04, .15, white, Z - .0015); b.f(0, 1.13, 1.02, .13, red, Z - .0015); b.f(0, 1.015, 1.21, .075, ink, Z - .0015);
    if (near) {
      for (const s of [-1, 1]) { b.f(s * .5, 1.7, .18, .085, red, Z - .0015); line(b, -s * 500, 292, 130, 44, white); } line(b, 0, 285, 640, 78, ink); line(b, 0, 190, 420, 34, red);
      line(b, -250, 92, 420, 74, ink); digits(b, -.03, 1.5, .1, red, '25'); line(b, 300, 92, 330, 74, ink);
      for (const [x, d] of [[.36, '40'], [0, '80'], [-.36, '65']]) { b.f(x, 1.3, .33, .16, white, Z - .0015); b.f(x, 1.36, .24, .045, red, Z - .0018); line(b, -x * 1000, -50, 170, 24, white); digits(b, x + .035, 1.275, .075, ink, d); }
      salam(b, white, gold, [150, -278, .42], .55); line(b, -190, -280, 380, 70, white); line(b, 0, -395, 900, 38, white);
      for (const x of [-.61, .61]) for (const y of [.985, 1.76]) b.f(x, y, .018, .018, 0x8a8d90, Z - .002);
    } }
  // 4: shiny blue vinyl in three fields between bands of brass. It hangs in folds: pale where the sky shines on it, dark beside that
  { const b = on('back4'), fold = (x, y, w, h, lean, c, z) => quad([x - w / 2 + lean, y + h / 2, z], [x + w / 2 + lean, y + h / 2, z], [x + w / 6 - lean, y - h / 2, z], [x - w / 6 - lean, y - h / 2, z], c, 'back4'); b.f(0, 1.363, 1.31, .84, blue);
    for (const x of [-.645, -.215, .215, .645]) b.f(x, 1.363, .02, .84, brass, Z - .001);
    if (near) { for (const y of [.957, 1.775]) b.f(0, y, 1.31, .02, brass, Z - .001);
      for (const [x, y, w, h, l, c] of [[-.54, 1.6, .11, .3, .02, 0x6c8fd8], [-.4, 1.36, .07, .76, -.05, 0x173a86], [-.29, 1.55, .05, .4, -.02, 0x5a80d0], [-.12, 1.58, .13, .34, -.03, 0x7f9fe0], [.01, 1.3, .06, .64, .05, 0x173a86], [.12, 1.42, .05, .6, .03, 0x4a72c8], [.33, 1.61, .1, .28, .03, 0x6c8fd8], [.45, 1.33, .07, .7, -.04, 0x173a86], [.56, 1.5, .05, .46, .01, 0x5a80d0]]) fold(x, y, w, h, l, c, Z - .0008); } }
  // 5: a curtain in three bands, with folds, under the rolled canvas of the roof
  { const b = on('back5'); b.f(0, 1.62, 1.24, .17, slate); b.f(0, 1.335, 1.24, .4, rose); b.f(0, 1.04, 1.24, .19, slate); b.f(0, 1.76, 1.31, .13, 0xd3c6a6, Z - .002); if (near) { for (let i = 0; i < 13; i++) { const x = -.57 + i * .095, w = .012 + .01 * Math.abs(Math.sin(i * 2.3)); b.f(x, 1.62, w, .17, i % 2 ? 0x8aa3ba : 0x5a748e, Z - .001); b.f(x, 1.335, w, .4, i % 2 ? 0xd9a096 : 0xb0746b, Z - .001); b.f(x, 1.04, w, .19, i % 2 ? 0x8aa3ba : 0x5a748e, Z - .001); } b.f(0, 1.706, 1.31, .016, 0x9a8d6c, Z - .003); b.f(0, 1.79, 1.31, .02, 0xe6dcc2, Z - .003); } }
  // 6: plain canvas with a black diamond and a red board above
  { const b = on('back6'); b.f(0, 1.363, 1.31, .84, khaki); const d = (r, h, c, z) => quad([-r, 1.36, z], [0, 1.36 + h, z], [r, 1.36, z], [0, 1.36 - h, z], c, 'back6'); d(.23, .17, ink, Z - .001); if (near) { d(.2, .148, khaki, Z - .0015); d(.185, .137, ink, Z - .002); b.f(0, 1.75, 1.1, .075, red, Z - .001); line(b, 0, 340, 760, 44, white); for (const s of [-1, 1]) { b.f(s * .63, 1.363, .02, .84, 0x6d5a34, Z - .001); b.f(s * .4, 1.363, .008, .7, 0x9c844f, Z - .001); } b.f(0, .957, 1.31, .02, 0x6d5a34, Z - .001); } }

  // the plates: four white ones, two black ones with yellow numbers
  if (!near) { field(undefined, 0, .733, .223, .143, white, -1.325); return; }
  NUMBERS.forEach((n, i) => { const key = 'plate' + (i + 1), dark = i > 3; field(key, 0, .733, .223, .143, dark ? 0x17181a : white, -1.325); if (dark) field(key, 0, .787, .15, .016, 0xe8c52a, -1.329); n.forEach((d, k) => { for (let j = 0; j < 7; j++) if (BITS[d] & 1 << j) field(key, .067 - k * .045 + [0, -1, -1, 0, 1, 1, 0][j] * .014, .726 + [2, 1, -1, -2, -1, 1, 0][j] * .017, j % 3 ? .007 : .029, j % 3 ? .034 : .007, dark ? 0xe8c52a : 0x32343a, -1.329); }); });
}
