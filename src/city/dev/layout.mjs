// node src/city/dev/layout.mjs [--full] runs both halves and the pole and landmark checks.
import './drafts.mjs';
import { check } from '../../../tools/checks/finished.mjs';
const { log, finish } = check(import.meta.url, ['src/city/dev/drafts.mjs', 'src/city/known.js']);
const { loadCity } = await import('./city-inputs.mjs');
const { checkCity } = await import('./check.mjs');
const { wires } = await import('./wires.mjs');
const { places } = await import('./place.mjs');
const city = await loadCity();
let failed = 0;
for (const part of ['1/2', '2/2']) failed += await checkCity(city, { part, show: true }, log, true);
failed += wires(city, log, false);
failed += await places(city, log);
finish(!failed);
process.exit(failed ? 1 : 0);
