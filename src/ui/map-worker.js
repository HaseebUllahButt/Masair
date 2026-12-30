// Loads the roads and paints the pictures of the map beside the page.
import { desk } from './map-paint.js';
let d = null;
onmessage = async ({ data }) => {
  try {
    if (data.address) { d = await desk(data.address); return postMessage({ facts: d.facts }); }
    const image = await d.picture(data); postMessage({ image, view: data }, [image]);
  } catch (e) { postMessage({ lost: String(e) }); }
};
