// A shop of the map whose place a real front or a model has taken: it gets no board of its own, and the sign sheet leaves it out
import { MURREE } from '../town/real-murree.js'; import { signKey } from './kinds.js';
export const owned = (s, modelled) => MURREE.some(r => r.owns?.includes(s.id)) || modelled.some(m => m.owns?.includes(s.id) || Math.hypot(m.at.x - s.x, m.at.z - s.z) < 90 && Object.values(m.signs ?? {}).some(q => signKey(q.en) === signKey(s.name)));
