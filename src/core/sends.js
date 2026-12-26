// Big pictures go to the graphics card in parts of some 4 MB, and never more than two parts wait there. The browser has room for 16 MB
// on the way; after that the page itself stands still until the card has caught up. In a first start it stood for 1.2 s, while the
// card made the shaders, and all that the workers had ready waited too.
import { rest } from './soon.js';
const open = []; let line = Promise.resolve();
async function room(gl) {
  while (open.length > 1 && !gl.isContextLost()) { if (gl.getSyncParameter(open[0], gl.SYNC_STATUS) === gl.UNSIGNALED) await rest(1); else gl.deleteSync(open.shift()); }
  if (gl.isContextLost()) open.length = 0;
}
/** give() sends one part. Comes back when it is on its way, with what give() said */
export function send(renderer, give) {
  const gl = renderer.getContext(), job = line.then(() => room(gl)).then(give); line = job.then(() => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (s) { open.push(s); gl.flush(); } }).catch(() => {}); return job;
}
