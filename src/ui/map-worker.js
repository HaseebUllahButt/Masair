// Loads the roads and draws the maps beside the page. A list is one step of the small map: x, z, direction, zoom.
import { desk } from './map-paint.js';
let d = null;
onmessage = async ({ data }) => {
  try {
    if (Array.isArray(data)) return d.turn(...data);
    if (data.address) { d = await desk(data.address); return postMessage({ facts: d.facts }); }
    if (data.sign) return d.fit(data);
    const image = await d.picture(data); postMessage({ image, view: data }, [image]);
  } catch (e) { postMessage({ lost: String(e) }); }
};
