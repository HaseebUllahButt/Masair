// The street picture and the Ride button come first. The game's own script keeps a busy PC at work for a second, and nothing
// would be painted meanwhile. So it begins right after the first painted picture, or after 0.4 s, whatever comes first.
import { early } from './core/early.js';
const wait = ms => new Promise(ok => setTimeout(ok, ms)), painted = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok)));
const picture = window.startView;
if (picture && !document.hidden) await Promise.race([picture.decode().catch(() => {}).then(painted), wait(400)]);
await Promise.race([early().catch(e => console.warn('Without the early shaders:', e)), wait(150)]); // never holds up the game
import('./main.js').catch(e => { console.error(e); window.__failed ??= String(e.stack ?? e); window.rideLoad.fail(); });
export {};
