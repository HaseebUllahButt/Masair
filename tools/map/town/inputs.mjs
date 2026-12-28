// Which files does a tool read? The code: all modules that an entry file imports, found by reading them. The data: noted while it runs.
// A change of any other file (a sound, the sky, another town) does not make the plan again.
import { existsSync, readFileSync } from 'node:fs';
import { hash } from '../../checks/blocks.mjs';
export const home = new URL('../../../', import.meta.url);
const digests = new Map();
/** the hash of a file of this checkout, or null when it is not there */
export function digest(file) { if (!digests.has(file)) { const u = new URL(file, home); digests.set(file, existsSync(u) ? hash(readFileSync(u)) : null); } return digests.get(file); }
/** ask the disk again */
export const forget = () => digests.clear();
const IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g, URLS = /new URL\(\s*['"](\.{1,2}\/[^'"]+)['"]/g;
/** the entry files and every module they need, by name, sorted */
export function modules(...entries) {
  const seen = new Set(), look = file => {
    if (seen.has(file)) return; const url = new URL(file, home); if (!/\.m?js(on)?$/.test(file) || !existsSync(url)) return; seen.add(file); const text = readFileSync(url, 'utf8');
    for (const exp of [IMPORT, URLS]) for (const [, path] of text.matchAll(exp)) { const u = new URL(path, url); if (u.href.startsWith(home.href)) look(u.pathname.slice(home.pathname.length)); }
  };
  entries.forEach(look); return [...seen].sort();
}
