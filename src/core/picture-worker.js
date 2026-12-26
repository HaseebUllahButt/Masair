// Reads pictures off the page and hands over their points: painting them on a canvas took the page half a second in a first start.
//   { url, y, h }: a strip of a sheet that holds one number for each point (without y and h: all of it)
//   { urls, size, across }: a stack of square pictures, one from each file, or a sheet of across x across pictures cut up
//   { paint, ... }: a picture that is painted here
//   { url, half }: the light of a sky (look/sky.js), six sides of 256 points in a row and below them five softer steps. half: what each of the 256 steps is as light
import './steady.js';
import { paintBike, paintMirror } from '../models/cd70art.js';
import { paintForks } from '../landmarks/fork/paint.js';
import { paintBoard } from '../look/lake/board.js';
import { paintSign } from '../models/sign.js';
const PAINT = { bike: paintBike, mirror: paintMirror, forks: paintForks, board: paintBoard, sign: paintSign }; // (pen, what was asked) => the canvas it is on
const files = new Map(), pen = (w, h) => { const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return g; }; let strip = null;
const read = async url => { const r = await fetch(url); if (!r.ok) throw Error('no picture ' + url); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
globalThis.onmessage = async ({ data }) => { let { key, url, y = 0, h, urls, size, across, paint, half } = data; try {
  if (paint) { const g = PAINT[paint](pen, data), { width: wide, height: high } = g.canvas, list = new Uint8Array(g.getImageData(0, 0, wide, high).data.buffer); postMessage({ key, list, wide, high }, [list.buffer]); return; }
  if (urls) {
    const maps = await Promise.all(urls.map(read)), layers = across ? across * across : maps.length, one = size * size * 4, g = pen(size, size), list = new Uint8Array(one * layers);
    for (let i = 0; i < layers; i++) { if (across) { const tile = maps[0].width / across; g.drawImage(maps[0], i % across * tile, Math.floor(i / across) * tile, tile, tile, 0, 0, size, size); } else g.drawImage(maps[i], 0, 0, size, size); list.set(g.getImageData(0, 0, size, size).data, i * one); }
    for (const m of maps) m.close(); postMessage({ key, list, layers }, [list.buffer]); return;
  }
  if (half) {
    const im = await read(url), W = im.width, H = im.height, g = pen(W, H); g.drawImage(im, 0, 0); im.close(); const px = g.getImageData(0, 0, W, H).data, sides = []; let x = 0, odd = 0;
    for (let y = 260; y < H; y += 4) odd += px[(y * W + W - 8) * 4]; if (odd > 300) { postMessage({ key, sides: null }); return; } // this corner is black. Some browsers hide what a canvas holds
    for (let s = 0; s < 6; s++) { const n = 256 >> s; for (let f = 0; f < 6; f++) { const d = new Uint16Array(n * n * 4).fill(15360); /* 1 */ for (let v = 0, o = 0; v < n; v++) for (let u = 0, q = (((s ? 256 : 0) + v) * W + x + f * n) * 4; u < n; u++, q += 4, o += 4) { d[o] = half[px[q]]; d[o + 1] = half[px[q + 1]]; d[o + 2] = half[px[q + 2]]; } sides.push(d); } if (s) x += 6 * n; }
    postMessage({ key, sides }, sides.map(d => d.buffer)); return;
  }
  if (!files.has(url)) files.set(url, read(url)); const im = await files.get(url), W = im.width; h ??= im.height;
  if (strip?.canvas.width !== W || strip.canvas.height < h) strip = pen(W, h); strip.drawImage(im, 0, y, W, h, 0, 0, W, h); if (y + h >= im.height) { im.close(); files.delete(url); }
  const all = new Uint32Array(strip.getImageData(0, 0, W, h).data.buffer), list = new Uint8Array(W * h); for (let i = 0; i < list.length; i++) list[i] = all[i]; postMessage({ key, list, wide: W }, [list.buffer]); // the first of the four bytes
} catch (e) { files.delete(url); postMessage({ key, error: String(e) }); } };
