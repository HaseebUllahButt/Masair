// Places of Saddar that are still being built. Tests with --draft=1 see them.
import office from './office.js'; import walls from './walls.js'; import north from './north.js'; import bridge from './bridge.js'; import street from './street.js'; import shops from './shops.js'; import onward from './onward.js'; import belt from './belt.js';
export default [...walls, office, ...shops, ...street, ...bridge, ...north, ...onward, ...belt];
