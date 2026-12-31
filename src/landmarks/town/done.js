import puma from './puma.js'; // Real places on the town streets that the live game shows. A place moves here from waiting.js when its street opens.
import bala from './bala.js'; import lahore from './lahore.js'; import kalaKhan from './kalakhan.js'; import haq from './haqbahoo.js'; import kababish from './kababish.js'; import alSheikh from './alsheikh.js';
import alJanat from './aljanat.js'; import jazeera from './jazeera.js'; import refreshment from './refreshment.js'; import dehliChaat from './dehlichaat.js'; import sweetMarket from './sweetmarket.js'; import siddeeq from './siddeeq.js';
import { OPEN, LATER } from '../raja/index.js';
import qasr from './qasr.js'; import grand from './grand.js'; import masha from './masha.js'; import save from './savemart.js'; import watson from './dwatson.js';
import asghar from './asghar.js'; import imtiaz from './imtiaz.js'; import church from './church.js';
import mohan from './mohan.js'; import rasheed from './rasheed.js'; import station from './station.js'; import gpo from './gpo.js'; import gordon from './gordon.js'; import kalyan from './kalyan.js'; import poonch from './poonch.js';
import banniCorners from './bannicorners.js';
export default [bala, lahore, kalaKhan, haq, kababish, alSheikh, alJanat, jazeera, refreshment, dehliChaat, sweetMarket, siddeeq, ...OPEN, ...LATER, station, gpo, gordon, kalyan, poonch, mohan, rasheed, imtiaz, ...church, ...banniCorners, qasr, grand, masha, save, watson, puma, asghar];
