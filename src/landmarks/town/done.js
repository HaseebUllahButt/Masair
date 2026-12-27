// Real places on the town streets that the live game shows. A place moves here from waiting.js when its street opens.
import bala from './bala.js'; import lahore from './lahore.js'; import kalaKhan from './kalakhan.js'; import haq from './haqbahoo.js'; import kababish from './kababish.js'; import alSheikh from './alsheikh.js';
import alJanat from './aljanat.js'; import jazeera from './jazeera.js'; import refreshment from './refreshment.js'; import dehliChaat from './dehlichaat.js'; import sweetMarket from './sweetmarket.js'; import siddeeq from './siddeeq.js';
import { OPEN, LATER } from '../raja/index.js';
export default [bala, lahore, kalaKhan, haq, kababish, alSheikh, alJanat, jazeera, refreshment, dehliChaat, sweetMarket, siddeeq, ...OPEN, ...LATER];
