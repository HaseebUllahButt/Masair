// One worker makes all shapes that need no street: the bike and its rider, the vehicles, the Metro and its stations. One after the other
// in one place, because each worker starts its own 3D library and the browser has to learn the same functions again in each of them.
// At the start that work took the processor from the card process, which everything waits for. The page speaks to it through shapes.js.
import './steady.js';
import { bike } from '../ride/bike-make.js';
import { fleet } from '../ride/fleet-make.js';
import { metro } from './metro-make.js';
const makers = { bike, fleet, metro }, tell = role => (d, move = []) => postMessage({ role, d }, move);
onmessage = ({ data: { role, d } }) => { const fail = e => postMessage({ role, error: String(e?.stack ?? e) }); try { Promise.resolve(makers[role](d, tell(role))).catch(fail); } catch (e) { fail(e); } };
