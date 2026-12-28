// pq pic node tools/checks/browser.mjs play -- play --mobile -- city --time=golden -- city --time=night -- tour --tour=sixth
// Keep tools/start.mjs separate: it measures the very first download.
import { batch } from '../browser.mjs';

const names = new Map([
  ['play', './play.mjs'],
  ['tour', './tour.mjs'],
  ['city', '../src/city/dev/start.mjs'],
  ['lake', './audit/lake.mjs'],
  ['sweep', './audit/sweep.mjs']
]);
const jobs = [];
let words;
for (const word of process.argv.slice(2)) {
  if (word === '--' && words) { words = null; continue; }
  if (words) { words.push(word); continue; }
  const tool = names.get(word);
  if (!tool) throw Error('Expected play, tour, city, lake or sweep');
  jobs.push({ tool, words: words = [] });
}
if (!words) throw Error('Expected a check after each --');
// Only this known sequence can reuse the same tab. Other tools can leave bindings behind.
const gate = process.env.PINDI_PAGE_GATE === '1';
if (gate && (jobs.map(j => j.tool).join() !== ['play','play','city','lake','sweep'].map(n => names.get(n)).join() ||
    jobs.some(j => j.words.some(w => !/^--(mobile|ranges=.+|out=.+|part=.+|holes)$/.test(w))))) throw Error('Invalid gate jobs');
if (!await batch(jobs, gate)) process.exitCode = 75;
