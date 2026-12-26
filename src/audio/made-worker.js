// Makes the long sounds beside the page (made.js).
import { first, passing } from './made.js';
onmessage = ({ data }) => {
  if (data.rate) { const made = first(data.rate, data.seed); postMessage(made, [...made.long, ...made.echo].map(a => a.buffer)); }
  else { const pass = passing(data.strokes); postMessage({ pass }, [pass.buffer]); }
};
