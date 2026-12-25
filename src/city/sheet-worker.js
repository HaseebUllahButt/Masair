// Reads the whole sheets of signs off the page and answers strip after strip: one number for each point.
import '../core/steady.js';
const files = new Map(); let pen = null;
globalThis.onmessage = async ({ data: { key, file, y, h } }) => { try {
  if (!files.has(file)) files.set(file, fetch(file).then(r => { if (!r.ok) throw Error('no picture ' + file); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })));
  const im = await files.get(file), W = im.width; if (pen?.canvas.width !== W || pen.canvas.height < h) pen = new OffscreenCanvas(W, h).getContext('2d', { willReadFrequently: true });
  pen.drawImage(im, 0, y, W, h, 0, 0, W, h); if (y + h >= im.height) { im.close(); files.delete(file); }
  const all = pen.getImageData(0, 0, W, h).data, list = new Uint8Array(W * h); for (let i = 0; i < list.length; i++) list[i] = all[i * 4]; postMessage({ key, list }, [list.buffer]);
} catch (e) { files.delete(file); postMessage({ key, error: String(e) }); } };
