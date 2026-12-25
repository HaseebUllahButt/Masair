// Reads pictures off the page and hands over their points: painting them on a canvas took the page half a second in a first start.
//   { url, y, h }: a strip of a sheet that holds one number for each point (without y and h: all of it)
//   { urls, size, across }: a stack of square pictures, one from each file, or a sheet of across x across pictures cut up
//   { paint, ... }: a picture that is painted here
import './steady.js';
import { paintBike, paintMirror } from '../models/cd70art.js';
import { paintForks } from '../landmarks/fork/paint.js';
import { paintBoard } from '../look/lake/board.js';
import { paintSign } from '../models/sign.js';
const PAINT = { bike: paintBike, mirror: paintMirror, forks: paintForks, board: paintBoard, sign: paintSign }; // (pen, what was asked) => the canvas it is on
const files = new Map(), pen = (w, h) => { const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return g; }; let strip = null;
const read = async url => { const r = await fetch(url); if (!r.ok) throw Error('no picture ' + url); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
globalThis.onmessage = async ({ data }) => { let { key, url, y = 0, h, urls, size, across, paint } = data; try {
  if (paint) { const g = PAINT[paint](pen, data), { width: wide, height: high } = g.canvas, list = new Uint8Array(g.getImageData(0, 0, wide, high).data.buffer); postMessage({ key, list, wide, high }, [list.buffer]); return; }
  if (urls) {
    const maps = await Promise.all(urls.map(read)), layers = across ? across * across : maps.length, one = size * size * 4, g = pen(size, size), list = new Uint8Array(one * layers);
    for (let i = 0; i < layers; i++) { if (across) { const tile = maps[0].width / across; g.drawImage(maps[0], i % across * tile, Math.floor(i / across) * tile, tile, tile, 0, 0, size, size); } else g.drawImage(maps[i], 0, 0, size, size); list.set(g.getImageData(0, 0, size, size).data, i * one); }
    for (const m of maps) m.close(); postMessage({ key, list, layers }, [list.buffer]); return;
  }
  if (!files.has(url)) files.set(url, read(url)); const im = await files.get(url), W = im.width; h ??= im.height;
  if (strip?.canvas.width !== W || strip.canvas.height < h) strip = pen(W, h); strip.drawImage(im, 0, y, W, h, 0, 0, W, h); if (y + h >= im.height) { im.close(); files.delete(url); }
  const all = new Uint32Array(strip.getImageData(0, 0, W, h).data.buffer), list = new Uint8Array(W * h); for (let i = 0; i < list.length; i++) list[i] = all[i]; postMessage({ key, list, wide: W }, [list.buffer]); // the first of the four bytes
} catch (e) { files.delete(url); postMessage({ key, error: String(e) }); } };
