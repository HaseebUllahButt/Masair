// Start the city worker once, after the check starts recording its inputs.
import { readInput } from '../../../tools/checks/finished.mjs';
export const root = new URL('../../../public/', import.meta.url);
export function serveMap() {
  globalThis.fetch = async path => {
    const b = readInput(new URL('.' + String(path).replace(/^.*?(?=\/(map|tex)\/)/, ''), root));
    return {
      ok: true, headers: { get: () => 'application/json' },
      json: async () => JSON.parse(b), text: async () => String(b),
      arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
    };
  };
}
export async function loadCity() {
  serveMap();
  globalThis.postMessage = d => { if (d.error) throw new Error(d.error); };
  const W = await import('../worker.js');
  globalThis.onmessage({ data: { base: '' } });
  return { W, w: await W.inspect() };
}
