// Makes the shapes of the rider's bike and of the rider, and the solid form of the bike for a fall, beside the page. One answer, then it ends.
import '../core/steady.js';
import { heroShapes, standIn } from '../models/cd70shapes.js';
import { Shape } from './solids.js';
const shapes = heroShapes(), fall = new Shape(standIn(shapes), { cell: 0.045 }), out = {}, move = [fall.d.buffer];
for (const [name, g] of Object.entries(shapes)) {
  const lists = {}; for (const [k, a] of Object.entries(g.attributes)) { lists[k] = [a.array, a.itemSize]; move.push(a.array.buffer); } move.push(g.index.array.buffer);
  out[name] = { lists, index: g.index.array, more: g.userData };
}
postMessage({ shapes: out, fall }, move);
