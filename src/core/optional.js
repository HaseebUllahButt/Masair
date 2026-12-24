// The city and the models are built by others. If a part is missing or broken the ride goes on without it.
const city = import.meta.glob('../city/index.js'), models = import.meta.glob('../models/index.js'), metro = import.meta.glob('../models/metro.js');
async function load(g, what) { const f = Object.values(g)[0]; if (!f) return null; try { return await f(); } catch (e) { console.warn(what + ' could not be loaded', e); return null; } }
export const loadCity = () => load(city, 'city'), loadModels = () => load(models, 'models'), loadMetro = () => load(metro, 'metro');
