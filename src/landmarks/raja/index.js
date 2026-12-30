// Fowara Chowk, Raja Bazaar, Ganj Mandi and Liaquat Road. A place goes to town/done.js when its street opens; until then it waits in town/waiting.js.
import walk from './walk.js'; import orange from './orange.js'; import kiosk from './kiosk.js'; import fowara from './fowara.js'; import bank from './bank.js'; import royal from './royal.js'; import jamia, { hallSpot } from './jamia.js'; import lalHaveli from './lalhaveli.js'; import savour from './savour.js'; import moti from './moti.js'; import islamia from './islamia.js'; import ganjMandi from './ganjmandi.js'; import ahleHadees from './ahlehadees.js';
export const OPEN = [bank, royal, fowara, jamia, hallSpot, ahleHadees]; // their streets can be ridden now
export const LATER = [...walk, orange, kiosk, lalHaveli, savour, moti, islamia];
export const SHUT = [ganjMandi]; // made from pictures, but their streets are closed until they are rebuilt from pictures
